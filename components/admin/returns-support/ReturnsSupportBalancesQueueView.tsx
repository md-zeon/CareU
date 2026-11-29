"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { CardShell } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import {
  getAreaQueue,
  getAreaStatusTabs,
  type ReturnsSupportFilter,
  type ReturnsSupportScenario,
  type ReturnsSupportSort,
  type SellerBalanceView,
} from "@/lib/mock/platform-admin/returns-support";
import { useReturnsSupportData } from "@/lib/store/admin/returns-support-hooks";
import {
  RsAreaGate,
  RsFilterSortBar,
  RsListState,
  RsMoney,
  RsPagination,
  RsPolicyList,
  RsScenarioNotice,
  RsStack,
  RsStatusChip,
  RsStatusTabs,
  rsCountLabel,
  rsDetailHref,
  rsQueryHref,
  useRsT,
} from "./returns-support-ui";
import { rsText } from "./returns-support-i18n";

type Props = {
  locale: Locale;
  scenario: ReturnsSupportScenario;
  status: string;
  filter: ReturnsSupportFilter;
  sort: ReturnsSupportSort;
  page: number;
};

const PATH = "/admin/returns-support/balances";
const FILTERS: readonly ReturnsSupportFilter[] = [
  "all",
  "third_party",
  "blocked",
  "unresolved",
  "needs_attention",
];

export function ReturnsSupportBalancesQueueView(props: Props) {
  return (
    <RsAreaGate locale={props.locale} area="balances" scenario={props.scenario}>
      <ReturnsSupportBalancesQueueContent {...props} />
    </RsAreaGate>
  );
}

function ReturnsSupportBalancesQueueContent({
  locale,
  scenario,
  status,
  filter,
  sort,
  page,
}: Props) {
  const tr = useRsT();
  const router = useRouter();
  const data = useReturnsSupportData();

  const list = getAreaQueue("balances", data, { locale, scenario, status, filter, sort, page });
  const listData = list.data;
  const tabs = getAreaStatusTabs("balances", data);
  const query = { scenario, status, filter, sort, page: listData?.page ?? page };
  const refreshHref = rsQueryHref(locale, PATH, {
    scenario: "default",
    status,
    filter,
    sort,
    page,
  });
  const inlineScenario =
    list.scenario === "loading" || list.scenario === "error" || list.scenario === "empty"
      ? list.scenario
      : null;
  const balances = listData
    ? (listData.rows as SellerBalanceView[]).filter(
        (balance) => !balance.isFirstParty && balance.shopId !== "shop-caru",
      )
    : [];

  return (
    <RsStack>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {tr("returnsSupport.hub.eyebrow")}
          </p>
          <Badge variant="secondary">{tr("returnsSupport.prototypeBadge")}</Badge>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {tr("returnsSupport.areas.balances.title")}
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          {tr("returnsSupport.areas.balances.intro")}
        </p>
        <p className="max-w-3xl text-sm text-muted-foreground">
          {tr("returnsSupport.common.firstPartyNotice")}
        </p>
        <RsPolicyList
          kinds={["firstPartyExcluded", "payoutCadence", "payoutMinimum", "commissionRates", "noRealMoney"]}
        />
      </header>

      <RsScenarioNotice locale={locale} scenario={scenario} refreshHref={refreshHref} />
      <RsListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />

      {listData && inlineScenario === null ? (
        <>
          <RsStatusTabs locale={locale} path={PATH} query={query} tabs={tabs} />
          <RsFilterSortBar locale={locale} path={PATH} query={query} filters={FILTERS} />
          <p className="text-xs text-muted-foreground">{rsCountLabel(tr, listData.totalRows)}</p>
          <CardShell className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[52rem] text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.shop")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.available")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.pendingAmount")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.blockedAmount")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.status")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {balances.map((balance) => {
                    const statusChip = balance.eligibilityEntries.some(
                      (entry) => entry.status === "BLOCKED",
                    )
                      ? "BLOCKED"
                      : "ELIGIBLE";
                    return (
                      <tr key={balance.shopId} className="hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <p className="font-medium">{rsText(balance.shopLabel, locale)}</p>
                          <p className="text-xs text-muted-foreground">{balance.shopId}</p>
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <RsMoney amountPoisha={balance.availablePoisha} locale={locale} />
                          <span className="ml-2 text-xs text-muted-foreground" title={tr("returnsSupport.fields.amountPoisha")}>
                            {balance.availablePoisha}
                          </span>
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <RsMoney amountPoisha={balance.pendingPoisha} locale={locale} />
                          <span className="ml-2 text-xs text-muted-foreground" title={tr("returnsSupport.fields.amountPoisha")}>
                            {balance.pendingPoisha}
                          </span>
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <RsMoney amountPoisha={balance.blockedPoisha} locale={locale} />
                          <span className="ml-2 text-xs text-muted-foreground" title={tr("returnsSupport.fields.amountPoisha")}>
                            {balance.blockedPoisha}
                          </span>
                        </td>
                        <td className="px-4 py-3"><RsStatusChip status={statusChip} /></td>
                        <td className="px-4 py-3">
                          <Link
                            href={rsDetailHref(locale, "balances", balance.shopId)}
                            className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
                          >
                            {tr("returnsSupport.common.viewDetail")}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardShell>
          <RsPagination
            locale={locale}
            path={PATH}
            query={query}
            page={listData.page}
            totalPages={listData.totalPages}
          />
        </>
      ) : null}
    </RsStack>
  );
}
