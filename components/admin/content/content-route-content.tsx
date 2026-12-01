import { getLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/lib/i18n/routing";
import type { ContentScenario } from "@/lib/mock/platform-admin/content";
import { navigationRegistry } from "@/lib/navigation/registry";
import { ContentAnalyticsView } from "./ContentAnalyticsView";
import { ContentHubView } from "./ContentHubView";
import { ContentNavigationView } from "./ContentNavigationView";
import { ContentNotificationsView } from "./ContentNotificationsView";
import { ContentSiteView } from "./ContentSiteView";
import { ContentTemplateDetailView } from "./ContentTemplateDetailView";
import { ContentThemeView } from "./ContentThemeView";
import {
  parseContentRouteQuery,
  type ContentSearchParams,
} from "./content-route-helpers";

type RouteProps = {
  searchParams: Promise<ContentSearchParams>;
};

type DetailRouteProps = RouteProps & {
  params: Promise<{ templateId: string }>;
};

async function routeData(searchParams: Promise<ContentSearchParams>) {
  return {
    locale: (await getLocale()) as Locale,
    query: parseContentRouteQuery(await searchParams),
  };
}

async function navigationDefaultLabels() {
  const en = await getTranslations({ locale: "en" });
  const bn = await getTranslations({ locale: "bn" });
  const labels: Record<string, { en: string; bn: string }> = {};
  for (const entry of navigationRegistry) {
    labels[entry.routeId] = {
      en: en(entry.defaultLabelKey as never),
      bn: bn(entry.defaultLabelKey as never),
    };
  }
  return labels;
}

export async function ContentHubRouteContent({ searchParams }: RouteProps) {
  const { locale, query } = await routeData(searchParams);
  return <ContentHubView locale={locale} scenario={query.scenario} />;
}

export async function ContentSiteRouteContent({ searchParams }: RouteProps) {
  const { locale, query } = await routeData(searchParams);
  return (
    <ContentSiteView
      locale={locale}
      scenario={query.scenario}
      pageKey={query.pageKey ?? "home"}
      invalidPage={query.invalidPage}
    />
  );
}

export async function ContentThemeRouteContent({ searchParams }: RouteProps) {
  const { locale, query } = await routeData(searchParams);
  return <ContentThemeView locale={locale} scenario={query.scenario} />;
}

export async function ContentNotificationsRouteContent({ searchParams }: RouteProps) {
  const { locale, query } = await routeData(searchParams);
  return <ContentNotificationsView locale={locale} scenario={query.scenario} />;
}

export async function ContentTemplateDetailRouteContent({ params, searchParams }: DetailRouteProps) {
  const { locale, query } = await routeData(searchParams);
  const { templateId } = await params;
  return (
    <ContentTemplateDetailView
      locale={locale}
      scenario={query.scenario as ContentScenario}
      templateId={templateId}
    />
  );
}

export async function ContentAnalyticsRouteContent({ searchParams }: RouteProps) {
  const { locale, query } = await routeData(searchParams);
  return (
    <ContentAnalyticsView
      locale={locale}
      scenario={query.scenario}
      periodKey={query.periodKey}
      view={query.view}
      invalidView={query.invalidView}
    />
  );
}

export async function ContentNavigationRouteContent({ searchParams }: RouteProps) {
  const { locale, query } = await routeData(searchParams);
  const defaultLabels = await navigationDefaultLabels();
  return (
    <ContentNavigationView
      locale={locale}
      scenario={query.scenario}
      defaultLabels={defaultLabels}
    />
  );
}
