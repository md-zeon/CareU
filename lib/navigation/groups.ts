import type { NavigationArea, NavigationGroupDefinition, NavigationGroupId } from "./types.ts";

const definitions: readonly NavigationGroupDefinition[] = [
  { id: "announcement", area: "storefront", labelKey: "Navigation.groups.announcement", order: 0 },
  { id: "primary", area: "storefront", labelKey: "Navigation.groups.primary", order: 10 },
  { id: "categories", area: "storefront", labelKey: "Navigation.groups.categories", order: 20 },
  { id: "account", area: "storefront", labelKey: "Navigation.groups.account", order: 30 },
  { id: "footerShop", area: "storefront", labelKey: "Navigation.groups.footerShop", order: 40 },
  { id: "footerHelp", area: "storefront", labelKey: "Navigation.groups.footerHelp", order: 50 },
  { id: "footerSell", area: "storefront", labelKey: "Navigation.groups.footerSell", order: 60 },
  { id: "footerPolicies", area: "storefront", labelKey: "Navigation.groups.footerPolicies", order: 70 },
  { id: "paletteCatalogue", area: "storefront", labelKey: "Navigation.groups.paletteCatalogue", order: 80 },
  { id: "paletteJourneys", area: "storefront", labelKey: "Navigation.groups.paletteJourneys", order: 90 },
  { id: "primary", area: "seller", labelKey: "Navigation.groups.primary", order: 0 },
  { id: "selling", area: "seller", labelKey: "Navigation.groups.selling", order: 10 },
  { id: "operations", area: "seller", labelKey: "Navigation.groups.operations", order: 20 },
  { id: "account", area: "seller", labelKey: "Navigation.groups.account", order: 30 },
  { id: "overview", area: "admin", labelKey: "Navigation.groups.overview", order: 0 },
  { id: "operations", area: "admin", labelKey: "Navigation.groups.operations", order: 10 },
  { id: "governance", area: "admin", labelKey: "Navigation.groups.governance", order: 20 },
];

export function navigationGroupsForArea(area: NavigationArea): readonly NavigationGroupDefinition[] {
  return definitions
    .filter((group) => group.area === area)
    .slice()
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

export function navigationGroupDefinition(
  area: NavigationArea,
  groupId: NavigationGroupId,
): NavigationGroupDefinition | undefined {
  return definitions.find((group) => group.area === area && group.id === groupId);
}

export function isNavigationGroupInArea(
  area: NavigationArea,
  groupId: NavigationGroupId,
): boolean {
  return Boolean(navigationGroupDefinition(area, groupId));
}
