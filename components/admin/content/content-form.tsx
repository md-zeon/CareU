"use client";

/** Shared form and feedback primitives for the browser only content journey. */

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  canPerformContentAction,
  reasonCodesForContentAction,
  scopeForContentPersona,
  type ContentActionId,
  type ContentReasonCode,
} from "@/lib/mock/platform-admin/content";
import { usePrototypeSession } from "@/lib/prototype/session";
import { useContentStoreState } from "@/lib/store/admin/content-hooks";
import type { ContentError } from "@/lib/store/admin/content-types";
import { cn } from "@/lib/utils";
import type { ContentT } from "./content-i18n";

export function useContentT(): ContentT {
  const t = useTranslations("Admin");
  return (key, values) => t(key as Parameters<typeof t>[0], values as never);
}

export function useContentPersonaId(): string | null {
  const { activePersona } = usePrototypeSession();
  return activePersona.kind === "platform" ? activePersona.mockPersonaId ?? null : null;
}

export function useContentScope() {
  return scopeForContentPersona(useContentPersonaId());
}

export function useContentActionAllowed(action: ContentActionId): boolean {
  const personaId = useContentPersonaId();
  return Boolean(personaId && canPerformContentAction(personaId, action));
}

export function ContentField({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-xs font-medium">
        {label}
      </label>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      {children}
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function ContentFeedback({
  error,
  success,
  onRetry,
  onDismiss,
}: {
  error?: ContentError | null;
  success?: string | null;
  onRetry?: () => void;
  onDismiss?: () => void;
}) {
  const tr = useContentT();
  if (!error && !success) return null;

  if (error) {
    return (
      <div role="alert" className="flex flex-wrap items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
        <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span className="flex-1">{tr(error.messageKey)}</span>
        {onRetry ? (
          <Button type="button" variant="outline" size="xs" onClick={onRetry}>
            {tr("content.common.retry")}
          </Button>
        ) : null}
        {onDismiss ? (
          <Button type="button" variant="ghost" size="xs" onClick={onDismiss}>
            {tr("content.preview.close")}
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div role="status" className="flex items-start gap-2 rounded-lg border border-emerald-600/30 bg-emerald-600/5 px-3 py-2 text-xs">
      <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{success}</span>
    </div>
  );
}

export function translatedFieldError(
  tr: ContentT,
  errors: ContentError["fieldErrors"],
  field: string,
): string | undefined {
  const message = errors?.[field]?.[0];
  return message ? tr(message) : undefined;
}

export function ContentReasonFields({
  action,
  reasonCode,
  reason,
  onReasonCodeChange,
  onReasonChange,
  error,
  reasonError,
  idPrefix,
}: {
  action: ContentActionId;
  reasonCode: ContentReasonCode | "";
  reason: string;
  onReasonCodeChange: (value: ContentReasonCode | "") => void;
  onReasonChange: (value: string) => void;
  error?: string;
  reasonError?: string;
  idPrefix: string;
}) {
  const tr = useContentT();
  const codes = reasonCodesForContentAction(action);

  return (
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <ContentField
        label={tr("content.common.reasonCode")}
        htmlFor={`${idPrefix}-reason-code`}
        error={error ?? reasonError}
      >
        <select
          id={`${idPrefix}-reason-code`}
          value={reasonCode}
          aria-invalid={Boolean(error ?? reasonError)}
          onChange={(event) => onReasonCodeChange(event.target.value as ContentReasonCode | "")}
          className="h-9 w-full rounded-md border bg-background px-2 text-sm"
        >
          <option value="">{tr("content.common.none")}</option>
          {codes.map((code) => (
            <option key={code} value={code}>
              {tr(`content.reason.${code}`)}
            </option>
          ))}
        </select>
      </ContentField>
      <ContentField label={tr("content.common.reason")} htmlFor={`${idPrefix}-reason`} error={error ?? reasonError}>
        <textarea
          id={`${idPrefix}-reason`}
          value={reason}
          rows={2}
          maxLength={280}
          aria-invalid={Boolean(error ?? reasonError)}
          onChange={(event) => onReasonChange(event.target.value)}
          className="w-full rounded-md border bg-background px-3 py-2 text-sm"
        />
      </ContentField>
    </div>
  );
}

export function ContentActionButton({
  action,
  children,
  className,
  variant = "default",
  size = "sm",
  type = "button",
  onClick,
  disabled = false,
}: {
  action: ContentActionId;
  children: ReactNode;
  className?: string;
  variant?: "default" | "outline" | "secondary" | "ghost" | "destructive" | "link";
  size?: "default" | "sm" | "xs" | "lg" | "icon" | "icon-sm" | "icon-xs";
  type?: "button" | "submit";
  onClick?: () => void;
  disabled?: boolean;
}) {
  const allowed = useContentActionAllowed(action);
  return (
    <Button
      type={type}
      variant={variant}
      size={size}
      className={cn(className)}
      disabled={disabled || !allowed}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

export function ContentReadOnlyNote({ action }: { action: ContentActionId }) {
  const tr = useContentT();
  const allowed = useContentActionAllowed(action);
  if (allowed) return null;
  return <p className="text-xs text-muted-foreground">{tr("content.common.readOnly")}</p>;
}

export function useContentErrorState() {
  const state = useContentStoreState();
  return state;
}
