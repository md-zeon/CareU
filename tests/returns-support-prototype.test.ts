/**
 * Focused tests for the browser only returns support prototype (spec 0018).
 * These exercise typed mock getters, persona rehearsal and store guards. They
 * do not touch Prisma, HTTP, server actions, payments or payouts.
 */
import { existsSync, readFileSync } from "node:fs";
import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  canAccessReturnsSupportArea,
  canPerformReturnsSupportAction,
  deriveBalanceViews,
  deriveBatchStatus,
  fixtureReturnsSupportState,
  getAreaDetail,
  getAreaQueue,
  getCustomerOwnedItem,
  getRefundForReturn,
  getReturnById,
  getReturnsSupportHubSummary,
  getSharedReturns,
  resetSharedReturns,
  returnsSupportActionAllowed,
  RETURNS_SUPPORT_PENDING_NOTES,
  RETURNS_SUPPORT_SCENARIOS,
} from "../lib/mock/platform-admin/returns-support/index.ts";
import type { ScenarioResult } from "../lib/mock/types.ts";
import {
  CUSTOMER_RETURN_REQUEST_MESSAGE_KEYS,
  createCustomerReturnStore,
} from "../lib/store/account/return-requests.ts";
import { createReturnsSupportStore } from "../lib/store/admin/returns-support-store.ts";
import {
  RETURNS_SUPPORT_MESSAGE_KEYS,
  RETURNS_SUPPORT_VALIDATION_MESSAGE_KEYS,
} from "../lib/store/admin/returns-support-message-keys.ts";
import { storedReturnsSupportStateSchema } from "../lib/store/admin/returns-support-schemas.ts";
import type {
  ReturnsSupportErrorCode,
  ReturnsSupportResult,
} from "../lib/store/admin/returns-support-types.ts";
import { prototypeJourneyShortcuts } from "../lib/prototype/config.ts";

const ADMIN = "persona-platform-admin";
const FINANCE = "persona-platform-finance";
const SUPPORT = "persona-platform-support";
const CATALOG = "persona-platform-catalog";
const CUSTOMER = "persona-customer";
const OTHER_CUSTOMER = "persona-customer-other";

function ok<T>(result: ReturnsSupportResult<T>): T {
  assert.equal(result.ok, true, result.ok ? "" : result.error.messageKey);
  assert.ok(result.ok);
  return result.data;
}

function failed<T>(result: ReturnsSupportResult<T>, code: ReturnsSupportErrorCode): void {
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.error.code, code);
}

function scenarioData<T>(result: ScenarioResult<T>): T {
  assert.ok(result.data, "expected scenario data");
  return result.data;
}

function adminStore() {
  const store = createReturnsSupportStore();
  store.getState().resetForPersona(ADMIN);
  return store;
}

function financeStore() {
  const store = createReturnsSupportStore();
  store.getState().resetForPersona(FINANCE);
  return store;
}

function supportStore() {
  const store = createReturnsSupportStore();
  store.getState().resetForPersona(SUPPORT);
  return store;
}

beforeEach(() => {
  const fixtures = fixtureReturnsSupportState();
  resetSharedReturns(fixtures.returns, fixtures.refunds);
});

describe("Returns support message catalogs", () => {
  const en = JSON.parse(readFileSync(new URL("../lib/i18n/messages/en.json", import.meta.url), "utf8"));
  const bn = JSON.parse(readFileSync(new URL("../lib/i18n/messages/bn.json", import.meta.url), "utf8"));

  function leafPaths(value: Record<string, unknown>, prefix = ""): string[] {
    return Object.entries(value).flatMap(([key, child]) => {
      const path = prefix ? `${prefix}.${key}` : key;
      return child && typeof child === "object" && !Array.isArray(child)
        ? leafPaths(child as Record<string, unknown>, path)
        : [path];
    });
  }

  function lookup(catalog: Record<string, unknown>, path: string): unknown {
    return path.split(".").reduce<unknown>((value, key) => {
      if (!value || typeof value !== "object") return undefined;
      return (value as Record<string, unknown>)[key];
    }, catalog);
  }

  test("both new namespaces mirror every leaf key", () => {
    for (const [namespace, key] of [["Account", "returnRequests"], ["Admin", "returnsSupport"]] as const) {
      const english = leafPaths((en[namespace] as Record<string, unknown>)[key] as Record<string, unknown>).sort();
      const bangla = leafPaths((bn[namespace] as Record<string, unknown>)[key] as Record<string, unknown>).sort();
      assert.deepEqual(bangla, english);
      assert.ok(english.length > 0);
    }
  });

  test("new customer panel and admin policy keys resolve in both catalogs", () => {
    const keys = [
      "Account.returnRequests.chooseItem",
      "Account.returnRequests.emptyTitle",
      "Account.returnRequests.emptyMessage",
      "Account.returnRequests.openAdminReview",
      "Account.returnRequests.adminPersonaHint",
      "Admin.returnsSupport.policy.noPersonalData",
      "Admin.returnsSupport.policy.returnWindow",
      "Admin.returnsSupport.policy.refundWindow",
      "Admin.returnsSupport.policy.returnShippingCost",
      "Admin.returnsSupport.policy.refundLimits",
      "Admin.returnsSupport.policy.codRefundMethod",
      "Admin.returnsSupport.policy.payoutCadence",
      "Admin.returnsSupport.policy.payoutMinimum",
      "Admin.returnsSupport.policy.commissionRates",
      "Admin.returnsSupport.policy.taxTreatment",
    ];
    for (const key of keys) {
      assert.equal(typeof lookup(en, key), "string", `missing English key ${key}`);
      assert.equal(typeof lookup(bn, key), "string", `missing Bangla key ${key}`);
    }
  });

  test("all typed error keys resolve in both catalogs", () => {
    const keys = [
      ...Object.values(CUSTOMER_RETURN_REQUEST_MESSAGE_KEYS),
      ...Object.values(RETURNS_SUPPORT_MESSAGE_KEYS),
      ...Object.values(RETURNS_SUPPORT_VALIDATION_MESSAGE_KEYS),
    ];
    for (const key of keys) {
      assert.equal(typeof lookup(en, key), "string", `missing English key ${key}`);
      assert.equal(typeof lookup(bn, key), "string", `missing Bangla key ${key}`);
    }
  });
});

describe("Returns support contract and getters", () => {
  const state = fixtureReturnsSupportState();

  test("all nine scenario values parse and unknown values fall back", () => {
    assert.deepEqual([...RETURNS_SUPPORT_SCENARIOS], [
      "default",
      "empty",
      "loading",
      "error",
      "success",
      "stale",
      "validation",
      "not_found",
      "no_access",
    ]);
    const page = getAreaQueue("returns", state, { locale: "en", scenario: "not_a_scenario" as never });
    assert.equal(page.scenario, "default");
    const empty = getAreaQueue("returns", state, { locale: "en", scenario: "empty" });
    assert.equal(scenarioData(empty).rows.length, 0);
  });

  test("queues clamp page numbers and details use stable ids", () => {
    const page = getAreaQueue("returns", state, { locale: "en", page: "999" });
    assert.equal(scenarioData(page).page, scenarioData(page).totalPages);
    const returnDetail = getAreaDetail("returns", "ret-1001", state);
    const batchDetail = getAreaDetail("payouts", "bat-1001", state);
    assert.equal(returnDetail && "id" in returnDetail ? returnDetail.id : null, "ret-1001");
    assert.equal(getAreaDetail("returns", "ret-missing", state), null);
    assert.equal(batchDetail && "id" in batchDetail ? batchDetail.id : null, "bat-1001");
  });

  test("every admin detail route id resolves in its own queue", () => {
    const expected = [
      ["returns", "ret-1001"],
      ["refunds", "ref-1001"],
      ["disputes", "dsp-1001"],
      ["support", "case-1001"],
      ["balances", "shop-homecraft"],
      ["payouts", "bat-1001"],
    ] as const;
    for (const [area, id] of expected) {
      const detail = getAreaDetail(area, id, state);
      assert.ok(detail, `missing ${area} detail ${id}`);
      if (area === "balances") {
        assert.equal("shopId" in detail ? detail.shopId : null, id);
      } else {
        assert.ok("id" in detail, `missing id on ${area} detail ${id}`);
        assert.equal(detail.id, id);
      }
    }
  });

  test("first party shop is excluded from seller balance and payout views", () => {
    const page = getAreaQueue("balances", state, { locale: "en" });
    const balances = scenarioData(page).rows;
    assert.equal(balances.some((row) => "isFirstParty" in row && row.isFirstParty === true), false);
    assert.equal(balances.some((row) => "shopId" in row && row.shopId === "shop-caru"), false);
    assert.equal(
      state.batches.some((batch) => batch.items.some((item) => item.shopId === "shop-caru")),
      false,
    );
  });

  test("an unresolved dispute blocks only its own shop and item", () => {
    const before = deriveBalanceViews(state);
    const urban = before.find((balance) => balance.shopId === "shop-urban");
    const homecraft = before.find((balance) => balance.shopId === "shop-homecraft");
    assert.equal(urban?.eligibilityEntries.find((entry) => entry.itemId === "oi-5")?.status, "BLOCKED");
    assert.equal(urban?.eligibilityEntries.find((entry) => entry.itemId === "oi-6")?.status, "VOID");
    assert.equal(homecraft?.eligibilityEntries.find((entry) => entry.itemId === "oi-2" && entry.status === "BLOCKED") !== undefined, true);

    const store = adminStore();
    const resolved = ok(
      store.getState().resolveDispute(
        {
          locale: "en",
          disputeId: "dsp-1001",
          targetStatus: "RESOLVED",
          resolution: "Size mismatch reviewed",
          eligibilityImpact: "Block removed for this shop and item",
          reasonCode: "dispute_decision",
          reason: "Both explanations were reviewed",
        },
        ADMIN,
      ),
    );
    assert.equal(resolved.status, "RESOLVED");
    const after = deriveBalanceViews(store.getState());
    assert.equal(after.find((balance) => balance.shopId === "shop-urban")?.eligibilityEntries.find((entry) => entry.itemId === "oi-5")?.status, "BLOCKED");
    assert.equal(after.find((balance) => balance.shopId === "shop-homecraft")?.eligibilityEntries.find((entry) => entry.status === "BLOCKED") !== undefined, true);
  });

  test("owned item lookup refuses another customer's order", () => {
    assert.equal(getCustomerOwnedItem(CUSTOMER, "CU-1001", "oi-1")?.itemId, "oi-1");
    assert.equal(getCustomerOwnedItem(CUSTOMER, "CU-1003", "oi-5")?.orderNumber, "CU-1003");
    assert.equal(getCustomerOwnedItem(CUSTOMER, "CU-2000", "oi-7"), null);
    assert.equal(getCustomerOwnedItem(OTHER_CUSTOMER, "CU-2000", "oi-7")?.orderNumber, "CU-2000");
    assert.equal(getCustomerOwnedItem(CUSTOMER, "CU-1001", "oi-missing"), null);
  });

  test("hub summary and pending markers stay policy neutral", () => {
    const summary = getReturnsSupportHubSummary(state);
    assert.equal(summary.openReturns, 2);
    assert.equal(summary.openDisputes, 2);
    assert.equal(summary.approvalBatches, 1);
    assert.deepEqual(RETURNS_SUPPORT_PENDING_NOTES.map((note) => note.key), [
      "returnWindow",
      "refundWindow",
      "returnShippingCost",
      "refundLimits",
      "codRefundMethod",
      "payoutCadence",
      "payoutMinimum",
      "commissionRates",
      "taxTreatment",
    ]);
    for (const note of RETURNS_SUPPORT_PENDING_NOTES) {
      assert.ok(note.label.en.length > 0);
      assert.ok(note.label.bn.length > 0);
    }
  });
});

describe("Returns support persona rehearsal", () => {
  test("platform admin sees every area and action", () => {
    for (const area of ["returns", "refunds", "disputes", "support", "balances", "payouts"] as const) {
      assert.equal(canAccessReturnsSupportArea("platform_admin", area), true);
    }
    assert.equal(returnsSupportActionAllowed("platform_admin", "record_payout_item"), true);
  });

  test("finance and support keep money and case work separate", () => {
    assert.equal(canAccessReturnsSupportArea("finance_settlements", "payouts"), true);
    assert.equal(canAccessReturnsSupportArea("finance_settlements", "support"), false);
    assert.equal(canPerformReturnsSupportAction("finance_settlements", "update_support_case"), false);
    assert.equal(returnsSupportActionAllowed("finance_settlements", "resolve_dispute"), false);
    assert.equal(canAccessReturnsSupportArea("customer_support", "support"), true);
    assert.equal(canAccessReturnsSupportArea("customer_support", "balances"), false);
    assert.equal(returnsSupportActionAllowed("customer_support", "approve_payout_batch"), false);
    assert.equal(returnsSupportActionAllowed("customer_support", "decide_refund"), false);
  });

  test("delivery, catalogue and inventory personas get no access", () => {
    for (const role of ["delivery_operations", "catalogue_pricing", "inventory_procurement"] as const) {
      for (const area of ["returns", "refunds", "disputes", "support", "balances", "payouts"] as const) {
        assert.equal(canAccessReturnsSupportArea(role, area), false);
      }
    }
    assert.equal(canAccessReturnsSupportArea(CATALOG, "returns"), false);
  });
});

describe("Returns support validation and replay", () => {
  test("fixture state validates and corrupt state falls back", () => {
    const state = fixtureReturnsSupportState();
    assert.equal(storedReturnsSupportStateSchema.safeParse({ ...state, personaId: ADMIN }).success, true);
    assert.equal(storedReturnsSupportStateSchema.safeParse({}).success, false);
  });

  test("a terminal return decision cannot be replayed", () => {
    const store = adminStore();
    const before = store.getState().activity.length;
    const updated = ok(
      store.getState().recordReturnDecision(
        {
          locale: "bn",
          returnId: "ret-1001",
          targetStatus: "APPROVED",
          reasonCode: "return_approved",
          reason: "Return approved after size review",
        },
        ADMIN,
      ),
    );
    assert.equal(updated.status, "APPROVED");
    assert.equal(store.getState().activity.length, before + 1);
    failed(
      store.getState().recordReturnDecision(
        {
          locale: "en",
          returnId: "ret-1001",
          targetStatus: "REJECTED",
          reasonCode: "return_rejected",
          reason: "Attempt to reverse a terminal decision",
        },
        ADMIN,
      ),
      "conflict",
    );
    assert.equal(store.getState().activity.length, before + 1);
  });

  test("refund processing requires a transaction reference and rejects stale actions", () => {
    const store = adminStore();
    const approved = ok(
      store.getState().recordRefundDecision(
        {
          locale: "en",
          refundId: "ref-1002",
          targetStatus: "APPROVED",
          reasonCode: "refund_reviewed",
          reason: "Damage evidence reviewed",
        },
        ADMIN,
      ),
    );
    assert.equal(approved.status, "APPROVED");
    failed(
      store.getState().recordRefundDecision(
        {
          locale: "en",
          refundId: "ref-1002",
          targetStatus: "PROCESSING",
          reasonCode: "refund_processing",
          reason: "Missing reference attempt",
        },
        ADMIN,
      ),
      "invalid",
    );
    failed(
      store.getState().recordRefundDecision(
        {
          locale: "en",
          stale: true,
          refundId: "ref-1002",
          targetStatus: "PROCESSING",
          reasonCode: "refund_processing",
          reason: "Stale review attempt",
          transactionReference: "RFD-NEW-1002",
        },
        ADMIN,
      ),
      "stale",
    );
    const updated = ok(
      store.getState().recordRefundDecision(
        {
          locale: "en",
          refundId: "ref-1002",
          targetStatus: "PROCESSING",
          reasonCode: "refund_processing",
          reason: "Approved snapshot queued",
          transactionReference: "RFD-NEW-1002",
        },
        ADMIN,
      ),
    );
    assert.equal(updated.status, "PROCESSING");
    assert.equal(updated.transactionReference, "RFD-NEW-1002");
    assert.equal(updated.snapshotAmountPoisha, "14990000");
  });

  test("support cannot approve money and finance cannot update a case", () => {
    const store = adminStore();
    failed(
      store.getState().updateSupportCase(
        {
          locale: "en",
          caseId: "case-1001",
          targetStatus: "IN_PROGRESS",
          reasonCode: "support_progress",
          reason: "Support tried to advance a case",
        },
        FINANCE,
      ),
      "forbidden",
    );
    failed(
      store.getState().recordReturnDecision(
        {
          locale: "en",
          returnId: "ret-1001",
          targetStatus: "APPROVED",
          reasonCode: "return_approved",
          reason: "Finance tried to decide a return",
        },
        SUPPORT,
      ),
      "forbidden",
    );
  });

  test("support resolution changes only the case and appends one activity event", () => {
    const store = supportStore();
    const refundsBefore = store.getState().refunds.map((item) => item.status);
    const batchesBefore = store.getState().batches.map((item) => item.status);
    const before = store.getState().activity.length;
    const updated = ok(
      store.getState().updateSupportCase(
        {
          locale: "en",
          caseId: "case-1001",
          targetStatus: "RESOLVED",
          messageBody: "Review complete",
          messageVisibility: "customer_visible",
          resolution: "Explanation shared",
          reasonCode: "support_resolution",
          reason: "Customer question answered",
        },
        SUPPORT,
      ),
    );
    assert.equal(updated.status, "RESOLVED");
    assert.equal(updated.messages.at(-1)?.visibility, "customer_visible");
    assert.equal(store.getState().activity.length, before + 1);
    assert.deepEqual(store.getState().refunds.map((item) => item.status), refundsBefore);
    assert.deepEqual(store.getState().batches.map((item) => item.status), batchesBefore);
  });
});

describe("Returns support settlements", () => {
  test("batch approval requires reason, method and destination", () => {
    const store = financeStore();
    failed(
      store.getState().approvePayoutBatch(
        {
          locale: "en",
          batchId: "bat-1002",
          reasonCode: "batch_approval",
          reason: "Eligible entries confirmed",
          method: "bank_transfer",
          destinationRef: "X",
        },
        FINANCE,
      ),
      "invalid",
    );
    const approved = ok(
      store.getState().approvePayoutBatch(
        {
          locale: "en",
          batchId: "bat-1002",
          reasonCode: "batch_approval",
          reason: "Eligible entries confirmed",
          method: "bank_transfer",
          destinationRef: "bank-urban-1002",
        },
        FINANCE,
      ),
    );
    assert.equal(approved.status, "APPROVED");
    assert.equal(approved.destinationRef, "BANK-URBAN-1002");
  });

  test("paid outcomes require a reference and a failed item can be retried once", () => {
    const store = financeStore();
    failed(
      store.getState().recordPayoutItemOutcome(
        {
          locale: "en",
          itemId: "pit-1003-1",
          targetStatus: "PAID",
          reasonCode: "payout_paid",
          reason: "Missing reference attempt",
        },
        FINANCE,
      ),
      "invalid",
    );
    const paid = ok(
      store.getState().recordPayoutItemOutcome(
        {
          locale: "bn",
          itemId: "pit-1003-1",
          targetStatus: "PAID",
          transactionReference: "pay-urban-1002",
          reasonCode: "payout_paid",
          reason: "Transfer confirmed in mock record",
        },
        FINANCE,
      ),
    );
    assert.equal(paid.item.status, "PAID");
    assert.equal(deriveBatchStatus(paid.batch), "COMPLETED");
    failed(
      store.getState().recordPayoutItemOutcome(
        {
          locale: "en",
          itemId: "pit-1003-1",
          targetStatus: "PAID",
          transactionReference: "pay-urban-again",
          reasonCode: "payout_paid",
          reason: "Repeat on a paid item",
        },
        FINANCE,
      ),
      "conflict",
    );

    const partial = store.getState().batches.find((batch) => batch.id === "bat-1006");
    assert.equal(partial && deriveBatchStatus(partial), "PARTIAL");
    const retried = ok(
      store.getState().recordPayoutItemOutcome(
        {
          locale: "en",
          itemId: "pit-1006-2",
          targetStatus: "PAID",
          transactionReference: "pay-urban-retry-1006",
          reasonCode: "payout_retry",
          reason: "Failed transfer retried with a new reference",
        },
        FINANCE,
      ),
    );
    assert.equal(retried.item.status, "PAID");
    assert.equal(deriveBatchStatus(retried.batch), "COMPLETED");
  });

  test("payout outcomes require the finance persona", () => {
    const store = adminStore();
    failed(
      store.getState().recordPayoutItemOutcome(
        {
          locale: "en",
          itemId: "pit-1003-1",
          targetStatus: "PAID",
          transactionReference: "pay-urban-denied",
          reasonCode: "payout_paid",
          reason: "Finance action attempted with wrong active persona",
        },
        SUPPORT,
      ),
      "forbidden",
    );
  });
});

describe("Returns support journey shortcuts", () => {
  function shortcut(id: string) {
    const found = prototypeJourneyShortcuts.find((item) => item.id === id);
    assert.ok(found, `missing shortcut ${id}`);
    return found;
  }

  test("the hub, six queues, and six detail pages exist", () => {
    const base = "../app/[locale]/(admin)/admin/returns-support";
    const pages = [
      "page.tsx",
      "returns/page.tsx",
      "returns/[id]/page.tsx",
      "refunds/page.tsx",
      "refunds/[id]/page.tsx",
      "disputes/page.tsx",
      "disputes/[id]/page.tsx",
      "support/page.tsx",
      "support/[id]/page.tsx",
      "balances/page.tsx",
      "balances/[id]/page.tsx",
      "payouts/page.tsx",
      "payouts/[id]/page.tsx",
    ];
    for (const page of pages) {
      assert.ok(existsSync(new URL(`${base}/${page}`, import.meta.url)), `missing route ${page}`);
    }
  });

  test("all six queue and detail routes are reachable", () => {
    const expected = [
      ["returns-support-returns-queue", "/admin/returns-support/returns"],
      ["returns-support-return-detail", "/admin/returns-support/returns/ret-1001"],
      ["returns-support-refunds-queue", "/admin/returns-support/refunds"],
      ["returns-support-refund-detail", "/admin/returns-support/refunds/ref-1001"],
      ["returns-support-disputes-queue", "/admin/returns-support/disputes"],
      ["returns-support-dispute-detail", "/admin/returns-support/disputes/dsp-1001"],
      ["returns-support-support-queue", "/admin/returns-support/support"],
      ["returns-support-support-detail", "/admin/returns-support/support/case-1001"],
      ["returns-support-balances-queue", "/admin/returns-support/balances"],
      ["returns-support-balance-detail", "/admin/returns-support/balances/shop-homecraft"],
      ["returns-support-payouts-queue", "/admin/returns-support/payouts"],
      ["returns-support-payout-detail", "/admin/returns-support/payouts/bat-1001"],
    ] as const;
    for (const [id, href] of expected) {
      assert.equal(shortcut(id).href, href);
    }
  });

  test("customer ownership cases point at the correct order items", () => {
    assert.equal(shortcut("customer-return-item").href, "/account/orders/CU-1003?returnItem=oi-5");
    assert.equal(shortcut("customer-return-foreign-item").href, "/account/orders/CU-2000?returnItem=oi-7");
    assert.equal(shortcut("customer-return-unknown-item").href, "/account/orders/CU-1003?returnItem=oi-missing");
  });

  test("persona rehearsals keep finance, support and no access distinct", () => {
    assert.equal(shortcut("returns-support-hub-finance").suggestedPersonaId, "platform-finance");
    assert.equal(shortcut("returns-support-hub-support").suggestedPersonaId, "platform-ops-support");
    assert.equal(shortcut("returns-support-dispute-detail-finance-read-only").suggestedPersonaId, "platform-finance");
    assert.equal(shortcut("returns-support-return-detail-support-read-only").suggestedPersonaId, "platform-ops-support");
    assert.equal(shortcut("returns-support-no-access").suggestedPersonaId, "platform-catalog");
  });

  test("every scenario and invalid page has a reachable shortcut", () => {
    for (const scenario of RETURNS_SUPPORT_SCENARIOS) {
      const shortcutSuffix = scenario.replace(/_/g, "-");
      const hub = shortcut(`returns-support-hub-${shortcutSuffix}`);
      const queueId = scenario === "default"
        ? "returns-support-returns-queue"
        : `returns-support-queue-${shortcutSuffix}`;
      const queue = shortcut(queueId);
      const expectedScenario = scenario === "default" ? null : scenario;
      assert.equal(new URL(hub.href, "https://careu.test").searchParams.get("scenario"), expectedScenario);
      assert.equal(new URL(queue.href, "https://careu.test").searchParams.get("scenario"), expectedScenario);
    }
    assert.equal(shortcut("returns-support-unknown-scenario").href, "/admin/returns-support/returns?scenario=not_a_scenario");
    assert.equal(shortcut("returns-support-invalid-page").href, "/admin/returns-support/returns?page=0");
  });
});

describe("Customer return drafts", () => {
  test("foreign item input gives not_found and leaves no draft", () => {
    const store = createCustomerReturnStore();
    store.getState().resetForPersona(CUSTOMER);
    failed(
      store.getState().submitCustomerReturn(
        {
          locale: "en",
          orderNumber: "CU-2000",
          itemId: "oi-7",
          reason: "damaged_item",
          description: "This item belongs to another customer",
        },
        CUSTOMER,
      ),
      "not_found",
    );
    assert.equal(store.getState().drafts.length, 0);
  });

  test("a valid submit creates a shared return with a stable id", () => {
    const store = createCustomerReturnStore();
    store.getState().resetForPersona(CUSTOMER);
    const result = ok(
      store.getState().submitCustomerReturn(
        {
          locale: "bn",
          orderNumber: "CU-1001",
          itemId: "oi-1",
          reason: "damaged_item",
          description: "The phone arrived with a cracked screen",
        },
        CUSTOMER,
      ),
    );
    assert.equal(result.returnId.startsWith("ret-customer-"), true);
    assert.equal(store.getState().drafts.length, 1);
    const shared = getSharedReturns().find((item) => item.id === result.returnId);
    assert.equal(shared?.status, "REQUESTED");
    assert.equal(shared?.itemIds[0], "oi-1");
    const state = fixtureReturnsSupportState();
    assert.equal(getReturnById(result.returnId, state)?.id, result.returnId);
    failed(
      store.getState().submitCustomerReturn(
        {
          locale: "en",
          orderNumber: "CU-1001",
          itemId: "oi-1",
          reason: "wrong_item",
          description: "Attempting a second return for the same order",
        },
        CUSTOMER,
      ),
      "conflict",
    );
  });

  test("a customer submit leaves admin review state untouched", () => {
    const admin = adminStore();
    const before = admin.getState();
    const store = createCustomerReturnStore();
    store.getState().resetForPersona(CUSTOMER);
    const submitted = ok(
      store.getState().submitCustomerReturn(
        {
          locale: "en",
          orderNumber: "CU-1001",
          itemId: "oi-1",
          reason: "wrong_item",
          description: "A return request submitted from the customer panel",
        },
        CUSTOMER,
      ),
    );
    assert.equal(admin.getState().returns, before.returns);
    assert.equal(getReturnById("ret-1001", admin.getState())?.status, "REQUESTED");
    assert.ok(getRefundForReturn(submitted.returnId, admin.getState()) === null);
  });

  test("the customer shortcut target resolves in the shared view and admin detail", () => {
    const shared = getSharedReturns().find((item) => item.id === "ret-1001");
    assert.equal(shared?.orderNumber, "CU-1003");
    assert.deepEqual(shared?.itemIds, ["oi-5"]);
    assert.equal(shared?.customerPersonaId, CUSTOMER);
    const admin = adminStore();
    const detail = getAreaDetail("returns", "ret-1001", admin.getState());
    assert.ok(detail && "id" in detail);
    assert.equal(detail.id, "ret-1001");
  });
});
