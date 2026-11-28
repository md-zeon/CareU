/** Focused regression tests for the seller moderation browser prototype. */
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  buildModerationQueuePage,
  canAccessModerationFlow,
  canPerformModerationAction,
  getAvailableDecisions,
  getModerationFixtureRecord,
  getModerationRecord,
  isModerationReadOnly,
  moderationFixtureRecords,
  parseModerationFilter,
  parseModerationPage,
  parseModerationScenario,
  parseModerationStatus,
  requiresReason,
  MODERATION_DECISIONS,
  MODERATION_FLOW_IDS,
  MODERATION_PAGE_SIZE,
  MODERATION_REASON_CODES,
  MODERATION_STATUSES,
} from "../lib/mock/platform-admin/moderation/index.ts";
import {
  createModerationDecisionSchema,
  storedModerationStateSchema,
} from "../lib/store/admin/moderation-schemas.ts";
import {
  MODERATION_MESSAGE_KEYS,
  MODERATION_VALIDATION_MESSAGE_KEYS,
} from "../lib/store/admin/moderation-message-keys.ts";
import {
  MODERATION_STORAGE_KEY,
  MODERATION_STORAGE_VERSION,
} from "../lib/store/admin/moderation-types.ts";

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

const dynamicModerationKeys = [
  "moderation.hub.eyebrow",
  "moderation.hub.title",
  "moderation.hub.intro",
  "moderation.hub.openQueue",
  "moderation.hub.reviewNote",
  "moderation.queue.eyebrow",
  "moderation.queue.subject",
  "moderation.queue.type",
  "moderation.queue.status",
  "moderation.queue.submitted",
  "moderation.queue.flags",
  "moderation.queue.all",
  "moderation.queue.filterLabel",
  "moderation.queue.filterAll",
  "moderation.queue.loadingTitle",
  "moderation.queue.emptyTitle",
  "moderation.queue.emptyMessage",
  "moderation.queue.errorTitle",
  "moderation.queue.retry",
  "moderation.queue.successTitle",
  "moderation.queue.successMessage",
  "moderation.queue.previous",
  "moderation.queue.next",
  "moderation.queue.pageLabel",
  "moderation.queue.open",
  "moderation.queue.readOnly",
  "moderation.detail.eyebrow",
  "moderation.detail.summaryTitle",
  "moderation.detail.risk",
  "moderation.detail.riskHigh",
  "moderation.detail.riskStandard",
  "moderation.detail.submitted",
  "moderation.detail.documentsTitle",
  "moderation.detail.mediaTitle",
  "moderation.detail.controlledAccess",
  "moderation.detail.noDocuments",
  "moderation.detail.noMedia",
  "moderation.detail.historyTitle",
  "moderation.detail.backToQueue",
  "moderation.detail.trustActionsTitle",
  "moderation.detail.noTrustActions",
  "moderation.detail.flags",
  "moderation.detail.resubmissions",
  "moderation.detail.visibility",
  "moderation.detail.reviewer",
  "moderation.detail.actor",
  "moderation.detail.decision",
  "moderation.detail.reason",
  "moderation.detail.note",
  "moderation.detail.at",
  "moderation.detail.readOnlyNote",
  "moderation.detail.terminalTitle",
  "moderation.detail.terminalMessage",
  "moderation.detail.resubmit",
  "moderation.detail.resubmitSuccess",
  "moderation.detail.notFoundTitle",
  "moderation.detail.notFoundMessage",
  "moderation.form.title",
  "moderation.form.decisionLabel",
  "moderation.form.decisionPlaceholder",
  "moderation.form.reasonLabel",
  "moderation.form.reasonPlaceholder",
  "moderation.form.noteLabel",
  "moderation.form.notePlaceholder",
  "moderation.form.submit",
  "moderation.form.successTitle",
  "moderation.form.successMessage",
  "moderation.form.readOnlyNote",
  ...MODERATION_FLOW_IDS.flatMap((flow) => [
    `moderation.flow.${flow}.label`,
    `moderation.flow.${flow}.description`,
  ]),
  ...MODERATION_STATUSES.map((status) => `moderation.status.${status}`),
  ...MODERATION_REASON_CODES.map((code) => `moderation.reason.${code}`),
  ...MODERATION_DECISIONS.map((action) => `moderation.decision.${action}`),
  ...["created", "decision", "resubmission", "trust_action"].map((event) => `moderation.event.${event}`),
  ...["application", "shop", "listing", "seller"].map((kind) => `moderation.subject.${kind}`),
  ...["documents", "identity", "quality", "report", "routine"].map((key) => `moderation.filter.${key}`),
];

describe("Moderation bilingual message keys", () => {
  for (const locale of ["en", "bn"]) {
    test(`${locale} catalog contains every moderation message`, () => {
      const catalog = readMessages(locale);
      const keys = [...Object.values(MODERATION_MESSAGE_KEYS), ...dynamicModerationKeys];
      for (const key of keys) {
        assert.equal(typeof resolveMessage(catalog, `Admin.${key}`), "string", `Missing Admin.${key}`);
      }
    });
  }
});

describe("Moderation getters and query parsing", () => {
  test("unknown query values fall back to safe defaults", () => {
    assert.equal(parseModerationScenario("not_a_scenario"), "default");
    assert.equal(parseModerationScenario(undefined), "default");
    assert.equal(parseModerationPage("0"), 1);
    assert.equal(parseModerationPage("-2"), 1);
    assert.equal(parseModerationPage("abc"), 1);
    assert.equal(parseModerationPage("3"), 3);
    assert.equal(parseModerationStatus("listings", "not_a_status"), "all");
    assert.equal(parseModerationStatus("listings", "changes_requested"), "changes_requested");
    assert.equal(parseModerationFilter("not_a_filter"), "all");
    assert.equal(parseModerationFilter("quality"), "quality");
  });

  test("queue pages are fixed size and clamp to the last page", () => {
    const fixtures = moderationFixtureRecords().applications;
    const first = buildModerationQueuePage("applications", fixtures, { page: 1 });
    const last = buildModerationQueuePage("applications", fixtures, { page: 99 });

    assert.equal(MODERATION_PAGE_SIZE, 10);
    assert.equal(first.rows.length, 10);
    assert.equal(first.totalPages, Math.ceil(fixtures.length / 10));
    assert.equal(last.page, first.totalPages);
    assert.equal(last.rows.length, fixtures.length % 10 || 10);
  });

  test("records resolve by either fixture id or stable subject id", () => {
    const fixtures = moderationFixtureRecords();
    const byId = getModerationFixtureRecord("applications", "review-app-1");
    const bySubject = getModerationRecord("applications", "app-1", {
      applications: fixtures.applications,
      shops: fixtures.shops,
      listings: fixtures.listings,
      trust: fixtures.trust,
    });

    assert.equal(byId?.id, "review-app-1");
    assert.equal(bySubject?.id, "review-app-1");
    assert.equal(getModerationFixtureRecord("applications", "missing"), null);
  });
});

describe("Moderation persona scope", () => {
  test("platform admin has every flow and action", () => {
    assert.equal(canAccessModerationFlow("platform_admin", "trust"), true);
    assert.equal(isModerationReadOnly("platform_admin"), false);
    assert.deepEqual(getAvailableDecisions("applications", "pending", "platform_admin"), [
      "approve",
      "reject",
    ]);
  });

  test("catalogue is limited to listing review", () => {
    assert.equal(canAccessModerationFlow("catalogue_pricing", "listings"), true);
    assert.equal(canAccessModerationFlow("catalogue_pricing", "applications"), false);
    assert.equal(canPerformModerationAction("catalogue_pricing", "approve"), true);
    assert.equal(canPerformModerationAction("catalogue_pricing", "flag"), false);
  });

  test("support reads reports and history but records no decisions", () => {
    assert.equal(canAccessModerationFlow("customer_support", "trust"), true);
    assert.equal(isModerationReadOnly("customer_support"), true);
    assert.deepEqual(getAvailableDecisions("trust", "flagged", "customer_support"), []);
    assert.equal(canPerformModerationAction("customer_support", "flag"), false);
  });

  test("inventory, delivery and finance have no moderation access", () => {
    for (const role of ["inventory_procurement", "delivery_operations", "finance_settlements"]) {
      for (const flow of MODERATION_FLOW_IDS) {
        assert.equal(canAccessModerationFlow(role, flow), false);
      }
    }
  });

  test("reason rules distinguish approvals, reactivation and resubmission", () => {
    assert.equal(requiresReason("approve"), false);
    assert.equal(requiresReason("reactivate"), false);
    assert.equal(requiresReason("resubmit"), false);
    assert.equal(requiresReason("reject"), true);
    assert.equal(requiresReason("flag"), true);
  });
});

describe("Moderation decision validation", () => {
  const schema = createModerationDecisionSchema(MODERATION_VALIDATION_MESSAGE_KEYS);

  test("a reasoned rejection is accepted", () => {
    const result = schema.safeParse({ decision: "reject", reasonCode: "identity_mismatch" });
    assert.equal(result.success, true);
  });

  test("an unexplained rejection is blocked with a reason field error", () => {
    const result = schema.safeParse({ decision: "reject" });
    assert.equal(result.success, false);
    if (!result.success) {
      const fields = result.error.flatten().fieldErrors as Record<string, string[] | undefined>;
      assert.deepEqual(fields.reasonCode, [MODERATION_MESSAGE_KEYS.invalidReason]);
    }
  });

  test("approval takes an optional note but no reason code", () => {
    assert.equal(schema.safeParse({ decision: "approve" }).success, true);
    const withReason = schema.safeParse({ decision: "approve", reasonCode: "policy_risk" });
    assert.equal(withReason.success, false);
    if (!withReason.success) {
      const fields = withReason.error.flatten().fieldErrors as Record<string, string[] | undefined>;
      assert.deepEqual(fields.reasonCode, [MODERATION_MESSAGE_KEYS.reasonNotAllowed]);
    }
  });

  test("corrupted persisted state is rejected by the schema", () => {
    assert.equal(
      storedModerationStateSchema.safeParse({
        personaId: "persona-platform-admin",
        applications: "not-an-array",
      }).success,
      false,
    );
  });
});

describe("Moderation browser store", () => {
  test("decisions append history, terminal repeats are rejected, and resubmission keeps history", async () => {
    const { createModerationStore } = await import("../lib/store/admin/moderation-store.ts");
    const store = createModerationStore();
    const admin = "persona-platform-admin";
    store.getState().resetForPersona(admin);

    const initial = store.getState().applications.find((record) => record.subjectId === "app-1");
    assert.ok(initial);

    const invalid = store.getState().decide(
      { flow: "applications", id: "app-1", decision: "reject", locale: "en" },
      admin,
    );
    assert.equal(invalid.ok, false);
    assert.equal(invalid.ok === false && invalid.error.fieldErrors?.reasonCode?.[0], MODERATION_MESSAGE_KEYS.invalidReason);

    const rejected = store.getState().decide(
      {
        flow: "applications",
        id: "app-1",
        decision: "reject",
        reasonCode: "identity_mismatch",
        locale: "en",
      },
      admin,
    );
    assert.equal(rejected.ok, true);
    const afterReject = store.getState().applications.find((record) => record.subjectId === "app-1");
    assert.equal(afterReject?.status, "rejected");
    assert.equal(afterReject?.history.length, initial.history.length + 1);

    const repeated = store.getState().decide(
      {
        flow: "applications",
        id: "app-1",
        decision: "reject",
        reasonCode: "identity_mismatch",
        locale: "en",
      },
      admin,
    );
    assert.equal(repeated.ok, false);
    assert.equal(repeated.ok === false && repeated.error.code, "conflict");
    assert.equal(
      store.getState().applications.find((record) => record.subjectId === "app-1")?.history.length,
      initial.history.length + 1,
    );

    const resubmitted = store.getState().resubmit(
      { flow: "applications", id: "app-1", locale: "en" },
      admin,
    );
    assert.equal(resubmitted.ok, true);
    const afterResubmit = store.getState().applications.find((record) => record.subjectId === "app-1");
    assert.equal(afterResubmit?.status, "pending");
    assert.equal(afterResubmit?.resubmissionCount, initial.resubmissionCount + 1);
    assert.equal(afterResubmit?.history.length, initial.history.length + 2);
  });

  test("trust decisions record a separate trust action and respect read only personas", async () => {
    const { createModerationStore } = await import("../lib/store/admin/moderation-store.ts");
    const store = createModerationStore();
    const admin = "persona-platform-admin";
    store.getState().resetForPersona(admin);

    const before = store.getState().trustActions.length;
    const granted = store.getState().decide(
      {
        flow: "trust",
        id: "shop-urban",
        decision: "grant_trust",
        reasonCode: "seller_request",
        locale: "bn",
      },
      admin,
    );
    assert.equal(granted.ok, true);
    assert.equal(store.getState().trustActions.length, before + 1);
    assert.equal(store.getState().trustActions.at(-1)?.action, "grant_trust");
    assert.equal(store.getState().trust.find((record) => record.subjectId === "shop-urban")?.status, "trusted");

    store.getState().resetForPersona("persona-platform-support");
    const blocked = store.getState().decide(
      {
        flow: "trust",
        id: "list-shirt-urban",
        decision: "flag",
        reasonCode: "customer_report",
        locale: "en",
      },
      "persona-platform-support",
    );
    assert.equal(blocked.ok, false);
    assert.equal(blocked.ok === false && blocked.error.code, "forbidden");
  });

  test("persona changes reset fixtures and corrupt storage falls back safely", async () => {
    storageEntries.clear();
    testLocalStorage.setItem(
      MODERATION_STORAGE_KEY,
      JSON.stringify({
        version: MODERATION_STORAGE_VERSION,
        state: { personaId: "persona-platform-admin", applications: "corrupt" },
      }),
    );

    const { createModerationStore } = await import("../lib/store/admin/moderation-store.ts");
    const store = createModerationStore();
    await store.persist.rehydrate();

    assert.equal(store.getState().personaId, null);
    assert.equal(store.getState().applications.length, moderationFixtureRecords().applications.length);
    assert.equal(store.getState().applications[0]?.id, "review-app-1");

    store.getState().resetForPersona("persona-platform-catalog");
    assert.equal(store.getState().personaId, "persona-platform-catalog");

    store.getState().resetForPersona("persona-platform-admin");
    assert.equal(store.getState().personaId, "persona-platform-admin");
    assert.equal(store.getState().applications[0]?.status, "pending");
  });
});
