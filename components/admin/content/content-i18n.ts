/** Translation and display helpers for the browser only admin content journey. */

import { formatPrice } from "@/lib/catalog/price";
import type { Locale } from "@/lib/i18n/routing";
import type { LocalizedText } from "@/lib/mock/types";
import type {
  ContentActionId,
  ContentLocale,
  ContentReasonCode,
} from "@/lib/mock/platform-admin/content";

export type ContentT = (
  key: string,
  values?: Record<string, string | number>,
) => string;

const KNOWN_STATUSES = new Set([
  "DRAFT",
  "ACTIVE",
  "PREVIEWED",
  "PUBLISHED",
  "QUEUED",
  "SENT",
  "FAILED",
  "APPLIED",
  "email",
  "in_app",
  "seller",
  "careu",
  "all",
]);

const KNOWN_ACTIONS = new Set<ContentActionId>([
  "save_content_draft",
  "preview_content_draft",
  "publish_content_draft",
  "apply_theme",
  "restore_theme",
  "restore_theme_default",
  "save_template",
  "activate_template",
  "send_test_notice",
  "retry_delivery",
]);

const KNOWN_REASONS = new Set<ContentReasonCode>([
  "content_update",
  "locale_complete",
  "policy_review",
  "theme_review",
  "theme_restore",
  "template_update",
  "template_activation",
  "notice_rehearsal",
  "delivery_retry",
  "other",
]);

const ENTITY_KEYS: Record<string, string> = {
  content: "content.activity.entityContent",
  theme: "content.activity.entityTheme",
  template: "content.activity.entityTemplate",
  delivery: "content.activity.entityDelivery",
};

export function contentText(value: LocalizedText, locale: Locale): string {
  return locale === "bn" ? value.bn : value.en;
}

export function contentMoney(amountPoisha: string, locale: Locale): string {
  try {
    return formatPrice(BigInt(amountPoisha), locale);
  } catch {
    return amountPoisha;
  }
}

export function contentStatus(t: ContentT, status: string): string {
  return t(`content.status.${KNOWN_STATUSES.has(status) ? status : "all"}`);
}

export function contentAction(t: ContentT, action: string): string {
  return t(`content.action.${KNOWN_ACTIONS.has(action as ContentActionId) ? action : "save_content_draft"}`);
}

export function contentReason(t: ContentT, reason: string): string {
  return t(`content.reason.${KNOWN_REASONS.has(reason as ContentReasonCode) ? reason : "other"}`);
}

export function contentError(t: ContentT, messageKey: string | undefined): string {
  if (!messageKey) return t("content.errors.invalid");
  return t(messageKey);
}

export function contentEntity(t: ContentT, entityType: string): string {
  return t(ENTITY_KEYS[entityType] ?? "content.activity.entityContent");
}

export function contentLocaleLabel(t: ContentT, locale: ContentLocale): string {
  return t(locale === "bn" ? "content.site.bangla" : "content.site.english");
}
