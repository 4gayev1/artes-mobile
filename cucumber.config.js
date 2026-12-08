const fs = require("fs");
const path = require("path");
const { moduleConfig } = require("./src/helper/imports/commons");

let artesConfig = {};

try {
  if (fs.existsSync(moduleConfig.cucumberConfigPath)) {
    const artesConf = require(moduleConfig.cucumberConfigPath);
    artesConfig = artesConf || {};
  }
} catch (error) {
  console.warn("Error reading config file:", error.message);
  console.log("Proceeding with default config.");
}

/* ---------------------------- small helpers ---------------------------- */

const envBool = (key, configValue, fallback = false) => {
  if (process.env[key] !== undefined && process.env[key] !== "") {
    return process.env[key] === "true";
  }
  return configValue !== undefined ? Boolean(configValue) : fallback;
};

const envNumber = (key, configValue, fallback) => {
  if (process.env[key] !== undefined && process.env[key] !== "") {
    const n = Number(process.env[key]);
    if (!Number.isNaN(n)) return n;
  }
  return configValue !== undefined && configValue !== null && configValue !== ""
    ? Number(configValue)
    : fallback;
};

const envString = (key, configValue, fallback = "") => {
  if (process.env[key] !== undefined && process.env[key] !== "") {
    return process.env[key];
  }
  return configValue !== undefined && configValue !== null
    ? configValue
    : fallback;
};

const envJSON = (key, configValue, fallback) => {
  if (process.env[key]) {
    try {
      return JSON.parse(process.env[key]);
    } catch {
      console.error(`Invalid JSON in ${key}:`, process.env[key]);
    }
  }
  return configValue !== undefined ? configValue : fallback;
};

/* ------------------------------- formats ------------------------------- */

// Cucumber needs every part of "formatter:target" quoted, and formatter files as file:// URLs on Windows.
const formatSpec = (file, target) =>
  `"${require("url").pathToFileURL(file).href}":"${moduleConfig.toGlob(target)}"`;

const defaultFormats = [
  "rerun:@rerun.txt",
  "progress-bar",
  formatSpec(
    path.join(moduleConfig.modulePath, "src/helper/controller/status-formatter.js"),
    path.join(moduleConfig.workPath, "null"),
  ),
];
const userFormatsFromEnv = process.env.REPORT_FORMAT
  ? JSON.parse(process.env.REPORT_FORMAT)
  : [];

const userFormatsFromConfig = artesConfig.format || [];

const finalFormats = [
  ...new Set([
    ...defaultFormats,
    ...userFormatsFromEnv,
    ...userFormatsFromConfig,
  ]),
];

/* ---------------------------- environment ------------------------------ */

function resolveEnv(artesConfig) {
  if (typeof artesConfig.baseURL === "object" && artesConfig.baseURL !== null) {
    if (
      process.env.ENV &&
      Object.prototype.hasOwnProperty.call(
        artesConfig.baseURL,
        process.env.ENV.trim(),
      )
    ) {
      return process.env.ENV.trim();
    } else if (
      artesConfig.env &&
      Object.prototype.hasOwnProperty.call(
        artesConfig.baseURL,
        artesConfig.env.trim(),
      )
    ) {
      return artesConfig.env.trim();
    } else {
      return Object.keys(artesConfig.baseURL)[0];
    }
  }

  return process.env.ENV || artesConfig.env || "";
}
const env = resolveEnv(artesConfig);

function loadVariables(cliVariables, artesConfigVariables) {
  if (cliVariables) {
    try {
      cliVariables = JSON.parse(cliVariables);
    } catch (err) {
      console.error("Invalid JSON in --saveVar:", process.env.VARS);
      cliVariables = {};
    }
  }

  return {
    ...(artesConfigVariables || {}),
    ...cliVariables,
  };
}

const resolveFeaturePaths = (basePath, value) => {
  return (Array.isArray(value) ? value : String(value).split(","))
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => moduleConfig.toGlob(path.resolve(basePath, p)));
};

const resolveStepPaths = () => {
  const value = process.env.STEP_DEFINITIONS || artesConfig.steps;
  if (!value) return [moduleConfig.stepsPath];
  return resolveFeaturePaths(moduleConfig.projectPath, value);
};

/* ------------------------------- mobile -------------------------------- */

const appiumUrl = envString(
  "APPIUM_URL",
  artesConfig?.appium?.url,
  `http://127.0.0.1:${artesConfig?.appium?.port || 4723}`,
);

const { normalizeApp } = require("./src/helper/controller/appResolver");
const { normalizeFarm } = require("./src/helper/farm/providers");

// BrowserStack / Sauce Labs / LambdaTest / own device lab. null = local devices
const farm = normalizeFarm(artesConfig.farm);

function normalizePlatform(value) {
  const v = String(value || "").trim().toLowerCase();
  if (["android", "droid"].includes(v)) return "android";
  if (["ios", "iphone", "ipad", "iphoneos"].includes(v)) return "ios";
  return v;
}

const mobile = {
  // android | ios. Empty = android. Scenarios with only API steps never use a device.
  // "os" is the name used in the docs, "platform" still works.
  platform:
    normalizePlatform(envString("PLATFORM", artesConfig.os || artesConfig.platform, "")) || "android",
  // e.g. "14", "17.4", "API 34". Empty = any connected device / the newest emulator or simulator
  osVersion: String(envString("OS_VERSION", artesConfig.osVersion, "")).trim(),
  // device name / udid / model. Can be a list (comma separated on the CLI).
  device: envString("DEVICE", artesConfig.device, ""),
  avd: envString("AVD", artesConfig.avd, ""),
  simulator: envString("SIMULATOR", artesConfig.simulator, ""),
  // devices that were found & selected by the CLI before the run
  devices: envJSON("ARTES_DEVICES", [], []),

  // { android?, ios?, any? } - each value is an app file (.apk/.ipa/.app/URL) or an app id (com.example.shop)
  app: normalizeApp(
    [artesConfig.appPackage, "android"],
    [artesConfig.bundleId, "ios"],
    artesConfig.app,
    [artesConfig.apk, "android"],
    [artesConfig.ipa, "ios"],
    process.env.APP,
    [process.env.APK, "android"],
    [process.env.IPA, "ios"],
    [process.env.APP_PACKAGE, "android"],
    [process.env.BUNDLE_ID, "ios"],
  ),
  // optional: Android activity to start. Without it the app's start screen is used.
  appActivity: envString("APP_ACTIVITY", artesConfig.appActivity, ""),
  noReset: envBool("NO_RESET", artesConfig.noReset, false),
  fullReset: envBool("FULL_RESET", artesConfig.fullReset, false),
  orientation: envString("ORIENTATION", artesConfig.orientation, ""),

  // raw Appium capabilities
  capabilities: {
    ...(artesConfig.capabilities || {}),
    ...envJSON("CAPABILITIES", {}, {}),
  },
  android: artesConfig.android || {},
  ios: artesConfig.ios || {},

  // false = a new Appium session for every scenario (isolated, slower)
  // true  = one session per worker, the app is restarted between scenarios
  // true (default): one Appium session per worker for all scenarios, the app is reset between them
  // (like a new browser context in Artes, but without starting a new session every time).
  // Device farms: a new session per scenario, so the farm shows one session per scenario.
  reuseSession: envBool("REUSE_SESSION", artesConfig.reuseSession, !farm),
  // between scenarios: "clear" = clear the app data and start it (fresh state, default),
  // "restart" = only restart the app, "none" = keep the app as the previous scenario left it
  appReset: String(
    envString("APP_RESET", artesConfig.appReset, artesConfig.noReset ? "restart" : "clear"),
  ).toLowerCase(),
  // seconds to wait for an element to show up before an action/assertion fails
  elementTimeout: envNumber("ELEMENT_TIMEOUT", artesConfig.elementTimeout, 15),
  // seconds to wait for Appium to create a session
  // (farms can take a few minutes to give a phone)
  sessionTimeout: envNumber("SESSION_TIMEOUT", artesConfig.sessionTimeout, farm ? 360 : 180),
  farm,
  // cloud farms record a video of every session themselves
  recordVideo: envBool("RECORD_VIDEO", artesConfig.recordVideo, !(farm && farm.provider !== "custom")),
  deviceLogs: envBool("DEVICE_LOGS", artesConfig.deviceLogs, false),
  headless: envBool("MODE", artesConfig.headless, false),
  slowMo: process.env.SLOWMO
    ? Number(process.env.SLOWMO) * 1000
    : (artesConfig?.slowMo || 0) * 1000,

  appium: {
    url: appiumUrl,
    autoStart: envBool("APPIUM_AUTOSTART", artesConfig?.appium?.autoStart, true),
    args: artesConfig?.appium?.args || [],
  },
};

/* ------------------------------- export -------------------------------- */

module.exports = {
  default: {
    // File paths and patterns
    testPercentage: envNumber("PERCENTAGE", artesConfig.testPercentage, 0), // number - Percentage of tests that must pass (0-100)
    timeout: envNumber("TIMEOUT", artesConfig.timeout, 60) * 1000, // Default step timeout in seconds
    paths: process.env.RERUN
      ? [process.env.RERUN.startsWith("@") ? process.env.RERUN : `@${process.env.RERUN}`]
      : process.env.FEATURES
        ? resolveFeaturePaths(moduleConfig.projectPath, process.env.FEATURES)
        : artesConfig.features
          ? resolveFeaturePaths(moduleConfig.projectPath, artesConfig.features)
          : [moduleConfig.toGlob(moduleConfig.featuresPath)], // Paths to feature files
    require: [
      ...resolveStepPaths(),
      moduleConfig.toGlob(
        path.join(moduleConfig.modulePath, "src/stepDefinitions/*.js"),
      ),
      moduleConfig.toGlob(path.join(moduleConfig.modulePath, "src/hooks/hooks.js")),
    ], // Support code paths (CommonJS)
    pomPath: artesConfig.pomPath
      ? path.join(moduleConfig.projectPath, artesConfig.pomPath)
      : moduleConfig.pomPath,
    import: artesConfig.import || [], // Support code paths

    report:
      process.env.REPORT === "true" ||
      process.env.REPORT_WITH_TRACE === "true" ||
      artesConfig.report === true ||
      artesConfig.reportWithTrace === true,

    // Include successful tests (screenshot + video) in the report
    successReport: envBool("REPORT_SUCCESS", artesConfig.reportSuccess, false),

    format: finalFormats, // Formatter names/paths
    formatOptions: {
      resultsDir: moduleConfig.allureResultPath,
      // Allure sends its data as attachments; without this Cucumber prints
      // "Attachment (application/vnd.allure.message+json)" lines under failed scenarios.
      printAttachments: false,
      ...(artesConfig.formatOptions || {}),
    }, // Formatter options

    // Execution options
    parallel: envNumber("PARALLEL", artesConfig.parallel, 1), // Number of parallel workers
    dryRun: envBool("DRYRUN", artesConfig.dryRun, false), // Prepare test run without execution
    failFast: artesConfig.failFast || false, // Stop on first test failure
    forceExit: artesConfig.forceExit || false, // Force process.exit() after tests
    strict: artesConfig.strict !== undefined ? artesConfig.strict : true, // Fail on pending steps
    backtrace: artesConfig.backtrace || false, // Show full backtrace for errors

    // Trace of every scenario (steps, screenshots, Appium commands, API calls), like in Artes:
    // trace keeps the files in ./traces, reportWithTrace attaches them to the Allure report
    trace: envBool("TRACE", artesConfig.trace, false),
    reportWithTrace: envBool("REPORT_WITH_TRACE", artesConfig.reportWithTrace, false),

    // Filtering and organization
    tags: process.env.RUN_TAGS
      ? JSON.parse(process.env.RUN_TAGS)
      : artesConfig.tags || "", // Tag expression to filter scenarios
    name: artesConfig.name || [], // Run scenarios matching regex
    order: artesConfig.order || "defined", // Run order (defined/random)
    language: artesConfig.language || "en", // Default feature file language

    // Module loading
    loader: artesConfig.loader || [], // Module loader specifications
    requireModule: artesConfig.requireModule || [], // Transpilation module names

    // Retry logic
    retry: envNumber("RETRY", artesConfig.retry, 0), // Retry attempts for failing tests
    retryTagFilter: artesConfig.retryTagFilter || "", // Tag expression for retries

    // Publishing
    publish: artesConfig.publish || false, // Publish to cucumber.io

    // World parameters
    worldParameters: artesConfig.worldParameters || {}, // Custom world parameters
  },
  report: {
    logo: process.env.LOGO ? process.env.LOGO : artesConfig?.logo || "./logo.png",
    brandName: process.env.BRAND_NAME
      ? process.env.BRAND_NAME
      : artesConfig?.brandName || "ARTES",
    reportName: process.env.REPORT_NAME
      ? process.env.REPORT_NAME
      : artesConfig?.reportName || "ARTES REPORT",
    singleFileReport: envBool("SINGLE_FILE_REPORT", artesConfig.singleFileReport, false),
    zip: envBool("ZIP", artesConfig.zip, false),
  },
  ai: {
    ai: String(process.env.AI ?? artesConfig?.ai?.ai ?? false) === "true",
    url: process.env.AI_URL ? process.env.AI_URL : artesConfig?.ai?.url || "",
    model: process.env.AI_MODEL
      ? process.env.AI_MODEL
      : artesConfig?.ai?.model || "gpt-4o",
    key: process.env.AI_KEY ? process.env.AI_KEY : artesConfig?.ai?.key || "",
    language: process.env.AI_LANGUAGE
      ? process.env.AI_LANGUAGE
      : artesConfig?.ai?.language || "English",
    maxTokens: process.env.MAX_TOKENS
      ? parseInt(process.env.MAX_TOKENS)
      : artesConfig?.ai?.maxTokens || 4000,
    maxReports: process.env.MAX_REPORTS
      ? parseInt(process.env.MAX_REPORTS)
      : artesConfig?.ai?.maxReports || 10,
  },
  env: env,
  variables: loadVariables(process.env.VARS, artesConfig.variables),
  baseURL: process.env.BASE_URL
    ? JSON.parse(process.env.BASE_URL)
    : artesConfig?.baseURL
      ? artesConfig?.baseURL
      : "",
  mobile,
};
