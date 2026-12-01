import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

import {
  homeBreadcrumbDescriptor,
  localizedBreadcrumbItems,
  workspaceBreadcrumbItems,
} from "../../lib/navigation/breadcrumbs.ts";
import { navigationRegistry } from "../../lib/navigation/registry.ts";
import {
  EMPTY_NAVIGATION_CONFIG,
  resolveNavigation,
} from "../../lib/navigation/resolver.ts";
import { WORKSPACE_SIDEBAR_SURFACES } from "../../lib/navigation/surfaces.ts";
import type {
  ResolvedNavItem,
  ResolvedNavigation,
} from "../../lib/navigation/types.ts";

function label(en: string, bn: string) {
  return { en, bn };
}

function source(relativePath: string) {
  return readFileSync(new URL(relativePath, import.meta.url), "utf8");
}

function resolvedItem(routeId: string, href: string, key: string): ResolvedNavItem {
  return {
    routeId,
    href,
    labelDescriptor: { kind: "message", key },
    fallbackLabelKey: key,
    group: "selling",
    groupLabel: { kind: "message", key: "Navigation.groups.selling" },
    order: 0,
    icon: "package",
    active: false,
    parentActive: false,
    area: "seller",
    surfaces: WORKSPACE_SIDEBAR_SURFACES,
  };
}

describe("shared breadcrumbs", () => {
  test("AC-11 maps localized journey crumbs and unlinks the current page", () => {
    const crumbs = [
      { label: label("Home label", "হোম লেবেল"), href: "/" },
      {
        label: label("Shop all", "সব পণ্য"),
        href: "/shop",
        routeId: "storefront-shop",
      },
      {
        label: label("Phone", "ফোন"),
        href: "/product/phone",
        routeId: "catalogue-product-phone",
      },
    ];

    const items = localizedBreadcrumbItems(crumbs, "bn");

    assert.deepEqual(items[0], {
      labelDescriptor: homeBreadcrumbDescriptor(),
      href: "/",
      routeId: undefined,
    });
    assert.deepEqual(items[1], {
      labelDescriptor: { kind: "literal", en: "Shop all", bn: "সব পণ্য" },
      href: "/shop",
      routeId: "storefront-shop",
    });
    assert.deepEqual(items[2], {
      labelDescriptor: { kind: "literal", en: "Phone", bn: "ফোন" },
      href: undefined,
      routeId: "catalogue-product-phone",
    });
  });

  test("AC-11 uses the shared home label only for the locale root", () => {
    const localized = localizedBreadcrumbItems(
      [
        { label: label("Root", "মূল"), href: "/bn" },
        { label: label("Current", "বর্তমান") },
      ],
      "bn",
    );
    const nonRoot = localizedBreadcrumbItems(
      [
        { label: label("Admin", "অ্যাডমিন"), href: "/admin" },
        { label: label("Current", "বর্তমান") },
      ],
      "bn",
    );

    assert.deepEqual(localized[0]?.labelDescriptor, homeBreadcrumbDescriptor());
    assert.deepEqual(nonRoot[0]?.labelDescriptor, {
      kind: "literal",
      en: "Admin",
      bn: "অ্যাডমিন",
    });
  });

  test("AC-11 returns no workspace trail without an active route", () => {
    const navigation: ResolvedNavigation = {
      groups: [],
      items: [resolvedItem("seller-dashboard", "/seller/dashboard", "Navigation.labels.sellerDashboard")],
      activeRouteId: null,
    };

    assert.deepEqual(workspaceBreadcrumbItems(navigation), []);
  });

  test("AC-11 treats a template parent as the final unlinked crumb", () => {
    const parent = resolvedItem(
      "seller-listings",
      "/seller/listings",
      "Navigation.labels.listings",
    );
    const navigation: ResolvedNavigation = {
      groups: [],
      items: [parent],
      activeRouteId: "seller-listing-detail-template",
    };

    const items = workspaceBreadcrumbItems(navigation);

    assert.equal(items.length, 2);
    assert.deepEqual(items[0], {
      labelDescriptor: homeBreadcrumbDescriptor(),
      href: "/",
    });
    assert.deepEqual(items[1], {
      labelDescriptor: parent.labelDescriptor,
      href: undefined,
      routeId: "seller-listings",
    });
  });

  test("AC-11 consumes the resolved active item as the current crumb", () => {
    const navigation = resolveNavigation(
      navigationRegistry,
      EMPTY_NAVIGATION_CONFIG,
      "seller-owner",
      "seller",
      "/bn/seller/dashboard",
      "bn",
      WORKSPACE_SIDEBAR_SURFACES,
    );

    const items = workspaceBreadcrumbItems(navigation);
    const current = items.at(-1);

    assert.equal(navigation.activeRouteId, "seller-dashboard");
    assert.deepEqual(items[0], {
      labelDescriptor: homeBreadcrumbDescriptor(),
      href: "/",
    });
    assert.equal(current?.routeId, "seller-dashboard");
    assert.equal(current?.href, undefined);
  });

  test("AC-11 renders one nav landmark, localized links and a final page claim", () => {
    const component = source("../../components/navigation/Breadcrumbs.tsx");

    assert.ok(component.includes('<nav aria-label={label}'));
    assert.ok(component.includes("<ol"));
    assert.ok(component.includes('aria-current={isLast ? "page" : undefined}'));
    assert.ok(component.includes("withLocale(locale, item.href)"));
    assert.ok(component.includes("item.href && !isLast"));
    assert.ok(component.includes("visibleOnPhone = isLast || index === last - 1"));
    assert.ok(component.includes('data-mobile-hidden={visibleOnPhone ? undefined : "true"}'));
  });

  test("AC-11 hides earlier crumbs on phone through the shared CSS rule", () => {
    const css = source("../../app/globals.css");

    assert.ok(css.includes('.breadcrumb-item[data-mobile-hidden="true"]'));
    assert.ok(css.includes("@media (min-width: 40rem)"));
  });

  test("AC-11 routes every journey and workspace consumer through the shared component", () => {
    const consumers = [
      "../../components/storefront/product/ProductBreadcrumbs.tsx",
      "../../components/storefront/browse/BrowseBreadcrumbs.tsx",
      "../../components/support/SupportBreadcrumbs.tsx",
    ];
    const workspaces = [
      "../../components/seller/SellerShell.tsx",
      "../../components/admin/AdminShell.tsx",
    ];

    for (const path of consumers) {
      const text = source(path);
      assert.ok(text.includes("localizedBreadcrumbItems"), `missing adapter in ${path}`);
      assert.ok(text.includes("from \"@/components/navigation/Breadcrumbs\""), `missing shared component in ${path}`);
    }

    for (const path of workspaces) {
      const text = source(path);
      assert.ok(text.includes("workspaceBreadcrumbItems"), `missing adapter in ${path}`);
      assert.ok(text.includes("from \"@/components/navigation/Breadcrumbs\""), `missing shared component in ${path}`);
    }
  });

  test("AC-14 keeps breadcrumb and shell copy bilingual", () => {
    const en = JSON.parse(
      source("../../lib/i18n/messages/en.json"),
    ) as { Navigation: { shell: Record<string, string>; breadcrumbs: Record<string, string> } };
    const bn = JSON.parse(
      source("../../lib/i18n/messages/bn.json"),
    ) as { Navigation: { shell: Record<string, string>; breadcrumbs: Record<string, string> } };

    for (const key of ["breadcrumbs", "skipToMain"] as const) {
      assert.ok(en.Navigation.shell[key], `missing English shell key: ${key}`);
      assert.ok(bn.Navigation.shell[key], `missing Bangla shell key: ${key}`);
    }

    assert.ok(en.Navigation.breadcrumbs.home);
    assert.ok(bn.Navigation.breadcrumbs.home);
    assert.notEqual(en.Navigation.breadcrumbs.home, bn.Navigation.breadcrumbs.home);
    assert.deepEqual(homeBreadcrumbDescriptor(), {
      kind: "message",
      key: "Navigation.breadcrumbs.home",
    });
  });
});
