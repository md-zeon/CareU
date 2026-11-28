"use client";

import Link from "next/link";
import { ArrowRight, Boxes, PackageCheck, ReceiptText, Tags } from "lucide-react";
import { CardShell, CardContent, ResponsiveGrid } from "@/components/storefront/primitives";
import { EmptyState } from "@/components/storefront/states/StateBlocks";
import type { Locale } from "@/lib/i18n/routing";
import {
  buildCatalogHubSummary,
  canAccessCatalogArea,
  CATALOG_AREAS,
  getAttentionVariants,
  getRecentCatalogActivity,
  isCatalogReadOnly,
  type CatalogAreaId,
  type CatalogScenario,
} from "@/lib/mock/platform-admin/catalog";
import { useCatalogRoleKey, useCatalogStateData } from "@/lib/store/admin/catalog-hooks";
import { AdminInlineState } from "../AdminStates";
import {
  CatalogActivityList,
  CatalogScenarioNotice,
  CatalogSectionHeader,
  CatalogStack,
  CatalogStockChip,
  catalogAreaHref,
  catalogDetailHref,
  useCatalogT,
} from "./catalog-ui";

const AREA_ICONS = {
  categories: Tags,
  products: Boxes,
  procurement: ReceiptText,
  inventory: PackageCheck,
} as const;

export function CatalogHubView({
  locale,
  scenario,
}: {
  locale: Locale;
  scenario: CatalogScenario;
}) {
  const tr = useCatalogT();
  const data = useCatalogStateData();
  const roleKey = useCatalogRoleKey();
  const summary = buildCatalogHubSummary(data);
  const attention = getAttentionVariants(data);
  const activity = getRecentCatalogActivity(data.activity);
  const readOnly = isCatalogReadOnly(roleKey);
  const areas = CATALOG_AREAS.filter(
    (area): area is Exclude<CatalogAreaId, "overview"> =>
      area !== "overview" && canAccessCatalogArea(roleKey, area),
  );
  const inlineScenario =
    scenario === "loading" || scenario === "empty" || scenario === "error" ? scenario : null;

  const cards = [
    { key: "activeCategories", value: summary.activeCategories },
    { key: "archivedCategories", value: summary.archivedCategories },
    { key: "products", value: summary.products },
    { key: "activePrices", value: summary.activePrices },
    { key: "receipts", value: summary.receipts },
    { key: "movements", value: summary.movements },
    { key: "openAlerts", value: summary.openAlerts },
    { key: "lowStockVariants", value: summary.lowStockVariants },
    { key: "outOfStockVariants", value: summary.outOfStockVariants },
  ] as const;

  return (
    <CatalogStack>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {tr("catalog.hub.eyebrow")}
          </p>
          <span className="rounded-full border bg-muted/40 px-2 py-0.5 text-xs font-medium">
            {tr("prototypeBadge")}
          </span>
          {readOnly ? (
            <span className="text-xs text-muted-foreground">{tr("catalog.state.readOnly")}</span>
          ) : null}
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{tr("catalog.hub.title")}</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">{tr("catalog.hub.intro")}</p>
        <p className="max-w-3xl text-xs text-muted-foreground">{tr("catalog.hub.prototypeNote")}</p>
      </header>

      <CatalogScenarioNotice scenario={scenario} refreshHref={catalogAreaHref(locale, "overview")} />

      {inlineScenario ? (
        <AdminInlineState
          kind="alerts"
          locale={locale}
          scenario={inlineScenario}
          onRetry={() => window.location.assign(catalogAreaHref(locale, "overview"))}
        />
      ) : (
        <>
          <section className="space-y-3" aria-labelledby="catalog-summary-title">
            <h2 id="catalog-summary-title" className="text-base font-semibold">
              {tr("catalog.hub.summaryTitle")}
            </h2>
            <ResponsiveGrid>
              {cards.map((card) => (
                <CardShell key={card.key}>
                  <CardContent className="space-y-2">
                    <p className="text-xs text-muted-foreground">{tr(`catalog.hub.cards.${card.key}`)}</p>
                    <p className="text-2xl font-semibold tabular-nums">{card.value}</p>
                  </CardContent>
                </CardShell>
              ))}
            </ResponsiveGrid>
          </section>

          <section className="space-y-3" aria-label={tr("catalog.hub.linksTitle")}>
            <CatalogSectionHeader
              title={tr("catalog.hub.linksTitle")}
              description={tr("catalog.hub.linksDescription")}
            />
            <ResponsiveGrid>
              {areas.map((area) => {
                const Icon = AREA_ICONS[area];
                return (
                  <Link
                    key={area}
                    href={catalogAreaHref(locale, area)}
                    className="group rounded-2xl border bg-card p-4 shadow-sm transition hover:border-primary/40 hover:bg-muted/40"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <Icon className="size-5 text-muted-foreground" aria-hidden="true" />
                      <ArrowRight className="size-4 text-muted-foreground transition group-hover:translate-x-0.5" aria-hidden="true" />
                    </div>
                    <p className="mt-4 text-sm font-semibold">{tr(`catalog.area.${area}.label`)}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {tr(`catalog.area.${area}.description`)}
                    </p>
                  </Link>
                );
              })}
            </ResponsiveGrid>
            {areas.length === 0 ? (
              <p className="text-sm text-muted-foreground">{tr("catalog.hub.noAreas")}</p>
            ) : null}
          </section>

          <section className="space-y-3" aria-labelledby="catalog-attention-title">
            <h2 id="catalog-attention-title" className="text-base font-semibold">
              {tr("catalog.hub.attentionTitle")}
            </h2>
            {attention.length === 0 ? (
              <EmptyState title={tr("catalog.hub.attentionEmpty")} />
            ) : (
              <CardShell className="overflow-hidden">
                <ul className="divide-y">
                  {attention.slice(0, 6).map((variant) => (
                    <li key={variant.id} className="flex flex-col gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <p className="font-medium">{variant.sku}</p>
                        <p className="text-xs text-muted-foreground">{tr("catalog.hub.stockLabel")}: {variant.stock}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <CatalogStockChip variant={variant} />
                        {canAccessCatalogArea(roleKey, "products") ? (
                          <Link
                            href={catalogDetailHref(locale, variant.productId)}
                            className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
                          >
                            {tr("catalog.hub.openProduct")}
                          </Link>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </CardShell>
            )}
          </section>

          <section className="space-y-3" aria-labelledby="catalog-activity-title">
            <h2 id="catalog-activity-title" className="text-base font-semibold">
              {tr("catalog.hub.activityTitle")}
            </h2>
            <CatalogActivityList events={activity} locale={locale} />
          </section>
        </>
      )}
    </CatalogStack>
  );
}
