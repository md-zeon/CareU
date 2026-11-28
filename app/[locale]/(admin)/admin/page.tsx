import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import { AdminOverviewView } from "@/components/admin/AdminOverviewView";
import type { Locale } from "@/lib/i18n/routing";
import { parseAdminScenarioParam } from "@/lib/mock/platform-admin";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin");
  return {
    title: t("overview.title"),
    description: t("overview.intro"),
    robots: { index: false, follow: false },
  };
}

type AdminOverviewSearchParams = Promise<{
  scenario?: string | string[] | undefined;
  charts?: string | string[] | undefined;
  tables?: string | string[] | undefined;
  alerts?: string | string[] | undefined;
}>;

export default function AdminOverviewPage({
  searchParams,
}: {
  searchParams: AdminOverviewSearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <AdminOverviewContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminOverviewContent({
  searchParams,
}: {
  searchParams: AdminOverviewSearchParams;
}) {
  const locale = (await getLocale()) as Locale;
  const query = await searchParams;

  return (
    <AdminOverviewView
      locale={locale}
      scenario={parseAdminScenarioParam(query.scenario)}
      chartsScenario={parseAdminScenarioParam(query.charts)}
      tablesScenario={parseAdminScenarioParam(query.tables)}
      alertsScenario={parseAdminScenarioParam(query.alerts)}
    />
  );
}
