import { formatPrice } from "@/lib/catalog/price";
import { withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";

export type OrdersTranslator = (key: string) => string;

/** Fixture money fields are integer poisha, so formatting uses them directly. */
export function formatOrderMoney(poisha: number, locale: Locale): string {
  return formatPrice(BigInt(poisha), locale);
}

export function shipmentHref(
  locale: Locale,
  shipmentId: string,
  params: Record<string, string | undefined> = {},
): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) query.set(key, value);
  }
  const path = `/seller/orders/${encodeURIComponent(shipmentId)}`;
  return withLocale(locale, query.size > 0 ? `${path}?${query.toString()}` : path);
}

export function statusBadgeVariant(status: string): "default" | "secondary" | "outline" | "destructive" {
  if (status === "delivered" || status === "paid" || status === "reconciled" || status === "approved") {
    return "default";
  }
  if (status === "cancelled" || status === "failed" || status === "discrepancy" || status === "returned") {
    return "destructive";
  }
  if (status === "pending" || status === "collected" || status === "remitted") {
    return "secondary";
  }
  return "outline";
}
