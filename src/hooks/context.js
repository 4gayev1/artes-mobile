class Context {
  constructor() {
    this.session = undefined; // WebdriverIO (Appium) session of the running scenario, when one is open
    this.device = undefined; // { id, name, platform, type, osVersion, ... }
    this.platform = undefined; // "android" | "ios" | undefined (no device in this run)
    this.appId = undefined;
    this.request = undefined;
    this.response = undefined;
    this.pickle = undefined;
    this.step = undefined;
    this.pickleResult = undefined;
    this.vars = undefined;
  }

  /**
   * The Appium session for custom steps. Scenarios with only API steps don't open a session;
   * if a custom step uses context.driver anyway, the session is opened on its first command.
   */
  get driver() {
    if (this.session) return this.session;
    if (!this.device) return undefined;

    return new Proxy(
      {},
      {
        get(_, prop) {
          if (prop === "then") return undefined; // not a promise
          return async (...args) => {
            const { ensureDriver } = require("../helper/contextManager/driverManager");
            const driver = await ensureDriver();
            const value = driver[prop];
            return typeof value === "function" ? value.apply(driver, args) : value;
          };
        },
      },
    );
  }

  set driver(value) {
    this.session = value;
  }
}

const context = new Context();

module.exports = {
  context,
};
