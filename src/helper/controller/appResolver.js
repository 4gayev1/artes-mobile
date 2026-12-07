/**
 * The app under test can be given in one setting, as a file or as the app id:
 *
 *   app: "tests/apps/shop.apk"                       Android file   (installed, then started)
 *   app: "tests/apps/Shop.ipa" | "Shop.app"          iOS file
 *   app: "com.example.shop"                          installed app, on every platform
 *   app: { android: "com.example.shop", ios: "com.example.Shop" }
 *
 * The older settings still work: apk, ipa, appPackage (+ appActivity), bundleId.
 */

const ANDROID_FILE = /\.(apk|aab)$/i;
const IOS_FILE = /\.(ipa|app)$/i;

const clean = (value) => String(value).trim().replace(/[\\/]+$/, "");

/** true for a path or URL of an app file, false for an app id like com.example.shop */
function isAppFile(value) {
  if (!value) return false;
  const v = clean(value);
  if (/^(bs|lt):\/\/|^storage:/i.test(v)) return true; // app already stored on a device farm
  return (
    /^https?:\/\//i.test(v) ||
    ANDROID_FILE.test(v) ||
    IOS_FILE.test(v) ||
    /\.zip$/i.test(v) ||
    /[\\/]/.test(v)
  );
}

/** Merges every app setting into { android?, ios?, any? }. Later sources win. */
function normalizeApp(...sources) {
  const result = {};

  const put = (value, platform) => {
    if (!value) return;

    if (typeof value === "object") {
      if (value.android) result.android = clean(value.android);
      if (value.ios) result.ios = clean(value.ios);
      return;
    }

    const v = clean(value);
    if (platform) result[platform] = v;
    else if (ANDROID_FILE.test(v)) result.android = v;
    else if (IOS_FILE.test(v)) result.ios = v;
    else result.any = v;
  };

  for (const source of sources) {
    if (Array.isArray(source)) put(source[0], source[1]);
    else put(source);
  }

  return result;
}

/** The app setting for one platform: { file } or { id } or {} */
function appFor(app, platform) {
  const value = app?.[platform] || app?.any;
  if (!value) return {};
  return isAppFile(value) ? { file: value } : { id: value };
}

/** "android" / "ios" when the app setting only fits one platform, otherwise "" */
function platformOfApp(app) {
  if (!app || app.any) return "";
  if (app.android && !app.ios) return "android";
  if (app.ios && !app.android) return "ios";
  return "";
}

module.exports = { isAppFile, normalizeApp, appFor, platformOfApp };
