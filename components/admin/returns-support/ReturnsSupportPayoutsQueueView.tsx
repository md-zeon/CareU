"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { CardShell } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import {
  getAreaQueue,
  getAreaStatusTabs,
  type PayoutBatchReview,
  type ReturnsSupportFilter,
  type ReturnsSupportScenario,
  type ReturnsSupportSort,
} from "@/lib/mock/platform-admin/returns-support";
import { useReturnsSupportData } from "@/lib/store/admin/returns-support-hooks";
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

const PATH = "/admin/returns-support/payouts";
const FILTERS: readonly ReturnsSupportFilter[] = [
  "all",
  "third_party",
  "unresolved",
  "needs_attention",
];

export function ReturnsSupportPayoutsQueueView(props: Props) {
  return (
    <RsAreaGate locale={props.locale} area="payouts" scenario={props.scenario}>
      <ReturnsSupportPayoutsQueueContent {...props} />
    </RsAreaGate>
  );
}

function ReturnsSupportPayoutsQueueContent({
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

  const list = getAreaQueue("payouts", data, { locale, scenario, status, filter, sort, page });
  const listData = list.data;
  const tabs = getAreaStatusTabs("payouts", data);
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
  const batches = listData
    ? (listData.rows as PayoutBatchReview[]).map((batch) => ({
        ...batch,
        items: batch.items.filter((item) => item.shopId !== "shop-caru"),
      }))
    : [];

  return (
    <RsStack>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {tr("returnsSupport.hub.eyebrow")}
          </p>
          <Badge variant="secondary">{tr("returnsSupport.prototypeBadge")}</Badge>
          <Badge variant="outline">{tr("returnsSupport.common.mock")}</Badge>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {tr("returnsSupport.areas.payouts.title")}
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          {tr("returnsSupport.areas.payouts.intro")}
        </p>
        <p className="max-w-3xl text-sm text-muted-foreground">
          {tr("returnsSupport.common.codCareuNotice")}
        </p>
        <p className="max-w-3xl text-sm text-muted-foreground">
          {tr("returnsSupport.prototypeNote")}
        </p>
        <RsPolicyList
          kinds={["payoutCadence", "payoutMinimum", "careuOwnedCod", "noRealMoney", "noRealAudit"]}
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
              <table className="w-full min-w-[64rem] text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.fields.batchId")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.status")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.method")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.destination")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.amount")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.reason")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.actor")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.time")}</th>
                    <th scope="col" className="px-4 py-3">{tr("returnsSupport.common.actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {batches.map((batch) => (
                    <tr key={batch.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <p className="font-medium">{batch.id}</p>
                        <p className="text-xs text-muted-foreground">
                          {rsCountLabel(tr, batch.items.length)}
                        </p>
                        {batch.items.length ? (
                          <ul className="mt-1 space-y-1">
                            {batch.items.map((item) => (
                              <li key={item.id} className="flex flex-wrap items-center gap-2 text-xs">
                                <RsStatusChip status={item.status} />
                                <RsMoney amountPoisha={item.amountPoisha} locale={locale} />
                                <span className="text-muted-foreground" title={tr("returnsSupport.fields.amountPoisha")}>
                                  {item.amountPoisha}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </td>
                      <td className="px-4 py-3"><RsStatusChip status={batch.status} /></td>
                      <td className="px-4 py-3">
                        {batch.method ? <RsStatusChip status={batch.method} /> : tr("returnsSupport.common.none")}
                      </td>
                      <td className="px-4 py-3">
                        {batch.destinationRef ?? tr("returnsSupport.common.none")}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        <RsMoney amountPoisha={batch.totalAmountPoisha} locale={locale} />
                        <span className="ml-2 text-xs text-muted-foreground" title={tr("returnsSupport.fields.amountPoisha")}>
                          {batch.totalAmountPoisha}
                        </span>
                      </td>
                      <td className="px-4 py-3">{batch.approvalReason ?? tr("returnsSupport.common.none")}</td>
                      <td className="px-4 py-3">
                        {batch.approvedBy ? <RsActor personaId={batch.approvedBy} /> : tr("returnsSupport.common.none")}
                      </td>
                      <td className="px-4 py-3">
                        {batch.approvedAtLabel
                          ? rsText(batch.approvedAtLabel, locale)
                          : tr("returnsSupport.common.none")}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={rsDetailHref(locale, "payouts", batch.id)}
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
