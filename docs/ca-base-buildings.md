# Base buildings

Operation Citadel Ares, part 1b (#799; ideas 43, 438, 477 and 494 in the private design document). Code:

- `functions/ca-bld-core.js`: the rules, with no imports;
- `functions/ca-base-bld.js`: the server's op `caBld` and the resolver's handler `bldUp`;
- `game/lazy/cabldcore.js`: the same rules as a lazy page, written from the core by `node tools/ca-bld-lazy.mjs`. Never
  edit it by hand: a test fails while the copy is not current;
- `game/lazy/cablds.js`: the Cities page's section, also a lazy page;
- `game/parts/js/2026-12-19-ca-base-buildings.js`: the small stub that loads both.

A military base (`docs/ca-bases.md`) has buildings of its own, for the land army. They are not city buildings. They sit
on the base, never in the nation's record, so the economy never sees them. Only the price set aside for a build is in the
record, for the moment it takes (`n.cbe`, as for a founding).

## The buildings

The first release has eight, all for the land army. Each building's key is stored in every base and every ledger entry,
so a key is added, never renamed.

| Key | Building | What it does, by level (from the config) | Config key | Starts with |
| --- | --- | --- | --- | --- |
| `barracks` | Barracks blocks | houses soldiers: 20,000 / 40,000 / 70,000 / 110,000 / 160,000 | `bb.room` | divisions' manpower (#802), base morale (#804, [docs/ca-upkeep.md](ca-upkeep.md)) |
| `motor` | Motor Pool | builds the tanks ordered at its base (#819, [docs/ca-orders.md](ca-orders.md)); production lines, and replaces lost tanks: 1 / 1 / 2 / 2 / 3 | `bb.lines` | orders since #819, its lines since #820, as many refit bays since #821 ([docs/ca-refits.md](ca-refits.md)) |
| `armoury` | Armoury | builds the small arms ordered at its base (#819); production lines: 1 / 1 / 2 / 2 / 3 | `bb.lines` | orders since #819, its lines since #820 |
| `depot` | Depot | stores loads of fuel and of ammunition for war: 100 / 200 / 350 / 550 / 800 | `bb.hold` | supply (#804) |
| `range` | Training Range | more experience from drills: 10 / 15 / 20 / 25 / 30 %; at a Fort, readiness grade IV | `bb.xp` | drills since #805 ([docs/ca-drills.md](ca-drills.md)) |
| `hospital` | Field Hospital | fewer dead in battle: 20 / 22 / 24 / 27 / 30 % | `bb.save` | works since #830 ([docs/ca-losses.md](ca-losses.md)) |
| `drill` | Drill Ground | readiness back sooner: 20 / 22 / 24 / 27 / 30 %; readiness grade III | `bb.fast` | readiness (#802, docs/ca-readiness.md); divisions can drill here too (#805) |
| `staff` | Staff HQ | army strength +2.5 / 3 / 3.5 / 4 / 5 %; readiness grade V; counts as the General Staff, from level IV as High Command | `bb.army` | works since #808 ([docs/ca-bld-move.md](ca-bld-move.md)) |

The Gun Foundry, the Radar Station and Air Defence come in later parts. The page names them but never offers them.

The values are proposed and wait for the owner's OK. Each building's effect starts with the part of Citadel Ares that
uses it (the last column). Until then a building stands, is sealed in the ledger, and its effect is read from the config
(`bldEffects`), but nothing applies it.

## The rules

- **Slots.** One of each building at a base, each in a slot of its own. A base has its level's slots
  (`bases.level.slots`, #798): 5 at an Outpost, up to 9 at a Command Base. A building under way takes its slot.
  Muster Day's buildings (#808 marks them `mu: true`) take none (idea 438).
- **Levels I to V.** A building goes no higher than its base. An Outpost's buildings are level I. A Camp's go up to II,
  and a Command Base's up to V.
- **One build at a time at a base.** A new building and an upgrade both count as a build. A base's own upgrade (#798)
  may run at the same time.
- **The price.** One price for every building, by level: materials (`bb.cost.timber`, `.iron`, `.goods`), gold bars
  from level III (`bb.gold`, the game's tier III gold rule), and hours of the region's own time (`bb.hours`). In the
  Forbidden Reach the hours run four times as fast.

  | Level | Timber | Iron | Goods | Gold bars | Hours |
  | --- | ---: | ---: | ---: | ---: | ---: |
  | I | 60 | 40 | 10 | 0 | 2 |
  | II | 120 | 80 | 25 | 0 | 3 |
  | III | 240 | 160 | 50 | 1 | 5 |
  | IV | 450 | 300 | 110 | 1 | 8 |
  | V | 800 | 520 | 220 | 2 | 12 |

  These are proposed and wait for the owner's OK.
- **The first factory is free** (idea 477). Level I of a base's first Motor Pool or Armoury costs nothing, as long as no
  factory stands or is being built at that base. It still takes a slot, and the hours still run.
- **One Staff HQ per nation.** It is refused at a second base while one stands or is being built anywhere.
- **No cancel and no demolish** in this release.

A build is refused with the first rule that fails, in this order (`bldWhy`). The page shows the same words before it asks:

| Code | When |
| --- | --- |
| `ca_bld_bad` | no such building |
| `ca_bld_none` | no such base of the nation's |
| `ca_bld_busy` | a build is under way at the base |
| `ca_bld_top` | the building is at level V |
| `ca_bld_level` | the next level is above the base's |
| `ca_bld_slots` | a new building, and every slot is taken |
| `ca_bld_one` | a second Staff HQ |
| `ca_bld_unpaid` | the payment is not set aside, or is short |
| `ca_bld_spent` | the payment paid for something already |
| `ca_bld_stale` | (resolver) the build was not there, or not yet at its end |

## The round-one buildings: the mapping

Round one's city military buildings stay in their cities until Muster Day (#808). On Muster Day those that merge into a
base become its buildings (`from` in `BLD`), and the rest stay where they are:

| Round-one building (city) | On Muster Day | Base building |
| --- | --- | --- |
| Barracks | merges into the base | Barracks blocks |
| Arsenal | merges into the base | Depot |
| Military Hospital | merges into the base | Field Hospital |
| Drill Ground | merges into the base | Drill Ground |
| General Staff / High Command | merges into the base, one per nation | Staff HQ |
| Fortress | stays in its city: it guards the hexes around the city | — |
| Naval Dockyard | stays in its coastal city, until the naval base's Shipyard (part 2) | — |
| Shore Battery | stays in its coastal city: it guards the beach | — |
| Signals Station | stays in its city: it works against covert operations | — |

The Motor Pool, the Armoury and the Training Range are new. No round-one building becomes one of them. How a merged
building's level carries over is in [ca-bld-move.md](ca-bld-move.md) (#808). These rows for the Shore Battery and the Signals Station are proposed
and wait for the owner's OK.

## The op: `caBld`

`{op: 'caBld', id, k, pay?}` through the civic callable. `id` is the base, `k` the building, and `pay` the payment set
aside (none for a free first factory).

1. The input is checked (`bldInput`), then the nation's region and the gate (`forcesGate`).
2. The config is read: the price, the hours, the slots and the effects.
3. In one transaction: the nation (`reg`, `j`, `z`) and all its bases are read, and the rules above are applied
   (`bldWhy`, `bldNext`). Then:
   - a paid level needs a payment that no base's payments include (`basePays`: foundings, upgrades and every
     building's), and that the saved record holds in `n.cbe` with at least the price (`bldPaid`);
   - the base gets `bu: {k, lv, at, end, p, cv, free: true}` or `{…, pay}`, where `end` is now plus the hours of the
     region's own time;
   - a due event of kind `bldUp` is added at `end` (`functions/ca-resolver.js`).
4. The answer is `{ok, base, name, level}`.

At the end the region's resolver finishes it (`BLD_UP_DUE`):

- the base gets `bb[k] = {lv, at, done, p, cv, pays, free?}`, and `bu` goes;
- the level is sealed in the army ledger: kind `bld`, subject `<base id>_<key>`, value the level, `o: 'bldUp'`.

The handler shares its load with `baseUp`: one read of the nation's bases and ledger a run, so a base's upgrade and a
building that end in the same run are both kept. The public summary does not show buildings. A build that is gone, or
not yet at its end, is dropped (`ca_bld_stale`). The tick finds it within five minutes (75 seconds in the Reach), and
a page that sees the hours are up asks at once (`caResolve`).

## Where it lives

| Document | Holds | Read by | Written by |
|---|---|---|---|
| `caForces/{uid}/bas/{id}`, field `bb` | what stands: `{key: {lv, at, done, p, cv, pays, free?, mu?}}` | that nation alone | the server |
| `caForces/{uid}/bas/{id}`, field `bu` | the build under way: `{k, lv, at, end, p, cv, pay?, free?}` | that nation alone | the server |
| `nations/{uid}`, field `cbe` | the price set aside, `{id, r, t}`, while the build is being asked for | as the record | the page |
| `caLedger/{uid}` | each building's level, `lv.bld[<base id>_<key>]` | that nation alone | the server |
| `caDue/{id}` | a build's end, kind `bldUp` | nobody (the server) | the server |

All of it is in the caller's own database: a Forbidden Reach test nation's buildings are in the Reach's database.

## The page

- **The Cities page** has a Base buildings section (`#cbb-sec`, `data-ca="ca1"`) under the military bases. For each base
  it shows:
  - the base's level and how many of its slots are taken;
  - the build under way, with the time left;
  - each building that stands, with its level, what it does, and its **Upgrade to II** button;
  - the buildings that could go in a free slot, each with its **Build** button, price and hours;
  - a short reason when a button is not offered: the base must be raised first, every slot is taken, or materials are
    short.
- **A build:**
  - a free first factory is asked for straight away;
  - any other build has its price set aside and saved first (`cabPaid`, as for a base's upgrade), then the page asks,
    and the price is let go once the build has started;
  - a refusal gives the materials back.
- **A build's end:** the page's timer (`cabDue`) waits for the next upgrade or build due, then asks the resolver. It asks
  once per base every 30 seconds at most, and asks again when the 30 seconds are over.
- The section loads only where `ca1` is on and the nation has a base. Both lazy pages (`cabldcore`, `cablds`) are fetched
  only then. The stub adds under 2.6 KB to start-up.

## The gate

- `caBld` is a `ca1` op (`CA_OPS`, server and page alike). The civic callable refuses it (`ca_off`) outside the
  Forbidden Reach while `ca1` is off, before anything is read. The writes are gated again (`forcesSet`, `ledgerSeal`,
  `dueAdd`), and so is every resolver run.
- The page draws, fetches and offers nothing unless `caHere('ca1')`. The suite `ca-dark` checks that a real region never
  shows the section or fetches either lazy page.

## Reads and writes

| What | Reads | Writes |
|---|---|---|
| A build started | the nation, its bases (≤ 6), the config (cached) | 2: base, due event; and, when paid, the nation's two saves |
| A build's end (in a resolver run) | once per nation per run: the ledger head and its bases (shared with `baseUp`); for a factory, the nation's open orders too (#820) | 4: base, ledger head, ledger page, the event deleted; and 1 to 3 for each order the factory's new line moves up |

## Tests

- `test/ca-base-buildings.test.mjs` (in `test:fx`):
  - the catalogue and the config entries;
  - each level's price, gold bars and hours;
  - slots, with Muster Day's buildings not counted;
  - every refusal, in order;
  - the free first factory;
  - finishing a build;
  - the payments a building took, the same on the page and the server;
  - the input, and the op registered under `ca1`;
  - the handler on a fake transaction: the level sealed, the summary untouched, stale and bad refusals;
  - the lazy copy current, and the same answers as the module;
  - the section and its sends, in a sandbox;
  - the stub's gating and size.
- `test/ca-bases.test.mjs`: the page's timer asks again once its 30 seconds are over.
- `test/ca-base-buildings-store.test.mjs` (in `test:admin`), on the emulators:
  - the free Motor Pool, finished by the resolver at its end and not a moment before, with the ledger;
  - a paid level: none set aside, another payment, short, spent, and spent once;
  - an Outpost's five slots;
  - the level cap;
  - one Staff HQ;
  - a base's upgrade and a building ending in one run, at the same base and at two bases;
  - every refusal;
  - a real region's nation refused, including through the callable;
  - a test account's build, through the civic and referee callables, in the Reach's database alone.
- `test/ca-base-e2e.mjs` (`npm run test:ca-base`), part 8:
  - the Camp builds its free Motor Pool from the Cities page;
  - the suite moves its end to now and waits for the page to ask the resolver;
  - it checks Motor Pool I on the page, on the base and in the ledger;
  - then it builds a paid Armoury.
- `test/ca-dark-e2e.mjs`: a real-region nation shows no Base buildings section and fetches neither lazy page.
