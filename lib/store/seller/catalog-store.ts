/**
 * Browser only store for seller catalogue drafts and simulated stock checks.
 * It has its own versioned key and never changes a real listing or stock row.
 */

import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import { z } from "zod";
import { mockInventoryViews } from "../../mock/seller";
import {
  SELLER_CATALOG_DRAFT_MESSAGE_KEYS,
  SELLER_CATALOG_STOCK_MESSAGE_KEYS,
} from "./catalog-message-keys";
import {
  createProductDraftSchema,
  createStockDeltaSchema,
  type SellerCatalogValidationMessages,
} from "./catalog-schemas";
import {
  canEditSellerCatalog,
  type SellerCatalogDraft,
  type SellerCatalogError,
  type SellerCatalogFailure,
  type SellerCatalogResult,
  type SellerCatalogStore,
  type SellerCatalogStoredState,
} from "./catalog-types";
import {
  SELLER_SHOP_PERSONA_IDS,
  sellerShopAccessForPersona,
  shopIdForSellerPersona,
} from "./shop-types";

export const SELLER_CATALOG_STORAGE_KEY = "careu.prototype.seller-catalog-v1";
export const SELLER_CATALOG_STORAGE_VERSION = 1;

const VALIDATION_MESSAGES: SellerCatalogValidationMessages = {
  titleRequired: "validation.catalogTitleRequired",
  titleMax: "validation.catalogTitleMax",
  slugRequired: "validation.catalogSlugRequired",
  slugPattern: "validation.catalogSlugPattern",
  descriptionRequired: "validation.catalogDescriptionRequired",
  categoryRequired: "validation.catalogCategoryRequired",
  skuRequired: "validation.catalogSkuRequired",
  variantTitleRequired: "validation.catalogVariantTitleRequired",
  priceRequired: "validation.catalogPriceRequired",
  pricePattern: "validation.catalogPricePattern",
  stockRequired: "validation.catalogStockRequired",
  stockPattern: "validation.catalogStockPattern",
  variantsRequired: "validation.catalogVariantsRequired",
  invalidProductKind: "validation.catalogProductKindInvalid",
  invalidReviewState: "validation.catalogReviewStateInvalid",
  stockDeltaRequired: "validation.stockDeltaRequired",
  stockDeltaPattern: "validation.stockDeltaPattern",
};

const draftSchema = createProductDraftSchema(VALIDATION_MESSAGES);
const stockDeltaSchema = createStockDeltaSchema(VALIDATION_MESSAGES);

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function failure(code: SellerCatalogError["code"], messageKey: string): SellerCatalogFailure {
  return { ok: false, error: { code, messageKey } };
}

function guard(
  personaId: string,
  activePersonaId: string | null,
  activeShopId: string | null,
  messageKey: string,
): SellerCatalogFailure | null {
  const expectedShopId = shopIdForSellerPersona(personaId);
  if (!expectedShopId || activePersonaId !== personaId || activeShopId !== expectedShopId) {
    return failure("forbidden", messageKey);
  }
  return null;
}

function normalizeDraft(raw: unknown): SellerCatalogDraft | null {
  const parsed = draftSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

function normalizeDrafts(raw: unknown, shopId: string): SellerCatalogDraft[] {
  if (!Array.isArray(raw)) return [];
  const result: SellerCatalogDraft[] = [];
  for (const item of raw) {
    const draft = normalizeDraft(item);
    if (draft && draft.shopId === shopId) result.push(draft);
  }
  return result;
}

function normalizeStock(raw: unknown, shopId: string): Record<string, number> {
  const value = asRecord(raw);
  if (!value) return {};
  const allowedIds = new Set(mockInventoryViews.filter((view) => view.shopId === shopId).map((view) => view.id));
  const result: Record<string, number> = {};
  for (const [id, quantity] of Object.entries(value)) {
    if (!allowedIds.has(id) || typeof quantity !== "number" || !Number.isSafeInteger(quantity) || quantity < 0) {
      return {};
    }
    result[id] = quantity;
  }
  return result;
}

function emptyState(): SellerCatalogStoredState {
  return { personaId: null, shopId: null, drafts: [], stockAdjustments: {} };
}

export const initialSellerCatalogState: SellerCatalogStoredState = emptyState();

export function createSellerCatalogStore() {
  return createStore<SellerCatalogStore>()(
    persist<SellerCatalogStore, [], [], SellerCatalogStoredState>(
      (set, get) => ({
        ...initialSellerCatalogState,

        resetForPersona: (personaId) => {
          const shopId = shopIdForSellerPersona(personaId);
          set(shopId ? { personaId, shopId, drafts: [], stockAdjustments: {} } : { ...emptyState() });
        },

        saveDraft: (personaId, draft): SellerCatalogResult<SellerCatalogDraft> => {
          const expectedShopId = shopIdForSellerPersona(personaId);
          const blocked = guard(
            personaId,
            get().personaId,
            get().shopId,
            SELLER_CATALOG_DRAFT_MESSAGE_KEYS.forbiddenMessage,
          );
          if (blocked || !expectedShopId) return blocked ?? failure("forbidden", SELLER_CATALOG_DRAFT_MESSAGE_KEYS.forbiddenMessage);
          if (!canEditSellerCatalog(sellerShopAccessForPersona(personaId))) {
            return failure("forbidden", SELLER_CATALOG_DRAFT_MESSAGE_KEYS.forbiddenMessage);
          }
          const scopedDraft = { ...draft, shopId: expectedShopId };
          const parsed = draftSchema.safeParse(scopedDraft);
          if (!parsed.success) {
            return {
              ok: false,
              error: {
                code: "invalid",
                messageKey: SELLER_CATALOG_DRAFT_MESSAGE_KEYS.invalidFormHint,
                fieldErrors: z.flattenError(parsed.error).fieldErrors,
              },
            };
          }
          const existing = get().drafts.find((item) => item.id === parsed.data.id);
          if (existing && existing.shopId !== parsed.data.shopId) {
            return failure("forbidden", SELLER_CATALOG_DRAFT_MESSAGE_KEYS.forbiddenMessage);
          }
          const normalized = parsed.data;
          const drafts = existing
            ? get().drafts.map((item) => (item.id === normalized.id ? normalized : item))
            : [normalized, ...get().drafts];
          set({ ...get(), drafts });
          return { ok: true, data: normalized };
        },

        submitDraft: (personaId, draftId): SellerCatalogResult<SellerCatalogDraft> => {
          const blocked = guard(
            personaId,
            get().personaId,
            get().shopId,
            SELLER_CATALOG_DRAFT_MESSAGE_KEYS.forbiddenMessage,
          );
          if (blocked) return blocked;
          if (!canEditSellerCatalog(sellerShopAccessForPersona(personaId))) {
            return failure("forbidden", SELLER_CATALOG_DRAFT_MESSAGE_KEYS.forbiddenMessage);
          }
          const current = get().drafts.find((item) => item.id === draftId);
          if (!current) return failure("not_found", SELLER_CATALOG_DRAFT_MESSAGE_KEYS.notFoundMessage);
          if (current.reviewState === "approved" || current.reviewState === "paused") {
            return failure("invalid", SELLER_CATALOG_DRAFT_MESSAGE_KEYS.submitInvalidState);
          }
          const submitted: SellerCatalogDraft = {
            ...current,
            reviewState: "pending_review",
            updatedAt: new Date().toISOString(),
          };
          set({
            ...get(),
            drafts: get().drafts.map((item) => (item.id === draftId ? submitted : item)),
          });
          return { ok: true, data: submitted };
        },

        adjustStock: (personaId, inventoryId, delta): SellerCatalogResult<number> => {
          const blocked = guard(
            personaId,
            get().personaId,
            get().shopId,
            SELLER_CATALOG_STOCK_MESSAGE_KEYS.forbiddenMessage,
          );
          if (blocked) return blocked;
          if (!canEditSellerCatalog(sellerShopAccessForPersona(personaId))) {
            return failure("forbidden", SELLER_CATALOG_STOCK_MESSAGE_KEYS.forbiddenMessage);
          }
          const view = mockInventoryViews.find((item) => item.id === inventoryId);
          if (!view) return failure("not_found", SELLER_CATALOG_STOCK_MESSAGE_KEYS.notFoundMessage);
          if (view.shopId !== get().shopId) {
            return failure("forbidden", SELLER_CATALOG_STOCK_MESSAGE_KEYS.forbiddenMessage);
          }
          const parsed = stockDeltaSchema.safeParse(delta);
          if (!parsed.success) return failure("invalid", SELLER_CATALOG_STOCK_MESSAGE_KEYS.invalidDelta);
          const current = get().stockAdjustments[inventoryId] ?? view.availableQuantity;
          const next = current + parsed.data;
          if (next < 0) return failure("invalid", SELLER_CATALOG_STOCK_MESSAGE_KEYS.negativeResult);
          set({ ...get(), stockAdjustments: { ...get().stockAdjustments, [inventoryId]: next } });
          return { ok: true, data: next };
        },

        clearCatalog: () => set({ ...emptyState() }),
      }),
      {
        name: SELLER_CATALOG_STORAGE_KEY,
        version: SELLER_CATALOG_STORAGE_VERSION,
        skipHydration: true,
        partialize: (state): SellerCatalogStoredState => ({
          personaId: state.personaId,
          shopId: state.shopId,
          drafts: state.drafts,
          stockAdjustments: state.stockAdjustments,
        }),
        merge: (persisted, current) => {
          const value = asRecord(persisted) ?? {};
          const personaId =
            typeof value.personaId === "string" &&
            (SELLER_SHOP_PERSONA_IDS as readonly string[]).includes(value.personaId)
              ? value.personaId
              : null;
          const expectedShopId = shopIdForSellerPersona(personaId);
          const shopId =
            expectedShopId && typeof value.shopId === "string" && value.shopId === expectedShopId
              ? value.shopId
              : null;
          return {
            ...current,
            personaId,
            shopId,
            drafts: shopId ? normalizeDrafts(value.drafts, shopId) : [],
            stockAdjustments: shopId ? normalizeStock(value.stockAdjustments, shopId) : {},
          };
        },
      },
    ),
  );
}

export type SellerCatalogStoreApi = ReturnType<typeof createSellerCatalogStore>;
