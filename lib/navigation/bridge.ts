/**
 * Narrow browser bridge for published navigation presentation config.
 *
 * It knows nothing about the editor store or the persona session. Shells read a
 * stable empty snapshot on the server and on the first client render, then only
 * observe sanitized published overrides after this bridge is hydrated.
 */

import { navigationRegistry } from "./registry.ts";
import { sanitizeNavigationConfig } from "./schemas.ts";
import { NAVIGATION_STORAGE_KEY, NAVIGATION_STORAGE_VERSION } from "./store-types.ts";
import type { NavigationConfig } from "./types.ts";

export const EMPTY_PUBLISHED_NAVIGATION_CONFIG: NavigationConfig = Object.freeze({});

type ConfigListener = () => void;
const listeners = new Set<ConfigListener>();
let currentConfig: NavigationConfig = EMPTY_PUBLISHED_NAVIGATION_CONFIG;
let storageListenerAttached = false;

function sameConfig(a: NavigationConfig, b: NavigationConfig): boolean {
  const aKeys = Object.keys(a).sort();
  const bKeys = Object.keys(b).sort();
  if (aKeys.length !== bKeys.length) return false;
  return aKeys.every(
    (routeId) => JSON.stringify(a[routeId] ?? null) === JSON.stringify(b[routeId] ?? null),
  );
}

export function navigationConfigFromStorageValue(value: unknown): {
  config: NavigationConfig;
  invalid: boolean;
} {
  if (typeof value !== "string" || !value) {
    return { config: EMPTY_PUBLISHED_NAVIGATION_CONFIG, invalid: false };
  }
  try {
    const payload = JSON.parse(value) as {
      version?: unknown;
      state?: { version?: unknown; published?: unknown };
    };
    if (payload?.version !== NAVIGATION_STORAGE_VERSION) {
      return { config: EMPTY_PUBLISHED_NAVIGATION_CONFIG, invalid: true };
    }
    const state = payload.state;
    if (!state || state.version !== NAVIGATION_STORAGE_VERSION) {
      return { config: EMPTY_PUBLISHED_NAVIGATION_CONFIG, invalid: true };
    }
    return sanitizeNavigationConfig(state.published, navigationRegistry);
  } catch {
    return { config: EMPTY_PUBLISHED_NAVIGATION_CONFIG, invalid: true };
  }
}

export function publishNavigationConfig(input: unknown): void {
  const { config } = sanitizeNavigationConfig(input, navigationRegistry);
  const nextConfig = Object.keys(config).length ? config : EMPTY_PUBLISHED_NAVIGATION_CONFIG;
  if (sameConfig(currentConfig, nextConfig)) return;
  currentConfig = nextConfig;
  for (const listener of [...listeners]) listener();
}

export function getNavigationConfig(): NavigationConfig {
  return currentConfig;
}

export function getServerNavigationConfig(): NavigationConfig {
  return EMPTY_PUBLISHED_NAVIGATION_CONFIG;
}

function onStorage(event: StorageEvent): void {
  if (event.key !== NAVIGATION_STORAGE_KEY) return;
  publishNavigationConfig(navigationConfigFromStorageValue(event.newValue).config);
}

export function subscribeNavigationConfig(listener: ConfigListener): () => void {
  listeners.add(listener);
  if (typeof window !== "undefined" && !storageListenerAttached) {
    window.addEventListener("storage", onStorage);
    storageListenerAttached = true;
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== "undefined" && storageListenerAttached) {
      window.removeEventListener("storage", onStorage);
      storageListenerAttached = false;
    }
  };
}

/** Re-read published config after mount; never called during server render. */
export function hydrateNavigationConfigFromStorage(): void {
  if (typeof window === "undefined") return;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(NAVIGATION_STORAGE_KEY);
  } catch {
    raw = null;
  }
  publishNavigationConfig(navigationConfigFromStorageValue(raw).config);
}
