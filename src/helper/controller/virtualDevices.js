/**
 * Creates Android emulators (AVDs) and iOS simulators from a device profile, so a tester can ask
 * for any phone from the list in docs/devices.md (--device "Pixel 8") without opening
 * Android Studio / Xcode first.
 *
 * Android: an AVD is a folder + two ini files, written here directly from the profile and an
 * installed system image (the Android command-line tools are not needed).
 * iOS:     xcrun simctl create <name> <device type> <runtime>
 */
const fs = require("fs");
const os = require("os");
const path = require("path");

/* ----------------------------- device profiles ---------------------------- */

// The hardware profiles of Android Studio's Device Manager (screen in pixels, density in dpi).
const ANDROID_PROFILES = [
  // Generic
  { id: "small_phone", name: "Small Phone", width: 720, height: 1280, density: 320, type: "phone" },
  { id: "medium_phone", name: "Medium Phone", width: 1080, height: 2400, density: 420, type: "phone" },
  { id: "medium_tablet", name: "Medium Tablet", width: 2560, height: 1600, density: 320, type: "tablet" },
  // Pixel phones
  { id: "pixel_9_pro_xl", name: "Pixel 9 Pro XL", width: 1344, height: 2992, density: 480, type: "phone" },
  { id: "pixel_9_pro", name: "Pixel 9 Pro", width: 1280, height: 2856, density: 480, type: "phone" },
  { id: "pixel_9", name: "Pixel 9", width: 1080, height: 2424, density: 420, type: "phone" },
  { id: "pixel_9_pro_fold", name: "Pixel 9 Pro Fold", width: 2076, height: 2152, density: 390, type: "foldable" },
  { id: "pixel_8_pro", name: "Pixel 8 Pro", width: 1344, height: 2992, density: 480, type: "phone" },
  { id: "pixel_8", name: "Pixel 8", width: 1080, height: 2400, density: 420, type: "phone" },
  { id: "pixel_8a", name: "Pixel 8a", width: 1080, height: 2400, density: 420, type: "phone" },
  { id: "pixel_fold", name: "Pixel Fold", width: 2208, height: 1840, density: 420, type: "foldable" },
  { id: "pixel_7_pro", name: "Pixel 7 Pro", width: 1440, height: 3120, density: 560, type: "phone" },
  { id: "pixel_7", name: "Pixel 7", width: 1080, height: 2400, density: 420, type: "phone" },
  { id: "pixel_7a", name: "Pixel 7a", width: 1080, height: 2400, density: 420, type: "phone" },
  { id: "pixel_6_pro", name: "Pixel 6 Pro", width: 1440, height: 3120, density: 560, type: "phone" },
  { id: "pixel_6", name: "Pixel 6", width: 1080, height: 2400, density: 420, type: "phone" },
  { id: "pixel_6a", name: "Pixel 6a", width: 1080, height: 2400, density: 420, type: "phone" },
  { id: "pixel_5", name: "Pixel 5", width: 1080, height: 2340, density: 440, type: "phone" },
  { id: "pixel_4_xl", name: "Pixel 4 XL", width: 1440, height: 3040, density: 560, type: "phone" },
  { id: "pixel_4", name: "Pixel 4", width: 1080, height: 2280, density: 440, type: "phone" },
  { id: "pixel_4a", name: "Pixel 4a", width: 1080, height: 2340, density: 440, type: "phone" },
  { id: "pixel_3a_xl", name: "Pixel 3a XL", width: 1080, height: 2160, density: 400, type: "phone" },
  { id: "pixel_3a", name: "Pixel 3a", width: 1080, height: 2220, density: 440, type: "phone" },
  { id: "pixel_3_xl", name: "Pixel 3 XL", width: 1440, height: 2960, density: 560, type: "phone" },
  { id: "pixel_3", name: "Pixel 3", width: 1080, height: 2160, density: 440, type: "phone" },
  { id: "pixel_2_xl", name: "Pixel 2 XL", width: 1440, height: 2880, density: 560, type: "phone" },
  { id: "pixel_2", name: "Pixel 2", width: 1080, height: 1920, density: 420, type: "phone" },
  { id: "pixel_xl", name: "Pixel XL", width: 1440, height: 2560, density: 560, type: "phone" },
  { id: "pixel", name: "Pixel", width: 1080, height: 1920, density: 420, type: "phone" },
  // Pixel tablet
  { id: "pixel_tablet", name: "Pixel Tablet", width: 2560, height: 1600, density: 320, type: "tablet" },
  { id: "pixel_c", name: "Pixel C", width: 2560, height: 1800, density: 320, type: "tablet" },
  // Nexus
  { id: "nexus_6p", name: "Nexus 6P", width: 1440, height: 2560, density: 560, type: "phone" },
  { id: "nexus_6", name: "Nexus 6", width: 1440, height: 2560, density: 560, type: "phone" },
  { id: "nexus_5x", name: "Nexus 5X", width: 1080, height: 1920, density: 420, type: "phone" },
  { id: "nexus_5", name: "Nexus 5", width: 1080, height: 1920, density: 480, type: "phone" },
  { id: "nexus_9", name: "Nexus 9", width: 2048, height: 1536, density: 320, type: "tablet" },
  { id: "nexus_7_2013", name: "Nexus 7 (2013)", width: 1200, height: 1920, density: 320, type: "tablet" },
  { id: "nexus_10", name: "Nexus 10", width: 2560, height: 1600, density: 320, type: "tablet" },
];

// iPhone / iPad simulator device types (the ones Xcode 15-16 ship). The real list depends on
// the installed Xcode: "artes-mobile devices --profiles" on a Mac shows it.
const IOS_PROFILES = [
  "iPhone 16 Pro Max", "iPhone 16 Pro", "iPhone 16 Plus", "iPhone 16", "iPhone 16e",
  "iPhone 15 Pro Max", "iPhone 15 Pro", "iPhone 15 Plus", "iPhone 15",
  "iPhone 14 Pro Max", "iPhone 14 Pro", "iPhone 14 Plus", "iPhone 14",
  "iPhone 13 Pro Max", "iPhone 13 Pro", "iPhone 13", "iPhone 13 mini",
  "iPhone 12 Pro Max", "iPhone 12 Pro", "iPhone 12", "iPhone 12 mini",
  "iPhone 11 Pro Max", "iPhone 11 Pro", "iPhone 11",
  "iPhone SE (3rd generation)", "iPhone SE (2nd generation)",
  "iPad Pro 13-inch (M4)", "iPad Pro 11-inch (M4)", "iPad Air 13-inch (M2)", "iPad Air 11-inch (M2)",
  "iPad (10th generation)", "iPad mini (A17 Pro)", "iPad mini (6th generation)",
].map((name) => ({ id: name, name, type: name.startsWith("iPad") ? "tablet" : "phone" }));

const key = (s) => String(s || "").toLowerCase().replace(/[\s_()-]+/g, "");

function findAndroidProfile(request) {
  const k = key(request);
  return ANDROID_PROFILES.find((p) => key(p.id) === k || key(p.name) === k);
}

function findIosProfile(request) {
  const k = key(request);
  return IOS_PROFILES.find((p) => key(p.name) === k);
}

/* ------------------------------ system images ----------------------------- */

const { androidSdkRoot } = require("./deviceDiscovery");

const API_TO_VERSION = {
  21: "5.0", 22: "5.1", 23: "6", 24: "7.0", 25: "7.1", 26: "8.0", 27: "8.1", 28: "9",
  29: "10", 30: "11", 31: "12", 32: "12L", 33: "13", 34: "14", 35: "15", 36: "16",
};
const apiToVersion = (api) => API_TO_VERSION[api] || (api > 36 ? String(api - 20) : String(api));

// Play Store images first (closest to a real phone), then Google APIs, then plain AOSP
const TAG_ORDER = ["google_apis_playstore", "google_apis", "default", "aosp_atd", "google_atd"];
const HOST_ABI = os.arch() === "arm64" ? "arm64-v8a" : "x86_64";

/** Installed Android system images: [{ api, apiDir, tag, abi, osVersion, sysdir }] */
function installedSystemImages() {
  const sdk = androidSdkRoot();
  if (!sdk) return [];
  const root = path.join(sdk, "system-images");
  if (!fs.existsSync(root)) return [];

  const images = [];
  for (const apiDir of fs.readdirSync(root)) {
    const api = Number((apiDir.match(/^android-(\d+)/) || [])[1]);
    if (!api) continue;
    for (const tag of fs.readdirSync(path.join(root, apiDir))) {
      const tagPath = path.join(root, apiDir, tag);
      if (!fs.statSync(tagPath).isDirectory()) continue;
      for (const abi of fs.readdirSync(tagPath)) {
        const abiPath = path.join(tagPath, abi);
        if (!fs.existsSync(path.join(abiPath, "system.img"))) continue;
        images.push({
          api,
          apiDir,
          tag,
          abi,
          osVersion: apiToVersion(api),
          sysdir: path.join("system-images", apiDir, tag, abi) + path.sep,
        });
      }
    }
  }

  const tagRank = (tag) => (TAG_ORDER.includes(tag) ? TAG_ORDER.indexOf(tag) : TAG_ORDER.length);
  // newest Android first, then the CPU type of this machine, then Play Store > Google APIs > AOSP
  return images.sort(
    (a, b) =>
      b.api - a.api ||
      Number(b.abi === HOST_ABI) - Number(a.abi === HOST_ABI) ||
      tagRank(a.tag) - tagRank(b.tag),
  );
}

function avdHome() {
  if (process.env.ANDROID_AVD_HOME) return process.env.ANDROID_AVD_HOME;
  if (process.env.ANDROID_USER_HOME) return path.join(process.env.ANDROID_USER_HOME, "avd");
  if (process.env.ANDROID_SDK_HOME) return path.join(process.env.ANDROID_SDK_HOME, ".android", "avd");
  return path.join(os.homedir(), ".android", "avd");
}

/**
 * Creates an Android emulator from a profile and the best installed system image.
 * Returns the AVD name. Throws with the command to install a system image when none fits.
 */
function createAvd({ profile, osVersion, versionMatches, copy = 1 }) {
  const images = installedSystemImages().filter(
    (img) => !osVersion || versionMatches(osVersion, img.osVersion, img.api),
  );

  if (images.length === 0) {
    const api = osVersion && /^\d+$/.test(osVersion)
      ? Object.entries(API_TO_VERSION).find(([, v]) => v === osVersion)?.[0] || "<API>"
      : "<API>";
    throw new Error(
      `No Android ${osVersion || ""} system image is installed, so the "${profile.name}" emulator can not be created.\n` +
        `Install one in Android Studio (SDK Manager > SDK Platforms > "Show Package Details"), or:\n` +
        `  sdkmanager "system-images;android-${api};google_apis_playstore;${HOST_ABI}"`,
    );
  }

  const img = images[0];
  const name = `${profile.name.replace(/[^\w.-]+/g, "_")}_API_${img.api}${copy > 1 ? `_${copy}` : ""}`;
  const home = avdHome();
  const avdDir = path.join(home, `${name}.avd`);

  if (fs.existsSync(path.join(home, `${name}.ini`))) return name; // created earlier

  fs.mkdirSync(avdDir, { recursive: true });

  fs.writeFileSync(
    path.join(home, `${name}.ini`),
    [
      "avd.ini.encoding=UTF-8",
      `path=${avdDir}`,
      `path.rel=${path.join("avd", `${name}.avd`)}`,
      `target=${img.apiDir}`,
      "",
    ].join("\n"),
  );

  const playStore = img.tag === "google_apis_playstore";
  const config = {
    AvdId: name,
    "avd.ini.displayname": `${profile.name} API ${img.api}`,
    "avd.ini.encoding": "UTF-8",
    "abi.type": img.abi,
    "hw.cpu.arch": img.abi.startsWith("arm64") ? "arm64" : img.abi,
    "hw.cpu.ncore": Math.min(4, os.cpus().length),
    "hw.device.name": profile.id,
    "hw.device.manufacturer": "Google",
    "hw.lcd.width": profile.width,
    "hw.lcd.height": profile.height,
    "hw.lcd.density": profile.density,
    "hw.initialOrientation": profile.width > profile.height ? "landscape" : "portrait",
    "hw.ramSize": profile.type === "tablet" ? 3072 : 2048,
    "vm.heapSize": 256,
    "disk.dataPartition.size": "6G",
    "hw.keyboard": "yes",
    "hw.mainKeys": "no",
    "hw.gpu.enabled": "yes",
    "hw.gpu.mode": "auto",
    "hw.sdCard": "yes",
    "sdcard.size": "512M",
    "hw.camera.back": "virtualscene",
    "hw.camera.front": "emulated",
    "hw.accelerometer": "yes",
    "hw.gyroscope": "yes",
    "hw.gps": "yes",
    "hw.battery": "yes",
    "hw.audioInput": "yes",
    "image.sysdir.1": img.sysdir,
    "tag.id": img.tag,
    "tag.ids": img.tag,
    "PlayStore.enabled": playStore ? "true" : "false",
    target: img.apiDir,
    "fastboot.forceColdBoot": "no",
    "fastboot.forceFastBoot": "yes",
    showDeviceFrame: "no",
    "runtime.network.latency": "none",
    "runtime.network.speed": "full",
  };

  fs.writeFileSync(
    path.join(avdDir, "config.ini"),
    Object.entries(config).map(([k, v]) => `${k}=${v}`).join("\n") + "\n",
  );

  console.log(`📱 Created emulator "${name}" (${profile.name}, Android ${img.osVersion}, ${img.tag}).`);
  return name;
}

/* --------------------------------- iOS ----------------------------------- */

/** Creates an iOS simulator for the profile (and iOS version). Returns its UDID. */
async function createSimulator({ profile, osVersion, run, versionMatches }) {
  const types = await run("xcrun", ["simctl", "list", "devicetypes", "-j"]);
  const runtimes = await run("xcrun", ["simctl", "list", "runtimes", "-j"]);
  if (!types.ok || !runtimes.ok) throw new Error("xcrun simctl is not available (is Xcode installed?).");

  const type = (JSON.parse(types.stdout).devicetypes || []).find((t) => key(t.name) === key(profile.name));
  if (!type) throw new Error(`Xcode has no "${profile.name}" simulator. Run "artes-mobile devices --profiles" for the list.`);

  const runtime = (JSON.parse(runtimes.stdout).runtimes || [])
    .filter((r) => r.isAvailable && /iOS/i.test(r.name) && (!osVersion || versionMatches(osVersion, r.version)))
    .filter((r) => !r.supportedDeviceTypes || r.supportedDeviceTypes.some((t) => t.identifier === type.identifier))
    .sort((a, b) => String(b.version).localeCompare(String(a.version), undefined, { numeric: true }))[0];
  if (!runtime) {
    throw new Error(`No iOS ${osVersion || ""} runtime for "${profile.name}". Add it in Xcode > Settings > Components.`);
  }

  const res = await run("xcrun", ["simctl", "create", profile.name, type.identifier, runtime.identifier]);
  if (!res.ok) throw new Error(`Could not create the "${profile.name}" simulator: ${res.stderr.trim()}`);
  console.log(`📱 Created simulator "${profile.name}" (iOS ${runtime.version}).`);
  return res.stdout.trim();
}

module.exports = {
  ANDROID_PROFILES,
  IOS_PROFILES,
  findAndroidProfile,
  findIosProfile,
  installedSystemImages,
  createAvd,
  createSimulator,
};
