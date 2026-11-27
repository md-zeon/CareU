# 0013b. Seller dashboard and shop management journey

## Summary

This child covers scope feature 14. It turns the seller dashboard placeholder into a home view and shop management screens with profile, staff, and status controls on mock data. Navigation and visible actions change with the mock persona, so owner, staff, and CareU shop views are easy to compare. No action writes to a backend or changes real permissions.

## Requirements

**User stories**:

1. As a reviewer, I want a seller home dashboard so that I can judge the entry point for daily seller work.
2. As a seller owner, I want shop profile, staff, and status screens so that I can check the one shop management surface.
3. As a reviewer checking policy, I want staff and CareU views to show only their scope so that role separation is visible.

**Acceptance criteria** (the contract, each criterion is independently checkable):

1. **AC-1**: The seller home dashboard shows summary cards, alerts, and navigation entry points that reflect the active mock persona and shop.
2. **AC-2**: Shop profile screens show shop name, slug, type, contact and address fields on mock data, with validation feedback on edits that do not persist beyond browser storage.
3. **AC-3**: Staff screens list mock memberships with role and invitation state, and allow a simulated invite, role change, or removal that stays in browser storage and never grants real access.
4. **AC-4**: Shop status screens let the owner simulate pause and reactivate, show that suspended state is set by platform staff, and state that existing orders continue while new sales stop.
5. **AC-5**: Owner, seller staff, and CareU shop staff see role appropriate navigation and controls, with no staff path to platform level actions and no seller payout view for CareU staff.
6. **AC-6**: Default, empty, loading, error, and success states are reachable, strings are translated in `en` and `bn`, routes are noindex, and switcher shortcuts point to each key screen.

## Decision

**Chosen option**: Build one seller shell and dashboard from the existing `MockShop` and `MockSellerStaff` types, with a versioned shop management store for simulated edits.

This keeps staff and status behavior in one place instead of scattering role checks across screens.

**Implementation skills**: `zustand-persist-state` (project skill, `.agents/skills/zustand-persist-state/`) · `nextjs-zustand` (project skill, `.agents/skills/nextjs-zustand/`)

## Feature design

**Data model sketch**:

| Entity | Source | Fields added or used | Rules |
|---|---|---|---|
| `MockShop` | `lib/mock/shops/types.ts` | `id`, `slug`, `name`, `type`, `status`; add optional summary fields for dashboard cards | one shop per owner, first party flag drives labels only |
| `MockSellerStaff` | `lib/mock/shops/types.ts` | `shopId`, `personaId`, `roleLabel`, `status`; add typed shop role key | one live membership per persona and shop, owner is not a membership row |
| Dashboard cards | `lib/mock/platform/types.ts` pattern | title, value, period label, trend label | values are illustrative mock figures, no invented policy threshold |
| Shop management store | new in `lib/store/seller/` | persona id, shop id, profile draft, staff draft list, status view | versioned, reset on persona change |

**State transitions**:

| State | Trigger | Result |
|---|---|---|
| active | owner selects pause | status view becomes paused with new sales stopped wording |
| paused | owner selects reactivate | status view returns to active |
| suspended | scenario selected | read only status view with platform action wording |
| invited | owner sends a mock invite | staff row appears with invited state |
| active or removed | scenario selected | staff row updates in browser store only |

**API surface**:

| Surface | Kind | Key inputs | Key outputs | Access | Key errors or states |
|---|---|---|---|---|---|
| `getMockShopById(id, options)` | sync getter | shop id, optional scenario | shop record or null | prototype UI only | not found view |
| `getMockSellerStaff(shopId, options)` | sync getter | shop id, optional scenario | staff list | prototype UI only | empty, loading, error, default |
| `getMockShopSummary(shopId)` | sync getter | shop id | dashboard card values | prototype UI only | safe fallback values |
| `useSellerShopStore` | versioned browser store | persona id, shop id, draft patch | simulated profile, staff, and status changes | browser only | invalid data resets, persona change clears |
| Seller shell navigation | shared layout component | active persona from session | role appropriate links and labels | prototype only | guest sign in required gate, staff sees scoped links |

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| Show dashboard cards | Card titles, values, periods, trends | `getMockShopSummary(shopId)` fixtures, clearly illustrative |
| Show shop profile | Name, slug, type, contact, address | `MockShop` fixture plus shop management draft store |
| Show staff list | Persona label, role, invitation state | `MockSellerStaff` fixtures plus mock persona labels |
| Show status effects | Pause, suspended, and continuation wording | Static translated policy copy from root rules, not a new rule |
| Show role scoped navigation | Visible links and disabled controls | Active persona resolved from `usePrototypeSession()` and shop role key |
| Persist edits | Profile, staff, and status drafts | Versioned store with manual rehydration and persona reset |

**Key invariants**:

1. No real permission, membership, or shop status change occurs; all edits stay in browser storage.
2. Staff personas never see platform level links or partner shop data.
3. CareU shop staff see first party labels and no seller commission, balance, or payout view.
4. Pause and suspension wording preserves the confirmed rule that existing work continues and new sales stop.
5. All strings are translated, money if shown is integer BDT, and no backend call is introduced.

**Security model**:

Prototype only. Role aware navigation is a policy rehearsal and is never treated as authorization. The existing `PrototypeGate` handles guests. Real checks belong to backend wiring feature 25.

**Configuration required**:

None.

**Critical test scenarios**:

1. Happy path: a seller owner opens the dashboard, edits the profile, invites staff, and pauses the shop, with all changes visible after refresh, verifies **AC-1**, **AC-2**, **AC-3**, **AC-4**.
2. Failure case: corrupted stored shop data resets to fixture defaults and an unknown scenario falls back to default, verifies **AC-6**.
3. Boundary: staff see only scoped links, CareU staff see no seller payout view, and a guest sees the sign in required gate, verifies **AC-1**, **AC-5**.

## Build plan

Build approach: **Facade**. Lead with the dashboard and navigation, then add shop management screens and the simulated state behavior.

1. [x] Add shop summary, staff getters, and the versioned shop management store with persona reset, satisfies **AC-1**, **AC-2**, **AC-3**.
2. [x] Build the seller shell navigation and home dashboard with persona aware cards and alerts, satisfies **AC-1**, **AC-5**.
3. [x] Build shop profile and staff screens with validation and simulated invite, role, and removal actions, satisfies **AC-2**, **AC-3**.
4. [x] Build shop status screens and run the scenario, bilingual, noindex, and switcher shortcut pass, satisfies **AC-4**, **AC-5**, **AC-6**.

## Consequences

**Positive**: the seller area now has a stable entry point and one place to compare role views.
**Negative / tradeoffs**: simulated status and staff actions can drift from real authz behavior if later wiring does not replace them; shared shell changes affect all five children.
**Neutral**: no schema change, migration, or new dependency.

## Follow-up

1. [ ] Verify role labels match the shop role bundles in spec 0002 before build.
2. [ ] Keep dashboard card copy free of pending policy thresholds.

Inline rationale: a single shell and shop store keep role behavior consistent across the remaining seller journeys.
