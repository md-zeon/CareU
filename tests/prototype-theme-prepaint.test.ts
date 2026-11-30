/** Contract tests for applying the persisted prototype theme before first paint. */
import { existsSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import * as bridge from "../lib/store/admin/prototype-theme.ts";

const INIT_SCRIPT_PATH = new URL("../public/prototype-theme-init.js", import.meta.url);
const STORAGE_KEY = "careu.prototype.admin-content-v1";
const INIT_ATTRIBUTE = "data-prototype-theme-initializing";
const CANONICAL_PRIMARY = "oklch(0.511 0.086 186.391)";
const MINT_PRIMARY = "oklch(0.56 0.11 173)";

function initScript(): string {
  return existsSync(INIT_SCRIPT_PATH) ? readFileSync(INIT_SCRIPT_PATH, "utf8") : "";
}

function runInitScript(raw: string | null) {
  const attributes = new Map<string, string>();
  const styles = new Map<string, string>();
  const root = {
    setAttribute(name: string, value: string) {
      attributes.set(name, value);
    },
    removeAttribute(name: string) {
      attributes.delete(name);
    },
    getAttribute(name: string) {
      return attributes.get(name) ?? null;
    },
    style: {
      setProperty(name: string, value: string) {
        styles.set(name, value);
      },
      removeProperty(name: string) {
        styles.delete(name);
      },
      getPropertyValue(name: string) {
        return styles.get(name) ?? "";
      },
    },
  };
  const document = { documentElement: root };
  const localStorage = {
    getItem(key: string) {
      return key === STORAGE_KEY ? raw : null;
    },
  };
  new Function("document", "localStorage", initScript())(document, localStorage);
  return { attributes, styles };
}

function persisted(overrides: Record<string, string>): string {
  return JSON.stringify({
    state: { themeSetting: { overrides } },
    version: 1,
  });
}

describe("prototype theme pre-paint initialization", () => {
  test("pre-paint script exists and applies a persisted custom theme to the root", () => {
    assert.ok(existsSync(INIT_SCRIPT_PATH), "public/prototype-theme-init.js must be generated");
    const { attributes, styles } = runInitScript(persisted({ "--primary": MINT_PRIMARY }));
    assert.equal(attributes.get(INIT_ATTRIBUTE), "");
    assert.equal(styles.get("--primary"), MINT_PRIMARY);
  });

  test("pre-paint script ignores canonical, unknown and unsafe values", () => {
    const { styles } = runInitScript(
      persisted({
        "--primary": CANONICAL_PRIMARY,
        "--card": "javascript:alert(1)",
        "--evil": "#fff",
        "--radius": "0.75rem",
      }),
    );
    assert.deepEqual([...styles.entries()], [["--radius", "0.75rem"]]);
  });

  test("pre-paint script tolerates malformed JSON and non-object data", () => {
    const malformed = runInitScript("{not json");
    assert.equal(malformed.attributes.get(INIT_ATTRIBUTE), "");
    assert.deepEqual([...malformed.styles.entries()], []);

    const nonObject = runInitScript(persisted("not-an-object" as unknown as Record<string, string>));
    assert.deepEqual([...nonObject.styles.entries()], []);
  });

  test("normal transitions are suppressed while the init attribute is present", () => {
    const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
    assert.match(css, /\[data-prototype-theme-initializing\][\s\S]*transition:\s*none\s*!important/);
  });
});

describe("prototype theme runtime synchronization", () => {
  test("publishing mirrors custom values to the root and clears them on reset", () => {
    assert.equal(
      typeof (bridge as { applyPrototypeThemeToDocument?: unknown }).applyPrototypeThemeToDocument,
      "function",
      "bridge must keep the pre-paint root application in sync",
    );

    const attributes = new Map<string, string>();
    const styles = new Map<string, string>();
    const root = {
      setAttribute(name: string, value: string) {
        attributes.set(name, value);
      },
      removeAttribute(name: string) {
        attributes.delete(name);
      },
      style: {
        setProperty(name: string, value: string) {
          styles.set(name, value);
        },
        removeProperty(name: string) {
          styles.delete(name);
        },
      },
    };
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: { documentElement: root },
    });

    try {
      bridge.publishPrototypeThemeOverrides({ "--primary": MINT_PRIMARY });
      assert.equal(styles.get("--primary"), MINT_PRIMARY);
      bridge.publishPrototypeThemeOverrides({ "--primary": CANONICAL_PRIMARY });
      assert.equal(styles.has("--primary"), false);
    } finally {
      bridge.publishPrototypeThemeOverrides(bridge.EMPTY_PROTOTYPE_THEME_OVERRIDES);
      Reflect.deleteProperty(globalThis, "document");
    }
  });

  test("hydration completion clears the init attribute so normal transitions resume", () => {
    assert.equal(
      typeof (bridge as { completePrototypeThemeInitialization?: unknown }).completePrototypeThemeInitialization,
      "function",
      "bridge must expose a completion hook",
    );
    const attributes = new Map<string, string>([[INIT_ATTRIBUTE, ""]]);
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: {
        documentElement: {
          removeAttribute(name: string) {
            attributes.delete(name);
          },
        },
      },
    });
    try {
      (bridge as unknown as { completePrototypeThemeInitialization: () => void }).completePrototypeThemeInitialization();
      assert.equal(attributes.has(INIT_ATTRIBUTE), false);
    } finally {
      Reflect.deleteProperty(globalThis, "document");
    }
  });
});

describe("prototype theme pre-paint wiring", () => {
  test("locale layout mounts the generated script in the document head", () => {
    const layout = readFileSync(new URL("../app/[locale]/layout.tsx", import.meta.url), "utf8");
    assert.match(layout, /<head>[\s\S]*<PrototypeThemeInitScript\s*\/>/);
    assert.match(layout, /<html[\s\S]*suppressHydrationWarning/);
  });

  test("script component uses a parser-blocking same-origin script", () => {
    const component = readFileSync(
      new URL("../components/prototype/PrototypeThemeInitScript.tsx", import.meta.url),
      "utf8",
    );
    assert.match(component, /<script\s+src="\/prototype-theme-init\.js"\s*\/>/);
    assert.doesNotMatch(component, /next\/script|strategy=|async|defer/);
  });

  test("theme wrapper completes initialization after hydration", () => {
    const wrapper = readFileSync(
      new URL("../components/prototype/PrototypeThemeScope.tsx", import.meta.url),
      "utf8",
    );
    assert.match(wrapper, /completePrototypeThemeInitialization/);
  });
});
