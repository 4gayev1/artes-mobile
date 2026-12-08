const { execFile, spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const isWindows = process.platform === "win32";
const isMac = process.platform === "darwin";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Runs a command and never throws. */
function run(cmd, args = [], { timeout = 20000, cwd } = {}) {
  return new Promise((resolve) => {
    execFile(
      cmd,
      args,
      { timeout, cwd, windowsHide: true, maxBuffer: 20 * 1024 * 1024 },
      (error, stdout, stderr) => {
        resolve({
          ok: !error,
          code: error?.code ?? 0,
          stdout: String(stdout || ""),
          stderr: String(stderr || ""),
          error,
        });
      },
    );
  });
}

/* ------------------------------- locating ------------------------------- */

function androidSdkRoot() {
  const candidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    isWindows && process.env.LOCALAPPDATA
      ? path.join(process.env.LOCALAPPDATA, "Android", "Sdk")
      : null,
    isMac ? path.join(os.homedir(), "Library", "Android", "sdk") : null,
    !isWindows && !isMac ? path.join(os.homedir(), "Android", "Sdk") : null,
  ].filter(Boolean);

  return candidates.find((c) => fs.existsSync(c));
}

function findTool(name, relativeDirs) {
  const exe = isWindows ? `${name}.exe` : name;
  const sdk = androidSdkRoot();

  if (sdk) {
    for (const dir of relativeDirs) {
      const candidate = path.join(sdk, dir, exe);
      if (fs.existsSync(candidate)) return candidate;
    }
  }

  // fall back to PATH
  return name;
}

const adbPath = () => findTool("adb", ["platform-tools"]);
const emulatorPath = () => findTool("emulator", ["emulator"]);

/**
 * The adb server runs in the background after the first adb command. Started from a command whose
 * output is a pipe, it keeps that pipe open after artes-mobile ended: a terminal / CI job that
 * reads the output then waits forever. So it is started once on its own, without any output handles.
 */
let adbServerReady;

const adbServerRunning = () =>
  new Promise((resolve) => {
    const socket = require("net").connect({ host: "127.0.0.1", port: Number(process.env.ANDROID_ADB_SERVER_PORT) || 5037 });
    const done = (ok) => {
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(1500, () => done(false));
    socket.once("connect", () => done(true));
    socket.once("error", () => done(false));
  });

function startAdbServer() {
  if (!adbServerReady) {
    adbServerReady = (async () => {
      if (await adbServerRunning()) return;

      try {
        if (isWindows) {
          // Start-Process does not pass this process' handles on (a normal child would)
          const adbExe = adbPath().replace(/'/g, "''");
          require("child_process").spawnSync(
            "powershell.exe",
            ["-NoProfile", "-NonInteractive", "-Command",
              `Start-Process -FilePath '${adbExe}' -ArgumentList 'start-server' -WindowStyle Hidden -Wait`],
            { stdio: "ignore", windowsHide: true, timeout: 30000 },
          );
        } else {
          require("child_process").spawnSync(adbPath(), ["start-server"], { stdio: "ignore", timeout: 30000 });
        }
      } catch {
        // adb missing: the next adb command reports it
      }
    })();
  }
  return adbServerReady;
}
const adb = async (args, options) => {
  await startAdbServer();
  return run(adbPath(), args, options);
};

/* -------------------------------- Android ------------------------------- */

async function getProp(serial, prop) {
  const res = await adb(["-s", serial, "shell", "getprop", prop], { timeout: 10000 });
  return res.ok ? res.stdout.trim() : "";
}

async function listAndroidDevices() {
  const res = await adb(["devices", "-l"]);
  if (!res.ok && !res.stdout) return [];

  const rows = res.stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("*") && !line.startsWith("List of"));

  const devices = [];
  const problems = [];

  for (const row of rows) {
    const parts = row.split(/\s+/);
    const serial = parts[0];
    const state = parts[1];
    const info = Object.fromEntries(
      parts
        .slice(2)
        .filter((p) => p.includes(":"))
        .map((p) => [p.slice(0, p.indexOf(":")), p.slice(p.indexOf(":") + 1)]),
    );

    if (state !== "device") {
      problems.push({ serial, state });
      continue;
    }

    const isEmulator = serial.startsWith("emulator-");

    const [osVersion, model, manufacturer, avdA, avdB, sdk] = await Promise.all([
      getProp(serial, "ro.build.version.release"),
      getProp(serial, "ro.product.model"),
      getProp(serial, "ro.product.manufacturer"),
      isEmulator ? getProp(serial, "ro.boot.qemu.avd_name") : "",
      isEmulator ? getProp(serial, "ro.kernel.qemu.avd_name") : "",
      getProp(serial, "ro.build.version.sdk"),
    ]);

    let avd = avdA || avdB;

    if (isEmulator && !avd) {
      const emu = await adb(["-s", serial, "emu", "avd", "name"], { timeout: 8000 });
      avd = emu.stdout.split(/\r?\n/)[0]?.trim() || "";
    }

    const readableModel = model || (info.model || "").replace(/_/g, " ");
    const realName = [manufacturer, readableModel]
      .filter(Boolean)
      .join(" ")
      .replace(/^(\w+) \1\b/i, "$1");

    devices.push({
      id: serial,
      name: isEmulator ? avd || readableModel || serial : realName || serial,
      platform: "android",
      type: isEmulator ? "emulator" : "real",
      model: readableModel,
      manufacturer,
      osVersion,
      api: sdk ? Number(sdk) : undefined,
      avd: avd || undefined,
      state,
    });
  }

  devices.problems = problems;
  return devices;
}

async function listAvds() {
  const res = await run(emulatorPath(), ["-list-avds"], { timeout: 15000 });
  if (!res.ok) return [];

  return res.stdout
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("INFO") && !l.startsWith("WARNING"));
}

/* Android version <-> API level */
const API_TO_VERSION = {
  21: "5.0", 22: "5.1", 23: "6", 24: "7.0", 25: "7.1", 26: "8.0", 27: "8.1", 28: "9",
  29: "10", 30: "11", 31: "12", 32: "12L", 33: "13", 34: "14", 35: "15", 36: "16",
};
const apiToVersion = (api) =>
  API_TO_VERSION[api] || (api > 36 ? String(api - 20) : String(api));

function avdHome() {
  if (process.env.ANDROID_AVD_HOME) return process.env.ANDROID_AVD_HOME;
  if (process.env.ANDROID_USER_HOME) return path.join(process.env.ANDROID_USER_HOME, "avd");
  if (process.env.ANDROID_SDK_HOME) return path.join(process.env.ANDROID_SDK_HOME, ".android", "avd");
  return path.join(os.homedir(), ".android", "avd");
}

/** Emulators that can be started, with their Android version: [{ name, api, osVersion }] */
async function listAvdDetails() {
  const names = await listAvds();

  return names.map((name) => {
    let api;
    try {
      const ini = fs.readFileSync(path.join(avdHome(), `${name}.ini`), "utf8");
      let match = ini.match(/^target\s*=\s*android-(\d+)/m);

      if (!match) {
        const avdPath = ini.match(/^path\s*=\s*(.+)$/m)?.[1]?.trim();
        const config = avdPath ? fs.readFileSync(path.join(avdPath, "config.ini"), "utf8") : "";
        match = config.match(/image\.sysdir\.1\s*=\s*system-images[\\/]android-(\d+)/);
      }

      api = match ? Number(match[1]) : undefined;
    } catch {
      // unknown version
    }

    return { name, api, osVersion: api ? apiToVersion(api) : "" };
  });
}

/**
 * true when the version the tester asked for fits the device version.
 * "14" fits 14 / 14.1, "API 34" or "api34" compares the API level.
 */
function versionMatches(wanted, actualVersion, actualApi) {
  if (!wanted) return true;
  const w = String(wanted).trim().toLowerCase();

  const apiMatch = w.match(/^api[\s-_]*(\d+)$/);
  if (apiMatch) return actualApi !== undefined && Number(apiMatch[1]) === Number(actualApi);

  const v = String(actualVersion || "").toLowerCase();
  return v === w || v.startsWith(`${w}.`);
}

/**
 * "sys.boot_completed" comes too early, especially on the first boot of a new emulator: the screen
 * is still white while Android prepares the apps. Ready means: boot animation finished, the
 * package manager answers and an app (the home screen) is in front.
 */
async function waitForAndroidBoot(serial, timeoutMs, { firstBoot = false } = {}) {
  const end = Date.now() + timeoutMs;
  const shell = (cmd) => adb(["-s", serial, "shell", cmd], { timeout: 15000 });

  const ready = async () => {
    if ((await getProp(serial, "sys.boot_completed")) !== "1") return false;
    if ((await getProp(serial, "init.svc.bootanim")) === "running") return false;
    const pm = await shell("pm path android");
    if (!pm.ok || !pm.stdout.includes("package:")) return false;
    const win = await shell("dumpsys window displays | grep -E \"mCurrentFocus|mFocusedApp\"");
    return /\{[^}]*\s[\w.]+\/[\w.$]+/.test(win.stdout) && !/mCurrentFocus=null/.test(win.stdout);
  };

  while (Date.now() < end) {
    if (await ready()) {
      // a first boot keeps optimizing apps in the background for a while
      await sleep(firstBoot ? 20000 : 3000);
      return true;
    }
    await sleep(2000);
  }

  return false;
}

/** true when the emulator has never booted (no user data yet) */
function isFirstBoot(avdName) {
  try {
    const ini = fs.readFileSync(path.join(avdHome(), `${avdName}.ini`), "utf8");
    const avdPath = ini.match(/^path\s*=\s*(.+)$/m)?.[1]?.trim();
    return Boolean(avdPath) && !fs.existsSync(path.join(avdPath, "userdata-qemu.img"));
  } catch {
    return false;
  }
}

function killTree(pid) {
  if (!pid) return;
  try {
    if (isWindows) {
      require("child_process").execFileSync("taskkill", ["/pid", String(pid), "/T", "/F"], {
        stdio: "ignore",
        windowsHide: true,
      });
    } else {
      process.kill(-pid, "SIGKILL");
    }
  } catch {
    // already gone
  }
}

const tail = (file, lines = 12) => {
  try {
    return fs
      .readFileSync(file, "utf8")
      .split(/\r?\n/)
      .filter((l) => l.trim() && !l.includes("crashpad_annotations"))
      .slice(-lines)
      .join("\n");
  } catch {
    return "";
  }
};

// The emulator shows a (hidden) crash dialog and waits forever after these
const CRASHED = /crashdialog|Showing crash|FATAL|emulator: ERROR|Segmentation fault/i;

/** One start attempt. Resolves with the serial, rejects with a reason. */
async function startAvdOnce(avdName, { headless, gpu, before, logPath, timeoutMs, firstBoot }) {
  const args = ["-avd", avdName, "-no-audio", "-no-boot-anim"];
  if (headless) args.push("-no-window");
  if (gpu) args.push("-gpu", gpu);

  fs.mkdirSync(path.dirname(logPath), { recursive: true });
  const logFd = fs.openSync(logPath, "w");

  const child = spawn(emulatorPath(), args, {
    detached: true,
    stdio: ["ignore", logFd, logFd],
    windowsHide: true,
  });
  let exited = false;
  child.on("error", () => (exited = true));
  child.on("exit", () => (exited = true));
  child.unref();
  fs.closeSync(logFd);

  const fail = (reason) => {
    killTree(child.pid);
    const err = new Error(reason);
    err.log = tail(logPath);
    throw err;
  };

  const end = Date.now() + timeoutMs;
  let serial;

  while (!serial) {
    await sleep(2500);

    if (exited) fail("the emulator closed while starting");
    if (CRASHED.test(tail(logPath, 40))) fail("the emulator crashed while starting");
    if (Date.now() > end) fail(`the emulator did not show up in "adb devices" within ${Math.round(timeoutMs / 1000)} seconds`);

    const now = await adb(["devices"]);
    const serials = now.stdout
      .split(/\r?\n/)
      .map((l) => l.trim().split(/\s+/))
      .filter((p) => p[0]?.startsWith("emulator-") && !before.has(p[0]));

    if (serials.length > 0) serial = serials[0][0];
  }

  if (!(await waitForAndroidBoot(serial, Math.max(end - Date.now(), 60000), { firstBoot }))) {
    fail(`the emulator (${serial}) did not finish booting in time`);
  }

  return { serial, pid: child.pid };
}

/**
 * Starts an Android emulator and waits until it is ready to be used.
 * When the emulator window crashes or hangs (a graphics driver problem on some PCs), the emulator
 * is stopped and started once more without a window and with software graphics. Tests, screenshots
 * and screen recordings work the same without the window.
 */
async function bootAvd(avdName, { headless = false, timeoutMs } = {}) {
  // a first (cold) boot of a new emulator takes several minutes
  const firstBoot = isFirstBoot(avdName);
  timeoutMs = timeoutMs || (firstBoot ? 600000 : 240000);
  if (firstBoot) console.log(`⏳ "${avdName}" boots for the first time, this takes a few minutes...`);

  const before = new Set((await listAndroidDevices()).map((d) => d.id));
  const workPath = path.join(process.env.ARTES_PROJECT_PATH || process.cwd(), ".artes-mobile");
  const logPath = path.join(workPath, `emulator-${avdName.replace(/[^\w.-]/g, "_")}.log`);

  const attempts = headless
    ? [{ headless: true, gpu: "swiftshader_indirect", label: "" }]
    : [
        { headless: false, gpu: undefined, label: "" },
        { headless: true, gpu: "swiftshader_indirect", label: " without a window (its window crashed)" },
      ];

  let lastError;

  for (const [i, attempt] of attempts.entries()) {
    console.log(`🚀 Starting emulator "${avdName}"${headless ? " (headless)" : ""}${attempt.label}...`);

    try {
      const { serial, pid } = await startAvdOnce(avdName, {
        headless: attempt.headless,
        gpu: attempt.gpu,
        before,
        logPath,
        timeoutMs,
        firstBoot,
      });

      console.log(`✅ Emulator "${avdName}" is ready (${serial}).`);
      startedDevices.push({ platform: "android", id: serial, name: avdName, pid });

      const device = (await listAndroidDevices()).find((d) => d.id === serial);
      if (!device) throw new Error(`Emulator ${serial} disappeared after boot.`);
      return device;
    } catch (err) {
      lastError = err;
      if (i < attempts.length - 1) console.log(`⚠️ Emulator "${avdName}": ${err.message}. Trying again...`);
    }
  }

  throw new Error(
    `Emulator "${avdName}" could not be started: ${lastError.message}.\n` +
      (lastError.log ? `Last lines of ${logPath}:\n${lastError.log}\n` : "") +
      `Try to start it once from Android Studio (Device Manager) to see the problem, or use "Cold Boot Now".`,
  );
}
/* ---------------------------------- iOS --------------------------------- */

function runtimeToVersion(runtimeKey) {
  const m = String(runtimeKey).match(/iOS-(\d+(?:-\d+)*)/);
  return m ? m[1].replace(/-/g, ".") : "";
}

async function listIosSimulators({ onlyBooted = true } = {}) {
  if (!isMac) return [];

  const res = await run("xcrun", [
    "simctl",
    "list",
    "devices",
    onlyBooted ? "booted" : "available",
    "-j",
  ]);
  if (!res.ok) return [];

  let json;
  try {
    json = JSON.parse(res.stdout);
  } catch {
    return [];
  }

  const devices = [];

  for (const [runtime, list] of Object.entries(json.devices || {})) {
    if (!/iOS/i.test(runtime)) continue;
    for (const sim of list) {
      if (onlyBooted && sim.state !== "Booted") continue;
      devices.push({
        id: sim.udid,
        name: sim.name,
        platform: "ios",
        type: "simulator",
        model: sim.name,
        osVersion: runtimeToVersion(runtime),
        state: sim.state,
      });
    }
  }

  return devices;
}

async function listIosRealDevices() {
  if (!isMac) return [];

  const devices = [];

  const idevice = await run("idevice_id", ["-l"], { timeout: 8000 });
  let udids = idevice.ok
    ? idevice.stdout.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    : [];

  if (udids.length > 0) {
    for (const udid of udids) {
      const name = await run("ideviceinfo", ["-u", udid, "-k", "DeviceName"], { timeout: 8000 });
      const version = await run("ideviceinfo", ["-u", udid, "-k", "ProductVersion"], { timeout: 8000 });
      devices.push({
        id: udid,
        name: name.stdout.trim() || udid,
        platform: "ios",
        type: "real",
        model: name.stdout.trim(),
        osVersion: version.stdout.trim(),
        state: "connected",
      });
    }
    return devices;
  }

  // "Name (17.4.1) (00008110-001A2B3C4D5E6F78)"
  const xctrace = await run("xcrun", ["xctrace", "list", "devices"], { timeout: 20000 });
  if (!xctrace.ok) return [];

  let inDevices = false;
  for (const line of xctrace.stdout.split(/\r?\n/)) {
    if (line.startsWith("== Devices ==")) {
      inDevices = true;
      continue;
    }
    if (line.startsWith("==")) {
      inDevices = false;
      continue;
    }
    if (!inDevices) continue;

    const m = line.match(/^(.*) \(([\d.]+)\) \(([0-9A-Fa-f-]{25,40})\)\s*$/);
    // Real iPhones / iPads have 00008xxx-xxxxxxxxxxxxxxxx or 40 hex char UDIDs, Macs use UUIDs.
    if (m && /^([0-9A-Fa-f]{8}-[0-9A-Fa-f]{16}|[0-9A-Fa-f]{40})$/.test(m[3])) {
      devices.push({
        id: m[3],
        name: m[1],
        platform: "ios",
        type: "real",
        model: m[1],
        osVersion: m[2],
        state: "connected",
      });
    }
  }

  return devices;
}

async function bootSimulator(nameOrUdid, { headless = false } = {}) {
  const sims = await listIosSimulators({ onlyBooted: false });
  const sim =
    sims.find((s) => s.id.toLowerCase() === nameOrUdid.toLowerCase()) ||
    sims.find((s) => s.name.toLowerCase() === nameOrUdid.toLowerCase());

  if (!sim) throw new Error(`iOS simulator "${nameOrUdid}" does not exist.`);

  console.log(`🚀 Starting simulator "${sim.name}"...`);

  if (sim.state !== "Booted") {
    await run("xcrun", ["simctl", "boot", sim.id]);
    startedDevices.push({ platform: "ios", id: sim.id, name: sim.name });
  }
  await run("xcrun", ["simctl", "bootstatus", sim.id, "-b"], { timeout: 240000 });

  if (!headless) {
    await run("open", ["-a", "Simulator", "--args", "-CurrentDeviceUDID", sim.id]);
  }

  const booted = (await listIosSimulators()).find((s) => s.id === sim.id);
  return booted || { ...sim, state: "Booted" };
}

/* ------------------------------- closing -------------------------------- */

// Emulators / simulators started by this run, closed again when the run ends.
const startedDevices = [];

async function waitUntilGone(serial, timeoutMs = 30000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const res = await adb(["devices"]);
    if (!res.stdout.split(/\r?\n/).some((l) => l.trim().startsWith(`${serial}\t`) || l.trim().startsWith(`${serial} `))) {
      return true;
    }
    await sleep(1000);
  }
  return false;
}

async function closeEmulator({ id, name, pid }) {
  // the normal shutdown of the emulator
  await adb(["-s", id, "emu", "kill"], { timeout: 15000 });

  if (!(await waitUntilGone(id))) {
    // only the emulator process this run started is stopped by force
    if (pid) killTree(pid);
    else return false;
  }

  console.log(`🧹 Closed emulator "${name || id}".`);
  return true;
}

async function closeSimulator({ id, name }) {
  const res = await run("xcrun", ["simctl", "shutdown", id], { timeout: 60000 });
  if (res.ok) console.log(`🧹 Closed simulator "${name || id}".`);
  return res.ok;
}

/**
 * Closes emulators / simulators after the run.
 *   "started" (default)  only the ones this run started
 *   "all"                every running emulator / simulator (real devices are never touched)
 *   "none"               keep everything open
 */
async function closeDevices(mode = "started") {
  if (mode === "none") return;

  const targets = [...startedDevices];

  if (mode === "all") {
    const running = await discoverDevices();
    for (const d of running) {
      if (d.type === "real" || targets.some((t) => t.id === d.id)) continue;
      targets.push({ platform: d.platform, id: d.id, name: d.name });
    }
  }

  startedDevices.length = 0;

  for (const target of targets) {
    try {
      if (target.platform === "android") await closeEmulator(target);
      else await closeSimulator(target);
    } catch (err) {
      console.warn(`Could not close "${target.name || target.id}": ${err.message}`);
    }
  }
}

/* -------------------------------- public -------------------------------- */

/**
 * Everything that is connected / running right now.
 * @param {{platform?: string}} options
 */
async function discoverDevices({ platform } = {}) {
  const wantAndroid = !platform || platform === "android";
  const wantIos = !platform || platform === "ios";

  const [android, simulators, real] = await Promise.all([
    wantAndroid ? listAndroidDevices() : [],
    wantIos ? listIosSimulators() : [],
    wantIos ? listIosRealDevices() : [],
  ]);

  const devices = [...android, ...simulators, ...real];
  devices.problems = android.problems || [];
  return devices;
}

function describe(device) {
  const os = device.platform === "android" ? "Android" : "iOS";
  const type =
    device.type === "real" ? "real device" : device.type === "simulator" ? "simulator" : "emulator";
  return `${device.name}  (${os} ${device.osVersion || "?"}, ${type}, ${device.id})`;
}

module.exports = {
  discoverDevices,
  listAndroidDevices,
  listAvds,
  listAvdDetails,
  versionMatches,
  bootAvd,
  listIosSimulators,
  listIosRealDevices,
  bootSimulator,
  closeDevices,
  androidSdkRoot,
  adbPath,
  emulatorPath,
  describe,
  run,
};
