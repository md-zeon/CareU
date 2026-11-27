import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import { sellerNoIndexMetadata } from "@/lib/seller/seo";
import { SellerDocumentsView, SellerPrototypePage } from "@/components/seller";

export const metadata: Metadata = sellerNoIndexMetadata();
export const instant = false;

type DocumentsPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ scenario?: string | string[] | undefined }>;
};

export default function SellerDocumentsPage({ params, searchParams }: DocumentsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <SellerDocumentsContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function SellerDocumentsContent({ params, searchParams }: DocumentsPageProps) {
  const locale = (await getLocale()) as Locale;
  const { id } = await params;
  const { scenario } = await searchParams;
  return (
    <SellerPrototypePage locale={locale}>
      <SellerDocumentsView locale={locale} applicationId={id} scenario={scenario} />
    </SellerPrototypePage>
  );
}
