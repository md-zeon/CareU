"use client";

import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { useSellerPersonaId } from "./hooks";
import { useSellerShopStore, useSellerShopStoreContext } from "./shop-provider";
import {
  sellerShopAccessForPersona,
  shopIdForSellerPersona,
  type SellerShopAccess,
  type SellerShopStatus,
  type SellerShopStore,
} from "./shop-types";

export { useSellerShopStore, useSellerShopStoreContext } from "./shop-provider";

export function useSellerShopReady(): boolean {
  return useSellerShopStoreContext().ready;
}

export function useSellerShopStoreShallow<T>(selector: (state: SellerShopStore) => T): T {
  const { store } = useSellerShopStoreContext();
  return useStore(store, useShallow(selector));
}

export function useSellerShopActions() {
  return useSellerShopStoreShallow((state) => ({
    resetForPersona: state.resetForPersona,
    saveProfile: state.saveProfile,
    inviteStaff: state.inviteStaff,
    changeStaffRole: state.changeStaffRole,
    removeStaff: state.removeStaff,
    setStatus: state.setStatus,
    setPreviewStatus: state.setPreviewStatus,
  }));
}

/** The active shop id comes from the prototype persona, never from the URL. */
export function useSellerShopId(): string | null {
  const personaId = useSellerPersonaId();
  return shopIdForSellerPersona(personaId);
}

export function useSellerShopAccess(): SellerShopAccess | null {
  const personaId = useSellerPersonaId();
  return sellerShopAccessForPersona(personaId);
}

/** Scenario previews do not change the persisted status. */
export function useSellerShopDisplayStatus(fallback: SellerShopStatus = "active"): SellerShopStatus {
  const previewStatus = useSellerShopStore((state) => state.previewStatus);
  const status = useSellerShopStore((state) => state.status);
  return previewStatus ?? status ?? fallback;
}
