/**
 * Cross-platform touch gestures built on W3C pointer actions.
 * They behave the same on Android (UiAutomator2) and iOS (XCUITest).
 */

const finger = (id, actions) => ({
  type: "pointer",
  id,
  parameters: { pointerType: "touch" },
  actions,
});

const move = (x, y, duration = 0) => ({
  type: "pointerMove",
  duration,
  x: Math.round(x),
  y: Math.round(y),
});
const down = () => ({ type: "pointerDown", button: 0 });
const up = () => ({ type: "pointerUp", button: 0 });
const pause = (duration) => ({ type: "pause", duration });

async function perform(driver, sources) {
  await driver.performActions(sources);
  try {
    await driver.releaseActions();
  } catch {
    // releasing is best effort
  }
}

async function windowSize(driver) {
  const rect = await driver.getWindowRect();
  return { width: rect.width, height: rect.height };
}

async function tap(driver, x, y, { count = 1, holdMs = 0 } = {}) {
  const actions = [move(x, y), down(), pause(holdMs || 50), up()];

  for (let i = 1; i < count; i++) {
    actions.push(pause(80), down(), pause(50), up());
  }

  await perform(driver, [finger("finger1", actions)]);
}

async function swipe(driver, from, to, { durationMs = 600 } = {}) {
  await perform(driver, [
    finger("finger1", [
      move(from.x, from.y),
      down(),
      pause(100),
      move(to.x, to.y, durationMs),
      pause(100),
      up(),
    ]),
  ]);
}

/**
 * Two finger pinch. "out" zooms in (fingers move apart), "in" zooms out.
 */
async function pinch(driver, center, direction, { distance = 200, durationMs = 600 } = {}) {
  const near = 20;
  const far = Math.max(distance, near + 20);
  const [start, end] = direction === "out" ? [near, far] : [far, near];

  await perform(driver, [
    finger("finger1", [
      move(center.x - start, center.y),
      down(),
      pause(100),
      move(center.x - end, center.y, durationMs),
      up(),
    ]),
    finger("finger2", [
      move(center.x + start, center.y),
      down(),
      pause(100),
      move(center.x + end, center.y, durationMs),
      up(),
    ]),
  ]);
}

/**
 * Swipes inside a region. direction is where the FINGER moves.
 * percent is the length of the swipe relative to the region.
 */
async function swipeDirection(driver, direction, { region, percent = 0.5, durationMs = 600 } = {}) {
  const win = await windowSize(driver);
  const area = region || { x: 0, y: 0, width: win.width, height: win.height };

  const cx = area.x + area.width / 2;
  const cy = area.y + area.height / 2;
  const dx = (area.width * percent) / 2;
  const dy = (area.height * percent) / 2;

  const paths = {
    up: [{ x: cx, y: cy + dy }, { x: cx, y: cy - dy }],
    down: [{ x: cx, y: cy - dy }, { x: cx, y: cy + dy }],
    left: [{ x: cx + dx, y: cy }, { x: cx - dx, y: cy }],
    right: [{ x: cx - dx, y: cy }, { x: cx + dx, y: cy }],
  };

  const key = String(direction).toLowerCase();
  if (!paths[key]) {
    throw new Error(
      `Unknown direction "${direction}". Use: up, down, left or right.`,
    );
  }

  await swipe(driver, paths[key][0], paths[key][1], { durationMs });
}

module.exports = { tap, swipe, pinch, swipeDirection, windowSize };
