import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import { SellerOrdersListView, SellerPrototypePage } from "@/components/seller";
import type { Locale } from "@/lib/i18n/routing";
import { sellerNoIndexMetadata } from "@/lib/seller/seo";

export const metadata: Metadata = sellerNoIndexMetadata();
export const instant = false;

type SellerOrdersSearchParams = Promise<{
  scenario?: string | string[] | undefined;
  status?: string | string[] | undefined;
}>;

export default function SellerOrdersPage({ searchParams }: { searchParams: SellerOrdersSearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <SellerOrdersContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SellerOrdersContent({ searchParams }: { searchParams: SellerOrdersSearchParams }) {
  const locale = (await getLocale()) as Locale;
  const { scenario, status } = await searchParams;
  return (
    <SellerPrototypePage locale={locale}>
      <SellerOrdersListView locale={locale} scenario={scenario} status={status} />
    </SellerPrototypePage>
  );
}
