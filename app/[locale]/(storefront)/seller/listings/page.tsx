import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import { SellerListingListView, SellerPrototypePage } from "@/components/seller";
import type { Locale } from "@/lib/i18n/routing";
import { sellerNoIndexMetadata } from "@/lib/seller/seo";

export const metadata: Metadata = sellerNoIndexMetadata();
export const instant = false;

type ListingsSearchParams = Promise<{
  scenario?: string | string[] | undefined;
  status?: string | string[] | undefined;
}>;

export default function SellerListingsPage({ searchParams }: { searchParams: ListingsSearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <SellerListingsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SellerListingsContent({ searchParams }: { searchParams: ListingsSearchParams }) {
  const locale = (await getLocale()) as Locale;
  const { scenario, status } = await searchParams;
  return (
    <SellerPrototypePage locale={locale}>
      <SellerListingListView locale={locale} scenario={scenario} status={status} />
    </SellerPrototypePage>
  );
}
