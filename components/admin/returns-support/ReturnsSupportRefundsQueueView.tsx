"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CardShell } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import {
  getAreaQueue,
  getAreaStatusTabs,
  RETURNS_SUPPORT_FILTERS,
  type ReturnsSupportFilter,
  type ReturnsSupportScenario,
  type ReturnsSupportSort,
} from "@/lib/mock/platform-admin/returns-support";
import { useReturnsSupportData } from "@/lib/store/admin/returns-support-hooks";
import { rsCountLabel, rsText } from "./returns-support-i18n";
import {
  RsActor,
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
  rsDetailHref,
  rsQueryHref,
  useRsT,
} from "./returns-support-ui";

const PATH = "/admin/returns-support/refunds";
const AREA = "refunds" as const;

export function ReturnsSupportRefundsQueueView({
  locale,
  scenario,
  status,
  filter,
  sort,
  page,
}: {
  locale: Locale;
  scenario: ReturnsSupportScenario;
  status: string;
  filter: ReturnsSupportFilter;
  sort: ReturnsSupportSort;
  page: number;
}) {
  return (
    <RsAreaGate locale={locale} area={AREA} scenario={scenario}>
      <ReturnsSupportRefundsQueueContent
        locale={locale}
        scenario={scenario}
        status={status}
        filter={filter}
        sort={sort}
        page={page}
      />
    </RsAreaGate>
  );
}

function ReturnsSupportRefundsQueueContent({
  locale,
  scenario,
  status,
  filter,
  sort,
  page,
}: {
  locale: Locale;
  scenario: ReturnsSupportScenario;
  status: string;
  filter: ReturnsSupportFilter;
  sort: ReturnsSupportSort;
  page: number;
}) {
  const tr = useRsT();
  const router = useRouter();
  const data = useReturnsSupportData();
  const list = getAreaQueue(AREA, data, { locale, scenario, status, filter, sort, page });
  const listData = list.data;
  const tabs = getAreaStatusTabs(AREA, data);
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
  const rows = listData?.rows.flatMap((row) => ("snapshotAmountPoisha" in row ? [row] : [])) ?? [];

  return (
    <RsStack>
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {tr("returnsSupport.hub.eyebrow")}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {tr("returnsSupport.areas.refunds.title")}
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          {tr("returnsSupport.areas.refunds.intro")}
        </p>
        <RsPolicyList
          kinds={[
            "refundWindow",
            "codRefundMethod",
            "refundLimits",
            "noRealMoney",
            "supportFinanceSeparated",
          ]}
        />
      </header>

      <RsScenarioNotice locale={locale} scenario={scenario} refreshHref={refreshHref} />
      <RsListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />

      {listData && inlineScenario === null && scenario !== "not_found" ? (
        <>
          <RsStatusTabs locale={locale} path={PATH} query={query} tabs={tabs} />
          <RsFilterSortBar
            locale={locale}
            path={PATH}
            query={query}
            filters={RETURNS_SUPPORT_FILTERS}
          />
          <p className="text-xs text-muted-foreground">{rsCountLabel(tr, listData.totalRows)}</p>
          <CardShell className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[60rem] text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.fields.refundId")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.order")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.item")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.shop")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.amount")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.status")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.fields.transactionReference")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.actor")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {rows.map((row) => (
                    <tr key={row.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3 font-medium">{row.id}</td>
                      <td className="px-4 py-3">{row.orderNumber}</td>
                      <td className="px-4 py-3">{row.itemId}</td>
                      <td className="px-4 py-3">{rsText(row.shopLabel, locale)}</td>
                      <td className="px-4 py-3 tabular-nums">
                        <RsMoney amountPoisha={row.snapshotAmountPoisha} locale={locale} />
                      </td>
                      <td className="px-4 py-3"><RsStatusChip status={row.status} /></td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {row.transactionReference ?? tr("returnsSupport.common.none")}
                      </td>
                      <td className="px-4 py-3"><RsActor personaId={row.requestedBy} /></td>
                      <td className="px-4 py-3">
                        <Link
                          href={rsDetailHref(locale, AREA, row.id)}
                          className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
                        >
                          {tr("returnsSupport.common.viewDetail")}
                        </Link>
                      </td>
                    </tr>
                  ))}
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
