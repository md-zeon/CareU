import { getTranslations } from "next-intl/server";
import type { MenuCategory } from "@/lib/catalog/menu.types";
import type { Locale } from "@/lib/i18n/routing";

import CategoryNavClient, { type CategoryTrigger } from "./CategoryNavClient";
import MegaMenu from "./MegaMenu";

type CategoryNavProps = {
  locale: Locale;
  categories: MenuCategory[];
};

/**
 * Desktop category bar. Triggers are click-first and keyboard reachable; the
 * panel DOM stays server-rendered so every category link remains crawlable.
 */
export default async function CategoryNav({
  locale,
  categories,
}: CategoryNavProps) {
  const t = await getTranslations("Header");

  const triggers: CategoryTrigger[] = categories.map((category) => ({
    id: category.id,
    href: category.href,
    label: { en: category.label.en, bn: category.label.bn },
    hasPanel: Boolean(category.columns),
  }));

  const panels = Object.fromEntries(
    categories.map((category) => [
      category.id,
      category.columns ? <MegaMenu category={category} locale={locale} /> : null,
    ]),
  );

  return (
    <CategoryNavClient
      locale={locale}
      categories={triggers}
      panels={panels}
      navigationLabel={t("navigation")}
    />
  );
}
