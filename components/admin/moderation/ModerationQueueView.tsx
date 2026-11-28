"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { withLocale } from "@/components/storefront/home/home-utils";
import {
  buildModerationQueuePage,
  getAvailableDecisions,
  isModerationReadOnly,
} from "@/lib/mock/platform-admin/moderation";
import type {
  ModerationFilterValue,
  ModerationFlowId,
  ModerationStatusFilter,
} from "@/lib/mock/platform-admin/moderation";
import type { MockScenario } from "@/lib/mock/types";
import type { Locale } from "@/lib/i18n/routing";
import { useModerationFlowRecords, useModerationReady, useModerationRoleKey } from "@/lib/store/admin/moderation-hooks";
import { CardShell, CardContent, Stack } from "@/components/storefront/primitives";
import { SuccessState } from "@/components/storefront/states/StateBlocks";
import { AdminInlineState } from "../AdminStates";
import { cn } from "@/lib/utils";
import {
  ModerationStatusChip,
  moderationDetailHref,
  moderationQueueHref,
  useModerationT,
} from "./moderation-ui";

function pageHref(
  locale: Locale,
  flow: ModerationFlowId,
  query: { scenario: MockScenario; status: ModerationStatusFilter; filter: ModerationFilterValue; page: number },
): string {
  const params = new URLSearchParams();
  if (query.scenario !== "default") params.set("scenario", query.scenario);
  if (query.status !== "all") params.set("status", query.status);
  if (query.filter !== "all") params.set("filter", query.filter);
  if (query.page > 1) params.set("page", String(query.page));
  const suffix = params.size ? `?${params.toString()}` : "";
  return `${moderationQueueHref(locale, flow)}${suffix}`;
}

export function ModerationQueueView({
  locale,
  flow,
  scenario,
  status,
  filter,
  page,
}: {
  locale: Locale;
  flow: ModerationFlowId;
  scenario: MockScenario;
  status: ModerationStatusFilter;
  filter: ModerationFilterValue;
  page: number;
}) {
  const tr = useModerationT();
  const router = useRouter();
  const ready = useModerationReady();
  const roleKey = useModerationRoleKey();
  const records = useModerationFlowRecords(flow);
  const queue = buildModerationQueuePage(flow, records, { scenario, status, filter, page: String(page) });
  const readOnly = isModerationReadOnly(roleKey);

  if (!ready || !roleKey) return null;

  const query = { scenario, status, filter, page };
  const flowLabel = tr(`moderation.flow.${flow}.label`);
  const tableScenario = scenario === "loading" || scenario === "empty" || scenario === "error" ? scenario : null;

  return (
    <Stack className="gap-5">
      <Link
        href={withLocale(locale, "/admin/sellers")}
        className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        {tr("moderation.hub.title")}
      </Link>

      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{tr("moderation.queue.eyebrow")}</p>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{flowLabel}</h1>
          {readOnly ? <span className="text-xs text-muted-foreground">{tr("moderation.queue.readOnly")}</span> : null}
        </div>
      </header>

      {scenario === "success" ? (
        <SuccessState title={tr("moderation.queue.successTitle")} message={tr("moderation.queue.successMessage")} />
      ) : null}
      {tableScenario ? <AdminInlineState kind="table" locale={locale} scenario={tableScenario} /> : null}

      {scenario !== "loading" && scenario !== "error" ? (
        <>
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label={flowLabel}>
            {queue.tabs.map((tab) => {
              const active = tab.status === queue.status;
              const href = pageHref(locale, flow, { ...query, status: tab.status, page: 1 });
              return (
                <Link
                  key={tab.status}
                  href={href}
                  role="tab"
                  aria-selected={active}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium",
                    active ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted",
                  )}
                >
                  {tab.status === "all" ? tr("moderation.queue.all") : tr(`moderation.status.${tab.status}`)}
                  <span className="tabular-nums">{tab.count}</span>
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="moderation-filter" className="text-xs font-medium text-muted-foreground">
              {tr("moderation.queue.filterLabel")}
            </label>
            <select
              id="moderation-filter"
              value={queue.filter}
              onChange={(event) => {
                const href = pageHref(locale, flow, {
                  ...query,
                  filter: event.target.value as ModerationFilterValue,
                  page: 1,
                });
                router.push(href);
              }}
              className="h-9 rounded-md border bg-background px-2 text-sm"
            >
              <option value="all">{tr("moderation.queue.filterAll")}</option>
              {queue.filterOptions.map((key) => (
                <option key={key} value={key}>
                  {tr(`moderation.filter.${key}`)}
                </option>
              ))}
            </select>
          </div>

          {queue.rows.length === 0 ? (
            <AdminInlineState kind="table" locale={locale} scenario="empty" />
          ) : (
            <CardShell className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[40rem] text-left text-sm">
                  <thead className="border-b bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-4 py-3">{tr("moderation.queue.subject")}</th>
                      <th scope="col" className="px-4 py-3">{tr("moderation.queue.type")}</th>
                      <th scope="col" className="px-4 py-3">{tr("moderation.queue.status")}</th>
                      <th scope="col" className="px-4 py-3">{tr("moderation.queue.submitted")}</th>
                      <th scope="col" className="px-4 py-3">{tr("moderation.queue.flags")}</th>
                      <th scope="col" className="px-4 py-3"><span className="sr-only">{tr("moderation.queue.open")}</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {queue.rows.map((record) => {
                      const canDecide = getAvailableDecisions(flow, record.status, roleKey).length > 0;
                      return (
                        <tr key={record.id} className="hover:bg-muted/30">
                          <td className="px-4 py-3">
                            <Link href={moderationDetailHref(locale, flow, record.id)} className="font-medium hover:underline">
                              {locale === "bn" ? record.subjectLabel.bn : record.subjectLabel.en}
                            </Link>
                            <p className="text-xs text-muted-foreground">{record.subjectId}</p>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {tr(`moderation.subject.${record.subjectKind}`)}
                          </td>
                          <td className="px-4 py-3"><ModerationStatusChip status={record.status} /></td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {locale === "bn" ? record.submittedAtLabel.bn : record.submittedAtLabel.en}
                          </td>
                          <td className="px-4 py-3 tabular-nums">{record.flagCount}</td>
                          <td className="px-4 py-3 text-right">
                            <Link href={moderationDetailHref(locale, flow, record.id)} className="text-xs font-medium hover:underline">
                              {canDecide && !readOnly ? tr("moderation.queue.open") : tr("moderation.queue.readOnly")}
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <CardContent className="flex items-center justify-between gap-3 border-t">
                <p className="text-xs text-muted-foreground">
                  {tr("moderation.queue.pageLabel")} {queue.page} / {queue.totalPages}
                </p>
                <div className="flex gap-2">
                  {queue.page > 1 ? (
                    <Link
                      href={pageHref(locale, flow, { ...query, page: queue.page - 1 })}
                      className="rounded-md border px-3 py-1.5 text-xs hover:bg-muted"
                    >
                      {tr("moderation.queue.previous")}
                    </Link>
                  ) : null}
                  {queue.page < queue.totalPages ? (
                    <Link
                      href={pageHref(locale, flow, { ...query, page: queue.page + 1 })}
                      className="rounded-md border px-3 py-1.5 text-xs hover:bg-muted"
                    >
                      {tr("moderation.queue.next")}
                    </Link>
                  ) : null}
                </div>
              </CardContent>
            </CardShell>
          )}
        </>
      ) : null}
    </Stack>
  );
}
