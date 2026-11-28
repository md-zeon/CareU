import type { Metadata } from "next";
import { OpsQueueRouteContent } from "@/components/admin/operations/operations-route-content";
import {
  opsQueueMetadata,
  OpsRouteSuspense,
  type OpsSearchParams,
} from "@/components/admin/operations/operations-route-helpers";

export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return opsQueueMetadata("delivery");
}

export default function OperationsDeliveryPage({
  searchParams,
}: {
  searchParams: Promise<OpsSearchParams>;
}) {
  return (
    <OpsRouteSuspense>
      <OpsQueueRouteContent area="delivery" searchParams={searchParams} />
    </OpsRouteSuspense>
  );
}
