"use client";

/**
 * One browser scoped operations store per mounted admin tree. It starts from
 * fixtures after the prototype session and local storage settle, then resets
 * whenever the mock persona changes.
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
import {
  createOpsStore,
  type OpsStoreApi,
} from "./operations-store";

type OpsStoreContextValue = {
  store: OpsStoreApi;
  ready: boolean;
};

const OpsStoreContext = createContext<OpsStoreContextValue | null>(null);

export function OperationsStoreProvider({ children }: { children: ReactNode }) {
  const { activePersona, hydrated: sessionHydrated } = usePrototypeSession();
  const personaId = activePersona.kind === "platform" ? activePersona.mockPersonaId ?? null : null;
  const [store] = useState<OpsStoreApi>(() => createOpsStore());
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
    }
  }, [personaId, sessionHydrated, store, storeHydrated]);

  const ready = storeHydrated && sessionHydrated && storePersonaId === personaId;

  return (
    <OpsStoreContext.Provider value={{ store, ready }}>
      {children}
    </OpsStoreContext.Provider>
  );
}

export function useOpsStoreContext() {
  const value = useContext(OpsStoreContext);
  if (!value) {
    throw new Error("OperationsStoreProvider is missing");
  }
  return value;
}

export function useOpsStore<T>(selector: (state: import("./operations-types").OpsStore) => T): T {
  return useStore(useOpsStoreContext().store, selector);
}
