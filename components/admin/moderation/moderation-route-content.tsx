import { getLocale } from "next-intl/server";
import type { Locale } from "@/lib/i18n/routing";
import type { ModerationFlowId } from "@/lib/mock/platform-admin/moderation";
import { ModerationHubView } from "./ModerationHubView";
import { ModerationDetailView } from "./ModerationDetailView";
import { ModerationFlowGate } from "./moderation-ui";
import { ModerationQueueView } from "./ModerationQueueView";
import {
  parseModerationRouteQuery,
  type ModerationSearchParams,
} from "./moderation-route-helpers";

export async function ModerationHubRouteContent() {
  const locale = (await getLocale()) as Locale;
  return <ModerationHubView locale={locale} />;
}

export async function ModerationQueueRouteContent({
  flow,
  searchParams,
}: {
  flow: ModerationFlowId;
  searchParams: Promise<ModerationSearchParams>;
}) {
  const locale = (await getLocale()) as Locale;
  const query = parseModerationRouteQuery(flow, await searchParams);

  return (
    <ModerationFlowGate locale={locale} flow={flow}>
      <ModerationQueueView
        locale={locale}
        flow={flow}
        scenario={query.scenario}
        status={query.status}
        filter={query.filter}
        page={query.page}
      />
    </ModerationFlowGate>
  );
}

export async function ModerationDetailRouteContent({
  flow,
  params,
  searchParams,
}: {
  flow: ModerationFlowId;
  params: Promise<{ id: string }>;
  searchParams: Promise<ModerationSearchParams>;
}) {
  const locale = (await getLocale()) as Locale;
  const { id } = await params;
  const query = parseModerationRouteQuery(flow, await searchParams);

  return (
    <ModerationFlowGate locale={locale} flow={flow}>
      <ModerationDetailView
        locale={locale}
        flow={flow}
        id={id}
        scenario={query.scenario}
        status={query.status}
        filter={query.filter}
        page={query.page}
      />
    </ModerationFlowGate>
  );
}
