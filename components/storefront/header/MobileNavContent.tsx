import { getTranslations } from "next-intl/server";
import { Separator } from "@/components/ui/separator";
import { RegistryNavLinks } from "@/components/navigation/RegistryNavLinks";
import { STOREFRONT_MOBILE_DRAWER_SURFACES } from "@/lib/navigation/surfaces.ts";
import type { Locale } from "@/lib/i18n/routing";

import AccountArea from "./AccountArea";
import LocaleSwitcher from "./LocaleSwitcher";
import MobileCategoryAccordion from "./MobileCategoryAccordion";

type MobileNavContentProps = {
  locale: Locale;
};

/** Bottom-sheet body: primary tiles, category tree, then account and locale utilities. */
export default async function MobileNavContent({
  locale,
}: MobileNavContentProps) {
  const t = await getTranslations("Header");

  return (
    <div className="space-y-5 pt-2">
      <section aria-label={t("browse")}>
        <RegistryNavLinks
          area="storefront"
          locale={locale}
          surfaces={STOREFRONT_MOBILE_DRAWER_SURFACES}
          grouped
          onlyGroups={["announcement", "primary"]}
          containerClassName="space-y-3"
          listClassName="grid grid-cols-2 gap-2 space-y-0"
          itemClassName="w-full justify-start px-3"
          showIcons
        />
      </section>

      <MobileCategoryAccordion locale={locale} />

      <Separator />

      <section aria-label={t("account")}>
        <AccountArea locale={locale} />
      </section>

      <section>
        <h2 className="sr-only">{t("language")}</h2>
        <LocaleSwitcher
          locale={locale}
          labels={{ en: t("localeEn"), bn: t("localeBn") }}
        />
      </section>
    </div>
  );
}
