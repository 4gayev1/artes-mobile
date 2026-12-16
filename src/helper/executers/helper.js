function showHelp() {
  console.log(`
      Artes Mobile CLI

        Usage:
            npx artes-mobile [options]

        Options:
            -h, --help      Show this help message
            -v, --version   Show current version of artes-mobile
            -c, --create    Create example artes-mobile project
            -y, --yes       Skip confirmation prompt when creating a project
            --noDeps        Create project without installing dependencies

        Commands:
            artes-mobile devices      List connected devices, emulators and simulators
            artes-mobile devices --profiles   Every device that can be used with --device (created on first use)
            artes-mobile doctor       Check that Android / iOS / Appium tooling is ready
            artes-mobile apps         Show the app open on the device (and the installed apps) for the "app" setting

        For more options, use:
            artes-mobile report --help       Reporting & branding options
            artes-mobile mobile --help       Device, app & Appium options
            artes-mobile execution --help    Execution control options
            artes-mobile ai --help           AI bug reporter options
    `);
}

function showReportingHelp() {
  console.log(`
      Artes Mobile CLI - Reporting & Branding

        Usage:
            npx artes-mobile [options]

        Options:
            -r, --report              Run tests and generate Allure report
                Usage: artes-mobile -r or artes-mobile --report

            --reportSuccess           Generate screenshot and video with successful tests too
                Usage: artes-mobile -r --reportSuccess

            --noVideo                 Do not record the screen (screenshots are still taken)
                Usage: artes-mobile -r --noVideo

            --deviceLogs              Attach logcat (Android) / syslog (iOS) to the report
                Usage: artes-mobile -r --deviceLogs

            -rwt, --reportWithTrace   Attach the trace of every reported scenario to the report
                                      (steps, screenshots, Appium commands, API calls, element tree)
                Usage: artes-mobile -rwt

            --trace                   Keep the trace of every scenario in ./traces (one HTML file each)
                Usage: artes-mobile --trace
                Usage: artes-mobile -r --deviceLogs

            --singleFileReport        Generate single file Allure report
                Usage: artes-mobile -r --singleFileReport

            --zip                     Zip the report folder after generation
                Usage: artes-mobile -r --zip

            --logo                    Set a custom logo in the report sidebar
                Usage: artes-mobile --logo logo.png

            --brandName               Set the brand name displayed next to the logo
                Usage: artes-mobile --brandName 'My Company'

            --reportName              Report name on the summary widget
                Usage: artes-mobile --reportName 'Shop App - Android'

            --uploadReport            Upload the generated report to Artes Reporting System
                Usage: artes-mobile --uploadReport --reporterURL "https://example.com/upload"

            --reporterURL             URL of the Artes Reporting System
                Usage: artes-mobile --uploadReport --reporterURL "https://example.com/upload"

            --live                    Stream test results to the Artes Reporting System while the run is going,
                                      then upload the report (no --zip or --uploadReport needed)
                Usage: artes-mobile --live --reporterURL "https://example.com/api/report"
  
            --projectName             Project name in the Artes Reporting System (default: "Artes Report")
                Usage: artes-mobile --uploadReport --reporterURL "https://example.com/upload" --projectName "My Project"

            --projectType             Project type for reporting, e.g., Android, iOS, API (default: "Artes")
                Usage: artes-mobile --uploadReport --reporterURL "https://example.com/upload" --projectType "Android"

            --reportPath              Path to the report zip or html file to upload (default: ./report.zip)
                Usage: artes-mobile --uploadReport --reporterURL "https://example.com/upload" --reportPath "./my_report.zip"
    `);
}

function showMobileHelp() {
  console.log(`
      Artes Mobile CLI - Device, App & Appium

        Usage:
            npx artes-mobile [options]

        Devices:
            When --device is not given, artes-mobile uses the connected device of the chosen OS.
            More than one: you choose from a list (or pass --device / set "device" in artes.config.js).
            None: an emulator (Android) or simulator (iOS) is started automatically,
                  Android Studio / Xcode do not need to be open.

            --os, --platform  android or ios. Scenarios with only API steps never need a device.
                              Default: android. Also picks the POM folder tests/POMs/android or tests/POMs/ios.
                Usage: artes-mobile --os android

            --osVersion   OS version of the device: "14", "17.4" or "API 34". Without it any connected
                          device is used, or the newest emulator / simulator is started.
                Usage: artes-mobile --os ios --osVersion 17.4
                Usage: artes-mobile --os android --osVersion 14

            --device      Device to use: name, model, UDID / serial, a part of them, a comma separated list, or "all".
                          A name of a stopped emulator / simulator starts it.
                Usage: artes-mobile --device "Pixel_7"
                Usage: artes-mobile --device emulator-5554,R58M123ABC
                Usage: artes-mobile --device all

            --avd         Android emulator (AVD name) to start when it is not running
                Usage: artes-mobile --avd Pixel_7_API_34

            --simulator   iOS simulator (name or UDID) to start when it is not running
                Usage: artes-mobile --simulator "iPhone 15"

            --headless    Start emulators / simulators without a window
                Usage: artes-mobile --avd Pixel_7_API_34 --headless

        App:
            --app          App file to install (.apk / .ipa / .app / URL) or the id of an installed app.
                           Find the id: open the app on the device and run "artes-mobile apps".
                Usage: artes-mobile --app tests/apps/shop.apk
                Usage: artes-mobile --app com.example.shop

            --apk          Android app file or id (use with --ipa to test both platforms in one run)
            --ipa          iOS app file or id (.ipa for devices, .app for simulators)
                Usage: artes-mobile --device all --apk tests/apps/shop.apk --ipa tests/apps/Shop.app

            --noReset      Do not reset the app state between sessions
            --fullReset    Uninstall and reinstall the app before the session
            --orientation  portrait or landscape at the start of the session
            --capabilities Extra Appium capabilities as JSON
                Usage: artes-mobile --capabilities '{"appium:language":"az"}'

        Device farm (BrowserStack, Sauce Labs, LambdaTest, own device lab):
            --farm         browserstack, saucelabs, lambdatest or custom (own device lab). See docs/deviceFarms.md
                Usage: artes-mobile --farm browserstack --farmDevice "Samsung Galaxy S23:13" --app tests/apps/shop.apk

            --farmDevice   Farm phone(s) "name:osVersion", comma separated. One worker per phone
                Usage: artes-mobile --farm saucelabs --farmDevice "Google Pixel 8:14,Samsung Galaxy S23:13"

            --farmUrl      Appium server of your own device lab (--farm custom)
            --farmRegion   Sauce Labs region: us-west-1 (default), eu-central-1, us-east-4
            --farmUser, --farmKey   Credentials (better: BROWSERSTACK_USERNAME / SAUCE_USERNAME / LT_USERNAME
                           and the matching *_ACCESS_KEY environment variables)
            --build        Build name on the farm dashboard (default: CI build number or the date)
            --tunnel       Use the farm tunnel (BrowserStack Local / Sauce Connect / LambdaTest Tunnel) you started
            --tunnelName   Name / identifier of that tunnel

        Appium:
            --appiumURL        Use this Appium server (default: http://127.0.0.1:4723, started automatically when local)
                Usage: artes-mobile --appiumURL http://192.168.1.10:4723

            --newSession       A new Appium session for every scenario (slower). Default: one session per
                               worker, the app is reset between scenarios
            --appReset         Between scenarios: clear (default, app data cleared = fresh state),
                               restart (only restart the app) or none
                Usage: artes-mobile --appReset restart
            --keepDevices      Keep the emulators / simulators open after the run
            --closeDevices     Which emulators / simulators to close after the run: started (default), all, none
            --elementTimeout   Seconds to wait for an element before failing (default: 15)
            --sessionTimeout   Seconds to wait for Appium to start a session (default: 180)
    `);
}

function showExecutionHelp() {
  console.log(`
      Artes Mobile CLI - Execution

        Usage:
            npx artes-mobile [options]

        Options:
            --baseURL       Set base URL for the API tests
                Usage: artes-mobile --baseURL "https://example.com"

            --env           Set environment for the test run
                Usage: artes-mobile --env "dev"

            --features      Specify feature file paths to run (comma-separated)
                Usage: artes-mobile --features "tests/features/Login, tests/features/Cart.feature"

            --stepDef       Specify step definition file paths to use (comma-separated)
                Usage: artes-mobile --stepDef "tests/steps/login.js, tests/steps/home.js"

            --tags          Run tests with specified Cucumber tags
                Usage: artes-mobile --tags "@smoke and not @wip"

            --parallel      Run tests in parallel, one phone per worker. Without --device the phones are
                            picked automatically (real phones first, then emulators are started).
                Usage: artes-mobile --parallel 2

            --retry         Retry failed tests
                Usage: artes-mobile --retry 2

            --rerun         Rerun only failed tests from previous run
                Usage: artes-mobile --rerun @rerun.txt

            --dryRun        Perform a dry run without executing tests
                Usage: artes-mobile --dryRun

            --percentage    Set minimum success percentage to pass test run
                Usage: artes-mobile --percentage 85

            --timeout       Set timeout for each test step (default: 60 seconds)
                Usage: artes-mobile --timeout 90

            --slowMo        Slow down execution for clear view (default: 0)
                Usage: artes-mobile --slowMo 1

            --saveVar       Set variables from CLI
                Usage: artes-mobile --saveVar '{"armud":20,"banana":200}'
    `);
}

function showAIHelp() {
  console.log(`
      Artes Mobile CLI - AI Bug Reporter

        Usage:
            npx artes-mobile [options]

        Options:
            --ai            Enable AI-generated bug reports and test summaries
                Usage: artes-mobile --ai

            --aiModel       AI model to use for report generation.
                            (For supported AI models: docs/aiProviders.md)
                Usage: artes-mobile --ai --aiModel "gemini 2.5 flash"

            --aiKey         API key for the selected AI provider
                Usage: artes-mobile --ai --aiKey "your-api-key"

            --aiURL         Local AI endpoint URL (e.g., Ollama, LM Studio). Overrides --aiModel and --aiKey when set
                Usage: artes-mobile --ai --aiURL "http://localhost:11434/api/chat"

            --aiLanguage    Language for AI-generated reports (default: "English")
                Usage: artes-mobile --ai --aiLanguage "Azerbaijani"

            --maxTokens     Maximum tokens for AI-generated reports (default: 4000)
                Usage: artes-mobile --ai --maxTokens 8000

            --maxReports    Maximum number of AI reports to generate per test run (default: 10)
                Usage: artes-mobile --ai --maxReports 5
    `);
}

module.exports = {
  showHelp,
  showReportingHelp,
  showMobileHelp,
  showExecutionHelp,
  showAIHelp,
};
