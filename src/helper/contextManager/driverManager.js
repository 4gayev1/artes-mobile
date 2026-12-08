const path = require("path");
const cucumberConfig = require("../../../cucumber.config.js");
const { context } = require("../../hooks/context");

// Capabilities which are part of the W3C standard and must not get the "appium:" prefix.
const W3C_CAPABILITIES = new Set([
  "platformName",
  "browserName",
  "browserVersion",
  "acceptInsecureCerts",
  "pageLoadStrategy",
  "proxy",
  "setWindowRect",
  "timeouts",
  "strictFileInteractability",
  "unhandledPromptBehavior",
  "webSocketUrl",
]);

let sharedSession; // used when reuseSession is enabled: { driver, device, appId }

const isUrl = (value) => /^https?:\/\//i.test(String(value));

function normalizeCapabilities(capabilities = {}) {
  const result = {};

  for (const [key, value] of Object.entries(capabilities)) {
    if (value === undefined || value === "") continue;
    result[key.includes(":") || W3C_CAPABILITIES.has(key) ? key : `appium:${key}`] = value;
  }

  return result;
}

/** The device of this Cucumber worker. Workers share the selected devices round-robin. */
function currentDevice() {
  const devices = cucumberConfig.mobile.devices;
  if (!devices || devices.length === 0) return null;

  const worker = Number(process.env.CUCUMBER_WORKER_ID || 0);
  const index = worker % devices.length;
  return { device: devices[index], index };
}

const { appFor } = require("../controller/appResolver");

/** { file } with an absolute path / URL, or { id } */
function resolveApp(app, platform) {
  const { file, id } = appFor(app, platform);
  if (id) return { id };
  if (!file) return {};
  if (isUrl(file) || path.isAbsolute(file)) return { file };
  return { file: path.resolve(require("../imports/commons").moduleConfig.projectPath, file) };
}

function buildCapabilities(device, index) {
  const m = cucumberConfig.mobile;
  const isAndroid = device.platform === "android";
  const app = resolveApp(m.app, device.platform);

  const base = isAndroid
    ? {
        platformName: "Android",
        "appium:automationName": "UiAutomator2",
        "appium:udid": device.id,
        "appium:deviceName": device.name,
        "appium:platformVersion": device.osVersion || undefined,
        "appium:systemPort": 8200 + index,
        "appium:autoGrantPermissions": true,
        "appium:ignoreHiddenApiPolicyError": true,
        "appium:uiautomator2ServerLaunchTimeout": 90000,
        // first run on a new machine: the helper apps are installed on a phone that is still busy
        "appium:uiautomator2ServerInstallTimeout": 120000,
        "appium:androidInstallTimeout": 180000,
        "appium:adbExecTimeout": 60000,
        "appium:newCommandTimeout": 300,
        "appium:appPackage": app.id,
        "appium:appActivity": app.id ? m.appActivity || undefined : undefined,
        "appium:appWaitActivity": app.id || app.file ? "*" : undefined,
      }
    : {
        platformName: "iOS",
        "appium:automationName": "XCUITest",
        "appium:udid": device.id,
        "appium:deviceName": device.name,
        "appium:platformVersion": device.osVersion || undefined,
        "appium:wdaLocalPort": 8100 + index,
        "appium:wdaLaunchTimeout": 180000,
        "appium:newCommandTimeout": 300,
        "appium:bundleId": app.id,
      };

  const fromConfig = {
    "appium:app": app.file,
    "appium:noReset": m.noReset || undefined,
    "appium:fullReset": m.fullReset || undefined,
    "appium:orientation": m.orientation ? m.orientation.toUpperCase() : undefined,
  };

  const capabilities = {
    ...base,
    ...fromConfig,
    ...normalizeCapabilities(m.capabilities),
    ...normalizeCapabilities(isAndroid ? m.android : m.ios),
  };

  // relative app paths are relative to the project
  const appCap = capabilities["appium:app"];
  if (appCap && !isUrl(appCap) && !path.isAbsolute(appCap)) {
    capabilities["appium:app"] = path.resolve(
      require("../imports/commons").moduleConfig.projectPath,
      appCap,
    );
  }

  return Object.fromEntries(
    Object.entries(capabilities).filter(([, v]) => v !== undefined && v !== ""),
  );
}

function appIdOf(device, capabilities) {
  return device.platform === "android"
    ? capabilities["appium:appPackage"]
    : capabilities["appium:bundleId"];
}

/* ------------------------------ device farm ------------------------------ */

const { PROVIDERS } = require("../farm/providers");

function farmHub(farm) {
  const hub = PROVIDERS[farm.provider].hub(farm);
  if (!hub) throw new Error("farm.url is not set: the Appium server of your device lab.");
  return hub;
}

/** The app published by the CLI (uploaded reference, lab path or app id) */
function farmApp() {
  try {
    return JSON.parse(process.env.ARTES_FARM_APP || "{}");
  } catch {
    return {};
  }
}

function buildFarmCapabilities(farm, device) {
  const m = cucumberConfig.mobile;
  const caps = PROVIDERS[farm.provider].capabilities({
    farm: { ...farm, build: process.env.FARM_BUILD || farm.build },
    device,
    platform: device.platform,
    app: farmApp(),
    sessionName: context.pickle?.name || "artes-mobile",
  });

  const extra = {
    "appium:noReset": m.noReset || undefined,
    "appium:fullReset": m.fullReset || undefined,
    "appium:orientation": m.orientation ? m.orientation.toUpperCase() : undefined,
    ...normalizeCapabilities(m.capabilities),
    ...normalizeCapabilities(device.platform === "android" ? m.android : m.ios),
  };

  return clean({ ...caps, ...extra });
}

/** removes empty values, also inside the vendor options (bstack:options ...) */
function clean(value) {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, v]) => v !== undefined && v !== "")
      .map(([k, v]) => [k, clean(v)]),
  );
}

/** Marks the session passed / failed on the farm dashboard and returns its link (best effort). */
async function reportToFarm({ passed, reason }) {
  const farm = cucumberConfig.mobile.farm;
  const driver = context.session;
  if (!farm || !driver) return undefined;

  const provider = PROVIDERS[farm.provider];

  if (provider.markStatus) {
    try {
      await provider.markStatus(driver, passed, reason);
    } catch {
      // the status is only shown on the farm dashboard
    }
  }

  if (provider.sessionLink) {
    try {
      const { fetchJson } = require("../farm/farmManager");
      return await provider.sessionLink({ farm, sessionId: driver.sessionId, fetchJson });
    } catch {
      return undefined;
    }
  }
  return undefined;
}

async function createSession() {
  const picked = currentDevice();

  if (!picked) {
    throw new Error(
      "No mobile device is available for this scenario.\n" +
        "  - Connect a device or start an emulator/simulator, or set --device / \"device\" in artes.config.js.\n" +
        "  - Scenarios with only API steps never need a device; this one has a step that uses the phone.",
    );
  }

  const { device, index } = picked;

  if (cucumberConfig.mobile.reuseSession && sharedSession) {
    if (await isAlive(sharedSession.driver)) {
      return attach(sharedSession.driver, device, sharedSession.appId, true);
    }
    sharedSession = undefined; // gone: open a new one below
  }

  const { remote } = await import("webdriverio");

  const farm = cucumberConfig.mobile.farm;
  const url = new URL(farm ? farmHub(farm) : cucumberConfig.mobile.appium.url);
  const capabilities = farm ? buildFarmCapabilities(farm, device) : buildCapabilities(device, index);

  let driver;
  try {
    driver = await remote({
      protocol: url.protocol.replace(":", ""),
      hostname: url.hostname,
      port: Number(url.port) || (url.protocol === "https:" ? 443 : 80),
      path: url.pathname.replace(/\/$/, "") || "/",
      capabilities,
      // basic auth for the farm hub (cloud farms also get the key inside their options)
      ...(farm && farm.user ? { user: farm.user, key: farm.key } : {}),
      logLevel: process.env.ARTES_WDIO_LOG_LEVEL || "silent",
      connectionRetryTimeout: cucumberConfig.mobile.sessionTimeout * 1000,
      connectionRetryCount: 1,
    });
  } catch (err) {
    err.message =
      `Could not start the Appium session on "${device.name}"` +
      (farm ? ` (${farm.label}${device.osVersion ? `, OS ${device.osVersion}` : ""})` : ` (${device.id})`) +
      `.\n${err.message}`;
    throw err;
  }

  let appId = appIdOf(device, capabilities);

  // only a file was given: ask the device which app was installed and started
  if (!appId && capabilities["appium:app"]) {
    try {
      appId =
        device.platform === "android"
          ? await driver.executeScript("mobile: getCurrentPackage", [{}])
          : (await driver.executeScript("mobile: activeAppInfo", [{}]))?.bundleId;
    } catch {
      // app steps without an id will ask for it
    }
  }

  if (cucumberConfig.mobile.reuseSession) {
    sharedSession = { driver, device, appId };
  }

  return attach(driver, device, appId, false);
}

async function attach(driver, device, appId, reused) {
  context.session = driver;
  context.device = device;
  context.platform = device.platform;
  context.appId = appId;

  if (reused && appId) await resetApp(driver, device, appId);

  return driver;
}

/**
 * Between two scenarios on the same session: the app starts like on a new install
 * (data cleared, permissions granted again), or only restarts, depending on appReset.
 */
async function resetApp(driver, device, appId) {
  const mode = cucumberConfig.mobile.appReset;
  if (mode === "none") return;

  try {
    await driver.terminateApp(appId);
  } catch {
    // not running
  }

  if (mode === "clear") {
    try {
      if (device.platform === "android") {
        await driver.executeScript("mobile: clearApp", [{ appId }]);
        // clearing the data also takes the runtime permissions back
        await driver
          .executeScript("mobile: changePermissions", [{ permissions: "all", appPackage: appId, action: "grant" }])
          .catch(() => {});
      } else {
        // iOS can not clear the data of an app; it is restarted (fullReset reinstalls it)
        await driver.executeScript("mobile: clearKeychains", [{}]).catch(() => {});
      }
    } catch (err) {
      console.warn(`Could not clear the data of "${appId}": ${err.message}`);
    }
  }

  try {
    await driver.activateApp(appId);
  } catch (err) {
    console.warn(`Could not start "${appId}": ${err.message}`);
  }
}

/** A reused session can die (app crash, Appium restart): check it before the next scenario. */
async function isAlive(driver) {
  try {
    await driver.getWindowRect();
    return true;
  } catch {
    return false;
  }
}

/** Gives the session of the running scenario, creates it when needed. */
async function ensureDriver() {
  if (context.session) return context.session;

  // keep the platform known for selector parsing even before the session exists
  return createSession();
}

/**
 * Called by the After hook of every scenario, like Artes closes the page and browser context:
 * the app is closed on the device and the Appium session ends.
 * With reuseSession only the app is closed; the session is ended after all scenarios.
 */
async function endSession() {
  const driver = context.session;
  if (!driver) return;

  try {
    if (context.appId) {
      try {
        await driver.terminateApp(context.appId);
      } catch {
        // the app may already be closed
      }
    }

    if (!cucumberConfig.mobile.reuseSession) {
      await driver.deleteSession();
    }
  } catch {
    // the session may already be gone
  } finally {
    context.session = undefined;
  }
}

async function closeSharedSession() {
  if (!sharedSession) return;

  try {
    await sharedSession.driver.deleteSession();
  } catch {
    // ignore
  }
  sharedSession = undefined;
}

/** Sets the platform of the scenario before a session is created (used by selectors). */
function prepareDevice() {
  const picked = currentDevice();
  if (picked) {
    context.device = picked.device;
    context.platform = picked.device.platform;
  } else {
    context.device = undefined;
    context.platform = undefined;
  }
  return picked?.device;
}

module.exports = {
  reportToFarm,
  buildFarmCapabilities,
  ensureDriver,
  createSession,
  endSession,
  closeSharedSession,
  prepareDevice,
  buildCapabilities,
  currentDevice,
};
