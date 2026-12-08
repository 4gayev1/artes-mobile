const readline = require("readline");
const {
  discoverDevices,
  listAvdDetails,
  bootAvd,
  listIosSimulators,
  bootSimulator,
  versionMatches,
  describe,
} = require("./deviceDiscovery");
const { run, listAndroidDevices } = require("./deviceDiscovery");
const { findAndroidProfile, findIosProfile, createAvd, createSimulator } = require("./virtualDevices");

// "Pixel 8", "pixel_8" and "Pixel_8_API_37" all compare alike
const loose = (s) => String(s || "").toLowerCase().replace(/[\s_()-]+/g, "");

/** Boots the AVD, or returns it when it is already running. */
async function bootOrReuse(avdName, { headless }) {
  const running = (await listAndroidDevices()).find((d) => norm(d.avd) === norm(avdName));
  return running || bootAvd(avdName, { headless });
}

const isMac = process.platform === "darwin";
const norm = (s) => String(s || "").trim().toLowerCase();

function toList(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  return String(value)
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
}

function matchDevices(devices, request) {
  const r = norm(request);

  const byId = devices.filter((d) => norm(d.id) === r);
  if (byId.length) return byId;

  const exactName = devices.filter((d) => [d.name, d.model, d.avd].map(norm).includes(r));
  if (exactName.length) return exactName;

  // "Pixel 8" = the AVD "Pixel_8_API_37" (created from the profile), not "Pixel_8a_API_37"
  const close = devices.filter((d) =>
    [d.name, d.model, d.avd].some((v) => loose(r) && (loose(v) === loose(r) || loose(v).startsWith(`${loose(r)}api`))),
  );
  if (close.length) return close;

  return devices.filter((d) => [d.id, d.name, d.model, d.avd].some((v) => norm(v).includes(r)));
}

const osName = (platform) => (platform === "ios" ? "iOS" : "Android");

function printDevices(devices, indent = "  ") {
  devices.forEach((d, i) => console.log(`${indent}${i + 1}) ${describe(d)}`));
}

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) =>
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    }),
  );
}

async function promptForDevices(devices, { multiple = true } = {}) {
  console.log(`\nMore than one device is available:`);
  printDevices(devices);
  console.log("");

  for (;;) {
    const answer = await ask(
      multiple
        ? `Choose a device (number), several (1,2) or "all": `
        : `Choose a device (number): `,
    );

    if (multiple && answer.toLowerCase() === "all") return devices;

    const picks = answer
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= devices.length);

    if (picks.length > 0 && (multiple || picks.length === 1)) {
      return [...new Set(picks)].map((n) => devices[n - 1]);
    }

    console.log("Invalid choice, try again.");
  }
}

/**
 * Starts the emulator / simulator with this name (or UDID). When none exists but the name is a
 * device profile from docs/devices.md ("Pixel 8", "iPhone 15"), it is created first.
 */
async function tryBoot(request, { platform, osVersion, headless }) {
  if (!platform || platform === "android") {
    const avd = (await listAvdDetails()).find((a) => norm(a.name) === norm(request));
    if (avd) return bootOrReuse(avd.name, { headless });

    const profile = findAndroidProfile(request);
    if (profile) {
      // an emulator of this profile that exists already ("Medium_Phone_API_37.0" from Android Studio)
      const existing = (await listAvdDetails())
        .filter((a) => [profile.name, profile.id].some((n) => loose(a.name).startsWith(`${loose(n)}api`)))
        .filter((a) => versionMatches(osVersion, a.osVersion, a.api))
        .sort((a, b) => (b.api || 0) - (a.api || 0))[0];
      if (existing) return bootOrReuse(existing.name, { headless });

      const name = createAvd({ profile, osVersion, versionMatches });
      return bootOrReuse(name, { headless });
    }
  }

  if (isMac && (!platform || platform === "ios")) {
    const sims = (await listIosSimulators({ onlyBooted: false })).filter((s) =>
      versionMatches(osVersion, s.osVersion),
    );
    const sim = sims.find((s) => norm(s.name) === norm(request) || norm(s.id) === norm(request));
    if (sim) return bootSimulator(sim.id, { headless });

    const profile = findIosProfile(request);
    if (profile) {
      const udid = await createSimulator({ profile, osVersion, run, versionMatches });
      return bootSimulator(udid, { headless });
    }
  }

  return null;
}

const compareVersions = (a, b) => {
  const pa = String(a || "0").split(/[.L]/).map(Number);
  const pb = String(b || "0").split(/[.L]/).map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d;
  }
  return 0;
};

/**
 * Nothing suitable is connected: start an emulator (Android) or simulator (iOS) of the
 * chosen OS. With osVersion the matching one is started, without it the newest one.
 */
async function bootVirtualDevice({ platform, osVersion, headless, exclude = [], profile }) {
  const platforms = platform ? [platform] : ["android", ...(isMac ? ["ios"] : [])];
  const available = [];
  let createError;

  for (const p of platforms) {
    if (p === "android") {
      const avds = (await listAvdDetails())
        .filter((a) => !exclude.some((x) => norm(x) === norm(a.name)))
        .filter((a) => versionMatches(osVersion, a.osVersion, a.api))
        .sort((a, b) => (b.api || 0) - (a.api || 0));

      if (avds.length > 0) {
        const avd = avds[0];
        console.log(
          `📱 No ${osVersion ? `Android ${osVersion} ` : "Android "}device is connected. ` +
            `Starting emulator "${avd.name}" (Android ${avd.osVersion || "?"})...`,
        );
        return bootAvd(avd.name, { headless });
      }

      // no emulator to start: create one (new machine, or an OS version without an emulator yet)
      try {
        const base = findAndroidProfile(profile || "medium_phone") || findAndroidProfile("medium_phone");
        const running = (await listAndroidDevices()).map((d) => d.avd);
        for (let copy = 1; copy <= 8; copy++) {
          const name = createAvd({ profile: base, osVersion, versionMatches, copy });
          if (exclude.some((x) => norm(x) === norm(name)) || running.some((r) => norm(r) === norm(name))) continue;
          console.log(`📱 No ${osVersion ? `Android ${osVersion} ` : "Android "}emulator to start. Starting "${name}"...`);
          return bootAvd(name, { headless });
        }
      } catch (err) {
        createError = err;
      }

      available.push(
        ...(await listAvdDetails()).map(
          (a) => `  - ${a.name} (Android ${a.osVersion || "?"}${a.api ? `, API ${a.api}` : ""})`,
        ),
      );
    }

    if (p === "ios") {
      if (!isMac) continue;

      const sims = (await listIosSimulators({ onlyBooted: false }))
        .filter((s) => s.state !== "Booted" && !exclude.some((x) => norm(x) === norm(s.id)))
        .filter((s) => versionMatches(osVersion, s.osVersion))
        .sort((a, b) => {
          // newest iOS first, iPhones before iPads
          const byVersion = compareVersions(b.osVersion, a.osVersion);
          if (byVersion) return byVersion;
          return Number(/iphone/i.test(b.name)) - Number(/iphone/i.test(a.name));
        });

      if (sims.length > 0) {
        const sim = sims[0];
        console.log(
          `📱 No ${osVersion ? `iOS ${osVersion} ` : "iOS "}device is connected. ` +
            `Starting simulator "${sim.name}" (iOS ${sim.osVersion})...`,
        );
        return bootSimulator(sim.id, { headless });
      }

      available.push(
        ...(await listIosSimulators({ onlyBooted: false }))
          .slice(0, 20)
          .map((s) => `  - ${s.name} (iOS ${s.osVersion})`),
      );
    }
  }

  if (platform === "ios" && !isMac) {
    throw new Error("iOS simulators can only run on macOS (Xcode is required).");
  }

  const what = `${platform ? osName(platform) : "Android/iOS"}${osVersion ? ` ${osVersion}` : ""}`;
  const hint =
    !platform || platform === "android"
      ? `\nCreate an emulator in Android Studio (Device Manager), or from the command line:\n` +
        `  sdkmanager "system-images;android-<API>;google_apis;x86_64"\n` +
        `  avdmanager create avd -n Pixel_API_<API> -k "system-images;android-<API>;google_apis;x86_64" -d pixel_7`
      : `\nAdd a simulator runtime in Xcode > Settings > Platforms.`;

  if (createError) throw createError;

  throw new Error(
    `No ${what} device is connected and no ${what} emulator/simulator exists to start.` +
      (available.length ? `\nAvailable:\n${available.join("\n")}` : "") +
      hint,
  );
}

/**
 * Decides which device(s) the run is going to use.
 *
 * Order:
 *   1. --device / `device` in config  (name, model, UDID/serial, part of them, "all", or a list)
 *   2. `avd` / `simulator` in config  (started when not running yet)
 *   3. the connected devices of the chosen OS (and OS version):
 *        one  -> used
 *        many -> the tester chooses (no TTY -> error)
 *        none -> an emulator / simulator of that OS (and version) is started
 */
async function selectDevices({
  platform,
  osVersion,
  count = 1,
  device,
  avd,
  simulator,
  headless = false,
  interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY),
} = {}) {
  const allDevices = await discoverDevices({ platform });
  const devices = allDevices.filter((d) => versionMatches(osVersion, d.osVersion, d.api));
  const requests = toList(device);
  const selected = [];

  const add = (d) => {
    if (d && !selected.some((s) => s.id === d.id)) selected.push(d);
  };

  if (requests.length > 0) {
    for (const request of requests) {
      if (norm(request) === "all") {
        devices.forEach(add);
        continue;
      }

      const matches = matchDevices(devices, request);

      if (matches.length === 1) {
        add(matches[0]);
      } else if (matches.length > 1) {
        if (!interactive) {
          throw new Error(
            `"${request}" matches more than one device. Use a more exact name or the device id:\n` +
              matches.map((d) => `  - ${describe(d)}`).join("\n"),
          );
        }
        console.log(`\n"${request}" matches more than one device.`);
        (await promptForDevices(matches, { multiple: false })).forEach(add);
      } else {
        const booted = await tryBoot(request, { platform, osVersion, headless });
        if (!booted) {
          throw new Error(
            `No device or emulator matches "${request}".\n` +
              (allDevices.length
                ? `Connected devices:\n${allDevices.map((d) => `  - ${describe(d)}`).join("\n")}`
                : "No device is connected.") +
              `\nRun "artes-mobile devices" to see everything that is available.`,
          );
        }
        add(booted);
      }
    }

    if (selected.length === 0 && requests.some((r) => norm(r) === "all")) {
      add(await bootVirtualDevice({ platform, osVersion, headless }));
    }

    return selected;
  }

  // configured virtual device
  const wanted = [];
  if (avd && (!platform || platform === "android")) wanted.push(avd);
  if (simulator && (!platform || platform === "ios")) wanted.push(simulator);

  if (wanted.length > 0) {
    for (const name of wanted) {
      const running = matchDevices(allDevices, name).filter(
        (d) => norm(d.avd) === norm(name) || norm(d.name) === norm(name) || norm(d.id) === norm(name),
      );

      if (running.length > 0) {
        add(running[0]);
        continue;
      }

      const booted = await tryBoot(name, { platform, osVersion, headless });
      if (!booted) {
        throw new Error(
          `"${name}" is not running and no emulator/simulator with this name exists. ` +
            `Run "artes-mobile devices" to see the available ones.`,
        );
      }
      add(booted);
    }

    return selected;
  }

  // --parallel N: use N devices without asking, real devices first, start emulators for the rest
  if (count > 1) {
    const ordered = [...devices].sort((a, b) => Number(b.type === "real") - Number(a.type === "real"));
    const picked = ordered.slice(0, count);

    while (picked.length < count) {
      try {
        picked.push(
          await bootVirtualDevice({
            platform,
            osVersion,
            headless,
            exclude: picked.map((d) => d.avd || d.id),
          }),
        );
      } catch {
        break; // no more emulators / simulators to start
      }
    }

    if (picked.length === 0) return [await bootVirtualDevice({ platform, osVersion, headless })];

    return picked; // fewer than count: the run warns and uses what is there
  }

  if (devices.length === 0) {
    if (osVersion && allDevices.length > 0) {
      console.log(
        `Connected devices do not run ${platform ? osName(platform) + " " : ""}${osVersion}:\n` +
          allDevices.map((d) => `  - ${describe(d)}`).join("\n"),
      );
    }
    return [await bootVirtualDevice({ platform, osVersion, headless })];
  }

  if (devices.length === 1) return devices;

  if (!interactive) {
    throw new Error(
      `${devices.length} devices are connected, tests can not decide which one to use:\n` +
        devices.map((d) => `  - ${describe(d)}`).join("\n") +
        `\nChoose one with --device "<name or id>" (or "all"), or set "device" in artes.config.js.`,
    );
  }

  return promptForDevices(devices);
}

module.exports = { selectDevices, matchDevices, toList, bootVirtualDevice };
