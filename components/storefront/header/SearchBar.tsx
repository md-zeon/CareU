import { getTranslations } from "next-intl/server";
import type { Locale } from "@/lib/i18n/routing";
import { SearchAutocomplete, type SearchAutocompleteLabels } from "./SearchAutocomplete";

export default async function SearchBar({ locale }: { locale: Locale }) {
  const t = await getTranslations("Header");
  const labels: SearchAutocompleteLabels = {
    placeholder: t("searchPlaceholder"),
    label: t("searchLabel"),
    suggestions: t("searchSuggestions"),
    seeAllResults: t.raw("seeAllResults") as string,
    noSuggestions: t("noSuggestions"),
    typeToSearch: t("typeToSearch"),
  };

  return <SearchAutocomplete locale={locale} labels={labels} />;
}
