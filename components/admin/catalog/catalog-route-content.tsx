import { getLocale } from "next-intl/server";
import type { Locale } from "@/lib/i18n/routing";
import { CatalogHubView } from "./CatalogHubView";
import { CatalogCategoriesView } from "./CatalogCategoriesView";
import { CatalogProductsView } from "./CatalogProductsView";
import { CatalogProductDetailView } from "./CatalogProductDetailView";
import { CatalogProcurementView } from "./CatalogProcurementView";
import { CatalogInventoryView } from "./CatalogInventoryView";
import { CatalogAreaGate } from "./catalog-ui";
import {
  parseCatalogRouteQuery,
  type CatalogSearchParams,
} from "./catalog-route-helpers";

export async function CatalogHubRouteContent({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const locale = (await getLocale()) as Locale;
  const query = parseCatalogRouteQuery(await searchParams);
  return (
    <CatalogAreaGate locale={locale} area="overview">
      <CatalogHubView locale={locale} scenario={query.scenario} />
    </CatalogAreaGate>
  );
}

export async function CatalogCategoriesRouteContent({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const locale = (await getLocale()) as Locale;
  const query = parseCatalogRouteQuery(await searchParams);

  return (
    <CatalogAreaGate locale={locale} area="categories">
      <CatalogCategoriesView
        locale={locale}
        scenario={query.scenario}
        filter={query.filter}
        sort={query.sort}
        page={query.page}
      />
    </CatalogAreaGate>
  );
}

export async function CatalogProductsRouteContent({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const locale = (await getLocale()) as Locale;
  const query = parseCatalogRouteQuery(await searchParams);

  return (
    <CatalogAreaGate locale={locale} area="products">
      <CatalogProductsView
        locale={locale}
        scenario={query.scenario}
        filter={query.filter}
        sort={query.sort}
        page={query.page}
      />
    </CatalogAreaGate>
  );
}

export async function CatalogProductDetailRouteContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<CatalogSearchParams>;
}) {
  const locale = (await getLocale()) as Locale;
  const { id } = await params;
  const query = parseCatalogRouteQuery(await searchParams);

  return (
    <CatalogAreaGate locale={locale} area="products">
      <CatalogProductDetailView
        locale={locale}
        id={id}
        scenario={query.scenario}
        filter={query.filter}
        sort={query.sort}
        page={query.page}
      />
    </CatalogAreaGate>
  );
}

export async function CatalogProcurementRouteContent({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const locale = (await getLocale()) as Locale;
  const query = parseCatalogRouteQuery(await searchParams);

  return (
    <CatalogAreaGate locale={locale} area="procurement">
      <CatalogProcurementView
        locale={locale}
        scenario={query.scenario}
        filter={query.filter}
        sort={query.sort}
        page={query.page}
      />
    </CatalogAreaGate>
  );
}

export async function CatalogInventoryRouteContent({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const locale = (await getLocale()) as Locale;
  const query = parseCatalogRouteQuery(await searchParams);

  return (
    <CatalogAreaGate locale={locale} area="inventory">
      <CatalogInventoryView
        locale={locale}
        scenario={query.scenario}
        filter={query.filter}
        sort={query.sort}
        page={query.page}
      />
    </CatalogAreaGate>
  );
}
