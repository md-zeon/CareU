"use client";

/** Read only analytics rehearsal. Every field comes from local store fixtures. */

import dynamic from "next/dynamic";
import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Locale } from "@/lib/i18n/routing";
import {
  ANALYTICS_PERIODS,
  ANALYTICS_VIEWS,
  buildContentHubSummary,
  canViewCareUAnalytics,
  getAnalyticsReport,
  getRecentContentActivity,
  isCareUReport,
  parseContentPeriod,
  type AnalyticsMetric,
  type AnalyticsPeriodKey,
  type AnalyticsViewKind,
  type CareUAnalyticsReport,
  type ContentScenario,
  type PendingMarker,
} from "@/lib/mock/platform-admin/content";
import { useContentReady, useContentStoreState } from "@/lib/store/admin/content-hooks";
import type { ContentStore } from "@/lib/store/admin/content-types";
import { cn } from "@/lib/utils";
import { useContentPersonaId, useContentScope, useContentT } from "./content-form";
import { contentMoney, contentText, type ContentT } from "./content-i18n";
import {
  ContentActivityList,
  ContentPageHeader,
  ContentPanel,
  ContentPersonaGate,
  ContentPrototypeNote,
  ContentScenarioGate,
  ContentStateBanner,
  contentHref,
} from "./content-ui";

const ContentAnalyticsChart = dynamic(
  () => import("./ContentAnalyticsChart").then((module) => module.ContentAnalyticsChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 animate-pulse rounded-xl border bg-muted/30" aria-busy="true" />
    ),
  },
);

export type ContentAnalyticsViewProps = {
  locale: Locale;
  scenario: ContentScenario;
  periodKey?: AnalyticsPeriodKey;
  view?: AnalyticsViewKind;
  invalidView?: boolean;
};

const MONEY_METRIC_IDS = new Set([
  "metric-sales",
  "metric-commission",
  "metric-payout",
  "metric-cost",
  "metric-margin",
]);

const PERIOD_LABEL_KEYS: Record<AnalyticsPeriodKey, string> = {
  last_7_days: "content.analytics.periods.last7Days",
  last_30_days: "content.analytics.periods.last30Days",
  last_90_days: "content.analytics.periods.last90Days",
};

function intlLocale(locale: Locale): string {
  return locale === "bn" ? "bn-BD" : "en-BD";
}

function analyticsHref(
  locale: Locale,
  period: AnalyticsPeriodKey,
  nextView: AnalyticsViewKind,
): string {
  return contentHref(
    locale,
    `/admin/content/analytics?period=${period}&view=${nextView}`,
  );
}

function periodLabel(period: AnalyticsPeriodKey, tr: ContentT): string {
  return tr(PERIOD_LABEL_KEYS[period]);
}

function formatMetricValue(metric: AnalyticsMetric, locale: Locale): string {
  if (MONEY_METRIC_IDS.has(metric.id)) return contentMoney(metric.value, locale);
  const numeric = Number(metric.value);
  return Number.isSafeInteger(numeric)
    ? new Intl.NumberFormat(intlLocale(locale)).format(numeric)
    : metric.value;
}

function MetricGrid({
  metrics,
  locale,
  tr,
}: {
  metrics: readonly AnalyticsMetric[];
  locale: Locale;
  tr: ContentT;
}) {
  if (!metrics.length) {
    return <p className="text-sm text-muted-foreground">{tr("content.state.emptyMessage")}</p>;
  }
  return (
    <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map((metric) => (
        <div key={metric.id} className="rounded-lg border bg-muted/30 px-3 py-2">
          <dt className="text-xs text-muted-foreground">
            {contentText(metric.label, locale)}
          </dt>
          <dd className="mt-1 text-lg font-semibold tabular-nums">
            {formatMetricValue(metric, locale)}
          </dd>
          {metric.noteKey ? (
            <p className="mt-1 text-xs text-muted-foreground">{tr(metric.noteKey)}</p>
          ) : null}
        </div>
      ))}
    </dl>
  );
}

function PendingMarkerList({
  markers,
  tr,
}: {
  markers: readonly PendingMarker[];
  tr: ContentT;
}) {
  if (!markers.length) {
    return <p className="text-sm text-muted-foreground">{tr("content.state.emptyMessage")}</p>;
  }
  return (
    <ul className="space-y-2">
      {markers.map((marker) => (
        <li key={marker.id} className="flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-xs">
          <Badge variant="outline" className="shrink-0">
            {tr("content.common.pendingPolicy")}
          </Badge>
          <span>{tr(marker.labelKey)}</span>
        </li>
      ))}
    </ul>
  );
}

function NotFoundState({ tr }: { tr: ContentT }) {
  return (
    <ContentScenarioGate scenario="not_found" t={tr}>
      {null}
    </ContentScenarioGate>
  );
}

function CareUNoAccessState({
  locale,
  period,
  tr,
}: {
  locale: Locale;
  period: AnalyticsPeriodKey;
  tr: ContentT;
}) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-2 rounded-xl border bg-card px-6 text-center">
      <LockKeyhole className="size-6 text-muted-foreground" aria-hidden="true" />
      <h2 className="text-base font-semibold">{tr("content.state.noAccessTitle")}</h2>
      <p className="max-w-md text-sm text-muted-foreground">
        {tr("content.analytics.noAccessMessage")}
      </p>
      <Link
        href={analyticsHref(locale, period, "seller")}
        className="mt-2 text-xs font-medium underline underline-offset-4"
      >
        {tr("content.analytics.sellerView")}
      </Link>
    </div>
  );
}

function SwitchBar({
  locale,
  period,
  view,
  tr,
}: {
  locale: Locale;
  period: AnalyticsPeriodKey;
  view: AnalyticsViewKind;
  tr: ContentT;
}) {
  const linkClass = (active: boolean) =>
    cn(
      "rounded-full border px-3 py-1 text-xs transition-colors",
      active
        ? "bg-primary text-primary-foreground"
        : "bg-muted/40 text-muted-foreground hover:bg-muted",
    );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {tr("content.analytics.period")}
        </span>
        {ANALYTICS_PERIODS.map((key) => (
          <Link
            key={key}
            href={analyticsHref(locale, key, view)}
            aria-current={key === period ? "page" : undefined}
            className={linkClass(key === period)}
          >
            {periodLabel(key, tr)}
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {tr("content.analytics.view")}
        </span>
        {ANALYTICS_VIEWS.map((key) => (
          <Link
            key={key}
            href={analyticsHref(locale, period, key)}
            aria-current={key === view ? "page" : undefined}
            className={linkClass(key === view)}
          >
            {tr(
              key === "seller"
                ? "content.analytics.sellerView"
                : "content.analytics.careuView",
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}

function ReportView({
  locale,
  period,
  view,
  canViewCareU,
  state,
  tr,
}: {
  locale: Locale;
  period: AnalyticsPeriodKey;
  view: AnalyticsViewKind;
  canViewCareU: boolean;
  state: ContentStore;
  tr: ContentT;
}) {
  if (view === "careu" && !canViewCareU) {
    return <CareUNoAccessState locale={locale} period={period} tr={tr} />;
  }

  const sellerReport = getAnalyticsReport(state.sellerReports, period);
  const careUReport = canViewCareU
    ? getAnalyticsReport(state.careUReports, period)
    : null;
  const report = view === "careu" ? careUReport : sellerReport;
  if (!report) return <NotFoundState tr={tr} />;

  const careUOnly: CareUAnalyticsReport | null = isCareUReport(report) ? report : null;
  const summary = buildContentHubSummary(state);
  const summaryCards: Array<{ labelKey: string; value: number }> = [
    { labelKey: "content.analytics.activitySummary", value: summary.events },
    { labelKey: "content.analytics.publicationSummary", value: summary.publishedPages },
    { labelKey: "content.analytics.rehearsalSummary", value: summary.deliveries },
  ];
  const chartTitle = tr("content.analytics.trendTitle");
  const integer = new Intl.NumberFormat(intlLocale(locale));

  return (
    <div className="space-y-4">
      <SwitchBar locale={locale} period={period} view={view} tr={tr} />

      <ContentPanel title={tr("content.hub.summaryTitle")}>
        <dl className="grid gap-3 sm:grid-cols-3">
          {summaryCards.map((card) => (
            <div key={card.labelKey} className="rounded-lg border bg-muted/30 px-3 py-2">
              <dt className="text-xs text-muted-foreground">
                {tr(card.labelKey)}
              </dt>
              <dd className="mt-1 text-lg font-semibold tabular-nums">
                {integer.format(card.value)}
              </dd>
            </div>
          ))}
        </dl>
      </ContentPanel>

      <ContentPanel
        title={tr("content.analytics.metricsTitle")}
        description={
          view === "careu"
            ? tr("content.analytics.careuIntro")
            : tr("content.analytics.sellerIntro")
        }
      >
        <MetricGrid metrics={report.metrics} locale={locale} tr={tr} />
        {view === "seller" ? (
          <p className="mt-3 text-xs text-muted-foreground">
            {tr("content.analytics.noCostMargin")}
          </p>
        ) : null}
      </ContentPanel>

      {careUOnly ? (
        <ContentPanel
          title={tr("content.analytics.careuTitle")}
          description={tr("content.analytics.careuOnly")}
        >
          <div className="space-y-4">
            <MetricGrid metrics={careUOnly.costMetrics} locale={locale} tr={tr} />
            <MetricGrid metrics={careUOnly.marginMetrics} locale={locale} tr={tr} />
          </div>
        </ContentPanel>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <ContentPanel
          title={chartTitle}
          description={tr("content.analytics.chartHelp")}
        >
          <ContentAnalyticsChart
            series={report.series}
            locale={locale}
            ariaLabel={chartTitle}
          />
        </ContentPanel>

        <ContentPanel
          title={tr("content.analytics.sourcesTitle")}
          description={tr("content.common.source")}
        >
          <ul className="space-y-2 text-sm">
            {report.sourceLabels.map((label, index) => (
              <li key={`${report.reportId}-source-${index}`} className="rounded-lg border px-3 py-2">
                {contentText(label, locale)}
              </li>
            ))}
          </ul>
        </ContentPanel>
      </div>

      <ContentPanel title={tr("content.analytics.pendingTitle")}>
        <PendingMarkerList markers={report.pendingMarkers} tr={tr} />
      </ContentPanel>

      <ContentPanel
        title={tr("content.activity.title")}
        description={tr("content.hub.activityIntro")}
      >
        <ContentActivityList
          events={getRecentContentActivity(state.activity, 6)}
          locale={locale}
          t={tr}
        />
      </ContentPanel>
    </div>
  );
}

export function ContentAnalyticsView({
  locale,
  scenario,
  periodKey,
  view,
  invalidView = false,
}: ContentAnalyticsViewProps) {
  const tr = useContentT();
  const ready = useContentReady();
  const state = useContentStoreState();
  const personaId = useContentPersonaId();
  const scope = useContentScope();

  if (!ready) {
    return <div className="h-64 animate-pulse rounded-xl border bg-muted/30" aria-busy="true" />;
  }

  const period = parseContentPeriod(periodKey);
  const requestedView: string = view ?? "seller";
  const validView: AnalyticsViewKind | null =
    !invalidView && (requestedView === "seller" || requestedView === "careu")
      ? requestedView
      : null;
  const canViewCareU = Boolean(scope && canViewCareUAnalytics(personaId));

  return (
    <div className="space-y-6">
      <ContentPageHeader
        eyebrow={tr("content.area.analytics.title")}
        title={tr("content.analytics.title")}
        intro={tr("content.analytics.intro")}
      />
      <ContentPrototypeNote t={tr} />
      <ContentStateBanner scenario={scenario} t={tr} />
      <ContentPersonaGate locale={locale} area="analytics" scenario={scenario}>
        {validView === null ? (
          <NotFoundState tr={tr} />
        ) : (
          <ContentScenarioGate scenario={scenario} t={tr}>
            <ReportView
              locale={locale}
              period={period}
              view={validView}
              canViewCareU={canViewCareU}
              state={state}
              tr={tr}
            />
          </ContentScenarioGate>
        )}
      </ContentPersonaGate>
    </div>
  );
}
