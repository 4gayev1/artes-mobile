const { spawn, spawnSync, execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { moduleConfig } = require("../imports/commons");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const DRIVERS = { android: "uiautomator2", ios: "xcuitest" };

/** Appium that ships with artes-mobile, or the one installed globally. */
function appiumCommand() {
  try {
    const pkgPath = require.resolve("appium/package.json", {
      paths: [moduleConfig.modulePath, moduleConfig.projectPath],
    });
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
    const bin = typeof pkg.bin === "string" ? pkg.bin : pkg.bin?.appium;
    if (bin) return { cmd: process.execPath, prefix: [path.join(path.dirname(pkgPath), bin)] };
  } catch {
    // not installed locally
  }

  return { cmd: process.platform === "win32" ? "appium.cmd" : "appium", prefix: [], shell: true };
}

/**
 * Drivers live in one place for every Appium on this machine. Without this, an Appium that is
 * installed inside a project looks for its drivers in that project and finds none.
 */
function appiumEnv() {
  return {
    ...process.env,
    APPIUM_HOME: process.env.APPIUM_HOME || path.join(os.homedir(), ".appium"),
  };
}

function appiumSync(args, options = {}) {
  const { cmd, prefix, shell } = appiumCommand();
  return spawnSync(cmd, [...prefix, ...args], {
    encoding: "utf8",
    shell: Boolean(shell),
    windowsHide: true,
    env: appiumEnv(),
    ...options,
  });
}

function appiumVersion() {
  const res = appiumSync(["--version"], { timeout: 30000 });
  return res.status === 0 ? res.stdout.trim().split(/\r?\n/).pop() : null;
}

function installedDrivers() {
  const res = appiumSync(["driver", "list", "--installed", "--json"], { timeout: 60000 });
  const text = `${res.stdout || ""}`;
  const start = text.indexOf("{");
  if (start < 0) return {};
  try {
    return JSON.parse(text.slice(start));
  } catch {
    return {};
  }
}

/** Installs the Appium drivers that the selected platforms need (once). */
function ensureDrivers(platforms) {
  const have = installedDrivers();

  for (const platform of new Set(platforms)) {
    const driver = DRIVERS[platform];
    if (!driver || have[driver]) continue;

    console.log(`📦 Installing the Appium "${driver}" driver (first run only)...`);
    const res = appiumSync(["driver", "install", driver], {
      stdio: "inherit",
      timeout: 15 * 60 * 1000,
    });

    if (res.status !== 0) {
      throw new Error(
        `Could not install the Appium "${driver}" driver. Install it manually: appium driver install ${driver}`,
      );
    }
  }
}

async function isRunning(url) {
  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/status`, {
      signal: AbortSignal.timeout(3000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function killTree(child) {
  if (!child || child.killed || child.exitCode !== null) return;

  try {
    if (process.platform === "win32") {
      execFileSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
        stdio: "ignore",
        windowsHide: true,
      });
    } else {
      child.kill("SIGTERM");
    }
  } catch {
    // already gone
  }
}

/**
 * Makes sure an Appium server answers on `url`.
 * Reuses a running server, otherwise starts one and returns a stop() function.
 */
async function startAppium({ url, autoStart = true, platforms = [], args = [] }) {
  const parsed = new URL(url);

  if (await isRunning(url)) {
    console.log(`🔌 Using the Appium server that is already running at ${url}`);
    return { url, started: false, stop: () => {} };
  }

  const isLocal = ["127.0.0.1", "localhost", "::1", "[::1]"].includes(parsed.hostname);

  if (!autoStart || !isLocal) {
    throw new Error(
      `No Appium server answers at ${url}. ` +
        (isLocal
          ? 'Start it with "appium", or let artes-mobile start it ("appium": { autoStart: true }).'
          : "Check the URL and that the server is reachable."),
    );
  }

  ensureDrivers(platforms);

  const serverArgs = [
    "server",
    "--port",
    parsed.port || "4723",
    "--log-timestamp",
    "--log-no-colors",
  ];

  if (platforms.includes("android")) {
    serverArgs.push("--allow-insecure", "uiautomator2:adb_shell");
  }
  serverArgs.push(...args);

  fs.mkdirSync(moduleConfig.workPath, { recursive: true });
  const logPath = path.join(moduleConfig.workPath, "appium.log");
  const logFd = fs.openSync(logPath, "w");

  const { cmd, prefix, shell } = appiumCommand();
  console.log(`🔌 Starting Appium server on ${url} ...`);

  const child = spawn(cmd, [...prefix, ...serverArgs], {
    stdio: ["ignore", logFd, logFd],
    shell: Boolean(shell),
    windowsHide: true,
    env: appiumEnv(),
  });

  let exited = false;
  child.on("exit", () => (exited = true));
  child.on("error", () => (exited = true));

  const end = Date.now() + 90000;
  while (Date.now() < end) {
    if (await isRunning(url)) {
      const stop = () => killTree(child);
      process.on("exit", stop);
      return { url, started: true, stop, logPath };
    }

    if (exited) break;
    await sleep(1000);
  }

  killTree(child);
  const tail = fs.existsSync(logPath)
    ? fs.readFileSync(logPath, "utf8").split(/\r?\n/).slice(-15).join("\n")
    : "";
  throw new Error(`Appium server did not start.\n${tail}`);
}

module.exports = {
  startAppium,
  ensureDrivers,
  appiumVersion,
  installedDrivers,
  isRunning,
};
