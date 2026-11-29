import Link from "next/link";
import { locale as getRootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { getMenu } from "@/lib/catalog/menu";
import { withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";

type FooterLink = { label: string; href: string };

export default async function StorefrontFooter() {
  const rawLocale = await getRootLocale();
  const locale: Locale = rawLocale === "bn" ? "bn" : "en";
  const t = await getTranslations("Support");
  const menu = await getMenu();
  const year = 2026;

  const shopLinks: FooterLink[] = [
    { label: t("footerAllProducts"), href: "/shop" },
    ...menu.slice(0, 4).map((category) => ({
      label: category.label[locale],
      href: category.href,
    })),
  ];

  const helpLinks: FooterLink[] = [
    { label: t("footerHelpCentre"), href: "/support" },
    { label: t("footerTrackOrder"), href: "/order/track" },
    { label: t("footerContactUs"), href: "/support/contact" },
    { label: t("footerMyCases"), href: "/support/cases" },
  ];

  const sellLinks: FooterLink[] = [
    { label: t("footerSellLanding"), href: "/seller" },
    { label: t("footerSellApply"), href: "/seller/apply" },
  ];

  const policyLinks: FooterLink[] = [
    { label: t("footerReturns"), href: "/policies/returns" },
    { label: t("footerDelivery"), href: "/policies/delivery" },
    { label: t("footerCashOnDelivery"), href: "/policies/cash-on-delivery" },
    { label: t("footerPrivacy"), href: "/policies/privacy" },
    { label: t("footerTerms"), href: "/policies/terms" },
    { label: t("footerConsent"), href: "/policies/consent" },
  ];

  const groups: { title: string; links: FooterLink[] }[] = [
    { title: t("footerShopTitle"), links: shopLinks },
    { title: t("footerAccountTitle"), links: helpLinks },
    { title: t("footerSellTitle"), links: sellLinks },
    { title: t("footerPoliciesTitle"), links: policyLinks },
  ];

  const trustCues = [t("footerTrustDelivery"), t("footerTrustCod"), t("footerTrustSupport")];

  return (
    <footer className="border-t bg-muted/30">
      <div className="mx-auto w-full max-w-360 px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-1">
            <div className="space-y-2">
              <p className="text-base font-semibold">CareU</p>
              <p className="max-w-xs text-sm text-muted-foreground">{t("description")}</p>
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {trustCues.map((cue) => (
                <li key={cue} className="flex items-start gap-2">
                  <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary/70" />
                  <span>{cue}</span>
                </li>
              ))}
            </ul>
          </div>
          {groups.map((group) => (
            <nav key={group.title} aria-label={group.title} className="space-y-3">
              <h2 className="text-sm font-semibold">{group.title}</h2>
              <ul className="space-y-2">
                {group.links.map((link) => (
                  <li key={`${group.title}-${link.href}-${link.label}`}>
                    <Link
                      href={withLocale(locale, link.href)}
                      className="text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-8 flex flex-col gap-2 border-t pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} CareU</p>
          <p>{t("prototypeNote")}</p>
        </div>
      </div>
    </footer>
  );
}
