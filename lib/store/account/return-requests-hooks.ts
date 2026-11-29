"use client";

import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { usePrototypeSession } from "@/lib/prototype/session";
import { useCustomerReturnStoreContext } from "./return-requests-provider";
import type { CustomerReturnStore } from "./return-requests";

export { useCustomerReturnStore, useCustomerReturnStoreContext } from "./return-requests-provider";

export function useCustomerReturnReady(): boolean {
  return useCustomerReturnStoreContext().ready;
}

export function useCustomerReturnStoreShallow<T>(selector: (state: CustomerReturnStore) => T): T {
  const { store } = useCustomerReturnStoreContext();
  return useStore(store, useShallow(selector));
}

export function useCustomerReturnPersonaId(): string | null {
  const { activePersona } = usePrototypeSession();
  return activePersona.kind === "customer" ? activePersona.mockPersonaId ?? null : null;
}

export function useCustomerReturnActions() {
  return useCustomerReturnStoreShallow((state) => ({
    submitCustomerReturn: state.submitCustomerReturn,
    resetForPersona: state.resetForPersona,
    clear: state.clear,
  }));
}
