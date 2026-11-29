/** State, actions and typed envelopes for the returns support prototype. */

import type {
  DisputeReview,
  PayoutBatchReview,
  PayoutItemReview,
  RefundReview,
  RefundStatus,
  ReturnsSupportActivityEvent,
  ReturnsSupportDataState,
  ReturnsSupportReasonCode,
  ReturnRequest,
  SupportCaseReview,
  SupportCaseStatus,
} from "../../mock/platform-admin/returns-support/index.ts";

export const RETURNS_SUPPORT_STORAGE_KEY = "careu.prototype.admin-returns-support-v1";
export const RETURNS_SUPPORT_STORAGE_VERSION = 1;

export type ReturnsSupportLocale = "en" | "bn";

export type ReturnsSupportStoredState = ReturnsSupportDataState & {
  personaId: string | null;
};

export type ReturnsSupportBaseInput = {
  locale: ReturnsSupportLocale;
  stale?: boolean;
};

type ReasonInput = {
  reasonCode: ReturnsSupportReasonCode;
  reason: string;
};

export type RecordReturnDecisionInput = ReturnsSupportBaseInput &
  ReasonInput & {
    returnId: string;
    targetStatus: "APPROVED" | "REJECTED";
  };

export type RecordRefundDecisionInput = ReturnsSupportBaseInput &
  ReasonInput & {
    refundId: string;
    targetStatus: RefundStatus;
    transactionReference?: string;
    failureReason?: string;
  };

export type ResolveDisputeInput = ReturnsSupportBaseInput &
  ReasonInput & {
    disputeId: string;
    targetStatus: "RESOLVED" | "REJECTED" | "CANCELLED";
    resolution: string;
    eligibilityImpact: string;
    moneyImpactPoisha?: string;
  };

export type UpdateSupportCaseInput = ReturnsSupportBaseInput &
  ReasonInput & {
    caseId: string;
    targetStatus: SupportCaseStatus;
    messageBody?: string;
    messageVisibility?: "customer_visible" | "internal";
    resolution?: string;
  };

export type ApprovePayoutBatchInput = ReturnsSupportBaseInput &
  ReasonInput & {
    batchId: string;
    method: "bank_transfer" | "mobile_wallet";
    destinationRef: string;
  };

export type RecordPayoutItemOutcomeInput = ReturnsSupportBaseInput &
  ReasonInput & {
    itemId: string;
    targetStatus: "PAID" | "FAILED" | "CANCELLED";
    transactionReference?: string;
    failureReason?: string;
  };

export type ReturnsSupportErrorCode = "invalid" | "forbidden" | "not_found" | "conflict" | "stale";

export type ReturnsSupportError = {
  code: ReturnsSupportErrorCode;
  messageKey: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export type ReturnsSupportFailure = { ok: false; error: ReturnsSupportError };
export type ReturnsSupportResult<T> = { ok: true; data: T } | ReturnsSupportFailure;

export type ReturnsSupportActions = {
  resetForPersona: (personaId: string) => void;
  recordReturnDecision: (
    input: RecordReturnDecisionInput,
    activePersonaId: string,
  ) => ReturnsSupportResult<ReturnRequest>;
  recordRefundDecision: (
    input: RecordRefundDecisionInput,
    activePersonaId: string,
  ) => ReturnsSupportResult<RefundReview>;
  resolveDispute: (
    input: ResolveDisputeInput,
    activePersonaId: string,
  ) => ReturnsSupportResult<DisputeReview>;
  updateSupportCase: (
    input: UpdateSupportCaseInput,
    activePersonaId: string,
  ) => ReturnsSupportResult<SupportCaseReview>;
  approvePayoutBatch: (
    input: ApprovePayoutBatchInput,
    activePersonaId: string,
  ) => ReturnsSupportResult<PayoutBatchReview>;
  recordPayoutItemOutcome: (
    input: RecordPayoutItemOutcomeInput,
    activePersonaId: string,
  ) => ReturnsSupportResult<{ item: PayoutItemReview; batch: PayoutBatchReview }>;
  clear: () => void;
};

export type ReturnsSupportStore = ReturnsSupportStoredState & ReturnsSupportActions;

export type ReturnsSupportActivity = ReturnsSupportActivityEvent;
