# Verify: Customer support and trust pages journey · spec 0012 · updated 2026-11-21
_Steps derived from spec 0012 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual

- [ ] As a guest, open `/en/support`, an article, and a policy page, then open contact, cases, and a case detail page. Expect public content to render and gated pages to show sign in required with no case data. Repeat as a seller persona, then as the customer persona → AC-1
- [ ] Open several storefront pages in `/en` and `/bn`. Expect the shared footer to show grouped help, contact, policy, and legal links that follow the active locale → AC-2
- [ ] Open `/en/support`. Expect the page order to be heading, URL bound search, categories, popular articles, contact card, then policy links, with no new image assets → AC-3
- [ ] Visit `/en/support?q=delivery`, then a query with no match, then a query that matches several fixtures. Expect localized matching over title, summary, and tags, a distinct empty state, and no more than twelve results → AC-4
- [ ] Open a known article slug, then an unknown slug. Expect breadcrumb, title, updated label, body sections, and a distinct not found state with a return link → AC-5
- [ ] Open returns, delivery, cash on delivery, privacy, terms, and consent policies in both locales. Expect localized sections and pending markers with no invented number, date, charge, or deadline → AC-6
- [ ] Open the support link from a tracking exception and an account order, then open contact with a valid owned context, an unknown order, and another persona’s order. Expect correct prefill for owned context and not found with no prefill otherwise → AC-7
- [ ] As the customer persona, submit a valid intake form. Expect inline validation, a new case in the persona store, a reference such as `CU-SUP-1001`, and a confirmation link to that case → AC-8
- [ ] Submit invalid input, then force a failed submit and retry. Expect inline field errors, preserved values after failure, a working retry, and no HTTP route or backend write → AC-9
- [ ] Start a draft, refresh, then switch persona. Expect the draft to survive refresh for the same persona and clear on persona change → AC-10
- [ ] Open the case list as customer and as another persona. Expect only owned cases, with status, category, reference, created label, a ten case cap, and a distinct empty state → AC-11
- [ ] Open an owned case and a case owned by another persona. Expect ordered status events and order context for the owned case, and a not found state with no fields from the other case → AC-12
- [ ] Inspect the support contract and its tests. Expect typed getters and actions that return discriminated results with the named codes, a `messageKey`, and a `retryable` flag → AC-13
- [ ] Use every support switcher state, then set an unknown scenario value. Expect empty, loading, error, not found, invalid, failed, and success states, plus fallback to the default scenario → AC-14
- [ ] Inspect public support and policy metadata in both locales. Expect unique titles and descriptions, absolute canonical URLs on `https://careu.bd`, language alternates with x default, Organization JSON LD on the hub, BreadcrumbList on articles and policies, and no fabricated rating data → AC-15
- [ ] Inspect `/sitemap.xml`, `/robots.txt`, and private route metadata. Expect only canonical public support and policy URLs in the sitemap, private routes excluded, and `noindex, follow` on gated support pages → AC-16
- [ ] Check dates, strings, money, and assets in both locales. Expect Intl formatting from the active locale, localized text, integer BDT through `lib/money` where money appears, and no new assets or remote hosts → AC-17

## Value sourcing

- [ ] Vary the `q` query on the support hub and expect the input to come from the URL → AC-4
- [ ] Compare hub categories and popular articles with `lib/mock/support` fixtures → AC-3
- [ ] Search with an English term and its Bangla equivalent and expect matches from localized title, summary, and tag fields → AC-4
- [ ] Open two articles and expect breadcrumb and sections from the resolved article fields → AC-5
- [ ] Open all six policy kinds and expect title, sections, and pending markers from policy fixtures → AC-6
- [ ] Switch locale on a pending marker and expect the note from next-intl, not a business value → AC-6, AC-17
- [ ] Open contact with `order=CU-1001&shipment=ship-2` and expect order number, shipment id, and shop from owned mock order data → AC-7
- [ ] Submit an invalid form and expect values and errors from form state plus the zod schema → AC-8, AC-9
- [ ] Submit as customer and switch persona and expect created case fields to follow validated form values and the active persona → AC-8, AC-11
- [ ] Create the first case in a fresh store and expect the reference to follow case creation order starting at 1001 → AC-8
- [ ] Compare case list fields across personas and expect status, category, reference, and created label from owner filtered case data → AC-11
- [ ] Open a seeded case and expect the timeline order from explicit status event fixture order → AC-12
- [ ] Open gated screens as guest, customer, and seller and expect the gate decision from prototype persona state → AC-1
- [ ] Set an unknown scenario value and expect the default fallback from switcher state → AC-14
- [ ] Open pages in `/bn` and expect localized strings and dates from the active next-intl locale → AC-17
- [ ] Inspect any money shown in support context and expect integer BDT from `lib/money` → AC-17
- [ ] Inspect canonical and language alternates and expect route paths plus the shared `https://careu.bd` base → AC-15
- [ ] Compare the sitemap with canonical support hub, article, and policy routes in both locales → AC-16

## Commands

- [ ] `npm run lint` → no errors → AC-2, AC-13, AC-17
- [ ] `npm run typecheck` → no errors → AC-13, AC-17
- [ ] `npm run test` → 78 tests, 69 pass, 0 fail, 9 skipped → AC-13
- [ ] `npm run build` → successful build with 170 static pages and emitted sitemap and robots files → AC-15, AC-16

## Acceptance-criteria coverage

- AC-1 covered by UI step 1 and value sourcing step 13
- AC-2 covered by UI step 2 and the lint command
- AC-3 covered by UI step 3 and value sourcing step 2
- AC-4 covered by UI step 4 and value sourcing steps 1 and 3
- AC-5 covered by UI step 5 and value sourcing step 4
- AC-6 covered by UI step 6 and value sourcing steps 5 and 6
- AC-7 covered by UI step 7 and value sourcing step 7
- AC-8 covered by UI step 8 and value sourcing steps 8, 9, and 10
- AC-9 covered by UI step 9 and value sourcing step 8
- AC-10 covered by UI step 10
- AC-11 covered by UI step 11 and value sourcing steps 9 and 11
- AC-12 covered by UI step 12 and value sourcing step 12
- AC-13 covered by UI step 13 and the test and typecheck commands
- AC-14 covered by UI step 14 and value sourcing step 14
- AC-15 covered by UI step 15, value sourcing step 17, and the build command
- AC-16 covered by UI step 16, value sourcing step 18, and the build command
- AC-17 covered by UI step 17, value sourcing steps 6, 15, and 16, and the lint and typecheck commands
