# Step Definitions

Every step that works with an element accepts the element name from a POM file, or a selector written directly
(see [Selectors](../README.md#selectors)). Wherever a step has `{string}` for an element you can also point to the
n-th match with the ordinal form:

```gherkin
When User taps "list_item"
When User taps 3 th of "list_item"
Then User expects 2 th of "list_item" should have "Settings" text
```

## Table of Contents

- [Element Actions](#element-actions)
- [Typing Random Data](#typing-random-data)
- [Gestures](#gestures)
- [Waits](#waits)
- [App Actions](#app-actions)
- [Device Actions](#device-actions)
- [API Actions](#api-actions)
- [Variable Management](#variable-management)
- [Debugging / Console Output](#debugging--console-output)
- [Assertions](#assertions)
- [API Assertions](#api-assertions)

---

# Element Actions

## Tap

- User taps `{string}`
- User taps last of `{string}`
- User taps multiple `{string}`
- User taps either `{string}` or `{string}`
- User taps at `{int}`, `{int}` coordinates

## Double tap

- User double taps `{string}`
- User double taps at `{int}`, `{int}` coordinates

## Long press

- User long presses `{string}`
- User long presses `{string}` for `{int}` milliseconds
- User long presses at `{int}`, `{int}` coordinates

## Typing

- User types `{string}` in `{string}`
- User types `{string}` in multiple `{string}`
- User adds `{string}` to `{string}`
- User clears `{string}`
- User hides the keyboard
- User presses `{string}` key
- User presses `{string}` button

## Checkbox and switch

- User checks `{string}`
- User unchecks `{string}`

---

# Typing Random Data

- User types random word in `{string}`
- User types random word that has character between `{int}` and `{int}` in `{string}`
- User types random words in `{string}`
- User types random words that range between `{int}` and `{int}` in `{string}`
- User types random paragraph in `{string}`
- User types random paragraph that range between `{int}` and `{int}` in `{string}`
- User types random url in `{string}`
- User types random number in `{string}`
- User types random number that range between `{int}` and `{int}` in `{string}`
- User types random email in `{string}`
- User types random characters from `{string}` in `{string}`
- User types random alphanumeric in range from `{int}` to `{int}` in `{string}`
- User types random fullname in `{string}`
- User types random first name in `{string}`
- User types random last name in `{string}`
- User types random middle name in `{string}`
- User types random date between `{int}` and `{int}` in `{string}`
- User types date `{int}` days after today in `{string}`
- User types date `{int}` days before today in `{string}`

---

# Gestures

## Swipe (the finger moves in the given direction)

- User swipes up
- User swipes down
- User swipes left
- User swipes right
- User swipes `{word}` on `{string}`

## Scroll (the content moves the way a user reads it: scroll down shows what is below)

- User scrolls up
- User scrolls down
- User scrolls left
- User scrolls right
- User scrolls `{word}` in `{string}`
- User scrolls to `{string}`
- User scrolls down to `{string}`
- User scrolls up to `{string}`
- User scrolls right to `{string}`
- User scrolls left to `{string}`

## Drag and zoom

- User drags `{string}` to `{string}`
- User drags `{string}` to `{int}`, `{int}` position
- User zooms in
- User zooms out
- User zooms in on `{string}`
- User zooms out on `{string}`

---

# Waits

## Wait

- User waits `{int}` seconds
- User waits `{int}` milliseconds
- User waits `{int}` minutes
- User waits for `{string}` to be visible
- User waits for `{string}` to be hidden
- User waits for `{string}` to exist
- User waits up to `{int}` seconds for `{string}` to be visible
- User waits up to `{int}` seconds for `{string}` to be hidden

---

# App Actions

## App lifecycle

- User launches the app
- User launches `{string}` app
- User closes the app
- User closes `{string}` app
- User restarts the app
- User restarts `{string}` app
- User puts the app in background for `{int}` seconds
- User resets the app
- User installs `{string}` app
- User uninstalls the app
- User uninstalls `{string}` app
- User opens `{string}` link
- User opens `{string}` link in `{string}` app

---

# Device Actions

## Device buttons

- User presses back button
- User presses home button
- User presses recent apps button

## Screen

- User rotates the device to `{word}`
- User locks the device
- User unlocks the device
- User takes a screenshot
- User takes a screenshot named `{string}`

## Notifications, alerts and connection

- User opens notifications
- User closes notifications
- User accepts the alert
- User dismisses the alert
- User turns Wi-Fi on
- User turns Wi-Fi off
- User turns mobile data on
- User turns mobile data off
- User turns airplane mode on
- User turns airplane mode off
- User sets device location to `{float}`, `{float}`

## Web views

- User switches to web view
- User switches to native app

---

# API Actions

## GET Requests

- User sends GET request to `{string}`
- User sends GET request to `{string}` with payload:
- User sends GET request to `{string}` and saves `{string}` variables
- User sends GET request to `{string}` with payload and saves `{string}` variables

## HEAD Requests

- User sends HEAD request to `{string}`

## POST Requests

- User sends POST request to `{string}` with payload:
- User sends POST request to `{string}` with payload and saves `{string}` variables
- User sends multipart POST request to `{string}` with payload:
- User sends multipart POST request to `{string}` with payload and `{string}` variables

## PUT Requests

- User sends PUT request to `{string}` with payload:
- User sends PUT request to `{string}` with payload and saves `{string}` variables
- User sends multipart PUT request to `{string}` with payload:
- User sends multipart PUT request to `{string}` with payload and saves `{string}` variables

## PATCH Requests

- User sends PATCH request to `{string}` with payload:
- User sends PATCH request to `{string}` with payload and saves `{string}` variables
- User sends multipart PATCH request to `{string}` with payload:
- User sends multipart PATCH request to `{string}` with payload and saves `{string}` variables

## DELETE Requests

- User sends DELETE request to `{string}`
- User sends DELETE request to `{string}` and saves `{string}` variables
- User sends DELETE request to `{string}` with payload:
- User sends DELETE request to `{string}` with payload and saves `{string}` variables

---

# Variable Management

## Manual Variable Assignment

- User saves `{string}` variable from response as `{string}`
- User saves `{string}` variable as `{string}`

## Random Variable Management

### Random Words

- User sets random word as `{string}`
- User sets random word that has `{int}` character as `{string}`
- User sets random word that has character between `{int}` and `{int}` as `{string}`
- User sets random words as `{string}`
- User sets random `{int}` words as `{string}`
- User sets random words that range between `{int}` and `{int}` as `{string}`

### Random Numbers

- User sets random number as `{string}`
- User sets random number from `{int}` to `{int}` as `{string}`

### Random Text Content

- User sets random paragraph as `{string}`
- User sets random paragraph that range between `{int}` and `{int}` as `{string}`
- User sets random sentences that has `{int}` paragraph as `{string}`

### Random Characters & Alphanumeric

- User sets random characters from `{string}` as `{string}`
- User sets random alphanumeric in range from `{int}` to `{int}` as `{string}`

### Random Personal Information

- User sets random email as `{string}`
- User sets random fullname as `{string}`
- User sets random first name as `{string}`
- User sets random last name as `{string}`
- User sets random middle name as `{string}`

### Random Internet Data

- User sets random url as `{string}`

### Random Dates

- User sets random date between `{int}` and `{int}` as `{string}`
- User sets date `{int}` days after today as `{string}`
- User sets date `{int}` days before today as `{string}`

### Random from API Response

- User sends GET request to `{string}` and save `{string}` variable from `{string}` array as `{string}` randomly

### Random from Array

- User sets random value from given `{string}` array as `{string}`

---

# Debugging / Console Output

- User wants to see saved variables
- User wants to see {string} variable
- User wants to see request body
- User wants to see response body

---

# Random Data Generation

- User sets random words as `{string}` variable
- User sets random number from `{int}` to `{int}` as `{string}` variable

# API Data Extraction

- User sends GET request to `{string}` and save `{string}` variable as a `{string}` randomly

---

---

# Assertions

## Element state

- User expects `{string}` should be visible
- User expects `{string}` should be hidden
- User expects `{string}` should be attached
- User expects `{string}` should be enabled
- User expects `{string}` should be disabled
- User expects `{string}` should be checked
- User expects `{string}` should be selected
- User expects `{string}` should be focused
- User expects `{string}` should be empty
- User expects `{string}` should be on the screen
- User expects `{string}` should not be visible
- User expects `{string}` should not be hidden
- User expects `{string}` should not be attached
- User expects `{string}` should not be enabled
- User expects `{string}` should not be disabled
- User expects `{string}` should not be checked
- User expects `{string}` should not be selected
- User expects `{string}` should not be focused
- User expects `{string}` should not be empty
- User expects `{string}` should not be on the screen

## Element text and attributes

- User expects `{string}` should have `{string}` text
- User expects `{string}` should not have `{string}` text
- User expects `{string}` should be `{string}` text
- User expects `{string}` should not be `{string}` text
- User expects `{string}` should match `{string}` regex
- User expects `{string}` should not match `{string}` regex
- User expects `{string}` should have `{string}` attribute with `{string}` value
- User expects `{string}` should not have `{string}` attribute with `{string}` value
- User expects multiple `{string}` should have `{string}` text

## Numbers in element text

- User expects `{string}` should equal `{float}`
- User expects `{string}` should be greater than `{float}`
- User expects `{string}` should be greater than or equal to `{float}`
- User expects `{string}` should be less than `{float}`
- User expects `{string}` should be less than or equal to `{float}`
- User expects `{string}` should not equal `{float}`
- User expects `{string}` should not be greater than `{float}`
- User expects `{string}` should not be greater than or equal to `{float}`
- User expects `{string}` should not be less than `{float}`
- User expects `{string}` should not be less than or equal to `{float}`
- User expects `{string}` should be close to `{float}` with precision `{int}`
- User expects `{string}` should not be close to `{float}` with precision `{int}`

## Element count

- User expects count of `{string}` should be `{int}`
- User expects count of `{string}` should not be `{int}`
- User expects count of `{string}` should be more than `{int}`
- User expects count of `{string}` should be less than `{int}`
- User expects should have `{int}` `{string}`

## Screen and app

- User expects text `{string}` should be visible on the screen
- User expects text `{string}` should not be visible on the screen
- User expects the screen should contain `{string}`
- User expects the screen should not contain `{string}`
- User expects the app should be in foreground
- User expects the app should not be in foreground
- User expects `{string}` app should be in foreground
- User expects `{string}` app should not be in foreground
- User expects current activity should contain `{string}`
- User expects device orientation should be `{string}`

## Screenshot comparison

- User expects that screen match with `{string}` screenshot
- User expects that screen match with `{string}` screenshot with `{float}`% difference
- User expects that `{string}` element match with `{string}` screenshot
- User expects that `{string}` element match with `{string}` screenshot with `{float}`% difference

The baseline image is read from the project folder. When it does not exist yet, it is created from the current screen and the step fails once; run the test again to compare.

---

# API Assertions

- User expects that response should have `{int}` status code
- User expects that response can have `{string}` status codes
- User expects that request should have `{int}` status code
- User expects that response has `{string}` field with `{string}` value
- User expects that response has `{string}` field that contains `{string}` value
- User expects that response does not have `{string}` field with `{string}` value
- User expects that response should have `{string}` field
- User expects that response should not have `{string}` field
- User expects that response has `{string}` header with `{string}` value
- User expects that `{string}` array has `{int}` items
- User expects that `{string}` array has items more than `{int}`
- User expects that `{string}` array has items less than `{int}`
- User expects that `{string}` should match `{string}`
- User expects that response body should match `{string}` schema
