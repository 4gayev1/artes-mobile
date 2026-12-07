const { When } = require("../helper/imports/commons");
const { actions } = require("../helper/stepFunctions/exporter");


// Wait

When(
  "User waits for {string} to be visible",
  async function (selector) {
    await actions.waitFor(selector, "visible");
  },
);

When(
  "User waits for {string} to be hidden",
  async function (selector) {
    await actions.waitFor(selector, "hidden");
  },
);

When(
  "User waits for {string} to exist",
  async function (selector) {
    await actions.waitFor(selector, "attached");
  },
);

When(
  "User waits up to {int} seconds for {string} to be visible",
  async function (seconds, selector) {
    await actions.waitFor(selector, "visible", seconds);
  },
);

When(
  "User waits up to {int} seconds for {string} to be hidden",
  async function (seconds, selector) {
    await actions.waitFor(selector, "hidden", seconds);
  },
);
