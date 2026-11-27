/** Pure helpers for support results, dates, labels, and search matching. */

import type { Locale } from "@/lib/i18n/routing";
import type { LocalizedText } from "../types";
import type {
  SupportCategoryId,
  SupportCaseStatus,
  SupportError,
  SupportFieldErrors,
  SupportPriority,
  SupportResult,
} from "./types";

export function supportError(
  code: SupportError["code"],
  messageKey: string,
  retryable = false,
  fieldErrors?: SupportFieldErrors,
): SupportError {
  return { code, messageKey, retryable, fieldErrors };
}

export function supportSuccess<T>(data: T): SupportResult<T> {
  return { ok: true, data };
}

/** True when a support link supplied an order or shipment that needs validation. */
export function hasSupportContextArgs(orderRef?: string, shipmentId?: string): boolean {
  return Boolean(orderRef || shipmentId);
}

export function supportFailure<T>(error: SupportError): SupportResult<T> {
  return { ok: false, error };
}

export function supportNotFound<T>(messageKey = "notFoundMessage"): SupportResult<T> {
  return supportFailure(supportError("not_found", messageKey));
}

export function formatSupportDate(value: string, locale: Locale): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase().replace(/\s+/g, " ");
}

/** Matching is deterministic over the localized title, summary, and tags. */
export function matchesHelpArticle(
  article: { title: LocalizedText; summary: LocalizedText; tags: LocalizedText[] },
  query: string,
  locale: Locale,
): boolean {
  const needle = normalize(query);
  if (!needle) return false;
  const fields = [article.title[locale], article.summary[locale], ...article.tags.map((tag) => tag[locale])];
  return fields.some((field) => normalize(field).includes(needle));
}

export function statusLabelKey(status: SupportCaseStatus): string {
  return `status_${status}`;
}

export function categoryLabelKey(category: SupportCategoryId): string {
  return `category_${category}`;
}

export function priorityLabelKey(priority: SupportPriority): string {
  return `priority_${priority}`;
}

export function pendingMarkerTitleKey(): string {
  return "pendingTitle";
}

export function pendingMarkerBadgeKey(): string {
  return "pendingBadge";
}
