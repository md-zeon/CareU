"use client";

/**
 * One browser scoped seller onboarding store per mounted tree. Storage is read
 * after mount, then the store follows the active mock seller so a persona
 * switch can never carry another seller's draft or shop into the new view.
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
import { createSellerStore, type SellerStoreApi } from "./store";
import { SELLER_ONBOARDING_PERSONA_IDS, type SellerOnboardingStore } from "./types";

type SellerStoreContextValue = {
  store: SellerStoreApi;
  hydrated: boolean;
};

const SellerStoreContext = createContext<SellerStoreContextValue | null>(null);

function sellerIdFor(persona: ReturnType<typeof usePrototypeSession>["activePersona"]): string | null {
  if (persona.kind !== "seller" || persona.journeyScope !== "seller") return null;
  const id = persona.mockPersonaId ?? null;
  return id && (SELLER_ONBOARDING_PERSONA_IDS as readonly string[]).includes(id) ? id : null;
}

export function SellerOnboardingStoreProvider({ children }: { children: ReactNode }) {
  const { activePersona, hydrated: sessionHydrated } = usePrototypeSession();
  const personaId = sellerIdFor(activePersona);
  const [store] = useState<SellerStoreApi>(() => createSellerStore());
  const [hydrated, setHydrated] = useState(false);
  const previousPersonaId = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    void store.persist.rehydrate().finally(() => {
      if (active) setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, [store]);

  useEffect(() => {
    if (!hydrated || !sessionHydrated) return;

    if (previousPersonaId.current === undefined) {
      previousPersonaId.current = personaId;
      if (personaId && store.getState().personaId !== personaId) {
        store.getState().resetForPersona(personaId);
      }
      return;
    }

    if (previousPersonaId.current !== personaId) {
      previousPersonaId.current = personaId;
      store.getState().resetForPersona(personaId);
    }
  }, [hydrated, personaId, sessionHydrated, store]);

  return (
    <SellerStoreContext.Provider value={{ store, hydrated }}>
      {children}
    </SellerStoreContext.Provider>
  );
}

export function useSellerStoreContext() {
  const value = useContext(SellerStoreContext);
  if (!value) {
    throw new Error("SellerOnboardingStoreProvider is missing");
  }
  return value;
}

export function useSellerStore<T>(selector: (state: SellerOnboardingStore) => T): T {
  return useStore(useSellerStoreContext().store, selector);
}
