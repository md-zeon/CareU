import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { BookOpenIcon, LifeBuoyIcon, SearchIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import {
  getArticlesForCategory,
  getHelpCategories,
  getPopularArticles,
  searchArticles,
  type HelpArticle,
  type SupportScenario,
} from "@/lib/mock/support";
import { buttonVariants } from "@/components/ui/button";
import {
  CardContent,
  CardHeader,
  CardShell,
  PageContainer,
  PageHeader,
  ResponsiveGrid,
  Section,
} from "@/components/storefront/primitives";
import { EmptyState } from "@/components/storefront/primitives";
import { pickText, withLocale } from "@/components/storefront/home/home-utils";
import { organizationJsonLd } from "@/lib/support/seo";
import { StructuredData } from "./StructuredData";
import { SupportStatePage } from "./SupportStatePage";

const POLICY_LINKS = [
  { slug: "returns", key: "footerReturns" },
  { slug: "delivery", key: "footerDelivery" },
  { slug: "cash-on-delivery", key: "footerCashOnDelivery" },
  { slug: "privacy", key: "footerPrivacy" },
  { slug: "terms", key: "footerTerms" },
  { slug: "consent", key: "footerConsent" },
] as const;

function scenarioHref(locale: Locale, path: string, scenario: SupportScenario): string {
  const href = withLocale(locale, path);
  if (scenario.id === "default") return href;
  return `${href}?scenario=${encodeURIComponent(scenario.id)}`;
}

function ArticleCard({
  article,
  locale,
  readLabel,
}: {
  article: HelpArticle;
  locale: Locale;
  readLabel: string;
}) {
  return (
    <CardShell className="h-full">
      <CardHeader className="space-y-2">
        <h3 className="text-base font-semibold">{pickText(article.title, locale)}</h3>
        <p className="text-sm leading-6 text-muted-foreground">{pickText(article.summary, locale)}</p>
      </CardHeader>
      <CardContent>
        <Link
          href={withLocale(locale, `/support/articles/${encodeURIComponent(article.slug)}`)}
          className="text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          {readLabel} <span aria-hidden="true">→</span>
        </Link>
      </CardContent>
    </CardShell>
  );
}

export async function SupportHubView({
  locale,
  query,
  categoryId,
  scenario,
}: {
  locale: Locale;
  query: string;
  categoryId?: string;
  scenario: SupportScenario;
}) {
  const t = await getTranslations("Support");
  type TranslateArgs = Parameters<typeof t>;
  const tr = (key: TranslateArgs[0], values?: TranslateArgs[1]) => t(key, values);
  const trimmedQuery = query.trim();
  const hasQuery = trimmedQuery.length > 0;
  const hasCategory = !hasQuery && Boolean(categoryId);

  if (scenario.helpVariant === "loading") {
    return (
      <SupportStatePage
        kind="loading"
        eyebrow={tr("eyebrow")}
        title={tr("loadingTitle")}
        message={tr("loadingMessage")}
      />
    );
  }

  const categoriesResult = getHelpCategories(locale, scenario);
  const searchResult = hasQuery ? searchArticles(locale, trimmedQuery, scenario) : null;
  const categoryArticles = hasCategory ? getArticlesForCategory(categoryId!, scenario) : null;
  const popularResult = !hasQuery && !hasCategory ? getPopularArticles(scenario) : null;
  const failed = [categoriesResult, searchResult, categoryArticles, popularResult].find((result) => result && !result.ok);

  if (failed && !failed.ok) {
    return (
      <SupportStatePage
        kind="error"
        eyebrow={tr("eyebrow")}
        title={tr("errorTitle")}
        message={tr(failed.error.messageKey)}
        backLabel={tr("backToSupport")}
        backHref={withLocale(locale, "/support")}
      />
    );
  }

  const categories = categoriesResult.ok ? categoriesResult.data : [];
  const results = searchResult?.ok ? searchResult.data : [];
  const articles = categoryArticles?.ok ? categoryArticles.data : popularResult?.ok ? popularResult.data : [];
  const activeCategory = categories.find((category) => category.categoryId === categoryId);
  const hubPath = `/${locale}/support`;

  return (
    <>
      <StructuredData id="support-organization" data={organizationJsonLd(tr("organizationDescription"))} />
      <PageContainer className="space-y-10 py-8 sm:py-12">
        <PageHeader eyebrow={tr("eyebrow")} title={tr("title")} description={tr("description")} />

        <form action={withLocale(locale, "/support")} role="search" className="space-y-2">
          <label htmlFor="support-search" className="block text-sm font-medium">
            {tr("searchLabel")}
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                id="support-search"
                name="q"
                type="search"
                defaultValue={query}
                placeholder={tr("searchPlaceholder")}
                className="h-10 w-full rounded-md border border-input bg-transparent pr-3 pl-9 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </div>
            {scenario.id !== "default" ? <input type="hidden" name="scenario" value={scenario.id} /> : null}
            <button type="submit" className={buttonVariants()}>
              {tr("searchButton")}
            </button>
            {hasQuery || hasCategory ? (
              <Link href={withLocale(locale, "/support")} className={buttonVariants({ variant: "outline" })}>
                {tr("searchClear")}
              </Link>
            ) : null}
          </div>
        </form>

        {hasQuery ? (
          <Section title={tr("searchResultsTitle")} description={tr("resultsCount", { count: results.length })}>
            {results.length === 0 ? (
              <EmptyState title={tr("searchEmptyTitle")} message={tr("searchEmptyMessage")} icon={<SearchIcon className="size-5" />} />
            ) : (
              <ResponsiveGrid>
                {results.map((article) => (
                  <ArticleCard key={article.articleId} article={article} locale={locale} readLabel={tr("readArticle")} />
                ))}
              </ResponsiveGrid>
            )}
          </Section>
        ) : null}

        <Section title={tr("categoriesTitle")} description={tr("categoriesDescription")}>
          <ResponsiveGrid>
            {categories.map((category) => (
              <CardShell key={category.categoryId} className="h-full">
                <CardHeader className="space-y-2">
                  <h3 className="text-base font-semibold">{pickText(category.label, locale)}</h3>
                  <p className="text-sm leading-6 text-muted-foreground">{pickText(category.description, locale)}</p>
                </CardHeader>
                <CardContent>
                  <Link
                    href={`${withLocale(locale, "/support")}?category=${encodeURIComponent(category.categoryId)}`}
                    className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                  >
                    {tr("articleCount", { count: category.articleCount })} <span aria-hidden="true">→</span>
                  </Link>
                </CardContent>
              </CardShell>
            ))}
          </ResponsiveGrid>
        </Section>

        {!hasQuery ? (
          <Section
            title={activeCategory ? pickText(activeCategory.label, locale) : tr("popularTitle")}
            description={activeCategory ? pickText(activeCategory.description, locale) : tr("popularDescription")}
          >
            {articles.length === 0 ? (
              <EmptyState title={tr("searchEmptyTitle")} message={tr("searchEmptyMessage")} icon={<BookOpenIcon className="size-5" />} />
            ) : (
              <ResponsiveGrid>
                {articles.map((article) => (
                  <ArticleCard key={article.articleId} article={article} locale={locale} readLabel={tr("readArticle")} />
                ))}
              </ResponsiveGrid>
            )}
          </Section>
        ) : null}

        <Section title={tr("contactTitle")} description={tr("contactDescription")}>
          <CardShell className="border-primary/20 bg-primary/5">
            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <LifeBuoyIcon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="text-base font-semibold">{tr("contactTitle")}</p>
                  <p className="text-sm text-muted-foreground">{tr("contactDescription")}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={scenarioHref(locale, "/support/contact", scenario)} className={buttonVariants()}>
                  {tr("contactAction")}
                </Link>
                <Link href={withLocale(locale, "/support/cases")} className={buttonVariants({ variant: "outline" })}>
                  {tr("footerMyCases")}
                </Link>
              </div>
            </CardContent>
          </CardShell>
        </Section>

        <Section title={tr("policiesTitle")} description={tr("policiesDescription")}>
          <div className="flex flex-wrap gap-2" data-canonical-path={hubPath}>
            {POLICY_LINKS.map((link) => (
              <Link
                key={link.slug}
                href={withLocale(locale, `/policies/${link.slug}`)}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                {tr(link.key)}
              </Link>
            ))}
          </div>
        </Section>
      </PageContainer>
    </>
  );
}
