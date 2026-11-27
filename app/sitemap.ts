import type { MetadataRoute } from "next";
import { routing, type Locale } from "@/lib/i18n/routing";
import { mockHelpArticles, mockPolicyPages } from "@/lib/mock/support";
import { supportRouteUrl } from "@/lib/support/seo";

const LAST_MODIFIED = "2026-11-21";

function entry(locale: Locale, path: string, priority: number): MetadataRoute.Sitemap[number] {
  return {
    url: supportRouteUrl(locale, path),
    lastModified: LAST_MODIFIED,
    changeFrequency: "monthly",
    priority,
  };
}

/** Only canonical public support and policy URLs are included. */
export default function sitemap(): MetadataRoute.Sitemap {
  return routing.locales.flatMap((locale) => [
    entry(locale, `/${locale}/support`, 0.8),
    ...mockHelpArticles.map((article) =>
      entry(locale, `/${locale}/support/articles/${article.slug}`, 0.6),
    ),
    ...mockPolicyPages.map((page) =>
      entry(locale, `/${locale}/policies/${page.slug}`, 0.5),
    ),
  ]);
}
