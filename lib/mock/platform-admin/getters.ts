import {
  DEFAULT_SCENARIO,
  type LocalizedText,
  type MockScenario,
  type ScenarioResult,
  type ScenarioOptions,
  scenarioError,
  withScenario,
} from "@/lib/mock/types";
import { adminAreas, adminPersonaScopes } from "./areas";
import {
  adminAlerts,
  adminAreaLandings,
  adminBreakdowns,
  adminCharts,
  adminMetricCards,
  adminOverviewTables,
} from "./fixtures";
import type {
  AdminAccessibleArea,
  AdminArea,
  AdminAreaLanding,
  AdminBreakdown,
  AdminChart,
  AdminOverviewData,
  AdminOverviewTable,
  AdminPersonaScope,
  AdminPlatformRole,
} from "./types";

const VALID_SCENARIOS: MockScenario[] = ["default", "empty", "loading", "error", "success"];

/** Unknown query values fall back to the default scenario. */
export function parseAdminScenario(value: string | undefined | null): MockScenario {
  return VALID_SCENARIOS.includes(value as MockScenario) ? (value as MockScenario) : DEFAULT_SCENARIO;
}

/** Server route handlers receive repeated query keys as arrays. */
export function parseAdminScenarioParam(value: string | string[] | undefined | null): MockScenario {
  return parseAdminScenario(Array.isArray(value) ? value[0] : value);
}

export function getAdminPersonaScope(roleKey: string | undefined | null): AdminPersonaScope | null {
  if (!roleKey) return null;
  return adminPersonaScopes.find((scope) => scope.roleKey === roleKey) ?? null;
}

export function getAdminAreasForRole(roleKey: string | undefined | null): AdminAccessibleArea[] {
  const scope = getAdminPersonaScope(roleKey);
  const visibleAreaIds = new Set(scope?.visibleAreaIds ?? []);
  return adminAreas
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((area) => ({ ...area, visible: visibleAreaIds.has(area.id) }));
}

export function getVisibleAdminAreas(roleKey: string | undefined | null): AdminArea[] {
  return getAdminAreasForRole(roleKey).filter((area) => area.visible);
}

export function getAdminAreaBySlug(slug: string): AdminArea | null {
  return adminAreas.find((area) => area.slug === slug) ?? null;
}

export function getAdminAreaByHref(href: string): AdminArea | null {
  return adminAreas.find((area) => area.href === href) ?? null;
}

export function canAccessAdminArea(roleKey: string | undefined | null, slug: string): boolean {
  const area = getAdminAreaBySlug(slug);
  const scope = getAdminPersonaScope(roleKey);
  if (!area || !scope) return false;
  return scope.visibleAreaIds.includes(area.id);
}

/** The role map is prototype display state, not an authorization check. */
export function getAdminRolesForArea(slug: string): AdminPlatformRole[] {
  const area = getAdminAreaBySlug(slug);
  return area ? area.allowedPersonaRoles : [];
}

function emptyLanding(landing: AdminAreaLanding): AdminAreaLanding {
  return { ...landing, summaryCards: [], placeholderActions: [] };
}

function landingForRole(areaId: string, roleKey: string | undefined | null): AdminAreaLanding | null {
  if (areaId === "area-returns-support") {
    if (roleKey === "finance_settlements") {
      return adminAreaLandings.find((landing) => landing.id === "landing-returns-support-finance") ?? null;
    }
    return adminAreaLandings.find((landing) => landing.emphasis === "support") ?? null;
  }
  return adminAreaLandings.find((landing) => landing.areaId === areaId && landing.emphasis === "none") ?? null;
}

export function getAdminAreaLanding(
  slug: string,
  roleKey: string | undefined | null,
  options?: ScenarioOptions,
): ScenarioResult<AdminAreaLanding> | null {
  const area = getAdminAreaBySlug(slug);
  if (!area || area.slug === "overview") return null;
  const landing = landingForRole(area.id, roleKey);
  if (!landing) return null;
  return withScenario(landing, {
    ...options,
    emptyData: emptyLanding(landing),
    errorMessage: scenarioError(
      "This area could not be loaded in the prototype.",
      "এই এলাকা প্রোটোটাইপে লোড করা যায়নি।",
    ),
  });
}

function filterForRole<T extends { areaId?: string }>(items: T[], roleKey: string | undefined | null): T[] {
  const scope = getAdminPersonaScope(roleKey);
  if (!scope) return [];
  const visible = new Set(scope.visibleAreaIds);
  return items.filter((item) => !item.areaId || visible.has(item.areaId));
}

export function getAdminOverview(
  roleKey: string | undefined | null,
  options?: ScenarioOptions,
): ScenarioResult<AdminOverviewData> {
  const emptyOverview: AdminOverviewData = {
    metricCards: [],
    charts: [],
    breakdowns: [],
    tables: [],
    alerts: [],
  };
  const data: AdminOverviewData = {
    metricCards: filterForRole(adminMetricCards, roleKey),
    charts: filterForRole(adminCharts, roleKey),
    breakdowns: filterForRole(adminBreakdowns, roleKey),
    tables: filterForRole(adminOverviewTables, roleKey),
    alerts: filterForRole(adminAlerts, roleKey),
  };
  return withScenario(data, {
    ...options,
    emptyData: emptyOverview,
    errorMessage: scenarioError(
      "The overview could not be loaded in the prototype.",
      "ওভারভিউ প্রোটোটাইপে লোড করা যায়নি।",
    ),
  });
}

export function getAdminCharts(
  roleKey: string | undefined | null,
  options?: ScenarioOptions,
): ScenarioResult<AdminChart[]> {
  return withScenario(filterForRole(adminCharts, roleKey), {
    ...options,
    emptyData: [],
    errorMessage: scenarioError("Charts could not be loaded in the prototype.", "চার্ট প্রোটোটাইপে লোড করা যায়নি।"),
  });
}

export function getAdminBreakdowns(
  roleKey: string | undefined | null,
  options?: ScenarioOptions,
): ScenarioResult<AdminBreakdown[]> {
  return withScenario(filterForRole(adminBreakdowns, roleKey), {
    ...options,
    emptyData: [],
    errorMessage: scenarioError("Breakdowns could not be loaded in the prototype.", "বণ্টন প্রোটোটাইপে লোড করা যায়নি।"),
  });
}

export function getAdminOverviewTables(
  roleKey: string | undefined | null,
  options?: ScenarioOptions,
): ScenarioResult<AdminOverviewTable[]> {
  return withScenario(filterForRole(adminOverviewTables, roleKey), {
    ...options,
    emptyData: [],
    errorMessage: scenarioError("Tables could not be loaded in the prototype.", "টেবিল প্রোটোটাইপে লোড করা যায়নি।"),
  });
}

export function getAdminAlerts(roleKey: string | undefined | null, options?: ScenarioOptions): ScenarioResult<typeof adminAlerts> {
  return withScenario(filterForRole(adminAlerts, roleKey), {
    ...options,
    emptyData: [],
    errorMessage: scenarioError("Alerts could not be loaded in the prototype.", "সতর্কতা প্রোটোটাইপে লোড করা যায়নি।"),
  });
}

export function getAdminAlertCount(roleKey: string | undefined | null): number {
  return getAdminPersonaScope(roleKey) ? filterForRole(adminAlerts, roleKey).length : 0;
}

export function getAdminOverviewNote(roleKey: string | undefined | null): LocalizedText | undefined {
  return getAdminPersonaScope(roleKey)?.overviewNote;
}

export function getAdminRoleLabel(roleKey: string | undefined | null): LocalizedText | null {
  return getAdminPersonaScope(roleKey)?.label ?? null;
}
