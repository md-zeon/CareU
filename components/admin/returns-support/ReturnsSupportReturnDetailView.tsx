"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { CardShell, CardContent, CardHeader, DetailShell } from "@/components/storefront/primitives";
import { withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";
import {
  getAreaDetail,
  getRefundForReturn,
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
  RsListState,
  RsNotFound,
  RsPolicyList,
  RsReasonFields,
  RsScenarioNotice,
  RsSectionHeader,
  RsSelect,
  RsStack,
  RsStatusChip,
  RsActor,
  rsDetailHref,
  rsQueryHref,
  useRsT,
} from "./returns-support-ui";

type ReturnDecisionStatus = "APPROVED" | "REJECTED";

type ReturnForm = {
  targetStatus: ReturnDecisionStatus | "";
  reasonCode: ReturnsSupportReasonCode | "";
  reason: string;
};

const PATH = "/admin/returns-support/returns";
const AREA = "returns" as const;
const DECISION_STATUSES: readonly ReturnDecisionStatus[] = ["APPROVED", "REJECTED"];

function emptyForm(): ReturnForm {
  return { targetStatus: "", reasonCode: "", reason: "" };
}

export function ReturnsSupportReturnDetailView({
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
      <ReturnsSupportReturnDetailContent
        locale={locale}
        id={id}
        scenario={scenario}
        status={status}
        page={page}
      />
    </RsAreaGate>
  );
}

function ReturnsSupportReturnDetailContent({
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
  const [form, setForm] = useState<ReturnForm>(emptyForm);
  const [error, setError] = useState<ReturnsSupportError | undefined>();
  const [successMessage, setSuccessMessage] = useState<string | undefined>();

  const detail = scenario === "not_found" ? null : getAreaDetail(AREA, id, data);
  const record = detail && "itemIds" in detail ? detail : null;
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
  const refund = getRefundForReturn(record.id, data);
  const canDecide = record.status === "REQUESTED" || record.status === "UNDER_REVIEW";
  const allowedStatuses = canDecide ? DECISION_STATUSES : [];
  const targetStatus =
    form.targetStatus && allowedStatuses.includes(form.targetStatus) ? form.targetStatus : "";

  function updateForm(patch: Partial<ReturnForm>) {
    setForm((current) => ({ ...current, ...patch }));
  }

  function submitDecision() {
    if (!personaId || !targetStatus) return;
    const result = actions.recordReturnDecision(
      {
        locale,
        stale: scenario === "stale",
        returnId: resolvedRecord.id,
        targetStatus,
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
          {tr("returnsSupport.common.order")}: {record.orderNumber} · {tr("returnsSupport.common.customer")}: {" "}
          <RsActor personaId={record.customerPersonaId} /> · {rsText(record.requestedAtLabel, locale)}
        </p>
        <RsPolicyList
          kinds={["returnWindow", "refundWindow", "supportFinanceSeparated", "noRealAudit"]}
        />
      </header>

      <RsScenarioNotice locale={locale} scenario={scenario} refreshHref={refreshHref} />
      <RsListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />

      {inlineScenario === null ? (
        <>
          <section className="space-y-3" aria-labelledby="rs-return-summary">
            <h2 id="rs-return-summary" className="text-base font-semibold">
              {tr("returnsSupport.areas.returns.title")}
            </h2>
            <CardShell>
              <CardContent className="space-y-4">
                <RsDetailGrid>
                  <RsField labelKey="returnsSupport.fields.returnId">{record.id}</RsField>
                  <RsField labelKey="returnsSupport.common.order">
                    <Link
                      href={withLocale(locale, `/account/orders/${record.orderNumber}`)}
                      className="font-medium underline underline-offset-4"
                    >
                      {record.orderNumber}
                    </Link>
                  </RsField>
                  <RsField labelKey="returnsSupport.common.item">
                    {record.itemIds.length > 0 ? record.itemIds.join(", ") : tr("returnsSupport.common.none")}
                  </RsField>
                  <RsField labelKey="returnsSupport.common.shop">{rsText(record.shopLabel, locale)}</RsField>
                  <RsField labelKey="returnsSupport.common.customer">
                    <RsActor personaId={record.customerPersonaId} />
                  </RsField>
                  <RsField labelKey="returnsSupport.common.actor">
                    <RsActor personaId={record.requestedBy} />
                  </RsField>
                  <RsField labelKey="returnsSupport.common.status">
                    <RsStatusChip status={record.status} />
                  </RsField>
                  <RsField labelKey="returnsSupport.common.reason">{rsText(record.reason, locale)}</RsField>
                  <RsField labelKey="returnsSupport.common.description">{record.description}</RsField>
                  <RsField labelKey="returnsSupport.common.time">{rsText(record.requestedAtLabel, locale)}</RsField>
                  {record.reviewReason ? (
                    <RsField labelKey="returnsSupport.fields.decisionReason">{record.reviewReason}</RsField>
                  ) : null}
                  {record.reviewedAtLabel ? (
                    <RsField labelKey="returnsSupport.common.history">
                      {rsText(record.reviewedAtLabel, locale)}
                    </RsField>
                  ) : null}
                </RsDetailGrid>
                <RsSectionHeader title={tr("returnsSupport.common.linkedRefund")} />
                <div className="flex flex-wrap gap-2">
                  {refund ? (
                    <Link
                      href={rsDetailHref(locale, "refunds", refund.id)}
                      className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
                    >
                      {refund.id}
                    </Link>
                  ) : (
                    <p className="text-sm text-muted-foreground">{tr("returnsSupport.common.none")}</p>
                  )}
                </div>
              </CardContent>
            </CardShell>
          </section>

          <section className="space-y-3" aria-labelledby="rs-return-links">
            <h2 id="rs-return-links" className="text-base font-semibold">
              {tr("returnsSupport.common.linkedDispute")}
            </h2>
            <CardShell>
              <CardContent className="space-y-3">
                {record.disputeId ? (
                  <Link
                    href={rsDetailHref(locale, "disputes", record.disputeId)}
                    className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
                  >
                    {record.disputeId}
                  </Link>
                ) : (
                  <p className="text-sm text-muted-foreground">{tr("returnsSupport.common.none")}</p>
                )}
              </CardContent>
            </CardShell>
          </section>

          <section className="space-y-3" aria-labelledby="rs-return-decision">
            <h2 id="rs-return-decision" className="text-base font-semibold">
              {tr("returnsSupport.common.actions")}
            </h2>
            <DetailShell>
              <CardHeader className="space-y-2">
                <h3 className="text-sm font-semibold">{tr("returnsSupport.fields.decisionReason")}</h3>
                <p className="text-xs text-muted-foreground">{tr("returnsSupport.prototypeNote")}</p>
              </CardHeader>
              <CardContent>
                <RsActionForm
                  action="decide_return"
                  onSubmit={submitDecision}
                  error={error}
                  successMessage={successMessage}
                  disabledReasonKey={canDecide ? undefined : "returnsSupport.errors.terminal"}
                >
                  <RsSelect
                    labelKey="returnsSupport.fields.targetStatus"
                    value={targetStatus}
                    options={DECISION_STATUSES}
                    placeholderKey="returnsSupport.form.chooseStatus"
                    onChange={(value) =>
                      updateForm({ targetStatus: value as ReturnDecisionStatus | "" })
                    }
                  />
                  <RsReasonFields
                    action="decide_return"
                    reasonCode={form.reasonCode}
                    reason={form.reason}
                    onReasonCodeChange={(value) => updateForm({ reasonCode: value })}
                    onReasonChange={(value) => updateForm({ reason: value })}
                  />
                </RsActionForm>
              </CardContent>
            </DetailShell>
          </section>

          <section className="space-y-3" aria-labelledby="rs-return-activity">
            <h2 id="rs-return-activity" className="text-base font-semibold">
              {tr("returnsSupport.hub.activityTitle")}
            </h2>
            <RsActivityList
              events={data.activity.filter(
                (event) => event.entityId === record.id || event.entityId === refund?.id,
              )}
              locale={locale}
            />
          </section>
        </>
      ) : null}
    </RsStack>
  );
}
