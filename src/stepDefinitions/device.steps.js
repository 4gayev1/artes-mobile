const { When } = require("../helper/imports/commons");
const { device } = require("../helper/stepFunctions/exporter");


// Device buttons

When(
  "User presses back button",
  async function () {
    await device.back();
  },
);

When(
  "User presses home button",
  async function () {
    await device.home();
  },
);

When(
  "User presses recent apps button",
  async function () {
    await device.recentApps();
  },
);


// Screen

When(
  "User rotates the device to {word}",
  async function (orientation) {
    await device.rotate(orientation);
  },
);

When(
  "User locks the device",
  async function () {
    await device.lock();
  },
);

When(
  "User unlocks the device",
  async function () {
    await device.unlock();
  },
);

When(
  "User takes a screenshot",
  async function () {
    await device.screenshot();
  },
);

When(
  "User takes a screenshot named {string}",
  async function (name) {
    await device.screenshot(name);
  },
);


// Notifications, alerts and connection

When(
  "User opens notifications",
  async function () {
    await device.openNotifications();
  },
);

When(
  "User closes notifications",
  async function () {
    await device.closeNotifications();
  },
);

When(
  "User accepts the alert",
  async function () {
    await device.acceptAlert();
  },
);

When(
  "User dismisses the alert",
  async function () {
    await device.dismissAlert();
  },
);

When(
  "User turns Wi-Fi on",
  async function () {
    await device.setConnection("wifi", true);
  },
);

When(
  "User turns Wi-Fi off",
  async function () {
    await device.setConnection("wifi", false);
  },
);

When(
  "User turns mobile data on",
  async function () {
    await device.setConnection("data", true);
  },
);

When(
  "User turns mobile data off",
  async function () {
    await device.setConnection("data", false);
  },
);

When(
  "User turns airplane mode on",
  async function () {
    await device.setConnection("airplane", true);
  },
);

When(
  "User turns airplane mode off",
  async function () {
    await device.setConnection("airplane", false);
  },
);

When(
  "User sets device location to {float}, {float}",
  async function (latitude, longitude) {
    await device.setLocation(latitude, longitude);
  },
);


// Web views

When(
  "User switches to web view",
  async function () {
    await device.switchToWebView();
  },
);

When(
  "User switches to native app",
  async function () {
    await device.switchToNative();
  },
);
