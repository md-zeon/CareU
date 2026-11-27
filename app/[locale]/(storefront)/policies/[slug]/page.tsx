import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import { getPolicyPage, getSupportScenario, mockPolicyPages } from "@/lib/mock/support";
import { supportRouteMetadata } from "@/lib/support/seo";
import { pickText } from "@/components/storefront/home/home-utils";
import { PolicyView } from "@/components/support/PolicyView";

export const instant = false;

type PolicyParams = Promise<{ slug: string }>;
type PolicySearchParams = Promise<{ scenario?: string | string[] | undefined }>;

export function generateStaticParams() {
  return mockPolicyPages.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: { params: PolicyParams }): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const { slug } = await params;
  const t = await getTranslations("Support");
  const result = getPolicyPage(slug);
  const title = result.ok ? pickText(result.data.title, locale) : t("policyNotFoundTitle");
  return supportRouteMetadata({
    locale,
    path: `/${locale}/policies/${slug}`,
    title: t("seoPolicyTitle", { title }),
    description: t("seoPolicyDescription", { title }),
  });
}

export default function PolicyPage({
  params,
  searchParams,
}: {
  params: PolicyParams;
  searchParams: PolicySearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <PolicyContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function PolicyContent({
  params,
  searchParams,
}: {
  params: PolicyParams;
  searchParams: PolicySearchParams;
}) {
  const locale = (await getLocale()) as Locale;
  const { slug } = await params;
  const { scenario } = await searchParams;
  return <PolicyView locale={locale} slug={slug} scenario={getSupportScenario(scenario)} />;
}
