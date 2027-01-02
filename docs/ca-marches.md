# Marches

Operation Citadel Ares, part 1d (#825, #827, #828, #829 and #831; ideas 107, 139, 140, 141, 142, 144, 145, 150, 431, 435,
458, 463, 466, 467, 468, 470, 476 and 493 in the private design document). Code: `functions/ca-march-core.js` (the rules, which the game runs
too), `functions/ca-march.js` (the server), `functions/ca-march-due.js` (the resolver's handlers) and
`functions/ca-fight.js` (the battle at arrival).

An attack is a march. A division leaves its base, travels along a route hex by hex, and the battle is fought when it
arrives. #825 built the march itself: its route, its speed, the time it reaches each hex, and the time left worked out
again when the ground changes on the way. #827 added the rules: departure, with its readiness point and its place in the
conquest cap, where a march may pass, moves, recall, and what happens at arrival (see "The march rules" below). #828 fights
the battle at arrival, and #829 picks who defends: the best division in range, or the Home Guard (see "The battle at
arrival"). #831 lets the winner hold the hex, attack on from there or go home, and adds supply by range (see "Holding the
hex"). #830 set what a battle costs and teaches ([docs/ca-losses.md](ca-losses.md)). #836 shows a nation its own marches and
divisions on the World map (see "On the map"). The rest comes with the parts after it:

| What | Issue |
|---|---|
| Picking a division for a hex, with its travel time and its odds | #826 (1d-02), in [ca-odds.md](ca-odds.md) |
| Fuel, ammunition and cut supply lines | part 2 |
| The battle pop-up | #834, in [ca-battle-report.md](ca-battle-report.md) |
| While you were away | #835 |
| A hostile march on the map, for the nation it is coming to | #859, in [ca-warnings.md](ca-warnings.md) › On the page |
| A march on the map of a defence pact | #885 |
| Passage granted by a nation that is no friend | #927, in [ca-passage.md](ca-passage.md) |
| Passing without it | a later part |
| Marking a nation as an enemy, which closes its land to you and yours to it | #926 |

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
| `f` | a friendly nation's land (#925), or land its nation let you over (#927) | ×1.5, by its roads |
| `t` | a sea tunnel of yours, under the water | ×1.5, and no sea crossing |
| `e` | enemy land | ×1 |
| `h` | a hex a division of yours holds in the field, which is not your land (#831) | ×1 |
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
- the route starts at the division's base, or at the hex it stands on in the field (#831), and ends on land;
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

A battle won whose land passes adds one (#831): the hex becomes the winner's for every march through it. The posts (1f)
will add theirs.

## The march rules

From #827 (ideas 144, 145, 458, 466, 467 and 470).

**Where a march may pass** (`marchRules`):

- your own land (`o`), hexes your divisions hold in the field (`h`), your sea tunnels (`t`) and shallow sea (`s`). The
  server checks that a division holds each `h` hex (`ca_mar_hold`);
- the land of a nation you are at war with (`e`). The page names the nation of every enemy hex (`e: {hex: nation}`), at
  most 6 nations. The server reads each one's record and checks the war (`warOf`: declared by either side, not ended by
  peace both sides offered, by an offer left unanswered, or by a surrender);
- not land whose owner has lost as much as a day may cost it: `ca_mar_full`, with until when ([ca-caps.md](ca-caps.md), #849). Land won back,
  a raid and an attack on a base set out all the same;
- not a nation too small to attack, or new, in a war the server never let start: `ca_mar_small` and `ca_mar_new` (#839,
  [ca-power.md](ca-power.md)). A war that started legally, or that the other side declared, is marched on whatever the
  two nations become;
- not the land of a nation it declared war on without a casus belli, for the first 12 hours of that war: `ca_mar_bare`, with
  `until` (#843, [ca-undeclared.md](ca-undeclared.md)). An enemy division on its own land may still be fought;
- friendly land (`f`), which a march only passes through: the page names the nation of every friendly hex
  (`f: {hex: nation}`), at most 6 nations, and the server checks that each is a friend, or let you over those
  hexes: `ca_mar_over`, with `until`, when it let you but the time is up before the division is off that land (#927). See "Passage".

**What it is.** A march to a hex you hold is a **move**. A march to enemy land is an **attack**, and its last step starts
from a hex you hold, so its target borders your land (`ca_mar_border`). The fastest route keeps to that rule when it is
asked to (`marchRoute({…, last: MARCH_HOLD})`). A target in its days of grace (`shielded`) is refused. A computer nation's
land is marched on like a player's ([ca-npc-armies.md](ca-npc-armies.md), #810); one that keeps no army is refused
(`ca_mar_npc`).

**Departure** (`caMarch`):

| | An attack | A move |
|---|---|---|
| Readiness | spends 1 point, counted at its base's speed on the region's clock (`ca_mar_ready` without one) | spends nothing |
| Conquest cap | takes a place (`ca_mar_cap` when full) | takes none |

- **The conquest cap** counts the hexes the nation's record says it took in the last 21 hours (`conqIn`, as the game's
  `conqCap` counts them) and the attacks holding a place (`cs`). The cap is today's: 28, 33 with a General Staff and 38
  with High Command (`conqCapOf`), or with a Staff HQ that counts as one (#808).
- **The division is away** (`mr`, the march's id, in the army record). It cannot march again while it is on its way
  (`ca_mar_away`); one standing on a hex may march on from there (#831, "Holding the hex"). Its
  battalions cannot be moved, and it cannot be disbanded or its slots refitted, until it is home (`ca_div_away`,
  `functions/ca-div-core.js`).
- **A division with a battalion in refit**, or waiting for a refit bay, cannot set out (`ca_mar_refit`, #821,
  `docs/ca-refits.md`). Its owner can call the refit off.
- **A division in a drill** cannot set out until it is over (`ca_mar_drill`, #805, `docs/ca-drills.md`).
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
| A move | It arrives (`st: in`). Onto a hex a division of yours holds, it holds it too. When an enemy division has taken the hex, or it was held and nobody of yours holds it now, it stops on the last hex of its way that you hold (`st: stop`); no battle. |
| An attack whose target is now yours, or held by a division of yours | It becomes a move: it arrives, its place is released and its point comes back. |
| An attack whose target passed to a nation you are not at war with, or whose war is over | It stops on the last hex of its way that you hold (`st: stop`, `sc`), its place released and its point back. |
| Any other attack | It fights its battle there and then (#828, below). |
| A march on its way home | It is home (`st: home`), and its division is free again. |

**Interception.** A defending division that reaches the target before the attacker defends it dug in (`marchDugIn`).
The battle reads it (#828, below).

**Left for later:**

- Higher readiness grades travelling a little faster (idea 466).
- A hex on the way passing to a nation you are not at war with: the march goes on through it (only the target decides).
- Combined attacks (each division pays its point; the march arrives with its slowest unit) come with the campaign planner
  (part 2).

## Passage

From #925 (ideas 679, 681, 682 and 692). A nation can march anywhere its armies may go, and the land of a friend is open to
them.

**Who is a friend.** A nation is friendly while both hold a seat in the same alliance, of any type: defence, trade, culture or
research (`allyOf/{id}.s`). A seat a nation only waits for does not count. Two nations at war with each other are no friends,
whatever they share. A computer nation in the alliance is a friend like any other.

**The map of where a nation's armies may go** (`passMap`, `PASS_KINDS`) is one function for the page's planner:

| Kind | Which hexes | Letter |
|---|---|---|
| `own` | the nation's own land | `o` |
| `held` | a hex its division holds in the field | `h` |
| `war` | the land of a nation at war with it, once marches may set out in that war | `e` |
| `friend` | the land of a nation it shares an alliance with | `f` |
| `grant` | the hexes a nation let it over, for as long as it did (#927, [ca-passage.md](ca-passage.md)) | `f` |
| `shut` | any other nation's land, and an enemy's in a ceasefire | closed |
| `free` | nobody's land and the sea; shallow sea is crossed as ever | closed |

A war comes before a friendship: nobody passes as a friend through the land of a nation it is at war with.

**On friendly land** a march goes at the speed of the host's roads, as on its own. It never fights, takes a hex, ends
(`ca_mar_stay`) or stops there. An attack still sets out from a hex the nation holds itself (`ca_mar_border`), so a hex that
only borders a friend's land cannot be attacked from there.

**At departure** the server checks every host in the same transaction (`passShut` in `functions/ca-pass.js`), and refuses the
march when one is no friend (`ca_mar_friend`, with whose land it is in `d`). What it finds holds for the whole march: one that has
set out goes on, and comes home, through the land of a nation that is a friend no more. Nobody is stranded. Land a nation was let
over for a time is another matter: when that time is over, what is still there clears it ([ca-passage.md](ca-passage.md) › How it ends).

**The host's line.** The march keeps its stretches of friendly land (`fr`), and a due event of kind `pass` waits for the first of
them. When the army is there, its host gets a line, and the event for the next stretch is added:
`caForces/{host}/pas/{nation}` with whose army it is (`f`), since when it is there (`a`), until when (`x`) and the ids of the
marches (`m`).

- There is one document a nation: two divisions there together are one line, until the last of them is off the land. A later
  passing takes the place of the one before.
- The host is not told where the army goes, or what it is. Only the way out has a line; the way home has none. A march that turns
  back while it is on the land leaves the line as it was.
- A march that turned back before it was there leaves no line. One held up by a pause or slower ground has its line when it is
  there.
- On the host's page (`game/parts/js/2027-01-13-ca-passage.js`) it is a line in the notices, kept for 3 days, that adds nothing to
  the bell's number and is pushed to nobody, and a line under the World map while the army is there. With `gr` (#927) the army is there
  because the host let it, and the line says so.

**Around closed land.** The planner ([ca-odds.md](ca-odds.md)) always offers the fastest way that is open. `passAsk` works out what
closed land costs: it asks for the fastest way again with the closed land open, and says whose land that way crosses and how much
sooner it is. Where one nation's land alone saves time, that nation is named, the one that saves the most; otherwise every nation
in the way. The planner then says how much longer the way round takes, and offers "Go to war with Zatra too?". The button opens
the declaration of war that nation's own box offers, with all its rules. Beside it, "Ask Zatra for passage…" opens the private room for the
hexes of the straight way (`passAsk`'s `hx`), where that nation can be asked ([ca-passage.md](ca-passage.md)). The declaration is offered:

- when the way round takes at least a tenth longer, or there is no way round;
- only for a nation this one could declare war on now: not under a truce, with too few people, or in a pause of the wars. Its
  war box says so, and is read only of the nations a way turns out to cross, as reading it can ask the server how strong they are
  ([ca-power.md](ca-power.md)). Land with no way to war for it counts as closed for good, and the way is looked for again.

## Range

From #829 (idea 468: "a range table stands beside the speeds"). A division reaches the hexes within its range of its
base, and defends them. The range is in hexes, by branch and tier, like the speeds: the config's `march.range.<branch>`,
given for tiers I, V and X and on a straight line between them. A division reaches as far as its shortest-ranged unit
(`marchRange`).

| Branch | Tier I | Tier V | Tier X |
|---|---|---|---|
| Infantry | 12 | 24 | 48 |
| Artillery | 12 | 30 | 60 |
| Tanks | 18 | 36 | 72 |

*Defaults: six hours of marching at the speeds above, set in the portal.* Hexes are counted as a march goes, on the grid
and never over the map's east edge to the west (`marchDist`; the map's own `hexDistIn` wraps). There is no hard limit to
an attack (idea 468). Beyond its range a division is out of supply ("Supply by range", below).

## The battle at arrival

From #828 and #829 (ideas 107, 150, 431, 463 and 476; 89, 90, 275, 440 and 469). When an attack arrives at war, the
resolver fights its battle in the same transaction (`functions/ca-fight.js`, called by the `arrive` handler), whoever is
online:

1. **Strength** comes from the server's army ledger and designs alone (`armyNow`, [docs/ca-strength.md](ca-strength.md)):
   the attacking division's battalions, and the defender's.
2. **Who defends** (#829). The defender's divisions defend on their own, offline too, and spend no readiness:
   - **who may** (`defendersOf`): each division with units that is at home (not away on a march) with its base in range
     of the hex (see "Range"), and each division whose move reached the hex before the attack (interception), dug in,
     wherever its base is. A hex a division holds in the field is defended by that division ("Holding the hex", below);
   - **one battle a tick** (idea 469): a division that defended rests for one tick, five minutes on the region clock
     (`DEF_REST`; the Reach's 75 seconds), so a second hex in that tick gets the next-best division, or the Home Guard.
     The army record keeps when it last defended (`div.{id}.df`);
   - **the best of them** defends: each is weighed against this very attack on this hex, dug in if it is (counters
     weigh each side by the other's mix, so the measure is the defence's strength over the attack's). Ties: one dug in,
     then by id;
   - **the Home Guard** (ideas 90, 275 and 440) defends instead only where it is stronger still: never both together.
     It is `guard.share` (half) of today's army, worked out live from the army number the nation's last save declared
     (`nations/{uid}.army`, as the referee reads it), in fresh tier I units as Muster Day counts them, whole, at least
     one. It is drawn with the nation's oldest models (the tier I blueprints, Mk 1), mixed as Muster Day mixes them
     (`muster.mix`). A nation whose divisions are all gone, or out of range, still defends;
   - with neither (a Home Guard share of 0), nobody: the attack has its highest chance (95%).
3. **The chance** is the battle formula's ([docs/ca-battle.md](ca-battle.md)), on the target's own ground:
   - the terrain (lowland, hills, mountains) and forest of the hex, from the game's own map (`ca-battle-ground.json`);
   - Mountain Troops halve the defender's terrain advantage, as today;
   - an attack that crossed water fights with 25% less strength, today's sea crossing until the navy comes (`SEA_SLOW`);
   - a defender dug in adds `battle.dig` to its ground bucket (*set in the portal*; nothing while it is unset);
   - an alert the defender's nation raised near the hex adds `alert.bonus` to it, for whoever defends ([ca-plan.md](ca-plan.md), #860);
   - an attack nobody saw coming, in its division's first battle since it left its base, adds `battle.surprise` to its
     situation bucket (#843, [docs/ca-undeclared.md](ca-undeclared.md); *set in the portal*; nothing while it is unset). The
     free border patrols see nearly every one ([docs/ca-warnings.md](ca-warnings.md), #856);
   - a side out of supply fights with `battle.supply` less, once ("Supply by range", below). Distance does nothing else.
4. **The dice** are rolled on the server, as the referee rolls today. The attacker wins when the roll is below its chance.
5. **The losses** (#830, [docs/ca-losses.md](ca-losses.md)) follow the odds: the winner loses 3% of its units at even odds,
   falling to 1% at a 90% chance and above; the loser 8 to 15%, more the surer the winner was. Whole units, the rest
   carried to the division's next battle. An attack on the Home Guard costs very little, whoever wins, and the Home Guard
   loses nothing. The crews are wounded or killed, and every battalion that fought gains experience.
   - Both sides' losses are sealed at once in their ledgers, naming the battle, and cut from their divisions
     (`lossesSeal`), the defender's while it is offline too. Both games show them as they show anything the server
     writes to their army.
   - Each army record goes one revision up.
6. **The winner's commander** banks a victory's merit (`cmd.win`, [docs/ca-commanders.md](ca-commanders.md)): the
   attacker's division on a win, the defending division's on a defence held (the Home Guard has none).
7. **The battle is kept** in `caBattles/{id}`, read by nobody but the admins: who fought where, the ground, the chance,
   the roll, who defended (a division, dug in or not, or the Home Guard), how many divisions might have, the Home
   Guard's own chance against the attack, each side's battalions and losses, which side was out of supply, and the
   config's version it was fought with (`cv`).

**After the battle:**

| | The march |
|---|---|
| Won | It holds the hex (`st: in`, `w: true`, `hd: true`), and its land passes or not ("Holding the hex", below). When it passes, its place in the cap becomes its conquest's: counted for 21 hours from the battle (`cw`), like a hex taken. Called back, it comes home the whole way. |
| Lost | It turns home the whole way, in the time it took (`st: back`, `w: false`), its place in the cap released. Its division is away until it is home. The defender's division stays where it is. |

**Numbers not set.** A battle whose numbers are not all set yet (`fightCfg(…).missing`) is put off an hour: the march
waits on its target and cannot be called back. `battle.spread`, `battle.dig` and `battle.surprise` never hold a battle up.

**Fought once.** The arrival's event is deleted in the battle's own transaction, so two runs of the resolver at once
fight it exactly once.

**On a base's hex** the base adds its own defence (`siege.fort`), and an attack that wins begins a siege: [ca-sieges.md](ca-sieges.md).

**Left for later:** the report of battles while away
(#835), and the post bonus (part 1f). Which hexes only the
Home Guard defends is a layer on the map ([docs/ca-warnings.md](ca-warnings.md) › The Home Guard layer, #856). A base on Fall back
lets its divisions go when an attack is seen, so they are not there to defend: [ca-plan.md](ca-plan.md) (#860).

## Holding the hex

From #831 (ideas 142 and 470). A division that wins its battle stands on the hex it took and **holds it in the field**
(`hd: true` on its march, `st: in`).

**The land.** The hex passes to the winner at once, as a conquest does today: the resolver seals it with the referee's key
(`sealConquest`, `functions/referee-key.js`), into the march (`cq`, `cw`). The winner's game puts it in the nation's record
the next time it is open (`cmrTake`, `game/parts/js/2026-12-21-ca-marches.js`), once, and from then on every map shows it.
The division only holds the hex, and the land stays its owner's, when (`landStays`, kept as `ls`):

| `ls` | Why |
|---|---|
| `raid` | the war is a raid: it takes no land |
| `border` | the border war it declared has taken its 12 hexes (`BORDER_CAP`, as the game counts them in the saved record) |
| `cap`, `city` | the hex is the owner's capital or a city of its: those fall only after a siege |
| `war` | the war was over, or its owner surrendered |
| `base` | an enemy base stands on it: the division besieges it, and the land waits for the final storm (#832, [ca-sieges.md](ca-sieges.md)) |
| `field` | the division beaten there held a third nation's land |
| `own` | it was the winner's own land all along: an enemy division stood on it |

Only land that passes takes a place in the conquest cap.

**Who holds what** is in `caHex/{region}_{hex}`, written and read by the server alone: the last nation whose division
took the hex, from whom, with which march, and whether the land passed. The map may still show the old owner until the
winner's game has saved the conquest, so the server never asks the page. A nation deleted takes its records with it (`forcesForget`).

**Defending it** (`defendersOf`):

- A held hex is defended by the division on it, dug in, and by nobody else: no other division, no Home Guard.
- While that division rests after a battle (one a tick), the nation's other divisions in range, or the Home Guard, defend.
- An attack on a held hex is fought with the nation whose division stands there. On the winner's side, an attack on its
  own land where an enemy division stands spends its point and takes no place in the cap (`ow`).
- When the hex is lost, every division of the loser on it turns home the way it came (`st: back`, `lh`). It loses nothing
  more than the battle cost.
- A hex that changes hands twice in one run is fought in the next run (`later: ['hold']`), on what the first left.

**From there** the division:

- **attacks on**, or moves on: `caMarch` with a route that starts at the hex it stands on. Its old march stays as a record
  (`on`: the march it went on with) and holds nothing any more. The rules are those of any departure. Its way home grows:
  `hb` is the time from the first hex of this march back to its base, over all the marches before it;
- **is ordered home** (`caMarchBack`): the whole way it came. It gives the hex up; land that passed stays the nation's;
- **stays**. Nothing calls it back.

A second attack or move onto a hex you hold joins the division there. Both hold it; the best of them defends.

## Supply by range

From #831 (idea 468). A division on a hex beyond its range from **its own base** (`marchRange`, "Range" above; in
straight hexes, `marchDist`) is **out of supply**: it fights with `battle.supply` less strength (*set in the portal*),
counted once whatever the cause. It is checked when the battle is fought, for the attacker and for the defender on its
hex (`marchSupply`, `oa` and `od` on the battle). A division whose base is gone is out of supply everywhere. A defender
at home is always in supply: it only defends in range. Fuel, ammunition and cut supply lines come in part 2.

**On the division's card** (Cities page, `fieldHTML` in `game/lazy/cadivs.js`):

- where it is: on its way (and when it is there), holding a hex, stopped, or going home;
- its supply: in supply or out of it, with the hexes from its base, its range and what being out costs. At its base: how
  far it reaches;
- **Order home**, asked once more before it is sent. A march on its way can be turned back there too.

Choosing a target, or a way on from the held hex, is on the World map: [ca-odds.md](ca-odds.md) (#826).

## On the map

A nation sees its own marches and divisions on the World map (#836). Nobody else sees any of it. It is not
drawn on a nation's page, a small map, a poster or anything else a player can share.

| What | On the map |
|---|---|
| An attack | a line from the base over its route, with a filled point at the target |
| A move | the same, with an open point |
| A march going home | a dashed line from where it turned to its base, with an open point |
| The way it has done | the same line, faded |
| When it is there | at the arrow's end: "Attacks 14:32 · 12 min", "Arrives", "Home". Zoomed out, the time alone |
| A division on its way | a marker on the line, where it is by the clock |
| Divisions at a base | one marker beside the base |
| A division holding a hex, or stopped on one | a marker on the hex |

A marker has the division's number ("1st"), or how many there are ("×3"), and a band in the nation's colour. Zoomed out it
has no writing.

- **Several marches on one road** run side by side, whichever way they go.
- **No marker covers another**, a time, or the base it stands at. A time with no room is left out when zoomed out.
- **The map's edge**: the globe's second turn shows the arrows and markers too. A route never crosses the edge.
- **A march that had marched on from the field** goes home over its last route, then in a straight line to its base: its
  record keeps the time of the earlier part, not the hexes.
- **The clock**: nothing on it moves by itself. The map is drawn again once a minute, and as the nation's marches or its
  army change, once the player has let go of the map.
- **The map's War switch** hides the arrows and markers. The words stay.
- **In words**: the panel beside the map lists the divisions in the field, and those of the hex that is chosen, with a
  Show button for each. Hovering a hex says it too.

It reads nothing new: it draws what the page already follows for the division cards (`ca.marches`, `ca.army`, `ca.bases`).
The drawing is a lazy page, `game/lazy/camarchmap.js`, fetched once the nation has a division or a march. The hooks into
the map are in `game/parts/js/2026-12-23-ca-march-map.js`: two layers of the kind `main`, the key, the hover and the
panel. An admin observing a region, or in a player view, sees none.

## Where it lives

In the database of whoever calls (`functions/db.js`). A Forbidden Reach test nation's marches are in the Reach's own database.

| Document | Holds | Read by | Written by |
|---|---|---|---|
| `caForces/{uid}/mar/{id}` | the march | that nation alone | the server |
| `caDue/{id}`, kind `arrive` | its arrival: `{reg, k, at, dep, t, u, x, d: {h, wn?}}` (`wn`: whether an attack was seen on its way, [docs/ca-warnings.md](ca-warnings.md)) | nobody (admins) | the server |
| `caDue/{id}`, kind `ground` | a change of the ground: `{…, d: {g?: {hex: letter}, w?: {hex: nation}}}` | nobody (admins) | the server |
| `caForces/{uid}`, `div.{id}.mr` | the march a division is away on | that nation alone | the server |
| `caBattles/{id}` | a battle at arrival: `{reg, t, c, a, d, x, ad, dd, dug, hg, gp, nd, p, roll, win, sa, sd, g, sea, mt, cv, ua, ud, lost: {a, d}, oa, od, ls?, sn?}` (`dd` '' and `hg` true for the Home Guard; `nd` the divisions that might have defended; `oa`, `od` out of supply; `ls` on a win, why the land stayed, `''` when it passed) | nobody (admins) | the server |
| `caHex/{region}_{hex}` | who holds a hex in the field: `{reg, c, u, d, m, t, ps}` (`u` who took it, `d` from whom, `m` the march, `ps` its land passed) (#831) | nobody | the server |
| `caForces/{uid}`, `div.{id}.df` | when a division last defended (one battle a tick) | that nation alone | the server |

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
| `st` | `go` on its way, `in` arrived (`ar`: when; after a battle won, holding the hex), `stop` stopped on `h[sc]`, `back` on its way home (`bk`: when it turned, `hm`: when it is home; after a recall, a battle lost or its held hex lost), `home` home again, `on` marched on from where it stood |
| `k`, `to`, `fo` | `at` an attack or `mv` a move; its target; the target's nation (an attack's) |
| `pt`, `cs`, `gv` | the readiness points it spent; it holds a place in the conquest cap; the points given back |
| `bt`, `w`, `p`, `cw` | its battle (`caBattles/{bt}`); it won; its chance; when it won land (its conquest in the cap for 21 hours) |
| `hd`, `cq`, `ls`, `lh` | it holds its target in the field; the conquest the referee sealed (`{c, t, d, s, s2}`); why the land stayed its owner's (`full`: its owner had lost all a day may cost it); when it lost the hex (#831) |
| `fu` | it stopped because its target's owner could lose no more land: until when ([ca-caps.md](ca-caps.md), #849) |
| `fr` | the friendly land it passes through (#925): `[{u, i, j}]`, its host and the first and last hex of each stretch, by their place in `h`; `gr` the request its host granted (#927) |
| `cb`, `sb` | why it turned or stops short, when that is not its player's doing: `pass`, the passage it went by is over (#927); the hex of its way it goes back to, when that is not its base |
| `hb`, `ow` | the way home before this march's first hex, for one that set out from the field; an attack on its own land (#831) |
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
- the handlers run only in the resolver, which refuses a run;
- the map draws and fetches nothing (`cmmHere`), and its key has no entry for it.

## For a builder

**Setting a march out**, from a page (#826): `civic({op: 'caMarch', rv, d, h, g, e})`, with the army record's revision,
the division, the route and its ground, and the nation of every enemy hex. A division in the field sets out from the hex
it stands on (`marchAt`). A recall, or home from a held hex: `civic({op: 'caMarchBack', m})`. The
page can say beforehand what the server will refuse: `marchRules` and `marchCheck` are in its copy of the rules.

**The route** comes from the page: `marchRoute({from, to, cols, rows, groundOf, p, cfg, scale, last})` gives the fastest
one, by time, the same every time. `groundOf(c)` gives each hex's letter, or `''` where a march may not pass (`marchRules`
says where); for an attack, `last: MARCH_HOLD`.

**The ground changing**, in your transaction or batch: `groundAdd(w, db, { reg, parts, g: { [hex]: letter }, now })`, and
for hexes changing hands `groundAdd(w, db, { reg, parts, own: { [hex]: nation }, now })`.

**The battle** (#828) is fought in the `arrive` handler (`fightAt`). Who may defend is `defendersOf`, the Home Guard
`guardUnits`, the choice and the battle `fightOut`, all in `functions/ca-fight.js`; the losses are
`lossesOf` with `lossRates` in `functions/ca-loss-core.js`. A division's range is `marchRange` and the hexes to its base
`marchDist` (`functions/ca-march-core.js`, the game's copy too). A handler adds a due event of its
own through `ctx.add(tx, {k, at, dep, u, x})`. In a test, `resolveRun` and `resolveRegion` take the config (`conf`) and
the dice (`dice`); the callable and the tick never pass them.

**The game's copy.** The game has the same rules: `game/lazy/camarchcore.js`, written from `functions/ca-march-core.js`
with each model's branch and tier. After changing either file, run `node tools/ca-march-lazy.mjs`. The game lends it
nothing (`LZ_API.camarchcore`, `game/parts/js/2026-12-21-ca-marches.js`). The division cards ask for it (#831).

**The nation's marches on the page.** `CMR.all` is the nation's marches that are not over, by id (listener `ca.marches`,
`docs/initium-maxima/listeners.md`). The page asks the server for a battle or a homecoming when it falls due (`cmrDue`),
once every 30 seconds at most, and the resolver's own tick fights it otherwise.

## Reads and writes

| What | Reads | Writes |
|---|---|---|
| A march set out | the nation's record, its army, its bases, its marches holding a place in the cap (1 query), its tunnels (1 query), who holds the target, its marches holding a hex (1 query, only with an `h` hex on the way), and the record of each nation it crosses (at most 6); for each host (at most 6) its record, its seats and the war between the two, and the nation's own seats (#925) | 3: the march, its arrival and the army record; 4 when it marches on from the field; 1 more for the first stretch of friendly land |
| An army comes onto friendly land (#925) | the march, and the host's line | 1 or 2: the line, and the event for the next stretch |
| A march recalled | the march and the army record | 3 or 4: the march, its arrival called off, its coming home, and the army record when readiness comes back |
| A march arriving | the march and the army record, and for an attack both nations' records, beside the run's own | 1 or 2: the march, and the army record when readiness comes back or the division is home |
| A battle at arrival | beside the above: who holds the hex, both nations' ledger heads, army records and designs held (once a run), the defender's army number (the same read), its marches to the target (1 query, at most 20), its bases (1 query) and the attacker's base | the march, both ledgers (head and page), both army records, the battle, and for a loss the way home; for a win who holds the hex, a change of the ground when the land passes, and 2 for each division of the loser that turns home; against the Home Guard, nothing of the defender's |
| A change of the ground | 1 query, plus 1 for each march whose route crosses it (at most 200) | 2 for each march retimed: the march and its arrival |
| The World map's arrows and markers (#836) | 0 | 0 |
| The Cities page, where `ca1` is on | 1 listener (the marches not over) and 1 query a load (the hexes won since the record's mark) | 0; a hex taken goes with the nation's own save |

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
- `test/ca-passage.test.mjs` (in `test:fx`), passage (#925): the passability map, routes around closed land and what they cost,
  who is a friend, the refusals, the host's line with a pause, slower ground, a recall and a computer nation, and the host's
  page. The planner's half is in `test/ca-send.test.mjs`; `test/ca-passage-e2e.mjs` (`npm run test:ca-passage`) plays it in real
  pages.
- `test/ca-battles.test.mjs` (in `test:fx`), the battle at arrival (#828) and who defends (#829):
  - the ground of a battle against the game's own map, every region, and its grid the bases';
  - the numbers, the Home Guard's, the ranges, and digging in optional;
  - range: by the shortest-ranged unit, by tier; the distance against the steps of a march, every pair of a small grid;
  - who may defend: in range of its base, away, empty, dug in, a move it left, rested or not;
  - the Home Guard: half of today's army, whole units, at least one, the oldest models;
  - the battle: the sea crossing, digging in, Mountain Troops, the ground, nobody defending; the strongest defence
    against this attack on every ground, the Home Guard only where stronger, its losses, ties;
  - in the resolver with real ledgers: a won and a lost battle, both sides' losses sealed at once (the defender
    offline), merit, the march told, the battle kept with its numbers' version, fought once, put off while numbers are
    missing; the Home Guard where no division is in range, where none is left, and where it is stronger; one battle a
    tick, the next-best division, then the Home Guard, then the best again, one chain of seals; interception dug in,
    out of range and weighed with its bonus; the last battle kept through a change of divisions;
  - the gate, and no client reading the battles.
- `test/ca-hold.test.mjs` (in `test:fx`), holding the hex and supply (#831):
  - range and the one penalty, for the attacker and the defender, counted once;
  - which division defends a held hex, resting or not, and no Home Guard beside it;
  - every reason the land stays its owner's;
  - in the resolver with real ledgers: a win holds the hex with a conquest that checks against the referee's key; it
    marches on and comes home the whole way; the hex lost, retaken, joined, and changing hands within one run;
  - the division's card: its supply, where it is, Order home; and the page's part: each hex taken in the record once.
- `test/ca-march-store.test.mjs` (in `test:admin`), on the emulators:
  - in the Reach's own database: a march set out, the ground changed ahead of it, the march retimed through the index's
    question, the other march untouched, and both arriving at their times;
  - an arrival left over refused;
  - a real region refused while `ca1` is off and taken once it is on, in `(default)` alone;
  - a battle at arrival: two runs at once fight it exactly once, the offline defender's division in range of its base
    defends, its losses sealed in its ledger and division, nothing in `(default)`; the hex won is held, its conquest
    checks against the Reach's public key, and its change of hands is told to the marches through it;
  - through the civic callable for a Reach test account: an attack and a move set out, a recall with its point back, the
    march home and its division free, all in the Reach's database; a real region's nation refused.
- `test/ca-march-map.test.mjs` (in `test:fx`), the map (#836):
  - the way out and the way home by the clock, one that turned halfway, and records with something missing;
  - marches on one road side by side, over 60 random sets;
  - what a picture draws, near and far, at the map's edge and off the screen; no marker over another or over its base;
  - the panel's and the hover's words;
  - the gate, the War switch, the World map alone, and nothing read or sent.
- `test/ca-march-map-e2e.mjs` (`npm run test:ca-march-map`), in a real game page in the Reach: a division sets out and its
  arrow is on the open map at once; an attack and a march home beside it; called back; standing on a hex; dark, and at phone
  width. A second tester sees none of it, and every document that names a march or a division is closed to them.
- `test/ca-forces-rules.test.mjs` (`npm run test:rules`): no other player reads a march, or which hex a division holds.
- `test/ca-hold-e2e.mjs` (`npm run test:ca-hold`), in a real game page in the Reach: a division wins an enemy's border
  hex, the map and the record show it, the card shows it held, in supply and out of it, and Order home brings it back; at
  phone width.
