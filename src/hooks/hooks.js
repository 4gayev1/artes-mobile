const {
  BeforeAll,
  Before,
  After,
  Status,
  setDefaultTimeout,
  AfterStep,
  BeforeStep,
  AfterAll,
} = require("@cucumber/cucumber");
const {
  createSession,
  endSession,
  closeSharedSession,
  prepareDevice,
  reportToFarm,
} = require("../helper/contextManager/driverManager");
const { invokeRequest } = require("../helper/contextManager/requestManager");
const { pomCollector } = require("../helper/controller/pomCollector");
const cucumberConfig = require("../../cucumber.config");
const { context } = require("./context");
const fs = require("fs");
const path = require("path");
const { moduleConfig, saveVar } = require("../helper/imports/commons");
require("allure-cucumberjs");
const allure = require("allure-js-commons");
const { attachAiBugReport } = require("../helper/controller/aiBugReporter");
const tracer = require("../helper/controller/traceRecorder");

const tracing = () => cucumberConfig.default.trace || cucumberConfig.default.reportWithTrace;

const HTTP_METHOD = /\b(GET|HEAD|POST|PUT|PATCH|DELETE)\b/;
const isRequestStep = (text) => HTTP_METHOD.test(text) && /\brequest\b/i.test(text);

const mobile = cucumberConfig.mobile;

/* ------------------- Helpers ------------------- */

setDefaultTimeout(cucumberConfig.default.timeout);

async function attachResponse(attachFn) {
  if (!context.response) return;

  for (const [key, value] of Object.entries(context.response)) {
    const text =
      typeof value === "object"
        ? `${key}:\n${JSON.stringify(value, null, 2)}`
        : `${key}:\n${value}`;

    await attachFn(key, text, "application/json");
  }
}

// Scenarios with only API / variable steps don't open a mobile session (like API tests in Artes).
const { needsDevice } = require("../helper/controller/stepClassifier");

const projectHooksPath = path.resolve(moduleConfig.projectPath, "tests/steps/hooks.js");

let projectHooks = {};

if (fs.existsSync(projectHooksPath)) {
  try {
    projectHooks = require(projectHooksPath);
  } catch (err) {
    console.warn("Failed to load project hooks.js:", err.message);
  }
}

let recordingWarned = false;
let recording = false;

async function startRecording() {
  recording = false;
  if (!mobile.recordVideo || !cucumberConfig.default.report || !context.session) return;

  try {
    // timeLimit: Appium stops a recording after 180 s by default, longer scenarios lost their end.
    // forceRestart: a recording left over from a previous scenario on the same session is replaced.
    await context.session.startRecordingScreen({ timeLimit: "1800", forceRestart: true });
    recording = true;
    // the recorder needs a moment before the first frame; without it the first step is missing
    await new Promise((resolve) => setTimeout(resolve, 1000));
  } catch (err) {
    if (!recordingWarned) {
      recordingWarned = true;
      console.warn(`\nScreen recording is not available on this device: ${err.message}\n`);
    }
  }
}

async function stopRecording() {
  if (!recording) return undefined;
  recording = false;

  try {
    // let the screen show the result of the last step: the recorder writes its last frames late
    // and without this wait the video ended before the last step was visible
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const base64 = await context.session.stopRecordingScreen();
    return base64 ? Buffer.from(base64, "base64") : undefined;
  } catch {
    return undefined;
  }
}

async function attachDeviceInfo() {
  const d = context.device;
  if (!d) return;

  await allure.parameter("Device", d.name);
  if (cucumberConfig.mobile.farm) await allure.parameter("Device farm", cucumberConfig.mobile.farm.label);
  await allure.parameter("Platform", `${d.platform === "android" ? "Android" : "iOS"} ${d.osVersion || ""}`.trim());
}

/* ------------------- Hooks ------------------- */

BeforeAll(async () => {
  if (typeof projectHooks.BeforeAll === "function") {
    await projectHooks.BeforeAll();
  }

  pomCollector();
});

Before({ timeout: (mobile.sessionTimeout + 30) * 1000 }, async function ({ pickle }) {
  context.vars = {};
  context.response = {};

  const vars = await cucumberConfig.variables;

  if (vars && typeof vars === "object") {
    for (let [key, value] of Object.entries(vars)) {
      saveVar(value, key);
    }
  }

  const envFilePath = path.join(
    moduleConfig.projectPath,
    "tests",
    "environment_variables",
    `${cucumberConfig.env}.env.json`,
  );

  if (fs.existsSync(envFilePath)) {
    let env_vars = fs.readFileSync(envFilePath, "utf-8").replace(/^\uFEFF/, "");
    try {
      env_vars = JSON.parse(env_vars);
      context.vars = { ...context.vars, ...env_vars };
    } catch (err) {
      console.error("Error parsing environment variables JSON:", err);
    }
  }

  context.request = await invokeRequest();
  context.pickle = pickle;

  // the device of this worker, so selectors know the platform
  const device = prepareDevice();

  if (device && needsDevice(pickle)) {
    await createSession();
    await attachDeviceInfo();
    await startRecording();
  }

  if (tracing()) tracer.start(pickle);

  if (typeof projectHooks.Before === "function") {
    await projectHooks.Before();
  }
});

BeforeStep(async ({ pickleStep }) => {
  context.step = pickleStep;
  if (tracing()) tracer.beforeStep(pickleStep);

  if (isRequestStep(pickleStep.text)) {
    context.response = {};
  }

  if (typeof projectHooks.BeforeStep === "function") {
    await projectHooks.BeforeStep();
  }

  if (mobile.slowMo > 0) {
    await new Promise((resolve) => setTimeout(resolve, mobile.slowMo));
  }
});

AfterStep(async function ({ pickleStep, result }) {
  context.step = pickleStep;
  if (tracing()) await tracer.afterStep(result);

  if (typeof projectHooks.AfterStep === "function") {
    await projectHooks.AfterStep();
  }

  if (isRequestStep(pickleStep.text)) {
    await attachResponse(allure.attachment);
  }
});

After({ timeout: 180 * 1000 }, async function ({ result, pickle }) {
  context.pickle = pickle;
  context.pickleResult = result;

  const shouldReport =
    cucumberConfig.default.successReport || result?.status !== Status.PASSED;

  // like Artes: the trace is attached for the scenarios that are reported (failed, or all with reportSuccess)
  if (tracing()) {
    try {
      const traceFile = tracer.finish(String(result?.status || ""), pickle);
      if (traceFile && cucumberConfig.default.reportWithTrace && shouldReport) {
        await allure.attachment("Trace", fs.readFileSync(traceFile), "text/html");
      }
    } catch (err) {
      console.warn(`Could not write the trace: ${err.message}`);
    }
  }
  const failed = result?.status !== Status.PASSED;

  await attachResponse(allure.attachment);

  if (shouldReport && cucumberConfig.ai.ai) {
    await attachAiBugReport({
      result,
      pickle,
      response: context.response,
      language: cucumberConfig.ai.language,
      url: cucumberConfig.ai.url,
      aiModel: cucumberConfig.ai.model,
      aiKey: cucumberConfig.ai.key,
      maxReports: cucumberConfig.ai.maxReports,
      maxTokens: cucumberConfig.ai.maxTokens,
    });
  }

  if (typeof projectHooks.After === "function") {
    await projectHooks.After();
  }

  context.response = {};

  context.vars &&
    Object.keys(context.vars).length > 0 &&
    (await allure.attachment(
      "Variables",
      JSON.stringify(context.vars, null, 2),
      "application/json",
    ));

  if (context.session) {
    if (shouldReport) {
      try {
        const screenshot = await context.session.takeScreenshot();
        await allure.attachment("Screenshot", Buffer.from(screenshot, "base64"), "image/png");
      } catch (err) {
        console.warn(`Could not take a screenshot: ${err.message}`);
      }

      if (failed) {
        try {
          const source = await context.session.getPageSource();
          await allure.attachment("Page Source", source, "text/xml");
        } catch {
          // the screen may not be readable anymore
        }
      }

      if (mobile.deviceLogs) {
        try {
          const logType = context.platform === "android" ? "logcat" : "syslog";
          const logs = await context.session.getLogs(logType);
          const text = logs.map((l) => `${l.timestamp ?? ""} ${l.level ?? ""} ${l.message}`).join("\n");
          await allure.attachment("Device Logs", text, "text/plain");
        } catch (err) {
          console.warn(`Could not read the device logs: ${err.message}`);
        }
      }
    }

    const video = await stopRecording();
    if (video && shouldReport) {
      await allure.attachment("Screenrecord", video, "video/mp4");
    }

    // device farm: passed / failed on the farm dashboard, and a link to the session video there
    if (cucumberConfig.mobile.farm) {
      const link = await reportToFarm({
        passed: result?.status === Status.PASSED,
        reason: result?.message ? String(result.message).split("\n")[0] : "",
      });
      if (link) await allure.link(link, `${cucumberConfig.mobile.farm.label} session (video, logs)`);
    }

    await endSession();
  }

  await context.request?.dispose();
});

AfterAll(async () => {
  await closeSharedSession();

  if (typeof projectHooks.AfterAll === "function") {
    await projectHooks.AfterAll();
  }
});
