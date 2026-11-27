import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import { sellerNoIndexMetadata } from "@/lib/seller/seo";
import { getSellerApplicationScenario } from "@/lib/mock/seller";
import { SellerApplicationView, SellerPrototypePage } from "@/components/seller";

export const metadata: Metadata = sellerNoIndexMetadata();
export const instant = false;

type ApplySearchParams = Promise<{
  scenario?: string | string[] | undefined;
  status?: string | string[] | undefined;
  correction?: string | string[] | undefined;
}>;

export default function SellerApplyPage({ searchParams }: { searchParams: ApplySearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <SellerApplyContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SellerApplyContent({ searchParams }: { searchParams: ApplySearchParams }) {
  const locale = (await getLocale()) as Locale;
  const { scenario, status, correction } = await searchParams;
  const statusValue = Array.isArray(status) ? status[0] : status;
  const correctionValue = Array.isArray(correction) ? correction[0] : correction;
  return (
    <SellerPrototypePage locale={locale}>
      <SellerApplicationView
        locale={locale}
        scenario={getSellerApplicationScenario(scenario)}
        applicantType={statusValue}
        correction={correctionValue}
      />
    </SellerPrototypePage>
  );
}
