import Link from "next/link";
import { locale as getRootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";

type FooterLink = { label: string; href: string };

/**
 * Shared storefront footer. Every group is server rendered and localized, so
 * help, contact and policy pages are reachable from every storefront page.
 */
export default async function StorefrontFooter() {
  const rawLocale = await getRootLocale();
  const locale: Locale = rawLocale === "bn" ? "bn" : "en";
  const t = await getTranslations("Support");

  const groups: { title: string; links: FooterLink[] }[] = [
    {
      title: t("footerHelpTitle"),
      links: [
        { label: t("footerHelpCentre"), href: "/support" },
        { label: t("footerTrackOrder"), href: "/order/track" },
        { label: t("footerContactUs"), href: "/support/contact" },
        { label: t("footerMyCases"), href: "/support/cases" },
      ],
    },
    {
      title: t("footerPoliciesTitle"),
      links: [
        { label: t("footerReturns"), href: "/policies/returns" },
        { label: t("footerDelivery"), href: "/policies/delivery" },
        { label: t("footerCashOnDelivery"), href: "/policies/cash-on-delivery" },
      ],
    },
    {
      title: t("footerLegalTitle"),
      links: [
        { label: t("footerPrivacy"), href: "/policies/privacy" },
        { label: t("footerTerms"), href: "/policies/terms" },
        { label: t("footerConsent"), href: "/policies/consent" },
      ],
    },
  ];

  return (
    <footer className="border-t bg-muted/30">
      <div className="mx-auto w-full max-w-360 px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2">
            <p className="text-base font-semibold">CareU</p>
            <p className="max-w-xs text-sm text-muted-foreground">{t("description")}</p>
          </div>
          {groups.map((group) => (
            <nav key={group.title} aria-label={group.title} className="space-y-3">
              <h2 className="text-sm font-semibold">{group.title}</h2>
              <ul className="space-y-2">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={withLocale(locale, link.href)}
                      className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="mt-8 text-xs text-muted-foreground">{t("prototypeNote")}</p>
      </div>
    </footer>
  );
}
