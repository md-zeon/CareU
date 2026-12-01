# Scope: CareU.bd marketplace platform

CareU.bd is a Bangladesh first multi vendor marketplace where third party sellers and CareU's own shop sell through one shared buying experience. Over time it will also support multiple branch locations for stock and fulfillment and broader company operations.

**Build approach:** Facade (make the whole product look and feel real first on placeholder and mock data, then wire the real system behind it after you approve the UI). This is prototype grade on purpose: Phase 1 is a clickable, believable UI, not production complete.
**Workflow:** Alpha (after /develop: /check verify on the real app). The project default level of rigor for this phase, changed from Prototype by your choice during the UI/UX refinement planning pass. `/architect` is still the recommended first stop for a feature with a real decision, but skippable when you already know the build. Any feature can carry its own tag (e.g. `· Beta`) to do more or less.

_These are recommendations to keep your build orderly, not requirements. Skip anything that does not fit: if you already know how to build a feature, use `/develop` and skip `/architect`. You decide when a feature is `done`._

**UI direction (inspiration):** draw UI and UX ideas from [Aniq UI fashion storefront demo](https://ecommerce-clothes-1.aniq-ui.com/en), [Aniq UI ecommerce admin dashboard demo](https://ecommerce-clothes-1-admin.aniq-ui.com/en/dashboard), [Flannels](https://www.flannels.com/), and [Masari Shop](https://www.masarishop.com/). Use them for layout, page flow, navigation patterns, states, and merchandising feel; adapt for CareU's Bangladesh first, multi vendor marketplace and confirmed rules.

## At a glance

| # | Feature | Phase | Status |
|---|---------|-------|--------|
| A | Storefront shell, i18n, and theme | Already in place | existing |
| B | Authentication basics | Already in place | in-progress |
| C | Money primitives and test baseline | Already in place | existing |
| D | Catalog menu facade (placeholder) | Already in place | existing |
| E | Shop browse page (drift enrolled) | Already in place | existing |
| 1 | Marketplace domain model | Existing foundations (backend later) | done |
| 2 | Roles, permissions, and access control | Existing foundations (backend later) | done |
| 3 | Media storage and secure file handling | Existing foundations (backend later) | in-progress |
| 4 | UI prototype foundation and mock data | UI foundations | done |
| 5 | Prototype access and journey switcher | UI foundations | done |
| 6 | Customer home and discovery journey | Phase 1 · Customer journeys | done |
| 7 | Customer browse, search, and brand journey | Phase 1 · Customer journeys | done |
| 8 | Customer product and review journey | Phase 1 · Customer journeys | done |
| 9 | Customer cart and wishlist journey | Phase 1 · Customer journeys | done |
| 10 | Customer checkout and order confirmation journey | Phase 1 · Customer journeys | in-progress |
| 11 | Customer account, addresses, orders, and tracking journey | Phase 1 · Customer journeys | done |
| 12 | Customer support and trust pages journey | Phase 1 · Customer journeys | done |
| 13 | Seller entry, onboarding, and shop setup journey | Phase 2 · Seller journeys | done |
| 14 | Seller dashboard and shop management journey | Phase 2 · Seller journeys | in-progress |
| 15 | Seller catalog, listings, and inventory journey | Phase 2 · Seller journeys | in-progress |
| 16 | Seller orders, fulfillment, and delivery journey | Phase 2 · Seller journeys | in-progress |
| 17 | Seller earnings, payouts, and support journey | Phase 2 · Seller journeys | in-progress |
| 18 | Platform admin shell and overview journey | Phase 3 · Admin journeys | done |
| 19 | Platform seller, shop, and listing moderation journey | Phase 3 · Admin journeys | done |
| 20 | Platform catalog, pricing, and inventory operations journey | Phase 3 · Admin journeys | done |
| 21 | Platform orders, payments, COD, and delivery operations journey | Phase 3 · Admin journeys | done |
| 22 | Platform returns, refunds, disputes, support, and settlements journey | Phase 3 · Admin journeys | done |
| 23 | Platform content, theme, notifications, and analytics journey | Phase 3 · Admin journeys | in-progress |
| 24 | UI approval checkpoint and backend wiring plan | After UI approval | planned |
| 25 | Wire foundations, auth, roles, and media to the UI | Later · Backend wiring | planned |
| 26 | Wire customer commerce and fulfillment flows | Later · Backend wiring | planned |
| 27 | Wire seller operations and marketplace money flows | Later · Backend wiring | planned |
| 28 | Wire platform operations, governance, and reporting | Later · Backend wiring | planned |
| 29 | Multi branch locations for stock and fulfillment | Future | planned |
| 30 | Branch and company operations management | Future | planned |
| 31 | Employee affiliate marketing | Future | planned |
| 32 | Virtual tryout room with a dummy mannequin | Future | planned |
| 33 | Shared design system and tokens refinement | Refinement foundation | in-progress |
| 34 | Global navigation and shell refinement | Refinement foundation | done |
| 35 | Shared states and interaction feedback refinement | Refinement foundation | planned |
| 36 | Customer home and discovery refinement | Phase 4 · Customer experience | planned |
| 37 | Customer browse, search, and collection refinement | Phase 4 · Customer experience | planned |
| 38 | Customer product detail and review refinement | Phase 4 · Customer experience | planned |
| 39 | Customer cart and wishlist refinement | Phase 4 · Customer experience | planned |
| 40 | Customer checkout and confirmation refinement | Phase 4 · Customer experience | planned |
| 41 | Customer account, orders, and tracking refinement | Phase 4 · Customer experience | planned |
| 42 | Customer support, trust, and policy refinement | Phase 4 · Customer experience | planned |
| 43 | Seller entry and onboarding refinement | Phase 4 · Seller workspace | planned |
| 44 | Seller dashboard and shop management refinement | Phase 4 · Seller workspace | planned |
| 45 | Seller listings, catalog, and inventory refinement | Phase 4 · Seller workspace | planned |
| 46 | Seller orders, fulfillment, and delivery refinement | Phase 4 · Seller workspace | planned |
| 47 | Seller earnings, payouts, and support refinement | Phase 4 · Seller workspace | planned |
| 48 | Platform admin shell and overview refinement | Phase 4 · Admin workspace | planned |
| 49 | Platform moderation refinement | Phase 4 · Admin workspace | planned |
| 50 | Platform catalog and inventory operations refinement | Phase 4 · Admin workspace | planned |
| 51 | Platform orders, payments, COD, and delivery refinement | Phase 4 · Admin workspace | planned |
| 52 | Platform returns, disputes, support, and settlements refinement | Phase 4 · Admin workspace | planned |
| 53 | Platform content, theme, notifications, and analytics refinement | Phase 4 · Admin workspace | planned |
| 54 | Responsive behavior pass across all surfaces | Phase 4 · Cross cutting quality | planned |
| 55 | Accessibility conformance pass · Beta | Phase 4 · Cross cutting quality | planned |
| 56 | Bilingual parity and Bangla typography pass | Phase 4 · Cross cutting quality | planned |
| 57 | Public page SEO metadata refinement | Phase 4 · Cross cutting quality | planned |
| 58 | Performance measurement and tuning for public pages | Phase 4 · Cross cutting quality | planned |

## Already in place (brownfield)

### A. Storefront shell, i18n, and theme · existing
Next.js app shell with locale routing for English and Bangla, shared layout, fonts, theme, the refreshed header and footer, and the storefront routes. code in `app/[locale]/`, `components/storefront/header/`, `components/storefront/footer/`, `lib/i18n/`

### B. Authentication basics · in-progress
Better Auth with phone and email one time codes, session helpers, and the base auth database models. Role and permission enforcement for the full marketplace is still to come. Real auth enforcement is deferred during the UI prototype phase and will be wired later. code in `lib/auth.ts`, `lib/session.ts`, `lib/auth-client.ts`, `prisma/schema/auth.prisma`, `app/api/auth/`

### C. Money primitives and test baseline · existing
Integer poisha helpers, rounding, allocation, and discount pipeline with T1 money tests in place. code in `lib/money/`, `tests/money/`

### D. Catalog menu facade (placeholder) · existing
Static seeded category and menu data served behind a cache facade for the storefront header. code in `lib/catalog/menu.ts`, `lib/catalog/menu.types.ts`

### E. Shop browse page · existing
Drift enrolled during this pass. A built shop browse surface using the shared browse view with mock support and tests, with no earlier scope row. code in `app/[locale]/(storefront)/shop/page.tsx`, `components/storefront/browse/`, `lib/mock/browse/`

## Existing foundations (kept, backend wiring deferred until after UI approval)

These records and specs stay in place. During the UI first Facade phase, do not extend their backend behavior unless it is required to render or navigate the prototype. Use placeholder and mock data in the UI instead.

### 1. Marketplace domain model · done
Core records for sellers, shops, CareU as first party, categories, products and variants, inventory, carts, orders, payments, shipments, and audit history, recorded so later backend wiring has one consistent model.
**Done when:** the marketplace entities, relationships, and key constraints remain recorded in a spec and the schema can support later slices without breaking rewrites.
spec [0001](../specs/0001-marketplace-domain-model/index.md)
code in `prisma/schema/enums.prisma`, `prisma/schema/seller.prisma`, `prisma/schema/catalog.prisma`, `prisma/schema/inventory.prisma`, `prisma/schema/customer.prisma`, `prisma/schema/order.prisma`, `prisma/schema/payment.prisma`, `prisma/schema/trust.prisma`, `prisma/schema/auth.prisma`, `prisma/migrations/20261112074041_marketplace_domain_model`
- [x] Design it (spec): `/architect marketplace domain model`
- [x] Build it: `/develop marketplace domain model`
  - [x] Milestone 1: add shared enums and core identity/shop schema (`SellerApplication`, `SellerVerificationDocument`, `Shop`, `ShopMembership`) with ownership and status fields, satisfies **AC-1**, **AC-8**
  - [x] Milestone 2: add catalog and sellable offer schema (`Category`, `CategoryAttribute`, `Product`, `ProductVariant`, `Listing`, `ListingVariant`, `ListingMedia`) with shared and unique listing support, satisfies **AC-2**, **AC-8**
  - [x] Milestone 3: add order, fulfillment, inventory, reservation, and persisted customer records (parent `Order`, per shop `Shipment`/`OrderItem`, histories, stock models, `SavedAddress`, `Wishlist`) with snapshots and scope anchors, satisfies **AC-3**, **AC-4**, **AC-8**, **AC-9**
  - [x] Milestone 4: add payment, money, COD reconciliation, trust, operations, and audit models, then review constraints/indexes and create/verify the migration and generated client, satisfies **AC-5**, **AC-6**, **AC-7**, **AC-8**, **AC-9**
  - [x] Rework: apply 2026-11-12 review findings (money as BIGINT poisha, snapshot/cascade/history/integrity fixes, updated migration/spec/tests)
- [x] Rework: apply 2026-11-12 rereview integrity top up (rating and item status guards, shipment uniqueness, terminal attribution, stock movement idempotency, typed support author, default uniqueness)
- [x] Verify it: `/check verify marketplace domain model`
- [x] Test it: `/test marketplace domain model`
- [x] Review it (fresh model): `/check review marketplace domain model`
- [x] Document it: `/document marketplace domain model`

### 2. Roles, permissions, and access control · done
Roles for customers, seller owners and staff, and platform staff, with shop scoped and platform scoped permissions designed and recorded. Real server side enforcement across marketplace flows is deferred until backend wiring after UI approval.
**Done when:** the permission model remains recorded in a spec and protected actions can be granted or denied by trusted server side roles and scopes when backend wiring resumes.
spec [0002](../specs/0002-roles-permissions-access-control/index.md) · code in `lib/authz/`, `app/api/authz/roles/route.ts`, `app/[locale]/(storefront)/forbidden/page.tsx`, `scripts/bootstrap-super-admin.ts`, `prisma/schema/rbac.prisma`, `prisma/migrations/20261112103000_roles_permissions_access_control`, `tests/acceptance-gates.test.ts`, `tests/authz-catalog.test.ts`, `tests/authz-milestone5.test.ts`, `tests/authz-access-control.test.ts`
- [x] Design it (spec): `/architect roles, permissions, and access control`
- [x] Build it: `/develop roles, permissions, and access control`
  - [x] Milestone 1: add `PlatformRole`, `PlatformRoleGrantSource`, and `ShopRole` enums, the `PlatformRoleAssignment` model with grant/revoke history, and `ShopMembership` role and lifecycle fields, with hand authored partial unique indexes for live assignments and live memberships, satisfies **AC-1**
  - [x] Milestone 2: write the typed permission catalog, role bundles, `OWNER_BUNDLE`, super admin exclusive set, CareU shop mapping, and resource access matrix with a completeness test, satisfies **AC-2**
  - [x] Milestone 3: resolve effective access from the session plus the database (`getActor`, live platform roles, ACTIVE membership, owner derivation, verified contact, shop status gate) and implement the evaluator, guards, and `AuthorizationDecision` adapters, satisfies **AC-3**, **AC-4**, **AC-5**, **AC-7**, **AC-10**
  - [x] Milestone 4: implement platform role grant/revoke, shop staff assign/remove, and refund and payout approval guards with self grant, role conflict, self approval, and last super admin protection, every change audited, satisfies **AC-6**, **AC-8**, **AC-9**
  - [x] Milestone 5: add the idempotent bootstrap script, wire guards into one real protected entry point with the localized 403 and login redirect, and land the probe, revocation, conflict, and locked revocation tests, satisfies **AC-4**, **AC-5**, **AC-6**, **AC-9**, **AC-11**
- [x] Verify it: `/check verify roles, permissions, and access control`
- [x] Test it: `/test roles, permissions, and access control`
- [x] Review it (fresh model): `/check review roles, permissions, and access control`
- [x] Document it: `/document roles, permissions, and access control` (PR description prepared)

### 3. Media storage and secure file handling · in-progress
Cloudflare R2 design and backend foundation for public product media and private documents. Backend work is paused during the UI first phase; use placeholder images and files in the prototype and resume milestone 5 and integration after UI approval.
**Done when:** the R2 storage design remains recorded in a spec, and when resumed uploads are validated and private files are served only through controlled access.
spec [0003](../specs/0003-media-storage-secure-file-handling/index.md) · code in `lib/media/`, `app/api/media/`, `prisma/schema/media.prisma`, `prisma/migrations/20261113130000_media_storage_secure_file_handling`, `docs/specs/0003-media-storage-secure-file-handling/integration-notes.md`, `tests/media-foundation.test.ts`
- [x] Design it (spec): `/architect media storage and secure file handling`
- [ ] Build it (paused during UI first): `/develop media storage and secure file handling`
  - [x] Milestone 1: schema, migration, and storage utilities (R2 config, key/URL/TTL helpers, validation), satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-6**
  - [x] Milestone 2: upload intent and finalize thread (presigned direct upload, verification, idempotent activation), satisfies **AC-1**, **AC-2**, **AC-6**
  - [x] Milestone 3: private access grants and audit logging (including denied and anonymous attempts), satisfies **AC-3**, **AC-4**, **AC-6**
  - [x] Milestone 4: media listing, metadata, reorder/replace/remove, history and evidence rules, and safe cleanup, satisfies **AC-1**, **AC-3**, **AC-5**, **AC-6**
  - [ ] Milestone 5: hardening, focused tests, and integration notes (env vars, CORS, permissions), satisfies **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-6**
- [ ] Verify it: `/check verify media storage and secure file handling`
- [ ] Test it: `/test media storage and secure file handling`
- [ ] Review it (fresh model): `/check review media storage and secure file handling`
- [ ] Document it: `/document media storage and secure file handling`

## UI foundations

Keep foundations only where needed to render and navigate the UI. Build order for the UI prototype (confirmed): 4, then 5, then Phase 1 customer journeys (6 to 12).

### 4. UI prototype foundation and mock data · done
Set up the shared UI building blocks for the Facade prototype: design direction, layout primitives, reusable page states, and a simple mock data layer so screens can render convincingly without real database reads or writes. Decision (confirmed): adapted Aniq patterns for CareU identity (Bangladesh first, EN/BN, BDT, multi vendor plus CareU first party); representative static fixtures per journey covering happy path and key empty, loading, error, and success states.
**Done when:** the design direction and mock data approach are recorded, and shared components can render navigation, lists, details, forms, empty, loading, error, and success states across the prototype.
spec [0004](../specs/0004-ui-prototype-foundation-and-mock-data/index.md) · code in `lib/mock/`, `components/storefront/primitives/`, `components/storefront/states/`, `components/prototype/`, `app/[locale]/(storefront)/prototype/page.tsx`, `lib/catalog/menu.ts`
- [x] Design it (spec): `/architect ui prototype foundation and mock data`
- [x] Build it: `/develop ui prototype foundation and mock data`
  - [x] Milestone 1: create `lib/mock/` types, domain modules, and representative fixtures with scenario helpers for all phase groups, satisfies **AC-1**, **AC-2**
  - [x] Milestone 2: add reusable layout primitives and practical design tokens adapted to CareU, satisfies **AC-3**, **AC-5**
  - [x] Milestone 3: add loading, empty, error, success, and form feedback primitives, satisfies **AC-4**, **AC-5**
  - [x] Milestone 4: refactor shared shell and `lib/catalog/menu.ts` onto the foundation while keeping routes navigable, satisfies **AC-5**, **AC-6**
  - [x] Milestone 5: add the internal showcase, local placeholder assets, and consistency pass (bilingual, integer BDT, no real backend/auth), satisfies **AC-2**, **AC-4**, **AC-5**, **AC-6**, **AC-7**

### 5. Prototype access and journey switcher · done
Add easy UI only access for the prototype so you can move through customer, seller, and platform admin journeys without real auth enforcement, while still showing sign in and sign in required screens where CareU policy requires them. Decision (confirmed): a persistent prototype UI switcher to jump between mock personas and views (guest, signed in customer, seller owner or staff, platform roles) and reach sign in required screens as UI flows.
**Done when:** a prototype user can enter customer, seller, and admin areas, see mock signed in states and role views, and reach policy correct sign in required screens without real backend checks.
spec [0005](../specs/0005-prototype-access-and-journey-switcher/index.md) · code in `lib/prototype/`, `components/prototype/PrototypeAccessSwitcher.tsx`, `components/prototype/PrototypeGate.tsx`, `app/[locale]/layout.tsx`
- [x] Design it (spec): `/architect prototype access and journey switcher`
- [x] Build it: `/develop prototype access and journey switcher`
  - [x] Milestone 1: define typed persona/shortcut/session config and implement shared browser persisted session state with safe guest fallback, satisfies **AC-2**, **AC-3**, **AC-4**, **AC-6**, **AC-7**
  - [x] Milestone 2: build the clearly labeled floating switcher UI with persona picker and grouped journey shortcuts, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-7**
  - [x] Milestone 3: mount the provider and switcher in the root locale layout and add the shared sign in required gate and placeholder handling, satisfies **AC-1**, **AC-3**, **AC-5**, **AC-6**, **AC-7**
  - [x] Milestone 4: extend mock persona foundations, apply gates to representative protected prototype flows, and complete consistency and boundary checks, satisfies **AC-1**, **AC-2**, **AC-4**, **AC-5**, **AC-6**, **AC-7**

## Phase 1: Customer journeys (UI prototype)

Build each customer journey as a complete clickable flow on placeholder and mock data, including navigation and empty, loading, error, and success states, before moving to the next journey.

### 6. Customer home and discovery journey · done
Prototype the storefront home and discovery experience: hero and merchandising sections, category and brand entry points, promotions and editorial style highlights, header and footer navigation, inspired by the reference sites and adapted to CareU.
**Done when:** a visitor can move through home, featured sections, and entry points into browse flows with believable content and all key page states.
spec [0006](../specs/0006-customer-home-discovery/index.md) · code in `lib/mock/home/`, `components/storefront/home/`, `app/[locale]/(storefront)/page.tsx`, `app/[locale]/(storefront)/category/[slug]/page.tsx`, `app/[locale]/(storefront)/product/[slug]/page.tsx`, `app/[locale]/(storefront)/brand/[slug]/page.tsx`, `app/[locale]/(storefront)/campaign/[slug]/page.tsx`, `app/[locale]/(storefront)/prototype/page.tsx`
- [x] Design it (spec): `/architect customer home and discovery journey`
- [x] Build it: `/develop customer home and discovery journey`
  - [x] Milestone 1: add the home discovery mock contract, fixtures, scenario helpers, and composed getters that reuse existing catalog, brand, and product mocks, satisfies **AC-1**, **AC-2**, **AC-4**, **AC-5**, **AC-6**
  - [x] Milestone 2: build reusable, server first home section blocks (hero, trust strip, featured categories, promotions, featured products, brand highlights, editorial, closing links) with responsive, performance minded layout, satisfies **AC-1**, **AC-2**, **AC-4**, **AC-5**
  - [x] Milestone 3: compose the storefront home route and add navigable prototype placeholder routes for category, product, brand, and campaign discovery targets, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-6**
  - [x] Milestone 4: add scenario preview coverage and a resilience pass (loading, empty, error handling, safe fallbacks, and prototype boundary checks), satisfies **AC-3**, **AC-4**, **AC-5**, **AC-6**

### 7. Customer browse, search, and brand journey · done
Prototype category, collection, search, and brand browsing with filters, sorting, pagination or load more, breadcrumbs, and clear empty and no result states on mock catalog data.
**Done when:** a customer can browse categories and brands, refine results, search, and open products through a complete, navigable UI flow with its states.
spec [0007](../specs/0007-customer-browse-search-brand-journey/index.md) · code in `lib/mock/browse/`, `components/storefront/browse/`, `components/storefront/header/SearchBar.tsx`, `components/storefront/header/SearchAutocomplete.tsx`, `app/[locale]/(storefront)/category/[slug]/page.tsx`, `app/[locale]/(storefront)/brand/[slug]/page.tsx`, `app/[locale]/(storefront)/search/page.tsx`, `app/[locale]/(storefront)/collection/[slug]/page.tsx`, `app/[locale]/(storefront)/prototype/page.tsx`, `lib/i18n/messages/en.json`, `lib/i18n/messages/bn.json`
- [x] Design it (spec): `/architect customer browse, search, and brand journey`
- [x] Build it: `/develop customer browse, search, and brand journey`
  - [x] Milestone 1: add browse and collection mock contracts, deterministic support data, URL state parsing, and shared resolver/getter logic for cards, facets, sort, pagination, breadcrumbs, suggestions, and composed page results, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-6**, **AC-7**
  - [x] Milestone 2: build reusable server first browse UI (breadcrumbs, responsive filter panel or drawer with active chips, sort, rich product grid/cards, pagination, and state blocks) and compose upgraded category, brand, search routes plus the new collection route, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-6**, **AC-7**
  - [x] Milestone 3: add header search autocomplete and clickable UI only wishlist/cart quick action feedback with local client state, satisfies **AC-4**, **AC-5**, **AC-7**
  - [x] Milestone 4: add prototype showcase/state preview coverage and complete responsive, accessibility, fallback, and boundary checks across all browse surfaces, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-6**, **AC-7**

### 8. Customer product and review journey · done
Prototype product detail pages with galleries, variant selection, price and availability display, seller or shop context, related products, and review presentation on mock data, including future facing space for supported experiences.
**Done when:** a customer can view a product, switch variants, understand availability and shop context, see review and related item states, and continue to cart or wishlist flows.
spec [0008](../specs/0008-customer-product-and-review-journey/index.md) · code in `lib/mock/pdp/`, `components/storefront/product/`, `app/[locale]/(storefront)/product/[slug]/page.tsx`, `app/[locale]/(storefront)/prototype/page.tsx`, `lib/mock/catalog/`, `lib/mock/trust/`, `lib/mock/index.ts`, `lib/i18n/messages/en.json`, `lib/i18n/messages/bn.json`
- [x] Design it (spec): `/architect customer product and review journey`
- [x] Build it: `/develop customer product and review journey`
  - [x] Milestone 1: add PDP mock contracts, fixtures, and safe catalog/trust/identity extensions (including highlights, specifications, and frequently bought together mappings), satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-6**
  - [x] Milestone 2: implement deterministic PDP resolvers and URL safe variant selection (breadcrumbs, representative shop context, gallery fallback, review summary/list mapping, cross sell groups, recently viewed fallback data), satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-6**
  - [x] Milestone 3: build reusable server first PDP UI sections (purchase block, variant and availability display, details/specs, reviews with gated write review entry, cross sell/related blocks, future experience placeholder), satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-6**
  - [x] Milestone 4: compose the product route and wire interactions (server resolved data, variant URL sync, UI only wishlist/cart feedback, recently viewed prototype behavior, navigable placeholder handoff), satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-6**
  - [x] Milestone 5: add prototype state/scenario coverage and complete responsive, accessibility, bilingual, integer BDT, fallback, and boundary checks, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-6**

### 9. Customer cart and wishlist journey · done
Prototype cart and wishlist screens as complete UI flows with item lists, quantity and selection changes, saved for later style states if useful, and clear empty and error states using browser side or mock data only.
**Done when:** a signed in mock customer can add, view, update, and remove items in cart and wishlist and move onward to checkout or browsing.
spec [0009](../specs/0009-customer-cart-and-wishlist-journey/index.md)
- [x] Design it (spec): `/architect customer cart and wishlist journey`
- [x] Build it: `/develop customer cart and wishlist journey`
  - [x] Milestone 1: build the cart and wishlist page shells on mock data, with shop grouping, item rows, selection controls, summary, and empty, loading, and error states, satisfies **AC-1**, **AC-3**, **AC-4**, **AC-5**, **AC-10**, **AC-16**
  - [x] Milestone 2: add the persisted Zustand store and mock catalog resolution helpers, satisfies **AC-11**, **AC-12**, **AC-13**, **AC-14**
  - [x] Milestone 3: wire cart, saved for later, and wishlist actions to the store, including quantity caps, selection, moves, and quantity merge, satisfies **AC-1**, **AC-4**, **AC-6**, **AC-7**, **AC-8**, **AC-9**, **AC-12**
  - [x] Milestone 4: integrate product and browse add actions and switch header counts to store selectors, satisfies **AC-11**, **AC-13**
  - [x] Milestone 5: add the prototype sign in gates and the checkout placeholder route using only selected available items, satisfies **AC-2**, **AC-8**, **AC-15**

### 10. Customer checkout and order confirmation journey
Prototype the checkout flow on mock data: address selection, delivery option display, payment method selection screens (cash on delivery and online payment UI), order summary, confirmation, and failure states. Follow CareU policy: no guest checkout and no real stock reservation or payment processing.
**Done when:** a mock signed in customer can complete or fail a checkout UI flow, see clear confirmation and error states, and understand per shop and total summaries without backend writes.
spec [0010](../specs/0010-customer-checkout-and-order-confirmation-journey/index.md)
- [x] Design it (spec): `/architect customer checkout and order confirmation journey`
- [x] Build it: `/develop customer checkout and order confirmation journey`
  - [x] Milestone 1: add `react-hook-form`, `zod`, and `@hookform/resolvers`, add checkout and confirmation message namespaces for `en` and `bn`, and create the `lib/mock/checkout` contracts, fixtures, scenario helpers, delivery rule table, order number generator, placement helper, and session storage helpers, satisfies **AC-2**, **AC-5**, **AC-7**, **AC-12**, **AC-13**, **AC-15**
  - [x] Milestone 2: build the one page checkout shell with the customer gate and the ordered address, delivery, payment, and summary sections, then wire cart selection and buy now draft creation with blocked empty and unavailable states, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-14**
  - [x] Milestone 3: implement the saved address picker and inline `react-hook-form` and `zod` address form, then the delivery and payment sections including the labeled mock gateway panel and the required failure states, satisfies **AC-6**, **AC-7**, **AC-8**, **AC-9**, **AC-10**
  - [x] Milestone 4: implement snapshot totals with `lib/money`, the late availability block, the disabled state and retry during placement, and the separate confirmation route with deterministic order number, per shop summary, and session storage refresh, satisfies **AC-11**, **AC-12**, **AC-13**
  - [x] Milestone 5: complete the prototype switcher scenario coverage and the bilingual, integer BDT, local asset, responsive, and state consistency pass, satisfies **AC-2**, **AC-9**, **AC-15**

### 11. Customer account, addresses, orders, and tracking journey
Prototype customer account areas: profile, saved addresses, order history and detail, per shipment status views, and order tracking. Follow CareU policy: tracking requires sign in. Use mock order and shipment states.
**Done when:** a mock signed in customer can manage profile and address screens, review orders, and track shipments through complete UI states.
spec [0011](../specs/0011-customer-account-orders-tracking-journey/index.md) · code in `lib/mock/account/`, `lib/store/account/`, `components/storefront/account/`, `app/[locale]/(storefront)/account/`, `app/[locale]/(storefront)/order/track/page.tsx`, `lib/prototype/config.ts`, `lib/prototype/session.tsx`, `app/[locale]/layout.tsx`, `lib/i18n/messages/en.json`, `lib/i18n/messages/bn.json`, `docs/specs/0011-customer-account-orders-tracking-journey/verify.md`
- [x] Design it (spec): `/architect customer account, addresses, orders, and tracking journey`
- [x] Build it: `/develop customer account, addresses, orders, and tracking journey`
  - [x] Milestone 1: add account, address, order, detail, and tracking message namespaces for en and bn plus noindex metadata, then create the `lib/mock/account` contracts, fixtures, scenario helpers, status derivation, not found results, and getters, satisfies **AC-2**, **AC-5**, **AC-6**, **AC-7**, **AC-10**, **AC-11**, **AC-14**
  - [x] Milestone 2: create the versioned `lib/store/account` with skipHydration, manual rehydrate, normalized merge, selectors, and persona reset, then build the nested account shell with profile and address pages and wire save, delete with confirm, and set default with zod validation, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-12**, **AC-13**, **AC-14**
  - [x] Milestone 3: build order history with status tabs and counts and order detail with snapshots, per shop groups, totals, and shipment cards, satisfies **AC-5**, **AC-6**, **AC-14**
  - [x] Milestone 4: build the tracking view from shipment status events with progress steps, timeline, and the exception alert and support link, then extend the prototype switcher with all account scenarios and the unknown value fallback, satisfies **AC-7**, **AC-8**, **AC-9**, **AC-13**
  - [x] Milestone 5: run the boundary pass over ownership filtering, bilingual strings, Intl dates, integer BDT money, local assets, responsive layout, and the no backend guarantee, satisfies **AC-2**, **AC-10**, **AC-11**, **AC-14**

### 12. Customer support and trust pages journey · done
Prototype help and trust surfaces: contact and FAQ, order linked support entry points, return and policy information, and legal pages (privacy, terms, consent) as navigable content screens.
**Done when:** a customer can find help, start a support style flow in UI, and read trust and legal pages with consistent navigation and states.
spec [0012](../specs/0012-customer-support-and-trust-pages-journey/index.md) · code in `lib/mock/support/`, `lib/store/support/`, `lib/support/`, `components/support/`, `app/[locale]/(storefront)/support/`, `app/[locale]/(storefront)/policies/[slug]/page.tsx`, `app/sitemap.ts`, `app/robots.ts`, `lib/prototype/config.ts`, `lib/i18n/messages/en.json`, `lib/i18n/messages/bn.json`
- [x] Design it (spec): `/architect customer support and trust pages journey`
- [x] Build it: `/develop customer support and trust pages journey`
  - [x] Milestone 1: add support and policy message namespaces for en and bn, replace the stub footer with grouped links, and create the `lib/mock/support` contract with help and policy fixtures, pending markers, and scenario helpers, satisfies **AC-2**, **AC-4**, **AC-5**, **AC-6**, **AC-11**, **AC-12**, **AC-13**, **AC-17**
  - [x] Milestone 2: build the public support hub with URL bound search, categories, popular articles, contact card, and policy links, then article detail and policy routes with breadcrumbs and not found states, satisfies **AC-1**, **AC-3**, **AC-4**, **AC-5**, **AC-6**
  - [x] Milestone 3: replace the tracking and order detail support placeholder with a validated order linked entry and create the versioned support draft store with persona reset, satisfies **AC-1**, **AC-7**, **AC-10**
  - [x] Milestone 4: build the gated contact intake, case list, and case detail with ownership filtering, status events, retry, and every switcher scenario, satisfies **AC-8**, **AC-9**, **AC-11**, **AC-12**, **AC-13**, **AC-14**
  - [x] Milestone 5: add metadata base, canonical and language alternates, BreadcrumbList and Organization structured data, sitemap and robots, then run the boundary pass, satisfies **AC-15**, **AC-16**, **AC-17**

## Phase 2: Seller journeys (UI prototype)

Build each seller journey as a complete clickable flow on placeholder and mock data, including navigation and empty, loading, error, and success states, before moving to the next journey.

### 13. Seller entry, onboarding, and shop setup journey · done
Prototype seller application, verification document submission views, approval status screens, and initial shop setup for one shop per account, using mock states and no real review actions.
**Done when:** a seller can move through apply, pending, approved or rejected, and shop setup screens with clear states and next steps.
spec [0013](../specs/0013-seller-journeys/index.md)
- [x] Design it (spec): `/architect seller entry, onboarding, and shop setup journey`
- [x] Build it: `/develop seller entry, onboarding, and shop setup journey`
  - [x] Milestone 1: add seller and shop mock extensions, document checklist getters, the onboarding store, and the shared seller entry gate, satisfies **AC-1**, **AC-2**, **AC-4**
  - [x] Milestone 2: build application forms, validation, status screens, and private document placeholders, satisfies **AC-2**, **AC-3**, **AC-4**
  - [x] Milestone 3: build shop setup with the one shop per account guard and run the scenario, bilingual, noindex, and switcher shortcut pass, satisfies **AC-5**, **AC-6**
  - code in `app/[locale]/(storefront)/seller/`, `components/seller/`, `lib/store/seller/`, `lib/mock/seller/`, `lib/seller/seo.ts`

### 14. Seller dashboard and shop management journey · in-progress
Prototype the seller home dashboard and shop management: shop profile, staff and role views, shop status controls, and key summary cards, all on mock data and scoped to one shop in the UI.
**Done when:** a mock seller user can navigate their dashboard and manage shop information and status screens with complete UI states.
spec [0013](../specs/0013-seller-journeys/index.md)
- [x] Design it (spec): `/architect seller dashboard and shop management journey`
- [x] Build it: `/develop seller dashboard and shop management journey`
  - [x] Milestone 1: add shop summary and staff getters, the shop management store, the seller shell navigation, and the role aware dashboard, satisfies **AC-1**, **AC-2**, **AC-3**
  - [x] Milestone 2: build shop profile and staff screens with validation and simulated invite, role, and removal actions, satisfies **AC-2**, **AC-3**, **AC-5**
  - [x] Milestone 3: build shop status screens and run the scenario, bilingual, noindex, and switcher shortcut pass, satisfies **AC-4**, **AC-5**, **AC-6**

### 15. Seller catalog, listings, and inventory journey · in-progress
Prototype listing and inventory management screens: create and edit products and variants, pricing, media placeholders, stock views, low stock and out of stock states, and moderation status displays on mock data.
**Done when:** a mock seller or CareU shop user can move through listing and inventory screens with believable data, validation style feedback, and all key states.
spec [0013](../specs/0013-seller-journeys/index.md)
- [x] Design it (spec): `/architect seller catalog, listings, and inventory journey`
- [x] Build it: `/develop seller catalog, listings, and inventory journey`
  - [x] Milestone 1: add listing, media placeholder, catalog option, and inventory getters plus the versioned listing store, satisfies **AC-1**, **AC-2**, **AC-4**
  - [x] Milestone 2: build listing list and detail screens and product and variant editors with validation, integer BDT pricing, media placeholders, and moderation labels, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-5**
  - [x] Milestone 3: build inventory views and simulated adjustments, then run the scenario, bilingual, noindex, and switcher shortcut pass, satisfies **AC-4**, **AC-5**, **AC-6**

### 16. Seller orders, fulfillment, and delivery journey · in-progress
Prototype seller order management: order and shipment lists, detail views, fulfillment status steps, delivery and tracking fields, and proof of delivery capture views as UI only mock flows.
**Done when:** a mock seller can review orders, progress shipment states, and view delivery details through complete UI flows.
spec [0013](../specs/0013-seller-journeys/index.md)
- [x] Design it (spec): `/architect seller orders, fulfillment, and delivery journey`
- [x] Build it: `/develop seller orders, fulfillment, and delivery journey`
  - [x] Milestone 1: add shipment, order context, delivery assignment, and cash on delivery getters plus the versioned fulfillment store, satisfies **AC-1**, **AC-2**
  - [x] Milestone 2: build shipment lists and detail with snapshots, status history, separate payment status, fulfillment steps, and partial action views, satisfies **AC-1**, **AC-2**, **AC-3**
  - [x] Milestone 3: build delivery assignment, proof of delivery placeholders, and cash on delivery status views, then run the scenario, bilingual, noindex, and switcher shortcut pass, satisfies **AC-4**, **AC-5**, **AC-6**

### 17. Seller earnings, payouts, and support journey · in-progress
Prototype seller facing money and help views: commission and balance summaries, payout history, COD related status views, and support or dispute entry points, clearly separated from CareU first party treatment in labels and mock data.
**Done when:** a mock seller can understand earnings, payout, and support screens with clear states and no real financial processing.
spec [0013](../specs/0013-seller-journeys/index.md) · code in `lib/mock/seller/`, `lib/store/seller/`, `components/seller/money/`, `components/seller/support/`, `app/[locale]/(storefront)/seller/`, `lib/prototype/config.ts`, `lib/i18n/messages/en.json`, `lib/i18n/messages/bn.json`
- [x] Design it (spec): `/architect seller earnings, payouts, and support journey`
- [x] Build it: `/develop seller earnings, payouts, and support journey`
  - [x] Milestone 1: add money, payout, commission, cash on delivery, and seller case getters plus the versioned money and support draft stores, satisfies **AC-1**, **AC-2**, **AC-6**
  - [x] Milestone 2: build the money hub, payout history, and cash on delivery status screens with first party separation and unconfirmed policy labels, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-5**
  - [x] Milestone 3: build support and dispute entry screens, then run the scenario, bilingual, noindex, and switcher shortcut pass, satisfies **AC-3**, **AC-6**

## Phase 3: Platform and admin journeys (UI prototype)

Build each platform and admin journey as a complete clickable flow on placeholder and mock data, including navigation and empty, loading, error, and success states, before moving to the next journey.

### 18. Platform admin shell and overview journey · done
Prototype the platform admin shell: navigation, overview dashboard, key metrics cards, alerts, and role aware entry points inspired by the reference admin demo but adapted to CareU operations.
**Done when:** a mock platform user can move through the admin home and reach each admin area with consistent layout and states.
spec [0014](../specs/0014-platform-admin-shell-overview/index.md)
- [x] Design it (spec): `/architect platform admin shell and overview journey`
- [x] Build it: `/develop platform admin shell and overview journey`
  - [x] Milestone 1: add typed platform admin mock contracts, fixtures, scenario helpers, persona scope mapping, and route/area config, satisfies **AC-2**, **AC-4**, **AC-5**
  - [x] Milestone 2: build the admin shell layout and rich overview dashboard with metric cards, Recharts charts, breakdowns, recent activity tables, and alerts, satisfies **AC-1**, **AC-2**, **AC-4**, **AC-5**, **AC-6**
  - [x] Milestone 3: build tailored landings for the five Phase 3 areas with role aware visibility and no access states for restricted direct visits, satisfies **AC-2**, **AC-3**, **AC-5**, **AC-6**
  - [x] Milestone 4: complete default, loading, empty, error, inline, and gate states, then register shortcuts/scenarios, add `en`/`bn` strings, apply `noindex`, and run the prototype boundary pass, satisfies **AC-1**, **AC-2**, **AC-5**, **AC-6**, **AC-7**

### 19. Platform seller, shop, and listing moderation journey
Prototype admin screens for seller applications, shop approvals and status, listing review and moderation, and trust actions using mock records and review states.
**Done when:** a mock admin can review sellers, shops, and listings through complete approval, rejection, and moderation UI flows.
spec [0015](../specs/0015-platform-seller-shop-listing-moderation/index.md)
- [x] Design it (spec): `/architect platform seller, shop, and listing moderation journey`
- [x] Build it: `/develop platform seller, shop, and listing moderation journey`
  - [x] Milestone 1: add moderation mock contracts, fixtures, getters, persona scope, and the versioned browser store with zod decision schemas and persona reset, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-11**, **AC-12**
  - [x] Milestone 2: build the moderation hub, seller application queue, and application detail with evidence, history, decision, and resubmission, satisfies **AC-1**, **AC-5**, **AC-6**, **AC-14**
  - [x] Milestone 3: build shop status and listing review queues and details with visibility labels and review decisions, satisfies **AC-7**, **AC-8**, **AC-14**
  - [x] Milestone 4: build the trust actions flow and apply persona visibility and gates, satisfies **AC-9**, **AC-10**
  - [x] Milestone 5: complete scenario states, bilingual strings, pagination, noindex metadata, sitemap exclusion, and the boundary pass, satisfies **AC-2**, **AC-12**, **AC-13**

### 20. Platform catalog, pricing, and inventory operations journey · done
Prototype CareU and platform catalog operations: categories and attributes, CareU first party products and pricing views, procurement and stock operation screens, and low stock states on mock data.
**Done when:** a mock platform operator can navigate catalog, pricing, and inventory screens and see clear operational states without real writes.
spec [0016](../specs/0016-platform-catalog-pricing-inventory-operations/index.md)
- [x] Design it (spec): `/architect platform catalog, pricing, and inventory operations journey`
- [x] Build it: `/develop platform catalog, pricing, and inventory operations journey`
  - [x] Milestone 1: add catalog mock contracts, seeded fixtures, localized text, getters, scope map, scenario helpers, zod schemas, and the versioned store with persona reset, satisfies **AC-2**, **AC-3**, **AC-5**, **AC-6**, **AC-11**, **AC-13**
  - [x] Milestone 2: build the operations hub, category tree, and product pricing screens with category create and price set actions, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**
  - [x] Milestone 3: build procurement and inventory screens with receipts, stock ledger, adjustments, and low stock alerts, satisfies **AC-5**, **AC-6**, **AC-7**, **AC-8**
  - [x] Milestone 4: wire role gates, activity history, validation and recovery, scenarios, messages, noindex metadata, and the boundary pass, satisfies **AC-9**, **AC-10**, **AC-11**, **AC-12**, **AC-14**

### 21. Platform orders, payments, COD, and delivery operations journey · done
Prototype operations screens for orders, shipments, payment states, cash on delivery tracking, delivery assignment, and tracking oversight, reflecting CareU ownership of COD workflows in labels and states.
**Done when:** a mock operations user can inspect and progress order, payment, COD, and delivery UI flows with complete states on mock data.
spec [0017](../specs/0017-platform-orders-payments-cod-delivery-operations/index.md)
- [x] Design it (spec): `/architect platform orders, payments, cod, and delivery operations journey`
- [x] Build it: `/develop platform orders, payments, cod, and delivery operations journey`
  - [x] Milestone 1: add operations mock contracts, seeded fixtures, getters, scenario helpers, persona scope, zod schemas, and the versioned store with persona reset, satisfies **AC-12**, **AC-13**, **AC-14**, **AC-15**
  - [x] Milestone 2: build the operations hub and the orders queue and detail thread with snapshots, shipment history, and simulated steps, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-16**
  - [x] Milestone 3: build payments and cash on delivery work areas with reasoned reconciliation, lifecycle records, discrepancy resolution, and activity events, satisfies **AC-4**, **AC-5**, **AC-6**, **AC-7**, **AC-11**
  - [x] Milestone 4: build delivery assignment and proof views, then apply role gates, scenario states, bilingual strings, noindex metadata, switcher shortcuts, and the boundary pass, satisfies **AC-8**, **AC-9**, **AC-10**, **AC-11**, **AC-14**, **AC-15**, **AC-16**

### 22. Platform returns, refunds, disputes, support, and settlements journey · done
Prototype admin and finance adjacent screens for returns, refunds, disputes, support cases, seller balances, and payout batches, keeping support and financial views clearly separated in the UI.
**Done when:** a mock authorized user can follow review and resolution style flows and see recorded outcomes and money impact states in UI only.
spec [0018](../specs/0018-platform-returns-refunds-disputes-support-settlements/index.md) · code in `lib/mock/platform-admin/returns-support/`, `lib/store/admin/returns-support-*`, `lib/store/account/return-requests.ts`, `components/admin/returns-support/`, `components/storefront/account/ReturnRequestPanel.tsx`, `app/[locale]/(admin)/admin/returns-support/`, `tests/returns-support-prototype.test.ts`
- [x] Design it (spec): `/architect platform returns, refunds, disputes, support, and settlements journey`
- [x] Build it: `/develop platform returns, refunds, disputes, support, and settlements journey`
  - [x] Milestone 1: add the typed returns support contract, fixtures, shared return, getters, scenario helpers, persona scope, and the two versioned stores with zod validation, envelopes, activity events, fallback, and persona reset, satisfies **AC-2**, **AC-4**, **AC-5**, **AC-6**, **AC-7**, **AC-8**, **AC-10**, **AC-11**, **AC-12**, **AC-13**, **AC-15**, **AC-16**
  - [x] Milestone 2: wire the admin area hub, nav, role scoped landings, routes, noindex metadata, mirrored messages, and switcher shortcuts, satisfies **AC-1**, **AC-14**, **AC-17**
  - [x] Milestone 3: build returns and refunds queues and details, then add the customer return panel and both directions of the stable id cross link, satisfies **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-6**, **AC-16**
  - [x] Milestone 4: build disputes and support workspaces with both explanations, evidence, history, internal notes, and separated decisions, satisfies **AC-7**, **AC-8**, **AC-14**
  - [x] Milestone 5: build balances and payouts with derived eligibility, first party exclusion, batch approval, item outcomes, partial display, then finish the end to end thread, scenarios, bilingual boundary pass, and prototype tests, satisfies **AC-9**, **AC-10**, **AC-11**, **AC-12**, **AC-13**, **AC-16**, **AC-17**, **AC-18**

### 23. Platform content, theme, notifications, and analytics journey
Prototype content and governance screens: homepage and page content editing, theme settings, notification templates and history views, and seller versus CareU analytics views, all on mock data.
**Done when:** a mock authorized user can move through content, theme, notification, and reporting screens with clear scope separation and complete UI states.
spec [0019](../specs/0019-platform-content-theme-notifications-analytics/index.md)
- [x] Design it (spec): `/architect platform content, theme, notifications, and analytics journey`
- [x] Build it: `/develop platform content, theme, notifications, and analytics journey`
  - [x] Milestone 1: add the typed content, theme, notification, and analytics contracts, fixtures, getters, scenario helpers, persona scope map, stable ids, and pending markers, then the versioned store with zod schemas, typed envelopes, activity events, corrupted state fallback, persona reset, sanitizing helpers, and focused Node tests, satisfies **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-6**, **AC-10**, **AC-12**, **AC-13**, **AC-14**, **AC-15**, **AC-16**, **AC-20**
  - [x] Milestone 2: replace the placeholder with the hub, navigation, role scoped landings, routes, noindex metadata, mirrored bilingual messages, and switcher shortcuts, satisfies **AC-1**, **AC-2**, **AC-12**, **AC-15**, **AC-18**
  - [x] Milestone 3: build the site content editor with locale tabs, ordered home blocks, support sections, lazy Tiptap rich text, sanitized preview, and publish overlay onto storefront fixtures, satisfies **AC-3**, **AC-4**, **AC-13**, **AC-15**
  - [x] Milestone 4: build the theme workspace with presets, token fields, raw CSS panel, scoped preview, history, and restore, then the notification workspace with templates, versions, send rehearsal, delivery history, failure, and retry, satisfies **AC-5**, **AC-6**, **AC-7**, **AC-8**, **AC-9**, **AC-12**, **AC-13**, **AC-16**
  - [x] Milestone 5: build the seller and CareU analytics views with fixed periods, lazy charts, pending markers, and field separation, then finish the end to end thread, scenario states, local placeholder images, bilingual and integer BDT boundary pass, and lint, typecheck, test, and build, satisfies **AC-10**, **AC-11**, **AC-15**, **AC-17**, **AC-18**, **AC-19**, **AC-20**

## After UI approval

### 24. UI approval checkpoint and backend wiring plan · needs a decision
Review the completed prototype journeys, capture feedback, and turn approved UI into a concrete backend wiring plan that maps each flow to real data, auth, permissions, payments, inventory, and integrations.
**Done when:** approved and changed UI areas are recorded, and the next backend wiring features and decisions are ready to design in order.
- [ ] Design it (spec): `/architect ui approval checkpoint and backend wiring plan`

## Later: backend wiring and production logic (after UI approval)

These features reintroduce the real marketplace behavior behind the approved UI. They remain planned until the UI is approved. Real database writes, real auth enforcement, payment and IPN handling, stock reservation, integrations, and production correctness work happen here, not in the prototype phases.

### 25. Wire foundations, auth, roles, and media to the UI · needs a decision
Connect approved UI to real auth, permission checks, and media handling: resume feature 3 backend completion, enforce server side access, and replace placeholder access with real sessions and controlled file flows.
**Done when:** approved screens use real session, role, permission, and media behavior where required, with server side enforcement and no placeholder access leaks.
- [ ] Design it (spec): `/architect wire foundations, auth, roles, and media to the ui`

### 26. Wire customer commerce and fulfillment flows · needs a decision
Connect approved customer journeys to real catalog data, cart persistence as decided, server checked checkout, stock reservation, order creation, payments and COD handling, fulfillment, and sign in required tracking.
**Done when:** a real customer can browse, buy, pay or place COD, and track orders through verified, correct, and auditable flows behind the approved UI.
- [ ] Design it (spec): `/architect wire customer commerce and fulfillment flows`

### 27. Wire seller operations and marketplace money flows · needs a decision
Connect approved seller journeys to real onboarding, shop management, listings, inventory, fulfillment, commissions, balances, COD reconciliation, and settlements with correct CareU versus third party separation.
**Done when:** seller operations and marketplace money handling work end to end with correct scope, snapshots, and auditable records behind the approved UI.
- [ ] Design it (spec): `/architect wire seller operations and marketplace money flows`

### 28. Wire platform operations, governance, and reporting · needs a decision
Connect approved admin journeys to real moderation, operations, returns and disputes, support, content publishing, notifications, analytics, and governance controls with proper separation of duties.
**Done when:** platform staff can operate the marketplace through real, authorized, and auditable workflows behind the approved UI.
- [ ] Design it (spec): `/architect wire platform operations, governance, and reporting`

## Future

### 29. Multi branch locations for stock and fulfillment · needs a decision
Add support for multiple CareU branch locations such as warehouses or fulfillment hubs that hold stock and take part in fulfilling orders.
**Done when:** the system can represent branch locations and track stock and fulfillment by location without breaking the single location flows.
- [ ] Design it (spec): `/architect multi branch locations for stock and fulfillment`

### 30. Branch and company operations management · needs a decision
Extend the platform to manage broader branch and company operations beyond order fulfillment, building on roles, inventory, and reporting.
**Done when:** branch and company level operational workflows can be managed in the product with the right access controls and records.
- [ ] Design it (spec): `/architect branch and company operations management`

### 31. Employee affiliate marketing · needs a decision
Allow approved CareU employees (with permission granted by a superior in their role) to take part in affiliate marketing with trackable referrals and rewards.
**Done when:** eligible employees can be enabled for affiliate activity, referrals are tracked reliably, and rewards or reporting follow approved rules.
- [ ] Design it (spec): `/architect employee affiliate marketing`

### 32. Virtual tryout room with a dummy mannequin · needs a decision
Offer a virtual tryout experience with a dummy mannequin so customers can preview how selected products may look before buying.
**Done when:** customers can use a tryout view on supported products and the experience fits into the normal product browsing flow.
- [ ] Design it (spec): `/architect virtual tryout room with a dummy mannequin`

## Initiative: Prototype UI/UX Refinement

This initiative is a UI and UX refinement pass over the existing clickable prototype. It keeps the current stack, mock data, persona switcher, and every route navigable. It does not add backend behavior, database changes, real auth, payments, APIs, or business rules. Nothing here is production ready; the result is a more coherent, usable, and polished prototype for you to approve before backend wiring resumes in features 25 to 28. (basis: your request and the existing Facade approach)

Objectives: make the experience feel like one product across customer, seller, and admin surfaces; remove friction in the paths people actually use; make responsive behavior, states, and accessibility dependable; and turn online research and usability principles into recorded decisions instead of arbitrary styling. (basis: your stated goal)

Boundaries: frontend changes only. Do not change `prisma/`, `lib/auth.ts`, `lib/authz/`, payments, IPN, stock reservation, or any real write path. Keep `components/ui/` as generated code unless a spec says otherwise. Keep all user facing text in next-intl with both locales in parity. Keep integer BDT and the existing mock or Zustand stores. Keep the prototype badge and the sign in gates where CareU policy requires them. (basis: your constraints and root AGENTS.md)

Research phase: before any screen changes, `/architect` records a decision spec whose rationale covers the current design system and shared components, the four reference products already named in this scope, Bangladesh first marketplace patterns such as Daraz Bangladesh, established usability heuristics and ecommerce research, WCAG 2.2 AA requirements, and the eight audit areas below. The research outputs are decisions and evidence in the spec, not a new document in `docs/scope/`. (basis: your research requirement and verified links below)

Audit areas: (1) design system and shared UI components; (2) customer storefront and shopping experience; (3) search, browse, category, collection, product detail, cart, checkout, and account; (4) seller onboarding, dashboard, shop, listings, inventory, orders, and earnings; (5) admin dashboard, catalogue, operations, moderation, finance, support, and content; (6) mobile, tablet, and desktop behavior; (7) accessibility, usability, interaction feedback, and empty, loading, error, and success states; (8) visual consistency, typography, spacing, hierarchy, navigation, and overall design quality. (basis: your eight listed areas)

Improvement categories: tokens and typography, layout and spacing, navigation and wayfinding, component and state consistency, interaction feedback, responsive adaptation, accessibility, bilingual parity, public page metadata, and perceived performance.

Priorities and execution strategy: first prove the approach on the shared UI base and one complete customer path from home to confirmation. Then apply the settled patterns across the remaining customer screens, the seller workspace, and the admin workspace. Finish with whole product passes for responsive behavior, WCAG 2.2 AA, bilingual parity, SEO metadata, and performance. Every feature runs `/architect` first so research and design decisions are recorded before a UI edit. `/develop` then changes only UI on mock data. Because the project default is now Alpha, each built feature closes with `/check verify` on the real app. (basis: your choice of first slice, comprehensive phased initiative, and Alpha workflow)

Acceptance criteria for the initiative as a whole: every listed surface renders and navigates on mock data; no real backend or business logic is introduced; both locales stay complete with Hind Siliguri rendering correctly; key tasks can be completed in a task based walkthrough; keyboard and assistive technology behavior meets WCAG 2.2 AA; responsive layouts hold at small, medium, and large widths; public pages keep accurate metadata; and a repeatable performance check is recorded. Detailed criteria for each screen live in its spec. (basis: your success signals and chosen accessibility target)

### Refinement foundation

### 33. Shared design system and tokens refinement
Audit and refine the token layer in `app/globals.css`, typography, spacing, radius, shadow, dark mode, and the shared primitives in `components/storefront/primitives/` and `components/ui/`. This feature carries the research phase, with decisions and evidence recorded in the spec rationale.
**Done when:** one token source drives color, type, spacing, and states; light and dark themes hold; shared primitives cover grouping, lists, forms, and feedback; research decisions are recorded; no feature file adds a raw value.
spec [0020](../specs/0020-shared-design-system-tokens/index.md) · code in `app/globals.css`, `components/storefront/primitives/`, `components/storefront/states/`, `eslint/no-raw-design-values.mjs`, `eslint.config.mjs`, `tests/no-raw-design-values.test.ts`, `tests/platform-admin-content-prototype.test.ts`, `docs/specs/0020-shared-design-system-tokens/token-audit.md`, `design.md`
- [x] Design it (spec): `/architect shared design system and tokens refinement`
- [x] Build it: `/develop shared design system and tokens refinement`
  - [x] Milestone 1: make `app/globals.css` the single token source with light and dark declarations, safe fallbacks, semantic feedback tokens and the eight spec 0019 theme aliases, satisfies **AC-1**, **AC-2**, **AC-3**
  - [x] Milestone 2: move form and feedback implementations into the shared primitives barrel and keep `components/ui/` generated, satisfies **AC-4**, **AC-7**
  - [x] Milestone 3: add the `no-raw-design-values` rule with structural exceptions and a frozen baseline, and prove hints, baseline behavior and theme preview fallback through the ESLint fixture test, satisfies **AC-5**
  - [x] Milestone 4: migrate the shared base and the customer home to order confirmation path, leaving baseline entries only for account, seller and admin surfaces, satisfies **AC-10**
  - [x] Milestone 5: record the token audit, update `design.md`, and test theme declarations and the scoped preview boundary, satisfies **AC-6**, **AC-8**, **AC-9**
- [x] Verify it: `/check verify shared design system and tokens refinement`
- [x] Test it: `/test shared design system and tokens refinement`
- [x] Review it (fresh model): `/check review shared design system and tokens refinement`
- [ ] Document it: `/document shared design system and tokens refinement`

### 34. Global navigation and shell refinement · done
Refine the announcement bar, header, mega menu, search entry, mobile drawer, footer, breadcrumbs, and the shells used by customer, seller, and admin areas, while preserving the persona switcher and its gates.
**Done when:** navigation is consistent and keyboard reachable at all breakpoints, active items are marked, the switcher stays visible and honest, and the three areas share one visual language.
spec [0021](../specs/0021-global-navigation-shell-refinement/index.md) · verify [0021](../specs/0021-global-navigation-shell-refinement/verify.md) · code in `lib/navigation/`, `components/navigation/`, `lib/store/admin/navigation-store.ts`, `components/storefront/header/`, `components/storefront/StorefrontFooter.tsx`, `components/seller/SellerShell.tsx`, `components/admin/AdminShell.tsx`
- [x] Design it (spec): `/architect global navigation and shell refinement`
- [x] Build it: `/develop global navigation and shell refinement`
  - [x] Milestone 1: add the registry baseline, presentation schemas, resolver, labels, and active-state tests, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-10**, **AC-14**
  - [x] Milestone 2: add the versioned navigation store, publish and reset flow, activity history, admin gate, mounted bridge, and config-store tests, satisfies **AC-3**, **AC-4**, **AC-5**
  - [x] Milestone 3: generate the Dialog, compose the command palette with grouped results, keyboard and ARIA rules, shell level states, and palette tests, satisfies **AC-7**, **AC-8**, **AC-9**, **AC-14**
  - [x] Milestone 4: refine the storefront shell, mega menu, mobile drawer, footer, skip link, sticky compact state, and shared breadcrumbs, satisfies **AC-6**, **AC-10**, **AC-11**, **AC-12**, **AC-13**, **AC-14**
  - [x] Milestone 5: migrate seller and admin shells, add the Navigation editor, and complete the bilingual and accessibility pass, satisfies **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-6**, **AC-12**, **AC-14**, **AC-15**, **AC-16**
- [x] Verify it: `/check verify global navigation and shell refinement`

### 35. Shared states and interaction feedback refinement · needs a decision
Standardize loading, empty, error, success, validation, and retry presentations, plus announcements and focus behavior, across all three areas.
**Done when:** every flow uses the same state patterns, feedback is announced to assistive technology, retry and recovery actions are always available, and no screen invents a one off state.
- [ ] Design it (spec): `/architect shared states and interaction feedback refinement`

## Phase 4: Customer experience refinement

Apply the settled foundation to the customer journey first, from discovery through confirmation and self service, and treat this phase as the proof that the refinement approach works. (basis: your choice of one polished customer path)

### 36. Customer home and discovery refinement · needs a decision
Refine the hero, merchandising sections, category and brand entries, promotions, editorial blocks, and the handoff into browse using the research findings.
**Done when:** home reads as one coherent story at every breakpoint, above the fold content is clear, entry points lead to working browse routes, and all key states render.
- [ ] Design it (spec): `/architect customer home and discovery refinement`

### 37. Customer browse, search, and collection refinement · needs a decision
Refine filters, facets, sorting, pagination, breadcrumbs, search suggestions, product cards, and no result states across category, collection, brand, and search pages.
**Done when:** a visitor can refine and understand results across all browse surfaces, filter state is visible in the URL, and empty and error states are clear.
- [ ] Design it (spec): `/architect customer browse, search, and collection refinement`

### 38. Customer product detail and review refinement · needs a decision
Refine galleries, variant selection, price and availability display, shop context, specifications, reviews, and related items.
**Done when:** a customer can understand the product, choose a variant, read reviews, and continue to cart or wishlist without confusion on mobile and desktop.
- [ ] Design it (spec): `/architect customer product detail and review refinement`

### 39. Customer cart and wishlist refinement · needs a decision
Refine shop grouping, item rows, quantity and selection controls, summary, saved for later moves, and empty states.
**Done when:** a signed in mock customer can review, change, and remove items and move to checkout or browsing with clear feedback.
- [ ] Design it (spec): `/architect customer cart and wishlist refinement`

### 40. Customer checkout and confirmation refinement · needs a decision
Refine address selection, delivery and payment choice screens, per shop summary, confirmation, and failure states, keeping the sign in requirement and the labeled mock gateway.
**Done when:** a mock customer can complete or fail a checkout UI flow, see an accurate confirmation, and never sees real payment or stock behavior.
- [ ] Design it (spec): `/architect customer checkout and confirmation refinement`

### 41. Customer account, orders, and tracking refinement · needs a decision
Refine profile and address management, order history and detail, shipment status, tracking timeline, and exception states.
**Done when:** a mock customer can manage addresses, review orders, and follow a shipment with clear status and support handoffs.
- [ ] Design it (spec): `/architect customer account, orders, and tracking refinement`

### 42. Customer support, trust, and policy refinement · needs a decision
Refine the support hub, articles, contact intake, case list and detail, and the privacy, terms, and policy pages.
**Done when:** help is easy to find, order linked intake is clear, and policy pages stay readable and consistent in both locales.
- [ ] Design it (spec): `/architect customer support, trust, and policy refinement`

## Phase 4: Seller workspace refinement

Carry the settled patterns into the seller workspace, keeping the shop shell, role aware labels, and first party separation intact.

### 43. Seller entry and onboarding refinement · needs a decision
Refine application forms, document placeholders, status screens, and shop setup, while keeping private document framing and one shop per account.
**Done when:** a seller can move through apply, pending, approved or rejected, and setup screens with clear next steps and no real submissions.
- [ ] Design it (spec): `/architect seller entry and onboarding refinement`

### 44. Seller dashboard and shop management refinement · needs a decision
Refine the seller overview, shop profile, staff and role views, and shop status screens inside the existing seller shell.
**Done when:** a mock seller can scan key numbers, manage shop views, and understand roles and status at every breakpoint.
- [ ] Design it (spec): `/architect seller dashboard and shop management refinement`

### 45. Seller listings, catalog, and inventory refinement · needs a decision
Refine listing tables and editors, variant and price forms, media placeholders, moderation labels, and stock views and adjustments.
**Done when:** listing and inventory screens are consistent, validation is clear, and low stock and out of stock states are obvious.
- [ ] Design it (spec): `/architect seller listings, catalog, and inventory refinement`

### 46. Seller orders, fulfillment, and delivery refinement · needs a decision
Refine order and shipment lists, detail views, fulfillment steps, delivery assignment, proof placeholders, and cash on delivery status views.
**Done when:** a mock seller can follow an order to delivery and understand payment and fulfillment status as separate things.
- [ ] Design it (spec): `/architect seller orders, fulfillment, and delivery refinement`

### 47. Seller earnings, payouts, and support refinement · needs a decision
Refine commission and balance summaries, payout history, cash on delivery views, and support or dispute entry points, keeping CareU first party separation explicit.
**Done when:** money views are legible, unconfirmed policies remain labeled as pending, and no real financial effect occurs.
- [ ] Design it (spec): `/architect seller earnings, payouts, and support refinement`

## Phase 4: Admin workspace refinement

Apply the same language to platform operations, keeping support and finance views separate and all pending policy markers honest.

### 48. Platform admin shell and overview refinement · needs a decision
Refine admin navigation, overview dashboard, metric cards, charts, activity, and alerts with role aware entry points.
**Done when:** a mock platform user can scan the overview and reach each area with consistent layout and readable data.
- [ ] Design it (spec): `/architect platform admin shell and overview refinement`

### 49. Platform moderation refinement · needs a decision
Refine application queues, detail evidence views, decision controls, shop status, listing review, and trust actions.
**Done when:** a mock admin can review and decide with clear reasons and history, and no real moderation is performed.
- [ ] Design it (spec): `/architect platform moderation refinement`

### 50. Platform catalog and inventory operations refinement · needs a decision
Refine the category tree, pricing screens, procurement receipts, stock ledger, adjustments, and low stock alerts.
**Done when:** operations screens share consistent tables and forms, and first party treatment stays separate from seller data.
- [ ] Design it (spec): `/architect platform catalog and inventory operations refinement`

### 51. Platform orders, payments, COD, and delivery refinement · needs a decision
Refine the orders queue and detail, payment states, cash on delivery reconciliation views, delivery assignment, and proof views.
**Done when:** a mock operator can inspect and progress UI states with CareU ownership of cash on delivery kept clear.
- [ ] Design it (spec): `/architect platform orders, payments, cod, and delivery refinement`

### 52. Platform returns, disputes, support, and settlements refinement · needs a decision
Refine returns and refunds queues, dispute and support workspaces, balances, and payout batches with support and finance kept separate.
**Done when:** review flows are readable, decisions and money impact are clear, and first party exclusions remain visible.
- [ ] Design it (spec): `/architect platform returns, disputes, support, and settlements refinement`

### 53. Platform content, theme, notifications, and analytics refinement · needs a decision
Refine the content editor, theme workspace, notification templates and history, and seller versus CareU analytics views.
**Done when:** governance screens are usable and consistent, pending policy markers remain, and charts stay readable and honest.
- [ ] Design it (spec): `/architect platform content, theme, notifications, and analytics refinement`

## Phase 4: Cross cutting quality

These passes close the initiative. They verify and tune work already done in the earlier phases, so they come last but are not optional. (basis: foundations before features and your comprehensive phased choice)

### 54. Responsive behavior pass across all surfaces · needs a decision
Verify and refine layouts at phone, tablet, and desktop widths across customer, seller, and admin screens, including tables that become cards and touch target sizing.
**Done when:** no horizontal overflow or clipped controls at tested widths, tables collapse sensibly, and touch targets and tap spacing are comfortable.
- [ ] Design it (spec): `/architect responsive behavior pass across all surfaces`

### 55. Accessibility conformance pass · needs a decision · Beta
Test and refine keyboard order, focus visibility, labels, contrast, headings, announcements, and screen reader paths against WCAG 2.2 AA across representative flows.
**Done when:** a recorded conformance check covers key customer, seller, and admin tasks, failures are fixed or explicitly listed with a reason, and keyboard only navigation works end to end.
- [ ] Design it (spec): `/architect accessibility conformance pass`

### 56. Bilingual parity and Bangla typography pass · needs a decision
Review both locales for complete strings, text expansion, Hind Siliguri rendering, dates, numbers, and integer BDT display at all breakpoints.
**Done when:** en and bn surfaces carry the same information with no overflow or broken type, and no user facing string is hardcoded.
- [ ] Design it (spec): `/architect bilingual parity and bangla typography pass`

### 57. Public page SEO metadata refinement · needs a decision
Review titles, descriptions, canonical and language alternates, structured data, sitemap, and robots for public pages after the visual changes.
**Done when:** each public page has unique accurate metadata and canonical URLs, private surfaces remain noindex, and the sitemap matches canonical URLs.
- [ ] Design it (spec): `/architect public page seo metadata refinement`

### 58. Performance measurement and tuning for public pages · needs a decision
Establish a repeatable Lighthouse and Core Web Vitals check for public pages, then refine images, fonts, and client work where the prototype allows.
**Done when:** a baseline and a recorded result exist for the chosen routes, above the fold images use next/image with sizes and priority, and the provisional bundle budget is either recorded with its scope or left explicitly unmeasured.
- [ ] Design it (spec): `/architect performance measurement and tuning for public pages`

## Deferred
Out of scope for the current roadmap pass, kept so the plan stays honest.
- **Advanced procurement and supplier workflows**: deeper purchasing, supplier management, and receiving flows beyond basic receipts · needs a decision
- **Courier API integrations**: automated courier booking and live courier status updates · needs a decision
- **Guest checkout**: buying without a customer account · needs a decision (confirmed not in launch policy; UI prototype follows sign in required checkout)
- **Confirmed commerce policy values**: replace mock delivery charges and align payout and return rules once those policies are approved · from spec 0010
- **Confirmed governance and reporting policy values**: confirm the pending commission, return, refund, delivery pricing, payout, and retention values before any analytics figure is treated as approved · from spec 0019
- **Server backed authorized navigation configuration**: decide in feature 25 whether prototype navigation overrides should ever move to an authorized server store · from spec 0021
- **Backorders and preorders**: selling items before stock is available · needs a decision

## References

**Project sources**
- Your request for this initiative and its eight audit areas.
- Root `AGENTS.md` for SEO, accessibility, money, caching, and prototype constraints.
- This scope for the existing Facade approach, build order, and reference products.
- `design.md` and `app/globals.css` for the current design direction and token source of truth.
- Specs 0004, 0005, and 0006 to 0019 for the screens and mock areas being refined.
- `package.json` for the installed stack.

**Practices and standards**
- Facade prototype sequencing, interface first on mock data.
- Foundations before features.
- Ten usability heuristics for task based review.
- WCAG 2.2 AA for accessibility conformance.
- Core Web Vitals for public page performance.

**Links** (verified)
- W3C WCAG 2.2 | https://www.w3.org/TR/WCAG22/
- web.dev Core Web Vitals | https://web.dev/articles/vitals
- Nielsen Norman Group ten usability heuristics | https://www.nngroup.com/articles/ten-usability-heuristics/
- Baymard Institute ecommerce UX research | https://baymard.com/
- Aniq UI fashion storefront demo | https://ecommerce-clothes-1.aniq-ui.com/en/
- Aniq UI ecommerce admin dashboard demo | https://ecommerce-clothes-1-admin.aniq-ui.com/en/dashboard
- Flannels | https://www.flannels.com/
- Masari Shop | https://www.masarishop.com/
- Daraz Bangladesh | https://www.daraz.com.bd/

## Legend

**The decision box.** Every feature carries exactly one, the sub-task whose label ends with `(spec)`. Its wording varies (`Design it (spec)` normally, `Decide the stack (spec)` on Stack & architecture), so skills locate it by that `(spec)` suffix, never by an exact label. Every other box is an execution box and `/architect` never ticks one.

**Feature lifecycle**: the scope updates as a feature moves; each row is what it shows and who sets it:

| State | Set by | The feature shows |
|---|---|---|
| `planned` · needs a decision | `/scope` | one box: `Design it (spec): /architect <feature>` |
| `in-progress` (designed) | **`/architect` at spec capture** | `Design it` ticked; spec linked; `Build it: /develop <feature>` + **2 to 5 milestones**; the tier's closing boxes (`Verify it`, `Test it`, `Review it`, `Document it`); any surfaced follow-up enrolled |
| `in-progress` (building) | `/develop` | milestone sub-boxes tick one by one; code pointer filled |
| `in-progress` (verified) | `/check verify` | `Build it` + milestones ticked; `Verify it` ticked |
| `done` | **you, when you decide it is** (any skill sets it when you say so); `/sync` reconciles | boxes you ran ticked, skipped ones marked skipped; the tier's last stage is the suggested point to call it done |

- **Next step** = the first unticked box (always a command or a tracked milestone).
- **needs a decision** = run `/architect` first; otherwise straight to `/develop` (or `/audit` for standards & tooling). The tag drops once the spec is captured.
- **Atomic build tasks live in the spec's `## Build plan`, not here**: the scope carries only the milestone rollup.
- **Status** `planned` → `in-progress` → `done`, plus `existing` (pre-workflow) and `dropped` (de-scoped, kept for history).
- **Approach tag** beside a heading (e.g. `· Facade`) overrides the project default for that feature; no tag = inherits it.
- **Workflow tier tag** beside a heading (e.g. `· GA`, `· Prototype`) sets that one feature's rigor above or below the project default; no tag inherits the default.
- **Workflow** (header line) is the project default, what runs after `/develop`: **Prototype** = nothing; **Alpha** = `/check verify`; **Beta** = `/check verify` then `/test`; **GA** = adds a fresh model `/check review` then `/document`.
- **Pointer line** (`spec <n> · code in <path>`): the spec link added by `/architect`, the code path by `/develop`.