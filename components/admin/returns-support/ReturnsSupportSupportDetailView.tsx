"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CardContent, DetailShell } from "@/components/storefront/primitives";
import { withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";
import {
  getAreaDetail,
  SUPPORT_CASE_STATUSES,
  type ReturnsSupportReasonCode,
  type ReturnsSupportScenario,
  type SupportCaseReview,
  type SupportCaseStatus,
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
  RsListState,
  RsNotFound,
  RsPolicyList,
  RsReasonFields,
  RsScenarioNotice,
  RsSectionHeader,
  RsSelect,
  RsStack,
  RsStatusChip,
  RsTextarea,
  rsQueryHref,
  useRsT,
} from "./returns-support-ui";

type SupportForm = {
  targetStatus: SupportCaseStatus | "";
  messageBody: string;
  messageVisibility: "customer_visible" | "internal" | "";
  resolution: string;
  reasonCode: ReturnsSupportReasonCode | "";
  reason: string;
};

const PATH = "/admin/returns-support/support";
const VISIBILITY_OPTIONS = ["customer_visible", "internal"] as const;

function emptyForm(): SupportForm {
  return {
    targetStatus: "",
    messageBody: "",
    messageVisibility: "",
    resolution: "",
    reasonCode: "",
    reason: "",
  };
}

export function ReturnsSupportSupportDetailView({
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
    <RsAreaGate locale={locale} area="support" scenario={scenario}>
      <ReturnsSupportSupportDetailContent locale={locale} id={id} scenario={scenario} status={status} page={page} />
    </RsAreaGate>
  );
}

function ReturnsSupportSupportDetailContent({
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
  const [form, setForm] = useState<SupportForm>(emptyForm());
  const [error, setError] = useState<ReturnsSupportError | undefined>();
  const [saved, setSaved] = useState(false);

  const detail = getAreaDetail("support", id, data) as SupportCaseReview | null;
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

  function updateForm(patch: Partial<SupportForm>) {
    setForm((current) => ({ ...current, ...patch }));
  }

  function submit() {
    if (!personaId) return;
    const messageBody = form.messageBody.trim();
    const resolution = form.resolution.trim();
    const result = actions.updateSupportCase(
      {
        locale,
        stale: scenario === "stale",
        caseId: resolvedDetail.id,
        targetStatus: form.targetStatus as SupportCaseStatus,
        ...(messageBody ? { messageBody } : {}),
        ...(form.messageVisibility ? { messageVisibility: form.messageVisibility } : {}),
        ...(resolution ? { resolution } : {}),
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
        <p className="text-sm text-muted-foreground">{rsText(detail.subject, locale)}</p>
        <RsPolicyList kinds={["supportFinanceSeparated", "noPersonalData", "noRealAudit"]} />
      </header>

      <RsScenarioNotice locale={locale} scenario={scenario} refreshHref={refreshHref} />
      <RsListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />

      {inlineScenario === null ? (
        <>
          <DetailShell>
            <CardContent className="space-y-4 py-4">
              <RsSectionHeader title={tr("returnsSupport.common.status")} />
              <RsDetailGrid>
                <RsField labelKey="returnsSupport.fields.caseId">{detail.id}</RsField>
                <RsField labelKey="returnsSupport.common.subject">{rsText(detail.subject, locale)}</RsField>
                <RsField labelKey="returnsSupport.common.status"><RsStatusChip status={detail.status} /></RsField>
                <RsField labelKey="returnsSupport.common.reference">{rsText(detail.category, locale)}</RsField>
                <RsField labelKey="returnsSupport.common.status"><RsStatusChip status={detail.priority} /></RsField>
                <RsField labelKey="returnsSupport.common.time">{rsText(detail.createdAtLabel, locale)}</RsField>
                <RsField labelKey="returnsSupport.common.resolution">{detail.resolution ?? tr("returnsSupport.common.none")}</RsField>
                <RsField labelKey="returnsSupport.common.time">
                  {detail.resolvedAtLabel ? rsText(detail.resolvedAtLabel, locale) : tr("returnsSupport.common.none")}
                </RsField>
              </RsDetailGrid>

              <div className="flex flex-wrap gap-2">
                {detail.orderNumber ? (
                  <Link
                    href={withLocale(locale, "/admin/orders/orders")}
                    className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
                  >
                    {tr("returnsSupport.common.order")}: {detail.orderNumber}
                  </Link>
                ) : null}
                {detail.itemId ? (
                  <span className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium">
                    {tr("returnsSupport.common.item")}: {detail.itemId}
                  </span>
                ) : null}
              </div>
            </CardContent>
          </DetailShell>

          <DetailShell>
            <CardContent className="space-y-4 py-4">
              <RsSectionHeader title={tr("returnsSupport.common.history")} />
              {detail.statusEvents.length === 0 ? (
                <p className="text-sm text-muted-foreground">{tr("returnsSupport.form.noHistory")}</p>
              ) : (
                <ul className="divide-y rounded-lg border">
                  {detail.statusEvents.map((event) => (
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
              <RsSectionHeader title={tr("returnsSupport.common.note")} />
              {detail.messages.length === 0 ? (
                <p className="text-sm text-muted-foreground">{tr("returnsSupport.form.noMessages")}</p>
              ) : (
                <ul className="space-y-3">
                  {detail.messages.map((message) => (
                    <li
                      key={message.id}
                      className={`rounded-lg border px-3 py-3 text-sm ${message.visibility === "internal" ? "border-amber-500/30 bg-amber-500/5" : "bg-background"}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">{rsText(message.authorLabel, locale)}</span>
                          <RsStatusChip status={message.visibility} />
                        </div>
                        <span className="text-xs text-muted-foreground">{rsText(message.atLabel, locale)}</span>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm">{message.body}</p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </DetailShell>

          <DetailShell>
            <CardContent className="space-y-4 py-4">
              <RsSectionHeader title={tr("returnsSupport.action.update_support_case")} />
              <RsActionForm
                action="update_support_case"
                onSubmit={submit}
                error={error}
                successMessage={saved ? tr("returnsSupport.state.successMessage") : undefined}
              >
                <RsSelect
                  labelKey="returnsSupport.fields.targetStatus"
                  value={form.targetStatus}
                  options={SUPPORT_CASE_STATUSES}
                  placeholderKey="returnsSupport.form.chooseStatus"
                  onChange={(value) => updateForm({ targetStatus: value as SupportForm["targetStatus"] })}
                />
                <RsTextarea
                  labelKey="returnsSupport.fields.messageBody"
                  value={form.messageBody}
                  onChange={(value) => updateForm({ messageBody: value })}
                />
                <RsSelect
                  labelKey="returnsSupport.fields.messageVisibility"
                  value={form.messageVisibility}
                  options={VISIBILITY_OPTIONS}
                  placeholderKey="returnsSupport.form.chooseVisibility"
                  onChange={(value) => updateForm({ messageVisibility: value as SupportForm["messageVisibility"] })}
                />
                <RsTextarea
                  labelKey="returnsSupport.fields.resolution"
                  value={form.resolution}
                  onChange={(value) => updateForm({ resolution: value })}
                  placeholderKey="returnsSupport.form.resolutionPlaceholder"
                />
                <RsReasonFields
                  action="update_support_case"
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
