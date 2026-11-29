"use client";

/** Browser scoped customer return draft store, reset on customer persona change. */

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useStore } from "zustand";
import {
  fixtureReturnsSupportState,
  initializeSharedReturns,
} from "@/lib/mock/platform-admin/returns-support";
import { usePrototypeSession } from "@/lib/prototype/session";
import {
  createCustomerReturnStore,
  type CustomerReturnStoreApi,
} from "./return-requests";

type CustomerReturnStoreContextValue = {
  store: CustomerReturnStoreApi;
  ready: boolean;
};

const CustomerReturnStoreContext = createContext<CustomerReturnStoreContextValue | null>(null);

export function CustomerReturnStoreProvider({ children }: { children: ReactNode }) {
  const { activePersona, hydrated: sessionHydrated } = usePrototypeSession();
  const personaId = activePersona.kind === "customer" ? activePersona.mockPersonaId ?? null : null;
  const [store] = useState<CustomerReturnStoreApi>(() => createCustomerReturnStore());
  const storePersonaId = useStore(store, (state) => state.personaId);
  const [storeHydrated, setStoreHydrated] = useState(false);
  const previousPersonaId = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    void store.persist.rehydrate().finally(() => {
      if (active) setStoreHydrated(true);
    });
    return () => {
      active = false;
    };
  }, [store]);

  useEffect(() => {
    if (!storeHydrated || !sessionHydrated) return;
    const fixtures = fixtureReturnsSupportState();
    initializeSharedReturns(fixtures.returns, fixtures.refunds);

    if (previousPersonaId.current !== personaId) {
      previousPersonaId.current = personaId;
      const state = store.getState();
      if (state.personaId !== personaId) {
        state.resetForPersona(personaId ?? "");
      }
    }
  }, [personaId, sessionHydrated, store, storeHydrated]);

  const ready = storeHydrated && sessionHydrated && storePersonaId === personaId;

  return (
    <CustomerReturnStoreContext.Provider value={{ store, ready }}>
      {children}
    </CustomerReturnStoreContext.Provider>
  );
}

export function useCustomerReturnStoreContext() {
  const value = useContext(CustomerReturnStoreContext);
  if (!value) {
    throw new Error("CustomerReturnStoreProvider is missing");
  }
  return value;
}

export function useCustomerReturnStore<T>(selector: (state: import("./return-requests").CustomerReturnStore) => T): T {
  return useStore(useCustomerReturnStoreContext().store, selector);
}
