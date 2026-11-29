"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { CardShell, CardContent, CardHeader, DetailShell } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import {
  getOrder,
  getPaymentForOrder,
  getShipmentsForOrder,
  OPS_SHIPMENT_STATUSES,
  type MockAdminShipmentView,
  type OpsReasonCode,
  type OpsScenario,
  type OpsShipmentStatus,
} from "@/lib/mock/platform-admin/operations";
import { useOpsActions, useOpsData, useOpsPersonaId } from "@/lib/store/admin/operations-hooks";
import type { OpsError } from "@/lib/store/admin/operations-types";
import { opsSelectValue } from "./ops-form";
import {
  OpsActionForm,
  OpsActivityList,
  OpsAreaGate,
  OpsDetailGrid,
  OpsField,
  OpsListState,
  OpsNotFound,
  OpsPolicyList,
  OpsReasonFields,
  OpsScenarioNotice,
  OpsSectionHeader,
  OpsSelect,
  OpsStack,
  OpsStatusChip,
  opsDetailHref,
  opsMoney,
  opsQueryHref,
  opsText,
  useOpsT,
} from "./operations-ui";

type StepForm = {
  reasonCode: OpsReasonCode | "";
  reason: string;
  nextStatus: OpsShipmentStatus | "";
};

const PATH = "/admin/orders/orders";

const nextStatusMap: Record<OpsShipmentStatus, readonly OpsShipmentStatus[]> = {
  pending: ["packed"],
  packed: ["shipped"],
  shipped: ["out_for_delivery"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: [],
  returned: [],
};

function emptyForm(): StepForm {
  return { reasonCode: "", reason: "", nextStatus: "" };
}

export function OperationsOrderDetailView({
  locale,
  id,
  scenario,
  status,
  page,
}: {
  locale: Locale;
  id: string;
  scenario: OpsScenario;
  status: string;
  page: number;
}) {
  return (
    <OpsAreaGate locale={locale} area="orders">
      <OperationsOrderDetailContent locale={locale} id={id} scenario={scenario} status={status} page={page} />
    </OpsAreaGate>
  );
}

function OperationsOrderDetailContent({
  locale,
  id,
  scenario,
  status,
  page,
}: {
  locale: Locale;
  id: string;
  scenario: OpsScenario;
  status: string;
  page: number;
}) {
  const tr = useOpsT();
  const router = useRouter();
  const data = useOpsData();
  const actions = useOpsActions();
  const personaId = useOpsPersonaId();
  const [forms, setForms] = useState<Record<string, StepForm>>({});
  const [errors, setErrors] = useState<Record<string, OpsError | undefined>>({});
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});

  const order = getOrder(data, id);
  const refreshHref = opsQueryHref(locale, PATH, { scenario: "default", status, page });
  const inlineScenario =
    scenario === "loading" || scenario === "error" || scenario === "empty" ? scenario : null;

  if (!order) {
    return (
      <OpsStack>
        <OpsScenarioNotice scenario={scenario} refreshHref={refreshHref} />
        {inlineScenario === "loading" || inlineScenario === "error" || inlineScenario === "empty" ? (
          <OpsListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />
        ) : (
          <OpsNotFound />
        )}
      </OpsStack>
    );
  }

  const payment = getPaymentForOrder(data, order.id);
  const shipments = getShipmentsForOrder(data, order.id);

  function updateForm(shipmentId: string, patch: Partial<StepForm>) {
    setForms((current) => ({
      ...current,
      [shipmentId]: { ...(current[shipmentId] ?? emptyForm()), ...patch },
    }));
  }

  function submitStep(shipment: MockAdminShipmentView) {
    if (!personaId) return;
    const form = forms[shipment.id] ?? emptyForm();
    const nextStatus = opsSelectValue(form.nextStatus, nextStatusMap[shipment.status]);
    const result = actions.advanceShipment(
      {
        locale,
        stale: scenario === "stale",
        shipmentId: shipment.id,
        nextStatus: nextStatus as OpsShipmentStatus,
        reasonCode: form.reasonCode as OpsReasonCode,
        reason: form.reason,
      },
      personaId,
    );
    if (!result.ok) {
      setErrors((current) => ({ ...current, [shipment.id]: result.error }));
      setSavedIds((current) => ({ ...current, [shipment.id]: false }));
      return;
    }
    setErrors((current) => ({ ...current, [shipment.id]: undefined }));
    setSavedIds((current) => ({ ...current, [shipment.id]: true }));
    setForms((current) => ({ ...current, [shipment.id]: emptyForm() }));
  }

  return (
    <OpsStack>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={opsQueryHref(locale, PATH, { status, page })} className="text-sm font-medium underline underline-offset-4">
            {tr("operations.common.backToHub")}
          </Link>
          <Badge variant="secondary">{tr("operations.prototypeBadge")}</Badge>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{order.orderNumber}</h1>
        <p className="text-sm text-muted-foreground">
          {tr("operations.fields.customer")}: {opsText(order.customerLabel, locale)} · {opsText(order.placedAtLabel, locale)}
        </p>
        <OpsPolicyList kinds={["separation", "snapshots", "noTax", "firstPartyNoCommission", "returnWindow", "refundWindow"]} />
      </header>

      <OpsScenarioNotice scenario={scenario} refreshHref={refreshHref} />
      <OpsListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />

      {inlineScenario === null ? (
        <>
          <section className="space-y-3" aria-labelledby="ops-order-summary">
            <h2 id="ops-order-summary" className="text-base font-semibold">{tr("operations.detail.orderSummary")}</h2>
            <CardShell>
              <CardContent className="space-y-4">
                <OpsDetailGrid>
                  <OpsField labelKey="operations.fields.fulfilmentStatus"><OpsStatusChip status={order.status} /></OpsField>
                  <OpsField labelKey="operations.fields.paymentStatus">
                    {payment ? <OpsStatusChip status={payment.status} /> : tr("operations.common.none")}
                  </OpsField>
                  <OpsField labelKey="operations.fields.paymentMethod"><OpsStatusChip status={order.method} /></OpsField>
                </OpsDetailGrid>
                <OpsSectionHeader title={tr("operations.detail.orderSnapshots")} />
                <OpsDetailGrid>
                  <OpsField labelKey="operations.fields.subtotal">{opsMoney(order.subtotalPoisha, locale)}</OpsField>
                  <OpsField labelKey="operations.fields.deliveryFee">{opsMoney(order.deliveryFeePoisha, locale)}</OpsField>
                  <OpsField labelKey="operations.fields.discount">{opsMoney(order.discountPoisha, locale)}</OpsField>
                  <OpsField labelKey="operations.fields.tax">{opsMoney(order.taxPoisha, locale)}</OpsField>
                  <OpsField labelKey="operations.fields.total">{opsMoney(order.totalPoisha, locale)}</OpsField>
                </OpsDetailGrid>
                {payment ? (
                  <Link
                    href={opsDetailHref(locale, "payments", payment.id)}
                    className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
                  >
                    {tr("operations.detail.paymentSummary")}
                  </Link>
                ) : (
                  <p className="text-sm text-muted-foreground">{tr("operations.detail.noPayment")}</p>
                )}
              </CardContent>
            </CardShell>
          </section>

          <section className="space-y-3" aria-labelledby="ops-shipments">
            <h2 id="ops-shipments" className="text-base font-semibold">{tr("operations.detail.shipments")}</h2>
            {shipments.length === 0 ? (
              <p className="text-sm text-muted-foreground">{tr("operations.detail.noItems")}</p>
            ) : (
              <div className="space-y-4">
                {shipments.map((shipment) => {
                  const form = forms[shipment.id] ?? emptyForm();
                  const nextStatuses = nextStatusMap[shipment.status];
                  const nextStatus = opsSelectValue(form.nextStatus, nextStatuses);
                  const sellerManaged = shipment.method === "seller_managed";
                  const disabledReasonKey = sellerManaged
                    ? "operations.detail.sellerManagedNotice"
                    : nextStatuses.length === 0
                      ? "operations.detail.terminalNotice"
                      : undefined;

                  return (
                    <DetailShell key={shipment.id}>
                      <CardHeader className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold">{opsText(shipment.shopLabel, locale)}</h3>
                          <OpsStatusChip status={shipment.sellerKind} />
                          <OpsStatusChip status={shipment.method} />
                          <OpsStatusChip status={shipment.status} />
                          <OpsStatusChip status={shipment.codStatus} />
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {shipment.id} · {tr("operations.fields.trackingCode")}: {shipment.trackingCode ?? tr("operations.common.none")}
                        </p>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[36rem] text-left text-sm">
                            <thead className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                              <tr>
                                <th scope="col" className="px-2 py-2">{tr("operations.fields.item")}</th>
                                <th scope="col" className="px-2 py-2">{tr("operations.fields.variant")}</th>
                                <th scope="col" className="px-2 py-2">{tr("operations.fields.quantity")}</th>
                                <th scope="col" className="px-2 py-2">{tr("operations.fields.unitPrice")}</th>
                                <th scope="col" className="px-2 py-2">{tr("operations.fields.lineTotal")}</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y">
                              {shipment.items.map((item) => (
                                <tr key={item.id}>
                                  <td className="px-2 py-2">{opsText(item.title, locale)}</td>
                                  <td className="px-2 py-2">{opsText(item.variantLabel, locale)}</td>
                                  <td className="px-2 py-2 tabular-nums">{item.quantity}</td>
                                  <td className="px-2 py-2 tabular-nums">{opsMoney(item.unitPricePoisha, locale)}</td>
                                  <td className="px-2 py-2 tabular-nums">{opsMoney(item.lineTotalPoisha, locale)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div className="space-y-2">
                          <p className="text-xs font-medium text-muted-foreground">{tr("operations.fields.statusHistory")}</p>
                          {shipment.statusHistory.length === 0 ? (
                            <p className="text-sm text-muted-foreground">{tr("operations.detail.noHistory")}</p>
                          ) : (
                            <ul className="divide-y rounded-lg border">
                              {shipment.statusHistory.map((event) => (
                                <li key={event.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
                                  <span><OpsStatusChip status={event.status} /></span>
                                  <span className="text-muted-foreground">{opsText(event.atLabel, locale)}</span>
                                  <span className="text-muted-foreground">{event.note ?? tr("operations.common.none")}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {shipment.paymentMethod === "cod" ? (
                            <Link
                              href={opsDetailHref(locale, "cod", shipment.id)}
                              className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
                            >
                              {tr("operations.detail.codSummary")}
                            </Link>
                          ) : null}
                          {shipment.method === "careu_managed" ? (
                            <Link
                              href={opsDetailHref(locale, "delivery", shipment.id)}
                              className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
                            >
                              {tr("operations.areas.delivery.title")}
                            </Link>
                          ) : null}
                        </div>

                        <OpsActionForm
                          action="advance_shipment"
                          submitLabelKey="operations.form.advance"
                          onSubmit={() => submitStep(shipment)}
                          error={errors[shipment.id]}
                          successMessage={savedIds[shipment.id] ? tr("operations.form.recorded") : undefined}
                          disabledReasonKey={disabledReasonKey}
                        >
                          <OpsSelect
                            labelKey="operations.fields.targetStatus"
                            value={nextStatus}
                            options={OPS_SHIPMENT_STATUSES.filter((value) => nextStatuses.includes(value))}
                            onChange={(value) => updateForm(shipment.id, { nextStatus: value })}
                          />
                          <OpsReasonFields
                            action="advance_shipment"
                            reasonCode={form.reasonCode}
                            reason={form.reason}
                            onReasonCodeChange={(value) => updateForm(shipment.id, { reasonCode: value })}
                            onReasonChange={(value) => updateForm(shipment.id, { reason: value })}
                          />
                        </OpsActionForm>
                      </CardContent>
                    </DetailShell>
                  );
                })}
              </div>
            )}
          </section>

          <section className="space-y-3" aria-labelledby="ops-order-activity">
            <h2 id="ops-order-activity" className="text-base font-semibold">{tr("operations.hub.activityTitle")}</h2>
            <OpsActivityList
              events={data.activity.filter((item) => item.subjectId === order.id || shipments.some((shipment) => shipment.id === item.subjectId))}
              locale={locale}
            />
          </section>
        </>
      ) : null}
    </OpsStack>
  );
}
