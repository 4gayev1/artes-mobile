const { element, resolveVariable, context } = require("../imports/commons");
const touch = require("../controller/touch");
const { ensureDriver } = require("../contextManager/driverManager");

// every function accepts an element name / selector or an already built locator (nth, last...)
const L = (selector) => (typeof selector === "string" ? element(selector) : selector);

const ANDROID_KEYS = {
  back: 4,
  home: 3,
  enter: 66,
  return: 66,
  delete: 67,
  backspace: 67,
  tab: 61,
  space: 62,
  search: 84,
  menu: 82,
  escape: 111,
  esc: 111,
  volume_up: 24,
  volumeup: 24,
  volume_down: 25,
  volumedown: 25,
  power: 26,
  camera: 27,
  recents: 187,
  app_switch: 187,
  up: 19,
  down: 20,
  left: 21,
  right: 22,
};

const IOS_BUTTONS = {
  home: "home",
  volume_up: "volumeUp",
  volumeup: "volumeUp",
  volume_down: "volumeDown",
  volumedown: "volumeDown",
};

const elements = {
  nth: (selector, index) => L(selector).nth(index - 1),
  first: (selector) => L(selector).first(),
  last: (selector) => L(selector).last(),
  count: async (selector) => L(selector).count(),
};

const actions = {
  tap: async (selector) => {
    await L(selector).click();
  },
  doubleTap: async (selector) => {
    await L(selector).doubleTap();
  },
  longPress: async (selector, milliseconds) => {
    await L(selector).longPress(milliseconds ? Number(milliseconds) : undefined);
  },
  tapAt: async (x, y) => {
    const driver = await ensureDriver();
    await touch.tap(driver, Number(x), Number(y));
  },
  doubleTapAt: async (x, y) => {
    const driver = await ensureDriver();
    await touch.tap(driver, Number(x), Number(y), { count: 2 });
  },
  longPressAt: async (x, y, milliseconds = 1500) => {
    const driver = await ensureDriver();
    await touch.tap(driver, Number(x), Number(y), { holdMs: Number(milliseconds) });
  },
  /** Replaces the text of an input. */
  type: async (selector, value) => {
    value = await resolveVariable(value);
    await L(selector).fill(value);
  },
  /** Adds text after the existing one. */
  append: async (selector, value) => {
    value = await resolveVariable(value);
    await L(selector).type(value);
  },
  clear: async (selector) => {
    await L(selector).clear();
  },
  check: async (selector) => {
    const locator = L(selector);
    await locator.resolve();
    if (!(await locator.isChecked())) await locator.click();
  },
  uncheck: async (selector) => {
    const locator = L(selector);
    await locator.resolve();
    if (await locator.isChecked()) await locator.click();
  },
  text: async (selector) => L(selector).text(),
  attribute: async (selector, name) => L(selector).attribute(await resolveVariable(name)),
  isVisible: async (selector) => L(selector).isVisible(),
  isEnabled: async (selector) => L(selector).isEnabled(),
  isChecked: async (selector) => L(selector).isChecked(),
  isSelected: async (selector) => L(selector).isSelected(),
  isFocused: async (selector) => L(selector).isFocused(),
  exists: async (selector) => L(selector).exists(),
  rect: async (selector) => L(selector).rect(),

  /** Presses a hardware / keyboard key: back, home, enter, delete, volume_up, volume_down, power, recents... */
  pressKey: async (key) => {
    const driver = await ensureDriver();
    const name = String(await resolveVariable(key)).trim().toLowerCase().replace(/[\s-]/g, "_");

    if (context.platform === "android") {
      const code = ANDROID_KEYS[name] ?? (/^\d+$/.test(name) ? Number(name) : undefined);
      if (code === undefined) {
        throw new Error(
          `Unknown key "${key}". Android keys: ${Object.keys(ANDROID_KEYS).join(", ")} or a key code number.`,
        );
      }
      await driver.executeScript("mobile: pressKey", [{ keycode: code }]);
      return;
    }

    if (IOS_BUTTONS[name]) {
      await driver.executeScript("mobile: pressButton", [{ name: IOS_BUTTONS[name] }]);
    } else if (["enter", "return"].includes(name)) {
      await driver.executeScript("mobile: keys", [{ keys: ["\n"] }]);
    } else if (["delete", "backspace"].includes(name)) {
      await driver.executeScript("mobile: keys", [{ keys: ["\b"] }]);
    } else {
      throw new Error(
        `Key "${key}" is not available on iOS. iOS keys: home, volume_up, volume_down, enter, delete.`,
      );
    }
  },

  hideKeyboard: async () => {
    const driver = await ensureDriver();
    try {
      await driver.executeScript("mobile: hideKeyboard", [{}]);
    } catch (err) {
      // nothing to hide
      if (!/keyboard/i.test(err.message)) throw err;
    }
  },

  wait: async (milliseconds) => {
    milliseconds = Number(await resolveVariable(milliseconds));
    await new Promise((resolve) => setTimeout(resolve, milliseconds));
  },
  waitFor: async (selector, state = "visible", seconds) => {
    await L(selector).waitFor(state, seconds ? Number(seconds) * 1000 : undefined);
  },
};

module.exports = { actions, elements };
