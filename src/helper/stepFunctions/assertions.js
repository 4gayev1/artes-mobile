const { expect, element, context, resolveVariable } = require("../imports/commons");
const { ensureDriver } = require("../contextManager/driverManager");
const { app } = require("./appActions");
const { device } = require("./deviceActions");

const NOT_FOUND = "<element not found>";

const L = (selector) => (typeof selector === "string" ? element(selector) : selector);

const timeout = () => require("../../../cucumber.config").mobile.elementTimeout * 1000;

// Retries the check until it passes or the element timeout is over.
const poll = (fn, message) => expect.poll(fn, { timeout: timeout(), message });

const textOf = async (locator) => (await locator.peekText()) ?? NOT_FOUND;
const numberOf = async (locator) => {
  const text = await locator.peekText();
  return text === undefined ? NaN : Number(String(text).trim().replace(",", "."));
};

/* ----------------------------- element states ---------------------------- */

const STATES = {
  Visible: (l) => l.isVisible(),
  Hidden: async (l) => !(await l.isVisible()),
  Attached: (l) => l.exists(),
  Enabled: (l) => l.isEnabled(),
  Disabled: async (l) => (await l.exists()) && !(await l.isEnabled()),
  Checked: (l) => l.isChecked(),
  Selected: (l) => l.isSelected(),
  Focused: (l) => l.isFocused(),
  OnScreen: (l) => l.isOnScreen(),
  Empty: async (l) => (await l.peekText()) === "",
};

const assert = {};

for (const [name, check] of Object.entries(STATES)) {
  const label = name.replace(/([A-Z])/g, " $1").trim().toLowerCase();

  assert[`shouldBe${name}`] = async (selector) => {
    const locator = L(selector);
    await poll(() => check(locator), `"${locator.name}" should be ${label}`).toBe(true);
  };

  assert[`shouldNotBe${name}`] = async (selector) => {
    const locator = L(selector);
    await poll(() => check(locator), `"${locator.name}" should not be ${label}`).toBe(false);
  };
}

/* -------------------------------- content -------------------------------- */

Object.assign(assert, {
  // contains
  shouldContainText: async (selector, text) => {
    const locator = L(selector);
    text = await resolveVariable(text);
    await poll(() => textOf(locator), `"${locator.name}" should contain the text`).toContain(text);
  },
  shouldNotContainText: async (selector, text) => {
    const locator = L(selector);
    text = await resolveVariable(text);
    await poll(() => textOf(locator), `"${locator.name}" should not contain the text`).not.toContain(text);
  },
  multipleElementsShouldContainText: async (selector, text) => {
    const locator = L(selector);
    text = await resolveVariable(text);

    const count = await locator.count();
    expect(count, `"${locator.name}" is not on the screen`).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      await assert.shouldContainText(locator.nth(i), text);
    }
  },

  // exact
  shouldBeText: async (selector, text) => {
    const locator = L(selector);
    text = await resolveVariable(text);
    await poll(async () => (await textOf(locator)).trim(), `"${locator.name}" should have exactly this text`).toBe(
      String(text).trim(),
    );
  },
  shouldNotBeText: async (selector, text) => {
    const locator = L(selector);
    text = await resolveVariable(text);
    await poll(async () => (await textOf(locator)).trim(), `"${locator.name}" should not have exactly this text`).not.toBe(
      String(text).trim(),
    );
  },

  shouldMatchRegex: async (selector, regex) => {
    const locator = L(selector);
    regex = await resolveVariable(regex);
    await poll(() => textOf(locator), `"${locator.name}" should match the regex`).toMatch(new RegExp(regex));
  },
  shouldNotMatchRegex: async (selector, regex) => {
    const locator = L(selector);
    regex = await resolveVariable(regex);
    await poll(() => textOf(locator), `"${locator.name}" should not match the regex`).not.toMatch(new RegExp(regex));
  },

  shouldHaveAttribute: async (selector, attribute, value) => {
    const locator = L(selector);
    attribute = await resolveVariable(attribute);
    value = await resolveVariable(value);
    await poll(
      async () => String(await locator.peekAttribute(attribute)),
      `"${locator.name}" should have the "${attribute}" attribute`,
    ).toBe(String(value));
  },
  shouldNotHaveAttribute: async (selector, attribute, value) => {
    const locator = L(selector);
    attribute = await resolveVariable(attribute);
    value = await resolveVariable(value);
    await poll(
      async () => String(await locator.peekAttribute(attribute)),
      `"${locator.name}" should not have the "${attribute}" attribute with this value`,
    ).not.toBe(String(value));
  },

  shouldHaveCount: async (selector, count) => {
    const locator = L(selector);
    count = Number(await resolveVariable(count));
    await poll(() => locator.count(), `Number of "${locator.name}"`).toBe(count);
  },
  shouldNotHaveCount: async (selector, count) => {
    const locator = L(selector);
    count = Number(await resolveVariable(count));
    await poll(() => locator.count(), `Number of "${locator.name}"`).not.toBe(count);
  },
  shouldHaveMoreThan: async (selector, count) => {
    const locator = L(selector);
    count = Number(await resolveVariable(count));
    await poll(() => locator.count(), `Number of "${locator.name}"`).toBeGreaterThan(count);
  },
  shouldHaveLessThan: async (selector, count) => {
    const locator = L(selector);
    count = Number(await resolveVariable(count));
    await poll(() => locator.count(), `Number of "${locator.name}"`).toBeLessThan(count);
  },
});

/* ---------------------------- numbers in text ---------------------------- */

const NUMERIC = {
  Equal: (p, v) => p.toBe(v),
  GreaterThan: (p, v) => p.toBeGreaterThan(v),
  GreaterThanOrEqual: (p, v) => p.toBeGreaterThanOrEqual(v),
  LessThan: (p, v) => p.toBeLessThan(v),
  LessThanOrEqual: (p, v) => p.toBeLessThanOrEqual(v),
};

for (const [name, matcher] of Object.entries(NUMERIC)) {
  assert[`shouldBe${name}`] = async (selector, expected) => {
    const locator = L(selector);
    expected = Number(await resolveVariable(expected));
    await matcher(poll(() => numberOf(locator), `Text of "${locator.name}" as number`), expected);
  };

  assert[`shouldNotBe${name}`] = async (selector, expected) => {
    const locator = L(selector);
    expected = Number(await resolveVariable(expected));
    await matcher(poll(() => numberOf(locator), `Text of "${locator.name}" as number`).not, expected);
  };
}

assert.shouldBeCloseTo = async (selector, expected, precision) => {
  const locator = L(selector);
  expected = Number(await resolveVariable(expected));
  precision = Number(await resolveVariable(precision));
  await poll(() => numberOf(locator), `Text of "${locator.name}" as number`).toBeCloseTo(expected, precision);
};

assert.shouldNotBeCloseTo = async (selector, expected, precision) => {
  const locator = L(selector);
  expected = Number(await resolveVariable(expected));
  precision = Number(await resolveVariable(precision));
  await poll(() => numberOf(locator), `Text of "${locator.name}" as number`).not.toBeCloseTo(expected, precision);
};

/* --------------------------------- screen -------------------------------- */

Object.assign(assert, {
  shouldTextBeVisible: async (text) => {
    text = await resolveVariable(text);
    await assert.shouldBeVisible(element(`text=${text}`));
  },
  shouldTextNotBeVisible: async (text) => {
    text = await resolveVariable(text);
    await assert.shouldNotBeVisible(element(`text=${text}`));
  },

  shouldScreenContain: async (text) => {
    const driver = await ensureDriver();
    text = await resolveVariable(text);
    await poll(() => driver.getPageSource(), "The screen").toContain(text);
  },
  shouldScreenNotContain: async (text) => {
    const driver = await ensureDriver();
    text = await resolveVariable(text);
    await poll(() => driver.getPageSource(), "The screen").not.toContain(text);
  },

  shouldAppBeInForeground: async (appId) => {
    appId = appId ? await resolveVariable(appId) : context.appId;
    await poll(() => app.state(appId), `State of "${appId}" (4 = foreground)`).toBe(4);
  },
  shouldAppNotBeInForeground: async (appId) => {
    appId = appId ? await resolveVariable(appId) : context.appId;
    await poll(() => app.state(appId), `State of "${appId}" (4 = foreground)`).not.toBe(4);
  },

  shouldActivityContain: async (activity) => {
    activity = await resolveVariable(activity);
    await poll(() => app.currentActivity(), "Current activity").toContain(activity);
  },

  shouldOrientationBe: async (orientation) => {
    orientation = String(await resolveVariable(orientation)).toLowerCase();
    await poll(() => device.getOrientation(), "Device orientation").toBe(orientation);
  },

  shouldResponseBeOK: async (response) => {
    await expect(response).toBeOK();
  },
  shouldNotResponseBeOK: async (response) => {
    await expect(response).not.toBeOK();
  },
});

module.exports = { assert };
