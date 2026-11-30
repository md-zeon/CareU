# 0020. Shared design system and tokens standard: rationale

## Context

> ⚠️ Premise note: Scope row 33 says no feature file adds a raw value. The tree already has arbitrary bracket values and a few hand picked palette colors, and some are genuine structural layout values such as table minimum widths. A strict ban would force a large migration before any screen could ship. The right framing is token first, with a short recorded exception list for structural values and a frozen legacy baseline for existing violations.

This standard covers the shared visual base of the Facade prototype. Scope row 33 asks for one token source for color, type, spacing, radius, shadow and states, light and dark themes that hold, shared primitives for grouping, lists, forms and feedback, recorded research, and no raw values in feature files. The initiative around it says frontend changes only, no backend, no new business rules, both locales in parity, and generated components left alone. (basis: scope row 33 and the Prototype UI UX Refinement initiative)

The current base is usable but split. `design.md` says the token source of truth is `app/globals.css` plus the generated Base UI Vega components, and that missing values should be derived rather than added as literals. `app/globals.css` declares semantic colors and a radius scale through Tailwind v4 `@theme inline`, with light values in `:root` and dark values in `.dark`. It has no explicit spacing, shadow or state token families. Shared primitives in `components/storefront/primitives/` cover cards, lists, detail layouts, stacks and grids, while seven generated pieces in `components/ui/` cover buttons, inputs, badges and states. (basis: `design.md`, `app/globals.css`, `components/storefront/primitives/` and `components/ui/`)

Drift appears when screens need a value the base does not name. A small text size becomes `text-[11px]`, a table gets `min-w-[56rem]`, an accent becomes `border-emerald-500/30`, and an overlay uses a calc offset. The admin theme workspace relies on a whitelisted set of CSS token names validated by a sanitizer. Any token redesign that renames or drops those names without updating the whitelist would break an approved prototype capability. The original eight names remain included; spec 0019 later expanded the whitelist to the aligned brand/chrome set. (basis: spec 0019, `lib/mock/platform-admin/content/types.ts` and `lib/store/admin/content-sanitize.ts`)

If the base stays undecided, each refinement row will invent its own values, dark mode will fail unevenly, and the theme preview will keep drifting away from the real screens. The cost of deciding now is a focused lint rule and a staged migration, both confined to the UI prototype.

## Options considered

### Option 1: Documented guidance only

Write the standard in the spec and rely on review. No lint rule and no migration schedule.

**Pros**: Zero tooling work, no risk of a noisy rule, and the fastest path to the next screen.
**Cons**: Drift returns as soon as a screen needs an unnamed value, and the no raw value promise is unenforceable. (basis: the raw value examples already in the tree)

### Option 2: CSS single source with focused lint and gradual migration

Keep `app/globals.css` as the only declaration site, add two token layers with semantic aliases, extend the existing primitives, add a local ESLint rule that fails feature files with a token hint, and migrate surface by surface. Keep the spec 0019 theme workspace whitelist aligned as semantic aliases. (basis: `design.md` token source of truth, spec 0004 practical tokens, spec 0019 theme whitelist)

**Pros**: One source to change, dark mode handled once, existing imports stay stable, and lint makes the rule stick without a new dependency. (basis: Tailwind v4 `@theme inline` already maps CSS custom properties to utilities)
**Cons**: The rule needs tuning, and older surfaces keep some drift until their slice arrives.

### Option 3: JSON token pipeline with generated CSS

Store tokens in a JSON file and generate the CSS custom properties and TypeScript types.

**Pros**: Machine readable tokens and a clean path to other platforms later.
**Cons**: Adds tooling, a build step and a dependency to a frontend only refinement, and creates a second file that must stay in step with generated output. (basis: root `AGENTS.md` library policy and the Facade boundary)

### Option 4: Strict ban with one migration PR

Forbid every raw value and refactor all feature files at once.

**Pros**: Pure result, with no exceptions and no drift left behind.
**Cons**: Large blast radius across storefront, seller and admin, hard to review, and it blocks legitimate table and overlay layouts until every value has a token. (basis: the structural values found in current tables and overlays)

## Rationale

Option 2 fits the forces in this prototype. The Facade phase wants a believable product surface, not a token platform, so a JSON pipeline is out of proportion. The approved header and footer refresh explicitly stays inside the existing Base UI and Tailwind token system, so inventing a new visual system would create churn and conflict. Keeping values in CSS avoids a new dependency and avoids a second source of truth beside the CSS that `design.md` already names. (basis: scope row 33, the approved header and footer refresh design note, `design.md`)

Lint is stronger than review because this is a large codebase with raw values already present. A rule scoped to feature files catches new drift while leaving generated components and the token file alone. The error names the token or primitive to use, which makes the rule teach the standard instead of just blocking work. The structural exception list keeps honest cases such as table minimum widths visible and reviewable, rather than forcing a fake token for a layout constraint. (basis: the current raw value inventory in `rationale.md` evidence)

The spec 0019 theme whitelist stays aligned as aliases because spec 0019 is already in progress and its sanitizer treats that list as a boundary. Renaming or removing names without a lockstep whitelist update would add work to another feature and risk raw CSS injection checks that are already verified. Keeping the whitelist aligned preserves the scoped preview and its history behavior while the semantic layer grows underneath, including the later expanded brand/chrome set. (basis: spec 0019 and `lib/store/admin/content-sanitize.ts`)

Gradual rollout follows the initiative priority of proving the approach on the shared base and one customer path before spreading it. It accepts visible drift in untouched surfaces for a short time, which is cheaper than a big refactor that cannot be reviewed or verified in one pass. (basis: scope initiative priorities and the Facade approach)

### Cross-check resolutions

A read-only review found eight load-bearing gaps. Each was settled before this spec was presented for acceptance.

1. **Enforcement versus migration**: the rule fails new violations immediately but holds a named, frozen legacy baseline that shrinks surface by surface. The scope row 33 "Done when" phrase is read as no new raw values plus the listed exceptions and a cleared baseline. (basis: existing violations in the raw value inventory)
2. **Fallback convention**: every `@theme inline` alias uses `var(--token, <fallback>)`, with the fallback literal recorded per token in the token inventory. Dark declarations stay authoritative in dark mode. (basis: AC-2, AC-6)
3. **Token inventory and alias map**: the canonical token names are enumerated in `index.md` with light, dark and fallback sources, and the spec 0019 theme workspace whitelist is mapped to semantic targets in lockstep. (basis: AC-2, AC-3)
4. **Lint specification**: the rule is named `no-raw-design-values`, matches arbitrary bracket utilities and hand picked palette classes, escapes the locale directory glob, skips generated and token files, and has a fixture test through the existing ESLint `Linter` API. (basis: no new dependency rule)
5. **Exception coverage**: the theme preview fallback values in `components/admin/content/ContentThemeView.tsx` get a named exception. State components use tokens now while behavior stays in row 35. (basis: AC-3, scope row 35)
6. **Research coverage**: four evidence rows were added for customer storefront, browse and account, seller, and admin surfaces so all eight scope audit areas are represented. (basis: AC-8)
7. **Acceptance mapping**: the failure scenario proves AC-5 only, and separate scenarios cover locale behavior, evidence, design reference and rollout. The customer path is named as home to order confirmation, scope rows 36 to 40. (basis: AC-6 to AC-10)
8. **Primitive contract**: the barrel exports a named minimum set including form and feedback wrappers, new wrappers are server rendered by default, and feedback takes translated strings as props. (basis: AC-4, AC-7)

## Research evidence

One compact evidence table, as requested in the scope. Each row records what was inspected and the decision drawn from it. Links are listed in References and are for a human to follow. (basis: the eight audit areas in the scope)

| Area | Evidence | Decision drawn |
|---|---|---|
| Current design system and shared UI (area 1) | `design.md`, `app/globals.css`, `components/storefront/primitives/`, seven generated files in `components/ui/` | CSS is the single source, primitives are extended, generated files are wrapped not edited. (basis: `design.md`, `app/globals.css`) |
| Customer storefront (area 2) | Storefront header, home, browse, cart and state screens in the current tree | One token vocabulary and the shared form and feedback wrappers keep the customer path coherent in both themes. (basis: `components/storefront/`) |
| Browse, search, product, cart, checkout and account (area 3) | Current storefront routes and the prototype account boundary | Dense lists and long Bangla labels need semantic spacing and type rather than per screen literals, with no new checkout policy value. (basis: `app/[locale]/(storefront)/`, scope initiative) |
| Seller onboarding, listings, orders and earnings (area 4) | `components/seller/` and the seller application screen | Seller surfaces consume the same primitives and token names; their business rules are out of scope. (basis: `components/seller/SellerApplicationView.tsx`) |
| Admin dashboard, moderation, finance, support and content (area 5) | `components/admin/` and the theme workspace | Admin surfaces use the same base, and the spec 0019 theme whitelist keeps working through the aligned alias map. (basis: `components/admin/`, spec 0019) |
| Reference products, Aniq storefront and admin, Flannels, Masari Shop | Layout and navigation patterns used as inspiration in the scope | Keep a calm neutral base, compact cards, clear page identity and grouped actions rather than a dramatic new palette. (basis: the four reference links in the scope) |
| Bangladesh first marketplace patterns, Daraz Bangladesh | Marketplace merchandising and dense price and delivery information | Keep spacing and type robust for dense lists, long labels and integer BDT, with no invented policy numbers. (basis: Daraz Bangladesh link in the scope) |
| Usability heuristics, ten heuristics | Visibility of system status and user control in task flows | Forms and feedback primitives carry status and recovery in one place, so each screen need not invent it. (basis: Nielsen Norman Group ten usability heuristics) |
| Ecommerce UX research, Baymard | Shopper friction around forms, choices and feedback | Consistent form and feedback wrappers reduce friction, but no unapproved checkout or refund policy value is introduced. (basis: Baymard Institute ecommerce UX research) |
| WCAG 2.2 AA | Contrast, keyboard reach and labels for interface controls | Token pairs and reachable primitives are required now, while the full conformance walkthrough stays in row 55. (basis: W3C WCAG 2.2, scope row 55) |
| Mobile, tablet and desktop behavior (area 6) | Current responsive primitives and the announcement bar overlay | Semantic spacing and a small exception list cover overlays and tables without inventing breakpoints. (basis: `components/storefront/primitives/`, `app/globals.css`) |
| Visual consistency, typography, spacing and hierarchy (area 7) | Raw values found in feature files, including type sizes, tracking, palette accents and table widths | Token first with a recorded structural exception list, so hierarchy stays consistent without blocking layout work. (basis: raw value inventory below) |
| Perceived performance and Core Web Vitals (area 8) | No new dependency; client JavaScript minimised | Tokens stay in CSS and primitives stay server rendered. The later approved platform theme scope adds one narrow `use client` boundary that subscribes only to the override map and mounts no content store; it is not part of the original token standard hydration claim. (basis: web.dev Core Web Vitals, spec 0019 platform theme scope delta) |

### Raw value inventory

A read only survey of the current tree found the following illustrative patterns. The list is evidence, not a to do list for this spec.

| File | Pattern | Category |
|---|---|---|
| `components/storefront/states/StateBlocks.tsx` | `bg-emerald-500/10 text-emerald-600` | Hand picked state color |
| `components/seller/SellerApplicationView.tsx` | `border-emerald-500/30` | Hand picked accent |
| `components/storefront/header/CartButton.tsx` | `text-[10px]` | Raw type size |
| `components/storefront/cart/CartLineRow.tsx` | `text-[11px]` | Raw type size |
| `components/storefront/home/HomeTrustStrip.tsx` | `tracking-[0.14em]` | Raw tracking |
| `components/storefront/header/SearchAutocomplete.tsx` | `top-[calc(100%+0.5rem)]` | Structural overlay offset |
| `components/admin/catalog/CatalogProductsView.tsx` | `min-w-[56rem]` | Structural table width |
| `components/admin/AdminShell.tsx` | `w-[min(22rem,calc(100vw-2rem))]` | Structural panel width |
| `components/admin/content/ContentThemeView.tsx` | `bg-[var(--card,#fff)]` | Theme preview fallback |
| `app/[locale]/(storefront)/forbidden/page.tsx` | `min-h-[50vh]` | Structural viewport sizing |

### Structural exception list

These are the only raw value families allowed in feature files during the rollout. Each entry names the reason and where it should move when a shared pattern appears. New entries are added by editing this list, with a reason, never silently during a build.

| Exception | Reason | Intended destination |
|---|---|---|
| Minimum widths for dense tables and wide data grids on small screens | A table cannot collapse below its readable content width | A list or table primitive with a documented minimum |
| Calc offsets for popovers, dropdowns and overlay positioning | Position depends on the anchor, not on a design scale | An overlay primitive once one exists |
| Panel and drawer widths bounded by the viewport | Responsive constraints need viewport math | A shell or overlay primitive in row 34 |
| Viewport relative heights for full screen states | A state might legitimately fill the viewport | A state primitive in row 35 |
| Theme preview fallbacks such as `bg-[var(--card,#fff)]` and `text-[var(--foreground,#111827)]` in `components/admin/content/ContentThemeView.tsx` | The scoped preview must keep working with local overrides and keep a safe value when a custom property is missing | A theme preview primitive that reads the canonical aliases and preserves fallback semantics |

State components in `components/storefront/states/` are in scope for token backing and primitive exports. Their behavior rules, deadlines and interaction patterns stay in row 35. Generated `components/ui/` files are outside the rule because the project treats them as generated code. The known `color-mix()` value in `button.tsx` stays as part of generated output. (basis: root `AGENTS.md` rule on generated components)

## References

**Project sources** (verifiable, in this repo):

- `AGENTS.md`: stack, library policy, generated component rule, i18n and prototype constraints.
- `design.md`: design direction and token source of truth.
- `app/globals.css`: current custom properties, `@theme inline` mapping, light and dark declarations.
- `components/storefront/primitives/` and `components/ui/`: current shared and generated components.
- Spec 0004: first practical design tokens and shared state primitives.
- Spec 0019: theme workspace whitelist, sanitizer and scoped preview.
- `docs/scope/scope.md`: row 33, the refinement initiative, its eight audit areas and verified links.

**Practices and standards**:

- Tailwind v4 theme variables mapped from CSS custom properties.
- Ten usability heuristics for task based review.
- Baymard Institute ecommerce UX research.
- WCAG 2.2 AA for accessibility conformance.
- Core Web Vitals for public page performance.

**Links** (web verified in the scope, reused here without a new fetch):

- W3C WCAG 2.2 | https://www.w3.org/TR/WCAG22/
- web.dev Core Web Vitals | https://web.dev/articles/vitals
- Nielsen Norman Group ten usability heuristics | https://www.nngroup.com/articles/ten-usability-heuristics/
- Baymard Institute ecommerce UX research | https://baymard.com/
- Aniq UI fashion storefront demo | https://ecommerce-clothes-1.aniq-ui.com/en/
- Aniq UI ecommerce admin dashboard demo | https://ecommerce-clothes-1-admin.aniq-ui.com/en/dashboard
- Flannels | https://www.flannels.com/
- Masari Shop | https://www.masarishop.com/
- Daraz Bangladesh | https://www.daraz.com.bd/
