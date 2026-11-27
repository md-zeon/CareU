import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import { SellerInventoryDetailView, SellerPrototypePage } from "@/components/seller";
import type { Locale } from "@/lib/i18n/routing";
import { sellerNoIndexMetadata } from "@/lib/seller/seo";

export const metadata: Metadata = sellerNoIndexMetadata();
export const instant = false;

type InventoryDetailParams = Promise<{ id: string }>;
type InventoryDetailSearchParams = Promise<{ scenario?: string | string[] | undefined }>;

export default function SellerInventoryDetailPage({
  params,
  searchParams,
}: {
  params: InventoryDetailParams;
  searchParams: InventoryDetailSearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <SellerInventoryDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function SellerInventoryDetailContent({
  params,
  searchParams,
}: {
  params: InventoryDetailParams;
  searchParams: InventoryDetailSearchParams;
}) {
  const locale = (await getLocale()) as Locale;
  const { id } = await params;
  const { scenario } = await searchParams;
  return (
    <SellerPrototypePage locale={locale}>
      <SellerInventoryDetailView locale={locale} inventoryId={id} scenario={scenario} />
    </SellerPrototypePage>
  );
}
