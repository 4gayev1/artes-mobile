const fs = require("fs");
const path = require("path");
const { moduleConfig } = require("../imports/commons");

// Removes the temporary files of a run. The Appium and emulator logs stay to help with failures.
function cleanUp() {
  try {
    if (!fs.existsSync(moduleConfig.workPath)) return;

    for (const entry of fs.readdirSync(moduleConfig.workPath)) {
      if (entry.endsWith(".log") || entry === "farm-apps.json") continue; // logs and the farm upload cache stay

      fs.rmSync(path.join(moduleConfig.workPath, entry), {
        recursive: true,
        force: true,
      });
    }
  } catch (error) {
    console.error("❌ Error in cleanup:", error.message);
    process.env.EXIT_CODE = 1;
  }
}

module.exports = {
  cleanUp,
};
