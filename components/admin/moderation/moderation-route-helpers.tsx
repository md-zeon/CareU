import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import {
  getModerationFixtureRecord,
  parseModerationFilter,
  parseModerationPage,
  parseModerationScenario,
  parseModerationStatus,
  type ModerationFilterValue,
  type ModerationFlowId,
  type ModerationStatusFilter,
} from "@/lib/mock/platform-admin/moderation";
import type { MockScenario } from "@/lib/mock/types";

export type ModerationSearchParams = {
  scenario?: string | string[] | undefined;
  status?: string | string[] | undefined;
  filter?: string | string[] | undefined;
  page?: string | string[] | undefined;
};

export type ModerationParsedQuery = {
  scenario: MockScenario;
  status: ModerationStatusFilter;
  filter: ModerationFilterValue;
  page: number;
};

export function parseModerationRouteQuery(
  flow: ModerationFlowId,
  query: ModerationSearchParams,
): ModerationParsedQuery {
  return {
    scenario: parseModerationScenario(query.scenario),
    status: parseModerationStatus(flow, query.status),
    filter: parseModerationFilter(query.filter),
    page: parseModerationPage(query.page),
  };
}

async function moderationMetadata(
  flow: ModerationFlowId,
  options: { titleKey?: string; descriptionKey?: string; subjectLabel?: string } = {},
): Promise<Metadata> {
  const t = await getTranslations("Admin");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);
  const title = options.subjectLabel ?? tr(options.titleKey ?? `moderation.flow.${flow}.label`);

  return {
    title,
    description: tr(options.descriptionKey ?? `moderation.flow.${flow}.description`),
    robots: { index: false, follow: false },
  };
}

export function moderationHubMetadata(): Promise<Metadata> {
  return moderationMetadata("applications", {
    titleKey: "moderation.hub.title",
    descriptionKey: "moderation.hub.intro",
  });
}

export function moderationQueueMetadata(flow: ModerationFlowId): Promise<Metadata> {
  return moderationMetadata(flow);
}

export async function moderationDetailMetadata(
  flow: ModerationFlowId,
  id: string,
): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const record = getModerationFixtureRecord(flow, id);
  const label = record
    ? (locale === "bn" ? record.subjectLabel.bn : record.subjectLabel.en)
    : undefined;
  return moderationMetadata(flow, { subjectLabel: label });
}

export function ModerationRouteSuspense({ children }: { children: ReactNode }) {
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
