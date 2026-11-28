/** Focused regression tests for the platform catalog, pricing and stock prototype. */
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CATALOG_ACTIONS,
  CATALOG_AREAS,
  CATALOG_FILTERS,
  CATALOG_PAGE_SIZE,
  CATALOG_REASON_CODES,
  CATALOG_SORTS,
  CATALOG_STOCK_REASONS,
  PLATFORM_PERSONA_IDS,
  canAccessCatalogArea,
  canPerformCatalogAction,
  catalogFixtureAlerts,
  catalogFixtureCategories,
  catalogFixtureMovements,
  catalogFixtureProducts,
  catalogFixtureReceipts,
  catalogFixtureVariants,
  getAlertPage,
  getCategoryPage,
  getMovementPage,
  getProductPage,
  getReceiptPage,
  getStockState,
  getVariantPage,
  parseCatalogArea,
  parseCatalogFilter,
  parseCatalogPage,
  parseCatalogScenario,
  parseCatalogSort,
  reasonCodesForAction,
  roleKeyForPlatformPersona,
  type CatalogActionId,
  type CatalogActivityEvent,
  type CatalogReasonCode,
} from "../lib/mock/platform-admin/catalog/index.ts";
import type { ScenarioResult } from "../lib/mock/types.ts";
import { bdtToPoisha } from "../lib/money/index.ts";
import {
  CATALOG_MESSAGE_KEYS,
  CATALOG_VALIDATION_MESSAGE_KEYS,
} from "../lib/store/admin/catalog-message-keys.ts";
import {
  catalogLocaleSchema,
  createAdjustStockSchema,
  createCatalogCategorySchema,
  createCatalogReasonSchema,
  createRecordReceiptSchema,
  createSetPriceSchema,
  storedCatalogStateSchema,
} from "../lib/store/admin/catalog-schemas.ts";

function readMessages(locale: string): Record<string, unknown> {
  return JSON.parse(readFileSync(new URL(`../lib/i18n/messages/${locale}.json`, import.meta.url), "utf8"));
}

function resolveMessage(catalog: Record<string, unknown>, key: string): unknown {
  return key.split(".").reduce<unknown>((value, part) => {
    if (!value || typeof value !== "object") return undefined;
    return (value as Record<string, unknown>)[part];
  }, catalog);
}

const storageEntries = new Map<string, string>();
const testLocalStorage = {
  getItem: (key: string) => storageEntries.get(key) ?? null,
  setItem: (key: string, value: string) => void storageEntries.set(key, value),
  removeItem: (key: string) => void storageEntries.delete(key),
};
(globalThis as { window?: unknown }).window = { localStorage: testLocalStorage };

const dynamicCatalogKeys = [
  "catalog.hub.eyebrow",
  "catalog.hub.title",
  "catalog.hub.intro",
  "catalog.state.loading",
  "catalog.state.emptyTitle",
  "catalog.state.emptyMessage",
  "catalog.state.errorTitle",
  "catalog.state.refresh",
  "catalog.state.successTitle",
  "catalog.state.successMessage",
  "catalog.state.staleTitle",
  "catalog.state.staleMessage",
  "catalog.state.validationMessage",
  "catalog.list.filterLabel",
  "catalog.list.filterAll",
  "catalog.list.previous",
  "catalog.list.next",
  "catalog.list.pageLabel",
  ...CATALOG_AREAS.flatMap((area) => [`catalog.area.${area}.label`, `catalog.area.${area}.description`]),
  ...CATALOG_ACTIONS.map((action) => `catalog.action.${action}`),
  ...CATALOG_FILTERS.filter((filter) => filter !== "all").map((filter) => `catalog.status.${filter}`),
  ...CATALOG_STOCK_REASONS.map((reason) => `catalog.status.${reason}`),
  ...["in_stock", "low_stock", "out_of_stock"].map((state) => `catalog.status.${state}`),
  ...CATALOG_SORTS.map((sort) => `catalog.list.sort.${sort}`),
  ...CATALOG_REASON_CODES.map((code) => `catalog.reason.${code}`),
  ...["text", "number", "select"].map((valueType) => `catalog.form.valueType.${valueType}`),
  ...["commission", "tax", "pending", "firstParty"].map((kind) => `catalog.policy.${kind}`),
  ...PLATFORM_PERSONA_IDS.map((personaId) => `catalog.actor.${personaId}`),
];

function expectPage<T>(result: ScenarioResult<T>): T {
  assert.ok(result.data, "expected scenario page data");
  return result.data;
}

function firstReason(action: CatalogActionId): CatalogReasonCode {
  const [code] = reasonCodesForAction(action);
  assert.ok(code, `expected at least one reason code for ${action}`);
  return code;
}

function expectOneEvent(
  activity: CatalogActivityEvent[],
  before: number,
  action: CatalogActivityEvent["action"],
  actorPersonaId: string,
  reasonCode: CatalogReasonCode,
): void {
  assert.equal(activity.length, before + 1);
  const last = activity.at(-1);
  assert.ok(last);
  assert.equal(last.action, action);
  assert.equal(last.actorPersonaId, actorPersonaId);
  assert.equal(last.reasonCode, reasonCode);
}

describe("Catalog bilingual message keys", () => {
  for (const locale of ["en", "bn"]) {
    test(`${locale} catalog contains every catalog message`, () => {
      const catalog = readMessages(locale);
      const keys = [
        ...Object.values(CATALOG_MESSAGE_KEYS),
        ...Object.values(CATALOG_VALIDATION_MESSAGE_KEYS),
        ...dynamicCatalogKeys,
      ];
      for (const key of keys) {
        const fullKey = `Admin.${key}`;
        const value = resolveMessage(catalog, fullKey);
        assert.equal(typeof value, "string", `Missing ${fullKey} in ${locale}`);
        assert.ok((value as string).length > 0, `Empty ${fullKey} in ${locale}`);
      }
    });
  }
});

describe("Catalog getters and query parsing", () => {
  test("unknown query values fall back to safe defaults", () => {
    assert.equal(parseCatalogScenario("not_a_scenario"), "default");
    assert.equal(parseCatalogScenario(undefined), "default");
    assert.equal(parseCatalogScenario("stale"), "stale");
    assert.equal(parseCatalogFilter("not_a_filter"), "all");
    assert.equal(parseCatalogFilter("low_stock"), "low_stock");
    assert.equal(parseCatalogSort("not_a_sort"), "newest");
    assert.equal(parseCatalogSort("name"), "name");
    assert.equal(parseCatalogPage("0"), 1);
    assert.equal(parseCatalogPage("-2"), 1);
    assert.equal(parseCatalogPage("abc"), 1);
    assert.equal(parseCatalogPage("3"), 3);
    assert.equal(parseCatalogArea("not_an_area"), null);
    assert.equal(parseCatalogArea(undefined), null);
    assert.equal(parseCatalogArea("inventory"), "inventory");
  });

  test("category pages clamp out-of-range pages and drop unsupported filters", () => {
    const first = expectPage(getCategoryPage(catalogFixtureCategories, { locale: "en", page: 1 }));
    assert.equal(CATALOG_PAGE_SIZE, 8);
    assert.equal(first.rows.length, 8);
    assert.equal(first.totalRows, 10);
    assert.equal(first.totalPages, 2);

    const last = expectPage(getCategoryPage(catalogFixtureCategories, { locale: "en", page: 99 }));
    assert.equal(last.page, 2);
    assert.equal(last.rows.length, 2);

    const fallback = expectPage(getCategoryPage(catalogFixtureCategories, { locale: "en", filter: "open" }));
    assert.equal(fallback.filter, "all");
    assert.equal(fallback.totalRows, 10);
  });

  test("product pages clamp to the only page and drop unsupported filters", () => {
    const first = expectPage(getProductPage(catalogFixtureProducts, { locale: "bn", page: 1 }));
    assert.equal(first.rows.length, catalogFixtureProducts.length);
    assert.equal(first.totalRows, 6);
    assert.equal(first.totalPages, 1);

    const clamped = expectPage(
      getProductPage(catalogFixtureProducts, { locale: "en", page: 99, filter: "archived" }),
    );
    assert.equal(clamped.page, 1);
    assert.equal(clamped.filter, "all");
    assert.equal(clamped.totalRows, 6);
  });

  test("receipt pages clamp to the last page and drop unsupported filters", () => {
    const first = expectPage(getReceiptPage(catalogFixtureReceipts, { locale: "en", page: 1 }));
    assert.equal(first.rows.length, 8);
    assert.equal(first.totalRows, 12);
    assert.equal(first.totalPages, 2);

    const last = expectPage(getReceiptPage(catalogFixtureReceipts, { locale: "en", page: 99 }));
    assert.equal(last.page, 2);
    assert.equal(last.rows.length, 4);

    const fallback = expectPage(getReceiptPage(catalogFixtureReceipts, { locale: "en", filter: "low_stock" }));
    assert.equal(fallback.filter, "all");
    assert.equal(fallback.totalRows, 12);
  });

  test("variant pages filter by stock state and clamp out-of-range pages", () => {
    const all = expectPage(getVariantPage(catalogFixtureVariants, { locale: "en", page: 99 }));
    assert.equal(all.page, 1);
    assert.equal(all.totalRows, 8);
    assert.equal(all.filter, "all");

    const lowStock = expectPage(getVariantPage(catalogFixtureVariants, { locale: "en", filter: "low_stock" }));
    assert.equal(lowStock.totalRows, 3);
    const outOfStock = expectPage(getVariantPage(catalogFixtureVariants, { locale: "en", filter: "out_of_stock" }));
    assert.equal(outOfStock.totalRows, 1);

    const fallback = expectPage(getVariantPage(catalogFixtureVariants, { locale: "en", filter: "archived" }));
    assert.equal(fallback.filter, "all");
    assert.equal(fallback.totalRows, 8);
  });

  test("movement pages only support the all filter and clamp out-of-range pages", () => {
    const first = expectPage(getMovementPage(catalogFixtureMovements, { locale: "en", page: 1 }));
    assert.equal(first.rows.length, 8);
    assert.equal(first.totalRows, 16);
    assert.equal(first.totalPages, 2);

    const last = expectPage(getMovementPage(catalogFixtureMovements, { locale: "en", page: 99 }));
    assert.equal(last.page, 2);
    assert.equal(last.rows.length, 8);

    const fallback = expectPage(getMovementPage(catalogFixtureMovements, { locale: "en", filter: "open" }));
    assert.equal(fallback.filter, "all");
    assert.equal(fallback.totalRows, 16);
  });

  test("alert pages filter by status and drop unsupported filters", () => {
    const all = expectPage(getAlertPage(catalogFixtureAlerts, { locale: "en", page: 99 }));
    assert.equal(all.page, 1);
    assert.equal(all.totalRows, 8);

    const open = expectPage(getAlertPage(catalogFixtureAlerts, { locale: "en", filter: "open" }));
    assert.equal(open.totalRows, 5);
    const resolved = expectPage(getAlertPage(catalogFixtureAlerts, { locale: "en", filter: "resolved" }));
    assert.equal(resolved.totalRows, 3);

    const fallback = expectPage(getAlertPage(catalogFixtureAlerts, { locale: "en", filter: "active" }));
    assert.equal(fallback.filter, "all");
    assert.equal(fallback.totalRows, 8);
  });
});

describe("Catalog persona scope", () => {
  test("platform admin sees every area and action", () => {
    for (const area of CATALOG_AREAS) {
      assert.equal(canAccessCatalogArea("platform_admin", area), true);
    }
    for (const action of CATALOG_ACTIONS) {
      assert.equal(canPerformCatalogAction("platform_admin", action), true);
    }
  });

  test("catalogue staff manage catalogue but not procurement or stock", () => {
    assert.equal(canAccessCatalogArea("catalogue_pricing", "products"), true);
    assert.equal(canAccessCatalogArea("catalogue_pricing", "categories"), true);
    assert.equal(canAccessCatalogArea("catalogue_pricing", "inventory"), false);
    assert.equal(canPerformCatalogAction("catalogue_pricing", "set_price"), true);
    assert.equal(canPerformCatalogAction("catalogue_pricing", "record_receipt"), false);
  });

  test("inventory staff manage stock but not catalogue", () => {
    assert.equal(canAccessCatalogArea("inventory_procurement", "procurement"), true);
    assert.equal(canAccessCatalogArea("inventory_procurement", "inventory"), true);
    assert.equal(canAccessCatalogArea("inventory_procurement", "categories"), false);
    assert.equal(canPerformCatalogAction("inventory_procurement", "adjust_stock"), true);
    assert.equal(canPerformCatalogAction("inventory_procurement", "set_price"), false);
  });

  test("delivery is read only and finance has no catalog access", () => {
    assert.equal(canAccessCatalogArea("delivery_operations", "overview"), true);
    assert.equal(canAccessCatalogArea("delivery_operations", "inventory"), false);
    assert.equal(canPerformCatalogAction("delivery_operations", "set_price"), false);
    for (const area of CATALOG_AREAS) {
      assert.equal(canAccessCatalogArea("finance_settlements", area), false);
    }
    for (const action of CATALOG_ACTIONS) {
      assert.equal(canPerformCatalogAction("finance_settlements", action), false);
    }
  });

  test("persona ids map to role keys and stock states are derived", () => {
    assert.equal(roleKeyForPlatformPersona("persona-platform-admin"), "platform_admin");
    assert.equal(roleKeyForPlatformPersona("persona-platform-catalog"), "catalogue_pricing");
    assert.equal(roleKeyForPlatformPersona("persona-platform-inventory"), "inventory_procurement");
    assert.equal(roleKeyForPlatformPersona("persona-unknown"), null);
    assert.equal(getStockState({ stock: 0, threshold: 5 }), "out_of_stock");
    assert.equal(getStockState({ stock: 5, threshold: 5 }), "low_stock");
    assert.equal(getStockState({ stock: 6, threshold: 5 }), "in_stock");
  });
});

describe("Catalog validation schemas", () => {
  test("category schema accepts a reasoned category and rejects bad slugs and reasons", () => {
    const schema = createCatalogCategorySchema(CATALOG_VALIDATION_MESSAGE_KEYS);
    const valid = {
      nameEn: "Smart Watches",
      nameBn: "স্মার্ট ঘড়ি",
      slug: "smart-watches",
      parentId: null,
      attributes: [
        { key: "strap", labelEn: "Strap", labelBn: "স্ট্র্যাপ", valueType: "text" as const, required: false },
      ],
      reasonCode: firstReason("create_category"),
    };
    assert.equal(schema.safeParse(valid).success, true);

    const badSlug = schema.safeParse({ ...valid, slug: "Not A Slug" });
    assert.equal(badSlug.success, false);
    if (!badSlug.success) {
      const fields = badSlug.error.flatten().fieldErrors as Record<string, string[] | undefined>;
      assert.deepEqual(fields.slug, [CATALOG_VALIDATION_MESSAGE_KEYS.invalidSlug]);
    }

    const badReason = schema.safeParse({ ...valid, reasonCode: "supplier_receipt" });
    assert.equal(badReason.success, false);
    if (!badReason.success) {
      const fields = badReason.error.flatten().fieldErrors as Record<string, string[] | undefined>;
      assert.deepEqual(fields.reasonCode, [CATALOG_VALIDATION_MESSAGE_KEYS.invalidReason]);
    }
  });

  test("reason schemas require an allowed reason code", () => {
    const schema = createCatalogReasonSchema("archive_category", CATALOG_VALIDATION_MESSAGE_KEYS);
    assert.equal(schema.safeParse({ reasonCode: firstReason("archive_category") }).success, true);

    const missing = schema.safeParse({});
    assert.equal(missing.success, false);
    if (!missing.success) {
      const fields = missing.error.flatten().fieldErrors as Record<string, string[] | undefined>;
      assert.deepEqual(fields.reasonCode, [CATALOG_VALIDATION_MESSAGE_KEYS.reasonRequired]);
    }

    const wrong = schema.safeParse({ reasonCode: "new_category" });
    assert.equal(wrong.success, false);
    if (!wrong.success) {
      const fields = wrong.error.flatten().fieldErrors as Record<string, string[] | undefined>;
      assert.deepEqual(fields.reasonCode, [CATALOG_VALIDATION_MESSAGE_KEYS.invalidReason]);
    }
  });

  test("price schema accepts whole BDT and rejects fractional amounts", () => {
    const schema = createSetPriceSchema(CATALOG_VALIDATION_MESSAGE_KEYS);
    const valid = { amountBdt: "27500", reasonCode: firstReason("set_price") };
    assert.equal(schema.safeParse(valid).success, true);

    const invalidAmount = schema.safeParse({ ...valid, amountBdt: "12.5" });
    assert.equal(invalidAmount.success, false);
    if (!invalidAmount.success) {
      const fields = invalidAmount.error.flatten().fieldErrors as Record<string, string[] | undefined>;
      assert.deepEqual(fields.amountBdt, [CATALOG_VALIDATION_MESSAGE_KEYS.invalidAmount]);
    }
  });

  test("receipt schema rejects duplicate lines and malformed references", () => {
    const schema = createRecordReceiptSchema(CATALOG_VALIDATION_MESSAGE_KEYS);
    const valid = {
      reference: "GRN-TEST-900",
      supplierEn: "Dhaka Components",
      supplierBn: "ঢাকা কম্পোনেন্টস",
      dateEn: "28 Nov",
      dateBn: "২৮ নভেম্বর",
      lines: [{ variantId: "var-vivo-128", quantity: 3, unitCostBdt: "21000" }],
      reasonCode: firstReason("record_receipt"),
    };
    assert.equal(schema.safeParse(valid).success, true);

    const duplicateLines = schema.safeParse({
      ...valid,
      lines: [{ variantId: "var-vivo-128", quantity: 3, unitCostBdt: "21000" },
        { variantId: "var-vivo-128", quantity: 1, unitCostBdt: "21000" }],
    });
    assert.equal(duplicateLines.success, false);
    if (!duplicateLines.success) {
      const fields = duplicateLines.error.flatten().fieldErrors as Record<string, string[] | undefined>;
      assert.deepEqual(fields.lines, [CATALOG_VALIDATION_MESSAGE_KEYS.invalidLines]);
    }

    const badReference = schema.safeParse({ ...valid, reference: "not a reference" });
    assert.equal(badReference.success, false);
    if (!badReference.success) {
      const fields = badReference.error.flatten().fieldErrors as Record<string, string[] | undefined>;
      assert.deepEqual(fields.reference, [CATALOG_VALIDATION_MESSAGE_KEYS.invalidReference]);
    }
  });

  test("stock adjustment schema rejects zero quantities", () => {
    const schema = createAdjustStockSchema(CATALOG_VALIDATION_MESSAGE_KEYS);
    assert.equal(schema.safeParse({ quantity: 2, reasonCode: firstReason("adjust_stock") }).success, true);

    const zero = schema.safeParse({ quantity: 0, reasonCode: firstReason("adjust_stock") });
    assert.equal(zero.success, false);
    if (!zero.success) {
      const fields = zero.error.flatten().fieldErrors as Record<string, string[] | undefined>;
      assert.deepEqual(fields.quantity, [CATALOG_VALIDATION_MESSAGE_KEYS.invalidQuantity]);
    }
  });

  test("locale and persisted state schemas guard their boundaries", () => {
    assert.equal(catalogLocaleSchema.safeParse("en").success, true);
    assert.equal(catalogLocaleSchema.safeParse("bn").success, true);
    assert.equal(catalogLocaleSchema.safeParse("fr").success, false);
    assert.equal(
      storedCatalogStateSchema.safeParse({ personaId: "persona-platform-admin", categories: "not-an-array" }).success,
      false,
    );
  });
});

describe("Catalog browser store", () => {
  test("persona reset restores fixtures and rejects unknown personas", async () => {
    const { createCatalogStore } = await import("../lib/store/admin/catalog-store.ts");
    const store = createCatalogStore();

    store.getState().resetForPersona("persona-platform-admin");
    assert.equal(store.getState().personaId, "persona-platform-admin");
    assert.equal(store.getState().categories[0]?.id, catalogFixtureCategories[0]?.id);

    store.getState().resetForPersona("not-a-persona");
    assert.equal(store.getState().personaId, null);
    assert.equal(store.getState().categories.length, catalogFixtureCategories.length);
  });

  test("category creation appends one attributed event and blocks duplicate slugs", async () => {
    const { createCatalogStore } = await import("../lib/store/admin/catalog-store.ts");
    const store = createCatalogStore();
    const admin = "persona-platform-admin";
    const reason = firstReason("create_category");
    store.getState().resetForPersona(admin);

    const input = {
      locale: "en" as const,
      nameEn: "Smart Watches",
      nameBn: "স্মার্ট ঘড়ি",
      slug: "smart-watches",
      parentId: null,
      attributes: [
        { key: "strap", labelEn: "Strap", labelBn: "স্ট্র্যাপ", valueType: "text" as const, required: false },
      ],
      reasonCode: reason,
    };
    const before = store.getState().activity.length;
    const created = store.getState().createCategory(input, admin);
    assert.equal(created.ok, true);
    assert.equal(created.ok === true && created.data.slug, "smart-watches");
    assert.equal(store.getState().categories.length, catalogFixtureCategories.length + 1);
    expectOneEvent(store.getState().activity, before, "create_category", admin, reason);

    const duplicate = store.getState().createCategory(input, admin);
    assert.equal(duplicate.ok, false);
    assert.equal(duplicate.ok === false && duplicate.error.code, "conflict");
    assert.equal(duplicate.ok === false && duplicate.error.messageKey, CATALOG_MESSAGE_KEYS.duplicateSlug);
    assert.equal(store.getState().categories.length, catalogFixtureCategories.length + 1);
    assert.equal(store.getState().activity.length, before + 1);
  });

  test("category creation is forbidden for personas without catalog access", async () => {
    const { createCatalogStore } = await import("../lib/store/admin/catalog-store.ts");
    const store = createCatalogStore();
    const finance = "persona-platform-finance";
    store.getState().resetForPersona(finance);

    const before = store.getState().activity.length;
    const blocked = store.getState().createCategory(
      {
        locale: "en",
        nameEn: "Blocked",
        nameBn: "ব্লক করা",
        slug: "blocked",
        parentId: null,
        attributes: [
          { key: "note", labelEn: "Note", labelBn: "নোট", valueType: "text", required: false },
        ],
        reasonCode: firstReason("create_category"),
      },
      finance,
    );
    assert.equal(blocked.ok, false);
    assert.equal(blocked.ok === false && blocked.error.code, "forbidden");
    assert.equal(blocked.ok === false && blocked.error.messageKey, CATALOG_MESSAGE_KEYS.forbidden);
    assert.equal(store.getState().categories.length, catalogFixtureCategories.length);
    assert.equal(store.getState().activity.length, before);
  });

  test("archiving a category appends one attributed event", async () => {
    const { createCatalogStore } = await import("../lib/store/admin/catalog-store.ts");
    const store = createCatalogStore();
    const admin = "persona-platform-admin";
    const reason = firstReason("archive_category");
    store.getState().resetForPersona(admin);

    const target = catalogFixtureCategories.find((category) => category.status === "active");
    assert.ok(target);
    const before = store.getState().activity.length;
    const archived = store.getState().archiveCategory({ locale: "en", id: target.id, reasonCode: reason }, admin);
    assert.equal(archived.ok, true);
    assert.equal(archived.ok === true && archived.data.status, "archived");
    assert.equal(store.getState().categories.find((category) => category.id === target.id)?.status, "archived");
    expectOneEvent(store.getState().activity, before, "archive_category", admin, reason);
  });

  test("price changes supersede old prices, and stale or invalid edits are refused", async () => {
    const { createCatalogStore } = await import("../lib/store/admin/catalog-store.ts");
    const store = createCatalogStore();
    const catalog = "persona-platform-catalog";
    const reason = firstReason("set_price");
    const variantId = "var-vivo-128";
    store.getState().resetForPersona(catalog);

    const before = store.getState().activity.length;
    const priced = store.getState().setPrice(
      { locale: "bn", variantId, amountBdt: "27500", reasonCode: reason },
      catalog,
    );
    assert.equal(priced.ok, true);
    assert.equal(
      priced.ok === true && priced.data.amountPoisha,
      bdtToPoisha(BigInt(27500)).toString(),
    );
    assert.equal(priced.ok === true && priced.data.status, "active");
    assert.equal(
      store.getState().prices.filter((price) => price.variantId === variantId && price.status === "active").length,
      1,
    );
    assert.equal(
      store.getState().prices.filter((price) => price.variantId === variantId && price.status === "superseded").length,
      2,
    );
    expectOneEvent(store.getState().activity, before, "set_price", catalog, reason);

    const pricesAfterSuccess = store.getState().prices.length;
    const stale = store.getState().setPrice(
      { locale: "en", variantId, amountBdt: "28000", reasonCode: reason, stale: true },
      catalog,
    );
    assert.equal(stale.ok, false);
    assert.equal(stale.ok === false && stale.error.code, "stale");
    assert.equal(stale.ok === false && stale.error.messageKey, CATALOG_MESSAGE_KEYS.stale);
    assert.equal(store.getState().prices.length, pricesAfterSuccess);
    assert.equal(store.getState().activity.length, before + 1);

    const invalid = store.getState().setPrice(
      { locale: "en", variantId, amountBdt: "12.5", reasonCode: reason },
      catalog,
    );
    assert.equal(invalid.ok, false);
    assert.equal(invalid.ok === false && invalid.error.code, "invalid");
    assert.equal(
      invalid.ok === false && invalid.error.fieldErrors?.amountBdt?.[0],
      CATALOG_VALIDATION_MESSAGE_KEYS.invalidAmount,
    );
    assert.equal(store.getState().prices.length, pricesAfterSuccess);
    assert.equal(store.getState().activity.length, before + 1);
  });

  test("receipts increment stock and ledger, and duplicate references are refused", async () => {
    const { createCatalogStore } = await import("../lib/store/admin/catalog-store.ts");
    const store = createCatalogStore();
    const inventory = "persona-platform-inventory";
    const reason = firstReason("record_receipt");
    const variantId = "var-vivo-128";
    store.getState().resetForPersona(inventory);

    const stockBefore = store.getState().variants.find((variant) => variant.id === variantId)?.stock;
    assert.equal(typeof stockBefore, "number");
    const movementsBefore = store.getState().movements.length;
    const activityBefore = store.getState().activity.length;
    const input = {
      locale: "en" as const,
      reference: "GRN-TEST-900",
      supplierEn: "Dhaka Components",
      supplierBn: "ঢাকা কম্পোনেন্টস",
      dateEn: "28 Nov",
      dateBn: "২৮ নভেম্বর",
      lines: [{ variantId, quantity: 3, unitCostBdt: "21000" }],
      reasonCode: reason,
    };

    const received = store.getState().recordReceipt(input, inventory);
    assert.equal(received.ok, true);
    assert.equal(received.ok === true && received.data.reference, "GRN-TEST-900");
    assert.equal(store.getState().variants.find((variant) => variant.id === variantId)?.stock, (stockBefore ?? 0) + 3);
    assert.equal(store.getState().movements.length, movementsBefore + 1);
    const movement = store.getState().movements.at(-1);
    assert.ok(movement);
    assert.equal(movement.variantId, variantId);
    assert.equal(movement.reason, "receipt");
    assert.equal(movement.quantity, 3);
    assert.equal(movement.resultingBalance, (stockBefore ?? 0) + 3);
    assert.equal(movement.actorPersonaId, inventory);
    assert.equal(movement.reasonCode, reason);
    expectOneEvent(store.getState().activity, activityBefore, "record_receipt", inventory, reason);

    const duplicate = store.getState().recordReceipt(input, inventory);
    assert.equal(duplicate.ok, false);
    assert.equal(duplicate.ok === false && duplicate.error.code, "conflict");
    assert.equal(duplicate.ok === false && duplicate.error.messageKey, CATALOG_MESSAGE_KEYS.duplicateReference);
    assert.equal(store.getState().receipts.length, catalogFixtureReceipts.length + 1);
    assert.equal(store.getState().movements.length, movementsBefore + 1);
    assert.equal(store.getState().activity.length, activityBefore + 1);
  });

  test("stock adjustments are applied or refused without moving the ledger on failure", async () => {
    const { createCatalogStore } = await import("../lib/store/admin/catalog-store.ts");
    const store = createCatalogStore();
    const inventory = "persona-platform-inventory";
    const reason =
      reasonCodesForAction("adjust_stock").find((code) => code === "damage") ?? firstReason("adjust_stock");
    const variantId = "var-charger-65";
    store.getState().resetForPersona(inventory);

    const stockBefore = store.getState().variants.find((variant) => variant.id === variantId)?.stock;
    assert.equal(typeof stockBefore, "number");
    const movementsBefore = store.getState().movements.length;
    const activityBefore = store.getState().activity.length;

    const adjusted = store.getState().adjustStock({ locale: "en", variantId, quantity: -5, reasonCode: reason }, inventory);
    assert.equal(adjusted.ok, true);
    assert.equal(adjusted.ok === true && adjusted.data.quantity, -5);
    assert.equal(adjusted.ok === true && adjusted.data.resultingBalance, (stockBefore ?? 0) - 5);
    assert.equal(adjusted.ok === true && adjusted.data.reason, "adjustment");
    assert.equal(store.getState().variants.find((variant) => variant.id === variantId)?.stock, (stockBefore ?? 0) - 5);
    assert.equal(store.getState().movements.length, movementsBefore + 1);
    expectOneEvent(store.getState().activity, activityBefore, "adjust_stock", inventory, reason);

    const negative = store.getState().adjustStock(
      { locale: "en", variantId, quantity: -1000, reasonCode: reason },
      inventory,
    );
    assert.equal(negative.ok, false);
    assert.equal(negative.ok === false && negative.error.code, "conflict");
    assert.equal(negative.ok === false && negative.error.messageKey, CATALOG_MESSAGE_KEYS.negativeStock);
    assert.equal(
      negative.ok === false && negative.error.fieldErrors?.quantity?.[0],
      CATALOG_MESSAGE_KEYS.negativeStock,
    );
    assert.equal(store.getState().variants.find((variant) => variant.id === variantId)?.stock, (stockBefore ?? 0) - 5);
    assert.equal(store.getState().movements.length, movementsBefore + 1);
    assert.equal(store.getState().activity.length, activityBefore + 1);
  });

  test("resolving an alert appends one attributed event", async () => {
    const { createCatalogStore } = await import("../lib/store/admin/catalog-store.ts");
    const store = createCatalogStore();
    const inventory = "persona-platform-inventory";
    const reason = firstReason("resolve_alert");
    store.getState().resetForPersona(inventory);

    const alert = catalogFixtureAlerts.find((item) => item.status === "open");
    assert.ok(alert);
    const before = store.getState().activity.length;
    const resolved = store.getState().resolveAlert({ locale: "bn", id: alert.id, reasonCode: reason }, inventory);
    assert.equal(resolved.ok, true);
    assert.equal(resolved.ok === true && resolved.data.status, "resolved");
    assert.equal(resolved.ok === true && resolved.data.actorPersonaId, inventory);
    assert.equal(store.getState().alerts.find((item) => item.id === alert.id)?.status, "resolved");
    expectOneEvent(store.getState().activity, before, "resolve_alert", inventory, reason);
  });
});
