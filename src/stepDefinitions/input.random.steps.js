const { When, random, time } = require("../helper/imports/commons");
const { actions, elements } = require("../helper/stepFunctions/exporter");


// Typing random data

When(
  "User types random word in {string}",
  async function (selector) {
    await actions.type(selector, random.lorem.word());
  },
);

When(
  "User types random word in {int} th of {string}",
  async function (order, selector) {
    await actions.type(elements.nth(selector, order), random.lorem.word());
  },
);

When(
  "User types random word that has character between {int} and {int} in {string}",
  async function (from, to, selector) {
    await actions.type(selector, random.lorem.word({ min: from, max: to }));
  },
);

When(
  "User types random word that has character between {int} and {int} in {int} th of {string}",
  async function (from, to, order, selector) {
    await actions.type(elements.nth(selector, order), random.lorem.word({ min: from, max: to }));
  },
);

When(
  "User types random words in {string}",
  async function (selector) {
    await actions.type(selector, random.lorem.words());
  },
);

When(
  "User types random words that range between {int} and {int} in {string}",
  async function (from, to, selector) {
    await actions.type(selector, random.lorem.words({ min: from, max: to }));
  },
);

When(
  "User types random paragraph in {string}",
  async function (selector) {
    await actions.type(selector, random.lorem.paragraph());
  },
);

When(
  "User types random paragraph that range between {int} and {int} in {string}",
  async function (from, to, selector) {
    await actions.type(selector, random.lorem.paragraph({ min: from, max: to }));
  },
);

When(
  "User types random url in {string}",
  async function (selector) {
    await actions.type(selector, random.internet.url());
  },
);

When(
  "User types random number in {string}",
  async function (selector) {
    await actions.type(selector, random.number.int().toString());
  },
);

When(
  "User types random number that range between {int} and {int} in {string}",
  async function (from, to, selector) {
    await actions.type(selector, random.number.int({ min: from, max: to }).toString());
  },
);

When(
  "User types random email in {string}",
  async function (selector) {
    await actions.type(selector, random.internet.email());
  },
);

When(
  "User types random characters from {string} in {string}",
  async function (chars, selector) {
    await actions.type(selector, random.string.fromCharacters(chars, 10));
  },
);

When(
  "User types random alphanumeric in range from {int} to {int} in {string}",
  async function (from, to, selector) {
    await actions.type(selector, random.string.alphanumeric({ length: { min: from, max: to } }));
  },
);

When(
  "User types random fullname in {string}",
  async function (selector) {
    await actions.type(selector, `${random.person.firstName()} ${random.person.lastName()}`);
  },
);

When(
  "User types random first name in {string}",
  async function (selector) {
    await actions.type(selector, random.person.firstName());
  },
);

When(
  "User types random last name in {string}",
  async function (selector) {
    await actions.type(selector, random.person.lastName());
  },
);

When(
  "User types random middle name in {string}",
  async function (selector) {
    await actions.type(selector, random.person.middleName());
  },
);

When(
  "User types random date between {int} and {int} in {string}",
  async function (fromYear, toYear, selector) {
    const pad = (num) => num.toString().padStart(2, "0");
    const year = Math.floor(Math.random() * (toYear - fromYear + 1)) + fromYear;
    const month = Math.floor(Math.random() * 12) + 1;
    const day = Math.floor(Math.random() * 28) + 1;
    await actions.type(selector, `${pad(day)}.${pad(month)}.${year}`);
  },
);

When(
  "User types date {int} days after today in {string}",
  async function (days, selector) {
    await actions.type(selector, time().add(days, "day").format("DD-MM-YYYY"));
  },
);

When(
  "User types date {int} days before today in {string}",
  async function (days, selector) {
    await actions.type(selector, time().subtract(days, "day").format("DD-MM-YYYY"));
  },
);
