/**
 * Browser-only bridge for the platform prototype theme.
 *
 * This module deliberately knows nothing about the content store instance,
 * persona session, rich-text sanitizer or DOMPurify. It only normalizes the
 * whitelisted token map and lets one narrow client scope observe theme changes
 * published by the admin store and by other browser tabs.
 */

import { CANONICAL_CAREU_THEME_TOKENS } from "../../mock/platform-admin/content/canonical-theme.ts";
import {
  THEME_TOKEN_NAMES,
  type ThemeTokenName,
  type ThemeTokenOverrides,
} from "../../mock/platform-admin/content/types.ts";
import { CONTENT_STORAGE_KEY } from "./content-types.ts";
import {
  PROTOTYPE_THEME_INIT_ATTRIBUTE,
  THEME_VALUE_FALLBACK_PATTERN,
  THEME_VALUE_UNSAFE_PATTERN,
  isValidThemeTokenValueWithPatterns,
} from "./prototype-theme-shared.ts";

/** Stable server/client snapshot. No localStorage is read on the server. */
export const EMPTY_PROTOTYPE_THEME_OVERRIDES: ThemeTokenOverrides = Object.freeze({}) as ThemeTokenOverrides;

export function isValidThemeTokenName(name: string): name is ThemeTokenName {
  return (THEME_TOKEN_NAMES as readonly string[]).includes(name);
}

export function isValidThemeTokenValue(name: string, value: string): boolean {
  const cssSupports =
    typeof CSS !== "undefined" && typeof CSS.supports === "function"
      ? (property: string, candidate: string) => CSS.supports(property, candidate)
      : undefined;
  return isValidThemeTokenValueWithPatterns(name, value, {
    unsafe: THEME_VALUE_UNSAFE_PATTERN,
    fallback: THEME_VALUE_FALLBACK_PATTERN,
    cssSupports,
  });
}

/** Drop unknown tokens and unsafe values without mutating the source object. */
export function normalizeThemeOverrides(input: unknown): ThemeTokenOverrides {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return EMPTY_PROTOTYPE_THEME_OVERRIDES;
  }
  const normalized: ThemeTokenOverrides = {};
  for (const [name, value] of Object.entries(input)) {
    if (
      isValidThemeTokenName(name) &&
      typeof value === "string" &&
      isValidThemeTokenValue(name, value)
    ) {
      normalized[name] = value;
    }
  }
  return Object.keys(normalized).length ? normalized : EMPTY_PROTOTYPE_THEME_OVERRIDES;
}

/** React-safe custom property map for scoped, whitelisted preview styling. */
export function themePreviewStyle(overrides: ThemeTokenOverrides): Record<string, string> {
  const style: Record<string, string> = {};
  for (const [name, value] of Object.entries(normalizeThemeOverrides(overrides))) {
    style[name] = value as string;
  }
  return style;
}

/**
 * Platform-scope style omits canonical light values so `.dark` from the
 * centralized token contract still controls uncustomized surfaces.
 */
export function platformThemeCssVars(overrides: unknown): Record<string, string> {
  const style: Record<string, string> = {};
  for (const [name, value] of Object.entries(normalizeThemeOverrides(overrides))) {
    if (value === CANONICAL_CAREU_THEME_TOKENS[name as ThemeTokenName]) continue;
    style[name] = value as string;
  }
  return style;
}

/**
 * Mirror the scoped theme onto the root so the pre-paint values keep applying
 * after hydration and stale custom values are removed on reset. Canonical
 * tokens are removed so `.dark` stays authoritative for uncustomized tokens.
 */
export function applyPrototypeThemeToDocument(overrides: unknown): void {
  if (typeof document === "undefined" || !document.documentElement) return;
  const style = platformThemeCssVars(overrides);
  const root = document.documentElement;
  for (const name of THEME_TOKEN_NAMES) {
    const value = style[name];
    if (value === undefined) root.style.removeProperty(name);
    else root.style.setProperty(name, value);
  }
}

/** Called after hydration so intentional theme changes keep normal transitions. */
export function completePrototypeThemeInitialization(): void {
  if (typeof document === "undefined" || !document.documentElement) return;
  document.documentElement.removeAttribute(PROTOTYPE_THEME_INIT_ATTRIBUTE);
}

function themeOverridesFromPayload(payload: unknown): ThemeTokenOverrides {
  if (!payload || typeof payload !== "object") return EMPTY_PROTOTYPE_THEME_OVERRIDES;
  const state = (payload as { state?: unknown }).state;
  if (!state || typeof state !== "object") return EMPTY_PROTOTYPE_THEME_OVERRIDES;
  const themeSetting = (state as { themeSetting?: unknown }).themeSetting;
  if (!themeSetting || typeof themeSetting !== "object") return EMPTY_PROTOTYPE_THEME_OVERRIDES;
  return normalizeThemeOverrides((themeSetting as { overrides?: unknown }).overrides);
}

export function themeOverridesFromPersistedValue(value: unknown): ThemeTokenOverrides {
  if (typeof value !== "string" || !value) return EMPTY_PROTOTYPE_THEME_OVERRIDES;
  try {
    return themeOverridesFromPayload(JSON.parse(value));
  } catch {
    return EMPTY_PROTOTYPE_THEME_OVERRIDES;
  }
}

type ThemeListener = () => void;
const listeners = new Set<ThemeListener>();
let currentOverrides: ThemeTokenOverrides = EMPTY_PROTOTYPE_THEME_OVERRIDES;
let storageListenerAttached = false;

function sameOverrides(a: ThemeTokenOverrides, b: ThemeTokenOverrides): boolean {
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  return aKeys.every((key) => b[key as ThemeTokenName] === a[key as ThemeTokenName]);
}

function onStorage(event: StorageEvent): void {
  if (event.key !== CONTENT_STORAGE_KEY) return;
  publishPrototypeThemeOverrides(themeOverridesFromPersistedValue(event.newValue));
}

export function subscribePrototypeThemeOverrides(listener: ThemeListener): () => void {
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

export function getPrototypeThemeOverrides(): ThemeTokenOverrides {
  return currentOverrides;
}

export function getServerPrototypeThemeOverrides(): ThemeTokenOverrides {
  return EMPTY_PROTOTYPE_THEME_OVERRIDES;
}

export function publishPrototypeThemeOverrides(overrides: unknown): void {
  const normalized = normalizeThemeOverrides(overrides);
  const unchanged = sameOverrides(currentOverrides, normalized);
  currentOverrides = normalized;
  /* Re-apply even when unchanged: the generated bootstrap may have written
     root values before this module first observed the persisted theme. */
  applyPrototypeThemeToDocument(normalized);
  if (unchanged) return;
  for (const listener of [...listeners]) listener();
}

/** Re-read the persisted theme after mount; never called during server render. */
export function hydratePrototypeThemeOverrides(): void {
  if (typeof window === "undefined") return;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(CONTENT_STORAGE_KEY);
  } catch {
    raw = null;
  }
  publishPrototypeThemeOverrides(themeOverridesFromPersistedValue(raw));
}
