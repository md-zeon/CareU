import { withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";

export type SellerSupportTranslator = (key: string) => string;

export function sellerCaseHref(locale: Locale, caseId: string): string {
  return withLocale(locale, `/seller/support/cases/${caseId}`);
}

export function caseStatusVariant(status: string): "default" | "secondary" | "outline" {
  if (status === "resolved" || status === "closed") return "default";
  if (status === "in_progress") return "secondary";
  return "outline";
}
