/**
 * Trace of a scenario, the mobile counterpart of the Playwright trace that Artes attaches.
 *
 * For every step: status, duration, the Appium commands it sent (with their time and errors),
 * the API request / response, a screenshot and the element tree (page source) after the step.
 * Written as one self-contained HTML file per scenario (open it in any browser, offline):
 *   --trace              keeps the files in ./traces
 *   --reportWithTrace    attaches the trace to the scenario in the Allure report
 */
const fs = require("fs");
const path = require("path");
const { context, moduleConfig } = require("../imports/commons");

const SKIP_COMMANDS = new Set(["takeScreenshot", "getPageSource", "startRecordingScreen", "stopRecordingScreen"]);
const listening = new WeakSet();

let trace; // { name, uri, startedAt, steps: [], current }

const now = () => Date.now();

function short(value, max = 300) {
  let text;
  try {
    text = typeof value === "string" ? value : JSON.stringify(value);
  } catch {
    text = String(value);
  }
  if (text === undefined) return "";
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/** Listens to the WebdriverIO session once: every command goes into the running step. */
function watch(driver) {
  if (!driver || listening.has(driver) || typeof driver.on !== "function") return;
  listening.add(driver);

  driver.on("command", (e) => {
    const step = trace?.current;
    if (!step || SKIP_COMMANDS.has(e.command)) return;
    step.commands.push({ command: e.command, params: short(e.body ?? e.params, 400), start: now() });
  });

  driver.on("result", (e) => {
    const step = trace?.current;
    if (!step || SKIP_COMMANDS.has(e.command)) return;
    const cmd = [...step.commands].reverse().find((c) => c.command === e.command && c.end === undefined);
    if (!cmd) return;
    cmd.end = now();
    const error = e.result?.error || (e.result?.value && e.result.value.error);
    if (error) cmd.error = short(e.result?.value?.message || error, 500);
    else if (e.result?.value !== undefined && e.result.value !== null) cmd.result = short(e.result.value, 200);
  });
}

function start(pickle) {
  trace = { name: pickle.name, uri: pickle.uri, startedAt: now(), steps: [], current: null };
}

function beforeStep(pickleStep) {
  if (!trace) return;
  if (context.session) watch(context.session);
  trace.current = { text: pickleStep.text, start: now(), commands: [] };
}

async function afterStep(result) {
  if (!trace || !trace.current) return;
  const step = trace.current;
  trace.current = null;

  step.end = now();
  step.status = String(result?.status || "UNKNOWN").toLowerCase();
  if (result?.message) step.error = String(result.message).replace(/\x1b\[[0-9;]*m/g, "");

  // API steps: what was sent and what came back
  const res = context.response;
  if (res && (res["Response Params"] || res["Response Body"] !== undefined)) {
    step.api = {
      params: res["Response Params"],
      requestBody: res["Request Body"],
      responseBody: res["Response Body"],
      curl: res["cURL Command"],
    };
  }

  const driver = context.session;
  if (driver) {
    watch(driver);
    try {
      step.screenshot = await driver.takeScreenshot();
    } catch {
      // the app may be closed
    }
    try {
      step.source = await driver.getPageSource();
    } catch {
      // not readable
    }
  }

  trace.steps.push(step);
}

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function toHtml(t, result) {
  const total = (t.endedAt || now()) - t.startedAt;
  const steps = t.steps
    .map((s, i) => {
      const commands = s.commands
        .map(
          (c) =>
            `<tr class="${c.error ? "err" : ""}"><td>${esc(c.command)}</td><td>${c.end ? c.end - c.start : "?"} ms</td>` +
            `<td><code>${esc(c.params)}</code>${c.error ? `<div class="e">${esc(c.error)}</div>` : c.result ? `<div class="r">→ ${esc(c.result)}</div>` : ""}</td></tr>`,
        )
        .join("");
      const api = s.api
        ? `<h4>API</h4><pre>${esc(s.api.params)}</pre>` +
          (s.api.requestBody !== undefined ? `<details><summary>Request body</summary><pre>${esc(JSON.stringify(s.api.requestBody, null, 2))}</pre></details>` : "") +
          `<details open><summary>Response body</summary><pre>${esc(typeof s.api.responseBody === "string" ? s.api.responseBody : JSON.stringify(s.api.responseBody, null, 2))}</pre></details>` +
          (s.api.curl ? `<details><summary>cURL</summary><pre>${esc(s.api.curl)}</pre></details>` : "")
        : "";
      return `
<section class="step ${esc(s.status)}" id="s${i}">
  <h3><span class="badge">${esc(s.status)}</span> ${i + 1}. ${esc(s.text)} <small>${s.end - s.start} ms</small></h3>
  ${s.error ? `<pre class="e">${esc(s.error)}</pre>` : ""}
  <div class="cols">
    <div class="shot">${s.screenshot ? `<img loading="lazy" src="data:image/png;base64,${s.screenshot}" alt="screen after step ${i + 1}">` : `<div class="none">no screen (API step or no app session)</div>`}</div>
    <div class="info">
      ${commands ? `<h4>Appium commands</h4><table>${commands}</table>` : ""}
      ${api}
      ${s.source ? `<details><summary>Element tree after the step</summary><pre>${esc(s.source)}</pre></details>` : ""}
    </div>
  </div>
</section>`;
    })
    .join("");

  const nav = t.steps
    .map((s, i) => `<a class="${esc(s.status)}" href="#s${i}"><span class="badge">${esc(s.status)}</span> ${esc(s.text)}</a>`)
    .join("");

  return `<!doctype html><html><head><meta charset="utf-8"><title>Trace - ${esc(t.name)}</title>
<style>
body{margin:0;font:14px system-ui,Segoe UI,Arial,sans-serif;color:#1c2430;display:flex;height:100vh}
nav{width:340px;overflow:auto;background:#091628;color:#fff;padding:12px;box-sizing:border-box;flex:none}
nav h2{font-size:15px;margin:4px 0 2px}nav .meta{color:#9fb0c8;font-size:12px;margin-bottom:12px}
nav a{display:block;color:#dfe7f3;text-decoration:none;padding:6px;border-radius:4px;margin:2px 0;font-size:13px}
nav a:hover{background:#1b2c47}main{flex:1;overflow:auto;padding:16px 24px}
.badge{display:inline-block;min-width:52px;text-align:center;font-size:11px;padding:1px 6px;border-radius:9px;background:#888;color:#fff;text-transform:uppercase}
.passed .badge{background:#3c9a5f}.failed .badge{background:#d9534f}.skipped .badge,.pending .badge,.undefined .badge{background:#999}
.step{border:1px solid #e3e7ee;border-radius:6px;margin:0 0 18px;padding:10px 14px}.step.failed{border-color:#d9534f}
.step h3{font-size:15px;margin:4px 0 10px}.step h3 small{color:#888;font-weight:normal}
.cols{display:flex;gap:18px;align-items:flex-start}.shot img{width:270px;border:1px solid #ccc;border-radius:6px}
.none{width:270px;color:#999;font-size:12px}.info{flex:1;min-width:0}
table{border-collapse:collapse;width:100%;font-size:12px}td{border-bottom:1px solid #eee;padding:3px 6px;vertical-align:top}
td:first-child{white-space:nowrap;font-weight:600}td:nth-child(2){white-space:nowrap;color:#666}
code{word-break:break-all}.e{color:#c0392b;white-space:pre-wrap}.r{color:#567}tr.err td:first-child{color:#c0392b}
pre{background:#f6f8fa;padding:8px;border-radius:4px;overflow:auto;max-height:420px;font-size:12px;white-space:pre-wrap;word-break:break-all}
h4{margin:10px 0 4px;font-size:13px}
</style></head><body>
<nav><h2>${esc(t.name)}</h2><div class="meta">${esc(t.uri)}<br>${esc(String(result || "").toUpperCase())} · ${(total / 1000).toFixed(1)} s · ${t.steps.length} steps<br>${esc(context.device ? `${context.device.name} (${context.platform} ${context.device.osVersion || ""})` : "no device")}</div>${nav}</nav>
<main>${steps}</main></body></html>`;
}

/** Writes the trace file of the scenario and returns its path. */
function finish(result, pickle) {
  if (!trace) return undefined;
  trace.endedAt = now();

  const dir = path.join(moduleConfig.projectPath, "traces");
  fs.mkdirSync(dir, { recursive: true });
  const safe = `${pickle.name}`.replace(/[^\w.-]+/g, "_").slice(0, 80);
  const file = path.join(dir, `${safe}-${pickle.id}.html`);
  fs.writeFileSync(file, toHtml(trace, result));

  trace = undefined;
  return file;
}

module.exports = { start, beforeStep, afterStep, finish };
