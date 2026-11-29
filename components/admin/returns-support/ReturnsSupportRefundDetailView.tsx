"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { CardShell, CardContent, CardHeader, DetailShell } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import {
  getAreaDetail,
  type RefundStatus,
  type ReturnsSupportReasonCode,
  type ReturnsSupportScenario,
} from "@/lib/mock/platform-admin/returns-support";
import {
  useReturnsSupportActions,
  useReturnsSupportData,
  useReturnsSupportPersonaId,
} from "@/lib/store/admin/returns-support-hooks";
import type { ReturnsSupportError } from "@/lib/store/admin/returns-support-types";
import { rsText } from "./returns-support-i18n";
import {
  RsActivityList,
  RsActionForm,
  RsAreaGate,
  RsDetailGrid,
  RsField,
  RsInput,
  RsListState,
  RsMoney,
  RsNotFound,
  RsPolicyList,
  RsReasonFields,
  RsScenarioNotice,
  RsSectionHeader,
  RsSelect,
  RsStack,
  RsStatusChip,
  RsActor,
  RsTextarea,
  rsDetailHref,
  rsQueryHref,
  useRsT,
} from "./returns-support-ui";

type RefundForm = {
  targetStatus: RefundStatus | "";
  reasonCode: ReturnsSupportReasonCode | "";
  reason: string;
  transactionReference: string;
  failureReason: string;
};

const PATH = "/admin/returns-support/refunds";
const AREA = "refunds" as const;

const REFUND_TRANSITIONS: Record<RefundStatus, readonly RefundStatus[]> = {
  REQUESTED: ["UNDER_REVIEW", "REJECTED"],
  UNDER_REVIEW: ["APPROVED", "REJECTED"],
  APPROVED: ["PROCESSING"],
  PROCESSING: ["COMPLETED", "FAILED"],
  COMPLETED: [],
  FAILED: [],
  REJECTED: [],
};

function emptyForm(): RefundForm {
  return {
    targetStatus: "",
    reasonCode: "",
    reason: "",
    transactionReference: "",
    failureReason: "",
  };
}

export function ReturnsSupportRefundDetailView({
  locale,
  id,
  scenario,
  status,
  page,
}: {
  locale: Locale;
  id: string;
  scenario: ReturnsSupportScenario;
  status: string;
  page: number;
}) {
  return (
    <RsAreaGate locale={locale} area={AREA} scenario={scenario}>
      <ReturnsSupportRefundDetailContent
        locale={locale}
        id={id}
        scenario={scenario}
        status={status}
        page={page}
      />
    </RsAreaGate>
  );
}

function ReturnsSupportRefundDetailContent({
  locale,
  id,
  scenario,
  status,
  page,
}: {
  locale: Locale;
  id: string;
  scenario: ReturnsSupportScenario;
  status: string;
  page: number;
}) {
  const tr = useRsT();
  const router = useRouter();
  const data = useReturnsSupportData();
  const actions = useReturnsSupportActions();
  const personaId = useReturnsSupportPersonaId();
  const [form, setForm] = useState<RefundForm>(emptyForm);
  const [error, setError] = useState<ReturnsSupportError | undefined>();
  const [successMessage, setSuccessMessage] = useState<string | undefined>();

  const detail = scenario === "not_found" ? null : getAreaDetail(AREA, id, data);
  const record = detail && "snapshotAmountPoisha" in detail ? detail : null;
  const refreshHref = rsQueryHref(locale, PATH, { scenario: "default", status, page });
  const inlineScenario =
    scenario === "loading" || scenario === "error" || scenario === "empty" ? scenario : null;

  if (!record) {
    return (
      <RsStack>
        {scenario !== "not_found" ? (
          <RsScenarioNotice locale={locale} scenario={scenario} refreshHref={refreshHref} />
        ) : null}
        {inlineScenario ? (
          <RsListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />
        ) : (
          <RsNotFound locale={locale} />
        )}
      </RsStack>
    );
  }

  const resolvedRecord = record;
  const allowedStatuses = REFUND_TRANSITIONS[record.status];
  const targetStatus =
    form.targetStatus && allowedStatuses.includes(form.targetStatus) ? form.targetStatus : "";
  const needsTransaction = targetStatus === "PROCESSING" || targetStatus === "COMPLETED";
  const needsFailureReason = targetStatus === "FAILED";

  function updateForm(patch: Partial<RefundForm>) {
    setForm((current) => ({ ...current, ...patch }));
  }

  function submitDecision() {
    if (!personaId || !targetStatus) return;
    const result = actions.recordRefundDecision(
      {
        locale,
        stale: scenario === "stale",
        refundId: resolvedRecord.id,
        targetStatus,
        transactionReference: form.transactionReference.trim() || undefined,
        failureReason: form.failureReason.trim() || undefined,
        reasonCode: form.reasonCode as ReturnsSupportReasonCode,
        reason: form.reason,
      },
      personaId,
    );
    if (!result.ok) {
      setError(result.error);
      setSuccessMessage(undefined);
      return;
    }
    setError(undefined);
    setSuccessMessage(tr("returnsSupport.state.successMessage"));
    setForm(emptyForm());
  }

  return (
    <RsStack>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={rsQueryHref(locale, PATH, { status, page })}
            className="text-sm font-medium underline underline-offset-4"
          >
            {tr("returnsSupport.common.backToHub")}
          </Link>
          <Badge variant="secondary">{tr("returnsSupport.prototypeBadge")}</Badge>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{record.id}</h1>
        <p className="text-sm text-muted-foreground">
          {tr("returnsSupport.common.order")}: {record.orderNumber} · {tr("returnsSupport.common.item")}: {" "}
          {record.itemId} · {rsText(record.requestedAtLabel, locale)}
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

      {inlineScenario === null ? (
        <>
          <section className="space-y-3" aria-labelledby="rs-refund-summary">
            <h2 id="rs-refund-summary" className="text-base font-semibold">
              {tr("returnsSupport.areas.refunds.title")}
            </h2>
            <CardShell>
              <CardContent className="space-y-4">
                <RsDetailGrid>
                  <RsField labelKey="returnsSupport.fields.refundId">{record.id}</RsField>
                  <RsField labelKey="returnsSupport.common.order">{record.orderNumber}</RsField>
                  <RsField labelKey="returnsSupport.common.item">{record.itemId}</RsField>
                  <RsField labelKey="returnsSupport.common.shop">{rsText(record.shopLabel, locale)}</RsField>
                  <RsField labelKey="returnsSupport.common.status">
                    <RsStatusChip status={record.status} />
                  </RsField>
                  <RsField labelKey="returnsSupport.common.amount">
                    <RsMoney amountPoisha={record.snapshotAmountPoisha} locale={locale} />
                  </RsField>
                  <RsField labelKey="returnsSupport.fields.amountPoisha">
                    <span className="tabular-nums">{record.snapshotAmountPoisha}</span>
                  </RsField>
                  <RsField labelKey="returnsSupport.common.method">
                    {rsText(record.methodStatusLabel, locale)}
                  </RsField>
                  <RsField labelKey="returnsSupport.common.reason">{record.reason}</RsField>
                  <RsField labelKey="returnsSupport.common.actor">
                    <RsActor personaId={record.requestedBy} />
                  </RsField>
                  <RsField labelKey="returnsSupport.common.time">
                    {rsText(record.requestedAtLabel, locale)}
                  </RsField>
                  {record.updatedAtLabel ? (
                    <RsField labelKey="returnsSupport.common.history">
                      {rsText(record.updatedAtLabel, locale)}
                    </RsField>
                  ) : null}
                  <RsField labelKey="returnsSupport.fields.transactionReference">
                    {record.transactionReference ?? tr("returnsSupport.common.none")}
                  </RsField>
                </RsDetailGrid>
                <RsSectionHeader title={tr("returnsSupport.common.linkedReturn")} />
                <div className="flex flex-wrap gap-2">
                  {record.returnRequestId ? (
                    <Link
                      href={rsDetailHref(locale, "returns", record.returnRequestId)}
                      className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
                    >
                      {record.returnRequestId}
                    </Link>
                  ) : (
                    <p className="text-sm text-muted-foreground">{tr("returnsSupport.common.none")}</p>
                  )}
                </div>
              </CardContent>
            </CardShell>
          </section>

          <section className="space-y-3" aria-labelledby="rs-refund-decision">
            <h2 id="rs-refund-decision" className="text-base font-semibold">
              {tr("returnsSupport.common.actions")}
            </h2>
            <DetailShell>
              <CardHeader className="space-y-2">
                <h3 className="text-sm font-semibold">{tr("returnsSupport.fields.targetStatus")}</h3>
                <p className="text-xs text-muted-foreground">{tr("returnsSupport.prototypeNote")}</p>
              </CardHeader>
              <CardContent>
                <RsActionForm
                  action="decide_refund"
                  onSubmit={submitDecision}
                  error={error}
                  successMessage={successMessage}
                  disabledReasonKey={allowedStatuses.length === 0 ? "returnsSupport.errors.terminal" : undefined}
                >
                  <RsSelect
                    labelKey="returnsSupport.fields.targetStatus"
                    value={targetStatus}
                    options={allowedStatuses}
                    placeholderKey="returnsSupport.form.chooseStatus"
                    onChange={(value) => updateForm({ targetStatus: value as RefundStatus | "" })}
                  />
                  {needsTransaction ? (
                    <RsInput
                      labelKey="returnsSupport.fields.transactionReference"
                      value={form.transactionReference}
                      placeholderKey="returnsSupport.form.referencePlaceholder"
                      onChange={(value) => updateForm({ transactionReference: value })}
                    />
                  ) : null}
                  {needsFailureReason ? (
                    <RsTextarea
                      labelKey="returnsSupport.fields.failureReason"
                      value={form.failureReason}
                      placeholderKey="returnsSupport.form.reasonPlaceholder"
                      onChange={(value) => updateForm({ failureReason: value })}
                    />
                  ) : null}
                  <RsReasonFields
                    action="decide_refund"
                    reasonCode={form.reasonCode}
                    reason={form.reason}
                    onReasonCodeChange={(value) => updateForm({ reasonCode: value })}
                    onReasonChange={(value) => updateForm({ reason: value })}
                  />
                </RsActionForm>
              </CardContent>
            </DetailShell>
          </section>

          <section className="space-y-3" aria-labelledby="rs-refund-activity">
            <h2 id="rs-refund-activity" className="text-base font-semibold">
              {tr("returnsSupport.hub.activityTitle")}
            </h2>
            <RsActivityList
              events={data.activity.filter(
                (event) => event.entityId === record.id || event.entityId === record.returnRequestId,
              )}
              locale={locale}
            />
          </section>
        </>
      ) : null}
    </RsStack>
  );
}
