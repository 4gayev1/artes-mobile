const { When } = require("../helper/imports/commons");
const { app } = require("../helper/stepFunctions/exporter");


// App lifecycle

When(
  "User launches the app",
  async function () {
    await app.launch();
  },
);

When(
  "User launches {string} app",
  async function (appId) {
    await app.launch(appId);
  },
);

When(
  "User closes the app",
  async function () {
    await app.close();
  },
);

When(
  "User closes {string} app",
  async function (appId) {
    await app.close(appId);
  },
);

When(
  "User restarts the app",
  async function () {
    await app.restart();
  },
);

When(
  "User restarts {string} app",
  async function (appId) {
    await app.restart(appId);
  },
);

When(
  "User puts the app in background for {int} seconds",
  async function (seconds) {
    await app.background(seconds);
  },
);

When(
  "User resets the app",
  async function () {
    await app.reset();
  },
);

When(
  "User installs {string} app",
  async function (file) {
    await app.install(file);
  },
);

When(
  "User uninstalls the app",
  async function () {
    await app.uninstall();
  },
);

When(
  "User uninstalls {string} app",
  async function (appId) {
    await app.uninstall(appId);
  },
);

When(
  "User opens {string} link",
  async function (url) {
    await app.openLink(url);
  },
);

When(
  "User opens {string} link in {string} app",
  async function (url, appId) {
    await app.openLink(url, appId);
  },
);
