import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import { SellerEarningsView, SellerPrototypePage } from "@/components/seller";
import type { Locale } from "@/lib/i18n/routing";
import { sellerNoIndexMetadata } from "@/lib/seller/seo";

export const metadata: Metadata = sellerNoIndexMetadata();
export const instant = false;

type EarningsSearchParams = Promise<{ scenario?: string | string[] | undefined }>;

export default function SellerEarningsPage({ searchParams }: { searchParams: EarningsSearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <SellerEarningsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SellerEarningsContent({ searchParams }: { searchParams: EarningsSearchParams }) {
  const locale = (await getLocale()) as Locale;
  const { scenario } = await searchParams;
  return (
    <SellerPrototypePage locale={locale}>
      <SellerEarningsView locale={locale} scenario={scenario} />
    </SellerPrototypePage>
  );
}
