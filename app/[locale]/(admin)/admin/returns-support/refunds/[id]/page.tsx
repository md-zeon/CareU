import type { Metadata } from "next";
import { ReturnsSupportDetailRouteContent } from "@/components/admin/returns-support/returns-support-route-content";
import {
  returnsSupportDetailMetadata,
  ReturnsSupportRouteSuspense,
  type ReturnsSupportSearchParams,
} from "@/components/admin/returns-support/returns-support-route-helpers";

export const instant = false;

type DetailParams = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: DetailParams }): Promise<Metadata> {
  const { id } = await params;
  return returnsSupportDetailMetadata("refunds", id);
}

export default function ReturnsSupportRefundDetailPage({
  params,
  searchParams,
}: {
  params: DetailParams;
  searchParams: Promise<ReturnsSupportSearchParams>;
}) {
  return (
    <ReturnsSupportRouteSuspense>
      <ReturnsSupportDetailRouteContent area="refunds" params={params} searchParams={searchParams} />
    </ReturnsSupportRouteSuspense>
  );
}
