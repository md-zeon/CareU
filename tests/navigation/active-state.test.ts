import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  findActiveRoute,
  matchesNavigationPath,
  navigationAncestorRouteIds,
  normalizePathname,
} from "../../lib/navigation/active-state.ts";
import { navigationMatchTemplates, navigationRegistry } from "../../lib/navigation/registry.ts";

const storefront = navigationRegistry.filter((entry) => entry.area === "storefront");
const seller = navigationRegistry.filter((entry) => entry.area === "seller");

describe("navigation active state", () => {
  test("normalizes locale, trailing slash, query and hash", () => {
    assert.equal(normalizePathname("/bn/seller/listings/?status=active#top", "bn"), "/seller/listings");
    assert.equal(normalizePathname("shop/", "en"), "/shop");
    assert.equal(normalizePathname("/", "en"), "/");
  });

  test("exact and prefix matching respect segment boundaries", () => {
    assert.equal(matchesNavigationPath("/seller", "exact", "/bn/seller", "bn"), true);
    assert.equal(matchesNavigationPath("/seller", "exact", "/bn/seller/listings", "bn"), false);
    assert.equal(matchesNavigationPath("/seller/listings", "prefix", "/en/seller/listings/list-1", "en"), true);
    assert.equal(matchesNavigationPath("/seller/listings", "prefix", "/en/seller/listings-archive", "en"), false);
  });

  test("longest prefix wins over a shorter parent route", () => {
    const active = findActiveRoute(seller, [], "/en/seller/orders/ship-4", "en");
    assert.equal(active, "seller-orders");
  });

  test("templates match dynamic detail routes and resolve their parent", () => {
    const active = findActiveRoute(storefront, navigationMatchTemplates, "/bn/account/orders/CU-1001", "bn");
    assert.equal(active, "order-detail-template");

    const ancestors = navigationAncestorRouteIds(active, storefront, navigationMatchTemplates);
    assert.ok(ancestors.includes("storefront-orders"));
  });

  test("parent chains walk more than one level for nested seller pages", () => {
    const ancestors = navigationAncestorRouteIds("seller-listing-detail-template", seller, navigationMatchTemplates);
    assert.ok(ancestors.includes("seller-listings"));
  });
});
