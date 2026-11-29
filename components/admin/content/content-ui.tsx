"use client";

/** Shared presentation primitives for the admin content prototype. */

import type { ReactNode } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AlertTriangle, ArrowLeft, LoaderCircle, LockKeyhole } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";
import type {
  ContentActivityEvent,
  ContentAreaId,
  ContentPendingNote,
  ContentScenario,
} from "@/lib/mock/platform-admin/content";
import {
  canAccessContentArea,
  contentStateMessageKey,
  contentStateTitleKey,
  scopeForContentPersona,
} from "@/lib/mock/platform-admin/content";
import { prototypePersonaOptions } from "@/lib/prototype/config";
import { usePrototypeSession } from "@/lib/prototype/session";
import { sanitizeRichHtml } from "@/lib/store/admin/content-sanitize";
import { cn } from "@/lib/utils";
import {
  contentAction,
  contentEntity,
  contentLocaleLabel,
  contentReason,
  contentStatus,
  contentText,
  type ContentT,
} from "./content-i18n";

export function contentHref(locale: Locale, path = "/admin/content"): string {
  return withLocale(locale, path);
}

export function ContentPageHeader({
  eyebrow,
  title,
  intro,
  actions,
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-2">
        {eyebrow ? <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{eyebrow}</p> : null}
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {intro ? <p className="max-w-3xl text-sm text-muted-foreground">{intro}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function ContentPanel({
  title,
  description,
  actions,
  children,
  className,
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-xl border bg-card text-card-foreground shadow-sm", className)}>
      {title ? (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b px-4 py-3 sm:px-5">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold">{title}</h2>
            {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
          </div>
          {actions}
        </div>
      ) : null}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function ContentPrototypeNote({ t }: { t: ContentT }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-dashed bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{t("content.prototypeNote")}</span>
    </div>
  );
}

export function ContentBackLink({
  locale,
  t,
  path = "/admin/content",
  label,
}: {
  locale: Locale;
  t: ContentT;
  path?: string;
  label?: string;
}) {
  return (
    <Link
      href={contentHref(locale, path)}
      className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="size-3" aria-hidden="true" />
      {label ?? t("content.common.backToHub")}
    </Link>
  );
}

const blockingStates = new Set<ContentScenario>(["empty", "loading", "error", "not_found", "no_access"]);

export function ContentScenarioGate({
  scenario,
  t,
  empty = false,
  children,
}: {
  scenario: ContentScenario;
  t: ContentT;
  empty?: boolean;
  children: ReactNode;
}) {
  const kind = empty && scenario === "default" ? "empty" : scenario;
  if (!blockingStates.has(kind)) return <>{children}</>;

  if (kind === "loading") {
    return (
      <div className="flex min-h-64 items-center justify-center rounded-xl border bg-card" aria-busy="true">
        <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
          {t("content.state.loadingTitle")}
        </div>
      </div>
    );
  }

  const titleKey = contentStateTitleKey(kind);
  const messageKey = contentStateMessageKey(kind);
  const Icon = kind === "no_access" ? LockKeyhole : AlertTriangle;
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-2 rounded-xl border bg-card px-6 text-center">
      <Icon className="size-6 text-muted-foreground" aria-hidden="true" />
      <h2 className="text-base font-semibold">{t(titleKey)}</h2>
      <p className="max-w-md text-sm text-muted-foreground">{t(messageKey)}</p>
    </div>
  );
}

export function ContentStateBanner({
  scenario,
  t,
}: {
  scenario: ContentScenario;
  t: ContentT;
}) {
  if (scenario === "default") return null;
  const keys: Partial<Record<ContentScenario, string>> = {
    success: "content.state.successMessage",
    validation: "content.state.validationMessage",
    stale: "content.state.staleMessage",
    empty: "content.state.emptyMessage",
  };
  const key = keys[scenario];
  if (!key) return null;
  return (
    <div className="rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
      {t(key)}
    </div>
  );
}

export function ContentPersonaGate({
  locale,
  area,
  scenario,
  children,
}: {
  locale: Locale;
  area: ContentAreaId;
  scenario: ContentScenario;
  children: ReactNode;
}) {
  const t = useTranslations("Admin");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);
  const { activePersona } = usePrototypeSession();
  const personaId = activePersona.kind === "platform" ? activePersona.mockPersonaId ?? null : null;
  const scope = scopeForContentPersona(personaId);
  const allowed = canAccessContentArea(personaId, area) && scenario !== "no_access";

  if (!scope) {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center gap-2 rounded-xl border bg-card px-6 text-center">
        <LockKeyhole className="size-6 text-muted-foreground" aria-hidden="true" />
        <h2 className="text-base font-semibold">{tr("content.state.noAccessTitle")}</h2>
        <p className="max-w-md text-sm text-muted-foreground">{tr("content.state.noAccessMessage")}</p>
        <Link href={contentHref(locale)} className="mt-2 text-xs font-medium underline underline-offset-4">
          {tr("content.common.backToHub")}
        </Link>
      </div>
    );
  }

  if (!allowed) {
    return <ContentScenarioGate scenario="no_access" t={tr}>{children}</ContentScenarioGate>;
  }

  return <>{children}</>;
}

export function ContentStatusBadge({ status, t }: { status: string; t: ContentT }) {
  return <Badge variant="secondary">{contentStatus(t, status)}</Badge>;
}

export function ContentRichHtml({
  html,
  className,
}: {
  html: string;
  className?: string;
}) {
  return (
    <div
      className={cn("prose prose-sm max-w-none dark:prose-invert", className)}
      dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(html) }}
    />
  );
}

export function ContentPendingNotes({
  notes,
  t,
  locale,
}: {
  notes: readonly ContentPendingNote[];
  t: ContentT;
  locale: Locale;
}) {
  if (!notes.length) return <p className="text-sm text-muted-foreground">{t("content.state.emptyMessage")}</p>;
  return (
    <ul className="space-y-2">
      {notes.map((note) => (
        <li key={note.id} className="flex items-start gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-xs">
          <Badge variant="outline" className="shrink-0">{t(`content.area.${note.area}.title`)}</Badge>
          <span>{t(note.labelKey)}</span>
          <span className="ml-auto shrink-0 text-muted-foreground">
            {contentLocaleLabel(t, locale)}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function ContentActivityList({
  events,
  locale,
  t,
  limit,
}: {
  events: readonly ContentActivityEvent[];
  locale: Locale;
  t: ContentT;
  limit?: number;
}) {
  const rows = typeof limit === "number" ? events.slice(0, limit) : events;
  if (!rows.length) return <p className="text-sm text-muted-foreground">{t("content.activity.empty")}</p>;
  return (
    <ol className="space-y-2">
      {rows.map((event) => {
        const persona = prototypePersonaOptions.find((item) => item.id === event.actorPersonaId);
        const actor = persona ? contentText(persona.label, locale) : event.actorPersonaId;
        return (
          <li key={event.id} className="rounded-lg border px-3 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{contentAction(t, event.action)}</span>
              <Badge variant="outline">{contentReason(t, event.reasonCode)}</Badge>
              <span className="ml-auto text-muted-foreground">{contentText(event.createdAtLabel, locale)}</span>
            </div>
            <p className="mt-1 text-muted-foreground">
              {actor} · {contentEntity(t, event.entityType)}:{event.entityId} · {contentReason(t, event.reasonCode)} · {event.reason}
            </p>
            <p className="mt-1 text-muted-foreground">
              {t("content.common.previous")}: {event.previousValue}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
