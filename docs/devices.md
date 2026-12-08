# Devices, OS versions and emulators

## Contents

- [See what is available](#see-what-is-available)
- [How a device is chosen](#how-a-device-is-chosen)
- [All devices you can use](#all-devices-you-can-use)
  - [Android emulators](#android-emulators)
  - [iOS simulators](#ios-simulators)
- [Usage examples (CLI and config)](#usage-examples-cli-and-config)
- [OS version format](#os-version-format)
- [Android versions (system images)](#android-versions-system-images)
- [Real devices](#real-devices)
- [Running scenarios one after another](#running-scenarios-one-after-another)
- [Parallel runs on several devices](#parallel-runs-on-several-devices)
- [Headless](#headless)
- [First run on a new machine](#first-run-on-a-new-machine)

---

## See what is available

```bash
artes-mobile devices              # connected phones, running emulators, emulators that can be started
artes-mobile devices --profiles   # every device in the lists below + the installed Android versions
artes-mobile apps                 # the app open on each device (its id for the "app" setting)
artes-mobile doctor               # are Android SDK, Appium, Java, Xcode ready?
```

```
📱 Connected devices and running emulators / simulators:
  1) Pixel_8_API_37  (Android 17, emulator, emulator-5554)
  2) Samsung SM-S911B  (Android 13, real device, R58M123ABC)

Android emulators that can be started (use --device <name> or --avd <name>):
  - Medium_Phone_API_37.0
```

---

## How a device is chosen

| You give | What happens |
| --- | --- |
| nothing, one device connected | that device is used (`os` is `android` when empty) |
| nothing, several connected | you choose from a list (number, `1,2` or `all`); in CI the run stops and lists them |
| nothing, none connected | the newest emulator is started; if there is no emulator at all, a "Medium Phone" emulator is created |
| `--os android` | only Android devices are considered; if none, an Android emulator is started |
| `--os ios --osVersion 17.4` | only iOS 17.4; if none, an iOS 17.4 simulator is started |
| `--device "Pixel 8"` | a connected / running Pixel 8; else the Pixel 8 emulator is started, and **created** if it doesn't exist |
| `--device "Pixel"` | the device whose name / model / id contains "Pixel"; a stopped emulator with this name is started |
| `--device emulator-5554,R58M123ABC` | these devices, one Cucumber worker each |
| `--device all` | every connected device of the chosen OS, one worker each |
| `--avd Pixel_7_API_34` / `--simulator "iPhone 15"` | this emulator / simulator, started if needed |

Android Studio and Xcode don't need to be open. Emulators are started with the `emulator` tool of the Android
SDK, simulators with `xcrun simctl`.

If an emulator's window crashes while starting (a graphics driver problem on some PCs), artes-mobile stops it and
starts it once more without a window and with software graphics. The emulator output is saved in
`.artes-mobile/emulator-<name>.log`.

---

## All devices you can use

Any device below can be given to `--device` / `device:`. If no emulator / simulator of it exists yet,
**artes-mobile creates it** (Android: from an installed system image, no Android Studio and no command-line tools
needed; iOS: with `xcrun simctl create`). The name is not case sensitive and spaces / underscores don't matter:
`"Pixel 8"`, `"pixel_8"` and `"PIXEL 8"` are the same.

The emulator gets the screen size and density of the real phone. Its name is `<Device>_API_<level>`, for example
`Pixel_8_API_37`; you see it in Android Studio's Device Manager too and can start it from there.

### Android emulators

**Phones**

| Device | `--device` | Screen | Density |
| --- | --- | --- | --- |
| Small Phone | `"Small Phone"` or `small_phone` | 720 × 1280 | 320 dpi |
| Medium Phone | `"Medium Phone"` or `medium_phone` | 1080 × 2400 | 420 dpi |
| Pixel 9 Pro XL | `"Pixel 9 Pro XL"` or `pixel_9_pro_xl` | 1344 × 2992 | 480 dpi |
| Pixel 9 Pro | `"Pixel 9 Pro"` or `pixel_9_pro` | 1280 × 2856 | 480 dpi |
| Pixel 9 | `"Pixel 9"` or `pixel_9` | 1080 × 2424 | 420 dpi |
| Pixel 8 Pro | `"Pixel 8 Pro"` or `pixel_8_pro` | 1344 × 2992 | 480 dpi |
| Pixel 8 | `"Pixel 8"` or `pixel_8` | 1080 × 2400 | 420 dpi |
| Pixel 8a | `"Pixel 8a"` or `pixel_8a` | 1080 × 2400 | 420 dpi |
| Pixel 7 Pro | `"Pixel 7 Pro"` or `pixel_7_pro` | 1440 × 3120 | 560 dpi |
| Pixel 7 | `"Pixel 7"` or `pixel_7` | 1080 × 2400 | 420 dpi |
| Pixel 7a | `"Pixel 7a"` or `pixel_7a` | 1080 × 2400 | 420 dpi |
| Pixel 6 Pro | `"Pixel 6 Pro"` or `pixel_6_pro` | 1440 × 3120 | 560 dpi |
| Pixel 6 | `"Pixel 6"` or `pixel_6` | 1080 × 2400 | 420 dpi |
| Pixel 6a | `"Pixel 6a"` or `pixel_6a` | 1080 × 2400 | 420 dpi |
| Pixel 5 | `"Pixel 5"` or `pixel_5` | 1080 × 2340 | 440 dpi |
| Pixel 4 XL | `"Pixel 4 XL"` or `pixel_4_xl` | 1440 × 3040 | 560 dpi |
| Pixel 4 | `"Pixel 4"` or `pixel_4` | 1080 × 2280 | 440 dpi |
| Pixel 4a | `"Pixel 4a"` or `pixel_4a` | 1080 × 2340 | 440 dpi |
| Pixel 3a XL | `"Pixel 3a XL"` or `pixel_3a_xl` | 1080 × 2160 | 400 dpi |
| Pixel 3a | `"Pixel 3a"` or `pixel_3a` | 1080 × 2220 | 440 dpi |
| Pixel 3 XL | `"Pixel 3 XL"` or `pixel_3_xl` | 1440 × 2960 | 560 dpi |
| Pixel 3 | `"Pixel 3"` or `pixel_3` | 1080 × 2160 | 440 dpi |
| Pixel 2 XL | `"Pixel 2 XL"` or `pixel_2_xl` | 1440 × 2880 | 560 dpi |
| Pixel 2 | `"Pixel 2"` or `pixel_2` | 1080 × 1920 | 420 dpi |
| Pixel XL | `"Pixel XL"` or `pixel_xl` | 1440 × 2560 | 560 dpi |
| Pixel | `"Pixel"` or `pixel` | 1080 × 1920 | 420 dpi |
| Nexus 6P | `"Nexus 6P"` or `nexus_6p` | 1440 × 2560 | 560 dpi |
| Nexus 6 | `"Nexus 6"` or `nexus_6` | 1440 × 2560 | 560 dpi |
| Nexus 5X | `"Nexus 5X"` or `nexus_5x` | 1080 × 1920 | 420 dpi |
| Nexus 5 | `"Nexus 5"` or `nexus_5` | 1080 × 1920 | 480 dpi |

**Foldables**

| Device | `--device` | Screen | Density |
| --- | --- | --- | --- |
| Pixel 9 Pro Fold | `"Pixel 9 Pro Fold"` or `pixel_9_pro_fold` | 2076 × 2152 | 390 dpi |
| Pixel Fold | `"Pixel Fold"` or `pixel_fold` | 2208 × 1840 | 420 dpi |

**Tablets**

| Device | `--device` | Screen | Density |
| --- | --- | --- | --- |
| Medium Tablet | `"Medium Tablet"` or `medium_tablet` | 2560 × 1600 | 320 dpi |
| Pixel Tablet | `"Pixel Tablet"` or `pixel_tablet` | 2560 × 1600 | 320 dpi |
| Pixel C | `"Pixel C"` or `pixel_c` | 2560 × 1800 | 320 dpi |
| Nexus 9 | `"Nexus 9"` or `nexus_9` | 2048 × 1536 | 320 dpi |
| Nexus 7 (2013) | `"Nexus 7 (2013)"` or `nexus_7_2013` | 1200 × 1920 | 320 dpi |
| Nexus 10 | `"Nexus 10"` or `nexus_10` | 2560 × 1600 | 320 dpi |

Samsung, Xiaomi and other brands have no emulator images; test them on real phones or on a
[device farm](./deviceFarms.md). A Pixel / Medium Phone emulator with the same Android version is the usual
stand-in.

### iOS simulators

These are the simulators of Xcode 15 / 16. Older and newer Xcode versions have a different list:
`artes-mobile devices --profiles` on your Mac prints the exact one. iOS simulators only run on macOS.

**iPhones**

| Device | `--device` |
| --- | --- |
| iPhone 16 Pro Max | `"iPhone 16 Pro Max"` |
| iPhone 16 Pro | `"iPhone 16 Pro"` |
| iPhone 16 Plus | `"iPhone 16 Plus"` |
| iPhone 16 | `"iPhone 16"` |
| iPhone 16e | `"iPhone 16e"` |
| iPhone 15 Pro Max | `"iPhone 15 Pro Max"` |
| iPhone 15 Pro | `"iPhone 15 Pro"` |
| iPhone 15 Plus | `"iPhone 15 Plus"` |
| iPhone 15 | `"iPhone 15"` |
| iPhone 14 Pro Max | `"iPhone 14 Pro Max"` |
| iPhone 14 Pro | `"iPhone 14 Pro"` |
| iPhone 14 Plus | `"iPhone 14 Plus"` |
| iPhone 14 | `"iPhone 14"` |
| iPhone 13 Pro Max | `"iPhone 13 Pro Max"` |
| iPhone 13 Pro | `"iPhone 13 Pro"` |
| iPhone 13 | `"iPhone 13"` |
| iPhone 13 mini | `"iPhone 13 mini"` |
| iPhone 12 Pro Max | `"iPhone 12 Pro Max"` |
| iPhone 12 Pro | `"iPhone 12 Pro"` |
| iPhone 12 | `"iPhone 12"` |
| iPhone 12 mini | `"iPhone 12 mini"` |
| iPhone 11 Pro Max | `"iPhone 11 Pro Max"` |
| iPhone 11 Pro | `"iPhone 11 Pro"` |
| iPhone 11 | `"iPhone 11"` |
| iPhone SE (3rd generation) | `"iPhone SE (3rd generation)"` |
| iPhone SE (2nd generation) | `"iPhone SE (2nd generation)"` |

**iPads**

| Device | `--device` |
| --- | --- |
| iPad Pro 13-inch (M4) | `"iPad Pro 13-inch (M4)"` |
| iPad Pro 11-inch (M4) | `"iPad Pro 11-inch (M4)"` |
| iPad Air 13-inch (M2) | `"iPad Air 13-inch (M2)"` |
| iPad Air 11-inch (M2) | `"iPad Air 11-inch (M2)"` |
| iPad (10th generation) | `"iPad (10th generation)"` |
| iPad mini (A17 Pro) | `"iPad mini (A17 Pro)"` |
| iPad mini (6th generation) | `"iPad mini (6th generation)"` |

---

## Usage examples (CLI and config)

| What you want | CLI | `artes.config.js` |
| --- | --- | --- |
| A Pixel 8 emulator (created if missing) | `artes-mobile --device "Pixel 8"` | `device: "Pixel 8"` |
| Pixel 8 with Android 14 | `artes-mobile --device "Pixel 8" --osVersion 14` | `device: "Pixel 8", osVersion: "14"` |
| Any phone with Android 15 | `artes-mobile --osVersion 15` | `osVersion: "15"` |
| A tablet | `artes-mobile --device "Pixel Tablet"` | `device: "Pixel Tablet"` |
| Three different phones at the same time | `artes-mobile --device "Pixel 8,Pixel 9 Pro,Small Phone"` | `device: ["Pixel 8", "Pixel 9 Pro", "Small Phone"]` |
| A real phone by its serial | `artes-mobile --device R58M123ABC` | `device: "R58M123ABC"` |
| Every connected phone | `artes-mobile --device all` | `device: "all"` |
| 3 phones, picked automatically | `artes-mobile --parallel 3` | `parallel: 3` |
| An existing emulator by its AVD name | `artes-mobile --avd Medium_Phone_API_37.0` | `avd: "Medium_Phone_API_37.0"` |
| iPhone 16 Pro simulator | `artes-mobile --os ios --device "iPhone 16 Pro"` | `os: "ios", device: "iPhone 16 Pro"` |
| iPhone 15 with iOS 17.5 | `artes-mobile --os ios --device "iPhone 15" --osVersion 17.5` | `os: "ios", device: "iPhone 15", osVersion: "17.5"` |
| An iPad | `artes-mobile --os ios --device "iPad Air 11-inch (M2)"` | `os: "ios", device: "iPad Air 11-inch (M2)"` |
| Without an emulator window (CI) | `artes-mobile --device "Pixel 8" --headless` | `device: "Pixel 8", headless: true` |

A full `artes.config.js` example:

```js
module.exports = {
  os: "android",                 // "android" or "ios"
  device: "Pixel 8",             // any device from the lists above, a connected phone, or "all"
  osVersion: "14",               // optional: Android 14 / "API 34" / iOS "17.5"
  headless: false,               // true: no emulator window
  app: "tests/apps/shop.apk",
};
```

---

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

---

## Android versions (system images)

An emulator runs an Android **system image**. artes-mobile uses the installed ones (`artes-mobile devices
--profiles` lists them) and picks, in this order: the asked `osVersion` (newest when empty), the CPU type of your
computer (`x86_64`, or `arm64-v8a` on Apple Silicon), then Google Play > Google APIs > plain images.

| Android | API |  | Android | API |
| --- | --- | --- | --- | --- |
| 8.0 | 26 |  | 12 | 31 |
| 8.1 | 27 |  | 12L | 32 |
| 9 | 28 |  | 13 | 33 |
| 10 | 29 |  | 14 | 34 |
| 11 | 30 |  | 15 | 35 |
|  |  |  | 16 | 36 |

To add an Android version: Android Studio > **SDK Manager** > SDK Platforms > "Show Package Details" > tick a
"Google Play" or "Google APIs" system image. Or with the command-line tools:

```bash
sdkmanager "system-images;android-34;google_apis_playstore;x86_64"
```

For iOS, add the runtime in Xcode > Settings > Components (Platforms).

---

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

---

## Running scenarios one after another

Starting an emulator takes 30–60 seconds, a new Appium session 5–10 seconds, so neither is done per scenario:

| | When |
| --- | --- |
| Emulator / simulator | started once when the run starts, closed when the run ends |
| Appium session | one per worker, used by all its scenarios |
| App | reset before every scenario (like a new browser context in Artes) |

How the app is reset between scenarios (`appReset` / `--appReset`):

| `appReset` | Before the next scenario |
| --- | --- |
| `"clear"` (default) | the app is closed, **its data is cleared** (logins, settings, database) and it starts fresh. Android also grants the permissions again. iOS can't clear app data: the app restarts and its keychain is cleared. |
| `"restart"` | the app is closed and started again, its data stays (default with `noReset: true`) |
| `"none"` | nothing; the next scenario continues where the previous one ended |

`reuseSession: false` / `--newSession` opens a new Appium session for every scenario (the way it worked before,
slower). Device farms use a new session per scenario by default, so the farm dashboard shows one session per
scenario. If a reused session dies (the app crashed hard), the next scenario opens a new one automatically.

---

## Parallel runs on several devices

With `--parallel N` and no `--device`, N phones of the chosen OS are picked without asking: real phones first,
then emulators. If fewer are connected, emulators / simulators that aren't running yet are started, and if there
are not enough emulators, more are created. If there still aren't N, the run warns and uses the phones it has.

| You give | Phones used |
| --- | --- |
| `--parallel 2`, 3 phones connected | 2 phones, real ones first |
| `--parallel 4`, 3 connected, 1 more emulator created | the 3 phones + the emulator is started |
| `--parallel 3 --osVersion 14` | 3 phones / emulators with Android 14 |
| `--device all` | every connected phone of the chosen OS |

Each Cucumber worker gets its own phone and its own Appium ports (`systemPort` 8200+, `wdaLocalPort` 8100+).
The report shows the phone of each scenario as a parameter.

---

## Headless

`--headless` (or `headless: true`) starts emulators / simulators without a window, which is the normal way on a
server. Real phones always run on their own screen.

---

## First run on a new machine

Things artes-mobile does by itself the first time:

| Problem on a new machine | What artes-mobile does |
| --- | --- |
| `ANDROID_HOME` / `ANDROID_SDK_ROOT` are not set (Appium stops with "Neither ANDROID_HOME nor ANDROID_SDK_ROOT environment variable was exported") | finds the SDK in its default folder and sets both variables for the run **and** for your user (Windows: user environment variables; macOS / Linux: `~/.zshrc` / `~/.bashrc`), so new terminals and IDEs have them. Turn the saving off with `setupEnv: false` or `ARTES_NO_ENV_SETUP=1`. |
| `adb` / `emulator` are not on `PATH` | uses them from the SDK folder |
| No emulator exists yet | creates one ("Medium Phone", or the `--device` you asked for) |
| The Appium driver isn't installed | installs `uiautomator2` / `xcuitest` once |
| The first boot of a new emulator is slow and the screen stays white for a while after "boot completed" | waits until the home screen is really there (up to 10 minutes for a first boot) |
| Appium installs its helper apps on a busy new emulator | longer install timeouts for the first session |
| The emulator window crashes (graphics driver) | starts it again without a window |

What you still have to install yourself: Node.js, Java (for the report), and the Android SDK with one system
image (Android Studio installs both), or Xcode on a Mac.
