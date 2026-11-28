import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import {
  catalogFixtureProducts,
  parseCatalogFilter,
  parseCatalogPage,
  parseCatalogScenario,
  parseCatalogSort,
  type CatalogAreaId,
  type CatalogScenario,
  type CatalogSort,
  type CatalogStatusFilter,
} from "@/lib/mock/platform-admin/catalog";

export type CatalogSearchParams = {
  scenario?: string | string[] | undefined;
  filter?: string | string[] | undefined;
  sort?: string | string[] | undefined;
  page?: string | string[] | undefined;
};

export type CatalogParsedQuery = {
  scenario: CatalogScenario;
  filter: CatalogStatusFilter;
  sort: CatalogSort;
  page: number;
};

export function parseCatalogRouteQuery(query: CatalogSearchParams): CatalogParsedQuery {
  return {
    scenario: parseCatalogScenario(query.scenario),
    filter: parseCatalogFilter(query.filter),
    sort: parseCatalogSort(query.sort),
    page: parseCatalogPage(query.page),
  };
}

type CatalogMetadataOptions = {
  titleKey: string;
  descriptionKey: string;
  subjectLabel?: string;
};

async function catalogMetadata({
  titleKey,
  descriptionKey,
  subjectLabel,
}: CatalogMetadataOptions): Promise<Metadata> {
  const t = await getTranslations("Admin");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);

  return {
    title: subjectLabel ?? tr(titleKey),
    description: tr(descriptionKey),
    robots: { index: false, follow: false },
  };
}

export function catalogHubMetadata(): Promise<Metadata> {
  return catalogMetadata({
    titleKey: "catalog.hub.title",
    descriptionKey: "catalog.hub.intro",
  });
}

export function catalogAreaMetadata(area: CatalogAreaId): Promise<Metadata> {
  return catalogMetadata({
    titleKey: `catalog.${area}.title`,
    descriptionKey: `catalog.${area}.intro`,
  });
}

export async function catalogProductDetailMetadata(id: string): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const product = catalogFixtureProducts.find((item) => item.id === id);
  const label = product
    ? locale === "bn"
      ? product.name.bn
      : product.name.en
    : undefined;

  return catalogMetadata({
    titleKey: "catalog.products.title",
    descriptionKey: "catalog.products.intro",
    subjectLabel: label,
  });
}

export function CatalogRouteSuspense({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}
