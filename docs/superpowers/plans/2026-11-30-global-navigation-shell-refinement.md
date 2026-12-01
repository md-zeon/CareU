# Global navigation and shell refinement

Build to `docs/specs/0021-global-navigation-shell-refinement/index.md`.

## Milestone 1: shared navigation contract
- [x] Registry types, baseline, groups, labels, schemas, resolver and active state
- [x] NavLabel and bilingual Navigation namespace
- [x] Registry, resolver and active state tests

## Milestone 2: browser only presentation config
- [x] Versioned store, draft, publish, reset, activity and validation
- [x] Mounted bridge and platform admin gate
- [x] Config store tests

## Milestone 3: command palette
- [x] Generated Dialog through shadcn
- [x] Local search, grouping, gating and search link helper
- [x] CommandPalette wrapper and lazy panel with keyboard and ARIA rules
- [x] Palette tests

## Milestone 4: storefront shell
- [x] Mount CommandPalette in storefront header
- [x] Move storefront links and active state onto the resolver
- [x] Click first mega menu with Escape and focus return
- [x] Announcement bar, header, mobile drawer and footer refinement
- [x] Skip link, sticky compact state and shared breadcrumb
- [x] Run focused checks

## Milestone 5: seller and admin shells
- [x] Move seller shell onto resolver and shared breadcrumb
- [x] Move admin shell onto resolver and shared breadcrumb
- [x] Preserve persona switcher and prototype gates
- [x] Run focused checks

## Milestone 6: admin Navigation editor
- [x] Add Navigation section to admin content workspace
- [x] Bilingual list editing, preview, reason, publish, history and reset
- [x] Mount the navigation store provider at the editor boundary
- [x] Run focused checks

## Milestone 7: verification pass
- [x] Add breadcrumbs tests
- [x] Complete bilingual, responsive, accessibility, token and boundary pass
- [x] Run lint, typecheck, full test suite and build
- [x] Run check verify across three areas, both locales, keyboard and focus states
- [x] Emit AC derived verify steps and save them to the spec verify file
