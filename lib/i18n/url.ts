import type { Locale } from "./routing.ts";

/** Add the active locale prefix to internal navigation hrefs. */
export function withLocale(locale: Locale, href: string): string {
  if (href.startsWith("http://") || href.startsWith("https://")) return href;
  if (href.startsWith(`/${locale}/`) || href === `/${locale}`) return href;
  if (href.startsWith("/")) return `/${locale}${href}`;
  return `/${locale}/${href}`;
}
