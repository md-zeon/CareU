# 0013a. Seller entry and onboarding journey

## Summary

This child covers scope feature 13. It turns the seller entry placeholder into a complete prototype flow from application through approval or rejection to one shop setup. Individual and business applicants see type specific fields and a private document checklist, and status screens explain what happens next. Everything is mock data and browser state, with no real upload, review, or account creation.

## Requirements

**User stories**:

1. As a reviewer, I want to apply as an individual or business seller so that I can judge both onboarding paths.
2. As a reviewer, I want to see pending, approved, rejected, and resubmit states so that I can check the policy story around review outcomes.
3. As a reviewer, I want the approved path to lead into shop setup so that the one shop per account rule is visible.

**Acceptance criteria** (the contract, each criterion is independently checkable):

1. **AC-1**: A locale aware seller entry hub renders for seller personas and shows a clear application entry point, while a guest sees the existing sign in required prototype gate.
2. **AC-2**: The application screen offers individual and business applicant types, shows the provisional document checklist for each type, validates required fields with visible feedback, and moves a mock application to submitted on submit without a backend write.
3. **AC-3**: Status screens cover draft, submitted and pending review, approved, rejected with a recorded reason, and resubmission after correction, each with a clear next step.
4. **AC-4**: Verification document views show private document placeholders with controlled access wording and never expose a real file URL, upload control, or signed link.
5. **AC-5**: The approved path leads to shop setup with shop name, slug, and seller type, and enforces one shop per account in the mock store, with first party marking shown only on the CareU view.
6. **AC-6**: Default, empty, loading, error, and success states are reachable, all strings are translated in `en` and `bn`, seller routes are noindex, and switcher shortcuts point to each key screen.

## Decision

**Chosen option**: Extend the existing `MockSellerApplication` and shop types with type specific fields and a browser draft store, then build the flow on the shared seller shell.

This reuses the accepted mock foundation instead of creating a separate onboarding data source.

**Implementation skills**: `zustand-persist-state` (project skill, `.agents/skills/zustand-persist-state/`) · `nextjs-zustand` (project skill, `.agents/skills/nextjs-zustand/`)

## Feature design

**Data model sketch**:

| Entity | Source | Fields added or used | Rules |
|---|---|---|---|
| `MockSellerApplication` | `lib/mock/shops/types.ts` | existing `id`, `applicantPersonaId`, `type`, `status`, `submittedAt`, `documentRefs`, `reviewNotes`; add `profileFields`, `rejectionReason?`, `submissionHistory` | id stable, one current application per applicant persona in the mock view |
| Mock document view | new in `lib/mock/seller/` | `id`, `applicationId`, `label: LocalizedText`, `kind` from provisional list, `status`, `private: true`, no URL field | individual list is national ID, verified phone, selfie; business list is trade license, address proof, authorized person ID |
| Shop setup draft | new in `lib/store/seller/` | `personaId`, `shopId?`, `name`, `slug`, `type`, `step` | one shop per persona, versioned, reset on persona change |

**State transitions**:

| State | Trigger | Result |
|---|---|---|
| draft | application form opened | editable draft in browser store |
| submitted | submit action | status becomes submitted, review pending screen shown |
| approved or rejected | scenario selected | status view and next step shown, no real review action |
| needs changes | correction scenario | editable draft restored with the recorded reason visible |
| approved then shop setup | approved status and setup action | shop setup screen, one shop per account guard in store |

**API surface**:

| Surface | Kind | Key inputs | Key outputs | Access | Key errors or states |
|---|---|---|---|---|---|
| `getMockSellerApplications(options)` | sync getter | optional `scenario`, `personaId` | application list | prototype UI only | empty list, loading, error, unknown scenario fallback |
| `getMockSellerApplicationById(id, options)` | sync getter | `id`, optional `scenario` | application or null | prototype UI only | not found view |
| `getMockDocumentChecklist(type)` | sync getter | applicant type | document view list | prototype UI only | unknown type falls back to individual |
| `useSellerOnboardingStore` | versioned browser store | draft patch, persona id, action | stored draft and transition actions | browser only | invalid stored data resets to defaults, persona change clears draft |

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| Show applicant type fields | Field labels and required markers | Static form config in the child feature, translated through next-intl |
| Show document checklist | Document labels and private wording | `getMockDocumentChecklist(type)` from the provisional starter list in root rules |
| Show application status | Status label and next step text | `MockSellerApplication.status` plus scenario helper labels |
| Show rejection reason | Reason text | `rejectionReason` fixture field, translated content |
| Show shop setup | Shop name, slug, type, and first party marker | Shop setup draft store fields and `MockShop.type` fixture |
| Persist progress | Draft fields and current step | Versioned store with manual rehydration and persona reset |

**Key invariants**:

1. No file upload, no private document URL, no real approval action, and no shop record written anywhere except browser storage.
2. One shop per account is enforced in the mock store and the UI never offers a second setup path.
3. First party marking appears only on the CareU persona view and never on a third party seller setup.
4. Document labels follow the provisional starter list and retention wording stays unconfirmed.
5. All labels are translated and no Prisma or API call is introduced.

**Security model**:

Prototype only. Private document views are illustrations with controlled access wording. The persona gate is a policy rehearsal and not a server access boundary. No real personal data is placed in browser storage.

**Configuration required**:

None.

**Critical test scenarios**:

1. Happy path: an individual applicant completes the form, submits, and reaches shop setup after an approved status, verifies **AC-2**, **AC-5**.
2. Failure case: a business applicant sees the business checklist, a rejected application shows its reason, and resubmission restores the editable draft, verifies **AC-2**, **AC-3**.
3. Boundary: a guest sees the sign in required gate, a document view has no real URL, and unknown scenario falls back to default, verifies **AC-1**, **AC-4**, **AC-6**.

## Build plan

Build approach: **Facade**. Lead with the visible application and status journey, then deepen the shop setup boundary.

- [x] 1. Add mock applications, document checklist getters, and the versioned onboarding draft store with persona reset, satisfies **AC-1**, **AC-2**.
- [x] 2. Build the seller entry hub and individual and business application forms with validation and simulated submit, satisfies **AC-1**, **AC-2**.
- [x] 3. Build status screens for pending, approved, rejected, and resubmission plus private document placeholder views, satisfies **AC-3**, **AC-4**.
- [x] 4. Build shop setup with the one shop per account guard and run the scenario, bilingual, noindex, and switcher shortcut pass, satisfies **AC-5**, **AC-6**.

## Consequences

**Positive**: both applicant types and every review outcome are reviewable before real onboarding is built.
**Negative / tradeoffs**: browser drafts are not real applications and will be replaced in backend wiring; the provisional document list may change after legal review.
**Neutral**: no schema change and no new dependency.

## Follow-up

1. [ ] Confirm the final document list and retention period before backend wiring.
2. [x] Register every onboarding scenario in `prototypeJourneyShortcuts`.
