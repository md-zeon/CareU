# 0021. Global navigation and shell refinement: rationale

## Context

The prototype already has three navigation systems. The storefront shell is mostly server rendered and reads a cached menu facade. The seller shell is a client wrapper with inline links. The admin shell is a client layout with a grouped sidebar and a top bar. Each area derives the active item from the current pathname in its own way, and the persona switcher floats above all three from the root layout. Spec 0020 made tokens single sourced but explicitly left shells and navigation to this row. `design.md` already says that new screens should not invent a second navigation system and that active links should carry `aria-current="page"`.

The refinement initiative is frontend only. It keeps mock data, the persona switcher, the prototype badge, sign in gates, both locales, and every navigable route. It does not add backend behavior, database writes, real auth, or new business rules. Any navigation configuration introduced here therefore has to live in browser state and must be treated as presentation, never as authorization. The admin content workspace already shows the pattern for this: versioned stores, zod schemas, draft and publish, local history, reset, and a narrow bridge that publishes browser overrides to the rest of the prototype.

The new requirement is that an admin can adjust navigation presentation without a developer editing code. That is a real capability, but it sits beside a hard boundary. A destination, its route target, its owning area, and its access boundary must stay in a code defined registry. If the editor can create routes or change gates, a prototype menu tweak would become an authorization and wayfinding hazard, and later backend wiring would inherit an unsafe source of truth. The consequence of not deciding this now is three shells that keep drifting, an admin editor that grows into a route builder, and no reliable answer to what the navigation actually is.

## Options considered

### Option 1: Typed registry with admin managed presentation and a validated resolver

Destinations, route targets, areas, defaults, and gates live in code. Admin edits only labels, order, grouping, visibility, and approved icons in a versioned browser store. One pure resolver merges the two and then applies persona gates per surface. Server rendering uses registry defaults and a narrow client bridge applies published overrides after mount. (basis: your requirement for a code defined registry with admin editable presentation, spec 0005 persona gates, spec 0020 token single source, spec 0019 content store pattern)

**Pros**:

- Route safety stays in code, so an edit cannot create a destination or bypass a gate.
- Routine changes become a prototype admin task rather than a code change.
- One resolver gives all three shells the same ordering, active state, and filtering rules.

**Cons**:

- Two sources exist and must be reconciled on every read.
- Published overrides arrive after hydration, so there can be a brief visible change.
- The store, bridge, and editor are real extra work in a prototype pass.

### Option 2: Keep three per area configs and only restyle the shells

Leave the current menu facade, inline seller links, and admin area config in place, then align their appearance through tokens and shared primitives. (basis: current shell inventory, `design.md` rule against a second navigation system)

**Pros**:

- Smallest diff and no new persistence model.
- No hydration bridge and no new editor surface.

**Cons**:

- Nothing prevents the three areas from drifting again.
- The admin cannot change navigation without a code edit.
- Active state and gate filtering remain three separate implementations.

### Option 3: Generate navigation from route files

Build the navigation list automatically from the App Router tree and derive labels from route metadata. (basis: routes under `app/[locale]`, next-intl message catalogs)

**Pros**:

- The list can never miss a newly added route.
- No manual registry maintenance for simple additions.

**Cons**:

- Curated groups, persona scopes, and localized labels are poor fits for a file scan.
- Admin presentation edits would need a separate overlay anyway.
- A route that exists is not the same thing as a destination that should be offered.

### Option 4: Give the admin a free form route builder

Let the admin add any destination, target, label, and visibility directly in the editor. (basis: your constraint that admin changes must not create arbitrary routes or bypass persona gates, root `AGENTS.md` authorization rules)

**Pros**:

- Maximum flexibility for a reviewer who wants to try new structures.
- No registry update needed for experimental links.

**Cons**:

- An arbitrary target can bypass persona gates or point at a private route.
- It turns prototype display state into an untrusted source of navigation truth.
- Later backend wiring would have to remove or revalidate every custom link.

## Rationale

Option 1 is the only one that satisfies both halves of the new requirement. The registry keeps the allowed set small and auditable, which matters because the prototype uses persona gates everywhere and the real authorization layer arrives later. The editor gives the admin useful control without letting a presentation change become a route or access change. The resolver is pure, so the same rules can run on the server for public pages and in the client for workspace shells, and it can reapply gates after any override. (basis: spec 0002 authorization foundation, spec 0005 prototype gates, your requirement that admin changes cannot expose unauthorized destinations)

The shell work uses a strangler approach rather than a big bang replacement. The registry lands first, storefront moves next, then seller and admin adopt the same contract. That keeps every route navigable during the change and proves the pattern on the public surface before it reaches the workspaces. This matches the initiative priority of proving the approach before spreading it. (basis: strangler pattern for incremental enhancement, scope initiative execution strategy)

Two engineer choices differ from my recommendations and are kept deliberately. The engineer chose a modal command palette over refining header search in place. That is a larger interaction change and creates focus, keyboard, and lazy loading duties, but it gives one entry point for catalogue entries and persona journey shortcuts, so the spec pays that cost with a generated Dialog and explicit focus rules. The engineer also chose a new shell specific palette state instead of reusing the spec 0007 no result component. That duplicates a state pattern, but it lets the compact palette own its layout. Row 35 still owns the eventual standard. (basis: your design answers in this session, spec 0007 browse search states, row 35 shared states)

The design direction is a calm, single shell language with a persistent storefront header, left navigation for the two workspaces, restrained teal emphasis, click first menus, and a compact scrolled state. The runner up was distinct identities per area with a shared token base, which would preserve local character but keep the seams visible. Given the stated goal of one product across three areas, the quieter shared language is the better fit. (basis: `design.md`, spec 0020 token standard, your stated goal of one coherent experience)

## Current shell inventory

| Area | Current implementation | Constraint for this change |
|---|---|---|
| Storefront header | `components/storefront/header/StorefrontHeader.tsx` composes `AnnouncementBar`, `HeaderBar`, `CategoryNav`, `MegaMenu`, and client search atoms. Locale comes from `next/root-params` and menu data from `getMenu()` in `lib/catalog/menu.ts`. | Keep public links crawlable and server render the default navigation. |
| Storefront mobile drawer | `MobileNav.tsx`, `DrawerPanel.tsx`, and `MobileNavContent.tsx` use a lazy Base UI drawer with a server rendered body. | Keep the lazy boundary and add focus rules. |
| Storefront footer | `components/storefront/StorefrontFooter.tsx` has four link groups, including links missing from the sitemap. | Keep links stable and record the mismatch for row 57. |
| Breadcrumbs | `BrowseBreadcrumbs.tsx`, `ProductBreadcrumbs.tsx`, and `SupportBreadcrumbs.tsx` are mounted by their views. | Replace with one component fed by existing route data. |
| Seller shell | `components/seller/SellerShell.tsx` is client, derives the active link from `usePathname`, and has inline shop links plus persona and shop badges. | Move links to the registry and keep shop scope labels. |
| Admin shell | `components/admin/AdminShell.tsx` is client, with a sticky top bar, grouped sidebar, search notice, locale link, notifications, and persona control. Area config lives in `lib/mock/platform-admin/areas.ts`. | Move links to the registry and keep role aware entry points. |
| Persona switcher | `components/prototype/PrototypeChrome.tsx` and `PrototypeAccessSwitcher.tsx` mount from `app/[locale]/layout.tsx`. Session comes from `lib/prototype/session.tsx`. | Keep the floating position, gates, and shortcuts unchanged. |
| Admin persistence | `lib/store/admin/content-store.ts` and `lib/store/admin/prototype-theme.ts` show versioned zod validation, draft and publish, history, reset, persona gates, and a narrow browser bridge. | Mirror the pattern in a dedicated navigation store. |

## Settled contracts after cross check

An independent read-only review found the core boundary sound but called out load-bearing details that the first draft asserted without sourcing. The engineer chose to apply the recommended fixes. Those fixes are recorded in `index.md` under **Settled contracts** and acceptance criteria: persona source and hydration timing, label descriptors versus next-intl, active matching and breadcrumb item shape, publish/reset/activity semantics, storage and validation granularity, palette data and ARIA behavior, shell behavior tokens, generated Dialog ownership, and focused test files. No reference link was fetched again during this pass.

The main reasoning is unchanged. The fixes do not add a new architecture; they make the existing one checkable. In particular, the registry stays the only source of nav destinations, palette catalogue results remain content links, the prototype session is the only persona source, and published browser configuration remains presentation only. The public link lock is the one new policy: it resolves the conflict between admin visibility edits and the confirmed requirement that public header and footer links stay crawlable and stable.

## Registry baseline appendix

This appendix is the source for `NavigationRegistryEntry` values in AC-1. Route IDs are stable kebab-case IDs derived from these existing targets; no new destination is introduced here. Every target is stored without the locale prefix and rendered through `withLocale(locale, href)`.

**Scope vocabulary**:

| Kind | Values | Source |
|---|---|---|
| Prototype persona option IDs | `guest`, `customer`, `seller-owner`, `seller-staff`, `careu-shop-staff`, `platform-admin`, `platform-super-admin`, `platform-catalog`, `platform-inventory`, `platform-delivery`, `platform-ops-support`, `platform-finance` | `lib/prototype/config.ts` |
| Prototype `mockPersonaId` values | `persona-customer`, `persona-seller-owner`, `persona-seller-staff`, `persona-careu-shop-staff`, `persona-platform-admin`, `persona-platform-super-admin`, `persona-platform-catalog`, `persona-platform-inventory`, `persona-platform-delivery`, `persona-platform-support`, `persona-platform-finance` | `lib/prototype/config.ts` |
| Admin platform roles | `platform_admin`, `catalogue_pricing`, `inventory_procurement`, `delivery_operations`, `customer_support`, `finance_settlements` | `lib/mock/platform-admin/areas.ts` |
| Content gate roles | `super_admin`, `platform_admin` | `lib/mock/platform-admin/content/scope.ts` |

**Approved icon names**: `layout`, `store`, `package`, `truck`, `shield`, `settings`, `search`, `menu`, `globe`, `bell`, `help`, `close`, `chevronDown`. The first six are the existing admin area icon keys; the rest are utility icons already used by the shells. An admin can choose only from this set.

**Group IDs**: storefront uses `announcement`, `primary`, `categories`, `account`, `footerShop`, `footerHelp`, `footerSell`, `footerPolicies`, `paletteCatalogue`, and `paletteJourneys`; seller uses `primary`, `selling`, `operations`, and `account`; admin uses `overview`, `operations`, and `governance`. Group labels come from next-intl keys, and `groupOrder` is explicit per group.

**Storefront destinations**:

| Surface | Existing targets |
|---|---|
| Announcement | `/order/track`, `/search?q=electronics`; two other current items are plain text with no target |
| Header primary | `/shop`, `/support`, `/seller`, `/wishlist`, `/cart`; search form action `/search` |
| Category navigation | `/category/mobile-phones-accessories`, `/category/electronics`, `/category/fashion`, `/category/home-living`, `/category/beauty-health`, with their existing child links in `mockMenuCategories` |
| Footer shop | `/shop` plus the first four category targets above |
| Footer help | `/support`, `/order/track`, `/support/contact`, `/support/cases` |
| Footer sell | `/seller`, `/seller/apply` |
| Footer policies | `/policies/returns`, `/policies/delivery`, `/policies/cash-on-delivery`, `/policies/privacy`, `/policies/terms`, `/policies/consent` |

**Seller destinations**:

| Group | Existing targets | Scope notes |
|---|---|---|
| Primary | `/seller` | Exact match |
| Selling | `/seller/apply`, `/seller/status`, `/seller/setup`, `/seller/dashboard`, `/seller/listings`, `/seller/inventory` | Apply, status, and setup are owner-only in the current shell |
| Operations | `/seller/orders`, `/seller/cod`, `/seller/support/cases`, `/seller/shop-status` | Current shell gates these by persona and shop access |
| Account | `/seller/profile`, `/seller/staff`, `/seller/earnings`, `/seller/payouts` | Earnings and payouts are hidden for the CareU first party persona |

Nested seller paths already present are `/seller/applications/{applicationId}/documents` under status, `/seller/listings/{listingId}`, `/seller/inventory/{inventoryId}`, and `/seller/orders/{shipmentId}`.

**Admin destinations**:

| Group | Target | Existing role scope |
|---|---|---|
| Overview | `/admin` | all six platform roles |
| Operations | `/admin/sellers` | `platform_admin`, `catalogue_pricing`, `customer_support` |
| Operations | `/admin/catalog` | `platform_admin`, `catalogue_pricing`, `inventory_procurement` |
| Operations | `/admin/orders` | `platform_admin`, `delivery_operations`, `finance_settlements`, `customer_support` |
| Governance | `/admin/returns-support` | `platform_admin`, `customer_support`, `finance_settlements` |
| Governance | `/admin/content` | `platform_admin` only |

**Dynamic route templates** used for active matching, not as new nav entries: `/category/{slug}`, `/account/orders/{orderId}`, `/support/cases/{caseId}`, `/support/articles/{slug}`, and `/policies/{slug}`. The resolver treats a template as `prefix` with `parentRouteId` set to its collection route.

## Research evidence

The research was carried out during design with a tight budget of five searches and eight page fetches. The table records the load bearing takeaways only. Links are kept for human review and are not fetched again during a build.

| Source | Takeaway for this feature |
|---|---|
| Nielsen Norman Group menu design checklist | Keep navigation visible, place utility navigation where expected, and always indicate the current location. (basis: Nielsen Norman Group menu design checklist) |
| Nielsen Norman Group mega menus | Mega menus suit broad catalogs when groups are simple, scannable, and not hover only. (basis: Nielsen Norman Group mega menus) |
| Nielsen Norman Group breadcrumbs | Breadcrumbs show hierarchy, not session history, end with an unlinked current page, and shorten on mobile. (basis: Nielsen Norman Group breadcrumbs) |
| Baymard mobile commerce research | Mobile navigation works best with top level categories, a view all link at each level, current scope highlight, explicit search submit, and typo tolerant suggestions. (basis: Baymard mobile commerce research) |
| W3C focus visible | WCAG 2.2 AA requires a visible keyboard focus indicator that stays visible. (basis: WCAG 2.2 focus visible) |
| W3C focus not obscured | Sticky chrome and overlays must not fully hide the focused item, so scroll padding is required. (basis: WCAG 2.2 focus not obscured) |
| W3C target size | WCAG 2.2 AA needs at least 24 by 24 CSS pixel targets or equivalent spacing, with 44 by 44 as the enhanced target. (basis: WCAG 2.2 target size) |
| W3C focus appearance | A perimeter of about two pixels and three to one contrast is a strong internal bar even though it is AAA guidance. (basis: WCAG 2.2 focus appearance) |
| MDN focus visible | Style keyboard focus with `:focus-visible` and never remove a usable focus indication. (basis: MDN focus visible) |
| Vercel Geist command menu | A command menu should be global, bound to Cmd or Ctrl plus K, grouped, context aware, focus trapped, keyboard driven, and announce result counts politely. (basis: Vercel Geist command menu) |
| web.dev Web Vitals | Judge navigation chrome at the 75th percentile against LCP at most 2.5 seconds, INP at most 200 milliseconds, and CLS at most 0.1. (basis: web.dev Web Vitals) |

## References

**Project sources** (verifiable, in this repo):

- `AGENTS.md`: prototype boundaries, next-intl rules, token and performance rules, authorization rules
- `docs/scope/scope.md` row 34 and the Prototype UI UX Refinement initiative: scope, boundaries, and done condition
- `docs/specs/0004-ui-prototype-foundation-and-mock-data/index.md`: shared mock and primitive foundation
- `docs/specs/0005-prototype-access-and-journey-switcher/index.md`: persona switcher and prototype gates
- `docs/specs/0007-customer-browse-search-brand-journey/index.md`: existing search and no result behavior
- `docs/specs/0014-platform-admin-shell-overview/index.md`: admin shell contract and role aware navigation
- `docs/specs/0019-platform-content-theme-notifications-analytics/index.md`: admin content workspace pattern
- `docs/specs/0020-shared-design-system-tokens/index.md`: token standard and follow up assigning shells to row 34
- `design.md`: shell direction and navigation rules
- `lib/catalog/menu.ts`, `lib/mock/platform-admin/areas.ts`, `lib/prototype/config.ts`, and `lib/store/admin/prototype-theme.ts`: current navigation data and browser bridge patterns

**Practices & standards**:

- Strangler pattern for incremental enhancement
- WCAG 2.2 AA focus visible, focus not obscured, and target size
- Progressive enhancement and server first rendering for public navigation
- `aria-current="page"` for the current location
- No new dependency when the installed stack can do the job

**Links** (web verified only):

- Nielsen Norman Group, Menu Design Checklist: https://www.nngroup.com/articles/menu-design/
- Nielsen Norman Group, Mega Menus Work Well for Site Navigation: https://www.nngroup.com/articles/mega-menus-work-well/
- Nielsen Norman Group, Breadcrumbs Design Guidelines: https://www.nngroup.com/articles/breadcrumbs/
- Baymard Institute, Mobile UX Trends 2026: https://baymard.com/research-articles/mobile-ux-ecommerce
- W3C WAI, Understanding SC 2.4.7 Focus Visible: https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html
- W3C WAI, Understanding SC 2.4.11 Focus Not Obscured: https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html
- W3C WAI, Understanding SC 2.5.8 Target Size: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- W3C WAI, Understanding SC 2.4.13 Focus Appearance: https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html
- MDN, `:focus-visible`: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:focus-visible
- Vercel Geist, Command Menu: https://vercel.com/geist/command-menu
- web.dev, Web Vitals: https://web.dev/articles/vitals
