/** Pure local search used by the global command palette. No React or DOM state. */

import type { Locale } from "../i18n/routing.ts";
import { withLocale } from "../i18n/url.ts";
import type { SearchSuggestion } from "../mock/browse/types.ts";
import type { PrototypeJourneyShortcut } from "../prototype/types.ts";
import { navigationRegistry } from "./registry.ts";
import { resolveNavigation } from "./resolver.ts";
import {
  NAVIGATION_AREAS,
  type NavigationConfig,
  type NavigationLabelDescriptor,
  type NavigationRegistryEntry,
  type ResolvedNavItem,
} from "./types.ts";

export const PALETTE_GROUP_LIMIT = 8;

export type PaletteGroupId = "paletteCatalogue" | "paletteJourneys";

export type PalettePersona = {
  id: string;
  mockPersonaId?: string | null;
  platformRole?: string | null;
  journeyScope: "guest" | "customer" | "seller" | "platform";
};

export type PaletteResult = {
  id: string;
  groupId: PaletteGroupId;
  routeId: string | null;
  href: string;
  labelDescriptor: NavigationLabelDescriptor;
  secondaryLabel?: string;
};

export type PaletteResultGroup = {
  id: PaletteGroupId;
  labelDescriptor: NavigationLabelDescriptor;
  items: readonly PaletteResult[];
};

export type PaletteResultsState = {
  groups: readonly PaletteResultGroup[];
  items: readonly PaletteResult[];
  total: number;
  failed: boolean;
};

export type PaletteSearchSource = (
  query: string,
  limit?: number,
  minimumLength?: number,
) => readonly SearchSuggestion[];

export type BuildPaletteResultsInput = {
  query: string;
  locale: Locale;
  persona: PalettePersona;
  config?: NavigationConfig;
  registry?: readonly NavigationRegistryEntry[];
  shortcuts?: readonly PrototypeJourneyShortcut[];
  search?: PaletteSearchSource;
  resolveLabelText?: (descriptor: NavigationLabelDescriptor) => string;
  pathname?: string;
};

export const PALETTE_GROUP_LABELS: Record<PaletteGroupId, NavigationLabelDescriptor> = {
  paletteCatalogue: { kind: "message", key: "Navigation.groups.paletteCatalogue" },
  paletteJourneys: { kind: "message", key: "Navigation.groups.paletteJourneys" },
};

function localizedText(text: { en: string; bn: string }, locale: Locale): string {
  return locale === "bn" ? text.bn : text.en;
}

function descriptorTexts(
  descriptor: NavigationLabelDescriptor,
  locale: Locale,
  resolveLabelText?: (descriptor: NavigationLabelDescriptor) => string,
): readonly string[] {
  if (descriptor.kind === "literal") {
    return [localizedText(descriptor, locale), descriptor.en, descriptor.bn];
  }
  const resolved = resolveLabelText?.(descriptor);
  return resolved ? [resolved, descriptor.key] : [descriptor.key];
}

function pathOnly(href: string): string {
  const path = href.split(/[?#]/, 1)[0] ?? "/";
  if (path.length > 1 && path.endsWith("/")) return path.slice(0, -1);
  return path || "/";
}

function shortcutAllowedForPersona(
  shortcut: PrototypeJourneyShortcut,
  persona: PalettePersona,
): boolean {
  if (shortcut.status !== "available") return false;
  if (shortcut.requiresSignIn && persona.id === "guest") return false;

  switch (shortcut.area) {
    case "customer":
      return persona.journeyScope === "customer" || persona.journeyScope === "guest";
    case "seller":
      return persona.journeyScope === "seller";
    case "platform":
      return persona.journeyScope === "platform";
    case "general":
      return true;
  }
}

function rankText(
  collator: Intl.Collator,
  locale: Locale,
  query: string,
  texts: readonly string[],
): number {
  const loweredQuery = query.toLocaleLowerCase(locale);
  let best = Number.POSITIVE_INFINITY;
  for (const text of texts) {
    const lowered = text.toLocaleLowerCase(locale);
    if (collator.compare(text, query) === 0) best = Math.min(best, 0);
    if (lowered.startsWith(loweredQuery)) best = Math.min(best, 1);
    if (lowered.includes(loweredQuery)) best = Math.min(best, 2);
  }
  return best;
}

function ranked<T>(
  items: readonly T[],
  rank: (item: T) => number,
): readonly T[] {
  return items
    .map((item, index) => ({ item, index, score: rank(item) }))
    .filter((entry) => Number.isFinite(entry.score))
    .sort((a, b) => a.score - b.score || a.index - b.index)
    .map((entry) => entry.item);
}

function catalogueResult(
  suggestion: SearchSuggestion,
  locale: Locale,
): PaletteResult {
  const secondary = suggestion.secondaryLabel
    ? localizedText(suggestion.secondaryLabel, locale)
    : undefined;
  return {
    id: `catalogue-${suggestion.kind}-${suggestion.id}`,
    groupId: "paletteCatalogue",
    routeId: null,
    href: suggestion.href,
    labelDescriptor: {
      kind: "literal",
      en: suggestion.label.en,
      bn: suggestion.label.bn,
    },
    ...(secondary ? { secondaryLabel: secondary } : {}),
  };
}

function journeyResult(item: ResolvedNavItem): PaletteResult {
  return {
    id: `journey-${item.routeId}`,
    groupId: "paletteJourneys",
    routeId: item.routeId,
    href: item.href,
    labelDescriptor: item.labelDescriptor,
  };
}

/** Combines local catalogue results with registry gated journey shortcuts. */
export function buildPaletteResults(input: BuildPaletteResultsInput): PaletteResultsState {
  const {
    query,
    locale,
    persona,
    config,
    registry = navigationRegistry,
    shortcuts = [],
    search,
    resolveLabelText,
    pathname = "/",
  } = input;

  const normalizedQuery = query.trim();
  const collator = new Intl.Collator(locale, { sensitivity: "base" });

  let suggestions: readonly SearchSuggestion[] = [];
  let failed = false;
  if (normalizedQuery.length > 0) {
    try {
      suggestions = search?.(normalizedQuery, PALETTE_GROUP_LIMIT, 1) ?? [];
    } catch {
      failed = true;
      suggestions = [];
    }
    if (!search) failed = true;
  }

  const allowedPaths = new Set(
    shortcuts
      .filter((shortcut) => shortcutAllowedForPersona(shortcut, persona))
      .map((shortcut) => pathOnly(shortcut.href)),
  );

  const resolved = NAVIGATION_AREAS.flatMap((area) =>
    resolveNavigation(registry, config ?? {}, persona, area, pathname, locale).items,
  );
  const seenPaths = new Set<string>();
  const journeyCandidates = resolved.filter((item) => {
    const path = pathOnly(item.href);
    if (!allowedPaths.has(path) || seenPaths.has(path)) return false;
    seenPaths.add(path);
    return true;
  });

  const journeyResults = ranked(journeyCandidates, (item) =>
    normalizedQuery.length === 0
      ? 0
      : rankText(
          collator,
          locale,
          normalizedQuery,
          descriptorTexts(item.labelDescriptor, locale, resolveLabelText),
        ),
  )
    .slice(0, PALETTE_GROUP_LIMIT)
    .map(journeyResult);

  const catalogueResults = ranked(suggestions, (suggestion) =>
    rankText(
      collator,
      locale,
      normalizedQuery,
      descriptorTexts(
        { kind: "literal", en: suggestion.label.en, bn: suggestion.label.bn },
        locale,
      ),
    ),
  )
    .slice(0, PALETTE_GROUP_LIMIT)
    .map((suggestion) => catalogueResult(suggestion, locale));

  const groups: PaletteResultGroup[] = [];
  if (catalogueResults.length > 0) {
    groups.push({
      id: "paletteCatalogue",
      labelDescriptor: PALETTE_GROUP_LABELS.paletteCatalogue,
      items: catalogueResults,
    });
  }
  if (journeyResults.length > 0) {
    groups.push({
      id: "paletteJourneys",
      labelDescriptor: PALETTE_GROUP_LABELS.paletteJourneys,
      items: journeyResults,
    });
  }

  const items = [...catalogueResults, ...journeyResults];
  return { groups, items, total: items.length, failed };
}

/** The shared full search target used by the header and the palette states. */
export function buildPaletteSearchHref(locale: Locale, query: string): string {
  return withLocale(locale, `/search?q=${encodeURIComponent(query.trim())}`);
}
