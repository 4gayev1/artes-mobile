/**
 * Knows which steps need a phone. Scenarios with only API / variable / random-data steps run
 * without a device and without an Appium session, like API tests in Artes.
 *
 * Built-in steps are classified by the file they are defined in. Custom steps of the project
 * don't decide anything: if they use context.driver, the session is opened when they run.
 */
const fs = require("fs");
const path = require("path");
const {
  CucumberExpression,
  RegularExpression,
  ParameterTypeRegistry,
} = require("@cucumber/cucumber-expressions");

const STEPS_DIR = path.join(__dirname, "../../stepDefinitions");

// built-in step files that never touch the device
const DEVICE_FREE_FILES = new Set([
  "API.steps.js",
  "api.assertions.steps.js",
  "random.steps.js",
  "report.steps.js",
  "time.steps.js",
]);

let compiled;

function compile() {
  if (compiled) return compiled;

  const registry = new ParameterTypeRegistry();
  compiled = { device: [], deviceFree: [] };

  for (const file of fs.readdirSync(STEPS_DIR).filter((f) => f.endsWith(".js"))) {
    const source = fs.readFileSync(path.join(STEPS_DIR, file), "utf8");
    const target = DEVICE_FREE_FILES.has(file) ? compiled.deviceFree : compiled.device;

    // Given("..."), When('...'), Then(`...`)
    const re = /\b(?:Given|When|Then)\(\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1/g;
    let match;
    while ((match = re.exec(source))) {
      const text = match[2].replace(/\\(["'`\\])/g, "$1");
      try {
        target.push(new CucumberExpression(text, registry));
      } catch {
        try {
          target.push(new RegularExpression(new RegExp(text), registry));
        } catch {
          // not a step pattern
        }
      }
    }
  }

  return compiled;
}

const matches = (expressions, text) => expressions.some((e) => e.match(text));

/** true when the step is a built-in phone step (tap, type, swipe, assert element ...) */
function isDeviceStep(text) {
  const { device, deviceFree } = compile();
  if (matches(deviceFree, text)) return false;
  return matches(device, text);
}

/** true when at least one step of the scenario (pickle) needs the phone */
function needsDevice(pickle) {
  return (pickle?.steps || []).some((step) => isDeviceStep(step.text));
}

/**
 * Before the run: do the selected scenarios (after tags / names / rerun filters) need a phone?
 * Uses Cucumber's own loading so the selection is exactly the one Cucumber will run.
 * Returns { total, withDevice } or null when it can not be decided (then a device is prepared).
 */
async function planNeedsDevice({ configFile, cwd }) {
  try {
    const { loadConfiguration, loadSources } = require("@cucumber/cucumber/api");
    // internal Cucumber modules (not in its "exports"), loaded by file path
    const cucumberLib = path.join(path.dirname(require.resolve("@cucumber/cucumber/package.json")), "lib");
    const { getPicklesAndErrors } = require(path.join(cucumberLib, "api", "gherkin"));
    const { resolvePaths } = require(path.join(cucumberLib, "paths"));
    const { IdGenerator } = require("@cucumber/messages");

    const silent = { debug() {}, info() {}, warn() {}, error() {} };
    const environment = { cwd, logger: silent, stdout: process.stdout, stderr: process.stderr };

    // Cucumber joins the config path to cwd, an absolute Windows path breaks that
    const file = path.relative(cwd, configFile);
    const { runConfiguration } = await loadConfiguration({ file }, environment);
    const { plan } = await loadSources(runConfiguration.sources, environment);
    const selected = new Set(plan.map((p) => `${p.uri}:${p.location.line}`));

    const { sourcePaths } = await resolvePaths(silent, cwd, runConfiguration.sources);
    const { filterablePickles } = await getPicklesAndErrors({
      newId: IdGenerator.uuid(),
      cwd,
      sourcePaths,
      coordinates: runConfiguration.sources,
      onEnvelope: () => {},
    });

    const pickles = filterablePickles
      .filter(({ pickle, location }) => selected.has(`${pickle.uri}:${location.line}`))
      .map(({ pickle }) => pickle);

    return { total: pickles.length, withDevice: pickles.filter(needsDevice).length };
  } catch (err) {
    if (process.env.ARTES_DEBUG) console.warn("Could not read the selected scenarios:", err);
    return null;
  }
}

module.exports = { isDeviceStep, needsDevice, planNeedsDevice };
