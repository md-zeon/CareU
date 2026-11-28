/** Shared zod validation for the catalog prototype. No schema touches Prisma. */

import { z } from "zod";
import {
  CATALOG_REASON_CODES,
  CATALOG_STOCK_REASONS,
  isReasonAllowedForAction,
  type CatalogActionId,
} from "../../mock/platform-admin/catalog/index.ts";

export type CatalogValidationMessages = {
  invalidName: string;
  invalidSlug: string;
  attributeRequired: string;
  attributeKeyRequired: string;
  invalidReason: string;
  reasonRequired: string;
  invalidAmount: string;
  invalidReference: string;
  invalidSupplier: string;
  invalidDate: string;
  invalidLines: string;
  invalidQuantity: string;
  invalidUnitCost: string;
  noteTooLong: string;
};

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const referencePattern = /^[A-Z0-9][A-Z0-9-]{2,39}$/;
const wholeAmountPattern = /^[1-9]\d*$/;

export function createCatalogCategorySchema(messages: CatalogValidationMessages) {
  return z
    .object({
      nameEn: z.string().trim().min(1, messages.invalidName),
      nameBn: z.string().trim().min(1, messages.invalidName),
      slug: z.string().trim().regex(slugPattern, messages.invalidSlug),
      parentId: z.string().nullable().optional(),
      attributes: z
        .array(
          z.object({
            key: z.string().trim().min(1, messages.attributeKeyRequired),
            labelEn: z.string().trim().min(1, messages.attributeRequired),
            labelBn: z.string().trim().min(1, messages.attributeRequired),
            valueType: z.enum(["text", "number", "select"]),
            required: z.boolean(),
          }),
        )
        .min(1, messages.attributeRequired),
      reasonCode: z.enum(CATALOG_REASON_CODES, { error: messages.invalidReason }),
    })
    .strict()
    .superRefine((value, context) => {
      if (!isReasonAllowedForAction("create_category", value.reasonCode)) {
        context.addIssue({
          code: "custom",
          path: ["reasonCode"],
          message: messages.invalidReason,
        });
      }
    });
}

export function createCatalogReasonSchema(
  action: CatalogActionId,
  messages: CatalogValidationMessages,
) {
  return z
    .object({
      reasonCode: z.enum(CATALOG_REASON_CODES, { error: messages.reasonRequired }),
      note: z.string().trim().max(280, messages.noteTooLong).optional(),
    })
    .strict()
    .superRefine((value, context) => {
      if (!isReasonAllowedForAction(action, value.reasonCode)) {
        context.addIssue({
          code: "custom",
          path: ["reasonCode"],
          message: messages.invalidReason,
        });
      }
    });
}

export function createSetPriceSchema(messages: CatalogValidationMessages) {
  return z
    .object({
      amountBdt: z.string().trim().regex(wholeAmountPattern, messages.invalidAmount),
      reasonCode: z.enum(CATALOG_REASON_CODES, { error: messages.reasonRequired }),
      note: z.string().trim().max(280, messages.noteTooLong).optional(),
    })
    .strict()
    .superRefine((value, context) => {
      if (!isReasonAllowedForAction("set_price", value.reasonCode)) {
        context.addIssue({
          code: "custom",
          path: ["reasonCode"],
          message: messages.invalidReason,
        });
      }
    });
}

export function createRecordReceiptSchema(messages: CatalogValidationMessages) {
  return z
    .object({
      reference: z.string().trim().regex(referencePattern, messages.invalidReference),
      supplierEn: z.string().trim().min(1, messages.invalidSupplier),
      supplierBn: z.string().trim().min(1, messages.invalidSupplier),
      dateEn: z.string().trim().min(1, messages.invalidDate),
      dateBn: z.string().trim().min(1, messages.invalidDate),
      lines: z
        .array(
          z.object({
            variantId: z.string().min(1, messages.invalidLines),
            quantity: z.number().int().positive(messages.invalidQuantity),
            unitCostBdt: z.string().trim().regex(wholeAmountPattern, messages.invalidUnitCost),
          }),
        )
        .min(1, messages.invalidLines),
      reasonCode: z.enum(CATALOG_REASON_CODES, { error: messages.reasonRequired }),
      note: z.string().trim().max(280, messages.noteTooLong).optional(),
    })
    .strict()
    .superRefine((value, context) => {
      if (!isReasonAllowedForAction("record_receipt", value.reasonCode)) {
        context.addIssue({
          code: "custom",
          path: ["reasonCode"],
          message: messages.invalidReason,
        });
      }
      const skus = new Set(value.lines.map((line) => line.variantId));
      if (skus.size !== value.lines.length) {
        context.addIssue({ code: "custom", path: ["lines"], message: messages.invalidLines });
      }
    });
}

export function createAdjustStockSchema(messages: CatalogValidationMessages) {
  return z
    .object({
      quantity: z.number().int(messages.invalidQuantity).refine((value) => value !== 0, messages.invalidQuantity),
      reasonCode: z.enum(CATALOG_REASON_CODES, { error: messages.reasonRequired }),
      note: z.string().trim().max(280, messages.noteTooLong).optional(),
    })
    .strict()
    .superRefine((value, context) => {
      if (!isReasonAllowedForAction("adjust_stock", value.reasonCode)) {
        context.addIssue({
          code: "custom",
          path: ["reasonCode"],
          message: messages.invalidReason,
        });
      }
    });
}

export const catalogLocaleSchema = z.enum(["en", "bn"]);

const localizedTextSchema = z.object({ en: z.string(), bn: z.string() });

const attributeSchema = z.object({
  id: z.string(),
  key: z.string(),
  label: localizedTextSchema,
  valueType: z.enum(["text", "number", "select"]),
  required: z.boolean(),
});

const categorySchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: localizedTextSchema,
  parentId: z.string().nullable(),
  status: z.enum(["active", "archived"]),
  attributes: z.array(attributeSchema),
  sortOrder: z.number().int(),
});

const productSchema = z.object({
  id: z.string(),
  name: localizedTextSchema,
  categoryId: z.string(),
  status: z.enum(["draft", "active", "inactive"]),
  mediaLabel: localizedTextSchema,
  variantIds: z.array(z.string()),
});

const variantSchema = z.object({
  id: z.string(),
  productId: z.string(),
  sku: z.string(),
  name: localizedTextSchema,
  status: z.enum(["active", "inactive"]),
  stock: z.number().int().nonnegative(),
  threshold: z.number().int().nonnegative(),
});

const priceSchema = z.object({
  id: z.string(),
  variantId: z.string(),
  amountPoisha: z.string(),
  effectiveDateLabel: localizedTextSchema,
  status: z.enum(["active", "superseded"]),
  note: localizedTextSchema,
  reasonCode: z.enum(CATALOG_REASON_CODES),
  actorPersonaId: z.string(),
  createdAtLabel: localizedTextSchema,
});

const receiptLineSchema = z.object({
  id: z.string(),
  variantId: z.string(),
  quantity: z.number().int().positive(),
  unitCostPoisha: z.string(),
});

const receiptSchema = z.object({
  id: z.string(),
  reference: z.string(),
  supplier: localizedTextSchema,
  dateLabel: localizedTextSchema,
  lines: z.array(receiptLineSchema),
  reasonCode: z.enum(CATALOG_REASON_CODES),
  note: z.string().optional(),
  actorPersonaId: z.string(),
  createdAtLabel: localizedTextSchema,
});

const movementSchema = z.object({
  id: z.string(),
  variantId: z.string(),
  receiptId: z.string().optional(),
  quantity: z.number().int(),
  reason: z.enum(CATALOG_STOCK_REASONS),
  reasonCode: z.enum(CATALOG_REASON_CODES),
  actorPersonaId: z.string(),
  resultingBalance: z.number().int().nonnegative(),
  createdAtLabel: localizedTextSchema,
});

const alertSchema = z.object({
  id: z.string(),
  variantId: z.string(),
  threshold: z.number().int().nonnegative(),
  stockAtAlert: z.number().int().nonnegative(),
  status: z.enum(["open", "resolved"]),
  reasonCode: z.enum(CATALOG_REASON_CODES).optional(),
  actorPersonaId: z.string().optional(),
  createdAtLabel: localizedTextSchema,
  resolvedAtLabel: localizedTextSchema.optional(),
});

const activitySchema = z.object({
  id: z.string(),
  entityType: z.enum(["category", "price", "receipt", "stock", "alert"]),
  entityId: z.string(),
  action: z.enum([
    "create_category",
    "archive_category",
    "set_price",
    "record_receipt",
    "adjust_stock",
    "resolve_alert",
  ]),
  actorPersonaId: z.string(),
  reasonCode: z.enum(CATALOG_REASON_CODES),
  createdAtLabel: localizedTextSchema,
});

/** Persisted state is validated before merge, so corruption falls back to fixtures. */
export const storedCatalogStateSchema = z.object({
  personaId: z.string().nullable(),
  categories: z.array(categorySchema),
  products: z.array(productSchema),
  variants: z.array(variantSchema),
  prices: z.array(priceSchema),
  receipts: z.array(receiptSchema),
  movements: z.array(movementSchema),
  alerts: z.array(alertSchema),
  activity: z.array(activitySchema),
});
