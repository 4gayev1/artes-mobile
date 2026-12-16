#!/usr/bin/env node
const fs = require("fs");
const path = require("path");

const projectPath = process.cwd();
process.env.ARTES_PROJECT_PATH = projectPath;

// A corporate HTTP(S)_PROXY must never be used to reach the local Appium server.
for (const key of ["NO_PROXY", "no_proxy"]) {
  const current = (process.env[key] || "").split(",").map((s) => s.trim()).filter(Boolean);
  process.env[key] = [...new Set([...current, "localhost", "127.0.0.1", "::1"])].join(",");
}

const artesConfigPath = path.resolve(projectPath, "artes.config.js");

let artesConfig = {};

if (fs.existsSync(artesConfigPath)) {
  artesConfig = require(artesConfigPath);
}

const args = process.argv.slice(2);

const setEnvValue = (key, value) => {
  if (value !== undefined && value !== null && value !== false && value !== "")
    process.env[key] = value;
};

const getArgValue = (flag) => {
  const index = args.indexOf(flag);
  if (index < 0) return undefined;
  const value = args[index + 1];
  return value === undefined || value.startsWith("--") ? undefined : value;
};

const has = (...names) => names.some((n) => args.includes(n));

const flags = {
  // Main
  help: has("-h", "--help"),
  version: has("-v", "--version"),
  create: has("-c", "--create"),
  createYes: has("-y", "--yes"),
  noDeps: has("--noDeps"),

  // Sub-command help pages
  reportHelp: args[0] === "report" && has("--help"),
  mobileHelp: args[0] === "mobile" && has("--help"),
  executionHelp: args[0] === "execution" && has("--help"),
  aiHelp: args[0] === "ai" && has("--help"),

  // Sub-commands
  devices: args[0] === "devices",
  doctor: args[0] === "doctor",
  apps: args[0] === "apps",

  // Reporting
  report: has("-r", "--report"),
  reportSuccess: has("--reportSuccess"),
  noVideo: has("--noVideo"),
  deviceLogs: has("--deviceLogs"),
  singleFileReport: has("--singleFileReport"),
  zip: has("--zip"),
  uploadReport: has("--uploadReport"),
  live: has("--live"),

  // Mobile
  headless: has("--headless"),
  noReset: has("--noReset"),
  fullReset: has("--fullReset"),
  reuseSession: has("--reuseSession"),

  // Execution
  dryRun: has("--dryRun"),

  // AI
  ai: has("--ai"),
};

const reportWithTrace = has("-rwt", "--reportWithTrace") || artesConfig.reportWithTrace;
const liveEnabled = flags.live || artesConfig.live;
const shouldReport = flags.report || artesConfig.report || reportWithTrace || liveEnabled;
const traceEnabled = has("--trace") || artesConfig.trace;

// Reporting & Branding
setEnvValue("REPORT", shouldReport ? "true" : undefined);
setEnvValue("REPORT_SUCCESS", flags.reportSuccess ? "true" : undefined);
setEnvValue("REPORT_WITH_TRACE", reportWithTrace ? "true" : undefined);
setEnvValue("TRACE", traceEnabled ? "true" : undefined);
setEnvValue("SINGLE_FILE_REPORT", flags.singleFileReport ? "true" : undefined);
setEnvValue("ZIP", flags.zip ? "true" : undefined);
setEnvValue("LOGO", getArgValue("--logo"));
setEnvValue("BRAND_NAME", getArgValue("--brandName"));
setEnvValue("REPORT_NAME", getArgValue("--reportName"));
setEnvValue("RECORD_VIDEO", flags.noVideo ? "false" : undefined);
setEnvValue("DEVICE_LOGS", flags.deviceLogs ? "true" : undefined);

if (shouldReport) {
  const { toGlob, workPath } = require("./src/helper/imports/commons").moduleConfig;
  const allureReporter = require.resolve("allure-cucumberjs/reporter");
  process.env.REPORT_FORMAT = JSON.stringify([
    `"${require("url").pathToFileURL(allureReporter).href}":"${toGlob(path.join(workPath, "allure-stream.txt"))}"`,
  ]);
}

const reporterURL = getArgValue("--reporterURL");
const projectName = getArgValue("--projectName");
const projectType = getArgValue("--projectType");
const reportPath = getArgValue("--reportPath");

setEnvValue("REPORTER_URL", reporterURL);
setEnvValue("PROJECT_NAME", projectName);
setEnvValue("PROJECT_TYPE", projectType);
setEnvValue("REPORT_PATH", reportPath);

// Mobile
setEnvValue("PLATFORM", getArgValue("--platform") || getArgValue("--os"));
setEnvValue("OS_VERSION", getArgValue("--osVersion"));
setEnvValue("DEVICE", getArgValue("--device"));
setEnvValue("AVD", getArgValue("--avd"));
setEnvValue("SIMULATOR", getArgValue("--simulator"));
setEnvValue("APP", getArgValue("--app"));
setEnvValue("APK", getArgValue("--apk"));
setEnvValue("IPA", getArgValue("--ipa"));
setEnvValue("APP_PACKAGE", getArgValue("--appPackage"));
setEnvValue("APP_ACTIVITY", getArgValue("--appActivity"));
setEnvValue("BUNDLE_ID", getArgValue("--bundleId"));
setEnvValue("NO_RESET", flags.noReset ? "true" : undefined);
setEnvValue("FULL_RESET", flags.fullReset ? "true" : undefined);
setEnvValue("ORIENTATION", getArgValue("--orientation"));
setEnvValue("CAPABILITIES", getArgValue("--capabilities"));
setEnvValue("APPIUM_URL", getArgValue("--appiumURL"));
setEnvValue("REUSE_SESSION", flags.reuseSession ? "true" : has("--newSession") ? "false" : undefined);
setEnvValue("APP_RESET", getArgValue("--appReset"));
setEnvValue("ELEMENT_TIMEOUT", getArgValue("--elementTimeout"));
setEnvValue("SESSION_TIMEOUT", getArgValue("--sessionTimeout"));
setEnvValue("MODE", flags.headless ? "true" : undefined);

// Device farm
setEnvValue("FARM", getArgValue("--farm"));
setEnvValue("FARM_DEVICES", getArgValue("--farmDevice"));
setEnvValue("FARM_USER", getArgValue("--farmUser"));
setEnvValue("FARM_KEY", getArgValue("--farmKey"));
setEnvValue("FARM_URL", getArgValue("--farmUrl"));
setEnvValue("FARM_REGION", getArgValue("--farmRegion"));
setEnvValue("FARM_BUILD", getArgValue("--build"));
setEnvValue("FARM_TUNNEL", has("--tunnel") ? "true" : undefined);
setEnvValue("FARM_TUNNEL_NAME", getArgValue("--tunnelName"));

// Execution
const baseURL = getArgValue("--baseURL");
const featureFiles = getArgValue("--features");
const tags = getArgValue("--tags");

setEnvValue("BASE_URL", baseURL ? JSON.stringify(baseURL) : undefined);
setEnvValue("ENV", getArgValue("--env"));
setEnvValue("VARS", getArgValue("--saveVar"));
setEnvValue("FEATURES", featureFiles);
setEnvValue("STEP_DEFINITIONS", getArgValue("--stepDef"));
setEnvValue("RUN_TAGS", tags ? JSON.stringify(tags) : undefined);
setEnvValue("PARALLEL", getArgValue("--parallel"));
setEnvValue("RETRY", getArgValue("--retry"));
setEnvValue("RERUN", getArgValue("--rerun"));
setEnvValue("DRYRUN", flags.dryRun ? "true" : undefined);
setEnvValue("PERCENTAGE", getArgValue("--percentage"));
setEnvValue("TIMEOUT", getArgValue("--timeout"));
setEnvValue("SLOWMO", getArgValue("--slowMo"));

// AI
setEnvValue("AI", flags.ai ? "true" : undefined);
setEnvValue("AI_URL", getArgValue("--aiURL"));
setEnvValue("AI_MODEL", getArgValue("--aiModel"));
setEnvValue("AI_KEY", getArgValue("--aiKey"));
setEnvValue("AI_LANGUAGE", getArgValue("--aiLanguage"));
setEnvValue("MAX_TOKENS", getArgValue("--maxTokens"));
setEnvValue("MAX_REPORTS", getArgValue("--maxReports"));

/* ------------------------------------------------------------------------ */

/**
 * The OS of the run: --os / "os" in the config, android when nothing is set.
 * Stops when os is not set but the app or simulator setting only fits iOS, so the tester is not
 * surprised by an Android run.
 */
function resolveOs(mobile) {
  const explicit = Boolean(
    process.env.PLATFORM || artesConfig.os || artesConfig.platform,
  );
  if (explicit) return mobile.platform;

  const { platformOfApp, normalizeApp } = require("./src/helper/controller/appResolver");
  // An app given on the CLI says more about the wanted OS than the one in the config file
  const cliApp = normalizeApp(
    process.env.APP,
    [process.env.APK, "android"],
    [process.env.IPA, "ios"],
  );
  const fromApp = platformOfApp(Object.keys(cliApp).length ? cliApp : mobile.app);
  if (fromApp === "ios" || (mobile.simulator && !mobile.avd)) {
    throw new Error(
      'The app / simulator is for iOS, but "os" is not set (empty means android). ' +
        'Set os: "ios" in artes.config.js or run with --os ios.',
    );
  }

  return "android";
}

/** Fails early when an app file does not exist, instead of after the emulator has started. */
function checkAppFiles(app, platform) {
  const { isAppFile } = require("./src/helper/controller/appResolver");

  for (const [key, file] of Object.entries(app || {})) {
    if (!isAppFile(file) || /^https?:\/\//i.test(file) || /^(bs|lt):\/\/|^storage:/i.test(file)) continue;
    if (platform && platform !== "api" && key !== "any" && key !== platform) continue;

    const full = path.resolve(projectPath, file);
    if (!fs.existsSync(full)) {
      throw new Error(`The ${key === "any" ? "app" : key === "android" ? "APK" : "IPA / app"} file was not found: ${full}`);
    }
  }
}

/**
 * Finds / starts the device(s) and the Appium server for this run.
 * Returns { devices, stopAppium }.
 */
async function prepareMobile() {
  const { selectDevices } = require("./src/helper/controller/deviceSelector");
  const { startAppium } = require("./src/helper/contextManager/appiumServer");
  const mobile = require("./cucumber.config").mobile;

  const platform = resolveOs(mobile);
  process.env.PLATFORM = platform; // the Cucumber workers use the same OS

  if (!["android", "ios"].includes(platform)) {
    throw new Error(`Unknown os "${platform}". Use android or ios.`);
  }

  // Like Artes: API scenarios need nothing. Only prepare a phone when a selected scenario uses one.
  const { planNeedsDevice } = require("./src/helper/controller/stepClassifier");
  const plan = await planNeedsDevice({
    configFile: path.join(__dirname, "cucumber.config.js"),
    cwd: projectPath,
  });

  if (plan && plan.withDevice === 0) {
    if (plan.total > 0) {
      console.log(
        `📱 No selected scenario uses the phone (${plan.total} API scenario${plan.total === 1 ? "" : "s"}), running without a device.`,
      );
    }
    return { devices: [], stopAppium: () => {} };
  }

  // Device farm: the phones are in the cloud / lab. No local devices, emulators or Appium server.
  if (mobile.farm) {
    const { prepareFarm } = require("./src/helper/farm/farmManager");
    const { moduleConfig } = require("./src/helper/imports/commons");
    const devices = await prepareFarm({
      farm: mobile.farm,
      platform,
      app: mobile.app,
      projectPath,
      workPath: moduleConfig.workPath,
    });

    process.env.ARTES_DEVICES = JSON.stringify(devices);
    // one worker per farm phone, unless --parallel / parallel says otherwise
    if (!process.env.PARALLEL && !artesConfig.parallel) process.env.PARALLEL = String(devices.length);
    return { devices, stopAppium: () => {} };
  }

  checkAppFiles(mobile.app, platform);

  // Appium's Android driver needs ANDROID_HOME / ANDROID_SDK_ROOT: set them when missing (first run)
  if (platform === "android") {
    require("./src/helper/controller/androidEnv").ensureAndroidEnv({
      persistForUser: artesConfig.setupEnv !== false,
    });
  }

  if (platform === "ios" && process.platform !== "darwin") {
    throw new Error("iOS tests can only run on macOS (Xcode is required).");
  }

  const devices = await selectDevices({
    platform,
    count: Number(process.env.PARALLEL || artesConfig.parallel || 1),
    osVersion: mobile.osVersion || undefined,
    device: mobile.device,
    avd: mobile.avd,
    simulator: mobile.simulator,
    headless: mobile.headless,
  });

  if (devices.length === 0) {
    if (platform) {
      throw new Error(
        `No ${platform === "android" ? "Android" : "iOS"} device was found. ` +
          `Connect a device or create an emulator/simulator. ` +
          `Run "artes-mobile devices" or "artes-mobile doctor" for help.`,
      );
    }

    console.warn(
      "\x1b[33mNo mobile device was found. Only API scenarios (tagged @api) can run. " +
        'Use "artes-mobile devices" to check your devices.\x1b[0m\n',
    );
    return { devices: [], stopAppium: () => {} };
  }

  console.log(`\n📱 Device${devices.length > 1 ? "s" : ""} for this run:`);
  const { describe } = require("./src/helper/controller/deviceDiscovery");
  devices.forEach((d) => console.log(`  - ${describe(d)}`));
  console.log("");

  process.env.ARTES_DEVICES = JSON.stringify(devices);

  // every Cucumber worker owns one device
  const requested = Number(process.env.PARALLEL || artesConfig.parallel || 1);
  if (devices.length > 1 && !process.env.PARALLEL && !artesConfig.parallel) {
    process.env.PARALLEL = String(devices.length);
  } else if (requested > devices.length) {
    console.warn(
      `\x1b[33m--parallel ${requested} is more than the ${devices.length} selected device(s). Using ${devices.length}.\x1b[0m`,
    );
    process.env.PARALLEL = String(devices.length);
  }

  // The config of this process was built before the devices were known.
  delete require.cache[require.resolve("./cucumber.config.js")];
  const refreshed = require("./cucumber.config").mobile;

  const { stop } = await startAppium({
    url: refreshed.appium.url,
    autoStart: refreshed.appium.autoStart,
    platforms: [...new Set(devices.map((d) => d.platform))],
    args: refreshed.appium.args,
  });

  return { devices, stopAppium: stop };
}

async function main() {
  const {
    showHelp,
    showMobileHelp,
    showExecutionHelp,
    showReportingHelp,
    showAIHelp,
    showVersion,
    createProject,
    runTests,
    generateReport,
    cleanUp,
    listDevices,
    doctor,
    listApps,
    listProfiles,
  } = require("./src/helper/executers/exporter");

  if (flags.reportHelp) return showReportingHelp();
  if (flags.mobileHelp) return showMobileHelp();
  if (flags.executionHelp) return showExecutionHelp();
  if (flags.aiHelp) return showAIHelp();

  if (flags.help) return showHelp();
  if (flags.version) return showVersion();
  if (flags.create) return createProject(flags.createYes, flags.noDeps);
  if (flags.devices || flags.doctor || flags.apps) {
    require("./src/helper/controller/androidEnv").ensureAndroidEnv({ persistForUser: false, quiet: true });
  }
  if (flags.devices && has("--profiles")) return listProfiles();
  if (flags.devices) return listDevices();
  if (flags.doctor) return doctor();
  if (flags.apps) return listApps({ all: has("--all") });

  const { moduleConfig } = require("./src/helper/imports/commons");

  fs.rmSync(path.join(moduleConfig.workPath, "test-status"), { recursive: true, force: true });
  fs.rmSync(moduleConfig.allureResultPath, { recursive: true, force: true });
  fs.mkdirSync(moduleConfig.workPath, { recursive: true });

  let stopAppium = () => {};

  // After the run: "started" closes the emulators / simulators this run started (default),
  // "all" every running one (never real devices), "none" keeps them open.
  const closeMode = has("--keepDevices")
    ? "none"
    : getArgValue("--closeDevices") || artesConfig.closeDevices || "started";

  let liveRun = null;
  let finishing = false;
  const finish = async (code) => {
    if (finishing) return;
    finishing = true;
    stopAppium();
    if (liveRun) {
      liveRun.stop();
      await liveRun.finish();
    }
    try {
      await require("./src/helper/controller/deviceDiscovery").closeDevices(closeMode);
    } catch (err) {
      console.warn(`Could not close the emulators: ${err.message}`);
    }
    cleanUp();
    process.exit(code);
  };

  // Ctrl+C: still close what this run started
  process.once("SIGINT", () => finish(130));

  try {
    ({ stopAppium } = await prepareMobile());
  } catch (error) {
    console.error(`\n\x1b[31m❌ ${error.message}\x1b[0m\n`);
    return await finish(1);
  }

  if (liveEnabled && (reporterURL || artesConfig.reporterURL)) {
    const { startLive } = require("./src/helper/controller/liveReporter");
    liveRun = startLive({
      reporterURL: reporterURL || artesConfig.reporterURL,
      projectName: projectName || artesConfig.projectName || "Artes Report",
      projectType: projectType || artesConfig.projectType || "Artes",
      reportName: getArgValue("--reportName") || artesConfig.reportName || "Artes Report",
      resultsDir: moduleConfig.allureResultPath,
    });
  } else if (liveEnabled) {
    console.warn("--live needs --reporterURL, live streaming is off");
  }

  // a live run always ends with its report: zip it and upload it
  if (liveRun) process.env.ZIP = "true";

  const cucumberExitCode = await runTests();
  if (liveRun) liveRun.stop();

  const { testCoverageCalculator } = require("./src/helper/controller/testCoverageCalculator");
  const { logPomWarnings } = require("./src/helper/controller/pomCollector");
  const { findDuplicateTestNames } = require("./src/helper/controller/findDuplicateTestNames");
  const { getExecutor } = require("./src/helper/controller/getExecutor");
  const { getEnvInfo } = require("./src/helper/controller/getEnvInfo");
  const { uploadReport } = require("./src/helper/controller/reportUploader");

  const testPercentage = process.env.PERCENTAGE
    ? Number(process.env.PERCENTAGE)
    : artesConfig.testPercentage || 0;

  const testCoverage = testCoverageCalculator({ percentage: testPercentage });

  if (!testCoverage) {
    return await finish(1);
  }

  if (testCoverage.totalTests === 0) {
    return await finish(Number(process.env.EXIT_CODE || (flags.dryRun ? 0 : 1)));
  }

  // Without a required percentage every failed scenario fails the run. The result comes from the
  // scenario status file: Cucumber's own exit code is not reliable (Node on Windows can crash
  // while Cucumber shuts down, after every scenario already finished).
  if (testPercentage <= 0) {
    process.env.EXIT_CODE = testCoverage.notPassed > 0 ? "1" : "0";
  }
  void cucumberExitCode;

  logPomWarnings();
  findDuplicateTestNames();

  // like Artes: the trace files only stay in ./traces with --trace
  if (!traceEnabled) {
    fs.rmSync(path.join(projectPath, "traces"), { recursive: true, force: true });
  }

  if (shouldReport) {
    getExecutor();
    getEnvInfo();
    await generateReport();
  }

  try {
    if (flags.uploadReport || artesConfig.uploadReport || liveRun) {
      await uploadReport({
        reporterURL: reporterURL || artesConfig.reporterURL,
        projectName: projectName || artesConfig.projectName || "Artes Report",
        projectType: projectType || artesConfig.projectType || "Artes",
        reportName: getArgValue("--reportName") || artesConfig.reportName || "Artes Report",
        reportPath: reportPath || artesConfig.reportPath || path.join(process.cwd(), "report.zip"),
        liveRunId: liveRun ? await liveRun.getRunId() : null,
      });
    }
  } catch (err) {
    console.error("Upload failed:", err.message);
  } finally {
    await finish(Number(process.env.EXIT_CODE || 0));
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
