"use client";

/**
 * One browser scoped catalogue store per mounted tree. It follows the active
 * mock seller persona and starts from empty drafts only after both the session
 * and storage have rehydrated.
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
  createSellerCatalogStore,
  type SellerCatalogStoreApi,
} from "./catalog-store";
import type { SellerCatalogStore } from "./catalog-types";
import { shopIdForSellerPersona } from "./shop-types";

type SellerCatalogStoreContextValue = {
  store: SellerCatalogStoreApi;
  ready: boolean;
};

const SellerCatalogStoreContext = createContext<SellerCatalogStoreContextValue | null>(null);

type ActivePersona = ReturnType<typeof usePrototypeSession>["activePersona"];

function sellerInfoFor(persona: ActivePersona): { personaId: string; shopId: string } | null {
  if (persona.kind !== "seller" || persona.journeyScope !== "seller") return null;
  const personaId = persona.mockPersonaId ?? null;
  const shopId = shopIdForSellerPersona(personaId);
  return personaId && shopId ? { personaId, shopId } : null;
}

export function SellerCatalogStoreProvider({ children }: { children: ReactNode }) {
  const { activePersona, hydrated: sessionHydrated } = usePrototypeSession();
  const sellerInfo = sellerInfoFor(activePersona);
  const personaId = sellerInfo?.personaId ?? null;
  const [store] = useState<SellerCatalogStoreApi>(() => createSellerCatalogStore());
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

    if (!personaId) {
      if (previousPersonaId.current !== null) {
        previousPersonaId.current = null;
        store.getState().clearCatalog();
      }
      return;
    }

    if (previousPersonaId.current !== personaId) {
      previousPersonaId.current = personaId;
      const state = store.getState();
      if (state.personaId !== personaId) {
        state.resetForPersona(personaId);
      }
    }
  }, [personaId, sessionHydrated, store, storeHydrated]);

  const ready = storeHydrated && sessionHydrated && storePersonaId === personaId;

  return (
    <SellerCatalogStoreContext.Provider value={{ store, ready }}>
      {children}
    </SellerCatalogStoreContext.Provider>
  );
}

export function useSellerCatalogStoreContext() {
  const value = useContext(SellerCatalogStoreContext);
  if (!value) {
    throw new Error("SellerCatalogStoreProvider is missing");
  }
  return value;
}

export function useSellerCatalogStore<T>(selector: (state: SellerCatalogStore) => T): T {
  return useStore(useSellerCatalogStoreContext().store, selector);
}
