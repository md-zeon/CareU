"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CornerDownRight, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CardShell, CardContent, DetailShell, Stack } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import {
  getCategoryPage,
  type CatalogReasonCode,
  type CatalogScenario,
  type CatalogSort,
  type CatalogStatusFilter,
  type CategoryAttribute,
} from "@/lib/mock/platform-admin/catalog";
import {
  useCatalogActions,
  useCatalogPersonaId,
  useCatalogStateData,
} from "@/lib/store/admin/catalog-hooks";
import type { CatalogError, CategoryAttributeInput } from "@/lib/store/admin/catalog-types";
import {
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
  catalogAreaHref,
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

function emptyAttribute(): CategoryAttributeInput {
  return { key: "", labelEn: "", labelBn: "", valueType: "text", required: true };
}

export function CatalogCategoriesView({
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
  const canCreate = useCatalogActionAllowed("create_category");
  const canArchive = useCatalogActionAllowed("archive_category");
  const list = getCategoryPage(data.categories, { locale, scenario, filter, sort, page });
  const listData = list.data;
  const path = "/admin/catalog/categories";
  const query = { scenario, filter, sort, page: listData?.page ?? page };

  const [nameEn, setNameEn] = useState("");
  const [nameBn, setNameBn] = useState("");
  const [slug, setSlug] = useState("");
  const [parentId, setParentId] = useState("");
  const [attributes, setAttributes] = useState<CategoryAttributeInput[]>([emptyAttribute()]);
  const [reasonCode, setReasonCode] = useState<CatalogReasonCode | "">("");
  const [createError, setCreateError] = useState<CatalogError | null>(null);
  const [createSuccess, setCreateSuccess] = useState<string | null>(null);
  const [archiveReason, setArchiveReason] = useState<Record<string, CatalogReasonCode | "">>({});
  const [archiveError, setArchiveError] = useState<CatalogError | null>(null);
  const [archiveSuccess, setArchiveSuccess] = useState<string | null>(null);
  const [lastArchiveId, setLastArchiveId] = useState("");

  const parentName = (parent: string | null): string => {
    if (!parent) return tr("catalog.form.noParent");
    const category = data.categories.find((item) => item.id === parent);
    return category ? catalogText(category.name, locale) : parent;
  };

  function submitCreate() {
    if (!personaId) return;
    const result = actions.createCategory(
      {
        locale,
        nameEn,
        nameBn,
        slug,
        parentId: parentId || null,
        attributes,
        reasonCode: reasonCode as CatalogReasonCode,
      },
      personaId,
    );
    if (!result.ok) {
      setCreateError(result.error);
      setCreateSuccess(null);
      return;
    }
    setCreateError(null);
    setCreateSuccess(tr("catalog.categories.created"));
    setNameEn("");
    setNameBn("");
    setSlug("");
    setParentId("");
    setAttributes([emptyAttribute()]);
    setReasonCode("");
  }

  function submitArchive(id: string) {
    if (!personaId) return;
    setLastArchiveId(id);
    const result = actions.archiveCategory(
      { locale, id, reasonCode: archiveReason[id] as CatalogReasonCode },
      personaId,
    );
    if (!result.ok) {
      setArchiveError(result.error);
      setArchiveSuccess(null);
      return;
    }
    setArchiveError(null);
    setArchiveSuccess(tr("catalog.categories.archived"));
    setArchiveReason((current) => ({ ...current, [id]: "" }));
  }

  function updateAttribute(index: number, patch: Partial<CategoryAttributeInput>) {
    setAttributes((current) => current.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  const inlineScenario =
    list.scenario === "loading" || list.scenario === "error" || list.scenario === "empty"
      ? list.scenario
      : null;

  return (
    <CatalogStack>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {tr("catalog.hub.eyebrow")}
          </p>
          <CatalogPolicyNote kind="firstParty" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{tr("catalog.categories.title")}</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">{tr("catalog.categories.intro")}</p>
      </header>

      <CatalogScenarioNotice scenario={scenario} refreshHref={catalogQueryHref(locale, path, { filter, sort, page })} />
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
            filters={["active", "archived"]}
          />

          <CardShell className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[48rem] text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3">{tr("catalog.categories.name")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.categories.slug")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.categories.parent")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.categories.attributes")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.list.status")}</th>
                    <th scope="col" className="px-4 py-3">{tr("catalog.list.actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {listData.rows.map((category) => (
                    <tr key={category.id} className="align-top hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {category.parentId ? <CornerDownRight className="size-3.5 text-muted-foreground" aria-hidden="true" /> : null}
                          <div>
                            <p className="font-medium">{catalogText(category.name, locale)}</p>
                            <p className="text-xs text-muted-foreground">{category.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{category.slug}</td>
                      <td className="px-4 py-3 text-muted-foreground">{parentName(category.parentId)}</td>
                      <td className="px-4 py-3">
                        <AttributeList attributes={category.attributes} locale={locale} />
                      </td>
                      <td className="px-4 py-3"><CatalogStatusChip status={category.status} /></td>
                      <td className="px-4 py-3">
                        {canArchive && category.status === "active" ? (
                          <form
                            className="flex min-w-56 flex-wrap items-end gap-2"
                            onSubmit={(event) => {
                              event.preventDefault();
                              submitArchive(category.id);
                            }}
                          >
                            <CatalogReasonSelect
                              action="archive_category"
                              value={archiveReason[category.id] ?? ""}
                              onChange={(value) => setArchiveReason((current) => ({ ...current, [category.id]: value }))}
                              labelKey="catalog.form.reasonShort"
                            />
                            <button
                              type="submit"
                              className="inline-flex h-10 items-center rounded-md border bg-background px-3 text-xs font-medium hover:bg-muted"
                            >
                              {tr("catalog.categories.archive")}
                            </button>
                          </form>
                        ) : (
                          <span className="text-xs text-muted-foreground">{tr("catalog.form.readOnly")}</span>
                        )}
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
                  title={tr("catalog.categories.createTitle")}
                  description={tr("catalog.categories.createDescription")}
                />
                <CatalogFeedback
                  error={createError ?? undefined}
                  successMessage={createSuccess ?? undefined}
                  onRetry={createError ? submitCreate : undefined}
                  onCancel={createError ? () => setCreateError(null) : undefined}
                />
                <form
                  className="space-y-4"
                  onSubmit={(event) => {
                    event.preventDefault();
                    submitCreate();
                  }}
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label={tr("catalog.fields.nameEn")}>
                      <input
                        value={nameEn}
                        onChange={(event) => setNameEn(event.target.value)}
                        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                      />
                    </Field>
                    <Field label={tr("catalog.fields.nameBn")}>
                      <input
                        value={nameBn}
                        onChange={(event) => setNameBn(event.target.value)}
                        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                      />
                    </Field>
                    <Field label={tr("catalog.fields.slug")}>
                      <input
                        value={slug}
                        onChange={(event) => setSlug(event.target.value)}
                        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                      />
                    </Field>
                    <Field label={tr("catalog.fields.parentId")}>
                      <select
                        value={parentId}
                        onChange={(event) => setParentId(event.target.value)}
                        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                      >
                        <option value="">{tr("catalog.form.noParent")}</option>
                        {data.categories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {catalogText(category.name, locale)}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>

                  <div className="space-y-3 rounded-xl border p-4">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-sm font-semibold">{tr("catalog.categories.attributesTitle")}</h3>
                      <button
                        type="button"
                        onClick={() => setAttributes((current) => [...current, emptyAttribute()])}
                        className="inline-flex h-9 items-center gap-1 rounded-md border px-3 text-xs font-medium hover:bg-muted"
                      >
                        <Plus className="size-3.5" aria-hidden="true" />
                        {tr("catalog.categories.addAttribute")}
                      </button>
                    </div>
                    {attributes.map((attribute, index) => (
                      <div key={index} className="grid gap-3 rounded-lg bg-muted/30 p-3 sm:grid-cols-4">
                        <Field label={tr("catalog.fields.attributeKey")}>
                          <input
                            value={attribute.key}
                            onChange={(event) => updateAttribute(index, { key: event.target.value })}
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          />
                        </Field>
                        <Field label={tr("catalog.fields.attributeLabelEn")}>
                          <input
                            value={attribute.labelEn}
                            onChange={(event) => updateAttribute(index, { labelEn: event.target.value })}
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          />
                        </Field>
                        <Field label={tr("catalog.fields.attributeLabelBn")}>
                          <input
                            value={attribute.labelBn}
                            onChange={(event) => updateAttribute(index, { labelBn: event.target.value })}
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          />
                        </Field>
                        <Field label={tr("catalog.fields.valueType")}>
                          <div className="flex items-center gap-2">
                            <select
                              value={attribute.valueType}
                              onChange={(event) =>
                                updateAttribute(index, {
                                  valueType: event.target.value as CategoryAttributeInput["valueType"],
                                })
                              }
                              className="h-10 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm"
                            >
                              {(["text", "number", "select"] as const).map((valueType) => (
                                <option key={valueType} value={valueType}>
                                  {tr(`catalog.form.valueType.${valueType}`)}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() =>
                                setAttributes((current) => current.filter((_, i) => i !== index))
                              }
                              className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border hover:bg-muted"
                              aria-label={tr("catalog.categories.removeAttribute")}
                            >
                              <Trash2 className="size-4" aria-hidden="true" />
                            </button>
                          </div>
                        </Field>
                        <label className="flex items-center gap-2 text-sm sm:col-span-4">
                          <input
                            type="checkbox"
                            checked={attribute.required}
                            onChange={(event) => updateAttribute(index, { required: event.target.checked })}
                            className="size-4 rounded border"
                          />
                          {tr("catalog.categories.requiredAttribute")}
                        </label>
                      </div>
                    ))}
                  </div>

                  <CatalogReasonSelect
                    action="create_category"
                    value={reasonCode}
                    onChange={setReasonCode}
                  />

                  <button
                    type="submit"
                    disabled={!canCreate}
                    className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {tr("catalog.categories.create")}
                  </button>
                  {!canCreate ? (
                    <p className="text-xs text-muted-foreground">{tr("catalog.form.readOnly")}</p>
                  ) : null}
                </form>
              </CardContent>
            </CardShell>

            <Stack className="gap-4">
              <CardShell>
                <CardContent className="space-y-3">
                  <h2 className="text-sm font-semibold">{tr("catalog.categories.reviewNoteTitle")}</h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {tr("catalog.categories.reviewNote")}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <CatalogPolicyNote kind="pending" />
                    <CatalogPolicyNote kind="firstParty" />
                  </div>
                </CardContent>
              </CardShell>
              <CatalogFeedback
                error={archiveError ?? undefined}
                successMessage={archiveSuccess ?? undefined}
                onRetry={archiveError ? () => submitArchive(lastArchiveId) : undefined}
                onCancel={archiveError ? () => setArchiveError(null) : undefined}
              />
              <LinkBack locale={locale} />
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

function AttributeList({
  attributes,
  locale,
}: {
  attributes: readonly CategoryAttribute[];
  locale: Locale;
}) {
  const tr = useCatalogT();
  if (attributes.length === 0) return <span className="text-xs text-muted-foreground">{tr("catalog.categories.noAttributes")}</span>;
  return (
    <details className="space-y-2">
      <summary className="cursor-pointer text-xs font-medium">{tr("catalog.categories.attributesOpen")}</summary>
      <ul className="space-y-1">
        {attributes.map((attribute) => (
          <li key={attribute.id} className="text-xs text-muted-foreground">
            <Badge variant="outline" className="mr-1 font-normal">
              {catalogText(attribute.label, locale)}
            </Badge>
            {attribute.required ? tr("catalog.categories.requiredShort") : null}
          </li>
        ))}
      </ul>
    </details>
  );
}

function LinkBack({ locale }: { locale: Locale }) {
  const tr = useCatalogT();
  return (
    <Link
      href={catalogAreaHref(locale, "overview")}
      className="inline-flex h-9 w-fit items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
    >
      {tr("catalog.form.backToHub")}
    </Link>
  );
}
