"use client";

import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { useSellerPersonaId } from "./hooks";
import { useSellerCatalogStore, useSellerCatalogStoreContext } from "./catalog-provider";
import {
  canEditSellerCatalog,
  type SellerCatalogDraft,
  type SellerCatalogStore,
} from "./catalog-types";
import { sellerShopAccessForPersona, type SellerShopAccess } from "./shop-types";

export { useSellerCatalogStore, useSellerCatalogStoreContext } from "./catalog-provider";

export function useSellerCatalogReady(): boolean {
  return useSellerCatalogStoreContext().ready;
}

export function useSellerCatalogStoreShallow<T>(selector: (state: SellerCatalogStore) => T): T {
  const { store } = useSellerCatalogStoreContext();
  return useStore(store, useShallow(selector));
}

export function useSellerCatalogActions() {
  return useSellerCatalogStoreShallow((state) => ({
    resetForPersona: state.resetForPersona,
    saveDraft: state.saveDraft,
    submitDraft: state.submitDraft,
    adjustStock: state.adjustStock,
    clearCatalog: state.clearCatalog,
  }));
}

export function useSellerCatalogAccess(): SellerShopAccess | null {
  const personaId = useSellerPersonaId();
  return sellerShopAccessForPersona(personaId);
}

export function useCanEditSellerCatalog(): boolean {
  return canEditSellerCatalog(useSellerCatalogAccess());
}

export function useSellerCatalogDraft(draftId?: string | null): SellerCatalogDraft | null {
  return useSellerCatalogStore((state) =>
    draftId ? state.drafts.find((draft) => draft.id === draftId) ?? null : null,
  );
}

export function useSellerCatalogStockQuantity(inventoryId: string, fallback: number): number {
  return useSellerCatalogStore((state) => state.stockAdjustments[inventoryId] ?? fallback);
}
