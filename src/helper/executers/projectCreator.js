#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const PROJECT_FOLDER = "artes-mobile";

function createProject(createYes, noDeps) {
  const projectDir = path.join(process.cwd(), PROJECT_FOLDER);
  const srcDir = path.join(projectDir, "tests");

  if (fs.existsSync(projectDir) && fs.readdirSync(projectDir).length > 0) {
    console.error(`"${PROJECT_FOLDER}" already exists and is not empty. Nothing was changed.`);
    process.exit(1);
  }

  [
    projectDir,
    path.join(srcDir, "features"),
    path.join(srcDir, "POMs", "android"),
    path.join(srcDir, "POMs", "ios"),
    path.join(srcDir, "steps"),
    path.join(srcDir, "apps"),
    path.join(srcDir, "environment_variables"),
    path.join(projectDir, ".vscode"),
  ].forEach((dir) => fs.mkdirSync(dir, { recursive: true }));

  console.log("🚀 Initializing project...");

  const packageJson = {
    name: PROJECT_FOLDER,
    version: "1.0.0",
    description: "Mobile and API tests written with artes-mobile",
    scripts: {
      test: "npx artes-mobile",
      testWithReport: "npx artes-mobile -r",
      devices: "npx artes-mobile devices",
      doctor: "npx artes-mobile doctor",
    },
    dependencies: {
      "artes-mobile": process.env.ARTES_MOBILE_SPEC || "latest",
    },
  };

  fs.writeFileSync(
    path.join(projectDir, "package.json"),
    JSON.stringify(packageJson, null, 2),
  );

  if (!noDeps) {
    console.log("📦 Installing artes-mobile (this includes Appium)...");
    execSync("npm install", { cwd: projectDir, stdio: "inherit" });
  }

  const config = `module.exports = {
  // ---------------------------------------------------------------------------
  // Device
  // ---------------------------------------------------------------------------
  os: "android",                               // "android" or "ios". Empty = android. CLI: --os
                                                // Also picks the POM folder: tests/POMs/android or tests/POMs/ios
  // osVersion: "14",                           // "14", "17.4" or "API 34". CLI: --osVersion. Empty = newest
  //
  // The connected phone / emulator / simulator of that OS is found automatically.
  // Nothing connected: an emulator / simulator is started (Android Studio / Xcode do not need to be open).
  // More than one connected: artes-mobile asks which one to use,
  // or you can name it here (name, model, UDID / serial, or a part of it):
  // device: "Pixel_7",
  // device: ["emulator-5554", "R58M123ABC"],   // several devices
  // device: "all",                             // every connected device
  // avd: "Pixel_7_API_34",                     // Android emulator to start when none is running
  // simulator: "iPhone 15",                    // iOS simulator to start when none is running
  // headless: false,                           // start emulators / simulators without a window
  // closeDevices: "started",                   // after the run close: "started" (by this run), "all" or "none"

  // ---------------------------------------------------------------------------
  // App under test
  // ---------------------------------------------------------------------------
  // One setting: an app file to install, or the id of an app that is already installed.
  // Don't know the id? Open the app on the device and run:  npx artes-mobile apps
  //
  // app: "tests/apps/shop.apk",                // Android file (.apk) - installed and started
  // app: "tests/apps/Shop.ipa",                // iOS file (.ipa for iPhones, .app for simulators)
  // app: "com.example.shop",                   // installed app (same id on Android and iOS)
  // app: { android: "tests/apps/shop.apk", ios: "tests/apps/Shop.ipa" },   // different per OS
  //
  // The example project tests the Settings app that every device already has:
  app: { android: "com.android.settings", ios: "com.apple.Preferences" },
  // noReset: false,                            // keep the app data between sessions
  // fullReset: false,                          // reinstall the app before every session
  // orientation: "portrait",                   // "portrait" or "landscape"
  // capabilities: {},                          // extra Appium capabilities for every platform
  // android: {},                               // extra Appium capabilities for Android only
  // ios: {},                                   // extra Appium capabilities for iOS only (xcodeOrgId, xcodeSigningId...)

  // ---------------------------------------------------------------------------
  // Device farm (instead of local phones) - see node_modules/artes-mobile/docs/deviceFarms.md
  // ---------------------------------------------------------------------------
  // Credentials come from environment variables, never put them here:
  //   BROWSERSTACK_USERNAME / BROWSERSTACK_ACCESS_KEY, SAUCE_USERNAME / SAUCE_ACCESS_KEY, LT_USERNAME / LT_ACCESS_KEY
  // farm: {
  //   provider: "browserstack",                // browserstack | saucelabs | lambdatest | custom (own device lab)
  //   devices: [{ name: "Samsung Galaxy S23", osVersion: "13" }],   // one worker per phone
  //   project: "My App",                       // name on the farm dashboard
  //   // url: "http://lab-mac-01:4723",        // custom: the Appium server of your lab
  //   // region: "eu-central-1",              // saucelabs: us-west-1 | eu-central-1 | us-east-4
  //   // tunnel: false, tunnelName: "",       // farm tunnel for internal test servers
  // },

  // ---------------------------------------------------------------------------
  // Appium
  // ---------------------------------------------------------------------------
  // appium: {
  //   url: "http://127.0.0.1:4723",             // server is started automatically when it runs on this machine
  //   autoStart: true,
  //   args: [],                                 // extra "appium server" arguments
  // },
  // reuseSession: true,                         // one Appium session for all scenarios (false = new session per scenario)
  // appReset: "clear",                         // between scenarios: "clear" (app data cleared), "restart" or "none"
  // elementTimeout: 15,                         // seconds to wait for an element
  // sessionTimeout: 180,                        // seconds to wait for Appium to create a session

  // ---------------------------------------------------------------------------
  // API testing
  // ---------------------------------------------------------------------------
  baseURL: "https://jsonplaceholder.typicode.com", // string or { qa: "...", uat: "..." }
  // env: "",                      // string - Environment name for tests (picks the baseURL and tests/environment_variables/<env>.env.json)
  // variables: {},                // object - Variables for tests

  // ---------------------------------------------------------------------------
  // Execution
  // ---------------------------------------------------------------------------
  // testPercentage: 0,            // number - Minimum success rate percentage (Default: 0, any failure fails the run)
  // features: "",                 // string - Paths to feature files
  // steps: "",                    // string - Step definitions files
  // pomPath: "",                  // string - Path to POM files
  // timeout: 60,                  // number - Step timeout in seconds
  // slowMo: 0,                    // number - Slow down test execution (seconds between steps)
  // parallel: 1,                  // number - Number of parallel workers (one device per worker)
  // retry: 0,                     // number - Retry attempts for failing tests
  // tags: "",                     // string - Tag expression to filter scenarios
  // dryRun: false,                // boolean - Prepare test run without execution
  // failFast: false,              // boolean - Stop on first test failure

  // ---------------------------------------------------------------------------
  // Reporting
  // ---------------------------------------------------------------------------
  // report: true,                 // boolean - Generate report
  // reportSuccess: false,         // boolean - Add screenshots and video records to report also for success test cases
  // recordVideo: true,            // boolean - Record the screen (only when the report is enabled)
  // deviceLogs: false,            // boolean - Attach logcat / syslog to the report
  // trace: false,                 // boolean - Keep the trace of every scenario in ./traces
  // reportWithTrace: false,       // boolean - Attach the trace (steps, screenshots, Appium commands) to the report
  // singleFileReport: false,      // boolean - Generate single file Allure report
  // zip: false,                   // boolean - Generate zip of report
  // logo: "",                     // string - Custom logo (path, relative path or image URL)
  // brandName: "",                // string - Brand name displayed next to the logo
  // reportName: "Artes Report",  // string - Report name displayed on the summary widget
  // uploadReport: false,          // boolean - Upload report to Artes Reporting System
  // reporterURL: "",              // string  - URL of the Artes Reporting System
  // live: false,                  // boolean - Stream results to the reporting system while tests run (needs reporterURL)
  // projectName: "Artes Report",  // string  - Name of the project in the Artes Reporting System
  // projectType: "Android",       // string  - Type/category of the project (e.g., Android, iOS, API)
  // reportPath: "./report.zip",   // string  - Path to the report zip file to be uploaded
  // ai: {
  //   ai: false,                  // boolean - Enable AI-generated bug reports and test summaries
  //   url: "",                    // string  - Local AI endpoint URL (e.g., Ollama, LM Studio)
  //   model: "gemini 2.5 flash",  // string  - AI model to use
  //   key: "",                    // string  - API key for the selected AI provider
  //   language: "English",        // string  - Language for generated reports
  //   maxTokens: 4000,
  //   maxReports: 10,
  // },
};
`;

  // One feature file, two scenarios. Both mix API steps and phone steps:
  // the API gives the data the app uses, and the API checks what the app did.
  // The app is the Settings app that every Android phone / iOS simulator already has.
  const featureContent = `Feature: Settings search with data from the API

        Scenario: Search the settings for a user name that comes from the API
             When User sends GET request to "/users/1" and saves "username" variables
             Then User expects that response should have 200 status code
            Given User launches the app
              And User taps "search_button"
             When User types "{{username}}" in "search_input"
             Then User expects "search_input" should have "{{username}}" text
             When User sends DELETE request to "/posts/1"
             Then User expects that response should have 200 status code

        Scenario: Search the settings and send what was searched to the API
            Given User launches the app
             Then User expects "network_menu" should be visible
             When User taps "search_button"
              And User types "Wi-Fi" in "search_input"
             Then User expects "search_input" should have "Wi-Fi" text
             When User sends POST request to "/posts" with payload and saves "id" variables
                  """
                  {
                    "headers": { "Content-Type": "application/json" },
                    "body": { "title": "Settings search", "body": "Wi-Fi", "userId": 1 }
                  }
                  """
             Then User expects that response should have 201 status code
              And User expects that response has "body" field with "ALMA" value
`;

  // POMs/android/*.json is used when os = android, POMs/ios/*.json when os = ios.
  // Files directly in POMs/ are shared by both.
  const androidPom = JSON.stringify(
    {
      network_menu: "text=Network & internet",
      search_button: {
        selector: ["accessibility=Search settings", "id=com.android.settings:id/search_action_bar"],
        waitTime: 10,
      },
      search_input: "class=android.widget.EditText",
    },
    null,
    2,
  );

  const iosPom = JSON.stringify(
    {
      network_menu: "accessibility=Wi-Fi",
      search_button: {
        selector: "predicate=type == 'XCUIElementTypeSearchField'",
        waitTime: 10,
      },
      search_input: "class=XCUIElementTypeSearchField",
    },
    null,
    2,
  );

  const stepsContent = `const { When, Then, context, assert, actions } = require("artes-mobile");

// Example of your own step. "context.driver" is the Appium (WebdriverIO) session.
When("User prints the current screen size", async () => {
  const size = await context.driver.getWindowRect();
  console.log(\`Screen: \${size.width} x \${size.height}\`);
});
`;

  const hooksContent = `module.exports = {
  BeforeAll() {
    // hook for before all tests
  },

  Before() {
    // hook for before each test
  },

  BeforeStep() {
    // hook for before each step
  },

  AfterStep() {
    // hook for after each step
  },

  After() {
    // hook for after each test
  },

  AfterAll() {
    // hook for after all tests
  },
};
`;

  const envContent = JSON.stringify({ API_BASE_URL: "https://jsonplaceholder.typicode.com" }, null, 2);

  const vsCodeExtension = JSON.stringify({
    recommendations: ["CucumberOpen.cucumber-official"],
  });

  const vsCodeSettings = JSON.stringify({
    "cucumber.glue": [
      "tests/steps/*.{ts,js}",
      "node_modules/artes-mobile/src/stepDefinitions/*.{ts,js}",
    ],
    "cucumber.features": ["tests/features/**/*.feature"],
    "cucumberautocomplete.syncfeatures": true,
    "cucumberautocomplete.strictGherkinCompletion": true,
  });

  const gitignore = `node_modules
.artes-mobile
allure-result
report
report.zip
@rerun.txt
visualComparison
.DS_Store
`;

  console.log("📂 Creating project files...");

  fs.writeFileSync(path.join(projectDir, "artes.config.js"), config, "utf-8");
  fs.writeFileSync(path.join(projectDir, ".gitignore"), gitignore);
  fs.writeFileSync(path.join(srcDir, "features", "example.feature"), featureContent);
  fs.writeFileSync(path.join(srcDir, "POMs", "android", "settings.pom.json"), androidPom);
  fs.writeFileSync(path.join(srcDir, "POMs", "ios", "settings.pom.json"), iosPom);
  fs.writeFileSync(path.join(srcDir, "steps", "common.steps.js"), stepsContent);
  fs.writeFileSync(path.join(srcDir, "steps", "hooks.js"), hooksContent);
  fs.writeFileSync(path.join(srcDir, "apps", ".gitkeep"), "");
  fs.writeFileSync(path.join(srcDir, "environment_variables", "example.env.json"), envContent);

  fs.writeFileSync(path.join(projectDir, ".vscode", "settings.json"), vsCodeSettings);
  fs.writeFileSync(path.join(projectDir, ".vscode", "extensions.json"), vsCodeExtension);

  console.log(`✨ Project created successfully in ${projectDir}!`);
  console.log("\nNext steps:");
  console.log(`  cd ${PROJECT_FOLDER}`);
  console.log("  npx artes-mobile doctor     check the tools");
  console.log("  npx artes-mobile devices    see your devices");
  console.log("  npx artes-mobile -r         run the tests and create the report");
  console.log("Happy Testing 🎉");
}

module.exports = {
  createProject,
};
