"use client";

/**
 * One browser scoped fulfillment store per mounted tree. It follows the active
 * mock seller persona and starts from an empty simulated history only after
 * both the session and storage have rehydrated.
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
  createSellerFulfillmentStore,
  type SellerFulfillmentStoreApi,
} from "./fulfillment-store";
import type { SellerFulfillmentStore } from "./fulfillment-types";
import { shopIdForSellerPersona } from "./shop-types";

type SellerFulfillmentStoreContextValue = {
  store: SellerFulfillmentStoreApi;
  ready: boolean;
};

const SellerFulfillmentStoreContext = createContext<SellerFulfillmentStoreContextValue | null>(null);

type ActivePersona = ReturnType<typeof usePrototypeSession>["activePersona"];

function sellerInfoFor(persona: ActivePersona): { personaId: string; shopId: string } | null {
  if (persona.kind !== "seller" || persona.journeyScope !== "seller") return null;
  const personaId = persona.mockPersonaId ?? null;
  const shopId = shopIdForSellerPersona(personaId);
  return personaId && shopId ? { personaId, shopId } : null;
}

export function SellerFulfillmentStoreProvider({ children }: { children: ReactNode }) {
  const { activePersona, hydrated: sessionHydrated } = usePrototypeSession();
  const sellerInfo = sellerInfoFor(activePersona);
  const personaId = sellerInfo?.personaId ?? null;
  const [store] = useState<SellerFulfillmentStoreApi>(() => createSellerFulfillmentStore());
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
        store.getState().clearFulfillment();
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
    <SellerFulfillmentStoreContext.Provider value={{ store, ready }}>
      {children}
    </SellerFulfillmentStoreContext.Provider>
  );
}

export function useSellerFulfillmentStoreContext() {
  const value = useContext(SellerFulfillmentStoreContext);
  if (!value) {
    throw new Error("SellerFulfillmentStoreProvider is missing");
  }
  return value;
}

export function useSellerFulfillmentStore<T>(selector: (state: SellerFulfillmentStore) => T): T {
  return useStore(useSellerFulfillmentStoreContext().store, selector);
}
