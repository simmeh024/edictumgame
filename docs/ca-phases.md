# The five design phases

Operation Citadel Ares, part 1c (#814; ideas 65, 117 and 221 in the private design document). A nation builds each
new model in five design phases. Each phase is paid in materials and sealed by the server with the server's time. The
finale names the model, and from then on the nation holds it.

Code:

- `functions/ca-phase-core.js`, the rules. It has no imports, so the game runs the very same code: it is copied into
  the Design Bureau's catalogue, `game/lazy/cabureaucore.js`, by `node tools/ca-bureau-lazy.mjs`.
- `functions/ca-phase.js`, the two ops and the resolver's handler.
- `functions/chat-filter.js`, the filter a model's name passes.
- `game/lazy/cabureau.js`, the page (`docs/ca-bureau.md`), and the payment's hooks in its stub,
  `game/parts/js/2026-12-20-ca-bureau.js`.

## The rules

- **The phases.** Each design office has its own five, one after the other (`functions/ca-models.json`):
  - tanks: Chassis, Tracks and wheels, Engine, Armoured hull, and Turret, cannon and crew, then the Rollout;
  - small arms: Barrel, Action, Stock, Sight and Magazine, then the Test firing.
- **The time.** A whole build takes 32 minutes at tier I, 3 hours at tier II and 6 hours at tier III, on the region's
  own clock: four times as fast in the Forbidden Reach. How the time is split between the five phases is in the config
  (`phase.minutes.t1`, `.t2`, `.t3`), set in the portal. A phase of 0 minutes is sealed at once.
- **The price.** A whole build costs `phase.units` units of the model, at the units' own price (`price.<office>.iron`,
  `.oil`, `.goods` and `.gold`, #786). Each phase costs a fifth of that, and each material is rounded up to a whole
  number. So gold bars come in from tier III, as they do for the units. A build of 0 units is free.
- **Side by side** (idea 117). Every model has a build of its own, and any number of builds run at the same time, in
  both offices and across tiers.
- **The finale** (idea 65): the Rollout for tanks, the Test firing for small arms. Once all five phases are sealed, the
  nation names the model. The design record is written at Mk 1 as drawn, with its name (`docs/ca-designs.md`, field
  `nm`), and the model is the nation's to build and to upgrade (#815, `docs/ca-sections.md`).
- **Not again.** A model the nation holds (its design record, or a tier I blueprint) is never built again.

## A build

`caForces/{uid}/dph/{model}`, in the nation's private forces (`docs/ca-forces.md`, kind `dph`): read by that nation
alone, written by the server alone.

```json
{ "ws": "tanks", "tier": 2, "m": "cavalryTank",
  "ph": [ { "at": 1797552000000, "end": 1797552540000, "p": { "iron": 72, "oil": 24, "goods": 20 },
            "pay": "cdA1b2C3d4E5", "cv": 4, "done": 1797552541000 } ],
  "fin": { "t": 1797562000000, "nm": "Badger" },
  "v": 1, "t": 1797562000000, "reg": "forbidden" }
```

| Field | Holds |
|---|---|
| `ws`, `tier`, `m` | the design office, the model's tier and the model |
| `ph` | one entry for each phase started, in order: when it started (`at`) and ends (`end`), the price it took (`p`), the payment that paid it (`pay`, none when free), the config's version (`cv`), and when the server sealed it (`done`) |
| `fin` | the finale: when it was held (`t`) and the name given (`nm`) |
| `v`, `t`, `reg` | the writer's: the version, the server's time, the region |

The build stays after the finale, as the history of what each phase cost and when it was sealed.

## The ops

Both go through `civic`, rate-limited to 10 a nation, one more every 5 seconds.

**`civic({op: 'caPhase', m, pay})`** starts the next phase of model `m`. In one transaction the server reads the
nation's saved record, its builds and the model's design. It refuses:

| Code | When |
|---|---|
| `ca_ph_bad` | not a model of an office the Bureau draws |
| `ca_ph_nation` | no nation, or not in this region |
| `ca_ph_held` | the nation holds the model already |
| `ca_ph_busy` | a phase of it is under way (with its `end`) |
| `ca_ph_done` | all five are done: the finale is next |
| `ca_ph_unset` | the config has no times or price for it yet |
| `ca_ph_unpaid` | the price is not set aside in the saved record under that id, or not all of it (with the `price`) |
| `ca_ph_spent` | that payment paid a phase already |

Then it writes the build with the new phase, its price, its payment and its end: its minutes of the region's own time
from now. A phase of 0 minutes is sealed at once in the army ledger. Any other gets a due event of kind `phaseUp` at its
end (`docs/ca-resolver.md`). → `{ok, m, n, phase, end, sealed, price, build}`.

**`civic({op: 'caPhaseFin', m, nm})`** holds the finale. Before anything is read, the name is tidied and checked
(`ca_ph_name`) and passed through the chat filter (`ca_ph_rude`). Then it refuses a model held (`ca_ph_held`), one named
already (`ca_ph_named`), one whose phases are not all done (`ca_ph_open`), and a name another model of the nation or of
the catalogue has (`ca_ph_taken`). Then it writes the design record, Mk 1 with the name, keeps the finale in the build,
and seals it in the ledger. → `{ok, m, nm, finale, design}`.

## The price, set aside first

As a base's price is (`docs/ca-bases.md`), a phase's price is taken from the stock into the saved record before the op:
`n.cde {id, r, t}`, under an id of its own (`cd` and 10 letters or digits). The page's commit hook moves it:

- `pk {id, r}` sets it aside: the materials out of the stock, gold bars out of `n.au`. One at a time, and never more
  than there is.
- `rel id` gives it back, as far as the storage allows.
- `drop id` lets it go: the server took it.

The server starts a phase only when the saved record holds a payment that covers the price, and no build took that id
before (`phPays`). Once started, the page lets it go. When the server refuses, the page gives it back, unless the
payment was spent (`ca_ph_spent`): then it lets it go. A payment left over (the page closed in between) is let go once
the builds show it spent, or used for the next phase if it covers it.

The bases keep theirs in `n.cbe`, so a base and a phase never take each other's payment. A section upgrade (#815,
`docs/ca-sections.md`) uses `n.cde` too, under ids of its own kind (`cu…`), and each op takes its own kind alone. Both
fields are Citadel Ares 1's (`functions/ca-gate.js` `FIELDS_OF`).

## Sealed by the server

A phase ends on the region's clock, and the region's resolver seals it: the `phaseUp` handler (`PHASE_UP_DUE`) writes
the phase's `done` with the run's time, the server's, and seals a ledger entry. Its load reads each nation's builds once
a run. The ledger head is shared by the whole run (`ledgerOfRun` in `functions/ca-ledger.js`), so two phases of one
nation sealed in the same run, or a phase and a base's upgrade, follow each other. An event whose phase is not the one
under way, or not due, is refused (`ca_ph_stale`) and logged.

The resolver's tick finds a phase within minutes. The page asks at once when the time is up (op `caResolve`), at most
once every 30 seconds for each model.

The ledger entries are of kind `phase` (`docs/ca-ledger.md`), a record: `{x: the model, v: the phase, 1 to 5}`, and
`v: 'finale'` for the finale.

## The name

`phName`: Unicode letters and digits, with spaces, hyphens, apostrophes and full stops between them, one at a time, 2 to
40 characters. Spaces are made single, ends are trimmed, and curly quotes are made one. The catalogue's names fit, so
the page fills the field with the catalogue's name. Names are compared as a player reads them, without case, accents
and marks (`phFold`).

The chat filter (`chatFilterWhy`, `functions/chat-filter.js`) refuses:

- swearing, slurs and hate, in English, French and Spanish, however they are spelt: capitals, accents, digits for
  letters, letters spaced or dotted apart, letters doubled, or a plural. Its lists are stored in ROT13, so the source
  does not spell them out.
- a web address or an invitation link;
- a hateful number (14 and 88 together).

Words that only contain one, as Scunthorpe or shiitake, pass. The region chats do not use the filter yet: so far it is
for model names alone. Reporting a name and renaming a model are #867's.

## The config

| Key | What | Default |
|---|---|---|
| `phase.minutes.t1`, `.t2`, `.t3` | each of the five phases of a tier's model, in minutes of the region's clock | none: set in the portal |
| `phase.units` | a whole build's price, as that many units of the model, tier I, II, III and on | none: set in the portal |

Until they are set, the op refuses (`ca_cfg_unset`) and the page says the phases are not ready yet. The portal refuses
a set of minutes whose whole build is over 24 hours (`phProblems`, one of `SET_CHECKS`, `docs/ca-config.md`).

## Dark

Both ops are Citadel Ares 1's (`CA_OPS`), so the callable refuses them (`ca_off`) outside the Forbidden Reach while the
switch is off; `forcesSet`, `ledgerSeal`, `dueAdd` and `designWrite` refuse again. The page that offers them opens only
where `ca1` is on (`docs/ca-bureau.md`), and `n.cde` is a field of `ca1` (the save refuses it in a real region while it
is off). Real regions are unchanged: the suite ca-dark checks this.

## Not yet

- **Which tiers may be built** is #816's: one fully upgraded model of the tier below, the research eras, half price for
  tier II. Until it comes, `phTierWhy` refuses nothing, so any model of tiers II and III can be built, in the Forbidden
  Reach alone while `ca1` is off.
- **Reporting and renaming a name** is #867's.
- French and Spanish text come with #823.

## Reads and writes

| What | Reads | Writes |
|---|---|---|
| A phase started | the nation, its builds (1 query), the model's design | the build, and the due event or the ledger head and page |
| A phase sealed (resolver) | the nation's builds and ledger head, once a run | the build, the ledger head and page |
| The finale | the nation, the build, the nation's designs (1 query), the ledger head | the design, the build, the ledger head and page |
| The page | its builds, while it is open (listener `ca.design-builds`, at most 300) | the saved record's payment |

## Tests

- `test/ca-phases.test.mjs` (in `npm run test:fx`):
  - the rules: the times, the price, the order of the phases, a free phase of 0 minutes, a payment that pays once, the
    requests, the portal's check;
  - the name and the chat filter, with the words it must pass;
  - the ops on a fake Firestore: two models side by side, every refusal, the resolver sealing both in one run with the
    server's time, the finale, and the gate in a real region;
  - the page: its copy of the rules current, the price, time and button, a phase under way, the finale's form, the
    payment set aside and let go or given back, the stub's hooks; the config's entries; the docs.
- `test/ca-phases-e2e.mjs` (`npm run test:ca-phases`), in the Forbidden Reach at 4×: an admin sets the numbers in the
  portal, two tanks built side by side and sealed by the resolver, the Rollout's name through the filter, the phone's
  width.
- `test/ca-bureau.test.mjs` and `test/ca-bureau-e2e.mjs`: the page's other texts, and both listeners.
