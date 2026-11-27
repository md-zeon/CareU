import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import { SellerInventoryListView, SellerPrototypePage } from "@/components/seller";
import type { Locale } from "@/lib/i18n/routing";
import { sellerNoIndexMetadata } from "@/lib/seller/seo";

export const metadata: Metadata = sellerNoIndexMetadata();
export const instant = false;

type InventorySearchParams = Promise<{
  scenario?: string | string[] | undefined;
  view?: string | string[] | undefined;
}>;

export default function SellerInventoryPage({ searchParams }: { searchParams: InventorySearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <SellerInventoryContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SellerInventoryContent({ searchParams }: { searchParams: InventorySearchParams }) {
  const locale = (await getLocale()) as Locale;
  const { scenario, view } = await searchParams;
  return (
    <SellerPrototypePage locale={locale}>
      <SellerInventoryListView locale={locale} scenario={scenario} view={view} />
    </SellerPrototypePage>
  );
}
