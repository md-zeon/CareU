import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import { pickText } from "@/components/storefront/home/home-utils";
import { AdminAreaView } from "@/components/admin/AdminAreaView";
import type { Locale } from "@/lib/i18n/routing";
import { getAdminAreaBySlug, parseAdminScenarioParam } from "@/lib/mock/platform-admin";

export const instant = false;

type AdminAreaParams = Promise<{ slug: string }>;

type AdminAreaSearchParams = Promise<{
  scenario?: string | string[] | undefined;
}>;

export async function generateMetadata({
  params,
}: {
  params: AdminAreaParams;
}): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const { slug } = await params;
  const area = getAdminAreaBySlug(slug);
  const t = await getTranslations("Admin");

  return {
    title: area ? pickText(area.label, locale) : t("access.notFoundTitle"),
    description: area ? pickText(area.description, locale) : t("access.notFoundMessage"),
    robots: { index: false, follow: false },
  };
}

export default function AdminAreaPage({
  params,
  searchParams,
}: {
  params: AdminAreaParams;
  searchParams: AdminAreaSearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <AdminAreaContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminAreaContent({
  params,
  searchParams,
}: {
  params: AdminAreaParams;
  searchParams: AdminAreaSearchParams;
}) {
  const locale = (await getLocale()) as Locale;
  const { slug } = await params;
  const query = await searchParams;

  return (
    <AdminAreaView
      locale={locale}
      slug={slug}
      scenario={parseAdminScenarioParam(query.scenario)}
    />
  );
}
