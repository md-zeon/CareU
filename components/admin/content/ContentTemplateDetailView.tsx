"use client";

/** Browser-only template detail. Versions, rehearsals and activity stay local. */

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { Locale } from "@/lib/i18n/routing";
import { prototypePersonaOptions } from "@/lib/prototype/config";
import {
  NOTIFICATION_CHANNELS,
  getRecentContentActivity,
  getTemplatePair,
  getTemplateVersions,
  type ContentReasonCode,
  type ContentScenario,
  type NotificationChannel,
  type NotificationTemplate,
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
  ContentBackLink,
  ContentPageHeader,
  ContentPanel,
  ContentPersonaGate,
  ContentPrototypeNote,
  ContentScenarioGate,
  ContentStateBanner,
  ContentStatusBadge,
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

function actorLabel(personaId: string | null, locale: Locale, tr: ContentT): string {
  if (!personaId) return tr("content.common.none");
  const persona = prototypePersonaOptions.find(
    (item) => item.id === personaId || item.mockPersonaId === personaId,
  );
  return persona ? contentText(persona.label, locale) : personaId;
}

function TemplateEditForm({
  template,
  scenario,
}: {
  template: NotificationTemplate;
  scenario: ContentScenario;
}) {
  const tr = useContentTranslator();
  const api = useContentStoreApi();
  const personaId = useContentPersonaId();
  const [subject, setSubject] = useState(template.subject);
  const [body, setBody] = useState(template.body);
  const [variablesText, setVariablesText] = useState(template.variables.join(", "));
  const [reasonCode, setReasonCode] = useState<ContentReasonCode | "">("template_update");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<ContentError | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const baseError = reasonValidationError(reasonCode, reason);
  const localError =
    scenario === "validation"
      ? (() => {
          const fieldErrors: NonNullable<ContentError["fieldErrors"]> = {
            ...(baseError?.fieldErrors ?? {}),
          };
          if (!subject.trim()) fieldErrors.subject = ["content.validation.subjectRequired"];
          if (!body.trim()) fieldErrors.body = ["content.validation.templateBodyRequired"];
          if (!variablesText.trim()) fieldErrors.variables = ["content.validation.variablesRequired"];
          return Object.keys(fieldErrors).length
            ? { code: "invalid" as const, messageKey: "content.errors.invalid", fieldErrors }
            : null;
        })()
      : null;
  const visibleError = error ?? localError;

  function save() {
    setError(null);
    setSuccess(null);
    if (localError || !personaId) {
      setError(localError ?? { code: "forbidden", messageKey: "content.errors.forbidden" });
      return;
    }
    const variables = variablesText
      .split(/[,\n]/)
      .map((name) => name.trim())
      .filter(Boolean);
    const result = api.getState().saveTemplate(
      {
        templateId: template.templateId,
        subject,
        body,
        variables,
        version: template.version,
        reasonCode: reasonCode as ContentReasonCode,
        reason,
        stale: scenario === "stale",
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
    <ContentPanel
      title={tr("content.common.subject")}
      description={tr("content.notifications.templatesIntro")}
    >
      <div className="space-y-3">
        <ContentField
          label={tr("content.common.subject")}
          htmlFor={`template-${template.templateId}-subject`}
          error={translatedFieldError(tr, visibleError?.fieldErrors, "subject")}
        >
          <input
            id={`template-${template.templateId}-subject`}
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            aria-invalid={Boolean(translatedFieldError(tr, visibleError?.fieldErrors, "subject"))}
            maxLength={280}
            className="h-9 w-full rounded-md border bg-background px-3 text-sm"
          />
        </ContentField>
        <ContentField
          label={tr("content.notifications.bodyTitle")}
          htmlFor={`template-${template.templateId}-body`}
          error={translatedFieldError(tr, visibleError?.fieldErrors, "body")}
        >
          <textarea
            id={`template-${template.templateId}-body`}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            aria-invalid={Boolean(translatedFieldError(tr, visibleError?.fieldErrors, "body"))}
            rows={5}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </ContentField>
        <ContentField
          label={tr("content.notifications.variablesTitle")}
          htmlFor={`template-${template.templateId}-variables`}
          hint={tr("content.common.noPersonalData")}
          error={translatedFieldError(tr, visibleError?.fieldErrors, "variables")}
        >
          <textarea
            id={`template-${template.templateId}-variables`}
            value={variablesText}
            onChange={(event) => setVariablesText(event.target.value)}
            aria-invalid={Boolean(translatedFieldError(tr, visibleError?.fieldErrors, "variables"))}
            rows={2}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </ContentField>
        <ContentField
          label={tr("content.common.version")}
          htmlFor={`template-${template.templateId}-version`}
          hint={tr("content.state.staleMessage")}
        >
          <input
            id={`template-${template.templateId}-version`}
            type="number"
            readOnly
            value={template.version}
            className="h-9 w-24 rounded-md border bg-muted px-3 text-sm tabular-nums"
          />
        </ContentField>
        <ContentReasonFields
          action="save_template"
          reasonCode={reasonCode}
          reason={reason}
          onReasonCodeChange={setReasonCode}
          onReasonChange={setReason}
          error={translatedFieldError(tr, visibleError?.fieldErrors, "reasonCode")}
          reasonError={translatedFieldError(tr, visibleError?.fieldErrors, "reason")}
          idPrefix={`template-${template.templateId}-save`}
        />
        <ContentActionButton action="save_template" onClick={save}>
          {tr("content.common.save")}
        </ContentActionButton>
        <ContentFeedback error={visibleError} success={success} />
      </div>
    </ContentPanel>
  );
}

function TemplateActivationForm({
  template,
  scenario,
  pairComplete,
}: {
  template: NotificationTemplate;
  scenario: ContentScenario;
  pairComplete: boolean;
}) {
  const tr = useContentTranslator();
  const api = useContentStoreApi();
  const personaId = useContentPersonaId();
  const [reasonCode, setReasonCode] = useState<ContentReasonCode | "">("template_activation");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<ContentError | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const localError = scenario === "validation" ? reasonValidationError(reasonCode, reason) : null;
  const visibleError = error ?? localError;

  function activate() {
    setError(null);
    setSuccess(null);
    if (localError || !personaId) {
      setError(localError ?? { code: "forbidden", messageKey: "content.errors.forbidden" });
      return;
    }
    const result = api.getState().activateTemplate(
      {
        templateId: template.templateId,
        reasonCode: reasonCode as ContentReasonCode,
        reason,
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
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        {tr(pairComplete ? "content.notifications.pairComplete" : "content.notifications.pairMissing")}
      </p>
      <ContentReasonFields
        action="activate_template"
        reasonCode={reasonCode}
        reason={reason}
        onReasonCodeChange={setReasonCode}
        onReasonChange={setReason}
        error={translatedFieldError(tr, visibleError?.fieldErrors, "reasonCode")}
        reasonError={translatedFieldError(tr, visibleError?.fieldErrors, "reason")}
        idPrefix={`template-${template.templateId}-activate`}
      />
      <ContentActionButton action="activate_template" onClick={activate}>
        {tr("content.common.activate")}
      </ContentActionButton>
      <ContentFeedback error={visibleError} success={success} />
    </div>
  );
}

function TemplateRehearsalForm({
  template,
  scenario,
}: {
  template: NotificationTemplate;
  scenario: ContentScenario;
}) {
  const tr = useContentTranslator();
  const api = useContentStoreApi();
  const personaId = useContentPersonaId();
  const [channel, setChannel] = useState<NotificationChannel>(template.channel);
  const [outcome, setOutcome] = useState<DeliveryOutcome>("SENT");
  const [variableValues, setVariableValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(template.variables.map((name) => [name, ""])),
  );
  const [reasonCode, setReasonCode] = useState<ContentReasonCode | "">("notice_rehearsal");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<ContentError | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const baseError = reasonValidationError(reasonCode, reason);
  const localError =
    scenario === "validation"
      ? (() => {
          const fieldErrors: NonNullable<ContentError["fieldErrors"]> = {
            ...(baseError?.fieldErrors ?? {}),
          };
          if (template.variables.some((name) => !variableValues[name]?.trim())) {
            fieldErrors.variables = ["content.errors.missingVariables"];
          }
          return Object.keys(fieldErrors).length
            ? { code: "invalid" as const, messageKey: "content.errors.invalid", fieldErrors }
            : null;
        })()
      : null;
  const visibleError = error ?? localError;

  function rehearse() {
    setError(null);
    setSuccess(null);
    if (localError || !personaId) {
      setError(localError ?? { code: "forbidden", messageKey: "content.errors.forbidden" });
      return;
    }
    const result = api.getState().sendTestNotice(
      {
        templateId: template.templateId,
        channel,
        variables: variableValues,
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
    const key =
      result.data.status === "QUEUED"
        ? "content.notifications.sendQueued"
        : result.data.status === "SENT"
          ? "content.notifications.sendSent"
          : "content.notifications.sendFailed";
    setSuccess(tr(key));
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">{tr("content.notifications.rehearsalOnly")}</p>
      <ContentField label={tr("content.notifications.template")}>
        <div className="rounded-md border bg-muted/40 px-3 py-2 text-sm">
          {template.key} · {contentLocaleLabel(tr, template.locale)}
        </div>
      </ContentField>
      <ContentField label={tr("content.common.recipient")}>
        <div className="rounded-md border bg-muted/40 px-3 py-2 text-sm">
          {tr("content.notifications.recipient")}
        </div>
      </ContentField>
      <ContentField
        label={tr("content.notifications.channelTitle")}
        htmlFor={`template-${template.templateId}-channel`}
      >
        <select
          id={`template-${template.templateId}-channel`}
          value={channel}
          onChange={(event) => setChannel(event.target.value as NotificationChannel)}
          className="h-9 w-full rounded-md border bg-background px-2 text-sm"
        >
          {NOTIFICATION_CHANNELS.map((item) => (
            <option key={item} value={item}>
              {contentStatus(tr, item)}
            </option>
          ))}
        </select>
      </ContentField>
      <ContentField
        label={tr("content.notifications.variables")}
        error={translatedFieldError(tr, visibleError?.fieldErrors, "variables")}
      >
        <div className="space-y-2">
          {template.variables.length ? (
            template.variables.map((name) => (
              <div
                key={name}
                className="grid gap-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
              >
                <label
                  htmlFor={`template-${template.templateId}-variable-${name}`}
                  className="self-center text-xs text-muted-foreground"
                >
                  {name}
                </label>
                <input
                  id={`template-${template.templateId}-variable-${name}`}
                  value={variableValues[name] ?? ""}
                  onChange={(event) =>
                    setVariableValues((current) => ({ ...current, [name]: event.target.value }))
                  }
                  aria-invalid={Boolean(
                    translatedFieldError(tr, visibleError?.fieldErrors, "variables"),
                  )}
                  maxLength={120}
                  className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                />
              </div>
            ))
          ) : (
            <p className="text-xs text-muted-foreground">{tr("content.common.none")}</p>
          )}
        </div>
      </ContentField>
      <ContentField
        label={tr("content.notifications.outcome")}
        htmlFor={`template-${template.templateId}-outcome`}
        hint={tr("content.notifications.outcomeHelp")}
      >
        <select
          id={`template-${template.templateId}-outcome`}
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
      <ContentReasonFields
        action="send_test_notice"
        reasonCode={reasonCode}
        reason={reason}
        onReasonCodeChange={setReasonCode}
        onReasonChange={setReason}
        error={translatedFieldError(tr, visibleError?.fieldErrors, "reasonCode")}
        reasonError={translatedFieldError(tr, visibleError?.fieldErrors, "reason")}
        idPrefix={`template-${template.templateId}-rehearsal`}
      />
      <ContentActionButton action="send_test_notice" onClick={rehearse}>
        {tr("content.notifications.send")}
      </ContentActionButton>
      <p className="text-xs text-muted-foreground">{tr("content.common.noPersonalData")}</p>
      <ContentFeedback error={visibleError} success={success} />
    </div>
  );
}

export function ContentTemplateDetailView({
  locale,
  scenario,
  templateId,
}: {
  locale: Locale;
  scenario: ContentScenario;
  templateId: string;
}) {
  const tr = useContentTranslator();
  const ready = useContentReady();
  const state = useContentStoreState();

  if (!ready) {
    return <div className="h-64 animate-pulse rounded-xl border bg-muted/30" aria-busy="true" />;
  }

  const { template, pairComplete } = getTemplatePair(state.templates, templateId);
  const notFound = scenario === "not_found" || !template;
  const versions = template ? getTemplateVersions(state.templateVersions, template.templateId) : [];
  const templateDeliveries = template
    ? state.deliveries.filter((delivery) => delivery.templateId === template.templateId)
    : [];
  const relatedEvents = template
    ? state.activity.filter(
        (event) =>
          event.entityId === template.templateId ||
          templateDeliveries.some((delivery) => delivery.activityId === event.entityId),
      )
    : [];

  return (
    <ContentPersonaGate locale={locale} area="notifications" scenario={scenario}>
      <div className="space-y-6">
        <ContentBackLink
          locale={locale}
          t={tr}
          path="/admin/content/notifications"
          label={tr("content.common.backToContent")}
        />
        <ContentPageHeader
          eyebrow={tr("content.notifications.title")}
          title={
            template
              ? `${template.key} · ${contentLocaleLabel(tr, template.locale)}`
              : tr("content.state.notFoundTitle")
          }
          intro={tr("content.notifications.intro")}
        />
        <ContentPrototypeNote t={tr} />
        <ContentStateBanner scenario={scenario} t={tr} />
        <ContentScenarioGate scenario={notFound ? "not_found" : scenario} t={tr}>
          {template ? (
            <div className="space-y-6">
              <ContentPanel
                title={tr("content.notifications.activation")}
                description={tr("content.notifications.templatesIntro")}
              >
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                      {tr("content.common.subject")}
                    </dt>
                    <dd className="mt-1 text-sm">{template.subject}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                      {tr("content.notifications.channelTitle")}
                    </dt>
                    <dd className="mt-1">
                      <ContentStatusBadge status={template.channel} t={tr} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                      {tr("content.notifications.locale")}
                    </dt>
                    <dd className="mt-1 text-sm uppercase">{template.locale}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                      {tr("content.common.version")}
                    </dt>
                    <dd className="mt-1 text-sm tabular-nums">{template.version}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                      {tr("content.common.status")}
                    </dt>
                    <dd className="mt-1">
                      <ContentStatusBadge status={template.status} t={tr} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                      {tr("content.notifications.updated")}
                    </dt>
                    <dd className="mt-1 text-sm text-muted-foreground">
                      {contentText(template.updatedAtLabel, locale)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                      {tr("content.notifications.variablesTitle")}
                    </dt>
                    <dd className="mt-1 text-sm">
                      {template.variables.length ? template.variables.join(", ") : tr("content.common.none")}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                      {tr("content.notifications.activation")}
                    </dt>
                    <dd className="mt-1">
                      <Badge variant={pairComplete ? "secondary" : "outline"}>
                        {tr(
                          pairComplete
                            ? "content.notifications.pairComplete"
                            : "content.notifications.pairMissing",
                        )}
                      </Badge>
                    </dd>
                  </div>
                </dl>
                <div className="mt-4 border-t pt-3">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    {tr("content.notifications.bodyTitle")}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{template.body}</p>
                </div>
              </ContentPanel>

              <TemplateEditForm
                key={`edit-${template.templateId}-${template.version}`}
                template={template}
                scenario={scenario}
              />

              <ContentPanel
                title={tr("content.notifications.activation")}
                description={tr(
                  pairComplete
                    ? "content.notifications.pairComplete"
                    : "content.notifications.pairMissing",
                )}
              >
                <TemplateActivationForm
                  template={template}
                  scenario={scenario}
                  pairComplete={pairComplete}
                />
              </ContentPanel>

              <ContentPanel
                title={tr("content.notifications.send")}
                description={tr("content.notifications.outcomeHelp")}
              >
                <TemplateRehearsalForm
                  key={`rehearsal-${template.templateId}-${template.version}`}
                  template={template}
                  scenario={scenario}
                />
              </ContentPanel>

              <ContentPanel
                title={tr("content.notifications.versionsTitle")}
                description={tr("content.common.previous")}
              >
                {versions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{tr("content.state.emptyMessage")}</p>
                ) : (
                  <ol className="space-y-2">
                    {versions.map((version) => (
                      <li key={version.versionId} className="rounded-lg border px-3 py-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium tabular-nums">
                            {tr("content.common.version")} {version.version}
                          </span>
                          <ContentStatusBadge status={version.status} t={tr} />
                          <span className="ml-auto text-muted-foreground">
                            {contentText(version.updatedAtLabel, locale)}
                          </span>
                        </div>
                        <p className="mt-1 text-muted-foreground">
                          {tr("content.common.actor")}: {actorLabel(version.actorPersonaId, locale, tr)}
                        </p>
                        <p className="mt-1 text-muted-foreground">
                          {tr("content.common.subject")}: {version.subject}
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                          {tr("content.notifications.bodyTitle")}: {version.body}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </ContentPanel>

              <ContentPanel
                title={tr("content.notifications.deliveryTitle")}
                description={tr("content.notifications.deliveryIntro")}
              >
                {templateDeliveries.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    {tr("content.notifications.noDeliveries")}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {templateDeliveries.map((delivery) => (
                      <li key={delivery.deliveryId} className="rounded-lg border px-3 py-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <ContentStatusBadge status={delivery.status} t={tr} />
                          <Badge variant="outline">{contentStatus(tr, delivery.channel)}</Badge>
                          <span className="text-muted-foreground">
                            {tr("content.notifications.recipient")}
                          </span>
                          <span className="ml-auto text-muted-foreground">
                            {contentText(delivery.attemptedAtLabel, locale)}
                          </span>
                        </div>
                        <p className="mt-1 text-muted-foreground">
                          {tr("content.common.activityId")}: {delivery.activityId}
                        </p>
                        {delivery.status === "FAILED" ? (
                          <p className="mt-1 text-destructive">
                            {tr("content.notifications.failureReason")}:{" "}
                            {contentReason(tr, delivery.reasonCode ?? "other")}
                            {delivery.reason ? ` · ${delivery.reason}` : ""}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </ContentPanel>

              <ContentPanel
                title={tr("content.hub.activityTitle")}
                description={tr("content.hub.activityIntro")}
              >
                <ContentActivityList
                  events={getRecentContentActivity(relatedEvents, 8)}
                  locale={locale}
                  t={tr}
                />
              </ContentPanel>
            </div>
          ) : null}
        </ContentScenarioGate>
      </div>
    </ContentPersonaGate>
  );
}
