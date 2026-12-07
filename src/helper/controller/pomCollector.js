const { addElements } = require("./elementController");
const cucumberConfig = require("../../../cucumber.config");
const fs = require("fs");
const path = require("path");
const { moduleConfig } = require("../../helper/imports/commons");

/*
 * POM files can be organized per operating system:
 *
 *   tests/POMs/
 *     common.pom.json          shared by every OS (optional)
 *     android/*.json           only used when os = android
 *     ios/*.json               only used when os = ios
 *
 * Shared files are loaded first, the files of the selected OS after them, so an OS file
 * overrides a shared key with the same name. Without android / ios folders every POM file is used.
 * Sub folders are read too (e.g. android/commerce/product.pom.json).
 */

const OS_FOLDERS = ["android", "ios"];

const duplicateWarnings = [];

const isOsFolder = (name) => OS_FOLDERS.includes(name.toLowerCase());

/** All .json files under dir. At the top level the android / ios folders are skipped. */
function jsonFiles(dir, { skipOsFolders = false } = {}) {
  if (!fs.existsSync(dir)) return [];

  const files = [];

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      if (skipOsFolders && isOsFolder(entry.name)) continue;
      files.push(...jsonFiles(full));
    } else if (entry.name.toLowerCase().endsWith(".json")) {
      files.push(full);
    }
  }

  return files.sort();
}

/** The android / ios folder as it is written on disk (Android, IOS...) or undefined */
function osFolderOf(pomPath, os) {
  if (!os || !fs.existsSync(pomPath)) return undefined;

  const entry = fs
    .readdirSync(pomPath, { withFileTypes: true })
    .find((e) => e.isDirectory() && e.name.toLowerCase() === os);

  return entry ? path.join(pomPath, entry.name) : undefined;
}

function hasOsFolders(pomPath) {
  if (!fs.existsSync(pomPath)) return false;
  return fs
    .readdirSync(pomPath, { withFileTypes: true })
    .some((e) => e.isDirectory() && isOsFolder(e.name));
}

/** Loads one group of files. Keys repeated inside the group are reported as duplicates. */
function loadGroup(files, pomPath) {
  const registry = {};

  for (const filePath of files) {
    const file = path.relative(pomPath, filePath).split(path.sep).join("/");

    let parsed;
    try {
      // strip the BOM some Windows editors add
      parsed = JSON.parse(fs.readFileSync(filePath, "utf-8").replace(/^\uFEFF/, ""));
    } catch (error) {
      console.log(`Error parsing POM file ${file}: ${error.message}`);
      continue;
    }

    for (const key of Object.keys(parsed)) {
      if (registry[key]) {
        duplicateWarnings.push(`${key} in ${file} has the same key with ${key} in ${registry[key]}`);
      } else {
        registry[key] = file;
      }
    }

    addElements(parsed);
  }
}

/** Which POM files are used for an OS: { shared, osFiles, osFolder } */
function pomFilesFor(pomPath, os) {
  const osFolder = osFolderOf(pomPath, os);

  return {
    shared: jsonFiles(pomPath, { skipOsFolders: true }),
    osFiles: osFolder ? jsonFiles(osFolder) : [],
    osFolder,
  };
}

function pomCollector() {
  const pomPath = cucumberConfig.default.pomPath;
  const os = cucumberConfig.mobile.platform;

  if (!fs.existsSync(pomPath)) return;

  const { shared, osFiles, osFolder } = pomFilesFor(pomPath, os);

  loadGroup(shared, pomPath);
  loadGroup(osFiles, pomPath); // OS specific entries win over shared ones

  if (!osFolder && hasOsFolders(pomPath) && OS_FOLDERS.includes(os)) {
    duplicateWarnings.push(
      `POMs has OS folders but no "${os}" folder, only the shared POM files are used for ${os}.`,
    );
  }

  const duplicationFilePath = path.join(moduleConfig.workPath, "pomDuplicateWarnings.json");

  if (duplicateWarnings.length > 0) {
    fs.mkdirSync(path.dirname(duplicationFilePath), { recursive: true });
    fs.writeFileSync(duplicationFilePath, JSON.stringify([...new Set(duplicateWarnings)], null, 2), "utf8");
  }
}

function logPomWarnings() {
  const file = path.join(moduleConfig.workPath, "pomDuplicateWarnings.json");
  if (!fs.existsSync(file)) return;

  const warnings = JSON.parse(fs.readFileSync(file, "utf8"));

  console.warn(
    "\n\x1b[33m[WARNING] POM WARNINGS:  This may break your tests or cause flaky behavior.",
  );

  warnings.forEach((warning) => {
    console.warn(`- ${warning}`);
  });

  console.log("\x1b[0m");
  console.log("");
}

module.exports = { pomCollector, logPomWarnings, pomFilesFor };
