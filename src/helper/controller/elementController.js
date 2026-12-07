const { context } = require("../../hooks/context");
const path = require("path");
const { MobileLocator } = require("./mobileLocator");

let elements = {};

function addElements(newElements) {
  elements = { ...elements, ...newElements };
}

/**
 * Looks the name up in the POM files.
 * A POM entry can be:
 *   "login_button": "accessibility=Login"
 *   "login_button": { "selector": "accessibility=Login", "waitTime": 5 }
 *   "login_button": { "android": "id=login", "ios": "accessibility=Login" }
 *   "login_button": ["accessibility=Login", "text=Login"]   (tried in order)
 * When the name is not in the POM, the name itself is used as the selector.
 */
function lookup(name) {
  const entry = elements?.[name];

  if (entry === undefined) return name;

  if (entry && typeof entry === "object" && !Array.isArray(entry)) {
    const platformValue = context.platform ? entry[context.platform] : undefined;
    if (platformValue !== undefined) return platformValue;
    if (entry.selector !== undefined) return entry.selector;
  }

  return entry;
}

function getSelector(name) {
  name = resolveVariable(name);
  return resolveVariable(lookup(name));
}

function getElement(name) {
  name = resolveVariable(name);

  const raw = resolveVariable(lookup(name));
  const selectors = (Array.isArray(raw) ? raw : [raw]).filter(
    (s) => typeof s === "string" && s.trim() !== "",
  );

  if (selectors.length === 0) {
    throw new Error(
      `"${name}" is not a valid element. Define it in a POM file as a selector string, e.g. "accessibility=Login".`,
    );
  }

  const waitTime = elements?.[name]?.waitTime;

  return new MobileLocator(selectors, {
    name,
    timeout: waitTime ? Number(waitTime) * 1000 : undefined,
  });
}

function normalizeCrossplatformPath(inputPath) {
  return path.normalize(inputPath.replace(/\\/g, "/"));
}

function pathToCamelCase(path) {
  const cleaned = path.replace(/\[(\d+)\]/g, "_$1");
  const parts = cleaned.split(".");
  return parts
    .map((part, index) => {
      if (index === 0) return part;
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join("");
}

function extractVarsFromResponse(responseBody, vars, customVarNames) {
  function getValueByPath(obj, path) {
    if (typeof obj === "string") return obj;

    const keys = path.split(".").flatMap((key) => {
      const arrayMatch = key.match(/^([^\[]+)\[(\d+)\]$/);
      if (arrayMatch) {
        return [arrayMatch[1], parseInt(arrayMatch[2])];
      }
      return [key];
    });

    let current = obj;
    for (const key of keys) {
      if (current == null) return undefined;

      if (typeof key === "number") {
        if (!Array.isArray(current)) return undefined;
        current = current[key];
      } else if (typeof current === "object" && key in current) {
        current = current[key];
      } else {
        return undefined;
      }
    }

    return current;
  }

  const varPaths = vars.split(",").map((v) => v.trim());
  let customNames = [];

  if (!customVarNames) {
    customNames = varPaths.map(pathToCamelCase);
  } else if (typeof customVarNames === "string") {
    customNames = customVarNames.split(",").map((n) => n.trim());
  } else if (Array.isArray(customVarNames)) {
    customNames = customVarNames;
  } else {
    throw new Error("customVarNames must be a string or an array");
  }

  if (customNames.length !== varPaths.length) {
    customNames = varPaths.map(pathToCamelCase);
  }

  varPaths.forEach((path, index) => {
    const value = getValueByPath(responseBody, path);
    if (value !== undefined) {
      saveVar(value, customNames[index], path);
    }
  });
}

function saveVar(value, customName, path) {
  if (!customName) {
    const flatKey = path
      .split(".")
      .map((part, i) =>
        i === 0 ? part : part[0].toUpperCase() + part.slice(1),
      )
      .join("");

    context.vars[flatKey] = value;
  } else {
    context.vars[customName] = value;
  }
}

function resolveVariable(template) {
  if (typeof template === "string") {
    return template.replace(/{{\s*(\w+)\s*}}/g, (_, varName) => {
      let value = context.vars?.[varName];

      if (value !== undefined) {
        if (typeof value !== "string") {
          try {
            value = JSON.stringify(value);
          } catch {
            value = String(value);
          }
        }

        return value
          .replace(/\n/g, "\\n")
          .replace(/\r/g, "\\r")
          .replace(/\t/g, "\\t");
      }

      return `{{${varName}}}`;
    });
  }

  if (Array.isArray(template)) {
    return template.map((item) => resolveVariable(item));
  }

  if (template && typeof template === "object") {
    const result = {};
    for (const key in template) {
      result[key] = resolveVariable(template[key]);
    }
    return result;
  }

  return template;
}

module.exports = {
  getElement,
  addElements,
  getSelector,
  extractVarsFromResponse,
  pathToCamelCase,
  normalizeCrossplatformPath,
  saveVar,
  resolveVariable,
};
