# 0019. Platform content, theme, notifications, and analytics journey

**Date**: 2026-11-29
**Status**: In Progress
**Code**: `lib/mock/platform-admin/content/`, `lib/store/admin/content-*`, `lib/store/admin/prototype-theme.ts`, `components/admin/content/`, `components/prototype/PrototypeThemeScope.tsx`, `components/storefront/content/ContentPrototypePreview.tsx`, `app/[locale]/layout.tsx`, `app/[locale]/(admin)/admin/content/`, `tests/platform-admin-content-prototype.test.ts`, `tests/prototype-theme-scope.test.ts`

## Summary

This feature replaces the `/admin/content` placeholder with a clickable admin journey for site content, theme settings, notifications, and analytics. A reviewer can edit and publish pages, choose a curated palette or token values, apply a site wide theme preview, restore the CareU default theme, rehearse a notification send, and read separated seller and CareU reports. Everything runs on typed mock data in one versioned browser store, so the screens can be approved before real content storage, authorization, email delivery, or reporting is wired.

## Requirements

**User stories**:

- As a product reviewer, I want one admin hub for content, theme, notifications, and analytics so that I can approve the whole governance experience before backend wiring.
- As a catalogue reviewer, I want to prepare content drafts in both languages so that I can judge localization and publishing without touching a real site.
- As a super admin reviewer, I want to apply and restore a theme so that I can judge a site wide preview while the change stays clearly confined to the prototype.
- As a support reviewer, I want templates and notification history so that I can rehearse messaging without sending anything or storing personal data.
- As a finance or platform reviewer, I want seller and CareU reports with guarded fields so that internal cost and margin never appear in a seller view.

**Acceptance criteria** (the contract, each criterion is independently checkable):

- **AC-1**: A mock platform user can enter from the admin shell and see a hub at `/admin/content` with summary cards, links to the four work areas, recent activity, pending policy notes, and a visible prototype only label. Area visibility follows the persona scope map, and a guest or non platform persona sees the existing sign in required gate.
- **AC-2**: The journey has stable routes at `/admin/content/site`, `/admin/content/theme`, `/admin/content/notifications`, `/admin/content/notifications/[templateId]`, and `/admin/content/analytics`. An unknown template id, page key, or report view gives a typed not found state with no prefill.
- **AC-3**: The site content screen has a page picker, locale tabs for English and Bangla, an ordered block editor using the existing home section types, a rich text field for body copy, and a preview. Publishing requires both locales and a written reason, then overlays the existing home, help, or policy mock fixture under its stable slug so the reviewer can see the change on the public preview route. No backend write, migration, or sitemap change occurs.
- **AC-4**: A page key and locale pair has at most one draft. A draft carries a version and can be previewed before publish. Publishing copies draft blocks into the published view and appends one activity event. An action from an older version returns `stale` and leaves the current state unchanged.
- **AC-5**: The theme screen has curated palette cards, preset cards, whitelisted token fields that accept any valid CSS value, an advanced raw CSS panel marked as prototype only, a platform-wide preview applied through one narrow locale scope, apply, history, restore a previous version, and restore the CareU default theme. The whitelist covers brand/chrome tokens defined by this spec and aligned with spec 0020: surface, brand/emphasis, chrome/forms, sidebar, and radius tokens; semantic feedback and chart/font tokens stay outside the simple picker and are only possible through validated advanced raw CSS when explicitly whitelisted. Selecting a palette fills the draft token overrides but does not apply until the super admin applies. Only the super admin persona can apply, restore a version, or restore the CareU default. The applied setting and its versions persist across refresh for all personas, and every apply, restore, or restore default appends one activity event.
- **AC-6**: An invalid CSS value or unknown token name blocks apply with an inline error and keeps the previous applied theme. Restore a previous version and restore CareU default both copy the chosen token set forward as a new version with a new event; they never rewrite history. No raw CSS is injected outside the locale theme scope, and canonical light values are omitted there so `.dark` remains authoritative for uncustomized tokens.
- **AC-7**: Notification templates have `DRAFT` and `ACTIVE` status. Activation requires both locales and a reason. Editing an active template creates a new version, keeps old versions in history, and does not rewrite sent history. The template detail route shows versions, body, variables, and channel.
- **AC-8**: The send rehearsal accepts a template, a channel of email or in app, a fixed mock recipient label, and a reason. It validates template variables, stores no address or phone number, and can produce a `QUEUED`, `SENT`, or `FAILED` delivery. A failed delivery carries a reason and can be retried. Each attempt appends one activity event and never creates a duplicate success row.
- **AC-9**: Delivery history shows the template link, channel, fixed recipient label, status, fixed time label, and linked activity id. No action calls an email provider, SMS provider, server action, HTTP route, or database.
- **AC-10**: The seller analytics view shows sales trend, orders, top products, inventory health, cancellations, returns, commissions, and payout balances. It uses fixed period keys, integer BDT poisha snapshots, and pending policy markers with no invented rate, window, threshold, or date.
- **AC-11**: The CareU analytics view adds cost and margin reporting. It is visible only to finance and platform admin personas, and other in scope platform personas receive a no access state. Seller view contracts contain no cost or margin field, and no figure is masked only by styling.
- **AC-12**: Platform admin can edit and publish content, edit and send notices, and read both reports. Catalogue and pricing can save content drafts but cannot publish. Customer support can edit templates but cannot send. Super admin alone can apply, restore a version, or restore the CareU default theme. All platform personas can read seller analytics. Delivery, inventory, and other restricted personas get a no access state for areas outside their scope. These are prototype display gates only.
- **AC-13**: Every state changing action returns a typed ok or error envelope with codes `invalid`, `forbidden`, `not_found`, `conflict`, `stale`, and `storage_error`, plus field errors and message keys. Invalid input keeps entered values and shows inline errors with retry where applicable.
- **AC-14**: Prototype state lives in one versioned store keyed `careu.prototype.admin-content-v1`, with zod schemas, skip hydration, manual rehydration, normalized merge, typed selectors, corrupted state fallback to seeded fixtures, and persona reset. Persona reset clears content drafts, template edits, and local review overlays but keeps the applied theme and its versions.
- **AC-15**: Every surface can show `default`, `empty`, `loading`, `error`, `success`, `validation`, `stale`, `not_found`, and `no_access` through the shared scenario query, with unknown values falling back to `default`. All visible strings exist in English and Bangla, money stays integer BDT, dates use fixed fixture labels, and no real personal data is stored in the browser.
- **AC-16**: Every sensitive local action appends one activity event with actor persona, action code, entity type and id, reason code, written reason, fixed time label, and previous value summary. No action writes a real audit row or produces a real financial, stock, or communication effect.
- **AC-17**: A reviewer can complete the thread from the admin shell, publish a home page draft, apply a theme preset, send a template based notice, and see the activity and report counts reflected in analytics. The prototype switcher exposes shortcuts for platform admin, super admin, catalogue, support, finance, customer, and each scenario state without leaking one persona's drafts into another.
- **AC-18**: Admin routes carry `noindex` metadata and stay out of the sitemap. Public preview routes keep their existing localized metadata, canonical URLs, language alternates, and structured data. No rating or review data is fabricated.
- **AC-19**: Tiptap and chart code are imported only in the areas that use them. No global `ContentStoreProvider` is added; the platform-wide theme uses one narrow `useSyncExternalStore` scope that subscribes only to the theme override map. New local placeholder images are added without a remote host or `next.config.ts` image change. The change records the bundle cost justification for Tiptap and the sanitizer.
- **AC-20**: Focused Node tests cover store actions, validation, persona gates, theme sanitizing, stale and conflict replies, activity events, and scenario fallback. `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass before the feature is done.

## Decision

**Chosen option**: One Facade journey built on a typed mock contract, one versioned browser store, scoped CSS variable theme preview, Tiptap rich text with sanitized HTML output, and local reasoned actions under the existing admin shell.

This keeps the four work areas connected for review while deferring real content storage, real authorization, notification delivery, and reporting to backend wiring.

**Implementation skills**: `tiptap` (`ueberdosis/tiptap`, `.agents/skills/tiptap/`) · `tiptap-react` (`oakoss/agent-skills`, `.agents/skills/tiptap-react/`) · `recharts` (project skill, `.agents/skills/recharts/`) · `zustand-persist-state` (project skill, `.agents/skills/zustand-persist-state/`) · `nextjs-zustand` (project skill, `.agents/skills/nextjs-zustand/`) · `zod` (project skill, `.agents/skills/zod/`) · `react-hook-form` (project skill, `.agents/skills/react-hook-form/`)

## Feature design

**Data model sketch**:

All records below are prototype fields in typed mock contracts, not Prisma models. Money is a decimal string of integer poisha. Time is a fixed label from a fixture or local event helper. `LocalizedText` is `{ en, bn }`.

| Entity | Primary key | Required fields | Optional fields | Relationships and constraints |
|---|---|---|---|---|
| `ContentPage` | `pageKey` plus `locale` | `kind` of home, help, or policy; title; ordered home blocks or support sections; published label | none | One published view per page and locale. Stable slug preserved from home, help, and policy fixtures. |
| `ContentDraft` | `draftId` | `pageKey`, `locale`, title, ordered blocks or sections, status, version, updated label | preview label, published label | One draft per page and locale unique. Publish copies blocks into `ContentPage` and writes one event. |
| `ThemePalette` | `paletteId` | label, description, token values, sort order | preview swatches | Curated palette selector. Selecting a palette fills draft overrides; it does not apply by itself. Includes the canonical CareU default palette. |
| `ThemePreset` | `presetId` | label, token values, sort order | none | Preset cards for review. Preset id must exist on apply. |
| `ThemeSettingDraft` | `draftId` | `basePresetId`, `basePaletteId`, whitelisted token overrides, status, version, applied by persona, applied label | raw CSS from advanced panel | One current applied setting. Any valid CSS value is allowed for a whitelisted token. Unknown token names are rejected. Default restore uses the canonical spec 0020 token set. |
| `ThemeVersion` | `versionId` | preset id or palette id, overrides, raw CSS, applied by persona, applied label, version, source kind | none | Many versions under one applied setting. Restore version and restore default both copy forward as a new version. |
| `NotificationTemplate` | `templateId` | key, channel of email or in app, locale, subject, body with named variable tokens, status, version, updated label | none | One template has many deliveries and many versions. Activation needs both locales and a reason. |
| `NotificationDelivery` | `deliveryId` | `templateId`, channel, fixed recipient label, variable values, status, reason, time label, activity id | retry of delivery id | Many deliveries per template. No address or phone field exists. Failed delivery can be retried. |
| `AnalyticsReport` | `reportId` | view kind of seller or CareU, period key, metrics, series, source labels, allowed personas, pending markers | none | One report per view and period. Seller view has no cost or margin field. CareU view is gated by persona. |
| `ActivityEvent` | `eventId` | actor persona, action code, entity type, entity id, reason code, reason, time label, previous value summary | none | Many events per reviewed entity. Append only in the store. |

Embedded view models, not separate records: `ContentBlock`, `PolicySection` from the support fixture, `TokenOverride`, `AnalyticsMetric`, `PendingMarker`, `TypedResult`. Rich text body copy is stored as sanitized HTML produced by Tiptap and sanitized again before render.

**State transitions**:

- Content draft: `DRAFT` to `PREVIEWED` to `PUBLISHED`. A stale version returns `stale` and changes nothing.
- Theme setting: `DRAFT` to `APPLIED`. Every apply or restore adds a version and one event.
- Notification template: `DRAFT` to `ACTIVE`. Editing an active template adds a version and keeps history.
- Notification delivery: `QUEUED` to `SENT` or `FAILED`. A failed delivery can retry through `QUEUED`.
- Analytics report: no mutable lifecycle. Period keys are fixed fixture values.

**API surface**:

No HTTP endpoints are added. The interface is typed getters, local store actions, routes, and components.

| Surface | Kind | Key inputs | Key outputs | Persona requirement | Key errors |
|---|---|---|---|---|---|
| getContentHub, getPageList, getPageEditor | getter | page key, locale, scenario | typed hub, pages, drafts, preview blocks, pending notes | in scope platform persona | `not_found`, `no_access` |
| saveContentDraft, previewContentDraft, publishContentDraft | action | page key, locale, blocks, version, reason | draft view with status, one event on publish | catalogue drafts, platform admin publishes | `invalid`, `forbidden`, `conflict`, `stale`, `storage_error` |
| getThemeWorkspace, getThemeHistory | getter | scenario | palettes, presets, token fields, raw panel state, applied setting, versions, canonical default | in scope platform persona, apply/restore controls super admin only | `not_found`, `no_access` |
| applyTheme, restoreThemeVersion, restoreThemeDefault | action | preset/palette id, overrides, raw CSS, version, reason | applied setting, new version, one event | super admin only | `invalid`, `forbidden`, `stale`, `storage_error` |
| getNotificationWorkspace, getTemplateDetail, getDeliveryHistory | getter | template id, scenario | templates, versions, channels, history rows | support and platform admin | `not_found`, `no_access` |
| saveTemplate, activateTemplate, sendTestNotice | action | template id, locale fields, channel, variable values, reason | template status or delivery with status and event | support edits, platform admin sends | `invalid`, `forbidden`, `conflict`, `stale`, `storage_error` |
| getAnalyticsReport | getter | view kind, period key, scenario | charts, tables, metrics, pending markers | seller view for all platform personas, CareU view for finance and platform admin | `not_found`, `no_access` |
| resetForPersona | action | persona id | local drafts reset, applied theme kept | any | none |

**Value sourcing**:

| Action or view | Value produced or displayed | Source |
|---|---|---|
| All admin actions | actor persona | `usePrototypeSession` persona id mapped through `lib/prototype/config.ts` |
| All routes | locale and translated strings | active next-intl locale plus mirrored `Admin.content` messages in `en.json` and `bn.json` |
| All queues and workspaces | scenario and page state | shared scenario query parser, unknown value falls back to `default` |
| Content editor | page key, stable slug, home blocks, support sections | existing home and support mock fixtures keyed by stable slug |
| Content editor | body HTML | Tiptap JSON converted to HTML, sanitized on save and again before render |
| Publish | both locales complete and reason | zod validated editor input and locale tabs |
| Publish | published page state | copy of draft blocks into `ContentPage`, never a backend write |
| Theme screen | palette list, preset list, and token names | `ThemePalette` and `ThemePreset` fixtures, plus the expanded whitelisted token contract aligned with spec 0020 (`app/globals.css`) |
| Theme screen | canonical CareU default theme | spec 0020 token defaults in `app/globals.css` / token audit; exposed as a named default restore target |
| Theme screen | CSS value validity | CSS parse check in the shared theme helper, then scoped wrapper application |
| Apply, restore version, restore default | previous value summary and version | current applied setting and version list before the write; restore default uses canonical spec 0020 values |
| Notification send | recipient label and channel | fixed mock recipient constant and validated channel input |
| Notification send | rendered variables | named tokens from the template matched to validated action input |
| Notification history | status, reason, time label, activity id | local delivery record and local event helper, never the browser clock |
| Analytics | period key, series, source labels, money | fixed fixture period and integer BDT poisha snapshots |
| Analytics | pending markers | unconfirmed policy labels from root `AGENTS.md`, never a number or date |
| Analytics | CareU view access | persona scope map for finance and platform admin only |
| Every sensitive action | reason code and written reason | zod validated form input |
| Every error | code, field errors, message key | typed envelope from the store, mirrored in both message catalogs |

**Key invariants**:

- No Prisma query, HTTP endpoint, server action, real auth check, real email send, or real audit row is introduced.
- Mock persona gates rehearse policy and are never an access boundary.
- Only one draft exists per page key and locale, and only one applied theme exists at a time.
- Stale actions never overwrite newer state, and terminal outcomes never append duplicate events.
- Seller analytics contracts contain no cost or margin field. CareU internal figures are gated by contract and persona, not by styling.
- Sanitized HTML is the only rich text output, sanitized on save and on render. No personal data enters browser storage.
- Applied theme persists site wide in the prototype and is kept on persona switch. All other local drafts reset.
- Pending business values remain labels with no invented rate, window, threshold, charge, or date. Tax is not applied.
- Unknown scenario values fall back to `default`, and corrupted stored state falls back to seeded fixtures.

**Security model**:

This is a prototype gate, not real authorization. Server side enforcement returns in backend wiring feature 25 and governance wiring feature 28. Guests and non platform personas see the sign in required gate. In scope platform personas without permission see a no access state. Only super admin applies, restores versions, or restores the CareU default theme, only platform admin publishes content and sends notices, catalogue drafts content, support edits templates, finance and platform admin open CareU reports, and all platform personas open seller reports. Theme token names are validated against the whitelisted contract, CSS values are parsed before scoped preview, and no raw CSS is injected outside the scoped preview wrapper. Rich text HTML is sanitized twice to keep preview rendering safe, delivery records carry a fixed recipient label only, and activity events are local rehearsal data, never evidence.

**Configuration required**:

No new environment variable or credential is required. New packages are `@tiptap/react`, `@tiptap/starter-kit`, the placeholder and menu extensions used by the editor, and `isomorphic-dompurify`. The editor and charts are lazy loaded to control the client payload.

**Critical test scenarios**:

- Happy path: publish a bilingual home draft, select a palette, adjust a token, apply a theme, restore the CareU default, send a notice, and see the activity and report counts in analytics, verifies **AC-3**, **AC-4**, **AC-5**, **AC-8**, **AC-10**, **AC-17**.
- Validation and replay: publish with one locale blank, apply an invalid CSS value or unknown token, retry a failed send, replay a stale version, and restore default as a forward version, verifies **AC-4**, **AC-6**, **AC-8**, **AC-13**, **AC-14**.
- Persona separation: catalogue cannot publish, support cannot send, non super admin cannot apply, restore version, or restore default theme, restricted persona cannot open CareU report, guest gets sign in required, verifies **AC-5**, **AC-11**, **AC-12**.
- Store safety: corrupted stored state falls back to fixtures, persona switch clears drafts but keeps applied theme, and restore default keeps version history intact, verifies **AC-14**, **AC-17**.
- Boundary pass: every scenario renders in both locales, money is integer BDT, admin routes are noindex and out of the sitemap, public preview metadata is unchanged, and no backend call occurs, verifies **AC-15**, **AC-16**, **AC-18**, **AC-20**.

## Build plan

Build approach: **Facade**. Stand up the hub and believable mock surfaces first, then deepen the four work areas, then connect the main thread and finish the state and boundary pass. No database migration is part of this plan.

1. Add `lib/mock/platform-admin/content/` typed contracts, seeded fixtures, getters, scenario helpers, persona scope map, stable ids, and pending markers for content, theme, notifications, and analytics, including theme palettes, expanded whitelisted tokens, and canonical default theme, satisfies **AC-2**, **AC-3**, **AC-5**, **AC-10**, **AC-15**.
2. Add the versioned `lib/store/admin/content-*` store with zod schemas, typed envelopes, activity events, corrupted state fallback, persona reset that keeps the applied theme, sanitizing helpers, and focused Node tests, satisfies **AC-4**, **AC-5**, **AC-6**, **AC-12**, **AC-13**, **AC-14**, **AC-16**, **AC-20**.
3. Replace the `/admin/content` placeholder with a hub, wire navigation and role scoped landings, add noindex metadata, mirrored `Admin.content` messages, and switcher shortcuts, satisfies **AC-1**, **AC-2**, **AC-12**, **AC-15**, **AC-18**.
4. Build the site content editor with locale tabs, ordered home blocks, support sections, lazy Tiptap rich text, sanitized preview, and publish overlay onto storefront mock fixtures, satisfies **AC-3**, **AC-4**, **AC-13**, **AC-15**.
5. Build the theme workspace with curated palettes, presets, expanded whitelisted token fields, advanced raw CSS panel, scoped CSS variable preview on storefront and admin, apply, history, restore version, and restore CareU default, satisfies **AC-5**, **AC-6**, **AC-12**, **AC-13**.
6. Build the notification workspace with template list and detail, activation and versions, send rehearsal, delivery history, failure and retry, satisfies **AC-7**, **AC-8**, **AC-9**, **AC-12**, **AC-13**, **AC-16**.
7. Build the two analytics views with fixed period switch, lazy Recharts panels, tables, pending markers, and the seller and CareU field separation gate, satisfies **AC-10**, **AC-11**, **AC-12**, **AC-15**.
8. Complete the end to end thread, cover every scenario state, add the local placeholder images, run the bilingual and integer BDT boundary pass, and finish lint, typecheck, test, and build, satisfies **AC-15**, **AC-17**, **AC-18**, **AC-19**, **AC-20**.

## Consequences

**Positive**:

- Reviewers can approve one connected governance and reporting experience before any real content, authorization, or messaging system is built.
- Field names and view shapes align with existing mock contracts, so backend wiring does not reinterpret screenshot data.
- Content editing, theme control, messaging, and financial reporting keep their duty split visible in the UI.
- Pending policies stay visible without turning a prototype default into an unofficial business rule.

**Negative / tradeoffs**:

- Tiptap adds a real client bundle cost and a sanitizer surface. The engineer accepted this after a recommendation for plain structured fields. Lazy loading and sanitizing twice reduce the risk but do not remove it.
- Persisted site wide theme preview is the furthest of the proposed options from a safe prototype boundary. It is acceptable only because only super admin can change it and it never writes a production setting.
- Local activity events are rehearsal only and must never be treated as an audit trail.
- Four work areas in one journey make this a larger prototype than a single screen. Backend wiring may still split content, theme, notifications, and reporting into separate milestones.

**Dependency cost record**:

- Tiptap (`@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/pm`, `@tiptap/extension-placeholder`) is loaded only through the dynamically imported `RichTextEditor` on the site-content screen (`{ ssr: false }`). It is justified by AC-3: the reviewer needs a real rich text field and sanitized HTML preview, not a plain textarea. No editor provider is mounted globally.
- `isomorphic-dompurify` is justified because Tiptap output is persisted in the versioned browser store and rendered as HTML. It sanitizes on save and again on render; plain structured fields were rejected in spec review because they cannot exercise that behaviour.
- Recharts is loaded only in the dynamically imported analytics chart (`{ ssr: false }`). Seller and CareU reports use the same chart chunk but remain separated by persona gates and contracts.

**Neutral**:

- No Prisma migration, environment variable, or new HTTP endpoint is added.
- The `content` area slug moves from placeholder to an available admin hub.
- Two new project skills for Tiptap are installed and need a place in the project context.

## Follow-up

- [ ] Add conventions for `tiptap` and `tiptap-react` to the project context through `/sync`, at the level where admin content work will use them, so future agents load the right editor guidance.
- [x] Install the Tiptap and sanitizer packages named in Configuration required, and record the bundle and safety justification in the change description.
- [x] Keep the admin persona scope map, route metadata, and switcher shortcuts current as this journey is built.
- [ ] Replace prototype gates, sanitized HTML storage, local activity events, and notification rehearsal with real server authorization, managed content, an email provider, and append only audit records in backend wiring features 25 and 28.
- [ ] Confirm the pending policy values recorded in root `AGENTS.md` before any analytics figure is treated as an approved number.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).
