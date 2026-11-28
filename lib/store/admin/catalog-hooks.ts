"use client";

import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import {
  canAccessCatalogArea,
  roleKeyForPlatformPersona,
  type CatalogAreaId,
} from "@/lib/mock/platform-admin/catalog";
import { usePrototypeSession } from "@/lib/prototype/session";
import { useCatalogStoreContext } from "./catalog-provider";
import type { CatalogStore } from "./catalog-types";

export { useCatalogStore, useCatalogStoreContext } from "./catalog-provider";

export function useCatalogReady(): boolean {
  return useCatalogStoreContext().ready;
}

export function useCatalogStoreShallow<T>(selector: (state: CatalogStore) => T): T {
  const { store } = useCatalogStoreContext();
  return useStore(store, useShallow(selector));
}

export function useCatalogActions() {
  return useCatalogStoreShallow((state) => ({
    createCategory: state.createCategory,
    archiveCategory: state.archiveCategory,
    setPrice: state.setPrice,
    recordReceipt: state.recordReceipt,
    adjustStock: state.adjustStock,
    resolveAlert: state.resolveAlert,
    resetForPersona: state.resetForPersona,
    clear: state.clear,
  }));
}

export function useCatalogPersonaId(): string | null {
  const { activePersona } = usePrototypeSession();
  return activePersona.kind === "platform" ? activePersona.mockPersonaId ?? null : null;
}

export function useCatalogRoleKey() {
  return roleKeyForPlatformPersona(useCatalogPersonaId());
}

export function useCatalogStateData() {
  return useCatalogStoreShallow((state) => ({
    categories: state.categories,
    products: state.products,
    variants: state.variants,
    prices: state.prices,
    receipts: state.receipts,
    movements: state.movements,
    alerts: state.alerts,
    activity: state.activity,
  }));
}

export function useCatalogAreaScope(area: CatalogAreaId) {
  const ready = useCatalogReady();
  const roleKey = useCatalogRoleKey();
  return { ready, roleKey, allowed: canAccessCatalogArea(roleKey, area) };
}
