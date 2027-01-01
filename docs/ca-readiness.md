# Readiness grades

Operation Citadel Ares, part 1b (#802; ideas 55, 56 and 466 in the private design document). Code:

- `functions/ca-ready-core.js`: the rules, with no imports;
- `functions/ca-ready.js`: the server's op `caReadyUp`;
- `game/lazy/careadycore.js`: the same rules as a lazy page, written from the core by `node tools/ca-ready-lazy.mjs`.
  Never edit it by hand: a test fails while the copy is not current;
- `game/lazy/cadivs.js`: the division cards on the Cities page (docs/ca-divisions.md), which show readiness and raise it;
- `game/parts/js/2026-12-19-ca-divisions.js`: the divisions stub, which loads the three lazy pages.

Every division has a readiness of its own. It has a grade, I to V, and points. A higher grade holds more points, and they
come back sooner. An attack spends one when it sets out, and a recall before half the way gives it back (#827,
[docs/ca-marches.md](ca-marches.md) › The march rules).

## Grades

From the config (part `ca1`; docs/ca-config.md):

| Grade | Points (`ready.points`) | Minutes a point (`ready.minutes`) | With Rapid Mobilisation | To raise to it (`ready.cost.*`, `ready.gold`) | It also needs |
| --- | --- | --- | --- | --- | --- |
| I | 3 | 30 | 24 | (a new division starts here) | |
| II | 4 | 25 | 20 | 100 timber, 70 iron, 20 goods | |
| III | 5 | 20 | 16 | 200 timber, 140 iron, 45 goods | a Drill Ground at the division's base |
| IV | 6 | 15 | 12 | 380 timber, 270 iron, 90 goods | a Training Range at its base, and the base a Fort or higher |
| V | 8 | 12 | 9.6 | 650 timber, 460 iron, 170 goods, 2 gold bars | a Staff HQ at any of the nation's bases |

- **The Army Reserve** policy (`policies.reservists`) gives every division `ready.reserve` (1) point more.
- **The "+3 bonus"** gives every division `ready.extra` (1) point more. It counts when today's readiness pool holds
  anything beyond its base and the Army Reserve: an Armoury in a city (up to +2), veterans in the reserve (+1), research
  that holds more (`milReady(rec).extra > 0`, `functions/war-rules.js`; the page's `maxReady`). However large that bonus
  is, a division gets one point.
- **Rapid Mobilisation** (`policies.rapidMobilisation`) takes `ready.rapid` (20%) off the wait for a point.
- **Research** that brings readiness back sooner (`rsWar(rec).rcut`, `functions/research-rules.js`) takes its share
  off too, at most 90%.
- **A Drill Ground at the division's base** takes `bb.fast` of its level off (20 to 30%; docs/ca-base-buildings.md).
  A Drill Ground in a city, the General Staff's blitz and joint drills do not count: they are for today's pool.

Each share comes off what is left (`minutes × (1 − rapid) × (1 − research) × (1 − drill)`), never below a tenth of the
grade's minutes, and at least a second. The wait is in the region's own time: the Forbidden Reach runs four times as
fast (`regionMs`).

## Points

A division's readiness is kept in the army record (docs/ca-divisions.md) as `rd: {gr, p, t}`: its grade, the points it
held, and when they were counted. A division with none is at grade I with no points, counted from its forming (`at`).
Nothing is written while points come back: whoever reads it counts them (`rdNow`):

- one point for every whole wait since `t`, up to the most it may hold now;
- full: `t` is now, so a division that spends a point starts its wait then;
- more than it may hold now (the Army Reserve repealed, say): cut to the most.

A raise (`rdRaise`) first counts the points at the grade it had, then keeps them at the new grade. A raise takes no
time, and it does not fill the division: the new grade holds more, and the rest comes back at the new grade's speed.

A new division always starts at grade I with no points, so disbanding a spent division and forming it again refills
nothing. A division keeps its readiness when battalions move out. Those that move in bring what they have: the points of the division
they leave, or none from a reserve. The division's points are shared out over all of its units, rounded down, and never go up by it
(`rdShare`, #804, [docs/ca-upkeep.md](ca-upkeep.md) › The reserve).

## The op: `caReadyUp`

`civic({op: 'caReadyUp', rv, d, pay})` → `{ok, rv, id, rd, grade, price}`

1. The page sets the price aside in the saved record, `n.cbe` `{id, r, t}`, and saves, as for a base's upgrade or a
   building (`cabPaid`, docs/ca-bases.md).
2. The server, in one transaction:
   - reads the ledger head, the nation (its region and saved record), the army record and the nation's bases;
   - refuses a request drawn from an older revision (`ca_rd_stale`, with the revision now);
   - refuses what the rules refuse (`rdWhy`), in this order: no such division (`ca_rd_none`), its base gone
     (`ca_rd_base`), at grade V (`ca_rd_top`), the config's numbers missing (`ca_rd_cfg`), then each grade's needs
     (`ca_rd_drill`, `ca_rd_range`, `ca_rd_staff`);
   - refuses a payment any base took already (`ca_rd_spent`), and one not set aside under that id or short of the price
     (`ca_rd_unpaid`, with the price);
   - writes the division's new `rd` into the army record, its revision one up, every other field kept;
   - keeps the payment's id on the division's base (`rdp`, the last 20), so it founds, raises and builds nothing else
     (`basePays`, `functions/ca-base-levels.js`; the page's `cabPays` counts it too).
     The payments of its divisions' drills stand there as well (#805, [docs/ca-drills.md](ca-drills.md));
   - seals the raise in the army ledger: kind `ready`, `x` the division, `v` the new grade (docs/ca-ledger.md);
   - banks the raise as training in the division's commander's merit: `cmd.train` days (#801, docs/ca-commanders.md).
3. The page lets the payment go once the base shows it, and shows the new grade.

The nation's bonuses are read from its saved record (`rdModsOf`), the same way the page reads them from the nation it
shows (`rdModsNow` in `game/lazy/cadivs.js`).

## The page

Each division's card on the Cities page has a readiness line: its grade, "p of max points", and when the next comes (or
"full"). Below it, for the nation's own players, **Raise to grade X** with its price, what the grade holds and how fast
a point comes back. When it cannot be raised yet, the button is off and the line says why, in the server's words, or
which materials are short.

## The gate

- `caReadyUp` is a `ca1` op (`CA_OPS`, server and page alike). The civic callable refuses it (`ca_off`) outside the
  Forbidden Reach while `ca1` is off, before anything is read. The writes are gated again (`forcesSet`, `ledgerSeal`).
- The page draws, fetches and offers nothing unless `caHere('ca1')`. The suite `ca-dark` checks that a real region never
  fetches `careadycore` or the other divisions pages.

## Reads and writes

| What | Reads | Writes |
| --- | --- | --- |
| A raise | the ledger head, the nation, the army record, its bases (≤ 6), the config (cached) | 4: army record, base, ledger head, ledger page; and the nation's two saves for the payment |
| Points coming back | none: counted when read | none |

## Tests

- `test/ca-readiness.test.mjs` (in `test:fx`): the config; each grade's points and wait with every bonus; the return of
  points; prices and needs; payments spent on the server and page alike; the input; the mods from a saved record;
  divisions keeping readiness; the op's registration, gate, pacing and seal; the lazy copy current; the card and the
  raise in a sandbox; the stub.
- `test/ca-readiness-store.test.mjs` (in `test:admin`), on the emulators: a raise from I to II paid once and sealed;
  every refusal with nothing written; grades III to V and their needs; points at the base's speed; a move keeping
  readiness; `ca_off` in a real region, directly and through the callable; a test account in the Reach's database alone.
- `test/ca-base-e2e.mjs` (`npm run test:ca-base`), section 10: the formed division raised to grade II from the Cities page.

## Design choices (signed off by the owner, 20 December 2026)

- A new division starts at grade I with no points (so disbanding and forming again refills nothing).
- A raise takes no time and keeps the points held.
- Grade V needs a Staff HQ at any of the nation's bases, not only the division's own.
- Only the base's Drill Ground speeds points up; a city's Drill Ground, the blitz and joint drills do not.
- The "+3 bonus" is any `milReady` extra above zero, worth `ready.extra` (1) point.
- The prices in `ready.cost.*` and `ready.gold` (new config entries, issue 802).
