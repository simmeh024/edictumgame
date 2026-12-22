# Design records and the tier I blueprints

Operation Citadel Ares, part 1b (#796; ideas 108, 129, 438 and 495 in the private design document). Code:
`functions/ca-designs.js`.

A nation's design of a model is one small record, written by the server alone. It holds the design office, the tier,
the model, six section levels and a mark that rises with every upgrade. Every nation holds the tier I Bolt-action rifle
and Landship as blueprints from the start, so units can be slotted before the Design Bureau opens.

## The record

`caForces/{uid}/des/{model}`, in the nation's private forces (`docs/ca-forces.md`): read by that nation alone, written
by no client. It lives in the database of whoever calls, so a Forbidden Reach test nation's is in the Reach's own.

| Field | Holds |
|---|---|
| `ws` | the design office: a workshop of `functions/ca-models.json` (`arms`, `tanks`, `artillery`, …) |
| `br` | its branch, the office's (`infantry`, `tanks`, …): strength reads it |
| `tier` | the model's tier in the catalogue, 1 to 10: strength reads it |
| `m` | the model, by its catalogue id, which is also the document's id |
| `sec` | the six section levels, each 0 to 5: the five combat sections, then self-defence |
| `mark` | the model's mark: 1 + every level bought |
| `mk` | `{[mark]: {sb, sec, at?, p?, pay?, cv?}}`: each mark made, with the section levels it was made with and `sb`, their bonus to the base rating. A mark an upgrade made (#815) also keeps when, its price, the payment that paid it and the config's version |
| `nm` | the nation's own name for the model, given at its finale (#814, `docs/ca-phases.md`); a blueprint has none |
| `v`, `t`, `reg` | the writer's: the version, the server's time, the region |

For example, a Landship with its first combat section at level 2 and self-defence at level 1 (made-up bonuses):

```json
{ "ws": "tanks", "br": "tanks", "tier": 1, "m": "landship", "sec": [2, 0, 0, 0, 0, 1], "mark": 4,
  "mk": { "1": { "sb": 0, "sec": [0, 0, 0, 0, 0, 0] }, "2": { "sb": 0.01, "sec": [1, 0, 0, 0, 0, 0] },
          "3": { "sb": 0.02, "sec": [2, 0, 0, 0, 0, 0] }, "4": { "sb": 0.02, "sec": [2, 0, 0, 0, 0, 1] } },
  "v": 1, "t": 1797552000000, "reg": "forbidden" }
```

- **The sections** (ideas 67, 124 and 495). Every design has six: five combat sections, which raise the base rating,
  then self-defence, which cuts losses and shrinks weaknesses. Each is at level 0 as drawn, then 1 (grey) to 5 (gold).
  What each level costs and adds comes from the config (#815, `docs/ca-sections.md`).
- **The mark** (idea 129). `markOf(sec)` is 1 + every level bought: Mk 1 as drawn, one more with every upgrade, in
  whatever order, and Mk 31 with every section at gold.
- **Units keep the mark they were built at.** The ledger counts units by model and mark (`docs/ca-ledger.md`), and
  `mk` keeps every mark as it was made. A unit of Mk 2 counts with Mk 2's `sb` after the model reaches Mk 9; a refit
  (idea 483) brings it up to the current mark.
- **`sb`** is the sum of the mark's section bonuses, worked out by the server when the mark is made. Strength reads it
  as the battalion's sections (`docs/ca-strength.md`), and the battle formula holds it to `battle.sections.cap`. It is
  0 to 1 here; that bound only keeps nonsense out.
- **Nothing else.** `designCheck(rec)` names, one line each, anything wrong:
  - a field that is not one of these;
  - an office or model outside the catalogue, or a model of another office or tier;
  - a branch that is not its office's;
  - levels that are not six whole numbers from 0 to 5;
  - a mark that is not 1 + its levels, or that `mk` doesn't hold;
  - a mark in `mk` after the record's own, or whose levels don't make it, or that has a section higher than now
    (a section never goes down);
  - an `sb` outside 0 to 1, or something else in a mark than an upgrade keeps;
  - an `nm` that is not a name the finale would take (`phName` of `functions/ca-phase-core.js`: 2 to 40 letters, digits
    and spaces, as it gives it back).

  The writer refuses a record with any of them.

## The tier I blueprints

Every nation holds the tier I model of the Small Arms Design Office and of the Tank Design Office from the start: the
Bolt-action rifle (`boltRifle`, infantry) and the Landship (`landship`, tanks), as drawn, Mk 1 with every section at 0
(`BLUEPRINTS`). They are the models Muster Day musters (#807), so a nation's units can be slotted in divisions before
the Design Bureau opens, and the tutorial becomes the first upgrade (idea 438). The Field gun's comes with the
Artillery Design Office (#874).

**Read, not written.** A blueprint is the catalogue's, the same for every nation, so it isn't written for each one:

- a nation with no record of a blueprint's model reads it as the blueprint (`designsOf`, `designsLoad`, and strength's
  `forcesLoad`);
- its first upgrade writes the record from there (`designNext`, then `designWrite`).

So every nation has both at no write and no extra read:

- a fresh nation in the Forbidden Reach;
- a test nation founded again after the Reach's reset, or a nation gone and founded again (the referee's `forget`
  takes its records with its forces);
- every nation founded before `ca1` goes live.

Nothing is written at a founding, so the save and the referee are unchanged.

## The gate

Every write is refused (`ca_off`) outside the Forbidden Reach while `ca1` is off, before anything else is checked, so
no record is written in a real region before the part goes live. Reading needs no gate: until then nothing reads a
nation's designs in a real region. Nothing here is a callable op or a field of a nation's record, so the gate's
registries are unchanged. A malformed record is refused (`ca_design_bad`), and so is an upgrade of a section that is
gold already (`ca_section_top`).

## For a builder

- **The designs a nation has**, blueprints included: `await designsLoad(tx, db, uid)` in your transaction, before its
  writes (one query of the nation's designs), or `designsLoad(tx, db, uid, [models])` for some (one read each). With
  `tx` null it reads on its own. → `{model: record}`.
- **An upgrade** (the Design Bureau, #815), in one transaction with its ledger entry of kind `upgrade`:

  ```js
  const D = (await designsLoad(tx, db, uid, [m]))[m];                // the record, or the blueprint
  const rec = designNext(D, section, { sb, at, p, pay, cv });          // section 0-4 combat, 5 self-defence
  designWrite(tx, db, uid, { reg, parts, rec });                       // caForces/{uid}/des/{m}
  ```

  `sb` is the new mark's sections' bonus, which the caller works out from the config; the rest is the upgrade's history,
  each optional. `designNext` doesn't change the record it is given. The op is `caSection` (`docs/ca-sections.md`).
- **The mark units are built at now:** `markNow(designs, model)`, 0 when the nation doesn't hold the model. Whatever
  builds units uses it, so only units built after an upgrade carry the new mark.
- **The mark of any levels:** `markOf(sec)`. `MARK_MAX` is 31; strength reads every mark of a slot (`MAX_MARKS`).
- **A model built in five phases** (#814) is written by its finale (`functions/ca-phase.js`), at Mk 1 with every
  section at 0 and its name in `nm`; its upgrades keep the name. Reporting and renaming a name is #867's.
- **A new field** goes into `DESIGN_FIELDS` and `designCheck`.

## Reads and writes

| What | Reads | Writes |
|---|---|---|
| A nation's designs (`designsLoad`) | 1 query, or 1 per model asked for | 0 |
| The blueprints | 0 | 0 |
| An upgrade (`designNext` + `designWrite`) | the design's 1 | 1 |

## Tests

- `test/ca-designs.test.mjs` (in `test:fx`):
  - the record, and every way of getting it wrong;
  - the mark: Mk 1 as drawn, one up with every upgrade in any order, Mk 31 at gold, older marks kept as they were,
    every mark taken by strength and the ledger;
  - the blueprints: the two models Muster Day musters, as drawn, the same for every nation;
  - a fresh nation has both, and its rifles and Landships count in strength before the Design Bureau opens;
  - the gate, and nothing written at a founding.
- `test/ca-designs-rules.test.mjs` (in `test:rules`): the nation reads its designs and lists them, and nobody else does
  (not another nation, a moderator, an admin or a guest); no client writes one: not a forged blueprint at gold, not a
  higher mark, not a new mark, not a deletion, in a real region or the Forbidden Reach.
- `test/ca-designs-store.test.mjs` (in `test:admin`), on the emulators: a fresh nation in the Forbidden Reach's own
  database has both blueprints and its units count; its first upgrade is written there and read back; refused in a
  real region while `ca1` is off, written there once it is on; gone with the nation.
