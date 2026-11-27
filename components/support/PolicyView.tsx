import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowLeftIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import { l } from "@/lib/mock/types";
import { getPolicyPage, type SupportScenario } from "@/lib/mock/support";
import { breadcrumbJsonLd } from "@/lib/support/seo";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  CardContent,
  CardHeader,
  CardShell,
  PageContainer,
  PageHeader,
} from "@/components/storefront/primitives";
import { pickText, withLocale } from "@/components/storefront/home/home-utils";
import { SupportBreadcrumbs } from "./SupportBreadcrumbs";
import { StructuredData } from "./StructuredData";
import { SupportStatePage } from "./SupportStatePage";

export async function PolicyView({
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

  if (scenario.policyVariant === "loading") {
    return (
      <SupportStatePage
        kind="loading"
        eyebrow={tr("eyebrow")}
        title={tr("loadingTitle")}
        message={tr("loadingMessage")}
      />
    );
  }

  const result = getPolicyPage(slug, scenario);

  if (!result.ok) {
    return (
      <SupportStatePage
        kind={result.error.retryable ? "error" : "not_found"}
        eyebrow={tr("eyebrow")}
        title={result.error.retryable ? tr("errorTitle") : tr("policyNotFoundTitle")}
        message={tr(result.error.messageKey as Parameters<typeof t>[0])}
        backLabel={tr("backToSupport")}
        backHref={withLocale(locale, "/support")}
      />
    );
  }

  const page = result.data;
  const crumbs = [
    { label: l("Home", "হোম"), href: `/${locale}` },
    { label: l("Help centre", "সাহায্য কেন্দ্র"), href: withLocale(locale, "/support") },
    { label: page.title, href: withLocale(locale, `/policies/${encodeURIComponent(page.slug)}`) },
  ];
  const jsonLdCrumbs = crumbs.map((crumb, index) => ({
    label: index === crumbs.length - 1 ? pickText(page.title, locale) : pickText(crumb.label, locale),
    href: crumb.href,
  }));

  return (
    <>
      <StructuredData id="support-policy-breadcrumb" data={breadcrumbJsonLd(jsonLdCrumbs)} />
      <PageContainer className="space-y-6 py-8 sm:py-12">
        <SupportBreadcrumbs locale={locale} crumbs={crumbs} label={tr("breadcrumbs")} />
        <PageHeader
          eyebrow={tr("policiesTitle")}
          title={pickText(page.title, locale)}
          description={tr("policiesDescription")}
        />
        <p className="text-xs text-muted-foreground">
          {tr("articleUpdatedLabel")}: {pickText(page.updatedLabel, locale)}
        </p>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(260px,1fr)]">
          <div className="space-y-4">
            {page.sections.map((section) => (
              <CardShell key={section.sectionId}>
                <CardHeader>
                  <h2 className="text-base font-semibold">{pickText(section.heading, locale)}</h2>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm leading-7">{pickText(section.body, locale)}</p>
                  {section.pendingMarkerKeys.length > 0 ? (
                    <div className="space-y-2 rounded-xl border bg-muted/30 p-3">
                      <p className="text-xs font-semibold text-muted-foreground">{tr("pendingTitle")}</p>
                      <ul className="flex flex-wrap gap-2">
                        {section.pendingMarkerKeys.map((key) => (
                          <li key={key}>
                            <Badge variant="outline">
                              {tr(key as Parameters<typeof t>[0])}
                            </Badge>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </CardContent>
              </CardShell>
            ))}
          </div>

          <CardShell className="h-fit">
            <CardHeader>
              <h2 className="text-base font-semibold">{tr("policiesTitle")}</h2>
            </CardHeader>
            <CardContent>
              <Link
                href={withLocale(locale, "/support")}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <ArrowLeftIcon aria-hidden="true" />
                {tr("backToSupport")}
              </Link>
            </CardContent>
          </CardShell>
        </div>
      </PageContainer>
    </>
  );
}
