"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardShell, CardContent, DetailShell, Stack } from "@/components/storefront/primitives";
import { EmptyState, ErrorState, LoadingState, SuccessState } from "@/components/storefront/states/StateBlocks";
import { pickText } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";
import {
  canPerformModerationAction,
  getAvailableDecisions,
  isModerationReadOnly,
  isTerminalForReview,
  type ModerationFlowId,
  type ModerationRecord,
} from "@/lib/mock/platform-admin/moderation";
import type { MockScenario } from "@/lib/mock/types";
import {
  useModerationActions,
  useModerationPersonaId,
  useModerationReady,
  useModerationRecord,
  useModerationRoleKey,
  useModerationTrustActions,
} from "@/lib/store/admin/moderation-hooks";
import { ModerationBackLink, ModerationFlowGate, ModerationStatusChip, moderationBackHref, useModerationT } from "./moderation-ui";
import { ModerationDecisionForm } from "./ModerationDecisionForm";

type DetailQuery = {
  scenario?: string;
  status?: string;
  filter?: string;
  page?: number | string;
};

export function ModerationDetailView({
  locale,
  flow,
  id,
  scenario,
  status,
  filter,
  page,
}: {
  locale: Locale;
  flow: ModerationFlowId;
  id: string;
  scenario: MockScenario;
  status?: string;
  filter?: string;
  page?: number | string;
}) {
  return (
    <ModerationFlowGate locale={locale} flow={flow}>
      <DetailContent
        locale={locale}
        flow={flow}
        id={id}
        scenario={scenario}
        query={{ scenario, status, filter, page }}
      />
    </ModerationFlowGate>
  );
}

function DetailContent({
  locale,
  flow,
  id,
  scenario,
  query,
}: {
  locale: Locale;
  flow: ModerationFlowId;
  id: string;
  scenario: MockScenario;
  query: DetailQuery;
}) {
  const tr = useModerationT();
  const ready = useModerationReady();
  const roleKey = useModerationRoleKey();
  const personaId = useModerationPersonaId();
  const record = useModerationRecord(flow, id);
  const trustActions = useModerationTrustActions(record?.subjectId ?? id);
  const { resubmit } = useModerationActions();
  const [notice, setNotice] = useState<string | null>(null);

  if (!ready || !roleKey) return null;

  if (scenario === "loading") {
    return <LoadingState title={tr("moderation.queue.loadingTitle")} rows={5} />;
  }
  if (scenario === "error") {
    return <ErrorState title={tr("moderation.queue.errorTitle")} />;
  }
  if (scenario === "empty") {
    return <EmptyState title={tr("moderation.queue.emptyTitle")} message={tr("moderation.queue.emptyMessage")} />;
  }
  if (scenario === "success") {
    return <SuccessState title={tr("moderation.queue.successTitle")} message={tr("moderation.queue.successMessage")} />;
  }
  if (!record) {
    return <EmptyState title={tr("moderation.detail.notFoundTitle")} message={tr("moderation.detail.notFoundMessage")} />;
  }

  const readOnly = isModerationReadOnly(roleKey);
  const terminal = isTerminalForReview(flow, record.status);
  const hasDecision = getAvailableDecisions(flow, record.status, roleKey).length > 0 && !readOnly;
  const canResubmit =
    !readOnly &&
    personaId !== null &&
    canPerformModerationAction(roleKey, "resubmit") &&
    ((flow === "applications" && record.status === "rejected") ||
      (flow === "listings" && record.status === "changes_requested"));

  function onResubmit() {
    if (!personaId) return;
    const result = resubmit({ flow, id: record!.id, locale }, personaId);
    setNotice(result.ok ? "moderation.detail.resubmitSuccess" : result.error.messageKey);
  }

  return (
    <Stack className="gap-5">
      <ModerationBackLink flow={flow} href={moderationBackHref(locale, flow, query)} />

      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{tr("moderation.detail.eyebrow")}</p>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {pickText(record.subjectLabel, locale)}
          </h1>
          <ModerationStatusChip status={record.status} />
          {readOnly ? <Badge variant="outline">{tr("moderation.queue.readOnly")}</Badge> : null}
        </div>
        <p className="max-w-3xl text-sm text-muted-foreground">{pickText(record.summary, locale)}</p>
      </header>

      {notice ? (
        <SuccessState title={tr("moderation.form.successTitle")} message={tr(notice)} />
      ) : null}

      <DetailShell>
        <Stack className="gap-4">
          <CardShell>
            <CardContent className="space-y-3">
              <h2 className="text-sm font-semibold">{tr("moderation.detail.summaryTitle")}</h2>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <SummaryItem label={tr("moderation.queue.type")} value={tr(`moderation.subject.${record.subjectKind}`)} />
                <SummaryItem label={tr("moderation.detail.risk")} value={tr(`moderation.detail.risk${record.risk === "high" ? "High" : "Standard"}`)} />
                <SummaryItem label={tr("moderation.queue.submitted")} value={pickText(record.submittedAtLabel, locale)} />
                <SummaryItem label={tr("moderation.detail.flags")} value={String(record.flagCount)} />
                <SummaryItem label={tr("moderation.detail.resubmissions")} value={String(record.resubmissionCount)} />
                {record.kind === "shops" ? (
                  <SummaryItem label={tr("moderation.detail.visibility")} value={pickText(record.listingVisibilityLabel, locale)} />
                ) : null}
                {record.decidedAtLabel ? (
                  <SummaryItem label={tr("moderation.detail.at")} value={pickText(record.decidedAtLabel, locale)} />
                ) : null}
              </dl>
            </CardContent>
          </CardShell>

          <EvidenceCard
            title={tr("moderation.detail.documentsTitle")}
            refs={record.documentRefs}
            emptyLabel={tr("moderation.detail.noDocuments")}
            locale={locale}
          />
          <EvidenceCard
            title={tr("moderation.detail.mediaTitle")}
            refs={record.mediaRefs}
            emptyLabel={tr("moderation.detail.noMedia")}
            locale={locale}
          />

          {flow === "trust" ? (
            <CardShell>
              <CardContent className="space-y-3">
                <h2 className="text-sm font-semibold">{tr("moderation.detail.trustActionsTitle")}</h2>
                {trustActions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{tr("moderation.detail.noTrustActions")}</p>
                ) : (
                  <ul className="space-y-2 text-sm">
                    {trustActions.map((action) => (
                      <li key={action.id} className="rounded-lg border p-3">
                        <p className="font-medium">{tr(`moderation.decision.${action.action}`)}</p>
                        <p className="text-xs text-muted-foreground">
                          {tr(`moderation.reason.${action.reasonCode}`)} · {pickText(action.createdAtLabel, locale)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </CardShell>
          ) : null}
        </Stack>

        <Stack className="gap-4">
          <HistoryCard record={record} locale={locale} />

          {readOnly ? (
            <p className="text-sm text-muted-foreground">{tr("moderation.detail.readOnlyNote")}</p>
          ) : null}

          {terminal ? (
            <CardShell>
              <CardContent className="space-y-2">
                <h2 className="text-sm font-semibold">{tr("moderation.detail.terminalTitle")}</h2>
                <p className="text-sm text-muted-foreground">{tr("moderation.detail.terminalMessage")}</p>
              </CardContent>
            </CardShell>
          ) : null}

          {canResubmit ? (
            <Button type="button" variant="outline" size="sm" onClick={onResubmit}>
              {tr("moderation.detail.resubmit")}
            </Button>
          ) : null}

          {hasDecision ? (
            <ModerationDecisionForm
              key={`${record.id}-${record.status}`}
              locale={locale}
              flow={flow}
              record={record}
              roleKey={roleKey}
            />
          ) : null}
        </Stack>
      </DetailShell>
    </Stack>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

function EvidenceCard({
  title,
  refs,
  emptyLabel,
  locale,
}: {
  title: string;
  refs: { id: string; label: { en: string; bn: string } }[];
  emptyLabel: string;
  locale: Locale;
}) {
  const tr = useModerationT();
  return (
    <CardShell>
      <CardContent className="space-y-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {refs.length === 0 ? (
          <p className="text-sm text-muted-foreground">{emptyLabel}</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {refs.map((ref) => (
              <li key={ref.id} className="rounded-lg border bg-muted/30 p-3 text-sm">
                <p className="font-medium">{pickText(ref.label, locale)}</p>
                <p className="mt-1 text-xs text-muted-foreground">{tr("moderation.detail.controlledAccess")}</p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </CardShell>
  );
}

function HistoryCard({ record, locale }: { record: ModerationRecord; locale: Locale }) {
  const tr = useModerationT();
  return (
    <CardShell>
      <CardContent className="space-y-3">
        <h2 className="text-sm font-semibold">{tr("moderation.detail.historyTitle")}</h2>
        <ol className="space-y-3">
          {record.history.map((event) => (
            <li key={event.id} className="rounded-lg border p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{tr(`moderation.event.${event.eventType}`)}</p>
                <p className="text-xs text-muted-foreground">{pickText(event.createdAtLabel, locale)}</p>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {tr("moderation.detail.actor")}: {event.actorPersonaId}
              </p>
              {event.decision ? (
                <p className="mt-1 text-xs">
                  {tr("moderation.detail.decision")}: {tr(`moderation.decision.${event.decision}`)}
                </p>
              ) : null}
              {event.reasonCode ? (
                <p className="mt-1 text-xs">
                  {tr("moderation.detail.reason")}: {tr(`moderation.reason.${event.reasonCode}`)}
                </p>
              ) : null}
              {event.note ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  {tr("moderation.detail.note")}: {event.note}
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      </CardContent>
    </CardShell>
  );
}
