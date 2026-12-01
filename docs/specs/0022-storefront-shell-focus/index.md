# 0022. Focused storefront shell redesign

**Date**: 2026-11-30  
**Status**: Accepted  
**Scope**: Follow-up refinement to row 34; no new roadmap row  
**Verification**: `verify.md` recorded the 2026-12-01 command and browser evidence  
**Amends**: `0021-global-navigation-shell-refinement` AC-7 and its verification notes

## Summary

Refine the storefront shell around the defects a reviewer sees immediately: the account area disagrees with the prototype persona, two controls look like search, the palette speaks developer language, the mobile header and drawer feel cramped and layered, the prototype panel dominates small screens, and the footer is a long wall of links. This is a narrow, incumbent-preserving redesign. The token system, registry, persona gates, mock data, both locales, integer BDT, and every public route stay intact. No backend, schema, auth, payment, stock, order, or real write path changes.

## Root causes

1. **Persona mismatch**: `AccountArea` reads the real Better Auth session through `getCurrentUser()`; `PrototypeAccessSwitcher` reads a separate browser-only prototype session. Switching to “Signed in customer” changes the floating chip but not the header, so `Sign in / Register` remains.
2. **Duplicate search controls**: the desktop header renders the real `SearchBar` input and a `CommandPalette` button labelled `Search and jump`. Both read as search entry points.
3. **Developer wording**: `Navigation.palette.title` is `Command palette` and `trigger` is `Search and jump`; neither is shopper language.
4. **Header crowding**: announcement bar, sticky header, category nav, locale switcher, palette trigger, utility links, wishlist, cart, account, and the floating prototype chip all compete for attention.
5. **Mobile drawer**: the current left slide-in sheet uses a generic header and a long stacked list. Research favours categories first, a visible close control, and short, thumb-reachable sheet interactions.
6. **Footer length**: at 390px the footer measures about 829px tall, with five stacked groups, trust bullets, and generous padding.
7. **Prototype panel**: the open panel can occupy up to `80vh`, which overwhelms phone screens and persists between visits.

### Guideline audit defects to absorb

- `AnnouncementBar.tsx`: hardcoded English fallback copy, no pause/stop control for the autoplay rotation, and reduced motion leaves only the first message visible in a clipped viewport.
- `MegaMenu.tsx`: `group-hover:scale-105` lacks a reduced-motion variant; price values lack `tabular-nums`; menu headings start at `h3` and lack balance/pretty wrapping.
- `SearchAutocomplete.tsx`: highlighted suggestions are not announced through `aria-activedescendant`; a static id is reused by desktop and future mobile instances; focus relies only on background change.
- `DrawerPanel.tsx`: drawer scroll area lacks bottom safe-area padding.
- `StorefrontFooter.tsx`: copyright year is hardcoded; brand text is not marked `translate="no"`.
- `PrototypeAccessSwitcher.tsx`: fixed widget can cover focused content; panel lacks safe-area and `overscroll-contain`; `aria-label` overrides visible badge text.
- `CommandPalette.tsx` / `CommandPalettePanel.tsx`: trigger `aria-label` disagrees with visible text; panel autofocuses input on mobile; results lack `overscroll-contain`; link selection breaks Cmd/Ctrl+click and middle-click; selected option loses hover/focus feedback.
- `en.json`: search placeholder lacks `…`; `seeAllResults` uses straight quotes; loading and palette placeholder copy lack `…` or an example pattern.

## Design direction

Use the incumbent calm teal, token-driven visual world from `DESIGN.md` and spec 0020. The storefront shell is a **Read/Operate** surface: quiet, familiar commerce patterns beat novelty. Keep the persistent header and category nav on desktop. On mobile, make the header a compact app-like bar and use sheets for navigation and search.

### Selected patterns

- **Account state follows the prototype persona.** The header treats the prototype persona as the display source for this prototype shell. Guest shows `Sign in / Register`; customer shows a compact account chip; seller and platform personas show an account chip linked to their workspace. The real auth session is not changed, and no header control grants access.
- **One desktop search input.** The visible palette trigger leaves the main header row. Cmd/Ctrl+K still opens the palette. This amends spec 0021 AC-7: the palette keeps its keyboard entry point but no longer competes with the real search field.
- **Mobile search is an icon and a full-screen sheet.** A search icon sits beside wishlist in the compact mobile header. Opening it presents the same `SearchAutocomplete` in a full-screen search sheet with a visible close control. No forced mobile keyboard focus.
- **Mobile navigation is a bottom sheet with categories first.** Replace the left slide-in with a short bottom sheet: primary destinations as large tiles, categories as accordion sections, utilities below. Visible close, Escape, focus return, safe-area padding, and `overscroll-behavior: contain` are mandatory.
- **Palette copy becomes shopper language.** `Command palette` becomes `Find on CareU`; `Search and jump` becomes `Quick links` where still referenced. The dialog title and placeholder describe products and pages, not commands.
- **Prototype switcher becomes compact.** The collapsed chip stays bottom-right but shows a shorter persona label. The open panel is capped, scrollable, and groups shortcuts behind compact area sections. On phones it behaves like a bottom sheet with a visible close control.
- **Footer becomes a compact mobile grid.** Keep every registry link and trust cue, but use a tighter two-column link layout on phones, reduce vertical padding, and keep the bottom bar as a single quiet strip.

## Scope

### In scope

- `components/storefront/header/HeaderBar.tsx`, `AnnouncementBar.tsx`, `CategoryNav.tsx`, `MegaMenu.tsx`, and related header atoms.
- `components/storefront/header/AccountArea.tsx` and a narrow client view for persona display.
- `components/storefront/header/SearchBar.tsx`, `SearchAutocomplete.tsx`, and a mobile full-screen search sheet.
- `components/storefront/header/MobileNav.tsx`, `DrawerPanel.tsx`, `MobileNavContent.tsx`.
- `components/storefront/StorefrontFooter.tsx`.
- `components/prototype/PrototypeAccessSwitcher.tsx` presentation only.
- `components/navigation/CommandPalette.tsx` trigger wiring and panel copy; no change to result ranking, focus trap, or registry gates.
- `lib/i18n/messages/en.json` and `bn.json` for the affected strings.
- Spec 0021 AC-7 and verification notes, to record the visible-trigger amendment.
- Focused tests for persona-aware header state, one desktop search input, mobile search sheet, and palette copy.
- Dead-file cleanup limited to the approved audit results below.

### Out of scope

- Backend, Prisma schema, migrations, auth flow, rate limiting, payments, stock, orders, refunds, commissions, support writes, or notifications.
- Registry destinations, resolver rules, persona gates, mock data sources, or admin navigation configuration.
- Seller and admin shell redesign.
- Full homepage, browse, product, cart, checkout, account, or support page redesign.
- New runtime dependencies, new icons outside `lucide-react`, or hand edits to `components/ui/`.
- Changing confirmed business policies or inventing pending policy values.

## Acceptance criteria

- **AC-1 — Persona-consistent account area**: with the prototype persona set to Guest, the header shows `Sign in / Register`. After switching to Signed in customer, seller owner, or a platform persona, the header shows a compact account chip whose label comes from the active persona and whose destination matches the persona journey scope. No real auth state is read by the client view and no access gate changes.
- **AC-2 — Hydration safety**: server render and first client render use the default guest persona; the account chip appears only after the prototype session snapshot mounts. No hydration warning is introduced.
- **AC-3 — One desktop search entry**: at desktop widths the header exposes exactly one visible search input and no second search-looking button. Cmd/Ctrl+K still opens the palette, and focus returns to the previously focused element on close.
- **AC-4 — Mobile search sheet**: at phone widths the header exposes a search icon beside wishlist and no full-width search row. Opening it shows a full-screen search sheet with a visible close control, the existing suggestions, a working submit path, and Escape/focus-return behavior.
- **AC-5 — Categories-first mobile navigation**: the mobile drawer is a bottom sheet with visible close, primary destination tiles before categories, categories as accordion sections, utilities below, 44px minimum touch targets, safe-area padding, and `overscroll-behavior: contain`. The existing registry-driven links and persona gates remain in force.
- **AC-6 — Shopper-facing palette copy**: English and Bangla catalogs use shopper language for the palette title, trigger, open label, and placeholder. No user-visible string contains `Command palette`, `Search and jump`, `কমান্ড প্যালেট`, or `সার্চ ও যাত্রা`.
- **AC-7 — Compact prototype switcher**: the collapsed chip fits on one line at 320px; the open panel is capped and scrollable, and on phones uses a bottom-sheet interaction with visible close. Persona switching, journey shortcuts, gates, and persistence are unchanged.
- **AC-8 — Compact footer**: all registry links and trust cues remain present and crawlable, but the mobile footer no longer forms a single five-group stacked wall. It uses a tighter grouped layout with reduced padding and passes long Bangla label checks at 320px and 390px.
- **AC-9 — Accessibility and tokens**: affected controls have accessible names that include their visible text, visible focus, hover/active feedback, semantic buttons/links, reduced-motion respected for all shell transitions, and no raw design values outside spec 0020 tokens.
- **AC-10 — Guideline defect repair**: announcement rotation has a keyboard-reachable pause/stop control or becomes static under reduced motion with all messages available; search suggestions expose combobox/listbox semantics with `aria-activedescendant` and unique control ids; overlay scroll areas contain overscroll and respect bottom safe-area insets; palette links keep native modifier-click behavior; selected results retain visible focus/hover states; footer year is derived at render and brand text is protected from translation; mega-menu prices use `tabular-nums` and heading levels fit the surrounding page hierarchy.
- **AC-11 — No boundary changes**: no backend, schema, auth, payment, stock, order, real write path, registry destination, or persona gate changes. Public header and footer links stay crawlable.
- **AC-12 — Verification**: `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass. A fresh browser pass at 320px, 390px, 768px, and 1366px in both locales covers persona switching, desktop search, mobile search sheet, mobile drawer, palette shortcut, prototype panel, and footer. The nine T3–T7 skips remain skipped and are not claimed.
- **AC-13 — Cleanup**: only audit-confirmed dead artifacts and unreferenced files are removed. Untracked project work, generated files, and anything uncertain are left in place and reported.

## States and ranges

- Persona: guest, customer, seller owner/staff, CareU shop staff, and platform roles.
- Widths: 320px, 390px, 768px, 1024px, 1366px+, both locales.
- Content: shortest and longest localized utility labels, long Bangla category labels, empty and populated prototype shortcut groups.
- Overlay states: closed, open, scrolling, Escape dismissed, focus returned, and reduced-motion.
- Search: empty query, two-character suggestion threshold, populated suggestions, no suggestions, submit to `/search`.

## Research basis

- [Baymard: Search Bar UI](https://baymard.com/blog/search-bar-ui) — prominent desktop input; mobile icon-triggered full-screen search is acceptable; avoid competing search UI.
- [Grumeria: Ecommerce search UX](https://grumeria.com/guides/ecommerce-search-ux) — open desktop field, mobile icon opening full-screen search, suggestions while typing.
- [NN/g: Bottom Sheets](https://www.nngroup.com/articles/bottom-sheet/) — visible Close, Back support, no stacked sheets, short interactions.
- [Baymard: Ecommerce navigation](https://baymard.com/research-articles/ecommerce-navigation-best-practice) — expose top-level categories, highlight current scope, avoid overwhelming menus.
- [Smashing Magazine: Mobile navigation](https://www.smashingmagazine.com/2022/11/navigation-design-mobile-ux/) — accordions/curtain patterns often beat layered slide-ins; prioritize top tasks.

## Cleanup audit

An independent read-only audit checked tracked/untracked source files, generated paths, and browser artifacts. The following actions are approved for this redesign:

- **Remove `components/storefront/header/TrackOrderLink.tsx`**: no runtime import was found. The current header renders the public track-order destination through the registry via `HeaderNavLinks.tsx`. Update the stale reference in `docs/superpowers/plans/2026-11-29-header-footer-shop-redesign-plan.md` to record that replacement.
- **Prune `.playwright-mcp/` browser artifacts**: the directory is gitignored and contains 2,743 timestamped snapshots, logs, screenshots, and temp scripts. Delete only unreferenced artifacts. Preserve the specific screenshots and console log cited by `docs/specs/0014-platform-admin-shell-overview/verify.md`, `docs/specs/0020-shared-design-system-tokens/verify.md`, and `docs/specs/0021-global-navigation-shell-refinement/verify.md`.

Explicitly keep:

- `.agents/skills/impeccable/`, `.agents/skills/web-design-guidelines/`, and modified `skills-lock.json` — approved user work.
- Untracked navigation registry, components, tests, and spec files from row 34 — active user work, not cleanup candidates.
- `components/storefront/states/index.ts`, `lib/auth-client.ts`, `lib/authz/index.ts`, and `components/ui/accordion.tsx` — uncertain or generated/public-surface files; absence of static imports is not enough evidence.
- All Next route files, configs, scripts, test entrypoints, and generated client files.

No source file is deleted merely because it is untracked or modified.

## Decision

Chosen approach: **focused shell redesign with cleanup included**, as approved by the user. Preserve the incumbent design system and navigation contract; fix only the shell surfaces and copy named above. The one contract amendment is spec 0021 AC-7: the palette keeps Cmd/Ctrl+K but loses its visible search-like trigger in the primary header.
