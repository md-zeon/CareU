"use client";

/** Browser-only notifications rehearsal surface. No provider, audit or money effect. */

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { Locale } from "@/lib/i18n/routing";
import {
  getRecentContentActivity,
  getTemplatePair,
  type ContentReasonCode,
  type ContentScenario,
  type NotificationDelivery,
} from "@/lib/mock/platform-admin/content";
import {
  useContentReady,
  useContentStoreApi,
  useContentStoreState,
} from "@/lib/store/admin/content-hooks";
import type { ContentError } from "@/lib/store/admin/content-types";
import {
  ContentActionButton,
  ContentFeedback,
  ContentField,
  ContentReasonFields,
  translatedFieldError,
  useContentPersonaId,
} from "./content-form";
import {
  contentLocaleLabel,
  contentReason,
  contentStatus,
  contentText,
  type ContentT,
} from "./content-i18n";
import {
  ContentActivityList,
  ContentPageHeader,
  ContentPanel,
  ContentPersonaGate,
  ContentPrototypeNote,
  ContentScenarioGate,
  ContentStateBanner,
  ContentStatusBadge,
  contentHref,
} from "./content-ui";

type DeliveryOutcome = "QUEUED" | "SENT" | "FAILED";

const deliveryOutcomes: readonly DeliveryOutcome[] = ["QUEUED", "SENT", "FAILED"];

/** All strings resolve through the Admin namespace, including validation keys. */
function useContentTranslator(): ContentT {
  const t = useTranslations("Admin");
  return (key, values) => t(key as Parameters<typeof t>[0], values as never);
}

function reasonValidationError(
  reasonCode: ContentReasonCode | "",
  reason: string,
): ContentError | null {
  const fieldErrors: NonNullable<ContentError["fieldErrors"]> = {};
  if (!reasonCode) fieldErrors.reasonCode = ["content.validation.reasonRequired"];
  if (reason.trim().length < 3) fieldErrors.reason = ["content.validation.reasonRequired"];
  return Object.keys(fieldErrors).length
    ? { code: "invalid", messageKey: "content.errors.invalid", fieldErrors }
    : null;
}

function RetryDeliveryForm({
  delivery,
  scenario,
}: {
  delivery: NotificationDelivery;
  scenario: ContentScenario;
}) {
  const tr = useContentTranslator();
  const api = useContentStoreApi();
  const personaId = useContentPersonaId();
  const [reasonCode, setReasonCode] = useState<ContentReasonCode | "">("delivery_retry");
  const [reason, setReason] = useState("");
  const [outcome, setOutcome] = useState<DeliveryOutcome>("SENT");
  const [error, setError] = useState<ContentError | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const localError = scenario === "validation" ? reasonValidationError(reasonCode, reason) : null;
  const visibleError = error ?? localError;

  function retry() {
    setError(null);
    setSuccess(null);
    if (localError || !personaId) {
      setError(localError ?? { code: "forbidden", messageKey: "content.errors.forbidden" });
      return;
    }
    const result = api.getState().retryDelivery(
      {
        deliveryId: delivery.deliveryId,
        reasonCode: reasonCode as ContentReasonCode,
        reason,
        outcome,
      },
      personaId,
    );
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSuccess(tr("content.state.successMessage"));
  }

  return (
    <div className="mt-3 space-y-3 rounded-lg border bg-muted/30 p-3">
      <ContentReasonFields
        action="retry_delivery"
        reasonCode={reasonCode}
        reason={reason}
        onReasonCodeChange={setReasonCode}
        onReasonChange={setReason}
        error={translatedFieldError(tr, visibleError?.fieldErrors, "reasonCode")}
        reasonError={translatedFieldError(tr, visibleError?.fieldErrors, "reason")}
        idPrefix={`retry-${delivery.deliveryId}`}
      />
      <div className="flex flex-wrap items-end gap-3">
        <ContentField
          label={tr("content.notifications.outcome")}
          htmlFor={`retry-${delivery.deliveryId}-outcome`}
          hint={tr("content.notifications.outcomeHelp")}
        >
          <select
            id={`retry-${delivery.deliveryId}-outcome`}
            value={outcome}
            onChange={(event) => setOutcome(event.target.value as DeliveryOutcome)}
            className="h-9 w-full rounded-md border bg-background px-2 text-sm"
          >
            {deliveryOutcomes.map((item) => (
              <option key={item} value={item}>
                {contentStatus(tr, item)}
              </option>
            ))}
          </select>
        </ContentField>
        <ContentActionButton action="retry_delivery" onClick={retry}>
          {tr("content.notifications.retry")}
        </ContentActionButton>
      </div>
      <p className="text-xs text-muted-foreground">{tr("content.common.noPersonalData")}</p>
      <ContentFeedback error={visibleError} success={success} />
    </div>
  );
}

export function ContentNotificationsView({
  locale,
  scenario,
}: {
  locale: Locale;
  scenario: ContentScenario;
}) {
  const tr = useContentTranslator();
  const ready = useContentReady();
  const state = useContentStoreState();

  if (!ready) {
    return <div className="h-64 animate-pulse rounded-xl border bg-muted/30" aria-busy="true" />;
  }

  return (
    <ContentPersonaGate locale={locale} area="notifications" scenario={scenario}>
      <div className="space-y-6">
        <ContentPageHeader
          eyebrow={tr("content.area.notifications.title")}
          title={tr("content.notifications.title")}
          intro={tr("content.notifications.intro")}
        />
        <ContentPrototypeNote t={tr} />
        <ContentStateBanner scenario={scenario} t={tr} />
        <ContentScenarioGate
          scenario={scenario}
          empty={state.templates.length === 0}
          t={tr}
        >
          <ContentPanel
            title={tr("content.notifications.templatesTitle")}
            description={tr("content.notifications.templatesIntro")}
          >
            {state.templates.length === 0 ? (
              <p className="text-sm text-muted-foreground">{tr("content.notifications.noTemplates")}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="px-2 py-2 font-medium">{tr("content.notifications.template")}</th>
                      <th className="px-2 py-2 font-medium">{tr("content.notifications.locale")}</th>
                      <th className="px-2 py-2 font-medium">{tr("content.notifications.channel")}</th>
                      <th className="px-2 py-2 font-medium">{tr("content.common.status")}</th>
                      <th className="px-2 py-2 font-medium">{tr("content.common.version")}</th>
                      <th className="px-2 py-2 font-medium">{tr("content.notifications.updated")}</th>
                      <th className="px-2 py-2 font-medium">{tr("content.notifications.pairComplete")}</th>
                      <th className="px-2 py-2 font-medium">{tr("content.common.actions")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.templates.map((template) => {
                      const detailHref = contentHref(
                        locale,
                        `/admin/content/notifications/${template.templateId}`,
                      );
                      const pair = getTemplatePair(state.templates, template.templateId);
                      return (
                        <tr key={template.templateId} className="border-b last:border-0">
                          <td className="px-2 py-2 font-medium">{template.key}</td>
                          <td className="px-2 py-2">{contentLocaleLabel(tr, template.locale)}</td>
                          <td className="px-2 py-2">
                            <ContentStatusBadge status={template.channel} t={tr} />
                          </td>
                          <td className="px-2 py-2">
                            <ContentStatusBadge status={template.status} t={tr} />
                          </td>
                          <td className="px-2 py-2 tabular-nums">{template.version}</td>
                          <td className="px-2 py-2 text-muted-foreground">
                            {contentText(template.updatedAtLabel, locale)}
                          </td>
                          <td className="px-2 py-2">
                            <Badge variant={pair.pairComplete ? "secondary" : "outline"}>
                              {tr(
                                pair.pairComplete
                                  ? "content.notifications.pairComplete"
                                  : "content.notifications.pairMissing",
                              )}
                            </Badge>
                          </td>
                          <td className="px-2 py-2">
                            <Link
                              href={detailHref}
                              className="font-medium underline underline-offset-4"
                            >
                              {tr("content.notifications.openDetail")}
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </ContentPanel>

          <ContentPanel
            title={tr("content.notifications.deliveryTitle")}
            description={tr("content.notifications.deliveryIntro")}
          >
            {state.deliveries.length === 0 ? (
              <p className="text-sm text-muted-foreground">{tr("content.notifications.noDeliveries")}</p>
            ) : (
              <ul className="space-y-3">
                {state.deliveries.map((delivery) => {
                  const templateLink = getTemplatePair(state.templates, delivery.templateId).template;
                  const templateLabel = templateLink?.key ?? delivery.templateId;
                  const detailHref = contentHref(
                    locale,
                    `/admin/content/notifications/${delivery.templateId}`,
                  );
                  return (
                    <li key={delivery.deliveryId} className="rounded-lg border px-3 py-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <ContentStatusBadge status={delivery.status} t={tr} />
                        <Badge variant="outline">{contentStatus(tr, delivery.channel)}</Badge>
                        <span className="text-muted-foreground">
                          {tr("content.notifications.recipient")}
                        </span>
                        <span className="ml-auto text-muted-foreground">
                          {contentText(delivery.attemptedAtLabel, locale)}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">
                        <Link href={detailHref} className="font-medium underline underline-offset-4">
                          {templateLabel}
                        </Link>
                        {" · "}
                        {tr("content.common.activityId")}: {delivery.activityId}
                      </p>
                      {delivery.status === "FAILED" ? (
                        <p className="mt-1 text-xs text-destructive">
                          {tr("content.notifications.failureReason")}:{" "}
                          {contentReason(tr, delivery.reasonCode ?? "other")}
                          {delivery.reason ? ` · ${delivery.reason}` : ""}
                        </p>
                      ) : null}
                      {delivery.status === "FAILED" ? (
                        <RetryDeliveryForm delivery={delivery} scenario={scenario} />
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </ContentPanel>

          <ContentPanel
            title={tr("content.hub.activityTitle")}
            description={tr("content.hub.activityIntro")}
          >
            <ContentActivityList
              events={getRecentContentActivity(state.activity, 6)}
              locale={locale}
              t={tr}
            />
          </ContentPanel>
        </ContentScenarioGate>
      </div>
    </ContentPersonaGate>
  );
}
