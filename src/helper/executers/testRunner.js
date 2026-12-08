const { spawn } = require("child_process");
const path = require("path");
const { moduleConfig } = require("../imports/commons");

/**
 * Runs Cucumber in the tester's project folder.
 * Resolves with the exit code of Cucumber (0 = every scenario passed).
 */
function runTests() {
  return new Promise((resolve) => {
    console.log("🧪 Running tests...");

    const cucumberBin = path.join(
      path.dirname(require.resolve("@cucumber/cucumber/package.json")),
      "bin",
      "cucumber.js",
    );

    const child = spawn(
      process.execPath,
      [
        cucumberBin,
        // Cucumber resolves --config relative to the working directory, even for absolute paths on Windows
        `--config=${path.relative(
          moduleConfig.projectPath,
          path.join(moduleConfig.modulePath, "cucumber.config.js"),
        )}`,
      ],
      {
        cwd: moduleConfig.projectPath,
        stdio: "inherit",
        env: {
          ...process.env,
          ARTES_PROJECT_PATH: moduleConfig.projectPath,
          FORCE_TTY: "1",
          FORCE_COLOR: "1",
          CI: "false",
        },
      },
    );

    child.on("error", (error) => {
      console.error("❌ Test execution failed:", error);
      resolve(1);
    });

    child.on("exit", (code) => {
      console.log("✅ Tests running completed successfully!");
      resolve(code === null ? 1 : code);
    });
  });
}

module.exports = {
  runTests,
};
