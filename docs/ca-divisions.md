# Divisions, slots and battalions

Operation Citadel Ares, part 1b (#800; ideas 53, 54, 58, 438, 473 and 478 in the private design document). Code:

- `functions/ca-div-core.js`: the rules, with no imports, run by the server and by the game;
- `functions/ca-divisions.js`: the server's ops;
- `game/lazy/cadivcore.js`: the same rules for the game, written from the module by `node tools/ca-div-lazy.mjs`
  (never edit it by hand: `test/ca-divisions.test.mjs` fails when it is not current);
- `game/lazy/cadivs.js`: the section on the Cities page, and the same cards for the Armed Forces page ([docs/ca-army.md](ca-army.md));
- `game/parts/js/2026-12-19-ca-divisions.js`: what the game keeps before the lazy pages arrive (following the two
  documents, the section that asks for the pages, the clicks).

A **division** is a set of battalion slots at a military base. A **battalion** is one slot: one model, with its
experience. Battalions in no division wait in their **base's reserve**. Units move between a division and the reserve
of the same base; moving them between bases is the marches' (later in 1b).

## The slot record (idea 473)

Each battalion, in a division or a reserve, is a map (Firestore keeps no array inside an array):

| Field | What it is |
|---|---|
| `m` | the model (`functions/ca-models.json`) |
| `x` | experience, 0 to 4, three decimals: Green, Trained, Veteran, Elite, Legendary, worn as OR-1, OR-3, OR-5, OR-7, OR-9 |
| `pk` | the most units it has held (never fewer than it holds): "below half strength" is read from it |
| `u` | its units by mark, `{mark: count}`: a battalion may hold several marks of its model |
| `wc` | wounded crew, who came with the battles (#830, [docs/ca-losses.md](ca-losses.md)) |
| `wh` | until when the wounded lie, in ms; none without wounded. After it they are healed and count no more |
| `rf` | its refit to the current mark, while it has one (#821, [docs/ca-refits.md](ca-refits.md)) |
| `bt` | how many of its units are battered, while any are (#849, [docs/ca-caps.md](ca-caps.md)) |

- **Experience joins by count.** 30 Veterans (2) joined by 10 Green (0) make 40 at 1.5.
- **Leaving keeps the band.** Units that leave a battalion take its experience with them. In a reserve they join the
  battalion of the same model and the same experience, or start one of their own, so Veterans never melt into Green.
- **Battles give it, and heavy losses take a band** (#830, [docs/ca-losses.md](ca-losses.md)). Drills give a little, up to
  Veteran (#805, [docs/ca-drills.md](ca-drills.md)).
- **Peaks.** When units leave, the battalion's peak drops by as many (it never drops below what it holds), so a
  battalion that gave units away is not "below half". Units lost in battle leave the peak where it was.
- **The wounded** go with a battalion only when it moves whole.
- **Battered units** go along with the units that leave, by their share, rounded up.
- **The newest marks go first** when the page picks which units of a battalion move.

## The army record

`caForces/{uid}` (docs/ca-forces.md), read by the nation alone, written by the server alone:

| Field | What it is |
|---|---|
| `div` | `{[id]: {b, n, at, g?, rd?, c?, mr?, df?, lc?, s: [slot]}}`: each division's base, its number (1st, 2nd…), when it was formed, whether it is a Guard (Muster Day, #807), its readiness `{gr, p, t}` (#802, [docs/ca-readiness.md](ca-readiness.md); none is grade I, empty from its forming), its commander `{nm, r, t, m}` (#801, [docs/ca-commanders.md](ca-commanders.md); none is a Colonel named from its id), the march it is away on (#827, [docs/ca-marches.md](ca-marches.md); none when it is home), when it last defended (#829, one battle a tick; the resolver writes it), the part of a unit its battles still owe (#830), its slots |
| `rs` | `{[base]: [slot]}`: each base's reserve |
| `rv` | the revision, one up at every change |

Other fields (each base's morale and its days, #804, [docs/ca-upkeep.md](ca-upkeep.md)) are kept as they are. A division's name is its number:
"1st Division", "2nd Division (Guard)". A new division takes one more than the nation's highest number now, so a
number freed by disbanding the highest division is given again.

## Held to the ledger

The record never decides how many units there are: the army ledger does (docs/ca-ledger.md). Every time it is read
(`layoutOf`), on the server and on the page:

1. divisions take their slots' units in id order, as `functions/ca-strength.js` `heldOf` does, while the ledger has
   them, and no more;
2. then each base's reserve, bases in id order, the same way;
3. what is left (units granted, bought) joins the Green battalion of its model in the reserve of the nation's
   first base (the oldest), or starts one. Units from an order are put in their division or their base's reserve as they
   are built (`divDeliver`, #819, [docs/ca-orders.md](ca-orders.md));
4. a battalion left with no units goes; a division left with none stays, Forming.

So a record that claims more than the ledger holds is no stronger, and is written back held to it at the next change.
With no base yet, the units wait for one (the page says how many).

## The changes

Three civic ops (`docs/ca-forces.md` › The gate; registered under `ca1` in `functions/ca-gate.js` and
`game/parts/js/0190-regions-after-load.js`):

| Op | Asks | Does |
|---|---|---|
| `caDivNew` | `{rv, b, take: [{i, u}]}` | a new division at base `b` from reserve battalions `i`, `u` of each (`{mark: count}`) |
| `caDivMove` | `{rv, from, to, u}` | units `u` from a division's slot `{d, i}` or the reserve's `{b, i}` to a slot `{d, i}`, a new slot `{d}`, or the reserve `{b}` |
| `caDivDisband` | `{rv, d}` | every battalion of division `d` back to its base's reserve |

A division also comes with every base a nation founds: its starter (#820, `docs/ca-bases.md`), and Muster Day forms two
(#807, `docs/ca-muster.md`).

The server, in one transaction:

1. checks the request's shape before it reads anything (`divInput`);
2. reads the ledger head, the army record, the nation's bases and its saved record's region;
3. refuses a request drawn from an older revision (`ca_div_stale`): the page then reads again;
4. lays out the record held to the ledger and applies the change by the rules below;
5. writes the record, its revision one up;
6. seals the change in the ledger: `{k: 'div', x: the division, v: 'form' | 'move' | 'disband', m: the model moved}`.

A division away on a march (`mr`, #827) is left as it is until it is home: no units move into or out of it, it is not
disbanded (`ca_div_away`), and the slot rule does not send its battalions to the reserve while they are in the field.

A battalion in refit, or waiting for a refit bay (`rf`, #821, [docs/ca-refits.md](ca-refits.md)), takes and gives no units,
and its division cannot be disbanded (`ca_div_refit`). A division that keeps current has `kc`.

A division in a drill (`dl`, #805, [docs/ca-drills.md](ca-drills.md)) takes and gives no units and is not disbanded until the
drill is over (`ca_div_drill`). One disbanded later leaves the wait before the next drill to the next division formed (`dlx`).

Units in the reserve cost a quarter of the upkeep and have no readiness. Moved into a division, they share its points out over more units
(`rdShare`, #804, [docs/ca-upkeep.md](ca-upkeep.md) › The reserve).

   No unit is made or lost, so the counts never change.

It answers `{ok, rv, id, army: {div, rs}}`. The page uses the answer until the record is read again. Paced per
nation (`cdv:`): twenty at once, then one a second.

**The limits:**

- divisions a base holds, by its level: `bases.level.divisions` (1, 2, 3, 4, 6; docs/ca-bases.md › Levels);
- a division's slots: `div.slots` (4), and no more than its commander's rank allows (the slot rule, #801: a Colonel 4
  to a General 8; docs/ca-commanders.md). Division upgrades will raise `div.slots`, up to 8 (idea 53). Battalions
  beyond a division's slots wait in its base's reserve (`divFit`, on every read);
- units a battalion holds: `battalion.max` (60 infantry squads, 40 tanks, 18 artillery guns; idea 53). A battalion
  mustered over it (idea 438, #807) may give units away but takes none;
- at most 60 divisions a nation, 40 battalions in a base's reserve.

**Refused, with the same words on the page and from the server** (`DIV_WHY`): not a change (`ca_div_bad`), no nation,
changed meanwhile, no such base, division or battalion, not that many units, another base, already there, another
model, full, no free slot, the base holds as many divisions as its level allows, the nation as many as it may keep, the
reserve full, nothing chosen; the commander's rank allows no more battalions (`ca_div_rank`, #801).

## Type, strengths and weaknesses (ideas 54 and 58)

**The type** follows what is inside, each battalion weighed by its units times its tier's base rating
(`battle.tier.base`; by units alone where that is not set):

| Type | When |
|---|---|
| Infantry, Armoured, Artillery | that branch has three quarters of the weight or more |
| Mechanised | infantry and tanks, both there, have three quarters together |
| Mixed | anything else |
| Forming | no units |

**Strengths and weaknesses**, at most four of each, the largest first:

- against infantry, armour, artillery and aircraft: the battle formula's counters (`battle.counter.*`, #788) of each
  battalion's branch, weighed by its share; ±8% or more counts;
- on open ground, in the hills, in the mountains, in forest: the terrain table (`battle.terrain.*`), the same way;
- experience: Elite or Legendary troops a strength, untried (Green) a weakness;
- roles: models built to attack, or to hold ground (tier II and III), with 60% of the weight or more;
- units 5 marks or more behind their model's newest (idea 483);
- a battalion below half its peak.

Where the battle tables are not set, only what needs no table is named. Combined arms (+15%, idea 54) is not shown: the
battle formula does not have it.

## The page

The Cities page, under the military bases, has a **Divisions** section (`#cdv-sec`, `data-ca="ca1"`). For each base:
its level and how many divisions it holds; each division as a card (name, type, slots used, strengths and weaknesses,
its battalions with count of limit, band and rank, marks); the reserve; **Form a division** (choose battalions and how
many of each, at most a battalion's limit). Each battalion has **Move…** (where to, how many), each division
**Disband…** (asks first). A division away on a march offers neither: its card says where it is, its supply, and **Order
home** (#831, [docs/ca-marches.md](ca-marches.md) › Holding the hex). Every change is checked by the same rules before it is sent. A page that only looks on
(another region watched, or another nation's preview: `cabActs`) offers no button.

It follows two documents, both the nation's own: `caForces/{uid}` (listener `ca.army`) and `caLedger/{uid}`
(`ca.ledger`, its head only), and the nation's marches that are not over (`ca.marches`, #831).

The **Armed Forces** page (#806, [docs/ca-army.md](ca-army.md)) shows every division on one page, with its strength. The section links
to it, and its expert view draws these same cards (`card`, `reserve` of `cadivs.js`), with each battalion's strength and sections added.

## Tester tools

In the Forbidden Reach an admin builds tier I units for a test nation: Tester tools › Units, up to 500 bolt-action
rifle squads and landships, at each model's mark now (docs/forbidden-reach.md › Tester tools). They are sealed in its ledger at once and
wait in its first base's reserve.

## The gate

Everything here is followed, drawn and sent only where Citadel Ares 1 is on (`caHere('ca1')` on the page, the gate on
the server): the Forbidden Reach while the switch is off. Elsewhere the page opens no listener, draws no section and
fetches neither lazy page, and the callable refuses the ops (`ca_off`) before anything is read.

## Reads and writes

| What | Reads | Writes |
|---|---|---|
| A change | the config (cached), 1 ledger head, 1 nation (its region), 1 army record, the nation's bases (up to 6) | 2: the army record and the ledger head, plus its page |
| The page, while open | 3 listeners (the third the marches not over, empty for a nation at rest) | 0 |

A nation reorganising its army a few times a day costs a few dozen reads and writes. A nation that never touches its
divisions costs nothing beyond the three listeners while its Cities page data is loaded.

## Tests

- `test/ca-divisions.test.mjs` (`test:fx`): the slot record; the layout held to the ledger as `heldOf` holds it; each
  change and every refusal; experience and peaks; the type; strengths and weaknesses; the request checks; the ops in
  the gate and the callable; the config; strength reading what a division writes; the lazy rules current and answering
  as the module does; the page drawing a base, sending each change with the revision and refusing before it asks; its
  ledger counters the server's; the stub gated; the tester tools' units the blueprints'.
- `test/ca-divisions-store.test.mjs` (`test:admin`), on the emulators: forming writes the record and seals the change,
  the counts unchanged; an older revision, a full base, a missing battalion refused with nothing written; moving and
  disbanding; a record over the ledger held back; two changes at once from one revision, one through; a real region
  refused (`ca_off`), directly and through the callable; a test account in the Reach's own database alone.
- `test/forbidden-tools.test.mjs`: the units tool, sealed in the Reach's ledger only.
- `test/ca-base-e2e.mjs` (suite `ca-base`): after the base is a Camp, the tester tools build units, the Cities page
  shows them in its reserve, and a division is formed from two of its battalions; the server's record and the ledger
  entry checked in the Reach's database, nothing in the real world's.
- `test/ca-dark-e2e.mjs`: a real region follows no division, draws none and fetches neither lazy page.
