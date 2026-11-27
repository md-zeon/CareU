/**
 * Focused regression tests for the seller orders, fulfillment, and delivery
 * prototype. Every assertion stays inside browser state or read-only mocks.
 */
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  getMockSellerShipmentById,
  getMockSellerShipments,
} from "../lib/mock/orders/getters.ts";
import {
  getSellerCodStatus,
  getSellerPartialAction,
  getSellerShipmentStatus,
  getSellerShipmentView,
} from "../lib/mock/seller/scenarios.ts";
import { SELLER_FULFILLMENT_MESSAGE_KEYS } from "../lib/store/seller/fulfillment-message-keys.ts";
import { createProofDraftSchema } from "../lib/store/seller/fulfillment-schemas.ts";
import { canAdvanceStep, isTerminalStep } from "../lib/store/seller/fulfillment-types.ts";
import { shopIdForSellerPersona } from "../lib/store/seller/shop-types.ts";

const memory = new Map<string, string>();
const localStorageStub = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => void memory.set(key, value),
  removeItem: (key: string) => void memory.delete(key),
  clear: () => memory.clear(),
  key: (index: number) => [...memory.keys()][index] ?? null,
  get length() {
    return memory.size;
  },
};
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: localStorageStub,
});
Object.defineProperty(globalThis, "window", {
  configurable: true,
  value: { localStorage: localStorageStub },
});

const { createSellerFulfillmentStore } = await import("../lib/store/seller/fulfillment-store.ts");

const OWNER = "persona-seller-owner";
const STAFF = "persona-seller-staff";
const CAREU_SHOP_STAFF = "persona-careu-shop-staff";

function readMessages(locale: string): Record<string, unknown> {
  return JSON.parse(readFileSync(new URL(`../lib/i18n/messages/${locale}.json`, import.meta.url), "utf8"));
}

function resolveMessage(catalog: Record<string, unknown>, key: string): unknown {
  return key.split(".").reduce<unknown>((value, part) => {
    if (!value || typeof value !== "object") return undefined;
    return (value as Record<string, unknown>)[part];
  }, catalog);
}

describe("Seller shipment mocks (AC-1, AC-2)", () => {
  test("the list contains only the active shop's shipments", () => {
    const result = getMockSellerShipments("shop-urban");
    assert.equal(result.scenario, "default");
    assert.deepEqual(result.data?.map((row) => row.shipment.id), ["ship-4", "ship-5", "ship-6"]);
    assert.equal(result.data?.every((row) => row.shipment.shopId === "shop-urban"), true);
    // A multi-seller order produces one row per shop, never the other shop's shipment.
    assert.equal(result.data?.filter((row) => row.order.id === "order-1001").length, 0);
  });

  test("detail resolves only inside the active shop and keeps statuses separate", () => {
    const detail = getMockSellerShipmentById("ship-4", { shopId: "shop-urban" });
    assert.equal(detail.data?.shipment.status, "packed");
    assert.equal(detail.data?.payment?.status, "paid");
    assert.deepEqual(detail.data?.items.map((item) => item.shipmentId), ["ship-4"]);
    assert.equal(
      getMockSellerShipmentById("ship-4", { shopId: "shop-caru" }).data,
      null,
    );
  });

  test("scenario and filter states are deterministic with safe fallbacks", () => {
    assert.equal(getMockSellerShipments("shop-urban", { scenario: "empty" }).data?.length, 0);
    assert.equal(getMockSellerShipments("shop-urban", { scenario: "loading" }).data, null);
    assert.equal(getMockSellerShipments("shop-urban", { scenario: "error" }).data, null);
    assert.equal(getSellerShipmentStatus("not_a_status"), "all");
    assert.equal(getSellerShipmentStatus("returned"), "returned");
    assert.equal(getMockSellerShipments("shop-urban", { status: "delivered" }).data?.length, 0);
    assert.equal(getSellerShipmentView("not_a_view"), "overview");
    assert.equal(getSellerShipmentView("cod"), "cod");
    assert.equal(getSellerCodStatus("not_a_status"), "pending");
    assert.equal(getSellerCodStatus("discrepancy"), "discrepancy");
    assert.equal(getSellerPartialAction("not_an_action"), "fulfillment");
    assert.equal(getSellerPartialAction("refund"), "refund");
  });
});

describe("Seller fulfillment store guards (AC-3, AC-4, AC-5)", () => {
  test("the store is scoped by persona and shop", () => {
    const store = createSellerFulfillmentStore();
    store.getState().resetForPersona(OWNER);
    assert.equal(store.getState().shopId, shopIdForSellerPersona(OWNER));
    assert.equal(
      store.getState().advanceStep(STAFF, "ship-4", "shipped").ok,
      false,
    );
    assert.equal(
      store.getState().advanceStep(OWNER, "ship-1", "shipped").ok,
      false,
    );
    assert.deepEqual(store.getState().steps, {});
  });

  test("a simulated step appends history and refuses invalid or terminal moves", () => {
    const store = createSellerFulfillmentStore();
    store.getState().resetForPersona(OWNER);
    assert.equal(canAdvanceStep("packed", "shipped"), true);
    assert.equal(canAdvanceStep("packed", "delivered"), false);
    assert.equal(isTerminalStep("returned"), true);
    assert.deepEqual(store.getState().advanceStep(OWNER, "ship-4", "shipped"), {
      ok: true,
      data: "shipped",
    });
    assert.equal(store.getState().history["ship-4"]?.length, 1);
    assert.equal(store.getState().advanceStep(OWNER, "ship-4", "packed").ok, false);
  });

  test("proof requires a recipient and confirmation, then records a local delivered view", () => {
    const store = createSellerFulfillmentStore();
    store.getState().resetForPersona(OWNER);
    const schema = createProofDraftSchema({
      recipientRequired: "recipientRequired",
      confirmationRequired: "confirmationRequired",
    });
    const draft = {
      recipientName: "Rahim",
      confirmed: true,
      photoPlaceholder: true,
      signaturePlaceholder: false,
      updatedAt: "2026-11-28T10:00:00.000Z",
    };
    assert.equal(schema.safeParse({ ...draft, recipientName: "" }).success, false);
    assert.equal(schema.safeParse({ ...draft, confirmed: false }).success, false);
    assert.equal(store.getState().saveProof(OWNER, "ship-4", { ...draft, confirmed: false }).ok, false);
    assert.equal(store.getState().saveProof(OWNER, "ship-4", draft).ok, true);
    assert.equal(store.getState().steps["ship-4"], "delivered");
  });

  test("manual assignment is only allowed for CareU managed shipments", () => {
    const store = createSellerFulfillmentStore();
    store.getState().resetForPersona(OWNER);
    assert.equal(store.getState().assignDelivery(OWNER, "ship-4", "staff").ok, false);
    assert.equal(store.getState().assignDelivery(OWNER, "ship-5", "courier").ok, true);
    assert.equal(store.getState().assignments["ship-5"]?.assigneeKey, "courier");
    assert.equal(store.getState().assignDelivery(OWNER, "ship-5", "unknown" as "staff").ok, false);
  });

  test("changing persona clears the simulated scope", () => {
    const store = createSellerFulfillmentStore();
    store.getState().resetForPersona(OWNER);
    store.getState().advanceStep(OWNER, "ship-4", "shipped");
    store.getState().resetForPersona(CAREU_SHOP_STAFF);
    assert.equal(store.getState().shopId, "shop-caru");
    assert.deepEqual(store.getState().steps, {});
    assert.deepEqual(store.getState().history, {});
  });
});

describe("Seller fulfillment translations", () => {
  const uiKeys = [
    "nav.orders",
    "orders.title",
    "orders.statusLabels.packed",
    "fulfillment.title",
    "fulfillment.stepLabels.out_for_delivery",
    "delivery.title",
    "proof.title",
    "cod.title",
    "partial.title",
    "states.emptyTitle",
    "states.errorTitle",
    "states.loadingTitle",
    "states.successTitle",
    "validation.fulfillmentRecipientRequired",
  ];

  for (const locale of ["en", "bn"]) {
    test(`${locale} catalog contains seller order keys and every fulfillment error key`, () => {
      const catalog = readMessages(locale);
      for (const key of [
        ...uiKeys,
        ...Object.values(SELLER_FULFILLMENT_MESSAGE_KEYS),
      ]) {
        assert.equal(typeof resolveMessage(catalog, `Seller.${key}`), "string", `Missing Seller.${key}`);
      }
    });
  }
});
