# Verify: Seller entry and onboarding journey · spec 0013a · updated 2026-11-27
_Steps derived from spec 0013a acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual

- [ ] As guest, open `/en/seller` → sign in required prototype gate appears and seller content is not shown. → AC-1
- [ ] As `seller-owner`, open `/en/seller/apply`, choose Individual, leave required fields empty, submit → field errors and invalid form hint are visible. → AC-2
- [ ] Complete an Individual application with a valid Bangladesh mobile number, email, and address, submit → success screen appears and the mock application becomes submitted with no backend write. → AC-2
- [ ] Switch applicant type to Business → business fields and the business provisional checklist appear; complete required business fields and submit → form validates and submits. → AC-2
- [ ] Open `/en/seller/status?status=draft` and `/en/seller/status?status=submitted` → draft and pending review states show clear labels and next steps. → AC-3
- [ ] Open `/en/seller/status?status=rejected` → recorded rejection reason is visible; use "Correct and resubmit" to return to an editable application draft. → AC-3
- [ ] Open `/en/seller/status?status=needs_changes` and `/en/seller/status?status=approved` → needs changes reason and approved next step to shop setup are visible. → AC-3
- [ ] Open `/en/seller/applications/app-2/documents` and `/en/seller/applications/app-1/documents` → private checklist placeholders render with controlled access wording and no upload control, file URL, or signed link. → AC-4
- [ ] As an approved seller persona, open `/en/seller/setup`, create a shop with name, slug, and seller type → shop summary appears; revisit setup or use shop exists scenario → one shop per account guard blocks a second shop. → AC-5
- [ ] As `careu-shop-staff`, open `/en/seller` and `/en/seller/setup` → CareU first party view is shown; no third party application path is offered and first party marking is not shown on third party seller setup. → AC-1, AC-5
- [ ] Use switcher shortcuts for seller entry, apply, status variants, documents, setup, and unknown scenario fallback; confirm default/empty/loading/error/success states, `bn` locale strings, and noindex seller routes. → AC-6

## Commands

- [ ] `npm run typecheck` → exits 0. → AC-2, AC-3, AC-5, AC-6
- [ ] `npm run lint` → exits 0. → AC-6
- [ ] `npm run test` → passes; T3-T7 remain skipped stubs as expected. → AC-6
- [ ] `npm run build` → exits 0 and seller routes are present. → AC-6

## Acceptance-criteria coverage

- AC-1: covered by guest gate, CareU view, and switcher shortcut checks.
- AC-2: covered by individual/business form validation, checklist preview, and simulated submit checks.
- AC-3: covered by draft/submitted/approved/rejected/needs changes status and resubmit checks.
- AC-4: covered by private document placeholder checks with no upload/URL/signed link.
- AC-5: covered by approved shop setup, one shop guard, and CareU first party marker checks.
- AC-6: covered by state/scenario/shortcut/bilingual/noindex checks and command checks.
