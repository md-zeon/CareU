import type { Metadata } from "next";
import type { Locale } from "@/lib/i18n/routing";

export const SITE_URL = "https://careu.bd";

type SupportRouteSeo = {
  locale: Locale;
  path: string;
  title: string;
  description: string;
};

export function supportRouteUrl(locale: Locale, path: string): string {
  const rest = path.replace(/^\/(en|bn)(?=\/|$)/, "");
  return new URL(`/${locale}${rest}`, SITE_URL).toString();
}

/** Shared canonical, hreflang, Open Graph and Twitter metadata for public support pages. */
export function supportRouteMetadata({
  locale,
  path,
  title,
  description,
}: SupportRouteSeo): Metadata {
  const url = supportRouteUrl(locale, path);
  const languages: Record<string, string> = {
    en: supportRouteUrl("en", path),
    bn: supportRouteUrl("bn", path),
    "x-default": supportRouteUrl("en", path),
  };

  return {
    title,
    description,
    alternates: { canonical: url, languages },
    openGraph: {
      type: "website",
      siteName: "CareU.bd",
      url,
      title,
      description,
      locale: locale === "bn" ? "bn_BD" : "en_BD",
      alternateLocale: locale === "bn" ? ["en_BD"] : ["bn_BD"],
    },
    twitter: { card: "summary", title, description },
    robots: { index: true, follow: true },
  };
}

export function supportNoIndexMetadata(): Metadata {
  return { robots: { index: false, follow: true } };
}

/** Serialize JSON LD safely inside a script element. */
export function serializeJsonLd(value: Record<string, unknown>): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function organizationJsonLd(description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: "CareU.bd",
    url: SITE_URL,
    description,
  };
}

export function breadcrumbJsonLd(
  crumbs: readonly { label: string; href: string }[],
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.label,
      item: crumb.href.startsWith("http") ? crumb.href : new URL(crumb.href, SITE_URL).toString(),
    })),
  };
}
