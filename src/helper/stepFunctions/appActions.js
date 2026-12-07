const path = require("path");
const { context, resolveVariable, moduleConfig } = require("../imports/commons");
const { ensureDriver } = require("../contextManager/driverManager");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function appIdOrDefault(appId) {
  appId = appId ? await resolveVariable(appId) : context.appId;

  if (!appId) {
    throw new Error(
      "The app id is not known. Give it in the step (e.g. com.example.app) or set app in artes.config.js. Run \"artes-mobile apps\" to find it.",
    );
  }

  return appId;
}

// Android calls it "appId", iOS "bundleId". Sending both keeps one call for both platforms.
const idParams = (appId) => ({ appId, bundleId: appId });

const resolveFile = (file) => {
  file = String(file);
  return /^https?:\/\//i.test(file) || path.isAbsolute(file)
    ? file
    : path.resolve(moduleConfig.projectPath, file);
};

const app = {
  launch: async (appId) => {
    const driver = await ensureDriver();
    await driver.activateApp(await appIdOrDefault(appId));
  },

  close: async (appId) => {
    const driver = await ensureDriver();
    await driver.terminateApp(await appIdOrDefault(appId));
  },

  restart: async (appId) => {
    const driver = await ensureDriver();
    appId = await appIdOrDefault(appId);
    await driver.terminateApp(appId);
    await sleep(500);
    await driver.activateApp(appId);
  },

  /** Sends the app to the background and brings it back after the given seconds. */
  background: async (seconds = 3, appId) => {
    const driver = await ensureDriver();
    appId = await appIdOrDefault(appId);

    if (context.platform === "android") {
      await driver.executeScript("mobile: pressKey", [{ keycode: 3 }]);
    } else {
      await driver.executeScript("mobile: pressButton", [{ name: "home" }]);
    }

    await sleep(Number(seconds) * 1000);
    await driver.activateApp(appId);
  },

  /** Clears the data of the app (Android) or re-installs it (iOS, needs the "app" setting). */
  reset: async (appId) => {
    const driver = await ensureDriver();
    appId = await appIdOrDefault(appId);

    if (context.platform === "android") {
      await driver.executeScript("mobile: clearApp", [{ appId }]);
      await driver.activateApp(appId);
      return;
    }

    const { appFor } = require("../../controller/appResolver");
    const appPath = appFor(require("../../../cucumber.config").mobile.app, "ios").file;

    if (!appPath) {
      throw new Error(
        'iOS can not clear the data of an installed app. Set "app" in artes.config.js so the app can be re-installed, or use the "fullReset" option.',
      );
    }

    await driver.terminateApp(appId);
    await driver.executeScript("mobile: removeApp", [idParams(appId)]);
    await driver.executeScript("mobile: installApp", [{ app: resolveFile(appPath) }]);
    await driver.activateApp(appId);
  },

  install: async (file) => {
    const driver = await ensureDriver();
    file = await resolveVariable(file);
    await driver.executeScript("mobile: installApp", [{ app: resolveFile(file) }]);
  },

  uninstall: async (appId) => {
    const driver = await ensureDriver();
    await driver.executeScript("mobile: removeApp", [idParams(await appIdOrDefault(appId))]);
  },

  isInstalled: async (appId) => {
    const driver = await ensureDriver();
    return driver.executeScript("mobile: isAppInstalled", [idParams(await appIdOrDefault(appId))]);
  },

  /**
   * 0 not installed, 1 not running, 2 running in background (suspended),
   * 3 running in background, 4 running in foreground
   */
  state: async (appId) => {
    const driver = await ensureDriver();
    return driver.executeScript("mobile: queryAppState", [idParams(await appIdOrDefault(appId))]);
  },

  openLink: async (url, appId) => {
    const driver = await ensureDriver();
    url = await resolveVariable(url);

    const params = { url };
    if (appId) {
      params[context.platform === "android" ? "package" : "bundleId"] = await resolveVariable(appId);
    }

    await driver.executeScript("mobile: deepLink", [params]);
  },

  currentPackage: async () => {
    const driver = await ensureDriver();
    return driver.executeScript("mobile: getCurrentPackage", [{}]);
  },

  currentActivity: async () => {
    const driver = await ensureDriver();
    return driver.executeScript("mobile: getCurrentActivity", [{}]);
  },
};

module.exports = { app };
