const {
  discoverDevices,
  listAvds,
  listIosSimulators,
  androidSdkRoot,
  adbPath,
  emulatorPath,
  describe,
  run,
} = require("../controller/deviceDiscovery");
const { appiumVersion, installedDrivers } = require("../contextManager/appiumServer");

const isMac = process.platform === "darwin";

async function listDevices() {
  const devices = await discoverDevices();

  console.log("\nConnected devices and running emulators / simulators:");
  if (devices.length === 0) {
    console.log("  (none)");
  } else {
    devices.forEach((d, i) => console.log(`  ${i + 1}) ${describe(d)}`));
  }

  for (const problem of devices.problems || []) {
    console.log(
      `  ! ${problem.serial} is "${problem.state}"` +
        (problem.state === "unauthorized" ? " - accept the USB debugging prompt on the phone" : ""),
    );
  }

  const avds = await listAvds();
  const running = new Set(devices.map((d) => d.avd).filter(Boolean));
  const stopped = avds.filter((a) => !running.has(a));

  if (stopped.length > 0) {
    console.log("\nAndroid emulators that can be started (use --device <name> or --avd <name>):");
    stopped.forEach((a) => console.log(`  - ${a}`));
  }

  if (isMac) {
    const sims = (await listIosSimulators({ onlyBooted: false })).filter((s) => s.state !== "Booted");
    if (sims.length > 0) {
      console.log("\niOS simulators that can be started (use --device <name> or --simulator <name>):");
      sims.slice(0, 30).forEach((s) => console.log(`  - ${s.name} (iOS ${s.osVersion}, ${s.id})`));
      if (sims.length > 30) console.log(`  ... and ${sims.length - 30} more`);
    }
  }

  console.log("");
}

const ok = (text) => console.log(`  [ok]  ${text}`);
const bad = (text, hint) => {
  console.log(`  [!!]  ${text}`);
  if (hint) console.log(`        ${hint}`);
};
const info = (text) => console.log(`  [..]  ${text}`);

async function doctor() {
  console.log("\nArtes Mobile doctor\n");

  const [major, minor] = process.versions.node.split(".").map(Number);
  major > 20 || (major === 20 && minor >= 19)
    ? ok(`Node.js ${process.versions.node}`)
    : bad(`Node.js ${process.versions.node}`, "Appium 3 needs Node.js 20.19 or newer.");

  const java = await run("java", ["-version"]);
  const javaText = `${java.stderr}${java.stdout}`.split(/\r?\n/)[0];
  java.ok
    ? ok(`Java: ${javaText}`)
    : bad("Java was not found", 'Needed for the Allure report ("-r"). Install a JDK 11+ and set JAVA_HOME.');

  console.log("\nAndroid");
  const sdk = androidSdkRoot();
  sdk
    ? ok(`Android SDK: ${sdk}`)
    : bad("Android SDK was not found", "Set ANDROID_HOME to the SDK folder (Android Studio > SDK Manager).");

  const adb = await run(adbPath(), ["version"]);
  adb.ok
    ? ok(adb.stdout.split(/\r?\n/)[0])
    : bad("adb was not found", "Install the Android SDK Platform-Tools and add them to PATH / ANDROID_HOME.");

  const emulator = await run(emulatorPath(), ["-version"], { timeout: 20000 });
  emulator.ok ? ok("Android emulator is installed") : info("Android emulator is not installed (real devices still work)");

  const avds = await listAvds();
  avds.length ? ok(`Emulators (AVD): ${avds.join(", ")}`) : info("No Android emulator is created yet");

  console.log("\nAppium");
  const version = appiumVersion();
  version
    ? ok(`Appium ${version}`)
    : bad("Appium was not found", "It is installed with artes-mobile: run npm install in your project.");

  if (version) {
    const drivers = installedDrivers();
    drivers.uiautomator2
      ? ok(`Driver uiautomator2 ${drivers.uiautomator2.version || ""}`)
      : info("Driver uiautomator2 will be installed on the first Android run (appium driver install uiautomator2)");

    if (isMac) {
      drivers.xcuitest
        ? ok(`Driver xcuitest ${drivers.xcuitest.version || ""}`)
        : info("Driver xcuitest will be installed on the first iOS run (appium driver install xcuitest)");
    }
  }

  console.log("\niOS");
  if (!isMac) {
    info("iOS testing needs a Mac with Xcode. On this machine only Android and API tests can run.");
  } else {
    const xcode = await run("xcodebuild", ["-version"]);
    xcode.ok
      ? ok(xcode.stdout.split(/\r?\n/).slice(0, 2).join(", "))
      : bad("Xcode was not found", "Install Xcode from the App Store and run: sudo xcode-select -s /Applications/Xcode.app");

    const simctl = await run("xcrun", ["simctl", "help"]);
    simctl.ok ? ok("Simulators are available (simctl)") : bad("simctl is not available");

    const idevice = await run("idevice_id", ["-l"], { timeout: 8000 });
    idevice.ok
      ? ok("libimobiledevice is installed")
      : info("libimobiledevice is not installed (brew install libimobiledevice) - real devices are then found with xctrace");
  }

  console.log("");
}

/* --------------------------------- apps ---------------------------------- */

const isAppiumHelper = (id) => /^io\.appium\./.test(id) || /WebDriverAgentRunner/i.test(id);

async function androidApps(device, all) {
  const adb = (args) => run(adbPath(), ["-s", device.id, ...args], { timeout: 20000 });

  // "topResumedActivity=ActivityRecord{... u0 com.example.shop/.MainActivity t12}"
  const activities = await adb(["shell", "dumpsys", "activity", "activities"]);
  const focus = activities.stdout.match(
    /(?:topResumedActivity|mResumedActivity|ResumedActivity)[=:][^\n]*?\s([\w.]+)\/([\w.$]+)/,
  );

  const list = await adb(["shell", "pm", "list", "packages", ...(all ? [] : ["-3"])]);
  const installed = list.stdout
    .split(/\r?\n/)
    .map((l) => l.replace(/^package:/, "").trim())
    .filter((id) => id && !isAppiumHelper(id))
    .sort();

  return { current: focus ? focus[1] : "", installed };
}

async function iosSimulatorApps(device, all) {
  const res = await run("xcrun", ["simctl", "listapps", device.id], { timeout: 20000 });
  const installed = [];

  // blocks like:  "com.example.shop" = { ApplicationType = User; CFBundleDisplayName = Shop; ... };
  for (const block of res.stdout.split(/\n\s{4}"/).slice(1)) {
    const id = block.slice(0, block.indexOf('"'));
    const type = block.match(/ApplicationType = (\w+)/)?.[1];
    const name = block.match(/CFBundleDisplayName = "?([^";]+)"?;/)?.[1];
    if (!id || isAppiumHelper(id) || (!all && type !== "User")) continue;
    installed.push(name ? `${id}  (${name})` : id);
  }

  const running = await run("xcrun", ["simctl", "spawn", device.id, "launchctl", "list"], { timeout: 20000 });
  const current = (running.stdout.match(/UIKitApplication:([\w.-]+)\[/g) || [])
    .map((m) => m.slice("UIKitApplication:".length, -1))
    .filter((id) => !isAppiumHelper(id) && !id.startsWith("com.apple.") )
    .pop();

  return { current: current || "", installed: installed.sort() };
}

async function iosRealApps(device) {
  const res = await run("ideviceinstaller", ["-u", device.id, "-l"], { timeout: 30000 });
  if (!res.ok) {
    return { current: "", installed: [], hint: "Install libimobiledevice / ideviceinstaller to list the apps: brew install ideviceinstaller" };
  }

  const installed = res.stdout
    .split(/\r?\n/)
    .slice(1)
    .map((l) => l.split(",").map((s) => s.trim().replace(/^"|"$/g, "")))
    .filter(([id]) => id && !isAppiumHelper(id))
    .map(([id, , name]) => (name ? `${id}  (${name})` : id))
    .sort();

  return { current: "", installed };
}

/**
 * Shows the app id of the app that is open on each device, so the tester can copy it into the config,
 * and the apps that are installed.
 */
async function listApps({ all = false } = {}) {
  const devices = await discoverDevices();

  if (devices.length === 0) {
    console.log('\nNo device is connected. Connect a device or start an emulator / simulator, then run "artes-mobile apps" again.\n');
    return;
  }

  for (const device of devices) {
    console.log(`\n${describe(device)}`);

    const result =
      device.platform === "android"
        ? await androidApps(device, all)
        : device.type === "simulator"
          ? await iosSimulatorApps(device, all)
          : await iosRealApps(device);

    if (result.current) {
      console.log(`  App open on the screen:  ${result.current}`);
      console.log(`  Use it in artes.config.js:  app: "${result.current}",`);
    } else if (device.platform === "android") {
      console.log("  No app is open on the screen.");
    }

    if (result.hint) console.log(`  ${result.hint}`);

    if (result.installed.length > 0) {
      console.log(`  Installed apps${all ? "" : " (without system apps, --all shows every app)"}:`);
      result.installed.forEach((id) => console.log(`    - ${id}`));
    } else if (!result.hint) {
      console.log(`  No ${all ? "" : "user "}apps are installed.`);
    }
  }

  console.log('\nTip: open your app on the device and run "artes-mobile apps" - the app on the screen is shown first.\n');
}

/** Every device profile that can be used with --device / device: (created on first use). */
async function listProfiles() {
  const { ANDROID_PROFILES, IOS_PROFILES, installedSystemImages } = require("../controller/virtualDevices");

  console.log("\n📱 Android emulator profiles (artes-mobile creates the emulator on first use):\n");
  const groups = { phone: "Phones", foldable: "Foldables", tablet: "Tablets" };
  for (const [type, title] of Object.entries(groups)) {
    console.log(`  ${title}`);
    for (const p of ANDROID_PROFILES.filter((x) => x.type === type)) {
      console.log(`    ${p.name.padEnd(18)} ${`${p.width}x${p.height}`.padEnd(10)} ${String(p.density).padStart(3)} dpi   --device "${p.name}"`);
    }
  }

  const images = installedSystemImages();
  console.log("\n  Installed Android versions (system images) for these emulators:");
  if (images.length === 0) console.log("    (none) - install one in Android Studio > SDK Manager");
  for (const i of images) console.log(`    Android ${i.osVersion.padEnd(4)} (API ${i.api})  ${i.tag} / ${i.abi}   --osVersion ${i.osVersion}`);

  console.log("\n📱 iOS simulators:");
  if (isMac) {
    const res = await run("xcrun", ["simctl", "list", "devicetypes", "-j"]);
    let types = [];
    try {
      types = JSON.parse(res.stdout).devicetypes.filter((t) => /iPhone|iPad/.test(t.name)).map((t) => t.name);
    } catch {
      // Xcode missing
    }
    (types.length ? types : IOS_PROFILES.map((p) => p.name)).forEach((n) => console.log(`    ${n.padEnd(28)} --device "${n}"`));
  } else {
    IOS_PROFILES.forEach((p) => console.log(`    ${p.name.padEnd(28)} --device "${p.name}"   (macOS only)`));
  }
  console.log("");
}

module.exports = { listDevices, doctor, listApps, listProfiles };
