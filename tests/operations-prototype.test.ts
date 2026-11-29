/**
 * Focused tests for the browser only platform operations prototype.
 * These cover the mock getters, persona rehearsal and store guards for
 * spec 0017. No test here touches Prisma, HTTP, or a server action.
 */
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createTranslator } from "use-intl";
import { opsSelectValue } from "../components/admin/operations/ops-form.ts";
import {
  opsCountLabel,
  type OpsTranslate,
} from "../components/admin/operations/ops-i18n.ts";
import {
  buildCodRows,
  buildDeliveryRows,
  buildOpsHubSummary,
  buildOpsListPage,
  buildStatusTabs,
  canAccessOpsArea,
  canPerformOpsAction,
  canReadOpsArea,
  fixtureOpsState,
  getOpsAttentionItems,
  getOrderPage,
  getPaymentForOrder,
  getRecentOpsActivity,
  getShipmentsForOrder,
  isOpsReadOnly,
  isOpsReasonAllowedForAction,
  opsActionAllowed,
  parseOpsFilter,
  parseOpsPage,
  parseOpsScenario,
  parseOpsSort,
  parseOpsStatus,
  roleKeyForPlatformPersona,
} from "../lib/mock/platform-admin/operations/index.ts";
import { OPS_ORDER_STATUSES } from "../lib/mock/platform-admin/operations/types.ts";
import type { ScenarioResult } from "../lib/mock/types.ts";
import { createOpsStore } from "../lib/store/admin/operations-store.ts";
import {
  OPS_MESSAGE_KEYS,
  OPS_VALIDATION_MESSAGE_KEYS,
} from "../lib/store/admin/operations-message-keys.ts";
import { storedOpsStateSchema } from "../lib/store/admin/operations-schemas.ts";
import type { OpsErrorCode, OpsResult } from "../lib/store/admin/operations-types.ts";

const ADMIN = "persona-platform-admin";
const DELIVERY = "persona-platform-delivery";
const FINANCE = "persona-platform-finance";
const SUPPORT = "persona-platform-support";
const CATALOG = "persona-platform-catalog";
const INVENTORY = "persona-platform-inventory";

function readCatalog(locale: string): Record<string, unknown> {
  return JSON.parse(readFileSync(new URL(`../lib/i18n/messages/${locale}.json`, import.meta.url), "utf8"));
}

function resolveMessage(catalog: Record<string, unknown>, key: string): unknown {
  return key.split(".").reduce<unknown>((value, part) => {
    if (!value || typeof value !== "object") return undefined;
    return (value as Record<string, unknown>)[part];
  }, catalog);
}

function ok<T>(result: OpsResult<T>): T {
  assert.equal(result.ok, true, result.ok ? "" : result.error.messageKey);
  assert.ok(result.ok);
  return result.data;
}

function failed<T>(result: OpsResult<T>, code: OpsErrorCode): void {
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.error.code, code);
}

function expectScenarioData<T>(result: ScenarioResult<T>): T {
  assert.ok(result.data, "expected scenario page data");
  return result.data;
}

describe("Operations messages", () => {
  const keys = [...Object.values(OPS_MESSAGE_KEYS), ...Object.values(OPS_VALIDATION_MESSAGE_KEYS)];

  for (const locale of ["en", "bn"]) {
    test(`${locale} catalog contains every operations store message`, () => {
      const catalog = readCatalog(locale);
      for (const key of keys) {
        assert.equal(typeof resolveMessage(catalog, `Admin.${key}`), "string", `Missing Admin.${key}`);
      }
    });

    test(`${locale} catalog labels every hub attention subject`, () => {
      const catalog = readCatalog(locale);
      const kinds = getOpsAttentionItems(fixtureOpsState()).map((item) => item.kind);
      assert.deepEqual([...new Set(kinds)].sort(), ["cod", "delivery", "payment"]);
      for (const kind of kinds) {
        assert.equal(
          typeof resolveMessage(catalog, `Admin.operations.subject.${kind}`),
          "string",
          `Missing Admin.operations.subject.${kind}`,
        );
      }
    });
  }

  test("operations component keys resolve in English and Bangla", () => {
    const componentDir = new URL("../components/admin/operations/", import.meta.url);
    const sources = readdirSync(componentDir).filter(
      (file) => file.endsWith(".tsx") || file.endsWith(".ts"),
    );
    const used = new Set<string>();
    for (const file of sources) {
      const source = readFileSync(new URL(file, componentDir), "utf8");
      for (const match of source.matchAll(/\btr\("(operations\.[^"]+)"\)/g)) {
        used.add(match[1]);
      }
      for (const match of source.matchAll(/labelKey="(operations\.[^"]+)"/g)) {
        used.add(match[1]);
      }
    }
    assert.ok(used.size > 100, "expected the operations views to use many catalog keys");
    for (const locale of ["en", "bn"]) {
      const catalog = readCatalog(locale);
      for (const key of [...used].sort()) {
        assert.equal(
          typeof resolveMessage(catalog, `Admin.${key}`),
          "string",
          `Missing Admin.${key} in ${locale}`,
        );
      }
    }
  });

  test("English and Bangla operations catalogs have the same keys", () => {
    function keysUnder(value: unknown, prefix: string): string[] {
      if (!value || typeof value !== "object") return [];
      return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
        child && typeof child === "object"
          ? keysUnder(child, `${prefix}${key}.`)
          : [`${prefix}${key}`],
      );
    }
    const en = keysUnder(readCatalog("en").Admin, "operations.").filter((key) => key.startsWith("operations."));
    const bn = keysUnder(readCatalog("bn").Admin, "operations.").filter((key) => key.startsWith("operations."));
    assert.deepEqual([...en].sort(), [...bn].sort());
    assert.ok(en.length > 200);
  });

  for (const locale of ["en", "bn"]) {
    test(`${locale} formats the ICU count in the operations row label`, () => {
      const t = createTranslator({ locale, messages: readCatalog(locale) });
      const tr: OpsTranslate = (key, values) => {
        assert.deepEqual(values, { count: 7 }, "ICU count must reach the translator");
        return t(`Admin.${key}` as never, values as never);
      };
      assert.equal(
        opsCountLabel(tr, 7),
        locale === "en" ? "7 rows" : "7 সারি",
      );
    });
  }
});

describe("Operations form defaults", () => {
  test("an empty select value resolves to the only offered option", () => {
    assert.equal(opsSelectValue("", ["shipped"]), "shipped");
    assert.equal(opsSelectValue("", ["settled"]), "settled");
  });

  test("an explicit select value is preserved and an empty option list stays empty", () => {
    assert.equal(opsSelectValue("delivered", ["packed", "delivered"]), "delivered");
    assert.equal(opsSelectValue("", []), "");
  });
});

describe("Operations persona rehearsal", () => {
  test("platform admin sees every area and action", () => {
    assert.equal(canReadOpsArea("platform_admin", "payments"), true);
    assert.equal(canPerformOpsAction("platform_admin", "record_proof"), true);
    assert.equal(opsActionAllowed("platform_admin", "reconcile_payment"), true);
    assert.equal(isOpsReadOnly("platform_admin"), false);
  });

  test("delivery staff cannot touch payments or cash", () => {
    assert.equal(canReadOpsArea("delivery_operations", "delivery"), true);
    assert.equal(canReadOpsArea("delivery_operations", "payments"), false);
    assert.equal(canPerformOpsAction("delivery_operations", "assign_delivery"), true);
    assert.equal(opsActionAllowed("delivery_operations", "reconcile_payment"), false);
    assert.equal(opsActionAllowed("delivery_operations", "record_cod_collection"), false);
  });

  test("finance cannot assign delivery and support stays read only", () => {
    assert.equal(canReadOpsArea("finance_settlements", "cod"), true);
    assert.equal(opsActionAllowed("finance_settlements", "resolve_cod_discrepancy"), true);
    assert.equal(opsActionAllowed("finance_settlements", "assign_delivery"), false);
    assert.equal(canReadOpsArea("customer_support", "orders"), true);
    assert.equal(isOpsReadOnly("customer_support"), true);
    assert.equal(canPerformOpsAction("customer_support", "advance_shipment"), false);
  });

  test("catalogue and inventory personas get no operations access", () => {
    for (const role of ["catalogue_pricing", "inventory_procurement"]) {
      for (const area of ["hub", "orders", "payments", "cod", "delivery"] as const) {
        assert.equal(canAccessOpsArea(role, area), false);
      }
      assert.equal(isOpsReadOnly(role), true);
    }
    assert.equal(roleKeyForPlatformPersona("unknown-persona"), null);
  });

  test("each sensitive action accepts only its own reason codes", () => {
    assert.equal(isOpsReasonAllowedForAction("reconcile_payment", "payment_verification"), true);
    assert.equal(isOpsReasonAllowedForAction("reconcile_payment", "cash_adjustment"), false);
    assert.equal(isOpsReasonAllowedForAction("resolve_cod_discrepancy", "cash_adjustment"), true);
    assert.equal(isOpsReasonAllowedForAction("reassign_delivery", "delivery_reassignment"), true);
    assert.equal(isOpsReasonAllowedForAction("reassign_delivery", "shipment_progress"), false);
  });
});

describe("Operations fixtures and getters", () => {
  const state = fixtureOpsState();

  test("unknown query values fall back to safe defaults", () => {
    assert.equal(parseOpsScenario("not_a_scenario"), "default");
    assert.equal(parseOpsPage("0"), 1);
    assert.equal(parseOpsPage("not-a-page"), 1);
    assert.equal(parseOpsSort("not_a_sort"), "newest");
    assert.equal(parseOpsFilter("not_a_filter"), "all");
    assert.equal(parseOpsStatus("not_a_status", OPS_ORDER_STATUSES), "all");
    assert.equal(parseOpsOrderStatusOrAll(), "all");
  });

  function parseOpsOrderStatusOrAll(): string {
    return parseOpsStatus(undefined, OPS_ORDER_STATUSES);
  }

  test("order totals match payment amounts and snapshots stay fixed", () => {
    for (const order of state.orders) {
      const payment = getPaymentForOrder(state, order.id);
      assert.equal(payment?.amountPoisha, order.totalPoisha);
      assert.equal(order.currency, "BDT");
      assert.equal(order.taxPoisha, "0");
    }
    const multiSeller = getShipmentsForOrder(state, "order-1001");
    assert.equal(multiSeller.length, 2);
    assert.equal(new Set(multiSeller.map((shipment) => shipment.shopId)).size, 2);
    const careuShipment = multiSeller.find((shipment) => shipment.sellerKind === "careu_first_party");
    assert.equal(careuShipment?.method, "careu_managed");
    const firstPartyLine = careuShipment?.items[0];
    assert.equal(firstPartyLine?.lineTotalPoisha, "179800");
    assert.equal(careuShipment?.deliveryFeePoisha, "6000");
  });

  test("list pages filter, sort and clamp page numbers", () => {
    const all = buildOpsListPage(state.orders, {
      locale: "en",
      getStatus: (row) => row.status,
      getReference: (row) => row.id,
      page: "1",
    });
    assert.equal(all.totalRows, 10);
    assert.equal(all.rows.length, 6);
    const second = buildOpsListPage(state.orders, {
      locale: "en",
      getStatus: (row) => row.status,
      getReference: (row) => row.id,
      page: "2",
    });
    assert.equal(second.page, 2);
    assert.notEqual(second.rows[0]?.id, all.rows[0]?.id);
    const clamped = buildOpsListPage(state.orders, {
      locale: "en",
      getStatus: (row) => row.status,
      getReference: (row) => row.id,
      page: "999",
    });
    assert.equal(clamped.page, clamped.totalPages);
    const byReference = buildOpsListPage(state.orders, {
      locale: "en",
      sort: "reference",
      getStatus: (row) => row.status,
      getReference: (row) => row.orderNumber,
    });
    assert.equal(byReference.rows[0]?.orderNumber, "CU-2026-1001");
    const shipped = getOrderPage(state.orders, {
      locale: "en",
      status: "shipped",
      getStatus: (row) => row.status,
      getReference: (row) => row.id,
    });
    assert.ok(expectScenarioData(shipped).rows.every((row) => row.status === "shipped"));
    const tabs = buildStatusTabs(state.orders, OPS_ORDER_STATUSES, (row) => row.status);
    assert.equal(tabs[0]?.count, 10);
  });

  test("scenario pages and derived hub values use the fixture state", () => {
    const empty = getOrderPage(state.orders, {
      locale: "bn",
      scenario: "empty",
      getStatus: (row) => row.status,
      getReference: (row) => row.id,
    });
    const emptyData = expectScenarioData(empty);
    assert.equal(emptyData.rows.length, 0);
    assert.equal(emptyData.totalRows, 0);
    assert.equal(empty.scenario, "empty");
    const summary = buildOpsHubSummary(state);
    assert.equal(summary.orders, 10);
    assert.equal(summary.shipments, 11);
    assert.equal(summary.pendingPayments, 4);
    assert.equal(summary.openDiscrepancies, 1);
    assert.equal(summary.unassignedCareuShipments, 3);
    assert.equal(summary.deliveriesInProgress, 3);
    assert.equal(buildCodRows(state).length, 4);
    assert.equal(buildDeliveryRows(state).length, 11);
    const attention = getOpsAttentionItems(state);
    assert.ok(attention.some((item) => item.id === "pay-1004"));
    assert.ok(attention.some((item) => item.id === "disc-1007"));
    assert.ok(attention.some((item) => item.id === "shp-1001-a"));
    assert.equal(getRecentOpsActivity(state.activity)[0]?.id, "oevt-6");
  });

  test("recent activity shows the latest browser action before seeded events", () => {
    const appended = {
      id: "oevt-mx1byx07-2",
      subjectKind: "delivery_assignment" as const,
      subjectId: "asn-1007-a",
      action: "reassign_delivery" as const,
      actorPersonaId: ADMIN,
      reasonCode: "delivery_reassignment" as const,
      reason: "Assigned in the main flow review",
      createdAtLabel: { en: "Nov 29, 10:19 AM", bn: "২৯ নভে, ১০:১৯ AM" },
    };
    // The generated suffix is lower than every seeded suffix, so sorting by
    // trailing digits would hide the action. Append order is the real timeline.
    const recent = getRecentOpsActivity([...state.activity, appended]);
    assert.equal(recent[0]?.id, appended.id);
    assert.equal(recent[1]?.id, "oevt-6");
  });

  test("corrupt stored state is rejected before it can replace fixtures", () => {
    assert.equal(storedOpsStateSchema.safeParse({}).success, false);
    assert.equal(storedOpsStateSchema.safeParse({ ...state, personaId: ADMIN }).success, true);
  });
});

describe("Operations store guards", () => {
  function adminStore() {
    const store = createOpsStore();
    store.getState().resetForPersona(ADMIN);
    return store;
  }

  test("actions require a matching active persona and a valid locale", () => {
    const store = adminStore();
    const input = {
      locale: "en" as const,
      shipmentId: "shp-1001-a",
      nextStatus: "shipped" as const,
      reasonCode: "shipment_progress" as const,
      reason: "Packed and ready for CareU handover",
    };
    failed(store.getState().advanceShipment(input, DELIVERY), "forbidden");
    failed(store.getState().advanceShipment({ ...input, locale: "xx" as "en" }, ADMIN), "invalid");
    failed(store.getState().advanceShipment({ ...input, stale: true }, ADMIN), "stale");
    assert.equal(store.getState().shipments.find((row) => row.id === input.shipmentId)?.status, "packed");
  });

  test("shipment steps append history and activity but refuse illegal repeats", () => {
    const store = adminStore();
    const before = store.getState().activity.length;
    const advanced = ok(
      store.getState().advanceShipment(
        {
          locale: "bn",
          shipmentId: "shp-1001-a",
          nextStatus: "shipped",
          reasonCode: "shipment_progress",
          reason: "Handed over to the CareU delivery team",
        },
        ADMIN,
      ),
    );
    assert.equal(advanced.status, "shipped");
    assert.equal(store.getState().activity.length, before + 1);
    assert.equal(store.getState().activity.at(-1)?.actorPersonaId, ADMIN);
    assert.equal(store.getState().activity.at(-1)?.subjectId, "shp-1001-a");
    const historyBefore = advanced.statusHistory.length;
    failed(
      store.getState().advanceShipment(
        {
          locale: "en",
          shipmentId: "shp-1001-a",
          nextStatus: "delivered",
          reasonCode: "shipment_progress",
          reason: "Tried to skip the delivery steps",
        },
        ADMIN,
      ),
      "conflict",
    );
    assert.equal(store.getState().activity.length, before + 1);
    assert.equal(store.getState().shipments.find((row) => row.id === "shp-1001-a")?.statusHistory.length, historyBefore);
  });

  test("reconciliation needs a reference, never trusts a redirect, and blocks terminal repeats", () => {
    const store = adminStore();
    const pending = store.getState().payments.find((row) => row.id === "pay-1004");
    assert.equal(pending?.redirectObserved, true);
    assert.equal(pending?.status, "pending");
    const missingReference = store.getState().reconcilePayment(
      {
        locale: "en",
        paymentId: "pay-1004",
        verificationReference: "",
        targetStatus: "settled",
        reasonCode: "payment_verification",
        reason: "Gateway callback verified",
      },
      ADMIN,
    );
    failed(missingReference, "invalid");
    assert.ok(!missingReference.ok && missingReference.error.fieldErrors?.verificationReference);
    assert.equal(store.getState().payments.find((row) => row.id === "pay-1004")?.status, "pending");

    const settled = ok(
      store.getState().reconcilePayment(
        {
          locale: "en",
          paymentId: "pay-1004",
          verificationReference: "GATE-VERIFY-1004",
          targetStatus: "settled",
          reasonCode: "payment_verification",
          reason: "Verified server callback reference",
        },
        ADMIN,
      ),
    );
    assert.equal(settled.status, "settled");
    assert.equal(settled.events.at(-1)?.reference, "GATE-VERIFY-1004");
    const eventCount = settled.events.length;
    failed(
      store.getState().reconcilePayment(
        {
          locale: "en",
          paymentId: "pay-1004",
          verificationReference: "GATE-VERIFY-1004",
          targetStatus: "settled",
          reasonCode: "payment_verification",
          reason: "Repeat verification attempt",
        },
        ADMIN,
      ),
      "conflict",
    );
    failed(
      store.getState().reconcilePayment(
        {
          locale: "en",
          paymentId: "pay-1005",
          verificationReference: "GATE-VERIFY-1005",
          targetStatus: "settled",
          reasonCode: "payment_verification",
          reason: "Attempt to settle a failed payment",
        },
        ADMIN,
      ),
      "conflict",
    );
    assert.equal(store.getState().payments.find((row) => row.id === "pay-1004")?.events.length, eventCount);
    const delayed = ok(
      store.getState().reconcilePayment(
        {
          locale: "en",
          paymentId: "pay-1006",
          verificationReference: "GATE-QUERY-1006",
          targetStatus: "reconciled",
          reasonCode: "payment_verification",
          reason: "Gateway query confirmed the delayed notification",
        },
        ADMIN,
      ),
    );
    assert.equal(delayed.status, "reconciled");
  });

  test("cash collection and remittance stay CareU owned and keep shortfalls open", () => {
    const store = adminStore();
    failed(
      store.getState().recordCodCollection(
        {
          locale: "en",
          shipmentId: "shp-1002-a",
          reference: "COL-1002",
          amountBdt: "1940",
          holderKind: "courier",
          evidenceLabel: "CareU courier collection label",
          reasonCode: "cash_collection",
          reason: "CareU courier collected the order amount",
        },
        ADMIN,
      ),
      "conflict",
    );
    const activityBefore = store.getState().activity.length;
    failed(
      store.getState().recordCodRemittance(
        {
          locale: "en",
          shipmentId: "shp-1007-a",
          destinationReference: "BANK-MOCK-1003",
          amountBdt: "3860",
          method: "bank_transfer",
          reasonCode: "cash_remittance",
          reason: "Remit the CareU held cash",
        },
        ADMIN,
      ),
      "conflict",
    );
    failed(
      store.getState().recordCodRemittance(
        {
          locale: "en",
          shipmentId: "shp-1007-a",
          destinationReference: "BANK-MOCK-1007",
          amountBdt: "100",
          method: "bank_transfer",
          reasonCode: "cash_remittance",
          reason: "Remit a smaller amount",
        },
        ADMIN,
      ),
      "conflict",
    );
    const remittance = ok(
      store.getState().recordCodRemittance(
        {
          locale: "bn",
          shipmentId: "shp-1007-a",
          destinationReference: "BANK-MOCK-1007",
          amountBdt: "3860",
          method: "mobile_wallet",
          reasonCode: "cash_remittance",
          reason: "CareU remittance recorded with matching cash",
        },
        ADMIN,
      ),
    );
    assert.equal(remittance.amountPoisha, "386000");
    assert.equal(store.getState().shipments.find((row) => row.id === "shp-1007-a")?.codStatus, "discrepancy_open");
    assert.equal(store.getState().activity.length, activityBefore + 1);

    failed(
      store.getState().resolveCodDiscrepancy(
        {
          locale: "en",
          discrepancyId: "disc-1007",
          adjustmentAmountBdt: "500",
          evidenceLabel: "",
          reasonCode: "cash_adjustment",
          reason: "Adjust without evidence",
        },
        ADMIN,
      ),
      "invalid",
    );
    const resolved = ok(
      store.getState().resolveCodDiscrepancy(
        {
          locale: "en",
          discrepancyId: "disc-1007",
          adjustmentAmountBdt: "500",
          evidenceLabel: "Count sheet and courier statement reviewed",
          reasonCode: "cash_adjustment",
          reason: "Reviewed evidence before recording a CareU adjustment",
        },
        ADMIN,
      ),
    );
    assert.equal(resolved.status, "resolved");
    assert.equal(resolved.adjustmentAmountPoisha, "50000");
    assert.equal(store.getState().shipments.find((row) => row.id === "shp-1007-a")?.codStatus, "resolved");
    failed(
      store.getState().resolveCodDiscrepancy(
        {
          locale: "en",
          discrepancyId: "disc-1007",
          adjustmentAmountBdt: "500",
          evidenceLabel: "Count sheet reviewed",
          reasonCode: "cash_adjustment",
          reason: "Repeat adjustment attempt",
        },
        ADMIN,
      ),
      "conflict",
    );
    assert.equal(store.getState().activity.length, activityBefore + 2);
  });

  test("manual delivery assignment, reassignment and proof never touch a seller shipment", () => {
    const store = adminStore();
    const assignmentInput = {
      locale: "en" as const,
      shipmentId: "shp-1001-a",
      assigneeLabel: "CareU delivery staff 12",
      assigneeKind: "careu_staff" as const,
      scheduledAtLabel: "29 Nov, 09:00",
      reasonCode: "delivery_assignment" as const,
      reason: "Assigned to a CareU delivery staff member",
    };
    failed(
      store.getState().assignDelivery({ ...assignmentInput, shipmentId: "shp-1001-b" }, ADMIN),
      "forbidden",
    );
    const assigned = ok(store.getState().assignDelivery(assignmentInput, ADMIN));
    assert.equal(assigned.status, "assigned");
    const reassigned = ok(
      store.getState().reassignDelivery(
        {
          ...assignmentInput,
          assigneeLabel: "CareU courier 21",
          assigneeKind: "courier",
          reasonCode: "delivery_reassignment",
          reason: "Route moved to a CareU courier",
        },
        ADMIN,
      ),
    );
    assert.equal(reassigned.history.at(-1)?.action, "reassigned");
    const proof = ok(
      store.getState().recordProof(
        {
          locale: "bn",
          shipmentId: "shp-1001-a",
          recipientLabel: "Mock recipient 01",
          confirmation: true,
          reasonCode: "proof_recorded",
          reason: "Delivery confirmed by the assigned CareU courier",
        },
        ADMIN,
      ),
    );
    assert.equal(proof.photoLabel, "operations.proof.photoPlaceholder");
    assert.equal(proof.signatureLabel, "operations.proof.signaturePlaceholder");
    assert.equal(proof.identityLabel.en, "CareU courier 21");
    assert.equal(store.getState().assignments.find((row) => row.id === assigned.id)?.status, "proof_recorded");
    failed(
      store.getState().recordProof(
        {
          locale: "en",
          shipmentId: "shp-1001-a",
          recipientLabel: "Mock recipient 01",
          confirmation: true,
          reasonCode: "proof_recorded",
          reason: "Repeat proof attempt",
        },
        ADMIN,
      ),
      "conflict",
    );
  });

  test("role rehearsal blocks writes outside the active persona scope", () => {
    const financeStore = createOpsStore();
    financeStore.getState().resetForPersona(FINANCE);
    failed(
      financeStore.getState().assignDelivery(
        {
          locale: "en",
          shipmentId: "shp-1001-a",
          assigneeLabel: "CareU courier 04",
          assigneeKind: "courier",
          scheduledAtLabel: "29 Nov, 09:00",
          reasonCode: "delivery_assignment",
          reason: "Attempt to assign a delivery from finance",
        },
        FINANCE,
      ),
      "forbidden",
    );

    const supportStore = createOpsStore();
    supportStore.getState().resetForPersona(SUPPORT);
    failed(
      supportStore.getState().reconcilePayment(
        {
          locale: "en",
          paymentId: "pay-1004",
          verificationReference: "GATE-SUPPORT-1004",
          targetStatus: "settled",
          reasonCode: "payment_verification",
          reason: "Attempt to reconcile a payment from support",
        },
        SUPPORT,
      ),
      "forbidden",
    );

    const deliveryStore = createOpsStore();
    deliveryStore.getState().resetForPersona(DELIVERY);
    failed(
      deliveryStore.getState().reconcilePayment(
        {
          locale: "en",
          paymentId: "pay-1004",
          verificationReference: "GATE-DELIVERY-1004",
          targetStatus: "settled",
          reasonCode: "payment_verification",
          reason: "Attempt to reconcile a payment from delivery",
        },
        DELIVERY,
      ),
      "forbidden",
    );
  });

  test("persona reset restores fixtures and clears the active persona", () => {
    const store = adminStore();
    ok(
      store.getState().advanceShipment(
        {
          locale: "en",
          shipmentId: "shp-1001-a",
          nextStatus: "shipped",
          reasonCode: "shipment_progress",
          reason: "Shipment advanced before reset",
        },
        ADMIN,
      ),
    );
    store.getState().resetForPersona(CATALOG);
    assert.equal(store.getState().personaId, CATALOG);
    assert.equal(store.getState().shipments.find((row) => row.id === "shp-1001-a")?.status, "packed");
    store.getState().clear();
    assert.equal(store.getState().personaId, null);
    failed(
      store.getState().advanceShipment(
        {
          locale: "en",
          shipmentId: "shp-1001-a",
          nextStatus: "shipped",
          reasonCode: "shipment_progress",
          reason: "Attempt after reset",
        },
        INVENTORY,
      ),
      "forbidden",
    );
  });
});
