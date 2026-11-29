"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CardShell } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import {
  getAreaQueue,
  getAreaStatusTabs,
  RETURNS_SUPPORT_FILTERS,
  type DisputeReview,
  type ReturnsSupportFilter,
  type ReturnsSupportScenario,
  type ReturnsSupportSort,
} from "@/lib/mock/platform-admin/returns-support";
import { useReturnsSupportData } from "@/lib/store/admin/returns-support-hooks";
import { rsCountLabel, rsText } from "./returns-support-i18n";
import {
  RsAreaGate,
  RsFilterSortBar,
  RsListState,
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

type Query = {
  scenario: ReturnsSupportScenario;
  status: string;
  filter: ReturnsSupportFilter;
  sort: ReturnsSupportSort;
  page: number;
};

const PATH = "/admin/returns-support/disputes";

export function ReturnsSupportDisputesQueueView(props: Query & { locale: Locale }) {
  return (
    <RsAreaGate locale={props.locale} area="disputes" scenario={props.scenario}>
      <ReturnsSupportDisputesQueueContent {...props} />
    </RsAreaGate>
  );
}

function ReturnsSupportDisputesQueueContent({
  locale,
  scenario,
  status,
  filter,
  sort,
  page,
}: Query & { locale: Locale }) {
  const tr = useRsT();
  const router = useRouter();
  const data = useReturnsSupportData();
  const list = getAreaQueue("disputes", data, { locale, scenario, status, filter, sort, page });
  const listData = list.data;
  const tabs = getAreaStatusTabs("disputes", data);
  const query = { scenario, status, filter, sort, page: listData?.page ?? page };
  const refreshHref = rsQueryHref(locale, PATH, { scenario: "default", status, filter, sort, page });
  const inlineScenario =
    list.scenario === "loading" || list.scenario === "error" || list.scenario === "empty"
      ? list.scenario
      : null;

  return (
    <RsStack>
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {tr("returnsSupport.hub.eyebrow")}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {tr("returnsSupport.areas.disputes.title")}
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground">{tr("returnsSupport.areas.disputes.intro")}</p>
        <RsPolicyList kinds={["returnWindow", "refundLimits", "supportFinanceSeparated", "noRealAudit"]} />
      </header>

      <RsScenarioNotice locale={locale} scenario={scenario} refreshHref={refreshHref} />
      <RsListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />

      {listData && inlineScenario === null ? (
        <>
          <RsStatusTabs locale={locale} path={PATH} query={query} tabs={tabs} />
          <RsFilterSortBar
            locale={locale}
            path={PATH}
            query={query}
            filters={RETURNS_SUPPORT_FILTERS.filter(
              (item) => item === "all" || item === "third_party" || item === "careu_first_party" || item === "unresolved" || item === "needs_attention",
            )}
          />
          <p className="text-xs text-muted-foreground">{rsCountLabel(tr, listData.totalRows)}</p>
          <CardShell className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[52rem] text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.fields.disputeId")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.shop")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.order")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.status")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.time")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {(listData.rows as DisputeReview[]).map((row) => (
                    <tr key={row.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <p className="font-medium">{row.id}</p>
                        <p className="text-xs text-muted-foreground">{row.itemId ?? tr("returnsSupport.common.none")}</p>
                      </td>
                      <td className="px-4 py-3">{rsText(row.shopLabel, locale)}</td>
                      <td className="px-4 py-3">{row.orderNumber ?? tr("returnsSupport.common.none")}</td>
                      <td className="px-4 py-3"><RsStatusChip status={row.status} /></td>
                      <td className="px-4 py-3 text-muted-foreground">{rsText(row.createdAtLabel, locale)}</td>
                      <td className="px-4 py-3">
                        <Link
                          href={rsDetailHref(locale, "disputes", row.id)}
                          className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
                        >
                          {tr("returnsSupport.common.open")}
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
