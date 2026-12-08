/**
 * Appium's Android driver needs ANDROID_HOME (or ANDROID_SDK_ROOT), even when the SDK is in its
 * default folder. On a new machine they are often not set, and Appium stops with
 * "Neither ANDROID_HOME nor ANDROID_SDK_ROOT environment variable was exported".
 *
 * ensureAndroidEnv() finds the SDK and sets both variables:
 *   - always for the current run (and the Appium server it starts)
 *   - once for the user, so new terminals / IDEs have them too ("first run")
 *       Windows       setx (user variables, no admin rights needed)
 *       macOS/Linux   an export block in ~/.zshrc / ~/.bashrc / ~/.profile
 * Set ARTES_NO_ENV_SETUP=1 (or setupEnv: false in artes.config.js) to only set them for the run.
 */
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { androidSdkRoot } = require("./deviceDiscovery");

const isWindows = process.platform === "win32";
const MARKER = "# >>> artes-mobile: Android SDK >>>";
const MARKER_END = "# <<< artes-mobile: Android SDK <<<";

const isSdk = (dir) =>
  Boolean(dir) &&
  fs.existsSync(dir) &&
  (fs.existsSync(path.join(dir, "platform-tools")) || fs.existsSync(path.join(dir, "emulator")));

function addToPath(dirs) {
  const key = Object.keys(process.env).find((k) => k.toUpperCase() === "PATH") || "PATH";
  const parts = (process.env[key] || "").split(path.delimiter);
  const missing = dirs.filter((d) => fs.existsSync(d) && !parts.includes(d));
  if (missing.length) process.env[key] = [...parts, ...missing].join(path.delimiter);
}

/** Is the variable stored for the user (not only in this process)? */
function storedForUser(name) {
  if (isWindows) {
    try {
      const out = execFileSync("reg", ["query", "HKCU\\Environment", "/v", name], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
        windowsHide: true,
      });
      return out.includes(name);
    } catch {
      return false;
    }
  }
  return profileFiles().some((f) => {
    try {
      return fs.readFileSync(f, "utf8").includes(`export ${name}=`);
    } catch {
      return false;
    }
  });
}

function profileFiles() {
  const home = os.homedir();
  const files = [".zshrc", ".bashrc", ".bash_profile", ".profile"].map((f) => path.join(home, f));
  const existing = files.filter((f) => fs.existsSync(f));
  if (existing.length) return existing;
  // macOS uses zsh by default, Linux bash
  return [path.join(home, process.platform === "darwin" ? ".zshrc" : ".bashrc")];
}

function persist(sdk, names) {
  if (isWindows) {
    for (const name of names) {
      execFileSync("setx", [name, sdk], { stdio: "ignore", windowsHide: true });
    }
    return "your Windows user environment variables";
  }

  const block =
    `\n${MARKER}\n` +
    names.map((n) => `export ${n}="${sdk}"`).join("\n") +
    `\nexport PATH="$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator"\n${MARKER_END}\n`;

  const written = [];
  for (const file of profileFiles()) {
    const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
    if (current.includes(MARKER)) continue;
    fs.appendFileSync(file, block);
    written.push(file.replace(os.homedir(), "~"));
  }
  return written.join(", ");
}

/**
 * Makes sure ANDROID_HOME and ANDROID_SDK_ROOT point to the Android SDK.
 * Returns the SDK folder, or undefined when no SDK was found.
 */
function ensureAndroidEnv({ persistForUser = true, quiet = false } = {}) {
  const fromEnv = [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT].find(isSdk);
  const sdk = fromEnv || androidSdkRoot();
  if (!isSdk(sdk)) return undefined;

  const missing = ["ANDROID_HOME", "ANDROID_SDK_ROOT"].filter((n) => !isSdk(process.env[n]));
  for (const name of missing) process.env[name] = sdk;

  // adb / emulator work even when they are not on PATH
  addToPath([path.join(sdk, "platform-tools"), path.join(sdk, "emulator")]);

  const allowed =
    persistForUser && process.env.ARTES_NO_ENV_SETUP !== "1" && process.env.ARTES_NO_ENV_SETUP !== "true";
  const notStored = allowed ? ["ANDROID_HOME", "ANDROID_SDK_ROOT"].filter((n) => !storedForUser(n)) : [];

  if (notStored.length) {
    try {
      const where = persist(sdk, notStored);
      if (!quiet) {
        console.log(
          `🔧 ${notStored.join(" and ")} ${notStored.length > 1 ? "were" : "was"} not set. ` +
            `Set to ${sdk} for this run and in ${where} (new terminals see it).`,
        );
      }
    } catch (err) {
      if (!quiet) {
        console.log(
          `🔧 ${notStored.join(" and ")} set to ${sdk} for this run. ` +
            `Could not save it for new terminals: ${err.message}`,
        );
      }
    }
  } else if (missing.length && !quiet) {
    console.log(`🔧 ${missing.join(" and ")} set to ${sdk} for this run.`);
  }

  return sdk;
}

module.exports = { ensureAndroidEnv, _test: { persist, storedForUser } };
