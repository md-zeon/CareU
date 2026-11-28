"use client";

import Link from "next/link";
import { ArrowRight, ClipboardList, CreditCard, Truck, Wallet } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import {
  buildOpsHubSummary,
  canAccessOpsArea,
  getOpsAttentionItems,
  getRecentOpsActivity,
  type OpsAreaId,
  type OpsScenario,
} from "@/lib/mock/platform-admin/operations";
import { useOpsData, useOpsRoleKey } from "@/lib/store/admin/operations-hooks";
import { AdminInlineState } from "../AdminStates";
import {
  OpsActivityList,
  OpsAreaGate,
  OpsPolicyList,
  OpsScenarioNotice,
  OpsSectionHeader,
  OpsStack,
  OpsSummaryCard,
  OpsSummaryGrid,
  opsAreaHref,
  opsDetailHref,
  opsQueryHref,
  opsText,
  useOpsT,
} from "./operations-ui";

const AREA_ICONS = {
  orders: ClipboardList,
  payments: CreditCard,
  cod: Wallet,
  delivery: Truck,
} as const;

const AREAS = Object.keys(AREA_ICONS) as Exclude<OpsAreaId, "hub">[];

export function OperationsHubView({
  locale,
  scenario,
}: {
  locale: Locale;
  scenario: OpsScenario;
}) {
  return (
    <OpsAreaGate locale={locale} area="hub">
      <OperationsHubContent locale={locale} scenario={scenario} />
    </OpsAreaGate>
  );
}

function OperationsHubContent({
  locale,
  scenario,
}: {
  locale: Locale;
  scenario: OpsScenario;
}) {
  const tr = useOpsT();
  const data = useOpsData();
  const roleKey = useOpsRoleKey();
  const summary = buildOpsHubSummary(data);
  const attention = getOpsAttentionItems(data);
  const activity = getRecentOpsActivity(data.activity);
  const visibleAreas = AREAS.filter((area) => canAccessOpsArea(roleKey, area));
  const refreshHref = opsAreaHref(locale, "hub");
  const inlineScenario =
    scenario === "loading" || scenario === "empty" || scenario === "error" ? scenario : null;

  const cards = [
    { key: "orders", value: summary.orders },
    { key: "processingOrders", value: summary.processingOrders },
    { key: "pendingPayments", value: summary.pendingPayments },
    { key: "openDiscrepancies", value: summary.openDiscrepancies },
    { key: "unassignedCareuShipments", value: summary.unassignedCareuShipments },
    { key: "deliveriesInProgress", value: summary.deliveriesInProgress },
    { key: "shipments", value: summary.shipments },
  ] as const;

  return (
    <OpsStack>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {tr("operations.hub.eyebrow")}
          </p>
          <span className="rounded-full border bg-muted/40 px-2 py-0.5 text-xs font-medium">
            {tr("operations.prototypeBadge")}
          </span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{tr("operations.hub.title")}</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">{tr("operations.hub.intro")}</p>
        <p className="max-w-3xl text-xs text-muted-foreground">{tr("operations.prototypeNote")}</p>
      </header>

      <OpsScenarioNotice scenario={scenario} refreshHref={refreshHref} />

      {inlineScenario ? (
        <AdminInlineState
          kind="alerts"
          locale={locale}
          scenario={inlineScenario}
          onRetry={() => window.location.assign(refreshHref)}
        />
      ) : (
        <>
          <section className="space-y-3" aria-labelledby="ops-summary-title">
            <h2 id="ops-summary-title" className="text-base font-semibold">{tr("operations.hub.summaryTitle")}</h2>
            <OpsSummaryGrid>
              {cards.map((card) => (
                <OpsSummaryCard
                  key={card.key}
                  labelKey={`operations.hub.cards.${card.key}`}
                  value={card.value}
                />
              ))}
            </OpsSummaryGrid>
          </section>

          <section className="space-y-3" aria-labelledby="ops-thread-title">
            <h2 id="ops-thread-title" className="text-base font-semibold">{tr("operations.hub.threadTitle")}</h2>
            <p className="text-sm text-muted-foreground">{tr("operations.hub.threadIntro")}</p>
            <OpsPolicyList kinds={["separation", "browserRedirect", "careuOwnedCod", "noTax", "firstPartyNoCommission", "noCourierApi", "snapshots", "feeBearer", "returnWindow", "payoutCadence"]} />
          </section>

          <section className="space-y-3" aria-labelledby="ops-areas-title">
            <OpsSectionHeader
              title={tr("operations.hub.areasTitle")}
              description={tr("operations.hub.areasIntro")}
            />
            <OpsSummaryGrid>
              {visibleAreas.map((area) => {
                const Icon = AREA_ICONS[area];
                return (
                  <Link
                    key={area}
                    href={opsAreaHref(locale, area)}
                    className="group rounded-2xl border bg-card p-4 shadow-sm transition hover:border-primary/40 hover:bg-muted/40"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <Icon className="size-5 text-muted-foreground" aria-hidden="true" />
                      <ArrowRight className="size-4 text-muted-foreground transition group-hover:translate-x-0.5" aria-hidden="true" />
                    </div>
                    <p className="mt-4 text-sm font-semibold">{tr(`operations.areas.${area}.title`)}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {tr(`operations.areas.${area}.intro`)}
                    </p>
                    <p className="mt-3 text-xs font-medium">{tr("operations.hub.openArea")}</p>
                  </Link>
                );
              })}
            </OpsSummaryGrid>
          </section>

          <section className="space-y-3" aria-labelledby="ops-attention-title">
            <h2 id="ops-attention-title" className="text-base font-semibold">{tr("operations.hub.attentionTitle")}</h2>
            <p className="text-sm text-muted-foreground">{tr("operations.hub.attentionIntro")}</p>
            {attention.length === 0 ? (
              <p className="text-sm text-muted-foreground">{tr("operations.hub.attentionEmpty")}</p>
            ) : (
              <ul className="divide-y rounded-lg border">
                {attention.map((item) => {
                  const href =
                    item.kind === "payment"
                      ? opsDetailHref(locale, "payments", item.id)
                      : item.kind === "cod"
                        ? opsQueryHref(locale, `/${locale}/admin/orders/cod`, { status: "discrepancy_open" })
                        : opsDetailHref(locale, "delivery", item.id);
                  return (
                    <li key={`${item.kind}-${item.id}`} className="flex flex-col gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <p className="font-medium">{tr(`operations.subject.${item.kind}`)}</p>
                        <p className="text-xs text-muted-foreground">{item.reference}</p>
                      </div>
                      <p className="text-sm">{tr("operations.common.note")}: {opsText(item.label, locale)}</p>
                      <Link href={href} className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted">
                        {tr("operations.common.open")}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="space-y-3" aria-labelledby="ops-activity-title">
            <OpsSectionHeader
              title={tr("operations.hub.activityTitle")}
              description={tr("operations.hub.activityIntro")}
            />
            <OpsActivityList events={activity} locale={locale} />
          </section>
        </>
      )}
    </OpsStack>
  );
}
