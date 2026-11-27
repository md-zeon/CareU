"use client";

import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { usePrototypeSession } from "@/lib/prototype/session";
import { useSellerStoreContext } from "./provider";
import { SELLER_ONBOARDING_PERSONA_IDS, type SellerOnboardingStore } from "./types";

export { useSellerStore, useSellerStoreContext } from "./provider";

export function useSellerStoreHydrated(): boolean {
  return useSellerStoreContext().hydrated;
}

/** Subscribe to a slice without re-rendering on unrelated store changes. */
export function useSellerStoreShallow<T>(selector: (state: SellerOnboardingStore) => T): T {
  const { store } = useSellerStoreContext();
  return useStore(store, useShallow(selector));
}

export function useSellerStoreActions() {
  return useSellerStoreShallow((state) => ({
    saveDraft: state.saveDraft,
    submitApplication: state.submitApplication,
    clearDraft: state.clearDraft,
    saveShopSetup: state.saveShopSetup,
    resetForPersona: state.resetForPersona,
  }));
}

/** The trusted UI level seller persona id used by every store write. */
export function useSellerPersonaId(): string | null {
  const { activePersona } = usePrototypeSession();
  if (activePersona.kind !== "seller" || activePersona.journeyScope !== "seller") return null;
  const id = activePersona.mockPersonaId ?? null;
  return id && (SELLER_ONBOARDING_PERSONA_IDS as readonly string[]).includes(id) ? id : null;
}
