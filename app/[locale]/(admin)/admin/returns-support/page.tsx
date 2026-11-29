import type { Metadata } from "next";
import { ReturnsSupportHubRouteContent } from "@/components/admin/returns-support/returns-support-route-content";
import {
  returnsSupportHubMetadata,
  ReturnsSupportRouteSuspense,
  type ReturnsSupportSearchParams,
} from "@/components/admin/returns-support/returns-support-route-helpers";

export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return returnsSupportHubMetadata();
}

export default function ReturnsSupportHubPage({
  searchParams,
}: {
  searchParams: Promise<ReturnsSupportSearchParams>;
}) {
  return (
    <ReturnsSupportRouteSuspense>
      <ReturnsSupportHubRouteContent searchParams={searchParams} />
    </ReturnsSupportRouteSuspense>
  );
}
