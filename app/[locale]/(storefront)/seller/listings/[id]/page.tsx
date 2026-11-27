import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import { SellerListingDetailView, SellerPrototypePage } from "@/components/seller";
import type { Locale } from "@/lib/i18n/routing";
import { sellerNoIndexMetadata } from "@/lib/seller/seo";

export const metadata: Metadata = sellerNoIndexMetadata();
export const instant = false;

type ListingParams = Promise<{ id: string }>;
type ListingSearchParams = Promise<{ scenario?: string | string[] | undefined }>;

export default function SellerListingDetailPage({
  params,
  searchParams,
}: {
  params: ListingParams;
  searchParams: ListingSearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <SellerListingDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function SellerListingDetailContent({
  params,
  searchParams,
}: {
  params: ListingParams;
  searchParams: ListingSearchParams;
}) {
  const locale = (await getLocale()) as Locale;
  const { id } = await params;
  const { scenario } = await searchParams;
  return (
    <SellerPrototypePage locale={locale}>
      <SellerListingDetailView locale={locale} listingId={id} scenario={scenario} />
    </SellerPrototypePage>
  );
}
