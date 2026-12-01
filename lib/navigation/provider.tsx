"use client";

/** One browser scoped navigation editor store, rehydrated after mount only. */

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useStore } from "zustand";
import { usePrototypeSession } from "../prototype/session.tsx";
import { publishNavigationConfig } from "./bridge.ts";
import { NAVIGATION_STORAGE_KEY } from "./store-types.ts";
import { createNavigationStore, type NavigationStoreApi } from "./store.ts";

type NavigationStoreContextValue = {
  store: NavigationStoreApi;
  ready: boolean;
};

const NavigationStoreContext = createContext<NavigationStoreContextValue | null>(null);

export function NavigationStoreProvider({
  children,
  managePersona = true,
}: {
  children: ReactNode;
  managePersona?: boolean;
}) {
  const { activePersona, hydrated: sessionHydrated } = usePrototypeSession();
  const personaId = activePersona.kind === "platform" ? activePersona.mockPersonaId ?? null : null;
  const [store] = useState<NavigationStoreApi>(() => createNavigationStore());
  const storePersonaId = useStore(store, (state) => state.personaId);
  const [storeHydrated, setStoreHydrated] = useState(false);
  const previousPersonaId = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    void store.persist.rehydrate().finally(() => {
      if (!active) return;
      publishNavigationConfig(store.getState().published);
      setStoreHydrated(true);
    });
    return () => {
      active = false;
    };
  }, [store]);

  useEffect(() => {
    if (!managePersona || !storeHydrated || !sessionHydrated) return;
    if (previousPersonaId.current === personaId) return;
    previousPersonaId.current = personaId;
    if (store.getState().personaId !== personaId) {
      store.getState().resetForPersona(personaId);
    }
  }, [managePersona, personaId, sessionHydrated, store, storeHydrated]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onStorage = (event: StorageEvent) => {
      if (event.key !== NAVIGATION_STORAGE_KEY) return;
      store.getState().syncPublishedFromStorage(event.newValue);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [store]);

  const ready = storeHydrated && sessionHydrated && (!managePersona || storePersonaId === personaId);

  return (
    <NavigationStoreContext.Provider value={{ store, ready }}>
      {children}
    </NavigationStoreContext.Provider>
  );
}

export function useNavigationStoreContext(): NavigationStoreContextValue {
  const value = useContext(NavigationStoreContext);
  if (!value) throw new Error("NavigationStoreProvider is missing");
  return value;
}

export function useNavigationStore<T>(selector: (state: import("./store.ts").NavigationStore) => T): T {
  return useStore(useNavigationStoreContext().store, selector);
}
