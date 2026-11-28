"use client";

/**
 * One browser scoped seller money store per mounted tree. It follows the active
 * mock seller persona and holds only review drafts after both the session and
 * storage have rehydrated.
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
import { createSellerMoneyStore, type SellerMoneyStoreApi } from "./money-store";
import type { SellerMoneyStore } from "./money-types";
import { shopIdForSellerPersona } from "./shop-types";

type SellerMoneyStoreContextValue = {
  store: SellerMoneyStoreApi;
  ready: boolean;
};

const SellerMoneyStoreContext = createContext<SellerMoneyStoreContextValue | null>(null);

type ActivePersona = ReturnType<typeof usePrototypeSession>["activePersona"];

function sellerInfoFor(persona: ActivePersona): { personaId: string; shopId: string } | null {
  if (persona.kind !== "seller" || persona.journeyScope !== "seller") return null;
  const personaId = persona.mockPersonaId ?? null;
  const shopId = shopIdForSellerPersona(personaId);
  return personaId && shopId ? { personaId, shopId } : null;
}

export function SellerMoneyStoreProvider({ children }: { children: ReactNode }) {
  const { activePersona, hydrated: sessionHydrated } = usePrototypeSession();
  const sellerInfo = sellerInfoFor(activePersona);
  const personaId = sellerInfo?.personaId ?? null;
  const [store] = useState<SellerMoneyStoreApi>(() => createSellerMoneyStore());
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
        store.getState().clearMoney();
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
    <SellerMoneyStoreContext.Provider value={{ store, ready }}>
      {children}
    </SellerMoneyStoreContext.Provider>
  );
}

export function useSellerMoneyStoreContext() {
  const value = useContext(SellerMoneyStoreContext);
  if (!value) {
    throw new Error("SellerMoneyStoreProvider is missing");
  }
  return value;
}

export function useSellerMoneyStore<T>(selector: (state: SellerMoneyStore) => T): T {
  return useStore(useSellerMoneyStoreContext().store, selector);
}
