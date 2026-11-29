import type { Metadata } from "next";
import { ReturnsSupportQueueRouteContent } from "@/components/admin/returns-support/returns-support-route-content";
import {
  returnsSupportQueueMetadata,
  ReturnsSupportRouteSuspense,
  type ReturnsSupportSearchParams,
} from "@/components/admin/returns-support/returns-support-route-helpers";

export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return returnsSupportQueueMetadata("refunds");
}

export default function ReturnsSupportRefundsQueuePage({
  searchParams,
}: {
  searchParams: Promise<ReturnsSupportSearchParams>;
}) {
  return (
    <ReturnsSupportRouteSuspense>
      <ReturnsSupportQueueRouteContent area="refunds" searchParams={searchParams} />
    </ReturnsSupportRouteSuspense>
  );
}
