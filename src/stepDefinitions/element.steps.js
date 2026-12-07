const {
  When,
  element,
  resolveVariable,
} = require("../helper/imports/commons");
const { actions, elements } = require("../helper/stepFunctions/exporter");
const cucumberConfig = require("../../cucumber.config");


// Tap

When(
  "User taps {string}",
  async function (selector) {
    await actions.tap(selector);
  },
);

When(
  "User taps {int} th of {string}",
  async function (order, selector) {
    await actions.tap(elements.nth(selector, order));
  },
);

When(
  "User taps last of {string}",
  async function (selector) {
    await actions.tap(elements.last(selector));
  },
);

When(
  "User taps multiple {string}",
  async function (selector) {
    const count = await elements.count(selector);
    for (let i = 0; i < count; i++) {
      await actions.tap(elements.nth(selector, i + 1));
    }
  },
);

When(
  "User taps either {string} or {string}",
  async function (firstSelector, secondSelector) {
    const first = element(firstSelector);
    const second = element(secondSelector);
    const end = Date.now() + cucumberConfig.mobile.elementTimeout * 1000;
    
    do {
      if (await first.exists()) return await first.click();
      if (await second.exists()) return await second.click();
      await actions.wait(300);
    } while (Date.now() < end);
    
    throw new Error(`Neither "${firstSelector}" nor "${secondSelector}" was found on the screen.`);
  },
);

When(
  "User taps at {int}, {int} coordinates",
  async function (x, y) {
    await actions.tapAt(x, y);
  },
);


// Double tap

When(
  "User double taps {string}",
  async function (selector) {
    await actions.doubleTap(selector);
  },
);

When(
  "User double taps {int} th of {string}",
  async function (order, selector) {
    await actions.doubleTap(elements.nth(selector, order));
  },
);

When(
  "User double taps at {int}, {int} coordinates",
  async function (x, y) {
    await actions.doubleTapAt(x, y);
  },
);


// Long press

When(
  "User long presses {string}",
  async function (selector) {
    await actions.longPress(selector);
  },
);

When(
  "User long presses {int} th of {string}",
  async function (order, selector) {
    await actions.longPress(elements.nth(selector, order));
  },
);

When(
  "User long presses {string} for {int} milliseconds",
  async function (selector, milliseconds) {
    await actions.longPress(selector, milliseconds);
  },
);

When(
  "User long presses {int} th of {string} for {int} milliseconds",
  async function (order, selector, milliseconds) {
    await actions.longPress(elements.nth(selector, order), milliseconds);
  },
);

When(
  "User long presses at {int}, {int} coordinates",
  async function (x, y) {
    await actions.longPressAt(x, y);
  },
);


// Typing

When(
  "User types {string} in {string}",
  async function (value, selector) {
    await actions.type(selector, value);
  },
);

When(
  "User types {string} in {int} th of {string}",
  async function (value, order, selector) {
    await actions.type(elements.nth(selector, order), value);
  },
);

When(
  "User types {string} in multiple {string}",
  async function (value, selector) {
    const count = await elements.count(selector);
    for (let i = 0; i < count; i++) {
      await actions.type(elements.nth(selector, i + 1), value);
    }
  },
);

When(
  "User adds {string} to {string}",
  async function (value, selector) {
    await actions.append(selector, value);
  },
);

When(
  "User adds {string} to {int} th of {string}",
  async function (value, order, selector) {
    await actions.append(elements.nth(selector, order), value);
  },
);

When(
  "User clears {string}",
  async function (selector) {
    await actions.clear(selector);
  },
);

When(
  "User clears {int} th of {string}",
  async function (order, selector) {
    await actions.clear(elements.nth(selector, order));
  },
);

When(
  "User hides the keyboard",
  async function () {
    await actions.hideKeyboard();
  },
);

When(
  "User presses {string} key",
  async function (key) {
    await actions.pressKey(key);
  },
);

When(
  "User presses {string} button",
  async function (button) {
    await actions.pressKey(button);
  },
);


// Checkbox and switch

When(
  "User checks {string}",
  async function (selector) {
    await actions.check(selector);
  },
);

When(
  "User checks {int} th of {string}",
  async function (order, selector) {
    await actions.check(elements.nth(selector, order));
  },
);

When(
  "User unchecks {string}",
  async function (selector) {
    await actions.uncheck(selector);
  },
);

When(
  "User unchecks {int} th of {string}",
  async function (order, selector) {
    await actions.uncheck(elements.nth(selector, order));
  },
);
