# Verify: platform admin shell and overview journey · spec 0014

Runtime proof ran on 2026-11-28 with `npm run dev` at `http://localhost:3000` and a real browser. Persona state was switched through the prototype control in an isolated browser context where noted.

## UI / manual

- [x] Open `/en/admin` with the platform admin persona → shell renders with collapsible sidebar, top bar, mock global search, notifications count and panel, help, language switch, persona control, and prototype label → AC-1
  Evidence: `.playwright-mcp/admin-overview-platform-admin-verified.png` and the page snapshot from that run.
- [x] Collapse and expand the sidebar, open the notifications panel, help popover, language switch, persona panel, and mobile drawer at 390 by 844 → controls respond and language switch lands on `/bn/admin` → AC-1
  Evidence: browser interaction and route change during the run.
- [x] Follow every sidebar entry from the shell → Overview plus all five Phase 3 areas open → AC-2
  Evidence: `.playwright-mcp/admin-area-sellers.png`, `.playwright-mcp/admin-area-catalog.png`, `.playwright-mcp/admin-area-orders.png`, `.playwright-mcp/admin-area-returns-support.png`, `.playwright-mcp/admin-area-content.png`.
- [x] Check each area landing → each shows a short description, relevant mock summary cards, and future action placeholders → AC-3
  Evidence: the five area screenshots listed above.
- [x] Check the overview dashboard → metric groups for operations, sales, and risk and queues render with four charts, four recent activity tables, and six linked alerts → AC-4
  Evidence: `.playwright-mcp/admin-overview-platform-admin-verified.png` and the page snapshot. Chart headings observed were `Revenue trend`, `Orders by payment method`, `Payment mix`, and `Order source`. Section headings observed were `Operations`, `Sales`, `Risk and queues`, `Trends`, `Recent activity`, and `Recent alerts`.
- [x] Click an alert → browser lands on the related admin area → AC-4
  Evidence: `.playwright-mcp/admin-alert-navigation.png`.
- [x] Switch through all six platform personas → navigation and entry points change by role → AC-5
  Evidence: browser snapshots from the persona panel and `.playwright-mcp/admin-returns-support-platform-ops-support.png`, `.playwright-mcp/admin-returns-support-platform-finance.png`.
- [x] Visit a restricted area directly with a limited platform persona → no access state appears → AC-5 and AC-7
  Evidence: browser snapshot from the restricted direct visit.
- [x] Open admin as a customer persona → prototype sign in required gate appears → AC-5 and AC-7
  Evidence: `.playwright-mcp/admin-gate-customer.png`.
- [x] Complete the main flow from overview metrics and alerts into an area landing → a clear landing renders with no errors → AC-6
  Evidence: browser flow during the run and 200 responses in the dev server log for every admin route exercised.
- [x] Check overview and area scenarios `default`, `loading`, `empty`, `error`, `success`, and an unknown value → expected state or safe fallback renders → AC-7
  Evidence: browser snapshots and dev server log entries for `/en/admin?scenario=...` and `/en/admin/orders?scenario=...`.
- [x] Check inline chart, table, and alert states → loading, empty, error, and empty alerts render in their own sections → AC-7
  Evidence: `.playwright-mcp/admin-inline-states.png` and browser snapshots for the `charts`, `tables`, and `alerts` query keys.
- [x] Visit an unknown area slug → not found style state appears → AC-7
  Evidence: `.playwright-mcp/admin-area-not-found.png`.
- [x] Watch the browser console in a fresh isolated context → no errors during the persona and navigation flow → AC-1 through AC-7
  Evidence: `.playwright-mcp/console-2026-11-28T09-21-30-452Z.log` contains only the React DevTools notice and HMR connected message. Older console files contain stale messages from earlier server sessions and are not evidence of this run.

## Commands

- [x] `npm run typecheck` → passed → AC-1 through AC-7, supporting check.
- [x] `npm run lint` → passed → AC-1 through AC-7, supporting check.
- [x] `npm run test` → 98 tests, 89 pass, 0 fail, 9 skipped, with T3 through T7 still skipped stubs → AC-1 through AC-7, supporting check.
- [x] `npm run build` → passed earlier in this change → AC-1 through AC-7, supporting check.
- [x] `GET /sitemap.xml` → 200, 30 `loc` entries, 0 admin entries → AC-7.
- [x] Check admin route metadata → every checked admin route returned `noindex, nofollow` → AC-7.
- [x] Inspect browser network requests during the admin flow → no `/api/` requests from admin routes → prototype boundary from the spec invariants.

## Acceptance-criteria coverage

- AC-1 met. Shell layout and controls verified at `/en/admin`, including mobile drawer behavior and the language switch to `/bn/admin`.
- AC-2 met. Overview and all five Phase 3 areas are present in the shell and reachable from it.
- AC-3 met. All five area landings show a description, summary cards, and future action placeholders.
- AC-4 met. Overview has metric groups, four charts, four tables, and six navigable alerts.
- AC-5 met. All six platform personas are supported with visible navigation differences, restricted no access states, a customer gate, and support and finance separation.
- AC-6 met. The main flow from overview to area landing completes in the browser.
- AC-7 met. Page states, inline states, empty alerts, unknown area, and no access states are all observable.

Spec conformance: every acceptance criterion met; every specced surface built; missed surfaces none; not applied none; blocked none.

Prototype boundary: persona and role behavior stayed in browser display state. No real authorization, backend read, backend write, or `/api/` request was observed from admin routes.
