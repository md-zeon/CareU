/** Translation and display helpers for the browser only returns support prototype. */

import { formatPrice } from "@/lib/catalog/price";
import type { Locale } from "@/lib/i18n/routing";
import type { LocalizedText } from "@/lib/mock/types";
import {
  DISPUTE_STATUSES,
  ELIGIBILITY_STATUSES,
  PAYOUT_BATCH_STATUSES,
  PAYOUT_ITEM_STATUSES,
  REFUND_STATUSES,
  RETURN_STATUSES,
  SUPPORT_CASE_STATUSES,
} from "@/lib/mock/platform-admin/returns-support";

export type RsTranslate = (
  key: string,
  values?: Record<string, string | number | Date>,
) => string;

const STATUS_VALUES = new Set<string>([
  ...RETURN_STATUSES,
  ...REFUND_STATUSES,
  ...DISPUTE_STATUSES,
  ...SUPPORT_CASE_STATUSES,
  ...ELIGIBILITY_STATUSES,
  ...PAYOUT_BATCH_STATUSES,
  ...PAYOUT_ITEM_STATUSES,
  "PAID",
  "PACKED",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "RETURNED",
  "bank_transfer",
  "mobile_wallet",
  "customer_visible",
  "internal",
  "low",
  "normal",
  "high",
]);

export function rsText(value: LocalizedText, locale: Locale): string {
  return locale === "bn" ? value.bn : value.en;
}

export function rsMoney(amountPoisha: string, locale: Locale): string {
  try {
    return formatPrice(BigInt(amountPoisha), locale);
  } catch {
    return amountPoisha;
  }
}

export function rsStatus(tr: RsTranslate, status: string): string {
  if (status === "all") return tr("returnsSupport.list.all");
  return tr(`returnsSupport.status.${STATUS_VALUES.has(status) ? status : "unknown"}`);
}

export function rsCountLabel(tr: RsTranslate, count: number): string {
  return tr("returnsSupport.list.countLabel", { count });
}
