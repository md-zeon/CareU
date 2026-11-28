"use client";

import { useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CardShell, CardContent, CardHeader, ResponsiveGrid, Stack } from "@/components/storefront/primitives";
import { EmptyState, ErrorState, LoadingState, SuccessState } from "@/components/storefront/states/StateBlocks";
import { pickText, withLocale } from "@/components/storefront/home/home-utils";
import { formatPrice } from "@/lib/catalog/price";
import type { Locale } from "@/lib/i18n/routing";
import { bdtToPoisha } from "@/lib/money/poisha";
import {
  getAdminAlerts,
  getAdminBreakdowns,
  getAdminCharts,
  getAdminOverview,
  getAdminOverviewNote,
  getAdminOverviewTables,
  getAdminRoleLabel,
} from "@/lib/mock/platform-admin";
import type {
  AdminAlertSeverity,
  AdminMetricCard,
  AdminMetricValueKind,
  AdminOverviewTable,
  AdminTone,
  AdminTrendTone,
} from "@/lib/mock/platform-admin";
import type { LocalizedText, MockScenario } from "@/lib/mock/types";
import { usePrototypeSession } from "@/lib/prototype/session";
import { cn } from "@/lib/utils";
import { AdminChartCard, AdminBreakdownCard } from "./AdminCharts";
import { AdminInlineState } from "./AdminStates";
import { AdminToneBadge } from "./AdminShell";

const metricToneClasses: Record<AdminTone, string> = {
  default: "",
  success: "border-emerald-500/30",
  warning: "border-amber-500/30",
  danger: "border-destructive/30",
};

const trendClasses: Record<AdminTrendTone, string> = {
  up: "text-emerald-700 dark:text-emerald-300",
  down: "text-destructive",
  neutral: "text-muted-foreground",
};

const severityDotClasses: Record<AdminAlertSeverity, string> = {
  info: "bg-sky-500",
  warning: "bg-amber-500",
  critical: "bg-destructive",
};

const metricGroups = [
  { key: "groupOperations", group: "operations" },
  { key: "groupSales", group: "sales" },
  { key: "groupRisk", group: "risk" },
] as const;

function formatMetricValue(value: string | number, valueKind: AdminMetricValueKind, locale: Locale): string {
  if (typeof value === "string") return value;
  if (valueKind === "currency_bdt") return formatPrice(bdtToPoisha(value), locale);
  const intlLocale = locale === "bn" ? "bn-BD" : "en-BD";
  const formatted = new Intl.NumberFormat(intlLocale).format(value);
  return valueKind === "percent" ? `${formatted}%` : formatted;
}

function MetricCard({ metric, locale }: { metric: AdminMetricCard; locale: Locale }) {
  const t = useTranslations("Admin");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);
  const TrendIcon = metric.trendTone === "up" ? ArrowUpRight : metric.trendTone === "down" ? ArrowDownRight : Minus;

  const body = (
    <CardShell className={cn("h-full transition-colors hover:bg-muted/40", metric.tone ? metricToneClasses[metric.tone] : undefined)}>
      <CardContent className="space-y-3">
        <p className="text-xs font-medium text-muted-foreground">{pickText(metric.label, locale)}</p>
        <p className="text-2xl font-semibold tracking-tight">{formatMetricValue(metric.value, metric.valueKind, locale)}</p>
        {metric.trendLabel ? (
          <p className={cn("flex items-center gap-1 text-xs", metric.trendTone ? trendClasses[metric.trendTone] : undefined)}>
            <TrendIcon className="size-3.5" aria-hidden="true" />
            <span>{pickText(metric.trendLabel, locale)}</span>
            {metric.trendTone ? <span className="sr-only">{tr(`overview.trend${metric.trendTone.charAt(0).toUpperCase()}${metric.trendTone.slice(1)}`)}</span> : null}
          </p>
        ) : null}
      </CardContent>
    </CardShell>
  );

  if (!metric.href) return body;
  return <Link href={withLocale(locale, metric.href)} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{body}</Link>;
}

function ChartsBlock({
  roleKey,
  locale,
  scenario,
  onRetry,
}: {
  roleKey: string | undefined;
  locale: Locale;
  scenario: MockScenario;
  onRetry: () => void;
}) {
  const chartsResult = getAdminCharts(roleKey, { scenario });
  const breakdownResult = getAdminBreakdowns(roleKey, { scenario });

  if (chartsResult.scenario === "loading" || chartsResult.scenario === "error" || chartsResult.scenario === "empty") {
    return (
      <AdminInlineState
        kind="chart"
        locale={locale}
        scenario={chartsResult.scenario}
        message={"message" in chartsResult ? chartsResult.message : undefined}
        onRetry={onRetry}
      />
    );
  }

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {chartsResult.data.map((chart) => (
        <AdminChartCard key={chart.id} chart={chart} locale={locale} />
      ))}
      {breakdownResult.scenario === "loading" || breakdownResult.scenario === "error" || breakdownResult.scenario === "empty" ? null : (
        <>
          {breakdownResult.data.map((breakdown) => (
            <AdminBreakdownCard key={breakdown.id} breakdown={breakdown} locale={locale} />
          ))}
        </>
      )}
    </div>
  );
}

function TablesBlock({
  roleKey,
  locale,
  scenario,
  onRetry,
}: {
  roleKey: string | undefined;
  locale: Locale;
  scenario: MockScenario;
  onRetry: () => void;
}) {
  const t = useTranslations("Admin");
  const result = getAdminOverviewTables(roleKey, { scenario });

  if (result.scenario === "loading" || result.scenario === "error" || result.scenario === "empty") {
    return (
      <AdminInlineState
        kind="table"
        locale={locale}
        scenario={result.scenario}
        message={"message" in result ? result.message : undefined}
        onRetry={onRetry}
      />
    );
  }

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {result.data.map((table: AdminOverviewTable) => (
        <CardShell key={table.id} className="min-w-0 overflow-hidden">
          <CardHeader>
            <h3 className="text-sm font-semibold">{pickText(table.title, locale)}</h3>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead className="border-b text-[11px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">{t("overview.tableColumns.item")}</th>
                  <th className="px-4 py-2 font-medium">{t("overview.tableColumns.status")}</th>
                  <th className="px-4 py-2 font-medium">{t("overview.tableColumns.amount")}</th>
                  <th className="px-4 py-2 font-medium">{t("overview.tableColumns.date")}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {table.rows.map((row) => (
                  <tr key={row.id} className="hover:bg-muted/40">
                    <td className="px-4 py-3">
                      <Link href={withLocale(locale, row.href)} className="block font-medium hover:underline">
                        {pickText(row.primaryLabel, locale)}
                      </Link>
                      {row.secondaryLabel ? (
                        <span className="mt-0.5 block text-xs text-muted-foreground">{pickText(row.secondaryLabel, locale)}</span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <AdminToneBadge tone={row.statusTone}>{pickText(row.statusLabel, locale)}</AdminToneBadge>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {row.amountBdt === undefined ? "—" : formatPrice(bdtToPoisha(row.amountBdt), locale)}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {row.dateLabel ? pickText(row.dateLabel, locale) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardShell>
      ))}
    </div>
  );
}

function AlertsBlock({
  roleKey,
  locale,
  scenario,
  onRetry,
}: {
  roleKey: string | undefined;
  locale: Locale;
  scenario: MockScenario;
  onRetry: () => void;
}) {
  const t = useTranslations("Admin");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);
  const result = getAdminAlerts(roleKey, { scenario });

  if (result.scenario === "loading" || result.scenario === "error" || result.scenario === "empty") {
    return (
      <AdminInlineState
        kind="alerts"
        locale={locale}
        scenario={result.scenario}
        message={"message" in result ? result.message : undefined}
        onRetry={onRetry}
      />
    );
  }

  return (
    <CardShell className="overflow-hidden">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{t("overview.alertsSection")}</h3>
        <Badge variant="secondary">{t("shell.alertsBadge", { count: result.data.length })}</Badge>
      </CardHeader>
      <CardContent className="divide-y p-0">
        {result.data.map((alert) => (
          <Link
            key={alert.id}
            href={withLocale(locale, alert.href)}
            className="block px-4 py-3 transition-colors hover:bg-muted/40 sm:px-5"
          >
            <div className="flex gap-3">
              <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", severityDotClasses[alert.severity])} aria-hidden="true" />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium">{pickText(alert.title, locale)}</p>
                  <Badge variant="outline">{tr(`alerts.${alert.severity}`)}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">{pickText(alert.description, locale)}</p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span>{pickText(alert.createdAtLabel, locale)}</span>
                  {alert.relatedEntityLabel ? <span>{pickText(alert.relatedEntityLabel, locale)}</span> : null}
                  <span className="font-medium text-foreground">{t("overview.openArea")}</span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </CardContent>
    </CardShell>
  );
}

export function AdminOverviewView({
  locale,
  scenario,
  chartsScenario,
  tablesScenario,
  alertsScenario,
}: {
  locale: Locale;
  scenario: MockScenario;
  chartsScenario: MockScenario;
  tablesScenario: MockScenario;
  alertsScenario: MockScenario;
}) {
  const t = useTranslations("Admin");
  const router = useRouter();
  const pathname = usePathname();
  const retry = useCallback(() => router.replace(pathname), [pathname, router]);
  const { activePersona } = usePrototypeSession();
  const roleKey = activePersona.kind === "platform" ? activePersona.platformRole : undefined;
  const result = getAdminOverview(roleKey, { scenario });
  const roleLabel = getAdminRoleLabel(roleKey);
  const overviewNote = getAdminOverviewNote(roleKey) as LocalizedText | undefined;

  if (result.scenario === "loading") {
    return <LoadingState title={t("area.loadingTitle")} message={t("overview.roleNote")} rows={6} />;
  }

  if (result.scenario === "error") {
    return (
      <ErrorState
        title={t("area.errorTitle")}
        message={locale === "bn" ? result.message.bn : result.message.en}
        retryLabel={t("state.retry")}
        onRetry={retry}
      />
    );
  }

  return (
    <Stack className="gap-6">
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("overview.eyebrow")}</p>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("overview.title")}</h1>
            <p className="max-w-3xl text-sm text-muted-foreground sm:text-base">{t("overview.intro")}</p>
          </div>
          {roleLabel ? (
            <Badge variant="secondary">
              {t("viewingAs")}: {pickText(roleLabel, locale)}
            </Badge>
          ) : null}
        </div>
        {overviewNote ? <p className="text-sm text-muted-foreground">{pickText(overviewNote, locale)}</p> : null}
      </header>

      {result.scenario === "success" ? <SuccessState title={t("overview.successTitle")} message={t("overview.successMessage")} /> : null}

      {result.scenario === "empty" ? (
        <EmptyState title={t("overview.noAlertsTitle")} message={t("area.emptyMessage")} />
      ) : (
        <>
          {metricGroups.map((group) => {
            const metrics = result.data.metricCards.filter((metric) => metric.group === group.group);
            if (metrics.length === 0) return null;
            return (
              <section key={group.group} className="space-y-3" aria-label={t(`overview.${group.key}`)}>
                <h2 className="text-sm font-semibold">{t(`overview.${group.key}`)}</h2>
                <ResponsiveGrid className="xl:grid-cols-4">
                  {metrics.map((metric) => (
                    <MetricCard key={metric.id} metric={metric} locale={locale} />
                  ))}
                </ResponsiveGrid>
              </section>
            );
          })}

          <section className="space-y-3" aria-label={t("overview.chartsSection")}>
            <h2 className="text-sm font-semibold">{t("overview.chartsSection")}</h2>
            <ChartsBlock roleKey={roleKey} locale={locale} scenario={chartsScenario} onRetry={retry} />
          </section>

          <section className="space-y-3" aria-label={t("overview.activitySection")}>
            <h2 className="text-sm font-semibold">{t("overview.activitySection")}</h2>
            <TablesBlock roleKey={roleKey} locale={locale} scenario={tablesScenario} onRetry={retry} />
          </section>

          <section className="space-y-3" aria-label={t("overview.alertsSection")}>
            <AlertsBlock roleKey={roleKey} locale={locale} scenario={alertsScenario} onRetry={retry} />
          </section>
        </>
      )}
    </Stack>
  );
}
