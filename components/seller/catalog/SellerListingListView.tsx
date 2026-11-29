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
import {
  getMockSellerListings,
  mockProducts,
  mockVariants,
} from "@/lib/mock/catalog";
import { findById } from "@/lib/mock/types";
import {
  getSellerListingStatus,
  getSellerScenario,
  SELLER_LISTING_STATUSES,
} from "@/lib/mock/seller";
import { useSellerCatalogAccess, useSellerCatalogStore } from "@/lib/store/seller/catalog-hooks";
import { useSellerShopId } from "@/lib/store/seller/shop-hooks";
import { SellerPageHeader } from "../SellerShell";
import { SellerFirstPartyNotice } from "../SellerFirstPartyNotice";
import { SellerScenarioState } from "../SellerScenarioState";
import { displayListingStatus, formatMoney, type CatalogTranslator } from "./catalog-helpers";

export function SellerListingListView({
  locale,
  scenario,
  status,
}: {
  locale: Locale;
  scenario?: string | string[] | null;
  status?: string | string[] | null;
}) {
  const t = useTranslations("Seller");
  const tr: CatalogTranslator = useCallback((key: string) => t(key as Parameters<typeof t>[0]), [t]);
  const shopId = useSellerShopId();
  const access = useSellerCatalogAccess();
  const drafts = useSellerCatalogStore((state) => state.drafts);
  const [errorDismissed, setErrorDismissed] = useState(false);
  const requestedScenario = getSellerScenario(scenario);
  const activeScenario = errorDismissed && requestedScenario === "error" ? "default" : requestedScenario;
  const activeStatus = getSellerListingStatus(status);
  const result = shopId
    ? getMockSellerListings(shopId, { scenario: activeScenario, status: activeStatus })
    : null;

  const header = (
    <SellerPageHeader
      eyebrow={tr("catalog.eyebrow")}
      title={tr("catalog.listTitle")}
      description={tr("catalog.listIntro")}
      actions={
        <Link href={withLocale(locale, "/seller/listings/new")} className={buttonVariants({ size: "sm" })}>
          {tr("catalog.newAction")}
        </Link>
      }
    />
  );

  const filters = (
    <nav aria-label={tr("catalog.filtersTitle")} className="flex flex-wrap gap-2">
      {SELLER_LISTING_STATUSES.map((item) => {
        const href = withLocale(locale, `/seller/listings?status=${item}`);
        const active = item === activeStatus;
        return (
          <Link
            key={item}
            href={href}
            aria-current={active ? "page" : undefined}
            className={buttonVariants({ variant: active ? "default" : "outline", size: "sm" })}
          >
            {tr(`catalog.filterLabels.${item}`)}
          </Link>
        );
      })}
    </nav>
  );

  if (!shopId || !result || activeScenario === "loading" || !result.data) {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="loading" rows={6} />
      </div>
    );
  }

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
      {access === "first_party" ? <SellerFirstPartyNotice locale={locale} body={tr("catalog.firstPartyNote")} /> : null}
      {activeScenario === "success" ? <SuccessState title={tr("states.successTitle")} message={tr("states.successMessage")} /> : null}
      {filters}

      {activeScenario === "empty" || result.data.length === 0 ? (
        <SellerScenarioState scenario="empty" rows={5} />
      ) : (
        <CardShell>
          <CardHeader>
            <h2 className="text-base font-semibold">{tr("catalog.listSectionTitle")}</h2>
          </CardHeader>
          <CardContent>
            <ListShell>
              {result.data.map((listing) => {
                const product = findById(mockProducts, listing.productId);
                const variant = listing.variantId ? findById(mockVariants, listing.variantId) : null;
                const draft = drafts.find((item) => item.listingId === listing.id) ?? null;
                const title = draft?.title ?? (product ? (locale === "bn" ? product.title.bn : product.title.en) : listing.productId);
                const price = draft?.variants[0]?.pricePoisha ?? listing.priceBdt;
                const status = displayListingStatus(listing, draft);
                return (
                  <ListItem key={listing.id}>
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{title}</p>
                        <Badge variant="secondary">{tr(`catalog.statusLabels.${status}`)}</Badge>
                        <Badge variant="outline">{tr(`catalog.moderationLabels.${listing.moderationState}`)}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {variant?.sku ?? tr("catalog.noVariantSku")} · {formatMoney(price, locale)}
                      </p>
                      {listing.moderationNote ? (
                        <p className="text-sm text-muted-foreground">
                          {locale === "bn" ? listing.moderationNote.bn : listing.moderationNote.en}
                        </p>
                      ) : null}
                    </div>
                    <Link
                      href={withLocale(locale, `/seller/listings/${listing.id}`)}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      {tr("catalog.viewListing")}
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
