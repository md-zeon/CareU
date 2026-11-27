import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import { sellerNoIndexMetadata } from "@/lib/seller/seo";
import { SellerPrototypePage, SellerShopStatusView } from "@/components/seller";

export const metadata: Metadata = sellerNoIndexMetadata();
export const instant = false;

type ShopStatusSearchParams = Promise<{
  scenario?: string | string[] | undefined;
  status?: string | string[] | undefined;
}>;

export default function SellerShopStatusPage({ searchParams }: { searchParams: ShopStatusSearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <SellerShopStatusContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SellerShopStatusContent({ searchParams }: { searchParams: ShopStatusSearchParams }) {
  const locale = (await getLocale()) as Locale;
  const { scenario, status } = await searchParams;
  return (
    <SellerPrototypePage locale={locale}>
      <SellerShopStatusView locale={locale} scenario={scenario} status={status} />
    </SellerPrototypePage>
  );
}
