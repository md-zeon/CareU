/**
 * Browser only catalog store. Actions change mock state in memory and in
 * localStorage; no Prisma query, HTTP call, server action or audit row is used.
 */

import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import { z } from "zod";
import { bdtToPoisha } from "../../money/index.ts";
import {
  catalogActionAllowed,
  fixtureCatalogState,
  roleKeyForPlatformPersona,
  PLATFORM_PERSONA_IDS,
} from "../../mock/platform-admin/catalog/index.ts";
import type {
  CatalogActivityEvent,
  CatalogCategory,
  CatalogReasonCode,
  LowStockAlert,
  PriceRecord,
  StockMovement,
  SupplierReceipt,
} from "../../mock/platform-admin/catalog/index.ts";
import type { LocalizedText } from "../../mock/types.ts";
import {
  CATALOG_MESSAGE_KEYS,
  CATALOG_VALIDATION_MESSAGE_KEYS,
} from "./catalog-message-keys.ts";
import {
  catalogLocaleSchema,
  createAdjustStockSchema,
  createCatalogCategorySchema,
  createCatalogReasonSchema,
  createRecordReceiptSchema,
  createSetPriceSchema,
  storedCatalogStateSchema,
} from "./catalog-schemas.ts";
import {
  CATALOG_STORAGE_KEY,
  CATALOG_STORAGE_VERSION,
  type AdjustStockInput,
  type ArchiveCategoryInput,
  type CatalogError,
  type CatalogFailure,
  type CatalogResult,
  type CatalogStore,
  type CatalogStoredState,
  type CreateCategoryInput,
  type RecordReceiptInput,
  type ResolveAlertInput,
  type SetPriceInput,
} from "./catalog-types.ts";

const categorySchema = createCatalogCategorySchema(CATALOG_VALIDATION_MESSAGE_KEYS);
const archiveSchema = createCatalogReasonSchema("archive_category", CATALOG_VALIDATION_MESSAGE_KEYS);
const resolveSchema = createCatalogReasonSchema("resolve_alert", CATALOG_VALIDATION_MESSAGE_KEYS);
const priceSchema = createSetPriceSchema(CATALOG_VALIDATION_MESSAGE_KEYS);
const receiptSchema = createRecordReceiptSchema(CATALOG_VALIDATION_MESSAGE_KEYS);
const adjustSchema = createAdjustStockSchema(CATALOG_VALIDATION_MESSAGE_KEYS);

let sequence = 0;

function nextId(prefix: string): string {
  sequence += 1;
  return `${prefix}-${Date.now().toString(36)}-${sequence}`;
}

function fixtureState(): CatalogStoredState {
  const fixtures = fixtureCatalogState();
  return { ...fixtures, personaId: null };
}

export const initialCatalogState = fixtureState();

function failure(
  code: CatalogError["code"],
  messageKey: string,
  fieldErrors?: CatalogError["fieldErrors"],
): CatalogFailure {
  return { ok: false, error: { code, messageKey, fieldErrors } };
}

function formatTimeLabels(): LocalizedText {
  const now = new Date();
  return {
    en: new Intl.DateTimeFormat("en-BD", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(now),
    bn: new Intl.DateTimeFormat("bn-BD", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(now),
  };
}

function normalizeState(persisted: unknown): CatalogStoredState {
  const parsed = storedCatalogStateSchema.safeParse(persisted);
  if (!parsed.success) return fixtureState();
  const value = parsed.data;
  const personaId =
    typeof value.personaId === "string" && PLATFORM_PERSONA_IDS.includes(value.personaId)
      ? value.personaId
      : null;
  return { ...value, personaId };
}

function guardAction(
  state: CatalogStoredState,
  activePersonaId: string,
  action: Parameters<typeof catalogActionAllowed>[1],
): CatalogFailure | null {
  const roleKey = roleKeyForPlatformPersona(activePersonaId);
  if (state.personaId !== activePersonaId || !roleKey) {
    return failure("forbidden", CATALOG_MESSAGE_KEYS.forbidden);
  }
  if (!catalogActionAllowed(roleKey, action)) {
    return failure("forbidden", CATALOG_MESSAGE_KEYS.forbidden);
  }
  return null;
}

function guardLocale(input: { locale: string }): CatalogFailure | null {
  if (!catalogLocaleSchema.safeParse(input.locale).success) {
    return failure("invalid", CATALOG_MESSAGE_KEYS.invalidLocale);
  }
  return null;
}

function event(
  entityType: CatalogActivityEvent["entityType"],
  entityId: string,
  action: CatalogActivityEvent["action"],
  actorPersonaId: string,
  reasonCode: CatalogReasonCode,
): CatalogActivityEvent {
  return {
    id: nextId("event"),
    entityType,
    entityId,
    action,
    actorPersonaId,
    reasonCode,
    createdAtLabel: formatTimeLabels(),
  };
}

export function createCatalogStore() {
  return createStore<CatalogStore>()(
    persist<CatalogStore, [], [], CatalogStoredState>(
      (set, get) => ({
        ...initialCatalogState,

        resetForPersona: (personaId) => {
          if (!PLATFORM_PERSONA_IDS.includes(personaId)) {
            set(fixtureState());
            return;
          }
          set({ ...fixtureState(), personaId });
        },

        createCategory: (input: CreateCategoryInput, activePersonaId: string): CatalogResult<CatalogCategory> => {
          const state = get();
          const blocked = guardAction(state, activePersonaId, "create_category") ?? guardLocale(input);
          if (blocked) return blocked;

          const parsed = categorySchema.safeParse({
            nameEn: input.nameEn,
            nameBn: input.nameBn,
            slug: input.slug,
            parentId: input.parentId,
            attributes: input.attributes,
            reasonCode: input.reasonCode,
          });
          if (!parsed.success) {
            return failure("invalid", CATALOG_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }
          if (state.categories.some((category) => category.slug.toLowerCase() === parsed.data.slug.toLowerCase())) {
            return failure("conflict", CATALOG_MESSAGE_KEYS.duplicateSlug, { slug: [CATALOG_MESSAGE_KEYS.duplicateSlug] });
          }
          if (
            parsed.data.parentId &&
            !state.categories.some((category) => category.id === parsed.data.parentId)
          ) {
            return failure("invalid", CATALOG_MESSAGE_KEYS.invalid, {
              parentId: [CATALOG_MESSAGE_KEYS.notFound],
            });
          }

          const category: CatalogCategory = {
            id: nextId("cat"),
            slug: parsed.data.slug,
            name: { en: parsed.data.nameEn, bn: parsed.data.nameBn },
            parentId: parsed.data.parentId ?? null,
            status: "active",
            sortOrder: state.categories.reduce((max, item) => Math.max(max, item.sortOrder), 0) + 1,
            attributes: parsed.data.attributes.map((attribute) => ({
              id: nextId("attr"),
              key: attribute.key,
              label: { en: attribute.labelEn, bn: attribute.labelBn },
              valueType: attribute.valueType,
              required: attribute.required,
            })),
          };
          set({
            categories: [...state.categories, category],
            activity: [...state.activity, event("category", category.id, "create_category", activePersonaId, parsed.data.reasonCode)],
          });
          return { ok: true, data: category };
        },

        archiveCategory: (input: ArchiveCategoryInput, activePersonaId: string): CatalogResult<CatalogCategory> => {
          const state = get();
          const blocked = guardAction(state, activePersonaId, "archive_category") ?? guardLocale(input);
          if (blocked) return blocked;
          const category = state.categories.find((item) => item.id === input.id);
          if (!category) return failure("not_found", CATALOG_MESSAGE_KEYS.notFound);
          if (category.status === "archived") return failure("conflict", CATALOG_MESSAGE_KEYS.conflict);

          const parsed = archiveSchema.safeParse({
            reasonCode: input.reasonCode,
            note: input.note,
          });
          if (!parsed.success) {
            return failure("invalid", CATALOG_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }

          const updated: CatalogCategory = { ...category, status: "archived" };
          set({
            categories: state.categories.map((item) => (item.id === category.id ? updated : item)),
            activity: [...state.activity, event("category", category.id, "archive_category", activePersonaId, parsed.data.reasonCode)],
          });
          return { ok: true, data: updated };
        },

        setPrice: (input: SetPriceInput, activePersonaId: string): CatalogResult<PriceRecord> => {
          const state = get();
          const blocked = guardAction(state, activePersonaId, "set_price") ?? guardLocale(input);
          if (blocked) return blocked;
          if (input.stale) return failure("stale", CATALOG_MESSAGE_KEYS.stale);

          const variant = state.variants.find((item) => item.id === input.variantId);
          if (!variant) return failure("not_found", CATALOG_MESSAGE_KEYS.notFound);

          const parsed = priceSchema.safeParse({
            amountBdt: input.amountBdt,
            reasonCode: input.reasonCode,
            note: input.note,
          });
          if (!parsed.success) {
            return failure("invalid", CATALOG_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }

          const label = formatTimeLabels();
          const price: PriceRecord = {
            id: nextId("price"),
            variantId: variant.id,
            amountPoisha: bdtToPoisha(BigInt(parsed.data.amountBdt)).toString(),
            effectiveDateLabel: label,
            status: "active",
            note: {
              en: parsed.data.note?.trim() || "Illustrative CareU price only",
              bn: parsed.data.note?.trim() || "শুধুমাত্র কেয়ারইউয়ের উদাহরণ মূল্য",
            },
            reasonCode: parsed.data.reasonCode,
            actorPersonaId: activePersonaId,
            createdAtLabel: label,
          };
          set({
            prices: [
              ...state.prices.map((item) =>
                item.variantId === variant.id && item.status === "active" ? { ...item, status: "superseded" as const } : item,
              ),
              price,
            ],
            activity: [...state.activity, event("price", price.id, "set_price", activePersonaId, parsed.data.reasonCode)],
          });
          return { ok: true, data: price };
        },

        recordReceipt: (input: RecordReceiptInput, activePersonaId: string): CatalogResult<SupplierReceipt> => {
          const state = get();
          const blocked = guardAction(state, activePersonaId, "record_receipt") ?? guardLocale(input);
          if (blocked) return blocked;

          const parsed = receiptSchema.safeParse({
            reference: input.reference,
            supplierEn: input.supplierEn,
            supplierBn: input.supplierBn,
            dateEn: input.dateEn,
            dateBn: input.dateBn,
            lines: input.lines,
            reasonCode: input.reasonCode,
            note: input.note,
          });
          if (!parsed.success) {
            return failure("invalid", CATALOG_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }
          const reference = parsed.data.reference.toUpperCase();
          if (state.receipts.some((receipt) => receipt.reference.toUpperCase() === reference)) {
            return failure("conflict", CATALOG_MESSAGE_KEYS.duplicateReference, {
              reference: [CATALOG_MESSAGE_KEYS.duplicateReference],
            });
          }
          const unknownVariant = parsed.data.lines.find(
            (line) => !state.variants.some((variant) => variant.id === line.variantId),
          );
          if (unknownVariant) {
            return failure("invalid", CATALOG_MESSAGE_KEYS.invalid, {
              lines: [CATALOG_MESSAGE_KEYS.notFound],
            });
          }

          const label = formatTimeLabels();
          const receipt: SupplierReceipt = {
            id: nextId("rcpt"),
            reference,
            supplier: { en: parsed.data.supplierEn, bn: parsed.data.supplierBn },
            dateLabel: { en: parsed.data.dateEn, bn: parsed.data.dateBn },
            lines: parsed.data.lines.map((line) => ({
              id: nextId("line"),
              variantId: line.variantId,
              quantity: line.quantity,
              unitCostPoisha: bdtToPoisha(BigInt(line.unitCostBdt)).toString(),
            })),
            reasonCode: parsed.data.reasonCode,
            ...(parsed.data.note ? { note: parsed.data.note } : {}),
            actorPersonaId: activePersonaId,
            createdAtLabel: label,
          };

          const balances = new Map<string, number>();
          for (const line of receipt.lines) {
            const variant = state.variants.find((item) => item.id === line.variantId);
            if (!variant) continue;
            balances.set(variant.id, (balances.get(variant.id) ?? variant.stock) + line.quantity);
          }
          const movements: StockMovement[] = receipt.lines.flatMap((line) => {
            const variant = state.variants.find((item) => item.id === line.variantId);
            if (!variant) return [];
            return [{
              id: nextId("mov"),
              variantId: variant.id,
              receiptId: receipt.id,
              quantity: line.quantity,
              reason: "receipt" as const,
              reasonCode: receipt.reasonCode,
              actorPersonaId: activePersonaId,
              resultingBalance: balances.get(variant.id) ?? variant.stock,
              createdAtLabel: label,
            }];
          });

          set({
            receipts: [...state.receipts, receipt],
            variants: state.variants.map((variant) =>
              balances.has(variant.id) ? { ...variant, stock: balances.get(variant.id) ?? variant.stock } : variant,
            ),
            movements: [...state.movements, ...movements],
            activity: [...state.activity, event("receipt", receipt.id, "record_receipt", activePersonaId, receipt.reasonCode)],
          });
          return { ok: true, data: receipt };
        },

        adjustStock: (input: AdjustStockInput, activePersonaId: string): CatalogResult<StockMovement> => {
          const state = get();
          const blocked = guardAction(state, activePersonaId, "adjust_stock") ?? guardLocale(input);
          if (blocked) return blocked;
          const variant = state.variants.find((item) => item.id === input.variantId);
          if (!variant) return failure("not_found", CATALOG_MESSAGE_KEYS.notFound);

          const parsed = adjustSchema.safeParse({
            quantity: input.quantity,
            reasonCode: input.reasonCode,
            note: input.note,
          });
          if (!parsed.success) {
            return failure("invalid", CATALOG_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }
          const resultingBalance = variant.stock + parsed.data.quantity;
          if (resultingBalance < 0) {
            return failure("conflict", CATALOG_MESSAGE_KEYS.negativeStock, {
              quantity: [CATALOG_MESSAGE_KEYS.negativeStock],
            });
          }

          const movement: StockMovement = {
            id: nextId("mov"),
            variantId: variant.id,
            quantity: parsed.data.quantity,
            reason: "adjustment",
            reasonCode: parsed.data.reasonCode,
            actorPersonaId: activePersonaId,
            resultingBalance,
            createdAtLabel: formatTimeLabels(),
          };
          set({
            variants: state.variants.map((item) =>
              item.id === variant.id ? { ...item, stock: resultingBalance } : item,
            ),
            movements: [...state.movements, movement],
            activity: [...state.activity, event("stock", movement.id, "adjust_stock", activePersonaId, parsed.data.reasonCode)],
          });
          return { ok: true, data: movement };
        },

        resolveAlert: (input: ResolveAlertInput, activePersonaId: string): CatalogResult<LowStockAlert> => {
          const state = get();
          const blocked = guardAction(state, activePersonaId, "resolve_alert") ?? guardLocale(input);
          if (blocked) return blocked;
          const alert = state.alerts.find((item) => item.id === input.id);
          if (!alert) return failure("not_found", CATALOG_MESSAGE_KEYS.notFound);
          if (alert.status !== "open") return failure("conflict", CATALOG_MESSAGE_KEYS.conflict);

          const parsed = resolveSchema.safeParse({
            reasonCode: input.reasonCode,
            note: input.note,
          });
          if (!parsed.success) {
            return failure("invalid", CATALOG_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }

          const label = formatTimeLabels();
          const updated = {
            ...alert,
            status: "resolved" as const,
            reasonCode: parsed.data.reasonCode,
            actorPersonaId: activePersonaId,
            resolvedAtLabel: label,
          };
          set({
            alerts: state.alerts.map((item) => (item.id === alert.id ? updated : item)),
            activity: [...state.activity, event("alert", alert.id, "resolve_alert", activePersonaId, parsed.data.reasonCode)],
          });
          return { ok: true, data: updated };
        },

        clear: () => set(fixtureState()),
      }),
      {
        name: CATALOG_STORAGE_KEY,
        version: CATALOG_STORAGE_VERSION,
        skipHydration: true,
        partialize: (state): CatalogStoredState => ({
          personaId: state.personaId,
          categories: state.categories,
          products: state.products,
          variants: state.variants,
          prices: state.prices,
          receipts: state.receipts,
          movements: state.movements,
          alerts: state.alerts,
          activity: state.activity,
        }),
        merge: (persisted, current) => ({ ...current, ...normalizeState(persisted) }),
      },
    ),
  );
}

export type CatalogStoreApi = ReturnType<typeof createCatalogStore>;
