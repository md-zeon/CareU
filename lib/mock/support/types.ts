/**
 * Contracts for the customer support and trust prototype.
 *
 * Everything here is browser side display data. Public help and policy content
 * is shared fixtures; cases and drafts are filtered by the active mock customer
 * so one persona never reads another persona's case. No HTTP route or Prisma
 * model is involved.
 */

import { ACCOUNT_CUSTOMER_ID, OTHER_CUSTOMER_ID } from "../account/types";
import type { LocalizedText } from "../types";

export const SUPPORT_CUSTOMER_IDS: string[] = [ACCOUNT_CUSTOMER_ID, OTHER_CUSTOMER_ID];
export const SEARCH_RESULT_CAP = 12;
export const CASE_LIST_CAP = 10;
export const CASE_REFERENCE_START = 1001;

export type SupportErrorCode =
  | "not_found"
  | "invalid"
  | "forbidden"
  | "storage_error"
  | "submit_failed"
  | "unknown";

export type SupportFieldErrors = Record<string, string[]>;

export type SupportError = {
  code: SupportErrorCode;
  messageKey: string;
  retryable: boolean;
  fieldErrors?: SupportFieldErrors;
};

export type SupportResult<T> = { ok: true; data: T } | { ok: false; error: SupportError };

export type BreadcrumbCrumb = { label: LocalizedText; href: string };

export type HelpCategory = {
  categoryId: string;
  label: LocalizedText;
  description: LocalizedText;
  sortOrder: number;
  articleCount: number;
};

export type HelpArticle = {
  articleId: string;
  slug: string;
  categoryId: string;
  title: LocalizedText;
  summary: LocalizedText;
  body: LocalizedText[];
  tags: LocalizedText[];
  updatedLabel: LocalizedText;
  popular: boolean;
};

export type ArticleDetail = HelpArticle & {
  category: HelpCategory;
  breadcrumb: BreadcrumbCrumb[];
};

export type PolicyKind =
  | "returns"
  | "delivery"
  | "cash_on_delivery"
  | "privacy"
  | "terms"
  | "consent";

export type PolicySection = {
  sectionId: string;
  heading: LocalizedText;
  body: LocalizedText;
  /** next-intl keys in the Support namespace. Never a business value. */
  pendingMarkerKeys: string[];
};

export type PolicyPage = {
  slug: string;
  kind: PolicyKind;
  title: LocalizedText;
  updatedLabel: LocalizedText;
  sections: PolicySection[];
};

export type SupportCategoryId = "delivery" | "returns" | "payment" | "product" | "other";
export type SupportPriority = "low" | "normal" | "high";
export type SupportCaseStatus = "open" | "in_progress" | "resolved" | "closed";

export const SUPPORT_CATEGORY_IDS: SupportCategoryId[] = [
  "delivery",
  "returns",
  "payment",
  "product",
  "other",
];
export const SUPPORT_PRIORITIES: SupportPriority[] = ["low", "normal", "high"];
export const SUPPORT_CASE_STATUSES: SupportCaseStatus[] = ["open", "in_progress", "resolved", "closed"];

/** Validated order context derived from the shared mock order fixtures. */
export type SupportOrderContext = {
  orderId: string;
  orderNumber: string;
  shipmentId?: string;
  shopName: LocalizedText;
  statusLabel: LocalizedText;
};

export type SupportCaseView = {
  caseId: string;
  reference: string;
  customerPersonaId: string;
  category: SupportCategoryId;
  priority: SupportPriority;
  status: SupportCaseStatus;
  summary: string;
  createdAt: string;
  updatedAt: string;
  orderId?: string;
  orderNumber?: string;
  shipmentId?: string;
  shopName?: LocalizedText;
};

export type SupportCaseStatusEvent = {
  eventId: string;
  caseId: string;
  status: SupportCaseStatus;
  at: string;
  note: LocalizedText;
};

export type SupportCaseDetail = SupportCaseView & {
  events: SupportCaseStatusEvent[];
};

export type SupportDraft = {
  customerPersonaId: string;
  category: SupportCategoryId;
  priority: SupportPriority;
  description: string;
  orderId?: string;
  orderNumber?: string;
  shipmentId?: string;
  shopName?: LocalizedText;
  updatedAt: string;
};

export type SupportVariant =
  | "default"
  | "empty"
  | "loading"
  | "error"
  | "not_found"
  | "invalid"
  | "submit_failed"
  | "unknown_context";

export type SupportScenarioId =
  | "default"
  | "help_empty_search"
  | "article_not_found"
  | "policy_not_found"
  | "invalid_form"
  | "submit_failed"
  | "empty_cases"
  | "case_not_found"
  | "loading"
  | "error"
  | "unknown_order_context"
  | "unknown_scenario";

export type SupportScenario = {
  id: SupportScenarioId;
  helpVariant: SupportVariant;
  articleVariant: SupportVariant;
  policyVariant: SupportVariant;
  intakeVariant: SupportVariant;
  caseVariant: SupportVariant;
};

/** Kept for callers that want the persona ids without importing the account module. */
export const supportCustomerIds = SUPPORT_CUSTOMER_IDS;
