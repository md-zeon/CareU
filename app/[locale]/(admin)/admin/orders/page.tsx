import type { Metadata } from "next";
import { OpsHubRouteContent } from "@/components/admin/operations/operations-route-content";
import {
  opsHubMetadata,
  OpsRouteSuspense,
  type OpsSearchParams,
} from "@/components/admin/operations/operations-route-helpers";

export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return opsHubMetadata();
}

export default function OperationsHubPage({
  searchParams,
}: {
  searchParams: Promise<OpsSearchParams>;
}) {
  return (
    <OpsRouteSuspense>
      <OpsHubRouteContent searchParams={searchParams} />
    </OpsRouteSuspense>
  );
}
