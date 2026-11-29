/** Shared zod validation for the browser only returns support prototype. */

import { z } from "zod";
import {
  isReturnsSupportReasonAllowed,
  RETURNS_SUPPORT_REASON_CODES,
  type ReturnsSupportActionId,
  type ReturnsSupportReasonCode,
} from "../../mock/platform-admin/returns-support/index.ts";
import type { RETURNS_SUPPORT_VALIDATION_MESSAGE_KEYS } from "./returns-support-message-keys.ts";

export type ReturnsSupportValidationMessages = Record<
  keyof typeof RETURNS_SUPPORT_VALIDATION_MESSAGE_KEYS,
  string
>;

const referencePattern = /^[A-Za-z0-9][A-Za-z0-9-]{3,39}$/;
const poishaPattern = /^\d+$/;

function reasonShape(messages: ReturnsSupportValidationMessages) {
  return {
    reasonCode: z.enum(RETURNS_SUPPORT_REASON_CODES, { error: messages.reasonRequired }),
    reason: z.string().trim().min(3, messages.reasonRequired).max(280, messages.noteTooLong),
  };
}

function refineReason(
  action: ReturnsSupportActionId,
  messages: ReturnsSupportValidationMessages,
) {
  return (
    value: { reasonCode: ReturnsSupportReasonCode },
    context: z.RefinementCtx,
  ) => {
    if (!isReturnsSupportReasonAllowed(action, value.reasonCode)) {
      context.addIssue({ code: "custom", path: ["reasonCode"], message: messages.invalidReason });
    }
  };
}

export function createReturnsSupportReasonSchema(
  action: ReturnsSupportActionId,
  messages: ReturnsSupportValidationMessages,
) {
  return z.object(reasonShape(messages)).strict().superRefine(refineReason(action, messages));
}

export function createReturnDecisionSchema(messages: ReturnsSupportValidationMessages) {
  return z
    .object({
      targetStatus: z.enum(["APPROVED", "REJECTED"], { error: messages.invalidStatus }),
      ...reasonShape(messages),
    })
    .strict()
    .superRefine(refineReason("decide_return", messages));
}

export function createRefundDecisionSchema(messages: ReturnsSupportValidationMessages) {
  return z
    .object({
      targetStatus: z.enum(
        ["UNDER_REVIEW", "APPROVED", "REJECTED", "PROCESSING", "COMPLETED", "FAILED"],
        { error: messages.invalidStatus },
      ),
      transactionReference: z.string().trim().regex(referencePattern, messages.transactionRequired).optional(),
      failureReason: z.string().trim().min(3, messages.failureReasonRequired).max(280, messages.noteTooLong).optional(),
      ...reasonShape(messages),
    })
    .strict()
    .superRefine((value, context) => {
      if (!isReturnsSupportReasonAllowed("decide_refund", value.reasonCode)) {
        context.addIssue({ code: "custom", path: ["reasonCode"], message: messages.invalidReason });
      }
      if (["PROCESSING", "COMPLETED"].includes(value.targetStatus) && !value.transactionReference) {
        context.addIssue({ code: "custom", path: ["transactionReference"], message: messages.transactionRequired });
      }
      if (value.targetStatus === "FAILED" && !value.failureReason) {
        context.addIssue({ code: "custom", path: ["failureReason"], message: messages.failureReasonRequired });
      }
    });
}

export function createResolveDisputeSchema(messages: ReturnsSupportValidationMessages) {
  return z
    .object({
      targetStatus: z.enum(["RESOLVED", "REJECTED", "CANCELLED"], { error: messages.invalidStatus }),
      resolution: z.string().trim().min(3, messages.resolutionRequired).max(280, messages.noteTooLong),
      eligibilityImpact: z
        .string()
        .trim()
        .min(3, messages.eligibilityImpactRequired)
        .max(280, messages.noteTooLong),
      moneyImpactPoisha: z.string().trim().regex(poishaPattern, messages.invalidMoney).optional(),
      ...reasonShape(messages),
    })
    .strict()
    .superRefine(refineReason("resolve_dispute", messages));
}

export function createSupportCaseSchema(messages: ReturnsSupportValidationMessages) {
  return z
    .object({
      targetStatus: z.enum(
        ["OPEN", "IN_PROGRESS", "WAITING_CUSTOMER", "RESOLVED", "CLOSED"],
        { error: messages.invalidStatus },
      ),
      messageBody: z.string().trim().max(280, messages.noteTooLong).optional(),
      messageVisibility: z.enum(["customer_visible", "internal"], { error: messages.invalidVisibility }).optional(),
      resolution: z.string().trim().max(280, messages.noteTooLong).optional(),
      ...reasonShape(messages),
    })
    .strict()
    .superRefine((value, context) => {
      if (!isReturnsSupportReasonAllowed("update_support_case", value.reasonCode)) {
        context.addIssue({ code: "custom", path: ["reasonCode"], message: messages.invalidReason });
      }
      if (["RESOLVED", "CLOSED"].includes(value.targetStatus) && !value.resolution) {
        context.addIssue({ code: "custom", path: ["resolution"], message: messages.resolutionRequired });
      }
      if (value.messageBody && value.messageBody.trim().length === 0) {
        context.addIssue({ code: "custom", path: ["messageBody"], message: messages.messageRequired });
      }
    });
}

export function createApprovePayoutBatchSchema(messages: ReturnsSupportValidationMessages) {
  return z
    .object({
      method: z.enum(["bank_transfer", "mobile_wallet"], { error: messages.invalidMethod }),
      destinationRef: z.string().trim().regex(referencePattern, messages.destinationRequired),
      ...reasonShape(messages),
    })
    .strict()
    .superRefine(refineReason("approve_payout_batch", messages));
}

export function createPayoutItemOutcomeSchema(messages: ReturnsSupportValidationMessages) {
  return z
    .object({
      targetStatus: z.enum(["PAID", "FAILED", "CANCELLED"], { error: messages.invalidStatus }),
      transactionReference: z.string().trim().regex(referencePattern, messages.transactionRequired).optional(),
      failureReason: z.string().trim().min(3, messages.failureReasonRequired).max(280, messages.noteTooLong).optional(),
      ...reasonShape(messages),
    })
    .strict()
    .superRefine((value, context) => {
      if (!isReturnsSupportReasonAllowed("record_payout_item", value.reasonCode)) {
        context.addIssue({ code: "custom", path: ["reasonCode"], message: messages.invalidReason });
      }
      if (value.targetStatus === "PAID" && !value.transactionReference) {
        context.addIssue({ code: "custom", path: ["transactionReference"], message: messages.transactionRequired });
      }
      if (value.targetStatus === "FAILED" && !value.failureReason) {
        context.addIssue({ code: "custom", path: ["failureReason"], message: messages.failureReasonRequired });
      }
    });
}

export const returnsSupportLocaleSchema = z.enum(["en", "bn"]);

const localizedTextSchema = z.object({ en: z.string(), bn: z.string() });
const poishaSchema = z.string().regex(poishaPattern);

const localEventSchema = z.object({
  id: z.string(),
  status: z.enum(["OPEN", "UNDER_REVIEW", "RESOLVED", "REJECTED", "CANCELLED"]),
  atLabel: localizedTextSchema,
  actorPersonaId: z.string(),
  note: z.string().optional(),
});

const supportStatusEventSchema = z.object({
  id: z.string(),
  status: z.enum(["OPEN", "IN_PROGRESS", "WAITING_CUSTOMER", "RESOLVED", "CLOSED"]),
  atLabel: localizedTextSchema,
  actorPersonaId: z.string(),
  note: z.string().optional(),
});

const supportMessageSchema = z.object({
  id: z.string(),
  authorLabel: localizedTextSchema,
  body: z.string(),
  visibility: z.enum(["customer_visible", "internal"]),
  atLabel: localizedTextSchema,
});

const returnRequestSchema = z.object({
  id: z.string(),
  orderNumber: z.string(),
  shipmentId: z.string(),
  itemIds: z.array(z.string()),
  shopId: z.string(),
  shopLabel: localizedTextSchema,
  customerPersonaId: z.string(),
  reason: localizedTextSchema,
  description: z.string(),
  status: z.enum(["REQUESTED", "UNDER_REVIEW", "APPROVED", "REJECTED"]),
  requestedBy: z.string(),
  requestedAtLabel: localizedTextSchema,
  fixtureKey: z.string(),
  disputeId: z.string().optional(),
  overlayByPersona: z.string().optional(),
  reviewedAtLabel: localizedTextSchema.optional(),
  reviewReason: z.string().optional(),
});

const refundReviewSchema = z.object({
  id: z.string(),
  orderNumber: z.string(),
  shipmentId: z.string(),
  itemId: z.string(),
  shopId: z.string(),
  shopLabel: localizedTextSchema,
  snapshotAmountPoisha: poishaSchema,
  currency: z.literal("BDT"),
  methodStatusLabel: localizedTextSchema,
  status: z.enum(["REQUESTED", "UNDER_REVIEW", "APPROVED", "PROCESSING", "COMPLETED", "FAILED", "REJECTED"]),
  reason: z.string(),
  requestedBy: z.string(),
  requestedAtLabel: localizedTextSchema,
  returnRequestId: z.string().optional(),
  transactionReference: z.string().optional(),
  updatedAtLabel: localizedTextSchema.optional(),
  overlayByPersona: z.string().optional(),
});

const disputeReviewSchema = z.object({
  id: z.string(),
  shopId: z.string(),
  shopLabel: localizedTextSchema,
  orderNumber: z.string().optional(),
  shipmentId: z.string().optional(),
  itemId: z.string().optional(),
  customerExplanation: localizedTextSchema,
  sellerExplanation: localizedTextSchema,
  evidenceLabels: z.array(localizedTextSchema),
  orderHistory: z.array(localizedTextSchema),
  itemHistory: z.array(localizedTextSchema),
  status: z.enum(["OPEN", "UNDER_REVIEW", "RESOLVED", "REJECTED", "CANCELLED"]),
  eligibilityImpact: localizedTextSchema,
  moneyImpactPoisha: poishaSchema.optional(),
  createdAtLabel: localizedTextSchema,
  decisionReason: z.string().optional(),
  resolution: localizedTextSchema.optional(),
  resolvedBy: z.string().optional(),
  resolvedAtLabel: localizedTextSchema.optional(),
  history: z.array(localEventSchema),
  overlayByPersona: z.string().optional(),
});

const supportCaseReviewSchema = z.object({
  id: z.string(),
  customerPersonaId: z.string(),
  category: localizedTextSchema,
  priority: z.enum(["low", "normal", "high"]),
  status: z.enum(["OPEN", "IN_PROGRESS", "WAITING_CUSTOMER", "RESOLVED", "CLOSED"]),
  subject: localizedTextSchema,
  orderNumber: z.string().optional(),
  itemId: z.string().optional(),
  shopId: z.string().optional(),
  statusEvents: z.array(supportStatusEventSchema),
  messages: z.array(supportMessageSchema),
  resolution: z.string().optional(),
  createdAtLabel: localizedTextSchema,
  resolvedAtLabel: localizedTextSchema.optional(),
  overlayByPersona: z.string().optional(),
});

const eligibilityEntrySchema = z.object({
  id: z.string(),
  shopId: z.string(),
  orderNumber: z.string(),
  itemId: z.string(),
  itemLabel: localizedTextSchema,
  deliveryStatus: z.string(),
  status: z.enum(["PENDING", "ELIGIBLE", "BLOCKED", "SETTLED", "VOID"]),
  reasonLabel: localizedTextSchema,
  refundId: z.string().optional(),
  disputeId: z.string().optional(),
  payoutItemId: z.string().optional(),
});

const sellerBalanceSchema = z.object({
  shopId: z.string(),
  shopLabel: localizedTextSchema,
  isFirstParty: z.boolean(),
  availablePoisha: poishaSchema,
  pendingPoisha: poishaSchema,
  blockedPoisha: poishaSchema,
  eligibilityEntries: z.array(eligibilityEntrySchema),
});

const payoutItemSchema = z.object({
  id: z.string(),
  batchId: z.string(),
  shopId: z.string(),
  shopLabel: localizedTextSchema,
  amountPoisha: poishaSchema,
  status: z.enum(["PENDING", "PROCESSING", "PAID", "FAILED", "CANCELLED"]),
  method: z.string().optional(),
  destinationRef: z.string().optional(),
  transactionReference: z.string().optional(),
  failureReason: z.string().optional(),
  processedAtLabel: localizedTextSchema.optional(),
  overlayByPersona: z.string().optional(),
});

const payoutBatchSchema = z.object({
  id: z.string(),
  status: z.enum(["DRAFT", "PENDING_APPROVAL", "APPROVED", "PROCESSING", "COMPLETED", "PARTIAL", "FAILED"]),
  method: z.string().optional(),
  destinationRef: z.string().optional(),
  totalAmountPoisha: poishaSchema,
  approvalReason: z.string().optional(),
  approvedBy: z.string().optional(),
  approvedAtLabel: localizedTextSchema.optional(),
  items: z.array(payoutItemSchema),
  processedAtLabel: localizedTextSchema.optional(),
  overlayByPersona: z.string().optional(),
});

const activitySchema = z.object({
  id: z.string(),
  actorPersona: z.string(),
  actionCode: z.enum([
    "decide_return",
    "decide_refund",
    "resolve_dispute",
    "update_support_case",
    "approve_payout_batch",
    "record_payout_item",
  ]),
  entityType: z.enum(["returns", "refunds", "disputes", "support", "balances", "payouts"]),
  entityId: z.string(),
  reasonCode: z.enum(RETURNS_SUPPORT_REASON_CODES),
  reason: z.string(),
  timeLabel: localizedTextSchema,
});

/** Persisted state is validated before merge; corruption falls back to fixtures. */
export const storedReturnsSupportStateSchema = z.object({
  personaId: z.string().nullable(),
  returns: z.array(returnRequestSchema),
  refunds: z.array(refundReviewSchema),
  disputes: z.array(disputeReviewSchema),
  cases: z.array(supportCaseReviewSchema),
  balances: z.array(sellerBalanceSchema),
  batches: z.array(payoutBatchSchema),
  activity: z.array(activitySchema),
});
