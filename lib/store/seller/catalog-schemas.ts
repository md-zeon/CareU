/** Shared validation for the seller catalogue editor and stock simulation. */

import { z } from "zod";
import {
  SELLER_CATALOG_PRODUCT_KINDS,
  SELLER_CATALOG_REVIEW_STATES,
  type SellerCatalogDraft,
} from "./catalog-types";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type SellerCatalogValidationMessages = {
  titleRequired: string;
  titleMax: string;
  slugRequired: string;
  slugPattern: string;
  descriptionRequired: string;
  categoryRequired: string;
  skuRequired: string;
  variantTitleRequired: string;
  priceRequired: string;
  pricePattern: string;
  stockRequired: string;
  stockPattern: string;
  variantsRequired: string;
  invalidProductKind: string;
  invalidReviewState: string;
  stockDeltaRequired: string;
  stockDeltaPattern: string;
};

export function createProductDraftSchema(messages: SellerCatalogValidationMessages) {
  return z
    .object({
      id: z.string(),
      shopId: z.string(),
      listingId: z.string().optional(),
      productId: z.string().optional(),
      productKind: z.enum(SELLER_CATALOG_PRODUCT_KINDS, { error: messages.invalidProductKind }),
      title: z.string().trim().min(1, messages.titleRequired).max(120, messages.titleMax),
      slug: z.string().trim().min(1, messages.slugRequired).regex(SLUG, messages.slugPattern),
      description: z.string().trim().min(1, messages.descriptionRequired),
      categoryId: z.string().trim().min(1, messages.categoryRequired),
      brandId: z.string(),
      attributeKey: z.string(),
      attributeValue: z.string(),
      claimLabel: z.string(),
      mediaAltText: z.record(z.string(), z.string()),
      variants: z
        .array(
          z
            .object({
              id: z.string(),
              sku: z.string().trim().min(1, messages.skuRequired),
              title: z.string().trim().min(1, messages.variantTitleRequired),
              pricePoisha: z.number({ error: messages.priceRequired }).int(messages.pricePattern).min(1, messages.pricePattern),
              compareAtPricePoisha: z.number().int().min(0).optional(),
              stockQuantity: z.number({ error: messages.stockRequired }).int(messages.stockPattern).min(0, messages.stockPattern),
            })
            .strict(),
        )
        .min(1, messages.variantsRequired),
      reviewState: z.enum(SELLER_CATALOG_REVIEW_STATES, { error: messages.invalidReviewState }),
      updatedAt: z.string(),
    })
    .strict();
}

export type ProductDraftSchema = ReturnType<typeof createProductDraftSchema>;

/** Form input is whole taka. Store input is whole poisha as a safe integer. */
export type SellerCatalogFormVariant = {
  id: string;
  sku: string;
  title: string;
  priceTaka: number;
  stockQuantity: number;
};

export type SellerCatalogFormValues = {
  productKind: SellerCatalogDraft["productKind"];
  title: string;
  slug: string;
  description: string;
  categoryId: string;
  brandId: string;
  attributeKey: string;
  attributeValue: string;
  claimLabel: string;
  mediaAltText: Record<string, string>;
  variants: SellerCatalogFormVariant[];
};

export function createCatalogEditorSchema(messages: SellerCatalogValidationMessages) {
  return z
    .object({
      productKind: z.enum(SELLER_CATALOG_PRODUCT_KINDS, { error: messages.invalidProductKind }),
      title: z.string().trim().min(1, messages.titleRequired).max(120, messages.titleMax),
      slug: z.string().trim().min(1, messages.slugRequired).regex(SLUG, messages.slugPattern),
      description: z.string().trim().min(1, messages.descriptionRequired),
      categoryId: z.string().trim().min(1, messages.categoryRequired),
      brandId: z.string(),
      attributeKey: z.string(),
      attributeValue: z.string(),
      claimLabel: z.string(),
      mediaAltText: z.record(z.string(), z.string()),
      variants: z
        .array(
          z
            .object({
              id: z.string(),
              sku: z.string().trim().min(1, messages.skuRequired),
              title: z.string().trim().min(1, messages.variantTitleRequired),
              priceTaka: z.number({ error: messages.priceRequired }).int(messages.pricePattern).min(1, messages.pricePattern),
              stockQuantity: z.number({ error: messages.stockRequired }).int(messages.stockPattern).min(0, messages.stockPattern),
            })
            .strict(),
        )
        .min(1, messages.variantsRequired),
    })
    .strict();
}

export type CatalogEditorSchema = ReturnType<typeof createCatalogEditorSchema>;

export function createStockDeltaSchema(messages: SellerCatalogValidationMessages) {
  return z
    .number({ error: messages.stockDeltaRequired })
    .int(messages.stockDeltaPattern)
    .refine((value) => value !== 0, { message: messages.stockDeltaPattern });
}

export type StockDeltaSchema = ReturnType<typeof createStockDeltaSchema>;
