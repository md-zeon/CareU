"use client";

import { useState, type FormEvent } from "react";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardShell, CardContent } from "@/components/storefront/primitives";
import { SuccessState } from "@/components/storefront/states/StateBlocks";
import { pickText } from "@/components/storefront/home/home-utils";
import {
  getAvailableDecisions,
  MODERATION_REASON_CODES,
  requiresReason,
  type AdminPlatformRole,
  type ModerationDecision,
  type ModerationFlowId,
  type ModerationReasonCode,
  type ModerationRecord,
} from "@/lib/mock/platform-admin/moderation";
import type { Locale } from "@/lib/i18n/routing";
import { MODERATION_VALIDATION_MESSAGE_KEYS } from "@/lib/store/admin/moderation-message-keys";
import { createModerationDecisionSchema } from "@/lib/store/admin/moderation-schemas";
import {
  useModerationActions,
  useModerationPersonaId,
} from "@/lib/store/admin/moderation-hooks";
import { useModerationT } from "./moderation-ui";

const schema = createModerationDecisionSchema(MODERATION_VALIDATION_MESSAGE_KEYS);

type FieldErrors = Record<string, string[] | undefined>;

export function ModerationDecisionForm({
  locale,
  flow,
  record,
  roleKey,
}: {
  locale: Locale;
  flow: ModerationFlowId;
  record: ModerationRecord;
  roleKey: AdminPlatformRole | null;
}) {
  const tr = useModerationT();
  const personaId = useModerationPersonaId();
  const { decide } = useModerationActions();
  const [decision, setDecision] = useState<ModerationDecision | "">("");
  const [reasonCode, setReasonCode] = useState<ModerationReasonCode | "">("");
  const [note, setNote] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [savedDecision, setSavedDecision] = useState<ModerationDecision | null>(null);

  if (!roleKey || !personaId) {
    return <p className="text-sm text-muted-foreground">{tr("moderation.form.readOnlyNote")}</p>;
  }

  function translatedErrors(errors: FieldErrors): FieldErrors {
    return Object.fromEntries(
      Object.entries(errors).map(([field, messages]) => [
        field,
        messages?.map((message) => tr(message)),
      ]),
    );
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorKey(null);

    const parsed = schema.safeParse({
      decision,
      reasonCode: reasonCode || undefined,
      note: note.trim() || undefined,
    });
    if (!parsed.success) {
      setFieldErrors(translatedErrors(z.flattenError(parsed.error).fieldErrors));
      setErrorKey("moderation.errors.invalid");
      return;
    }

    const result = decide(
      {
        flow,
        id: record.id,
        decision: parsed.data.decision,
        reasonCode: parsed.data.reasonCode,
        note: parsed.data.note,
        locale,
      },
      personaId!,
    );

    if (!result.ok) {
      setErrorKey(result.error.messageKey);
      setFieldErrors(result.error.fieldErrors ? translatedErrors(result.error.fieldErrors) : {});
      return;
    }

    setSavedDecision(parsed.data.decision);
    setDecision("");
    setReasonCode("");
    setNote("");
    setFieldErrors({});
  }

  function errorFor(field: string) {
    const message = fieldErrors[field]?.[0];
    return message ? (
      <p role="alert" className="text-xs text-destructive">{message}</p>
    ) : null;
  }

  return (
    <div className="space-y-3">
      {savedDecision ? (
        <SuccessState
          title={tr("moderation.form.successTitle")}
          message={`${tr("moderation.decision." + savedDecision)} · ${tr("moderation.form.successMessage")}`}
        />
      ) : null}

      <CardShell>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">{tr("moderation.form.title")}</h2>
            <Badge variant="outline">{pickText(record.subjectLabel, locale)}</Badge>
          </div>

          {errorKey ? (
            <p role="alert" className="text-xs text-destructive">{tr(errorKey)}</p>
          ) : null}

          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="moderation-decision" className="text-xs font-medium">
                {tr("moderation.form.decisionLabel")}
              </label>
              <select
                id="moderation-decision"
                value={decision}
                aria-invalid={Boolean(fieldErrors.decision)}
                onChange={(event) => {
                  const next = event.target.value as ModerationDecision | "";
                  setDecision(next);
                  if (next && !requiresReason(next)) setReasonCode("");
                  setFieldErrors({});
                }}
                className="h-9 w-full rounded-md border bg-background px-2 text-sm"
              >
                <option value="">{tr("moderation.form.decisionPlaceholder")}</option>
                {getAvailableDecisions(flow, record.status, roleKey).map((option) => (
                  <option key={option} value={option}>{tr(`moderation.decision.${option}`)}</option>
                ))}
              </select>
              {errorFor("decision")}
            </div>

            {decision && requiresReason(decision) ? (
              <div className="space-y-1.5">
                <label htmlFor="moderation-reason" className="text-xs font-medium">
                  {tr("moderation.form.reasonLabel")}
                </label>
                <select
                  id="moderation-reason"
                  value={reasonCode}
                  aria-invalid={Boolean(fieldErrors.reasonCode)}
                  onChange={(event) => {
                    setReasonCode(event.target.value as ModerationReasonCode | "");
                    setFieldErrors({});
                  }}
                  className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                >
                  <option value="">{tr("moderation.form.reasonPlaceholder")}</option>
                  {MODERATION_REASON_CODES.map((code) => (
                    <option key={code} value={code}>{tr(`moderation.reason.${code}`)}</option>
                  ))}
                </select>
                {errorFor("reasonCode")}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <label htmlFor="moderation-note" className="text-xs font-medium">
                {tr("moderation.form.noteLabel")}
              </label>
              <textarea
                id="moderation-note"
                value={note}
                maxLength={280}
                rows={3}
                placeholder={tr("moderation.form.notePlaceholder")}
                aria-invalid={Boolean(fieldErrors.note)}
                onChange={(event) => {
                  setNote(event.target.value);
                  setFieldErrors({});
                }}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
              {errorFor("note")}
            </div>

            <Button type="submit" size="sm">{tr("moderation.form.submit")}</Button>
          </form>
        </CardContent>
      </CardShell>
    </div>
  );
}
