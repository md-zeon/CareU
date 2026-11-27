import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import { sellerNoIndexMetadata } from "@/lib/seller/seo";
import { SellerPrototypePage, SellerStaffView } from "@/components/seller";

export const metadata: Metadata = sellerNoIndexMetadata();
export const instant = false;

type StaffSearchParams = Promise<{ scenario?: string | string[] | undefined }>;

export default function SellerStaffPage({ searchParams }: { searchParams: StaffSearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <SellerStaffContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SellerStaffContent({ searchParams }: { searchParams: StaffSearchParams }) {
  const locale = (await getLocale()) as Locale;
  const { scenario } = await searchParams;
  return (
    <SellerPrototypePage locale={locale}>
      <SellerStaffView locale={locale} scenario={scenario} />
    </SellerPrototypePage>
  );
}
