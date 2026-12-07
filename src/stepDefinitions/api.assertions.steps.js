const {
  Then,
  selector,
  expect,
  extractVarsFromResponse,
  pathToCamelCase,
  context,
  resolveVariable,
} = require("../helper/imports/commons");
const Ajv = require("ajv");

// API assertions. They never need a device.
Then(
  "User expects that response has {string} field with {string} value",
  async (field, value) => {
      extractVarsFromResponse(context.response["Response Body"], field);
      const key = pathToCamelCase(field);
      expect(String(context.vars[key])).toBe(resolveVariable(value));
  },
);

Then(
  "User expects that {string} array has {int} items",
  async (field, count) => {
      extractVarsFromResponse(context.response["Response Body"], field);
      const key = pathToCamelCase(field);
      expect(context.vars[key].length).toEqual(count);
  },
);

Then(
  "User expects that {string} should match {string}",
  async (value1, value2) => {
    await expect(resolveVariable(value1)).toBe(resolveVariable(value2));
  },
);

Then(
  "User expects that response body should match {string} schema",
  async function (expectedSchema) {
    expectedSchema = await resolveVariable(expectedSchema);
    if (expectedSchema != "") {
      const schema = await selector(expectedSchema);
      const ajv = await new Ajv();
      const validate = await ajv.compile(schema);
      const responseBody = await context.response["Response Body"];
      const valid = await validate(responseBody);
      await expect(valid).toBe(true);
    }
  },
);

Then(
  "User expects that request should have {int} status code",
  async function (expectedStatusCode) {
    expectedStatusCode = await resolveVariable(expectedStatusCode);
    const actualStatusCode = await context.response.Response.status();
    expect(actualStatusCode).toBe(expectedStatusCode);
  },
);

Then(
  "User expects that response should have {int} status code",
  async function (expectedStatusCode) {
    expectedStatusCode = await resolveVariable(expectedStatusCode);
    const actualStatusCode = await context.response.Response.status();
    expect(actualStatusCode).toBe(expectedStatusCode);
  },
);

Then(
  'User expects that response can have {string} status codes',
  async function (expectedStatusCodes) {
    expectedStatusCodes = await resolveVariable(expectedStatusCodes);

    const allowedStatusCodes = expectedStatusCodes
      .split(',')
      .map(code => Number(code.trim()));

    const actualStatusCode = context.response.Response.status();

    expect(allowedStatusCodes).toContain(actualStatusCode);
  }
);


Then("User expects that response should have {string} field", async (field) => {
  extractVarsFromResponse(context.response["Response Body"], field);
  const key = pathToCamelCase(field);
  expect(context.vars[key]).toBeDefined();
});

Then(
  "User expects that response should not have {string} field",
  async (field) => {
    extractVarsFromResponse(context.response["Response Body"], field);
    const key = pathToCamelCase(field);
    expect(context.vars[key]).toBeUndefined();
  },
);

Then(
  "User expects that {string} array has items more than {int}",
  (field, count) => {
    extractVarsFromResponse(context.response["Response Body"], field);
    const key = pathToCamelCase(field);
    const resolvedCount = resolveVariable(count)
    expect(context.vars[key].length).toBeGreaterThan(resolvedCount);
  },
);

Then(
  "User expects that {string} array has items less than {int}",
  (field, count) => {
    extractVarsFromResponse(context.response["Response Body"], field);
    const key = pathToCamelCase(field);
    const resolvedCount = resolveVariable(count)
    expect(context.vars[key].length).toBeLessThan(resolvedCount);
  },
);

Then(
  "User expects that response has {string} field that contains {string} value",
  async (field, value) => {
      extractVarsFromResponse(context.response["Response Body"], field);
      const key = pathToCamelCase(field);
      expect(String(context.vars[key])).toContain(resolveVariable(value));
  },
);


Then('User expects that response has {string} header with {string} value',   async (field, value) => {
      extractVarsFromResponse(context.response["Response Headers"], field);
      const key = pathToCamelCase(field);
      expect(String(context.vars[key])).toBe(resolveVariable(value));
})

Then(
  "User expects that response does not have {string} field with {string} value",
  async (field, value) => {
      extractVarsFromResponse(context.response["Response Body"], field);
      const key = pathToCamelCase(field);
      expect(String(context.vars[key])).not.toBe(resolveVariable(value));
  },
);
