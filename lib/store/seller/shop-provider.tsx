"use client";

/**
 * One browser scoped shop management store per mounted tree. It follows the
 * active mock seller persona and starts from fixture values only after both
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
import { getMockSellerStaff, getMockShopById } from "@/lib/mock/shops";
import { createSellerShopStore, type SellerShopStoreApi } from "./shop-store";
import {
  shopIdForSellerPersona,
  type SellerShopInitialState,
  type SellerShopStore,
} from "./shop-types";

type SellerShopStoreContextValue = {
  store: SellerShopStoreApi;
  ready: boolean;
};

const SellerShopStoreContext = createContext<SellerShopStoreContextValue | null>(null);

type ActivePersona = ReturnType<typeof usePrototypeSession>["activePersona"];

/** Both the persona and its shop are resolved from trusted prototype config. */
function sellerInfoFor(persona: ActivePersona): { personaId: string; shopId: string } | null {
  if (persona.kind !== "seller" || persona.journeyScope !== "seller") return null;
  const personaId = persona.mockPersonaId ?? null;
  const shopId = shopIdForSellerPersona(personaId);
  return personaId && shopId ? { personaId, shopId } : null;
}

export function initialStateForSellerShop(personaId: string, shopId: string): SellerShopInitialState {
  const shopResult = getMockShopById(shopId);
  const staffResult = getMockSellerStaff(shopId);
  const shop = shopResult.scenario === "default" || shopResult.scenario === "success" ? shopResult.data : null;
  const staff = staffResult.scenario === "default" || staffResult.scenario === "success" ? staffResult.data : [];
  const updatedAt = new Date().toISOString();

  return {
    personaId,
    shopId,
    profile: shop
      ? {
          name: shop.name.en,
          slug: shop.slug,
          contactName: shop.contactName,
          email: shop.email,
          phone: shop.phone,
          address: shop.address,
          updatedAt,
        }
      : null,
    staff: staff.map((item) => ({
      id: item.id,
      shopId: item.shopId,
      personaId: item.personaId,
      displayName: item.displayName,
      roleKey: item.roleKey,
      status: item.status,
    })),
    status: shop && shop.status !== "pending" ? shop.status : null,
  };
}

export function SellerShopStoreProvider({ children }: { children: ReactNode }) {
  const { activePersona, hydrated: sessionHydrated } = usePrototypeSession();
  const sellerInfo = sellerInfoFor(activePersona);
  const personaId = sellerInfo?.personaId ?? null;
  const shopId = sellerInfo?.shopId ?? null;
  const [store] = useState<SellerShopStoreApi>(() => createSellerShopStore());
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
        store.getState().clearShop();
      }
      return;
    }

    if (previousPersonaId.current !== personaId) {
      previousPersonaId.current = personaId;
      const state = store.getState();
      if (state.personaId !== personaId || state.shopId !== shopId) {
        state.resetForPersona(initialStateForSellerShop(personaId, shopId as string));
      }
    }
  }, [personaId, sessionHydrated, shopId, store, storeHydrated]);

  const ready = storeHydrated && sessionHydrated;

  return (
    <SellerShopStoreContext.Provider value={{ store, ready }}>
      {children}
    </SellerShopStoreContext.Provider>
  );
}

export function useSellerShopStoreContext() {
  const value = useContext(SellerShopStoreContext);
  if (!value) {
    throw new Error("SellerShopStoreProvider is missing");
  }
  return value;
}

export function useSellerShopStore<T>(selector: (state: SellerShopStore) => T): T {
  return useStore(useSellerShopStoreContext().store, selector);
}
