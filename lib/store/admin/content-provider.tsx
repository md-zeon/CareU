"use client";

/**
 * One browser scoped content store per mounted admin tree. It rehydrates the
 * versioned local state by hand, then resets local drafts whenever the mock
 * platform persona changes. The applied theme is deliberately kept.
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
import { createContentStore, type ContentStoreApi } from "./content-store.ts";

type ContentStoreContextValue = {
  store: ContentStoreApi;
  ready: boolean;
};

const ContentStoreContext = createContext<ContentStoreContextValue | null>(null);

export function ContentStoreProvider({
  children,
  managePersona = true,
}: {
  children: ReactNode;
  managePersona?: boolean;
}) {
  const { activePersona, hydrated: sessionHydrated } = usePrototypeSession();
  const personaId = activePersona.kind === "platform" ? activePersona.mockPersonaId ?? null : null;
  const [store] = useState<ContentStoreApi>(() => createContentStore());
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
    if (!managePersona || !storeHydrated || !sessionHydrated) return;
    if (previousPersonaId.current === personaId) return;
    previousPersonaId.current = personaId;
    if (store.getState().personaId !== personaId) {
      store.getState().resetForPersona(personaId ?? "");
    }
  }, [managePersona, personaId, sessionHydrated, store, storeHydrated]);

  const ready = storeHydrated && sessionHydrated && (!managePersona || storePersonaId === personaId);

  return (
    <ContentStoreContext.Provider value={{ store, ready }}>
      {children}
    </ContentStoreContext.Provider>
  );
}

export function useContentStoreContext() {
  const value = useContext(ContentStoreContext);
  if (!value) throw new Error("ContentStoreProvider is missing");
  return value;
}

export function useContentStore<T>(selector: (state: import("./content-types.ts").ContentStore) => T): T {
  return useStore(useContentStoreContext().store, selector);
}
