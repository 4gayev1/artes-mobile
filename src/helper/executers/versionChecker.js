const fs = require("fs");
const { moduleConfig } = require("../imports/commons");

function showVersion() {
  const { version } = JSON.parse(fs.readFileSync(moduleConfig.modulePackageJsonPath, "utf8"));
  console.log(`ARTES MOBILE Version: ${version}`);
}

module.exports = {
  showVersion,
};
