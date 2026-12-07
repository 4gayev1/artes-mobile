const { When } = require("../helper/imports/commons");
const { actions } = require("../helper/stepFunctions/exporter");

// Waiting a fixed time. It never needs a device.

When(
  "User waits {int} seconds",
  async function (seconds) {
    await actions.wait(seconds * 1000);
  },
);

When(
  "User waits {int} milliseconds",
  async function (milliseconds) {
    await actions.wait(milliseconds);
  },
);

When(
  "User waits {int} minutes",
  async function (minutes) {
    await actions.wait(minutes * 60 * 1000);
  },
);
