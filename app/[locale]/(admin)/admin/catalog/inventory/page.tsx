import type { Metadata } from "next";
import { CatalogInventoryRouteContent } from "@/components/admin/catalog/catalog-route-content";
import {
  catalogAreaMetadata,
  CatalogRouteSuspense,
  type CatalogSearchParams,
} from "@/components/admin/catalog/catalog-route-helpers";

export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return catalogAreaMetadata("inventory");
}

export default function CatalogInventoryPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  return (
    <CatalogRouteSuspense>
      <CatalogInventoryRouteContent searchParams={searchParams} />
    </CatalogRouteSuspense>
  );
}
