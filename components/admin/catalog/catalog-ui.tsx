"use client";

import { useId } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CardShell, CardContent, Stack } from "@/components/storefront/primitives";
import { SuccessState } from "@/components/storefront/states/StateBlocks";
import { withLocale } from "@/components/storefront/home/home-utils";
import { formatPrice } from "@/lib/catalog/price";
import type { Locale } from "@/lib/i18n/routing";
import {
  canPerformCatalogAction,
  getStockState,
  PLATFORM_PERSONA_ROLES,
  reasonCodesForAction,
  type CatalogActionId,
  type CatalogActivityEvent,
  type CatalogAreaId,
  type CatalogReasonCode,
  type CatalogScenario,
  type CatalogSort,
  type CatalogStatusFilter,
  type ProductVariant,
} from "@/lib/mock/platform-admin/catalog";
import { useCatalogAreaScope, useCatalogRoleKey } from "@/lib/store/admin/catalog-hooks";
import type { CatalogError } from "@/lib/store/admin/catalog-types";
import { AdminAccessState, AdminInlineState } from "../AdminStates";

type Translated = (key: string) => string;

export type CatalogQuery = {
  scenario?: CatalogScenario;
  filter?: CatalogStatusFilter;
  sort?: CatalogSort;
  page?: number;
};

export function useCatalogT(): Translated {
  const t = useTranslations("Admin");
  return (key) => t(key as Parameters<typeof t>[0]);
}

export function useCatalogActionAllowed(action: CatalogActionId): boolean {
  return canPerformCatalogAction(useCatalogRoleKey(), action);
}

export function catalogText(value: { en: string; bn: string }, locale: Locale): string {
  return locale === "bn" ? value.bn : value.en;
}

export function catalogMoney(amountPoisha: string, locale: Locale): string {
  try {
    return formatPrice(BigInt(amountPoisha), locale);
  } catch {
    return amountPoisha;
  }
}

export function catalogQueryHref(
  locale: Locale,
  path: string,
  query: CatalogQuery = {},
): string {
  const params = new URLSearchParams();
  if (query.scenario && query.scenario !== "default") params.set("scenario", query.scenario);
  if (query.filter && query.filter !== "all") params.set("filter", query.filter);
  if (query.sort && query.sort !== "newest") params.set("sort", query.sort);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  const suffix = params.size ? `?${params.toString()}` : "";
  return `${withLocale(locale, path)}${suffix}`;
}

function areaPath(area: CatalogAreaId): string {
  return area === "overview" ? "/admin/catalog" : `/admin/catalog/${area}`;
}

export function catalogAreaHref(locale: Locale, area: CatalogAreaId): string {
  return withLocale(locale, areaPath(area));
}

export function catalogDetailHref(locale: Locale, id: string): string {
  return withLocale(locale, `/admin/catalog/products/${id}`);
}

export function catalogBackHref(locale: Locale, path: string, query: CatalogQuery): string {
  return catalogQueryHref(locale, path, query);
}

export function CatalogAreaGate({
  locale,
  area,
  children,
}: {
  locale: Locale;
  area: CatalogAreaId;
  children: React.ReactNode;
}) {
  const tr = useCatalogT();
  const { ready, roleKey, allowed } = useCatalogAreaScope(area);

  if (!ready) {
    return <p role="status" className="text-sm text-muted-foreground">{tr("catalog.state.loading")}</p>;
  }
  if (!roleKey || !allowed) {
    return <AdminAccessState kind="no-access" locale={locale} />;
  }
  return <>{children}</>;
}

export function CatalogScenarioNotice({
  scenario,
  refreshHref,
}: {
  scenario: CatalogScenario;
  refreshHref?: string;
}) {
  const tr = useCatalogT();

  if (scenario === "success") {
    return (
      <SuccessState
        title={tr("catalog.state.successTitle")}
        message={tr("catalog.state.successMessage")}
      />
    );
  }

  if (scenario === "validation") {
    return (
      <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
        {tr("catalog.state.validationMessage")}
      </p>
    );
  }

  if (scenario === "stale") {
    return (
      <CardShell className="border-amber-500/30">
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <AlertTriangle className="size-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-semibold">{tr("catalog.state.staleTitle")}</p>
            <p className="text-sm text-muted-foreground">{tr("catalog.state.staleMessage")}</p>
          </div>
          {refreshHref ? (
            <Link
              href={refreshHref}
              className="inline-flex h-10 items-center justify-center rounded-md border bg-background px-4 text-sm font-medium hover:bg-muted"
            >
              {tr("catalog.state.refresh")}
            </Link>
          ) : null}
        </CardContent>
      </CardShell>
    );
  }

  return null;
}

export function CatalogListState({
  locale,
  scenario,
  onRetry,
}: {
  locale: Locale;
  scenario: CatalogScenario | null;
  onRetry?: () => void;
}) {
  if (scenario === "loading" || scenario === "empty" || scenario === "error") {
    return <AdminInlineState kind="table" locale={locale} scenario={scenario} onRetry={onRetry} />;
  }
  return null;
}

const statusTone: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  active: "default",
  archived: "secondary",
  draft: "secondary",
  inactive: "outline",
  open: "secondary",
  resolved: "default",
  in_stock: "default",
  low_stock: "secondary",
  out_of_stock: "destructive",
  superseded: "outline",
  receipt: "default",
  sale: "secondary",
  return: "secondary",
  restock: "default",
  damage: "destructive",
  adjustment: "outline",
};

export function CatalogStatusChip({ status }: { status: string }) {
  const tr = useCatalogT();
  return <Badge variant={statusTone[status] ?? "outline"}>{tr(`catalog.status.${status}`)}</Badge>;
}

export function CatalogStockChip({ variant }: { variant: ProductVariant }) {
  return <CatalogStatusChip status={getStockState(variant)} />;
}

export function CatalogPolicyNote({ kind }: { kind: "commission" | "tax" | "pending" | "firstParty" }) {
  const tr = useCatalogT();
  return (
    <Badge variant="outline" className="font-normal">
      {tr(`catalog.policy.${kind}`)}
    </Badge>
  );
}

const CATALOG_FIELD_LABEL_KEYS = new Set([
  "nameEn",
  "nameBn",
  "slug",
  "parentId",
  "attributes",
  "reasonCode",
  "amountBdt",
  "reference",
  "supplierEn",
  "supplierBn",
  "dateEn",
  "dateBn",
  "lines",
  "variantId",
  "quantity",
  "unitCostBdt",
  "note",
]);

export function catalogFieldLabelKey(field: string): string {
  const base = field.split(".")[0] ?? field;
  return CATALOG_FIELD_LABEL_KEYS.has(base) ? base : "unknown";
}

export function translateCatalogMessage(tr: Translated, key: string): string {
  return key.startsWith("catalog.") ? tr(key) : tr("catalog.errors.invalid");
}

export function CatalogFeedback({
  error,
  successMessage,
  onRetry,
  onCancel,
}: {
  error?: CatalogError;
  successMessage?: string;
  onRetry?: () => void;
  onCancel?: () => void;
}) {
  const tr = useCatalogT();
  if (!error && !successMessage) return null;

  if (!error) {
    return <SuccessState title={tr("catalog.state.savedTitle")} message={successMessage} />;
  }

  const fieldErrors = error.fieldErrors ?? {};
  const entries = Object.entries(fieldErrors).filter(([, value]) => value && value.length > 0);

  return (
    <div role="alert" className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3">
      <p className="text-sm font-semibold text-destructive">{translateCatalogMessage(tr, error.messageKey)}</p>
      {entries.length ? (
        <ul className="space-y-1 text-sm text-destructive">
          {entries.flatMap(([field, messages]) =>
            (messages ?? []).map((message) => (
              <li key={`${field}-${message}`}>
                <span className="font-medium">{tr(`catalog.fields.${catalogFieldLabelKey(field)}`)}: </span>
                {translateCatalogMessage(tr, message)}
              </li>
            )),
          )}
        </ul>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex h-9 items-center rounded-md border bg-background px-3 text-sm font-medium hover:bg-muted"
          >
            {tr("catalog.form.retry")}
          </button>
        ) : null}
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-9 items-center rounded-md border bg-background px-3 text-sm font-medium hover:bg-muted"
          >
            {tr("catalog.form.cancel")}
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function CatalogReasonSelect({
  action,
  value,
  onChange,
  labelKey = "catalog.fields.reasonCode",
}: {
  action: CatalogActionId;
  value: string;
  onChange: (value: CatalogReasonCode | "") => void;
  labelKey?: string;
}) {
  const tr = useCatalogT();
  const id = useId();
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-medium text-muted-foreground">{tr(labelKey)}</label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as CatalogReasonCode | "")}
        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
      >
        <option value="">{tr("catalog.form.chooseReason")}</option>
        {reasonCodesForAction(action).map((code) => (
          <option key={code} value={code}>{tr(`catalog.reason.${code}`)}</option>
        ))}
      </select>
    </div>
  );
}

export function CatalogVariantSelect({
  variants,
  locale,
  value,
  onChange,
}: {
  variants: readonly ProductVariant[];
  locale: Locale;
  value: string;
  onChange: (value: string) => void;
}) {
  const tr = useCatalogT();
  const id = useId();
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-medium text-muted-foreground">{tr("catalog.fields.variantId")}</label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
      >
        <option value="">{tr("catalog.form.chooseVariant")}</option>
        {variants.map((variant) => (
          <option key={variant.id} value={variant.id}>
            {catalogText(variant.name, locale)} · {variant.sku}
          </option>
        ))}
      </select>
    </div>
  );
}

export function CatalogFilterSortBar({
  locale,
  path,
  query,
  filters,
}: {
  locale: Locale;
  path: string;
  query: CatalogQuery;
  filters: readonly CatalogStatusFilter[];
}) {
  const tr = useCatalogT();
  const router = useRouter();
  const filterId = useId();
  const sortId = useId();

  function update(patch: Partial<CatalogQuery>) {
    router.push(catalogQueryHref(locale, path, { ...query, ...patch, page: 1 }));
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="space-y-1">
        <label htmlFor={filterId} className="block text-xs font-medium text-muted-foreground">
          {tr("catalog.list.filterLabel")}
        </label>
        <select
          id={filterId}
          value={query.filter ?? "all"}
          onChange={(event) => update({ filter: event.target.value as CatalogStatusFilter })}
          className="h-10 rounded-md border bg-background px-3 text-sm"
        >
          <option value="all">{tr("catalog.list.filterAll")}</option>
          {filters.map((filter) => (
            <option key={filter} value={filter}>{tr(`catalog.status.${filter}`)}</option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <label htmlFor={sortId} className="block text-xs font-medium text-muted-foreground">
          {tr("catalog.list.sortLabel")}
        </label>
        <select
          id={sortId}
          value={query.sort ?? "newest"}
          onChange={(event) => update({ sort: event.target.value as CatalogSort })}
          className="h-10 rounded-md border bg-background px-3 text-sm"
        >
          {(["newest", "name", "status"] as const).map((sort) => (
            <option key={sort} value={sort}>{tr(`catalog.list.sort.${sort}`)}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

export function CatalogPagination({
  locale,
  path,
  query,
  page,
  totalPages,
}: {
  locale: Locale;
  path: string;
  query: CatalogQuery;
  page: number;
  totalPages: number;
}) {
  const tr = useCatalogT();
  if (totalPages <= 1) return null;

  return (
    <nav aria-label={tr("catalog.list.paginationLabel")} className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
      <p className="text-xs text-muted-foreground">
        {tr("catalog.list.pageLabel")} {page} / {totalPages}
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link
            href={catalogQueryHref(locale, path, { ...query, page: page - 1 })}
            className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
          >
            {tr("catalog.list.previous")}
          </Link>
        ) : null}
        {page < totalPages ? (
          <Link
            href={catalogQueryHref(locale, path, { ...query, page: page + 1 })}
            className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
          >
            {tr("catalog.list.next")}
          </Link>
        ) : null}
      </div>
    </nav>
  );
}

export function CatalogActor({ personaId }: { personaId: string }) {
  const tr = useCatalogT();
  const key = personaId in PLATFORM_PERSONA_ROLES ? `catalog.actor.${personaId}` : "catalog.actor.unknown";
  return <>{tr(key)}</>;
}

export function CatalogActivityList({
  events,
  locale,
  limit = 6,
}: {
  events: readonly CatalogActivityEvent[];
  locale: Locale;
  limit?: number;
}) {
  const tr = useCatalogT();
  const visible = events.slice(0, limit);

  if (visible.length === 0) {
    return <p className="text-sm text-muted-foreground">{tr("catalog.activity.empty")}</p>;
  }

  return (
    <ul className="divide-y rounded-lg border">
      {visible.map((item) => (
        <li key={item.id} className="flex flex-col gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1">
            <p className="font-medium">{tr(`catalog.action.${item.action}`)}</p>
            <p className="text-xs text-muted-foreground">
              {tr("catalog.activity.entity")}: {item.entityId} · {tr(`catalog.reason.${item.reasonCode}`)}
            </p>
          </div>
          <div className="shrink-0 text-xs text-muted-foreground">
            <p><CatalogActor personaId={item.actorPersonaId} /></p>
            <p>{catalogText(item.createdAtLabel, locale)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function CatalogSectionHeader({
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

export function CatalogStack({ children }: { children: React.ReactNode }) {
  return <Stack className="gap-6">{children}</Stack>;
}
