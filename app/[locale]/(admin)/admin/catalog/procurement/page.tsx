import type { Metadata } from "next";
import { CatalogProcurementRouteContent } from "@/components/admin/catalog/catalog-route-content";
import {
  catalogAreaMetadata,
  CatalogRouteSuspense,
  type CatalogSearchParams,
} from "@/components/admin/catalog/catalog-route-helpers";

export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return catalogAreaMetadata("procurement");
}

export default function CatalogProcurementPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  return (
    <CatalogRouteSuspense>
      <CatalogProcurementRouteContent searchParams={searchParams} />
    </CatalogRouteSuspense>
  );
}
