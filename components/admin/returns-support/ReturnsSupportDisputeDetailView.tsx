"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CardContent, DetailShell } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import {
  getAreaDetail,
  type DisputeReview,
  type ReturnsSupportReasonCode,
  type ReturnsSupportScenario,
} from "@/lib/mock/platform-admin/returns-support";
import { useReturnsSupportActions, useReturnsSupportData, useReturnsSupportPersonaId } from "@/lib/store/admin/returns-support-hooks";
import type { ReturnsSupportError } from "@/lib/store/admin/returns-support-types";
import { rsText } from "./returns-support-i18n";
import {
  RsActionForm,
  RsActor,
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
  RsTextarea,
  rsDetailHref,
  rsQueryHref,
  useRsT,
} from "./returns-support-ui";

type ResolveForm = {
  targetStatus: "RESOLVED" | "REJECTED" | "CANCELLED" | "";
  resolution: string;
  eligibilityImpact: string;
  moneyImpactPoisha: string;
  reasonCode: ReturnsSupportReasonCode | "";
  reason: string;
};

const PATH = "/admin/returns-support/disputes";
const DECISION_STATUSES = ["RESOLVED", "REJECTED", "CANCELLED"] as const;

function emptyForm(): ResolveForm {
  return {
    targetStatus: "",
    resolution: "",
    eligibilityImpact: "",
    moneyImpactPoisha: "",
    reasonCode: "",
    reason: "",
  };
}

export function ReturnsSupportDisputeDetailView({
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
    <RsAreaGate locale={locale} area="disputes" scenario={scenario}>
      <ReturnsSupportDisputeDetailContent locale={locale} id={id} scenario={scenario} status={status} page={page} />
    </RsAreaGate>
  );
}

function ReturnsSupportDisputeDetailContent({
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
  const [form, setForm] = useState<ResolveForm>(emptyForm());
  const [error, setError] = useState<ReturnsSupportError | undefined>();
  const [saved, setSaved] = useState(false);

  const detail = getAreaDetail("disputes", id, data) as DisputeReview | null;
  const refreshHref = rsQueryHref(locale, PATH, { scenario: "default", status, page });
  const inlineScenario =
    scenario === "loading" || scenario === "error" || scenario === "empty" ? scenario : null;

  if (!detail) {
    return (
      <RsStack>
        <RsScenarioNotice locale={locale} scenario={scenario} refreshHref={refreshHref} />
        {inlineScenario ? (
          <RsListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />
        ) : (
          <RsNotFound locale={locale} />
        )}
      </RsStack>
    );
  }

  const resolvedDetail = detail;
  const relatedReturn = detail.itemId
    ? data.returns.find((item) => item.shopId === detail.shopId && item.itemIds.includes(detail.itemId as string))
    : undefined;
  const relatedRefund = detail.itemId
    ? data.refunds.find((item) => item.shopId === detail.shopId && item.itemId === detail.itemId)
    : undefined;
  const isTerminal = detail.status === "RESOLVED" || detail.status === "REJECTED" || detail.status === "CANCELLED";

  function updateForm(patch: Partial<ResolveForm>) {
    setForm((current) => ({ ...current, ...patch }));
  }

  function submit() {
    if (!personaId) return;
    const moneyImpactPoisha = form.moneyImpactPoisha.trim();
    const result = actions.resolveDispute(
      {
        locale,
        stale: scenario === "stale",
        disputeId: resolvedDetail.id,
        targetStatus: form.targetStatus as "RESOLVED" | "REJECTED" | "CANCELLED",
        resolution: form.resolution,
        eligibilityImpact: form.eligibilityImpact,
        ...(moneyImpactPoisha ? { moneyImpactPoisha } : {}),
        reasonCode: form.reasonCode as ReturnsSupportReasonCode,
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
    <RsStack>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={rsQueryHref(locale, PATH, { status, page })} className="text-sm font-medium underline underline-offset-4">
            {tr("returnsSupport.common.backToHub")}
          </Link>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{detail.id}</h1>
        <p className="text-sm text-muted-foreground">
          {tr("returnsSupport.common.shop")}: {rsText(detail.shopLabel, locale)}
          {detail.orderNumber ? ` · ${tr("returnsSupport.common.order")}: ${detail.orderNumber}` : ""}
        </p>
        <RsPolicyList kinds={["returnWindow", "refundLimits", "supportFinanceSeparated", "noRealAudit"]} />
      </header>

      <RsScenarioNotice locale={locale} scenario={scenario} refreshHref={refreshHref} />
      <RsListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />

      {inlineScenario === null ? (
        <>
          <DetailShell>
            <CardContent className="space-y-4 py-4">
              <RsSectionHeader title={tr("returnsSupport.common.status")} />
              <RsDetailGrid>
                <RsField labelKey="returnsSupport.fields.disputeId">{detail.id}</RsField>
                <RsField labelKey="returnsSupport.common.status"><RsStatusChip status={detail.status} /></RsField>
                <RsField labelKey="returnsSupport.common.shop">{rsText(detail.shopLabel, locale)}</RsField>
                <RsField labelKey="returnsSupport.fields.orderNumber">{detail.orderNumber ?? tr("returnsSupport.common.none")}</RsField>
                <RsField labelKey="returnsSupport.fields.itemId">{detail.itemId ?? tr("returnsSupport.common.none")}</RsField>
                <RsField labelKey="returnsSupport.common.time">{rsText(detail.createdAtLabel, locale)}</RsField>
              </RsDetailGrid>
            </CardContent>
          </DetailShell>

          <DetailShell>
            <CardContent className="space-y-4 py-4">
              <RsSectionHeader title={tr("returnsSupport.common.customerExplanation")} />
              <p className="text-sm whitespace-pre-wrap">{rsText(detail.customerExplanation, locale)}</p>
              <RsSectionHeader title={tr("returnsSupport.common.sellerExplanation")} />
              <p className="text-sm whitespace-pre-wrap">{rsText(detail.sellerExplanation, locale)}</p>
            </CardContent>
          </DetailShell>

          <DetailShell>
            <CardContent className="space-y-4 py-4">
              <RsSectionHeader title={tr("returnsSupport.common.evidence")} />
              {detail.evidenceLabels.length === 0 ? (
                <p className="text-sm text-muted-foreground">{tr("returnsSupport.form.noEvidence")}</p>
              ) : (
                <ul className="list-disc space-y-1 pl-5 text-sm">
                  {detail.evidenceLabels.map((label, index) => (
                    <li key={`${index}-${rsText(label, locale)}`}>{rsText(label, locale)}</li>
                  ))}
                </ul>
              )}
            </CardContent>
          </DetailShell>

          <DetailShell>
            <CardContent className="space-y-4 py-4">
              <RsSectionHeader title={tr("returnsSupport.common.history")} />
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">{tr("returnsSupport.common.order")}</p>
                  {detail.orderHistory.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{tr("returnsSupport.form.noHistory")}</p>
                  ) : (
                    <ul className="list-disc space-y-1 pl-5 text-sm">
                      {detail.orderHistory.map((entry, index) => (
                        <li key={`${index}-${rsText(entry, locale)}`}>{rsText(entry, locale)}</li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">{tr("returnsSupport.common.item")}</p>
                  {detail.itemHistory.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{tr("returnsSupport.form.noHistory")}</p>
                  ) : (
                    <ul className="list-disc space-y-1 pl-5 text-sm">
                      {detail.itemHistory.map((entry, index) => (
                        <li key={`${index}-${rsText(entry, locale)}`}>{rsText(entry, locale)}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </CardContent>
          </DetailShell>

          <DetailShell>
            <CardContent className="space-y-4 py-4">
              <RsSectionHeader title={tr("returnsSupport.common.history")} />
              {detail.history.length === 0 ? (
                <p className="text-sm text-muted-foreground">{tr("returnsSupport.form.noHistory")}</p>
              ) : (
                <ul className="divide-y rounded-lg border">
                  {detail.history.map((event) => (
                    <li key={event.id} className="flex flex-col gap-2 px-3 py-2 text-sm sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <RsStatusChip status={event.status} />
                          <span className="text-xs text-muted-foreground"><RsActor personaId={event.actorPersonaId} /></span>
                        </div>
                        {event.note ? <p className="text-xs text-muted-foreground">{event.note}</p> : null}
                      </div>
                      <span className="text-xs text-muted-foreground">{rsText(event.atLabel, locale)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </DetailShell>

          <DetailShell>
            <CardContent className="space-y-4 py-4">
              <RsSectionHeader title={tr("returnsSupport.common.eligibilityImpact")} />
              <RsDetailGrid>
                <RsField labelKey="returnsSupport.common.eligibilityImpact">{rsText(detail.eligibilityImpact, locale)}</RsField>
                <RsField labelKey="returnsSupport.common.moneyImpact">
                  {detail.moneyImpactPoisha ? (
                    <span className="space-x-2">
                      <RsMoney amountPoisha={detail.moneyImpactPoisha} locale={locale} />
                      <span className="text-xs text-muted-foreground">({detail.moneyImpactPoisha})</span>
                    </span>
                  ) : (
                    tr("returnsSupport.common.none")
                  )}
                </RsField>
                <RsField labelKey="returnsSupport.fields.decisionReason">{detail.decisionReason ?? tr("returnsSupport.common.none")}</RsField>
                <RsField labelKey="returnsSupport.common.resolution">
                  {detail.resolution ? rsText(detail.resolution, locale) : tr("returnsSupport.common.none")}
                </RsField>
              </RsDetailGrid>
              {(relatedReturn || relatedRefund) ? (
                <div className="flex flex-wrap gap-2">
                  {relatedReturn ? (
                    <Link
                      href={rsDetailHref(locale, "returns", relatedReturn.id)}
                      className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
                    >
                      {tr("returnsSupport.common.linkedReturn")}: {relatedReturn.id}
                    </Link>
                  ) : null}
                  {relatedRefund ? (
                    <Link
                      href={rsDetailHref(locale, "refunds", relatedRefund.id)}
                      className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
                    >
                      {tr("returnsSupport.common.linkedRefund")}: {relatedRefund.id}
                    </Link>
                  ) : null}
                </div>
              ) : null}
            </CardContent>
          </DetailShell>

          <DetailShell>
            <CardContent className="space-y-4 py-4">
              <RsSectionHeader title={tr("returnsSupport.action.resolve_dispute")} />
              <RsActionForm
                action="resolve_dispute"
                onSubmit={submit}
                error={error}
                successMessage={saved ? tr("returnsSupport.state.successMessage") : undefined}
                disabledReasonKey={isTerminal ? "returnsSupport.errors.terminal" : undefined}
              >
                <RsSelect
                  labelKey="returnsSupport.fields.targetStatus"
                  value={form.targetStatus}
                  options={DECISION_STATUSES}
                  placeholderKey="returnsSupport.form.chooseStatus"
                  onChange={(value) => updateForm({ targetStatus: value as ResolveForm["targetStatus"] })}
                />
                <RsTextarea
                  labelKey="returnsSupport.fields.resolution"
                  value={form.resolution}
                  onChange={(value) => updateForm({ resolution: value })}
                  placeholderKey="returnsSupport.form.resolutionPlaceholder"
                />
                <RsTextarea
                  labelKey="returnsSupport.fields.eligibilityImpact"
                  value={form.eligibilityImpact}
                  onChange={(value) => updateForm({ eligibilityImpact: value })}
                  placeholderKey="returnsSupport.form.impactPlaceholder"
                />
                <RsInput
                  labelKey="returnsSupport.fields.moneyImpactPoisha"
                  value={form.moneyImpactPoisha}
                  onChange={(value) => updateForm({ moneyImpactPoisha: value })}
                  placeholderKey="returnsSupport.fields.moneyImpactPoisha"
                />
                <RsReasonFields
                  action="resolve_dispute"
                  reasonCode={form.reasonCode}
                  reason={form.reason}
                  onReasonCodeChange={(value) => updateForm({ reasonCode: value })}
                  onReasonChange={(value) => updateForm({ reason: value })}
                />
              </RsActionForm>
            </CardContent>
          </DetailShell>
        </>
      ) : null}
    </RsStack>
  );
}
