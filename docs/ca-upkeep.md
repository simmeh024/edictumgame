# Upkeep, the reserve and base morale

An army uses food, oil and a little iron every day; units in reserve use a quarter of it; and each base has a morale, which its
divisions fight by (Operation Citadel Ares, #804; ideas 6, 47, 456 and 475 in the private design document).

- `functions/ca-upkeep-core.js`, the rules. It has no imports, so the game runs the very same code:
  `game/lazy/caupkeepcore.js` is written from it by `node tools/ca-upkeep-lazy.mjs`.
- `functions/ca-upkeep.js`, the server's day of morale: the due event `morale`'s handler (`MORALE_DUE`), and what begins the days
  (`moraleBegin`).
- `game/parts/js/2027-01-07-ca-upkeep.js`, what the stockpile pays and what the nation's save holds of it.
- `game/lazy/caupkeep.js`, the bill worked out on the page, the section Upkeep on the Cities page, and a base's morale on its card.

It is part of Citadel Ares 1 (`ca1`): while the switch is off, it is active in the Forbidden Reach alone. Today's armies and today's
war upkeep are left as they are.

## Upkeep

All of it is for a day of the region's own time, so the Forbidden Reach pays four such days in a real one. What a stock gains is in real
time there as elsewhere, so upkeep weighs four times as much on a test nation.

- **Food**: `upkeep.food` (0.25) for every 1,000 soldiers. A unit's soldiers are its crew ([docs/ca-manpower.md](ca-manpower.md)).
- **Oil**: `upkeep.oil` for each tank, by its tier (0.08, 0.2, 0.4). Riflemen burn none.
- **Iron**: `upkeep.iron` for every unit, by its tier (0.02, 0.05, 0.1). A tier past the end of a list takes its last value.
- **In reserve**: a unit in no division costs `upkeep.reserve` (0.25) of that. So does one no base holds yet.
  While the nation is on leave its whole army does ([ca-leave.md](ca-leave.md), #852).
- **A large army costs more a unit.** The army's size is its units, those in reserve counted at `upkeep.reserve`. Past `upkeep.large`
  (300) units, the whole bill is multiplied by √(size ÷ 300): an army four times that size costs eight times as much.

In peacetime it is low: what Muster Day gives a nation of any size takes under 3% of what it banks a day
([docs/ca-economy.md](ca-economy.md); a test holds it to that).

**It comes off what the stock gains a day**, as everything the stockpile uses does (`STOCK_ADDS`), and never makes that less than
nothing. So upkeep never empties a stock, and does not touch the food the people eat or what a nation can trade. The
stockpile's page shows it on a line of its own, "Your army: upkeep". When the stock gains less than the army needs, the
section Upkeep says of what, and what it costs.

Computer nations pay nothing.

### Whose it is to know

The bill tells how large an army is, so nobody else may see it. It stands in the half of the save that only the nation itself reads
(`nationp/{uid}`; `OWN_KEYS.cup` in `src/shim.js`), as `cup: {food, oil, iron, q}`: the day's amounts, and `q`, the share of the
food that is there, 0 to 1. The page works it out from the army record and the ledger's head, and saves it with every change, and by
itself when the army changed while nothing else did.

`cup` is on no list of the fields the server holds (`CA_FIELDS`, [docs/ca-gate.md](ca-gate.md)): that hold is on the shared half of the
record, where it never stands. A player who left it out would only spare their own stock, and their army would count as not fed at all.

## The reserve

A base's reserve is its battalions in no division ([docs/ca-divisions.md](ca-divisions.md)). In and out is at once, by the ops that
move units.

- **In reserve** units cost a quarter, have no readiness, and do not defend but for the base's last stand.
- **Called up into a division**, they bring no readiness: the division's points are shared out over all of its units, rounded down
  (`rdShare`, `functions/ca-ready-core.js`). 60 units with 8 points joined by 20 from the reserve have 6. Units from another division
  bring that one's points, and nobody's points ever go up by it. The page says what is left before the move.
- **A division formed** from the reserve starts with none, as every new one does.

## Base morale

Each base has a morale from 0 to 100, in the army record (`bm`), which strength reads ([docs/ca-strength.md](ca-strength.md)): ×0.85
at 0, ×1 at 60, ×1.1 at 100. A new base stands at 60.

**Once a day** of the region's own time, it moves by at most `morale.step` (5) towards what the base's life adds up to: `morale.start`
(60) and

| Part | What gives it | Lowest | Highest |
|---|---|---:|---:|
| Food | the share of its food the army gets (`morale.food`) | −30 | +5 |
| Pay | the budget's share for defence: `morale.paid` (8%) is full pay, twice that the most (`morale.pay`) | −20 | +10 |
| Room | the soldiers the base's Barracks blocks have room for (`morale.room`) | −10 | +5 |
| Furlough | at peace soldiers go home in turns; at war nobody does (`morale.furlough`) | 0 | +5 |
| War weariness | the nation's own, `wwy` (`morale.weary`) | −25 | 0 |

The sum is kept from 0 to 100, whatever the numbers in the portal.

**A battle is felt at once** at the base of the division that fought it: `morale.battle`, −8 for a defeat and +6 for a victory, for
the attacker and the defender alike.

**How well an army is fed** is `q` of the saved bill (`upFed`). The server works out today's need itself, from its own ledger: a bill for
half of it or more counts in full, a smaller one by twice its share, and an army with no bill is not fed at all. That is for a nation somebody played in the last `morale.played` hours. While nobody plays, `q` alone
counts, and a nation whose save has no bill yet counts as fed: an army mustered or built since then is not held against it.

## Desertion

At a base whose morale is under `morale.desert` (25), `morale.loss` (2%) of its units leave a day: at least one, and never the last.

- **Who:** the least experienced first; at the same experience the reserve before a division; the oldest mark first. Divisions away on a
  march and battalions in refit are out of reach.
- **Only a nation somebody played** in the last `morale.played` (48) hours of real time, by its last save. Morale itself goes on
  falling while nobody plays, but nobody leaves.
- **Not from a base under siege** ([docs/ca-sieges.md](ca-sieges.md)).
- They are gone for good: the ledger's kind `desert`, with a count of its own ([docs/ca-ledger.md](ca-ledger.md)). It is no loss in battle and
  counts towards no cap ([docs/ca-caps.md](ca-caps.md)).

The base's card says how many left.

**A nation nobody plays any more** ([ca-quit.md](ca-quit.md), #851): from 14 days on its bases' morale goes to 0 whatever their life adds up to, and from
25 days on `quit.loss` of its units desert a day in place of the above. At 50 days its army leaves, on this same day.

## The record

In the army record, `caForces/{uid}`:

| Field | What it is |
|---|---|
| `bm` | `{[base]: 0 to 100}`: each base's morale |
| `mo` | its days: `t` when the last one was, `nx` when the next one falls due, `due` its due event; `b`, for each base `{g, p}`, what its life adds up to and the five parts of it (`food`, `pay`, `room`, `furlough`, `weary`); `d`, the last units to desert, `{t, c: {[base]: units}}` |

## The server's day

One due event a nation, kind `morale` ([docs/ca-resolver.md](ca-resolver.md)), that puts the next one down as it runs: 24 hours of the region's
time later. A day that comes late is not made up for.

- **It begins** with the nation's first base (`functions/ca-bases.js`) or its Muster Day (`functions/ca-muster-day.js`), and with the
  next change to its divisions for a nation that had bases before, or whose days stopped. The first day comes after half a day to a
  whole one, at a moment of each nation's own, so a region mustered in one minute does not have all its days at once.
- **It reads** the ledger's head, the bases, the army record, the saved record and the private half, and the nation's wars; it writes the
  army record, the next due event, and the ledger when units left.
- **It ends** when the nation has no base left. Computer nations have none: their bases stay at the morale they were given.
- An event that is not the one the record names is refused (`ca_mo_due`). While a number is missing in the config, the day passes
  and nothing changes.

## The config

Part `ca1`, all of them in the portal: `upkeep.food`, `upkeep.oil`, `upkeep.iron`, `upkeep.large`, `upkeep.reserve`; `morale.start`,
`morale.step`, `morale.food`, `morale.pay`, `morale.paid`, `morale.room`, `morale.furlough`, `morale.weary`, `morale.battle`,
`morale.desert`, `morale.loss`, `morale.played`. Strength's own is `strength.morale`, and the food also reads the crews (`crew.*`).

## Tests

- `test/ca-upkeep.test.mjs` (in `test:fx`): the bill and its share of each typical nation's day; charged on the region's clock; morale's
  parts, bounds and steps; the server's day and desertion on a fake Firestore; what begins the days; the reserve's readiness; dark.
- `test/ca-upkeep-store.test.mjs` (in `test:admin`): the same on the emulators, with the private half and the saves' own times.
- `test/ca-upkeep-e2e.mjs` (`npm run test:ca-upkeep`), in a browser in the Forbidden Reach.
