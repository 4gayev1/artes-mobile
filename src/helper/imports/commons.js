const { expect } = require("playwright/test");
const { Given, When, Then } = require("@cucumber/cucumber");
const {
  getElement,
  getSelector,
  extractVarsFromResponse,
  pathToCamelCase,
  saveVar,
  resolveVariable,
  normalizeCrossplatformPath,
} = require("../controller/elementController");
const { context } = require("../../hooks/context");

const { faker } = require("@faker-js/faker");
const dayjs = require("dayjs");

const element = getElement;
const selector = getSelector;
const request = context.request;

const random = faker;
const time = dayjs;

const path = require("path");

// Root folder of the artes-mobile package (src/helper/imports -> package root)
const modulePath = path.resolve(__dirname, "../../../");

// The tester's project. The CLI always starts from the project folder and
// passes it on to the Cucumber process through ARTES_PROJECT_PATH.
const projectPath = process.env.ARTES_PROJECT_PATH || process.cwd();

// Temporary files of a run (allure results, test status, logs...).
const workPath = path.join(projectPath, ".artes-mobile");

const toGlob = (p) => p.split(path.sep).join("/");

const moduleConfig = {
  projectPath: projectPath,
  modulePackageJsonPath: path.join(modulePath, "package.json"),
  modulePath: modulePath,
  workPath: workPath,
  allureResultPath: path.join(workPath, "allure-result"),
  testStatusPath: path.join(workPath, "test-status"),
  reportPath: path.join(projectPath, "report"),
  cucumberConfigPath: path.join(projectPath, "artes.config.js"),
  featuresPath: path.join(projectPath, "tests", "features"),
  stepsPath: toGlob(path.join(projectPath, "tests", "steps", "*.js")),
  pomPath: path.join(projectPath, "tests", "POMs"),
  toGlob,
};

module.exports = {
  expect,
  Given,
  When,
  Then,
  element,
  selector,
  extractVarsFromResponse,
  pathToCamelCase,
  normalizeCrossplatformPath,
  saveVar,
  resolveVariable,
  random,
  time,
  request,
  context,
  moduleConfig,
};
