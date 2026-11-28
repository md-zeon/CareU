"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { CardShell, CardContent } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import {
  getAlertPage,
  getMovementPage,
  getVariantPage,
  type CatalogReasonCode,
  type CatalogScenario,
  type CatalogSort,
  type CatalogStatusFilter,
} from "@/lib/mock/platform-admin/catalog";
import {
  useCatalogActions,
  useCatalogPersonaId,
  useCatalogStateData,
} from "@/lib/store/admin/catalog-hooks";
import type { CatalogError } from "@/lib/store/admin/catalog-types";
import {
  CatalogActor,
  CatalogFeedback,
  CatalogFilterSortBar,
  CatalogListState,
  CatalogPagination,
  CatalogPolicyNote,
  CatalogReasonSelect,
  CatalogScenarioNotice,
  CatalogSectionHeader,
  CatalogStack,
  CatalogStatusChip,
  CatalogStockChip,
  CatalogVariantSelect,
  catalogQueryHref,
  catalogText,
  useCatalogActionAllowed,
  useCatalogT,
} from "./catalog-ui";

export function CatalogInventoryView({
  locale,
  scenario,
  filter,
  sort,
  page,
}: {
  locale: Locale;
  scenario: CatalogScenario;
  filter: CatalogStatusFilter;
  sort: CatalogSort;
  page: number;
}) {
  const tr = useCatalogT();
  const router = useRouter();
  const data = useCatalogStateData();
  const personaId = useCatalogPersonaId();
  const actions = useCatalogActions();
  const canAdjust = useCatalogActionAllowed("adjust_stock");
  const canResolve = useCatalogActionAllowed("resolve_alert");

  const path = "/admin/catalog/inventory";
  const list = getVariantPage(data.variants, { locale, scenario, filter, sort, page });
  const listData = list.data;
  const movements = getMovementPage(data.movements, {
    locale,
    scenario: "default",
    filter: "all",
    sort,
    page,
  });
  const movementData = movements.data;
  const alertFilter: CatalogStatusFilter = filter === "open" || filter === "resolved" ? filter : "all";
  const alerts = getAlertPage(data.alerts, {
    locale,
    scenario: "default",
    filter: alertFilter,
    sort,
    page,
  });
  const alertData = alerts.data;
  const query = { scenario, filter, sort, page: listData?.page ?? page };
  const inlineScenario =
    list.scenario === "loading" || list.scenario === "error" || list.scenario === "empty"
      ? list.scenario
      : null;

  const [variantId, setVariantId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [reasonCode, setReasonCode] = useState<CatalogReasonCode | "">("");
  const [note, setNote] = useState("");
  const [adjustError, setAdjustError] = useState<CatalogError | null>(null);
  const [adjustSuccess, setAdjustSuccess] = useState<string | null>(null);

  const [resolveReason, setResolveReason] = useState<Record<string, CatalogReasonCode | "">>({});
  const [resolveNote, setResolveNote] = useState<Record<string, string>>({});
  const [resolveError, setResolveError] = useState<CatalogError | null>(null);
  const [resolveSuccess, setResolveSuccess] = useState<string | null>(null);
  const [lastResolveId, setLastResolveId] = useState("");

  const selectedVariant = data.variants.find((variant) => variant.id === variantId) ?? data.variants[0];

  function variantLabel(variantId: string): string {
    const variant = data.variants.find((item) => item.id === variantId);
    if (!variant) return variantId;
    const product = data.products.find((item) => item.id === variant.productId);
    const productName = product ? catalogText(product.name, locale) : variant.productId;
    return `${catalogText(variant.name, locale)} · ${productName}`;
  }

  function submitAdjust() {
    if (!personaId || !selectedVariant) return;
    const result = actions.adjustStock(
      {
        locale,
        variantId: selectedVariant.id,
        quantity: Number(quantity.trim()),
        reasonCode: reasonCode as CatalogReasonCode,
        note,
      },
      personaId,
    );
    if (!result.ok) {
      setAdjustError(result.error);
      setAdjustSuccess(null);
      return;
    }
    setAdjustError(null);
    setAdjustSuccess(tr("catalog.inventory.adjusted"));
    setQuantity("");
    setReasonCode("");
    setNote("");
  }

  function submitResolve(id: string) {
    if (!personaId) return;
    setLastResolveId(id);
    const result = actions.resolveAlert(
      {
        locale,
        id,
        reasonCode: resolveReason[id] as CatalogReasonCode,
        note: resolveNote[id] || undefined,
      },
      personaId,
    );
    if (!result.ok) {
      setResolveError(result.error);
      setResolveSuccess(null);
      return;
    }
    setResolveError(null);
    setResolveSuccess(tr("catalog.inventory.alertResolved"));
    setResolveReason((current) => ({ ...current, [id]: "" }));
    setResolveNote((current) => ({ ...current, [id]: "" }));
  }

  return (
    <CatalogStack>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {tr("catalog.hub.eyebrow")}
          </p>
          <CatalogPolicyNote kind="firstParty" />
          <CatalogPolicyNote kind="pending" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {tr("catalog.inventory.title")}
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground">{tr("catalog.inventory.intro")}</p>
      </header>

      <CatalogScenarioNotice
        scenario={scenario}
        refreshHref={catalogQueryHref(locale, path, { filter, sort, page })}
      />
      <CatalogListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />

      {listData && inlineScenario === null ? (
        <CardShell className="overflow-hidden">
          <CardContent className="space-y-4">
            <CatalogSectionHeader
              title={tr("catalog.inventory.stockTitle")}
              description={tr("catalog.inventory.stockIntro")}
            />
            <CatalogFilterSortBar
              locale={locale}
              path={path}
              query={query}
              filters={["low_stock", "out_of_stock"]}
            />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[52rem] text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3">{tr("catalog.inventory.variant")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.inventory.product")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.inventory.sku")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.inventory.stock")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.inventory.threshold")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.list.status")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {listData.rows.map((variant) => {
                    const product = data.products.find((item) => item.id === variant.productId);
                    return (
                      <tr key={variant.id} className="align-top hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <p className="font-medium">{catalogText(variant.name, locale)}</p>
                          <p className="text-xs text-muted-foreground">{variant.id}</p>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {product ? catalogText(product.name, locale) : variant.productId}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs">{variant.sku}</td>
                        <td className="px-4 py-3 font-medium tabular-nums">{variant.stock}</td>
                        <td className="px-4 py-3 tabular-nums text-muted-foreground">{variant.threshold}</td>
                        <td className="px-4 py-3"><CatalogStockChip variant={variant} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <CatalogPagination
              locale={locale}
              path={path}
              query={query}
              page={listData.page}
              totalPages={listData.totalPages}
            />
          </CardContent>
        </CardShell>
      ) : null}

      <CardShell>
        <CardContent className="space-y-4">
          <CatalogSectionHeader
            title={tr("catalog.inventory.adjustTitle")}
            description={tr("catalog.inventory.adjustIntro")}
          />
          <CatalogFeedback
            error={adjustError ?? undefined}
            successMessage={adjustSuccess ?? undefined}
            onRetry={adjustError ? submitAdjust : undefined}
            onCancel={adjustError ? () => setAdjustError(null) : undefined}
          />
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              submitAdjust();
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <CatalogVariantSelect
                variants={data.variants}
                locale={locale}
                value={selectedVariant?.id ?? ""}
                onChange={(value) => {
                  setVariantId(value);
                  setAdjustError(null);
                  setAdjustSuccess(null);
                }}
              />
              <label className="block space-y-1">
                <span className="block text-xs font-medium text-muted-foreground">
                  {tr("catalog.fields.quantity")}
                </span>
                <input
                  inputMode="numeric"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                  placeholder={tr("catalog.inventory.quantityPlaceholder")}
                />
              </label>
            </div>
            <CatalogReasonSelect
              action="adjust_stock"
              value={reasonCode}
              onChange={(value) => {
                setReasonCode(value);
                setAdjustError(null);
                setAdjustSuccess(null);
              }}
            />
            <label className="block space-y-1">
              <span className="block text-xs font-medium text-muted-foreground">{tr("catalog.fields.note")}</span>
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={3}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </label>
            <button
              type="submit"
              disabled={!canAdjust}
              className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {tr("catalog.inventory.adjust")}
            </button>
            {!canAdjust ? (
              <p className="text-xs text-muted-foreground">{tr("catalog.form.readOnly")}</p>
            ) : null}
          </form>
        </CardContent>
      </CardShell>

      <CardShell className="overflow-hidden">
        <CardContent className="space-y-3">
          <CatalogSectionHeader
            title={tr("catalog.inventory.ledgerTitle")}
            description={tr("catalog.inventory.ledgerIntro")}
          />
          {movementData && movementData.rows.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[52rem] text-left text-sm">
                  <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-4 py-3">{tr("catalog.inventory.movement.variant")}</th>
                      <th scope="col" className="px-4 py-3">{tr("catalog.inventory.movement.quantity")}</th>
                      <th scope="col" className="px-4 py-3">{tr("catalog.inventory.movement.reason")}</th>
                      <th scope="col" className="px-4 py-3">{tr("catalog.inventory.movement.balance")}</th>
                      <th scope="col" className="px-4 py-3">{tr("catalog.inventory.movement.actor")}</th>
                      <th scope="col" className="px-4 py-3">{tr("catalog.inventory.movement.created")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {movementData.rows.map((movement) => (
                      <tr key={movement.id} className="align-top hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <p className="font-medium">{variantLabel(movement.variantId)}</p>
                          <p className="font-mono text-xs text-muted-foreground">{movement.id}</p>
                        </td>
                        <td className="px-4 py-3 font-medium tabular-nums">
                          {movement.quantity > 0 ? `+${movement.quantity}` : movement.quantity}
                        </td>
                        <td className="px-4 py-3"><CatalogStatusChip status={movement.reason} /></td>
                        <td className="px-4 py-3 tabular-nums">{movement.resultingBalance}</td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          <CatalogActor personaId={movement.actorPersonaId} />
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {catalogText(movement.createdAtLabel, locale)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <CatalogPagination
                locale={locale}
                path={path}
                query={query}
                page={movementData.page}
                totalPages={movementData.totalPages}
              />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">{tr("catalog.inventory.noMovements")}</p>
          )}
        </CardContent>
      </CardShell>

      <CardShell className="overflow-hidden">
        <CardContent className="space-y-3">
          <CatalogSectionHeader
            title={tr("catalog.inventory.alertsTitle")}
            description={tr("catalog.inventory.alertsIntro")}
            action={
              <div className="flex flex-wrap gap-2">
                <Link
                  href={catalogQueryHref(locale, path, { ...query, filter: "all", page: 1 })}
                  className={`inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted ${
                    alertFilter === "all" ? "bg-muted" : "bg-background"
                  }`}
                >
                  {tr("catalog.list.filterAll")}
                </Link>
                {(["open", "resolved"] as const).map((value) => (
                  <Link
                    key={value}
                    href={catalogQueryHref(locale, path, { ...query, filter: value, page: 1 })}
                    className={`inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted ${
                      alertFilter === value ? "bg-muted" : "bg-background"
                    }`}
                  >
                    {tr(`catalog.status.${value}`)}
                  </Link>
                ))}
              </div>
            }
          />
          <CatalogFeedback
            error={resolveError ?? undefined}
            successMessage={resolveSuccess ?? undefined}
            onRetry={resolveError && lastResolveId ? () => submitResolve(lastResolveId) : undefined}
            onCancel={resolveError ? () => setResolveError(null) : undefined}
          />
          {alertData && alertData.rows.length > 0 ? (
            <ul className="divide-y rounded-lg border">
              {alertData.rows.map((alert) => (
                <li key={alert.id} className="space-y-3 px-4 py-3 text-sm">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <p className="font-medium">{variantLabel(alert.variantId)}</p>
                      <p className="text-xs text-muted-foreground">
                        {tr("catalog.inventory.alert.stockAtAlert")}: {alert.stockAtAlert} ·{" "}
                        {tr("catalog.inventory.alert.threshold")}: {alert.threshold} · {alert.id}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {tr("catalog.inventory.alert.created")}: {catalogText(alert.createdAtLabel, locale)}
                      </p>
                      {alert.resolvedAtLabel ? (
                        <p className="text-xs text-muted-foreground">
                          {tr("catalog.inventory.alert.resolvedAt")}: {catalogText(alert.resolvedAtLabel, locale)}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <CatalogStatusChip status={alert.status} />
                      {alert.reasonCode ? (
                        <Badge variant="outline" className="font-normal">
                          {tr(`catalog.reason.${alert.reasonCode}`)}
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                  {alert.status === "open" && canResolve ? (
                    <form
                      className="flex flex-wrap items-end gap-2"
                      onSubmit={(event) => {
                        event.preventDefault();
                        submitResolve(alert.id);
                      }}
                    >
                      <CatalogReasonSelect
                        action="resolve_alert"
                        value={resolveReason[alert.id] ?? ""}
                        onChange={(value) => {
                          setResolveReason((current) => ({ ...current, [alert.id]: value }));
                          setResolveError(null);
                          setResolveSuccess(null);
                        }}
                        labelKey="catalog.form.reasonShort"
                      />
                      <label className="block space-y-1">
                        <span className="block text-xs font-medium text-muted-foreground">
                          {tr("catalog.fields.note")}
                        </span>
                        <input
                          value={resolveNote[alert.id] ?? ""}
                          onChange={(event) =>
                            setResolveNote((current) => ({ ...current, [alert.id]: event.target.value }))
                          }
                          className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                        />
                      </label>
                      <button
                        type="submit"
                        className="inline-flex h-10 items-center rounded-md border bg-background px-3 text-xs font-medium hover:bg-muted"
                      >
                        {tr("catalog.inventory.alert.resolve")}
                      </button>
                    </form>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{tr("catalog.inventory.noAlerts")}</p>
          )}
        </CardContent>
      </CardShell>

      <CardShell>
        <CardContent className="space-y-3">
          <h2 className="text-sm font-semibold">{tr("catalog.inventory.policyTitle")}</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">{tr("catalog.inventory.mockNote")}</p>
          <div className="flex flex-wrap gap-2">
            <CatalogPolicyNote kind="firstParty" />
            <CatalogPolicyNote kind="pending" />
          </div>
        </CardContent>
      </CardShell>
    </CatalogStack>
  );
}
