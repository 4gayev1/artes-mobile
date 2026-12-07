/**
 * Device farms. Each one says where its Appium hub is, how an app is uploaded,
 * which capabilities a session needs, and how a session is marked passed / failed.
 *
 * Sources (checked 2026-12):
 *   BrowserStack  https://www.browserstack.com/docs/app-automate/api-reference/appium/apps
 *                 https://www.browserstack.com/docs/app-automate/appium/set-up-tests/mark-tests-as-pass-fail
 *   Sauce Labs    https://docs.saucelabs.com/dev/api/storage/
 *                 https://docs.saucelabs.com/mobile-apps/automated-testing/appium/real-devices/
 *   LambdaTest    https://github.com/LambdaTest (LT-appium-* samples): manual-api.lambdatest.com/app/upload/realDevice
 */

const automationName = (platform) => (platform === "ios" ? "XCUITest" : "UiAutomator2");
const platformName = (platform) => (platform === "ios" ? "iOS" : "Android");

const SAUCE_REGIONS = {
  "us-west-1": { api: "api.us-west-1.saucelabs.com", hub: "ondemand.us-west-1.saucelabs.com", app: "app.saucelabs.com" },
  "eu-central-1": { api: "api.eu-central-1.saucelabs.com", hub: "ondemand.eu-central-1.saucelabs.com", app: "app.eu-central-1.saucelabs.com" },
  "us-east-4": { api: "api.us-east-4.saucelabs.com", hub: "ondemand.us-east-4.saucelabs.com", app: "app.us-east-4.saucelabs.com" },
};

const sauceRegion = (farm) => {
  const region = SAUCE_REGIONS[farm.region || "us-west-1"];
  if (!region) {
    throw new Error(
      `Unknown Sauce Labs region "${farm.region}". Use one of: ${Object.keys(SAUCE_REGIONS).join(", ")}.`,
    );
  }
  return region;
};

const PROVIDERS = {
  browserstack: {
    label: "BrowserStack",
    env: { user: "BROWSERSTACK_USERNAME", key: "BROWSERSTACK_ACCESS_KEY" },
    appRef: /^bs:\/\//,
    hub: (farm) => farm.url || "https://hub-cloud.browserstack.com/wd/hub",
    upload: () => ({
      url: "https://api-cloud.browserstack.com/app-automate/upload",
      fileField: "file",
      fields: (name, customId) => ({ custom_id: customId }),
      parse: (json) => json.app_url,
    }),
    capabilities: ({ farm, device, platform, app, sessionName }) => ({
      platformName: platformName(platform),
      "appium:automationName": automationName(platform),
      "appium:app": app.ref,
      "appium:appPackage": app.id && platform === "android" ? app.id : undefined,
      "appium:bundleId": app.id && platform === "ios" ? app.id : undefined,
      "bstack:options": {
        userName: farm.user,
        accessKey: farm.key,
        deviceName: device.name,
        osVersion: device.osVersion || undefined,
        projectName: farm.project || undefined,
        buildName: farm.build || undefined,
        sessionName,
        local: farm.tunnel || undefined,
        localIdentifier: farm.tunnel ? farm.tunnelName || undefined : undefined,
        ...farm.options,
        ...(device.options || {}),
      },
    }),
    markStatus: async (driver, passed, reason) => {
      const payload = {
        action: "setSessionStatus",
        arguments: { status: passed ? "passed" : "failed", reason: String(reason || "").slice(0, 250) },
      };
      await driver.executeScript(`browserstack_executor: ${JSON.stringify(payload)}`, []);
    },
    sessionLink: async ({ farm, sessionId, fetchJson }) => {
      const json = await fetchJson(
        `https://api-cloud.browserstack.com/app-automate/sessions/${sessionId}.json`,
        farm,
      );
      const s = json?.automation_session || {};
      return s.public_url || s.browser_url;
    },
  },

  saucelabs: {
    label: "Sauce Labs",
    env: { user: "SAUCE_USERNAME", key: "SAUCE_ACCESS_KEY" },
    appRef: /^storage:/,
    hub: (farm) => farm.url || `https://${sauceRegion(farm).hub}/wd/hub`,
    upload: (farm) => ({
      url: `https://${sauceRegion(farm).api}/v1/storage/upload`,
      fileField: "payload",
      fields: (name) => ({ name }),
      parse: (json) => (json?.item?.id ? `storage:${json.item.id}` : undefined),
    }),
    capabilities: ({ farm, device, platform, app, sessionName }) => ({
      platformName: platformName(platform),
      "appium:automationName": automationName(platform),
      "appium:deviceName": device.name,
      "appium:platformVersion": device.osVersion || undefined,
      "appium:app": app.ref,
      "appium:appPackage": app.id && platform === "android" ? app.id : undefined,
      "appium:bundleId": app.id && platform === "ios" ? app.id : undefined,
      "sauce:options": {
        username: farm.user,
        accessKey: farm.key,
        build: farm.build || undefined,
        name: sessionName,
        tunnelName: farm.tunnel ? farm.tunnelName || undefined : undefined,
        ...farm.options,
        ...(device.options || {}),
      },
    }),
    markStatus: async (driver, passed) => {
      await driver.executeScript(`sauce:job-result=${passed ? "passed" : "failed"}`, []);
    },
    sessionLink: async ({ farm, sessionId }) => `https://${sauceRegion(farm).app}/tests/${sessionId}`,
  },

  lambdatest: {
    label: "LambdaTest",
    env: { user: "LT_USERNAME", key: "LT_ACCESS_KEY" },
    appRef: /^lt:\/\//,
    hub: (farm) => farm.url || "https://mobile-hub.lambdatest.com/wd/hub",
    upload: () => ({
      url: "https://manual-api.lambdatest.com/app/upload/realDevice",
      fileField: "appFile",
      fields: (name, customId) => ({ name, custom_id: customId }),
      parse: (json) => json.app_url,
    }),
    capabilities: ({ farm, device, platform, app, sessionName }) => ({
      platformName: platformName(platform),
      "lt:options": {
        username: farm.user,
        accessKey: farm.key,
        w3c: true,
        isRealMobile: device.realDevice !== false,
        platformName: platformName(platform),
        deviceName: device.name,
        platformVersion: device.osVersion || undefined,
        app: app.ref,
        appPackage: app.id && platform === "android" ? app.id : undefined,
        bundleId: app.id && platform === "ios" ? app.id : undefined,
        automationName: automationName(platform),
        project: farm.project || undefined,
        build: farm.build || undefined,
        name: sessionName,
        video: true,
        tunnel: farm.tunnel || undefined,
        tunnelName: farm.tunnel ? farm.tunnelName || undefined : undefined,
        ...farm.options,
        ...(device.options || {}),
      },
    }),
    markStatus: async (driver, passed) => {
      await driver.executeScript(`lambda-status=${passed ? "passed" : "failed"}`, []);
    },
    sessionLink: async () => "https://appautomation.lambdatest.com/build",
  },

  // Your own device lab: any Appium server (Appium on a lab machine, an Appium grid, GADS ...)
  custom: {
    label: "Device lab",
    env: { user: "FARM_USERNAME", key: "FARM_ACCESS_KEY" },
    appRef: /^$/,
    hub: (farm) => farm.url,
    upload: null, // the lab installs the app from a path / URL it can reach
    capabilities: ({ farm, device, platform, app }) => ({
      platformName: platformName(platform),
      "appium:automationName": automationName(platform),
      "appium:deviceName": device.name,
      "appium:platformVersion": device.osVersion || undefined,
      "appium:udid": device.udid || undefined,
      "appium:app": app.ref || app.file,
      "appium:appPackage": app.id && platform === "android" ? app.id : undefined,
      "appium:bundleId": app.id && platform === "ios" ? app.id : undefined,
      "appium:appWaitActivity": platform === "android" && (app.id || app.file) ? "*" : undefined,
      "appium:autoGrantPermissions": platform === "android" ? true : undefined,
      "appium:newCommandTimeout": 300,
      ...farm.options,
      ...(device.options || {}),
    }),
    markStatus: null,
    sessionLink: null,
  },
};

const ALIASES = {
  bs: "browserstack",
  browserstack: "browserstack",
  sauce: "saucelabs",
  saucelabs: "saucelabs",
  "sauce labs": "saucelabs",
  lt: "lambdatest",
  lambdatest: "lambdatest",
  testmu: "lambdatest",
  custom: "custom",
  lab: "custom",
  devicelab: "custom",
  "device lab": "custom",
  appium: "custom",
};

/** Is this an app already stored on a farm (bs://..., storage:..., lt://...)? */
function isFarmAppRef(value) {
  return /^(bs|lt):\/\/|^storage:/i.test(String(value || "").trim());
}

/**
 * "Samsung Galaxy S23:13" -> { name: "Samsung Galaxy S23", osVersion: "13" }
 * { name, osVersion, udid, options } stays as it is.
 */
function parseDevice(value) {
  if (value && typeof value === "object") {
    return {
      ...value,
      name: String(value.name || value.deviceName || "").trim(),
      osVersion: String(value.osVersion || value.platformVersion || "").trim(),
    };
  }
  const text = String(value || "").trim();
  const i = text.lastIndexOf(":");
  return i > 0 && /^[\d.]+$/.test(text.slice(i + 1).trim())
    ? { name: text.slice(0, i).trim(), osVersion: text.slice(i + 1).trim() }
    : { name: text, osVersion: "" };
}

/** Builds the farm settings from the config file and the CLI. Returns null when no farm is used. */
function normalizeFarm(config = {}, env = process.env) {
  const raw = typeof config === "string" ? { provider: config } : config || {};
  const providerName = String(env.FARM || raw.provider || "").trim().toLowerCase();

  if (!providerName || providerName === "none" || providerName === "false") return null;

  const provider = ALIASES[providerName];
  if (!provider) {
    throw new Error(
      `Unknown device farm "${providerName}". Use browserstack, saucelabs, lambdatest or custom (your own device lab).`,
    );
  }

  const envNames = PROVIDERS[provider].env;
  const devicesFromCli = env.FARM_DEVICES
    ? env.FARM_DEVICES.split(",").map((d) => d.trim()).filter(Boolean)
    : null;

  return {
    provider,
    label: PROVIDERS[provider].label,
    user: env.FARM_USER || env[envNames.user] || raw.user || "",
    key: env.FARM_KEY || env[envNames.key] || raw.key || "",
    url: env.FARM_URL || raw.url || "",
    region: env.FARM_REGION || raw.region || "",
    project: raw.project || "",
    build: env.FARM_BUILD || raw.build || defaultBuildName(),
    tunnel: env.FARM_TUNNEL ? env.FARM_TUNNEL === "true" : Boolean(raw.tunnel),
    tunnelName: env.FARM_TUNNEL_NAME || raw.tunnelName || "",
    upload: raw.upload !== false,
    options: raw.options || {},
    devices: (devicesFromCli || raw.devices || []).map(parseDevice).filter((d) => d.name || d.udid),
  };
}

function defaultBuildName() {
  // CI build numbers group the sessions of one pipeline run
  const ci =
    process.env.CI_PIPELINE_IID ||
    process.env.GITHUB_RUN_NUMBER ||
    process.env.BUILD_NUMBER ||
    process.env.BITBUCKET_BUILD_NUMBER;
  if (ci) return `artes-mobile #${ci}`;
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `artes-mobile ${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

module.exports = { PROVIDERS, normalizeFarm, parseDevice, isFarmAppRef, SAUCE_REGIONS };
