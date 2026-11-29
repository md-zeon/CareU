"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CardShell, CardContent, CardHeader, DetailShell } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import {
  getOrder,
  getPayment,
  type OpsReasonCode,
  type OpsScenario,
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
  OpsInput,
  OpsListState,
  OpsNotFound,
  OpsPolicyNote,
  OpsReasonFields,
  OpsScenarioNotice,
  OpsSelect,
  OpsStack,
  OpsStatusChip,
  opsDetailHref,
  opsMoney,
  opsQueryHref,
  opsText,
  useOpsT,
} from "./operations-ui";

type ReconcileForm = {
  verificationReference: string;
  targetStatus: "settled" | "reconciled" | "";
  reasonCode: OpsReasonCode | "";
  reason: string;
};

const PATH = "/admin/orders/payments";

function emptyForm(): ReconcileForm {
  return { verificationReference: "", targetStatus: "", reasonCode: "", reason: "" };
}

export function OperationsPaymentDetailView({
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
    <OpsAreaGate locale={locale} area="payments">
      <OperationsPaymentDetailContent locale={locale} id={id} scenario={scenario} status={status} page={page} />
    </OpsAreaGate>
  );
}

function OperationsPaymentDetailContent({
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
  const [form, setForm] = useState<ReconcileForm>(emptyForm);
  const [error, setError] = useState<OpsError | undefined>();
  const [saved, setSaved] = useState(false);

  const payment = getPayment(data, id);
  const refreshHref = opsQueryHref(locale, PATH, { scenario: "default", status, page });
  const inlineScenario =
    scenario === "loading" || scenario === "error" || scenario === "empty" ? scenario : null;

  if (!payment) {
    return (
      <OpsStack>
        <OpsScenarioNotice scenario={scenario} refreshHref={refreshHref} />
        {inlineScenario ? (
          <OpsListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />
        ) : (
          <OpsNotFound />
        )}
      </OpsStack>
    );
  }

  const activePayment = payment;
  const terminal =
    payment.status === "failed" || payment.status === "settled" || payment.status === "reconciled";
  const targetOptions = payment.status === "pending" ? (["settled"] as const) : (["reconciled"] as const);
  const targetStatus = opsSelectValue(form.targetStatus, targetOptions);
  const order = getOrder(data, payment.orderId);

  function submit() {
    if (!personaId) return;
    const result = actions.reconcilePayment(
      {
        locale,
        stale: scenario === "stale",
        paymentId: activePayment.id,
        verificationReference: form.verificationReference,
        targetStatus: targetStatus as "settled" | "reconciled",
        reasonCode: form.reasonCode as OpsReasonCode,
        reason: form.reason,
      },
      personaId,
    );
    if (!result.ok) {
      setError(result.error);
      setSaved(false);
      return;
    }
    setError(undefined);
    setSaved(true);
    setForm(emptyForm());
  }

  return (
    <OpsStack>
      <header className="space-y-3">
        <Link href={opsQueryHref(locale, PATH, { status, page })} className="text-sm font-medium underline underline-offset-4">
          {tr("operations.common.backToHub")}
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{payment.reference}</h1>
        <p className="text-sm text-muted-foreground">{payment.id}</p>
        <OpsPolicyNote kind="browserRedirect" />
      </header>

      <OpsScenarioNotice scenario={scenario} refreshHref={refreshHref} />
      <OpsListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />

      {inlineScenario === null ? (
        <>
          <section className="space-y-3" aria-labelledby="ops-payment-summary">
            <h2 id="ops-payment-summary" className="text-base font-semibold">{tr("operations.detail.paymentSummary")}</h2>
            <DetailShell>
              <CardHeader className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <OpsStatusChip status={payment.status} />
                  <OpsStatusChip status={payment.method} />
                </div>
                <p className="text-xs text-muted-foreground">
                  {tr("operations.fields.provider")}: {opsText(payment.providerLabel, locale)}
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <OpsDetailGrid>
                  <OpsField labelKey="operations.fields.amount">{opsMoney(payment.amountPoisha, locale)}</OpsField>
                  <OpsField labelKey="operations.common.reference">{payment.reference}</OpsField>
                  <OpsField labelKey="operations.fields.order">
                    {order ? (
                      <Link
                        href={opsDetailHref(locale, "orders", order.id)}
                        className="underline underline-offset-4"
                      >
                        {order.orderNumber}
                      </Link>
                    ) : (
                      payment.orderId
                    )}
                  </OpsField>
                  <OpsField labelKey="operations.fields.recordedAt">{opsText(payment.createdAtLabel, locale)}</OpsField>
                  <OpsField labelKey="operations.fields.updatedAt">{opsText(payment.updatedAtLabel, locale)}</OpsField>
                </OpsDetailGrid>
                {order ? (
                  <p className="text-sm text-muted-foreground">
                    {tr("operations.fields.fulfilmentStatus")}: {tr(`operations.status.${order.status}`)}
                  </p>
                ) : null}
              </CardContent>
            </DetailShell>
          </section>

          <section className="space-y-3" aria-labelledby="ops-payment-history">
            <h2 id="ops-payment-history" className="text-base font-semibold">{tr("operations.fields.eventHistory")}</h2>
            {payment.events.length === 0 ? (
              <p className="text-sm text-muted-foreground">{tr("operations.detail.noHistory")}</p>
            ) : (
              <CardShell className="overflow-hidden">
                <ul className="divide-y">
                  {payment.events.map((event) => (
                    <li key={event.id} className="flex flex-col gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1">
                        <OpsStatusChip status={event.status} />
                        <p className="text-xs text-muted-foreground">{opsText(event.sourceLabel, locale)}</p>
                        {event.reference ? (
                          <p className="text-xs text-muted-foreground">{tr("operations.common.reference")}: {event.reference}</p>
                        ) : null}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        <p>{opsText(event.atLabel, locale)}</p>
                        {event.note ? <p>{event.note}</p> : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </CardShell>
            )}
          </section>

          <section className="space-y-3" aria-labelledby="ops-reconcile">
            <h2 id="ops-reconcile" className="text-base font-semibold">{tr("operations.form.reconcile")}</h2>
            <OpsActionForm
              action="reconcile_payment"
              submitLabelKey="operations.form.reconcile"
              onSubmit={submit}
              error={error}
              successMessage={saved ? tr("operations.form.recorded") : undefined}
              disabledReasonKey={terminal ? "operations.detail.terminalNotice" : undefined}
            >
              <OpsInput
                labelKey="operations.fields.verificationReference"
                value={form.verificationReference}
                onChange={(value) => setForm((current) => ({ ...current, verificationReference: value }))}
              />
              <OpsSelect
                labelKey="operations.fields.targetStatus"
                value={targetStatus}
                options={targetOptions}
                onChange={(value) => setForm((current) => ({ ...current, targetStatus: value }))}
              />
              <OpsReasonFields
                action="reconcile_payment"
                reasonCode={form.reasonCode}
                reason={form.reason}
                onReasonCodeChange={(value) => setForm((current) => ({ ...current, reasonCode: value }))}
                onReasonChange={(value) => setForm((current) => ({ ...current, reason: value }))}
              />
            </OpsActionForm>
          </section>

          <section className="space-y-3" aria-labelledby="ops-payment-activity">
            <h2 id="ops-payment-activity" className="text-base font-semibold">{tr("operations.hub.activityTitle")}</h2>
            <OpsActivityList events={data.activity.filter((item) => item.subjectId === payment.id)} locale={locale} />
          </section>
        </>
      ) : null}
    </OpsStack>
  );
}
