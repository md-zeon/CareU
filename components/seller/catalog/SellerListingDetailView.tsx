"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { withLocale } from "@/components/storefront/home/home-utils";
import { CardContent, CardHeader, CardShell, Stack } from "@/components/storefront/primitives";
import { InlineHint, SuccessState } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import {
  getMockMediaPlaceholders,
  getMockSellerListingById,
  mockProducts,
  mockVariants,
} from "@/lib/mock/catalog";
import { findById } from "@/lib/mock/types";
import { getSellerScenario } from "@/lib/mock/seller";
import { mockInventoryViews } from "@/lib/mock/seller";
import { useCanEditSellerCatalog, useSellerCatalogStore } from "@/lib/store/seller/catalog-hooks";
import { useSellerPersonaId } from "@/lib/store/seller/hooks";
import { useSellerShopId } from "@/lib/store/seller/shop-hooks";
import { SellerPageHeader } from "../SellerShell";
import { SellerNotFoundState, SellerScenarioState } from "../SellerScenarioState";
import { draftFromListing, displayListingStatus, type CatalogTranslator } from "./catalog-helpers";
import { ProductEditor } from "./ProductEditor";

export function SellerListingDetailView({
  locale,
  listingId,
  scenario,
}: {
  locale: Locale;
  listingId: string;
  scenario?: string | string[] | null;
}) {
  const t = useTranslations("Seller");
  const tr: CatalogTranslator = useCallback((key: string) => t(key as Parameters<typeof t>[0]), [t]);
  const shopId = useSellerShopId();
  const personaId = useSellerPersonaId();
  const canEdit = useCanEditSellerCatalog();
  const drafts = useSellerCatalogStore((state) => state.drafts);
  const [errorDismissed, setErrorDismissed] = useState(false);
  const requestedScenario = getSellerScenario(scenario);
  const activeScenario = errorDismissed && requestedScenario === "error" ? "default" : requestedScenario;
  const result = getMockSellerListingById(listingId, { scenario: activeScenario });
  const listing = result.data;
  const scopedListing = listing && listing.shopId === shopId ? listing : null;
  const product = scopedListing ? findById(mockProducts, scopedListing.productId) : null;
  const variants = scopedListing
    ? mockVariants.filter((variant) => variant.productId === scopedListing.productId)
    : [];
  const savedDraft = drafts.find((item) => item.listingId === listingId) ?? null;

  const header = (
    <SellerPageHeader
      eyebrow={tr("catalog.detailEyebrow")}
      title={tr("catalog.detailTitle")}
      description={tr("catalog.detailIntro")}
      actions={
        <Link href={withLocale(locale, "/seller/listings")} className={buttonVariants({ variant: "outline", size: "sm" })}>
          {tr("catalog.backToListings")}
        </Link>
      }
    />
  );

  if (!shopId || !personaId || activeScenario === "loading") {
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

  if (!scopedListing || !product) {
    return (
      <div className="space-y-6">
        {header}
        <SellerNotFoundState />
      </div>
    );
  }

  const stocksByVariantId: Record<string, number> = {};
  for (const view of mockInventoryViews) {
    if (view.listingId === scopedListing.id && view.variantId) {
      stocksByVariantId[view.variantId] = view.availableQuantity;
    }
  }
  const draft = savedDraft ?? draftFromListing(scopedListing, product, variants, locale, stocksByVariantId);
  const mediaResult = getMockMediaPlaceholders(product.id, { scenario: activeScenario });
  const placeholders =
    mediaResult.scenario === "default" || mediaResult.scenario === "success" ? mediaResult.data : [];
  const status = displayListingStatus(scopedListing, savedDraft);
  const reviewNotes = [
    scopedListing.moderationNote
      ? locale === "bn" ? scopedListing.moderationNote.bn : scopedListing.moderationNote.en
      : null,
    tr(`catalog.reviewNotes.${draft.reviewState}`),
  ].filter((note): note is string => Boolean(note));

  return (
    <div className="space-y-6">
      {header}
      {activeScenario === "success" ? <SuccessState title={tr("states.successTitle")} message={tr("states.successMessage")} /> : null}

      <CardShell>
        <CardHeader className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">{draft.title}</h2>
            <Badge variant="secondary">{tr(`catalog.statusLabels.${status}`)}</Badge>
            <Badge variant="outline">{tr(`catalog.reviewLabels.${draft.reviewState}`)}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">{draft.slug}</p>
        </CardHeader>
        <CardContent>
          <Stack>
            {reviewNotes.map((note) => <InlineHint key={note}>{note}</InlineHint>)}
            <InlineHint>{tr("catalog.scopeNote")}</InlineHint>
          </Stack>
        </CardContent>
      </CardShell>

      <ProductEditor locale={locale} draft={draft} placeholders={placeholders} canEdit={canEdit} />
    </div>
  );
}
