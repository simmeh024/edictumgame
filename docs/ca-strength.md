# Strength from the ledger

Operation Citadel Ares, part 1a (#791; ideas 431, 107 and 87 in the private design document). Code:
`functions/ca-strength.js`, and the formula itself in `functions/ca-strength-core.js`, with no import and no Firebase. The Armed Forces
page ([docs/ca-army.md](ca-army.md), #806) runs the same file: `game/lazy/castrcore.js` is written from it by
`node tools/ca-strength-lazy.mjs` (never edit it by hand: `test/ca-army.test.mjs` fails when it is not current).

The referee works out each division's strength from what the server alone writes, and nothing else. A number typed
into a nation's record changes no strength. Losses are sealed at once, also for a defender who is offline. Morale is
worked out on the server and stays within its bounds.

## What strength is read from

| Source | Document | What it gives |
|---|---|---|
| the army ledger (#789) | `caLedger/{uid}` | how many units of each model and mark the nation has |
| the designs (#796, `docs/ca-designs.md`) | `caForces/{uid}/des/{model}` | each model's branch and tier, and each mark's sections; the tier I blueprints where there is no record |
| the army record (#800, [docs/ca-divisions.md](ca-divisions.md)) | `caForces/{uid}` | which division holds which units (`div.{id}.s`: `{m, x, pk, u, wc}`), their experience, each base's morale |

All three are written by the server alone (`docs/ca-ledger.md`, `docs/ca-forces.md`). A nation's record
(`nations/{uid}`), its army field included, is never read.

**Held to the ledger.** Every slot is held to the units the ledger has (`heldOf`):

- divisions go in id order and slots in order;
- each slot takes what it asks for while the ledger still has units of that model and mark, and no more;
- what a division claims beyond that is ignored and listed in `over`;
- units no division holds are the reserve (`reserve`; the Military Power Index will count them in 1e-01). The army
  record keeps them as each base's reserve battalions (`rs`); strength reads only `div`.

So a division record changed without a ledger entry is no stronger. Units that leave the ledger (lost, sold, given)
make it weaker even before the division record is told.

**Ignored and named** (`skip`): a slot whose model has no design, a mark the design doesn't have, an unknown branch or
a tier outside I–X.

## The formula

For each battalion (a slot's units of one mark):

    count × base rating × min(forces cap, experience × morale)

A division's strength is its battalions' added together; `total` is every division's.

- **Base rating:** the tier's rating, raised by the mark's sections, at most by the sections' cap. This is
  `baseRating` of the battle formula (`docs/ca-battle.md`), with the same config numbers.
- **Experience:** the slot's band, from 0 Green to 4 Legendary (Green, Trained, Veteran, Elite, Legendary; idea 473).
  - Each band's factor is the config's `strength.exp`.
  - After replacements are averaged in, a slot can sit between two bands; its factor lies between theirs.
- **Morale:** the base's morale, 0 to 100, kept by the server (idea 47; #804, [docs/ca-upkeep.md](ca-upkeep.md) says what moves it).
  - Morale 0 gives the config's lowest factor and 100 its highest (`strength.morale`, ×0.85 to ×1.10 by default).
  - A base with no morale kept yet stands at ×1.
  - The factor never leaves those bounds, whatever the record says.
- **Forces cap:** experience × morale is at most the battle formula's `battle.cap.forces`.

Distance from the base no longer divides strength (idea 468).

A division's units (`armyOf(…).divs[id].units`) are already in the battle formula's shape,
`{branch, tier, count, sections, exp, morale}`, with its mark's self-defence level `sd` when it has one (#815,
`docs/ca-sections.md`), which adds nothing to the strength. In a battle, a battalion in a refit bay carries its slowdown too (`slow`, #821,
`docs/ca-refits.md`); its division's strength stays the whole one. The resolver hands them to `battle()` when a march arrives (1d-04).

**Numbers.** These are entries of `functions/ca-config.json`, set in Numbers › Citadel Ares numbers:

- `strength.exp`: five rising factors, 1, 1.05, 1.1, 1.2 and 1.3 by default. Legendary at the highest morale is
  1.43, just under a forces cap of 1.5.
- `strength.morale`: two factors, 0.85 and 1.10 by default.

The battle formula's three (`battle.tier.base`, `battle.sections.cap`, `battle.cap.forces`) have no default. While one
of the five has no value, strength is refused (`ca_cfg_unset`) rather than guessed.

## Losses

`lossesSeal(tx, F, { reg, parts, o, r, lost })` runs in the caller's transaction, after `forcesLoad`.

- `lost` is `[{div, i?, m, mk, c}]`: a division, its battalion (`i`, the slot, as `armyOf` gives it on each unit), a model, a
  mark and a count. A loss that names no battalion starts at the first with that model and mark.
- It writes `lose` entries in the nation's ledger, with `r` naming the battle.
- It cuts the division's slots. A mark with none left goes.
- A loss is held to what the division really has of that model and mark, which is its slot held to the ledger. More is
  ignored.
- It runs the same for a nation that is offline: the defender never has to call. The next strength read in the same
  transaction, and every read after it, already counts the losses.

It is refused (`ca_off`) outside the Forbidden Reach while `ca1` is off. How many units a battle costs is
[docs/ca-losses.md](ca-losses.md)'s (#830, idea 465); this is how the losses are applied.

## For a builder

```js
import { forcesLoad, armyNow, lossesSeal, strCfg } from './ca-strength.js';
const vals = (await caCfgLoad()).vals, cfg = strCfg(k => vals[k]).cfg;
await db.runTransaction(async tx => {
  const M = await forcesLoad(tx, db, [att, def]);         // reads first: ledgers, army records, the designs named
  const A = armyNow(M.get(att), cfg), D = armyNow(M.get(def), cfg);
  const fight = battle({ units: A.divs[a].units }, { units: D.divs[d].units }, where, battleCfg);
  lossesSeal(tx, M.get(def), { reg, parts, o: 'resolver', r: battleId, lost: [...] });   // then writes
  lossesSeal(tx, M.get(att), { reg, parts, o: 'resolver', r: battleId, lost: [...] });
});
```

**The shapes it reads**, which the design records (#796, `docs/ca-designs.md`) and the divisions (1b-05) must write:

- `caForces/{uid}/des/{model}`: `{br, tier, mk: {[mark]: {sb}}}`, that is the branch, the tier (1 to 10), and for each
  mark its sections' bonus `sb`, worked out by the server when the mark was made. The record holds more (the design
  office, the current mark); strength reads only these, and the mark's self-defence level (`sec[5]`).
  - A model with no record that is a tier I blueprint (the Bolt-action rifle, the Landship) reads as its blueprint:
    Mk 1, its sections adding nothing. So units of it count before the Design Bureau opens.
- `caForces/{uid}`: `{div: {[id]: {b, s: [{m, x, u: {[mark]: count}}]}}, bm: {[base]: 0..100}}`, that is each
  division's base and its slots (the model, the experience band, the units per mark), and each base's morale.
  - A slot is a map, because Firestore can't store arrays inside arrays.
  - Idea 473's peak count and wounded crew are added to the slot by the features that need them; strength ignores them.

**Limits:** 200 divisions, 40 slots a division, 31 marks a slot (every mark a design can have, Mk 1 to Mk 31) and 300
designs are read at most.

## Where it is used

In the resolver's battles at arrival (#828, [docs/ca-marches.md](ca-marches.md) › The battle at arrival): both sides'
strengths, and both sides' losses sealed with `lossesSeal`, the defender's while offline. The defence (#829) picks a hex's
best division by them, weighed against the attack, and the Home Guard is measured the same way (fresh tier I units at a
new base's morale). The referee's own battles (`referee({op: 'battle'})`) keep today's army formula in
every region. Nothing here is a callable op or a field of a nation's record, so the gate's registries are
unchanged.

## Reads and writes

| What | Reads | Writes |
|---|---|---|
| A nation's strength (`forcesLoad` + `armyNow`) | 2, plus 1 per model its divisions hold | 0 |
| Losses sealed (`lossesSeal`) | 0 more | 3: the ledger's head and page, the army record |

## Tests

- `test/ca-strength.test.mjs` (in `test:fx`) covers:
  - the formula worked by hand;
  - a record changed without a ledger entry changing no strength: more units claimed, ghost models, fields strength
    doesn't read, units leaving the ledger;
  - the holding order and the reserve;
  - morale within its bounds, and experience by band;
  - a division's units in the battle formula;
  - an offline defender's losses sealed into its ledger and division, with every seal holding;
  - losses held to what a division has;
  - the gate;
  - the referee's battles unchanged.
- `test/ca-strength-store.test.mjs` (in `test:admin`), on the emulators:
  - one transaction, as the referee runs it: both strengths, both sides' losses, and the defender (who never signs
    in) showing them at once;
  - a nation's record and division changed by hand changing no strength;
  - the gate in a real region.
