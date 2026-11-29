/**
 * Browser only returns support store. Actions change mock state in memory and
 * in localStorage; no Prisma query, HTTP call, server action or audit row is used.
 */

import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import { z } from "zod";
import { l, type LocalizedText } from "../../mock/types.ts";
import {
  fixtureReturnsSupportState,
  fixedTimeLabel,
  PLATFORM_PERSONA_IDS,
  returnsSupportActionAllowed,
  returnsSupportLocalized,
  roleKeyForPlatformPersona,
  updateSharedRefund,
  updateSharedReturn,
  type DisputeReview,
  type PayoutBatchReview,
  type PayoutItemReview,
  type RefundReview,
  type ReturnRequest,
  type ReturnsSupportActivityEvent,
  type ReturnsSupportActionId,
  type ReturnsSupportReasonCode,
  type SupportCaseReview,
} from "../../mock/platform-admin/returns-support/index.ts";
import {
  RETURNS_SUPPORT_MESSAGE_KEYS,
  RETURNS_SUPPORT_VALIDATION_MESSAGE_KEYS,
} from "./returns-support-message-keys.ts";
import {
  createApprovePayoutBatchSchema,
  createPayoutItemOutcomeSchema,
  createRefundDecisionSchema,
  createResolveDisputeSchema,
  createReturnDecisionSchema,
  createSupportCaseSchema,
  returnsSupportLocaleSchema,
  storedReturnsSupportStateSchema,
} from "./returns-support-schemas.ts";
import {
  RETURNS_SUPPORT_STORAGE_KEY,
  RETURNS_SUPPORT_STORAGE_VERSION,
  type ApprovePayoutBatchInput,
  type RecordPayoutItemOutcomeInput,
  type RecordRefundDecisionInput,
  type RecordReturnDecisionInput,
  type ResolveDisputeInput,
  type ReturnsSupportFailure,
  type ReturnsSupportResult,
  type ReturnsSupportStore,
  type ReturnsSupportStoredState,
  type UpdateSupportCaseInput,
} from "./returns-support-types.ts";

const returnDecisionSchema = createReturnDecisionSchema(RETURNS_SUPPORT_VALIDATION_MESSAGE_KEYS);
const refundDecisionSchema = createRefundDecisionSchema(RETURNS_SUPPORT_VALIDATION_MESSAGE_KEYS);
const disputeSchema = createResolveDisputeSchema(RETURNS_SUPPORT_VALIDATION_MESSAGE_KEYS);
const supportCaseSchema = createSupportCaseSchema(RETURNS_SUPPORT_VALIDATION_MESSAGE_KEYS);
const batchSchema = createApprovePayoutBatchSchema(RETURNS_SUPPORT_VALIDATION_MESSAGE_KEYS);
const payoutItemSchema = createPayoutItemOutcomeSchema(RETURNS_SUPPORT_VALIDATION_MESSAGE_KEYS);

const returnTransitions: Record<ReturnRequest["status"], readonly ("APPROVED" | "REJECTED")[]> = {
  REQUESTED: ["APPROVED", "REJECTED"],
  UNDER_REVIEW: ["APPROVED", "REJECTED"],
  APPROVED: [],
  REJECTED: [],
};

const refundTransitions: Record<RefundReview["status"], readonly RefundReview["status"][]> = {
  REQUESTED: ["UNDER_REVIEW", "REJECTED"],
  UNDER_REVIEW: ["APPROVED", "REJECTED"],
  APPROVED: ["PROCESSING"],
  PROCESSING: ["COMPLETED", "FAILED"],
  COMPLETED: [],
  FAILED: [],
  REJECTED: [],
};

const supportTransitions: Record<SupportCaseReview["status"], readonly SupportCaseReview["status"][]> = {
  OPEN: ["IN_PROGRESS", "WAITING_CUSTOMER", "RESOLVED", "CLOSED"],
  IN_PROGRESS: ["WAITING_CUSTOMER", "RESOLVED", "CLOSED"],
  WAITING_CUSTOMER: ["IN_PROGRESS", "RESOLVED", "CLOSED"],
  RESOLVED: [],
  CLOSED: [],
};

let sequence = 0;

function nextId(prefix: string): string {
  sequence += 1;
  return `${prefix}-local-${Date.now().toString(36)}-${sequence}`;
}

function fixtureState(): ReturnsSupportStoredState {
  return { ...fixtureReturnsSupportState(), personaId: null };
}

export const initialReturnsSupportState = fixtureState();

function failure(
  code: ReturnsSupportFailure["error"]["code"],
  messageKey: string,
  fieldErrors?: ReturnsSupportFailure["error"]["fieldErrors"],
): ReturnsSupportFailure {
  return { ok: false, error: { code, messageKey, fieldErrors } };
}

function normalizeState(persisted: unknown): ReturnsSupportStoredState {
  const parsed = storedReturnsSupportStateSchema.safeParse(persisted);
  if (!parsed.success) return fixtureState();
  const value = parsed.data;
  const personaId =
    typeof value.personaId === "string" && PLATFORM_PERSONA_IDS.includes(value.personaId)
      ? value.personaId
      : null;
  return { ...value, personaId };
}

function guardAction(
  state: ReturnsSupportStoredState,
  activePersonaId: string,
  action: ReturnsSupportActionId,
): ReturnsSupportFailure | null {
  const roleKey = roleKeyForPlatformPersona(activePersonaId);
  if (state.personaId !== activePersonaId || !roleKey) {
    return failure("forbidden", RETURNS_SUPPORT_MESSAGE_KEYS.forbidden);
  }
  if (!returnsSupportActionAllowed(roleKey, action)) {
    return failure("forbidden", RETURNS_SUPPORT_MESSAGE_KEYS.forbidden);
  }
  return null;
}

function guardLocale(input: { locale: string }): ReturnsSupportFailure | null {
  if (!returnsSupportLocaleSchema.safeParse(input.locale).success) {
    return failure("invalid", RETURNS_SUPPORT_MESSAGE_KEYS.invalidLocale);
  }
  return null;
}

function event(
  state: ReturnsSupportStoredState,
  actorPersona: string,
  actionCode: ReturnsSupportActivityEvent["actionCode"],
  entityId: string,
  reasonCode: ReturnsSupportReasonCode,
  reason: string,
): ReturnsSupportActivityEvent {
  return {
    id: nextId("rs-evt"),
    actorPersona,
    actionCode,
    entityType: actionCode === "decide_return" ? "returns" : actionCode === "decide_refund" ? "refunds" : actionCode === "resolve_dispute" ? "disputes" : actionCode === "update_support_case" ? "support" : "payouts",
    entityId,
    reasonCode,
    reason,
    timeLabel: fixedTimeLabel(state.activity.length + 1),
  };
}

function isFirstPartyShop(shopId: string): boolean {
  return shopId === "shop-caru";
}

function authorLabel(actorPersonaId: string): LocalizedText {
  return actorPersonaId === "persona-platform-admin"
    ? l("Platform admin", "প্ল্যাটফর্ম অ্যাডমিন")
    : l("Customer support", "ক্রেতা সহায়তা");
}

export function createReturnsSupportStore() {
  return createStore<ReturnsSupportStore>()(
    persist<ReturnsSupportStore, [], [], ReturnsSupportStoredState>(
      (set, get) => ({
        ...initialReturnsSupportState,

        resetForPersona: (personaId) => {
          if (!PLATFORM_PERSONA_IDS.includes(personaId)) {
            set(fixtureState());
            return;
          }
          set({ ...fixtureState(), personaId });
        },

        recordReturnDecision: (
          input: RecordReturnDecisionInput,
          activePersonaId: string,
        ): ReturnsSupportResult<ReturnRequest> => {
          const state = get();
          const blocked = guardAction(state, activePersonaId, "decide_return") ?? guardLocale(input);
          if (blocked) return blocked;
          if (input.stale) return failure("stale", RETURNS_SUPPORT_MESSAGE_KEYS.stale);
          const record = state.returns.find((item) => item.id === input.returnId);
          if (!record) return failure("not_found", RETURNS_SUPPORT_MESSAGE_KEYS.notFound);
          if (!returnTransitions[record.status].includes(input.targetStatus)) {
            return failure("conflict", RETURNS_SUPPORT_MESSAGE_KEYS.terminal);
          }

          const parsed = returnDecisionSchema.safeParse({
            targetStatus: input.targetStatus,
            reasonCode: input.reasonCode,
            reason: input.reason,
          });
          if (!parsed.success) {
            return failure("invalid", RETURNS_SUPPORT_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }

          const timeLabel = fixedTimeLabel(state.activity.length + 1);
          const updated: ReturnRequest = {
            ...record,
            status: parsed.data.targetStatus,
            reviewedAtLabel: timeLabel,
            reviewReason: parsed.data.reason,
          };
          set({
            returns: state.returns.map((item) => (item.id === record.id ? updated : item)),
            activity: [
              ...state.activity,
              event(state, activePersonaId, "decide_return", record.id, parsed.data.reasonCode, parsed.data.reason),
            ],
          });
          updateSharedReturn(record.id, {
            status: parsed.data.targetStatus,
            reviewedAtLabel: timeLabel,
            reviewReason: parsed.data.reason,
          });
          return { ok: true, data: updated };
        },

        recordRefundDecision: (
          input: RecordRefundDecisionInput,
          activePersonaId: string,
        ): ReturnsSupportResult<RefundReview> => {
          const state = get();
          const blocked = guardAction(state, activePersonaId, "decide_refund") ?? guardLocale(input);
          if (blocked) return blocked;
          if (input.stale) return failure("stale", RETURNS_SUPPORT_MESSAGE_KEYS.stale);
          const record = state.refunds.find((item) => item.id === input.refundId);
          if (!record) return failure("not_found", RETURNS_SUPPORT_MESSAGE_KEYS.notFound);
          if (!refundTransitions[record.status].includes(input.targetStatus)) {
            return failure("conflict", RETURNS_SUPPORT_MESSAGE_KEYS.terminal);
          }

          const parsed = refundDecisionSchema.safeParse({
            targetStatus: input.targetStatus,
            transactionReference: input.transactionReference,
            failureReason: input.failureReason,
            reasonCode: input.reasonCode,
            reason: input.reason,
          });
          if (!parsed.success) {
            return failure("invalid", RETURNS_SUPPORT_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }

          const transactionReference = parsed.data.transactionReference?.toUpperCase();
          if (
            transactionReference &&
            state.refunds.some((item) => item.id !== record.id && item.transactionReference?.toUpperCase() === transactionReference)
          ) {
            return failure("conflict", RETURNS_SUPPORT_MESSAGE_KEYS.duplicateReference, {
              transactionReference: [RETURNS_SUPPORT_MESSAGE_KEYS.duplicateReference],
            });
          }

          const timeLabel = fixedTimeLabel(state.activity.length + 1);
          const updated: RefundReview = {
            ...record,
            status: parsed.data.targetStatus,
            reason: parsed.data.failureReason ?? parsed.data.reason,
            transactionReference: transactionReference ?? record.transactionReference,
            updatedAtLabel: timeLabel,
          };
          set({
            refunds: state.refunds.map((item) => (item.id === record.id ? updated : item)),
            activity: [
              ...state.activity,
              event(state, activePersonaId, "decide_refund", record.id, parsed.data.reasonCode, parsed.data.reason),
            ],
          });
          updateSharedRefund(record.id, {
            status: parsed.data.targetStatus,
            reason: updated.reason,
            transactionReference: updated.transactionReference,
            updatedAtLabel: timeLabel,
          });
          return { ok: true, data: updated };
        },

        resolveDispute: (
          input: ResolveDisputeInput,
          activePersonaId: string,
        ): ReturnsSupportResult<DisputeReview> => {
          const state = get();
          const blocked = guardAction(state, activePersonaId, "resolve_dispute") ?? guardLocale(input);
          if (blocked) return blocked;
          if (input.stale) return failure("stale", RETURNS_SUPPORT_MESSAGE_KEYS.stale);
          const record = state.disputes.find((item) => item.id === input.disputeId);
          if (!record) return failure("not_found", RETURNS_SUPPORT_MESSAGE_KEYS.notFound);
          if (record.status === "RESOLVED" || record.status === "REJECTED" || record.status === "CANCELLED") {
            return failure("conflict", RETURNS_SUPPORT_MESSAGE_KEYS.terminal);
          }

          const parsed = disputeSchema.safeParse({
            targetStatus: input.targetStatus,
            resolution: input.resolution,
            eligibilityImpact: input.eligibilityImpact,
            moneyImpactPoisha: input.moneyImpactPoisha,
            reasonCode: input.reasonCode,
            reason: input.reason,
          });
          if (!parsed.success) {
            return failure("invalid", RETURNS_SUPPORT_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }

          const timeLabel = fixedTimeLabel(state.activity.length + 1);
          const updated: DisputeReview = {
            ...record,
            status: parsed.data.targetStatus,
            decisionReason: parsed.data.reason,
            resolution: returnsSupportLocalized(parsed.data.resolution),
            eligibilityImpact: returnsSupportLocalized(parsed.data.eligibilityImpact),
            moneyImpactPoisha: parsed.data.moneyImpactPoisha ?? record.moneyImpactPoisha,
            resolvedBy: activePersonaId,
            resolvedAtLabel: timeLabel,
            history: [
              ...record.history,
              {
                id: nextId("de"),
                status: parsed.data.targetStatus,
                atLabel: timeLabel,
                actorPersonaId: activePersonaId,
                note: parsed.data.reason,
              },
            ],
          };
          set({
            disputes: state.disputes.map((item) => (item.id === record.id ? updated : item)),
            activity: [
              ...state.activity,
              event(state, activePersonaId, "resolve_dispute", record.id, parsed.data.reasonCode, parsed.data.reason),
            ],
          });
          return { ok: true, data: updated };
        },

        updateSupportCase: (
          input: UpdateSupportCaseInput,
          activePersonaId: string,
        ): ReturnsSupportResult<SupportCaseReview> => {
          const state = get();
          const blocked = guardAction(state, activePersonaId, "update_support_case") ?? guardLocale(input);
          if (blocked) return blocked;
          if (input.stale) return failure("stale", RETURNS_SUPPORT_MESSAGE_KEYS.stale);
          const record = state.cases.find((item) => item.id === input.caseId);
          if (!record) return failure("not_found", RETURNS_SUPPORT_MESSAGE_KEYS.notFound);
          if (!supportTransitions[record.status].includes(input.targetStatus)) {
            return failure("conflict", RETURNS_SUPPORT_MESSAGE_KEYS.terminal);
          }

          const parsed = supportCaseSchema.safeParse({
            targetStatus: input.targetStatus,
            messageBody: input.messageBody,
            messageVisibility: input.messageVisibility,
            resolution: input.resolution,
            reasonCode: input.reasonCode,
            reason: input.reason,
          });
          if (!parsed.success) {
            return failure("invalid", RETURNS_SUPPORT_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }

          const timeLabel = fixedTimeLabel(state.activity.length + 1);
          const updated: SupportCaseReview = {
            ...record,
            status: parsed.data.targetStatus,
            statusEvents: [
              ...record.statusEvents,
              {
                id: nextId("se"),
                status: parsed.data.targetStatus,
                atLabel: timeLabel,
                actorPersonaId: activePersonaId,
                note: parsed.data.reason,
              },
            ],
            messages:
              parsed.data.messageBody && parsed.data.messageBody.trim().length > 0
                ? [
                    ...record.messages,
                    {
                      id: nextId("sm"),
                      authorLabel: authorLabel(activePersonaId),
                      body: parsed.data.messageBody,
                      visibility: parsed.data.messageVisibility ?? "internal",
                      atLabel: timeLabel,
                    },
                  ]
                : record.messages,
            resolution: parsed.data.resolution ?? record.resolution,
            resolvedAtLabel: ["RESOLVED", "CLOSED"].includes(parsed.data.targetStatus) ? timeLabel : record.resolvedAtLabel,
          };
          set({
            cases: state.cases.map((item) => (item.id === record.id ? updated : item)),
            activity: [
              ...state.activity,
              event(state, activePersonaId, "update_support_case", record.id, parsed.data.reasonCode, parsed.data.reason),
            ],
          });
          return { ok: true, data: updated };
        },

        approvePayoutBatch: (
          input: ApprovePayoutBatchInput,
          activePersonaId: string,
        ): ReturnsSupportResult<PayoutBatchReview> => {
          const state = get();
          const blocked = guardAction(state, activePersonaId, "approve_payout_batch") ?? guardLocale(input);
          if (blocked) return blocked;
          if (input.stale) return failure("stale", RETURNS_SUPPORT_MESSAGE_KEYS.stale);
          const batch = state.batches.find((item) => item.id === input.batchId);
          if (!batch) return failure("not_found", RETURNS_SUPPORT_MESSAGE_KEYS.notFound);
          if (batch.status !== "DRAFT" && batch.status !== "PENDING_APPROVAL") {
            return failure("conflict", RETURNS_SUPPORT_MESSAGE_KEYS.terminal);
          }
          if (batch.items.some((item) => isFirstPartyShop(item.shopId))) {
            return failure("forbidden", RETURNS_SUPPORT_MESSAGE_KEYS.forbidden);
          }

          const parsed = batchSchema.safeParse({
            method: input.method,
            destinationRef: input.destinationRef,
            reasonCode: input.reasonCode,
            reason: input.reason,
          });
          if (!parsed.success) {
            return failure("invalid", RETURNS_SUPPORT_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }
          const destinationRef = parsed.data.destinationRef.toUpperCase();
          const timeLabel = fixedTimeLabel(state.activity.length + 1);
          const updated: PayoutBatchReview = {
            ...batch,
            status: "APPROVED",
            method: parsed.data.method,
            destinationRef,
            approvalReason: parsed.data.reason,
            approvedBy: activePersonaId,
            approvedAtLabel: timeLabel,
            items: batch.items.map((item) => ({ ...item, method: item.method ?? parsed.data.method, destinationRef: item.destinationRef ?? destinationRef })),
          };
          set({
            batches: state.batches.map((item) => (item.id === batch.id ? updated : item)),
            activity: [
              ...state.activity,
              event(state, activePersonaId, "approve_payout_batch", batch.id, parsed.data.reasonCode, parsed.data.reason),
            ],
          });
          return { ok: true, data: updated };
        },

        recordPayoutItemOutcome: (
          input: RecordPayoutItemOutcomeInput,
          activePersonaId: string,
        ): ReturnsSupportResult<{ item: PayoutItemReview; batch: PayoutBatchReview }> => {
          const state = get();
          const blocked = guardAction(state, activePersonaId, "record_payout_item") ?? guardLocale(input);
          if (blocked) return blocked;
          if (input.stale) return failure("stale", RETURNS_SUPPORT_MESSAGE_KEYS.stale);
          const batch = state.batches.find((candidate) => candidate.items.some((item) => item.id === input.itemId));
          const item = batch?.items.find((candidate) => candidate.id === input.itemId);
          if (!batch || !item) return failure("not_found", RETURNS_SUPPORT_MESSAGE_KEYS.notFound);
          if (isFirstPartyShop(item.shopId)) return failure("forbidden", RETURNS_SUPPORT_MESSAGE_KEYS.forbidden);
          if (["DRAFT", "PENDING_APPROVAL"].includes(batch.status)) {
            return failure("conflict", RETURNS_SUPPORT_MESSAGE_KEYS.invalidTransition);
          }
          if (item.status === "PAID" || item.status === "CANCELLED" || (item.status === "FAILED" && input.targetStatus !== "PAID")) {
            return failure("conflict", RETURNS_SUPPORT_MESSAGE_KEYS.terminal);
          }
          if (item.status === "FAILED" && input.targetStatus === "PAID" && !input.transactionReference) {
            return failure("invalid", RETURNS_SUPPORT_MESSAGE_KEYS.invalid, {
              transactionReference: [RETURNS_SUPPORT_MESSAGE_KEYS.duplicateReference],
            });
          }

          const parsed = payoutItemSchema.safeParse({
            targetStatus: input.targetStatus,
            transactionReference: input.transactionReference,
            failureReason: input.failureReason,
            reasonCode: input.reasonCode,
            reason: input.reason,
          });
          if (!parsed.success) {
            return failure("invalid", RETURNS_SUPPORT_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }

          const transactionReference = parsed.data.transactionReference?.toUpperCase();
          if (
            transactionReference &&
            state.batches.some((candidate) =>
              candidate.items.some(
                (candidateItem) =>
                  candidateItem.id !== item.id && candidateItem.transactionReference?.toUpperCase() === transactionReference,
              ),
            )
          ) {
            return failure("conflict", RETURNS_SUPPORT_MESSAGE_KEYS.duplicateReference, {
              transactionReference: [RETURNS_SUPPORT_MESSAGE_KEYS.duplicateReference],
            });
          }
          if (item.status === "FAILED" && transactionReference === item.transactionReference?.toUpperCase()) {
            return failure("conflict", RETURNS_SUPPORT_MESSAGE_KEYS.duplicateReference, {
              transactionReference: [RETURNS_SUPPORT_MESSAGE_KEYS.duplicateReference],
            });
          }

          const timeLabel = fixedTimeLabel(state.activity.length + 1);
          const updatedItem: PayoutItemReview = {
            ...item,
            status: parsed.data.targetStatus,
            transactionReference: transactionReference ?? item.transactionReference,
            failureReason: parsed.data.failureReason,
            processedAtLabel: timeLabel,
          };
          const updatedBatch: PayoutBatchReview = {
            ...batch,
            items: batch.items.map((candidate) => (candidate.id === item.id ? updatedItem : candidate)),
          };
          set({
            batches: state.batches.map((candidate) => (candidate.id === batch.id ? updatedBatch : candidate)),
            activity: [
              ...state.activity,
              event(state, activePersonaId, "record_payout_item", item.id, parsed.data.reasonCode, parsed.data.reason),
            ],
          });
          return { ok: true, data: { item: updatedItem, batch: updatedBatch } };
        },

        clear: () => set(fixtureState()),
      }),
      {
        name: RETURNS_SUPPORT_STORAGE_KEY,
        version: RETURNS_SUPPORT_STORAGE_VERSION,
        skipHydration: true,
        partialize: (state): ReturnsSupportStoredState => ({
          personaId: state.personaId,
          returns: state.returns,
          refunds: state.refunds,
          disputes: state.disputes,
          cases: state.cases,
          balances: state.balances,
          batches: state.batches,
          activity: state.activity,
        }),
        merge: (persisted, current) => ({ ...current, ...normalizeState(persisted) }),
      },
    ),
  );
}

export type ReturnsSupportStoreApi = ReturnType<typeof createReturnsSupportStore>;
