const os = require("os");
const fs = require("fs");
const path = require("path");
const { moduleConfig } = require("../imports/commons");
const { appiumVersion } = require("../contextManager/appiumServer");

function getEnvInfo() {
  delete require.cache[require.resolve("../../../cucumber.config.js")];
  const cucumberConfig = require("../../../cucumber.config.js");

  let baseURL = "";

  if (typeof cucumberConfig.baseURL === "object") {
    const env = (cucumberConfig.env || "").trim();
    baseURL = cucumberConfig.baseURL[env];
  } else {
    baseURL = cucumberConfig.baseURL;
  }

  const mobile = cucumberConfig.mobile;
  const devices = mobile.devices || [];
  const first = devices[0];

  const environment = {
    // -- Artes --
    ARTES_Version: require(moduleConfig.modulePackageJsonPath).version,

    // -- System --
    OS_Name: os.type(),
    OS_Version: os.release(),
    OS_Platform: process.platform,
    OS_Arch: os.arch(),
    CPU_Cores: os.cpus().length,
    CPU_Model: os.cpus()[0]?.model ?? "N/A",
    RAM_Total: `${(os.totalmem() / 1024 / 1024 / 1024).toFixed(2)} GB`,
    RAM_Free: `${(os.freemem() / 1024 / 1024 / 1024).toFixed(2)} GB`,
    Hostname: os.hostname(),

    // -- Node --
    Node_Version: process.version,
    NPM_Version: process.env.npm_config_user_agent ?? "N/A",
    Working_Dir: process.cwd().replace(/\\/g, "/"),

    // -- Mobile --
    Platform: first
      ? [...new Set(devices.map((d) => (d.platform === "android" ? "Android" : "iOS")))].join(", ")
      : "API only",
    Device_Name: devices.map((d) => d.name).join(", ") || "N/A",
    Device_Type: devices.map((d) => d.type).join(", ") || "N/A",
    Device_OS_Version: devices.map((d) => d.osVersion || "N/A").join(", ") || "N/A",
    Device_ID: devices.map((d) => d.id).join(", ") || "N/A",
    App:
      [...new Set(Object.values(mobile.app || {}).map((a) => path.basename(String(a))))].join(", ") || "N/A",
    Device_Farm: mobile.farm ? mobile.farm.label : "None (local devices)",
    Farm_Build: mobile.farm ? process.env.FARM_BUILD || mobile.farm.build : "N/A",
    Appium_Version: first && !mobile.farm ? (appiumVersion() ?? "N/A") : "N/A",
    Appium_URL: mobile.farm
      ? require("../farm/providers").PROVIDERS[mobile.farm.provider].hub(mobile.farm) || "N/A"
      : first
        ? mobile.appium.url
        : "N/A",
    Reuse_Session: mobile.reuseSession,

    // -- Test Config --
    Base_URL: baseURL || "N/A",
    Environment: cucumberConfig.env || "local",
    Parallel_Runner: cucumberConfig.default.parallel,
    Timeout: cucumberConfig.default.timeout ?? "N/A",
    Element_Timeout: `${mobile.elementTimeout} s`,

    // -- AI Config --
    AI_Enabled: cucumberConfig.ai.ai ?? false,
    AI_URL: cucumberConfig.ai.url || "N/A",
    AI_Model: cucumberConfig.ai.model || "N/A",
    AI_Language: cucumberConfig.ai.language || "English",
    AI_Max_Tokens: cucumberConfig.ai.maxTokens ?? "4000",
    AI_Max_Reports: cucumberConfig.ai.maxReports ?? 10,

    // -- Git --
    Git_Branch: process.env.GIT_BRANCH ?? process.env.BRANCH_NAME ?? "N/A",
    Git_Commit: process.env.GIT_COMMIT ?? process.env.GIT_SHA ?? "N/A",
    Git_Author: process.env.GIT_AUTHOR ?? "N/A",

    // -- Timestamps --
    Run_Date: new Date().toLocaleDateString(),
    Run_Time: new Date().toLocaleTimeString(),
    Timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };

  fs.mkdirSync(moduleConfig.allureResultPath, { recursive: true });

  const propertiesContent = Object.entries(environment)
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  fs.writeFileSync(
    path.join(moduleConfig.allureResultPath, "environment.properties"),
    propertiesContent,
  );

  return environment;
}

module.exports = { getEnvInfo };
