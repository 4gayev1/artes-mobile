const {
  showHelp,
  showMobileHelp,
  showExecutionHelp,
  showReportingHelp,
  showAIHelp,
} = require("./helper");
const { createProject } = require("./projectCreator");
const { generateReport } = require("./reportGenerator");
const { runTests } = require("./testRunner");
const { showVersion } = require("./versionChecker");
const { cleanUp } = require("./cleaner");
const { listDevices, doctor, listApps, listProfiles } = require("./devicesCommand");

module.exports = {
  createProject,
  generateReport,
  runTests,
  showHelp,
  showMobileHelp,
  showExecutionHelp,
  showReportingHelp,
  showAIHelp,
  showVersion,
  cleanUp,
  listDevices,
  doctor,
  listApps,
  listProfiles,
};
