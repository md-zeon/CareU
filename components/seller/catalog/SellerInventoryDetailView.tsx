"use client";

import { useCallback, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { pickText, withLocale } from "@/components/storefront/home/home-utils";
import { CardContent, CardHeader, CardShell, DetailShell, Stack } from "@/components/storefront/primitives";
import { FormField, InlineHint, SuccessState } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import { mockListings, mockProducts, mockVariants } from "@/lib/mock/catalog";
import { findById } from "@/lib/mock/types";
import { getSellerScenario, mockInventoryViews } from "@/lib/mock/seller";
import { createStockDeltaSchema, type SellerCatalogValidationMessages } from "@/lib/store/seller/catalog-schemas";
import {
  useCanEditSellerCatalog,
  useSellerCatalogAccess,
  useSellerCatalogActions,
  useSellerCatalogStockQuantity,
} from "@/lib/store/seller/catalog-hooks";
import { useSellerPersonaId } from "@/lib/store/seller/hooks";
import { useSellerShopId } from "@/lib/store/seller/shop-hooks";
import { SellerPageHeader } from "../SellerShell";
import { SellerFirstPartyNotice } from "../SellerFirstPartyNotice";
import { SellerNotFoundState, SellerScenarioState } from "../SellerScenarioState";
import { formatMoney, type CatalogTranslator } from "./catalog-helpers";

export function SellerInventoryDetailView({
  locale,
  inventoryId,
  scenario,
}: {
  locale: Locale;
  inventoryId: string;
  scenario?: string | string[] | null;
}) {
  const t = useTranslations("Seller");
  const tr: CatalogTranslator = useCallback((key: string) => t(key as Parameters<typeof t>[0]), [t]);
  const shopId = useSellerShopId();
  const personaId = useSellerPersonaId();
  const canEdit = useCanEditSellerCatalog();
  const access = useSellerCatalogAccess();
  const { adjustStock } = useSellerCatalogActions();
  const [errorDismissed, setErrorDismissed] = useState(false);
  const [deltaInput, setDeltaInput] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  const [adjusted, setAdjusted] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const requestedScenario = getSellerScenario(scenario);
  const activeScenario = errorDismissed && requestedScenario === "error" ? "default" : requestedScenario;
  const view = shopId
    ? mockInventoryViews.find((item) => item.id === inventoryId && item.shopId === shopId) ?? null
    : null;
  const available = useSellerCatalogStockQuantity(inventoryId, view?.availableQuantity ?? 0);

  const validationMessages = useMemo<SellerCatalogValidationMessages>(
    () => ({
      titleRequired: tr("validation.catalogTitleRequired"),
      titleMax: tr("validation.catalogTitleMax"),
      slugRequired: tr("validation.catalogSlugRequired"),
      slugPattern: tr("validation.catalogSlugPattern"),
      descriptionRequired: tr("validation.catalogDescriptionRequired"),
      categoryRequired: tr("validation.catalogCategoryRequired"),
      skuRequired: tr("validation.catalogSkuRequired"),
      variantTitleRequired: tr("validation.catalogVariantTitleRequired"),
      priceRequired: tr("validation.catalogPriceRequired"),
      pricePattern: tr("validation.catalogPricePattern"),
      stockRequired: tr("validation.catalogStockRequired"),
      stockPattern: tr("validation.catalogStockPattern"),
      variantsRequired: tr("validation.catalogVariantsRequired"),
      invalidProductKind: tr("validation.catalogProductKindInvalid"),
      invalidReviewState: tr("validation.catalogReviewStateInvalid"),
      stockDeltaRequired: tr("validation.stockDeltaRequired"),
      stockDeltaPattern: tr("validation.stockDeltaPattern"),
    }),
    [tr],
  );
  const deltaSchema = useMemo(() => createStockDeltaSchema(validationMessages), [validationMessages]);

  const header = (
    <SellerPageHeader
      eyebrow={tr("inventory.detailEyebrow")}
      title={tr("inventory.detailTitle")}
      description={tr("inventory.detailIntro")}
      actions={
        <Link href={withLocale(locale, "/seller/inventory")} className={buttonVariants({ variant: "outline", size: "sm" })}>
          {tr("inventory.backToList")}
        </Link>
      }
    />
  );

  const submitAdjustment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!personaId || !canEdit || !view) return;
    setBusy(true);
    setFailure(null);
    setAdjusted(null);
    const parsed = deltaSchema.safeParse(Number(deltaInput));
    if (!parsed.success) {
      setFailure(tr("catalog.stock.invalidDelta"));
      setBusy(false);
      return;
    }
    const result = adjustStock(personaId, view.id, parsed.data);
    if (!result.ok) {
      setFailure(tr(result.error.messageKey));
      setBusy(false);
      return;
    }
    setAdjusted(result.data);
    setDeltaInput("");
    setBusy(false);
  };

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

  if (activeScenario === "empty") {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="empty" rows={5} />
      </div>
    );
  }

  if (!view) {
    return (
      <div className="space-y-6">
        {header}
        <SellerNotFoundState />
      </div>
    );
  }

  const listing = findById(mockListings, view.listingId);
  const product = listing ? findById(mockProducts, listing.productId) : null;
  const variant = view.variantId ? findById(mockVariants, view.variantId) : null;
  const title = product ? pickText(product.title, locale) : view.listingId;

  return (
    <div className="space-y-6">
      {header}
      {access === "first_party" ? (
        <SellerFirstPartyNotice locale={locale} body={tr("inventory.firstPartyNote")} />
      ) : null}
      {activeScenario === "success" ? (
        <SuccessState title={tr("states.successTitle")} message={tr("states.successMessage")} />
      ) : null}

      <DetailShell>
        <div className="space-y-4">
          <CardShell>
            <CardHeader className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold">{title}</h2>
                {variant ? <Badge variant="outline">{variant.sku}</Badge> : <Badge variant="outline">{tr("inventory.noVariantSku")}</Badge>}
                {view.lowStock ? (
                  <Badge variant="secondary">{tr("inventory.lowStockLabel")}</Badge>
                ) : (
                  <Badge variant="outline">{tr("inventory.normalStockLabel")}</Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                {tr("inventory.listingLabel")}: {view.listingId}
                {listing ? ` · ${formatMoney(listing.priceBdt, locale)}` : ""}
              </p>
            </CardHeader>
            <CardContent>
              <Stack>
                {canEdit ? null : <InlineHint>{tr("inventory.readOnlyNote")}</InlineHint>}
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1 rounded-xl border bg-muted/30 p-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {tr("inventory.availableQuantityLabel")}
                    </p>
                    <p className="text-lg font-semibold">{view.availableQuantity}</p>
                  </div>
                  <div className="space-y-1 rounded-xl border bg-muted/30 p-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {tr("inventory.reservedQuantityLabel")}
                    </p>
                    <p className="text-lg font-semibold">{view.reservedQuantity}</p>
                  </div>
                  <div className="space-y-1 rounded-xl border bg-muted/30 p-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {tr("inventory.simulatedAvailableLabel")}
                    </p>
                    <p className="text-lg font-semibold">{available}</p>
                  </div>
                </div>
                <div className="space-y-1 rounded-xl border bg-muted/30 p-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    {tr("inventory.movementTitle")}
                  </p>
                  <p className="text-sm leading-relaxed">{pickText(view.movementSummary, locale)}</p>
                </div>
                <InlineHint>{tr("inventory.noWriteNote")}</InlineHint>
              </Stack>
            </CardContent>
          </CardShell>

          {canEdit ? (
            <CardShell>
              <CardHeader className="space-y-1">
                <h3 className="text-base font-semibold">{tr("inventory.adjustmentTitle")}</h3>
                <p className="text-sm text-muted-foreground">{tr("inventory.adjustmentIntro")}</p>
              </CardHeader>
              <CardContent>
                <form className="space-y-4" noValidate onSubmit={submitAdjustment}>
                  {failure ? <InlineHint tone="error">{failure}</InlineHint> : null}
                  {adjusted === null ? null : (
                    <SuccessState title={tr("inventory.adjustedTitle")} message={`${tr("inventory.adjustedMessage")}: ${adjusted}`} />
                  )}
                  <FormField
                    label={tr("inventory.adjustmentLabel")}
                    htmlFor="inventory-delta"
                    help={tr("inventory.adjustmentHelp")}
                    error={failure ?? undefined}
                  >
                    <input
                      id="inventory-delta"
                      type="number"
                      step="1"
                      value={deltaInput}
                      onChange={(event) => {
                        setDeltaInput(event.target.value);
                        setFailure(null);
                      }}
                      aria-invalid={Boolean(failure)}
                      className={cn(
                        "h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
                        failure && "border-destructive",
                      )}
                    />
                  </FormField>
                  <button type="submit" className={buttonVariants({ size: "sm" })} disabled={busy}>
                    {busy ? tr("inventory.adjusting") : tr("inventory.adjustAction")}
                  </button>
                </form>
              </CardContent>
            </CardShell>
          ) : null}
        </div>
      </DetailShell>
    </div>
  );
}
