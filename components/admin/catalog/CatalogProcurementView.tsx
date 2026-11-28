"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CardShell, CardContent, DetailShell, Stack } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import {
  getLinesForReceipt,
  getReceiptPage,
  type CatalogReasonCode,
  type CatalogScenario,
  type CatalogSort,
  type CatalogStatusFilter,
  type ProductVariant,
  type ReceiptLine,
} from "@/lib/mock/platform-admin/catalog";
import {
  useCatalogActions,
  useCatalogPersonaId,
  useCatalogStateData,
} from "@/lib/store/admin/catalog-hooks";
import type { CatalogError, ReceiptLineInput } from "@/lib/store/admin/catalog-types";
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
  CatalogVariantSelect,
  catalogMoney,
  catalogQueryHref,
  catalogText,
  useCatalogActionAllowed,
  useCatalogT,
} from "./catalog-ui";

type Query = {
  scenario: CatalogScenario;
  filter: CatalogStatusFilter;
  sort: CatalogSort;
  page: number;
};

function emptyLine(): ReceiptLineInput {
  return { variantId: "", quantity: 0, unitCostBdt: "" };
}

export function CatalogProcurementView({
  locale,
  scenario,
  filter,
  sort,
  page,
}: Query & { locale: Locale }) {
  const tr = useCatalogT();
  const router = useRouter();
  const data = useCatalogStateData();
  const personaId = useCatalogPersonaId();
  const actions = useCatalogActions();
  const canRecord = useCatalogActionAllowed("record_receipt");
  const list = getReceiptPage(data.receipts, { locale, scenario, filter, sort, page });
  const listData = list.data;
  const path = "/admin/catalog/procurement";
  const query = { scenario, filter, sort, page: listData?.page ?? page };
  const inlineScenario =
    list.scenario === "loading" || list.scenario === "error" || list.scenario === "empty"
      ? list.scenario
      : null;

  const [reference, setReference] = useState("");
  const [supplierEn, setSupplierEn] = useState("");
  const [supplierBn, setSupplierBn] = useState("");
  const [dateEn, setDateEn] = useState("");
  const [dateBn, setDateBn] = useState("");
  const [lines, setLines] = useState<ReceiptLineInput[]>([emptyLine()]);
  const [reasonCode, setReasonCode] = useState<CatalogReasonCode | "">("");
  const [note, setNote] = useState("");
  const [receiptError, setReceiptError] = useState<CatalogError | null>(null);
  const [receiptSuccess, setReceiptSuccess] = useState<string | null>(null);

  function updateLine(index: number, patch: Partial<ReceiptLineInput>) {
    setLines((current) => current.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  }

  function submitReceipt() {
    if (!personaId) return;
    const result = actions.recordReceipt(
      {
        locale,
        reference,
        supplierEn,
        supplierBn,
        dateEn,
        dateBn,
        lines: lines.map((line) => ({ ...line, quantity: Number(line.quantity) })),
        reasonCode: reasonCode as CatalogReasonCode,
        note,
      },
      personaId,
    );
    if (!result.ok) {
      setReceiptError(result.error);
      setReceiptSuccess(null);
      return;
    }
    setReceiptError(null);
    setReceiptSuccess(tr("catalog.procurement.receiptSaved"));
    setReference("");
    setSupplierEn("");
    setSupplierBn("");
    setDateEn("");
    setDateBn("");
    setLines([emptyLine()]);
    setReasonCode("");
    setNote("");
  }

  return (
    <CatalogStack>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {tr("catalog.hub.eyebrow")}
          </p>
          <CatalogPolicyNote kind="firstParty" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{tr("catalog.procurement.title")}</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">{tr("catalog.procurement.intro")}</p>
      </header>

      <CatalogScenarioNotice
        scenario={scenario}
        refreshHref={catalogQueryHref(locale, path, { filter, sort, page })}
      />
      <CatalogListState
        locale={locale}
        scenario={inlineScenario}
        onRetry={() => router.refresh()}
      />

      {listData && inlineScenario === null ? (
        <>
          <CatalogFilterSortBar
            locale={locale}
            path={path}
            query={query}
            filters={["receipt"]}
          />

          <CardShell className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[64rem] text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3">{tr("catalog.procurement.reference")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.procurement.supplier")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.procurement.date")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.procurement.lines")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.procurement.reason")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.procurement.actor")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.procurement.createdAt")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {listData.rows.map((receipt) => (
                    <tr key={receipt.id} className="align-top hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <p className="font-medium">{receipt.reference}</p>
                        <p className="text-xs text-muted-foreground">{receipt.id}</p>
                      </td>
                      <td className="px-4 py-3">{catalogText(receipt.supplier, locale)}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {catalogText(receipt.dateLabel, locale)}
                      </td>
                      <td className="px-4 py-3">
                        <ReceiptLines
                          lines={getLinesForReceipt(receipt)}
                          variants={data.variants}
                          locale={locale}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className="w-fit font-normal">
                          {tr(`catalog.reason.${receipt.reasonCode}`)}
                        </Badge>
                      </td>
                      <td className="px-4 py-3"><CatalogActor personaId={receipt.actorPersonaId} /></td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {catalogText(receipt.createdAtLabel, locale)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <CardContent className="border-t">
              <CatalogPagination
                locale={locale}
                path={path}
                query={query}
                page={listData.page}
                totalPages={listData.totalPages}
              />
            </CardContent>
          </CardShell>

          <DetailShell>
            <CardShell>
              <CardContent className="space-y-4">
                <CatalogSectionHeader
                  title={tr("catalog.procurement.createTitle")}
                  description={tr("catalog.procurement.createDescription")}
                />
                <CatalogFeedback
                  error={receiptError ?? undefined}
                  successMessage={receiptSuccess ?? undefined}
                  onRetry={receiptError ? submitReceipt : undefined}
                  onCancel={receiptError ? () => setReceiptError(null) : undefined}
                />
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    submitReceipt();
                  }}
                >
                  <fieldset disabled={!canRecord} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label={tr("catalog.fields.reference")}>
                        <input
                          value={reference}
                          onChange={(event) => setReference(event.target.value)}
                          className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                        />
                      </Field>
                      <Field label={tr("catalog.fields.supplierEn")}>
                        <input
                          value={supplierEn}
                          onChange={(event) => setSupplierEn(event.target.value)}
                          className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                        />
                      </Field>
                      <Field label={tr("catalog.fields.supplierBn")}>
                        <input
                          value={supplierBn}
                          onChange={(event) => setSupplierBn(event.target.value)}
                          className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                        />
                      </Field>
                      <Field label={tr("catalog.fields.dateEn")}>
                        <input
                          value={dateEn}
                          onChange={(event) => setDateEn(event.target.value)}
                          className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                        />
                      </Field>
                      <Field label={tr("catalog.fields.dateBn")}>
                        <input
                          value={dateBn}
                          onChange={(event) => setDateBn(event.target.value)}
                          className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                        />
                      </Field>
                    </div>

                    <div className="space-y-3 rounded-xl border p-4">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="text-sm font-semibold">{tr("catalog.procurement.linesTitle")}</h3>
                        <button
                          type="button"
                          onClick={() => setLines((current) => [...current, emptyLine()])}
                          className="inline-flex h-9 items-center gap-1 rounded-md border px-3 text-xs font-medium hover:bg-muted"
                        >
                          <Plus className="size-3.5" aria-hidden="true" />
                          {tr("catalog.procurement.addLine")}
                        </button>
                      </div>
                      {lines.map((line, index) => (
                        <div key={index} className="grid gap-3 rounded-lg bg-muted/30 p-3 sm:grid-cols-4">
                          <CatalogVariantSelect
                            variants={data.variants}
                            locale={locale}
                            value={line.variantId}
                            onChange={(value) => updateLine(index, { variantId: value })}
                          />
                          <Field label={tr("catalog.fields.quantity")}>
                            <input
                              type="number"
                              min={1}
                              value={line.quantity > 0 ? line.quantity : ""}
                              onChange={(event) => {
                                const parsed = Number(event.target.value);
                                updateLine(index, {
                                  quantity: Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 0,
                                });
                              }}
                              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                            />
                          </Field>
                          <Field label={tr("catalog.fields.unitCostBdt")}>
                            <input
                              inputMode="numeric"
                              value={line.unitCostBdt}
                              onChange={(event) => updateLine(index, { unitCostBdt: event.target.value })}
                              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                            />
                          </Field>
                          <div className="flex items-end">
                            <button
                              type="button"
                              onClick={() =>
                                setLines((current) => current.filter((_, i) => i !== index))
                              }
                              aria-label={tr("catalog.procurement.removeLine")}
                              className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border hover:bg-muted"
                            >
                              <Trash2 className="size-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <CatalogReasonSelect
                      action="record_receipt"
                      value={reasonCode}
                      onChange={setReasonCode}
                    />

                    <Field label={tr("catalog.fields.note")}>
                      <textarea
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                        rows={3}
                        className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                      />
                    </Field>

                    <button
                      type="submit"
                      className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {tr("catalog.procurement.record")}
                    </button>
                    {!canRecord ? (
                      <p className="text-xs text-muted-foreground">{tr("catalog.form.readOnly")}</p>
                    ) : null}
                  </fieldset>
                </form>
              </CardContent>
            </CardShell>

            <Stack className="gap-4">
              <CardShell>
                <CardContent className="space-y-3">
                  <h2 className="text-sm font-semibold">{tr("catalog.procurement.policyTitle")}</h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {tr("catalog.procurement.policyNote")}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <CatalogPolicyNote kind="firstParty" />
                    <CatalogPolicyNote kind="pending" />
                  </div>
                </CardContent>
              </CardShell>
            </Stack>
          </DetailShell>
        </>
      ) : null}
    </CatalogStack>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function ReceiptLines({
  lines,
  variants,
  locale,
}: {
  lines: readonly ReceiptLine[];
  variants: readonly ProductVariant[];
  locale: Locale;
}) {
  return (
    <ul className="space-y-1">
      {lines.map((line) => {
        const variant = variants.find((item) => item.id === line.variantId);
        return (
          <li key={line.id} className="text-xs">
            <span className="font-mono">{variant?.sku ?? line.variantId}</span>
            <span className="ml-2 text-muted-foreground">
              {line.quantity} × {catalogMoney(line.unitCostPoisha, locale)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
