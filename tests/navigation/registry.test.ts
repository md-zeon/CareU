import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { navigationGroupDefinition } from "../../lib/navigation/groups.ts";
import { navigationMatchTemplates, navigationRegistry } from "../../lib/navigation/registry.ts";
import {
  NAVIGATION_ICON_NAMES,
  NAVIGATION_SURFACES,
  type NavigationRegistryEntry,
} from "../../lib/navigation/types.ts";

const areas = ["storefront", "seller", "admin"] as const;

describe("navigation registry", () => {
  test("route IDs are unique and every entry carries the full contract", () => {
    const ids = navigationRegistry.map((entry) => entry.routeId);
    assert.equal(new Set(ids).size, ids.length);

    for (const entry of navigationRegistry) {
      assert.ok(entry.routeId.length > 0);
      assert.ok(areas.includes(entry.area));
      assert.ok(entry.href.startsWith("/"));
      assert.ok(entry.defaultLabelKey.startsWith("Navigation.labels."));
      assert.equal(typeof entry.groupOrder, "number");
      assert.equal(typeof entry.defaultOrder, "number");
      assert.equal(typeof entry.defaultEnabled, "boolean");
      assert.ok((NAVIGATION_ICON_NAMES as readonly string[]).includes(entry.approvedIcon));
      assert.ok(Array.isArray(entry.allowedScopes));
      assert.ok(["exact", "prefix"].includes(entry.match));
      assert.ok(Array.isArray(entry.surfaces));
      assert.ok(entry.surfaces.length > 0);
      assert.ok(entry.surfaces.every((surface) => (NAVIGATION_SURFACES as readonly string[]).includes(surface)));
      assert.ok(Array.isArray(entry.lockedPresentationFields));
      assert.ok(navigationGroupDefinition(entry.area, entry.defaultGroup));
    }
  });

  test("route targets never carry a locale prefix", () => {
    for (const entry of navigationRegistry) {
      assert.doesNotMatch(entry.href, /^\/(en|bn)(\/|$)/);
    }
  });

  test("public destinations lock enabled and href", () => {
    const publicEntries = navigationRegistry.filter((entry) => entry.area === "storefront");
    assert.ok(publicEntries.length > 0);
    for (const entry of publicEntries) {
      assert.ok(entry.lockedPresentationFields.includes("enabled"), entry.routeId);
      assert.ok(entry.lockedPresentationFields.includes("href"), entry.routeId);
    }
  });

  test("group order comes from the group definition", () => {
    for (const entry of navigationRegistry) {
      assert.equal(entry.groupOrder, navigationGroupDefinition(entry.area, entry.defaultGroup)?.order);
    }
  });

  test("baseline covers the three shell families", () => {
    const hrefs = new Set(navigationRegistry.map((entry) => entry.href));
    for (const href of [
      "/shop",
      "/support",
      "/seller",
      "/wishlist",
      "/cart",
      "/category/smartphones",
      "/policies/returns",
      "/seller/dashboard",
      "/admin/content",
    ]) {
      assert.ok(hrefs.has(href), `missing ${href}`);
    }
  });

  test("dynamic templates are active-state helpers, not registry destinations", () => {
    const registryIds = new Set(navigationRegistry.map((entry) => entry.routeId));
    assert.ok(navigationMatchTemplates.length > 0);
    for (const template of navigationMatchTemplates) {
      assert.ok(!registryIds.has(template.routeId));
      assert.match(template.href, /\{[^}]+\}/);
      assert.ok(registryIds.has(template.parentRouteId));
    }
  });

  test("admin destinations keep platform role scopes", () => {
    const adminEntries: NavigationRegistryEntry[] = navigationRegistry.filter((entry) => entry.area === "admin");
    assert.equal(adminEntries.length, 6);
    const contentEntry = adminEntries.find((entry) => entry.routeId === "admin-content");
    assert.deepEqual([...(contentEntry?.allowedScopes ?? [])], ["platform_admin"]);
  });
});
