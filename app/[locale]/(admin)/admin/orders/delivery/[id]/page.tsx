import type { Metadata } from "next";
import { OpsDetailRouteContent } from "@/components/admin/operations/operations-route-content";
import {
  opsDetailMetadata,
  OpsRouteSuspense,
  type OpsSearchParams,
} from "@/components/admin/operations/operations-route-helpers";

export const instant = false;

type DetailParams = Promise<{ id: string }>;

export async function generateMetadata({
  params,
}: {
  params: DetailParams;
}): Promise<Metadata> {
  const { id } = await params;
  return opsDetailMetadata("delivery", id);
}

export default function OperationsDeliveryDetailPage({
  params,
  searchParams,
}: {
  params: DetailParams;
  searchParams: Promise<OpsSearchParams>;
}) {
  return (
    <OpsRouteSuspense>
      <OpsDetailRouteContent area="delivery" params={params} searchParams={searchParams} />
    </OpsRouteSuspense>
  );
}
