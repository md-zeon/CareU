import { getLocale } from "next-intl/server";
import type { Locale } from "@/lib/i18n/routing";
import type { ReturnsSupportAreaId } from "@/lib/mock/platform-admin/returns-support";
import { ReturnsSupportBalanceDetailView } from "./ReturnsSupportBalanceDetailView";
import { ReturnsSupportBalancesQueueView } from "./ReturnsSupportBalancesQueueView";
import { ReturnsSupportDisputeDetailView } from "./ReturnsSupportDisputeDetailView";
import { ReturnsSupportDisputesQueueView } from "./ReturnsSupportDisputesQueueView";
import { ReturnsSupportHubView } from "./ReturnsSupportHubView";
import { ReturnsSupportPayoutDetailView } from "./ReturnsSupportPayoutDetailView";
import { ReturnsSupportPayoutsQueueView } from "./ReturnsSupportPayoutsQueueView";
import { ReturnsSupportRefundDetailView } from "./ReturnsSupportRefundDetailView";
import { ReturnsSupportRefundsQueueView } from "./ReturnsSupportRefundsQueueView";
import { ReturnsSupportReturnDetailView } from "./ReturnsSupportReturnDetailView";
import { ReturnsSupportReturnsQueueView } from "./ReturnsSupportReturnsQueueView";
import { ReturnsSupportSupportDetailView } from "./ReturnsSupportSupportDetailView";
import { ReturnsSupportSupportQueueView } from "./ReturnsSupportSupportQueueView";
import {
  parseReturnsSupportRouteQuery,
  type ReturnsSupportSearchParams,
} from "./returns-support-route-helpers";

export async function ReturnsSupportHubRouteContent({
  searchParams,
}: {
  searchParams: Promise<ReturnsSupportSearchParams>;
}) {
  const locale = (await getLocale()) as Locale;
  const query = parseReturnsSupportRouteQuery("hub", await searchParams);
  return <ReturnsSupportHubView locale={locale} scenario={query.scenario} />;
}

export async function ReturnsSupportQueueRouteContent({
  area,
  searchParams,
}: {
  area: ReturnsSupportAreaId;
  searchParams: Promise<ReturnsSupportSearchParams>;
}) {
  const locale = (await getLocale()) as Locale;
  const query = parseReturnsSupportRouteQuery(area, await searchParams);
  const props = {
    locale,
    scenario: query.scenario,
    status: query.status,
    filter: query.filter,
    sort: query.sort,
    page: query.page,
  };

  if (area === "returns") return <ReturnsSupportReturnsQueueView {...props} />;
  if (area === "refunds") return <ReturnsSupportRefundsQueueView {...props} />;
  if (area === "disputes") return <ReturnsSupportDisputesQueueView {...props} />;
  if (area === "support") return <ReturnsSupportSupportQueueView {...props} />;
  if (area === "balances") return <ReturnsSupportBalancesQueueView {...props} />;
  return <ReturnsSupportPayoutsQueueView {...props} />;
}

export async function ReturnsSupportDetailRouteContent({
  area,
  params,
  searchParams,
}: {
  area: ReturnsSupportAreaId;
  params: Promise<{ id: string }>;
  searchParams: Promise<ReturnsSupportSearchParams>;
}) {
  const locale = (await getLocale()) as Locale;
  const { id } = await params;
  const query = parseReturnsSupportRouteQuery(area, await searchParams);
  const props = {
    locale,
    id,
    scenario: query.scenario,
    status: query.status,
    page: query.page,
  };

  if (area === "returns") return <ReturnsSupportReturnDetailView {...props} />;
  if (area === "refunds") return <ReturnsSupportRefundDetailView {...props} />;
  if (area === "disputes") return <ReturnsSupportDisputeDetailView {...props} />;
  if (area === "support") return <ReturnsSupportSupportDetailView {...props} />;
  if (area === "balances") return <ReturnsSupportBalanceDetailView {...props} />;
  return <ReturnsSupportPayoutDetailView {...props} />;
}
