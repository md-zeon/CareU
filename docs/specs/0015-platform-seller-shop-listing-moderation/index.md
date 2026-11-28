# 0015. Platform seller, shop, and listing moderation journey

**Date**: 2026-11-28
**Status**: Accepted

## Summary

This spec defines the platform moderation prototype for CareU. A mock platform reviewer can work through seller applications, shop status changes, listing review, and seller trust actions on believable mock records. Each flow uses one queue, one detail view, a reasoned decision form, and an append only history trail, with no database writes, real auth checks, or HTTP calls.

## Requirements

**User stories**:

1. As a product reviewer, I want to review seller applications, shops, listings, and trust actions from the admin area so that I can approve the governance experience before backend wiring.
2. As a reviewer checking policy, I want reasons, history, and role aware views so that the prototype rehearses the recorded review and separation rules.
3. As a developer, I want one shared mock and store contract so that the four flows build consistently without inventing new infrastructure.

**Acceptance criteria** (the contract, each criterion is independently checkable):

1. **AC-1**: A mock platform admin can reach four moderation flows from the admin shell, seller applications, shop status, listing review, and trust actions, and each flow has a queue page and a detail view under `/admin/sellers`.
2. **AC-2**: Each queue shows status tabs with counts, filters, a paginated table, and the shared default, empty, loading, error, and success states. Page state is bound to the `page` query value and an invalid page value falls back to page 1.
3. **AC-3**: Each detail view shows a subject summary, type specific evidence, verification document placeholders with controlled access wording, media placeholder labels for listings, and an append only history timeline.
4. **AC-4**: A decision form records subject id, decision, reason code, and optional note using the active mock persona as reviewer. A reason code is required for rejection, pause, suspend, request changes, remove listing, grant trust, revoke trust, and flag listing. Approval allows an optional note only.
5. **AC-5**: After a decision, the record shows the new status, a decision success state, and one new history event with reviewer persona, reason, note, and time label. The decision control is no longer offered on a terminal record.
6. **AC-6**: A rejected seller application can be resubmitted in the mock flow, keeps earlier events, returns to pending, and increments its resubmission count.
7. **AC-7**: A shop status decision can pause, suspend, or reactivate a shop, and the detail view shows the listing visibility consequence as a label. No storefront fixture is mutated.
8. **AC-8**: Listing review supports approve, reject, and request changes, with reason rules from **AC-4** and a traceable history event.
9. **AC-9**: The trust flow lets a platform admin grant or revoke trusted seller status and flag or remove a listing, always with a reason, and writes one trust action record plus one history event.
10. **AC-10**: Platform admin sees all flows and actions. Catalogue and pricing sees listing review only. Customer support sees flag and report history as read only. Inventory, delivery, and finance personas see the no access state. Guests and non platform personas see the existing sign in required gate.
11. **AC-11**: Simulated decisions persist across navigation and refresh in a versioned browser store scoped to the active platform persona, reset when the persona changes, and never write to Prisma, an API, a server action, or a real audit log.
12. **AC-12**: An unknown subject id shows a not found state, an unknown scenario falls back to default, an invalid reason blocks submission with a field error, a repeat decision on a terminal record is rejected with a notice and no duplicate event, and corrupted stored state resets to fixtures.
13. **AC-13**: All user facing strings are in next-intl for `en` and `bn`, any money shown is integer BDT, all new routes carry `noindex` and are absent from the sitemap, and no pending policy value is shown as approved policy.
14. **AC-14**: A reviewer can complete the main flow end to end, open admin home, open the seller moderation hub, open an application queue, review a detail, submit a decision, see success and history, and return to a queue with the updated status.

## Decision

**Chosen option**: Extend the admin shell with typed moderation mock records and a persona scoped browser store.

Keep every surface inside the accepted Facade prototype. Add typed review records under `lib/mock/platform-admin/`, reference stable seller, shop, and listing ids from spec 0013, add one versioned client store under `lib/store/admin/`, and reuse the shell, gates, state primitives, and locale patterns from specs 0004, 0005, and 0014.

**Implementation skills**: `zustand-persist-state` (`project skill`, `.agents/skills/zustand-persist-state/`) · `nextjs-zustand` (`project skill`, `.agents/skills/nextjs-zustand/`) · `zod` (`project skill`, `.agents/skills/zod/`)

## Feature design

**Data model sketch**:

The target is typed UI mock data. There is no Prisma model, no migration, and no real persistence beyond the browser store.

| Entity | Key fields (required unless noted) | Primary key | Relationships and constraints |
|---|---|---|---|
| `MockSellerApplicationReview` | id, applicationId, applicantPersonaId, applicationType, status, decision?, reasonCode?, note?, reviewerPersonaId?, submittedAtLabel, decidedAtLabel?, documentRefs, resubmissionCount | id | N to 1 existing seller application, 1 to N review events, one active review per application |
| `MockShopReview` | id, shopId, status, requestedStatus?, decision?, reasonCode?, note?, reviewerPersonaId?, decidedAtLabel?, listingVisibilityLabel | id | N to 1 existing shop, 1 to N review events, one active review per shop |
| `MockListingReview` | id, listingId, variantId?, shopId, status, decision?, reasonCode?, note?, reviewerPersonaId?, submittedAtLabel, decidedAtLabel?, mediaRefs, flagCount | id | N to 1 listing and shop, 1 to N review events, one active review per listing |
| `MockTrustAction` | id, subjectKind, subjectId, action, reasonCode, note, reviewerPersonaId, createdAtLabel, evidenceRefs | id | N to 1 seller, shop, or listing, 0 or 1 linked review event |
| `MockReviewEvent` | id, reviewId?, subjectKind, subjectId, eventType, actorPersonaId, reasonCode?, note?, createdAtLabel | id | N to 1 review, 1 to 1 active mock persona, append only |
| Moderation persona scope | roleKey, visibleFlowIds, allowedActions | roleKey | Extends the `AdminPersonaScope` map from spec 0014 |
| Queue view model | status, count, label, filters, page, pageSize | derived | Derived from review records, never stored |

Embedded view models, not separate records: `ModerationDecisionForm`, `ModerationFilterOption`, `ModerationPagination`, `ModerationEvidenceItem`, and `ModerationStatusChip`. Reason codes are fixed string unions in the shared schema and their labels come from next-intl.

**State transitions** (prototype display states only):

- Seller application: `pending` to `approved` or `rejected`; `rejected` to `resubmitted` (pending) with earlier events preserved; `resubmitted` to `approved` or `rejected`.
- Shop: `active` to `paused` or `suspended`; `paused` or `suspended` to `active` on reactivation. Every change appends a history event and sets the visibility label.
- Listing: `pending` to `approved`, `rejected`, or `changes_requested`; `changes_requested` to `pending` on a mock resubmission. Approved and rejected records are terminal for this prototype.
- Trust state: `not_trusted` to `trusted` and back on grant or revoke. Flag and remove actions write a trust action record and history event without mutating seller or shop fixtures.
- Every decision form is disabled on a terminal record, and a repeated decision returns a typed invalid result with no duplicate event.

**API surface**:

No HTTP endpoint or server action is added. The interface is typed getters, route pages, and browser store actions.

| Surface | Kind | Key inputs | Key outputs | Access | Key errors or states |
|---|---|---|---|---|---|
| Moderation mock getters | Sync functions in `lib/mock/platform-admin/moderation/` | scenario, flow, status, filter, page, id | typed queue page, detail, status tabs, counts | Prototype UI only | unknown id not found, unknown scenario default, invalid page page 1 |
| Moderation hub and queue routes | Next pages under `app/[locale]/(admin)/admin/sellers/` | scenario, status, filter, page search values | server rendered queue shell with client decision slots | Platform personas via prototype gate | no access state, not found state, gate view |
| Detail routes | Next pages under the same area with an id segment | id, scenario | subject summary, evidence, history, decision form slot | Platform personas allowed for the flow | not found, terminal read only view, gate view |
| Moderation store actions | Versioned Zustand actions in `lib/store/admin/` | subject id, decision, reason code, note, active persona id | typed result with updated record or error | Active platform persona only | invalid reason, terminal conflict, forbidden persona, not found |
| Prototype shortcut config | Typed config in `lib/prototype/config.ts` | none | moderation shortcuts and scenarios | Prototype only | planned routes resolve to a clear placeholder |

**Value sourcing** (every value an acceptance criterion needs names its source):

| Action | Value produced or displayed | Source |
|---|---|---|
| Render queue | Subject label, status, submitted date label, flag count, risk label | Fields on the review fixtures in `lib/mock/platform-admin/moderation/`, with stable subject ids from spec 0013 fixtures |
| Render status tabs | Status key, count, label | Derived at read time from the review records for that flow |
| Render pagination | Current page, page size, total pages | `page` search value with default 1, fixed page size 10, fixture count; invalid values fall back to 1 |
| Render detail evidence | Document placeholder labels, media placeholder labels, applicant or shop or listing summary | Existing `documentRefs`, `mediaRefs`, and subject summary fields, shown as placeholders with no real file URL |
| Render history | Event type, reason, note, reviewer label, time label | Fixture history plus appended store events; fixture labels come from fixtures, new labels use Intl formatting in the active locale |
| Submit decision | Reviewer persona, reason code, note, decision | Active persona from `usePrototypeSession()`, reason code from the fixed union, note from the validated form input |
| Validate decision | Field errors for reason and note | Shared zod schemas with localized message keys, parsed with `safeParse` and surfaced through the form |
| Show outcome | New status, success state, disabled terminal form, updated counts | Store record after the typed action succeeds, derived tabs after the store update |
| Show shop consequence | Listing visibility label | Shop status mapping in the review fixture data, display label only |
| Show role view | Visible flows, allowed actions, no access state | Moderation persona scope in `lib/mock/platform-admin/` plus the gate behavior from spec 0014 |
| Set metadata | Locale aware title, description, `noindex` robots | Route metadata using the metadata base and conventions from spec 0012 and spec 0014 |
| Show money, if any | Integer BDT amount and label | Integer BDT fields on existing fixtures, formatted through the shared money helpers; no new money is invented |

**Key invariants**:

1. No Prisma query, HTTP call, server action, real auth decision, real audit log, or backend write is introduced.
2. Reviewer identity comes from the active mock persona in the prototype session, never from a client supplied field.
3. One active review exists per subject, history is append only, and a terminal record cannot take a second decision.
4. Negative and trust decisions carry a reason code. Approval carries an optional note only.
5. The store uses its own versioned key with skip hydration, manual rehydration, normalized merge, scoped selectors, and reset on persona change. It never holds auth tokens or real personal data.
6. Verification documents and proof style evidence are placeholder labels with controlled access wording. No upload, signed link, or real file URL appears.
7. Pending policies such as commission rates, return windows, and payout thresholds are never invented or shown as approved values.
8. Admin routes are private, carry `noindex`, and are excluded from the sitemap.
9. Queue counts and page totals are derived at read time, not stored.

**Security model**:

This feature adds no protected backend operation. Access behavior is a role rehearsal only and must never be read as real authorization.

| Mock persona | Visible flows | Allowed actions |
|---|---|---|
| Platform admin | All four flows | All decisions, trust actions, resubmission |
| Catalogue and pricing | Listing review only | Approve, reject, request changes. No shop status or trust action |
| Customer support | Flag and report history in listing and trust views | Read only. No final trust, shop status, or removal action |
| Inventory and procurement | None | No access state |
| Delivery operations | None | No access state |
| Finance and settlements | None | No access state |
| Guest or non platform persona | None | Existing sign in required gate |

Seller verification documents are sensitive personal records in the real system. In this prototype they are labels only. Real server side checks, private signed access, and append only audit records are deferred to backend wiring features 25 and 28.

**Critical test scenarios** (each maps to an acceptance criterion in `## Requirements`):

1. Happy path: platform admin opens the applications queue, reviews a detail, rejects with a reason, sees success and history, and returns to an updated queue, verifies **AC-1**, **AC-3**, **AC-5**, **AC-14**.
2. Shop and listing: pause a shop, see the visibility label, approve one listing, request changes on another, verifies **AC-7**, **AC-8**.
3. Trust and resubmit: grant trust, revoke it with a reason, resubmit a rejected application and confirm its history grows, verifies **AC-6**, **AC-9**.
4. Failure case: submit an invalid reason, repeat a terminal decision, open an unknown id, set an unknown scenario, and restore corrupted stored state, verifies **AC-2**, **AC-12**.
5. Auth and permission: catalogue sees listing review only, support reports are read only, finance gets no access, and a guest gets the sign in required gate, verifies **AC-10**.
6. Prototype boundary: no network call, no Prisma call, bilingual strings, integer BDT, and `noindex` routes, verifies **AC-11**, **AC-13**.

## Build plan

Build approach: **Facade**. Land one thin end to end moderation thread first, then thicken the other flows on the same contract, then complete states and boundaries.

1. [x] Extend `lib/mock/platform-admin/` with moderation types, fixtures, getters, persona scope, stable references to spec 0013 seller and shop fixtures, and scenario helpers, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-10**.
2. [x] Add the versioned moderation store under `lib/store/admin/` with shared zod decision schemas, persona guard, typed results, terminal check, resubmission, trust action recording, and persona reset, satisfies **AC-4**, **AC-5**, **AC-6**, **AC-9**, **AC-11**, **AC-12**.
3. [x] Build the moderation hub, applications queue, and application detail end to end with status tabs, filters, URL bound pagination, evidence, history, and decision form, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-14**.
4. [x] Build shop status and listing review flows on the same contract, including shop visibility labels and listing review decisions, satisfies **AC-1**, **AC-7**, **AC-8**, **AC-14**.
5. [x] Build the trust actions flow with reason validation, trust action records, and history, satisfies **AC-9**.
6. [x] Apply the persona scope map, reuse the spec 0014 gates and no access state, and hide disallowed actions in the UI, satisfies **AC-10**.
7. [x] Complete all scenario states, bilingual strings, decision success views, corrupted store fallback, noindex metadata, sitemap exclusion, and a no backend boundary pass, satisfies **AC-2**, **AC-12**, **AC-13**.

## Consequences

**Positive**:

1. Reviewers get a believable governance journey before any real backend work is committed.
2. One review and history contract keeps all four flows consistent and easy to verify.
3. Stable references to existing seller fixtures prevent drift between the admin and seller prototypes.
4. Reason codes and terminal records rehearse the audit and separation rules that later wiring must enforce.

**Negative / tradeoffs**:

1. Decision state lives only in the browser and does not appear on seller screens, so cross journey impact must be explained in review sessions.
2. A store based role rehearsal can drift from real RBAC unless feature 25 replaces it deliberately.
3. Four queues with detail pages add more screens than a single admin landing, and each needs state coverage.
4. Pagination and filters add URL state that later real queries must reproduce.

**Neutral**:

1. No schema migration, environment variable, credential, or new dependency is introduced.
2. Recharts is not used here because this journey is decision driven, not chart driven.
3. The spec adds a new `(admin)` subarea and a new store folder, which project context should note after the build.

## Follow-up

- [ ] Add `lib/store/AGENTS.md` with the client store conventions for this area and a one line pointer in root `AGENTS.md`, instead of putting area specific state rules in the root file.
- [ ] Keep the `/admin/sellers` hub, route metadata, and prototype shortcut config current as the remaining Phase 3 admin journeys land.
- [ ] Replace the prototype persona map, browser store, and decision forms with server enforced authorization, audited actions, and real records in backend wiring features 25 and 28.
- [ ] Read the relevant Next 16 guide under `node_modules/next/dist/docs/` before implementing the new routes, as required by root `AGENTS.md`.
- [ ] Confirm record retention and document access policy for seller verification before any real document flow is wired.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).
