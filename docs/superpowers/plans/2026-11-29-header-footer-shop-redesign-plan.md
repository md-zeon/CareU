# Header, Footer, and Shop Page Refresh Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refresh the storefront header and footer, add missing real navigation links, and add a dedicated `/shop` browse page while keeping `/search` working.

**Architecture:** Extend the existing server-rendered storefront header/footer and the mock browse system (`BrowseView` + `lib/mock/browse`). Add a `shop` browse surface that returns all active mock product cards with existing filter/sort/pagination behavior, then wire header/footer links to existing routes and the new `/shop` page. Keep all user-facing text in `next-intl` `en`/`bn` catalogs.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript strict, Tailwind v4, shadcn/Base UI, next-intl, Node 24 built-in test runner.

**Spec:** `docs/superpowers/specs/2026-11-29-header-footer-shop-redesign-design.md`

## Global Constraints

- All user-facing strings go through `next-intl`; add/update both `lib/i18n/messages/en.json` and `lib/i18n/messages/bn.json`.
- Keep locale-prefixed routes (`localePrefix: 'always'`); use `withLocale(locale, href)` or equivalent existing pattern.
- No new dependencies.
- Public storefront pages remain server-rendered/cached appropriately; do not add unnecessary client JS.
- Do not invent fake business info (no fake social handles, phone, address, newsletter backend).
- Keep `/search?q=...` functional for query search/autocomplete; add `/shop` as dedicated browse destination.
- Money remains integer BDT in data; use existing formatting helpers where needed.
- Before considering work complete: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`.

## Review Focus

- **Shop with no query shows products, not “empty query”:** `/shop` must render browse results/filters, never the search empty-query state.
- **Search still works:** `/search?q=...` and header autocomplete must still resolve results; `/search` with no query should keep its existing empty-query behavior.
- **Locale parity:** every new i18n key exists in both `en.json` and `bn.json`; missing bn keys should not leak raw key names in UI.
- **Mobile drawer/header parity:** links added to desktop header/footer are reachable on mobile (drawer/footer) with accessible labels.
- **Nonexistent destinations:** footer/header must not point to routes that do not exist in `app/[locale]`; only approved existing routes plus new `/shop`.

---

## File Structure

| File | Responsibility |
|---|---|
| `lib/mock/browse/types.ts` | Add `shop` to browse surface/context unions. |
| `lib/mock/browse/index.ts` | Add shop sort/facet normalization and `getShopBrowseResult`. |
| `tests/browse-prototype.test.ts` | Regression tests for shop browse result behavior. |
| `components/storefront/browse/BrowseView.tsx` | Render `shop` mode title/breadcrumb/empty states. |
| `app/[locale]/(storefront)/shop/page.tsx` | New shop browse route. |
| `lib/i18n/messages/en.json` | English strings for header/footer/shop browse additions. |
| `lib/i18n/messages/bn.json` | Bangla parity strings. |
| `components/storefront/header/StorefrontHeader.tsx` | Header composition; pass any needed data. |
| `components/storefront/header/HeaderBar.tsx` | Desktop utility links/layout refresh. |
| `components/storefront/header/CategoryNav.tsx` | Optional Shop entry styling/active treatment; keep mega menu behavior. |
| `components/storefront/header/MobileNavContent.tsx` | Mobile drawer sections/links refresh. |
| `components/storefront/header/*` small components | Visual/accessible refinements as needed. |
| `components/storefront/StorefrontFooter.tsx` | Redesigned footer sections and missing links. |

---

### Task 1: Add shop browse surface

**Files:**
- Modify: `lib/mock/browse/types.ts`
- Modify: `lib/mock/browse/index.ts`
- Test: `tests/browse-prototype.test.ts`

**Interfaces:**
- Consumes: existing `resolveAllProductCards`, `parseBrowseQueryState`, `composeResult`, `resolveScenario`, `scenarioError`, `withScenario`.
- Produces: `BrowseSurface` includes `"shop"`; `BrowseContextKind` includes `"shop"`; `getShopBrowseResult(searchParams, options?)` returns `ScenarioResult<BrowsePageResult | null>`.

- [ ] **Step 1: Write the failing test**

Create `tests/browse-prototype.test.ts`:

```ts
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { getShopBrowseResult } from "../lib/mock/browse/index.ts";

describe("shop browse prototype", () => {
  test("returns all browseable products without requiring a query", () => {
    const result = getShopBrowseResult(new URLSearchParams());
    assert.equal(result.scenario, "default");
    assert.ok(result.data);
    assert.ok(result.data.items.length > 0);
    assert.equal(result.data.surface, "shop");
    assert.equal(result.data.appliedFilters.sort, "featured");
  });

  test("supports category filter and pagination state", () => {
    const result = getShopBrowseResult(new URLSearchParams("category=cat-mobile&page=1"));
    assert.ok(result.data);
    assert.ok(result.data.items.every((item) => item.categoryId === "cat-mobile"));
  });

  test("empty scenario returns empty shop result, not null", () => {
    const result = getShopBrowseResult(new URLSearchParams(), { scenario: "empty" });
    assert.equal(result.scenario, "empty");
    assert.ok(result.data);
    assert.equal(result.data.items.length, 0);
    assert.equal(result.data.totalCount, 0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test "./tests/browse-prototype.test.ts"`  
Expected: FAIL because `getShopBrowseResult` is missing/not exported.

- [ ] **Step 3: Implement minimal shop surface**

In `lib/mock/browse/types.ts`, extend unions:

```ts
export type BrowseSurface = "category" | "collection" | "brand" | "search" | "shop";
export type BrowseContextKind = "category" | "collection" | "brand" | "search" | "shop";
```

In `lib/mock/browse/index.ts`:
- `normalizeSort`: treat `shop` like non-search surfaces (default `featured`, no `relevance` default).
- `getSortOptions`: exclude `relevance` for `shop` (same as category/collection/brand).
- `buildFacets`: include category facet when `surface === "search" || surface === "brand" || surface === "shop"`.
- Add:

```ts
export function getShopBrowseResult(
  searchParams: { [key: string]: string | string[] | undefined } | URLSearchParams,
  options?: ScenarioOptions,
): ScenarioResult<BrowsePageResult | null> {
  const scenario = resolveScenario(options);
  if (scenario === "loading") return { scenario, data: null };
  if (scenario === "error") return { scenario, data: null, message: scenarioError(l("Could not load shop.", "দোকান লোড করা যায়নি।").en, l("Could not load shop.", "দোকান লোড করা যায়নি।").bn) };
  const state = parseBrowseQueryState(searchParams, "shop");
  const base = resolveAllProductCards();
  const result = composeResult("shop", base, state, {
    breadcrumbs: [homeCrumb(), { label: l("Shop", "দোকান"), href: "/shop" }],
    title: l("Shop", "দোকান"),
    description: l("Browse all products available in the CareU prototype marketplace.", "কেয়ারইউ প্রোটোটাইপ মার্কেটপ্লেসের সব পণ্য ব্রাউজ করুন।"),
  });
  if (scenario === "empty") return { scenario, data: { ...result, items: [], totalCount: 0, page: 1, pageCount: 1 } };
  return { scenario, data: result };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test "./tests/browse-prototype.test.ts"`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add tests/browse-prototype.test.ts lib/mock/browse/types.ts lib/mock/browse/index.ts
git commit -m "feat: add shop browse mock surface"
```

### Task 2: Add shop page and BrowseView shop mode

**Files:**
- Modify: `components/storefront/browse/BrowseView.tsx`
- Create: `app/[locale]/(storefront)/shop/page.tsx`
- Modify: `lib/i18n/messages/en.json`
- Modify: `lib/i18n/messages/bn.json`

**Interfaces:**
- Consumes: `getShopBrowseResult` from `lib/mock/browse`.
- Produces: `/[locale]/shop` route; `BrowseView` accepts `mode: "category" | "collection" | "brand" | "search" | "shop"`.

- [ ] **Step 1: Write the failing test/check**

Add a route/render smoke check via typecheck/build expectation by creating the page after updating BrowseView types. (No existing UI test harness; use targeted commands in Step 2/4.)

- [ ] **Step 2: Run targeted check to establish baseline**

Run: `npm run typecheck`  
Expected: PASS before changes (baseline).

- [ ] **Step 3: Implement shop mode and route**

In `BrowseView.tsx`:
- Extend mode union to include `"shop"`.
- Treat shop like non-search for no-results copy: `mode === "search" ? noResultsTitle : noMatchesTitle` remains correct.
- Ensure empty_query branch is not used by shop page. Optionally make empty_query branch generic for safety; shop route should not return it.

Create `app/[locale]/(storefront)/shop/page.tsx` following category/search pattern:

```ts
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import type { Locale } from "@/lib/i18n/routing";
import type { MockScenario } from "@/lib/mock";
import { getShopBrowseResult } from "@/lib/mock/browse";
import { BrowseView } from "@/components/storefront/browse/BrowseView";

export const instant = false;

export const metadata: Metadata = {
  robots: { index: false, follow: true },
};
```

Page component:
- parse `searchParams` with same scenario/query parsing pattern as search/category.
- call `getShopBrowseResult(query, scenario ? { scenario } : undefined)`.
- on error: `BrowseView mode="shop" result kind="error"`.
- on missing data: render empty state via `kind="no_results"` with empty BrowsePageResult? Prefer returning a safe empty BrowsePageResult from mock; if null, render `ErrorState`/`not_found` equivalent. Use the simplest safe path consistent with BrowseView.
- normal: `kind={data.items.length === 0 ? "no_results" : "ok"}`.

Add i18n keys in `Browse` namespace (en/bn):
- `shopTitle`: "Shop" / "দোকান"
- `shopDescription`: "Browse all products available in this prototype marketplace." / "এই প্রোটোটাইপ মার্কেটপ্লেসের সব পণ্য ব্রাউজ করুন।"
- `shopBreadcrumb`: "Shop" / "দোকান" (or reuse existing `shop` key where appropriate)

Add `Pages.shop` key: "Shop" / "দোকান" if needed by metadata/title utilities.

- [ ] **Step 4: Run verification**

Run: `npm run typecheck`  
Expected: PASS.

Run: `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test "./tests/browse-prototype.test.ts"`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add app/[locale]/(storefront)/shop/page.tsx components/storefront/browse/BrowseView.tsx lib/i18n/messages/en.json lib/i18n/messages/bn.json
git commit -m "feat: add shop browse page"
```

### Task 3: Refresh header and add missing links

**Files:**
- Modify: `components/storefront/header/HeaderBar.tsx`
- Modify: `components/storefront/header/MobileNavContent.tsx`
- Modify: `components/storefront/header/CategoryNav.tsx` (only if needed for Shop link/active styling)
- Modify: `components/storefront/header/StorefrontHeader.tsx` (only if needed)
- Modify: `components/storefront/header/HeaderNavLinks.tsx` (registry-driven public links superseded the standalone order-tracking link)
- Modify: `lib/i18n/messages/en.json`
- Modify: `lib/i18n/messages/bn.json`

**Interfaces:**
- Consumes: existing `Locale`, `MenuCategory`, translations (`Header`), `withLocale`/route patterns.
- Produces: desktop/mobile header includes Shop (`/shop`), Help (`/support`), Sell on CareU (`/seller`) in addition to existing actions.

- [ ] **Step 1: Add/confirm i18n keys**

Add to `Header` in both locales:
- `shop`: "Shop" / "দোকান"
- `help`: "Help" / "সাহায্য"
- `sellOnCareu`: "Sell on CareU" / "CareU-তে বিক্রি করুন"
- optional `browse`: "Browse" / "ব্রাউজ" if used for mobile section heading

- [ ] **Step 2: Implement desktop header refresh**

In `HeaderBar.tsx`:
- Keep logo/search/actions structure.
- Add desktop utility links before/near Track Order: Shop (`/{locale}/shop`), Help (`/{locale}/support`), Sell on CareU (`/{locale}/seller`) as subtle text/icon links.
- Ensure responsive behavior: hide some labels on smaller desktop widths if needed; icons/labels remain accessible.
- Preserve Suspense around `AccountArea`.

- [ ] **Step 3: Implement mobile drawer refresh**

In `MobileNavContent.tsx`:
- Add clear sections: primary shortcuts (Shop, Help, Track order, Wishlist, Cart, Sell on CareU) and account area.
- Use existing icon/link style patterns; keep locale switcher.
- Keep category accordion.

- [ ] **Step 4: Run verification**

Run: `npm run lint`  
Expected: PASS.

Run: `npm run typecheck`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add components/storefront/header lib/i18n/messages/en.json lib/i18n/messages/bn.json
git commit -m "feat: refresh storefront header navigation"
```

### Task 4: Redesign footer and add missing links

**Files:**
- Modify: `components/storefront/StorefrontFooter.tsx`
- Modify: `lib/i18n/messages/en.json`
- Modify: `lib/i18n/messages/bn.json`

**Interfaces:**
- Consumes: `getTranslations("Support")` or split namespaces as needed; `withLocale`; `Locale`.
- Produces: footer with brand, Shop, Help & Account, Sell with CareU, Policies/Legal, and trust cues.

- [ ] **Step 1: Add footer i18n keys**

In `Support` (or a dedicated footer namespace if cleaner; prefer reusing existing `Support` keys already used by footer) add both locales:
- `footerShopTitle`: "Shop" / "দোকান"
- `footerAccountTitle`: "Help & account" / "সাহায্য ও অ্যাকাউন্ট"
- `footerSellTitle`: "Sell with CareU" / "CareU-তে বিক্রি করুন"
- `footerAllProducts`: "All products" / "সব পণ্য"
- `footerSellLanding`: "Seller overview" / "বিক্রেতা পরিচিতি"
- `footerSellApply`: "Apply to sell" / "বিক্রি শুরু করতে আবেদন করুন"
- `footerTrustDelivery`: "Nationwide delivery" / "সারাদেশে ডেলিভারি"
- `footerTrustCod`: "Cash on delivery available" / "ক্যাশ অন ডেলিভারি সুবিধা"
- `footerTrustSupport`: "Help when you need it" / "প্রয়োজনের সময় সাহায্য"
- Reuse existing policy/help keys.

- [ ] **Step 2: Implement footer layout**

In `StorefrontFooter.tsx`:
- Responsive grid with brand column + link columns.
- Brand column: CareU name, translated short description, trust cue list/icons.
- Shop column: `/shop`, optionally 3-4 top category links from `getMenu()` or static existing category routes; keep it simple and server-rendered.
- Help & Account: `/account`, `/order/track`, `/support`, `/support/contact`, `/support/cases`.
- Sell with CareU: `/seller`, `/seller/apply`.
- Policies/Legal: existing policy links.
- Bottom bar: copyright/current year? use simple `© {year} CareU` localized or plain text; avoid dynamic locale formatting complexity. Keep prototype note if useful but less prominent.

- [ ] **Step 3: Accessibility and link validation**

- Each nav section has `aria-label`/heading.
- All links use `withLocale`.
- No fake external social/newsletter links.

- [ ] **Step 4: Run verification**

Run: `npm run lint`  
Expected: PASS.

Run: `npm run typecheck`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add components/storefront/StorefrontFooter.tsx lib/i18n/messages/en.json lib/i18n/messages/bn.json
git commit -m "feat: redesign storefront footer navigation"
```

### Task 5: Final parity, polish, and verification

**Files:**
- Modify as needed: any files touched above
- Test: `tests/browse-prototype.test.ts` (and full suite)

**Interfaces:**
- Produces: passing lint/typecheck/test/build; en/bn parity for new keys.

- [ ] **Step 1: Check i18n key parity for touched namespaces**

Run a quick node script/check (ad hoc) comparing added keys in `Header`, `Support`, `Browse`, `Pages` between en/bn. Fix any missing keys.

- [ ] **Step 2: Run full verification**

Run: `npm run lint`  
Expected: PASS.

Run: `npm run typecheck`  
Expected: PASS.

Run: `npm run test`  
Expected: PASS (known skipped T3-T7 stubs may remain; no new failures).

Run: `npm run build`  
Expected: PASS.

- [ ] **Step 3: Manual sanity checklist**

- Desktop header: Shop/Help/Sell/Track/Account/Wishlist/Cart/Locale/Search visible and usable.
- Mobile drawer: same destinations reachable.
- Footer: all sections/links present and locale-prefixed.
- `/en/shop` and `/bn/shop`: products render, filters/sort/pagination work, no empty-query state.
- `/en/search?q=shirt` still works; `/en/search` still shows empty-query state.
- No console/type errors in touched components.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore: verify header footer shop redesign"
```

## Self-Review Notes

- **Spec coverage:** header refresh, footer refresh, missing links, `/shop` dedicated browse page, `/search` retained, i18n en/bn, no new deps, no fake contact/social/newsletter - all covered by Tasks 1-5.
- **Type consistency:** `BrowseSurface`/`BrowseContextKind` extended in Task 1 before BrowseView/page use in Task 2; `getShopBrowseResult` signature defined in Task 1.
- **Known gap/risk:** search submit currently goes to `/search`; spec allows keeping it. Do not change autocomplete behavior except preserving it.
- **Placeholder tests:** none added to acceptance gates; only a focused prototype test file added.
