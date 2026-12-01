/** Shared navigation contracts for the three prototype shells. No server state. */

import type { Locale } from "../i18n/routing.ts";

export const NAVIGATION_AREAS = ["storefront", "seller", "admin"] as const;
export type NavigationArea = (typeof NAVIGATION_AREAS)[number];

export const NAVIGATION_SURFACES = [
  "announcement",
  "header",
  "megaMenu",
  "mobileDrawer",
  "footer",
  "account",
  "palette",
  "sidebar",
] as const;
export type NavigationSurface = (typeof NAVIGATION_SURFACES)[number];

export const NAVIGATION_ICON_NAMES = [
  "layout",
  "store",
  "package",
  "truck",
  "shield",
  "settings",
  "search",
  "menu",
  "globe",
  "bell",
  "help",
  "close",
  "chevronDown",
] as const;
export type NavigationIconName = (typeof NAVIGATION_ICON_NAMES)[number];

export const NAVIGATION_GROUP_IDS = [
  "announcement",
  "primary",
  "categories",
  "account",
  "footerShop",
  "footerHelp",
  "footerSell",
  "footerPolicies",
  "paletteCatalogue",
  "paletteJourneys",
  "overview",
  "selling",
  "operations",
  "governance",
] as const;
export type NavigationGroupId = (typeof NAVIGATION_GROUP_IDS)[number];

export const NAVIGATION_MATCH_MODES = ["exact", "prefix"] as const;
export type NavigationMatchMode = (typeof NAVIGATION_MATCH_MODES)[number];

export const NAVIGATION_PRESENTATION_FIELDS = [
  "label",
  "order",
  "group",
  "enabled",
  "icon",
  "href",
] as const;
export type NavigationPresentationField = (typeof NAVIGATION_PRESENTATION_FIELDS)[number];

export type NavigationMessageLabel = {
  kind: "message";
  key: string;
};

export type NavigationLiteralLabel = {
  kind: "literal";
  en: string;
  bn: string;
};

export type NavigationLabelDescriptor = NavigationMessageLabel | NavigationLiteralLabel;

export type NavigationRegistryEntry = {
  routeId: string;
  area: NavigationArea;
  href: string;
  defaultLabelKey: string;
  defaultGroup: NavigationGroupId;
  groupOrder: number;
  defaultOrder: number;
  defaultEnabled: boolean;
  approvedIcon: NavigationIconName;
  allowedScopes: readonly string[];
  match: NavigationMatchMode;
  parentRouteId?: string;
  surfaces: readonly NavigationSurface[];
  lockedPresentationFields: readonly NavigationPresentationField[];
};

export type PresentationOverride = {
  label?: NavigationLiteralLabel;
  order?: number;
  group?: NavigationGroupId;
  enabled?: boolean;
  icon?: NavigationIconName;
};

export type NavigationConfig = Readonly<Record<string, PresentationOverride>>;

export type NavigationPersonaRef =
  | string
  | null
  | undefined
  | {
      id: string;
      mockPersonaId?: string | null;
      platformRole?: string | null;
    };

export type ResolvedNavItem = {
  routeId: string;
  href: string;
  labelDescriptor: NavigationLabelDescriptor;
  fallbackLabelKey: string;
  group: NavigationGroupId;
  groupLabel: NavigationLabelDescriptor;
  order: number;
  icon: NavigationIconName;
  active: boolean;
  parentActive: boolean;
  area: NavigationArea;
  surfaces: readonly NavigationSurface[];
};

export type ResolvedNavGroup = {
  id: NavigationGroupId;
  labelDescriptor: NavigationLabelDescriptor;
  order: number;
  items: readonly ResolvedNavItem[];
};

export type ResolvedNavigation = {
  groups: readonly ResolvedNavGroup[];
  items: readonly ResolvedNavItem[];
  activeRouteId: string | null;
};

export type NavigationMatchTemplate = {
  routeId: string;
  area: NavigationArea;
  href: string;
  match: NavigationMatchMode;
  parentRouteId: string;
};

export type NavigationGroupDefinition = {
  id: NavigationGroupId;
  area: NavigationArea;
  labelKey: string;
  order: number;
};

export type NormalizedNavigationInput = {
  pathname: string;
  locale: Locale;
};
