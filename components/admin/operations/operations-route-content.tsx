import { getLocale } from "next-intl/server";
import type { Locale } from "@/lib/i18n/routing";
import type { OpsAreaId } from "@/lib/mock/platform-admin/operations";
import { OperationsCodDetailView } from "./OperationsCodDetailView";
import { OperationsCodView } from "./OperationsCodView";
import { OperationsDeliveryDetailView } from "./OperationsDeliveryDetailView";
import { OperationsDeliveryView } from "./OperationsDeliveryView";
import { OperationsHubView } from "./OperationsHubView";
import { OperationsOrderDetailView } from "./OperationsOrderDetailView";
import { OperationsOrdersView } from "./OperationsOrdersView";
import { OperationsPaymentDetailView } from "./OperationsPaymentDetailView";
import { OperationsPaymentsView } from "./OperationsPaymentsView";
import {
  parseOpsRouteQuery,
  type OpsSearchParams,
} from "./operations-route-helpers";

type QueueArea = Exclude<OpsAreaId, "hub">;

export async function OpsHubRouteContent({
  searchParams,
}: {
  searchParams: Promise<OpsSearchParams>;
}) {
  const locale = (await getLocale()) as Locale;
  const query = parseOpsRouteQuery("hub", await searchParams);
  return <OperationsHubView locale={locale} scenario={query.scenario} />;
}

export async function OpsQueueRouteContent({
  area,
  searchParams,
}: {
  area: QueueArea;
  searchParams: Promise<OpsSearchParams>;
}) {
  const locale = (await getLocale()) as Locale;
  const query = parseOpsRouteQuery(area, await searchParams);
  const props = {
    locale,
    scenario: query.scenario,
    status: query.status,
    filter: query.filter,
    sort: query.sort,
    page: query.page,
  };

  if (area === "orders") return <OperationsOrdersView {...props} />;
  if (area === "payments") return <OperationsPaymentsView {...props} />;
  if (area === "cod") return <OperationsCodView {...props} />;
  return <OperationsDeliveryView {...props} />;
}

export async function OpsDetailRouteContent({
  area,
  params,
  searchParams,
}: {
  area: QueueArea;
  params: Promise<{ id: string }>;
  searchParams: Promise<OpsSearchParams>;
}) {
  const locale = (await getLocale()) as Locale;
  const { id } = await params;
  const query = parseOpsRouteQuery(area, await searchParams);
  const props = {
    locale,
    id,
    scenario: query.scenario,
    status: query.status,
    page: query.page,
  };

  if (area === "orders") return <OperationsOrderDetailView {...props} />;
  if (area === "payments") return <OperationsPaymentDetailView {...props} />;
  if (area === "cod") return <OperationsCodDetailView {...props} />;
  return <OperationsDeliveryDetailView {...props} />;
}
