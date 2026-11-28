/** Typed browser only records for the seller and listing moderation prototype. */

import type { LocalizedText } from "../../../mock/types.ts";
import type { AdminPlatformRole } from "../types.ts";

export const MODERATION_FLOW_IDS = ["applications", "shops", "listings", "trust"] as const;
export type ModerationFlowId = (typeof MODERATION_FLOW_IDS)[number];

export const MODERATION_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "changes_requested",
  "active",
  "paused",
  "suspended",
  "not_trusted",
  "trusted",
  "flagged",
  "removed",
] as const;
export type ModerationStatus = (typeof MODERATION_STATUSES)[number];

export const MODERATION_DECISIONS = [
  "approve",
  "reject",
  "pause",
  "suspend",
  "reactivate",
  "request_changes",
  "grant_trust",
  "revoke_trust",
  "flag",
  "remove",
  "resubmit",
] as const;
export type ModerationDecision = (typeof MODERATION_DECISIONS)[number];

export const MODERATION_REASON_CODES = [
  "incomplete_documents",
  "identity_mismatch",
  "policy_risk",
  "quality_issue",
  "restricted_category",
  "customer_report",
  "duplicate_listing",
  "shop_review",
  "seller_request",
  "other",
] as const;
export type ModerationReasonCode = (typeof MODERATION_REASON_CODES)[number];

export const MODERATION_FILTER_KEYS = [
  "documents",
  "identity",
  "quality",
  "report",
  "routine",
] as const;
export type ModerationFilterKey = (typeof MODERATION_FILTER_KEYS)[number];

export const MODERATION_SUBJECT_KINDS = ["application", "shop", "listing", "seller"] as const;
export type ModerationSubjectKind = (typeof MODERATION_SUBJECT_KINDS)[number];

export type ModerationEventType = "created" | "decision" | "resubmission" | "trust_action";

export type ModerationEvidenceRef = {
  id: string;
  label: LocalizedText;
};

export type MockReviewEvent = {
  id: string;
  reviewId: string;
  subjectKind: ModerationSubjectKind;
  subjectId: string;
  eventType: ModerationEventType;
  actorPersonaId: string;
  decision?: ModerationDecision;
  reasonCode?: ModerationReasonCode;
  note?: string;
  createdAtLabel: LocalizedText;
};

type ModerationRecordBase = {
  id: string;
  subjectId: string;
  subjectKind: ModerationSubjectKind;
  subjectLabel: LocalizedText;
  subjectTypeLabel: LocalizedText;
  summary: LocalizedText;
  status: ModerationStatus;
  risk: "high" | "standard";
  filterKey: ModerationFilterKey;
  submittedAtLabel: LocalizedText;
  documentRefs: ModerationEvidenceRef[];
  mediaRefs: ModerationEvidenceRef[];
  flagCount: number;
  resubmissionCount: number;
  decision?: ModerationDecision;
  reasonCode?: ModerationReasonCode;
  note?: string;
  reviewerPersonaId?: string;
  decidedAtLabel?: LocalizedText;
  history: MockReviewEvent[];
};

export type MockSellerApplicationReview = ModerationRecordBase & { kind: "applications" };
export type MockShopReview = ModerationRecordBase & {
  kind: "shops";
  listingVisibilityLabel: LocalizedText;
};
export type MockListingReview = ModerationRecordBase & {
  kind: "listings";
  shopId: string;
};
export type MockTrustReview = ModerationRecordBase & { kind: "trust" };

export type ModerationRecord =
  | MockSellerApplicationReview
  | MockShopReview
  | MockListingReview
  | MockTrustReview;

export type MockTrustAction = {
  id: string;
  subjectKind: ModerationSubjectKind;
  subjectId: string;
  action: ModerationDecision;
  reasonCode: ModerationReasonCode;
  note?: string;
  reviewerPersonaId: string;
  createdAtLabel: LocalizedText;
  evidenceRefs: ModerationEvidenceRef[];
};

export type ModerationPersonaScope = {
  roleKey: AdminPlatformRole;
  visibleFlowIds: ModerationFlowId[];
  /** Empty means read only. */
  allowedActions: ModerationDecision[];
  readOnly: boolean;
};

export type ModerationQueueTab = {
  status: ModerationStatus | "all";
  count: number;
};

export type ModerationQueuePage = {
  flow: ModerationFlowId;
  rows: ModerationRecord[];
  tabs: ModerationQueueTab[];
  filterOptions: ModerationFilterKey[];
  status: ModerationStatus | "all";
  filter: ModerationFilterKey | "all";
  page: number;
  pageSize: number;
  totalPages: number;
  totalRows: number;
};

export type ModerationStatusFilter = ModerationStatus | "all";
export type ModerationFilterValue = ModerationFilterKey | "all";
