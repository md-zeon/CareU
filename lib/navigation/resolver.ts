import type { Locale } from "../i18n/routing.ts";
import {
  findActiveRoute,
  navigationAncestorRouteIds,
} from "./active-state.ts";
import { navigationGroupsForArea } from "./groups.ts";
import { navigationMatchTemplates } from "./registry.ts";
import { sanitizeNavigationOverride } from "./schemas.ts";
import type {
  NavigationArea,
  NavigationConfig,
  NavigationLabelDescriptor,
  NavigationMatchTemplate,
  NavigationPersonaRef,
  NavigationRegistryEntry,
  NavigationSurface,
  ResolvedNavGroup,
  ResolvedNavItem,
  ResolvedNavigation,
} from "./types.ts";

export const EMPTY_NAVIGATION_CONFIG: NavigationConfig = Object.freeze({});

function personaScopeValues(persona: NavigationPersonaRef): readonly string[] {
  if (!persona) return [];
  if (typeof persona === "string") return [persona];
  return [persona.id, persona.mockPersonaId, persona.platformRole].filter(
    (value): value is string => typeof value === "string" && value.length > 0,
  );
}

function personaCanSee(entry: NavigationRegistryEntry, scopes: readonly string[]): boolean {
  if (entry.allowedScopes.length === 0) return true;
  return entry.allowedScopes.some((scope) => scopes.includes(scope));
}

function surfacesIntersect(
  entrySurfaces: readonly NavigationSurface[],
  requested: readonly NavigationSurface[] | undefined,
): boolean {
  if (!requested || requested.length === 0) return true;
  return entrySurfaces.some((surface) => requested.includes(surface));
}

function messageLabel(key: string): NavigationLabelDescriptor {
  return { kind: "message", key };
}

/**
 * The single merge point for registry defaults, published presentation config,
 * persona gates, surface filters and active-state flags. Pure and deterministic.
 */
export function resolveNavigation(
  registry: readonly NavigationRegistryEntry[],
  config: NavigationConfig,
  persona: NavigationPersonaRef,
  area: NavigationArea,
  pathname: string,
  locale: Locale,
  surfaces?: readonly NavigationSurface[],
  templates: readonly NavigationMatchTemplate[] = navigationMatchTemplates,
): ResolvedNavigation {
  const areaEntries = registry.filter((entry) => entry.area === area);
  const areaTemplates = templates.filter((template) => template.area === area);
  const scopes = personaScopeValues(persona);

  const visible: Array<{
    entry: NavigationRegistryEntry;
    override: ReturnType<typeof sanitizeNavigationOverride>;
  }> = [];
  for (const entry of areaEntries) {
    if (!personaCanSee(entry, scopes)) continue;
    if (!surfacesIntersect(entry.surfaces, surfaces)) continue;

    const override = sanitizeNavigationOverride(config[entry.routeId], entry);
    const lockedEnabled = entry.lockedPresentationFields.includes("enabled");
    const enabled = lockedEnabled || override?.enabled === undefined ? entry.defaultEnabled : override.enabled;
    if (!enabled) continue;

    visible.push({ entry, override });
  }

  const visibleEntries = visible.map(({ entry }) => entry);
  const activeRouteId = findActiveRoute(visibleEntries, areaTemplates, pathname, locale);
  const ancestors = navigationAncestorRouteIds(activeRouteId, visibleEntries, areaTemplates);

  const items: ResolvedNavItem[] = [];
  for (const { entry, override } of visible) {
    const groupDefinition = navigationGroupsForArea(area).find(
      (group) => group.id === (override?.group ?? entry.defaultGroup),
    );
    const group = groupDefinition?.id ?? entry.defaultGroup;
    const groupLabel = messageLabel(groupDefinition?.labelKey ?? `Navigation.groups.${group}`);
    const labelDescriptor = override?.label ?? messageLabel(entry.defaultLabelKey);
    const active = entry.routeId === activeRouteId;

    items.push({
      routeId: entry.routeId,
      href: entry.href,
      labelDescriptor,
      fallbackLabelKey: entry.defaultLabelKey,
      group,
      groupLabel,
      order: override?.order ?? entry.defaultOrder,
      icon: override?.icon ?? entry.approvedIcon,
      active,
      parentActive: !active && ancestors.includes(entry.routeId),
      area,
      surfaces: entry.surfaces,
    });
  }

  items.sort((a, b) => a.order - b.order || a.routeId.localeCompare(b.routeId));

  const groups: ResolvedNavGroup[] = navigationGroupsForArea(area)
    .map((definition) => ({
      id: definition.id,
      labelDescriptor: messageLabel(definition.labelKey),
      order: definition.order,
      items: items.filter((item) => item.group === definition.id),
    }))
    .filter((group) => group.items.length > 0);

  return { groups, items, activeRouteId };
}
