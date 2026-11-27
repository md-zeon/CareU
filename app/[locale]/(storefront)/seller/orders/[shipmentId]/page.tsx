import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import { SellerPrototypePage, SellerShipmentDetailView } from "@/components/seller";
import type { Locale } from "@/lib/i18n/routing";
import { sellerNoIndexMetadata } from "@/lib/seller/seo";

export const metadata: Metadata = sellerNoIndexMetadata();
export const instant = false;

type ShipmentDetailParams = Promise<{ shipmentId: string }>;
type ShipmentDetailSearchParams = Promise<{
  scenario?: string | string[] | undefined;
  view?: string | string[] | undefined;
  cod?: string | string[] | undefined;
  partial?: string | string[] | undefined;
}>;

export default function SellerShipmentDetailPage({
  params,
  searchParams,
}: {
  params: ShipmentDetailParams;
  searchParams: ShipmentDetailSearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <SellerShipmentDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function SellerShipmentDetailContent({
  params,
  searchParams,
}: {
  params: ShipmentDetailParams;
  searchParams: ShipmentDetailSearchParams;
}) {
  const locale = (await getLocale()) as Locale;
  const { shipmentId } = await params;
  const { scenario, view, cod, partial } = await searchParams;
  return (
    <SellerPrototypePage locale={locale}>
      <SellerShipmentDetailView
        locale={locale}
        shipmentId={shipmentId}
        scenario={scenario}
        view={view}
        cod={cod}
        partial={partial}
      />
    </SellerPrototypePage>
  );
}
