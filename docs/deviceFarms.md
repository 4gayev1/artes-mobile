# Device farms

artes-mobile can run the same feature files on phones in a device farm instead of phones connected to your
computer:

| Farm | `farm.provider` | Phones |
| --- | --- | --- |
| [BrowserStack App Automate](https://www.browserstack.com/app-automate) | `browserstack` | real Android and iOS phones |
| [Sauce Labs](https://saucelabs.com/) | `saucelabs` | real phones, emulators and simulators |
| [LambdaTest (TestMu AI)](https://www.lambdatest.com/) | `lambdatest` | real Android and iOS phones |
| Your own device lab: any Appium server (a lab Mac / PC with phones, an Appium grid, GADS ...) | `custom` | whatever the lab has |

Nothing changes in the feature files, POM files, steps or the report. Only the configuration is different.

> **Tested status:** the farm mode was tested end to end with a local Appium server acting as a device lab
> (`custom`), and with the BrowserStack settings against that lab. The uploads were tested against a local
> server that imitates the three cloud APIs. It has **not** been run against real BrowserStack, Sauce Labs or
> LambdaTest accounts yet. If a farm rejects something, the error message of the farm is shown in the run output.

---

## Contents

- [How a farm run works](#how-a-farm-run-works)
- [Quick start](#quick-start)
- [Credentials](#credentials)
- [Choosing the phones](#choosing-the-phones)
- [The app under test](#the-app-under-test)
- [BrowserStack](#browserstack)
- [Sauce Labs](#sauce-labs)
- [LambdaTest](#lambdatest)
- [Your own device lab](#your-own-device-lab)
- [Parallel runs](#parallel-runs)
- [Internal test servers (tunnels)](#internal-test-servers-tunnels)
- [Corporate proxy](#corporate-proxy)
- [Report](#report)
- [CI example](#ci-example)
- [All farm settings](#all-farm-settings)
- [Troubleshooting](#troubleshooting)

---

## How a farm run works

When `farm` is set, a run is different from a local run in these ways:

| | Local run | Farm run |
| --- | --- | --- |
| Phones | found with `adb` / `xcrun`, emulators started | the phones in `farm.devices` |
| Appium server | started by artes-mobile | the farm's Appium hub |
| App file | installed by Appium | uploaded to the farm once, reused while the file doesn't change |
| iOS | only on a Mac | from any computer (Windows, Linux, Mac), the iPhones are in the cloud |
| Session name | – | the scenario name |
| Result on the farm | – | every session is marked passed / failed on the farm dashboard |
| Video | recorded by artes-mobile | recorded by the farm, the report links to it |
| After the run | emulators started by the run are closed | nothing to close |

Everything else is the same: `os`, the POM folders (`POMs/android`, `POMs/ios`), API scenarios (they never use a
farm phone), the hooks, the Allure report, `--tags`, `--retry`, `testPercentage` ...

---

## Quick start

```bash
# 1. credentials (once per terminal / CI job)
export BROWSERSTACK_USERNAME="your-user"          # Windows PowerShell: $env:BROWSERSTACK_USERNAME="your-user"
export BROWSERSTACK_ACCESS_KEY="your-key"

# 2. run
npx artes-mobile --farm browserstack --farmDevice "Samsung Galaxy S23:13" --app tests/apps/shop.apk -r
```

Or keep the settings in `artes.config.js`:

```js
module.exports = {
  os: "android",
  app: "tests/apps/shop.apk",

  farm: {
    provider: "browserstack",          // browserstack | saucelabs | lambdatest | custom
    project: "Partner Portal",
    devices: [
      { name: "Samsung Galaxy S23", osVersion: "13" },
      { name: "Google Pixel 8", osVersion: "14" },
    ],
  },
};
```

```bash
npx artes-mobile -r                  # runs on the two farm phones, one worker each
npx artes-mobile -r --farm none      # same project, local phones / emulators again
```

---

## Credentials

Never write the access key into `artes.config.js` (it ends up in Git). Use the environment variables the farms
use everywhere:

| Farm | User name | Access key |
| --- | --- | --- |
| BrowserStack | `BROWSERSTACK_USERNAME` | `BROWSERSTACK_ACCESS_KEY` |
| Sauce Labs | `SAUCE_USERNAME` | `SAUCE_ACCESS_KEY` |
| LambdaTest | `LT_USERNAME` | `LT_ACCESS_KEY` |
| Own device lab (only if it needs a login) | `FARM_USERNAME` | `FARM_ACCESS_KEY` |

In GitLab put them in **Settings > CI/CD > Variables** as masked variables. `--farmUser` / `--farmKey` and
`farm.user` / `farm.key` also work, but are meant for quick local tries.

If something is missing, the run stops before anything is uploaded and names the variable:

```
Device farm settings are not complete (BrowserStack):
  - The BrowserStack access key is missing. Set the BROWSERSTACK_ACCESS_KEY environment variable.
```

---

## Choosing the phones

```js
farm: {
  provider: "saucelabs",
  devices: [
    { name: "Samsung Galaxy S23", osVersion: "13" },
    { name: "Google Pixel.*" },                       // Sauce Labs: any Pixel (the name is a pattern)
    "Samsung Galaxy S22:12",                          // short form "name:osVersion"
  ],
},
```

```bash
npx artes-mobile --farmDevice "Samsung Galaxy S23:13,Google Pixel 8:14"   # overrides farm.devices
```

- `name` is the device name exactly as the farm writes it in its device list
  ([BrowserStack](https://www.browserstack.com/list-of-browsers-and-platforms/app_automate),
  [Sauce Labs](https://app.saucelabs.com/live/app-testing), [LambdaTest](https://www.lambdatest.com/capabilities-generator/)).
- `osVersion` is optional; without it the farm picks a version.
- The OS of the run comes from `os` / `--os` like in a local run. All phones in one run have that OS. For Android
  and iOS run twice (`--os android` and `--os ios`), each with its own phones.
- A phone entry can have its own extra farm options: `{ name: "iPhone 15", osVersion: "17", options: { ... } }`.

---

## The app under test

The `app` setting works like in a local run:

| `app` is | Cloud farms (BrowserStack, Sauce Labs, LambdaTest) | Own device lab |
| --- | --- | --- |
| a file: `tests/apps/shop.apk`, `tests/apps/Shop.ipa` | uploaded to the farm, then installed on the phone | the lab installs it from this path (see [below](#your-own-device-lab)) |
| an already uploaded app: `bs://…`, `storage:…`, `lt://…` | used as it is, no upload | – |
| an app id: `com.example.shop` | only for apps that are already on the farm phone | installed app on the lab phone |

**Uploads are reused.** The file's SHA-256 is stored in `.artes-mobile/farm-apps.json` together with the farm's
reference. A new upload happens only when the file changes, the account changes or the upload is older than 7
days. Delete that file to force a new upload.

For iOS cloud phones the `.ipa` must be signed for testing (development or ad-hoc profile, see the farm docs).
Simulator builds (`.app`) only run on Sauce Labs simulators and on Mac labs.

---

## BrowserStack

```js
farm: {
  provider: "browserstack",
  project: "Partner Portal",              // groups the builds on the dashboard
  build: "",                              // default: CI build number, or the date and time
  devices: [{ name: "Samsung Galaxy S23", osVersion: "13" }],
  options: {                              // anything from BrowserStack's "bstack:options"
    // appiumVersion: "2.x",
    // networkLogs: true,
    // deviceLogs: true,
  },
},
```

| What artes-mobile does | How |
| --- | --- |
| Hub | `https://hub-cloud.browserstack.com/wd/hub` (`farm.url` to use another BrowserStack hub) |
| Upload | `POST https://api-cloud.browserstack.com/app-automate/upload` → `bs://…` |
| Session settings | `bstack:options`: `userName`, `accessKey`, `deviceName`, `osVersion`, `projectName`, `buildName`, `sessionName` |
| Passed / failed | `browserstack_executor: {"action":"setSessionStatus",...}` after every scenario |
| Report link | the public session URL (video, logs) from the BrowserStack sessions API |
| Tunnel | `local: true` + `localIdentifier` with `--tunnel --tunnelName <id>` |

Docs: [upload apps](https://www.browserstack.com/docs/app-automate/api-reference/appium/apps),
[mark tests passed / failed](https://www.browserstack.com/docs/app-automate/appium/set-up-tests/mark-tests-as-pass-fail).

---

## Sauce Labs

```js
farm: {
  provider: "saucelabs",
  region: "eu-central-1",                 // us-west-1 (default) | eu-central-1 | us-east-4
  build: "",
  devices: [{ name: "Samsung Galaxy S23", osVersion: "13" }],
  options: {                              // anything from Sauce Labs' "sauce:options"
    // appiumVersion: "latest",
  },
},
```

| What artes-mobile does | How |
| --- | --- |
| Hub | `https://ondemand.<region>.saucelabs.com/wd/hub` |
| Upload | `POST https://api.<region>.saucelabs.com/v1/storage/upload` → `storage:<id>` |
| Session settings | `appium:deviceName`, `appium:platformVersion`, `sauce:options` (`username`, `accessKey`, `build`, `name`) |
| Passed / failed | `sauce:job-result=passed|failed` after every scenario |
| Report link | `https://app.<region>.saucelabs.com/tests/<session id>` |
| Tunnel | `tunnelName` with `--tunnel --tunnelName <name>` (Sauce Connect) |

The region must be the one of your account (the data center you log in to).
Docs: [storage API](https://docs.saucelabs.com/dev/api/storage/),
[real devices with Appium](https://docs.saucelabs.com/mobile-apps/automated-testing/appium/real-devices/).

---

## LambdaTest

```js
farm: {
  provider: "lambdatest",
  project: "Partner Portal",
  build: "",
  devices: [{ name: "Galaxy S23", osVersion: "13" }],
  options: {                              // anything from LambdaTest's "lt:options"
    // devicelog: true,
    // network: true,
  },
},
```

| What artes-mobile does | How |
| --- | --- |
| Hub | `https://mobile-hub.lambdatest.com/wd/hub` |
| Upload | `POST https://manual-api.lambdatest.com/app/upload/realDevice` → `lt://…` |
| Session settings | `lt:options`: `username`, `accessKey`, `deviceName`, `platformVersion`, `isRealMobile`, `build`, `project`, `name`, `video` |
| Passed / failed | `lambda-status=passed|failed` after every scenario |
| Report link | the LambdaTest App Automation dashboard |
| Tunnel | `tunnel: true` + `tunnelName` with `--tunnel --tunnelName <name>` |

Docs: [LambdaTest Appium samples](https://github.com/LambdaTest).

---

## Your own device lab

Any machine that runs an Appium server with phones attached can be the "farm": a Mac mini with iPhones in the
office, a Windows / Linux PC with Android phones, an Appium grid, or a lab tool like GADS.

**On the lab machine** (once):

```bash
npm install -g appium
appium driver install uiautomator2     # Android
appium driver install xcuitest         # iOS (Mac)
appium --address 0.0.0.0 --port 4723   # keep it running (as a service)
```

**In the test project:**

```js
farm: {
  provider: "custom",
  url: "http://lab-mac-01:4723",          // the lab's Appium server
  devices: [
    { name: "QA iPhone 13", osVersion: "17.4", udid: "00008110-001A2B3C4D5E6F78" },
    { name: "QA Galaxy A54", osVersion: "14", udid: "R58M123ABC" },
  ],
  options: {                              // extra Appium capabilities for every lab session
    // "appium:xcodeOrgId": "ABCDE12345",
    // "appium:xcodeSigningId": "Apple Development",
  },
},
```

- `udid` picks the exact phone. Without it, the lab's Appium uses any free phone of the OS.
- **App files:** the lab installs the app itself, so the path must exist on the lab machine
  (`app: "/Users/qa/apps/Shop.ipa"`) or be a URL the lab can download (`app: "https://ci.example.com/shop.apk"`).
  An app id (`app: "com.example.shop"`) uses the app already installed on the lab phone.
- `farm.user` / `FARM_USERNAME` + `FARM_ACCESS_KEY` are sent as basic auth if the lab is behind a login.
- One run can use several lab phones at the same time (one worker each).

This mode was tested: a local Appium server on port 4725 with an Android emulator acted as the lab, and all
scenarios of the test project passed through it.

---

## Parallel runs

- Without `--parallel`, every phone in `farm.devices` gets its own worker, so 3 phones = 3 scenarios at a time.
- `--parallel N` sets the number of workers yourself. With more workers than phones, the phones are used in turn,
  so the same phone model runs in several sessions (farms allow that).
- Your farm plan limits how many sessions can run at the same time. Sessions above the limit wait in the farm's
  queue; `sessionTimeout` (default 360 seconds for farms) is how long artes-mobile waits for a phone.

---

## Internal test servers (tunnels)

Farm phones are on the internet. If your app or API steps talk to internal test servers
(for example `*.k8s-stage.azercell.com`), the phones can't reach them without the farm's tunnel:

| Farm | Tunnel tool |
| --- | --- |
| BrowserStack | [BrowserStack Local](https://www.browserstack.com/docs/app-automate/appium/getting-started/java/local-testing) |
| Sauce Labs | [Sauce Connect](https://docs.saucelabs.com/secure-connections/sauce-connect-5/) |
| LambdaTest | [LambdaTest Tunnel](https://www.lambdatest.com/support/docs/testing-locally-hosted-pages/) |

Start the tunnel yourself (or in a CI step before the tests), then:

```bash
npx artes-mobile --tunnel --tunnelName qa-tunnel
```

```js
farm: { provider: "browserstack", tunnel: true, tunnelName: "qa-tunnel" }
```

API steps run on your computer / CI runner, not on the farm, so they reach internal servers without a tunnel.

---

## Corporate proxy

Uploads and the Appium traffic go through `HTTPS_PROXY` / `HTTP_PROXY` and respect `NO_PROXY`. If the proxy needs
a login (HTTP 407), put it into the variable:

```bash
export HTTPS_PROXY="http://user:password@proxy.example.com:8080"
```

Your security team may also have to allow the farm's hosts (for example `*.browserstack.com`, `*.saucelabs.com`,
`*.lambdatest.com`).

---

## Report

The Allure report is the same as for a local run, plus:

- every scenario has the parameters **Device**, **Platform** and **Device farm**
- a **link to the farm session** (video, device logs, network logs on the farm) on every scenario
- screenshots and the page source of failed scenarios, like in a local run
- the Environment widget shows `Device_Farm`, `Farm_Build`, the phones and the hub address

Local screen recording is off on cloud farms (the farm records every session). Turn it on with
`recordVideo: true` if you also want the video inside the report.

---

## CI example

GitLab job that runs the tests on BrowserStack. It needs no emulator, no KVM and no Mac, so a normal Linux runner
is enough, also for iOS:

```yaml
mobile-tests:
  image: node:22
  variables:
    # BROWSERSTACK_USERNAME and BROWSERSTACK_ACCESS_KEY come from Settings > CI/CD > Variables (masked)
    FORCE_COLOR: "1"
  script:
    - npm ci
    - npx artes-mobile --farm browserstack --os android -r --zip
  artifacts:
    when: always
    paths: [report/, report.zip]
```

The build name on the farm dashboard is `artes-mobile #<pipeline number>` automatically.

---

## All farm settings

| Setting | CLI | Default | Description |
| --- | --- | --- | --- |
| `farm.provider` | `--farm` | – | `browserstack`, `saucelabs`, `lambdatest`, `custom`. `--farm none` ignores the farm settings of the config |
| `farm.devices` | `--farmDevice "name:version,…"` | – | the farm phones, one worker each |
| `farm.user` / `farm.key` | `--farmUser` / `--farmKey` | from the environment variables | credentials (prefer the environment variables) |
| `farm.url` | `--farmUrl` | the farm's hub | Appium server of your own lab; or another hub of a cloud farm |
| `farm.region` | `--farmRegion` | `us-west-1` | Sauce Labs data center |
| `farm.project` | – | – | project name on the dashboard (BrowserStack, LambdaTest) |
| `farm.build` | `--build` | CI build number or date | build name on the dashboard |
| `farm.tunnel` | `--tunnel` | `false` | use the tunnel you started |
| `farm.tunnelName` | `--tunnelName` | – | name / identifier of the tunnel |
| `farm.upload` | – | `true` | `false` = never upload; `app` must then be a farm reference or an app id |
| `farm.options` | – | `{}` | extra options for `bstack:options` / `sauce:options` / `lt:options` (lab: Appium capabilities) |
| `sessionTimeout` | `--sessionTimeout` | `360` with a farm | seconds to wait for a farm phone |
| `recordVideo` | `--noVideo` | `false` on cloud farms | local screen recording |

---

## Troubleshooting

| Message | What to do |
| --- | --- |
| `Device farm settings are not complete` | Set the variables / settings it lists. |
| `Uploading the app ... failed (HTTP 401)` | Wrong user name or access key. |
| `... (HTTP 407)` | The proxy needs a login, see [Corporate proxy](#corporate-proxy). |
| `Could not start the Appium session on "<phone>" (BrowserStack ...)` | The farm's own message follows. Usually the device name / OS version doesn't exist on that farm, the plan has no free session, or the `.ipa` isn't signed for testing. |
| The app can't reach the test server | Start the farm tunnel, see [Internal test servers](#internal-test-servers-tunnels). |
| The same old app is installed | The upload is reused while the file is the same. Build a new file, or delete `.artes-mobile/farm-apps.json`. |
