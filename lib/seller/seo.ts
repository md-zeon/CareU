import type { Metadata } from "next";

/** Seller surfaces are personalized prototype views and must stay out of indexes. */
export function sellerNoIndexMetadata(): Metadata {
  return { robots: { index: false, follow: true } };
}
