/** Browser only contracts for the returns, refunds, disputes and settlements prototype. */

import type { LocalizedText } from "../../../mock/types.ts";
import type { AdminPlatformRole } from "../types.ts";

export const RETURNS_SUPPORT_AREAS = [
  "returns",
  "refunds",
  "disputes",
  "support",
  "balances",
  "payouts",
] as const;
export type ReturnsSupportAreaId = (typeof RETURNS_SUPPORT_AREAS)[number];

export const RETURNS_SUPPORT_ACTIONS = [
  "decide_return",
  "decide_refund",
  "resolve_dispute",
  "update_support_case",
  "approve_payout_batch",
  "record_payout_item",
] as const;
export type ReturnsSupportActionId = (typeof RETURNS_SUPPORT_ACTIONS)[number];

export const RETURNS_SUPPORT_REASON_CODES = [
  "return_approved",
  "return_rejected",
  "refund_reviewed",
  "refund_processing",
  "refund_completed",
  "refund_failed",
  "dispute_decision",
  "support_progress",
  "support_message",
  "support_resolution",
  "batch_approval",
  "payout_paid",
  "payout_failed",
  "payout_retry",
  "other",
] as const;
export type ReturnsSupportReasonCode = (typeof RETURNS_SUPPORT_REASON_CODES)[number];

export const RETURNS_SUPPORT_SCENARIOS = [
  "default",
  "empty",
  "loading",
  "error",
  "success",
  "stale",
  "validation",
  "not_found",
  "no_access",
] as const;
export type ReturnsSupportScenario = (typeof RETURNS_SUPPORT_SCENARIOS)[number];

export const RETURN_STATUSES = ["REQUESTED", "UNDER_REVIEW", "APPROVED", "REJECTED"] as const;
export type ReturnStatus = (typeof RETURN_STATUSES)[number];

export const REFUND_STATUSES = [
  "REQUESTED",
  "UNDER_REVIEW",
  "APPROVED",
  "PROCESSING",
  "COMPLETED",
  "FAILED",
  "REJECTED",
] as const;
export type RefundStatus = (typeof REFUND_STATUSES)[number];

export const DISPUTE_STATUSES = ["OPEN", "UNDER_REVIEW", "RESOLVED", "REJECTED", "CANCELLED"] as const;
export type DisputeStatus = (typeof DISPUTE_STATUSES)[number];

export const SUPPORT_CASE_STATUSES = ["OPEN", "IN_PROGRESS", "WAITING_CUSTOMER", "RESOLVED", "CLOSED"] as const;
export type SupportCaseStatus = (typeof SUPPORT_CASE_STATUSES)[number];

export const ELIGIBILITY_STATUSES = ["PENDING", "ELIGIBLE", "BLOCKED", "SETTLED", "VOID"] as const;
export type EligibilityStatus = (typeof ELIGIBILITY_STATUSES)[number];

export const PAYOUT_BATCH_STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "APPROVED",
  "PROCESSING",
  "COMPLETED",
  "PARTIAL",
  "FAILED",
] as const;
export type PayoutBatchStatus = (typeof PAYOUT_BATCH_STATUSES)[number];

export const PAYOUT_ITEM_STATUSES = ["PENDING", "PROCESSING", "PAID", "FAILED", "CANCELLED"] as const;
export type PayoutItemStatus = (typeof PAYOUT_ITEM_STATUSES)[number];

export const CUSTOMER_RETURN_REASONS = [
  "damaged_item",
  "wrong_item",
  "size_or_fit",
  "changed_mind",
  "other",
] as const;
export type CustomerReturnReason = (typeof CUSTOMER_RETURN_REASONS)[number];

export const RETURNS_SUPPORT_SORTS = ["newest", "reference", "status"] as const;
export type ReturnsSupportSort = (typeof RETURNS_SUPPORT_SORTS)[number];

export const RETURNS_SUPPORT_FILTERS = [
  "all",
  "careu_first_party",
  "third_party",
  "blocked",
  "unresolved",
  "cod",
  "online",
  "needs_attention",
] as const;
export type ReturnsSupportFilter = (typeof RETURNS_SUPPORT_FILTERS)[number];

/** Decimal string of integer poisha so mock records survive JSON serialisation. */
export type ReturnsSupportMoney = string;

export type ReturnRequest = {
  id: string;
  orderNumber: string;
  shipmentId: string;
  itemIds: string[];
  shopId: string;
  shopLabel: LocalizedText;
  customerPersonaId: string;
  reason: LocalizedText;
  description: string;
  status: ReturnStatus;
  requestedBy: string;
  requestedAtLabel: LocalizedText;
  fixtureKey: string;
  disputeId?: string;
  overlayByPersona?: string;
  reviewedAtLabel?: LocalizedText;
  reviewReason?: string;
};

export type RefundReview = {
  id: string;
  orderNumber: string;
  shipmentId: string;
  itemId: string;
  shopId: string;
  shopLabel: LocalizedText;
  snapshotAmountPoisha: ReturnsSupportMoney;
  currency: "BDT";
  methodStatusLabel: LocalizedText;
  status: RefundStatus;
  reason: string;
  requestedBy: string;
  requestedAtLabel: LocalizedText;
  returnRequestId?: string;
  transactionReference?: string;
  updatedAtLabel?: LocalizedText;
  overlayByPersona?: string;
};

export type DisputeEvent = {
  id: string;
  status: DisputeStatus;
  atLabel: LocalizedText;
  actorPersonaId: string;
  note?: string;
};

export type DisputeReview = {
  id: string;
  shopId: string;
  shopLabel: LocalizedText;
  orderNumber?: string;
  shipmentId?: string;
  itemId?: string;
  customerExplanation: LocalizedText;
  sellerExplanation: LocalizedText;
  evidenceLabels: LocalizedText[];
  orderHistory: LocalizedText[];
  itemHistory: LocalizedText[];
  status: DisputeStatus;
  eligibilityImpact: LocalizedText;
  moneyImpactPoisha?: ReturnsSupportMoney;
  createdAtLabel: LocalizedText;
  decisionReason?: string;
  resolution?: LocalizedText;
  resolvedBy?: string;
  resolvedAtLabel?: LocalizedText;
  history: DisputeEvent[];
  overlayByPersona?: string;
};

export type SupportMessage = {
  id: string;
  authorLabel: LocalizedText;
  body: string;
  visibility: "customer_visible" | "internal";
  atLabel: LocalizedText;
};

export type SupportStatusEvent = {
  id: string;
  status: SupportCaseStatus;
  atLabel: LocalizedText;
  actorPersonaId: string;
  note?: string;
};

export type SupportCaseReview = {
  id: string;
  customerPersonaId: string;
  category: LocalizedText;
  priority: "low" | "normal" | "high";
  status: SupportCaseStatus;
  subject: LocalizedText;
  orderNumber?: string;
  itemId?: string;
  shopId?: string;
  statusEvents: SupportStatusEvent[];
  messages: SupportMessage[];
  resolution?: string;
  createdAtLabel: LocalizedText;
  resolvedAtLabel?: LocalizedText;
  overlayByPersona?: string;
};

export type EligibilityEntry = {
  id: string;
  shopId: string;
  orderNumber: string;
  itemId: string;
  itemLabel: LocalizedText;
  deliveryStatus: string;
  status: EligibilityStatus;
  reasonLabel: LocalizedText;
  refundId?: string;
  disputeId?: string;
  payoutItemId?: string;
};

export type SellerBalanceView = {
  shopId: string;
  shopLabel: LocalizedText;
  isFirstParty: boolean;
  availablePoisha: ReturnsSupportMoney;
  pendingPoisha: ReturnsSupportMoney;
  blockedPoisha: ReturnsSupportMoney;
  eligibilityEntries: EligibilityEntry[];
};

export type PayoutItemReview = {
  id: string;
  batchId: string;
  shopId: string;
  shopLabel: LocalizedText;
  amountPoisha: ReturnsSupportMoney;
  status: PayoutItemStatus;
  method?: string;
  destinationRef?: string;
  transactionReference?: string;
  failureReason?: string;
  processedAtLabel?: LocalizedText;
  overlayByPersona?: string;
};

export type PayoutBatchReview = {
  id: string;
  status: PayoutBatchStatus;
  method?: string;
  destinationRef?: string;
  totalAmountPoisha: ReturnsSupportMoney;
  approvalReason?: string;
  approvedBy?: string;
  approvedAtLabel?: LocalizedText;
  items: PayoutItemReview[];
  processedAtLabel?: LocalizedText;
  overlayByPersona?: string;
};

export type ReturnsSupportActivityEvent = {
  id: string;
  actorPersona: string;
  actionCode: ReturnsSupportActionId;
  entityType: ReturnsSupportAreaId;
  entityId: string;
  reasonCode: ReturnsSupportReasonCode;
  reason: string;
  timeLabel: LocalizedText;
};

export type CustomerReturnDraft = {
  personaId: string;
  orderNumber: string;
  itemId: string;
  reason: CustomerReturnReason;
  description: string;
  savedAtLabel: LocalizedText;
  submittedReturnId?: string;
};

export type ReturnsSupportDataState = {
  returns: ReturnRequest[];
  refunds: RefundReview[];
  disputes: DisputeReview[];
  cases: SupportCaseReview[];
  balances: SellerBalanceView[];
  batches: PayoutBatchReview[];
  activity: ReturnsSupportActivityEvent[];
};

export type ReturnsSupportPersonaScope = {
  roleKey: AdminPlatformRole;
  visibleAreaIds: ReturnsSupportAreaId[];
  allowedActions: ReturnsSupportActionId[];
  readOnly: boolean;
};

export type ReturnsSupportListPage<T> = {
  rows: T[];
  page: number;
  pageSize: number;
  totalPages: number;
  totalRows: number;
  sort: ReturnsSupportSort;
  status: string;
  filter: ReturnsSupportFilter;
};

export type ReturnsSupportHubSummary = {
  requests: number;
  openReturns: number;
  pendingRefunds: number;
  openDisputes: number;
  openCases: number;
  blockedBalances: number;
  approvalBatches: number;
};

export type ReturnsSupportAttentionItem = {
  id: string;
  area: ReturnsSupportAreaId;
  reference: string;
  label: LocalizedText;
};

export type PendingPolicyKey =
  | "returnWindow"
  | "refundWindow"
  | "returnShippingCost"
  | "refundLimits"
  | "codRefundMethod"
  | "payoutCadence"
  | "payoutMinimum"
  | "commissionRates"
  | "taxTreatment";

export type PendingPolicyNote = {
  key: PendingPolicyKey;
  label: LocalizedText;
};
