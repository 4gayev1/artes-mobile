const { element } = require("../imports/commons");
const touch = require("../controller/touch");
const { centerOf, idOf } = require("../controller/mobileLocator");
const { ensureDriver } = require("../contextManager/driverManager");

const L = (selector) => (typeof selector === "string" ? element(selector) : selector);

const OPPOSITE = { up: "down", down: "up", left: "right", right: "left" };

const normalizeDirection = (direction) => {
  const d = String(direction).trim().toLowerCase();
  if (!OPPOSITE[d]) {
    throw new Error(`Unknown direction "${direction}". Use: up, down, left or right.`);
  }
  return d;
};

const gestures = {
  /**
   * Moves the finger in the direction on the whole screen, or inside an element.
   * "swipe up" = finger goes up = the content moves up (you see what is below).
   */
  swipe: async (direction, selector, percent = 0.5) => {
    const driver = await ensureDriver();
    direction = normalizeDirection(direction);

    let region;
    if (selector) {
      region = await L(selector).rect();
    }

    await touch.swipeDirection(driver, direction, { region, percent });
  },

  /**
   * Scrolls like a user reads: "scroll down" shows the content below.
   */
  scroll: async (direction, selector, percent = 0.5) => {
    direction = normalizeDirection(direction);
    await gestures.swipe(OPPOSITE[direction], selector, percent);
  },

  /**
   * Scrolls in the direction until the element is on the screen.
   */
  scrollTo: async (selector, direction = "down", maxScrolls = 10, scrollArea) => {
    const locator = L(selector);
    direction = normalizeDirection(direction);

    for (let i = 0; i <= maxScrolls; i++) {
      if (await locator.isOnScreen()) return;
      if (i === maxScrolls) break;
      await gestures.scroll(direction, scrollArea, 0.6);
    }

    throw new Error(
      `Element "${locator.name}" was not found after scrolling ${direction} ${maxScrolls} times.`,
    );
  },

  dragAndDrop: async (sourceSelector, targetSelector) => {
    const driver = await ensureDriver();
    const source = await L(sourceSelector).act((d, id) => centerOf(d, id));
    const target = await L(targetSelector).act((d, id) => centerOf(d, id));

    await touch.swipe(driver, source, target, { durationMs: 800 });
  },

  dragTo: async (sourceSelector, x, y) => {
    const driver = await ensureDriver();
    const source = await L(sourceSelector).act((d, id) => centerOf(d, id));

    await touch.swipe(driver, source, { x: Number(x), y: Number(y) }, { durationMs: 800 });
  },

  /** Zoom in (fingers move apart). */
  zoomIn: async (selector) => {
    const driver = await ensureDriver();
    const center = selector
      ? await L(selector).act((d, id) => centerOf(d, id))
      : await screenCenter(driver);
    await touch.pinch(driver, center, "out");
  },

  /** Zoom out (fingers move together). */
  zoomOut: async (selector) => {
    const driver = await ensureDriver();
    const center = selector
      ? await L(selector).act((d, id) => centerOf(d, id))
      : await screenCenter(driver);
    await touch.pinch(driver, center, "in");
  },
};

async function screenCenter(driver) {
  const win = await touch.windowSize(driver);
  return { x: win.width / 2, y: win.height / 2 };
}

module.exports = { gestures, idOf };
