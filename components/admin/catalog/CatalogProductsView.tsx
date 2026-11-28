"use client";

import Link from "next/link";
import { ImageIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { CardShell, CardContent } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import {
  getActivePrice,
  getProductPage,
  getStockState,
  type CatalogScenario,
  type CatalogSort,
  type CatalogStatusFilter,
  type CatalogStockState,
  type ProductVariant,
} from "@/lib/mock/platform-admin/catalog";
import { useCatalogStateData } from "@/lib/store/admin/catalog-hooks";
import {
  CatalogFilterSortBar,
  CatalogListState,
  CatalogPagination,
  CatalogPolicyNote,
  CatalogScenarioNotice,
  CatalogStack,
  CatalogStatusChip,
  catalogDetailHref,
  catalogMoney,
  catalogQueryHref,
  catalogText,
  useCatalogT,
} from "./catalog-ui";

type Query = {
  scenario: CatalogScenario;
  filter: CatalogStatusFilter;
  sort: CatalogSort;
  page: number;
};

const stockPriority: Record<CatalogStockState, number> = {
  in_stock: 0,
  low_stock: 1,
  out_of_stock: 2,
};

export function CatalogProductsView({
  locale,
  scenario,
  filter,
  sort,
  page,
}: Query & { locale: Locale }) {
  const tr = useCatalogT();
  const router = useRouter();
  const data = useCatalogStateData();
  const list = getProductPage(data.products, { locale, scenario, filter, sort, page });
  const listData = list.data;
  const path = "/admin/catalog/products";
  const query = { scenario, filter, sort, page: listData?.page ?? page };
  const inlineScenario =
    list.scenario === "loading" || list.scenario === "error" || list.scenario === "empty"
      ? list.scenario
      : null;

  function variantsFor(productId: string): ProductVariant[] {
    const product = data.products.find((item) => item.id === productId);
    return product ? data.variants.filter((variant) => product.variantIds.includes(variant.id)) : [];
  }

  function worstStock(variants: readonly ProductVariant[]): CatalogStockState {
    return variants.reduce<CatalogStockState>((worst, variant) => {
      const state = getStockState(variant);
      return stockPriority[state] > stockPriority[worst] ? state : worst;
    }, "in_stock");
  }

  return (
    <CatalogStack>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {tr("catalog.hub.eyebrow")}
          </p>
          <CatalogPolicyNote kind="commission" />
          <CatalogPolicyNote kind="tax" />
          <CatalogPolicyNote kind="pending" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{tr("catalog.products.title")}</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">{tr("catalog.products.intro")}</p>
      </header>

      <CatalogScenarioNotice scenario={scenario} refreshHref={catalogQueryHref(locale, path, { filter, sort, page })} />
      <CatalogListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />

      {listData && inlineScenario === null ? (
        <>
          <CatalogFilterSortBar
            locale={locale}
            path={path}
            query={query}
            filters={["active", "draft", "inactive"]}
          />

          <CardShell className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[56rem] text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3">{tr("catalog.products.product")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.products.category")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.products.variants")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.products.price")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.products.stock")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.list.status")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.list.actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {listData.rows.map((product) => {
                    const category = data.categories.find((item) => item.id === product.categoryId);
                    const variants = variantsFor(product.id);
                    const activePrices = data.prices.filter(
                      (price) => price.status === "active" && variants.some((variant) => variant.id === price.variantId),
                    );
                    const activeVariants = variants.filter(
                      (variant) => getActivePrice(data.prices, variant.id) !== null,
                    );
                    return (
                      <tr key={product.id} className="align-top hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex size-12 shrink-0 items-center justify-center rounded-lg border bg-muted/30 text-muted-foreground">
                              <ImageIcon className="size-5" aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium">{catalogText(product.name, locale)}</p>
                              <p className="text-xs text-muted-foreground">
                                {catalogText(product.mediaLabel, locale)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {category ? catalogText(category.name, locale) : tr("catalog.products.unknownCategory")}
                        </td>
                        <td className="px-4 py-3">
                          <ul className="space-y-2">
                            {variants.map((variant) => (
                              <li key={variant.id} className="text-xs">
                                <span className="font-mono">{variant.sku}</span>
                                <span className="ml-2 text-muted-foreground">
                                  {catalogText(variant.name, locale)} · {variant.stock}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium tabular-nums">
                            {activeVariants.length === 0
                              ? tr("catalog.products.noActivePrice")
                              : activeVariants.length === 1
                                ? catalogMoney(getActivePrice(data.prices, activeVariants[0]!.id)?.amountPoisha ?? "0", locale)
                                : tr("catalog.products.multiplePrices")}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {tr("catalog.products.activePrices")}: {activePrices.length}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="outline" className="font-normal tabular-nums">
                            {variants.reduce((total, variant) => total + variant.stock, 0)}
                          </Badge>
                          <div className="mt-2"><CatalogStatusChip status={worstStock(variants)} /></div>
                        </td>
                        <td className="px-4 py-3"><CatalogStatusChip status={product.status} /></td>
                        <td className="px-4 py-3">
                          <Link
                            href={catalogDetailHref(locale, product.id)}
                            className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
                          >
                            {tr("catalog.products.managePrice")}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <CardContent className="border-t">
              <CatalogPagination
                locale={locale}
                path={path}
                query={query}
                page={listData.page}
                totalPages={listData.totalPages}
              />
            </CardContent>
          </CardShell>
        </>
      ) : null}
    </CatalogStack>
  );
}
