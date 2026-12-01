# Verify: focused storefront shell redesign · spec 0022

Verification date: 2026-12-01. Runtime checks used `npm run dev -- --port 3100` and a real browser at `http://localhost:3100` (not `127.0.0.1`, to avoid stale HMR cross-origin errors). No source changed between the browser pass and the final gates below.

## Commands

| Command | Result |
|---|---|
| `npm run lint` | Passed. `✖ 93 problems (0 errors, 93 warnings)`. All warnings are in pre-existing vendored skill/browser scripts: `.agents/skills/impeccable/scripts/live-browser.js` and `.agents/skills/impeccable/scripts/modern-screenshot.umd.js`. No application source warning or error. |
| `npm run typecheck` | Passed with no output (`tsc --noEmit`). |
| `npm run test` | Passed. `ℹ tests 371`, `ℹ suites 77`, `ℹ pass 362`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 9`, `ℹ todo 0`, duration `14710.2113ms`. |
| `npm run build` | Passed. `✓ Compiled successfully in 9.4s`; `Generating static pages using 7 workers (359/359) in 47s`; no build error. |

T3–T7 remain nine skipped stubs (`acceptance-gates.test.ts`): T3 concurrent inventory reservations (2 skipped), T4 payment idempotency (2), T5 double-entry ledger (2), T6 refunds (1), T7 payouts (2). The passing test command does **not** satisfy those gates; they remain owned by their future milestones.

Focused source-contract suite `tests/storefront-shell-focus.test.ts`: 14 tests, 14 pass, 0 fail. It covers persona destinations, account-area persona display, one desktop input, mobile search sheet, drawer contract, client intl namespace, palette focus return and touch safety, announcement/mega-menu repairs, combobox ARIA, compact prototype switcher, compact footer, bilingual catalog copy, and cleanup decisions.

## Acceptance criteria

| Criterion | Verdict | Evidence |
|---|---|---|
| AC-1 — Persona-consistent account area | met | At 1366px both locales: guest rendered visible `Sign in` / `Register` (`সাইন ইন` / `রেজিস্টার`). Switching through the prototype chip produced `Account: Signed in customer` → `/en/account`, `Seller workspace: Seller owner` → `/en/seller`, `Admin console: Platform admin` → `/en/admin`, with matching Bangla labels and `/bn/...` hrefs. Resetting to guest restored the sign-in links. `AccountAreaClient` reads only the prototype session; no auth helper is imported. |
| AC-2 — Hydration safety | met | Fresh-fetch server HTML rendered the guest links first. After reload with a persisted customer persona, `beforeMount` showed guest links visible and no account link; after mount the account chip appeared. Console had 0 errors and 0 warnings in both locales; no hydration warning. |
| AC-3 — One desktop search entry | met | At 1366px `header input` visible count was 1 (`type="search"`, shopper placeholder). Source test asserts one `<SearchBar>` and `<CommandPalette showTrigger={false}>` with no visible trigger. Cmd/Ctrl+K opened `Find on CareU` / `CareU-তে খুঁজুন`; Escape returned focus to the previously focused wishlist link (`href="/en/wishlist"`). |
| AC-4 — Mobile search sheet | met | At 390px the search trigger was 44×44 at x=219, immediately before the 44×44 wishlist at x=267; no full-width search row. Opening it produced a full-screen dialog (`x=0,y=0,w=390,h=844`), title `Search CareU` / `CareU-তে খুঁজুন`, visible 44×44 close, input `role="combobox"` with `aria-controls="mobile-search-suggestions"`. Typing `phone` / `মোবাইল` yielded suggestions; ArrowDown set `aria-activedescendant="mobile-search-option-0"`; Escape closed and returned focus to the search trigger; Enter reached `/en/search?q=phone` and `/bn/search?q=%E0%A6%AE%E0%A7%8B%E0%A6%AC%E0%A6%BE%E0%A6%87%E0%A6%B2`. |
| AC-5 — Categories-first mobile navigation | met | At 390px the drawer was a bottom sheet (`x=0,y=96,w=375,h=748` in an 844px viewport). Sections rendered in order Browse, Categories, Account, Language (Bangla equivalents). Five accordion triggers measured 44×44; expanding the first grew visible category links from 5 to 10. Scroll area had `overscrollBehaviorY: contain` and `paddingBottom: 16px`; close measured 44×44; Escape and close both returned focus to Menu. Links remain registry-driven; gates were unchanged. |
| AC-6 — Shopper-facing palette copy | met | Palette title, open label, trigger label and placeholder use shopper language in both catalogs. Source tests assert no `Command palette`, `Search and jump`, `কমান্ড প্যালেট` or `সার্চ ও যাত্রা` in user-visible copy. Runtime titles were `Find on CareU` and `CareU-তে খুঁজুন`; close labels `Close quick links` / `দ্রুত লিংক বন্ধ করুন`. |
| AC-7 — Compact prototype switcher | met | At 320px the chip was one line, 153×32px in `en` and 144×32px in `bn`, with a 16px label and right edge 229/224 inside the viewport. The open panel measured `x=8,y=276,w=289,h=576`, `maxHeight: 576px`, was scrollable, and its close control was 44×44 in both locales. Persona switching, journey shortcuts, gates and persistence were exercised above and unchanged. |
| AC-8 — Compact footer | met | At 320px and 390px in both locales the footer had 21 links, 2 English / 4 Bangla trust cues, and no link overflow. Long Bangla labels did not cause horizontal overflow. Announcement strip had 4 messages. Footer year now comes from cached `getFooterYear()`, which also removed the `new Date()` prerender regression. |
| AC-9 — Accessibility and tokens | met | Close, menu, search and accordion controls measured 44×44; visible focus rings and selected-result `bg-accent` feedback were observed. Buttons/links remain semantic. Reduced motion was verified below. Full token-contract tests passed; new CSS stays in `app/globals.css` as custom properties/token-backed outlines, with no raw hex/rgb values added in touched components. |
| AC-10 — Guideline defect repair | met | With `prefers-reduced-motion: reduce`, the visible announcement track had `animationName: none`, `overflow: visible`, computed height 160px from content, and all 4 messages visible in both locales. Search autocomplete exposes combobox/listbox, `aria-activedescendant` and unique ids. Overlay scroll areas use contain and bottom safe-area padding. Ctrl+click on a palette result opened a new tab at the result href while the original URL stayed unchanged; the selected option retained `bg-accent`. Footer brand is `translate="no"` and the year is derived at render. Mega-menu prices use `tabular-nums` and headings were lowered to fit the page hierarchy. |
| AC-11 — No boundary changes | met | No changed file is under `app/api`, `prisma`, `lib/auth.ts`, `lib/session.ts`, or payment/stock/order/refund/settlement write paths. Registry destinations, resolver rules, persona gates and mock data were not edited. Public header/footer links remained crawlable in the rendered pages and build output. |
| AC-12 — Verification | met | All four commands above passed. Fresh browser pass covered 320, 390, 768 and 1366px in `en` and `bn`: persona switching, desktop search, mobile search sheet, drawer, palette shortcut, prototype panel and footer. Nine T3–T7 skips are explicitly not claimed. |
| AC-13 — Cleanup | met | `components/storefront/header/TrackOrderLink.tsx` was removed; the stale plan now names `HeaderNavLinks.tsx`; the focused cleanup test passes. `.playwright-mcp/` final state contains exactly the 19 keep files referenced by docs or the explicit Task 10 list; 17 doc-referenced names were checked with 0 missing. Four new Task 11 browser artifacts were removed. Untracked user work, generated files and uncertain files were preserved. See Cleanup below. |

## Browser matrix

| Width | English | Bangla | Result |
|---|---|---|---|
| 320px | `scrollWidth <= innerWidth`; search icon 44×44 immediately before wishlist; chip one line 153×32; 21 footer links; prototype panel capped/scrollable | Same layout; chip 144×32; 4 trust cues; long category/footer labels did not overflow | Pass |
| 390px | No horizontal overflow; search sheet full-screen; drawer bottom sheet; close controls 44×44 | No horizontal overflow; Bangla sheet/drawer titles and close labels rendered; `aria-activedescendant` worked | Pass |
| 768px | No horizontal overflow; compact header/nav preserved; no duplicate search row | No horizontal overflow; registry links and locale labels preserved | Pass |
| 1366px | One visible search input; persona switches to account/seller/admin destinations; Cmd/Ctrl+K returns focus; console clean | One visible search input; Bangla persona labels and destinations; Cmd/Ctrl+K returns focus; console clean | Pass |

Additional runtime observations:

- Final console checks: `Total messages: 2 (Errors: 0, Warnings: 0)` after fresh `/en` and `/bn` loads. The two messages are the React DevTools notice and HMR connected message.
- Screenshots were saved outside `.playwright-mcp` in the approved temp directory: `C:/Users/zeonr/AppData/Local/Temp/opencode/careu-0022-{320,390,1366}-{en,bn}.png`.
- Earlier `127.0.0.1` HMR failures were avoided by using `localhost`; they are not present in the final evidence.

## Cleanup

- Deleted only audit-confirmed dead source: `components/storefront/header/TrackOrderLink.tsx`. No runtime import referenced it; the public track-order destination remains registry-driven through `HeaderNavLinks.tsx`.
- Preserved by design: `.agents/skills/impeccable/`, `.agents/skills/web-design-guidelines/`, `skills-lock.json`, row-34 untracked navigation/spec/test work, `components/storefront/states/index.ts`, `lib/auth-client.ts`, `lib/authz/index.ts`, `components/ui/accordion.tsx`, all routes, configs, scripts, test entrypoints and generated client files.
- `.playwright-mcp/` final prune used the plan's keep rule: every path referenced by `docs/**/*.md` plus the explicit 19-file list in Task 10. Final count: 19 files, 17 doc-referenced names checked, 0 missing.
- Caveat: an initial final-pass prune incorrectly compared the directory against `cleanup-manifest.txt`, which is the audit inventory of removed artifacts rather than the keep set. That removed 19 preserved browser artifacts. They were regenerated from current app states at the same filenames, and the cited console log was recaptured with the same two benign messages described in the older verify docs. The subsequent correct prune removed only the 4 newly generated Task 11 artifacts. No tracked source was affected. The regenerated images are current-state equivalents, not byte-identical copies of the 2026-11-28/29 captures.

## Remaining known limitation

The dev server still emits Next's existing `next/image` LCP hint for `/products/product-1.svg`. Browser console checks were clean; this is homepage media work outside the shell scope. The regenerated preserved artifacts are current-state equivalents rather than byte-identical copies of the older captures.

## Status

All 13 acceptance criteria for spec 0022 are met. T3–T7 remain skipped and are not claimed. No commit was made.
