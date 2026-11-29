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

const PATH = "/admin/returns-support/returns";
const AREA = "returns" as const;

export function ReturnsSupportReturnsQueueView({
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
      <ReturnsSupportReturnsQueueContent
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

function ReturnsSupportReturnsQueueContent({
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
  const rows = listData?.rows.flatMap((row) => ("itemIds" in row ? [row] : [])) ?? [];

  return (
    <RsStack>
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {tr("returnsSupport.hub.eyebrow")}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {tr("returnsSupport.areas.returns.title")}
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          {tr("returnsSupport.areas.returns.intro")}
        </p>
        <RsPolicyList kinds={["returnWindow", "supportFinanceSeparated", "noRealAudit"]} />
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
              <table className="w-full min-w-[56rem] text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.fields.returnId")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.order")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.shop")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.customer")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.status")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.reason")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.time")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {rows.map((row) => (
                    <tr key={row.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3 font-medium">{row.id}</td>
                      <td className="px-4 py-3">{row.orderNumber}</td>
                      <td className="px-4 py-3">{rsText(row.shopLabel, locale)}</td>
                      <td className="px-4 py-3"><RsActor personaId={row.customerPersonaId} /></td>
                      <td className="px-4 py-3"><RsStatusChip status={row.status} /></td>
                      <td className="px-4 py-3">{rsText(row.reason, locale)}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {rsText(row.requestedAtLabel, locale)}
                      </td>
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
