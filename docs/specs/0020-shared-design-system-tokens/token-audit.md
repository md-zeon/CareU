# Token audit — spec 0020 · 2026-11-29

`app/globals.css` is the only declaration site. This audit records every family in the [token inventory](index.md#token-inventory) with its light value, dark value or explicit theme invariant, and the fallback literal used by its `@theme inline` alias. Values are copied from the CSS; this file is a record, not a second source.

## Completeness check

- [x] Every semantic color custom property is declared in `:root` and `.dark`.
- [x] Every `@theme inline` color alias reads `var(--token, <fallback>)`, so a missing property still has a safe value.
- [x] Type, spacing and built-in shadow families are marked as theme invariants instead of inventing a second declaration site.
- [x] The spec 0019 theme workspace whitelist tokens remain declared in both themes and keep their alias targets, including the original eight names and the expanded brand/chrome set.
- [x] `tests/platform-admin-content-prototype.test.ts` asserts theme whitelist declarations and keeps the scoped preview boundary; `tests/no-raw-design-values.test.ts` asserts fallbacks and structural exceptions.

## Color: surfaces

| Token / utility alias | `:root` | `.dark` | Fallback |
|---|---|---|---|
| `--background` → `--color-background` | `oklch(1 0 0)` | `oklch(0.145 0 0)` | `oklch(1 0 0)` |
| `--foreground` → `--color-foreground` | `oklch(0.145 0 0)` | `oklch(0.985 0 0)` | `oklch(0.145 0 0)` |
| `--card` → `--color-card` | `oklch(1 0 0)` | `oklch(0.205 0 0)` | `oklch(1 0 0)` |
| `--card-foreground` → `--color-card-foreground` | `oklch(0.145 0 0)` | `oklch(0.985 0 0)` | `oklch(0.145 0 0)` |
| `--popover` → `--color-popover` | `oklch(1 0 0)` | `oklch(0.205 0 0)` | `oklch(1 0 0)` |
| `--popover-foreground` → `--color-popover-foreground` | `oklch(0.145 0 0)` | `oklch(0.985 0 0)` | `oklch(0.145 0 0)` |
| `--sidebar` → `--color-sidebar` | `oklch(0.985 0 0)` | `oklch(0.205 0 0)` | `oklch(0.985 0 0)` |
| `--sidebar-foreground` → `--color-sidebar-foreground` | `oklch(0.145 0 0)` | `oklch(0.985 0 0)` | `oklch(0.145 0 0)` |

## Color: brand and emphasis

| Token / utility alias | `:root` | `.dark` | Fallback |
|---|---|---|---|
| `--primary` → `--color-primary` | `oklch(0.511 0.086 186.391)` | `oklch(0.785 0.133 181.912)` | `oklch(0.511 0.086 186.391)` |
| `--primary-foreground` → `--color-primary-foreground` | `oklch(0.985 0 0)` | `oklch(0.205 0 0)` | `oklch(0.985 0 0)` |
| `--secondary` → `--color-secondary` | `oklch(0.97 0 0)` | `oklch(0.269 0 0)` | `oklch(0.97 0 0)` |
| `--secondary-foreground` → `--color-secondary-foreground` | `oklch(0.205 0 0)` | `oklch(0.985 0 0)` | `oklch(0.205 0 0)` |
| `--accent` → `--color-accent` | `oklch(0.976 0.014 180.72)` | `oklch(0.30 0.045 188)` | `oklch(0.976 0.014 180.72)` |
| `--accent-foreground` → `--color-accent-foreground` | `oklch(0.386 0.059 188.416)` | `oklch(0.985 0 0)` | `oklch(0.386 0.059 188.416)` |
| `--muted` → `--color-muted` | `oklch(0.97 0 0)` | `oklch(0.269 0 0)` | `oklch(0.97 0 0)` |
| `--muted-foreground` → `--color-muted-foreground` | `oklch(0.556 0 0)` | `oklch(0.708 0 0)` | `oklch(0.556 0 0)` |

Primary/accent/ring defaults use a calm teal brand palette (CareU default, super-admin theme-customizable). The `@theme inline` fallbacks mirror the light default so a missing custom property still resolves to a safe branded value; `:root` and `.dark` declarations override those fallbacks in normal operation.

## Color: feedback, lines and semantic extensions

| Token / utility alias | `:root` | `.dark` | Fallback |
|---|---|---|---|
| `--destructive` → `--color-destructive` | `oklch(0.577 0.245 27.325)` | `oklch(0.704 0.191 22.216)` | `oklch(0.577 0.245 27.325)` |
| `--ring` → `--color-ring` | `oklch(0.511 0.086 186.391)` | `oklch(0.785 0.133 181.912)` | `oklch(0.511 0.086 186.391)` |
| `--input` → `--color-input` | `oklch(0.922 0 0)` | `oklch(1 0 0 / 15%)` | `oklch(0.922 0 0)` |
| `--border` → `--color-border` | `oklch(0.922 0 0)` | `oklch(1 0 0 / 10%)` | `oklch(0.922 0 0)` |
| `--chart-1` → `--color-chart-1` | `oklch(0.87 0 0)` | `oklch(0.87 0 0)` | `oklch(0.556 0 0)` |
| `--chart-2` → `--color-chart-2` | `oklch(0.556 0 0)` | `oklch(0.556 0 0)` | `oklch(0.556 0 0)` |
| `--chart-3` → `--color-chart-3` | `oklch(0.439 0 0)` | `oklch(0.439 0 0)` | `oklch(0.556 0 0)` |
| `--chart-4` → `--color-chart-4` | `oklch(0.371 0 0)` | `oklch(0.371 0 0)` | `oklch(0.556 0 0)` |
| `--chart-5` → `--color-chart-5` | `oklch(0.269 0 0)` | `oklch(0.269 0 0)` | `oklch(0.556 0 0)` |
| `--success` → `--color-success` | `oklch(0.6 0.12 155)` | `oklch(0.75 0.13 155)` | `oklch(0.6 0.12 155)` |
| `--success-surface` → `--color-success-surface` | `oklch(0.96 0.02 155)` | `oklch(0.28 0.05 155)` | `oklch(0.96 0.02 155)` |
| `--warning` → `--color-warning` | `oklch(0.68 0.14 75)` | `oklch(0.8 0.13 75)` | `oklch(0.68 0.14 75)` |
| `--warning-surface` → `--color-warning-surface` | `oklch(0.97 0.03 75)` | `oklch(0.28 0.05 75)` | `oklch(0.97 0.03 75)` |
| `--info` → `--color-info` | `oklch(0.58 0.13 250)` | `oklch(0.78 0.12 250)` | `oklch(0.58 0.13 250)` |
| `--info-surface` → `--color-info-surface` | `oklch(0.96 0.02 250)` | `oklch(0.28 0.05 250)` | `oklch(0.96 0.02 250)` |

The success, warning and info pairs replace hand picked palette classes in feedback and state primitives while keeping one declaration site.

## Color: sidebar

| Token / utility alias | `:root` | `.dark` | Fallback |
|---|---|---|---|
| `--sidebar-primary` → `--color-sidebar-primary` | `oklch(0.511 0.086 186.391)` | `oklch(0.785 0.133 181.912)` | `oklch(0.511 0.086 186.391)` |
| `--sidebar-primary-foreground` → `--color-sidebar-primary-foreground` | `oklch(0.985 0 0)` | `oklch(0.205 0 0)` | `oklch(0.985 0 0)` |
| `--sidebar-accent` → `--color-sidebar-accent` | `oklch(0.976 0.014 180.72)` | `oklch(0.30 0.045 188)` | `oklch(0.976 0.014 180.72)` |
| `--sidebar-accent-foreground` → `--color-sidebar-accent-foreground` | `oklch(0.386 0.059 188.416)` | `oklch(0.985 0 0)` | `oklch(0.386 0.059 188.416)` |
| `--sidebar-border` → `--color-sidebar-border` | `oklch(0.922 0 0)` | `oklch(1 0 0 / 10%)` | `oklch(0.922 0 0)` |
| `--sidebar-ring` → `--color-sidebar-ring` | `oklch(0.511 0.086 186.391)` | `oklch(0.785 0.133 181.912)` | `oklch(0.511 0.086 186.391)` |

## Type

| Token / utility alias | `:root` | `.dark` | Fallback |
|---|---|---|---|
| `--font-sans` | Theme invariant via `next/font` variables `--font-inter` and `--font-hind-siliguri` | Same declaration | `var(--font-inter, ui-sans-serif), var(--font-hind-siliguri, ui-sans-serif), ui-sans-serif, system-ui, sans-serif` |
| `--font-mono` | Theme invariant; uses `--font-geist-mono` when that variable is provided, otherwise falls back | Same declaration | `var(--font-geist-mono, ui-monospace), ui-monospace, SFMono-Regular, monospace` |
| `--font-heading` → `--font-sans` | Theme invariant | Same declaration | Resolves through `--font-sans` |
| `--font-size-micro` → `--text-micro` | `0.6875rem` | `0.6875rem` | `0.6875rem` |
| `--font-size-nano` → `--text-nano` | `0.625rem` | `0.625rem` | `0.625rem` |
| `--tracking-label-value` → `--tracking-label` | `0.14em` | `0.14em` | `0.14em` |
| `--tracking-display-value` → `--tracking-display` | `0.18em` | `0.18em` | `0.18em` |

`--text-micro` and `--text-nano` replace raw 11px and 10px utilities. `--tracking-label` and `--tracking-display` replace raw tracking brackets.

## Spacing

| Family | `:root` | `.dark` | Fallback |
|---|---|---|---|
| Tailwind v4 spacing scale | Theme invariant; consumed by utility name | Same declaration | Tailwind v4 built-in scale |

Feature files use scale utilities such as `gap-4` or `p-6`. The named exceptions are dense table minimum widths, viewport math and overlay offsets recorded in [rationale.md](rationale.md#structural-exception-list).

## Radius

| Token / utility alias | `:root` | `.dark` | Fallback |
|---|---|---|---|
| `--radius` | `0.625rem` | `0.625rem` | `0.625rem` |
| `--radius-sm` | `calc(var(--radius, 0.625rem) * 0.6)` | Same derived value | `0.625rem` base |
| `--radius-md` | `calc(var(--radius, 0.625rem) * 0.8)` | Same derived value | `0.625rem` base |
| `--radius-lg` | `var(--radius, 0.625rem)` | Same derived value | `0.625rem` |
| `--radius-xl` | `calc(var(--radius, 0.625rem) * 1.4)` | Same derived value | `0.625rem` base |
| `--radius-2xl` | `calc(var(--radius, 0.625rem) * 1.8)` | Same derived value | `0.625rem` base |
| `--radius-3xl` | `calc(var(--radius, 0.625rem) * 2.2)` | Same derived value | `0.625rem` base |
| `--radius-4xl` | `calc(var(--radius, 0.625rem) * 2.6)` | Same derived value | `0.625rem` base |

All derived values come from `--radius`; changing the base changes the scale in both themes.

## Shadow

| Token / utility alias | `:root` | `.dark` | Fallback |
|---|---|---|---|
| Tailwind v4 shadow utilities | Theme invariant; consumed by utility name | Same declaration | Tailwind v4 built-in shadow scale |
| `--shadow-overlay-value` → `--shadow-overlay` | `0 10px 15px -3px oklch(0 0 0 / 0.1), 0 4px 6px -4px oklch(0 0 0 / 0.1)` | `0 10px 15px -3px oklch(0 0 0 / 0.4), 0 4px 6px -4px oklch(0 0 0 / 0.4)` | Light overlay value |

`shadow-overlay` replaces the hand written overlay shadow in the announcement focus state.

## States

| Family | `:root` | `.dark` | Fallback |
|---|---|---|---|
| `--destructive`, `--ring`, `--accent`, `--muted` | Values listed in the brand and feedback tables | Values listed in the brand and feedback tables | Underlying token fallback |
| Token-backed opacity utilities such as `bg-destructive/10`, `border-success/30` and `outline-ring/50` | Theme invariant; alpha is applied by Tailwind to the canonical token | Same declaration | Underlying token fallback |

No feature file writes a raw alpha hex or hand picked state palette; the state primitives in `components/storefront/primitives/` consume these tokens directly.

## Notes

- Fallback values in this audit are copied from `app/globals.css` `@theme inline` declarations. Where a fallback differs from the general family fallback listed in `index.md` (for example `--sidebar` uses `oklch(0.985 0 0)` and `--muted-foreground` uses `oklch(0.985 0 0)`), the CSS declaration is the recorded value and the spec inventory should be reconciled if the token contract changes.
- `--font-geist-mono` is not declared as a CSS custom property in `app/globals.css`; the mono alias falls back through `var(--font-geist-mono, ui-monospace)` and then system monospace fonts.

## Theme alias map check

Spec 0019 theme workspace whitelist (aligned with spec 0020). All names below are declared in `:root` and `.dark` and mapped in `@theme inline`.

| Name from spec 0019 | Semantic target | `:root` | `.dark` |
|---|---|---|---|
| `--background`, `--foreground` | App surface and primary text | Declared | Declared |
| `--card`, `--card-foreground` | Card surface and text | Declared | Declared |
| `--popover`, `--popover-foreground` | Popover surface and text | Declared | Declared |
| `--primary`, `--primary-foreground` | Brand fill and text | Declared | Declared |
| `--secondary`, `--secondary-foreground` | Secondary fill and text | Declared | Declared |
| `--accent`, `--accent-foreground` | Accent surface and text | Declared | Declared |
| `--muted`, `--muted-foreground` | Muted surface and text | Declared | Declared |
| `--border`, `--input`, `--ring` | Border, input, focus ring | Declared | Declared |
| `--sidebar`, `--sidebar-foreground` | Sidebar surface and text | Declared | Declared |
| `--sidebar-primary`, `--sidebar-primary-foreground` | Sidebar brand fill and text | Declared | Declared |
| `--sidebar-accent`, `--sidebar-accent-foreground` | Sidebar accent and text | Declared | Declared |
| `--sidebar-border`, `--sidebar-ring` | Sidebar border and focus ring | Declared | Declared |
| `--radius` | Base radius scale | Declared | Declared |

The whitelist in `lib/mock/platform-admin/content/types.ts` and the sanitizer in `lib/store/admin/content-sanitize.ts` must stay in lockstep with this list. `components/admin/content/ContentThemeView.tsx` applies them only to its scoped preview wrapper.
