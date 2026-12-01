/** Pure adapters from existing journey breadcrumbs to the shared contract. */

import { navigationAncestorRouteIds } from "./active-state.ts";
import { navigationMatchTemplates, navigationRegistry } from "./registry.ts";
import type { Locale } from "../i18n/routing.ts";
import type { LocalizedText } from "../mock/types.ts";
import type {
  NavigationLabelDescriptor,
  ResolvedNavItem,
  ResolvedNavigation,
} from "./types.ts";

export type BreadcrumbItem = {
  labelDescriptor: NavigationLabelDescriptor;
  href?: string;
  routeId?: string;
};

export function localizedLabelDescriptor(
  label: LocalizedText,
): NavigationLabelDescriptor {
  return { kind: "literal", en: label.en, bn: label.bn };
}

export function homeBreadcrumbDescriptor(): NavigationLabelDescriptor {
  return { kind: "message", key: "Navigation.breadcrumbs.home" };
}

/**
 * Maps the existing localized crumb arrays. The root crumb uses the shared
 * translated home label, and the final crumb is always current/unlinked.
 */
export function localizedBreadcrumbItems(
  crumbs: readonly { label: LocalizedText; href?: string; routeId?: string }[],
  locale: Locale,
): BreadcrumbItem[] {
  const items = crumbs.map((crumb) => ({
    labelDescriptor: localizedLabelDescriptor(crumb.label),
    href: crumb.href,
    routeId: crumb.routeId,
  }));

  if (items[0]) {
    const href = items[0].href;
    if (href === "/" || href === `/${locale}`) {
      items[0] = {
        ...items[0],
        labelDescriptor: homeBreadcrumbDescriptor(),
      };
    }
  }

  if (items.length > 0) {
    const last = items.length - 1;
    items[last] = { ...items[last], href: undefined };
  }

  return items;
}

/**
 * Workspace trails come from the same registry and resolver as the sidebar.
 * A template match uses its visible parent as the final, unlinked crumb.
 */
export function workspaceBreadcrumbItems(
  navigation: ResolvedNavigation,
): BreadcrumbItem[] {
  const activeRouteId = navigation.activeRouteId;
  if (!activeRouteId) return [];

  const itemsByRoute = new Map(
    navigation.items.map((item) => [item.routeId, item] as const),
  );
  const activeItem = itemsByRoute.get(activeRouteId);
  const ancestors = [...navigationAncestorRouteIds(
    activeRouteId,
    navigationRegistry,
    navigationMatchTemplates,
  )]
    .reverse()
    .map((routeId) => itemsByRoute.get(routeId))
    .filter((item): item is ResolvedNavItem => item !== undefined);

  const trailItems = activeItem ? [...ancestors, activeItem] : ancestors;
  if (trailItems.length === 0) return [];

  return [
    { labelDescriptor: homeBreadcrumbDescriptor(), href: "/" },
    ...trailItems.map((item, index) => ({
      labelDescriptor: item.labelDescriptor,
      href: index === trailItems.length - 1 ? undefined : item.href,
      routeId: item.routeId,
    })),
  ];
}
