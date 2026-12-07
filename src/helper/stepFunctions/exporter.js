const { assert } = require("./assertions");
const { actions, elements } = require("./elementActions");
const { gestures } = require("./gestureActions");
const { app } = require("./appActions");
const { device } = require("./deviceActions");
const { api } = require("./APIActions");

module.exports = {
  assert,
  actions,
  elements,
  gestures,
  app,
  device,
  api,
};
