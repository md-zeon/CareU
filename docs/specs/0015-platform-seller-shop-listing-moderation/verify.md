# Verify: Platform seller, shop, and listing moderation journey · spec 0015 · updated 2026-11-28
_Steps derived from spec 0015 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual
- [ ] Sign in as Platform admin, open /en/admin/sellers, then open each flow card and a detail from each queue → hub shows all four flows and every queue and detail route resolves → AC-1
- [ ] Open /en/admin/sellers/applications with scenario loading, empty, error, then success → each shared state renders with the queue shell usable → AC-2
- [ ] Open /en/admin/sellers/applications/app-1 → subject summary, three document placeholders with controlled access wording, media line, and history timeline render with no file URL → AC-3
- [ ] Choose Reject on a pending application → reason field appears; save with no reason → field error; choose Incomplete documents, add a note, save → decision saves → AC-4
- [ ] Choose Approve on another pending application → no reason field is shown and save works with an optional note → AC-4
- [ ] After a decision → status changes, Decision complete appears, one history event shows persona, reason, note and time, the form is gone, and the queue count changes → AC-5
- [ ] Click Resubmit application on a rejected record → status returns to Pending, resubmissions becomes 1, earlier history stays, form returns → AC-6
- [ ] Open a paused shop detail → Reactivate is offered; reactivate → status Active and listing visibility reads Listings visible with no seller fixture change → AC-7
- [ ] On a pending listing choose Request changes with a reason; on another choose Approve → each adds one history event and updates status → AC-8
- [ ] On a trust detail as Platform admin → Grant trust, then Revoke trust with a reason; Flag listing and Remove listing also require a reason; each adds one trust action record and one history event → AC-9
- [ ] Switch mock personas → catalogue sees listing review only and gets Restricted area on a shop detail, support sees trust details as Read only with no decision form, finance gets Restricted area, guest gets Sign in required → AC-10
- [ ] Decide on an application, open its queue, then refresh the detail → status, history and counts persist; switch persona → fixtures reset → AC-11
- [ ] Open an unknown id → Record not found; unknown scenario → default queue; save without a reason → field error; open a terminal record → no form and no duplicate event; corrupt the store key → fixtures reload → AC-12
- [ ] Walk from /en/admin home to hub to applications queue to a detail to a decision to success and history, then back to the queue → updated status is visible → AC-14
- [ ] Open /bn/admin/sellers/applications → queue, tabs, filters and dates render in Bengali with no hardcoded English → AC-13
- [ ] Inspect page source on each new route → unique title and description plus robots noindex, nofollow; /sitemap.xml has no /admin/sellers URLs → AC-13

## Value sourcing
- [ ] Compare queue rows with fixture fields in lib/mock/platform-admin/moderation → subject label, status, submitted label and flag count match the fixture → AC-2, AC-3
- [ ] Decide one record and reopen its queue → tab counts come from current records, not stored values → AC-2, AC-5
- [ ] Open listings with page=0 and page=2 → invalid page falls back to 1, page size stays 10, total pages matches fixture count → AC-2
- [ ] Open an application and a listing detail → document and media labels match fixture refs with controlled access wording and no real URL → AC-3
- [ ] Read a new history event → reason label, note, reviewer persona and time label come from the form, active persona and Intl formatting → AC-5
- [ ] Switch persona before deciding → recorded actor is the active mock persona, not a client supplied value → AC-4, AC-11
- [ ] Submit an empty reason in en and in bn → localized field errors come from the shared zod message keys → AC-4, AC-13
- [ ] After a terminal decision → status, success view, removed form and derived counts all reflect the stored record → AC-5
- [ ] Pause, suspend, then reactivate a shop → listing visibility label follows the shop status mapping in fixture data → AC-7
- [ ] Compare persona scopes in lib/mock/platform-admin/moderation/scope.ts with visible flows and actions in the browser → each role matches its declared scope → AC-10
- [ ] Check en and bn route metadata and the sitemap → locale aware title and description, noindex robots, no admin URLs in the sitemap → AC-13
- [ ] Inspect any money shown on moderation surfaces → integer BDT from existing fixtures, no invented amount or pending policy value → AC-13

## Commands
- [ ] `npm run lint` → no errors → AC-13
- [ ] `npm run typecheck` → no errors → AC-13
- [ ] `npm run test` → moderation suite passes and the nine T3 to T7 stubs remain skipped → AC-2, AC-12
- [ ] `npm run build` → passes and emits the /admin/sellers routes → AC-1, AC-13

## Acceptance-criteria coverage
- AC-1 covered by steps 1 and 32 · AC-2 by 2, 17, 18, 19, 31 · AC-3 by 3, 17, 20 · AC-4 by 4, 5, 22, 23 · AC-5 by 6, 18, 21, 24 · AC-6 by 7 · AC-7 by 8, 25 · AC-8 by 9 · AC-9 by 10 · AC-10 by 11, 26 · AC-11 by 12, 22 · AC-12 by 13, 31 · AC-13 by 15, 16, 23, 27, 28, 29, 30, 32 · AC-14 by 14
