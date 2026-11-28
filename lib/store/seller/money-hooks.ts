"use client";

import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { useSellerMoneyStore, useSellerMoneyStoreContext } from "./money-provider";
import type { SellerMoneyStore } from "./money-types";
import { sellerShopAccessForPersona } from "./shop-types";
import { useSellerPersonaId } from "./hooks";

export { useSellerMoneyStore, useSellerMoneyStoreContext } from "./money-provider";

export function useSellerMoneyReady(): boolean {
  return useSellerMoneyStoreContext().ready;
}

export function useSellerMoneyStoreShallow<T>(selector: (state: SellerMoneyStore) => T): T {
  const { store } = useSellerMoneyStoreContext();
  return useStore(store, useShallow(selector));
}

export function useSellerMoneyActions() {
  return useSellerMoneyStoreShallow((state) => ({
    resetForPersona: state.resetForPersona,
    selectPeriod: state.selectPeriod,
    saveNote: state.saveNote,
    clearMoney: state.clearMoney,
  }));
}

/** Only the shop owner may write review notes; staff views stay read only. */
export function useCanManageSellerMoney(): boolean {
  const personaId = useSellerPersonaId();
  return sellerShopAccessForPersona(personaId) === "owner";
}

export function useSellerMoneyNote(entityId: string | null | undefined): string {
  return useSellerMoneyStore((state) => (entityId ? state.notes[entityId] ?? "" : ""));
}

export function useSellerMoneySelectedPeriod(): string | null {
  return useSellerMoneyStore((state) => state.selectedPeriod);
}
