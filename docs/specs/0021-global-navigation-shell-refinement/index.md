# 0021. Global navigation and shell refinement

**Date**: 2026-11-30
**Status**: Accepted
**Scope row**: 34
**Verification**: [verify.md](./verify.md)

## Summary

This decision makes one navigation system for the storefront, the seller workspace, and the admin console. Destinations and their access boundaries stay in a typed registry in code, while an admin can change presentation through a browser saved configuration in the existing content workspace. One resolver combines the two, then each shell filters by the active prototype persona. The shells are refined around that contract with a command palette, consistent active states, breadcrumbs, and keyboard support. Nothing here touches backend behavior.

## Requirements

**User stories**:

- As a reviewer, I want the three areas to feel like one product so that I can judge the experience rather than the seams.
- As a customer, seller, or platform user, I want to see where I am and reach the next place by keyboard or touch so that navigation works at any width.
- As a platform admin in the prototype, I want to adjust labels, order, grouping, visibility, and icons so that routine menu changes do not need a code change.
- As an engineer, I want the registry to stay the only source of allowed destinations so that an admin edit cannot create a route or bypass a gate.

**Acceptance criteria** (the contract, each criterion is independently checkable):

- **AC-1**: A typed registry in code is the only source of allowed shell destinations. Each entry records a stable `routeId`, owning area (`storefront`, `seller`, or `admin`), locale safe `href`, `defaultLabelKey`, `defaultGroup`, `groupOrder`, `defaultOrder`, `defaultEnabled`, `approvedIcon`, `allowedScopes`, `match` (`exact` or `prefix`), `parentRouteId`, `surfaces`, and `lockedPresentationFields`. The registry baseline in `rationale.md` enumerates the destinations, approved icons, group IDs, public header and footer links, and dynamic route templates. No shell renders a nav destination absent from the registry; catalogue results are content links, not nav destinations.
- **AC-2**: Admin configuration changes only presentation fields: localized labels for English and Bangla with both locales present, order, group, enabled state, and an icon chosen from the fixed approved set. It cannot change `routeId`, `href`, area, `allowedScopes`, `match`, `parentRouteId`, or lock flags. Entries with a locked `enabled` or `href` field keep that field fixed so the public crawlable link set stays stable.
- **AC-3**: One pure resolver in `lib/navigation/` combines registry defaults with published admin configuration, then filters by area and the active prototype persona. Storefront, seller, and admin shells all consume it. Server render and first client render use the same registry baseline with empty overrides. After mount, a narrow external store bridge applies published browser configuration through a mounted-only snapshot without a hydration mismatch.
- **AC-4**: Admin edits live in a versioned, browser only store using zod validation, with an in-memory draft, full-snapshot publish, full reset to registry defaults, and local activity history. Publish and reset require a reason. Storage uses one key, persists only `version`, `published`, and `activity`, keeps history capped, falls back safely on corrupt or stale payloads, survives storage failure with an editor notice, and syncs published state across tabs.
- **AC-5**: The navigation editor is a Navigation section in the existing admin content workspace, visible only to the platform admin persona behind the current prototype gate. The gate matches the active prototype session persona to the editor's stored persona ID and requires the `super_admin` or `platform_admin` content role. It previews a draft before publish and never writes to a server, database, or real write path.
- **AC-6**: The announcement bar, header, mega menu, search entry, mobile drawer, footer, and breadcrumbs are refined onto the shared contract, with one visual language across storefront, seller, and admin shells. The persona switcher stays a floating control in all three areas with current gates unchanged and no new bypass.
- **AC-7**: A command palette is available from a visible trigger and the Cmd or Ctrl plus K shortcut. It is composed from a generated `components/ui/dialog.tsx` and a feature owned `components/navigation/CommandPalette.tsx`. Generated components are not hand edited, no new runtime dependency is added, and Base UI owns focus trap and restore while the wrapper owns the result list and keyboard rules. **Amended by 0022:** the storefront no longer renders a visible search-like trigger; Cmd/Ctrl+K remains the storefront entry point, seller and admin keep their visible triggers, and focus returns to the previously focused element on close.
- **AC-8**: The palette searches storefront catalogue entries and journey shortcuts available to the active persona. Results are grouped, moved through with arrow keys, opened with Enter, and closed with Escape. It uses combobox and listbox semantics with `aria-activedescendant`, keeps focus in the input, traps focus in the dialog, returns focus to the trigger on close, queues keystrokes during lazy load, and announces the result count politely.
- **AC-9**: The palette has its own shell level state for no results and search failure. Local search failure means the mock source is unavailable or throws; retry reruns the same local search and the full search link is `withLocale(locale, '/search?q=…')`. Copy comes from new `Navigation.palette.*` keys in both catalogs. It does not reuse the browse page no result component.
- **AC-10**: The active navigation item is derived from a normalized pathname with the locale prefix and trailing slash removed and query/hash ignored. Matching uses the registry `match` rule with longest-prefix precedence and `parentRouteId` for nested routes. The current route carries `aria-current="page"`; parent sections use a visual active-parent marker without a second `page` claim.
- **AC-11**: One shared breadcrumb component consumes `BreadcrumbItem { labelDescriptor, href?, routeId? }` from existing journey data. Desktop shows the full path, phone shows the parent link plus current page or the current page alone, and the current page is the final unlinked crumb with `aria-current="page"`.
- **AC-12**: Navigation and shell controls meet WCAG 2.2 AA: visible keyboard focus, focus not obscured by sticky chrome through token-sourced scroll padding, target size at least 24 by 24 CSS pixels with 44 by 44 preferred on touch, Escape closes overlays, and no hover only path. A skip link using `Navigation.shell.skipToMain` and one `main` landmark exist in each shell.
- **AC-13**: The mega menu opens by click or tap, uses `aria-expanded` and `aria-controls`, is reachable by keyboard, closes on Escape with focus returned to the trigger, and has no hover only path. Sticky chrome stays visible with a compact scrolled state sourced from spec 0020 tokens, including reduced motion handling. Long Bangla labels wrap in flexible containers and are tested at phone width in both locales.
- **AC-14**: Registry defaults, palette copy, breadcrumb labels, and shell labels remain in next-intl for English and Bangla with parity. Admin label overrides are validated bilingual literals; a missing locale falls back to the registry message key. Locale comes from `next/root-params`, and `href` values use `withLocale`. Styling uses tokens from spec 0020 and adds no raw design value outside the recorded baseline.
- **AC-15**: No backend, schema, auth, payment, stock, or real write path changes. The prototype badge and sign in gates remain. Public header and footer link sets stay stable because their `enabled` and `href` fields are locked; the sitemap mismatch is recorded for row 57.
- **AC-16**: Focused tests cover the registry, resolver, configuration validation and fallback, palette behavior, active state, and breadcrumbs. `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass, and `/check verify` confirms the three areas, both locales, keyboard paths, and focus states on the real app.

## Decision

**Chosen option**: Option 1, typed registry plus admin managed presentation configuration and a validated resolver, applied through incremental shell refinement.

Build the registry as code, let the admin edit only presentation fields in a versioned browser store, and resolve final navigation through one pure function that every shell calls. Refine the shells in slices, storefront first, then seller and admin, with the shared contract in place before any visual work.

**Implementation skills**: `zustand-persist-state` (project skill, `.agents/skills/zustand-persist-state/`) for versioned stores and rehydration guards · `nextjs-zustand` (project skill, `.agents/skills/nextjs-zustand/`) for App Router store boundaries and selectors · `zod` (project skill, `.agents/skills/zod/`) for configuration schemas

**Settled details**:

- Design direction: one quiet shell language across three areas, with a persistent header for the storefront, left navigation for the two workspaces, restrained teal emphasis, click first menus, and a compact scrolled state. Runner up: distinct area identities with a shared token base, which would keep the seams visible.
- Store placement: a dedicated navigation store beside the existing admin stores rather than a larger content store. Runner up: extend the content store, which would mix navigation with content, theme, and notifications.
- Browser to server bridge: server renders registry defaults and a narrow client subscriber applies published configuration after hydration. Runner up: a before paint script that rewrites markup, which risks hydration mismatches and duplicated logic.
- Palette composition: a generated Dialog component plus our own result list, loaded only when the palette is first opened. Runner up: a dedicated palette library, which adds a dependency the project does not need.
- Assets: reuse existing local placeholder media and generated icons from `lucide-react`. Runner up: introduce new stock imagery, which would add untracked assets to a prototype pass.

## Feature design

**Data model sketch** (prototype only, no database migration):

| Entity | Key fields | Notes |
|---|---|---|
| `NavigationRegistryEntry` | `routeId`, `area`, `href`, `defaultLabelKey`, `defaultGroup`, `groupOrder`, `defaultOrder`, `defaultEnabled`, `approvedIcon`, `allowedScopes`, `match`, `parentRouteId`, `surfaces`, `lockedPresentationFields` | Defined in code, never edited from the UI, and the only source of allowed shell destinations |
| `NavigationConfigState` | `version`, `published: Record<routeId, PresentationOverride>`, `draft: Record<routeId, PresentationOverride>`, `activity: NavigationEvent[]` | `version`, `published`, and `activity` persist under `NAVIGATION_STORAGE_KEY`; `draft` is in memory only |
| `PresentationOverride` | `label: { en, bn }`, `order`, `group`, `enabled`, `icon` | Only permitted fields, each validated against the registry entry and its lock flags |
| `NavigationEvent` | `id`, `actorPersonaId`, `action`, `routeId`, `reason`, `reasonCode`, `at` | Local prototype history shown in the editor; `routeId` is `null` for global reset events |
| `ResolvedNavItem` | `routeId`, `href`, `labelDescriptor`, `group`, `groupLabel`, `order`, `icon`, `active`, `parentActive`, `area` | Resolver output consumed by shells, never persisted |
| `BreadcrumbItem` | `labelDescriptor`, `href?`, `routeId?` | Shared breadcrumb input from existing journey getters |

**State transitions**: the in-memory draft is edited and previewed, then published as a full override snapshot, or reset to registry defaults. Published configuration is the only persistent state shells read. A structural or version mismatch discards the whole stored payload; an entry level failure replaces only that entry with its registry default and shows an editor notice. Every publish and reset appends a capped local activity event after a reason and reason code are supplied.

**API surface** (internal contracts, no HTTP endpoints):

| Contract | Key inputs | Key outputs | Boundary | Key errors |
|---|---|---|---|---|
| `resolveNavigation(registry, config, persona, area, pathname, locale)` | registry entries, published overrides, active prototype persona ID from `usePrototypeSession()`, area, normalized pathname, locale | grouped resolved items with label descriptors, active and parent flags | Pure function, callable from server and client | Unknown route ID ignored, invalid override replaced by default, unknown persona receives only unrestricted items |
| `useNavigationConfig()` | none | published config, draft config, actions, validity notice | Client hook over the versioned external store | Corrupt storage falls back with a notice; storage failure uses in-memory state |
| `publishNavigationDraft(input)` | validated full draft, reason, reason code, actor persona ID | published config plus activity event | Editor persona and role gate | Forbidden persona, schema failure, unknown route ID, locked field change, missing reason |
| `resetNavigationConfig(input)` | reason, reason code, actor persona ID | registry defaults plus activity event | Editor persona and role gate | Forbidden persona, missing reason |

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| Render a shell link | Destination and area | Registry entry selected by route ID |
| Render a shell link | Label descriptor and icon | Published bilingual override or registry `defaultLabelKey` and `approvedIcon` |
| Render a shell link | Group, group label, and order | Published group and order or registry `defaultGroup`, group label key, `groupOrder`, and `defaultOrder`; ties broken by `routeId` |
| Render a shell link | Visibility | Published enabled flag or registry `defaultEnabled`; public links use locked enabled state |
| Filter a link | Active persona and role | `usePrototypeSession().activePersona.id` after mount, `defaultPrototypeSession` before mount, matched to registry `allowedScopes`; never admin configuration |
| Mark active item | Current section | Normalized `usePathname` with locale prefix and trailing slash removed, query/hash ignored, matched by registry `match` rule and `parentRouteId` |
| Render breadcrumbs | Path and labels | Existing per journey mock getters and route params, mapped to `BreadcrumbItem` by the shared breadcrumb component |
| Palette results | Catalogue entries | Existing `lib/mock/browse` search data from spec 0007 |
| Palette results | Journey shortcuts | `prototypeJourneyShortcuts` filtered by active persona and mapped to registry route IDs from spec 0005 |
| Palette state | No result and failure copy | New `Navigation.palette.*` keys in `lib/i18n/messages/en.json` and `bn.json` |
| Palette full search link | Query target | `withLocale(locale, '/search?q=…')`, matching the existing header search |
| Announcement bar copy | Current announcements | Existing `Announcement.items` catalog parsed by `AnnouncementBar` |
| Theme values | Color, spacing, radius, focus ring, scroll padding, compact threshold | `app/globals.css` and spec 0020 token baseline |
| Skip link | Label and target | `Navigation.shell.skipToMain` and the single `main` landmark in each shell |
| Hydration safety | Server and first client navigation snapshot | Registry defaults with empty published overrides; no session or localStorage read during render |

**Settled contracts**:

- **Persona source and hydration**: the active persona comes from `usePrototypeSession()` in `lib/prototype/session.tsx`. Before mount the baseline is `defaultPrototypeSession`; after the session store mounts, the persona ID drives filtering. Gated shells use the boundary-local `usePrototypeMounted()` snapshot so a nested streamed Suspense boundary renders the deterministic gate until that boundary mounts, even when the provider has already mounted. Server and first client render use that baseline with empty published overrides. `useSyncExternalStore` takes a stable server snapshot of empty overrides and a mounted client snapshot from the navigation bridge, so no session or localStorage value is read during render. The editor gate matches the active persona's `mockPersonaId` to the editor's stored persona ID and requires the `super_admin` or `platform_admin` role from the content scope map.
- **Registry baseline**: every stored nav destination is listed in the `rationale.md` appendix. Storefront entries come from `HeaderBar`, `CategoryNav` and `mockMenuCategories`, `Announcement.items`, and `StorefrontFooter`; seller entries come from `SellerShell`; admin entries come from `adminAreas`. `allowedScopes` uses prototype persona option IDs (`guest`, `customer`, `seller-owner`, `seller-staff`, `careu-shop-staff`, `platform-admin`, `platform-super-admin`, `platform-catalog`, `platform-inventory`, `platform-delivery`, `platform-ops-support`, `platform-finance`) or the platform role tokens in `lib/mock/platform-admin/areas.ts`. The editor gate uses the `mockPersonaId` form through the content scope map.
- **Label descriptors**: a registry default is `{ kind: 'message', key }`; an admin override is `{ kind: 'literal', en, bn }`. A small `NavLabel` component resolves the descriptor with the current locale and falls back to the registry message if one side of a literal is missing. Group labels and palette copy follow the same rule. This is the narrow amendment to AC-14: defaults stay in next-intl, admin literals are validated bilingual presentation values.
- **Active state and breadcrumbs**: normalize the pathname by removing the locale prefix and trailing slash and ignoring query and hash. `exact` matches the normalized target; `prefix` matches a segment boundary; longest prefix wins; equal `defaultOrder` values break by `routeId`. The current route gets `aria-current="page"`; `parentRouteId` adds a visual active-parent marker only. Breadcrumb items come from existing journey getters as `{ labelDescriptor, href?, routeId? }`, start with a localized home crumb, end with an unlinked current crumb, and show only the parent plus current at phone width.
- **Configuration lifecycle**: publish replaces the full override snapshot and appends one activity event; reset clears published overrides and the in-memory draft and appends one global event with `routeId: null`. Both require a reason and reason code. `version` is a schema version constant, not a revision counter. Publish validation rejects unknown route IDs, forbidden fields, and changes to locked fields for the whole draft. Hydration sanitizes per entry: unknown IDs and invalid overrides fall back to their registry defaults while valid entries remain. Structural or version failures discard the whole payload. Writes are atomic; a storage failure leaves the previous published state and shows an editor notice. History is capped. Cross-tab `storage` events reload published state only.
- **Palette behavior**: search is local and synchronous over `getSearchSuggestions()` and `prototypeJourneyShortcuts`. One character is the minimum query; an empty query shows persona shortcuts. Matching uses `Intl.Collator(locale, { sensitivity: 'base' })`, ranks exact, prefix, then substring, and caps each group at eight results. Journey shortcuts must map to registry route IDs; catalogue results are content links and are not nav destinations. A failure means the mock source throws or is unavailable, and retry reruns the same local search. The input uses `role="combobox"` with `aria-expanded`, `aria-controls`, `aria-autocomplete="list"`, and `aria-activedescendant`; the list uses `role="listbox"` with `role="option"`; a polite live region announces the count. Focus stays in the input, retry and full-search controls are Tab reachable, the first result is initially active, arrows wrap, Escape restores the trigger, and Cmd/Ctrl+K toggles only while focus is in the app. Keystrokes during lazy load are queued.
- **Shell behavior**: the mega menu toggles on click or tap, exposes `aria-expanded` and `aria-controls`, closes on Escape with focus returned to the trigger, and never depends on hover. The compact scrolled state, sticky height, scroll padding, focus ring, and spacing come from spec 0020 token names; reduced motion disables transitions. The skip link uses `Navigation.shell.skipToMain` and targets the single `main` landmark.
- **Generated component and tests**: generate `components/ui/dialog.tsx` through the shadcn workflow and wrap it in `components/navigation/CommandPalette.tsx`. Base UI owns focus trap and restore; the wrapper owns results and keyboard rules. Focused tests live at `tests/navigation/registry.test.ts`, `tests/navigation/resolver.test.ts`, `tests/navigation/config-store.test.ts`, `tests/navigation/palette.test.ts`, `tests/navigation/active-state.test.ts`, and `tests/navigation/breadcrumbs.test.ts`.

**Key invariants**:

- The registry is the only place a nav destination can be added. Admin configuration can hide, reorder, relabel, regroup, or reicon an existing destination, never create one, and public locked links keep their crawlable `enabled` and `href` values.
- Every resolved item must still pass its registry gate after presentation overrides are applied. A hidden item stays hidden until an admin enables it, and an item outside the persona scope never renders. Palette catalogue results are content links, not nav destinations.
- Admin configuration is browser only and local to the reviewer. It never becomes an authorization signal and never affects a real user session.
- Server and first client render use the same registry baseline, empty overrides, and the default prototype session. Published overrides apply after the navigation bridge mounts, and gated shells apply the active session persona only after their own boundary mounts.
- Generated components under `components/ui/` are added through the shadcn workflow and consumed through wrappers, never hand edited.

**Security model**:

Prototype only. The editor is gated by the existing platform admin persona check, which is display state and not server authorization. The resolver reapplies registry gates on every surface so a browser saved configuration cannot expose a destination to a persona that should not see it. No secret, personal data, payment data, or private order data is involved. Full production authorization stays with feature 25 and spec 0002.

**Configuration required**: no new environment variables or credentials.

**Critical test scenarios**:

- Happy path: an admin opens the Navigation section, edits a Bangla label and order, previews the draft, supplies a reason, publishes, and all three shells show the change after hydration, verifies **AC-2**, **AC-3**, **AC-4**, **AC-5**.
- Hydration case: server HTML and first client render use registry defaults with empty overrides; changing persona or publishing an override after mount changes the nav without a hydration warning, verifies **AC-3**, **AC-14**.
- Gate case: a draft tries to add an unknown route ID and change a persona boundary. Publish rejects it. A separately corrupted stored payload falls back by entry while valid entries remain, and the editor shows a notice, verifies **AC-1**, **AC-2**, **AC-4**.
- Public link case: hiding a public footer link is rejected by the lock flag; relabeling and reordering are allowed, verifies **AC-2**, **AC-15**.
- Palette case: a reviewer opens the palette with Cmd or Ctrl plus K, filters to a permitted shortcut, moves with arrows, opens it with Enter, sees a polite result count, and focus returns on Escape, verifies **AC-7**, **AC-8**.
- Failure case: palette search source throws; the shell level state shows a translated message, retry reruns the local search, and the full-search link carries the query, verifies **AC-9**.
- Wayfinding case: a nested route uses longest-prefix matching, marks its parent section, gives the current item `aria-current="page"`, leaves the current breadcrumb unlinked, and shortens the phone crumb, verifies **AC-10**, **AC-11**.
- Keyboard case: a reviewer tabs through the header, opens the mega menu by keyboard, closes the drawer with Escape, and sees a token-sourced focus ring that sticky chrome does not cover, verifies **AC-12**, **AC-13**.
- Locale case: the longest Bangla navigation label wraps at phone width in all three shells and both locales, verifies **AC-13**, **AC-14**.
- Boundary case: no backend file, schema, or real write path changes, and the public link set stays stable, verifies **AC-15**.
- Build case: lint, typecheck, tests, and build pass and the real app walkthrough covers all three areas, both locales, keyboard paths, and focus states, verifies **AC-16**.

## Build plan

Build order follows the refinement initiative: prove the shared contract first, then the storefront path, then carry the settled pattern into seller and admin. Each slice stays on mock data and keeps every route navigable.

1. Add `lib/navigation/` registry types and the baseline from the rationale appendix, group, label, icon, scope, match, parent, surface, and lock contracts, presentation schemas, the pure resolver, `NavLabel`, and registry, resolver, and active-state tests, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-10**, **AC-14**, **AC-16**.
2. Add `NAVIGATION_STORAGE_KEY`, the versioned store with in-memory draft, full-snapshot publish, full reset, reason and reason code, capped activity, zod validation, entry-level and structural fallback, storage failure notice, cross-tab sync, the platform admin gate, and the narrow mounted bridge, plus config-store tests, satisfies **AC-3**, **AC-4**, **AC-5**, **AC-16**.
3. Generate `components/ui/dialog.tsx` through the shadcn workflow, then compose `components/navigation/CommandPalette.tsx` with local search, one-character threshold, grouped capped results, combobox/listbox semantics, polite count, Cmd/Ctrl plus K toggle, lazy load keystroke queue, focus rules, and the shell level no result and failure state, plus palette tests, satisfies **AC-7**, **AC-8**, **AC-9**, **AC-14**, **AC-16**.
4. Refine the storefront shell: announcement bar, header, click first mega menu, palette entry, mobile drawer, footer, active states, skip link, sticky compact state, and the shared breadcrumb component with `BreadcrumbItem` mapping, satisfies **AC-6**, **AC-10**, **AC-11**, **AC-12**, **AC-13**, **AC-14**.
5. Move the seller and admin shells onto the resolver and shared breadcrumb, align their chrome with the storefront language, and keep the persona switcher and gates untouched, satisfies **AC-3**, **AC-6**, **AC-10**, **AC-12**, **AC-14**.
6. Add the Navigation section to the admin content workspace with list editing, bilingual label fields, ordering, grouping, visibility, approved icon picker, draft preview, reason capture, publish, capped history, reset, lock enforcement, and invalid config notice, satisfies **AC-2**, **AC-4**, **AC-5**.
7. Add `tests/navigation/breadcrumbs.test.ts`, run the bilingual, responsive, accessibility, token, and boundary pass, and verify with lint, typecheck, test, build, and `/check verify` across all three areas, both locales, keyboard paths, and focus states, satisfies **AC-12**, **AC-13**, **AC-14**, **AC-15**, **AC-16**.

## Consequences

**Positive**:

- One destination list and one resolver replace three drifting navigation systems.
- Routine menu changes no longer need a code edit, while route safety stays in code.
- Reviewers get the same wayfinding, keyboard behavior, and visual language in every area.

**Negative / tradeoffs**:

- Published browser configuration applies after hydration, so a reviewer may see a brief change when a page loads.
- The editor adds another versioned store and a narrow bridge to maintain alongside the content and theme stores.
- A generated Dialog and a custom result list cost more code than a dedicated palette library, but they avoid a new dependency.
- Full product accessibility, bilingual parity, and SEO conformance remain separate later rows.

**Neutral**:

- No database migration, environment variable, or server endpoint is introduced.
- Existing mock data, persona switcher, and generated component workflow stay in place.
- The sitemap mismatch is carried as a follow up instead of being changed here.

## Follow-up

- [ ] Row 35 owns the standard behavior for loading, empty, error, and success states. The palette state in this spec is narrow and shell specific.
- [ ] Row 55 owns the full WCAG 2.2 AA audit. This spec covers navigation and shell controls only.
- [ ] Row 56 owns the full bilingual and Bangla typography pass. This spec covers navigation labels only.
- [ ] Row 57 owns public page metadata. Align the sitemap with header and footer link sets there.
- [ ] Keep the generated Dialog generated when shadcn components are regenerated; changes belong in the feature wrapper.
- [ ] Update `design.md` with the settled shell direction once the build lands.
- [ ] Decide in feature 25 whether admin navigation configuration should ever move to a server backed, authorized store.

## Migration plan

**Strategy**: no migration needed. This is a frontend prototype change with browser only configuration and no live data.

**Phases**: shared contract and store, storefront shell, seller and admin shells, admin editor, verification pass.

**Rollback**: revert the feature commit. Stale browser configuration is ignored when the store version changes, so old local data cannot affect a newer build.

**Risks**: hydration mismatch if overrides are applied before mount, accidental route creation if a shell bypasses the registry, and layout drift if Bangla labels are not tested at phone width.

## Rationale

Reasoning, options considered, shell inventory, research evidence, and references: see [rationale.md](rationale.md).
