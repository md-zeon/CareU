import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

import {
  canAccessContentArea,
  CONTENT_AREAS,
} from "../../lib/mock/platform-admin/content/index.ts";
import { guardNavigationAction } from "../../lib/navigation/store.ts";
import { NAVIGATION_STORAGE_VERSION } from "../../lib/navigation/store-types.ts";

function source(relative: string): string {
  return readFileSync(new URL(relative, import.meta.url), "utf8");
}

describe("navigation editor boundary", () => {
  test("the editor mounts its own store provider behind the content persona gate", () => {
    const editor = source("../../components/admin/content/ContentNavigationView.tsx");
    assert.match(editor, /<ContentPersonaGate[^>]*area="navigation"/);
    assert.match(editor, /<NavigationStoreProvider>/);
    assert.match(editor, /resolveNavigation\(/);
  });

  test("the locale layout keeps only the published config bridge", () => {
    const layout = source("../../app/[locale]/layout.tsx");
    assert.match(layout, /<NavigationConfigScope>/);
    assert.equal(layout.includes("NavigationStoreProvider"), false);
  });

  test("the content workspace exposes a fixed navigation route", () => {
    assert.ok(CONTENT_AREAS.includes("navigation"));
    const hub = source("../../components/admin/content/ContentHubView.tsx");
    assert.match(hub, /path: "\/admin\/content\/navigation"/);
    const page = source("../../app/[locale]/(admin)/admin/content/navigation/page.tsx");
    assert.match(page, /contentAreaMetadata\("navigation"\)/);
  });

  test("only platform content roles can enter the navigation area", () => {
    assert.equal(canAccessContentArea("persona-platform-super-admin", "navigation"), true);
    assert.equal(canAccessContentArea("persona-platform-admin", "navigation"), true);
    assert.equal(canAccessContentArea("persona-platform-catalog", "navigation"), false);
    assert.equal(canAccessContentArea("persona-platform-support", "navigation"), false);
    assert.equal(canAccessContentArea("persona-platform-finance", "navigation"), false);
  });

  test("the editor guard rejects a persona that does not own the store", () => {
    const state = {
      version: NAVIGATION_STORAGE_VERSION,
      published: {},
      draft: {},
      activity: [],
      personaId: "persona-platform-admin",
      notice: null,
    };
    assert.equal(
      guardNavigationAction(state, "persona-platform-admin", "publish_navigation_draft"),
      null,
    );
    assert.equal(
      guardNavigationAction(state, "persona-platform-catalog", "publish_navigation_draft")?.error.code,
      "forbidden",
    );
  });
});
