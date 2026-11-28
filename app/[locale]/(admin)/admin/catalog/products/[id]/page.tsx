import type { Metadata } from "next";
import { CatalogProductDetailRouteContent } from "@/components/admin/catalog/catalog-route-content";
import {
  catalogProductDetailMetadata,
  CatalogRouteSuspense,
  type CatalogSearchParams,
} from "@/components/admin/catalog/catalog-route-helpers";

export const instant = false;

type DetailParams = Promise<{ id: string }>;

export async function generateMetadata({
  params,
}: {
  params: DetailParams;
}): Promise<Metadata> {
  const { id } = await params;
  return catalogProductDetailMetadata(id);
}

export default function CatalogProductDetailPage({
  params,
  searchParams,
}: {
  params: DetailParams;
  searchParams: Promise<CatalogSearchParams>;
}) {
  return (
    <CatalogRouteSuspense>
      <CatalogProductDetailRouteContent params={params} searchParams={searchParams} />
    </CatalogRouteSuspense>
  );
}
