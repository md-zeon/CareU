import type { Locale } from "../i18n/routing.ts";
import type { NavigationMatchTemplate, NavigationMatchMode, NavigationRegistryEntry } from "./types.ts";

type MatchTarget = Pick<NavigationMatchTemplate, "routeId" | "href" | "match" | "parentRouteId"> & {
  defaultOrder: number;
  isTemplate: boolean;
};

export function normalizePathname(pathname: string, locale: Locale): string {
  const withoutSearchOrHash = pathname.split(/[?#]/, 1)[0] || "/";
  const withLeadingSlash = withoutSearchOrHash.startsWith("/")
    ? withoutSearchOrHash
    : `/${withoutSearchOrHash}`;
  const segments = withLeadingSlash.split("/").filter(Boolean);
  if (segments[0] === locale || segments[0] === "en" || segments[0] === "bn") {
    segments.shift();
  }
  if (segments.length === 0) return "/";
  return `/${segments.join("/")}`.replace(/\/+$/, "");
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Turns a registry href or template into a segment aware matcher. */
export function navigationPathPattern(href: string, match: NavigationMatchMode): RegExp {
  const normalized = normalizePathname(href, "en");
  const pattern = normalized
    .split("/")
    .filter(Boolean)
    .map((segment) => {
      if (/^\{[^}]+\}$/.test(segment)) return "[^/]+";
      return escapeRegExp(segment);
    })
    .join("/");
  const suffix = match === "exact" ? "$" : "(?:/|$)";
  return new RegExp(`^/${pattern}${suffix}`);
}

export function matchesNavigationPath(
  href: string,
  match: NavigationMatchMode,
  pathname: string,
  locale: Locale,
): boolean {
  return navigationPathPattern(href, match).test(normalizePathname(pathname, locale));
}

type ActiveMatch = {
  routeId: string;
  score: number;
  defaultOrder: number;
  isTemplate: boolean;
};

/** Longest literal prefix wins; exact matches outrank prefix matches at equal length. */
export function findActiveRoute(
  entries: readonly NavigationRegistryEntry[],
  templates: readonly NavigationMatchTemplate[],
  pathname: string,
  locale: Locale,
): string | null {
  const normalized = normalizePathname(pathname, locale);
  const targets: MatchTarget[] = [
    ...entries.map((entry) => ({
      routeId: entry.routeId,
      href: entry.href,
      match: entry.match,
      parentRouteId: entry.parentRouteId ?? "",
      defaultOrder: entry.defaultOrder,
      isTemplate: false,
    })),
    ...templates.map((template) => ({
      ...template,
      defaultOrder: 0,
      isTemplate: true,
    })),
  ];

  const matches: ActiveMatch[] = [];
  for (const target of targets) {
    if (!matchesNavigationPath(target.href, target.match, normalized, locale)) continue;
    const literalSegments = normalizePathname(target.href, "en")
      .split("/")
      .filter(Boolean)
      .filter((segment) => !/^\{[^}]+\}$/.test(segment));
    const score = literalSegments.length * 10 + (target.match === "exact" ? 1 : 0);
    matches.push({
      routeId: target.routeId,
      score,
      defaultOrder: target.defaultOrder,
      isTemplate: target.isTemplate,
    });
  }

  if (matches.length === 0) return null;
  matches.sort(
    (a, b) =>
      b.score - a.score ||
      Number(a.isTemplate) - Number(b.isTemplate) ||
      a.defaultOrder - b.defaultOrder ||
      a.routeId.localeCompare(b.routeId),
  );
  return matches[0]?.routeId ?? null;
}

/** Returns every ancestor of a route, including a matched template's parent. */
export function navigationAncestorRouteIds(
  routeId: string | null,
  entries: readonly NavigationRegistryEntry[],
  templates: readonly NavigationMatchTemplate[],
): readonly string[] {
  if (!routeId) return [];
  const parents = new Map<string, string>();
  for (const entry of entries) {
    if (entry.parentRouteId) parents.set(entry.routeId, entry.parentRouteId);
  }
  for (const template of templates) {
    parents.set(template.routeId, template.parentRouteId);
  }

  const ancestors: string[] = [];
  let current = parents.get(routeId);
  const seen = new Set<string>([routeId]);
  while (current && !seen.has(current) && ancestors.length < 10) {
    ancestors.push(current);
    seen.add(current);
    current = parents.get(current);
  }
  return ancestors;
}
