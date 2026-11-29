"use client";

import Link from "next/link";
import {
  ArrowRight,
  CreditCard,
  Landmark,
  MessageSquare,
  RotateCcw,
  Scale,
  Wallet,
} from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import {
  getRecentReturnsSupportActivity,
  getReturnsSupportAttentionItems,
  getReturnsSupportHubSummary,
  RETURNS_SUPPORT_AREAS,
  type ReturnsSupportAreaId,
  type ReturnsSupportScenario,
} from "@/lib/mock/platform-admin/returns-support";
import { useReturnsSupportData, useReturnsSupportRoleKey } from "@/lib/store/admin/returns-support-hooks";
import { rsText } from "./returns-support-i18n";
import {
  RsAccessState,
  RsActivityList,
  RsListState,
  RsPolicyList,
  RsScenarioNotice,
  RsSectionHeader,
  RsStack,
  RsSummaryCard,
  RsSummaryGrid,
  rsAreaHref,
  rsDetailHref,
  rsQueryHref,
  useRsT,
} from "./returns-support-ui";

const AREA_ICONS = {
  returns: RotateCcw,
  refunds: CreditCard,
  disputes: Scale,
  support: MessageSquare,
  balances: Wallet,
  payouts: Landmark,
} as const;

const HUB_PATH = "/admin/returns-support";

export function ReturnsSupportHubView({
  locale,
  scenario,
}: {
  locale: Locale;
  scenario: ReturnsSupportScenario;
}) {
  const roleKey = useReturnsSupportRoleKey();

  if (!roleKey || scenario === "no_access") {
    return (
      <RsStack>
        <RsAccessState locale={locale} kind="no-access" />
      </RsStack>
    );
  }

  return <ReturnsSupportHubContent locale={locale} scenario={scenario} />;
}

function ReturnsSupportHubContent({
  locale,
  scenario,
}: {
  locale: Locale;
  scenario: ReturnsSupportScenario;
}) {
  const tr = useRsT();
  const data = useReturnsSupportData();
  const summary = getReturnsSupportHubSummary(data);
  const attention = getReturnsSupportAttentionItems(data);
  const activity = getRecentReturnsSupportActivity(data.activity);
  const refreshHref = rsQueryHref(locale, HUB_PATH, { scenario: "default" });
  const inlineScenario =
    scenario === "loading" || scenario === "empty" || scenario === "error" ? scenario : null;
  const showContent = inlineScenario === null && scenario !== "not_found";

  const cards = [
    { key: "requests", value: summary.requests },
    { key: "openReturns", value: summary.openReturns },
    { key: "pendingRefunds", value: summary.pendingRefunds },
    { key: "openDisputes", value: summary.openDisputes },
    { key: "openCases", value: summary.openCases },
    { key: "blockedBalances", value: summary.blockedBalances },
    { key: "approvalBatches", value: summary.approvalBatches },
  ] as const;

  return (
    <RsStack>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {tr("returnsSupport.hub.eyebrow")}
          </p>
          <span className="rounded-full border bg-muted/40 px-2 py-0.5 text-xs font-medium">
            {tr("returnsSupport.prototypeBadge")}
          </span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{tr("returnsSupport.hub.title")}</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">{tr("returnsSupport.hub.intro")}</p>
        <p className="max-w-3xl text-xs text-muted-foreground">{tr("returnsSupport.prototypeNote")}</p>
      </header>

      <RsScenarioNotice locale={locale} scenario={scenario} refreshHref={refreshHref} />

      {inlineScenario ? (
        <RsListState
          locale={locale}
          scenario={inlineScenario}
          onRetry={() => window.location.assign(refreshHref)}
        />
      ) : null}

      {showContent ? (
        <>
          <section className="space-y-3" aria-labelledby="rs-summary-title">
            <h2 id="rs-summary-title" className="text-base font-semibold">
              {tr("returnsSupport.hub.summaryTitle")}
            </h2>
            <RsSummaryGrid>
              {cards.map((card) => (
                <RsSummaryCard
                  key={card.key}
                  labelKey={`returnsSupport.hub.cards.${card.key}`}
                  value={card.value}
                />
              ))}
            </RsSummaryGrid>
          </section>

          <section className="space-y-3" aria-labelledby="rs-thread-title">
            <h2 id="rs-thread-title" className="text-base font-semibold">{tr("returnsSupport.hub.threadTitle")}</h2>
            <p className="text-sm text-muted-foreground">{tr("returnsSupport.hub.threadIntro")}</p>
            <RsPolicyList
              kinds={[
                "supportFinanceSeparated",
                "returnWindow",
                "refundWindow",
                "noRealMoney",
                "noRealAudit",
              ]}
            />
          </section>

          <section className="space-y-3" aria-labelledby="rs-areas-title">
            <RsSectionHeader
              title={tr("returnsSupport.hub.areasTitle")}
              description={tr("returnsSupport.hub.areasIntro")}
            />
            <RsSummaryGrid>
              {RETURNS_SUPPORT_AREAS.map((area: ReturnsSupportAreaId) => {
                const Icon = AREA_ICONS[area];
                return (
                  <Link
                    key={area}
                    href={rsAreaHref(locale, area)}
                    className="group rounded-2xl border bg-card p-4 shadow-sm transition hover:border-primary/40 hover:bg-muted/40"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <Icon className="size-5 text-muted-foreground" aria-hidden="true" />
                      <ArrowRight
                        className="size-4 text-muted-foreground transition group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-4 text-sm font-semibold">{tr(`returnsSupport.areas.${area}.title`)}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {tr(`returnsSupport.areas.${area}.intro`)}
                    </p>
                    <p className="mt-3 text-xs font-medium">{tr("returnsSupport.hub.openArea")}</p>
                  </Link>
                );
              })}
            </RsSummaryGrid>
          </section>

          <section className="space-y-3" aria-labelledby="rs-attention-title">
            <h2 id="rs-attention-title" className="text-base font-semibold">
              {tr("returnsSupport.hub.attentionTitle")}
            </h2>
            <p className="text-sm text-muted-foreground">{tr("returnsSupport.hub.attentionIntro")}</p>
            {attention.length === 0 ? (
              <p className="text-sm text-muted-foreground">{tr("returnsSupport.hub.attentionEmpty")}</p>
            ) : (
              <ul className="divide-y rounded-lg border">
                {attention.map((item) => (
                  <li
                    key={`${item.area}-${item.id}`}
                    className="flex flex-col gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="font-medium">{tr(`returnsSupport.areas.${item.area}.label`)}</p>
                      <p className="text-xs text-muted-foreground">{item.reference}</p>
                    </div>
                    <p className="text-sm">{rsText(item.label, locale)}</p>
                    <Link
                      href={rsDetailHref(locale, item.area, item.reference)}
                      className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
                    >
                      {tr("returnsSupport.common.viewDetail")}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-3" aria-labelledby="rs-activity-title">
            <RsSectionHeader
              title={tr("returnsSupport.hub.activityTitle")}
              description={tr("returnsSupport.hub.activityIntro")}
            />
            <RsActivityList events={activity} locale={locale} />
          </section>
        </>
      ) : null}
    </RsStack>
  );
}
