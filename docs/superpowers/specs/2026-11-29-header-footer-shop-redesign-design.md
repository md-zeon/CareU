# Header, Footer, and Shop Page Refresh

**Date:** 2026-11-29  
**Status:** Approved (user approved in conversation)  
**Scope size:** Small/medium UI refresh + one browse page addition

## Intent

Refresh the storefront header and footer so they feel clearer, more complete, and more useful, and add missing navigation links with appropriate UI. Replace the Search page as the primary browse destination with a dedicated Shop page that has proper browse UI, while keeping `/search` functional for query-based search and autocomplete.

## Goals

- Redesign header and footer visual hierarchy, spacing, responsiveness, and accessibility.
- Add missing, useful links to existing/real destinations.
- Add a dedicated `/shop` browse page using the existing browse pattern.
- Keep all user-facing text localized through `next-intl` (`en`, `bn`).
- Preserve existing server/client boundaries and cache-friendly storefront patterns.

## Non-goals

- No backend/catalog/search backend changes; mock browse data remains the source.
- No newsletter signup, fake social handles, fake address/phone, or invented business information.
- No new dependencies.
- No full brand redesign or theme overhaul; stay within existing Base UI/shadcn/Tailwind token system.
- No removal of `/search`; it remains functional for query searches/autocomplete.

## Anti-goals

- Do not add links to nonexistent pages unless explicitly approved.
- Do not hide private/admin routes in public nav in unsafe ways; public nav only.
- Do not regress mobile drawer, mega menu, locale switching, or session-aware account area behavior.

## Constraints

- Next.js 16 App Router, React 19, TypeScript strict, Tailwind v4, shadcn/Base UI.
- `next-intl` for every user-facing string; locale always in path.
- Public storefront content should remain server-rendered/cached appropriately; avoid unnecessary client JS.
- Follow AGENTS rules: no client-supplied auth, no hardcoded user-facing text, use existing components/patterns.

## Approaches

| Approach | Tradeoff | Decision |
|---|---|---|
| **Extend existing header/footer/browse patterns** | Small, low-risk changes; reuses BrowseView/mock browse/i18n; may be less visually dramatic than a full redesign | **Picked** - matches prototype stage and approved “refresh + fill gaps” scope |
| Full header/footer redesign with new visual system | Stronger visual change, but more design decisions, i18n/content churn, and regression risk | Rejected for now |
| Minimal link-only patch | Fastest, but does not satisfy “redesign” or shop-page request | Rejected |

## Approved design

### Header

- Keep structure: announcement bar, sticky header row, desktop category nav, mobile drawer.
- Refresh visual treatment: clearer spacing/grouping, better responsive behavior, improved utility/discovery links.
- Add/clarify links: **Shop** (`/shop`), **Help** (`/support`), **Sell on CareU** (`/seller`), keep Track Order (`/order/track`), Account, Wishlist, Cart, Locale, Search.
- Mobile drawer gets clearer sections for browse, account/help, and selling with CareU.
- Search remains query search (`/search?q=...`) and autocomplete; Shop is the primary browse destination.

### Footer

- Replace simple 3-group footer with richer responsive footer sections:
  - Brand blurb
  - **Shop**: `/shop`, key category links from menu, other useful existing storefront links
  - **Help & Account**: `/account`, `/order/track`, `/support`, `/support/contact`, `/support/cases`
  - **Sell with CareU**: `/seller`, `/seller/apply`
  - **Policies/Legal**: existing policy routes
- Add trust cues as UI text/icons (e.g., COD/delivery/support) with no fake business details.
- No newsletter form, no fabricated social/contact details.

### Shop page

- Add `app/[locale]/(storefront)/shop/page.tsx` as a dedicated browse page.
- Extend browse mock/types/view to support `shop` surface:
  - `lib/mock/browse/types.ts` - include `shop` in surface/context kinds where needed.
  - `lib/mock/browse/index.ts` - add `getShopBrowseResult(searchParams, options)` returning all active product cards with existing filter/sort/pagination behavior.
  - `components/storefront/browse/BrowseView.tsx` - handle `mode="shop"` title/breadcrumbs/empty states.
- Shop page UI includes filters, sort, pagination, grid, empty/error states, and breadcrumbs/title.

### i18n

- Add/update keys in `lib/i18n/messages/en.json` and `lib/i18n/messages/bn.json`.
- Reuse existing `Header`, `Support`, `Browse`, `Pages` keys where possible; add only needed keys.

## Files likely affected

- `components/storefront/header/*`
- `components/storefront/StorefrontFooter.tsx`
- `app/[locale]/(storefront)/shop/page.tsx` (new)
- `lib/mock/browse/index.ts`
- `lib/mock/browse/types.ts`
- `components/storefront/browse/BrowseView.tsx`
- `lib/i18n/messages/en.json`
- `lib/i18n/messages/bn.json`
- Tests only if existing tests cover touched behavior; otherwise verify with lint/typecheck/test/build.

## Verification

- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run build`
- Manual checks: desktop/mobile header+footer, locale switch, shop page browse/filter/sort/pagination, search/autocomplete still functional, existing footer/header links resolve.

## Left to builder

- Exact visual spacing, icon choices, and responsive arrangement within existing design tokens.
- Final footer column composition and which menu categories to surface as quick shop links.
- Whether search submit should later target `/shop?q=...`; for now keep `/search?q=...` as approved.
