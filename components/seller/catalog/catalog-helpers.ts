import { formatPrice } from "@/lib/catalog/price";
import type { Locale } from "@/lib/i18n/routing";
import type {
  MockListing,
  MockMediaPlaceholder,
  MockProduct,
  MockProductVariant,
} from "@/lib/mock/catalog";
import { pickText } from "@/components/storefront/home/home-utils";
import type { SellerCatalogDraft, SellerCatalogDraftInput, SellerCatalogReviewState } from "@/lib/store/seller/catalog-types";

export type CatalogTranslator = (key: string) => string;

export function displayListingStatus(
  listing: MockListing,
  draft: SellerCatalogDraft | null,
): "active" | "pending" | "rejected" | "paused" {
  if (draft?.reviewState === "pending_review" || listing.moderationState === "pending_review") return "pending";
  if (draft?.reviewState === "rejected" || listing.moderationState === "rejected" || listing.status === "rejected") return "rejected";
  if (draft?.reviewState === "paused" || listing.status === "paused") return "paused";
  return "active";
}

export function reviewStateForListing(listing: MockListing, draft: SellerCatalogDraft | null): SellerCatalogReviewState {
  if (draft) return draft.reviewState;
  if (listing.moderationState === "pending_review") return "pending_review";
  if (listing.moderationState === "rejected") return "rejected";
  if (listing.status === "paused") return "paused";
  return "approved";
}

export function formatMoney(poisha: number, locale: Locale): string {
  return formatPrice(BigInt(poisha), locale);
}

export function draftFromListing(
  listing: MockListing,
  product: MockProduct,
  variants: MockProductVariant[],
  locale: Locale,
  stocksByVariantId: Record<string, number> = {},
): SellerCatalogDraftInput {
  return {
    id: `draft-${listing.id}`,
    listingId: listing.id,
    productId: product.id,
    productKind: variants.length > 1 ? "variant" : "simple",
    title: pickText(product.title, locale),
    slug: product.slug,
    description: pickText(product.description, locale),
    categoryId: product.categoryId,
    brandId: product.brandId ?? "brand-none",
    attributeKey: product.attributeSummary ? "storage" : "",
    attributeValue: product.attributeSummary ? pickText(product.attributeSummary, locale) : "",
    claimLabel: pickText(product.claimLabel, locale),
    mediaAltText: {},
    variants: variants.map((variant) => ({
      id: variant.id,
      sku: variant.sku,
      title: pickText(variant.title, locale),
      pricePoisha: variant.priceBdt,
      compareAtPricePoisha: variant.compareAtPriceBdt,
      stockQuantity: stocksByVariantId[variant.id] ?? 0,
    })),
    reviewState: reviewStateForListing(listing, null),
    updatedAt: new Date().toISOString(),
  };
}

export function mediaAltTextFor(
  placeholders: MockMediaPlaceholder[],
  draft: SellerCatalogDraftInput | null,
  locale: Locale,
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const placeholder of placeholders) {
    const stored = draft?.mediaAltText[placeholder.id];
    result[placeholder.id] = stored && stored.trim() ? stored : pickText(placeholder.altText, locale);
  }
  return result;
}
