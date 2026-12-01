import { getTranslations } from "next-intl/server";
import { CommandPalette } from "@/components/navigation/CommandPalette";
import AccountArea from "./AccountArea";
import HeaderLogo from "./HeaderLogo";
import HeaderNavLinks from "./HeaderNavLinks";
import LocaleSwitcher from "./LocaleSwitcher";
import MobileSearch from "./MobileSearch";
import MobileNav from "./MobileNav";
import MobileNavContent from "./MobileNavContent";
import SearchBar from "./SearchBar";
import type { Locale } from "@/lib/i18n/routing";

type HeaderBarProps = {
  locale: Locale;
};

/**
 * Main header row (logo · search · actions).
 *
 * Desktop: one centered search input; quick links are keyboard-only (Cmd/Ctrl+K).
 * Mobile: compact icon row — search sits beside wishlist and opens a full-screen
 * sheet; the rest of the destinations live in the drawer (see MobileNavContent).
 */
export default async function HeaderBar({ locale }: HeaderBarProps) {
  const t = await getTranslations("Header");
  const searchLabels = {
    placeholder: t("searchPlaceholder"),
    label: t("searchLabel"),
    suggestions: t("searchSuggestions"),
    seeAllResults: t.raw("seeAllResults") as string,
    noSuggestions: t("noSuggestions"),
    typeToSearch: t("typeToSearch"),
    open: t("mobileSearchOpen"),
    close: t("mobileSearchClose"),
    title: t("mobileSearchTitle"),
  };

  return (
    <div className="border-b bg-background lg:border-b-0">
      <div className="shell-height mx-auto flex max-w-360 items-center gap-2 px-4 sm:px-6 lg:px-8">
        <MobileNav
          menuLabel={t("menu")}
          closeLabel={t("closeMenu")}
          title={t("brand")}
        >
          <MobileNavContent locale={locale} />
        </MobileNav>

        <HeaderLogo locale={locale} brand={t("brand")} />

        {/* Desktop search — hidden from the layout on small screens */}
        <div className="hidden flex-1 justify-center px-4 lg:flex">
          <div className="w-full max-w-2xl">
            <SearchBar locale={locale} />
          </div>
        </div>

        <div className="ml-auto flex items-center gap-1">
          <LocaleSwitcher
            locale={locale}
            labels={{ en: t("localeEn"), bn: t("localeBn") }}
            className="hidden lg:flex"
          />
          <CommandPalette showTrigger={false} />
          <MobileSearch locale={locale} labels={searchLabels} />
          <HeaderNavLinks locale={locale} />
          <div className="hidden sm:block">
            <AccountArea locale={locale} />
          </div>
        </div>
      </div>
    </div>
  );
}
