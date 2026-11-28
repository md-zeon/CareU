"use client";

/**
 * One browser scoped moderation store per mounted admin tree. It only follows
 * platform personas and starts from fixtures after the session and storage settle.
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
  createModerationStore,
  type ModerationStoreApi,
} from "./moderation-store";

type ModerationStoreContextValue = {
  store: ModerationStoreApi;
  ready: boolean;
};

const ModerationStoreContext = createContext<ModerationStoreContextValue | null>(null);

export function ModerationStoreProvider({ children }: { children: ReactNode }) {
  const { activePersona, hydrated: sessionHydrated } = usePrototypeSession();
  const personaId = activePersona.kind === "platform" ? activePersona.mockPersonaId ?? null : null;
  const [store] = useState<ModerationStoreApi>(() => createModerationStore());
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
    <ModerationStoreContext.Provider value={{ store, ready }}>
      {children}
    </ModerationStoreContext.Provider>
  );
}

export function useModerationStoreContext() {
  const value = useContext(ModerationStoreContext);
  if (!value) {
    throw new Error("ModerationStoreProvider is missing");
  }
  return value;
}

export function useModerationStore<T>(selector: (state: import("./moderation-types").ModerationStore) => T): T {
  return useStore(useModerationStoreContext().store, selector);
}
