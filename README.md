<p align="center">
  <img alt="artesLogo" src="https://github.com/user-attachments/assets/8850243d-3898-4334-b817-22323bb912bf" width="280">
</p>

<h1 align="center">Artes Mobile</h1>

Artes Mobile is the mobile version of [Artes](https://github.com/4gayev1/Artes). It runs
[predefined Cucumber steps](./docs/stepDefinitions.md) on **Android** and **iOS** with Appium, and runs
**API** tests in the same project, so testers can write automation without writing code. Reporting is the same as in
Artes: Allure report with your logo, brand name and test coverage widget, a zip file, and upload to the Artes
Reporting System.

- Finds the connected phone, emulator or simulator automatically.
- If nothing is connected, it starts an emulator (Android) or simulator (iOS) of the OS and version you asked for.
  Android Studio and Xcode don't need to be open.
- If more than one device is connected, you choose from a list, or name the device on the CLI or in the config file.
- Installs your `.apk` / `.ipa` / `.app` from the config file or the CLI.
- Starts the Appium server and installs the Appium driver it needs on the first run.
- Each failed scenario gets a screenshot, the screen recording, the page source and (optionally) the device logs.
- A trace of every scenario like in Artes (`--trace`, `-rwt`): every step with its screenshot, the Appium
  commands, the API calls and the element tree, attached to the report.
- Creates the emulator you ask for (`--device "Pixel 8"`), from [38 Android and 33 iOS devices](./docs/devices.md#all-devices-you-can-use).
- Runs the same tests on device farms: BrowserStack, Sauce Labs, LambdaTest or your own device lab
  ([Device farms](./docs/deviceFarms.md)).

---

## Requirements

| For | You need |
| --- | --- |
| Everything | Node.js 20.19+ |
| The report (`-r`) | Java 11+ (Allure) |
| Android | Android SDK with Platform-Tools, Emulator and one system image. Install it with Android Studio once; after that it doesn't need to be open. `ANDROID_HOME` / `ANDROID_SDK_ROOT` are set by artes-mobile on the first run when they are missing ([first run](./docs/devices.md#first-run-on-a-new-machine)). |
| iOS | macOS with Xcode. For real iPhones also a signing team (see [iOS real devices](#ios-real-devices)). |

Appium comes with artes-mobile. Run `npx artes-mobile doctor` to check your machine.

---

## Installation

```bash
npm install -g artes-mobile      # recommended
# or inside a project
npm install artes-mobile
```

Create an example project:

```bash
artes-mobile -c          # creates ./artes-mobile
cd artes-mobile
npx artes-mobile doctor  # check the tools
npx artes-mobile devices # see your devices
npx artes-mobile -r      # run the tests and create the report
```

The example project has one feature file with two scenarios. Both mix API and phone steps: one searches the
Settings app (it is on every device) for a user name that comes from a public API, the other sends what was
searched to the API. Without a connected phone, an emulator is started (and created if none exists).

### Project structure

```
/artes-mobile
  /tests
    /features                (feature files)
    /POMs                    (element files, *.json)
      /android               (only used when os = android)
      /ios                   (only used when os = ios)
    /steps                   (your own steps and hooks.js)
    /apps                    (your .apk / .ipa / .app files)
    /environment_variables   (<env>.env.json)
  artes.config.js
  /report                    (generated Allure report)
```

---

## Choosing the OS, version, device and app

### OS and OS version

Every run is for one OS: `android` or `ios`. Set it with `os` in `artes.config.js` or `--os` on the CLI.
**When it is empty, it is `android`.** Projects created with `artes-mobile -c` have `os: "android"` in the config.
The OS also decides which [POM folder](#pom-folders-per-os) is used.

```bash
artes-mobile --os android                 # any Android device, or the newest emulator
artes-mobile --os android --osVersion 14  # Android 14 (also "API 34")
artes-mobile --os ios --osVersion 17.4    # iOS 17.4 simulator / device
```

```js
// artes.config.js
module.exports = {
  os: "ios",          // or platform: "ios"
  osVersion: "17.4",  // leave out for the default (newest) one
};
```

How the device is chosen:

1. `--device` / `device` is set: that device is used. It can be a name, model, UDID / serial, part of a name, a list
   (`"emulator-5554,R58M123ABC"`) or `"all"`. If it is the name of a stopped emulator or simulator, it is started.
2. `avd` / `simulator` is set: that emulator / simulator is used, and started if it isn't running.
3. Otherwise the connected devices of the chosen OS (and version) are checked:
   - **one**: it is used.
   - **more than one**: you choose from a list in the terminal. In CI (no terminal) the run stops and lists the
     devices so you can set `--device`.
   - **none**: an emulator / simulator of that OS is started. With `osVersion` the matching one is used,
     without it the newest one. If none matches, the run stops and lists the available ones with the command to create one.

If `os` is empty but the app or simulator setting only fits iOS (for example `app: "Shop.ipa"`), the run stops and
asks you to set `os: "ios"`, so an iOS setup never runs on Android by mistake.

### The app under test

There is one setting, `app`. It is either an **app file** to install or the **id of an app that is already
installed**:

```js
module.exports = {
  app: "tests/apps/shop.apk",      // Android file: installed, then started
  // app: "tests/apps/Shop.ipa",   // iOS file (.ipa for iPhones, .app for simulators)
  // app: "com.example.shop",      // app that is already on the device
  // app: { android: "tests/apps/shop.apk", ios: "tests/apps/Shop.ipa" },  // different per OS
};
```

```bash
artes-mobile --app tests/apps/shop.apk
artes-mobile --app com.example.shop
artes-mobile --os ios --ipa tests/apps/Shop.app     # one setting per OS, the run uses the one of --os
```

**Don't know the app id?** Open the app on the device and run:

```bash
artes-mobile apps
```

```
Medium_Phone_API_37.0  (Android 17, emulator, emulator-5554)
  App open on the screen:  com.example.shop
  Use it in artes.config.js:  app: "com.example.shop",
  Installed apps (without system apps, --all shows every app):
    - com.example.shop
```

No activity or start screen is needed; the app opens on its own start screen. With an app file, the app id is
read from the device after installing, so steps like "User restarts the app" work too.

File paths are relative to the project folder; URLs work too. A file is checked before any emulator starts, so a
wrong path fails in a second.

<details>
<summary>Advanced: separate settings</summary>

`apk`, `ipa`, `appPackage` (+ `appActivity` to open another screen than the start screen) and `bundleId` still
work. `--apk` / `--ipa` / `--appPackage` / `--appActivity` / `--bundleId` on the CLI too.

</details>
### Scenarios one after another: no new emulator, no new session

In Artes every test gets a new browser context, which takes milliseconds. Starting an emulator takes 30-60 s and a
new Appium session 5-10 s, so artes-mobile keeps both and only resets the app:

| What | When |
| --- | --- |
| emulator / simulator | started once at the start of the run |
| Appium session | one per worker, used by all its scenarios |
| the app | before every scenario: closed, **data cleared**, started again (a fresh app, like a new browser context) |

```bash
artes-mobile --appReset restart   # keep the app data, only restart the app
artes-mobile --appReset none      # the next scenario continues where the previous one ended
artes-mobile --newSession         # a new Appium session for every scenario (slower, the old way)
```

```js
module.exports = { appReset: "clear", reuseSession: true };   // the defaults
```

In the example project the second scenario takes 17 s instead of 31 s this way. If a session dies (the app
crashed hard), the next scenario opens a new one by itself. Details: [docs/devices.md](./docs/devices.md#running-scenarios-one-after-another).

### After the run: closing apps and emulators

Like Artes closes the page and browser context, artes-mobile cleans up:

| What | When it is closed |
| --- | --- |
| the app under test | after **every scenario** (After hook) |
| the Appium session | at the end of the run (with `--newSession`: after every scenario) |
| the Appium server started by artes-mobile | at the end of the run |
| emulators / simulators **started by this run** | at the end of the run, also when it fails or you press Ctrl+C |

Emulators / simulators you had already opened yourself (for example from Android Studio) stay open, so a run never
closes something you are using. Real phones are never touched.

```bash
artes-mobile --keepDevices          # keep the emulators open after the run (faster when you run again)
artes-mobile --closeDevices all     # also close the emulators / simulators that were already open
```

```js
module.exports = { closeDevices: "started" };   // "started" (default), "all" or "none"
```

Closing uses the normal shutdown of the emulator (`adb emu kill`, `xcrun simctl shutdown`).

### Parallel runs on several phones

Every Cucumber worker gets its own phone, so scenarios run at the same time on different phones.

```bash
artes-mobile --parallel 3        # picks 3 connected phones of the chosen OS by itself
artes-mobile --device all        # every connected phone of the chosen OS, one worker each
artes-mobile --device "R58M123ABC,emulator-5554"   # exactly these phones
```

With `--parallel N` (or `parallel: N` in the config) and no `--device`, artes-mobile doesn't ask which phone to use:

1. It takes N connected phones of the chosen OS (and `osVersion`), **real phones first**, then emulators.
2. If fewer are connected, it starts emulators (Android) / simulators (iOS) that aren't running yet, newest OS first.
3. If there still aren't N, it warns and runs on the phones it has.

Every worker gets its own Appium ports, and the report shows the phone of each scenario.

### Headless (no emulator window)

```bash
artes-mobile --headless
```

```js
module.exports = { headless: true };
```

- **Emulators and simulators** start without a window. Tests, screenshots and screen recordings work the same;
  this is the normal way to run on a server.
- **Real phones** have no "headless" mode: the tests run on the phone's screen. `--headless` changes nothing for them.
- The setting only applies to emulators / simulators that artes-mobile starts. One that is already open stays as it is.

### Device farms (BrowserStack, Sauce Labs, LambdaTest, own device lab)

The same feature files can run on phones in a device farm instead of local phones. Only the configuration changes:

```bash
export BROWSERSTACK_USERNAME="your-user"        # SAUCE_USERNAME / LT_USERNAME for the others
export BROWSERSTACK_ACCESS_KEY="your-key"       # SAUCE_ACCESS_KEY / LT_ACCESS_KEY

npx artes-mobile --farm browserstack --farmDevice "Samsung Galaxy S23:13" --app tests/apps/shop.apk -r
```

```js
farm: {
  provider: "browserstack",                    // browserstack | saucelabs | lambdatest | custom (own lab)
  devices: [{ name: "Samsung Galaxy S23", osVersion: "13" }, { name: "Google Pixel 8", osVersion: "14" }],
},
```

- The app file is uploaded once and reused while it doesn't change.
- One worker per farm phone; every session gets the scenario name and is marked passed / failed on the farm.
- The report links every scenario to its farm session (video, logs).
- iOS works from Windows and Linux too, because the iPhones are in the cloud.
- `custom` connects to any Appium server: a lab Mac with iPhones, a PC with Android phones, an Appium grid.

Everything about farms (credentials, phones, uploads, tunnels for internal servers, proxy, CI) is in
**[docs/deviceFarms.md](./docs/deviceFarms.md)**.

### API scenarios

API scenarios work like in Artes: no tag or setting is needed. artes-mobile looks at the steps of each scenario:

- A scenario with only API, variable, random data and wait steps runs **without a phone** and opens no Appium
  session.
- A scenario with at least one phone step (tap, type, swipe, element assertion, app or device step) opens the app.
- If no selected scenario uses the phone (for example `--tags @smoke` selects only API tests), no emulator is started
  and Appium isn't started either.
- Your own steps (`tests/steps`) don't count as phone steps. If one uses `context.driver`, the session is opened when
  it runs.

---

## CLI

```bash
npx artes-mobile [options]
```

### General

| Option | Description |
| --- | --- |
| `-h, --help` | Show help |
| `-v, --version` | Show the version |
| `-c, --create` | Create an example project |
| `-y, --yes` | Skip confirmation prompts when creating a project |
| `--noDeps` | Create the project without installing dependencies |
| `devices` | List connected devices and the emulators / simulators that can be started |
| `devices --profiles` | Every device that can be used with `--device` (created on first use) and the installed Android versions |
| `doctor` | Check Node, Java, Android SDK, Appium, drivers and Xcode |
| `apps` | Show the app open on each device (its id for the `app` setting) and the installed apps; `--all` with system apps |

### Device, App & Appium (`artes-mobile mobile --help`)

| Option | Description | Example |
| --- | --- | --- |
| `--os`, `--platform` | `android` or `ios` (default `android`) | `--os ios` |
| `--osVersion` | OS version: `14`, `17.4`, `API 34` | `--osVersion 14` |
| `--device` | Name, model, UDID / serial, list or `all` | `--device "Pixel_7"` |
| `--avd` | Android emulator to start when not running | `--avd Pixel_7_API_34` |
| `--simulator` | iOS simulator to start when not running | `--simulator "iPhone 15"` |
| `--headless` | Start emulators / simulators without a window | `--headless` |
| `--app` | App file (`.apk` / `.ipa` / `.app` / URL) or id of an installed app | `--app tests/apps/shop.apk`, `--app com.example.shop` |
| `--apk` | Android app file or id | `--apk tests/apps/shop.apk` |
| `--ipa` | iOS app file (`.ipa` / `.app`) or id | `--ipa tests/apps/Shop.ipa` |
| `--noReset` | Keep the app data between sessions | `--noReset` |
| `--fullReset` | Reinstall the app before each session | `--fullReset` |
| `--orientation` | `portrait` or `landscape` at the start | `--orientation landscape` |
| `--capabilities` | Extra Appium capabilities (JSON) | `--capabilities '{"appium:language":"az"}'` |
| `--appiumURL` | Use this Appium server (default `http://127.0.0.1:4723`, started automatically when local) | `--appiumURL http://10.0.0.5:4723` |
| `--newSession` | A new Appium session for every scenario (default: one session per worker) | `--newSession` |
| `--appReset` | Between scenarios: `clear` (default), `restart` or `none` | `--appReset restart` |
| `--keepDevices` | Keep the emulators / simulators open after the run | `--keepDevices` |
| `--closeDevices` | `started` (default), `all` or `none`: which emulators / simulators to close after the run | `--closeDevices all` |
| `--farm` | Device farm: `browserstack`, `saucelabs`, `lambdatest`, `custom`; `none` = local devices | `--farm saucelabs` |
| `--farmDevice` | Farm phones `"name:osVersion"`, comma separated | `--farmDevice "Samsung Galaxy S23:13"` |
| `--farmUrl` | Appium server of your own device lab | `--farmUrl http://lab-mac-01:4723` |
| `--farmRegion` | Sauce Labs region | `--farmRegion eu-central-1` |
| `--farmUser` / `--farmKey` | Farm credentials (better: environment variables) | |
| `--build` | Build name on the farm dashboard | `--build "nightly #42"` |
| `--tunnel` / `--tunnelName` | Use the farm tunnel you started | `--tunnel --tunnelName qa` |
| `--elementTimeout` | Seconds to wait for an element (default 15) | `--elementTimeout 30` |
| `--sessionTimeout` | Seconds to wait for a new Appium session (default 180) | `--sessionTimeout 300` |

### Execution (`artes-mobile execution --help`)

| Option | Description | Example |
| --- | --- | --- |
| `--baseURL` | Base URL for API tests | `--baseURL "https://api.example.com"` |
| `--env` | Environment (picks `baseURL[env]` and `<env>.env.json`) | `--env qa` |
| `--features` | Feature files / folders (comma separated) | `--features "tests/features/Login"` |
| `--stepDef` | Step definition files (comma separated) | `--stepDef "tests/steps/login.js"` |
| `--tags` | Cucumber tag expression | `--tags "@smoke and not @wip"` |
| `--parallel` | Number of workers (max: number of devices) | `--parallel 2` |
| `--retry` | Retry failed scenarios | `--retry 2` |
| `--rerun` | Run only the failed scenarios of the last run | `--rerun @rerun.txt` |
| `--dryRun` | Check the steps without running them | `--dryRun` |
| `--percentage` | Minimum success rate to pass the run | `--percentage 85` |
| `--timeout` | Step timeout in seconds (default 60) | `--timeout 90` |
| `--slowMo` | Seconds to wait between steps | `--slowMo 1` |
| `--saveVar` | Variables as JSON | `--saveVar '{"user":"demo"}'` |

### Reporting (`artes-mobile report --help`)

| Option | Description |
| --- | --- |
| `-r, --report` | Generate the Allure report |
| `--reportSuccess` | Add screenshot and video to passed scenarios too |
| `--noVideo` | Don't record the screen |
| `--deviceLogs` | Attach logcat (Android) / syslog (iOS) |
| `-rwt, --reportWithTrace` | Attach the trace of every reported scenario to the report |
| `--trace` | Keep the trace of every scenario in `./traces` |
| `--singleFileReport` | Generate a single-file report |
| `--zip` | Zip the report |
| `--logo`, `--brandName`, `--reportName` | Branding of the report |
| `--uploadReport`, `--reporterURL`, `--projectName`, `--projectType`, `--reportPath` | Upload to the Artes Reporting System |
| `--live` | Stream test results to the Artes Reporting System while the run is going (needs `--reporterURL`). Prints `Live URL: ...` when the run starts, then uploads the report and prints `Report URL: ...` (no `--zip` or `--uploadReport` needed) | `artes-mobile --live --reporterURL "https://example.com/api/report"` |

### AI bug reporter (`artes-mobile ai --help`)

`--ai`, `--aiModel`, `--aiKey`, `--aiURL`, `--aiLanguage`, `--maxTokens`, `--maxReports`. These work the same as in
Artes; see [AI providers](./docs/aiProviders.md).

Every CLI option can also be set in `artes.config.js`. The project created with `-c` lists them all with comments.

---

## Writing tests

```gherkin
Feature: Login

  Scenario: Successful login
    Given User launches the app
     When User types "demo" in "username_input"
      And User types "secret" in "password_input"
      And User hides the keyboard
      And User taps "login_button"
     Then User expects "welcome_text" should have "Welcome" text

  Scenario: Login API
     When User sends POST request to "/auth/login" with payload:
          """
          { "body": { "username": "demo", "password": "secret" } }
          """
     Then User expects that response should have 200 status code
```

All steps are listed in [docs/stepDefinitions.md](./docs/stepDefinitions.md). Add `{int} th of` to any element step
to use the n-th match: `When User taps 2 th of "list_item"`.

### Selectors

| Selector | Finds |
| --- | --- |
| `accessibility=Login`, `~Login` or just `Login` | accessibility id (Android `content-desc`, iOS `name`) |
| `id=com.example:id/login` | resource-id (Android) / name (iOS) |
| `text=Login` | element with exactly this text |
| `textContains=Log` | element whose text contains this |
| `placeholder=Email` | input with this hint / placeholder |
| `xpath=//...` or `//...` | XPath |
| `class=android.widget.Button` | class / `XCUIElementType...` |
| `uiautomator=new UiSelector()...` | Android only |
| `predicate=label == 'Login'` | iOS only |
| `classChain=**/XCUIElementTypeButton` | iOS only |

### POM folders per OS

Android and iOS usually need different locators. Put them in folders named after the OS:

```
tests/POMs/
  common.pom.json            shared by Android and iOS (optional)
  android/
    login.pom.json           used when os = android
    commerce/product.pom.json   sub folders work too
  ios/
    login.pom.json           used when os = ios
```

- The run loads the shared files (directly in `POMs/` and any other sub folder) and the folder of the selected OS.
  The other OS folder is ignored.
- Use the **same element names** in both folders (`"login_button"` in `android/login.pom.json` and in
  `ios/login.pom.json`), so one feature file runs on both OS: `When User taps "login_button"`.
- An OS file overrides a shared file. If `common.pom.json` and `android/login.pom.json` both have `login_button`,
  Android uses the one from `android/`.
- Put elements that are the same on both OS (often the accessibility ids) in the shared files, so they aren't
  copied twice.
- **No `android` / `ios` folders:** every POM file is used, like before. One file can still have different
  locators per OS inside an entry: `"login_button": { "android": "id=login", "ios": "accessibility=Login" }`.
- Folder names are not case sensitive (`iOS`, `IOS` and `ios` all work). If the folders exist but the one for the
  selected OS doesn't, a warning is shown at the end of the run.

| Way | Good for |
| --- | --- |
| `POMs/android/` + `POMs/ios/` folders | apps where most locators differ (recommended) |
| shared files + OS folders | apps where many accessibility ids are the same |
| `{ "android": ..., "ios": ... }` inside one entry | a few differences, or Android only projects |

### POM files

```json
{
  "login_button": "accessibility=Login",
  "username_input": { "selector": "id=com.example:id/username", "waitTime": 20 },
  "welcome_text": {
    "android": "id=com.example:id/welcome",
    "ios": "accessibility=welcome_label"
  },
  "close_button": ["accessibility=Close", "text=Close"]
}
```

- `{{variables}}` work in every POM value, filled with what earlier steps saved (API responses, random data, env files):

  ```json
  {
    "category_list_item": "text=Test Category {{category_title}} {{randomization_number}}",
    "order_row": { "android": "textContains=Order {{order_id}}", "ios": "predicate=label CONTAINS 'Order {{order_id}}'" }
  }
  ```

  ```gherkin
  When User sends POST request to "/categories" with payload and saves "title" variables
  ...
  Then User expects "category_list_item" should be visible
  ```

  The value is filled in when the step runs, so the same POM entry finds a different element in each test.
- A `{ "android": ..., "ios": ... }` entry lets one feature file run on both platforms.
- A list is tried in order; the first selector that finds something is used.
- POM and `environment_variables` files may be saved with or without a BOM (some Windows editors add one), both work.
- `waitTime` (seconds) overrides `elementTimeout` for this element.

Every action and assertion waits for the element up to `elementTimeout` (default 15 s), so you don't need extra waits.

### Variable Management

Save values in one step and use them in the next ones with `{{name}}`. Variables are reset before each scenario.

**From API responses** (dot notation and array indexes work):

```gherkin
When User sends GET request to "/users/1" and saves "id, address.city, phones[0]" variables
Then User expects that "{{id}}" should match "1"
 And User types "{{addressCity}}" in "city_input"
```

`address.city` is saved as `addressCity` and `phones[0]` as `phones_0`. To choose the name yourself:

```gherkin
And User saves "data.access_token" variable from response as "token"
```

**Manually:**

```gherkin
And User saves "15" variable as "id"
```

**Random data:**

```gherkin
And User sets random email as "email"
And User sets random 5 words as "description"
And User sets random fullname as "fullName"
And User sets date 3 days after today as "deliveryDate"
```

Or type random data straight into a field:

```gherkin
When User types random email in "email_input"
```

**From the CLI or config:**

```bash
artes-mobile --saveVar '{"user":"demo","pin":"1234"}'
```

```js
module.exports = { variables: { user: "demo", pin: "1234" } };
```

Use `{{name}}` in typed text, selectors, POM values, URLs and request payloads. For all variable steps see
[Variable Management](./docs/stepDefinitions.md#variable-management).

---

## Customization

### Writing Custom Step Definitions

Put your own steps in `tests/steps/*.js`. They can use the predefined functions, so you don't need to know Appium:

```js
const {
  Given, When, Then,          // Cucumber
  actions, elements, gestures, app, device, assert, api, // predefined functions
  element, selector, context, // element locator, POM selector, scenario context
  saveVar, resolveVariable, random, time, expect,
} = require("artes-mobile");

When("User logs in as {string}", async (user) => {
  await actions.type("username_input", user);
  await actions.type("password_input", "{{password}}");
  await actions.hideKeyboard();
  await actions.tap("login_button");
});

Then("User sees the home screen", async () => {
  await assert.shouldBeVisible("home_title");
});
```

`context.driver` is the WebdriverIO session of the scenario, so you can use every Appium command too:

```js
When("User clears the app cache", async () => {
  await context.driver.executeScript("mobile: shell", [{ command: "pm", args: ["clear", "com.example.shop"] }]);
});
```

Each function is explained with an example in [docs/functionDefinitions.md](./docs/functionDefinitions.md).

### Hooks (Lifecycle Hooks)

Create `tests/steps/hooks.js` (optional) and export only the hooks you need:

```js
// tests/steps/hooks.js
module.exports = {
  BeforeAll() {},   // once before all scenarios (e.g. clean test data)
  Before() {},      // before each scenario, after the app session is open (e.g. log in by API)
  BeforeStep() {},  // before each step
  AfterStep() {},   // after each step
  After() {},       // after each scenario, before the screenshot and video are added
  AfterAll() {},    // once after all scenarios
};
```

| Hook Name    | Execution Time                |
| ------------ | ----------------------------- |
| `BeforeAll`  | Once before **all scenarios** |
| `Before`     | Before **each scenario**      |
| `BeforeStep` | Before **each step**          |
| `AfterStep`  | After **each step**           |
| `After`      | After **each scenario**       |
| `AfterAll`   | Once after **all scenarios**  |

Execution order of one scenario:

```
BeforeAll
  (artes-mobile opens the Appium session and starts the screen recording)
  Before
    BeforeStep -> (step) -> AfterStep    for every step
  After
  (artes-mobile adds screenshot, video, page source to the report, closes the app and the session)
AfterAll
```

---

## Configuration

Every option goes into `artes.config.js` in the project folder. CLI options override the config file.

### Device and App

| **Option** | **Default** | **Description** |
| --- | --- | --- |
| `os` | `"android"` | `"android"` or `"ios"`. Also picks `POMs/android` or `POMs/ios`. (`platform` works too) |
| `osVersion` | `""` (newest) | OS version: `"14"`, `"17.4"`, `"API 34"` |
| `device` | `""` | Device name, model, UDID / serial, part of it, a list, or `"all"` |
| `avd` | `""` | Android emulator to use (started when not running) |
| `simulator` | `""` | iOS simulator to use (started when not running) |
| `headless` | `false` | Start emulators / simulators without a window |
| `closeDevices` | `"started"` | After the run close the emulators / simulators this run started (`"started"`), every running one (`"all"`) or none (`"none"`) |
| `app` | `""` | App file (`.apk` / `.ipa` / `.app` / URL) or id of an installed app; string or `{ android, ios }` |
| `apk` / `ipa` | `""` | Same as `app`, for one OS |
| `appActivity` | `""` | Android: open this screen instead of the start screen (rarely needed) |
| `noReset` | `false` | Keep app data between sessions |
| `fullReset` | `false` | Reinstall the app before each session |
| `orientation` | `""` | `"portrait"` or `"landscape"` at the start |
| `capabilities` | `{}` | Extra Appium capabilities for both platforms |
| `android` / `ios` | `{}` | Extra Appium capabilities for one platform |

### Appium

| **Option** | **Default** | **Description** |
| --- | --- | --- |
| `appium.url` | `"http://127.0.0.1:4723"` | Appium server |
| `appium.autoStart` | `true` | Start the server when it runs on this machine and isn't running yet |
| `appium.args` | `[]` | Extra `appium server` arguments |
| `reuseSession` | `true` (`false` with a farm) | One Appium session per worker for all its scenarios |
| `appReset` | `"clear"` (`"restart"` with `noReset`) | Between scenarios: `clear` = app data cleared, `restart`, `none` |
| `setupEnv` | `true` | Save `ANDROID_HOME` / `ANDROID_SDK_ROOT` for the user when artes-mobile had to set them |
| `elementTimeout` | `15` | Seconds to wait for an element |
| `sessionTimeout` | `180` (`360` with a farm) | Seconds to wait for a new Appium session |

### Device farm

| **Option** | **Default** | **Description** |
| --- | --- | --- |
| `farm.provider` | – | `browserstack`, `saucelabs`, `lambdatest` or `custom` (own device lab) |
| `farm.devices` | – | Farm phones: `[{ name, osVersion }]` or `"name:osVersion"`, one worker each |
| `farm.url` | the farm's hub | Appium server of your own lab (or another hub of a cloud farm) |
| `farm.region` | `"us-west-1"` | Sauce Labs data center |
| `farm.project` / `farm.build` | – / CI build number or date | Names on the farm dashboard |
| `farm.tunnel` / `farm.tunnelName` | `false` / – | Use the farm tunnel you started (internal test servers) |
| `farm.options` | `{}` | Extra `bstack:options` / `sauce:options` / `lt:options` (lab: Appium capabilities) |

Credentials come from `BROWSERSTACK_USERNAME` / `BROWSERSTACK_ACCESS_KEY`, `SAUCE_USERNAME` / `SAUCE_ACCESS_KEY`,
`LT_USERNAME` / `LT_ACCESS_KEY`. All details: [docs/deviceFarms.md](./docs/deviceFarms.md#all-farm-settings).

### Execution

| **Option** | **Default** | **Description** |
| --- | --- | --- |
| `features` | `"tests/features"` | Feature files / folders (comma separated) |
| `steps` | `"tests/steps/*.js"` | Step definition files |
| `pomPath` | `"tests/POMs"` | Folder of the POM files (with optional `android` / `ios` sub folders) |
| `variables` | `{}` | Variables for tests |
| `testPercentage` | `0` | Minimum success rate; `0` means every failure fails the run |
| `timeout` | `60` | Step timeout in seconds |
| `slowMo` | `0` | Seconds to wait between steps |
| `parallel` | `1` (number of devices with `device: "all"`) | Parallel workers, one device each |
| `retry` | `0` | Retry attempts for failing scenarios |
| `retryTagFilter` | `""` | Tag expression for retries |
| `tags` | `""` | Tag expression to filter scenarios |
| `name` | `[]` | Run scenarios matching regex |
| `order` | `"defined"` | `"defined"` or `"random"` |
| `dryRun` | `false` | Check the steps without running them |
| `failFast` | `false` | Stop on the first failure |
| `strict` | `true` | Fail on pending steps |
| `backtrace` | `false` | Full stack traces |
| `language` | `"en"` | Feature file language |
| `format` / `formatOptions` | `[]` / `{}` | Extra Cucumber formatters |
| `import`, `loader`, `requireModule`, `worldParameters`, `forceExit`, `publish` | | Passed to Cucumber |

### Reporting

| **Option** | **Default** | **Description** |
| --- | --- | --- |
| `report` | `false` | Generate the Allure report |
| `reportSuccess` | `false` | Screenshot and video for passed scenarios too |
| `recordVideo` | `true` | Record the screen (when the report is enabled) |
| `deviceLogs` | `false` | Attach logcat / syslog |
| `trace` | `false` | Keep the trace of every scenario in `./traces` |
| `reportWithTrace` | `false` | Attach the trace to the report (turns the report on) |
| `singleFileReport` | `false` | Single-file report |
| `zip` | `false` | Zip the report |
| `logo` | default Artes logo | Logo in the sidebar: path, relative path or image URL |
| `brandName` | `"ARTES"` | Name next to the logo |
| `reportName` | `"ARTES REPORT"` | Name on the summary widget |

### AI Configuration

| **Option** | **Default** | **Description** |
| --- | --- | --- |
| `ai.ai` | `false` | Enable AI bug reports and test summaries |
| `ai.model` | `"gpt-4o"` | AI model (e.g. `"gemini 2.5 flash"`, `"claude sonnet"`), see [AI providers](./docs/aiProviders.md) |
| `ai.key` | `""` | API key of the provider |
| `ai.url` | `""` | Local AI endpoint (Ollama, LM Studio); overrides `model` and `key` |
| `ai.language` | `"English"` | Language of the reports |
| `ai.maxTokens` | `4000` | Maximum tokens per answer |
| `ai.maxReports` | `10` | Maximum AI reports per run |

---

## Environment Configuration

| **Option** | **Default** | **Description** |
| --- | --- | --- |
| `env` | `""` | Environment name; must match a key of `baseURL` |
| `baseURL` | `""` | Base URL for API requests: `"https://api.example.com"` or `{ qa: "...", uat: "..." }` |

1. Configure the environments:

   ```js
   module.exports = {
     baseURL: {
       qa: "https://api-qa.example.com",
       uat: "https://api-uat.example.com",
     },
     env: "qa",
   };
   ```

2. Create `tests/environment_variables/<env>.env.json`, for example `qa.env.json`:

   ```json
   {
     "username": "qa-user",
     "password": "qa-password",
     "api_key": "qa-api-key"
   }
   ```

3. Run on another environment with `artes-mobile --env uat`.

How it works:

- The environment comes from `--env`, then `env`, then the first key of `baseURL`.
- Relative URLs in API steps (`"/users/1"`) are added to the `baseURL` of the environment.
- All values of `<env>.env.json` are loaded as variables before each scenario: `{{username}}`.
- Base URLs must be in `artes.config.js`, not in the env file.
### Your own steps and hooks

```js
// tests/steps/common.steps.js
const { When, context, actions, gestures, app, device, assert, api, element } = require("artes-mobile");

When("User logs in as {string}", async (user) => {
  await actions.type("username_input", user);
  await actions.type("password_input", "secret");
  await actions.tap("login_button");
});

When("User does something Appium specific", async () => {
  // context.driver is the WebdriverIO session (all Appium commands)
  await context.driver.executeScript("mobile: shell", [{ command: "echo", args: ["hi"] }]);
});
```

`tests/steps/hooks.js` can export `BeforeAll`, `Before`, `BeforeStep`, `AfterStep`, `After`, `AfterAll`.

Exported helpers: `actions`, `elements`, `gestures`, `app`, `device`, `assert`, `api`, `element`, `context`,
`saveVar`, `resolveVariable`, `random` (faker), `time` (dayjs), `expect`. See [docs/functionDefinitions.md](./docs/functionDefinitions.md).

---

## Report

`-r` creates `./report` (Allure) with the Artes branding and the test coverage widget (when `testPercentage` is set).
For every failed scenario (all scenarios with `--reportSuccess`) the report contains:

- screenshot, screen recording (mp4), page source (failed only), device logs (`--deviceLogs`)
- the trace with `-rwt` (see below)
- request, response and cURL of API steps, plus saved variables
- device name and OS version as parameters, so a run on several devices can be compared

The Environment widget shows the platform, devices, OS versions, app, Appium version and CI executor
([supported CI systems](./docs/ciExecutors.md)). `--zip` and `--uploadReport` work like in Artes.

The screen recording starts a second before the first step and ends 1.5 s after the last one, so the result of
the last step is in the video too, and it isn't cut after 3 minutes (Appium's default) but runs up to 30 minutes.

### Trace

Like the Playwright trace in Artes, a trace shows what happened in every step of a scenario. For a phone it
contains, step by step:

- the step, its status and how long it took
- a **screenshot of the screen after the step**
- the **Appium commands** the step sent (find element, click, send keys ...), their time and errors
- the **API request and response** of API steps (status, body, cURL)
- the **element tree** of the screen after the step (to find or fix selectors)
- the error of a failed step

```bash
artes-mobile -rwt            # report + the trace of every reported scenario attached (failed, or all with --reportSuccess)
artes-mobile --trace         # keep the trace of every scenario in ./traces
artes-mobile -rwt --trace    # both
```

```js
module.exports = { reportWithTrace: true, trace: false };
```

Each trace is one HTML file: open it from the scenario's attachments in the report, or from `./traces` in any
browser (offline). Tracing takes a screenshot and the element tree after every step, so a run is a little slower;
it is off by default.

Why not `@tracelane/wdio`: it records **web pages** (it injects the rrweb recorder into a browser page). A native
Android / iOS app has no web page, so it records nothing for the app screens. The artes-mobile trace works for
native apps and is attached to Allure like the Artes trace.

### Console output

The console output has the same format as Artes (🧪 Running tests..., the Cucumber progress bar, ✅, 📊 Generating
report..., 📋 Report generated ...), plus the device lines (📱 device, 🚀 emulator, 🔌 Appium). Allure's own messages are hidden, and failed scenarios show the error without
Allure's internal attachment lines. Everything is still in the report.

The run exits with 1 when a scenario fails, or when the success rate is lower than `testPercentage`.

### Integration with Artes Reporting System

| **Option** | **Default** | **Description** |
| --- | --- | --- |
| `uploadReport` | `false` | Upload the report after the run |
| `reporterURL` | `""` | URL of the Artes Reporting System |
| `live`           | `false`                       | Stream test results to the Artes Reporting System while the run is going, then upload the report. Needs `reporterURL`. The console prints the `Live URL` and the `Report URL`. |
| `projectName` | `"Artes Report"` | Project name in the Reporting System |
| `projectType` | `"Artes"` | Project type, e.g. `Android`, `iOS`, `API` |
| `reportName` | `"Artes Report"` | Name of the report |
| `reportPath` | `"./report.zip"` | Report to upload (use `zip: true`) |

```bash
artes-mobile -r --zip --uploadReport --reporterURL "https://ars.example.com/api/report" --projectName "Shop" --projectType "Android"
```

---

## CI

```bash
# Linux runner with KVM, Android emulator without a window
artes-mobile --os android --osVersion 14 --headless --apk app.apk -r --zip
```

In CI there is no terminal to pick a device, so set `--device` when more than one device is connected. On networks
with an HTTP proxy, local Appium traffic always bypasses it.

A device farm needs no emulator, KVM or Mac on the runner, so a normal Linux runner can run Android **and** iOS
tests:

```bash
artes-mobile --farm browserstack --os ios -r --zip      # credentials from masked CI variables
```

See the [CI example](./docs/deviceFarms.md#ci-example).

### iOS real devices

Real iPhones need WebDriverAgent to be signed. Add your team to the config:

```js
ios: { xcodeOrgId: "ABCDE12345", xcodeSigningId: "Apple Development", updatedWDABundleId: "com.yourcompany.wda" }
```

Install `libimobiledevice` (`brew install libimobiledevice`) so phones are found faster.

---

## Good To Use

`artes-mobile -c` creates these files. If you set up the project by hand, save them under `.vscode` so VS Code
autocompletes the predefined and your own steps in feature files:

**extensions.json**

```json
{
  "recommendations": ["CucumberOpen.cucumber-official"]
}
```

**settings.json**

```json
{
  "cucumber.glue": [
    "tests/steps/*.{ts,js}",
    "node_modules/artes-mobile/src/stepDefinitions/*.{ts,js}"
  ],
  "cucumber.features": ["tests/features/**/*.feature"],
  "cucumberautocomplete.syncfeatures": true,
  "cucumberautocomplete.strictGherkinCompletion": true
}
```

More about devices, OS versions and creating emulators: [docs/devices.md](./docs/devices.md).

---

## Troubleshooting

- `npx artes-mobile doctor` checks the setup.
- Logs are kept in `.artes-mobile/` after every run: `appium.log` (Appium server) and `emulator-<name>.log`
  (emulators started by artes-mobile).
- **The emulator window crashes or the emulator never boots.** On some PCs the emulator's window crashes in the
  graphics driver. artes-mobile notices this, stops the emulator and starts it once more without a window and with
  software graphics. Tests, screenshots and screen recordings work the same; you just don't see the window. If that
  also fails, the run stops with the last lines of the emulator log. Start the emulator once from Android Studio
  (Device Manager > Cold Boot Now) to see the problem.
- `unauthorized` in `artes-mobile devices`: accept the USB debugging prompt on the phone.
- An element isn't found: open the page source attachment of the failed scenario to see the real attributes.
