import type { Metadata } from "next";
import { CatalogCategoriesRouteContent } from "@/components/admin/catalog/catalog-route-content";
import {
  catalogAreaMetadata,
  CatalogRouteSuspense,
  type CatalogSearchParams,
} from "@/components/admin/catalog/catalog-route-helpers";

export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return catalogAreaMetadata("categories");
}

export default function CatalogCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  return (
    <CatalogRouteSuspense>
      <CatalogCategoriesRouteContent searchParams={searchParams} />
    </CatalogRouteSuspense>
  );
}
