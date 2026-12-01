import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import {
  parseContentPageKey,
  parseContentPeriod,
  parseContentScenario,
  parseContentView,
  type ContentAreaId,
} from "@/lib/mock/platform-admin/content";

export type ContentSearchParams = {
  scenario?: string | string[] | undefined;
  page?: string | string[] | undefined;
  period?: string | string[] | undefined;
  view?: string | string[] | undefined;
};

export type ContentParsedQuery = {
  scenario: ReturnType<typeof parseContentScenario>;
  pageKey: ReturnType<typeof parseContentPageKey>;
  periodKey: ReturnType<typeof parseContentPeriod>;
  view: ReturnType<typeof parseContentView>;
  invalidPage: boolean;
  invalidView: boolean;
};

function firstQueryValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseContentRouteQuery(query: ContentSearchParams): ContentParsedQuery {
  const rawPage = firstQueryValue(query.page);
  const rawView = firstQueryValue(query.view);
  const pageKey = parseContentPageKey(rawPage);
  const view = parseContentView(rawView);

  return {
    scenario: parseContentScenario(query.scenario),
    pageKey,
    periodKey: parseContentPeriod(query.period),
    view,
    invalidPage: rawPage !== undefined && pageKey === null,
    invalidView: rawView !== undefined && view !== rawView,
  };
}

const AREA_KEYS: Record<ContentAreaId | "hub", string> = {
  hub: "content.hub",
  site: "content.area.site",
  theme: "content.area.theme",
  notifications: "content.area.notifications",
  analytics: "content.area.analytics",
  navigation: "content.area.navigation",
};

async function contentMetadata(area: ContentAreaId | "hub", id?: string): Promise<Metadata> {
  const t = await getTranslations("Admin");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);
  const key = AREA_KEYS[area];
  const title = tr(`${key}.title`);
  return {
    title: id ? `${title}: ${id}` : title,
    description: tr(`${key}.intro`),
    robots: { index: false, follow: false },
  };
}

export function contentHubMetadata(): Promise<Metadata> {
  return contentMetadata("hub");
}

export function contentAreaMetadata(area: ContentAreaId): Promise<Metadata> {
  return contentMetadata(area);
}

export function contentTemplateMetadata(templateId: string): Promise<Metadata> {
  return contentMetadata("notifications", templateId);
}

export function ContentRouteSuspense({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}
