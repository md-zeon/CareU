# 0013c. Seller catalog, listings, and inventory journey

## Summary

This child covers scope feature 15. It turns listing and inventory management into a clickable prototype for seller and CareU shop screens. Reviewers can create and edit products and variants, try validation feedback, inspect moderation states, and move through stock views without any real catalog write or stock change.

## Requirements

**User stories**:

1. As a reviewer, I want to create and edit products and variants so that I can judge the listing workflow before it is wired.
2. As a seller owner or staff member, I want pricing, media, and moderation views so that I can understand what a seller can change and what needs review.
3. As a CareU shop user, I want first party labels and scoped controls so that platform catalogue work stays separate from seller work.

**Acceptance criteria** (the contract, each criterion is independently checkable):

1. **AC-1**: Listing and inventory list and detail screens render for seller personas and CareU shop personas, with role appropriate controls, while a guest sees the existing sign in required prototype gate.
2. **AC-2**: The product editor supports simple and variant based products, category and attribute fields, per variant SKU, price, and stock, with visible validation feedback and save behavior that stays in browser storage.
3. **AC-3**: Media areas show placeholder tiles and alt text fields only, with no file picker, no upload, no real media URL, and no signed link.
4. **AC-4**: Inventory screens show available, reserved, and low stock views, movement summaries, and simulated adjustments that reject a negative result, with no real stock decrement or reservation.
5. **AC-5**: Listing states cover active, pending review, approved, rejected, and paused, including sensitive edit review wording and untrusted seller approval behavior without inventing a category restriction list.
6. **AC-6**: Default, empty, loading, error, and success states are reachable, all money is integer BDT through existing helpers, strings are translated in `en` and `bn`, routes are noindex, and switcher shortcuts point to each key screen.

## Decision

**Chosen option**: Extend the accepted `MockProduct`, `MockProductVariant`, `MockListing`, and `MockInventoryView` types with only the fields this journey needs, then use a versioned listing store for simulated edits.

This keeps listing and stock screens on the same mock foundation as the customer catalogue while avoiding a second product model.

**Implementation skills**: `zustand-persist-state` (project skill, `.agents/skills/zustand-persist-state/`) · `nextjs-zustand` (project skill, `.agents/skills/nextjs-zustand/`)

## Feature design

**Data model sketch**:

| Entity | Source | Fields added or used | Rules |
|---|---|---|---|
| `MockProduct` | `lib/mock/catalog/types.ts` | `id`, `slug`, `title`, `description`, `categoryId`, `brandId`, `images`, `status`, `highlights`, `specifications`; add optional `attributeSummary` and `claimLabel` | Stable product id, no write outside browser storage |
| `MockProductVariant` | `lib/mock/catalog/types.ts` | `id`, `productId`, `sku`, `title`, `options`, `priceBdt`, `compareAtPriceBdt`, `availability`, `stockStateLabel` | One row per sellable variant, price is integer BDT |
| `MockListing` | `lib/mock/catalog/types.ts` | `shopId`, `productId`, `variantId`, `status`, `moderationState`, `priceBdt`, `visible`; add optional `moderationNote` | Stable shop and listing references from spec 0004 |
| `MockInventoryView` | `lib/mock/seller/types.ts` | `shopId`, `listingId`, `variantId`, `availableQuantity`, `reservedQuantity`, `lowStock`, `movementSummary` | Low stock label comes from fixture state, not a hard coded threshold |
| Media placeholder view | new helper in `lib/mock/catalog/` | `id`, `productId`, `label: LocalizedText`, `altText: LocalizedText`, `slot`, `placeholderOnly: true` | No URL field and no upload control |
| Listing draft store | new in `lib/store/seller/` | persona id, shop id, product draft, variant drafts, pricing draft, media labels, stock adjustment draft, step | Versioned, reset on persona change, invalid data resets to defaults |

**State transitions**:

| State | Trigger | Result |
|---|---|---|
| draft | create product action | editable listing draft in browser store |
| pending review | submit draft as untrusted seller or sensitive edit | review pending view with no real moderation job |
| approved | scenario selected | active listing view with visible state |
| rejected | scenario selected | rejection reason view and editable correction path |
| paused | scenario selected | paused view with new sales stopped wording |
| stock adjusted | simulated adjustment submit | draft quantity changes only if result is not negative |

**API surface**:

| Surface | Kind | Key inputs | Key outputs | Access | Key errors or states |
|---|---|---|---|---|---|
| `getMockSellerListings(shopId, options)` | sync getter | shop id, optional `scenario` | listing list | prototype UI only | empty, loading, error, unknown scenario fallback |
| `getMockSellerListingById(id, options)` | sync getter | listing id, optional `scenario` | listing with product and variants or null | prototype UI only | not found view |
| `getMockCatalogOptions()` | sync getter | none | category and brand options for fields | prototype UI only | safe fallback when a category has no brand |
| `getMockInventoryViews(shopId, options)` | sync getter | shop id, optional `scenario` | inventory rows | prototype UI only | empty, loading, error, default |
| `useSellerListingStore` | versioned browser store | persona id, shop id, draft patch, action | persisted listing draft and simulated actions | browser only | invalid stored data resets, persona change clears scope |

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| Show listing list | Product title, shop, status, moderation state, price | `MockListing` joined to `MockProduct` fixtures by stable ids |
| Show product form | Category, attributes, highlights, specifications, claims | `getMockCatalogOptions()` plus `MockProduct` fixture fields, with review wording from static translated copy |
| Show variants | SKU, option labels, price, compare at price, availability | `MockProductVariant` fixtures and variant drafts in the store |
| Show money | Price and compare at price | Integer BDT fields formatted by existing money helpers, never recomputed |
| Show media | Placeholder label, alt text, slot | Media placeholder helper, never a remote URL or upload result |
| Show inventory | Available, reserved, low stock flag, movement summary | `MockInventoryView` fixtures and simulated adjustment draft |
| Show moderation | Pending, approved, rejected, paused, and sensitive edit notes | `MockListing.status`, `moderationState`, and optional `moderationNote` |
| Persist edits | Product, variant, pricing, media, and stock drafts | Versioned store with manual rehydration and persona reset |
| Set metadata | noindex and locale alternates | Route level metadata in each child route |

**Key invariants**:

1. No catalog write, media upload, stock decrement, or reservation exists in this journey.
2. Moderation and restriction labels are representative views and never invent the final flagged category list or approval policy.
3. Low stock and out of stock displays come from mock state, not a hard coded threshold presented as policy.
4. CareU shop screens use first party labels and never show third party seller commission or payout views.
5. All money is integer BDT, all labels are translated in `en` and `bn`, and seller routes are noindex.
6. Listing drafts are scoped by persona id and shop id and reset when the active persona changes.

**Security model**:

Prototype only. Role aware controls are a policy rehearsal and are never treated as server authorization. Media placeholders carry no real file reference. Real permission checks and stock rules belong to backend wiring feature 27.

**Configuration required**:

None.

**Critical test scenarios**:

1. Happy path: a seller owner creates a variant product, enters integer BDT prices, saves a draft, and sees it after refresh, verifies **AC-1**, **AC-2**, **AC-6**.
2. Failure case: invalid SKU, missing variant price, and a negative stock adjustment all show visible feedback and do not save, verifies **AC-2**, **AC-4**.
3. Boundary: media has no upload or real URL, a rejected listing shows correction guidance, an unknown scenario falls back to default, and CareU staff see first party controls only, verifies **AC-3**, **AC-5**, **AC-6**.

## Build plan

Build approach: **Facade**. Lead with list and detail screens, then add the editor and stock simulation.

1. [x] Add listing, media placeholder, catalog option, and inventory getters plus the versioned listing store with persona reset, satisfies **AC-1**, **AC-2**, **AC-4**.
2. [x] Build listing list and detail screens with status, moderation, and first party labels, satisfies **AC-1**, **AC-5**.
3. [x] Build product and variant editors with validation, integer BDT pricing, and media placeholders, satisfies **AC-2**, **AC-3**, **AC-6**.
4. [x] Build inventory views and simulated adjustments, then run the scenario, bilingual, noindex, and switcher shortcut pass, satisfies **AC-4**, **AC-5**, **AC-6**.

## Consequences

**Positive**: sellers and CareU staff get one believable catalogue workflow before backend wiring starts.
**Negative / tradeoffs**: simulated stock safety is only UI validation and must be replaced with an atomic database operation later; shared catalogue fixtures mean careful segregation of shop scoped editing.
**Neutral**: no schema change, migration, or new dependency.

## Follow-up

1. [ ] Confirm the final category attribute schema before backend wiring.
2. [x] Register every listing and inventory scenario in `prototypeJourneyShortcuts`.

Inline rationale: the customer catalogue already has stable product and variant fixtures, so seller screens extend those contracts rather than inventing a parallel catalogue.
