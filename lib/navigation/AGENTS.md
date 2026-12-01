# Navigation area

This area covers shell navigation across the storefront, seller workspace and admin console. Code lives in `lib/navigation/` and `components/navigation/`. The admin editor route lives at `app/[locale]/(admin)/admin/content/navigation/`. See spec 0021 in `docs/specs/0021-global-navigation-shell-refinement/`.

## Rules

- `lib/navigation/registry.ts` is the only source of allowed shell destinations. Add a destination there. Never hardcode a shell link outside the registry.
- Destinations keep locale safe `href` values. Use `withLocale` from `lib/i18n/url.ts` when rendering a link.
- Public header and footer entries lock `enabled` and `href`. Admin presentation edits must never change those fields.
- `resolveNavigation` is the single merge point. It applies registry defaults, sanitized published overrides, persona scopes, surface filters and active state. Keep it pure and deterministic.
- Validate browser overrides with `lib/navigation/schemas.ts`. Full drafts are validated as a whole before publish. Stored payloads are sanitized entry by entry, and unknown versions or malformed roots fall back to empty overrides.
- `lib/navigation/bridge.ts` is the narrow published config bridge. Server render and the first client render use `EMPTY_PUBLISHED_NAVIGATION_CONFIG`. Hydrate from browser storage only after mount, and never read storage during render.
- Mount `NavigationConfigScope` once at the locale layout. Mount the navigation store provider only at the editor boundary. Do not move the store into the shared layout.
- Shells render through `ShellNavigation`. Its fallback and first client render use the same registry baseline, empty overrides and default persona.
- Gated shells must use the boundary local `usePrototypeMounted` snapshot from `lib/prototype/session.tsx`. A provider level mounted flag can become true before a nested streamed Suspense boundary hydrates, which causes a mismatch.
- Keep one `main` landmark and one skip link per shell. The storefront layout owns both for storefront and seller routes. The admin shell owns both for admin routes.
- Use the generated dialog in `components/ui/dialog.tsx` through `components/navigation/CommandPalette.tsx`. Do not hand edit generated components and do not add a palette dependency.
- Keep every user facing string in the `Navigation.*` next-intl namespaces in both `en` and `bn`.

## Tests

Focused tests live in `tests/navigation/`. Run `npm run test`, `npm run typecheck`, `npm run lint` and `npm run build` before calling navigation work done.

_Drafted by /sync from the introducing change, worth a quick human pass._
