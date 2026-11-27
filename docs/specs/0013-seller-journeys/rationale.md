# 0013. Seller journeys, reasoning

## Context

The current phase is a Facade prototype. The goal is a believable, clickable product that can be reviewed and approved before any real backend is wired. Spec 0004 accepted the shared mock data layer and design direction. Spec 0005 accepted the prototype persona switcher and sign in required gate. Root rules fix the commercial boundaries: one shop per account, shop scoped staff, CareU first party separation from seller commission and payout liability, and a set of business policies that are still pending and must never be invented.

The five seller journeys are independently implementable decisions. One flat spec would sprawl and force `/develop` to hold all five flows at once. Five separate architect runs would repeat the same foundation questions and delay the first build. An umbrella with five child specs keeps one shared contract while letting each journey be built and verified on its own in the recorded order.

A second force is reviewer continuity. A reviewer needs to move from seller application, through shop management and listings, to orders and earnings without losing context. That requires a shared shell, stable cross domain IDs, and browser state that survives navigation. It does not require a database, a real session, or any money movement.

The design deliberately avoids choosing pending policy values. Commission rates, return windows, refund limits, delivery cost responsibility, and payout thresholds have no approved values. Mock screens therefore use clearly unconfirmed labels. There is no compliance certification scope in this prototype, but the privacy rule still matters: browser stores hold only mock drafts and never real personal data or auth tokens.

## Options considered

### Option 1: One umbrella spec with five child specs, reusing the accepted foundations

Write one umbrella that fixes the shared shell, mock contract, store pattern, and cross child invariants. Write one child spec per scope feature so each can be built and verified alone. Reuse spec 0004 mock entities and spec 0005 personas.

**Pros**: one shared contract, each journey independently buildable, no repeated foundation interviews, stable review order.
**Cons**: shared files make parallel work risky, and the umbrella needs discipline to stay a thin contract rather than a fifth large design.

### Option 2: Five separate architect runs, one spec per journey

Design and write each journey spec independently before building any of them.

**Pros**: maximum focus per journey, no umbrella coordination.
**Cons**: five rounds of the same foundation questions, five separate spec confirmation passes, and a long delay before the first screen exists. Later journeys would still be guesses until earlier ones are reviewed.

### Option 3: One flat spec covering all five journeys

Write a single large spec with all five journey designs inline.

**Pros**: one document to read, no cross child references.
**Cons**: too large to scan, `/develop` would implement five flows in one pass, and a change to one journey would churn the whole document.

### Option 4: Skip architect and build straight from the scope rows

Treat the scope intents as enough detail and let `/develop` decide the shell, mock extensions, and stores as it goes.

**Pros**: fastest start, no design round at all.
**Cons**: five independent builds would invent five navigation and store patterns, and pending policy values would likely be hard coded as defaults. That creates rework at the exact point where a shared contract matters most.

## Rationale

Option 1 fits the forces in Context. The shared shell and mock contract answer the reviewer continuity need, while child specs answer the need to build and verify one journey at a time. It also costs the least in repeated design time because specs 0004 and 0005 already settled the design source, persona model, and state pattern.

Option 2 was rejected because it spends five interview rounds on the same foundation decisions before any screen is reviewable. Option 3 was rejected because the five flows are independent enough that one flat document would be unmaintainable. Option 4 was rejected because the missing decision is exactly the shared contract, and leaving it to five separate builds would produce drift and invented policy values.

The store choice follows the accepted pattern from the customer journeys in specs 0009, 0011, and 0012. Versioned stores with manual rehydration avoid server rendering mismatch, and persona reset prevents one mock reviewer seeing another reviewer state. The runner up was in memory only state, which is simpler but makes multi page review flows hard to inspect.

The design source choice was current UI direction rather than a design tool or new screenshots. Spec 0004 already recorded a practical direction adapted from the reference sites, and all twelve prior specs built on it. Pulling a new design now would make the seller area inconsistent with the customer flows it must connect to.
