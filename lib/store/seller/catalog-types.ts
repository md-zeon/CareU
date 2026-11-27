/** State and actions for the browser only seller catalogue prototype. */

import type { SellerShopAccess } from "./shop-types";

export const SELLER_CATALOG_PRODUCT_KINDS = ["simple", "variant"] as const;
export type SellerCatalogProductKind = (typeof SELLER_CATALOG_PRODUCT_KINDS)[number];

export const SELLER_CATALOG_REVIEW_STATES = [
  "draft",
  "pending_review",
  "approved",
  "rejected",
  "paused",
] as const;
export type SellerCatalogReviewState = (typeof SELLER_CATALOG_REVIEW_STATES)[number];

export type SellerCatalogVariantDraft = {
  id: string;
  sku: string;
  title: string;
  /** Whole poisha as a safe integer. Form input is whole taka. */
  pricePoisha: number;
  compareAtPricePoisha?: number;
  stockQuantity: number;
};

export type SellerCatalogDraft = {
  id: string;
  shopId: string;
  listingId?: string;
  productId?: string;
  productKind: SellerCatalogProductKind;
  title: string;
  slug: string;
  description: string;
  categoryId: string;
  brandId: string;
  attributeKey: string;
  attributeValue: string;
  claimLabel: string;
  mediaAltText: Record<string, string>;
  variants: SellerCatalogVariantDraft[];
  reviewState: SellerCatalogReviewState;
  updatedAt: string;
};

/** Editors never supply shop scope. The store derives it from the trusted persona. */
export type SellerCatalogDraftInput = Omit<SellerCatalogDraft, "shopId">;

export type SellerCatalogStoredState = {
  personaId: string | null;
  shopId: string | null;
  drafts: SellerCatalogDraft[];
  /** Inventory id to simulated available quantity. Fixture stock is never written. */
  stockAdjustments: Record<string, number>;
};

export type SellerCatalogError = {
  code: "invalid" | "forbidden" | "not_found";
  messageKey: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export type SellerCatalogFailure = { ok: false; error: SellerCatalogError };
export type SellerCatalogResult<T> = { ok: true; data: T } | SellerCatalogFailure;

export type SellerCatalogActions = {
  resetForPersona: (personaId: string) => void;
  saveDraft: (personaId: string, draft: SellerCatalogDraftInput) => SellerCatalogResult<SellerCatalogDraft>;
  submitDraft: (personaId: string, draftId: string) => SellerCatalogResult<SellerCatalogDraft>;
  adjustStock: (personaId: string, inventoryId: string, delta: number) => SellerCatalogResult<number>;
  clearCatalog: () => void;
};

export type SellerCatalogStore = SellerCatalogStoredState & SellerCatalogActions;

/** Role aware controls are a prototype rehearsal, never server authorization. */
export function canEditSellerCatalog(access: SellerShopAccess | null): boolean {
  return access === "owner";
}
