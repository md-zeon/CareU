/** Contract and behavior tests for the platform-wide prototype theme scope. */
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  EMPTY_PROTOTYPE_THEME_OVERRIDES,
  getPrototypeThemeOverrides,
  getServerPrototypeThemeOverrides,
  normalizeThemeOverrides,
  platformThemeCssVars,
  publishPrototypeThemeOverrides,
  subscribePrototypeThemeOverrides,
  themeOverridesFromPersistedValue,
} from "../lib/store/admin/prototype-theme.ts";

function source(path: string): string {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

describe("prototype theme bridge", () => {
  test("normalizes persisted overrides to known, CSS-safe tokens only", () => {
    assert.deepEqual(
      normalizeThemeOverrides({
        "--primary": "#6d5efc",
        "--radius": "4px",
        "--evil": "red",
        "--background": "expression(bad)",
      }),
      { "--primary": "#6d5efc", "--radius": "4px" },
    );
    assert.deepEqual(EMPTY_PROTOTYPE_THEME_OVERRIDES, {});
    assert.deepEqual(getServerPrototypeThemeOverrides(), {});
  });

  test("reads only the theme slice from the versioned content store payload", () => {
    const persisted = JSON.stringify({
      state: {
        themeSetting: {
          overrides: { "--primary": "#6d5efc", "--evil": "red" },
        },
      },
      version: 1,
    });
    assert.deepEqual(themeOverridesFromPersistedValue(persisted), { "--primary": "#6d5efc" });
    assert.deepEqual(themeOverridesFromPersistedValue("not json"), {});
    assert.deepEqual(themeOverridesFromPersistedValue(null), {});
  });

  test("platform style omits canonical defaults so dark tokens stay in control", () => {
    const style = platformThemeCssVars({
      "--primary": "oklch(0.52 0.14 265)",
      "--card": "oklch(1 0 0)",
      "--radius": "0.75rem",
    });
    assert.equal(style["--primary"], "oklch(0.52 0.14 265)");
    assert.equal(style["--radius"], "0.75rem");
    assert.equal(style["--card"], undefined);
  });

  test("publishing a theme notifies narrow subscribers with the sanitized snapshot", () => {
    const seen: unknown[] = [];
    const unsubscribe = subscribePrototypeThemeOverrides(() => {
      seen.push(getPrototypeThemeOverrides());
    });
    try {
      publishPrototypeThemeOverrides({ "--primary": "#6d5efc", "--evil": "red" });
      assert.deepEqual(seen.at(-1), { "--primary": "#6d5efc" });
      assert.deepEqual(getPrototypeThemeOverrides(), { "--primary": "#6d5efc" });
      publishPrototypeThemeOverrides({ "--primary": "#6d5efc" });
      assert.equal(seen.length, 1, "identical override maps must not notify subscribers");
    } finally {
      publishPrototypeThemeOverrides(EMPTY_PROTOTYPE_THEME_OVERRIDES);
      unsubscribe();
    }
    assert.deepEqual(getPrototypeThemeOverrides(), {});
  });
});

describe("prototype theme scope architecture", () => {
  test("locale layout mounts the theme scope without mounting the content store", () => {
    const layout = source("../app/[locale]/layout.tsx");
    assert.match(layout, /<PrototypeThemeScope>/);
    assert.match(layout, /<\/PrototypeThemeScope>/);
    assert.equal(layout.includes("ContentStoreProvider"), false);
  });

  test("theme scope is a narrow client boundary with no content-store dependencies", () => {
    const wrapper = source("../components/prototype/PrototypeThemeScope.tsx");
    assert.match(wrapper, /"use client"/);
    assert.match(wrapper, /useSyncExternalStore/);
    assert.match(wrapper, /data-prototype-theme-scope/);
    assert.match(wrapper, /className="contents"/);
    for (const forbidden of [
      "ContentStoreProvider",
      "useContentStoreState",
      "useContentStoreApi",
      "isomorphic-dompurify",
      "createContentStore",
    ]) {
      assert.equal(wrapper.includes(forbidden), false, `${forbidden} must stay out of the global wrapper`);
    }
  });

  test("theme bridge itself stays free of DOMPurify and the full content store", () => {
    const bridge = source("../lib/store/admin/prototype-theme.ts");
    assert.equal(bridge.includes("isomorphic-dompurify"), false);
    assert.equal(bridge.includes("createContentStore"), false);
    assert.match(bridge, /CONTENT_STORAGE_KEY/);
  });

  test("admin theme actions publish the applied override map", () => {
    const store = source("../lib/store/admin/content-store.ts");
    const publishes = [...store.matchAll(/publishThemeChange\(setting\.overrides\)/g)].length;
    assert.ok(publishes >= 3, `expected apply, restore-version and restore-default to publish, saw ${publishes}`);
    assert.match(store, /publishPrototypeThemeOverrides\(overrides\)/);
  });

  test("storefront preview keeps content overlays but no longer applies theme variables", () => {
    const preview = source("../components/storefront/content/ContentPrototypePreview.tsx");
    assert.match(preview, /ContentStoreProvider/);
    assert.match(preview, /PreviewOverlay/);
    assert.equal(preview.includes("themePreviewStyle"), false);
    assert.equal(preview.includes("style={style}"), false);
  });
});
