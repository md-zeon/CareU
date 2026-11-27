import { Suspense } from "react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { LoaderCircleIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import { getArticle, getSupportScenario, mockHelpArticles } from "@/lib/mock/support";
import { supportRouteMetadata } from "@/lib/support/seo";
import { pickText } from "@/components/storefront/home/home-utils";
import { ArticleView } from "@/components/support/ArticleView";

export const instant = false;

type ArticleParams = Promise<{ slug: string }>;
type ArticleSearchParams = Promise<{ scenario?: string | string[] | undefined }>;

export function generateStaticParams() {
  return mockHelpArticles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: { params: ArticleParams }): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const { slug } = await params;
  const t = await getTranslations("Support");
  const result = getArticle(locale, slug);
  const title = result.ok ? pickText(result.data.title, locale) : t("articleNotFoundTitle");
  const summary = result.ok ? pickText(result.data.summary, locale) : t("articleNotFoundMessage");
  return supportRouteMetadata({
    locale,
    path: `/${locale}/support/articles/${slug}`,
    title: t("seoArticleTitle", { title }),
    description: t("seoArticleDescription", { summary }),
  });
}

export default function ArticlePage({
  params,
  searchParams,
}: {
  params: ArticleParams;
  searchParams: ArticleSearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center" aria-busy="true">
          <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      }
    >
      <ArticleContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ArticleContent({
  params,
  searchParams,
}: {
  params: ArticleParams;
  searchParams: ArticleSearchParams;
}) {
  const locale = (await getLocale()) as Locale;
  const { slug } = await params;
  const { scenario } = await searchParams;
  return <ArticleView locale={locale} slug={slug} scenario={getSupportScenario(scenario)} />;
}
