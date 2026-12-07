# Devices, OS versions and emulators

## See what is available

```bash
artes-mobile devices
```

```
Connected devices and running emulators / simulators:
  1) Pixel_7_API_34  (Android 14, emulator, emulator-5554)
  2) Samsung SM-S911B  (Android 13, real device, R58M123ABC)

Android emulators that can be started (use --device <name> or --avd <name>):
  - Pixel_6_API_33
```

On a Mac, iOS simulators that can be started are listed too. `artes-mobile doctor` checks that the tools are installed.

## How a device is chosen

| You give | What happens |
| --- | --- |
| nothing, one device connected | that device is used (`os` is `android` when empty) |
| nothing, several connected | you choose from a list (number, `1,2` or `all`); in CI the run stops and lists them |
| nothing, none connected | the newest Android emulator is started (or iOS simulator with `os: "ios"`) |
| `--os android` | only Android devices are considered; if none, an Android emulator is started |
| `--os ios --osVersion 17.4` | only iOS 17.4; if none, an iOS 17.4 simulator is started |
| `--device "Pixel"` | the device whose name / model / id contains "Pixel"; a stopped emulator with this name is started |
| `--device emulator-5554,R58M123ABC` | these devices, one Cucumber worker each |
| `--device all` | every connected device of the chosen OS, one worker each |
| `--avd Pixel_7_API_34` / `--simulator "iPhone 15"` | this emulator / simulator, started if needed |

The same values can be set in `artes.config.js`: `os`, `osVersion`, `device`, `avd`, `simulator`.

Android Studio and Xcode don't need to be open. Emulators are started with the `emulator` tool of the Android
SDK, simulators with `xcrun simctl`. `--headless` starts them without a window (for CI).

If an emulator's window crashes while starting (a graphics driver problem on some PCs), artes-mobile stops it and
starts it once more without a window and with software graphics. The emulator output is saved in
`.artes-mobile/emulator-<name>.log`.

## OS version format

Every run is for one OS. `os` empty means `android`; the OS also picks the `tests/POMs/android` or
`tests/POMs/ios` folder.

| Value | Matches |
| --- | --- |
| `"14"` | Android 14, 14.x |
| `"API 34"`, `"api34"` | Android API level 34 |
| `"17"` | iOS 17, 17.x |
| `"17.4"` | iOS 17.4, 17.4.x |

Without `osVersion` any connected device is used, or the emulator / simulator with the newest OS is started
(iPhones before iPads).

## Android API levels

| Android | API |  | Android | API |
| --- | --- | --- | --- | --- |
| 8.0 | 26 |  | 12 | 31 |
| 8.1 | 27 |  | 12L | 32 |
| 9 | 28 |  | 13 | 33 |
| 10 | 29 |  | 14 | 34 |
| 11 | 30 |  | 15 | 35 |
|  |  |  | 16 | 36 |

## Creating an emulator for a version

When there is no emulator for the version you ask for, the run stops and shows what exists. Create one in Android
Studio (Device Manager > Create Device), or from the command line (`cmdline-tools` of the Android SDK):

```bash
sdkmanager "system-images;android-34;google_apis;x86_64"
avdmanager create avd -n Pixel_7_API_34 -k "system-images;android-34;google_apis;x86_64" -d pixel_7
```

Use `arm64-v8a` instead of `x86_64` on Apple Silicon Macs.

## Creating an iOS simulator for a version

Install the iOS runtime in Xcode > Settings > Platforms. Xcode creates the default simulators for it. To add one:

```bash
xcrun simctl list runtimes
xcrun simctl create "iPhone 15" "iPhone 15" com.apple.CoreSimulator.SimRuntime.iOS-17-4
```

## Real devices

- **Android:** enable Developer options and USB debugging, connect the phone and accept the prompt.
  `unauthorized` in `artes-mobile devices` means the prompt wasn't accepted yet.
- **iOS:** trust the computer on the phone, enable Developer Mode (iOS 16+), and add signing settings for
  WebDriverAgent:

  ```js
  ios: {
    xcodeOrgId: "ABCDE12345",
    xcodeSigningId: "Apple Development",
    updatedWDABundleId: "com.yourcompany.wda",
  }
  ```

## Parallel runs on several devices

With `--parallel N` and no `--device`, N phones of the chosen OS are picked without asking: real phones first, then
emulators. If fewer are connected, emulators / simulators that aren't running yet are started. If there still
aren't N, the run warns and uses the phones it has.

| You give | Phones used |
| --- | --- |
| `--parallel 2`, 3 phones connected | 2 phones, real ones first |
| `--parallel 4`, 3 connected, 1 more emulator created | the 3 phones + the emulator is started |
| `--parallel 3 --osVersion 14` | 3 phones / emulators with Android 14 |
| `--device all` | every connected phone of the chosen OS |

Each Cucumber worker gets its own phone and its own Appium ports (`systemPort` 8200+, `wdaLocalPort` 8100+).
The report shows the phone of each scenario as a parameter.

## Headless

`--headless` (or `headless: true`) starts emulators / simulators without a window, which is the normal way on a
server. Real phones always run on their own screen.