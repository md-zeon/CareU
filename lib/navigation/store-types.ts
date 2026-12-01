/** Browser-only presentation config contracts for the navigation prototype. */

import type {
  NavigationConfig,
  NavigationGroupId,
  NavigationIconName,
  PresentationOverride,
} from "./types.ts";

export const NAVIGATION_STORAGE_KEY = "careu.prototype.navigation-v1";
export const NAVIGATION_STORAGE_VERSION = 1;
export const NAVIGATION_ACTIVITY_LIMIT = 20;

export const NAVIGATION_REASON_CODES = [
  "label_update",
  "order_update",
  "group_update",
  "visibility_update",
  "icon_update",
  "bulk_publish",
  "reset_defaults",
] as const;
export type NavigationReasonCode = (typeof NAVIGATION_REASON_CODES)[number];

export const NAVIGATION_ACTIONS = [
  "edit_navigation_draft",
  "publish_navigation_draft",
  "reset_navigation_config",
] as const;
export type NavigationActionId = (typeof NAVIGATION_ACTIONS)[number];

export type NavigationEvent = {
  id: string;
  actorPersonaId: string;
  action: "publish" | "reset";
  routeId: string | null;
  reason: string;
  reasonCode: NavigationReasonCode;
  at: string;
};

export type NavigationNotice = {
  kind: "storage" | "invalid";
  messageKey: string;
};

export type NavigationErrorCode =
  | "invalid"
  | "forbidden"
  | "not_found"
  | "locked"
  | "storage_error";

export type NavigationError = {
  code: NavigationErrorCode;
  messageKey: string;
  fieldErrors?: Record<string, string[]>;
};

export type NavigationFailure = { ok: false; error: NavigationError };
export type NavigationResult<T> = { ok: true; data: T } | NavigationFailure;

export type NavigationPersistedState = {
  version: number;
  published: NavigationConfig;
  activity: NavigationEvent[];
};

export type NavigationState = NavigationPersistedState & {
  draft: NavigationConfig;
  personaId: string | null;
  notice: NavigationNotice | null;
};

export type PublishNavigationInput = {
  draft: NavigationConfig;
  reason: string;
  reasonCode: NavigationReasonCode;
};

export type ResetNavigationInput = {
  reason: string;
  reasonCode: NavigationReasonCode;
};

export type DraftOverrideInput = {
  routeId: string;
  override: PresentationOverride | null;
};

export type NavigationFieldOption<T extends string> = {
  value: T;
  labelKey: string;
};

export const NAVIGATION_GROUP_OPTIONS: readonly NavigationFieldOption<NavigationGroupId>[] = [
  { value: "announcement", labelKey: "Navigation.groups.announcement" },
  { value: "primary", labelKey: "Navigation.groups.primary" },
  { value: "categories", labelKey: "Navigation.groups.categories" },
  { value: "account", labelKey: "Navigation.groups.account" },
  { value: "footerShop", labelKey: "Navigation.groups.footerShop" },
  { value: "footerHelp", labelKey: "Navigation.groups.footerHelp" },
  { value: "footerSell", labelKey: "Navigation.groups.footerSell" },
  { value: "footerPolicies", labelKey: "Navigation.groups.footerPolicies" },
  { value: "paletteCatalogue", labelKey: "Navigation.groups.paletteCatalogue" },
  { value: "paletteJourneys", labelKey: "Navigation.groups.paletteJourneys" },
  { value: "overview", labelKey: "Navigation.groups.overview" },
  { value: "selling", labelKey: "Navigation.groups.selling" },
  { value: "operations", labelKey: "Navigation.groups.operations" },
  { value: "governance", labelKey: "Navigation.groups.governance" },
];

export const NAVIGATION_ICON_OPTIONS: readonly NavigationFieldOption<NavigationIconName>[] = [
  { value: "layout", labelKey: "Navigation.editor.icons.layout" },
  { value: "store", labelKey: "Navigation.editor.icons.store" },
  { value: "package", labelKey: "Navigation.editor.icons.package" },
  { value: "truck", labelKey: "Navigation.editor.icons.truck" },
  { value: "shield", labelKey: "Navigation.editor.icons.shield" },
  { value: "settings", labelKey: "Navigation.editor.icons.settings" },
  { value: "search", labelKey: "Navigation.editor.icons.search" },
  { value: "menu", labelKey: "Navigation.editor.icons.menu" },
  { value: "globe", labelKey: "Navigation.editor.icons.globe" },
  { value: "bell", labelKey: "Navigation.editor.icons.bell" },
  { value: "help", labelKey: "Navigation.editor.icons.help" },
  { value: "close", labelKey: "Navigation.editor.icons.close" },
  { value: "chevronDown", labelKey: "Navigation.editor.icons.chevronDown" },
];
