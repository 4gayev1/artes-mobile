const fs = require("fs");
const path = require("path");
const archiver = require("archiver");
const { moduleConfig } = require("../imports/commons");
const { reportCustomizer } = require("../controller/reportCustomizer");

/**
 * Runs the Allure CLI quietly. Its output is kept and only shown when it fails,
 * so the run prints a single "Report generated" line.
 */
function runAllure(args) {
  const { spawn } = require("child_process");
  const allureDir = path.dirname(require.resolve("allure-commandline/package.json"));

  let child;
  if (process.platform === "win32") {
    const bat = path.join(allureDir, "dist", "bin", "allure.bat");
    const quoted = [bat, ...args].map((a) => `"${String(a).replace(/"/g, '""')}"`).join(" ");
    child = spawn("cmd.exe", ["/d", "/s", "/c", `"${quoted}"`], {
      windowsVerbatimArguments: true,
      windowsHide: true,
    });
  } else {
    child = spawn(path.join(allureDir, "dist", "bin", "allure"), args);
  }

  let output = "";
  child.stdout.on("data", (d) => (output += d));
  child.stderr.on("data", (d) => (output += d));

  return new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code !== 0 && output.trim()) console.error(output.trim());
      resolve(code);
    });
  });
}

function zipFolder(folder, zipPath) {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(zipPath);
    const archive = archiver("zip", { zlib: { level: 9 } });

    output.on("close", resolve);
    archive.on("error", reject);

    archive.pipe(output);
    archive.directory(folder, false);
    archive.finalize();
  });
}

async function generateReport() {
  try {
    console.log("📊 Generating report...");

    const code = await runAllure([
      "generate",
      "--clean",
      ...(process.env.SINGLE_FILE_REPORT == "true" ? ["--single-file"] : []),
      moduleConfig.allureResultPath,
      "--output",
      moduleConfig.reportPath,
    ]);

    if (code !== 0) {
      throw new Error(
        `Allure could not generate the report (exit code ${code}). Allure needs Java 8+ ("java -version").`,
      );
    }

    console.log(`📋 Report generated successfully in ${moduleConfig.reportPath}!`);

    await reportCustomizer();

    if (fs.existsSync(moduleConfig.reportPath) && process.env.ZIP === "true") {
      console.log("🗜️ Zipping report folder...");

      const zipPath = path.join(path.dirname(moduleConfig.reportPath), "report.zip");
      await zipFolder(moduleConfig.reportPath, zipPath);

      console.log(`🗜️ Zipped in ${zipPath}!`);
    }
  } catch (err) {
    console.error("❌ Report generation failed:", err);
    process.env.EXIT_CODE = 1;
  }
}

module.exports = { generateReport };
