## Simplified Functions

If you write your own steps, you don't need to know Appium. Import the predefined functions:

```javascript
const {
  actions,
  elements,
  gestures,
  app,
  device,
  assert,
  api,
  element,
  context,
} = require("artes-mobile");
```

- **Action Functions:** `actions.tap(selector)`
- **Element Functions:** `elements.nth(selector, 2)`
- **Gesture Functions:** `gestures.scrollTo(selector)`
- **App Functions:** `app.restart()`
- **Device Functions:** `device.rotate("landscape")`
- **Assertion Functions:** `assert.shouldBeVisible(selector)`
- **API Functions:** `api.post(url, payload, requestDataType)`

`selector` is always a POM name (`"login_button"`), a selector (`"accessibility=Login"`), or an element returned by
`elements.nth()`, `elements.first()`, `elements.last()` or `element()`.

---

## Table of Contents

- [Action Functions](#action-functions)
- [Element Functions](#element-functions)
- [Gesture Functions](#gesture-functions)
- [App Functions](#app-functions)
- [Device Functions](#device-functions)
- [Assertion Functions](#assertion-functions)
- [API Functions](#api-functions)
- [Other Helpers](#other-helpers)
- [Usage Examples](#usage-examples)

---

### **Action Functions**

#### `actions.tap(selector)`

Taps the element. Waits until it is on the screen.

```javascript
await actions.tap("login_button");
```

#### `actions.doubleTap(selector)`

Double taps the element.

```javascript
await actions.doubleTap("photo");
```

#### `actions.longPress(selector, milliseconds)`

Presses and holds the element. Default is 1500 ms.

```javascript
await actions.longPress("message_item", 2000);
```

#### `actions.tapAt(x, y)`

Taps the screen at the given coordinates.

```javascript
await actions.tapAt(200, 640);
```

#### `actions.doubleTapAt(x, y)`

Double taps the screen at the given coordinates.

```javascript
await actions.doubleTapAt(200, 640);
```

#### `actions.longPressAt(x, y, milliseconds)`

Presses and holds the screen at the given coordinates.

```javascript
await actions.longPressAt(200, 640, 1500);
```

#### `actions.type(selector, value)`

Replaces the text of an input. `{{variables}}` are resolved.

```javascript
await actions.type("username_input", "{{username}}");
```

#### `actions.append(selector, value)`

Adds text after the current text of an input.

```javascript
await actions.append("search_input", " shoes");
```

#### `actions.clear(selector)`

Clears an input.

```javascript
await actions.clear("search_input");
```

#### `actions.check(selector)`

Turns a checkbox or switch on. Does nothing when it is already on.

```javascript
await actions.check("remember_me");
```

#### `actions.uncheck(selector)`

Turns a checkbox or switch off. Does nothing when it is already off.

```javascript
await actions.uncheck("notifications_switch");
```

#### `actions.text(selector)`

Returns the text of the element.

```javascript
const price = await actions.text("item_price");
```

#### `actions.attribute(selector, name)`

Returns an attribute of the element (e.g. `content-desc`, `resource-id`, `label`, `value`).

```javascript
const desc = await actions.attribute("login_button", "content-desc");
```

#### `actions.rect(selector)`

Returns `{ x, y, width, height }` of the element.

```javascript
const { width } = await actions.rect("banner");
```

#### `actions.isVisible(selector)`

Returns `true` when the element is visible right now. Does not wait.

```javascript
if (await actions.isVisible("cookie_popup")) await actions.tap("accept_button");
```

#### `actions.isEnabled(selector)`

Returns `true` when the element is enabled. Does not wait.

```javascript
const enabled = await actions.isEnabled("submit_button");
```

#### `actions.isChecked(selector)`

Returns `true` when the checkbox / switch is on. Does not wait.

```javascript
const on = await actions.isChecked("wifi_switch");
```

#### `actions.isSelected(selector)`

Returns `true` when the element is selected. Does not wait.

```javascript
const selected = await actions.isSelected("tab_home");
```

#### `actions.isFocused(selector)`

Returns `true` when the element has the focus. Does not wait.

```javascript
const focused = await actions.isFocused("email_input");
```

#### `actions.exists(selector)`

Returns `true` when at least one matching element is on the screen. Does not wait.

```javascript
const exists = await actions.exists("error_text");
```

#### `actions.pressKey(key)`

Presses a device / keyboard key: `back`, `home`, `enter`, `delete`, `tab`, `space`, `search`, `menu`, `volume_up`, `volume_down`, `power`, `recents`, or an Android key code. iOS supports `home`, `volume_up`, `volume_down`, `enter`, `delete`.

```javascript
await actions.pressKey("enter");
```

#### `actions.hideKeyboard()`

Hides the on-screen keyboard. Does nothing when it is not open.

```javascript
await actions.hideKeyboard();
```

#### `actions.wait(milliseconds)`

Waits the given time.

```javascript
await actions.wait(2000);
```

#### `actions.waitFor(selector, state, seconds)`

Waits until the element is `visible`, `hidden`, `attached` or `detached`. Default state is `visible`, default time is `elementTimeout`.

```javascript
await actions.waitFor("loading_spinner", "hidden", 30);
```

---

### **Element Functions**

#### `elements.nth(selector, index)`

Returns the n-th matching element (1 based). It can be passed to every other function.

```javascript
await actions.tap(elements.nth("list_item", 3));
```

#### `elements.first(selector)`

Returns the first matching element.

```javascript
await actions.tap(elements.first("list_item"));
```

#### `elements.last(selector)`

Returns the last matching element.

```javascript
await actions.tap(elements.last("list_item"));
```

#### `elements.count(selector)`

Returns the number of matching elements on the screen.

```javascript
const count = await elements.count("cart_item");
```

---

### **Gesture Functions**

#### `gestures.swipe(direction, selector, percent)`

Moves the finger `up`, `down`, `left` or `right`. Without `selector` on the whole screen, with it inside the element. `percent` is the length of the swipe (default 0.5).

```javascript
await gestures.swipe("left", "image_carousel");
```

#### `gestures.scroll(direction, selector, percent)`

Scrolls the content like a reader: `down` shows what is below (the finger moves up).

```javascript
await gestures.scroll("down");
```

#### `gestures.scrollTo(selector, direction, maxScrolls)`

Scrolls until the element is on the screen. Default direction `down`, default 10 scrolls.

```javascript
await gestures.scrollTo("terms_checkbox", "down", 15);
```

#### `gestures.dragAndDrop(sourceSelector, targetSelector)`

Drags an element onto another element.

```javascript
await gestures.dragAndDrop("task_card", "done_column");
```

#### `gestures.dragTo(sourceSelector, x, y)`

Drags an element to screen coordinates.

```javascript
await gestures.dragTo("slider_thumb", 900, 1200);
```

#### `gestures.zoomIn(selector)`

Pinches out (fingers move apart). Without `selector` in the middle of the screen.

```javascript
await gestures.zoomIn("map");
```

#### `gestures.zoomOut(selector)`

Pinches in (fingers move together).

```javascript
await gestures.zoomOut("map");
```

---

### **App Functions**

Without `appId` the app of the `app` setting is used.

#### `app.launch(appId)`

Starts the app, or brings it to the front.

```javascript
await app.launch();
```

#### `app.close(appId)`

Stops the app.

```javascript
await app.close("com.example.shop");
```

#### `app.restart(appId)`

Stops and starts the app.

```javascript
await app.restart();
```

#### `app.background(seconds, appId)`

Sends the app to the background and brings it back after the given seconds (default 3).

```javascript
await app.background(5);
```

#### `app.reset(appId)`

Clears the app data on Android. On iOS the app is reinstalled from the `app` / `ipa` setting.

```javascript
await app.reset();
```

#### `app.install(file)`

Installs an `.apk`, `.ipa` or `.app`. The path is relative to the project.

```javascript
await app.install("tests/apps/shop.apk");
```

#### `app.uninstall(appId)`

Removes the app.

```javascript
await app.uninstall("com.example.shop");
```

#### `app.isInstalled(appId)`

Returns `true` when the app is installed.

```javascript
const installed = await app.isInstalled("com.example.shop");
```

#### `app.state(appId)`

Returns `0` not installed, `1` not running, `2` or `3` in background, `4` in foreground.

```javascript
const state = await app.state();
```

#### `app.openLink(url, appId)`

Opens a deep link.

```javascript
await app.openLink("shop://product/42");
```

#### `app.currentPackage()`

Android only. Returns the package in the foreground.

```javascript
const pkg = await app.currentPackage();
```

#### `app.currentActivity()`

Android only. Returns the activity in the foreground.

```javascript
const activity = await app.currentActivity();
```

---

### **Device Functions**

#### `device.back()`

Presses the back button (Android). On iOS it goes back in the navigation.

```javascript
await device.back();
```

#### `device.home()`

Presses the home button.

```javascript
await device.home();
```

#### `device.recentApps()`

Android only. Opens the recent apps screen.

```javascript
await device.recentApps();
```

#### `device.pressKey(key)`

Same as `actions.pressKey`.

```javascript
await device.pressKey("volume_up");
```

#### `device.rotate(orientation)`

Rotates to `portrait` or `landscape`.

```javascript
await device.rotate("landscape");
```

#### `device.getOrientation()`

Returns `portrait` or `landscape`.

```javascript
const orientation = await device.getOrientation();
```

#### `device.lock()`

Locks the screen.

```javascript
await device.lock();
```

#### `device.unlock()`

Unlocks the screen.

```javascript
await device.unlock();
```

#### `device.isLocked()`

Returns `true` when the screen is locked.

```javascript
const locked = await device.isLocked();
```

#### `device.screenshot(name)`

Takes a screenshot and adds it to the report. Returns the PNG buffer.

```javascript
await device.screenshot("Cart page");
```

#### `device.pageSource()`

Returns the XML of the current screen. Useful to find selectors.

```javascript
console.log(await device.pageSource());
```

#### `device.openNotifications()`

Android only. Opens the notification panel.

```javascript
await device.openNotifications();
```

#### `device.closeNotifications()`

Android only. Closes the notification panel.

```javascript
await device.closeNotifications();
```

#### `device.setConnection(type, enabled)`

Android only. `type` is `wifi`, `data` or `airplane`.

```javascript
await device.setConnection("wifi", false);
```

#### `device.setLocation(latitude, longitude)`

Sets the GPS location.

```javascript
await device.setLocation(40.4093, 49.8671);
```

#### `device.acceptAlert()`

Accepts a system alert (permission, confirm).

```javascript
await device.acceptAlert();
```

#### `device.dismissAlert()`

Dismisses a system alert.

```javascript
await device.dismissAlert();
```

#### `device.alertText()`

Returns the text of the alert.

```javascript
const text = await device.alertText();
```

#### `device.switchToWebView(timeoutSeconds)`

Switches to the first web view of a hybrid app.

```javascript
await device.switchToWebView();
```

#### `device.switchToNative()`

Switches back to the native app.

```javascript
await device.switchToNative();
```

---

### **Assertion Functions**

Every element assertion retries until it passes or `elementTimeout` (default 15 seconds) is over, so no extra wait is needed.

#### `assert.shouldBeVisible(selector)`

Passes when the element is visible.

```javascript
await assert.shouldBeVisible("login_button");
```

#### `assert.shouldNotBeVisible(selector)`

The opposite of `shouldBeVisible`.

```javascript
await assert.shouldNotBeVisible("login_button");
```

#### `assert.shouldBeHidden(selector)`

Passes when the element is hidden or not there.

```javascript
await assert.shouldBeHidden("login_button");
```

#### `assert.shouldNotBeHidden(selector)`

The opposite of `shouldBeHidden`.

```javascript
await assert.shouldNotBeHidden("login_button");
```

#### `assert.shouldBeAttached(selector)`

Passes when the element exists on the screen (visible or not).

```javascript
await assert.shouldBeAttached("login_button");
```

#### `assert.shouldNotBeAttached(selector)`

The opposite of `shouldBeAttached`.

```javascript
await assert.shouldNotBeAttached("login_button");
```

#### `assert.shouldBeEnabled(selector)`

Passes when the element is enabled.

```javascript
await assert.shouldBeEnabled("login_button");
```

#### `assert.shouldNotBeEnabled(selector)`

The opposite of `shouldBeEnabled`.

```javascript
await assert.shouldNotBeEnabled("login_button");
```

#### `assert.shouldBeDisabled(selector)`

Passes when the element is disabled.

```javascript
await assert.shouldBeDisabled("login_button");
```

#### `assert.shouldNotBeDisabled(selector)`

The opposite of `shouldBeDisabled`.

```javascript
await assert.shouldNotBeDisabled("login_button");
```

#### `assert.shouldBeChecked(selector)`

Passes when the element checkbox / switch is on.

```javascript
await assert.shouldBeChecked("login_button");
```

#### `assert.shouldNotBeChecked(selector)`

The opposite of `shouldBeChecked`.

```javascript
await assert.shouldNotBeChecked("login_button");
```

#### `assert.shouldBeSelected(selector)`

Passes when the element is selected.

```javascript
await assert.shouldBeSelected("login_button");
```

#### `assert.shouldNotBeSelected(selector)`

The opposite of `shouldBeSelected`.

```javascript
await assert.shouldNotBeSelected("login_button");
```

#### `assert.shouldBeFocused(selector)`

Passes when the element has the focus.

```javascript
await assert.shouldBeFocused("login_button");
```

#### `assert.shouldNotBeFocused(selector)`

The opposite of `shouldBeFocused`.

```javascript
await assert.shouldNotBeFocused("login_button");
```

#### `assert.shouldBeEmpty(selector)`

Passes when the element has no text.

```javascript
await assert.shouldBeEmpty("login_button");
```

#### `assert.shouldNotBeEmpty(selector)`

The opposite of `shouldBeEmpty`.

```javascript
await assert.shouldNotBeEmpty("login_button");
```

#### `assert.shouldBeOnScreen(selector)`

Passes when the element is visible and inside the screen.

```javascript
await assert.shouldBeOnScreen("login_button");
```

#### `assert.shouldNotBeOnScreen(selector)`

The opposite of `shouldBeOnScreen`.

```javascript
await assert.shouldNotBeOnScreen("login_button");
```

#### `assert.shouldContainText(selector, text)`

Passes when the text of the element contains `text`.

```javascript
await assert.shouldContainText("welcome_text", "Welcome");
```

#### `assert.shouldNotContainText(selector, text)`

Passes when the text does not contain `text`.

```javascript
await assert.shouldNotContainText("error_text", "500");
```

#### `assert.shouldBeText(selector, text)`

Passes when the text is exactly `text` (spaces at the ends are ignored).

```javascript
await assert.shouldBeText("cart_count", "3");
```

#### `assert.shouldNotBeText(selector, text)`

Passes when the text is not exactly `text`.

```javascript
await assert.shouldNotBeText("cart_count", "0");
```

#### `assert.shouldMatchRegex(selector, regex)`

Passes when the text matches the regular expression.

```javascript
await assert.shouldMatchRegex("order_id", "^ORD-\\d+$");
```

#### `assert.shouldNotMatchRegex(selector, regex)`

Passes when the text does not match.

```javascript
await assert.shouldNotMatchRegex("price", "^0");
```

#### `assert.shouldHaveAttribute(selector, attribute, value)`

Passes when the attribute has the value.

```javascript
await assert.shouldHaveAttribute("terms_checkbox", "checked", "true");
```

#### `assert.shouldNotHaveAttribute(selector, attribute, value)`

Passes when the attribute does not have the value.

```javascript
await assert.shouldNotHaveAttribute("submit_button", "enabled", "false");
```

#### `assert.multipleElementsShouldContainText(selector, text)`

Passes when every matching element contains `text`.

```javascript
await assert.multipleElementsShouldContainText("result_title", "Phone");
```

#### `assert.shouldHaveCount(selector, count)`

Passes when the number of matches is `count`.

```javascript
await assert.shouldHaveCount("cart_item", 2);
```

#### `assert.shouldNotHaveCount(selector, count)`

Passes when the number of matches is not `count`.

```javascript
await assert.shouldNotHaveCount("cart_item", 0);
```

#### `assert.shouldHaveMoreThan(selector, count)`

Passes when there are more than `count` matches.

```javascript
await assert.shouldHaveMoreThan("product_card", 5);
```

#### `assert.shouldHaveLessThan(selector, count)`

Passes when there are less than `count` matches.

```javascript
await assert.shouldHaveLessThan("error_text", 1);
```

#### `assert.shouldBeEqual(selector, value)`

Reads the text of the element as a number and passes when it is equal to `value`.

```javascript
await assert.shouldBeEqual("total_price", 100);
```

#### `assert.shouldNotBeEqual(selector, value)`

The opposite of `shouldBeEqual`.

```javascript
await assert.shouldNotBeEqual("total_price", 100);
```

#### `assert.shouldBeGreaterThan(selector, value)`

Reads the text of the element as a number and passes when it is greater than `value`.

```javascript
await assert.shouldBeGreaterThan("total_price", 100);
```

#### `assert.shouldNotBeGreaterThan(selector, value)`

The opposite of `shouldBeGreaterThan`.

```javascript
await assert.shouldNotBeGreaterThan("total_price", 100);
```

#### `assert.shouldBeGreaterThanOrEqual(selector, value)`

Reads the text of the element as a number and passes when it is greater than or equal to `value`.

```javascript
await assert.shouldBeGreaterThanOrEqual("total_price", 100);
```

#### `assert.shouldNotBeGreaterThanOrEqual(selector, value)`

The opposite of `shouldBeGreaterThanOrEqual`.

```javascript
await assert.shouldNotBeGreaterThanOrEqual("total_price", 100);
```

#### `assert.shouldBeLessThan(selector, value)`

Reads the text of the element as a number and passes when it is less than `value`.

```javascript
await assert.shouldBeLessThan("total_price", 100);
```

#### `assert.shouldNotBeLessThan(selector, value)`

The opposite of `shouldBeLessThan`.

```javascript
await assert.shouldNotBeLessThan("total_price", 100);
```

#### `assert.shouldBeLessThanOrEqual(selector, value)`

Reads the text of the element as a number and passes when it is less than or equal to `value`.

```javascript
await assert.shouldBeLessThanOrEqual("total_price", 100);
```

#### `assert.shouldNotBeLessThanOrEqual(selector, value)`

The opposite of `shouldBeLessThanOrEqual`.

```javascript
await assert.shouldNotBeLessThanOrEqual("total_price", 100);
```

#### `assert.shouldBeCloseTo(selector, value, precision)`

Passes when the number is close to `value` with `precision` digits.

```javascript
await assert.shouldBeCloseTo("rating", 4.5, 1);
```

#### `assert.shouldNotBeCloseTo(selector, value, precision)`

The opposite of `shouldBeCloseTo`.

```javascript
await assert.shouldNotBeCloseTo("rating", 1, 1);
```

#### `assert.shouldTextBeVisible(text)`

Passes when an element with exactly this text is visible.

```javascript
await assert.shouldTextBeVisible("Order completed");
```

#### `assert.shouldTextNotBeVisible(text)`

Passes when no element with this text is visible.

```javascript
await assert.shouldTextNotBeVisible("Error");
```

#### `assert.shouldScreenContain(text)`

Passes when the XML of the screen contains `text` (text, ids, descriptions).

```javascript
await assert.shouldScreenContain("Order completed");
```

#### `assert.shouldScreenNotContain(text)`

Passes when the screen does not contain `text`.

```javascript
await assert.shouldScreenNotContain("Something went wrong");
```

#### `assert.shouldAppBeInForeground(appId)`

Passes when the app is in the foreground.

```javascript
await assert.shouldAppBeInForeground();
```

#### `assert.shouldAppNotBeInForeground(appId)`

Passes when the app is not in the foreground.

```javascript
await assert.shouldAppNotBeInForeground("com.example.shop");
```

#### `assert.shouldActivityContain(activity)`

Android only. Passes when the current activity contains the text.

```javascript
await assert.shouldActivityContain("CheckoutActivity");
```

#### `assert.shouldOrientationBe(orientation)`

Passes when the device is in `portrait` or `landscape`.

```javascript
await assert.shouldOrientationBe("landscape");
```

#### `assert.shouldResponseBeOK(response)`

Passes when an API response has a 2xx status.

```javascript
await assert.shouldResponseBeOK(context.response["Response"]);
```

#### `assert.shouldNotResponseBeOK(response)`

Passes when an API response does not have a 2xx status.

```javascript
await assert.shouldNotResponseBeOK(context.response["Response"]);
```

---

### **API Functions**

The payload is a JSON string `{ "headers": {...}, "body": {...} }`. `requestDataType` is empty (JSON), `"multipart"`, `"application/x-www-form-urlencoded"` or `"xml"`. The result is in `context.response` (`"Response Body"`, `"Response Headers"`, `"Response"`, `"cURL Command"`) and is attached to the report.

#### `api.get(url, payload)`

Sends a GET request. A relative `url` is added to `baseURL`.

```javascript
await api.get("/users/1", JSON.stringify({ headers: { Authorization: "Bearer {{token}}" } }));
```

#### `api.head(url)`

Sends a HEAD request.

```javascript
await api.head("/health");
```

#### `api.post(url, payload, requestDataType)`

Sends a POST request.

```javascript
await api.post("/users", JSON.stringify({ body: { name: "Alma" } }));
```

#### `api.put(url, payload, requestDataType)`

Sends a PUT request.

```javascript
await api.put("/users/1", JSON.stringify({ body: { name: "Armud" } }));
```

#### `api.patch(url, payload, requestDataType)`

Sends a PATCH request.

```javascript
await api.patch("/users/1", JSON.stringify({ body: { active: false } }));
```

#### `api.delete(url, payload, requestDataType)`

Sends a DELETE request.

```javascript
await api.delete("/users/1");
```

#### `api.vars(name)`

Returns all saved variables, or one of them.

```javascript
console.log(api.vars("token"));
```

---

### **Other Helpers**

#### `element(selector)`

Returns the locator of a POM name or selector. It has `click()`, `fill(text)`, `type(text)`, `clear()`, `text()`, `attribute(name)`, `isVisible()`, `count()`, `nth(i)`, `waitFor(state)` and more.

```javascript
const button = element("login_button");
await button.waitFor("visible");
await button.click();
```

#### `selector(name)`

Returns the selector string of a POM name (for the current platform).

```javascript
console.log(selector("login_button")); // "accessibility=Login"
```

#### `saveVar(value, name)`

Saves a variable that can be used as `{{name}}`.

```javascript
saveVar("12345", "orderId");
```

#### `resolveVariable(text)`

Replaces `{{variables}}` in a text.

```javascript
const url = resolveVariable("/orders/{{orderId}}");
```

#### `extractVarsFromResponse(body, paths, names)`

Saves fields of an API response as variables.

```javascript
extractVarsFromResponse(context.response["Response Body"], "data.id, data.token", "userId, token");
```

#### `random`

[faker](https://fakerjs.dev/) for random data.

```javascript
const email = random.internet.email();
```

#### `time`

[dayjs](https://day.js.org/) for dates.

```javascript
const tomorrow = time().add(1, "day").format("DD.MM.YYYY");
```

#### `context.driver`

The WebdriverIO session of the scenario. Every Appium command is available.

```javascript
await context.driver.executeScript("mobile: shell", [{ command: "pm", args: ["clear", "com.example.shop"] }]);
```

---

### **Usage Examples**

```javascript
// tests/steps/shop.steps.js
const { Given, When, Then, actions, gestures, app, assert, api, context, saveVar } = require("artes-mobile");

Given("User is logged in as {string}", async (user) => {
  // log in by API, then open the app
  await api.post("/auth/login", JSON.stringify({ body: { username: user, password: "secret" } }));
  saveVar(context.response["Response Body"].token, "token");
  await app.restart();
});

When("User adds the first product to the cart", async () => {
  await gestures.scrollTo("product_card");
  await actions.tap("product_card");
  await actions.tap("add_to_cart_button");
});

Then("User sees {int} items in the cart", async (count) => {
  await actions.tap("cart_button");
  await assert.shouldHaveCount("cart_item", count);
});
```

```gherkin
Scenario: Add to cart
  Given User is logged in as "demo"
   When User adds the first product to the cart
   Then User sees 1 items in the cart
```
