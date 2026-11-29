"use client";

import { useId, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardShell, CardContent, ResponsiveGrid, Stack } from "@/components/storefront/primitives";
import { SuccessState } from "@/components/storefront/states/StateBlocks";
import { withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";
import {
  reasonCodesForReturnsSupportAction,
  RETURNS_SUPPORT_FILTERS,
  RETURNS_SUPPORT_SORTS,
  type PendingPolicyKey,
  type ReturnsSupportActionId,
  type ReturnsSupportActivityEvent,
  type ReturnsSupportAreaId,
  type ReturnsSupportFilter,
  type ReturnsSupportReasonCode,
  type ReturnsSupportScenario,
  type ReturnsSupportSort,
} from "@/lib/mock/platform-admin/returns-support";
import { useReturnsSupportActionAllowed, useReturnsSupportAreaScope } from "@/lib/store/admin/returns-support-hooks";
import type { ReturnsSupportError } from "@/lib/store/admin/returns-support-types";
import { usePrototypeSession } from "@/lib/prototype/session";
import { AdminInlineState } from "../AdminStates";
import { rsMoney, rsStatus, rsText, type RsTranslate } from "./returns-support-i18n";

export { rsCountLabel } from "./returns-support-i18n";

export type RsQuery = {
  scenario?: ReturnsSupportScenario;
  status?: string;
  filter?: ReturnsSupportFilter;
  sort?: ReturnsSupportSort;
  page?: number;
};

type RsPolicyKey =
  | PendingPolicyKey
  | "firstPartyExcluded"
  | "supportFinanceSeparated"
  | "careuOwnedCod"
  | "noRealMoney"
  | "noRealAudit"
  | "noPersonalData";

export function useRsT(): RsTranslate {
  const t = useTranslations("Admin");
  return (key, values) => t(key as Parameters<typeof t>[0], values as never);
}

export function translateRsMessage(tr: RsTranslate, key: string): string {
  const localKey = key.startsWith("Admin.") ? key.slice("Admin.".length) : key;
  return localKey.startsWith("returnsSupport.") ? tr(localKey) : tr("returnsSupport.errors.invalid");
}

export function rsAreaHref(locale: Locale, area: ReturnsSupportAreaId): string {
  return withLocale(locale, area === "returns" ? "/admin/returns-support/returns" : `/admin/returns-support/${area}`);
}

export function rsHubHref(locale: Locale): string {
  return withLocale(locale, "/admin/returns-support");
}

export function rsDetailHref(locale: Locale, area: ReturnsSupportAreaId, id: string): string {
  return `${rsAreaHref(locale, area)}/${encodeURIComponent(id)}`;
}

export function rsQueryHref(locale: Locale, path: string, query: RsQuery = {}): string {
  const params = new URLSearchParams();
  if (query.scenario && query.scenario !== "default") params.set("scenario", query.scenario);
  if (query.status && query.status !== "all") params.set("status", query.status);
  if (query.filter && query.filter !== "all") params.set("filter", query.filter);
  if (query.sort && query.sort !== "newest") params.set("sort", query.sort);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  const suffix = params.size ? `?${params.toString()}` : "";
  return `${withLocale(locale, path)}${suffix}`;
}

export function RsAccessState({
  locale,
  kind,
}: {
  locale: Locale;
  kind: "no-access" | "not-found";
}) {
  const tr = useRsT();
  const { openPanel } = usePrototypeSession();

  return (
    <CardShell className="mx-auto max-w-2xl">
      <CardContent className="space-y-4 py-10 text-center">
        <p className="text-lg font-semibold">
          {tr(kind === "no-access" ? "returnsSupport.state.noAccessTitle" : "returnsSupport.state.notFoundTitle")}
        </p>
        <p className="text-sm text-muted-foreground">
          {tr(kind === "no-access" ? "returnsSupport.state.noAccessMessage" : "returnsSupport.state.notFoundMessage")}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link
            href={rsHubHref(locale)}
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            {tr("returnsSupport.common.backToHub")}
          </Link>
          <Button type="button" variant="outline" onClick={openPanel}>
            {tr("returnsSupport.common.switchPersona")}
          </Button>
        </div>
      </CardContent>
    </CardShell>
  );
}

export function RsAreaGate({
  locale,
  area,
  scenario,
  children,
}: {
  locale: Locale;
  area: ReturnsSupportAreaId;
  scenario: ReturnsSupportScenario;
  children: ReactNode;
}) {
  const tr = useRsT();
  const { ready, allowed } = useReturnsSupportAreaScope(area);

  if (!ready) {
    return <p role="status" className="text-sm text-muted-foreground">{tr("returnsSupport.state.loadingMessage")}</p>;
  }
  if (!allowed || scenario === "no_access") return <RsAccessState locale={locale} kind="no-access" />;
  return <>{children}</>;
}

export function RsScenarioNotice({
  locale,
  scenario,
  refreshHref,
}: {
  locale: Locale;
  scenario: ReturnsSupportScenario;
  refreshHref?: string;
}) {
  const tr = useRsT();

  if (scenario === "success") {
    return (
      <SuccessState
        title={tr("returnsSupport.state.successTitle")}
        message={tr("returnsSupport.state.successMessage")}
      />
    );
  }

  if (scenario === "validation") {
    return (
      <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
        {tr("returnsSupport.state.validationMessage")}
      </p>
    );
  }

  if (scenario === "stale") {
    return (
      <CardShell className="border-amber-500/30">
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <AlertTriangle className="size-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-semibold">{tr("returnsSupport.state.staleTitle")}</p>
            <p className="text-sm text-muted-foreground">{tr("returnsSupport.state.staleMessage")}</p>
          </div>
          {refreshHref ? (
            <Link
              href={refreshHref}
              className="inline-flex h-10 items-center justify-center rounded-md border bg-background px-4 text-sm font-medium hover:bg-muted"
            >
              {tr("returnsSupport.state.refresh")}
            </Link>
          ) : null}
        </CardContent>
      </CardShell>
    );
  }

  if (scenario === "not_found") {
    return <RsAccessState locale={locale} kind="not-found" />;
  }

  return null;
}

export function RsListState({
  locale,
  scenario,
  onRetry,
}: {
  locale: Locale;
  scenario: "loading" | "empty" | "error" | null;
  onRetry?: () => void;
}) {
  if (!scenario) return null;
  return <AdminInlineState kind="table" locale={locale} scenario={scenario} onRetry={onRetry} />;
}

const statusTone: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  APPROVED: "default",
  COMPLETED: "default",
  ELIGIBLE: "default",
  SETTLED: "default",
  RESOLVED: "default",
  PAID: "default",
  CLOSED: "default",
  customer_visible: "default",
  REQUESTED: "secondary",
  UNDER_REVIEW: "secondary",
  PENDING: "secondary",
  PROCESSING: "secondary",
  IN_PROGRESS: "secondary",
  WAITING_CUSTOMER: "secondary",
  PENDING_APPROVAL: "secondary",
  OPEN: "secondary",
  normal: "secondary",
  REJECTED: "destructive",
  FAILED: "destructive",
  BLOCKED: "destructive",
  VOID: "destructive",
  PARTIAL: "destructive",
  high: "destructive",
  DRAFT: "outline",
  CANCELLED: "outline",
  RETURNED: "outline",
  low: "outline",
  internal: "outline",
  bank_transfer: "outline",
  mobile_wallet: "outline",
};

export function RsStatusChip({ status }: { status: string }) {
  const tr = useRsT();
  return <Badge variant={statusTone[status] ?? "outline"}>{rsStatus(tr, status)}</Badge>;
}

const REQUIRED_RS_POLICY_KEYS: readonly PendingPolicyKey[] = [
  "returnWindow",
  "refundWindow",
  "returnShippingCost",
  "refundLimits",
  "codRefundMethod",
  "payoutCadence",
  "payoutMinimum",
  "commissionRates",
  "taxTreatment",
];

export function RsPolicyList({ kinds }: { kinds: readonly RsPolicyKey[] }) {
  const tr = useRsT();
  const policyKeys = [...new Set<RsPolicyKey>([...REQUIRED_RS_POLICY_KEYS, ...kinds])];
  return (
    <div className="flex flex-wrap gap-2">
      {policyKeys.map((kind) => (
        <Badge key={kind} variant="outline" className="font-normal">
          {tr(`returnsSupport.policy.${kind}`)}
        </Badge>
      ))}
    </div>
  );
}

const fieldLabelKeys = new Set([
  "reasonCode",
  "reason",
  "targetStatus",
  "transactionReference",
  "failureReason",
  "resolution",
  "eligibilityImpact",
  "moneyImpactPoisha",
  "method",
  "destinationRef",
  "messageBody",
  "messageVisibility",
]);

function rsFieldLabelKey(field: string): string {
  const base = field.split(".")[0] ?? field;
  return fieldLabelKeys.has(base) ? base : "reason";
}

export function RsFeedback({ error, successMessage }: { error?: ReturnsSupportError; successMessage?: string }) {
  const tr = useRsT();
  if (!error && !successMessage) return null;

  if (!error) {
    return <SuccessState title={tr("returnsSupport.state.successTitle")} message={successMessage} />;
  }

  const fieldErrors = Object.entries(error.fieldErrors ?? {}).filter(([, messages]) => messages?.length);

  return (
    <div role="alert" className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3">
      <p className="text-sm font-semibold text-destructive">{translateRsMessage(tr, error.messageKey)}</p>
      {fieldErrors.length ? (
        <ul className="space-y-1 text-sm text-destructive">
          {fieldErrors.flatMap(([field, messages]) =>
            (messages ?? []).map((message) => (
              <li key={`${field}-${message}`}>
                <span className="font-medium">{tr(`returnsSupport.fields.${rsFieldLabelKey(field)}`)}: </span>
                {translateRsMessage(tr, message)}
              </li>
            )),
          )}
        </ul>
      ) : null}
    </div>
  );
}

export function RsReasonFields({
  action,
  reasonCode,
  reason,
  onReasonCodeChange,
  onReasonChange,
}: {
  action: ReturnsSupportActionId;
  reasonCode: ReturnsSupportReasonCode | "";
  reason: string;
  onReasonCodeChange: (value: ReturnsSupportReasonCode | "") => void;
  onReasonChange: (value: string) => void;
}) {
  const tr = useRsT();
  const reasonId = useId();
  const noteId = useId();

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1">
        <label htmlFor={reasonId} className="block text-xs font-medium text-muted-foreground">
          {tr("returnsSupport.fields.reasonCode")}
        </label>
        <select
          id={reasonId}
          value={reasonCode}
          onChange={(event) => onReasonCodeChange(event.target.value as ReturnsSupportReasonCode | "")}
          className="h-10 w-full rounded-md border bg-background px-3 text-sm"
        >
          <option value="">{tr("returnsSupport.form.chooseReason")}</option>
          {reasonCodesForReturnsSupportAction(action).map((code) => (
            <option key={code} value={code}>{tr(`returnsSupport.reason.${code}`)}</option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <label htmlFor={noteId} className="block text-xs font-medium text-muted-foreground">
          {tr("returnsSupport.fields.reason")}
        </label>
        <input
          id={noteId}
          value={reason}
          placeholder={tr("returnsSupport.form.reasonPlaceholder")}
          onChange={(event) => onReasonChange(event.target.value)}
          className="h-10 w-full rounded-md border bg-background px-3 text-sm"
        />
      </div>
    </div>
  );
}

export function RsInput({
  labelKey,
  value,
  onChange,
  placeholderKey,
}: {
  labelKey: string;
  value: string;
  onChange: (value: string) => void;
  placeholderKey?: string;
}) {
  const tr = useRsT();
  const id = useId();
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-medium text-muted-foreground">{tr(labelKey)}</label>
      <input
        id={id}
        value={value}
        placeholder={placeholderKey ? tr(placeholderKey) : undefined}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
      />
    </div>
  );
}

export function RsTextarea({
  labelKey,
  value,
  onChange,
  placeholderKey,
  rows = 3,
}: {
  labelKey: string;
  value: string;
  onChange: (value: string) => void;
  placeholderKey?: string;
  rows?: number;
}) {
  const tr = useRsT();
  const id = useId();
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-medium text-muted-foreground">{tr(labelKey)}</label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        placeholder={placeholderKey ? tr(placeholderKey) : undefined}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-md border bg-background px-3 py-2 text-sm"
      />
    </div>
  );
}

export function RsSelect({
  labelKey,
  value,
  options,
  onChange,
  placeholderKey,
}: {
  labelKey: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  placeholderKey?: string;
}) {
  const tr = useRsT();
  const id = useId();
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-medium text-muted-foreground">{tr(labelKey)}</label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
      >
        {placeholderKey ? <option value="">{tr(placeholderKey)}</option> : null}
        {options.map((option) => (
          <option key={option} value={option}>{rsStatus(tr, option)}</option>
        ))}
      </select>
    </div>
  );
}

export function RsActionForm({
  action,
  children,
  submitLabelKey = "returnsSupport.form.submit",
  onSubmit,
  error,
  successMessage,
  disabledReasonKey,
}: {
  action: ReturnsSupportActionId;
  children: ReactNode;
  submitLabelKey?: string;
  onSubmit: () => void;
  error?: ReturnsSupportError;
  successMessage?: string;
  disabledReasonKey?: string;
}) {
  const tr = useRsT();
  const allowed = useReturnsSupportActionAllowed(action);
  const disabled = !allowed || Boolean(disabledReasonKey);

  return (
    <form
      className="space-y-3 rounded-lg border bg-muted/20 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!disabled) onSubmit();
      }}
    >
      {children}
      <RsFeedback error={error} successMessage={successMessage} />
      {disabledReasonKey ? <p className="text-xs text-muted-foreground">{tr(disabledReasonKey)}</p> : null}
      {!allowed ? <p className="text-xs text-muted-foreground">{tr("returnsSupport.common.readOnly")}</p> : null}
      <Button type="submit" disabled={disabled}>{tr(submitLabelKey)}</Button>
    </form>
  );
}

export function RsStatusTabs({
  locale,
  path,
  query,
  tabs,
}: {
  locale: Locale;
  path: string;
  query: RsQuery;
  tabs: readonly { status: string; count: number }[];
}) {
  const tr = useRsT();
  return (
    <nav aria-label={tr("returnsSupport.list.statusLabel")} className="flex flex-wrap gap-2">
      {tabs.map((tab) => {
        const active = (query.status ?? "all") === tab.status;
        return (
          <Link
            key={tab.status}
            href={rsQueryHref(locale, path, { ...query, status: tab.status, page: 1 })}
            aria-current={active ? "page" : undefined}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${active ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted"}`}
          >
            {rsStatus(tr, tab.status)}
            <span className="tabular-nums opacity-75">{tab.count}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function RsFilterSortBar({
  locale,
  path,
  query,
  filters = RETURNS_SUPPORT_FILTERS,
}: {
  locale: Locale;
  path: string;
  query: RsQuery;
  filters?: readonly ReturnsSupportFilter[];
}) {
  const tr = useRsT();
  const router = useRouter();
  const filterId = useId();
  const sortId = useId();

  function update(patch: RsQuery) {
    router.push(rsQueryHref(locale, path, { ...query, ...patch, page: 1 }));
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="space-y-1">
        <label htmlFor={filterId} className="block text-xs font-medium text-muted-foreground">
          {tr("returnsSupport.list.filterLabel")}
        </label>
        <select
          id={filterId}
          value={query.filter ?? "all"}
          onChange={(event) => update({ filter: event.target.value as ReturnsSupportFilter })}
          className="h-10 rounded-md border bg-background px-3 text-sm"
        >
          {filters.map((filter) => (
            <option key={filter} value={filter}>{tr(`returnsSupport.list.filters.${filter}`)}</option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <label htmlFor={sortId} className="block text-xs font-medium text-muted-foreground">
          {tr("returnsSupport.list.sortLabel")}
        </label>
        <select
          id={sortId}
          value={query.sort ?? "newest"}
          onChange={(event) => update({ sort: event.target.value as ReturnsSupportSort })}
          className="h-10 rounded-md border bg-background px-3 text-sm"
        >
          {RETURNS_SUPPORT_SORTS.map((sort) => (
            <option key={sort} value={sort}>{tr(`returnsSupport.list.sort.${sort}`)}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

export function RsPagination({
  locale,
  path,
  query,
  page,
  totalPages,
}: {
  locale: Locale;
  path: string;
  query: RsQuery;
  page: number;
  totalPages: number;
}) {
  const tr = useRsT();
  if (totalPages <= 1) return null;

  return (
    <nav aria-label={tr("returnsSupport.list.paginationLabel")} className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
      <p className="text-xs text-muted-foreground">
        {tr("returnsSupport.list.pageLabel")} {page} / {totalPages}
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link
            href={rsQueryHref(locale, path, { ...query, page: page - 1 })}
            className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
          >
            {tr("returnsSupport.list.previous")}
          </Link>
        ) : null}
        {page < totalPages ? (
          <Link
            href={rsQueryHref(locale, path, { ...query, page: page + 1 })}
            className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
          >
            {tr("returnsSupport.list.next")}
          </Link>
        ) : null}
      </div>
    </nav>
  );
}

const ACTOR_KEYS = new Set([
  "persona-platform-admin",
  "persona-platform-support",
  "persona-platform-finance",
  "persona-customer",
  "persona-customer-other",
]);

export function RsActor({ personaId }: { personaId: string }) {
  const tr = useRsT();
  return <>{tr(`returnsSupport.actor.${ACTOR_KEYS.has(personaId) ? personaId : "unknown"}`)}</>;
}

export function RsActivityList({
  events,
  locale,
  limit = 6,
}: {
  events: readonly ReturnsSupportActivityEvent[];
  locale: Locale;
  limit?: number;
}) {
  const tr = useRsT();
  const visible = [...events].reverse().slice(0, limit);

  if (visible.length === 0) {
    return <p className="text-sm text-muted-foreground">{tr("returnsSupport.activity.empty")}</p>;
  }

  return (
    <CardShell className="overflow-hidden">
      <ul className="divide-y">
        {visible.map((item) => (
          <li key={item.id} className="flex flex-col gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-1">
              <p className="font-medium">{tr(`returnsSupport.action.${item.actionCode}`)}</p>
              <p className="text-xs text-muted-foreground">
                {tr("returnsSupport.activity.entity")}: {item.entityId} · {tr("returnsSupport.fields.reasonCode")}: {tr(`returnsSupport.reason.${item.reasonCode}`)} · {item.reason}
              </p>
            </div>
            <div className="shrink-0 text-xs text-muted-foreground">
              <p><RsActor personaId={item.actorPersona} /></p>
              <p>{rsText(item.timeLabel, locale)}</p>
            </div>
          </li>
        ))}
      </ul>
    </CardShell>
  );
}

export function RsField({ labelKey, children }: { labelKey: string; children: ReactNode }) {
  const tr = useRsT();
  return (
    <div className="space-y-1">
      <dt className="text-xs font-medium text-muted-foreground">{tr(labelKey)}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

export function RsDetailGrid({ children }: { children: ReactNode }) {
  return <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</dl>;
}

export function RsSectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{title}</h2>
        {description ? <p className="max-w-2xl text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function RsStack({ children }: { children: ReactNode }) {
  return <Stack className="gap-6">{children}</Stack>;
}

export function RsSummaryGrid({ children }: { children: ReactNode }) {
  return <ResponsiveGrid>{children}</ResponsiveGrid>;
}

export function RsSummaryCard({ labelKey, value }: { labelKey: string; value: string | number }) {
  const tr = useRsT();
  return (
    <CardShell>
      <CardContent className="space-y-2">
        <p className="text-xs text-muted-foreground">{tr(labelKey)}</p>
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
      </CardContent>
    </CardShell>
  );
}

export function RsNotFound({ locale }: { locale: Locale }) {
  return <RsAccessState locale={locale} kind="not-found" />;
}

export function RsMoney({ amountPoisha, locale }: { amountPoisha: string; locale: Locale }) {
  return <span className="tabular-nums">{rsMoney(amountPoisha, locale)}</span>;
}
