"use client";

/**
 * One browser scoped support store per mounted tree. It reads storage after
 * mount, then follows the active prototype customer so a persona switch never
 * carries a draft or case from one customer into another.
 */

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useStore } from "zustand";
import { usePrototypeSession } from "@/lib/prototype/session";
import { createSupportStore, type SupportStoreApi } from "./store";
import type { SupportStore } from "./types";

type SupportStoreContextValue = {
  store: SupportStoreApi;
  hydrated: boolean;
};

const SupportStoreContext = createContext<SupportStoreContextValue | null>(null);

function customerIdFor(persona: ReturnType<typeof usePrototypeSession>["activePersona"]): string | null {
  if (persona.kind !== "customer" || persona.journeyScope !== "customer") return null;
  return persona.mockPersonaId ?? null;
}

export function SupportStoreProvider({ children }: { children: ReactNode }) {
  const { activePersona, hydrated: sessionHydrated } = usePrototypeSession();
  const customerId = customerIdFor(activePersona);
  const [store] = useState<SupportStoreApi>(() => createSupportStore());
  const [hydrated, setHydrated] = useState(false);
  const previousCustomerId = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    void store.persist.rehydrate().finally(() => {
      if (active) setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, [store]);

  useEffect(() => {
    if (!hydrated || !sessionHydrated) return;

    if (previousCustomerId.current === undefined) {
      previousCustomerId.current = customerId;
      if (customerId && store.getState().customerPersonaId !== customerId) {
        store.getState().resetForPersona(customerId);
      }
      return;
    }

    if (previousCustomerId.current !== customerId) {
      previousCustomerId.current = customerId;
      store.getState().resetForPersona(customerId);
    }
  }, [customerId, hydrated, sessionHydrated, store]);

  return (
    <SupportStoreContext.Provider value={{ store, hydrated }}>
      {children}
    </SupportStoreContext.Provider>
  );
}

export function useSupportStoreContext() {
  const value = useContext(SupportStoreContext);
  if (!value) {
    throw new Error("SupportStoreProvider is missing");
  }
  return value;
}

export function useSupportStore<T>(selector: (state: SupportStore) => T): T {
  return useStore(useSupportStoreContext().store, selector);
}
