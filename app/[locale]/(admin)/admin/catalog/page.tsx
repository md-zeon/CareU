import type { Metadata } from "next";
import { CatalogHubRouteContent } from "@/components/admin/catalog/catalog-route-content";
import {
  catalogHubMetadata,
  CatalogRouteSuspense,
  type CatalogSearchParams,
} from "@/components/admin/catalog/catalog-route-helpers";

export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return catalogHubMetadata();
}

export default function CatalogHubPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  return (
    <CatalogRouteSuspense>
      <CatalogHubRouteContent searchParams={searchParams} />
    </CatalogRouteSuspense>
  );
}
