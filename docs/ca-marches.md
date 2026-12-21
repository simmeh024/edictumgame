# Marches

Operation Citadel Ares, part 1d (#825 and #827; ideas 139, 140, 141, 144, 145, 435, 458, 466, 467, 470 and 493 in the
private design document). Code:
`functions/ca-march-core.js` (the rules, which the game runs too), `functions/ca-march.js` (the server) and
`functions/ca-march-due.js` (the resolver's handlers).

An attack is a march. A division leaves its base, travels along a route hex by hex, and the battle is fought when it
arrives. #825 built the march itself: its route, its speed, the time it reaches each hex, and the time left worked out
again when the ground changes on the way. #827 added the rules: departure, with its readiness point and its place in the
conquest cap, where a march may pass, moves, recall, and what happens at arrival (see "The march rules" below). The rest
comes with the parts after it:

| What | Issue |
|---|---|
| Picking a division for a hex, with its travel time | #826 (1d-02) |
| The battle at arrival | #828 (1d-04) |
| Holding the hex, and supply by range | #831 (1d-07) |
| The march on the map | #836 (1d-12) |
| Friendly land and granted passage | #925 (1d-15) |

## Speed

A division marches at the pace of its **slowest unit**. Each unit's speed comes from its branch and tier, in hexes an hour.
The config gives the speeds for tiers I, V and X. The tiers between lie on a straight line.

| Branch | Tier I | Tier V | Tier X | Config |
|---|---|---|---|---|
| Infantry | 2 | 4 | 8 | `march.speed.infantry` |
| Artillery | 2 | 5 | 10 | `march.speed.artillery` |
| Tanks | 3 | 6 | 12 | `march.speed.tanks` |

For example, a tier I tank division 12 hexes from its target arrives in 4 hours, and a tier X one in 1 hour.

The tracks and the engine will add 5% a level once the Design Bureau's sections raise them (#815). Readiness grades add
nothing to speed yet.

## The ground

Each leg of the march takes the time of the hex it enters. The ground of each hex is one letter:

| Letter | Ground | Speed |
|---|---|---|
| `o` | your own land | ×1.5 by its roads (`march.road`); ×2 by rail with Rapid Mobilisation (`march.rail`) |
| `f` | a friendly nation's land (#925) | ×1.5, by its roads |
| `t` | a sea tunnel of yours, under the water | ×1.5, and no sea crossing |
| `e` | enemy land | ×1 |
| `h` | a hex held in the field (#831) | ×1 |
| `s` | shallow sea | ×1 |

**Water, until the navy comes (part 2).**

- A march crosses shallow sea only, never deep sea.
- It crosses at most `march.sea` hexes of shallow sea in a row (3, as an attack reaches across water today).
- A march that crossed water fights with today's sea-crossing penalty: 25% less strength, or none with a navy. The march
  records that it crossed (`sea`), and the battle (#828) applies the penalty.
- A sea tunnel the nation takes part in counts as a road under the water, whether its partner is a friend or an enemy:
  a shared tunnel closes only to enemies (idea 459).

**Whose land a hex is** is the game's to say. The game works it out from every nation's record (`territory()`), and the
server has no such map. So the server checks what it can read for itself, as it does for a military base:

- each hex is on the region's grid, next to the one before;
- the route starts at the division's base and ends on land;
- land is land and sea is sea, from the region's own map;
- the tunnels are the nation's own;
- the route is at most `march.max` hexes long (120).

It takes the rest from the game.

- Land made from shallow sea (reclaimed, by any nation) is taken as land.
- On deep sea, only the nation's own made land counts as land.

## Times, on the region clock

A march stores the time it reaches each hex. The Forbidden Reach's clock runs four times as fast (`regionMs`), so the same
march takes a quarter of the time there.

## When the ground changes

The ground can change on the way: a post, a crater, a flood, a hex changing hands. When it does, the resolver works out
the time left again (`marchAgain`):

- the hexes behind keep their times;
- the leg under way keeps the share of it already done;
- the rest is timed on the new ground;
- the march's arrival moves to the new time.

A feature that changes the ground calls `groundAdd` in its own transaction. That adds a due event of kind `ground`, at
once, with the hexes and their new letters (1 to 30). The resolver handles it in its turn, among the arrivals:

1. It asks for the region's arrivals whose routes cross any of those hexes. Each arrival's event carries its route
   (`d.h`), and the index `MARCH_INDEX` serves the question. It reads at most 200 of them.
2. It reads each one's march.
3. It works out the time left of each march still on its way.

In one run:

- An arrival due in the same run keeps its time: it arrives as it was timed.
- An arrival worked out again is never set before the run's own time, so a run never meets an event earlier than one it
  has handled.
- Two changes in one run both count. The second is worked out on the times the first gave (`ctx.state`).

**A hex changing hands** is seen from each march's own side (#827). `groundAdd(w, db, {reg, parts, own: {hex: nation},
now})` names the nation each hex passed to. For every march through it, the hex becomes its own land (`o`) when the
nation is the marcher, and another's (`e`) otherwise (`marchOwned`). When the hex is an attack's target, the target's
nation (`fo`) follows it, and the arrival decides what the attack does (below). One change may carry both: letters the
same for every march (`g`) and changes of hands (`own`), 30 hexes in all.

No feature changes the ground yet. The battles (#828), holding a hex (#831) and the posts (1f) will.

## The march rules

From #827 (ideas 144, 145, 458, 466, 467 and 470).

**Where a march may pass** (`marchRules`):

- your own land (`o`), hexes you hold (`h`), your sea tunnels (`t`) and shallow sea (`s`);
- the land of a nation you are at war with (`e`). The page names the nation of every enemy hex (`e: {hex: nation}`), at
  most 6 nations. The server reads each one's record and checks the war (`warOf`: declared by either side, not ended by
  peace both sides offered, by an offer left unanswered, or by a surrender);
- not friendly land (`f`) yet: granted passage comes with #925.

**What it is.** A march to a hex you hold is a **move**. A march to enemy land is an **attack**, and its last step starts
from a hex you hold, so its target borders your land (`ca_mar_border`). The fastest route keeps to that rule when it is
asked to (`marchRoute({…, last: MARCH_HOLD})`). A target in its days of grace (`shielded`) is refused, and so is a computer
nation's land until computer nations get armies (#810).

**Departure** (`caMarch`):

| | An attack | A move |
|---|---|---|
| Readiness | spends 1 point, counted at its base's speed on the region's clock (`ca_mar_ready` without one) | spends nothing |
| Conquest cap | takes a place (`ca_mar_cap` when full) | takes none |

- **The conquest cap** counts the hexes the nation's record says it took in the last 21 hours (`conqIn`, as the game's
  `conqCap` counts them) and the attacks holding a place (`cs`). The cap is today's: 28, 33 with a General Staff and 38
  with High Command (`conqCapOf`).
- **The division is away** (`mr`, the march's id, in the army record). It cannot march again (`ca_mar_away`), and its
  battalions cannot be moved, its division disbanded or its slots refitted until it is home (`ca_div_away`,
  `functions/ca-div-core.js`).
- A request drawn from an older revision of the army is refused (`ca_mar_stale`).

**Recall** (`caMarchBack`):

- A march on its way turns back; one arrived or stopped comes home from where it stands.
- It goes back the way it came, in the time it took to get there (`marchHome`). The division stays away until it is home.
- Before half the way (`marchShare` < 0.5, by hexes), half the readiness spent comes back, rounded up: the one point an
  attack spent. After half the way, none (`marchRefund`).
- Its place in the conquest cap is released.
- A march whose arrival time has passed cannot turn back before its battle (`ca_mar_late`).

**At arrival** (the resolver's `arrive`):

| The march | What happens |
|---|---|
| A move | It arrives (`st: in`). |
| An attack whose target is now yours | It becomes a move: it arrives, its place is released and its point comes back. |
| An attack whose target passed to a nation you are not at war with, or whose war is over | It stops on the last hex of its way that you hold (`st: stop`, `sc`), its place released and its point back. |
| Any other attack | It arrives (`st: in`), and the battle (#828) settles it. A loss releases its place in the cap. |
| A march on its way home | It is home (`st: home`), and its division is free again. |

**Interception.** A defending division that reaches the target before the attacker defends it dug in (`marchDugIn`).
The battle reads it (#828).

**Left for later:**

- Higher readiness grades travelling a little faster (idea 466).
- A hex on the way passing to a nation you are not at war with: the march goes on through it (only the target decides).
- Combined attacks (each division pays its point; the march arrives with its slowest unit) come with the campaign planner
  (part 2).

## Where it lives

In the database of whoever calls (`functions/db.js`). A Forbidden Reach test nation's marches are in the Reach's own database.

| Document | Holds | Read by | Written by |
|---|---|---|---|
| `caForces/{uid}/mar/{id}` | the march | that nation alone | the server |
| `caDue/{id}`, kind `arrive` | its arrival: `{reg, k, at, dep, t, u, x, d: {h}}` | nobody (admins) | the server |
| `caDue/{id}`, kind `ground` | a change of the ground: `{…, d: {g?: {hex: letter}, w?: {hex: nation}}}` | nobody (admins) | the server |
| `caForces/{uid}`, `div.{id}.mr` | the march a division is away on | that nation alone | the server |

A march's fields:

| Field | What |
|---|---|
| `div`, `b` | the division marching, and its base |
| `h` | the route: the hexes from the base's to the target |
| `g` | the ground of each hex, one letter each |
| `at` | when it reaches each hex; `at[0]` is when it set out (`dep`), the last when it arrives (`end`) |
| `sp`, `m` | its pace in hexes an hour, and the model of its slowest unit |
| `rp`, `rd`, `rl` | it had Rapid Mobilisation; the road and rail values it set out with, so a change of the config never retimes a march on its way |
| `sea` | it crosses water (the sea-crossing penalty, #828) |
| `due` | its arrival's due event |
| `st` | `go` on its way, `in` arrived (`ar`: when), `stop` stopped on `h[sc]`, `back` on its way home (`bk`: when it turned, `hm`: when it is home), `home` home again |
| `k`, `to`, `fo` | `at` an attack or `mv` a move; its target; the target's nation (an attack's) |
| `pt`, `cs`, `gv` | the readiness points it spent; it holds a place in the conquest cap; the points given back |
| `cv`, `rt` | the config's version it set out with; how many times the ground has retimed it |
| `v`, `t`, `reg` | the forces' own (`functions/ca-forces.js`) |

**The map.** The server checks a route against the region's land (`ca-base-land.json`) and its shallow sea
(`ca-march-sea.json`). `tools/build-civic.mjs` writes both from the game's own map generator, and CI checks they are
current (`node tools/build-civic.mjs --check`). The shallow sea is read on the first march only (about 650 KB for every
region).

## The gate

Everything is refused (`ca_off`) outside the Forbidden Reach while `ca1` is off:

- the ops `caMarch` and `caMarchBack` are `ca1`'s (`functions/ca-gate.js` `CA_OPS`, and the page's list in
  `game/parts/js/0190-regions-after-load.js`): the callable refuses them;
- `marchStart` writes through the forces (`forcesSet`) and the resolver (`dueAdd`), and both refuse it;
- `groundAdd` adds through the resolver;
- the handlers run only in the resolver, which refuses a run.

## For a builder

**Setting a march out**, from a page (#826): `civic({op: 'caMarch', rv, d, h, g, e})`, with the army record's revision,
the division, the route and its ground, and the nation of every enemy hex. A recall: `civic({op: 'caMarchBack', m})`. The
page can say beforehand what the server will refuse: `marchRules` and `marchCheck` are in its copy of the rules.

**The route** comes from the page: `marchRoute({from, to, cols, rows, groundOf, p, cfg, scale, last})` gives the fastest
one, by time, the same every time. `groundOf(c)` gives each hex's letter, or `''` where a march may not pass (`marchRules`
says where); for an attack, `last: MARCH_HOLD`.

**The ground changing**, in your transaction or batch: `groundAdd(w, db, { reg, parts, g: { [hex]: letter }, now })`, and
for hexes changing hands `groundAdd(w, db, { reg, parts, own: { [hex]: nation }, now })`.

**The battle** (#828) settles an attack that arrived (`st: in`, `k: at`): a loss sets `cs: false`, which frees its place in
the conquest cap; `marchDugIn` says whether a defender got there first.

**The game's copy.** The game has the same rules: `game/lazy/camarchcore.js`, written from `functions/ca-march-core.js`
with each model's branch and tier. After changing either file, run `node tools/ca-march-lazy.mjs`. The game lends it
nothing (`LZ_API.camarchcore`, `game/parts/js/2026-12-21-ca-marches.js`), and no page asks for it yet.

## Reads and writes

| What | Reads | Writes |
|---|---|---|
| A march set out | the nation's record, its army, its bases, its marches holding a place in the cap (1 query), its tunnels (1 query), and the record of each nation it crosses (at most 6) | 3: the march, its arrival and the army record |
| A march recalled | the march and the army record | 3 or 4: the march, its arrival called off, its coming home, and the army record when readiness comes back |
| A march arriving | the march and the army record, and for an attack both nations' records, beside the run's own | 1 or 2: the march, and the army record when readiness comes back or the division is home |
| A change of the ground | 1 query, plus 1 for each march whose route crosses it (at most 200) | 2 for each march retimed: the march and its arrival |

## Tests

- `test/ca-march.test.mjs` (in `test:fx`):
  - speeds by branch and tier, and the slowest unit's pace;
  - the ground's speeds, and the design's example (4 hours, and 1 at tier X);
  - times on the region clock;
  - the grid, against the game's own `genGeom`;
  - every refusal of a route: water, made land, tunnels;
  - the fastest route, by road where it pays;
  - the time left worked out again, with a property test over 400 random marches;
  - in the resolver, on a stand-in database: a march retimed and arriving at the new time; the other march untouched;
    one question by the hexes; an arrival in the same run left alone; two changes in one run; a bad change dropped;
  - the tunnels;
  - the gate;
  - the config's entries;
  - the game's copy current and equal to the server's;
  - the build's shallow sea.
- `test/ca-march-rules.test.mjs` (in `test:fx`), one test or more for every rule of #827:
  - where a march may pass, what it is, an attack's last step from a hex held, every enemy hex's nation;
  - the fastest route that keeps to it;
  - half the way, readiness back rounded up, the way home;
  - interception;
  - a change of hands from each march's side;
  - departure: the point spent at the base's speed, the division away, a move spending nothing; the wars, the grace,
    computer nations, every refusal;
  - the conquest cap with the hexes taken and the attacks on their way, released on a recall and on a loss;
  - recall before and after half the way, home and free again, and arrived or stopped marches coming home;
  - arrival: at war, the war over (a stop), the target yours (a move), the target another's;
  - a division away left as it is by the division changes;
  - the gate, and the ops' registration.
- `test/ca-march-store.test.mjs` (in `test:admin`), on the emulators:
  - in the Reach's own database: a march set out, the ground changed ahead of it, the march retimed through the index's
    question, the other march untouched, and both arriving at their times;
  - an arrival left over refused;
  - a real region refused while `ca1` is off and taken once it is on, in `(default)` alone;
  - through the civic callable for a Reach test account: an attack and a move set out, a recall with its point back, the
    march home and its division free, all in the Reach's database; a real region's nation refused.
