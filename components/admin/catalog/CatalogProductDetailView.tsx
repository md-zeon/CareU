"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ImageIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CardShell, CardContent, DetailShell, Stack } from "@/components/storefront/primitives";
import { EmptyState, ErrorState, LoadingState } from "@/components/storefront/states/StateBlocks";
import type { Locale } from "@/lib/i18n/routing";
import {
  getActivePrice,
  getMovementsForVariant,
  getPricesForVariant,
  type CatalogReasonCode,
  type CatalogScenario,
  type CatalogSort,
  type CatalogStatusFilter,
  type PriceRecord,
  type ProductVariant,
  type StockMovement,
} from "@/lib/mock/platform-admin/catalog";
import {
  useCatalogActions,
  useCatalogPersonaId,
  useCatalogStateData,
} from "@/lib/store/admin/catalog-hooks";
import type { CatalogError } from "@/lib/store/admin/catalog-types";
import {
  CatalogActor,
  CatalogFeedback,
  CatalogPolicyNote,
  CatalogReasonSelect,
  CatalogScenarioNotice,
  CatalogSectionHeader,
  CatalogStack,
  CatalogStatusChip,
  CatalogStockChip,
  catalogMoney,
  catalogQueryHref,
  catalogText,
  useCatalogActionAllowed,
  useCatalogT,
} from "./catalog-ui";

type Query = {
  scenario: CatalogScenario;
  filter: CatalogStatusFilter;
  sort: CatalogSort;
  page: number;
};

export function CatalogProductDetailView({
  locale,
  id,
  scenario,
  filter,
  sort,
  page,
}: Query & { locale: Locale; id: string }) {
  const tr = useCatalogT();
  const data = useCatalogStateData();
  const product = data.products.find((item) => item.id === id);
  const query = { scenario, filter, sort, page };
  const backHref = catalogQueryHref(locale, "/admin/catalog/products", query);

  if (scenario === "loading") {
    return <LoadingState title={tr("catalog.state.loading")} rows={5} />;
  }
  if (scenario === "error") {
    return <ErrorState title={tr("catalog.state.errorTitle")} />;
  }
  if (scenario === "empty") {
    return <EmptyState title={tr("catalog.state.emptyTitle")} message={tr("catalog.state.emptyMessage")} />;
  }
  if (!product) {
    return <EmptyState title={tr("catalog.products.notFoundTitle")} message={tr("catalog.products.notFoundMessage")} />;
  }

  const variants = data.variants.filter((variant) => product.variantIds.includes(variant.id));
  const category = data.categories.find((item) => item.id === product.categoryId);
  const refreshHref = catalogQueryHref(locale, `/admin/catalog/products/${product.id}`, {
    filter,
    sort,
    page,
  });

  return (
    <CatalogStack>
      <Link
        href={backHref}
        className="inline-flex w-fit items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        {tr("catalog.products.backToList")}
      </Link>

      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {tr("catalog.productDetail.eyebrow")}
          </p>
          <CatalogPolicyNote kind="commission" />
          <CatalogPolicyNote kind="tax" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{catalogText(product.name, locale)}</h1>
          <CatalogStatusChip status={product.status} />
        </div>
        <p className="max-w-3xl text-sm text-muted-foreground">
          {category ? catalogText(category.name, locale) : tr("catalog.products.unknownCategory")}
        </p>
      </header>

      <CatalogScenarioNotice scenario={scenario} refreshHref={refreshHref} />

      <DetailShell>
        <Stack className="gap-4">
          <CardShell>
            <CardContent className="space-y-4">
              <CatalogSectionHeader
                title={tr("catalog.productDetail.mediaTitle")}
                description={catalogText(product.mediaLabel, locale)}
              />
              <div className="grid gap-3 sm:grid-cols-3">
                {[0, 1, 2].map((slot) => (
                  <div
                    key={slot}
                    className="flex aspect-square items-center justify-center rounded-xl border bg-muted/30 text-muted-foreground"
                  >
                    <ImageIcon className="size-6" aria-hidden="true" />
                    <span className="sr-only">{catalogText(product.mediaLabel, locale)}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">{tr("catalog.productDetail.mediaNote")}</p>
            </CardContent>
          </CardShell>

          <CardShell>
            <CardContent className="space-y-3">
              <h2 className="text-sm font-semibold">{tr("catalog.productDetail.variantsTitle")}</h2>
              <ul className="divide-y rounded-lg border">
                {variants.map((variant) => {
                  const activePrice = getActivePrice(data.prices, variant.id);
                  return (
                    <li key={variant.id} className="flex flex-col gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <p className="font-medium">{catalogText(variant.name, locale)}</p>
                        <p className="font-mono text-xs">{variant.sku}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium tabular-nums">
                          {activePrice ? catalogMoney(activePrice.amountPoisha, locale) : tr("catalog.products.noActivePrice")}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {tr("catalog.productDetail.stockLabel")}: {variant.stock}
                        </span>
                        <CatalogStockChip variant={variant} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </CardShell>
        </Stack>

        <Stack className="gap-4">
          <CardShell>
            <CardContent className="space-y-3">
              <h2 className="text-sm font-semibold">{tr("catalog.productDetail.priceEditorTitle")}</h2>
              {variants.length === 0 ? (
                <p className="text-sm text-muted-foreground">{tr("catalog.productDetail.noVariants")}</p>
              ) : (
                <VariantPricePanel
                  key={`${product.id}-${scenario}`}
                  locale={locale}
                  scenario={scenario}
                  variants={variants}
                  prices={data.prices}
                  movements={data.movements}
                />
              )}
            </CardContent>
          </CardShell>

          <CardShell>
            <CardContent className="space-y-3">
              <h2 className="text-sm font-semibold">{tr("catalog.productDetail.policyTitle")}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {tr("catalog.productDetail.policyNote")}
              </p>
              <div className="flex flex-wrap gap-2">
                <CatalogPolicyNote kind="commission" />
                <CatalogPolicyNote kind="tax" />
                <CatalogPolicyNote kind="pending" />
                <CatalogPolicyNote kind="firstParty" />
              </div>
            </CardContent>
          </CardShell>
        </Stack>
      </DetailShell>
    </CatalogStack>
  );
}

function VariantPricePanel({
  locale,
  scenario,
  variants,
  prices,
  movements,
}: {
  locale: Locale;
  scenario: CatalogScenario;
  variants: readonly ProductVariant[];
  prices: readonly PriceRecord[];
  movements: readonly StockMovement[];
}) {
  const tr = useCatalogT();
  const personaId = useCatalogPersonaId();
  const actions = useCatalogActions();
  const canSetPrice = useCatalogActionAllowed("set_price");
  const [variantId, setVariantId] = useState(variants[0]?.id ?? "");
  const [amountBdt, setAmountBdt] = useState("");
  const [reasonCode, setReasonCode] = useState<CatalogReasonCode | "">("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<CatalogError | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const variant = variants.find((item) => item.id === variantId) ?? variants[0];
  if (!variant) return null;
  const activePrice = getActivePrice(prices, variant.id);
  const history = getPricesForVariant(prices, variant.id)
    .filter((price) => price.status === "superseded")
    .slice(0, 4);
  const variantMovements = getMovementsForVariant(movements, variant.id).slice(0, 5);

  function submit() {
    if (!personaId) return;
    const result = actions.setPrice(
      {
        locale,
        variantId: variant.id,
        amountBdt,
        reasonCode: reasonCode as CatalogReasonCode,
        note,
        stale: scenario === "stale",
      },
      personaId,
    );
    if (!result.ok) {
      setError(result.error);
      setSuccess(null);
      return;
    }
    setError(null);
    setSuccess(tr("catalog.productDetail.priceSaved"));
    setAmountBdt("");
    setReasonCode("");
    setNote("");
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border bg-muted/30 p-3 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs">{variant.sku}</span>
          <span className="font-medium tabular-nums">
            {activePrice ? catalogMoney(activePrice.amountPoisha, locale) : tr("catalog.products.noActivePrice")}
          </span>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {activePrice ? catalogText(activePrice.createdAtLabel, locale) : tr("catalog.productDetail.noPriceDate")}
        </p>
      </div>

      <CatalogFeedback
        error={error ?? undefined}
        successMessage={success ?? undefined}
        onRetry={error ? submit : undefined}
        onCancel={error ? () => setError(null) : undefined}
      />

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label className="block space-y-1">
          <span className="block text-xs font-medium text-muted-foreground">{tr("catalog.fields.variantId")}</span>
          <select
            value={variant.id}
            onChange={(event) => {
              setVariantId(event.target.value);
              setError(null);
              setSuccess(null);
            }}
            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
          >
            {variants.map((item) => (
              <option key={item.id} value={item.id}>
                {catalogText(item.name, locale)} · {item.sku}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1">
          <span className="block text-xs font-medium text-muted-foreground">{tr("catalog.fields.amountBdt")}</span>
          <input
            inputMode="numeric"
            value={amountBdt}
            onChange={(event) => setAmountBdt(event.target.value)}
            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            placeholder={tr("catalog.productDetail.amountPlaceholder")}
          />
        </label>

        <CatalogReasonSelect action="set_price" value={reasonCode} onChange={setReasonCode} />

        <label className="block space-y-1">
          <span className="block text-xs font-medium text-muted-foreground">{tr("catalog.fields.note")}</span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={3}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </label>

        <button
          type="submit"
          disabled={!canSetPrice}
          className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {tr("catalog.productDetail.savePrice")}
        </button>
        {!canSetPrice ? (
          <p className="text-xs text-muted-foreground">{tr("catalog.form.readOnly")}</p>
        ) : null}
      </form>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">{tr("catalog.productDetail.historyTitle")}</h3>
        {history.length === 0 ? (
          <p className="text-xs text-muted-foreground">{tr("catalog.productDetail.noHistory")}</p>
        ) : (
          <ul className="space-y-2">
            {history.map((price) => (
              <li key={price.id} className="flex flex-col gap-1 rounded-lg border p-3 text-xs sm:flex-row sm:items-center sm:justify-between">
                <span className="font-medium tabular-nums">{catalogMoney(price.amountPoisha, locale)}</span>
                <span className="text-muted-foreground">
                  {catalogText(price.createdAtLabel, locale)} · <CatalogActor personaId={price.actorPersonaId} />
                </span>
                <Badge variant="outline" className="w-fit font-normal">
                  {tr(`catalog.reason.${price.reasonCode}`)}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">{tr("catalog.productDetail.stockHistoryTitle")}</h3>
        {variantMovements.length === 0 ? (
          <p className="text-xs text-muted-foreground">{tr("catalog.productDetail.noStockHistory")}</p>
        ) : (
          <ul className="space-y-2">
            {variantMovements.map((movement) => (
              <li key={movement.id} className="flex flex-col gap-1 rounded-lg border p-3 text-xs sm:flex-row sm:items-center sm:justify-between">
                <span className="font-medium tabular-nums">
                  {movement.quantity > 0 ? `+${movement.quantity}` : movement.quantity}
                </span>
                <span className="text-muted-foreground">
                  {tr(`catalog.status.${movement.reason}`)} · {catalogText(movement.createdAtLabel, locale)}
                </span>
                <CatalogActor personaId={movement.actorPersonaId} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
