require("allure-cucumberjs");
const allure = require("allure-js-commons");
const { context, resolveVariable } = require("../imports/commons");
const { ensureDriver } = require("../contextManager/driverManager");
const { actions } = require("./elementActions");

function androidOnly(feature) {
  if (context.platform !== "android") {
    throw new Error(`${feature} is only available on Android.`);
  }
}

const device = {
  back: async () => {
    const driver = await ensureDriver();
    if (context.platform === "android") {
      await actions.pressKey("back");
    } else {
      // iOS has no system back button, the app's own back control must be tapped.
      await driver.back();
    }
  },

  home: async () => actions.pressKey("home"),

  recentApps: async () => {
    androidOnly("The recent apps button");
    await actions.pressKey("recents");
  },

  pressKey: async (key) => actions.pressKey(key),

  /** "portrait" | "landscape" */
  rotate: async (orientation) => {
    const driver = await ensureDriver();
    orientation = String(await resolveVariable(orientation)).trim().toUpperCase();

    if (!["PORTRAIT", "LANDSCAPE"].includes(orientation)) {
      throw new Error(`Unknown orientation "${orientation}". Use portrait or landscape.`);
    }

    await driver.setOrientation(orientation);
  },

  getOrientation: async () => {
    const driver = await ensureDriver();
    return String(await driver.getOrientation()).toLowerCase();
  },

  lock: async () => {
    const driver = await ensureDriver();
    await driver.executeScript("mobile: lock", [{}]);
  },

  unlock: async () => {
    const driver = await ensureDriver();
    await driver.executeScript("mobile: unlock", [{}]);
  },

  isLocked: async () => {
    const driver = await ensureDriver();
    return driver.executeScript("mobile: isLocked", [{}]);
  },

  /** Takes a screenshot and adds it to the report. */
  screenshot: async (name = "Screenshot") => {
    const driver = await ensureDriver();
    const png = Buffer.from(await driver.takeScreenshot(), "base64");
    await allure.attachment(name, png, "image/png");
    return png;
  },

  pageSource: async () => {
    const driver = await ensureDriver();
    return driver.getPageSource();
  },

  openNotifications: async () => {
    androidOnly("Opening the notification panel");
    const driver = await ensureDriver();
    await driver.executeScript("mobile: shell", [
      { command: "cmd", args: ["statusbar", "expand-notifications"] },
    ]);
  },

  closeNotifications: async () => {
    androidOnly("Closing the notification panel");
    const driver = await ensureDriver();
    await driver.executeScript("mobile: shell", [
      { command: "cmd", args: ["statusbar", "collapse"] },
    ]);
  },

  /** wifi | data | airplane  (Android) */
  setConnection: async (type, enabled) => {
    androidOnly("Changing the network connection");
    const driver = await ensureDriver();
    type = String(await resolveVariable(type)).toLowerCase();

    const key = { wifi: "wifi", "wi-fi": "wifi", data: "data", airplane: "airplaneMode" }[type];
    if (!key) throw new Error(`Unknown connection "${type}". Use wifi, data or airplane.`);

    await driver.executeScript("mobile: setConnectivity", [{ [key]: Boolean(enabled) }]);
  },

  setLocation: async (latitude, longitude) => {
    const driver = await ensureDriver();
    latitude = Number(await resolveVariable(latitude));
    longitude = Number(await resolveVariable(longitude));

    if (context.platform === "android") {
      await driver.executeScript("mobile: setGeolocation", [{ latitude, longitude, altitude: 0 }]);
    } else {
      await driver.executeScript("mobile: setSimulatedLocation", [{ latitude, longitude }]);
    }
  },

  acceptAlert: async () => {
    const driver = await ensureDriver();
    await driver.acceptAlert();
  },

  dismissAlert: async () => {
    const driver = await ensureDriver();
    await driver.dismissAlert();
  },

  alertText: async () => {
    const driver = await ensureDriver();
    return driver.getAlertText();
  },

  /** Switches to the first web view of the app. */
  switchToWebView: async (timeoutSeconds = 15) => {
    const driver = await ensureDriver();
    const end = Date.now() + timeoutSeconds * 1000;

    do {
      const contexts = await driver.getContexts();
      const web = contexts
        .map((c) => (typeof c === "string" ? c : c.id))
        .find((c) => String(c).startsWith("WEBVIEW"));

      if (web) {
        await driver.switchContext(web);
        return web;
      }

      await new Promise((r) => setTimeout(r, 1000));
    } while (Date.now() < end);

    throw new Error("No web view was found in the app.");
  },

  switchToNative: async () => {
    const driver = await ensureDriver();
    await driver.switchContext("NATIVE_APP");
  },
};

module.exports = { device };
