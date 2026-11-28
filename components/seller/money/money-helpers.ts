import { formatPrice } from "@/lib/catalog/price";
import { withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";

export type SellerTranslator = (key: string) => string;

/** Fixture money fields are integer poisha, so formatting uses them directly. */
export function formatSellerMoney(poisha: number, locale: Locale): string {
  return formatPrice(BigInt(poisha), locale);
}

export function sellerHref(
  locale: Locale,
  path: string,
  params: Record<string, string | undefined> = {},
): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) query.set(key, value);
  }
  return withLocale(locale, query.size > 0 ? `${path}?${query.toString()}` : path);
}

export function statusVariant(status: string): "default" | "secondary" | "outline" | "destructive" {
  if (status === "paid" || status === "settled" || status === "reconciled") return "default";
  if (status === "failed" || status === "discrepancy") return "destructive";
  if (status === "pending" || status === "processing" || status === "ready" || status === "collected" || status === "remitted") {
    return "secondary";
  }
  return "outline";
}
