"use client";

import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { usePrototypeSession } from "@/lib/prototype/session";
import { useSupportStoreContext } from "./provider";
import type { SupportStore } from "./types";

export { useSupportStore, useSupportStoreContext } from "./provider";

export function useSupportStoreHydrated(): boolean {
  return useSupportStoreContext().hydrated;
}

/** Subscribe to an object selector without re-rendering on unrelated state changes. */
export function useSupportStoreShallow<T>(selector: (state: SupportStore) => T): T {
  const { store } = useSupportStoreContext();
  return useStore(store, useShallow(selector));
}

export function useSupportStoreActions() {
  return useSupportStoreShallow((state) => ({
    saveDraft: state.saveDraft,
    clearDraft: state.clearDraft,
    submitCase: state.submitCase,
    resetForPersona: state.resetForPersona,
  }));
}

/** The trusted UI level customer id that every support read is filtered by. */
export function useSupportCustomerId(): string | null {
  const { activePersona } = usePrototypeSession();
  if (activePersona.kind !== "customer" || activePersona.journeyScope !== "customer") return null;
  return activePersona.mockPersonaId ?? null;
}
