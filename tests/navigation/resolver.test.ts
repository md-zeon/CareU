import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { navigationRegistry } from "../../lib/navigation/registry.ts";
import { EMPTY_NAVIGATION_CONFIG, resolveNavigation } from "../../lib/navigation/resolver.ts";
import type { NavigationConfig } from "../../lib/navigation/types.ts";

const guest = { id: "guest", journeyScope: "guest" };
const customer = { id: "customer", mockPersonaId: "persona-customer", journeyScope: "customer" };
const sellerStaff = { id: "seller-staff", mockPersonaId: "persona-seller-staff", journeyScope: "seller" };
const firstParty = { id: "careu-shop-staff", mockPersonaId: "persona-careu-shop-staff", journeyScope: "seller" };
const admin = {
  id: "platform-admin",
  mockPersonaId: "persona-platform-admin",
  platformRole: "platform_admin",
  journeyScope: "platform",
};
const catalogStaff = {
  id: "platform-catalog",
  mockPersonaId: "persona-platform-catalog",
  platformRole: "catalogue_pricing",
  journeyScope: "platform",
};

function resolve(config: NavigationConfig = EMPTY_NAVIGATION_CONFIG) {
  return resolveNavigation.bind(null, navigationRegistry, config);
}

describe("navigation resolver", () => {
  test("uses registry defaults with an empty config", () => {
    const result = resolve()(guest, "storefront", "/en/shop", "en", ["header"]);
    const shop = result.items.find((item) => item.routeId === "storefront-shop");
    assert.ok(shop);
    assert.deepEqual(shop.labelDescriptor, { kind: "message", key: "Navigation.labels.shop" });
    assert.equal(shop.icon, "store");
    assert.equal(shop.active, true);
  });

  test("filters by area and surface", () => {
    const result = resolve()(guest, "storefront", "/en/shop", "en", ["footer"]);
    assert.ok(result.items.every((item) => item.surfaces.includes("footer")));
    assert.ok(result.items.some((item) => item.routeId === "footer-shop"));
    assert.ok(!result.items.some((item) => item.routeId === "storefront-cart"));
  });

  test("applies validated presentation overrides", () => {
    const config: NavigationConfig = {
      "storefront-cart": {
        label: { kind: "literal", en: "Basket", bn: "ঝুড়ি" },
        order: 7,
        group: "account",
        enabled: true,
        icon: "shield",
      },
    };
    const result = resolve(config)(guest, "storefront", "/en/cart", "en", ["header"]);
    const cart = result.items.find((item) => item.routeId === "storefront-cart");
    assert.ok(cart);
    assert.deepEqual(cart.labelDescriptor, { kind: "literal", en: "Basket", bn: "ঝুড়ি" });
    assert.equal(cart.group, "account");
    assert.equal(cart.icon, "shield");
    assert.equal(cart.active, true);
  });

  test("ignores unknown routes and invalid overrides entry by entry", () => {
    const config = {
      "route-that-does-not-exist": { enabled: false },
      "storefront-shop": { icon: "not-an-icon" },
      "storefront-support": { label: { kind: "literal", en: "Help", bn: "" } },
    } as unknown as NavigationConfig;
    const result = resolve(config)(guest, "storefront", "/en/shop", "en", ["header"]);
    const shop = result.items.find((item) => item.routeId === "storefront-shop");
    const support = result.items.find((item) => item.routeId === "storefront-support");
    assert.equal(shop?.icon, "store");
    assert.deepEqual(support?.labelDescriptor, { kind: "message", key: "Navigation.labels.support" });
  });

  test("a locked public link cannot be hidden by config", () => {
    const result = resolve({ "footer-shop": { enabled: false } })(
      guest,
      "storefront",
      "/en/shop",
      "en",
      ["footer"],
    );
    assert.ok(result.items.some((item) => item.routeId === "footer-shop"));
  });

  test("persona gates are reapplied after presentation overrides", () => {
    const config: NavigationConfig = {
      "seller-apply": { enabled: true },
      "seller-earnings": { enabled: true },
    };
    const staff = resolve(config)(sellerStaff, "seller", "/en/seller", "en", ["sidebar"]);
    assert.ok(!staff.items.some((item) => item.routeId === "seller-apply"));
    assert.ok(staff.items.some((item) => item.routeId === "seller-earnings"));

    const careu = resolve(config)(firstParty, "seller", "/en/seller", "en", ["sidebar"]);
    assert.ok(!careu.items.some((item) => item.routeId === "seller-earnings"));
  });

  test("admin role scopes allow only permitted areas", () => {
    const all = resolve()(admin, "admin", "/en/admin", "en", ["sidebar"]);
    assert.equal(all.items.length, 6);

    const catalog = resolve()(catalogStaff, "admin", "/en/admin", "en", ["sidebar"]);
    assert.deepEqual(
      catalog.items.map((item) => item.routeId),
      ["admin-overview", "admin-sellers", "admin-catalog"],
    );
  });

  test("an unknown persona sees only unrestricted destinations", () => {
    const result = resolve()("unknown-persona", "admin", "/en/admin", "en", ["sidebar"]);
    assert.equal(result.items.length, 0);
  });

  test("groups are ordered and nested routes mark their parent without a second page claim", () => {
    const result = resolve()(sellerStaff, "seller", "/en/seller/listings/list-shirt-urban", "en", ["sidebar"]);
    const listings = result.items.find((item) => item.routeId === "seller-listings");
    assert.equal(listings?.active, true);

    const customerResult = resolve()(customer, "storefront", "/en/account/orders/CU-1001", "en", ["account"]);
    const orders = customerResult.items.find((item) => item.routeId === "storefront-orders");
    assert.equal(orders?.active, false);
    assert.equal(orders?.parentActive, true);
    assert.equal(customerResult.activeRouteId, "order-detail-template");
  });
});
