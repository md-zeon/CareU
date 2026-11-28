/**
 * Browser only store for selected review periods and private note drafts.
 * It has a versioned key and never changes a payout, settlement, commission,
 * balance, refund, or any real financial record.
 */

import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import {
  mockCommissionSummaries,
  mockPayouts,
  mockSettlements,
} from "../../mock/seller/index.ts";
import {
  isFirstPartySellerShop,
  SELLER_SHOP_PERSONA_IDS,
  shopIdForSellerPersona,
} from "./shop-types.ts";
import {
  SELLER_MONEY_MESSAGE_KEYS,
  SELLER_MONEY_NOTE_MAX_LENGTH,
  type SellerMoneyFailure,
  type SellerMoneyResult,
  type SellerMoneyStoredState,
  type SellerMoneyStore,
} from "./money-types.ts";

export const SELLER_MONEY_STORAGE_KEY = "careu.prototype.seller-money-v1";
export const SELLER_MONEY_STORAGE_VERSION = 1;

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function failure(
  code: SellerMoneyFailure["error"]["code"],
  messageKey: string,
): SellerMoneyFailure {
  return { ok: false, error: { code, messageKey } };
}

function allowedEntityIds(shopId: string | null): Set<string> {
  if (!shopId || isFirstPartySellerShop(shopId)) return new Set<string>();
  return new Set(
    [
      ...mockSettlements.filter((item) => item.shopId === shopId).map((item) => item.id),
      ...mockPayouts.filter((item) => item.shopId === shopId).map((item) => item.id),
      ...mockCommissionSummaries.filter((item) => item.shopId === shopId).map((item) => item.id),
    ],
  );
}

function allowedPeriodIds(shopId: string | null): Set<string> {
  if (!shopId || isFirstPartySellerShop(shopId)) return new Set<string>();
  return new Set(
    [
      ...mockSettlements.filter((item) => item.shopId === shopId).map((item) => item.periodId),
      ...mockPayouts.filter((item) => item.shopId === shopId).map((item) => item.periodId),
      ...mockCommissionSummaries.filter((item) => item.shopId === shopId).map((item) => item.periodId),
    ],
  );
}

function normalizeNotes(raw: unknown, allowedIds: Set<string>): Record<string, string> {
  const value = asRecord(raw);
  if (!value) return {};
  const result: Record<string, string> = {};
  for (const [id, note] of Object.entries(value)) {
    if (!allowedIds.has(id) || typeof note !== "string") continue;
    const trimmed = note.trim();
    if (trimmed && trimmed.length <= SELLER_MONEY_NOTE_MAX_LENGTH) result[id] = trimmed;
  }
  return result;
}

function emptyState(): SellerMoneyStoredState {
  return { personaId: null, shopId: null, selectedPeriod: null, notes: {} };
}

export const initialSellerMoneyState: SellerMoneyStoredState = emptyState();

export function createSellerMoneyStore() {
  return createStore<SellerMoneyStore>()(
    persist<SellerMoneyStore, [], [], SellerMoneyStoredState>(
      (set, get) => ({
        ...initialSellerMoneyState,

        resetForPersona: (personaId) => {
          const shopId = shopIdForSellerPersona(personaId);
          set(shopId ? { ...emptyState(), personaId, shopId } : emptyState());
        },

        selectPeriod: (personaId, periodId): SellerMoneyResult<string | null> => {
          const expectedShopId = shopIdForSellerPersona(personaId);
          if (
            !expectedShopId ||
            isFirstPartySellerShop(expectedShopId) ||
            get().personaId !== personaId ||
            get().shopId !== expectedShopId
          ) {
            return failure("forbidden", SELLER_MONEY_MESSAGE_KEYS.forbidden);
          }
          if (periodId !== null && !allowedPeriodIds(expectedShopId).has(periodId)) {
            return failure("invalid", SELLER_MONEY_MESSAGE_KEYS.invalidPeriod);
          }
          set({ ...get(), selectedPeriod: periodId });
          return { ok: true, data: periodId };
        },

        saveNote: (personaId, entityId, note): SellerMoneyResult<string> => {
          const expectedShopId = shopIdForSellerPersona(personaId);
          if (
            !expectedShopId ||
            isFirstPartySellerShop(expectedShopId) ||
            get().personaId !== personaId ||
            get().shopId !== expectedShopId
          ) {
            return failure("forbidden", SELLER_MONEY_MESSAGE_KEYS.forbidden);
          }
          if (!allowedEntityIds(expectedShopId).has(entityId)) {
            return failure("not_found", SELLER_MONEY_MESSAGE_KEYS.notFound);
          }
          const normalized = note.trim();
          if (!normalized || normalized.length > SELLER_MONEY_NOTE_MAX_LENGTH) {
            return failure("invalid", SELLER_MONEY_MESSAGE_KEYS.invalidNote);
          }
          set({ ...get(), notes: { ...get().notes, [entityId]: normalized } });
          return { ok: true, data: normalized };
        },

        clearMoney: () => set(emptyState()),
      }),
      {
        name: SELLER_MONEY_STORAGE_KEY,
        version: SELLER_MONEY_STORAGE_VERSION,
        skipHydration: true,
        partialize: (state): SellerMoneyStoredState => ({
          personaId: state.personaId,
          shopId: state.shopId,
          selectedPeriod: state.selectedPeriod,
          notes: state.notes,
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
          const periods = shopId ? allowedPeriodIds(shopId) : new Set<string>();
          const selectedPeriod =
            shopId &&
            typeof value.selectedPeriod === "string" &&
            periods.has(value.selectedPeriod)
              ? value.selectedPeriod
              : null;
          return {
            ...current,
            personaId: shopId ? personaId : null,
            shopId,
            selectedPeriod,
            notes: shopId ? normalizeNotes(value.notes, allowedEntityIds(shopId)) : {},
          };
        },
      },
    ),
  );
}

export type SellerMoneyStoreApi = ReturnType<typeof createSellerMoneyStore>;
