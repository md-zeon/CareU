"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CardShell } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import {
  buildDeliveryRows,
  buildStatusTabs,
  getDeliveryPage,
  OPS_DELIVERY_STATUSES,
  OPS_FILTERS,
  type OpsFilter,
  type OpsScenario,
  type OpsSort,
} from "@/lib/mock/platform-admin/operations";
import { useOpsData } from "@/lib/store/admin/operations-hooks";
import {
  OpsAreaGate,
  OpsFilterSortBar,
  OpsListState,
  OpsPagination,
  OpsPolicyList,
  OpsScenarioNotice,
  OpsStack,
  OpsStatusChip,
  OpsStatusTabs,
  opsDetailHref,
  opsQueryHref,
  opsText,
  useOpsT,
} from "./operations-ui";
import { opsCountLabel } from "./ops-i18n";

type Query = {
  scenario: OpsScenario;
  status: string;
  filter: OpsFilter;
  sort: OpsSort;
  page: number;
};

const PATH = "/admin/orders/delivery";

const DELIVERY_FILTERS = OPS_FILTERS.filter((item) =>
  ["all", "careu_first_party", "third_party", "careu_managed", "seller_managed"].includes(item),
);

export function OperationsDeliveryView(props: Query & { locale: Locale }) {
  return (
    <OpsAreaGate locale={props.locale} area="delivery">
      <OperationsDeliveryContent {...props} />
    </OpsAreaGate>
  );
}

function OperationsDeliveryContent({
  locale,
  scenario,
  status,
  filter,
  sort,
  page,
}: Query & { locale: Locale }) {
  const tr = useOpsT();
  const router = useRouter();
  const data = useOpsData();
  const rows = buildDeliveryRows(data);
  const list = getDeliveryPage(rows, {
    locale,
    scenario,
    status,
    filter,
    sort,
    page,
    getStatus: (row) => row.status,
    getReference: (row) => row.shipment.id,
  });
  const listData = list.data;
  const tabs = buildStatusTabs(rows, OPS_DELIVERY_STATUSES, (row) => row.status);
  const query = { scenario, status, filter, sort, page: listData?.page ?? page };
  const refreshHref = opsQueryHref(locale, PATH, { scenario: "default", status, filter, sort, page });
  const inlineScenario =
    list.scenario === "loading" || list.scenario === "error" || list.scenario === "empty"
      ? list.scenario
      : null;

  return (
    <OpsStack>
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {tr("operations.hub.eyebrow")}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{tr("operations.areas.delivery.title")}</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">{tr("operations.areas.delivery.intro")}</p>
        <OpsPolicyList kinds={["noCourierApi", "separation", "snapshots"]} />
      </header>

      <OpsScenarioNotice scenario={scenario} refreshHref={refreshHref} />
      <OpsListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />

      {listData && inlineScenario === null ? (
        <>
          <OpsStatusTabs locale={locale} path={PATH} query={query} tabs={tabs} />
          <OpsFilterSortBar locale={locale} path={PATH} query={query} filters={DELIVERY_FILTERS} />
          <p className="text-xs text-muted-foreground">
            {opsCountLabel(tr, listData.totalRows)}
          </p>
          <CardShell className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[56rem] text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3">{tr("operations.fields.shipment")}</th>
                    <th scope="col" className="px-4 py-3">{tr("operations.fields.order")}</th>
                    <th scope="col" className="px-4 py-3">{tr("operations.fields.shop")}</th>
                    <th scope="col" className="px-4 py-3">{tr("operations.fields.deliveryMethod")}</th>
                    <th scope="col" className="px-4 py-3">{tr("operations.fields.assignee")}</th>
                    <th scope="col" className="px-4 py-3">{tr("operations.common.status")}</th>
                    <th scope="col" className="px-4 py-3">{tr("operations.common.actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {listData.rows.map((row) => (
                    <tr key={row.shipment.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <p className="font-medium">{row.shipment.trackingCode ?? row.shipment.id}</p>
                        <p className="text-xs text-muted-foreground">{row.shipment.id}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={opsDetailHref(locale, "orders", row.shipment.orderId)}
                          className="underline underline-offset-4"
                        >
                          {row.shipment.orderId}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <p>{opsText(row.shipment.shopLabel, locale)}</p>
                        <p className="text-xs text-muted-foreground">
                          <OpsStatusChip status={row.shipment.sellerKind} />
                        </p>
                      </td>
                      <td className="px-4 py-3"><OpsStatusChip status={row.shipment.method} /></td>
                      <td className="px-4 py-3">
                        {row.assignment?.assigneeLabel ? (
                          <div className="space-y-1">
                            <p>{row.assignment.assigneeLabel}</p>
                            {row.assignment.assigneeKind ? (
                              <p className="text-xs text-muted-foreground">
                                <OpsStatusChip status={row.assignment.assigneeKind} />
                              </p>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">{tr("operations.common.none")}</span>
                        )}
                      </td>
                      <td className="px-4 py-3"><OpsStatusChip status={row.status} /></td>
                      <td className="px-4 py-3">
                        <Link
                          href={opsDetailHref(locale, "delivery", row.shipment.id)}
                          className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
                        >
                          {tr("operations.list.open")}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardShell>
          <OpsPagination
            locale={locale}
            path={PATH}
            query={query}
            page={listData.page}
            totalPages={listData.totalPages}
          />
        </>
      ) : null}
    </OpsStack>
  );
}
