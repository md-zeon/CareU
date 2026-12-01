"use client";

import Link from "next/link";
import { ArrowUpRight, Layers3, ShieldCheck } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import {
  buildContentHubSummary,
  contentFixturePendingNotes,
  getRecentContentActivity,
  scopeForContentPersona,
  type ContentAreaId,
  type ContentScenario,
} from "@/lib/mock/platform-admin/content";
import { usePrototypeSession } from "@/lib/prototype/session";
import { useContentReady, useContentStoreState } from "@/lib/store/admin/content-hooks";
import { useContentT } from "./content-form";
import {
  ContentActivityList,
  ContentPageHeader,
  ContentPanel,
  ContentPendingNotes,
  ContentPrototypeNote,
  ContentScenarioGate,
  ContentStateBanner,
  contentHref,
} from "./content-ui";

const workAreas: Array<{ id: Exclude<ContentAreaId, "hub">; path: string }> = [
  { id: "site", path: "/admin/content/site" },
  { id: "theme", path: "/admin/content/theme" },
  { id: "notifications", path: "/admin/content/notifications" },
  { id: "analytics", path: "/admin/content/analytics" },
  { id: "navigation", path: "/admin/content/navigation" },
];

export function ContentHubView({
  locale,
  scenario,
}: {
  locale: Locale;
  scenario: ContentScenario;
}) {
  const tr = useContentT();
  const ready = useContentReady();
  const state = useContentStoreState();
  const { activePersona } = usePrototypeSession();
  const personaId = activePersona.kind === "platform" ? activePersona.mockPersonaId ?? null : null;
  const scope = scopeForContentPersona(personaId);

  if (!ready) {
    return <div className="h-64 animate-pulse rounded-xl border bg-muted/30" aria-busy="true" />;
  }

  if (!scope) {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center gap-2 rounded-xl border bg-card px-6 text-center">
        <ShieldCheck className="size-6 text-muted-foreground" aria-hidden="true" />
        <h1 className="text-base font-semibold">{tr("content.state.noAccessTitle")}</h1>
        <p className="max-w-md text-sm text-muted-foreground">{tr("content.state.noAccessMessage")}</p>
      </div>
    );
  }

  const summary = buildContentHubSummary(state);
  const cards: Array<{ key: string; value: number }> = [
    { key: "publishedPages", value: summary.publishedPages },
    { key: "drafts", value: summary.drafts },
    { key: "themeVersion", value: summary.themeVersion },
    { key: "presetCount", value: summary.presetCount },
    { key: "activeTemplates", value: summary.activeTemplates },
    { key: "deliveries", value: summary.deliveries },
    { key: "failedDeliveries", value: summary.failedDeliveries },
    { key: "events", value: summary.events },
  ];
  const visibleAreas = workAreas.filter((area) => scope.visibleAreaIds.includes(area.id));
  const notes = contentFixturePendingNotes.filter((note) => scope.visibleAreaIds.includes(note.area));

  return (
    <div className="space-y-6">
      <ContentPageHeader
        eyebrow={tr("content.hub.eyebrow")}
        title={tr("content.hub.title")}
        intro={tr("content.hub.intro")}
        actions={<span className="rounded-full border bg-muted px-3 py-1 text-xs font-medium">{tr("content.prototypeBadge")}</span>}
      />
      <ContentPrototypeNote t={tr} />
      <ContentStateBanner scenario={scenario} t={tr} />
      <ContentScenarioGate scenario={scenario} t={tr}>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <div key={card.key} className="rounded-xl border bg-card p-4 shadow-sm">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                {tr(`content.hub.cards.${card.key}`)}
              </p>
              <p className="mt-2 text-2xl font-semibold tabular-nums">{card.value}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <ContentPanel
            title={tr("content.hub.areasTitle")}
            description={tr("content.hub.areasIntro")}
          >
            {visibleAreas.length ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {visibleAreas.map((area) => (
                  <Link
                    key={area.id}
                    href={contentHref(locale, area.path)}
                    className="group flex items-center justify-between rounded-lg border px-3 py-3 text-sm transition-colors hover:bg-muted"
                  >
                    <span>
                      <span className="block font-medium">{tr(`content.area.${area.id}.title`)}</span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {tr(`content.area.${area.id}.intro`)}
                      </span>
                    </span>
                    <ArrowUpRight className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Layers3 className="size-4" aria-hidden="true" />
                {tr("content.state.noAccessMessage")}
              </div>
            )}
          </ContentPanel>

          <ContentPanel
            title={tr("content.hub.pendingTitle")}
            description={tr("content.hub.pendingIntro")}
          >
            <ContentPendingNotes notes={notes} t={tr} locale={locale} />
          </ContentPanel>
        </div>

        <ContentPanel
          title={tr("content.hub.activityTitle")}
          description={tr("content.hub.activityIntro")}
        >
          <ContentActivityList
            events={getRecentContentActivity(state.activity, 6)}
            locale={locale}
            t={tr}
          />
        </ContentPanel>
      </ContentScenarioGate>
    </div>
  );
}
