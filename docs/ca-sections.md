# Section upgrades

Operation Citadel Ares, part 1c (#815; ideas 67, 116, 124 to 126, 129 and 464 in the private design document). Every
design has six sections: five combat sections and self-defence, each with five levels from grey to gold. A level is
bought at once: there is no timer. Every level raises the model's mark by one, and only units built after it carry the
new mark.

Code:

- `functions/ca-section-core.js`, the rules. It has no imports, so the game runs the very same code: it is copied into
  the Design Bureau's catalogue, `game/lazy/cabureaucore.js`, by `node tools/ca-bureau-lazy.mjs`.
- `functions/ca-section.js`, the op `caSection`.
- `game/lazy/cabureau.js`, the page (`docs/ca-bureau.md`), and the payment's hooks in its stub,
  `game/parts/js/2026-12-20-ca-bureau.js`.
- `functions/ca-battle.js` (`counterOf`) and `functions/ca-strength.js` (a unit's `sd`), which take self-defence into a
  battle.

## The rules

- **The mark** (idea 129). A design starts at Mk 1, as drawn. Each level bought, in any section, makes the next mark, up
  to Mk 31 with all six sections at gold. The design record keeps every mark as it was made (`docs/ca-designs.md`), and
  a unit keeps the mark it was built at.
- **The price** follows the mark, whichever section is raised (idea 116). Each of a model's 30 levels costs
  `section.step` (12%) more than the one before it. The 30 together cost `section.units` units of the model, at the
  units' own price (`price.<office>.iron`, `.oil`, `.goods` and `.gold`, #786). Each material of a level is rounded up to
  a whole number. So gold bars come in from tier III, as they do for the units, at least one a level. With 0 units the
  upgrades are free. Where a unit is
  cheap (tier I), rounding can make the first levels cost the same: the 12% shows once a level costs several of a
  material.
- **The combat sections** raise the base rating. Each of their 25 levels adds the same share of `battle.sections.cap`,
  so all five at gold give exactly the cap, +30%, and never more. The bonus is worked out when the mark is made and kept
  with it (`sb`). If the cap is lowered later, the battle formula holds older marks to the new one.
- **Self-defence** never raises the rating. Each of its levels does two things for a unit:
  - it spares a share of its losses (`section.losses`);
  - it shrinks its weaknesses, the counters below 0, by a share (`section.weak`). A strength is not touched.
- **The tier promise** (idea 464): a model with every section at gold never beats a fresh model of the next tier. The
  balance simulation fights with such a model, with the bonus of these rules and self-defence at gold
  (`docs/ca-battle.md` › The balance simulation), in CI and on every save in the portal.

## The op

**`civic({op: 'caSection', m, i, mk, pay})`** takes section `i` of model `m` one level up. `i` is the section's place in
the record: 0 to 4 for the combat sections in the office's order, and 5 for self-defence. `mk` is the mark the page saw
the upgrade make. The op is rate-limited to 30 a nation, one more every 3 seconds.

In one transaction the server reads the nation's saved record, its designs and its ledger's head. It refuses:

| Code | When |
|---|---|
| `ca_sec_bad` | not a section of a model of an office the Bureau draws |
| `ca_sec_nation` | no nation, or not in this region |
| `ca_sec_spent` | that payment paid an upgrade already |
| `ca_sec_none` | the nation does not hold the model: neither a design record nor a blueprint |
| `ca_section_top` | the section is gold already |
| `ca_sec_unset` | the config has no price or cap for it yet |
| `ca_sec_stale` | the model's next mark is not `mk`: another tab or an earlier request was first (with the `mark` it has) |
| `ca_sec_unpaid` | the price is not set aside in the saved record under that id, or not all of it (with the `price`) |

So a request sent twice never buys two levels. Then the server writes the design record at its new mark, and the
upgrade is sealed in the army ledger as kind `upgrade` (`docs/ca-ledger.md`): `x` the section, `s0` to `s5`, `v` its new
level and `m` the model. Nothing is left for the resolver.
→ `{ok, m, i, lv, mark, sb, price, design}`.

The mark keeps the history of its upgrade beside `sb` and `sec`: when (`at`), the price it took (`p`), the payment that
paid it (`pay`) and the config's version (`cv`).

## The price, set aside first

As a design phase's price is (`docs/ca-phases.md` › The price, set aside first), an upgrade's is taken from the stock
into the saved record before the op, in the same field, `n.cde`. Its id is of its own kind: `cu` and 10 letters or
digits, where a phase's is `cd`. Each op takes its own kind alone, so a payment set aside for one never pays the other.

The page lets the payment go once the server took it, and gives it back when the server refuses, unless it was spent
(`ca_sec_spent`). One left over, because the page closed in between, is:

- let go once the design records show a mark that took it;
- used for the next upgrade if that costs exactly the same;
- given back otherwise, before another is set aside.

## Which mark a unit is built at

`markNow(designs, model)` in `functions/ca-designs.js` gives a model's mark today, or 0 when the nation doesn't hold it.
Whatever builds units builds them at that mark:

- the production lines (#819), when a batch is done;
- the Forbidden Reach's tester tool, since #815 (`functions/forbidden-tools.js`).

Muster Day's units are Mk 1, as drawn: they are the old army, from before any upgrade. A refit (idea 483) will bring
older units up to the current mark.

## Into a battle

`armyOf` (`functions/ca-strength.js`) gives each battalion the bonus of its own mark (`sections`) and its self-defence
level (`sd`, 1 to 5; left out at 0). `battle()` shrinks its weaknesses by that level itself.

**The losses, for #830.** The loss curve calls `sdRate(vals, rate, u.sd)` of `functions/ca-section-core.js` for each
battalion, before it rounds to whole units. `rate` is the side's loss rate and `vals` the config's values. It gives that
battalion's own rate, lower by its self-defence. Until #830 calls it, self-defence spares no losses in a battle.

## The config

| Key | What | Default |
|---|---|---|
| `section.units` | what a model's 30 levels cost together, as that many units of the model, tier I, II, III and on | none: set in the portal |
| `section.step` | how much more each level costs than the one before | 0.12 |
| `battle.sections.cap` | what the five combat sections at gold add to the base rating (#788) | none: set in the portal |
| `section.losses` | the share of its losses a unit is spared, self-defence level I to V | 0.05, 0.1, 0.15, 0.2, 0.25 |
| `section.weak` | the share of its weaknesses that goes, self-defence level I to V | none: nothing while unset |

Until `section.units` and `battle.sections.cap` are set, the op refuses (`ca_cfg_unset`) and the page says the upgrades
are not ready yet.

## On the page

Above a held model's sections, the Design Bureau says what the design is worth now, and what the next level costs and
which mark it makes. Each section has a button, *Upgrade to II* and so on, off while the nation is short of materials
(the page says of what). A gold section has none. Self-defence names what its level fits, by office (idea 125,
`defence` in `functions/ca-models.json`): smoke launchers to an anti-drone jammer for tanks, steel helmets to
exo-shields for small arms.

## Dark

The op is Citadel Ares 1's (`CA_OPS`), so the callable refuses it (`ca_off`) outside the Forbidden Reach while the switch
is off; `forcesGate`, `designWrite` and `ledgerSeal` refuse again. The page opens only where `ca1` is on, and `n.cde` is
a field of `ca1`. Real regions are unchanged: the suite ca-dark checks this.

## Not yet

- **Losses in a battle:** #830 calls `sdRate` (above).
- **The next tier's gate**, one model at Mk 31, is #816's, as are the roles' bonuses.
- **Building units** at the current mark is #819's (`markNow`).
- **Speed and range** from the tracks and the engine (`docs/ca-marches.md`): a march does not read section levels yet.
- **The division card** shows its branch's strengths and weaknesses as drawn, before self-defence.
- French and Spanish text come with #823.

## Reads and writes

| What | Reads | Writes |
|---|---|---|
| An upgrade | the nation, its designs (1 query), the ledger head | the design, the ledger head and page |
| The page | nothing more: its listener `ca.designs` brings the record | the saved record's payment |

## Tests

- `test/ca-sections.test.mjs` (in `npm run test:fx`):
  - the price from the config, the bonus held to +30%, the mark to Mk 31, self-defence's two shares;
  - the battle formula and a unit's own mark; the tier promise in the balance simulation, with models upgraded by these
    rules;
  - the op on a fake Firestore: an upgrade paid and sealed, the units built before it as they were, every refusal, and
    the gate in real regions;
  - the page: its copy of the rules current, the price and the buttons, the payment set aside and let go or given back,
    a phase's payment and an upgrade's never mixed; the config's entries; the docs.
- `test/ca-sections-e2e.mjs` (`npm run test:ca-sections`), in the Forbidden Reach: an admin sets the numbers in the
  portal, upgrades the Landship's cannon to Mk 2, and builds units before and after: each keeps its own mark. In a real
  region the op is refused.
