import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, test } from "node:test";

type Messages = {
  Header: Record<string, string>;
  Navigation: {
    shell: Record<string, string>;
    palette: Record<string, string>;
  };
};

function source(relativePath: string): string {
  const url = new URL(relativePath, import.meta.url);
  return existsSync(url) ? readFileSync(url, "utf8") : "";
}

function messages(locale: "en" | "bn"): Messages {
  return JSON.parse(
    readFileSync(new URL(`../lib/i18n/messages/${locale}.json`, import.meta.url), "utf8"),
  ) as Messages;
}

describe("storefront shell focus", () => {
  test("account destinations come from the navigation registry", async () => {
    const helperUrl = new URL("../lib/navigation/account.ts", import.meta.url);
    assert.ok(existsSync(helperUrl), "missing lib/navigation/account.ts");

    const { accountDestinationForJourneyScope } = await import("../lib/navigation/account.ts");
    assert.equal(accountDestinationForJourneyScope("guest"), null);
    assert.equal(accountDestinationForJourneyScope("customer")?.href, "/account");
    assert.equal(accountDestinationForJourneyScope("seller")?.href, "/seller");
    assert.equal(accountDestinationForJourneyScope("platform")?.href, "/admin");
    assert.match(source("../lib/navigation/account.ts"), /navigationRegistry/);
  });

  test("account area follows the prototype session without reading auth", () => {
    const server = source("../components/storefront/header/AccountArea.tsx");
    const client = source("../components/storefront/header/AccountAreaClient.tsx");

    assert.ok(client, "missing AccountAreaClient.tsx");
    assert.doesNotMatch(server, /getCurrentUser|lib\/session/);
    assert.doesNotMatch(client, /getCurrentUser|lib\/session/);
    assert.match(client, /usePrototypeSession/);
    assert.match(client, /usePrototypeMounted/);
    assert.match(client, /mounted && activePersona\.journeyScope !== "guest"/);
    assert.match(client, /accountDestinationForJourneyScope/);
  });

  test("desktop header has one search input and no visible palette trigger", () => {
    const header = source("../components/storefront/header/HeaderBar.tsx");

    assert.equal((header.match(/<SearchBar\b/g) ?? []).length, 1);
    assert.match(header, /<CommandPalette showTrigger=\{false\}/);
    assert.doesNotMatch(header, /CommandPalette triggerClassName/);
    assert.doesNotMatch(header, /lg:hidden[\s\S]*<SearchBar/);
    assert.doesNotMatch(header, /px-4 pb-3 lg:hidden/);
  });

  test("mobile search sheet reuses autocomplete with unique ids and no forced focus", () => {
    const trigger = source("../components/storefront/header/MobileSearch.tsx");
    const sheet = source("../components/storefront/header/MobileSearchSheet.tsx");
    const autocomplete = source("../components/storefront/header/SearchAutocomplete.tsx");

    assert.match(source("../components/storefront/header/HeaderBar.tsx"), /<MobileSearch\b/);
    assert.ok(trigger, "missing MobileSearch.tsx");
    assert.ok(sheet, "missing MobileSearchSheet.tsx");
    assert.match(trigger, /<SearchIcon/);
    assert.match(trigger, /aria-label=\{labels\.open\}/);
    assert.match(trigger, /aria-haspopup="dialog"/);
    assert.match(sheet, /className="size-11!"/);
    assert.match(sheet, /initialFocus=\{false\}/);
    assert.match(sheet, /<DialogClose/);
    assert.match(sheet, /<SearchAutocomplete/);
    assert.match(sheet, /finalFocusRef/);
    assert.match(autocomplete, /export type SearchAutocompleteLabels/);
    assert.match(autocomplete, /useId\(\)/);
    assert.match(autocomplete, /role="combobox"/);
    assert.match(autocomplete, /aria-autocomplete="list"/);
    assert.match(autocomplete, /aria-haspopup="listbox"/);
    assert.match(autocomplete, /aria-controls=\{listId\}/);
    assert.match(autocomplete, /aria-activedescendant/);
  });

  test("mobile drawer is a categories-first bottom sheet", () => {
    const drawer = source("../components/storefront/header/DrawerPanel.tsx");
    const content = source("../components/storefront/header/MobileNavContent.tsx");
    const accordion = source("../components/storefront/header/MobileCategoryAccordion.tsx");
    const css = source("../app/globals.css");

    assert.match(drawer, /swipeDirection="down"/);
    assert.match(drawer, /showSwipeHandle/);
    assert.match(drawer, /inline-flex size-11 items-center justify-center/);
    assert.ok(accordion, "missing MobileCategoryAccordion.tsx");

    const primary = content.indexOf('onlyGroups={["announcement", "primary"]}');
    const categories = content.indexOf("<MobileCategoryAccordion");
    const utilities = content.indexOf('aria-label={t("account")}');
    assert.ok(primary >= 0, "primary destinations missing");
    assert.ok(categories > primary, "categories must follow primary destinations");
    assert.ok(utilities > categories, "utilities must follow categories");

    assert.match(accordion, /ShellNavigation/);
    assert.match(accordion, /parentRouteId/);
    assert.match(accordion, /parentRouteIds\.has\(item\.routeId\)/);
    assert.doesNotMatch(accordion, /!parentRouteIds\.has\(item\.routeId\)/);
    assert.match(accordion, /AccordionTrigger/);
    assert.match(css, /overscroll-behavior:\s*contain/);
    assert.match(css, /env\(safe-area-inset-bottom\)/);
  });

  test("client intl provider includes the lazy drawer namespace", () => {
    const layout = source("../app/[locale]/layout.tsx");

    assert.match(layout, /Header\?: AbstractIntlMessages;/);
    assert.match(layout, /Header: messages\.Header \?\? \{\}/);
    assert.ok(messages("en").Header.categorySection, "missing English category heading");
    assert.ok(messages("bn").Header.categorySection, "missing Bangla category heading");
  });

  test("palette wrapper hides the storefront trigger and restores focus", () => {
    const wrapper = source("../components/navigation/CommandPalette.tsx");
    const panel = source("../components/navigation/CommandPalettePanel.tsx");

    assert.match(wrapper, /showTrigger/);
    assert.match(wrapper, /previouslyFocusedRef/);
    assert.match(wrapper, /finalFocusRef/);
    assert.match(wrapper, /className="size-11!"/);
    assert.match(panel, /finalFocus=\{finalFocusRef\}/);
  });

  test("palette panel is touch-safe and preserves native result clicks", () => {
    const panel = source("../components/navigation/CommandPalettePanel.tsx");

    assert.match(panel, /openType === "touch"/);
    assert.match(panel, /event\.button === 0/);
    assert.match(panel, /overscroll-contain|overlay-scroll/);
    assert.match(panel, /className="size-11!"/);
  });

  test("announcement and mega-menu follow the accessibility repairs", () => {
    const announcement = source("../components/storefront/header/AnnouncementBar.tsx");
    const megaMenu = source("../components/storefront/header/MegaMenu.tsx");
    const css = source("../app/globals.css");

    assert.doesNotMatch(announcement, /FALLBACK_ITEMS/);
    assert.match(announcement, /t\.raw\("items"\)/);
    assert.match(css, /\.announcement-viewport\s*\{[^}]*height:\s*auto/);
    assert.match(css, /\.announcement-track\s*\{[^}]*animation:\s*none/);
    assert.match(megaMenu, /motion-reduce:transition-none/);
    assert.match(megaMenu, /tabular-nums/);
    assert.match(megaMenu, /<h2/);
    assert.doesNotMatch(megaMenu, /<h3/);
  });

  test("search autocomplete exposes combobox ARIA with unique ids", () => {
    const autocomplete = source("../components/storefront/header/SearchAutocomplete.tsx");

    assert.match(autocomplete, /export type SearchAutocompleteLabels/);
    assert.match(autocomplete, /useId\(\)/);
    assert.match(autocomplete, /role="combobox"/);
    assert.match(autocomplete, /aria-autocomplete="list"/);
    assert.match(autocomplete, /aria-haspopup="listbox"/);
    assert.match(autocomplete, /aria-controls=\{listId\}/);
    assert.match(autocomplete, /aria-activedescendant/);
  });

  test("prototype switcher is compact on small screens", () => {
    const prototype = source("../components/prototype/PrototypeAccessSwitcher.tsx");

    assert.match(prototype, /size="sm"/);
    assert.match(prototype, /max-h-\[min\(70dvh,36rem\)\]/);
    assert.match(prototype, /className="size-11!"/);
    assert.match(prototype, /truncate/);
    assert.match(prototype, /t\("badge"\)\}:\s*\$?\{?/);
  });

  test("footer is compact and localized", () => {
    const footer = source("../components/storefront/StorefrontFooter.tsx");

    assert.match(footer, /async function getFooterYear\(\): Promise<number>/);
    assert.match(footer, /new Date\(\)\.getFullYear\(\)/);
    assert.match(footer, /"use cache"/);
    assert.match(footer, /cacheLife\("days"\)/);
    assert.match(footer, /const year = await getFooterYear\(\)/);
    assert.doesNotMatch(footer, /const year = 2026/);
    assert.match(footer, /translate="no"/);
    assert.match(footer, /grid-cols-2/);
  });

  test("catalog copy is shopper-facing and preserves locale parity", () => {
    const en = messages("en");
    const bn = messages("bn");

    assert.equal(en.Navigation.shell.openPalette, "Open quick links");
    assert.equal(bn.Navigation.shell.openPalette, "দ্রুত লিংক খুলুন");
    assert.equal(en.Navigation.palette.trigger, "Quick links");
    assert.equal(bn.Navigation.palette.trigger, "দ্রুত লিংক");
    assert.equal(en.Navigation.palette.title, "Find on CareU");
    assert.equal(bn.Navigation.palette.title, "CareU-তে খুঁজুন");
    assert.equal(en.Header.searchPlaceholder.endsWith("…"), true);
    assert.equal(bn.Header.searchPlaceholder.endsWith("…"), true);
    assert.match(en.Header.seeAllResults, /“\{query\}”/);
    assert.match(bn.Header.seeAllResults, /“\{query\}”/);
    assert.ok(en.Header.sellerWorkspace);
    assert.ok(bn.Header.sellerWorkspace);
    assert.ok(en.Header.adminConsole);
    assert.ok(bn.Header.adminConsole);
    assert.ok(en.Header.mobileSearchOpen);
    assert.ok(bn.Header.mobileSearchOpen);
    assert.ok(en.Header.mobileSearchClose);
    assert.ok(bn.Header.mobileSearchClose);
    assert.ok(en.Header.mobileSearchTitle);
    assert.ok(bn.Header.mobileSearchTitle);
  });

  test("cleanup records the approved dead-file decisions", () => {
    assert.equal(
      existsSync(new URL("../components/storefront/header/TrackOrderLink.tsx", import.meta.url)),
      false,
      "TrackOrderLink.tsx should be removed",
    );
    assert.doesNotMatch(
      source("../docs/superpowers/plans/2026-11-29-header-footer-shop-redesign-plan.md"),
      /TrackOrderLink\.tsx/,
    );
    assert.match(
      source("../docs/superpowers/plans/2026-11-29-header-footer-shop-redesign-plan.md"),
      /HeaderNavLinks\.tsx/,
    );
    assert.match(
      source("../docs/specs/0021-global-navigation-shell-refinement/index.md"),
      /Amended by 0022/,
    );

    const preserved = [
      "page-2026-11-30T11-45-12-478Z.png",
      "careu-verify-0020-home-dark.png",
      "admin-overview-platform-admin-verified.png",
      "console-2026-11-28T09-21-30-452Z.log",
    ];
    for (const name of preserved) {
      assert.ok(
        existsSync(new URL(`../.playwright-mcp/${name}`, import.meta.url)),
        `preserved artifact missing: ${name}`,
      );
    }
  });
});
