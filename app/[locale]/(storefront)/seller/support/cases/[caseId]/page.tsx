import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import { SellerCaseDetailView, SellerPrototypePage } from "@/components/seller";
import type { Locale } from "@/lib/i18n/routing";
import { sellerNoIndexMetadata } from "@/lib/seller/seo";

export const metadata: Metadata = sellerNoIndexMetadata();
export const instant = false;

type SellerCaseDetailParams = Promise<{ caseId: string }>;
type SellerCaseDetailSearchParams = Promise<{ scenario?: string | string[] | undefined }>;

export default function SellerCaseDetailPage({
  params,
  searchParams,
}: {
  params: SellerCaseDetailParams;
  searchParams: SellerCaseDetailSearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <SellerCaseDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function SellerCaseDetailContent({
  params,
  searchParams,
}: {
  params: SellerCaseDetailParams;
  searchParams: SellerCaseDetailSearchParams;
}) {
  const locale = (await getLocale()) as Locale;
  const { caseId } = await params;
  const { scenario } = await searchParams;
  return (
    <SellerPrototypePage locale={locale}>
      <SellerCaseDetailView locale={locale} caseId={caseId} scenario={scenario} />
    </SellerPrototypePage>
  );
}
