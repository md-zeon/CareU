"use client";

/**
 * One browser scoped catalog store per mounted admin tree. It follows the
 * active platform persona and resets from fixtures after the session settles.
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
  createCatalogStore,
  type CatalogStoreApi,
} from "./catalog-store";

type CatalogStoreContextValue = {
  store: CatalogStoreApi;
  ready: boolean;
};

const CatalogStoreContext = createContext<CatalogStoreContextValue | null>(null);

export function CatalogStoreProvider({ children }: { children: ReactNode }) {
  const { activePersona, hydrated: sessionHydrated } = usePrototypeSession();
  const personaId = activePersona.kind === "platform" ? activePersona.mockPersonaId ?? null : null;
  const [store] = useState<CatalogStoreApi>(() => createCatalogStore());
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
    <CatalogStoreContext.Provider value={{ store, ready }}>
      {children}
    </CatalogStoreContext.Provider>
  );
}

export function useCatalogStoreContext() {
  const value = useContext(CatalogStoreContext);
  if (!value) throw new Error("CatalogStoreProvider is missing");
  return value;
}

export function useCatalogStore<T>(selector: (state: import("./catalog-types").CatalogStore) => T): T {
  return useStore(useCatalogStoreContext().store, selector);
}
