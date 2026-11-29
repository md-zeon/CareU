"use client";

/**
 * One browser scoped returns support store per mounted admin tree. It starts
 * from fixtures after the prototype session and local storage settle, then
 * resets whenever the mock platform persona changes.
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
import { initializeSharedReturns } from "@/lib/mock/platform-admin/returns-support";
import { usePrototypeSession } from "@/lib/prototype/session";
import {
  createReturnsSupportStore,
  type ReturnsSupportStoreApi,
} from "./returns-support-store";

type ReturnsSupportStoreContextValue = {
  store: ReturnsSupportStoreApi;
  ready: boolean;
};

const ReturnsSupportStoreContext = createContext<ReturnsSupportStoreContextValue | null>(null);

export function ReturnsSupportStoreProvider({ children }: { children: ReactNode }) {
  const { activePersona, hydrated: sessionHydrated } = usePrototypeSession();
  const personaId = activePersona.kind === "platform" ? activePersona.mockPersonaId ?? null : null;
  const [store] = useState<ReturnsSupportStoreApi>(() => createReturnsSupportStore());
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

    if (previousPersonaId.current !== personaId) {
      previousPersonaId.current = personaId;
      const state = store.getState();
      if (state.personaId !== personaId) {
        state.resetForPersona(personaId ?? "");
      }
      const current = store.getState();
      initializeSharedReturns(current.returns, current.refunds);
    }
  }, [personaId, sessionHydrated, store, storeHydrated]);

  const ready = storeHydrated && sessionHydrated && storePersonaId === personaId;

  return (
    <ReturnsSupportStoreContext.Provider value={{ store, ready }}>
      {children}
    </ReturnsSupportStoreContext.Provider>
  );
}

export function useReturnsSupportStoreContext() {
  const value = useContext(ReturnsSupportStoreContext);
  if (!value) {
    throw new Error("ReturnsSupportStoreProvider is missing");
  }
  return value;
}

export function useReturnsSupportStore<T>(selector: (state: import("./returns-support-types").ReturnsSupportStore) => T): T {
  return useStore(useReturnsSupportStoreContext().store, selector);
}
