import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import { getSupportScenario } from "@/lib/mock/support";
import { supportRouteMetadata } from "@/lib/support/seo";
import { SupportHubView } from "@/components/support/SupportHubView";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("Support");
  return supportRouteMetadata({
    locale,
    path: `/${locale}/support`,
    title: t("seoHubTitle"),
    description: t("seoHubDescription"),
  });
}

type SupportSearchParams = Promise<{
  q?: string | string[] | undefined;
  category?: string | string[] | undefined;
  scenario?: string | string[] | undefined;
}>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function SupportPage({ searchParams }: { searchParams: SupportSearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <SupportContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SupportContent({ searchParams }: { searchParams: SupportSearchParams }) {
  const locale = (await getLocale()) as Locale;
  const params = await searchParams;
  return (
    <SupportHubView
      locale={locale}
      query={first(params.q) ?? ""}
      categoryId={first(params.category)}
      scenario={getSupportScenario(params.scenario)}
    />
  );
}
