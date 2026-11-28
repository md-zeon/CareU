import type { Metadata } from "next";
import { OpsQueueRouteContent } from "@/components/admin/operations/operations-route-content";
import {
  opsQueueMetadata,
  OpsRouteSuspense,
  type OpsSearchParams,
} from "@/components/admin/operations/operations-route-helpers";

export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return opsQueueMetadata("cod");
}

export default function OperationsCodPage({
  searchParams,
}: {
  searchParams: Promise<OpsSearchParams>;
}) {
  return (
    <OpsRouteSuspense>
      <OpsQueueRouteContent area="cod" searchParams={searchParams} />
    </OpsRouteSuspense>
  );
}
