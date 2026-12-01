import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

import type { SearchSuggestion } from "../../lib/mock/browse/types.ts";
import {
  buildPaletteResults,
  buildPaletteSearchHref,
  PALETTE_GROUP_LIMIT,
  type PalettePersona,
  type PaletteSearchSource,
} from "../../lib/navigation/palette.ts";
import { navigationRegistry } from "../../lib/navigation/registry.ts";
import type { NavigationConfig } from "../../lib/navigation/types.ts";
import type { PrototypeJourneyShortcut } from "../../lib/prototype/types.ts";

const guest: PalettePersona = { id: "guest", journeyScope: "guest" };
const customer: PalettePersona = {
  id: "customer",
  mockPersonaId: "persona-customer",
  journeyScope: "customer",
};
const seller: PalettePersona = {
  id: "seller-owner",
  mockPersonaId: "persona-seller-owner",
  journeyScope: "seller",
};
const platform: PalettePersona = {
  id: "platform-admin",
  mockPersonaId: "persona-platform-admin",
  platformRole: "platform_admin",
  journeyScope: "platform",
};

function label(en: string, bn: string) {
  return { en, bn };
}

function suggestion(
  id: string,
  en: string,
  href = `/product/${id}`,
): SearchSuggestion {
  return {
    kind: "product",
    id,
    label: label(en, en),
    href,
  };
}

function shortcut(
  id: string,
  en: string,
  href: string,
  area: PrototypeJourneyShortcut["area"],
  requiresSignIn: boolean,
): PrototypeJourneyShortcut {
  return {
    id,
    label: label(en, en),
    href,
    area,
    requiresSignIn,
    status: "available",
  };
}

describe("navigation palette", () => {
  test("uses a one character threshold from the same catalogue source", () => {
    let observedMinimum: number | undefined;
    const search: PaletteSearchSource = (query, limit, minimumLength) => {
      observedMinimum = minimumLength;
      assert.equal(query, "p");
      assert.equal(limit, PALETTE_GROUP_LIMIT);
      return [suggestion("phone", "Phone")];
    };

    const result = buildPaletteResults({
      query: " p ",
      locale: "en",
      persona: guest,
      registry: navigationRegistry,
      search,
    });

    assert.equal(observedMinimum, 1);
    assert.deepEqual(
      result.items.map((item) => item.labelDescriptor),
      [{ kind: "literal", en: "Phone", bn: "Phone" }],
    );
  });

  test("ranks exact, prefix, then substring matches and caps each group", () => {
    const search: PaletteSearchSource = () => [
      suggestion("bag", "Travel bag"),
      suggestion("smartphone", "Smartphone"),
      suggestion("case", "Phone case"),
      suggestion("phone", "Phone"),
    ];

    const result = buildPaletteResults({
      query: "phone",
      locale: "en",
      persona: guest,
      registry: navigationRegistry,
      search,
    });

    assert.deepEqual(
      result.items.map((item) => item.id),
      [
        "catalogue-product-phone",
        "catalogue-product-case",
        "catalogue-product-smartphone",
      ],
    );

    const capped = buildPaletteResults({
      query: "phone",
      locale: "en",
      persona: guest,
      registry: navigationRegistry,
      search: () =>
        Array.from({ length: PALETTE_GROUP_LIMIT + 4 }, (_, index) =>
          suggestion(`phone-${index}`, "Phone"),
        ),
    });
    assert.equal(capped.items.length, PALETTE_GROUP_LIMIT);
    assert.equal(capped.groups[0]?.items.length, PALETTE_GROUP_LIMIT);
  });

  test("shows persona shortcuts for an empty query without calling search", () => {
    const config: NavigationConfig = {
      "storefront-cart": {
        label: { kind: "literal", en: "Cart", bn: "কার্ট" },
      },
    };
    const result = buildPaletteResults({
      query: "",
      locale: "en",
      persona: customer,
      config,
      registry: navigationRegistry,
      shortcuts: [shortcut("cart", "Cart", "/cart", "customer", true)],
      search: () => {
        throw new Error("search must not run for an empty query");
      },
    });

    assert.equal(result.failed, false);
    assert.equal(result.items.length, 1);
    assert.equal(result.items[0]?.href, "/cart");
    assert.notEqual(result.items[0]?.routeId, null);
    assert.equal(result.groups[0]?.id, "paletteJourneys");
  });

  test("journey shortcuts are gated again by persona and registry scope", () => {
    const config: NavigationConfig = {
      "seller-dashboard": {
        label: { kind: "literal", en: "Dashboard", bn: "ড্যাশবোর্ড" },
      },
      "admin-content": {
        label: { kind: "literal", en: "Content and insights", bn: "কনটেন্ট ও ইনসাইট" },
      },
    };
    const shortcuts = [
      shortcut("seller", "Dashboard", "/seller/dashboard", "seller", true),
      shortcut("admin", "Content and insights", "/admin/content", "platform", true),
    ];

    const sellerResult = buildPaletteResults({
      query: "dashboard",
      locale: "en",
      persona: seller,
      config,
      registry: navigationRegistry,
      shortcuts,
      search: () => [],
    });
    assert.deepEqual(
      sellerResult.items.map((item) => item.routeId),
      ["seller-dashboard"],
    );

    const guestResult = buildPaletteResults({
      query: "dashboard",
      locale: "en",
      persona: guest,
      config,
      registry: navigationRegistry,
      shortcuts,
      search: () => [],
    });
    assert.equal(guestResult.items.length, 0);

    const adminResult = buildPaletteResults({
      query: "content",
      locale: "en",
      persona: platform,
      config,
      registry: navigationRegistry,
      shortcuts,
      search: () => [],
    });
    assert.deepEqual(
      adminResult.items.map((item) => item.routeId),
      ["admin-content"],
    );
  });

  test("captures source failure and retry reruns the same local search", () => {
    let calls = 0;
    const search: PaletteSearchSource = () => {
      calls += 1;
      if (calls === 1) throw new Error("mock source unavailable");
      return [suggestion("phone", "Phone")];
    };
    const input = {
      query: "phone",
      locale: "en" as const,
      persona: guest,
      registry: navigationRegistry,
      search,
    };

    const failed = buildPaletteResults(input);
    assert.equal(failed.failed, true);
    assert.equal(failed.total, 0);

    const retried = buildPaletteResults(input);
    assert.equal(retried.failed, false);
    assert.equal(calls, 2);
    assert.equal(retried.items[0]?.id, "catalogue-product-phone");
  });

  test("builds the localized full search link", () => {
    assert.equal(
      buildPaletteSearchHref("bn", "  phone case & more  "),
      "/bn/search?q=phone%20case%20%26%20more",
    );
  });

  test("wires generated Dialog, lazy loading, focus, keyboard and ARIA contracts", () => {
    const wrapper = readFileSync(
      new URL("../../components/navigation/CommandPalette.tsx", import.meta.url),
      "utf8",
    );
    const panel = readFileSync(
      new URL("../../components/navigation/CommandPalettePanel.tsx", import.meta.url),
      "utf8",
    );
    const generated = readFileSync(
      new URL("../../components/ui/dialog.tsx", import.meta.url),
      "utf8",
    );
    const manifest = JSON.parse(
      readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
    ) as { dependencies: Record<string, string> };

    assert.match(wrapper, /dynamic\(\(\) => import\("\.\/CommandPalettePanel"\)/);
    assert.match(wrapper, /ssr: false/);
    assert.match(wrapper, /DialogTrigger/);
    assert.match(wrapper, /triggerId=\{triggerId\}/);
    assert.match(wrapper, /aria-keyshortcuts="Meta\+K Control\+K"/);
    assert.match(wrapper, /event\.key\.toLowerCase\(\) === "k"/);
    assert.match(wrapper, /event\.metaKey \|\| event\.ctrlKey/);
    assert.match(wrapper, /setQueuedQuery/);
    assert.match(wrapper, /previouslyFocusedRef/);
    assert.match(wrapper, /finalFocusRef=\{previouslyFocusedRef\}/);
    assert.match(generated, /@base-ui\/react\/dialog/);
    assert.match(generated, /DialogPrimitive\.Root/);
    assert.equal("cmdk" in manifest.dependencies, false);

    for (const fragment of [
      'role="combobox"',
      'aria-autocomplete="list"',
      'aria-controls="command-palette-results"',
      "aria-activedescendant={activeItem",
      "finalFocus={finalFocusRef}",
      'aria-haspopup="listbox"',
      'role="listbox"',
      'role="option"',
      'aria-live="polite"',
      "initialFocus={(openType) =>",
      "showCloseButton={false}",
      'role="alert"',
      'event.key === "ArrowDown"',
      'event.key === "ArrowUp"',
      'event.key === "Enter"',
      "buildPaletteSearchHref(locale, query)",
    ]) {
      assert.ok(panel.includes(fragment), `missing palette contract: ${fragment}`);
    }
  });

  test("keeps palette copy bilingual and shopper-facing", () => {
    const en = JSON.parse(
      readFileSync(new URL("../../lib/i18n/messages/en.json", import.meta.url), "utf8"),
    ) as { Navigation: { shell: Record<string, string>; palette: Record<string, string> } };
    const bn = JSON.parse(
      readFileSync(new URL("../../lib/i18n/messages/bn.json", import.meta.url), "utf8"),
    ) as { Navigation: { shell: Record<string, string>; palette: Record<string, string> } };

    assert.deepEqual(
      Object.keys(en.Navigation.palette).sort(),
      Object.keys(bn.Navigation.palette).sort(),
    );
    for (const key of ["trigger", "title", "loading", "close", "resultCount", "shortcutHint"]) {
      assert.ok(en.Navigation.palette[key]);
      assert.ok(bn.Navigation.palette[key]);
    }

    assert.equal(en.Navigation.shell.openPalette, "Open quick links");
    assert.equal(bn.Navigation.shell.openPalette, "দ্রুত লিংক খুলুন");
    assert.equal(en.Navigation.palette.trigger, "Quick links");
    assert.equal(bn.Navigation.palette.trigger, "দ্রুত লিংক");
    assert.equal(en.Navigation.palette.title, "Find on CareU");
    assert.equal(bn.Navigation.palette.title, "CareU-তে খুঁজুন");
    assert.equal(en.Navigation.palette.placeholder, "Search products or pages");
    assert.equal(bn.Navigation.palette.placeholder, "পণ্য বা পেজ খুঁজুন");
  });

  test("never exposes developer palette language in either catalog", () => {
    const en = readFileSync(new URL("../../lib/i18n/messages/en.json", import.meta.url), "utf8");
    const bn = readFileSync(new URL("../../lib/i18n/messages/bn.json", import.meta.url), "utf8");

    for (const banned of [
      "Command palette",
      "Search and jump",
      "কমান্ড প্যালেট",
      "সার্চ ও যাত্রা",
    ]) {
      assert.equal(en.includes(banned), false, `banned EN copy: ${banned}`);
      assert.equal(bn.includes(banned), false, `banned BN copy: ${banned}`);
    }
  });
});
