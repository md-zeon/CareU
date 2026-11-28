import type { Metadata } from "next";
import { CatalogProductsRouteContent } from "@/components/admin/catalog/catalog-route-content";
import {
  catalogAreaMetadata,
  CatalogRouteSuspense,
  type CatalogSearchParams,
} from "@/components/admin/catalog/catalog-route-helpers";

export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return catalogAreaMetadata("products");
}

export default function CatalogProductsPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  return (
    <CatalogRouteSuspense>
      <CatalogProductsRouteContent searchParams={searchParams} />
    </CatalogRouteSuspense>
  );
}
