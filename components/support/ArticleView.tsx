import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowLeftIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import { getArticle, type SupportScenario } from "@/lib/mock/support";
import { breadcrumbJsonLd } from "@/lib/support/seo";
import { buttonVariants } from "@/components/ui/button";
import {
  CardContent,
  CardHeader,
  CardShell,
  DetailShell,
  PageContainer,
  PageHeader,
} from "@/components/storefront/primitives";
import { pickText, withLocale } from "@/components/storefront/home/home-utils";
import { SupportBreadcrumbs } from "./SupportBreadcrumbs";
import { StructuredData } from "./StructuredData";
import { SupportStatePage } from "./SupportStatePage";

export async function ArticleView({
  locale,
  slug,
  scenario,
}: {
  locale: Locale;
  slug: string;
  scenario: SupportScenario;
}) {
  const t = await getTranslations("Support");
  const tr = (key: Parameters<typeof t>[0]) => t(key);

  if (scenario.articleVariant === "loading") {
    return (
      <SupportStatePage
        kind="loading"
        eyebrow={tr("eyebrow")}
        title={tr("loadingTitle")}
        message={tr("loadingMessage")}
      />
    );
  }

  const result = getArticle(locale, slug, scenario);

  if (!result.ok) {
    return (
      <SupportStatePage
        kind={result.error.retryable ? "error" : "not_found"}
        eyebrow={tr("eyebrow")}
        title={result.error.retryable ? tr("errorTitle") : tr("articleNotFoundTitle")}
        message={tr(result.error.messageKey as Parameters<typeof t>[0])}
        backLabel={tr("backToSupport")}
        backHref={withLocale(locale, "/support")}
      />
    );
  }

  const article = result.data;
  const crumbs = [
    ...article.breadcrumb,
    {
      label: article.title,
      href: withLocale(locale, `/support/articles/${encodeURIComponent(article.slug)}`),
    },
  ];
  const jsonLdCrumbs = crumbs.map((crumb, index) => ({
    label: index === crumbs.length - 1 ? pickText(article.title, locale) : pickText(crumb.label, locale),
    href: crumb.href,
  }));

  return (
    <>
      <StructuredData id="support-article-breadcrumb" data={breadcrumbJsonLd(jsonLdCrumbs)} />
      <PageContainer className="space-y-6 py-8 sm:py-12">
        <SupportBreadcrumbs locale={locale} crumbs={crumbs} label={tr("breadcrumbs")} />
        <PageHeader
          eyebrow={pickText(article.category.label, locale)}
          title={pickText(article.title, locale)}
          description={pickText(article.summary, locale)}
        />
        <p className="text-xs text-muted-foreground">
          {tr("articleUpdatedLabel")}: {pickText(article.updatedLabel, locale)}
        </p>

        <DetailShell>
          <CardShell>
            <CardHeader>
              <h2 className="text-base font-semibold">{tr("articleBodyTitle")}</h2>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {article.body.map((paragraph, index) => (
                  <section key={`${article.articleId}-section-${index}`} className="rounded-xl border p-4">
                    <p className="text-sm leading-7">{pickText(paragraph, locale)}</p>
                  </section>
                ))}
              </div>
            </CardContent>
          </CardShell>

          <CardShell className="h-fit">
            <CardHeader>
              <h2 className="text-base font-semibold">{pickText(article.category.label, locale)}</h2>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm leading-6 text-muted-foreground">{pickText(article.category.description, locale)}</p>
              <Link
                href={withLocale(locale, "/support")}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <ArrowLeftIcon aria-hidden="true" />
                {tr("backToSupport")}
              </Link>
            </CardContent>
          </CardShell>
        </DetailShell>
      </PageContainer>
    </>
  );
}
