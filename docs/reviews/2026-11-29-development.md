# Review, uncommitted, 2026-11-29

**Reviewed by**: AI reviewer (model confidential) (author on unknown)
**Scope**: 96 files, uncommitted (87 modified + 9 new; spec 0020 shared design system and tokens refinement)
**Verdict**: Approve with nits

## Summary

The change implements spec 0020: `app/globals.css` is the single token source with light `:root` / dark `.dark` declarations and `var(--token, <fallback>)` on every `@theme inline` alias; new semantic `--success`/`--warning`/`--info` pairs, `--text-micro`/`--text-nano`, `--tracking-label`/`--tracking-display`, `--shadow-overlay`, `--radius*`, `--font-*`; the eight spec-0019 theme names are kept and re-verified; form/feedback implementations moved into `components/storefront/primitives` (`FormField`, `InlineHint`, `LoadingState`, `EmptyState`, `ErrorState`, `SuccessState`) with old `components/storefront/states/*` kept as one-line aliases; a local `no-raw-design-values` ESLint rule with a 14-entry frozen legacy baseline + structural exceptions is wired in; ~80 storefront/seller/admin/support/prototype files swapped raw literals and hand-picked palette classes for token utilities. No backend, `components/ui`, i18n-message, persona-gate, sanitizer, or `use client` changes. `npm run lint`, `npm run typecheck`, `npm run test` (276 tests, 267 pass, 0 fail, 9 skipped T3–T7), and `npm run build` (356 pages) all pass; no code changed by review.

Engineering quality is high; findings are spec-conformance and robustness nits, no blockers. The `no-raw-design-values` rule is the load-bearing piece and is well tested, but its matcher is narrower than the spec's "matches arbitrary bracket utilities that encode color, type size, spacing, radius or shadow, and hand picked palette classes."

## Minor

### 🟡 `FormField` wires `data-describedby`, not `aria-describedby`; doesn't inject it into the input, `components/storefront/primitives/FormFeedback.tsx:21`
**Problem**: `describedBy` is built from `${htmlFor}-help`/`-error`/`-success`, the hint `<p>`s get matching `id`s, but it's emitted as `data-describedby` on a wrapping `<div>`. `aria-describedby` is never set, and `FormField` renders `{children}` without cloning the child `<Input>` to add `aria-describedby`. Only `<label htmlFor>`, `role="alert"`, and `id` are wired. Callers that want describedby wiring must add `aria-describedby` manually (`components/support/ContactView.tsx`, `components/storefront/checkout/AddressSection.tsx`, `components/seller/SellerProfileView.tsx`, …). `tests/shared-primitives.test.ts` ("associate labels and announce errors") enshrines `data-describedby`.
**Why it matters**: `data-describedby` is ignored by assistive tech; help/error text isn't reliably announced/associated. Not a regression (pattern moved verbatim from `components/storefront/states/FormFeedback.tsx`), but this change promotes `FormField` to the shared accessible primitive while citing WCAG 2.2 AA. Full conformance is scope row 55; this is a cheap correctness fix.
**Suggested fix**: emit `aria-describedby={describedBy || undefined}` (and keep `role="alert"` on error); ideally `cloneElement`/wrap so `aria-describedby` lands on the generated `components/ui/input`. Update the test snippet. 

### 🟡 Spec 0020 contradicts itself on `legacyBaseline` location, `docs/specs/0020-shared-design-system-tokens/index.md`
**Problem**: `index.md` says "named legacy baseline in `eslint.config.mjs`" (Enforcement) and lists `legacyBaseline` in `eslint.config.mjs` (Value sourcing), but the implementation exports `legacyBaseline` from `eslint/no-raw-design-values.mjs:51` (imported by `eslint.config.mjs`); `verify.md` says `eslint/no-raw-design-values.mjs` keeps 14 entries; `tests/no-raw-design-values.test.ts` reads it from `eslint/no-raw-design-values.mjs`. Functionally fine; only normative wording disagrees.
**Why it matters**: reviewers/tooling reading AC-5 can't tell which file owns the baseline.
**Suggested fix**: pick one. Either re-export/move `legacyBaseline` into `eslint.config.mjs`, or correct `index.md` wording to `eslint/no-raw-design-values.mjs`.

### 🟡 `FormField`/`InlineHint` are not "wrappers over the generated input and label pieces", `components/storefront/primitives/FormFeedback.tsx`
**Problem**: Spec AC-4 says `FormField`/`InlineHint` are "wrappers over the generated input and label pieces". `FormField` renders a native `<label htmlFor>` and slots a caller-supplied child `<Input/>`; there is no `components/ui/label` generated piece (`components/ui/` has accordion/badge/button/drawer/input/separator/skeleton). `components/ui` may not be hand-edited. Original `components/storefront/states/FormFeedback.tsx` also used native `<label>`.
**Why it matters**: contract vs implementation mismatch; the "token backed, generated pieces wrapped" story is only half true (input is slotted, not wrapped; label isn't generated).
**Suggested fix**: add a generated `components/ui/label` and wrap `@base-ui/react/label`, or relax spec wording to "native `<label htmlFor>` + slotted generated `<Input/>`."

### 🟡 `no-raw-design-values` matcher misses several raw-value forms despite the broad spec claim, `eslint/no-raw-design-values.mjs:27`
**Problem**: `arbitraryPattern` + `palettePattern` don't catch: `leading-[…]` (line-height), `drop-shadow-[…]`, `border-t-*`/`border-b-*`/`border-l-*`/`border-r-*`/`border-x-*`/`border-y-*`/`border-s-*`/`border-e-*` color + width (`border-t-emerald-500`, `border-l-[#fff]`, `border-l-[2px]`), `ring-offset-[…]`/`ring-offset-<palette>`, `accent-[…]`, `caret-[…]`, `scroll-m*-[…]`, `scroll-p*-[…]`, `translate-*-[…]`, `grid-cols-[…]`, `border-[…]` width, `outline-[…]`. `SPACING_UTILITIES` omits `leading`/`scroll-*`/`translate-*`. Inline `style={{…}}` raw literals aren't scanned. Hand-picked palette regex only `border-<palette>`, not `border-<side>-<palette>`. No current tree violations; enforcement is weaker than stated.
**Why it matters**: AC-5 "no raw … literal in feature files" + "matches arbitrary bracket utilities … and hand picked palette classes" isn't fully enforced; drift can re-enter through these forms.
**Suggested fix**: broaden `SPACING_UTILITIES`/family detection (`leading`, `drop-shadow`, `border-<side>`, `ring-offset`, `accent`, `caret`, `scroll-*`, `translate-*`), extend `palettePattern`, scan `style` object values, add fixtures. (Note: `components/support/**`, `components/prototype/**` aren't in the rule's scan set — spec lists only storefront/seller/admin + locale; support is being migrated but not lint-enforced.)

### 🟡 `verify.md` raw-value record contradicts itself, `docs/specs/0020-shared-design-system-tokens/verify.md`
**Problem**: line 43 says raw-value-debt scan → "Files with remaining raw values: 0", but line 48 says frozen baseline still has 14 entries and line 65 AC-5 says baseline keeps 14 entries; checklist 14 says baseline empty at end *or* recorded surface+expiry. Measured independently: 14 baseline files each still contain raw values (allowed). The "0" works only because `findRawDesignValues` returns `[]` for baseline keys (`no-raw-design-values.mjs:129`). 9 of the 14 baseline files are *modified* in this change but remain listed.
**Why it matters**: misleading verification evidence; AC-5/“baseline cleared” status unclear.
**Suggested fix**: clarify "0 raw-value files *outside* the 14-entry frozen baseline," and note baseline counts unchanged.

### 🟡 `token-audit.md` has small transcription inaccuracies vs actual `app/globals.css`, `docs/specs/0020-shared-design-system-tokens/token-audit.md`
**Problem**: e.g. `--sidebar` fallback listed `oklch(0.985 0 0)` (actual `--color-sidebar` fallback `oklch(0.985 0 0)`, but governing `index.md` inventory says `oklch(1 0 0)` for surfaces); `--font-sans` fallback listed `ui-sans-serif, ui-sans-serif, system-ui, sans-serif` (actual `var(--font-inter,ui-sans-serif),var(--font-hind-siliguri,ui-sans-serif),ui-sans-serif,system-ui,sans-serif`); `--font-mono` listed fallback `ui-monospace, SFMono-Regular, monospace` (actual has `var(--font-geist-mono,ui-monospace),ui-monospace,…`); `--font-mono`/`--font-heading` say "theme invariant via `--font-geist-mono`" but `--font-geist-mono` is never declared anywhere. `--muted-foreground` fallback `oklch(0.985 0 0)` vs light value `oklch(0.556 0 0)`.
**Why it matters**: AC-2/AC-6 rely on token-audit as the accurate completeness record.
**Suggested fix**: re-copy values from `globals.css`; reconcile `--sidebar` fallback with `index.md`; mark `--font-geist-mono` as intentionally unset (fallback used). CSS itself is correct; these are doc-only.

## Nits

- ⚪ `components/storefront/primitives/Feedback.tsx:27`, `LoadingState` skeleton `style={{ width: `${100 - i * 12}%` }}` can produce negative width for `rows >= 10`; cap `rows` or clamp `Math.max(4, 100 - i * 12)`. Pre-existing pattern.
- ⚪ `app/[locale]/(storefront)/campaign/[slug]/page.tsx:2`, `app/[locale]/(storefront)/campaign/[slug]/page.tsx:4`, two separate `import … from "@/components/storefront/primitives"`; merge.
- ⚪ `components/storefront/primitives/FormFeedback.tsx`, `describedBy` `filter(Boolean).join(" ")` typed `(string|null)[]`; harmless, could type narrower.
- ⚪ `docs/specs/0020-shared-design-system-tokens/index.md`, no `## Build plan` (noted in verify.md); add when spec next edited. `Status` remains "In Progress" while verify records all ACs met.

## Strengths

- `app/globals.css` additive-only, complete token inventory, `var(--token, <fallback>)` convention on every `@theme inline` alias, `.dark` re-declares new tokens + `--radius`, eight spec-0019 names preserved in both themes, `.announcement-*` migrated to `--shadow-overlay`.
- `no-raw-design-values` rule: feature-only scan with escaped `app/[[]locale[]]` glob, skips `components/ui` + `primitives`, `@/…` + Windows filename normalization, frozen 14-entry baseline (each `Surface:`/`expiry:`), structural exceptions (min-w, calc, `w/h` `min(`, `min-h vh`, `ContentThemeView` `var(--…)` only), actionable `hintFor`, `Literal` + `TemplateLiteral` scanning; 18 fixtures through `Linter` API; asserts baseline size 14, 7 surfaces, only account/seller/admin, no baseline on home/cart/checkout/product. Verified independently no baseline file *added* raw values.
- Form/feedback primitives: server-rendered (no `"use client"`), no raw values, token-backed states, `aria-live`/`role="alert"`/`aria-busy`, `<label htmlFor>`, `min-w-0`, `shrink-0`, `flex-wrap`, `break`-safe; old `components/storefront/states/*` kept as one-line aliases; barrel meets AC-4 minimum; no `components/ui` edits.
- No regression in touched feature files: changes are className token swaps + import re-sourcing to `@/components/storefront/primitives`; no logic, no `use client`, no i18n-message, no backend, no `package.json`, no `lib/mock/platform-admin/content/types.ts`, no `content-sanitize`, no persona/sign-in/theme-gate change; scoped theme preview still `style={style}` only, no `dangerouslySetInnerHTML`, no `document.documentElement.style`.
- `design.md` token section now points at `app/globals.css` + spec 0020; `docs/scope` row 33 records milestones; `tests/platform-admin-content-prototype.test.ts` +8-name + scoped-preview tests.
- Clean `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`.

## Test coverage

Runner `node:test`, TEST_SIGNAL=configured. New logic is covered: `tests/no-raw-design-values.test.ts` (rule fixtures, baseline, structural exceptions, theme-preview, registration, frozen-set invariants), `tests/shared-primitives.test.ts` (barrel contract, aliases, server-rendered, no raw values in primitives, no second token source, form/feedback shapes, Surface utilities), `tests/platform-admin-content-prototype.test.ts` adds eight-theme + scoped-preview assertions. Remaining `no-raw-design-values` gaps (see Minor on matcher) are untested because untested. Visual phone-width Bangla + dark-mode walkthrough is correctly deferred to `/check verify` (verify.md checklist 7 / scope row 55). T3–T7 acceptance gates remain skipped stubs (unrelated to this frontend change).
