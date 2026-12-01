"use client";

/**
 * Locale-level bridge for published navigation presentation config. The first
 * render always sees the empty registry baseline; sanitized browser overrides
 * become visible only after hydration.
 */

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import {
  EMPTY_PUBLISHED_NAVIGATION_CONFIG,
  getNavigationConfig,
  getServerNavigationConfig,
  hydrateNavigationConfigFromStorage,
  subscribeNavigationConfig,
} from "@/lib/navigation/bridge";
import type { NavigationConfig } from "@/lib/navigation/types";

const NavigationConfigContext = createContext<NavigationConfig>(EMPTY_PUBLISHED_NAVIGATION_CONFIG);

export function NavigationConfigScope({ children }: { children: ReactNode }) {
  const config = useSyncExternalStore(
    subscribeNavigationConfig,
    getNavigationConfig,
    getServerNavigationConfig,
  );

  useEffect(() => {
    hydrateNavigationConfigFromStorage();
  }, []);

  return <NavigationConfigContext.Provider value={config}>{children}</NavigationConfigContext.Provider>;
}

export function usePublishedNavigationConfig(): NavigationConfig {
  return useContext(NavigationConfigContext);
}
