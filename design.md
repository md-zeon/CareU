# CareU design direction

**source**: extracted-from-code
**Date**: 2026-11-27

## Character

CareU is a Bangladesh first marketplace with a calm, practical product feel. The
seller workspace reads like a trusted operations console: generous white space,
clear borders, compact cards, restrained motion, and text that gets out of the
way. Inter and Hind Siliguri carry Latin and Bangla with equal care. Dark mode
is a first class state, not an afterthought.

The palette is token driven: neutral surfaces keep content and product imagery
clear, while a calm teal primary carries brand/CTA emphasis. The default can be
changed later by super admin through theme customization. Pending business
policies are called out in words rather than shown as approved numbers. A
visible prototype badge keeps review screens honest about being UI only.

## Build mandate

Build complete product surfaces, not bare widgets. Every seller screen carries
brand context, a clear page identity, real product copy, grouped sections, a
useful next action, and honest empty, loading, error, and success states. The
seller shell supplies the workspace header, persona and shop context, role aware
navigation, the first party note where it applies, and the prototype note. New
screens sit inside that shell and never invent a second navigation system.

## Composition and component rules

- Use `PageContainer` as the single main landmark and align all seller screens
  to it. Do not nest a second `main`.
- Use `SellerPageHeader` for page identity, and place related action links in
  its `actions` slot.
- Use `CardShell`, `CardHeader`, `CardContent`, `DetailShell`, `ListShell`,
  `ListItem`, and `Stack` from `components/storefront/primitives` for grouping.
  Do not reach for a new layout primitive unless none fits.
- Use shared `Badge`, `buttonVariants`, `FormField`, `InlineHint`, and the
  `SellerScenarioState` blocks for status, actions, validation, and state views.
- Navigation is real links with `aria-current="page"` on the active item.
  Actions are real buttons. Never style a container to fake either one.
- Role and persona differences are visible in labels and available links, and
  never presented as a server side access decision.
- Long form copy stays in a comfortable measure. Tables and staff lists become
  stacked cards on small screens.

## Responsive behavior

Start at the smallest width. Use Tailwind's token based spacing and breakpoint
classes, never raw pixel spacing. Keep touch targets at least 44 by 44 through
padding. Inputs and buttons inherit the light and dark theme tokens.

## Token source of truth

All colour, radius, shadow, typography, and spacing values are declared once in
`app/globals.css`; generated Base UI Vega components in `components/ui/` consume
that base and stay generated. `design.md` holds direction only. When a value is
missing, derive it from the nearest token in `app/globals.css` and consult
[spec 0020](docs/specs/0020-shared-design-system-tokens/index.md) and its
[token audit](docs/specs/0020-shared-design-system-tokens/token-audit.md). Do not
add a raw colour or size literal to a feature file.
