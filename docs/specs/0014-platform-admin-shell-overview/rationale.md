# 0014 rationale: Platform admin shell and overview journey

## Context

CareU has completed customer and seller prototype journeys, but there is no platform admin area yet. Scope Feature 18 is the first Phase 3 admin journey. It needs to give reviewers a believable admin home and a clear way to reach every future admin area without introducing real backend behavior.

The project is in Facade prototype mode. That means the admin shell must look and feel real on mock data, stay navigable, and make role boundaries visible, while keeping all real authorization, data writes, payments, and operational actions for later backend wiring. The project already has prototype foundations (mock layer, shared primitives, prototype session/persona switcher) and an established seller shell pattern that can inform, but not constrain, the admin design.

The main forces are: give reviewers a complete first admin pass; keep prototype boundaries safe; support six platform role areas recorded in `AGENTS.md`; keep support and finance clearly separated; and avoid inventing real backend behavior or unapproved policy values.

## Options considered

### Option 1: Dedicated admin route group with typed mock getters and Recharts charts

Create `app/[locale]/(admin)/` with its own shell layout, put typed mock data in `lib/mock/platform-admin/`, and use Recharts for rich overview charts. Reuse existing prototype session and `next-intl`.

**Pros**:
- Keeps admin chrome separate from storefront and seller layouts, which fits future admin work.
- Typed getters make overview and landing data consistent, testable, and easy to replace during backend wiring.
- Recharts covers the requested rich chart set without building a custom chart system during a prototype pass.

**Cons**:
- Adds a new route group and a new dependency.
- Rich charts and tailored landings increase the initial prototype scope.

### Option 2: Put admin under the storefront route group with shared placeholder states

Add admin pages under `app/[locale]/(storefront)/admin/`, reuse the storefront layout, and use simple shared placeholders for most areas.

**Pros**:
- Less initial route/layout setup.
- Smaller implementation surface.

**Cons**:
- Admin chrome would fight the storefront layout and likely need awkward overrides.
- Shared placeholders would make Phase 3 areas harder to review and would weaken the “reach every admin area” goal.

### Option 3: Custom SVG charts and no dedicated mock admin module

Keep dependencies lower by drawing simple charts with SVG/CSS and placing mock data near components.

**Pros**:
- No chart dependency.
- Fast for a very small dashboard.

**Cons**:
- The requested rich dashboard (multiple chart types, breakdowns, responsive behavior) would take more custom work and be easier to get wrong.
- Ad hoc data would drift and make later admin journeys harder to extend.

## Rationale

Option 1 fits the feature and the project constraints best. The admin area is a different workspace from storefront and seller surfaces, so a dedicated `(admin)` route group gives it a clean shell and avoids layout fights. The user asked for a rich overview and tailored landings for all five Phase 3 areas, so typed mock getters and a real chart library are justified. Recharts is a common, client component friendly choice for React dashboards and keeps the prototype focused on reviewable UI rather than chart plumbing.

I did not choose the storefront route group because it would couple admin chrome to storefront concerns too early. I did not choose custom SVG charts because the dashboard scope is already rich; hand rolled charts would spend effort on infrastructure instead of the review flow. The no new store choice keeps state simple: persona comes from the existing prototype session, and alerts are view and navigate only in this pass.

The role mapping keeps platform admin broad and gives other roles a focused view of the most related areas. It also keeps the support and finance separation visible inside the combined returns/refunds/disputes/support/settlements area by emphasizing support views for customer support and finance views for finance/settlements. This is prototype display behavior only and must be replaced by real server side RBAC during backend wiring.
