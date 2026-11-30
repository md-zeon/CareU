# 0020. Shared design system and tokens standard

**Date**: 2026-11-29
**Status**: In Progress
**Scope row**: 33

## Summary

This decision makes `app/globals.css` the one place where color, type, spacing, radius, shadow and state values are declared. Feature files read those values through Tailwind utilities and shared primitives instead of writing their own literals. A focused ESLint rule enforces the standard, and a short recorded exception list covers genuine structural layout cases. The rollout proves the shared base and one customer path first, then carries the same language into seller and admin screens.

## Requirements

**User stories**:

- As a builder, I want one token source and shared primitives so I can build a screen without inventing values.
- As a reviewer, I want light and dark themes to hold so I can judge the prototype without visual noise.
- As a teammate working in Bangla and English, I want type and spacing to survive longer strings so both locales stay usable.
- As an engineer maintaining the prototype, I want lint to catch raw values so the standard does not drift after a few screens.

**Acceptance criteria** (the contract, each criterion is independently checkable):

- **AC-1**: `app/globals.css` is the only declaration site for canonical color, type, spacing, radius, shadow and state token values used by product surfaces. No feature file, TypeScript token object or JSON file becomes a second source for styling. The spec 0019 prototype keeps a narrow fixture snapshot for restore and platform-scope comparison; it is not a UI token source and does not change CSS values.
- **AC-2**: Every token in the inventory under **Standard definition > Token inventory** has a light declaration in `:root`, a dark declaration in `.dark` or an explicit theme invariant note, and a declared fallback using the fallback convention in that section. The completeness check in `token-audit.md` passes in both themes.
- **AC-3**: The theme tokens used by the spec 0019 admin theme workspace stay valid and aligned with this spec. The whitelist includes the original eight names (`--background`, `--foreground`, `--primary`, `--primary-foreground`, `--accent`, `--muted`, `--card`, `--radius`) and the expanded brand/chrome set defined by spec 0019: surfaces, brand/emphasis, chrome/forms, sidebar, and radius tokens. Each whitelisted token resolves to a canonical semantic token declared in `app/globals.css`, the whitelist and sanitizer stay in lockstep across spec 0019 and spec 0020, and injected CSS stays inside the locale theme scope. Canonical light values are omitted from that scope so `.dark` remains authoritative for uncustomized tokens.
- **AC-4**: Shared primitives cover grouping, lists, forms, feedback and layout. The barrel exports at least the named minimum set in **Standard definition > Primitive contract**. Feature files import them from `components/storefront/primitives`, and `components/ui/` stays generated with thin wrappers where needed. Form primitives use a native `<label htmlFor>` and slot generated `components/ui/input`; a generated label wrapper may be added later through the normal UI component workflow.
- **AC-5**: Feature files contain no raw color, type size, spacing, radius or shadow literal, except entries in the named legacy baseline and the structural exceptions in `rationale.md`. The `no-raw-design-values` rule in `eslint.config.mjs` reports an error with the token or primitive to use, and only those recorded exceptions pass.
- **AC-6**: Shared primitives hold at small widths when Bangla strings grow, and every token consumer keeps a safe value when a custom property is missing.
- **AC-7**: No new dependency, no backend change and no persona gate change. New wrappers are server rendered by default; the one approved exception is the narrow locale theme scope, a single `use client` boundary that subscribes only to the theme override map and mounts no content store. Feedback primitives take translated strings as props. User facing strings remain in next-intl for both locales.
- **AC-8**: `rationale.md` records compact evidence and a decision for all eight audit areas in the scope, including customer storefront, browse and account, seller and admin surfaces, alongside the current system, the four reference products, Daraz Bangladesh, usability heuristics and WCAG 2.2 AA.
- **AC-9**: `design.md` keeps its role as a short direction note, and its token section points to `app/globals.css` and this spec.
- **AC-10**: Rollout migrates the shared base and one complete customer path, home to order confirmation as listed in scope rows 36 to 40, before seller and admin surfaces, so the pattern is proven before it spreads.

## Decision

**Chosen option**: Option 2, CSS single source with focused lint enforcement and gradual migration.

Declare tokens once in `app/globals.css`, expose them through Tailwind v4, consume them through the existing primitives barrel, and fail lint when a feature file introduces a raw value. Keep the spec 0019 theme workspace whitelist aligned with canonical tokens so the prototype theme workspace continues to work as its scope expands.

**Implementation skills**: no project skill applies to this standard, and no implementation skill was used in the design. Follow root `AGENTS.md` for server and client boundaries, next-intl usage, integer BDT and prototype constraints.

## Standard definition

**Canonical pattern**:

```css
/* app/globals.css: the only declaration site */
@theme inline {
  --color-surface: var(--surface, oklch(1 0 0));
  --radius-card: var(--radius-lg, 0.625rem);
}

:root {
  --surface: oklch(1 0 0);
  --radius: 0.625rem;
  --radius-lg: var(--radius, 0.625rem);
}
.dark { --surface: oklch(0.145 0 0); }
```

**Fallback convention**: every `@theme inline` alias reads its semantic custom property through `var(--token, <fallback>)`. The fallback literal is the theme neutral safe value recorded in the inventory below. It applies only when the property is absent; `.dark` declarations remain authoritative in dark mode.

```tsx
import { CardShell, CardContent, Stack } from "@/components/storefront/primitives";

export function ExampleCard({ children }: { children: React.ReactNode }) {
  return (
    <CardShell>
      <CardContent>
        <Stack>{children}</Stack>
      </CardContent>
    </CardShell>
  );
}
```

**Token inventory**:

| Family | Canonical tokens | Light source | Dark source | Fallback |
|---|---|---|---|---|
| Color, surfaces | `--background`, `--card`, `--popover`, `--sidebar`, and their foregrounds `--foreground`, `--card-foreground`, `--popover-foreground`, `--sidebar-foreground` | `:root` in `app/globals.css` | `.dark` in `app/globals.css` | `oklch(1 0 0)` for surfaces, `oklch(0.145 0 0)` for foregrounds |
| Color, brand and emphasis | `--primary`, `--primary-foreground`, `--secondary`, `--secondary-foreground`, `--accent`, `--accent-foreground`, `--muted`, `--muted-foreground` | `:root` | `.dark` | `oklch(0.205 0 0)` for filled tokens, `oklch(0.985 0 0)` for foregrounds |
| Color, feedback and lines | `--destructive`, `--ring`, `--input`, `--border`, `--chart-1` to `--chart-5` | `:root` | `.dark` | `oklch(0.577 0.245 27.325)` for `--destructive`, `oklch(0.708 0 0)` for `--ring` |
| Color, sidebar | `--sidebar-primary`, `--sidebar-primary-foreground`, `--sidebar-accent`, `--sidebar-accent-foreground`, `--sidebar-border`, `--sidebar-ring` | `:root` | `.dark` | Mirror the matching base token fallback |
| Type | `--font-sans`, `--font-mono`, `--font-heading` mapped in `@theme inline` | Theme invariant, inherited in both themes | Same declarations as light | `ui-sans-serif, system-ui, sans-serif` |
| Spacing | Tailwind v4 spacing scale, consumed by utility name, with no feature file overrides | Theme invariant | Theme invariant | Tailwind v4 built-in scale |
| Radius | `--radius` and derived `--radius-sm` to `--radius-4xl` in `@theme inline` | `:root`, `--radius: 0.625rem` | Same value, declared in `.dark` | `0.625rem` for the base scale |
| Shadow | Tailwind v4 shadow utilities mapped in `@theme inline`, with no feature file overrides | Theme invariant | Theme invariant | Tailwind v4 built-in shadow scale |
| States | `--destructive`, `--ring`, `--accent`, `--muted` plus token backed opacity utilities | `:root` | `.dark` | Use the recorded fallback of the underlying color token |

Only the token names in this table are canonical. Families supplied by Tailwind v4 built-ins are consumed by utility name, and `app/globals.css` remains the only file that may map or override them.

**Theme alias map**:

The spec 0019 admin theme workspace whitelist is aligned with this spec. It includes the original eight names and the expanded brand/chrome token set below. Semantic feedback, chart, and font tokens remain outside simple pickers unless explicitly added by a later spec.

| Theme name from spec 0019 | Semantic target | Declaration |
|---|---|---|
| `--background`, `--foreground` | App surface and primary text | `:root` and `.dark`, mapped in `@theme inline` |
| `--card`, `--card-foreground` | Card surface and text | `:root` and `.dark`, mapped in `@theme inline` |
| `--popover`, `--popover-foreground` | Popover surface and text | `:root` and `.dark`, mapped in `@theme inline` |
| `--primary`, `--primary-foreground` | Brand fill and text | `:root` and `.dark`, mapped in `@theme inline` |
| `--secondary`, `--secondary-foreground` | Secondary fill and text | `:root` and `.dark`, mapped in `@theme inline` |
| `--accent`, `--accent-foreground` | Accent surface and text | `:root` and `.dark`, mapped in `@theme inline` |
| `--muted`, `--muted-foreground` | Muted surface and text | `:root` and `.dark`, mapped in `@theme inline` |
| `--border`, `--input`, `--ring` | Borders, inputs, focus ring | `:root` and `.dark`, mapped in `@theme inline` |
| `--sidebar`, `--sidebar-foreground` | Sidebar surface and text | `:root` and `.dark`, mapped in `@theme inline` |
| `--sidebar-primary`, `--sidebar-primary-foreground` | Sidebar brand fill and text | `:root` and `.dark`, mapped in `@theme inline` |
| `--sidebar-accent`, `--sidebar-accent-foreground` | Sidebar accent and text | `:root` and `.dark`, mapped in `@theme inline` |
| `--sidebar-border`, `--sidebar-ring` | Sidebar border and focus ring | `:root` and `.dark`, mapped in `@theme inline` |
| `--radius` | Base radius scale | `:root` and `.dark`, derived radii in `@theme inline` |

The whitelist in `lib/mock/platform-admin/content/types.ts` and the sanitizer in `lib/store/admin/content-sanitize.ts` must keep these exact names in lockstep with spec 0019. Aliases are declared in `app/globals.css`; no second token source is introduced.

**Primitive contract**:

The barrel at `components/storefront/primitives/index.ts` stays the import path. The minimum exported set is:

- Grouping and layout: `PageContainer`, `PageHeader`, `Section`, `CardShell`, `CardHeader`, `CardContent`, `Stack`, `ResponsiveGrid`.
- Lists and details: `ListShell`, `ListItem`, `DetailShell`.
- Forms: `FormField` and `InlineHint` taking translated strings as props. `FormField` renders a native `<label htmlFor>` and slots the generated `components/ui/input` (or another control) as its child; a generated `components/ui/label` wrapper is deferred until added through the normal shadcn/Base UI generation path.
- Feedback: `SuccessState` plus the existing state blocks where they are token backed, taking translated strings as props.

New wrappers are server rendered by default and do not add `"use client"` without a separate decision in row 35. Generated `components/ui/` files are wrapped, never hand edited.

**Replaces**:

- Arbitrary bracket utilities in feature files such as `text-[11px]`, `tracking-[0.14em]` and `min-w-[56rem]`.
- Per surface palettes and hand picked accent colors such as `border-emerald-500/30`.
- A second token object in TypeScript or a JSON token file maintained beside the CSS.
- Hand editing generated `components/ui/` files to force token use.

**Enforcement**:

A local rule named `no-raw-design-values` lives in `eslint.config.mjs` and uses the existing ESLint dependency. It scans feature files only: the escaped locale directory glob, `components/storefront/**` except primitives, `components/seller/**` and `components/admin/**`. It skips `components/ui/`, `app/globals.css`, the primitives folder, `design.md` and this spec directory. It matches arbitrary bracket utilities that encode color, type size, spacing, radius or shadow, and hand picked palette classes such as `border-emerald-500/30`. It fails with an error that names the token or primitive to use.

Because the current tree already contains violations, the rule uses a named legacy baseline in `eslint/no-raw-design-values.mjs`: a frozen file list that is allowed to keep its current values and shrinks as each surface migrates. New violations outside that list and outside the structural exception list fail immediately. A regression fixture test drives the rule through the existing ESLint `Linter` API, so enforcement has a permanent test rather than a manual check. The structural exception list lives in `rationale.md`.

**Rollout**:

Shared base and one complete customer path, home to order confirmation, first, then seller and admin surfaces. No big bang refactor. New feature files follow the rule from the first commit of the rollout. The legacy baseline is frozen when the rule lands and is cleared surface by surface until it is empty. The scope row 33 "Done when" phrase is read as no new raw values plus the listed exceptions, with the legacy baseline cleared by surface.

**Exceptions**:

Structural values only, listed in `rationale.md`, plus the named legacy baseline and the theme preview fallback exception recorded there. Generated `components/ui/` files sit outside the rule by design and get wrapped rather than edited.

**Value sourcing**:

| Value | Source |
|---|---|
| Raw token value and type scale | `:root` in `app/globals.css` |
| Dark token value | `.dark` in `app/globals.css` |
| Fallback literal for each alias | Fallback column of the token inventory above |
| Tailwind utility mapped to a token | `@theme inline` in `app/globals.css` |
| Theme workspace whitelist used by spec 0019 | `lib/mock/platform-admin/content/types.ts`, `lib/store/admin/content-sanitize.ts`, and the alias map above |
| Primitive component used by a feature file | `components/storefront/primitives/` barrel and primitive contract above |
| Raw value exception decision | `rationale.md` exception list |
| Frozen legacy violations allowed during migration | `legacyBaseline` in `eslint/no-raw-design-values.mjs` |
| Lint fixture and rule name | `no-raw-design-values` in `eslint.config.mjs` with its fixture test |
| Token completeness record | `docs/specs/0020-shared-design-system-tokens/token-audit.md`, produced during implementation |
| Research evidence and decision | `rationale.md` research evidence table |
| User facing label | `lib/i18n/messages/en.json` and `bn.json` |

**Security model**:

This is a prototype standard. The local browser only theme store remains as it is; this standard adds no new server side token write path and no new server side effect. Persona gates, the sign in required screens and the super admin only theme apply gate stay exactly as they are. Injected theme CSS remains inside the scoped preview wrapper. Full accessibility conformance is recorded in row 55, while this standard only requires token pairs and reachable primitives.

**Critical test scenarios**:

- Happy path: a builder composes a screen from the primitives barrel using token backed utilities only, and lint passes with no raw value report, verifies **AC-1**, **AC-4**, **AC-5**.
- Theme case: each token in the inventory resolves to a light value or an explicit invariant note, a dark value or the same note, and the recorded fallback, and the eight theme names still validate in the admin workspace, verifies **AC-2**, **AC-3**.
- Failure case: a feature file adds `text-[11px]` or `border-emerald-500/30`, lint fails with a token hint, a listed structural exception passes with its recorded reason, and a frozen baseline file keeps its current values until its surface migrates, verifies **AC-5**.
- Locale case: a long Bangla label in a form and feedback primitive stays inside its card at a phone width, and translated props render in both locales, verifies **AC-6**, **AC-7**.
- Boundary case: a raw CSS theme preview is applied and no declaration escapes the scoped wrapper, verifies **AC-3**, **AC-7**.
- Evidence case: the research table covers all eight scope audit areas and `design.md` points at `app/globals.css` and spec 0020, verifies **AC-8**, **AC-9**.
- Rollout case: the shared base and the home to order confirmation path are migrated before seller and admin, with the baseline entries for those surfaces removed and recorded in the scope milestone state, verifies **AC-10**.

## Build plan

- [x] Define canonical tokens, theme alias map, fallback convention, and primitive contract in `app/globals.css` and this spec.
- [x] Add `no-raw-design-values` ESLint rule, frozen legacy baseline, structural exceptions, and fixture tests.
- [x] Move form and feedback primitives into the shared barrel and keep old state paths as thin aliases.
- [x] Migrate the shared base and the customer home to order confirmation path to token backed primitives.
- [ ] Clear remaining legacy baseline entries as account, seller, and admin surfaces migrate (rows 41, 43, 44, 48, 50, 51, 52, 53).
- [ ] Reconfirm verification evidence when baseline or enforcement scope changes.

Status remains **In Progress** while the frozen legacy baseline and rollout work remain.

## Consequences

**Positive**:

- Screens across storefront, seller and admin share one visual language, so a reviewer can judge the product rather than each page.
- Dark mode stops depending on per screen guesses, and the admin theme workspace keeps its approved capability.
- Lint makes the standard cheap to keep, instead of relying on a checklist that nobody reads.

**Negative / tradeoffs**:

- The gradual migration leaves frozen legacy violations in place until their surface is reached, so lint debt must be tracked to zero.
- The ESLint rule needs care so it does not flag legitimate layout values or generated components.
- Adding forms and feedback primitives means more shared code to maintain before the backend work resumes.

**Neutral**:

- Generated `components/ui/` files stay untouched, with wrappers carrying the project vocabulary.
- No dependency, environment variable or schema change is introduced.

## Follow-up

- [ ] Row 34 owns shells and navigation, so any shell change found during migration is recorded there rather than folded into this standard.
- [ ] Row 35 owns state behavior and interaction feedback patterns. This spec covers token backing for state components and their primitive home, not their behavior rules.
- [ ] Row 55 owns the full WCAG 2.2 AA conformance check, including contrast measurement and assistive technology walkthroughs.
- [ ] Row 56 owns the bilingual parity pass, including wider Bangla text in dense tables and navigation.
- [ ] Review the structural exception list and the legacy baseline each time a new arbitrary value is requested, and move recurring values into a token or primitive.

## Rationale

Reasoning, options considered and research evidence: see [rationale.md](rationale.md).
