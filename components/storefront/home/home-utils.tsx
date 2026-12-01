import type { Locale } from "@/lib/i18n/routing";
import type { LocalizedText } from "@/lib/mock/types";

export { withLocale } from "@/lib/i18n/url";

export function pickText(text: LocalizedText | undefined, locale: Locale): string {
  if (!text) return "";
  return locale === "bn" ? text.bn : text.en;
}
