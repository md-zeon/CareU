# 0012. Customer support and trust pages journey

**Date**: 2026-11-21
**Status**: Accepted

## Summary

This feature turns the last Phase 1 placeholder into a clickable support and trust journey. Customers can read help and policy pages without signing in, and a signed in customer can start a support case from a delivery problem and review mock cases later. Everything runs on typed mock data and a browser store, with no backend writes, and the public pages get the metadata and crawl rules that public content needs.

## Requirements

**User stories**:

- As a visitor, I want to find answers and read policy pages so that I can judge the help experience before an account exists.
- As a signed in customer with a delivery problem, I want to open support with my order already attached so that I do not retype details.
- As a signed in customer, I want to submit a support case and see it in my case list so that the flow feels connected end to end.
- As a reviewer, I want every empty, invalid, failed, loading, and not found state on demand so that I can judge the prototype without waiting for real data.

**Acceptance criteria** (the contract, each criterion is independently checkable):

- **AC-1**: Public surfaces (`/support`, `/support/articles/[slug]`, `/policies/[slug]`) render for anyone. Gated surfaces (`/support/contact`, `/support/cases`, `/support/cases/[caseId]`) use the existing `ProtectedPrototypePage` customer gate, so guests and other personas see the sign in required state and no mock case data.
- **AC-2**: The shared storefront footer is replaced with grouped bilingual links to help, contact, and policy and legal pages on every storefront page, using next-intl routing and the primitives and tokens from spec 0004.
- **AC-3**: The support hub shows, in order, a heading, a search field bound to the URL, help categories, popular articles, a contact card, and policy links, with next-intl strings for en and bn and no new image assets.
- **AC-4**: Help search uses a URL query and a pure mock getter with deterministic matching over localized title, summary, and tags. An empty result shows a distinct empty state. Results cap at twelve with no pagination.
- **AC-5**: Article detail resolves by stable slug from mock content and shows a category breadcrumb, title, updated label, and body sections. An unknown slug gives a typed not found state with a return link, distinct from loading and error states.
- **AC-6**: Policy pages resolve by kind and slug for returns, delivery, cash on delivery, privacy, terms, and consent. Each section shows localized prototype copy, and every unconfirmed value appears as an explicit pending marker that contains no guessed number, date, charge, or deadline.
- **AC-7**: The tracking exception alert and order detail link into `/support/contact` carrying order and shipment context. The contact page validates that context against mock orders owned by the current persona, and unknown or foreign context gives a typed not found state with no prefill.
- **AC-8**: Contact intake uses `react-hook-form` and `zod` for category, priority, description, and optional validated order context. A valid submit creates a mock case in the persona keyed store, generates a deterministic reference such as CU-SUP-1001, and shows a confirmation with a link to that case.
- **AC-9**: An invalid submit shows inline field errors. A typed submit failure keeps the entered values and offers retry. No submit writes to an HTTP route, Prisma model, migration, email provider, or any other backend.
- **AC-10**: A versioned Zustand draft store holds one draft per persona with skipHydration, manual rehydrate, normalized merge with safe fallback, selectors, and reset on persona switch. An unfinished draft survives refresh for the same persona and clears when the persona changes.
- **AC-11**: The case list shows only cases owned by the current mock persona, with status, category, reference, and created label, capped at ten. An empty list shows a distinct empty state.
- **AC-12**: Case detail shows the case summary, status events in order, and order context when present. Opening a case owned by another persona gives a typed not found state and never renders any field of that case.
- **AC-13**: The support mock contract exposes typed getters for categories, article search, article detail, policy pages, case list, and case detail, plus typed actions for draft save and case submit. Each returns a discriminated `SupportResult<T>` with a code of `not_found`, `invalid`, `forbidden`, `storage_error`, `submit_failed`, or `unknown`, a `messageKey` for next-intl, and a `retryable` flag.
- **AC-14**: The prototype switcher exposes help empty search, article not found, policy not found, invalid form, failed submit, empty cases, case not found, loading, error, unknown order context, and unknown scenario. An unknown scenario value falls back to the default scenario.
- **AC-15**: Every public support and policy route has a unique localized title and meta description, an absolute canonical URL using `https://careu.bd`, language alternates for en and bn with x default, and emits BreadcrumbList on article and policy pages and Organization on the support hub. No rating or review data is fabricated in structured data.
- **AC-16**: `app/sitemap.ts` and `app/robots.ts` exist and contain only the canonical public support hub, article, and policy URLs in both locales. Private intake, case, account, checkout, cart, and order routes stay out of the sitemap and carry noindex.
- **AC-17**: Dates and times use `Intl.DateTimeFormat` with the active next-intl locale, all user facing strings are localized for en and bn, and any money shown stays integer poisha formatted as BDT through `lib/money`. No new image assets or remote hosts are added.

## Decision

**Chosen option**: Option 1: Public content plus a gated mock intake journey on a single support contract.

Build one support mock module and one persona keyed draft store, keep help and policy pages public, gate intake and case screens behind the existing customer prototype gate, and finish the public surfaces with metadata and crawl rules. The build approach is **Facade**, confirmed for this feature because the scope header and every sibling journey from 6 to 11 build visible screens on mock data before backend wiring.

**Implementation skills**: `zustand-persist-state` (`pproenca/dot-skills`, `.agents/skills/zustand-persist-state/`) · `nextjs-zustand` (`pproenca/dot-skills`, `.agents/skills/nextjs-zustand/`) · `zod` (`pproenca/dot-skills`, `.agents/skills/zod/`) · `react-hook-form` (`pproenca/dot-skills`, `.agents/skills/react-hook-form/`)

## Feature design

**Data model sketch**:

This is browser side prototype state, not a database schema. Text shown to users uses `LocalizedText` (`{ en, bn }`). All ids are stable strings.

| Entity | Primary key | Required fields | Optional fields | Relationship and constraint |
|---|---|---|---|---|
| HelpCategory | categoryId | label, description, sortOrder | none | Owns many articles |
| HelpArticle | articleId | categoryId, title, summary, body, tags, updatedLabel | none | Belongs to one category |
| SupportCaseView | caseId | customerPersonaId, category, priority, status, summary, createdLabel, updatedLabel | orderId, shipmentId | Owned by one persona, optional order and shipment |
| SupportCaseStatusEvent | eventId | caseId, status, atLabel, note | none | Many ordered events under one case |
| SupportDraft | customerPersonaId | category, summary, updatedAt | orderId, shipmentId | One per persona, browser store only |
| PolicyPage | slug | kind, title, sections, updatedLabel | none | Owns ordered sections |
| PolicySection | sectionId | slug, heading, body, pendingMarkers | none | Belongs to one page |
| SupportScenario | id | helpVariant, intakeVariant, caseVariant | none | Switcher only, no persisted data |

`kind` is one of returns, delivery, cash on delivery, privacy, terms, and consent. Case status is one of open, in progress, resolved, and closed. Unknown slugs and unknown order context give a typed not found result.

**State transitions**:

- Help: idle → query in URL → results or empty state → article detail → back to results.
- Draft and intake: empty → editing → saved draft → validating → submitting → confirmation with reference. Invalid input returns to editing with field errors. A submit failure returns to editing with values kept and retry available.
- Case: open → in progress → resolved → closed. Every entered state appends an ordered status event.
- Persona switch: clear the draft for the previous persona, then rehydrate the new persona state behind a skeleton.

**API surface**:

There are no HTTP endpoints. The contract is typed mock getters and store actions.

| Function | Kind | Key inputs | Key outputs | Gate | Key errors |
|---|---|---|---|---|---|
| getHelpCategories | pure getter | locale | ordered categories with article counts | public | empty result |
| searchArticles | pure getter | locale, query | up to twelve matching articles | public | empty result |
| getArticle | pure getter | locale, slug | article with breadcrumb and sections | public | not_found |
| getPolicyPage | pure getter | locale, kind or slug | page with sections and pending markers | public | not_found |
| resolveSupportContext | pure getter | personaId, orderId, shipmentId | validated order and shipment context | customer | not_found, forbidden |
| listCases | pure getter | personaId, scenario | up to ten owned cases | customer | empty result |
| getCase | pure getter | personaId, caseId | case with ordered status events | customer | not_found, forbidden |
| saveDraft | store action | personaId, draft | updated draft | customer | invalid, storage_error |
| submitCase | store action | personaId, draft | created case with reference | customer | invalid, submit_failed |
| getSupportScenario | pure getter | switcher state | scenario with default fallback | none | unknown falls back |

**Value sourcing** (every displayed or computed value traces to a named source):

| Action | Value produced or displayed | Source |
|---|---|---|
| Support hub | search query | URL query parameter parsed in the route |
| Support hub | categories and popular articles | `lib/mock/support` fixtures |
| Search | title, summary, and tag matches | `LocalizedText` fields on mock articles |
| Article detail | breadcrumb and sections | category and body fields on the resolved article |
| Policy pages | kind, title, sections, and pending markers | `lib/mock/support` policy fixtures |
| Pending marker copy | explicit not confirmed note | next-intl support namespace, never a business value |
| Contact prefill | order number, shipment id, and shop | `resolveSupportContext` from mock order fixtures owned by the persona |
| Contact form | field values and field errors | `react-hook-form` form state validated by the shared zod schema |
| Case submit | created case fields | validated form values plus current mock persona id |
| Case reference | CU-SUP-1001 style value | stable creation order of cases in the store, starting at 1001 |
| Case list | status, category, reference, created label | `SupportCaseView` fields filtered by persona id |
| Case detail | ordered timeline | `SupportCaseStatusEvent` list ordered by explicit fixture order |
| All gated screens | gate decision | prototype persona state from spec 0005, UI only |
| All screens | review scenario | prototype switcher state with default fallback |
| All screens | locale strings and dates | active next-intl locale and `Intl.DateTimeFormat` |
| All screens | money format | `lib/money` integer poisha helpers when money appears |
| Public routes | canonical and language alternates | route path plus the `https://careu.bd` metadata base |
| Sitemap | public URL set | canonical support hub, article, and policy routes in both locales |

**Key invariants**:

- The customer gate is UI only. It rehearses policy and is never a real authorization boundary.
- Public content reads do not depend on a session. Gated screens resolve the prototype persona before any case read.
- Every case getter filters by mock customer id. No helper returns another persona's case.
- One draft per persona. The draft store resets when the persona changes.
- Pending policy values stay as markers. No invented return window, charge, deadline, or refund limit reaches the UI.
- No HTTP route, Prisma model, migration, environment variable, email send, or real backend write is added.
- Unknown scenario values fall back to default. Unknown slugs and order context give typed not found results.
- Private routes carry noindex and stay out of the sitemap. This is a crawler hint, not access control.
- Search caps at twelve results and case lists cap at ten, with no pagination for this small fixture set.

**Security model**:

Prototype only. Help, articles, and policy pages are public and carry no personal data. Intake, case list, and case detail require the customer persona, and case reads filter by owner so one mock persona never sees another persona's case. No file uploads, no attachments, no real email, and no personal data from a backend are handled. Private screens carry noindex in addition to the prototype gate, and the sitemap excludes them. Real server side ownership checks, rate limiting on intake, and policy approved legal copy are deferred to the later wiring features.

**Configuration required**:

None. The canonical base URL is the literal `https://careu.bd` in the shared metadata helper, not an environment variable.

**Critical test scenarios** (each maps to an acceptance criterion):

- Happy path: as the customer persona, open a delivery exception, follow the support link with order context, submit a valid case, then find it in the case list and detail. Verifies **AC-1**, **AC-7**, **AC-8**, **AC-11**, **AC-12**.
- Search and content: search help with a matching term, then with no match, open an article, open each policy kind, and confirm pending markers carry no values. Verifies **AC-3**, **AC-4**, **AC-5**, **AC-6**.
- Failure and retry: submit invalid input, then force a submit failure, confirm values stay and retry works. Verifies **AC-9**, **AC-13**.
- Boundary and persistence: refresh with an unfinished draft, switch persona and confirm the draft clears, open another persona's case id, and try an unknown article slug, order context, and scenario. Verifies **AC-10**, **AC-12**, **AC-14**.
- SEO and no backend pass: inspect titles, canonical URLs, alternates, JSON LD, sitemap, robots, noindex, bilingual strings, Intl dates, integer BDT money, local assets, and the absence of routes, schema changes, and writes. Verifies **AC-2**, **AC-15**, **AC-16**, **AC-17**.

## Build plan

Build approach: **Facade**. Lead with the visible surfaces on mock data, then add the draft store and intake behaviour, then complete the state set, metadata, and boundary pass. No migration is needed because all state stays in the browser.

1. [x] Add support and policy message namespaces for en and bn, then replace the stub footer with grouped help, contact, and policy links in the shared storefront layout. Satisfies **AC-2**, **AC-17**.
2. [x] Create `lib/mock/support` with typed contracts, help and policy fixtures with pending markers, scenario helpers, and the getters listed in the API surface. Satisfies **AC-4**, **AC-5**, **AC-6**, **AC-11**, **AC-12**, **AC-13**.
3. [x] Build the public support hub with heading, URL bound search, categories, popular articles, contact card, and policy links using spec 0004 primitives. Satisfies **AC-1**, **AC-3**, **AC-4**.
4. [x] Build public article detail and policy routes with breadcrumbs, sections, pending markers, and localized not found states. Satisfies **AC-1**, **AC-5**, **AC-6**.
5. [x] Replace the tracking and order detail support placeholder with a real order linked entry, and validate order and shipment context inside the gated contact route. Satisfies **AC-1**, **AC-7**.
6. [x] Create `lib/store/support` as a versioned vanilla Zustand store with skipHydration, manual rehydrate after mount, normalized merge with safe fallback, selectors, and reset on persona change. Satisfies **AC-10**.
7. [x] Build the gated contact intake with `react-hook-form` and `zod`, validated prefill, deterministic reference generation, case creation, confirmation, inline errors, and retry. Satisfies **AC-8**, **AC-9**, **AC-13**.
8. [x] Build the gated case list and case detail screens with ownership filtering, status events, caps, empty and not found states. Satisfies **AC-11**, **AC-12**.
9. [x] Extend the prototype switcher with every support scenario and confirm the default fallback for unknown values. Satisfies **AC-14**.
10. [x] Add the metadata base, per route `generateMetadata` with canonical and language alternates, BreadcrumbList and Organization JSON LD, `app/sitemap.ts`, and `app/robots.ts`, then run the boundary pass over noindex, bilingual strings, Intl dates, integer BDT money, local assets, and the no backend guarantee. Satisfies **AC-15**, **AC-16**, **AC-17**.

## Consequences

**Positive**:

- The tracking placeholder now leads somewhere real, so the account and checkout journeys end in a connected support experience.
- Public help and policy pages are crawlable and correctly described, which the earlier prototype routes did not have.
- Pending policies stay visible as pending markers, so reviewers can see the intended surface without treating sample numbers as decisions.
- The mock contract gives later backend wiring a clear replacement point without touching page components.

**Negative / tradeoffs**:

- Replacing the stub footer changes every storefront page and needs a careful link and metadata pass.
- Intake, cases, and ownership remain UI only until the later wiring features, so reviewers must not read them as real support handling.
- Legal and policy copy is prototype content, not approved text, and needs a content owner before launch.
- Adding sitemap and robots now sets a pattern that later journeys must follow, which adds a small maintenance cost.

**Neutral**:

- No database, migration, environment variable, or deployment change is part of this feature.
- Real sign in, rate limiting, server side ownership, and content publishing remain owned by the later wiring and platform content features.

## Follow-up

- [ ] Close the spec 0011 follow-up item about replacing the support link placeholder.
- [ ] Get approved legal and policy copy from the business owner, then replace the prototype sections before launch.
- [ ] Fill the pending policy markers once return windows, refund limits, delivery charges, and payout rules are confirmed.
- [ ] Enforce real server side ownership, intake validation, and rate limiting in the customer wiring feature.
- [ ] Extend the sitemap and metadata pattern to later public journeys as they land.
- [ ] The `react-hook-form` skill directory still has no readable guidance. It is listed here for continuity with spec 0011.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).
