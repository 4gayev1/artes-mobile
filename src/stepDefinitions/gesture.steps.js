const { When } = require("../helper/imports/commons");
const { gestures, elements } = require("../helper/stepFunctions/exporter");


// Swipe (the finger moves in the given direction)

When(
  "User swipes up",
  async function () {
    await gestures.swipe("up");
  },
);

When(
  "User swipes down",
  async function () {
    await gestures.swipe("down");
  },
);

When(
  "User swipes left",
  async function () {
    await gestures.swipe("left");
  },
);

When(
  "User swipes right",
  async function () {
    await gestures.swipe("right");
  },
);

When(
  "User swipes {word} on {string}",
  async function (direction, selector) {
    await gestures.swipe(direction, selector);
  },
);


// Scroll (the content moves the way a user reads it: scroll down shows what is below)

When(
  "User scrolls up",
  async function () {
    await gestures.scroll("up");
  },
);

When(
  "User scrolls down",
  async function () {
    await gestures.scroll("down");
  },
);

When(
  "User scrolls left",
  async function () {
    await gestures.scroll("left");
  },
);

When(
  "User scrolls right",
  async function () {
    await gestures.scroll("right");
  },
);

When(
  "User scrolls {word} in {string}",
  async function (direction, selector) {
    await gestures.scroll(direction, selector);
  },
);

When(
  "User scrolls to {string}",
  async function (selector) {
    await gestures.scrollTo(selector, "down");
  },
);

When(
  "User scrolls down to {string}",
  async function (selector) {
    await gestures.scrollTo(selector, "down");
  },
);

When(
  "User scrolls up to {string}",
  async function (selector) {
    await gestures.scrollTo(selector, "up");
  },
);

When(
  "User scrolls right to {string}",
  async function (selector) {
    await gestures.scrollTo(selector, "right");
  },
);

When(
  "User scrolls left to {string}",
  async function (selector) {
    await gestures.scrollTo(selector, "left");
  },
);


// Drag and zoom

When(
  "User drags {string} to {string}",
  async function (source, target) {
    await gestures.dragAndDrop(source, target);
  },
);

When(
  "User drags {string} to {int}, {int} position",
  async function (source, x, y) {
    await gestures.dragTo(source, x, y);
  },
);

When(
  "User zooms in",
  async function () {
    await gestures.zoomIn();
  },
);

When(
  "User zooms out",
  async function () {
    await gestures.zoomOut();
  },
);

When(
  "User zooms in on {string}",
  async function (selector) {
    await gestures.zoomIn(selector);
  },
);

When(
  "User zooms out on {string}",
  async function (selector) {
    await gestures.zoomOut(selector);
  },
);
