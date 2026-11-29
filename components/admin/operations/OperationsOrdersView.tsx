"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CardShell } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import {
  buildStatusTabs,
  getOrderPage,
  getPayment,
  OPS_FILTERS,
  OPS_ORDER_STATUSES,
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
  opsMoney,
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

const PATH = "/admin/orders/orders";

export function OperationsOrdersView(props: Query & { locale: Locale }) {
  return (
    <OpsAreaGate locale={props.locale} area="orders">
      <OperationsOrdersContent {...props} />
    </OpsAreaGate>
  );
}

function OperationsOrdersContent({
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
  const list = getOrderPage(data.orders, {
    locale,
    scenario,
    status,
    filter,
    sort,
    page,
    getStatus: (order) => order.status,
    getReference: (order) => order.id,
  });
  const listData = list.data;
  const tabs = buildStatusTabs(data.orders, OPS_ORDER_STATUSES, (order) => order.status);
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
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{tr("operations.areas.orders.title")}</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">{tr("operations.areas.orders.intro")}</p>
        <OpsPolicyList kinds={["separation", "snapshots", "noTax", "firstPartyNoCommission", "returnWindow", "refundWindow"]} />
      </header>

      <OpsScenarioNotice scenario={scenario} refreshHref={refreshHref} />
      <OpsListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />

      {listData && inlineScenario === null ? (
        <>
          <OpsStatusTabs locale={locale} path={PATH} query={query} tabs={tabs} />
          <OpsFilterSortBar
            locale={locale}
            path={PATH}
            query={query}
            filters={OPS_FILTERS.filter((item) => item === "online" || item === "cod")}
          />
          <p className="text-xs text-muted-foreground">
            {opsCountLabel(tr, listData.totalRows)}
          </p>
          <CardShell className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[52rem] text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3">{tr("operations.fields.order")}</th>
                    <th scope="col" className="px-4 py-3">{tr("operations.fields.customer")}</th>
                    <th scope="col" className="px-4 py-3">{tr("operations.fields.paymentStatus")}</th>
                    <th scope="col" className="px-4 py-3">{tr("operations.fields.fulfilmentStatus")}</th>
                    <th scope="col" className="px-4 py-3">{tr("operations.fields.method")}</th>
                    <th scope="col" className="px-4 py-3">{tr("operations.fields.total")}</th>
                    <th scope="col" className="px-4 py-3">{tr("operations.common.actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {listData.rows.map((order) => {
                    const payment = getPayment(data, order.paymentId);
                    return (
                      <tr key={order.id} className="hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <p className="font-medium">{order.orderNumber}</p>
                          <p className="text-xs text-muted-foreground">{opsText(order.placedAtLabel, locale)}</p>
                        </td>
                        <td className="px-4 py-3">{opsText(order.customerLabel, locale)}</td>
                        <td className="px-4 py-3">{payment ? <OpsStatusChip status={payment.status} /> : tr("operations.common.none")}</td>
                        <td className="px-4 py-3"><OpsStatusChip status={order.status} /></td>
                        <td className="px-4 py-3"><OpsStatusChip status={order.method} /></td>
                        <td className="px-4 py-3 tabular-nums">{opsMoney(order.totalPoisha, locale)}</td>
                        <td className="px-4 py-3">
                          <Link
                            href={opsDetailHref(locale, "orders", order.id)}
                            className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
                          >
                            {tr("operations.list.open")}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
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
