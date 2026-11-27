import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import { sellerNoIndexMetadata } from "@/lib/seller/seo";
import { getSellerScenario } from "@/lib/mock/seller";
import { SellerEntryView, SellerPrototypePage } from "@/components/seller";

export const metadata: Metadata = sellerNoIndexMetadata();
export const instant = false;

type SellerSearchParams = Promise<{ scenario?: string | string[] | undefined }>;

export default function SellerEntryPage({ searchParams }: { searchParams: SellerSearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <SellerEntryContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SellerEntryContent({ searchParams }: { searchParams: SellerSearchParams }) {
  const locale = (await getLocale()) as Locale;
  const { scenario } = await searchParams;
  return (
    <SellerPrototypePage locale={locale}>
      <SellerEntryView locale={locale} scenario={getSellerScenario(scenario)} />
    </SellerPrototypePage>
  );
}
