# Verify: shared design system and tokens standard · spec 0020 · updated 2026-11-30

Use this checklist when the standard has been applied. It maps each acceptance criterion to a check you can run or observe. This is a frontend only refinement, so there is no migration, schema change or real auth to verify.

**Contract delta (2026-11-30, re-verified):** spec 0019 theme workspace whitelist expanded from the original eight names to the aligned brand/chrome token set (surfaces, brand/emphasis, chrome/forms, sidebar, radius). AC-3 checks assert the expanded whitelist, sanitizer, and scoped preview boundary; historical 2026-11-29 execution below predates this delta.

**Platform theme scope delta (2026-11-30, re-verified):** the canonical prototype snapshot previously declared in `lib/mock/platform-admin/content/fixtures.ts` moved to `lib/mock/platform-admin/content/canonical-theme.ts` and is re-exported from the fixture barrel. The values are unchanged; `app/globals.css` remains the authoritative token source. The new locale-level `PrototypeThemeScope` omits overrides equal to that canonical light snapshot so uncustomized tokens, including `.dark`, keep resolving from the CSS contract. The scope is a theme-only client boundary and does not mount the content store.

## Executed verification record — platform theme scope delta (2026-11-30)

| Check | Command or method | Result |
|---|---|---|
| Lint | `npm run lint` | Exit 0, no warnings or errors. |
| Types | `npm run typecheck` | Exit 0. |
| Tests | `npm run test` | Exit 0. 289 tests, 280 pass, 0 fail, 9 skipped T3–T7 gates. Includes the 9 `tests/prototype-theme-scope.test.ts` contract tests and the expanded-whitelist assertions. |
| Build | `npm run build` | Exit 0. 356 static pages generated. After removing timing-only lines, the route table matched the saved pre-fix baseline build; this build emits no `First Load JS` column, so no numeric bundle delta is available from stdout. |
| Token contract at runtime | Playwright computed styles on `/en`, `/en/admin`, `/en/seller/dashboard`, `/en/login`, `/en/register`, `/en/support`, `/en/admin/orders/delivery`, `/bn` | With Indigo then Mint applied, every route had `[data-prototype-theme-scope]` and matching primary/accent/ring values; `:root` stayed canonical. After reset, inline style was empty and canonical light values returned. With `.dark`, uncustomized surfaces resolved to the dark CSS tokens while custom brand tokens stayed scoped. |
| Console / hydration | Playwright console messages and init-script early-frame probe | 189 messages, 0 errors, 0 warnings. No hydration error. A brief canonical first-paint flash precedes the persisted theme after hydration; no pre-hydration script was added in this delta. |

## Automated checks

1. `npm run lint` passes. The `no-raw-design-values` fixture test drives `text-[11px]`, `tracking-[0.14em]` and `border-emerald-500/30` through the existing ESLint `Linter` API and each error names a token or primitive to use. `min-w-[56rem]` passes as a listed structural exception, a frozen baseline file passes only while it is listed, and the same value in a non baseline feature file fails. Covers **AC-5**.
2. `npm run typecheck` passes, and a repo glob scan finds no TypeScript token object or JSON token file and no token declaration outside `app/globals.css`. Covers **AC-1**, **AC-7**.
3. `npm run test` passes with the existing suite unchanged in behavior. Covers **AC-7**.
4. `npm run build` passes, and a `use client` delta check shows no new client component beyond the existing switcher and theme preview. Covers **AC-7**.

## Token and theme checks

5. `docs/specs/0020-shared-design-system-tokens/token-audit.md` records every token in the `index.md` inventory with its `:root` value, its `.dark` value or an explicit theme invariant note, and its fallback literal. The completeness check passes for both themes. Covers **AC-1**, **AC-2**, **AC-6**.
6. `tests/platform-admin-content-prototype.test.ts` is extended to assert that the spec 0019 theme workspace whitelist (`THEME_TOKEN_NAMES` / expanded contract) is declared in `:root` and `.dark`, includes the original eight names, and stays aligned with the sanitizer. Applying a palette/preset, restoring CareU default, and applying raw CSS still work as before, and no declaration appears outside the scoped preview wrapper. Covers **AC-3**.
7. `FormField`, `InlineHint` and `SuccessState` render with token backed values in both themes, take translated strings as props, and a long Bangla label does not overflow a card, button or navigation item at a phone width. Covers **AC-4**, **AC-6**, **AC-7**.

## Surface checks

8. A representative storefront, seller and admin screen composes the named minimum primitive set from `components/storefront/primitives/` without a new one off layout primitive. Generated `components/ui/` files are unchanged. Covers **AC-4**.
9. The scope milestone state records that the shared base and the home to order confirmation path were migrated before seller and admin, and the legacy baseline entries for those surfaces are removed. Covers **AC-4**, **AC-10**.
10. `design.md` remains a short direction note and its token section points at `app/globals.css` and spec 0020. Covers **AC-9**.
11. `rationale.md` names all eight scope audit areas in its evidence table, with a decision drawn for each, and includes the raw value inventory and the exception list with the theme preview fallback entry. Covers **AC-8**.

## Boundary checks

12. No persona gate, sign in screen, super admin theme gate, backend file, database file or business rule changed in this feature. State behavior stays in row 35, and no new server side token write path is introduced. Covers **AC-7**.
13. All user facing strings introduced by this work exist in both `lib/i18n/messages/en.json` and `bn.json`. Covers **AC-7**.
14. The legacy baseline is empty at the end of the rollout, or each remaining entry has a recorded surface and an expiry. Covers **AC-5**.

## Executed verification record — 2026-11-29

Recorded after the build slice landed, from the repository root. These are fresh full runs, not extrapolations from earlier passes.

| Check | Command or method | Result |
|---|---|---|
| Lint | `npm run lint` | Exit 0, no problems. Covers checklist 1 / **AC-5**. |
| Types | `npm run typecheck` | Exit 0, no errors. Covers checklist 2 / **AC-1**, **AC-7**. |
| Tests | `npm run test` | Exit 0. 258 tests, 249 pass, 0 fail, 9 skipped (T3–T7 stubs). Includes the 8 `no-raw-design-values` fixtures and the eight-theme and scoped-preview assertions. Covers checklist 3 / **AC-7** and checklist 6 / **AC-3**. |
| Build | `npm run build` | Exit 0. Compiled successfully; 356 static pages generated. Covers checklist 4 / **AC-7**. |
| Token-source scan | Glob `**/*token*.{ts,tsx,json}` | No TypeScript token object or JSON token file found. Covers checklist 2 / **AC-1**. |
| Client boundary | `git diff -U0 -- '*.ts' '*.tsx'` filtered for added or removed `use client` directives | No directive added or removed. Covers checklist 4 / **AC-7**. |
| Raw-value debt | Baseline generator importing `eslint/no-raw-design-values.mjs`, scanning `app/[locale]`, `components/storefront`, `components/seller` and `components/admin` while skipping `primitives` and `ui` | `Files with remaining raw values outside the 14 entry frozen legacy baseline: 0`. The frozen baseline still holds 14 entries with recorded surface and expiry. Covers checklist 14 / **AC-5**. |

### Recorded gaps at handoff

- Spec 0020 has no explicit `## Build plan`. The implemented checklist is `verify.md` plus AC-1–AC-10; the missing section should be added when the spec is next edited.
- The frozen legacy baseline still has 14 entries, each with a recorded surface and expiry. Shared base and the customer home-to-confirmation path are clear; account, seller and admin debt remains intentionally scheduled.
- Checklist 7's manual phone-width Bangla overflow and visual theme walkthrough has not been executed here. The token pairs, fallbacks and scoped boundary are asserted in tests; the visual pass is left to `/check verify`.
- Scope row 33 keeps `Verify`, `Test`, `Review` and `Document` unchecked pending those commands.
- No commit was made for this slice.

## Runtime verification record · /check verify · 2026-11-29

The app ran at `http://localhost:3100` through `npm run dev -- --port 3100`. The browser exercised the real pages, and the server log showed 200 responses on every route used. No console errors appeared. One non blocking console warning remains, the next/image LCP hint on `/products/product-1.svg`, which sits outside this token slice.

Every checklist step from 1 to 14 above was executed and passed. The table maps the observed behavior to each acceptance criterion.

| Criterion | Verdict | Evidence |
|---|---|---|
| AC-1 | met | Glob `**/*token*.{ts,tsx,json}` found no second token source. A scan for canonical property declarations in `ts`, `tsx` and `json` found only theme fixture strings in `tests/platform-admin-content-prototype.test.ts` and `lib/mock/platform-admin/content/fixtures.ts`. The declarations live in `app/globals.css` as recorded in `token-audit.md`. |
| AC-2 | met | `token-audit.md` marks every inventory family complete. At `/en`, `--background` resolved to `lab(100% 0 0)`, `--radius` to `.625rem` and `--text-micro` to `.6875rem`. After adding `.dark`, `--background` resolved to `lab(2.75381% 0 0)`, `--foreground` to `lab(98.26% 0 0)`, `--card` to `lab(7.78201% -.0000149012 0)` and `--success` to `lab(72.7011% -41.1983 21.2091)`. Screenshot `.playwright-mcp/careu-verify-0020-home-dark.png`. |
| AC-3 | met | `/en/admin/content/theme` required sign in, then the super admin persona applied Mint calm with a reason and reported "Applied version: 2 · Mint calm". Raw CSS `:root { --primary: #123456; --radius: 0.5rem; }` was first rejected for a short reason, then applied as version 3 with `--primary: #123456; --radius: 0.5rem;` on one scoped inline style wrapper, with `rawSelectorInjected: false`. Git diff shows the whitelist in `lib/mock/platform-admin/content/types.ts` and the sanitizer in `lib/store/admin/content-sanitize.ts` unchanged. |
| AC-4 | met | `components/storefront/primitives/index.ts` exports the named minimum set including `FormField`, `InlineHint` and `SuccessState`. Runtime renders covered storefront home, product, cart, checkout and confirmation, the seller dashboard and the admin theme workspace. Git diff shows no change under `components/ui/`. |
| AC-5 | met | `npm run lint` clean. The `no-raw-design-values` fixture suite passes. The baseline generator reported 0 raw value files outside the 14 entry frozen legacy baseline. `eslint/no-raw-design-values.mjs` keeps 14 baseline entries, each with a surface and an expiry row. |
| AC-6 | met | At a 390 by 844 viewport on `/bn`, `/bn/checkout`, `/bn/seller/apply`, `/bn/seller/status` and `/bn/order/confirmation`, `docScrollWidth` equaled `docClientWidth` at 375 and no label, input, button or live region was clipped. `--font-sans` included Hind Siliguri. The Bangla success block rendered translated copy with its border resolved from `border-success/30`. Screenshots `.playwright-mcp/careu-verify-0020-bn-phone-home.png`, `careu-verify-0020-bn-phone-checkout.png`, `careu-verify-0020-bn-seller-form.png` and `careu-verify-0020-bn-confirmation.png`. |
| AC-7 | met | Git diff shows no change to `package.json`, `package-lock.json`, `app/api`, `prisma`, `lib/auth.ts`, `lib/session.ts` or `lib/i18n/messages`. No `use client` directive was added or removed. Persona gates still required sign in on admin, seller and Bangla checkout, and the super admin theme gate held. Feedback primitives take translated strings as props. |
| AC-8 | met | `rationale.md` evidence table names all eight audit areas with a decision for each, plus the raw value inventory and the exception list with the theme preview fallback entry. |
| AC-9 | met | `design.md` stays a direction note and its token section points at `app/globals.css` and spec 0020. |
| AC-10 | met | Scope row 33 records milestones 1 to 5 as done, with baseline entries left only for account, seller and admin surfaces. Runtime path home to Vivo Y28 5G to bag to cart to checkout to `/en/order/confirmation` rendered "Mock order confirmed", then seller and admin surfaces rendered. |

Cleanup: browser closed and the dev server stopped after the run.
