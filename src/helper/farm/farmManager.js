const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { PROVIDERS, isFarmAppRef } = require("./providers");
const { appFor } = require("../controller/appResolver");

/* -------------------------------- http ---------------------------------- */

/** fetch that goes through HTTP(S)_PROXY (and respects NO_PROXY), like the Appium traffic. */
function proxyFetch(url, options = {}) {
  const { fetch, EnvHttpProxyAgent } = require("undici");
  return fetch(url, { dispatcher: new EnvHttpProxyAgent(), ...options });
}

const basicAuth = (farm) =>
  `Basic ${Buffer.from(`${farm.user}:${farm.key}`).toString("base64")}`;

async function fetchJson(url, farm) {
  const res = await proxyFetch(url, { headers: { Authorization: basicAuth(farm) } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/* ------------------------------ validation ------------------------------ */

function validate(farm) {
  const provider = PROVIDERS[farm.provider];
  const problems = [];

  if (farm.provider === "custom") {
    if (!farm.url) problems.push('Set farm.url to the Appium server of your device lab, e.g. "http://lab-mac-01:4723".');
  } else {
    if (!farm.user) problems.push(`The ${provider.label} user name is missing. Set the ${provider.env.user} environment variable.`);
    if (!farm.key) problems.push(`The ${provider.label} access key is missing. Set the ${provider.env.key} environment variable.`);
  }

  if (farm.devices.length === 0) {
    problems.push(
      'Add at least one phone to farm.devices, e.g. devices: [{ name: "Samsung Galaxy S23", osVersion: "13" }]' +
        ' (or --farmDevice "Samsung Galaxy S23:13").',
    );
  }

  if (problems.length) {
    throw new Error(`Device farm settings are not complete (${provider.label}):\n  - ${problems.join("\n  - ")}`);
  }
}

/* -------------------------------- upload -------------------------------- */

const CACHE_DAYS = 7; // farms keep uploaded apps for 30+ days, a week is a safe reuse time

function cachePath(workPath) {
  return path.join(workPath, "farm-apps.json");
}

function readCache(workPath) {
  try {
    return JSON.parse(fs.readFileSync(cachePath(workPath), "utf8"));
  } catch {
    return {};
  }
}

function writeCache(workPath, cache) {
  fs.mkdirSync(workPath, { recursive: true });
  fs.writeFileSync(cachePath(workPath), JSON.stringify(cache, null, 2));
}

async function sha256(file) {
  const hash = crypto.createHash("sha256");
  await new Promise((resolve, reject) => {
    fs.createReadStream(file).on("data", (d) => hash.update(d)).on("end", resolve).on("error", reject);
  });
  return hash.digest("hex");
}

/** Uploads the app file to the farm once and reuses it while the file does not change. */
async function uploadApp({ farm, file, workPath, uploadBase }) {
  const provider = PROVIDERS[farm.provider];
  const spec = provider.upload(farm);
  const hash = await sha256(file);
  // a hash of the key (never the key itself) so another account does not reuse the upload
  const account = crypto.createHash("sha256").update(`${farm.user}:${farm.key}`).digest("hex").slice(0, 10);
  const cacheKey = `${farm.provider}:${farm.region || ""}:${account}:${hash}`;
  const cache = readCache(workPath);
  const cached = cache[cacheKey];

  if (cached && Date.now() - cached.uploadedAt < CACHE_DAYS * 24 * 3600 * 1000) {
    console.log(`☁️ Using the app already uploaded to ${provider.label}: ${cached.ref}`);
    return cached.ref;
  }

  const { FormData } = require("undici");
  const form = new FormData();
  const fileName = path.basename(file);
  const blob = await fs.openAsBlob(file);
  form.append(spec.fileField, blob, fileName);

  const customId = `artes-${hash.slice(0, 12)}`;
  for (const [k, v] of Object.entries(spec.fields(fileName, customId))) {
    if (v !== undefined && v !== "") form.append(k, v);
  }

  const url = uploadBase ? spec.url.replace(/^https:\/\/[^/]+/, uploadBase) : spec.url;
  const sizeMb = (fs.statSync(file).size / 1024 / 1024).toFixed(1);
  console.log(`☁️ Uploading ${fileName} (${sizeMb} MB) to ${provider.label}...`);

  const res = await proxyFetch(url, {
    method: "POST",
    headers: { Authorization: basicAuth(farm) },
    body: form,
  });

  const text = await res.text();
  let json = {};
  try {
    json = JSON.parse(text);
  } catch {
    // not json
  }

  const ref = res.ok ? spec.parse(json) : undefined;
  if (!ref) {
    const hint =
      res.status === 401 || res.status === 403
        ? " Check the user name and access key."
        : res.status === 407
          ? " Your network proxy needs a login: put it into HTTPS_PROXY (http://user:password@proxy:port)."
          : "";
    throw new Error(`Uploading the app to ${provider.label} failed (HTTP ${res.status}).${hint}\n${text.slice(0, 300)}`);
  }

  console.log(`☁️ Uploaded: ${ref}`);
  cache[cacheKey] = { ref, file: fileName, uploadedAt: Date.now() };
  writeCache(workPath, cache);
  return ref;
}

/* -------------------------------- prepare -------------------------------- */

/**
 * Prepares a farm run in the CLI process:
 *   - checks the settings
 *   - uploads the app file (cloud farms)
 *   - publishes the phones and the app reference to the Cucumber workers (env)
 * Returns the farm phones as devices.
 */
async function prepareFarm({ farm, platform, app, projectPath, workPath }) {
  validate(farm);

  const provider = PROVIDERS[farm.provider];
  const { file, id } = appFor(app, platform);
  const result = {};

  if (file && isFarmAppRef(file)) {
    result.ref = file; // already on the farm
  } else if (file && provider.upload && farm.upload) {
    const full = /^https?:\/\//i.test(file) ? file : path.resolve(projectPath, file);
    if (/^https?:\/\//i.test(full)) {
      throw new Error(
        `${provider.label} needs the app file, not a URL. Download it into the project, or upload it yourself and use the reference (e.g. bs://...).`,
      );
    }
    if (!fs.existsSync(full)) throw new Error(`The app file was not found: ${full}`);
    result.ref = await uploadApp({ farm, file: full, workPath, uploadBase: process.env.ARTES_FARM_UPLOAD_BASE });
  } else if (file && provider.upload) {
    // cloud farm with upload: false
    throw new Error(
      `farm.upload is false, so ${provider.label} needs an uploaded app (bs://, storage:, lt://) or an app id in "app", not a file.`,
    );
  } else if (file) {
    // own device lab: the lab installs the app from this path / URL
    result.file = /^https?:\/\//i.test(file) || path.isAbsolute(file) ? file : path.resolve(projectPath, file);
  } else if (id) {
    result.id = id;
  } else if (farm.provider !== "custom") {
    throw new Error(
      `${provider.label} needs the app under test: set app to the .apk / .ipa file (it is uploaded) or to an uploaded app (bs://, storage:, lt://).`,
    );
  }

  // the same build name for every worker, so one run is one build on the farm dashboard
  process.env.FARM_BUILD = farm.build;
  process.env.ARTES_FARM_APP = JSON.stringify(result);

  const devices = farm.devices.map((d, i) => ({
    ...d,
    id: d.udid || `farm-${i + 1}`,
    platform,
    type: "farm",
    farm: farm.provider,
  }));

  console.log(`\n📱 ${provider.label} phone${devices.length > 1 ? "s" : ""} for this run:`);
  devices.forEach((d) => console.log(`  - ${d.name}${d.osVersion ? ` (${platform === "ios" ? "iOS" : "Android"} ${d.osVersion})` : ""}`));
  console.log("");

  return devices;
}

module.exports = { prepareFarm, uploadApp, proxyFetch, fetchJson, validate };
