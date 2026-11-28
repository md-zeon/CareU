"use client";

/**
 * One browser scoped seller support draft store per mounted tree. It follows
 * the active mock seller persona and starts from empty drafts only after both
 * the session and storage have rehydrated.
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
  createSellerSupportDraftStore,
  type SellerSupportDraftStoreApi,
} from "./support-draft-store";
import type { SellerSupportStore } from "./support-draft-types";
import { shopIdForSellerPersona } from "./shop-types";

type SellerSupportDraftStoreContextValue = {
  store: SellerSupportDraftStoreApi;
  ready: boolean;
};

const SellerSupportDraftStoreContext = createContext<SellerSupportDraftStoreContextValue | null>(null);

type ActivePersona = ReturnType<typeof usePrototypeSession>["activePersona"];

function sellerInfoFor(persona: ActivePersona): { personaId: string; shopId: string } | null {
  if (persona.kind !== "seller" || persona.journeyScope !== "seller") return null;
  const personaId = persona.mockPersonaId ?? null;
  const shopId = shopIdForSellerPersona(personaId);
  return personaId && shopId ? { personaId, shopId } : null;
}

export function SellerSupportDraftStoreProvider({ children }: { children: ReactNode }) {
  const { activePersona, hydrated: sessionHydrated } = usePrototypeSession();
  const sellerInfo = sellerInfoFor(activePersona);
  const personaId = sellerInfo?.personaId ?? null;
  const [store] = useState<SellerSupportDraftStoreApi>(() => createSellerSupportDraftStore());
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
        store.getState().clearSupportDrafts();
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
    <SellerSupportDraftStoreContext.Provider value={{ store, ready }}>
      {children}
    </SellerSupportDraftStoreContext.Provider>
  );
}

export function useSellerSupportDraftStoreContext() {
  const value = useContext(SellerSupportDraftStoreContext);
  if (!value) {
    throw new Error("SellerSupportDraftStoreProvider is missing");
  }
  return value;
}

export function useSellerSupportDraftStore<T>(selector: (state: SellerSupportStore) => T): T {
  return useStore(useSellerSupportDraftStoreContext().store, selector);
}
