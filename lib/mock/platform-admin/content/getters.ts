/** Pure getters and scenario helpers for the browser only content journey. */

import type { Locale } from "../../../i18n/routing.ts";
import { DEFAULT_SCENARIO } from "../../types.ts";
import {
  ANALYTICS_PERIODS,
  ANALYTICS_VIEWS,
  CONTENT_AREAS,
  CONTENT_LOCALES,
  CONTENT_PAGE_KEYS,
  CONTENT_SCENARIOS,
  THEME_TOKEN_NAMES,
  type AnalyticsPeriodKey,
  type AnalyticsViewKind,
  type CareUAnalyticsReport,
  type ContentActivityEvent,
  type ContentAreaId,
  type ContentPageKey,
  type ContentScenario,
  type ContentSiteViewData,
  type TemplateVersion,
  type ThemeTokenName,
} from "./types.ts";
import type { LocalizedText } from "../../types.ts";

type QueryValue = string | number | string[] | undefined | null;
type ContentDataState = {
  pages: readonly { pageKey: ContentPageKey; locale: ContentLocale; slug: string }[];
  drafts: readonly { pageKey: ContentPageKey; locale: ContentLocale }[];
  themeSetting: unknown;
  themeVersions: readonly unknown[];
  templates: readonly unknown[];
  deliveries: readonly unknown[];
  sellerReports: readonly { periodKey: AnalyticsPeriodKey }[];
  careUReports: readonly { periodKey: AnalyticsPeriodKey }[];
  activity: readonly ContentActivityEvent[];
};
type ContentLocale = Locale;

export type ContentScenarioResult<T> =
  | { kind: "default" | "success" | "empty" | "validation" | "stale"; data: T }
  | { kind: "loading" | "error" | "not_found" | "no_access"; data: null; messageKey?: string };
export type ContentStateView = "default" | "empty" | "loading" | "error" | "success" | "validation" | "stale" | "not_found" | "no_access";

function firstValue(value: QueryValue): string | undefined {
  if (typeof value === "number") return String(value);
  return Array.isArray(value) ? value[0] : value ?? undefined;
}

export function parseContentScenario(value: QueryValue): ContentScenario {
  const raw = firstValue(value);
  return raw && (CONTENT_SCENARIOS as readonly string[]).includes(raw)
    ? (raw as ContentScenario)
    : DEFAULT_SCENARIO;
}

export function parseContentPeriod(value: QueryValue): AnalyticsPeriodKey {
  const raw = firstValue(value);
  return raw && (ANALYTICS_PERIODS as readonly string[]).includes(raw)
    ? (raw as AnalyticsPeriodKey)
    : "last_30_days";
}

export function parseContentView(value: QueryValue): AnalyticsViewKind {
  const raw = firstValue(value);
  return raw && (ANALYTICS_VIEWS as readonly string[]).includes(raw)
    ? (raw as AnalyticsViewKind)
    : "seller";
}

export function parseContentPageKey(value: QueryValue): ContentPageKey | null {
  const raw = firstValue(value);
  return raw && (CONTENT_PAGE_KEYS as readonly string[]).includes(raw)
    ? (raw as ContentPageKey)
    : null;
}

export function parseContentArea(value: QueryValue): ContentAreaId | null {
  const raw = firstValue(value);
  return raw && (CONTENT_AREAS as readonly string[]).includes(raw)
    ? (raw as ContentAreaId)
    : null;
}

export function parseContentLocale(value: QueryValue): Locale {
  const raw = firstValue(value);
  return raw === "bn" ? "bn" : "en";
}

export function parseTemplateId(value: QueryValue): string {
  return firstValue(value) ?? "";
}

export function scenarioView(scenario: ContentScenario): ContentStateView {
  return CONTENT_SCENARIOS.includes(scenario) ? scenario : "default";
}

export function withContentScenario<T>(
  data: T,
  scenario: ContentScenario,
  options?: {
    emptyData?: T;
    messageKey?: string;
  },
): ContentScenarioResult<T> {
  const view = scenarioView(scenario);
  if (view === "loading") return { kind: "loading", data: null };
  if (view === "error") return { kind: "error", data: null, messageKey: options?.messageKey };
  if (view === "not_found") return { kind: "not_found", data: null, messageKey: options?.messageKey };
  if (view === "no_access") return { kind: "no_access", data: null, messageKey: options?.messageKey };
  if (view === "empty") return { kind: "empty", data: options?.emptyData ?? data };
  return { kind: view, data };
}

export function contentScenarioMessageKey(kind: ContentStateView): string {
  if (kind === "error") return "content.state.errorTitle";
  if (kind === "not_found") return "content.state.notFoundTitle";
  if (kind === "no_access") return "content.state.noAccessTitle";
  return `content.state.${kind}Title`;
}

export function localizedValue(value: LocalizedText, locale: Locale): string {
  return locale === "bn" ? value.bn : value.en;
}

export function sequenceFromId(id: string): number {
  const match = id.match(/(\d+)$/);
  return match ? Number(match[1]) : 0;
}

export function getRecentContentActivity(
  activity: readonly ContentActivityEvent[],
  limit = 8,
): ContentActivityEvent[] {
  return [...activity].sort((a, b) => sequenceFromId(b.id) - sequenceFromId(a.id)).slice(0, limit);
}

export function buildContentHubSummary(state: ContentDataState) {
  return {
    publishedPages: new Set(state.pages.map((page) => `${page.pageKey}:${page.locale}`)).size,
    drafts: state.drafts.length,
    themeVersion: state.themeVersions.length,
    presetCount: 3,
    activeTemplates: state.templates.filter((template) => (template as { status?: string }).status === "ACTIVE").length,
    deliveries: state.deliveries.length,
    failedDeliveries: state.deliveries.filter((delivery) => (delivery as { status?: string }).status === "FAILED").length,
    events: state.activity.length,
  };
}

export function getPublishedPageForPreview<T extends ContentDataState["pages"][number]>(
  pages: readonly T[],
  pageKey: ContentPageKey,
  locale: Locale,
): T | null {
  return pages.find((page) => page.pageKey === pageKey && page.locale === locale) ?? null;
}

export function getTemplatePair<T extends { key: string; locale: Locale }>(
  templates: readonly T[],
  templateId: string,
): { template: T | null; pairComplete: boolean } {
  const template = templates.find((item) => (item as { templateId?: string }).templateId === templateId) ?? null;
  if (!template) return { template: null, pairComplete: false };
  const locales = new Set(
    templates.filter((item) => item.key === template.key).map((item) => item.locale),
  );
  return { template, pairComplete: locales.has("en") && locales.has("bn") };
}

export function getTemplateVersions(
  versions: readonly TemplateVersion[],
  templateId: string,
): TemplateVersion[] {
  return versions
    .filter((version) => version.templateId === templateId)
    .sort((a, b) => b.version - a.version);
}

export function getAnalyticsReport<T extends { periodKey: AnalyticsPeriodKey }>(
  reports: readonly T[],
  periodKey: AnalyticsPeriodKey,
): T | null {
  return reports.find((report) => report.periodKey === periodKey) ?? null;
}

export function isCareUReport(report: unknown): report is CareUAnalyticsReport {
  return Boolean(
    report &&
      typeof report === "object" &&
      (report as { view?: string }).view === "careu" &&
      Array.isArray((report as { costMetrics?: unknown }).costMetrics) &&
      Array.isArray((report as { marginMetrics?: unknown }).marginMetrics),
  );
}

export function contentTokenNames(): readonly ThemeTokenName[] {
  return THEME_TOKEN_NAMES;
}

export function contentLocaleOptions(): readonly Locale[] {
  return CONTENT_LOCALES;
}

export function contentPreviewSlug(
  pages: readonly { pageKey: ContentPageKey; locale: string; slug: string }[],
  pageKey: ContentPageKey,
): string | null {
  return pages.find((page) => page.pageKey === pageKey && page.locale === "en")?.slug ?? null;
}

export function buildSiteViewData<T extends ContentDataState>(state: T, pageKey: ContentPageKey, locale: Locale): ContentSiteViewData | null {
  const pages = state.pages.filter((page) => (CONTENT_PAGE_KEYS as readonly string[]).includes(page.pageKey));
  const selectedPage = pages.find((page) => page.pageKey === pageKey && page.locale === locale) ?? null;
  if (!selectedPage) return null;
  return {
    pages: pages as ContentSiteViewData["pages"],
    drafts: state.drafts as ContentSiteViewData["drafts"],
    selectedPage: selectedPage as ContentSiteViewData["selectedPage"],
    selectedDraft: (state.drafts.find((draft) => draft.pageKey === pageKey && draft.locale === locale) ?? null) as ContentSiteViewData["selectedDraft"],
    publishedPreview: selectedPage as ContentSiteViewData["publishedPreview"],
  };
}
