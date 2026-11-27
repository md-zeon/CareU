import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import { sellerNoIndexMetadata } from "@/lib/seller/seo";
import { getSellerSetupScenario } from "@/lib/mock/seller";
import { SellerPrototypePage, SellerSetupView } from "@/components/seller";

export const metadata: Metadata = sellerNoIndexMetadata();
export const instant = false;

type SetupSearchParams = Promise<{ scenario?: string | string[] | undefined }>;

export default function SellerSetupPage({ searchParams }: { searchParams: SetupSearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <SellerSetupContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SellerSetupContent({ searchParams }: { searchParams: SetupSearchParams }) {
  const locale = (await getLocale()) as Locale;
  const { scenario } = await searchParams;
  return (
    <SellerPrototypePage locale={locale}>
      <SellerSetupView locale={locale} scenario={getSellerSetupScenario(scenario)} />
    </SellerPrototypePage>
  );
}
