# Focused storefront shell redesign — implementation plan

**Date**: 2026-11-30  
**Spec**: `docs/specs/0022-storefront-shell-focus/index.md` (approved)  
**Amends**: `docs/specs/0021-global-navigation-shell-refinement` AC-7  
**Execution style**: TDD in small vertical slices; source-contract tests first, then UI code, then browser verification.

## Goal

Fix the storefront shell defects named in spec 0022 without changing the commerce core. The header must follow the prototype persona, expose one desktop search input, open the keyboard palette without a second search-looking button, and feel like a compact app bar on phones. The mobile drawer becomes a categories-first bottom sheet, the mobile search becomes a full-screen sheet, the prototype switcher becomes compact, and the footer becomes a tighter mobile grid. Approved dead artifacts are removed.

## Non-negotiables

- Do not change backend, Prisma schema, migrations, Better Auth configuration, payments, stock, orders, refunds, commissions, support writes, notifications, mock data sources, registry destinations, resolver rules, or persona gates.
- Do not hand edit generated components under `components/ui/` (`dialog.tsx`, `drawer.tsx`, `accordion.tsx`, etc.). Pass props through feature wrappers only.
- Keep all public header/footer links registry-driven and crawlable. `lib/navigation/registry.ts` remains the only source of shell destinations.
- Keep every user-facing string in `lib/i18n/messages/en.json` and `bn.json` with parity. No hardcoded shopper copy in components.
- Keep server/first-client render deterministic: default guest persona; prototype session values appear only after boundary-local `usePrototypeMounted()`.
- Use spec 0020 tokens and existing `lucide-react` icons. No new dependencies, no raw design values outside the recorded token system.
- Do not commit. The workspace contains pre-existing uncommitted user work; leave changes in place until the user explicitly asks for a commit.

## Established interfaces

Implement these exact contracts. They are referenced by the source-contract tests.

```ts
// lib/navigation/account.ts
import type { PrototypeJourneyScope } from "../prototype/types.ts";
import type { NavigationRegistryEntry } from "./types.ts";

export function accountDestinationForJourneyScope(
  scope: PrototypeJourneyScope,
): NavigationRegistryEntry | null;
// guest -> null
// customer -> registry entry "storefront-account"
// seller -> registry entry "storefront-sell"
// platform -> registry entry "admin-overview"
```

```ts
// components/storefront/header/AccountArea.tsx
export type AccountAreaLabels = {
  signIn: string;
  register: string;
  account: string;
  sellerWorkspace: string;
  adminConsole: string;
};

export type AccountAreaProps = { locale: Locale; labels: AccountAreaLabels };
export default function AccountArea(props: AccountAreaProps): JSX.Element;

// components/storefront/header/AccountAreaClient.tsx
export type AccountAreaClientProps = AccountAreaProps;
export default function AccountAreaClient(props: AccountAreaClientProps): JSX.Element;
```

```ts
// components/storefront/header/SearchAutocomplete.tsx
export type SearchAutocompleteLabels = {
  placeholder: string;
  label: string;
  suggestions: string;
  seeAllResults: string;
  noSuggestions: string;
  typeToSearch: string;
};

export type SearchAutocompleteProps = {
  locale: Locale;
  labels: SearchAutocompleteLabels;
  idPrefix?: string;
};

export function SearchAutocomplete(props: SearchAutocompleteProps): JSX.Element;
```

```ts
// components/storefront/header/MobileSearch.tsx
export type MobileSearchLabels = SearchAutocompleteLabels & {
  open: string;
  close: string;
  title: string;
};

export type MobileSearchProps = { locale: Locale; labels: MobileSearchLabels };
export default function MobileSearch(props: MobileSearchProps): JSX.Element;

// components/storefront/header/MobileSearchSheet.tsx
export type MobileSearchSheetProps = MobileSearchProps & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  finalFocusRef: RefObject<HTMLElement | null>;
};
export default function MobileSearchSheet(props: MobileSearchSheetProps): JSX.Element;
```

```ts
// components/storefront/header/MobileCategoryAccordion.tsx
export type MobileCategoryAccordionProps = { locale: Locale };
export default function MobileCategoryAccordion(
  props: MobileCategoryAccordionProps,
): JSX.Element;
```

```ts
// components/navigation/CommandPalette.tsx
export type CommandPaletteProps = {
  triggerClassName?: string;
  showTrigger?: boolean; // default true; storefront passes false
};

// components/navigation/CommandPalettePanel.tsx
export type CommandPalettePanelProps = {
  queuedQuery: string;
  onReady: () => void;
  onQueryConsumed: () => void;
  onClose: () => void;
  finalFocusRef: RefObject<HTMLElement | null>;
};
```

## Test strategy

Create `tests/storefront-shell-focus.test.ts` using `node:test`, `node:assert/strict`, `node:fs`, and direct imports of dependency-free helpers where useful. Follow the existing pattern in `tests/navigation/palette.test.ts` and `tests/navigation/hydration-boundary.test.ts`.

These are source/JSON-contract tests. They prove the intended wiring and copy, not rendered layout. Browser verification in Task 11 is mandatory for visual and interaction acceptance.

Focused commands:

```bash
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/storefront-shell-focus.test.ts
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/navigation/palette.test.ts
```

Full gates are run only in Task 11:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

Expected baseline: 356 tests, 347 pass, 9 skipped (T3–T7), 0 fail. A passing run with those nine skips does not claim T3–T7.

---

## Task 1 — Add shell contract tests and shopper-facing copy

**Purpose**: Lock the copy and structural contracts before implementation.

### Steps

1. Add `tests/storefront-shell-focus.test.ts` with helper `source(relativePath)` and these failing test groups:
   - account persona/hydration,
   - desktop search entry,
   - mobile search sheet,
   - categories-first navigation,
   - palette repair,
   - announcement/mega-menu/search a11y repairs,
   - prototype/footer repairs,
   - cleanup.
2. Update `tests/navigation/palette.test.ts`:
   - add `finalFocusRef` to the expected `CommandPalettePanelProps` fragments,
   - replace the old `Search and jump`/`Command palette` assertions with the new copy assertions,
   - add a banned-string check over `JSON.stringify(en)` and `JSON.stringify(bn)`.
3. Update message catalogs first so copy tests can pass:
   - `Navigation.shell.openPalette`: `Open quick links` / `দ্রুত লিংক খুলুন`
   - `Navigation.palette.trigger`: `Quick links` / `দ্রুত লিংক`
   - `Navigation.palette.title`: `Find on CareU` / `CareU-তে খুঁজুন`
   - `Navigation.palette.close`: `Close quick links` / `দ্রুত লিংক বন্ধ করুন`
   - `Navigation.palette.loading`: `Finding products and pages` / `পণ্য ও পেজ খুঁজছি`
   - `Navigation.palette.placeholder`: `Search products or pages` / `পণ্য বা পেজ খুঁজুন`
   - `Navigation.palette.shortcutHint`: `Type to find products, pages or quick links.` / `পণ্য, পেজ বা দ্রুত লিংক খুঁজতে লিখুন।`
   - `Header.searchPlaceholder`: append `…` / `…` in both locales
   - `Header.seeAllResults`: use curly quotes around `{query}` in EN; keep BN equivalent natural
   - add `Header.sellerWorkspace` / `Header.adminConsole` in both locales
   - add `Header.mobileSearchOpen`, `Header.mobileSearchClose`, `Header.mobileSearchTitle` in both locales
   - add `Header.browseAll` / `Header.categorySection` if needed for mobile accordion section labels
4. Assert that neither catalog contains `Command palette`, `Search and jump`, `কমান্ড প্যালেট`, or `সার্চ ও যাত্রা`.

### Done when

- Focused test files exist and fail only on unimplemented structure/code, not on missing JSON keys.
- Banned strings are absent from both catalogs.
- `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/navigation/palette.test.ts` passes for copy after Task 3; until then it is expected to fail on the new source fragments.

---

## Task 2 — Persona-consistent account area with hydration safety

**Purpose**: Replace the real-session reader with a prototype-persona display that cannot leak session state or cause hydration mismatch.

### Files

- `lib/navigation/account.ts` (new)
- `components/storefront/header/AccountArea.tsx` (rewrite)
- `components/storefront/header/AccountAreaClient.tsx` (new)
- `components/storefront/header/HeaderBar.tsx`
- `components/storefront/header/MobileNavContent.tsx`
- `tests/storefront-shell-focus.test.ts`

### Steps

1. Write the account tests first:
   - import `accountDestinationForJourneyScope` and assert guest returns `null`, customer returns `/account`, seller returns `/seller`, platform returns `/admin`;
   - assert the helper reads from `navigationRegistry` by route ID;
   - assert `AccountArea.tsx` and `AccountAreaClient.tsx` contain no `getCurrentUser` or `lib/session`;
   - assert `AccountAreaClient.tsx` uses `usePrototypeSession` and `usePrototypeMounted`;
   - assert the server/first-client branch renders guest links, and the persona chip is gated on `mounted && activePersona.journeyScope !== "guest"`.
2. Implement `accountDestinationForJourneyScope` using `navigationRegistry.find(...)` and `withLocale` at render time. Do not add registry entries.
3. Rewrite `AccountArea` as a server wrapper that builds `labels` with `getTranslations("Header")` and renders `AccountAreaClient`.
4. Implement `AccountAreaClient`:
   - `const { activePersona, hydrated } = usePrototypeSession();`
   - `const mounted = usePrototypeMounted();`
   - use `hydrated && mounted` before showing non-guest state;
   - guest: `Sign in / Register` using existing `/login` and `/register` prototype paths with `withLocale`;
   - non-guest: compact `Link` with `UserIcon`, visible active-persona label from `labelFor(locale, activePersona.label)`, and destination from `accountDestinationForJourneyScope`;
   - accessible name/label includes the workspace label from `labels` for seller/platform.
5. Remove `AccountAreaSkeleton` and the `Suspense` wrappers around `AccountArea` in `HeaderBar.tsx` and `MobileNavContent.tsx`. The client component is deterministic during hydration.
6. Keep `MobileNavContent` using `AccountArea` in the utilities section, after categories.

### Done when

- Focused account tests pass.
- No header code calls `getCurrentUser`.
- Guest is rendered on server and first client render; a persisted seller/admin persona appears only after mount.

---

## Task 3 — One desktop search input and keyboard-only palette entry

**Purpose**: Remove the storefront’s duplicate search-looking button while preserving Cmd/Ctrl+K and focus return.

### Files

- `components/navigation/CommandPalette.tsx`
- `components/navigation/CommandPalettePanel.tsx`
- `components/storefront/header/HeaderBar.tsx`
- `tests/storefront-shell-focus.test.ts`
- `tests/navigation/palette.test.ts`

### Steps

1. Add tests first:
   - `HeaderBar.tsx` contains exactly one `<SearchBar` occurrence;
   - `HeaderBar.tsx` contains `<CommandPalette showTrigger={false}` and no `triggerClassName` on that instance;
   - `HeaderBar.tsx` has no mobile `SearchBar` row;
   - `CommandPalette.tsx` exposes `showTrigger`, conditionally renders `DialogTrigger`, and passes `finalFocusRef`;
   - `CommandPalettePanel.tsx` accepts `finalFocusRef` and forwards it as `finalFocus` on `DialogContent`.
2. Extend `CommandPaletteProps` with `showTrigger?: boolean` (default `true`) so seller/admin shells keep their visible triggers unchanged.
3. In `CommandPalette`:
   - capture `document.activeElement` into `previouslyFocusedRef` when opening;
   - render `DialogTrigger` only when `showTrigger !== false`;
   - keep `triggerId` for Base UI control even when no trigger is rendered;
   - pass `finalFocus={(closeType) => previouslyFocusedRef.current?.isConnected ? previouslyFocusedRef.current : true}` (or equivalent through `finalFocusRef`) to the panel;
   - keep Cmd/Ctrl+K toggle and lazy query queue unchanged.
4. In `CommandPalettePanel`, add `finalFocusRef` to props and set `finalFocus={finalFocusRef}` on `DialogContent`. Keep the existing focus trap and keyboard rules.
5. In `HeaderBar`, remove the visible palette trigger and the mobile search row; keep exactly one desktop `SearchBar` in the `lg:flex` container.

### Done when

- Focused tests pass.
- At desktop widths there is one visible search input and no second search-looking button.
- Cmd/Ctrl+K still opens the palette and focus returns to the element that had focus before opening.

---

## Task 4 — Full-screen mobile search sheet

**Purpose**: Replace the cramped mobile search row with an app-like icon beside wishlist and a full-screen sheet.

### Files

- `components/storefront/header/MobileSearch.tsx` (new)
- `components/storefront/header/MobileSearchSheet.tsx` (new)
- `components/storefront/header/SearchBar.tsx`
- `components/storefront/header/SearchAutocomplete.tsx`
- `components/storefront/header/HeaderBar.tsx`
- `tests/storefront-shell-focus.test.ts`

### Steps

1. Add tests first:
   - `HeaderBar.tsx` renders `<MobileSearch` before `<HeaderNavLinks`;
   - `MobileSearch.tsx` renders a `size-11` button with `SearchIcon`, `aria-label={labels.open}`, `aria-haspopup="dialog"`, `aria-expanded={open}`;
   - `MobileSearchSheet.tsx` uses generated `Dialog`/`DialogContent`, has `initialFocus={false}`, visible `DialogClose`, renders `SearchAutocomplete`, and forwards `finalFocusRef`;
   - `SearchAutocomplete.tsx` exports `SearchAutocompleteLabels`, uses `useId()`, `role="combobox"`, `aria-autocomplete="list"`, `aria-haspopup="listbox"`, `aria-controls={listId}`, and `aria-activedescendant`.
2. Update `SearchAutocomplete`:
   - export the label type;
   - derive `listId` from `useId()` (optionally prefixed by `idPrefix`) so desktop and sheet instances never share ids;
   - put `role="option"` and unique ids on suggestion links and the “see all results” link;
   - set `aria-activedescendant` for the active suggestion or see-all option;
   - keep the two-character suggestion threshold, submit path, and mock data source unchanged;
   - add visible focus ring and stronger selected feedback.
3. Update `SearchBar.tsx` to pass `t("searchPlaceholder")` with ellipsis and the existing labels through the exported type.
4. Implement `MobileSearch`:
   - lazy-load `MobileSearchSheet` on first tap, mirroring `MobileNav`’s chunk-saving pattern;
   - capture trigger ref for focus return;
   - pass labels from server.
5. Implement `MobileSearchSheet`:
   - full-screen `DialogContent` overriding the generated centered transform (`top-0 left-0 h-dvh max-w-none translate-x-0 translate-y-0 rounded-none p-0`);
   - visible close control with `labels.close`;
   - `initialFocus={false}` so touch does not force the keyboard;
   - Escape/focus return handled by Base UI via `finalFocusRef`;
   - reuse `SearchAutocomplete` with its own generated ids.
6. Add the search icon in `HeaderBar` immediately before `HeaderNavLinks` so it sits beside wishlist on phones.

### Done when

- Focused tests pass.
- No full-width mobile search row remains.
- Mobile search icon opens a full-screen sheet with working suggestions, submit, Escape, and focus return.

---

## Task 5 — Categories-first bottom-sheet navigation

**Purpose**: Make the phone drawer app-like while preserving registry links and persona gates.

### Files

- `components/storefront/header/MobileNav.tsx`
- `components/storefront/header/DrawerPanel.tsx`
- `components/storefront/header/MobileNavContent.tsx`
- `components/storefront/header/MobileCategoryAccordion.tsx` (new)
- `app/globals.css`
- `tests/storefront-shell-focus.test.ts`

### Steps

1. Add tests first:
   - `DrawerPanel.tsx` uses `swipeDirection="down"` and `showSwipeHandle`;
   - `MobileNavContent.tsx` order is primary tiles → `MobileCategoryAccordion` → utilities;
   - `MobileCategoryAccordion.tsx` uses `ShellNavigation`, `STOREFRONT_MOBILE_DRAWER_SURFACES`, `navigationRegistry`, `parentRouteId`, and generated `Accordion` parts;
   - `app/globals.css` defines a shared overlay scroll utility with `overscroll-behavior: contain` and `env(safe-area-inset-bottom)`.
2. Change `DrawerPanel` to a bottom sheet:
   - `Drawer swipeDirection="down" showSwipeHandle`;
   - `DrawerContent className="w-full rounded-none!"`;
   - scroll area uses the shared overlay utility class;
   - keep visible close, Escape, swipe-down dismissal, and focus return from Base UI.
3. Create `MobileCategoryAccordion`:
   - render through `ShellNavigation` so fallback and hydrated branches use the same registry baseline;
   - take resolved items in the `categories` group;
   - identify top-level categories as those without a `parentRouteId` in `navigationRegistry`;
   - build child lists from entries whose `parentRouteId` equals the parent route ID, then map to resolved items;
   - render parent category links as accordion triggers/links with `min-h-11` targets and children with `min-h-11`;
   - keep labels and destinations from the resolver; do not hardcode category names or hrefs.
4. Rewrite `MobileNavContent`:
   - primary destinations first as large tiles (`min-h-11`, grid of 2 where labels fit);
   - categories accordion second;
   - utilities (account, locale switcher, separator) last.
5. Add the overlay utility to `app/globals.css`; do not edit `components/ui/drawer.tsx` or `components/ui/accordion.tsx`.

### Done when

- Focused tests pass.
- The drawer is a bottom sheet with categories before utilities.
- Every registry-driven link and persona gate still works at 320px and 390px.

---

## Task 6 — Repair palette panel behavior

**Purpose**: Complete AC-10’s palette defects without changing ranking or gates.

### Files

- `components/navigation/CommandPalettePanel.tsx`
- `tests/navigation/palette.test.ts`
- `tests/storefront-shell-focus.test.ts`

### Steps

1. Add source-contract assertions first for:
   - `initialFocus={(openType) => ...}` with a touch branch returning `true`;
   - result scroll container includes `overscroll-contain` or the shared overlay utility;
   - modifier/middle click is not prevented;
   - selected option retains `hover:`/`focus-visible:` classes.
2. Replace `initialFocus={inputRef}` with a function: touch opens with popup focus (`true`), mouse/keyboard focus the input ref. This prevents forced mobile keyboard.
3. Add the shared overlay scroll utility class to the results container.
4. Change result `onClick`:
   - only `event.preventDefault()` + `openResult(item)` for plain left click (`button === 0` and no meta/ctrl/shift/alt);
   - let Cmd/Ctrl+click, Shift+click, and middle click use native link behavior.
5. Merge selected and interaction classes so the active option keeps `hover:bg-muted` and `focus-visible:ring-3 focus-visible:ring-ring/50` in addition to `bg-accent`.

### Done when

- Focused palette tests pass.
- Palette opens without forcing the mobile keyboard.
- Modifier/middle clicks open native browser behavior; keyboard selection is unchanged.

---

## Task 7 — Announcement, mega-menu, and search accessibility repairs

**Purpose**: Close the remaining guideline audit defects in existing shell atoms.

### Files

- `components/storefront/header/AnnouncementBar.tsx`
- `components/storefront/header/MegaMenu.tsx`
- `components/storefront/header/SearchAutocomplete.tsx`
- `app/globals.css`
- `tests/storefront-shell-focus.test.ts`

### Steps

1. Add tests first:
   - `AnnouncementBar.tsx` has no hardcoded English fallback array;
   - reduced-motion CSS makes `.announcement-viewport` height auto and disables `.announcement-track` animation;
   - `MegaMenu.tsx` uses `motion-reduce:transition-none`, `tabular-nums`, `text-balance`, and `h2` headings;
   - `SearchAutocomplete.tsx` uses `aria-activedescendant` and unique ids (already covered in Task 4; keep assertion here too).
2. Remove `FALLBACK_ITEMS` and render messages from the catalog only. Keep the CSS rotation, hover pause, and focus-expand behavior.
3. Extend the reduced-motion block in `app/globals.css` so all announcement messages are visible and static:
   - `.announcement-viewport { height: auto; overflow: visible; }`
   - `.announcement-track { animation: none !important; }`
4. In `MegaMenu`:
   - add `motion-reduce:transition-none motion-reduce:group-hover:scale-100` to the product image;
   - add `tabular-nums` to the price paragraph;
   - change column and featured headings from `h3` to `h2` and add `text-balance`;
   - keep `formatPrice()` and `bdtToPoisha()` unchanged.
5. Keep search a11y changes from Task 4.

### Done when

- Focused tests pass.
- Reduced motion exposes every announcement message.
- Mega-menu prices align numerically and headings fit the page hierarchy.

---

## Task 8 — Compact prototype switcher

**Purpose**: Keep prototype controls available without covering content on phones.

### Files

- `components/prototype/PrototypeAccessSwitcher.tsx`
- `tests/storefront-shell-focus.test.ts`

### Steps

1. Add tests first:
   - collapsed chip uses `size="sm"`, `rounded-full`, `max-w-[calc(100vw-1rem)]`, and a truncating persona label;
   - panel max height is capped at `70dvh` on phones and `36rem` on larger screens;
   - scroll area uses the shared overlay utility;
   - close control is visible and accessible name includes the visible badge text;
   - persona switching and `setActivePersona` behavior remain unchanged.
2. Rewrite the fixed container:
   - phone: open panel anchored bottom with `inset-x-0 bottom-0`, `rounded-t-2xl`, `max-h-[min(70dvh,36rem)]`, visible handle/close;
   - desktop: keep bottom-right chip/panel positioning;
   - collapsed chip always shows a truncated persona label (`max-w-20 truncate text-xs sm:max-w-32`), no `hidden sm:inline`.
3. Use `aria-label={`${t("badge")}: ${t("open"|"close")}`}` so the accessible name includes visible text.
4. Add `overscroll-contain` + safe-area padding through the shared overlay utility on the panel scroll region.
5. Do not change stored session shape, shortcuts, gates, or navigation behavior.

### Done when

- Focused tests pass.
- Collapsed chip fits one line at 320px.
- Open panel is capped and scrollable; phone interaction behaves like a bottom sheet with visible close.

---

## Task 9 — Compact footer

**Purpose**: Keep all crawlable registry links but end the five-group stacked wall on phones.

### Files

- `components/storefront/StorefrontFooter.tsx`
- `tests/storefront-shell-focus.test.ts`

### Steps

1. Add tests first:
   - `StorefrontFooter.tsx` uses `new Date().getFullYear()` and has no hardcoded `2026`;
   - brand text has `translate="no"`;
   - mobile link grid is `grid-cols-2` and desktop remains four columns;
   - trust cues use a wrapping inline list rather than a stacked `space-y-2` list.
2. Replace `const year = 2026` with `const year = new Date().getFullYear()`.
3. Mark `<p>CareU</p>` with `translate="no"`.
4. Tighten spacing: `py-8 sm:py-10`, grid `gap-6`, nav list `space-y-1.5`.
5. Use `containerClassName="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-4"` for `RegistryNavLinks`.
6. Render trust cues as `flex flex-wrap gap-x-4 gap-y-1` while keeping all three cues.

### Done when

- Focused tests pass.
- All registry links and trust cues remain present and crawlable.
- Long Bangla labels do not overflow at 320px or 390px.

---

## Task 10 — Approved cleanup and spec amendment

**Purpose**: Remove only audit-confirmed dead artifacts and record the 0021 AC-7 amendment.

### Files

- `components/storefront/header/TrackOrderLink.tsx` (delete)
- `docs/superpowers/plans/2026-11-29-header-footer-shop-redesign-plan.md`
- `.playwright-mcp/` (prune unreferenced files only)
- `docs/specs/0021-global-navigation-shell-refinement/index.md`
- `docs/specs/0021-global-navigation-shell-refinement/verify.md`
- `tests/storefront-shell-focus.test.ts`

### Steps

1. Add cleanup tests first:
   - `TrackOrderLink.tsx` does not exist;
   - the stale plan line no longer names `TrackOrderLink.tsx` and names `HeaderNavLinks.tsx`;
   - the preserved `.playwright-mcp` files listed below still exist;
   - docs 0021 contain `Amended by 0022` near AC-7.
2. Delete `components/storefront/header/TrackOrderLink.tsx`.
3. Update the stale plan reference at line ~233 to say the registry through `HeaderNavLinks.tsx` replaced the standalone component.
4. Prune `.playwright-mcp/` safely:
   - build the keep set from every `.playwright-mcp/...` path referenced in `docs/**/*.md` plus this explicit list:
     - `admin-overview-platform-admin-verified.png`
     - `admin-area-sellers.png`
     - `admin-area-catalog.png`
     - `admin-area-orders.png`
     - `admin-area-returns-support.png`
     - `admin-area-content.png`
     - `admin-alert-navigation.png`
     - `admin-returns-support-platform-ops-support.png`
     - `admin-returns-support-platform-finance.png`
     - `admin-gate-customer.png`
     - `admin-inline-states.png`
     - `admin-area-not-found.png`
     - `console-2026-11-28T09-21-30-452Z.log`
     - `careu-verify-0020-home-dark.png`
     - `careu-verify-0020-bn-phone-home.png`
     - `careu-verify-0020-bn-phone-checkout.png`
     - `careu-verify-0020-bn-seller-form.png`
     - `careu-verify-0020-bn-confirmation.png`
     - `page-2026-11-30T11-45-12-478Z.png`
   - delete only files in `.playwright-mcp/` not in that union;
   - do not delete the directory;
   - do not touch `.agents/skills/`, `skills-lock.json`, row-34 untracked work, `components/storefront/states/index.ts`, `lib/auth-client.ts`, `lib/authz/index.ts`, or `components/ui/accordion.tsx`.
5. Amend spec 0021:
   - AC-7 text: palette is available by Cmd/Ctrl+K; seller/admin keep visible triggers; storefront no longer renders a visible search-like trigger; focus returns to previously focused element.
   - `verify.md` AC-7: add an amendment note pointing to spec 0022 verification rather than erasing the original pass record.
6. Do not create a commit.

### Done when

- Cleanup tests pass.
- No uncertain or user-work files were removed.
- Spec 0021 records the amendment.

---

## Task 11 — Full verification and acceptance report

**Purpose**: Prove the redesign against all 13 acceptance criteria and record evidence.

### Steps

1. Run all gates from the repository root:

   ```bash
   npm run lint
   npm run typecheck
   npm run test
   npm run build
   ```

   Fix any failure before continuing. Record exact test counts. Do not claim T3–T7 are satisfied; they remain nine skipped stubs.

2. Start the dev server on port 3100 if needed and use the browser at:
   - 320px, 390px, 768px, 1366px;
   - `/en` and `/bn`.
3. Browser checklist:
   - Guest persona: header shows Sign in / Register.
   - Switch customer/seller/platform: header chip label and destination follow persona; no real auth state involved.
   - Reload: persisted persona appears only after mount; no hydration warning in console.
   - Desktop: exactly one visible search input; Cmd/Ctrl+K opens palette; Escape returns focus to previously focused element.
   - Mobile: search icon beside wishlist opens full-screen sheet; suggestions, submit, Escape, focus return work; no mobile search row.
   - Mobile drawer: bottom sheet opens, categories precede utilities, accordion expands/collapses, close/Escape work, safe area and overscroll behave.
   - Prototype panel: collapsed chip fits 320px one line; open panel is capped/scrollable and bottom-sheet-like on phones.
   - Footer: all links/trust cues present; no overflow with long Bangla labels.
   - Reduced motion: all announcements visible; no unexpected animation.
   - Palette: touch-open does not force keyboard; modifier/middle click behaves natively; selected option has visible feedback.
4. Save any screenshots outside `.playwright-mcp` (use the approved temp directory) so Task 10’s prune remains valid.
5. Write `docs/specs/0022-storefront-shell-focus/verify.md` with:
   - command results and test counts,
   - AC-1 through AC-13 table with met/not-met evidence,
   - browser matrix observations for both locales and four widths,
   - cleanup evidence,
   - explicit note that nine T3–T7 skips remain skipped and are not claimed.
6. Change spec 0022 status from `Proposed` to `Accepted` only after the report is complete.

### Done when

- All four commands pass.
- Browser checklist passes in both locales.
- `verify.md` exists and spec 0022 is accepted.

## Final handoff

Report:

1. Files changed and why.
2. Verification command results.
3. Browser evidence summary.
4. Cleanup performed and what was deliberately preserved.
5. Any remaining known limitation.

Do not commit unless the user asks.
