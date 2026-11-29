"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { withLocale } from "@/components/storefront/home/home-utils";
import { SuccessState } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import type { MockMediaPlaceholder } from "@/lib/mock/catalog";
import { l } from "@/lib/mock/types";
import { getSellerScenario } from "@/lib/mock/seller";
import { useCanEditSellerCatalog, useSellerCatalogStore } from "@/lib/store/seller/catalog-hooks";
import { useSellerShopId } from "@/lib/store/seller/shop-hooks";
import type { SellerCatalogDraftInput } from "@/lib/store/seller/catalog-types";
import { SellerPageHeader } from "../SellerShell";
import { SellerScenarioState } from "../SellerScenarioState";
import type { CatalogTranslator } from "./catalog-helpers";
import { ProductEditor } from "./ProductEditor";

export function SellerListingCreateView({
  locale,
  scenario,
}: {
  locale: Locale;
  scenario?: string | string[] | null;
}) {
  const t = useTranslations("Seller");
  const tr: CatalogTranslator = useCallback((key: string) => t(key as Parameters<typeof t>[0]), [t]);
  const shopId = useSellerShopId();
  const canEdit = useCanEditSellerCatalog();
  const savedDraft = useSellerCatalogStore((state) => state.drafts.find((item) => !item.listingId) ?? null);
  const [generatedDraftId] = useState(() => `draft-new-${Date.now()}`);
  const [errorDismissed, setErrorDismissed] = useState(false);
  const requestedScenario = getSellerScenario(scenario);
  const activeScenario = errorDismissed && requestedScenario === "error" ? "default" : requestedScenario;
  const draftId = savedDraft?.id ?? generatedDraftId;

  const draft = useMemo<SellerCatalogDraftInput>(
    () =>
      savedDraft ?? {
        id: draftId,
        productKind: "simple",
        title: "",
        slug: "",
        description: "",
        categoryId: "",
        brandId: "brand-none",
        attributeKey: "",
        attributeValue: "",
        claimLabel: "",
        mediaAltText: {},
        variants: [{ id: `${draftId}-variant`, sku: "", title: "", pricePoisha: 1, stockQuantity: 0 }],
        reviewState: "draft",
        updatedAt: new Date().toISOString(),
      },
    [draftId, savedDraft],
  );

  const placeholders = useMemo<MockMediaPlaceholder[]>(() => {
    const frontLabel = tr("catalog.mediaNewFrontLabel");
    const frontAlt = tr("catalog.mediaNewFrontAlt");
    const detailLabel = tr("catalog.mediaNewDetailLabel");
    const detailAlt = tr("catalog.mediaNewDetailAlt");
    return [
      {
        id: `${draftId}-primary`,
        productId: draftId,
        slot: "primary",
        label: l(frontLabel, frontLabel),
        altText: l(frontAlt, frontAlt),
        placeholderOnly: true,
      },
      {
        id: `${draftId}-detail`,
        productId: draftId,
        slot: "detail",
        label: l(detailLabel, detailLabel),
        altText: l(detailAlt, detailAlt),
        placeholderOnly: true,
      },
    ];
  }, [draftId, tr]);

  const header = (
    <SellerPageHeader
      eyebrow={tr("catalog.createEyebrow")}
      title={tr("catalog.createTitle")}
      description={tr("catalog.createIntro")}
      actions={
        <Link href={withLocale(locale, "/seller/listings")} className={buttonVariants({ variant: "outline", size: "sm" })}>
          {tr("catalog.backToListings")}
        </Link>
      }
    />
  );

  if (!shopId || activeScenario === "loading") {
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
      {activeScenario === "success" ? <SuccessState title={tr("states.successTitle")} message={tr("states.successMessage")} /> : null}
      <ProductEditor locale={locale} draft={draft} placeholders={placeholders} canEdit={canEdit} />
    </div>
  );
}
