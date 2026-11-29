"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { withLocale } from "@/components/storefront/home/home-utils";
import { CardContent, CardHeader, CardShell, ListShell, ListItem } from "@/components/storefront/primitives";
import { SuccessState } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import { mockListings, mockProducts, mockVariants } from "@/lib/mock/catalog";
import { findById } from "@/lib/mock/types";
import {
  getMockInventoryViews,
  getSellerInventoryView,
  getSellerScenario,
  SELLER_INVENTORY_VIEWS,
} from "@/lib/mock/seller";
import { useSellerCatalogAccess, useSellerCatalogStore } from "@/lib/store/seller/catalog-hooks";
import { useSellerShopId } from "@/lib/store/seller/shop-hooks";
import { SellerPageHeader } from "../SellerShell";
import { SellerFirstPartyNotice } from "../SellerFirstPartyNotice";
import { SellerScenarioState } from "../SellerScenarioState";
import type { CatalogTranslator } from "./catalog-helpers";

export function SellerInventoryListView({
  locale,
  scenario,
  view,
}: {
  locale: Locale;
  scenario?: string | string[] | null;
  view?: string | string[] | null;
}) {
  const t = useTranslations("Seller");
  const tr: CatalogTranslator = useCallback((key: string) => t(key as Parameters<typeof t>[0]), [t]);
  const shopId = useSellerShopId();
  const access = useSellerCatalogAccess();
  const stockAdjustments = useSellerCatalogStore((state) => state.stockAdjustments);
  const [errorDismissed, setErrorDismissed] = useState(false);
  const requestedScenario = getSellerScenario(scenario);
  const activeScenario = errorDismissed && requestedScenario === "error" ? "default" : requestedScenario;
  const activeView = getSellerInventoryView(view);

  const header = (
    <SellerPageHeader
      eyebrow={tr("inventory.eyebrow")}
      title={tr("inventory.listTitle")}
      description={tr("inventory.listIntro")}
    />
  );

  const filters = (
    <nav aria-label={tr("inventory.filtersTitle")} className="flex flex-wrap gap-2">
      {SELLER_INVENTORY_VIEWS.map((item) => {
        const href = withLocale(locale, `/seller/inventory?view=${item}`);
        const active = item === activeView;
        return (
          <Link
            key={item}
            href={href}
            aria-current={active ? "page" : undefined}
            className={buttonVariants({ variant: active ? "default" : "outline", size: "sm" })}
          >
            {tr(`inventory.filterLabels.${item}`)}
          </Link>
        );
      })}
    </nav>
  );

  if (!shopId || activeScenario === "loading") {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="loading" rows={6} />
      </div>
    );
  }

  const scoped = getMockInventoryViews(shopId, { scenario: activeScenario, view: activeView });
  const result = scoped.scenario === "default" || scoped.scenario === "success" ? scoped.data : [];

  if (activeScenario === "error") {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="error" rows={6} onRetry={() => setErrorDismissed(true)} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}
      {access === "first_party" ? <SellerFirstPartyNotice locale={locale} body={tr("inventory.firstPartyNote")} /> : null}
      {activeScenario === "success" ? <SuccessState title={tr("states.successTitle")} message={tr("states.successMessage")} /> : null}
      {filters}

      {activeScenario === "empty" || result.length === 0 ? (
        <SellerScenarioState scenario="empty" rows={5} />
      ) : (
        <CardShell>
          <CardHeader>
            <h2 className="text-base font-semibold">{tr("inventory.listSectionTitle")}</h2>
          </CardHeader>
          <CardContent>
            <ListShell>
              {result.map((item) => {
                const listing = findById(mockListings, item.listingId);
                const product = listing ? findById(mockProducts, listing.productId) : null;
                const variant = item.variantId ? findById(mockVariants, item.variantId) : null;
                const title = product ? (locale === "bn" ? product.title.bn : product.title.en) : item.listingId;
                const available = stockAdjustments[item.id] ?? item.availableQuantity;
                return (
                  <ListItem key={item.id}>
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{title}</p>
                        <Badge variant="outline">{variant?.sku ?? tr("catalog.noVariantSku")}</Badge>
                        {item.lowStock ? <Badge variant="secondary">{tr("inventory.lowStockLabel")}</Badge> : null}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {tr("inventory.availableLabel")}: {available} · {tr("inventory.reservedLabel")}: {item.reservedQuantity}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {locale === "bn" ? item.movementSummary.bn : item.movementSummary.en}
                      </p>
                    </div>
                    <Link
                      href={withLocale(locale, `/seller/inventory/${item.id}`)}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      {tr("inventory.viewLine")}
                    </Link>
                  </ListItem>
                );
              })}
            </ListShell>
          </CardContent>
        </CardShell>
      )}
    </div>
  );
}
