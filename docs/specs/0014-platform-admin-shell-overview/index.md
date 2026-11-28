# 0014. Platform admin shell and overview journey

**Date**: 2026-11-28
**Status**: Accepted

## Summary

This spec defines the first platform admin prototype for CareU. It adds an admin shell with navigation, a rich overview dashboard, and tailored landing pages for the five future Phase 3 admin areas, all on mock data. The goal is to let a reviewer move through admin home and into every admin area with clear layout, role aware views, and complete review states before any real backend wiring.

## Requirements

**User stories**:

1. As a product reviewer, I want to move through the platform admin home and reach every admin area so that I can review the admin experience before backend wiring.
2. As a reviewer checking operations, I want a rich overview dashboard with metrics, charts, alerts, and recent activity so that I can judge whether the admin home gives useful visibility.
3. As a reviewer checking role boundaries, I want the admin shell to adapt to different platform mock personas so that I can see how role aware entry points are presented in the prototype.

**Acceptance criteria** (the contract, each criterion is independently checkable):

1. **AC-1**: A mock platform user can open the admin shell and see a consistent layout across admin pages: a collapsible left sidebar, a top bar with mock global search, notifications/alerts icon with count and panel, help, language switch, and current mock persona/profile control. The shell is clearly labeled as prototype only.
2. **AC-2**: The shell navigation includes Overview and all five Phase 3 admin areas: seller, shop, and listing moderation; catalog, pricing, and inventory operations; orders, payments, COD, and delivery operations; returns, refunds, disputes, support, and settlements; content, theme, notifications, and analytics. Each area is reachable from the shell.
3. **AC-3**: Each of the five future Phase 3 areas has a tailored landing page with a short description, relevant mock summary cards, and clear placeholders for future actions.
4. **AC-4**: The overview dashboard is rich. It includes key metric cards across operations, sales, and risk/queue views; revenue and order trend charts plus additional breakdown charts; recent activity tables; and recent alerts. Alerts can be viewed and navigated to the related admin area.
5. **AC-5**: The shell and overview adapt based on the active mock platform persona. All six role areas are supported: platform admin, catalogue and pricing, inventory and procurement, delivery operations, customer support, and finance/settlements. Role differences are visible in navigation and entry points. Persona behavior is prototype display state only, never real authorization.
6. **AC-6**: A reviewer can complete the main flow: open admin home, see metrics and alerts, navigate into an admin area, and reach a clear area landing or detail state.
7. **AC-7**: Core review states are easy to check: default, loading, empty, and error states for overview and area landings; inline loading, empty, and error states for charts, tables, and alert areas; an empty alerts state; and a no access style state for a role that cannot see an area.

## Decision

**Chosen option**: Option 1: Dedicated admin route group with typed mock getters and Recharts charts.

Create a dedicated `(admin)` route group under `app/[locale]/` with its own shell layout, typed mock getters under `lib/mock/platform-admin/`, and Recharts for rich dashboard charts. Reuse existing prototype session/persona patterns, shared primitives, and `next-intl`. No new browser store is added; existing prototype session state and local component state are enough for this pass.

**Implementation skills**: `recharts` (`andy-spike/skills`, `.agents/skills/recharts/`)

## Feature design

**Data model sketch**:

The model is UI oriented mock data for the prototype. No Prisma models and no migration are introduced.

| Entity | Key fields (required unless noted) | Primary key | Relationships / cardinality |
|---|---|---|---|
| `AdminArea` | `id: string`, `slug: string`, `label: LocalizedText`, `description: LocalizedText`, `iconKey: string`, `href: string`, `group: "overview" \| "operations" \| "governance"`, `sortOrder: number`, `status: "available" \| "placeholder"`, `allowedPersonaRoles: AdminPlatformRole[]` | `id` | Area 1 to 0..1 landing. Area 1 to 0..N metric cards, alerts, and activity rows that link to it. Area visibility is filtered by persona scope. |
| `AdminAreaLanding` | `id: string`, `areaId: string`, `headline: LocalizedText`, `summary: LocalizedText`, `summaryCards: AdminSummaryCard[]`, `placeholderActions: AdminPlaceholderAction[]` | `id` | Landing N to 1 area (`areaId`). Summary cards and placeholder actions are embedded view models. |
| `AdminMetricCard` | `id: string`, `label: LocalizedText`, `value: string \| number`, `valueKind: "count" \| "currency_bdt" \| "percent" \| "text"`, `trendLabel?: LocalizedText`, `trendTone?: "up" \| "down" \| "neutral"`, `tone?: "default" \| "success" \| "warning" \| "danger"`, `href?: string`, `areaId?: string`, `group: "operations" \| "sales" \| "risk"` | `id` | Metric card 0..1 to area. Cards belong to the overview dashboard. |
| `AdminChart` | `id: string`, `title: LocalizedText`, `kind: "line" \| "bar" \| "area" \| "donut"`, `series: AdminChartSeries[]`, `legend?: LocalizedText[]`, `areaId?: string` | `id` | Chart 1 to N series/points (embedded). Chart 0..1 to area. |
| `AdminBreakdown` | `id: string`, `title: LocalizedText`, `slices: AdminBreakdownSlice[]`, `areaId?: string` | `id` | Breakdown 1 to N slices (embedded). Breakdown 0..1 to area. |
| `AdminActivityRow` | `id: string`, `tableKind: "recent_orders" \| "seller_applications" \| "payouts" \| "support_cases"`, `primaryLabel: LocalizedText`, `secondaryLabel?: LocalizedText`, `statusLabel: LocalizedText`, `statusTone?: "default" \| "success" \| "warning" \| "danger"`, `amountBdt?: number` (integer BDT), `dateLabel?: LocalizedText`, `href: string`, `areaId?: string` | `id` | Activity row 0..1 to area. Rows belong to overview tables. |
| `AdminAlert` | `id: string`, `severity: "info" \| "warning" \| "critical"`, `title: LocalizedText`, `description: LocalizedText`, `createdAtLabel: LocalizedText`, `areaId?: string`, `href: string`, `relatedEntityLabel?: LocalizedText`, `reviewState: "new" \| "seen"` (mock display state) | `id` | Alert 0..1 to area. Alert links to a related admin area or placeholder screen. |
| `AdminPersonaScope` | `roleKey: AdminPlatformRole`, `label: LocalizedText`, `visibleAreaIds: string[]`, `restrictedAreaIds: string[]`, `overviewNote?: LocalizedText` | `roleKey` | Scope 1 to many visible/restricted areas. Maps to prototype platform persona; display only. |

**Embedded view models (not separate records):** `AdminSummaryCard`, `AdminPlaceholderAction`, `AdminChartSeries`, `AdminChartPoint`, `AdminBreakdownSlice`, `AdminOverviewTable`.

**State transitions** (if applicable):

No persistent business state machine is implemented. Prototype view states are `default`, `empty`, `loading`, `error`, and `success` where applicable. Alert `reviewState` is mock display data only and is not persisted by a new store in this pass.

**API surface**:

No backend API endpoints are added. The interface is routes, typed mock getters, and shared components.

| Surface | Kind | Key inputs | Key outputs | Access | Key errors or states |
|---|---|---|---|---|---|
| Admin mock getters | Typed sync functions in `lib/mock/platform-admin/` | optional `scenario`, `roleKey`, `areaSlug`, `tableKind` | typed overview, areas, landings, metrics, charts, breakdowns, tables, alerts, persona scopes | Prototype UI only | unknown slug/role returns not found or safe fallback; unknown scenario falls back to `default` |
| Admin route group layout | React layout/components under `app/[locale]/(admin)/` | children, active locale, active mock persona | admin shell with sidebar, top bar, content area | Prototype UI only | non platform persona sees prototype sign in required gate; restricted area shows no access style state |
| Overview page | Route page at `/[locale]/admin` | scenario search param (if used), active mock persona | metric cards, charts, breakdowns, recent activity tables, alerts | Prototype platform personas | inline loading, empty, error states per section |
| Area landing pages | Route pages at `/[locale]/admin/<slug>` | `slug`, scenario search param (if used), active mock persona | tailored landing with description, summary cards, placeholders | Prototype platform personas allowed by scope | restricted role gets no access style state; missing area gets not found style state |
| Prototype shortcut config | Typed config in `lib/prototype/config.ts` | none | admin shortcuts and scenarios | Prototype only | planned or unavailable routes resolve to a clear placeholder state |

**Value sourcing** (every value each action produces, computes, or displays names where it comes from; a required value with no named source is an undecided input, resolve it before this spec is done, do NOT leave the build to invent it):

| Action | Value produced / displayed | Source |
|---|---|---|
| Render admin shell | Sidebar items, labels, icons, top bar controls, prototype badge, active locale | `lib/mock/platform-admin` area config, `next-intl` messages, current locale/routing helpers |
| Resolve active mock persona and role | Current persona label, role key, visible/restricted areas | Existing prototype session (`usePrototypeSession` / prototype config) resolved against `AdminPersonaScope` and persona options |
| Render overview metrics | Metric label, value, trend, tone, link | `AdminMetricCard` fixtures from typed mock getters; integer BDT values for currency metrics |
| Render charts and breakdowns | Chart series, points, legends, slices | `AdminChart` and `AdminBreakdown` fixtures from typed mock getters |
| Render recent activity tables | Row labels, statuses, dates, amounts, links | `AdminActivityRow` fixtures from typed mock getters; integer BDT for money columns |
| Render alerts and notification count | Alert severity, title, description, time label, href, unread/count badge | `AdminAlert` fixtures from typed mock getters; count derived from alert fixtures/review state in mock data |
| Render tailored area landings | Area headline, summary, summary cards, placeholder actions | `AdminAreaLanding` fixtures keyed by `AdminArea.slug` |
| Show sign in required or no access | Gate/no access copy and allowed actions | Existing `PrototypeGate` or equivalent prototype helper plus `next-intl` messages and active persona scope |
| Show scenario states | Default/empty/loading/error/success views | Shared `MockScenario` contract and scenario aware mock getters/components |
| Set metadata | noindex robots metadata and locale aware page metadata | Route level metadata in admin pages/layout using existing metadata conventions |

**Key invariants**:

1. No Prisma query, real API call, real auth/permission enforcement, or real backend write is introduced by this feature.
2. Mock persona and role visibility are display state only. Server side authorization remains required in future backend wiring.
3. Admin routes are private prototype surfaces and carry `noindex` metadata. They are not added to the public sitemap.
4. All money shown in admin mock data is integer BDT and is formatted through existing money/display helpers where appropriate.
5. Pending policy values are not presented as approved policy. If any rate, threshold, or window appears, it must be clearly labeled as unconfirmed.
6. Unknown scenario values fall back to `default`. Unknown or invalid prototype persona state falls back to the existing safe prototype guest behavior.
7. Support and finance views must remain clearly separated in labels and mock content, even when they appear in the same Phase 3 area landing.

**Security model**:

This feature adds no protected backend operation. It is a prototype UI shell. Guest, customer, and seller mock personas see the existing prototype sign in required gate when opening admin routes. Platform mock personas see role aware navigation and a no access style state for restricted areas. These are UI behaviors only and must never be treated as real access control. Real server side authorization, audit logging, and protected data access will be enforced in later backend wiring features.

**Role visibility map (prototype display only)**:

| Platform mock persona | Visible areas | Restricted behavior |
|---|---|---|
| Platform admin | All areas (`/admin`, `/admin/sellers`, `/admin/catalog`, `/admin/orders`, `/admin/returns-support`, `/admin/content`) | None |
| Catalogue and pricing | Overview, Catalog, Pricing, and Inventory Operations | Other areas are hidden from sidebar for this persona; direct visit shows no access style state |
| Inventory and procurement | Overview, Catalog, Pricing, and Inventory Operations, Orders/Payments/COD/Delivery Operations | Other areas are hidden from sidebar for this persona; direct visit shows no access style state |
| Delivery operations | Overview, Orders, Payments, COD, and Delivery Operations | Other areas are hidden from sidebar for this persona; direct visit shows no access style state |
| Customer support | Overview, Returns/Refunds/Disputes/Support/Settlements (support views emphasized) | Other areas are hidden from sidebar for this persona; direct visit shows no access style state; finance actions/views are not emphasized |
| Finance/settlements | Overview, Returns/Refunds/Disputes/Support/Settlements (finance views emphasized) | Other areas are hidden from sidebar for this persona; direct visit shows no access style state; support actions/views are not emphasized |

**Configuration required**:

No new environment variables or third party credentials are required. Recharts is added as a project dependency for chart rendering.

**Critical test scenarios** (each maps to an acceptance criterion in ## Requirements):

1. Happy path: a reviewer opens `/admin`, sees the shell, metric cards, charts, tables, and alerts, then navigates to a Phase 3 area landing, verifies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-6**.
2. Role aware view: switching platform mock personas changes visible/restricted areas and shows a no access style state for a restricted direct visit, verifies **AC-5**, **AC-7**.
3. State coverage: overview and area landings show loading, empty, error, and default states; charts/tables/alerts show inline states; alerts can be empty, verifies **AC-4**, **AC-7**.
4. Prototype boundary: a guest or non platform persona sees sign in required gate, and admin routes remain noindex with no backend reads/writes, verifies **AC-1**, **AC-5**, **AC-7**.

## Build plan

Build approach: **Facade**. Build the admin shell and believable mock surfaces first, then deepen overview and area landings, then complete state coverage and shortcuts.

1. [x] Add `lib/mock/platform-admin/` typed contracts, fixtures, scenario helpers, persona scope mapping, and route/area config for overview plus the five Phase 3 areas, satisfies **AC-2**, **AC-4**, **AC-5**.
2. [x] Create the `(admin)` route group layout with sidebar navigation, full top bar, prototype labeling, locale aware shell, and responsive collapsible mobile behavior, satisfies **AC-1**, **AC-2**, **AC-5**, **AC-6**.
3. [x] Build the rich overview dashboard with metric cards, Recharts charts, breakdowns, recent activity tables, alerts, and notification panel using mock getters, satisfies **AC-4**, **AC-6**.
4. [x] Build tailored landing pages for the five Phase 3 areas with descriptions, summary cards, placeholder actions, and role aware visibility, satisfies **AC-2**, **AC-3**, **AC-5**, **AC-6**.
5. [x] Add core review states: default, loading, empty, error, inline section states, empty alerts, and restricted/no access states; wire PrototypeGate for non platform personas, satisfies **AC-5**, **AC-7**.
6. [x] Register admin shortcuts and scenarios in prototype config, add `next-intl` strings for `en` and `bn`, apply `noindex` metadata, and run a prototype boundary pass (no real backend/auth/data writes), satisfies **AC-1**, **AC-2**, **AC-6**, **AC-7**.

## Consequences

**Positive**:

1. Reviewers get a realistic admin entry point that makes Phase 3 scope visible before backend wiring.
2. A dedicated admin shell keeps admin chrome separate from storefront and seller layouts.
3. Typed mock getters and scenario support make later admin journey specs easier to build consistently.

**Negative / tradeoffs**:

1. Recharts adds a new dependency and client side chart code; it should be used only where charts add review value.
2. Tailored landings for five areas increase prototype scope compared with a single shared placeholder.
3. Role aware mock behavior can drift from real RBAC if backend wiring does not replace it carefully.

**Neutral**:

1. No database migration, environment variable, or real API endpoint is added.
2. The route group adds a new app layout area; project context may need a small note after implementation.

## Follow-up

1. [x] Install and justify `recharts` in `package.json` before implementation if it is not already present, keeping the dependency small and limited to admin chart components.
2. [ ] Keep admin shortcut config, route metadata, and prototype persona scope mapping current as Phase 3 admin journeys are built.
3. [ ] Replace prototype gates and mock role visibility with real server side authorization in backend wiring feature 25.
4. [ ] If the `(admin)` route group becomes permanent, update root `AGENTS.md` layout notes through `/sync` so agents know where admin routes live.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).
