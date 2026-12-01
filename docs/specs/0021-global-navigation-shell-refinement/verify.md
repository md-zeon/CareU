# Verification — 0021 Global navigation and shell refinement

**Date**: 2026-11-30  
**Verdict**: PASS for the frontend/prototype scope of AC-1 through AC-16.  
**App under test**: `npm run dev -- --port 3100` at `http://localhost:3100`, browser driven across storefront, seller workspace, and admin console in `en` and `bn`.

## Command evidence

- `npm run test`: 356 tests, 347 pass, 9 skipped, 0 fail. The 9 skips are the existing T3–T7 backend gates and remain pending; they are not claimed by this feature.
- `npm run typecheck`: pass.
- `npm run lint`: pass.
- `npm run build`: pass after the final session hydration fix; 359 static pages generated, including `/[locale]/admin/content/navigation`.
- Focused suites: registry, resolver, config store, editor boundary, navigation hydration boundary, session hydration boundary, palette, active state, breadcrumbs, and shell landmark ownership all pass.
- Browser console on the final runtime matrix: 0 errors and 0 warnings across guest gates, persisted seller personas in both locales, admin in both locales, and customer storefront in both locales.
- Final hydration fix: `usePrototypeMounted()` supplies a boundary-local `useSyncExternalStore` snapshot, and `PrototypeGate` renders the deterministic gate until that boundary mounts. `tests/prototype-session-hydration.test.ts` covers the server snapshot, provider render path, boundary-local hook, and gate guard.

## AC derived verify steps

### AC-1 — typed registry is the only destination source

- [x] Inspected `lib/navigation/registry.ts` and `tests/navigation/registry.test.ts`. Every entry carries a stable `routeId`, area, locale-safe `href`, bilingual default label key, group, orders, enabled flag, approved icon, scopes, match mode, parent, surfaces, and locked fields.
- [x] Registry tests prove unique IDs, no locale prefix in `href`, full three-area coverage, stable group order, fixed public locks, and that dynamic route templates are active-state helpers rather than editable destinations.
- [x] Runtime link inventory on `/en` matched registry-derived header and footer destinations; no shell component rendered an ad hoc nav destination.

### AC-2 — admin edits only presentation fields

- [x] `tests/navigation/config-store.test.ts` proves publish rejects unknown routes, forbidden fields, and locked public `enabled`/`href` changes.
- [x] `tests/navigation/resolver.test.ts` proves a locked public link cannot be hidden by config and persona gates are reapplied after overrides.
- [x] At `/en/admin/content/navigation`, English and Bangla label editing, order, group, visibility, and icon controls were available; no control exposed `routeId`, `href`, area, scopes, match mode, parent, or lock flags.

### AC-3 — one resolver with safe server/first-client baseline

- [x] `tests/navigation/resolver.test.ts` proves the pure resolver applies defaults, valid overrides, surface and area filters, persona scopes, nested parent state, and per-entry fallback.
- [x] Added `tests/navigation/hydration-boundary.test.ts` after reproducing a hydration mismatch. It failed first with the unsafe branch, then passed after `useShellNavigation` began returning the supplied deterministic baseline through a mounted-only `useSyncExternalStore` snapshot.
- [x] Runtime hydration case: published `Track order` → `Track parcel`, reloaded `/en`, confirmed the header showed `Track parcel` after mount with 0 console errors and 0 warnings. Reset to defaults, reloaded `/en`, and confirmed `Track order` with 0 console errors and 0 warnings.
- [x] Runtime session hydration case: with `careu.prototype.session` set to `seller-owner`, reloaded `/en/seller` and `/bn/seller`; the streamed seller gate hydrated deterministically with 0 console errors and 0 warnings, then switched to the seller shell. Root cause was a provider-level mounted flag flipping before the nested Suspense boundary hydrated; the fix moves the snapshot into `PrototypeGate` through `usePrototypeMounted()`.

### AC-4 — versioned browser-only navigation store

- [x] `tests/navigation/config-store.test.ts` covers full-snapshot publish, reset, reason requirements, draft seeding, capped activity, stale/corrupt payload fallback, per-entry fallback, storage failure notice, and cross-tab sanitization.
- [x] Runtime publish used reason `Runtime navigation verify`; the editor showed published count `1` and the matching local activity entry.
- [x] Runtime reset used reason `Runtime navigation verify reset`; published count returned to `0`, the activity entry appeared, and persisted state contained only `version`, `published`, and `activity` plus history.

### AC-5 — Navigation editor in the admin content workspace

- [x] `tests/navigation/editor-boundary.test.ts` proves the fixed `/admin/content/navigation` route, content persona gate, editor-owned store provider, and role matrix.
- [x] Runtime at `/en/admin/content/navigation` with `Platform super admin` showed the Navigation heading, draft preview, publish reason and reason code controls, reset reason control, and local activity.
- [x] The editor displayed: “No backend write, email, SMS, audit row or money effect is created.” No real write path was introduced.

### AC-6 — refined surfaces and preserved persona gates

- [x] Reviewed storefront announcement bar, header, mega menu, search entry, mobile drawer, footer, and breadcrumbs, plus seller and admin shells in `en` and `bn`.
- [x] The floating prototype switcher remained visible on `/en`, `/bn/seller`, and `/bn/admin`, and persona switching continued to gate destinations through the existing session and registry scopes.
- [x] Runtime link inventory confirmed public header and footer links stayed crawlable and unchanged by admin presentation overrides.

### AC-7 — command palette composition and trigger

- [x] Runtime on `/en`: visible `Search and jump` trigger opened the palette by click and by `Control+k`.
- [x] `components/ui/dialog.tsx` is generated; the feature owns `components/navigation/CommandPalette.tsx`.
- [x] `package.json` was not modified, so no new runtime dependency was added. Base UI provided dialog focus trap and restore; the wrapper owned the result list and keyboard rules.

  **Amended by 0022:** the checks above record the original pass and are not erased. Spec 0022 removes the visible search-like trigger from the storefront header; Cmd/Ctrl+K still opens the palette, seller and admin retain visible triggers, and focus returns to the previously focused element. See `docs/specs/0022-storefront-shell-focus/verify.md`.

### AC-8 — palette search, grouping, keyboard, and ARIA

- [x] Runtime combobox had `role="combobox"`, `aria-expanded="true"`, `aria-controls="command-palette-results"`, `aria-autocomplete="list"`, and a live `aria-activedescendant`; focus stayed in the input.
- [x] Typing `cart` produced 1 result; typing `order` produced 2 results with `aria-selected` moving between options. ArrowDown advanced and wrapped the active option; ArrowUp moved back.
- [x] Enter opened `/en/order/track`, closed the dialog, and returned focus to `Open navigation palette`. Escape also closed the dialog and restored focus to the trigger.
- [x] Polite status announced `1 result`, `2 results`, `No results`, and grouped results under the listbox. `tests/navigation/palette.test.ts` covers one-character threshold, ranking, caps, persona gating, lazy keyboard queue, and bilingual copy.

### AC-9 — palette no-result and failure state

- [x] Runtime no-result search `zzzqqq` showed status `No results`, copy `No matches`, `Try a shorter term or open full search.`, and an `Open full search` link to `/en/search?q=zzzqqq`.
- [x] This is a palette-owned state, not the browse page no-result component.
- [x] `tests/navigation/palette.test.ts` proves a thrown local source is captured, retry reruns the same local search, and the full-search href is locale-aware.

### AC-10 — active state from normalized pathname

- [x] `tests/navigation/active-state.test.ts` covers locale/trailing-slash/query/hash normalization, exact and segment-safe prefix matching, longest-prefix precedence, dynamic templates, and nested parent chains.
- [x] Runtime current items were correctly marked on `/en/admin` (`Overview`) and `/en/seller` (`Seller workspace`).
- [x] `tests/navigation/resolver.test.ts` proves parent sections receive a separate active-parent marker without a second page claim.

### AC-11 — shared breadcrumbs

- [x] `tests/navigation/breadcrumbs.test.ts` proves localized journey crumbs, the shared home label, workspace trails, template parents, resolver consumption, one nav landmark, final unlinked page claim, phone hiding, and bilingual copy.
- [x] Desktop `/en/product/vivo-y28-5g` showed `Home | Mobile & Accessories | Vivo Y28 5G`, with the final crumb unlinked and `aria-current="page"`.
- [x] At 390px, `Home` had `data-mobile-hidden="true"` and `display: none`; parent plus current remained visible.
- [x] Bangla at 390px showed `হোম` hidden and `মোবাইল ও আনুষাঙ্গিক | ভিভো ওয়াই২৮ ৫জি` visible, with no horizontal overflow except intentionally clipped `sr-only` spans. Screenshot: `.playwright-mcp/page-2026-11-30T11-45-12-478Z.png`.

### AC-12 — accessibility, landmarks, focus, and target size

- [x] Focused tests prove one `main` and one skip link per shell boundary. Final runtime matrix confirmed `/en/seller`, `/bn/seller`, `/en/admin`, `/bn/admin`, `/en`, and `/bn` each had `mains=1` and `skipLinks=1`, with 0 console errors.
- [x] Tab focused the skip link with a visible 2.4px solid focus outline; Enter set `#main` and landed with `mainTop=80`, matching the token-sourced 80px `scroll-padding-top`.
- [x] At 390px, 26 visible header/footer/nav interactive elements were measured; none was below 24 by 24 CSS pixels.
- [x] Escape closed the Bangla mobile drawer, palette, and mega menu; no hover-only path was present.

### AC-13 — mega menu and responsive Bangla shell

- [x] Clicking `Mobile & Accessories` set `aria-expanded="true"`, revealed the `aria-controls` panel with 9 links, and kept focus on the trigger.
- [x] Escape set `aria-expanded="false"`, hid the panel, and returned focus to `mega-menu-trigger-cat-mobile`; hover alone left it closed.
- [x] Sticky chrome was visible and compacted from 105.6px to 97.6px after scroll. `app/globals.css` contains the reduced-motion override for shell transitions.
- [x] Long Bangla labels wrapped without page overflow at 390px on `/bn/product/vivo-y28-5g`; the mobile drawer opened and Escape returned focus to the `মেনু` trigger.

### AC-14 — bilingual next-intl and tokenized styling

- [x] Bilingual message-key tests pass for navigation labels, palette copy, breadcrumb labels, and shell labels.
- [x] Runtime Bangla storefront, seller, and admin surfaces showed localized breadcrumbs, palette trigger labels, and shell controls.
- [x] Locale is read through the existing request configuration backed by `next/root-params`; internal navigation hrefs use `withLocale`.
- [x] No-raw-design-value tests pass; shell styling uses spec 0020 tokens and the recorded baseline.

### AC-15 — no backend or real write path changes

- [x] `git diff` contains no schema, migration, auth, payment, stock, order, or backend route changes for this feature.
- [x] Public header and footer link locks are covered by registry and resolver tests; runtime overrides changed only the header presentation label.
- [x] Prototype badge and sign-in gates remained visible and unchanged. The sitemap mismatch remains recorded for row 57 and was not silently changed here.

### AC-16 — focused tests and full verification pass

- [x] Focused navigation suites cover registry, resolver, config validation/fallback, palette behavior/failure, active state, breadcrumbs, editor boundary, navigation hydration boundary, session hydration boundary, and shell landmarks.
- [x] `npm run lint`, `npm run typecheck`, `npm run test` (356 tests, 347 pass, 9 skipped, 0 fail), and a fresh `npm run build` (359 static pages) all pass after the final hydration fix.
- [x] `/check verify` covered storefront, seller, admin, both locales, keyboard paths, no-result state, focus return, sticky scroll, skip link, responsive breadcrumbs, and shell landmarks on the real app.
- [x] T3–T7 remain 9 skipped backend gates; they are explicitly not part of this frontend pass and are not reported as satisfied.
