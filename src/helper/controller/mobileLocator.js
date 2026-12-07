const { context } = require("../../hooks/context");
const touch = require("./touch");

const W3C_ELEMENT_KEY = "element-6066-11e4-a52e-4f735466cecf";

const idOf = (ref) => ref[W3C_ELEMENT_KEY] || ref.ELEMENT || Object.values(ref)[0];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const config = () => require("../../../cucumber.config");

/* --------------------------- selector parsing --------------------------- */

const PREFIXES = [
  "accessibility",
  "a11y",
  "desc",
  "id",
  "testid",
  "xpath",
  "text",
  "textcontains",
  "class",
  "uiautomator",
  "predicate",
  "classchain",
  "placeholder",
];

const uiQuote = (s) => String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
const predQuote = uiQuote;

function xpathQuote(value) {
  if (!value.includes('"')) return `"${value}"`;
  if (!value.includes("'")) return `'${value}'`;
  return `concat(${value
    .split('"')
    .map((part) => `"${part}"`)
    .join(`, '"', `)})`;
}

function requirePlatform(platform, wanted, prefix) {
  if (platform && platform !== wanted) {
    throw new Error(
      `The "${prefix}=" selector works only on ${wanted === "android" ? "Android" : "iOS"}. ` +
        `Use a platform specific POM entry, e.g. { "android": "...", "ios": "..." }.`,
    );
  }
}

/**
 * Converts the selector text of a POM file / feature file to an Appium strategy.
 *
 *   accessibility=Login | ~Login | Login   accessibility id (content-desc / name)
 *   id=com.app:id/login                    resource-id (Android) / name (iOS)
 *   xpath=//*[@text='Login']  | //...      XPath
 *   text=Login                             element with exactly this text
 *   textContains=Log                       element which text contains this
 *   placeholder=Email                      input with this hint / placeholder
 *   class=android.widget.Button            class name / XCUIElementType
 *   uiautomator=new UiSelector()...        Android only
 *   predicate=label == 'Login'             iOS only
 *   classChain=**\/XCUIElementTypeButton   iOS only
 */
function toStrategy(selector, platform) {
  let type = "accessibility";
  let value = String(selector).trim();

  const match = value.match(/^([A-Za-z0-9]+)\s*=\s*([\s\S]*)$/);

  if (match && PREFIXES.includes(match[1].toLowerCase())) {
    type = match[1].toLowerCase();
    value = match[2].trim();
  } else if (value.startsWith("~")) {
    value = value.slice(1);
  } else if (/^\(*\//.test(value)) {
    type = "xpath";
  }

  switch (type) {
    case "accessibility":
    case "a11y":
    case "desc":
      return { using: "accessibility id", value };
    case "id":
    case "testid":
      return { using: "id", value };
    case "xpath":
      return { using: "xpath", value };
    case "class":
      return { using: "class name", value };
    case "uiautomator":
      requirePlatform(platform, "android", "uiautomator");
      return { using: "-android uiautomator", value };
    case "predicate":
      requirePlatform(platform, "ios", "predicate");
      return { using: "-ios predicate string", value };
    case "classchain":
      requirePlatform(platform, "ios", "classChain");
      return { using: "-ios class chain", value };
    case "text":
      return platform === "ios"
        ? {
            using: "-ios predicate string",
            value: `label == "${predQuote(value)}" OR value == "${predQuote(value)}" OR name == "${predQuote(value)}"`,
          }
        : {
            using: "-android uiautomator",
            value: `new UiSelector().text("${uiQuote(value)}")`,
          };
    case "textcontains":
      return platform === "ios"
        ? {
            using: "-ios predicate string",
            value: `label CONTAINS "${predQuote(value)}" OR value CONTAINS "${predQuote(value)}"`,
          }
        : {
            using: "-android uiautomator",
            value: `new UiSelector().textContains("${uiQuote(value)}")`,
          };
    case "placeholder":
      return platform === "ios"
        ? {
            using: "-ios predicate string",
            value: `placeholderValue == "${predQuote(value)}"`,
          }
        : { using: "xpath", value: `//*[@hint=${xpathQuote(value)}]` };
    default:
      return { using: "accessibility id", value };
  }
}

/* ------------------------------- locator -------------------------------- */

class MobileLocator {
  /**
   * @param {string[]} selectors tried in order, the first one that finds elements wins
   * @param {{name?: string, index?: number|null, timeout?: number}} options
   */
  constructor(selectors, { name, index = null, timeout } = {}) {
    this.selectors = selectors;
    this.name = name || selectors[0];
    this.index = index;
    this.timeout = timeout;
  }

  /* ---------------- narrowing ---------------- */

  nth(index) {
    return new MobileLocator(this.selectors, {
      name: `${this.name} [${index + 1}]`,
      index,
      timeout: this.timeout,
    });
  }

  first() {
    return this.nth(0);
  }

  last() {
    const locator = this.nth(-1);
    locator.name = `${this.name} [last]`;
    return locator;
  }

  /* ---------------- finding ---------------- */

  get waitMs() {
    return this.timeout ?? config().mobile.elementTimeout * 1000;
  }

  async _driver() {
    const { ensureDriver } = require("../contextManager/driverManager");
    return ensureDriver();
  }

  async _findIds() {
    const driver = await this._driver();

    for (const selector of this.selectors) {
      const { using, value } = toStrategy(selector, context.platform);
      const refs = await driver.findElements(using, value);

      if (refs.length > 0) return refs.map(idOf);
    }

    return [];
  }

  _pick(ids) {
    if (ids.length === 0) return undefined;
    if (this.index === null) return ids[0];
    return this.index < 0 ? ids[ids.length + this.index] : ids[this.index];
  }

  /** Number of matching elements right now (no waiting). */
  async count() {
    return (await this._findIds()).length;
  }

  /** Waits until the element exists and returns its id. */
  async resolve(timeout = this.waitMs) {
    const end = Date.now() + timeout;
    let id;

    do {
      id = this._pick(await this._findIds());
      if (id) return id;
      await sleep(300);
    } while (Date.now() < end);

    throw new Error(
      `Element "${this.name}" was not found on the screen within ${Math.round(timeout / 1000)} seconds.\n` +
        `Selector: ${this.selectors.join("  |  ")}\n` +
        `Platform: ${context.platform || "unknown"}`,
    );
  }

  /** Reads something from the element without waiting. Returns undefined when it is not there. */
  async query(fn) {
    const driver = await this._driver();

    for (let attempt = 0; attempt < 3; attempt++) {
      const id = this._pick(await this._findIds());
      if (!id) return undefined;

      try {
        return await fn(driver, id);
      } catch (err) {
        if (!isStale(err)) throw err;
      }
    }

    return undefined;
  }

  /** Waits for the element and runs an action on it. Retries when the element goes stale. */
  async act(fn, { timeout } = {}) {
    const driver = await this._driver();
    let lastError;

    for (let attempt = 0; attempt < 3; attempt++) {
      const id = await this.resolve(timeout);

      try {
        return await fn(driver, id);
      } catch (err) {
        if (!isStale(err)) throw err;
        lastError = err;
      }
    }

    throw lastError;
  }

  /* ---------------- actions ---------------- */

  async click() {
    return this.act((d, id) => d.elementClick(id));
  }

  async doubleTap() {
    return this.act(async (d, id) => {
      const c = await centerOf(d, id);
      await touch.tap(d, c.x, c.y, { count: 2 });
    });
  }

  async longPress(durationMs = 1500) {
    return this.act(async (d, id) => {
      const c = await centerOf(d, id);
      await touch.tap(d, c.x, c.y, { holdMs: durationMs });
    });
  }

  /** Replaces the current text. */
  async fill(text) {
    return this.act(async (d, id) => {
      try {
        await d.elementClear(id);
      } catch {
        // some fields can not be cleared, typing still works
      }
      await d.elementSendKeys(id, String(text));
    });
  }

  /** Types without clearing the field. */
  async type(text) {
    return this.act(async (d, id) => {
      if (context.platform !== "android") return d.elementSendKeys(id, String(text));

      // UiAutomator2 replaces the text on sendKeys, so the current text is kept by hand.
      // An empty field returns its hint as text, which must not be kept.
      const current = (await d.getElementText(id)) || "";
      let hint = "";
      try {
        hint = (await d.getElementAttribute(id, "hint")) || "";
      } catch {
        // attribute not supported
      }
      const keep = current && current !== hint ? current : "";
      return d.elementSendKeys(id, keep + String(text));
    });
  }

  async clear() {
    return this.act((d, id) => d.elementClear(id));
  }

  async rect() {
    return this.act((d, id) => d.getElementRect(id));
  }

  async screenshot() {
    return this.act((d, id) => d.takeElementScreenshot(id));
  }

  async text() {
    return this.act((d, id) => d.getElementText(id));
  }

  async attribute(name) {
    return this.act((d, id) => d.getElementAttribute(id, name));
  }

  /* ---------------- state (no waiting) ---------------- */

  async exists() {
    return (await this.count()) > 0;
  }

  async isVisible() {
    return (await this.query((d, id) => d.isElementDisplayed(id))) === true;
  }

  async isEnabled() {
    return (await this.query((d, id) => d.isElementEnabled(id))) === true;
  }

  async isSelected() {
    return (await this.query((d, id) => d.isElementSelected(id))) === true;
  }

  async isChecked() {
    const value = await this.query(async (d, id) => {
      const checked = await d.getElementAttribute(id, "checked");
      if (checked !== null && checked !== undefined && checked !== "") return checked;
      const val = await d.getElementAttribute(id, "value");
      if (val !== null && val !== undefined && val !== "") return val;
      return d.getElementAttribute(id, "selected");
    });
    return ["true", "1", true, 1].includes(value);
  }

  async isFocused() {
    const value = await this.query(async (d, id) => {
      const focused = await d.getElementAttribute(id, "focused");
      if (focused !== null && focused !== undefined) return focused;
      return d.getElementAttribute(id, "hasKeyboardFocus");
    });
    return ["true", "1", true, 1].includes(value);
  }

  /** true when the element is visible and fully/partly inside the screen */
  async isOnScreen() {
    return (
      (await this.query(async (d, id) => {
        if (!(await d.isElementDisplayed(id))) return false;
        const r = await d.getElementRect(id);
        const win = await touch.windowSize(d);
        return (
          r.x < win.width && r.y < win.height && r.x + r.width > 0 && r.y + r.height > 0
        );
      })) === true
    );
  }

  /** Text for assertions: undefined when the element is not there. */
  async peekText() {
    return this.query((d, id) => d.getElementText(id));
  }

  async peekAttribute(name) {
    return this.query((d, id) => d.getElementAttribute(id, name));
  }

  async waitFor(state = "visible", timeout = this.waitMs) {
    const end = Date.now() + timeout;

    const checks = {
      visible: async () => this.isVisible(),
      hidden: async () => !(await this.isVisible()),
      attached: async () => this.exists(),
      detached: async () => !(await this.exists()),
    };

    if (!checks[state]) throw new Error(`Unknown wait state "${state}".`);

    do {
      if (await checks[state]()) return;
      await sleep(300);
    } while (Date.now() < end);

    throw new Error(
      `Element "${this.name}" did not become ${state} within ${Math.round(timeout / 1000)} seconds.`,
    );
  }
}

function isStale(err) {
  return /stale/i.test(`${err?.name || ""} ${err?.message || ""}`);
}

async function centerOf(driver, id) {
  const r = await driver.getElementRect(id);
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
}

module.exports = { MobileLocator, toStrategy, centerOf, idOf };
