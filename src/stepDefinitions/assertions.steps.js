const {
  Then,
  selector,
  expect,
  element,
  extractVarsFromResponse,
  pathToCamelCase,
  context,
  resolveVariable,
} = require("../helper/imports/commons");
const { screenComparer } = require("../helper/controller/screenComparer");
const { assert, elements, device } = require("../helper/stepFunctions/exporter");
const fs = require("fs");

const saveScreenshot = async (actualPath) => {
  const base64 = await (await require("../helper/contextManager/driverManager").ensureDriver()).takeScreenshot();
  fs.writeFileSync(actualPath, Buffer.from(base64, "base64"));
};

const saveElementScreenshot = (selector) => async (actualPath) => {
  const base64 = await element(selector).screenshot();
  fs.writeFileSync(actualPath, Buffer.from(base64, "base64"));
};


// Element state

Then(
  "User expects {string} should be visible",
  async function (selector) {
    await assert.shouldBeVisible(selector);
  },
);

Then(
  "User expects {int} th of {string} should be visible",
  async function (order, selector) {
    await assert.shouldBeVisible(elements.nth(selector, order));
  },
);

Then(
  "User expects {string} should be hidden",
  async function (selector) {
    await assert.shouldBeHidden(selector);
  },
);

Then(
  "User expects {int} th of {string} should be hidden",
  async function (order, selector) {
    await assert.shouldBeHidden(elements.nth(selector, order));
  },
);

Then(
  "User expects {string} should be attached",
  async function (selector) {
    await assert.shouldBeAttached(selector);
  },
);

Then(
  "User expects {int} th of {string} should be attached",
  async function (order, selector) {
    await assert.shouldBeAttached(elements.nth(selector, order));
  },
);

Then(
  "User expects {string} should be enabled",
  async function (selector) {
    await assert.shouldBeEnabled(selector);
  },
);

Then(
  "User expects {int} th of {string} should be enabled",
  async function (order, selector) {
    await assert.shouldBeEnabled(elements.nth(selector, order));
  },
);

Then(
  "User expects {string} should be disabled",
  async function (selector) {
    await assert.shouldBeDisabled(selector);
  },
);

Then(
  "User expects {int} th of {string} should be disabled",
  async function (order, selector) {
    await assert.shouldBeDisabled(elements.nth(selector, order));
  },
);

Then(
  "User expects {string} should be checked",
  async function (selector) {
    await assert.shouldBeChecked(selector);
  },
);

Then(
  "User expects {int} th of {string} should be checked",
  async function (order, selector) {
    await assert.shouldBeChecked(elements.nth(selector, order));
  },
);

Then(
  "User expects {string} should be selected",
  async function (selector) {
    await assert.shouldBeSelected(selector);
  },
);

Then(
  "User expects {int} th of {string} should be selected",
  async function (order, selector) {
    await assert.shouldBeSelected(elements.nth(selector, order));
  },
);

Then(
  "User expects {string} should be focused",
  async function (selector) {
    await assert.shouldBeFocused(selector);
  },
);

Then(
  "User expects {int} th of {string} should be focused",
  async function (order, selector) {
    await assert.shouldBeFocused(elements.nth(selector, order));
  },
);

Then(
  "User expects {string} should be empty",
  async function (selector) {
    await assert.shouldBeEmpty(selector);
  },
);

Then(
  "User expects {int} th of {string} should be empty",
  async function (order, selector) {
    await assert.shouldBeEmpty(elements.nth(selector, order));
  },
);

Then(
  "User expects {string} should be on the screen",
  async function (selector) {
    await assert.shouldBeOnScreen(selector);
  },
);

Then(
  "User expects {int} th of {string} should be on the screen",
  async function (order, selector) {
    await assert.shouldBeOnScreen(elements.nth(selector, order));
  },
);

Then(
  "User expects {string} should not be visible",
  async function (selector) {
    await assert.shouldNotBeVisible(selector);
  },
);

Then(
  "User expects {int} th of {string} should not be visible",
  async function (order, selector) {
    await assert.shouldNotBeVisible(elements.nth(selector, order));
  },
);

Then(
  "User expects {string} should not be hidden",
  async function (selector) {
    await assert.shouldNotBeHidden(selector);
  },
);

Then(
  "User expects {int} th of {string} should not be hidden",
  async function (order, selector) {
    await assert.shouldNotBeHidden(elements.nth(selector, order));
  },
);

Then(
  "User expects {string} should not be attached",
  async function (selector) {
    await assert.shouldNotBeAttached(selector);
  },
);

Then(
  "User expects {int} th of {string} should not be attached",
  async function (order, selector) {
    await assert.shouldNotBeAttached(elements.nth(selector, order));
  },
);

Then(
  "User expects {string} should not be enabled",
  async function (selector) {
    await assert.shouldNotBeEnabled(selector);
  },
);

Then(
  "User expects {int} th of {string} should not be enabled",
  async function (order, selector) {
    await assert.shouldNotBeEnabled(elements.nth(selector, order));
  },
);

Then(
  "User expects {string} should not be disabled",
  async function (selector) {
    await assert.shouldNotBeDisabled(selector);
  },
);

Then(
  "User expects {int} th of {string} should not be disabled",
  async function (order, selector) {
    await assert.shouldNotBeDisabled(elements.nth(selector, order));
  },
);

Then(
  "User expects {string} should not be checked",
  async function (selector) {
    await assert.shouldNotBeChecked(selector);
  },
);

Then(
  "User expects {int} th of {string} should not be checked",
  async function (order, selector) {
    await assert.shouldNotBeChecked(elements.nth(selector, order));
  },
);

Then(
  "User expects {string} should not be selected",
  async function (selector) {
    await assert.shouldNotBeSelected(selector);
  },
);

Then(
  "User expects {int} th of {string} should not be selected",
  async function (order, selector) {
    await assert.shouldNotBeSelected(elements.nth(selector, order));
  },
);

Then(
  "User expects {string} should not be focused",
  async function (selector) {
    await assert.shouldNotBeFocused(selector);
  },
);

Then(
  "User expects {int} th of {string} should not be focused",
  async function (order, selector) {
    await assert.shouldNotBeFocused(elements.nth(selector, order));
  },
);

Then(
  "User expects {string} should not be empty",
  async function (selector) {
    await assert.shouldNotBeEmpty(selector);
  },
);

Then(
  "User expects {int} th of {string} should not be empty",
  async function (order, selector) {
    await assert.shouldNotBeEmpty(elements.nth(selector, order));
  },
);

Then(
  "User expects {string} should not be on the screen",
  async function (selector) {
    await assert.shouldNotBeOnScreen(selector);
  },
);

Then(
  "User expects {int} th of {string} should not be on the screen",
  async function (order, selector) {
    await assert.shouldNotBeOnScreen(elements.nth(selector, order));
  },
);


// Element text and attributes

Then(
  "User expects {string} should have {string} text",
  async function (selector, text) {
    await assert.shouldContainText(selector, text);
  },
);

Then(
  "User expects {int} th of {string} should have {string} text",
  async function (order, selector, text) {
    await assert.shouldContainText(elements.nth(selector, order), text);
  },
);

Then(
  "User expects {string} should not have {string} text",
  async function (selector, text) {
    await assert.shouldNotContainText(selector, text);
  },
);

Then(
  "User expects {int} th of {string} should not have {string} text",
  async function (order, selector, text) {
    await assert.shouldNotContainText(elements.nth(selector, order), text);
  },
);

Then(
  "User expects {string} should be {string} text",
  async function (selector, text) {
    await assert.shouldBeText(selector, text);
  },
);

Then(
  "User expects {int} th of {string} should be {string} text",
  async function (order, selector, text) {
    await assert.shouldBeText(elements.nth(selector, order), text);
  },
);

Then(
  "User expects {string} should not be {string} text",
  async function (selector, text) {
    await assert.shouldNotBeText(selector, text);
  },
);

Then(
  "User expects {int} th of {string} should not be {string} text",
  async function (order, selector, text) {
    await assert.shouldNotBeText(elements.nth(selector, order), text);
  },
);

Then(
  "User expects {string} should match {string} regex",
  async function (selector, regex) {
    await assert.shouldMatchRegex(selector, regex);
  },
);

Then(
  "User expects {int} th of {string} should match {string} regex",
  async function (order, selector, regex) {
    await assert.shouldMatchRegex(elements.nth(selector, order), regex);
  },
);

Then(
  "User expects {string} should not match {string} regex",
  async function (selector, regex) {
    await assert.shouldNotMatchRegex(selector, regex);
  },
);

Then(
  "User expects {int} th of {string} should not match {string} regex",
  async function (order, selector, regex) {
    await assert.shouldNotMatchRegex(elements.nth(selector, order), regex);
  },
);

Then(
  "User expects {string} should have {string} attribute with {string} value",
  async function (selector, attribute, value) {
    await assert.shouldHaveAttribute(selector, attribute, value);
  },
);

Then(
  "User expects {int} th of {string} should have {string} attribute with {string} value",
  async function (order, selector, attribute, value) {
    await assert.shouldHaveAttribute(elements.nth(selector, order), attribute, value);
  },
);

Then(
  "User expects {string} should not have {string} attribute with {string} value",
  async function (selector, attribute, value) {
    await assert.shouldNotHaveAttribute(selector, attribute, value);
  },
);

Then(
  "User expects {int} th of {string} should not have {string} attribute with {string} value",
  async function (order, selector, attribute, value) {
    await assert.shouldNotHaveAttribute(elements.nth(selector, order), attribute, value);
  },
);

Then(
  "User expects multiple {string} should have {string} text",
  async function (selector, text) {
    await assert.multipleElementsShouldContainText(selector, text);
  },
);


// Numbers in element text

Then(
  "User expects {string} should equal {float}",
  async function (selector, value) {
    await assert.shouldBeEqual(selector, value);
  },
);

Then(
  "User expects {int} th of {string} should equal {float}",
  async function (order, selector, value) {
    await assert.shouldBeEqual(elements.nth(selector, order), value);
  },
);

Then(
  "User expects {string} should be greater than {float}",
  async function (selector, value) {
    await assert.shouldBeGreaterThan(selector, value);
  },
);

Then(
  "User expects {int} th of {string} should be greater than {float}",
  async function (order, selector, value) {
    await assert.shouldBeGreaterThan(elements.nth(selector, order), value);
  },
);

Then(
  "User expects {string} should be greater than or equal to {float}",
  async function (selector, value) {
    await assert.shouldBeGreaterThanOrEqual(selector, value);
  },
);

Then(
  "User expects {int} th of {string} should be greater than or equal to {float}",
  async function (order, selector, value) {
    await assert.shouldBeGreaterThanOrEqual(elements.nth(selector, order), value);
  },
);

Then(
  "User expects {string} should be less than {float}",
  async function (selector, value) {
    await assert.shouldBeLessThan(selector, value);
  },
);

Then(
  "User expects {int} th of {string} should be less than {float}",
  async function (order, selector, value) {
    await assert.shouldBeLessThan(elements.nth(selector, order), value);
  },
);

Then(
  "User expects {string} should be less than or equal to {float}",
  async function (selector, value) {
    await assert.shouldBeLessThanOrEqual(selector, value);
  },
);

Then(
  "User expects {int} th of {string} should be less than or equal to {float}",
  async function (order, selector, value) {
    await assert.shouldBeLessThanOrEqual(elements.nth(selector, order), value);
  },
);

Then(
  "User expects {string} should not equal {float}",
  async function (selector, value) {
    await assert.shouldNotBeEqual(selector, value);
  },
);

Then(
  "User expects {int} th of {string} should not equal {float}",
  async function (order, selector, value) {
    await assert.shouldNotBeEqual(elements.nth(selector, order), value);
  },
);

Then(
  "User expects {string} should not be greater than {float}",
  async function (selector, value) {
    await assert.shouldNotBeGreaterThan(selector, value);
  },
);

Then(
  "User expects {int} th of {string} should not be greater than {float}",
  async function (order, selector, value) {
    await assert.shouldNotBeGreaterThan(elements.nth(selector, order), value);
  },
);

Then(
  "User expects {string} should not be greater than or equal to {float}",
  async function (selector, value) {
    await assert.shouldNotBeGreaterThanOrEqual(selector, value);
  },
);

Then(
  "User expects {int} th of {string} should not be greater than or equal to {float}",
  async function (order, selector, value) {
    await assert.shouldNotBeGreaterThanOrEqual(elements.nth(selector, order), value);
  },
);

Then(
  "User expects {string} should not be less than {float}",
  async function (selector, value) {
    await assert.shouldNotBeLessThan(selector, value);
  },
);

Then(
  "User expects {int} th of {string} should not be less than {float}",
  async function (order, selector, value) {
    await assert.shouldNotBeLessThan(elements.nth(selector, order), value);
  },
);

Then(
  "User expects {string} should not be less than or equal to {float}",
  async function (selector, value) {
    await assert.shouldNotBeLessThanOrEqual(selector, value);
  },
);

Then(
  "User expects {int} th of {string} should not be less than or equal to {float}",
  async function (order, selector, value) {
    await assert.shouldNotBeLessThanOrEqual(elements.nth(selector, order), value);
  },
);

Then(
  "User expects {string} should be close to {float} with precision {int}",
  async function (selector, value, precision) {
    await assert.shouldBeCloseTo(selector, value, precision);
  },
);

Then(
  "User expects {int} th of {string} should be close to {float} with precision {int}",
  async function (order, selector, value, precision) {
    await assert.shouldBeCloseTo(elements.nth(selector, order), value, precision);
  },
);

Then(
  "User expects {string} should not be close to {float} with precision {int}",
  async function (selector, value, precision) {
    await assert.shouldNotBeCloseTo(selector, value, precision);
  },
);

Then(
  "User expects {int} th of {string} should not be close to {float} with precision {int}",
  async function (order, selector, value, precision) {
    await assert.shouldNotBeCloseTo(elements.nth(selector, order), value, precision);
  },
);


// Element count

Then(
  "User expects count of {string} should be {int}",
  async function (selector, count) {
    await assert.shouldHaveCount(selector, count);
  },
);

Then(
  "User expects count of {string} should not be {int}",
  async function (selector, count) {
    await assert.shouldNotHaveCount(selector, count);
  },
);

Then(
  "User expects count of {string} should be more than {int}",
  async function (selector, count) {
    await assert.shouldHaveMoreThan(selector, count);
  },
);

Then(
  "User expects count of {string} should be less than {int}",
  async function (selector, count) {
    await assert.shouldHaveLessThan(selector, count);
  },
);

Then(
  "User expects should have {int} {string}",
  async function (count, selector) {
    await assert.shouldHaveCount(selector, count);
  },
);


// Screen and app

Then(
  "User expects text {string} should be visible on the screen",
  async function (text) {
    await assert.shouldTextBeVisible(text);
  },
);

Then(
  "User expects text {string} should not be visible on the screen",
  async function (text) {
    await assert.shouldTextNotBeVisible(text);
  },
);

Then(
  "User expects the screen should contain {string}",
  async function (text) {
    await assert.shouldScreenContain(text);
  },
);

Then(
  "User expects the screen should not contain {string}",
  async function (text) {
    await assert.shouldScreenNotContain(text);
  },
);

Then(
  "User expects the app should be in foreground",
  async function () {
    await assert.shouldAppBeInForeground();
  },
);

Then(
  "User expects the app should not be in foreground",
  async function () {
    await assert.shouldAppNotBeInForeground();
  },
);

Then(
  "User expects {string} app should be in foreground",
  async function (appId) {
    await assert.shouldAppBeInForeground(appId);
  },
);

Then(
  "User expects {string} app should not be in foreground",
  async function (appId) {
    await assert.shouldAppNotBeInForeground(appId);
  },
);

Then(
  "User expects current activity should contain {string}",
  async function (activity) {
    await assert.shouldActivityContain(activity);
  },
);

Then(
  "User expects device orientation should be {string}",
  async function (orientation) {
    await assert.shouldOrientationBe(orientation);
  },
);

// Screenshot comparison

Then(
  "User expects that screen match with {string} screenshot",
  async function (baselineFilename) {
    await screenComparer(baselineFilename, saveScreenshot, { maxDiffPercent: 0.01 });
  },
);

Then(
  "User expects that screen match with {string} screenshot with {float}% difference",
  async function (baselineFilename, maxDiff) {
    await screenComparer(baselineFilename, saveScreenshot, { maxDiffPercent: maxDiff / 100 });
  },
);

Then(
  "User expects that {string} element match with {string} screenshot",
  async function (selector, baselineFilename) {
    await screenComparer(baselineFilename, saveElementScreenshot(selector), { maxDiffPercent: 0.01 });
  },
);

Then(
  "User expects that {string} element match with {string} screenshot with {float}% difference",
  async function (selector, baselineFilename, maxDiff) {
    await screenComparer(baselineFilename, saveElementScreenshot(selector), {
      maxDiffPercent: maxDiff / 100,
    });
  },
);
