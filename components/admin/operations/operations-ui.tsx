"use client";

import { useId } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CardShell, CardContent, ResponsiveGrid, Stack } from "@/components/storefront/primitives";
import { SuccessState } from "@/components/storefront/states/StateBlocks";
import { withLocale } from "@/components/storefront/home/home-utils";
import { formatPrice } from "@/lib/catalog/price";
import type { Locale } from "@/lib/i18n/routing";
import {
  OPS_COD_STATUSES,
  OPS_DELIVERY_STATUSES,
  OPS_FILTERS,
  OPS_ORDER_STATUSES,
  OPS_PAYMENT_STATUSES,
  OPS_REASON_CODES,
  OPS_SHIPMENT_STATUSES,
  PLATFORM_PERSONA_IDS,
  reasonCodesForOpsAction,
  type MockOpsActivityEvent,
  type OpsActionId,
  type OpsAreaId,
  type OpsFilter,
  type OpsReasonCode,
  type OpsScenario,
  type OpsSort,
} from "@/lib/mock/platform-admin/operations";
import { useOpsActionAllowed, useOpsAreaScope } from "@/lib/store/admin/operations-hooks";
import type { OpsError } from "@/lib/store/admin/operations-types";
import { AdminAccessState, AdminInlineState } from "../AdminStates";
import { type OpsTranslate } from "./ops-i18n";

type Translated = OpsTranslate;

export type OpsQuery = {
  scenario?: OpsScenario;
  status?: string;
  filter?: OpsFilter;
  sort?: OpsSort;
  page?: number;
};

const KNOWN_STATUSES = new Set<string>([
  "all",
  "unknown",
  ...OPS_ORDER_STATUSES,
  ...OPS_SHIPMENT_STATUSES,
  ...OPS_PAYMENT_STATUSES,
  ...OPS_COD_STATUSES,
  ...OPS_DELIVERY_STATUSES,
  ...OPS_FILTERS,
  "open",
  "recorded",
  "careu_first_party",
  "third_party",
  "careu_managed",
  "seller_managed",
  "online",
  "cod",
  "careu_staff",
  "courier",
  "seller_staff",
  "bank_transfer",
  "mobile_wallet",
]);

export function useOpsT(): Translated {
  const t = useTranslations("Admin");
  return (key, values) => t(key as Parameters<typeof t>[0], values as never);
}

export function opsText(value: { en: string; bn: string }, locale: Locale): string {
  return locale === "bn" ? value.bn : value.en;
}

export function opsMoney(amountPoisha: string, locale: Locale): string {
  try {
    return formatPrice(BigInt(amountPoisha), locale);
  } catch {
    return amountPoisha;
  }
}

export function opsStatus(tr: Translated, status: string): string {
  return KNOWN_STATUSES.has(status) ? tr(`operations.status.${status}`) : tr("operations.status.unknown");
}

export function opsAreaHref(locale: Locale, area: OpsAreaId): string {
  return withLocale(locale, area === "hub" ? "/admin/orders" : `/admin/orders/${area}`);
}

export function opsDetailHref(locale: Locale, area: Exclude<OpsAreaId, "hub">, id: string): string {
  return withLocale(locale, `/admin/orders/${area}/${id}`);
}

export function opsQueryHref(
  locale: Locale,
  path: string,
  query: OpsQuery = {},
): string {
  const params = new URLSearchParams();
  if (query.scenario && query.scenario !== "default") params.set("scenario", query.scenario);
  if (query.status && query.status !== "all") params.set("status", query.status);
  if (query.filter && query.filter !== "all") params.set("filter", query.filter);
  if (query.sort && query.sort !== "newest") params.set("sort", query.sort);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  const suffix = params.size ? `?${params.toString()}` : "";
  return `${withLocale(locale, path)}${suffix}`;
}

export function OpsAreaGate({
  locale,
  area,
  children,
}: {
  locale: Locale;
  area: OpsAreaId;
  children: React.ReactNode;
}) {
  const tr = useOpsT();
  const { ready, allowed } = useOpsAreaScope(area);

  if (!ready) {
    return <p role="status" className="text-sm text-muted-foreground">{tr("operations.state.loadingMessage")}</p>;
  }
  if (!allowed) return <AdminAccessState kind="no-access" locale={locale} />;
  return <>{children}</>;
}

export function OpsScenarioNotice({
  scenario,
  refreshHref,
}: {
  scenario: OpsScenario;
  refreshHref?: string;
}) {
  const tr = useOpsT();

  if (scenario === "success") {
    return (
      <SuccessState
        title={tr("operations.state.successTitle")}
        message={tr("operations.state.successMessage")}
      />
    );
  }

  if (scenario === "validation") {
    return (
      <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
        {tr("operations.state.validationMessage")}
      </p>
    );
  }

  if (scenario === "stale") {
    return (
      <CardShell className="border-amber-500/30">
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <AlertTriangle className="size-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-semibold">{tr("operations.state.staleTitle")}</p>
            <p className="text-sm text-muted-foreground">{tr("operations.state.staleMessage")}</p>
          </div>
          {refreshHref ? (
            <Link
              href={refreshHref}
              className="inline-flex h-10 items-center justify-center rounded-md border bg-background px-4 text-sm font-medium hover:bg-muted"
            >
              {tr("operations.state.refresh")}
            </Link>
          ) : null}
        </CardContent>
      </CardShell>
    );
  }

  return null;
}

export function OpsListState({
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
  delivered: "default",
  settled: "default",
  remitted: "default",
  resolved: "default",
  recorded: "default",
  assigned: "default",
  proof_recorded: "default",
  processing: "secondary",
  packed: "secondary",
  shipped: "secondary",
  pending: "secondary",
  delayed: "secondary",
  uncertain: "secondary",
  collected: "secondary",
  courier_held: "secondary",
  out_for_delivery: "secondary",
  cancelled: "destructive",
  failed: "destructive",
  discrepancy_open: "destructive",
  returned: "outline",
  none: "outline",
  unassigned: "outline",
};

export function OpsStatusChip({ status }: { status: string }) {
  const tr = useOpsT();
  return <Badge variant={statusTone[status] ?? "outline"}>{opsStatus(tr, status)}</Badge>;
}

export function OpsPolicyNote({ kind }: { kind: "feeBearer" | "freeDeliveryThreshold" | "returnWindow" | "refundWindow" | "payoutCadence" | "noTax" | "firstPartyNoCommission" | "browserRedirect" | "careuOwnedCod" | "noCourierApi" | "snapshots" | "separation" }) {
  const tr = useOpsT();
  return (
    <Badge variant="outline" className="font-normal">
      {tr(`operations.policy.${kind}`)}
    </Badge>
  );
}

export function OpsPolicyList({ kinds }: { kinds: Parameters<typeof OpsPolicyNote>[0]["kind"][] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {kinds.map((kind) => <OpsPolicyNote key={kind} kind={kind} />)}
    </div>
  );
}

export function translateOpsMessage(tr: Translated, key: string): string {
  return key.startsWith("operations.") ? tr(key) : tr("operations.errors.invalid");
}

function opsFieldLabelKey(field: string): string {
  const base = field.split(".")[0] ?? field;
  const allowed = new Set([
    "reasonCode",
    "reason",
    "verificationReference",
    "targetStatus",
    "reference",
    "amountBdt",
    "holderKind",
    "evidenceLabel",
    "destinationReference",
    "method",
    "adjustmentAmountBdt",
    "assigneeLabel",
    "assigneeKind",
    "scheduledAtLabel",
    "recipientLabel",
    "confirmation",
    "photoLabel",
    "signatureLabel",
  ]);
  return allowed.has(base) ? base : "reason";
}

export function OpsFeedback({
  error,
  successMessage,
  onCancel,
}: {
  error?: OpsError;
  successMessage?: string;
  onCancel?: () => void;
}) {
  const tr = useOpsT();
  if (!error && !successMessage) return null;

  if (!error) {
    return <SuccessState title={tr("operations.state.successTitle")} message={successMessage} />;
  }

  const fieldErrors = Object.entries(error.fieldErrors ?? {}).filter(([, value]) => value?.length);

  return (
    <div role="alert" className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3">
      <p className="text-sm font-semibold text-destructive">{translateOpsMessage(tr, error.messageKey)}</p>
      {fieldErrors.length ? (
        <ul className="space-y-1 text-sm text-destructive">
          {fieldErrors.flatMap(([field, messages]) =>
            (messages ?? []).map((message) => (
              <li key={`${field}-${message}`}>
                <span className="font-medium">{tr(`operations.fields.${opsFieldLabelKey(field)}`)}: </span>
                {translateOpsMessage(tr, message)}
              </li>
            )),
          )}
        </ul>
      ) : null}
      {onCancel ? (
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex h-9 items-center rounded-md border bg-background px-3 text-sm font-medium hover:bg-muted"
        >
          {tr("operations.form.cancel")}
        </button>
      ) : null}
    </div>
  );
}

export function OpsReasonFields({
  action,
  reasonCode,
  reason,
  onReasonCodeChange,
  onReasonChange,
}: {
  action: OpsActionId;
  reasonCode: OpsReasonCode | "";
  reason: string;
  onReasonCodeChange: (value: OpsReasonCode | "") => void;
  onReasonChange: (value: string) => void;
}) {
  const tr = useOpsT();
  const reasonId = useId();
  const noteId = useId();

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1">
        <label htmlFor={reasonId} className="block text-xs font-medium text-muted-foreground">
          {tr("operations.fields.reasonCode")}
        </label>
        <select
          id={reasonId}
          value={reasonCode}
          onChange={(event) => onReasonCodeChange(event.target.value as OpsReasonCode | "")}
          className="h-10 w-full rounded-md border bg-background px-3 text-sm"
        >
          <option value="">{tr("operations.form.chooseReason")}</option>
          {reasonCodesForOpsAction(action).map((code) => (
            <option key={code} value={code}>{tr(`operations.reason.${code}`)}</option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <label htmlFor={noteId} className="block text-xs font-medium text-muted-foreground">
          {tr("operations.fields.reason")}
        </label>
        <input
          id={noteId}
          value={reason}
          onChange={(event) => onReasonChange(event.target.value)}
          className="h-10 w-full rounded-md border bg-background px-3 text-sm"
        />
      </div>
    </div>
  );
}

export function OpsInput({
  labelKey,
  value,
  onChange,
  placeholder,
}: {
  labelKey: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const tr = useOpsT();
  const id = useId();
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-medium text-muted-foreground">{tr(labelKey)}</label>
      <input
        id={id}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
      />
    </div>
  );
}

export function OpsSelect<T extends string>({
  labelKey,
  value,
  options,
  onChange,
}: {
  labelKey: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
}) {
  const tr = useOpsT();
  const id = useId();
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-medium text-muted-foreground">{tr(labelKey)}</label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option === "" ? tr("operations.form.chooseReason") : opsStatus(tr, option)}
          </option>
        ))}
      </select>
    </div>
  );
}

export function OpsActionForm({
  action,
  children,
  submitLabelKey,
  onSubmit,
  error,
  successMessage,
  disabledReasonKey,
}: {
  action: OpsActionId;
  children: React.ReactNode;
  submitLabelKey: string;
  onSubmit: () => void;
  error?: OpsError;
  successMessage?: string;
  disabledReasonKey?: string;
}) {
  const tr = useOpsT();
  const allowed = useOpsActionAllowed(action);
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
      <OpsFeedback error={error} successMessage={successMessage} />
      {disabledReasonKey ? (
        <p className="text-xs text-muted-foreground">{tr(disabledReasonKey)}</p>
      ) : null}
      {!allowed ? <p className="text-xs text-muted-foreground">{tr("operations.detail.readOnlyNotice")}</p> : null}
      <button
        type="submit"
        disabled={disabled}
        className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
      >
        {tr(submitLabelKey)}
      </button>
    </form>
  );
}

export function OpsStatusTabs({
  locale,
  path,
  query,
  tabs,
}: {
  locale: Locale;
  path: string;
  query: OpsQuery;
  tabs: readonly { status: string; count: number }[];
}) {
  const tr = useOpsT();
  return (
    <nav aria-label={tr("operations.list.tabsLabel")} className="flex flex-wrap gap-2">
      {tabs.map((tab) => {
        const active = (query.status ?? "all") === tab.status;
        return (
          <Link
            key={tab.status}
            href={opsQueryHref(locale, path, { ...query, status: tab.status, page: 1 })}
            aria-current={active ? "page" : undefined}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${active ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted"}`}
          >
            {opsStatus(tr, tab.status)}
            <span className="tabular-nums opacity-75">{tab.count}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function OpsFilterSortBar({
  locale,
  path,
  query,
  filters,
}: {
  locale: Locale;
  path: string;
  query: OpsQuery;
  filters: readonly OpsFilter[];
}) {
  const tr = useOpsT();
  const router = useRouter();
  const filterId = useId();
  const sortId = useId();

  function update(patch: Partial<OpsQuery>) {
    router.push(opsQueryHref(locale, path, { ...query, ...patch, page: 1 }));
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="space-y-1">
        <label htmlFor={filterId} className="block text-xs font-medium text-muted-foreground">
          {tr("operations.list.filterLabel")}
        </label>
        <select
          id={filterId}
          value={query.filter ?? "all"}
          onChange={(event) => update({ filter: event.target.value as OpsFilter })}
          className="h-10 rounded-md border bg-background px-3 text-sm"
        >
          <option value="all">{opsStatus(tr, "all")}</option>
          {filters.map((filter) => (
            <option key={filter} value={filter}>{opsStatus(tr, filter)}</option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <label htmlFor={sortId} className="block text-xs font-medium text-muted-foreground">
          {tr("operations.list.sortLabel")}
        </label>
        <select
          id={sortId}
          value={query.sort ?? "newest"}
          onChange={(event) => update({ sort: event.target.value as OpsSort })}
          className="h-10 rounded-md border bg-background px-3 text-sm"
        >
          {(["newest", "reference", "status"] as const).map((sort) => (
            <option key={sort} value={sort}>{tr(`operations.list.sort.${sort}`)}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

export function OpsPagination({
  locale,
  path,
  query,
  page,
  totalPages,
}: {
  locale: Locale;
  path: string;
  query: OpsQuery;
  page: number;
  totalPages: number;
}) {
  const tr = useOpsT();
  if (totalPages <= 1) return null;

  return (
    <nav aria-label={tr("operations.list.paginationLabel")} className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
      <p className="text-xs text-muted-foreground">
        {tr("operations.list.pageLabel")} {page} / {totalPages}
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link
            href={opsQueryHref(locale, path, { ...query, page: page - 1 })}
            className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
          >
            {tr("operations.list.previous")}
          </Link>
        ) : null}
        {page < totalPages ? (
          <Link
            href={opsQueryHref(locale, path, { ...query, page: page + 1 })}
            className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
          >
            {tr("operations.list.next")}
          </Link>
        ) : null}
      </div>
    </nav>
  );
}

export function OpsActor({ personaId }: { personaId: string }) {
  const tr = useOpsT();
  const key = PLATFORM_PERSONA_IDS.includes(personaId as (typeof PLATFORM_PERSONA_IDS)[number])
    ? `operations.actor.${personaId}`
    : "operations.actor.unknown";
  return <>{tr(key)}</>;
}

export function OpsActivityList({
  events,
  locale,
  limit = 6,
}: {
  events: readonly MockOpsActivityEvent[];
  locale: Locale;
  limit?: number;
}) {
  const tr = useOpsT();
  const visible = events.slice(0, limit);

  if (visible.length === 0) {
    return <p className="text-sm text-muted-foreground">{tr("operations.hub.activityEmpty")}</p>;
  }

  return (
    <CardShell className="overflow-hidden">
      <ul className="divide-y">
        {visible.map((item) => (
          <li key={item.id} className="flex flex-col gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-1">
              <p className="font-medium">{tr(`operations.action.${item.action}`)}</p>
              <p className="text-xs text-muted-foreground">
                {tr("operations.common.subject")}: {tr(`operations.subject.${item.subjectKind}`)} · {item.subjectId} · {tr("operations.common.reason")}: {item.reason}
              </p>
            </div>
            <div className="shrink-0 text-xs text-muted-foreground">
              <p><OpsActor personaId={item.actorPersonaId} /></p>
              <p>{opsText(item.createdAtLabel, locale)}</p>
            </div>
          </li>
        ))}
      </ul>
    </CardShell>
  );
}

export function OpsField({
  labelKey,
  children,
}: {
  labelKey: string;
  children: React.ReactNode;
}) {
  const tr = useOpsT();
  return (
    <div className="space-y-1">
      <dt className="text-xs font-medium text-muted-foreground">{tr(labelKey)}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

export function OpsDetailGrid({ children }: { children: React.ReactNode }) {
  return <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</dl>;
}

export function OpsSectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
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

export function OpsStack({ children }: { children: React.ReactNode }) {
  return <Stack className="gap-6">{children}</Stack>;
}

export function OpsSummaryGrid({ children }: { children: React.ReactNode }) {
  return <ResponsiveGrid>{children}</ResponsiveGrid>;
}

export function OpsSummaryCard({
  labelKey,
  value,
}: {
  labelKey: string;
  value: string | number;
}) {
  const tr = useOpsT();
  return (
    <CardShell>
      <CardContent className="space-y-2">
        <p className="text-xs text-muted-foreground">{tr(labelKey)}</p>
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
      </CardContent>
    </CardShell>
  );
}

export function OpsNotFound() {
  const tr = useOpsT();
  return (
    <CardShell className="mx-auto max-w-2xl">
      <CardContent className="space-y-2 py-10 text-center">
        <p className="text-lg font-semibold">{tr("operations.state.notFoundTitle")}</p>
        <p className="text-sm text-muted-foreground">{tr("operations.state.notFoundMessage")}</p>
      </CardContent>
    </CardShell>
  );
}

export function opsReasonOptions(): readonly OpsReasonCode[] {
  return OPS_REASON_CODES;
}
