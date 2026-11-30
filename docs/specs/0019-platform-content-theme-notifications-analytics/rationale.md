# 0019. Platform content, theme, notifications, and analytics journey: rationale

## Context

`/admin/content` is a placeholder in the existing admin shell. Scope row 23 asks for one place to review four related but distinct work areas: site content, theme, notifications, and analytics. The review must prove the whole journey before backend wiring, with typed mock data only. No real authentication decision, database write, migration, email or SMS send, server action, HTTP route, audit row, or new environment variable is in scope.

The four areas carry different risk. Content needs bilingual drafts, preview, and publish with a reason. Theme needs a site wide preview that survives refresh, with safe CSS handling and restore. Notifications need template versions and a send rehearsal that stores no personal data. Analytics must keep seller reporting separate from CareU cost and margin reporting, and must show pending policies as markers rather than invented rates, windows, thresholds, or dates. All strings must exist in English and Bangla, money stays integer BDT, dates are fixed fixture labels, and admin routes stay out of search indexing.

The existing codebase already has admin scenario and persona conventions, home and support mock fixtures with stable slugs, a prototype switcher, and a token set in `app/globals.css`. Those patterns should be reused instead of inventing parallel shapes. Tiptap skills were installed for rich text and Recharts, Zustand, and zod skills are available for the editor, persisted store, and validation. The consequence of not deciding is that each area would invent its own state, gates, and value sourcing, making the journey impossible to review as one thread and likely turning prototype defaults into unofficial business rules.

## Options considered

### Option 1: Static screenshots or a read only mock

Show the four areas as fixed screens with no editable state.

**Pros**: Cheapest and smallest client payload; no editor, store, or CSS safety surface.

**Cons**: Cannot review publish, apply, send, retry, persona gates, stale writes, or the end to end thread; gives no confidence in state behaviour.

### Option 2: Four independent screens with local state each

Give each work area its own ad hoc client state and direct fixture reads.

**Pros**: Simple per screen ownership; no shared store design needed.

**Cons**: No single activity history, no shared scenario fallback, inconsistent persona gates, and no way to reflect actions in analytics; theme persistence and draft reset would be easy to get wrong.

### Option 3: One Facade journey with one typed store and scoped CSS preview

Build one hub and four work areas on a typed mock contract, one versioned browser store, lazy loaded Tiptap and charts, sanitized rich text, fixed recipient labels, and prototype persona gates.

**Pros**: One coherent thread to approve; consistent envelopes, activity events, scenario handling, and persona scope; fixtures and stable slugs align with later backend wiring; pending policies remain labels.

**Cons**: Tiptap and the sanitizer add client bundle and safety cost; persisted site wide theme preview pushes the prototype boundary; four areas make the build larger than a single screen.

### Option 4: Build the real backend now

Implement managed content storage, real server authorization, a live email provider, and real append only audit records before review.

**Pros**: No prototype to replace; real permissions and delivery from the start.

**Cons**: Violates the prototype-only constraint, needs migrations, credentials, and confirmed policies that are still pending, and delays design feedback on the journey.

## Rationale

Option 3 follows the Tracer Bullet and Facade approach already recorded for this project: approve one thin, reviewable thread through every layer before thickening it. The shared typed store is what makes the thread provable. It gives every state change one result envelope, one activity event, one scenario fallback path, and one persona reset rule, which is exactly what the four areas need to agree on. Independent screens would save work now but would only surface these conflicts during backend wiring, when the fixtures would no longer be cheap to change.

The user's confirmed choices settle the main tradeoffs. A persisted site wide theme preview is accepted because only the super admin persona can change it and it never writes a production setting. Any valid CSS value on known tokens with an advanced raw CSS panel is accepted because reviewers need to judge real styling, with an unknown token check and scoped wrapper containing the risk. Tiptap with sanitized HTML is accepted because body copy needs real rich text, with lazy loading and sanitizing on save and on render to control the cost. Fixed recipient labels, no personal data in browser storage, integer BDT, mirrored bilingual strings, and pending markers keep the prototype honest. Option 1 cannot exercise any of these behaviours; Option 4 would require the very policies and infrastructure this review is meant to defer.

The theme contract was refined after the calm teal default was established. Restore CareU default theme is a separate super admin action from restore version; both copy forward as a new version with a reason and activity event, and neither rewrites history. A curated palette selector fills draft token overrides without auto applying, so reviewers can compare palettes before committing. The theme whitelist expands beyond the original eight names to the brand/chrome token set aligned with spec 0020 (surface, brand/emphasis, chrome/forms, sidebar, radius), while semantic feedback, chart, and font tokens stay outside simple pickers to avoid unsafe or noisy overrides; advanced raw CSS remains available only for validated whitelisted tokens. This keeps the default theme canonical in spec 0020 and makes the admin workspace able to rehearse full theme customization safely.

The original scoped preview lived inside the storefront-only `ContentPrototypePreview`, so admin, auth, seller and support routes could not see applied themes. The refined approach mounts one theme-only `PrototypeThemeScope` at the shared `[locale]` layout with `display: contents` and `useSyncExternalStore` over the normalized override map. The full `ContentStoreProvider`, persona state and content overlays remain storefront-specific, so platform-wide theming does not turn the whole content store into a global client provider. Canonical light overrides are omitted from the scope style; this preserves the `.dark` CSS contract for uncustomized tokens. The accepted tradeoff is a brief first-paint canonical flash before a persisted non-default theme is applied after hydration; adding a pre-hydration script would create a second token source and was rejected for this prototype delta.
