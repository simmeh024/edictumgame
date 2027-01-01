# Operation Citadel Ares: the specification

Written by `node tools/ca-spec.mjs`; do not edit by hand (#787, ideas 496 and 438). Every number here is set in one
place and only shown here: the balance numbers in `functions/ca-config.json`, the models in `functions/ca-models.json`,
the Muster Day formula in `functions/ca-muster.js`, and today's army in the game's own source. Run it again after a
change to any of them; CI fails when this file is not current.

**The values shown** are the defaults in this public repository. A number an admin changed in the portal (Numbers ›
Citadel Ares numbers) shows there, not here. A number players must not see reads *held back from players*, and is
never written here. A number with no default reads *set in the portal*: the owner types it there.

**Signed off by the owner on 18 December 2026:** the Muster Day formula (section 1) and the names of the tier I–III models
(section 2).

## 1. Muster Day: today's army becomes units

**Today.** A nation's army is one number, shown as brigades: the army number × 10, rounded, and at least 1. Every
attack uses the whole army. A nation holds 14 readiness points (18 with the Army Reserve), and one comes back every
15 minutes (10 with Rapid Mobilisation). A hex is defended by the whole army too.

**The formula.** When part 1 goes live, the server musters every nation at once: players, computer nations and quit
nations (idea 437), from the army number its last save declared, the one the referee uses today. For a nation of
*B* brigades:

1. **Units.** It gets *B* × 1 (`muster.perBrigade`) tier I units, rounded up, and never fewer than one for each
   division. Strength is counted in fresh tier I units here, so its units together are at least as strong as its army
   today, whatever tier I's base rating is in the battle formula.
2. **The mix.** In every 3 units, 2 Bolt-action rifles (Small Arms Design Office) and 1 Landship
   (Tank Design Office), `muster.mix`, rounded to the nearest unit.
3. **Divisions.** The units are dealt out between 2 divisions (`muster.divisions`) like cards, so they differ by one
   unit at most and each holds the mix as nearly as its size allows. The first takes any unit left over and becomes
   the nation's Guard. They stand at the nation's first base, which is free (#807); mustered battalions are not held
   to the slot caps.
4. **Readiness.** Every mustered division starts at grade V (`muster.grade`): 8 points, one back every 12 minutes
   (section 3). The Army Reserve adds 1 point to each (`ready.reserve`), and Rapid Mobilisation makes the wait
   20% shorter (`ready.rapid`).
5. **Experience and morale.** The units start Green (`muster.exp`, ×1 in `strength.exp`), at a new base's morale (×1).
6. **The Home Guard.** It is not mustered. It defends at 50% of the army by today's formula (`guard.share`), worked out
   live (idea 440). A hex is defended by the stronger of the Home Guard and the best division in range, never both
   added together (#829).
7. **Keep or stand down.** Each nation is asked on Muster Day. Standing down disbands the mustered units and gives back
   100% (`muster.refund`) of their tier I prices; the Home Guard stays (#809).

### Worked examples

The answers of `functions/ca-muster.js`, which the muster itself runs (#807).

| Brigades today | Bolt-action rifles | Landships | Divisions (units each) | Strength, against today | Home Guard | Standing down gives back |
| ---: | ---: | ---: | --- | ---: | ---: | --- |
| 1 | 1 | 1 | 1 (Guard), 1 | 2, against 1 | 0.5 | 8.5 iron, 2 oil, 2.5 goods |
| 2 | 1 | 1 | 1 (Guard), 1 | 2, against 2 | 1 | 8.5 iron, 2 oil, 2.5 goods |
| 10 | 7 | 3 | 5 (Guard), 5 | 10, against 10 | 5 | 35.5 iron, 6 oil, 11.5 goods |
| 45 | 30 | 15 | 23 (Guard), 22 | 45, against 45 | 22.5 | 165 iron, 30 oil, 52.5 goods |
| 120 | 80 | 40 | 60 (Guard), 60 | 120, against 120 | 60 | 440 iron, 80 oil, 140 goods |
| 400 | 267 | 133 | 200 (Guard), 200 | 400, against 400 | 200 | 1,466 iron, 266 oil, 466.5 goods |
| 1,500 | 1,000 | 500 | 750 (Guard), 750 | 1,500, against 1,500 | 750 | 5,500 iron, 1,000 oil, 1,750 goods |

### Its promises

Checked by `functions/ca-muster.js`; the portal refuses numbers that break one (`musterProblems`).

- ✓ Strength: for every army from 1 to 10,000 brigades, the units together are at least as strong as the army today.
- ✓ Readiness: 2 divisions at grade V hold 16 points together, against today's 14.
- ✓ Readiness with the Army Reserve: 18 points, against today's 18.
- ✓ Points back: 2 divisions at grade V win back 10 points an hour together, against today's 4.
- ✓ Points back with Rapid Mobilisation: 12.5 an hour, against today's 6.

**Day one's odds, the reason for 2 divisions.** A mustered division meets an equal nation's Home Guard at
×1 its strength: as today, when a whole army met a whole army. This is no
promise, only the reason: more divisions would make the first day's attacks harder, fewer would hold fewer points.

## 2. The models of tiers I–III

Each design office builds one branch of the battle formula. Tier I has one model, the tutorial's; tier II has two,
offensive and defensive; tier III has three, offensive, balanced and defensive (idea 216). An offensive model attacks
harder and defends less well, a defensive one the other way round, and a balanced one neither; their sizes join the
config with the tier gate (#816). The names are the defaults: a nation may rename its own models (#867). The id
in brackets is the catalogue's, which a nation's designs are kept by.

### Small Arms Design Office

Branch: infantry (#812).

| Tier | Offensive | Balanced | Defensive |
| --- | --- | --- | --- |
| I | — | Bolt-action rifle (`boltRifle`) | — |
| II | Submachine gun (`subMachineGun`) | — | Light machine gun (`lightMachineGun`) |
| III | Assault rifle (`assaultRifle`) | Semi-automatic rifle (`semiAutoRifle`) | General-purpose machine gun (`gpMachineGun`) |

### Tank Design Office

Branch: tanks (#812).

| Tier | Offensive | Balanced | Defensive |
| --- | --- | --- | --- |
| I | — | Landship (`landship`) | — |
| II | Cavalry tank (`cavalryTank`) | — | Infantry tank (`infantryTank`) |
| III | Assault gun (`assaultGun`) | Medium tank (`mediumTank`) | Tank destroyer (`tankDestroyer`) |

### Artillery Design Office

Branch: artillery (#874).

| Tier | Offensive | Balanced | Defensive |
| --- | --- | --- | --- |
| I | — | Field gun (`fieldGun`) | — |
| II | Light howitzer (`lightHowitzer`) | — | Anti-tank gun (`antiTankGun`) |
| III | Rocket artillery (`rocketArtillery`) | Self-propelled howitzer (`spHowitzer`) | Anti-aircraft gun (`antiAircraftGun`) |

### Designs and the tier I blueprints

A nation's design of a model is one small record, written by the server alone (#796): its design office, tier and
model, its 6 section levels and its mark. The sections are 5 combat sections and self-defence, each from 0 (as drawn)
to 5 (gold). The mark starts at Mk 1 and rises by one with every level bought, to Mk 31 with every section at gold;
units keep the mark they were built at (idea 129).

Every nation holds, from the start, the tier I models of the Small Arms Design Office and the Tank Design Office as
blueprints at Mk 1: the Bolt-action rifle and the Landship. So units can be slotted before the Design Bureau opens,
and the tutorial becomes the first upgrade (idea 438).

Any other model is built in five design phases, the office's own, each paid in materials and sealed by the server
with its time (#814): a whole build takes 32 minutes at tier I, 3 hours at tier II and 6 hours at tier III, on the
region's clock (`phase.minutes.t1` to `phase.minutes.t3`), and costs `phase.units` units of the model,
a fifth for each phase. Every model builds side by side, and the finale (the Rollout, the Test firing) names the model.

A model the nation holds is upgraded one section level at a time, at once, and paid (#815). Each of its 30 levels
costs 12% more than the one before it, whichever section takes it (`section.step`), and the 30 together
`section.units` units of the model, with gold bars from tier III. The five combat sections at gold add
`battle.sections.cap` to the base rating, each level the same share of it. Self-defence spares a unit a share of
its losses (`section.losses`) and of its weaknesses (`section.weak`), and adds nothing to the rating.

## 3. Readiness grades

Each division has its own readiness (#802). A battle costs one point, and points come back one at a time at the speed
of the grade (`ready.points`, `ready.minutes`). The Army Reserve adds 1 point to every division, and Rapid
Mobilisation makes every wait 20% shorter.

| Grade | Points | One back every | With Rapid Mobilisation | What it needs |
| --- | ---: | ---: | ---: | --- |
| I | 3 | 30 min | 24 min | nothing |
| II | 4 | 25 min | 20 min | materials |
| III | 5 | 20 min | 16 min | a Drill Ground at its base |
| IV | 6 | 15 min | 12 min | a Training Range at a Fort |
| V | 8 | 12 min | 9.6 min | a Staff HQ, and gold |

## 4. Strength and the battle

A battalion's strength is its count × its model's base rating × its forces: experience × morale, at most
`battle.cap.forces` (*set in the portal*). The base rating is its tier's (`battle.tier.base`: *set in the portal*), raised by its
sections at most by `battle.sections.cap` (*set in the portal*). Only what the server's army ledger holds counts (#791).
Morale runs from ×0.85 at a base with morale 0 to ×1.1 at 100 (`strength.morale`). The odds of an attack stay
between 5% and 95% (`battle.odds.min`, `battle.odds.max`). The whole formula is in `docs/ca-battle.md`.

| Experience | Green | Trained | Veteran | Elite | Legendary |
| --- | ---: | ---: | ---: | ---: | ---: |
| Factor (`strength.exp`) | ×1 | ×1.05 | ×1.1 | ×1.2 | ×1.3 |

## 5. Prices and production

The prices of tanks and small arms, tiers I–III, and what a batch costs in hours of a typical nation's income, are in
the economy sheet (`docs/ca-economy.md`), written from the same config. Their keys are in section 6.

## 6. Every number

Each number of the config once, by part and key, with what it is and its issue.

### Citadel Ares R1: parts 0 and 1 (1a to 1f), with the pieces moved into it (`ca1`)

| Number | What it is | Value | Issue |
| --- | --- | --- | ---: |
| `alert.bonus` | What an alert adds to every defence in its area (ground bucket); no alert can be raised while unset | *set in the portal* | #860 |
| `alert.hours` | Hours of the region's own time an alert lasts once it is raised | 2 hours | #860 |
| `alert.price.iron` | Iron to raise the alert once | 40 iron | #860 |
| `alert.price.timber` | Timber to raise the alert once | 60 timber | #860 |
| `alert.reach` | How far round the hex the troops are coming to an alert covers | 3 hexes | #860 |
| `bases.gap` | Hexes a military base keeps from every other base, foreign ones too | 3 hexes | #797 |
| `bases.level.divisions` | Divisions a military base holds at each level: Outpost, Camp, Fort, Garrison, Command Base | 1, 2, 3, 4, 6 divisions | #798 |
| `bases.level.slots` | Building slots a military base has at each level, Outpost to Command Base (an Outpost's first factory is free) | 5, 6, 7, 8, 9 slots | #798 |
| `bases.popFor` | People a nation needs for its first, second, third… military base (General Staff and High Command add one each) | 10,000,000, 25,000,000, 50,000,000, 100,000,000 people | #798 |
| `bases.price.goods` | Goods to found a nation's first, second, third… military base (the last for any after it) | 25, 50, 80, 180, 340, 340 goods | #797 |
| `bases.price.iron` | Iron to found a nation's first, second, third… military base (the last for any after it) | 145, 195, 285, 450, 560, 560 iron | #797 |
| `bases.price.timber` | Timber to found a nation's first, second, third… military base (the last for any after it) | 225, 325, 450, 725, 1,050, 1,050 timber | #797 |
| `bases.up.gold` | Gold bars to raise a military base to Camp, Fort, Garrison and Command Base (gold from Fort) | 0, 2, 4, 8 gold bars | #798 |
| `bases.up.goods` | Goods to raise a military base to Camp, Fort, Garrison and Command Base | 35, 100, 250, 600 goods | #798 |
| `bases.up.hours` | Hours of the region's own time to raise a military base to Camp, Fort, Garrison and Command Base | 4, 8, 12, 18 hours | #798 |
| `bases.up.iron` | Iron to raise a military base to Camp, Fort, Garrison and Command Base | 195, 395, 860, 1,500 iron | #798 |
| `bases.up.timber` | Timber to raise a military base to Camp, Fort, Garrison and Command Base | 300, 650, 1,350, 2,450 timber | #798 |
| `battalion.max` | Units a battalion holds at most: infantry squads, tanks, artillery guns (mustered battalions may hold more) | 60, 40, 18 units | #800 |
| `battle.air.at` | The share of the air that counts as air superiority | *set in the portal* | #788 |
| `battle.air.bonus` | What air superiority adds to a land attack (support bucket) | *set in the portal* | #788 |
| `battle.bomb.max` | How much bombing lowers a defence at full effect | *set in the portal* | #788 |
| `battle.cap.forces` | Forces bucket: experience × morale × role of a battalion, at most | *set in the portal* | #788 |
| `battle.cap.ground` | Ground bucket, at most, before terrain: the defender's base, dig-in, interception, alert, posts, Orbital Defence | *set in the portal* | #788 |
| `battle.cap.situation` | Situation bucket, at most: surprise, combined attack, Prepare, weather, shore bombardment, counter-attack | *set in the portal* | #788 |
| `battle.cap.support` | Support bucket: air, artillery and ships, added together, at most | *set in the portal* | #788 |
| `battle.counter.artillery` | Artillery's counter against infantry, tanks, artillery, ships and planes, in that order | *set in the portal* | #788 |
| `battle.counter.infantry` | Infantry's counter against infantry, tanks, artillery, ships and planes, in that order | *set in the portal* | #788 |
| `battle.counter.planes` | Planes' counter against infantry, tanks, artillery, ships and planes, in that order | *set in the portal* | #788 |
| `battle.counter.ships` | Ships' counter against infantry, tanks, artillery, ships and planes, in that order | *set in the portal* | #788 |
| `battle.counter.tanks` | Tanks' counter against infantry, tanks, artillery, ships and planes, in that order | *set in the portal* | #788 |
| `battle.dig` | What digging in adds to a defence (ground bucket): a division that reached the hex first; nothing while unset | *set in the portal* | #828 |
| `battle.odds.max` | The highest chance an attack can have | 95% | #788 |
| `battle.odds.min` | The lowest chance an attack can have | 5% | #788 |
| `battle.sections.cap` | What a model's sections add to its base rating at most, Gold-Plated Specifications included | *set in the portal* | #788 |
| `battle.slow.floor` | A battalion's slowdowns together never go below | *set in the portal* | #788 |
| `battle.spread` | How far a battle may stray from the expected result | *held back from players* | #788 |
| `battle.supply` | What being out of supply costs, counted once whatever the cause | *set in the portal* | #788 |
| `battle.surprise` | What an attack nobody saw coming adds in its division's first battle (situation bucket); nothing while unset | *set in the portal* | #843 |
| `battle.terrain.artillery` | Artillery's strength on lowland, hills and mountains, and in forest, in that order | *set in the portal* | #788 |
| `battle.terrain.infantry` | Infantry's strength on lowland, hills and mountains, and in forest, in that order | *set in the portal* | #788 |
| `battle.terrain.planes` | Planes' strength on lowland, hills and mountains, and in forest, in that order | *set in the portal* | #788 |
| `battle.terrain.tanks` | Tanks' strength on lowland, hills and mountains, and in forest, in that order | *set in the portal* | #788 |
| `battle.tier.base` | A fresh model's base rating, tier I to X (a fully upgraded model must stay below the next tier's) | *set in the portal* | #788 |
| `bb.army` | Army strength the nation's Staff HQ adds, level I to V | 2.5%, 3%, 3.5%, 4%, 5% | #799 |
| `bb.cost.goods` | Goods for a base building at level I, II, III, IV and V | 10, 25, 50, 110, 220 goods | #799 |
| `bb.cost.iron` | Iron for a base building at level I, II, III, IV and V | 40, 80, 160, 300, 520 iron | #799 |
| `bb.cost.timber` | Timber for a base building at level I, II, III, IV and V | 60, 120, 240, 450, 800 timber | #799 |
| `bb.fast` | Share sooner readiness comes back at a base with a Drill Ground, level I to V | 20%, 22%, 24%, 27%, 30% | #799 |
| `bb.gold` | Gold bars for a base building at level I to V (gold from level III) | 0, 0, 1, 1, 2 gold bars | #799 |
| `bb.hold` | Loads of fuel, and of ammunition, a Depot stores, level I to V | 100, 200, 350, 550, 800 loads | #799 |
| `bb.hours` | Hours of the region's own time to build a base building's level I to V | 2, 3, 5, 8, 12 hours | #799 |
| `bb.lines` | Production lines of a Motor Pool or an Armoury, level I to V | 1, 1, 2, 2, 3 lines | #799 |
| `bb.room` | Soldiers the Barracks blocks of a base house, level I to V | 20,000, 40,000, 70,000, 110,000, 160,000 soldiers | #799 |
| `bb.save` | Share fewer dead in battle for divisions of a base with a Field Hospital, level I to V | 20%, 22%, 24%, 27%, 30% | #799 |
| `bb.xp` | Share more experience from drills at a base with a Training Range, level I to V | 10%, 15%, 20%, 25%, 30% | #799 |
| `caps.gang` | How much faster a war wears its attacker down for each other nation that attacks the same one | 25% | #849 |
| `caps.land` | The most hexes a nation loses in 21 hours, to all its attackers together | 28 hexes | #849 |
| `caps.units` | The most of its units a nation has destroyed in its defence in 24 hours; beyond it they are battered | 25% | #849 |
| `caps.weak` | How much less a battered unit fights at, until its battalion is refitted | 20% | #849 |
| `casus.again` | Days before a nation can send the same nation another casus belli; the receiver may send one once it has run out | 14 days | #840 |
| `casus.blame` | Days a casus belli that ended without a battle counts against its sender's reputation | 30 days | #840 |
| `casus.stand` | Days a casus belli stands after that: a war with the other side may begin until then | 3 days | #840 |
| `casus.wait` | Hours after which the time to answer a casus belli ends at the latest, when the other side does not open the game | 24 hours | #841 |
| `casus.window` | Hours the other side has to answer a casus belli before its war may begin, from when it next opens the game | 2.5 hours | #840 |
| `cease.max` | Days a ceasefire lasts at the most; nobody can offer one while unset | *set in the portal* | #845 |
| `cease.notice` | Hours a ceasefire still holds once one of the two ends it early | 12 hours | #845 |
| `cease.offer` | Hours an offer of a ceasefire stands, and before the same side may make another; nobody can offer one while unset | *set in the portal* | #845 |
| `cmd.need` | Merit (days of service in the rank) a commander needs to become Brigadier, Major General, Lt. General, General | 5, 10, 20, 40 days | #801 |
| `cmd.train` | Merit, in days, a division's commander earns when the division is raised a readiness grade (training) | 3 days | #801 |
| `cmd.win` | Merit, in days, a division's commander earns for each victory in battle | 2 days | #801 |
| `crew.artillery` | Soldiers one artillery gun stands for, its crew, tier I, II, III and on (idea 479: 150 to 800) | 400, 350, 300 soldiers | #803 |
| `crew.infantry` | Soldiers one unit of small arms (an infantry squad) stands for, its crew, tier I, II, III and on (idea 479: 150 to 800) | 800, 700, 600 soldiers | #803 |
| `crew.tanks` | Soldiers one tank stands for, its crew, tier I, II, III and on (idea 479: 150 to 800) | 200, 175, 150 soldiers | #803 |
| `div.slots` | Battalion slots a new division has (division upgrades take it further, up to 8) | 4 slots | #800 |
| `drill.food` | Food a drill takes for every 1,000 soldiers who take part | 1 food | #805 |
| `drill.minutes` | How long a drill takes | 10 minutes | #805 |
| `drill.rest` | Hours of the region's own time from the start of a division's drill to the start of its next | 21 hours | #805 |
| `drill.xp` | The bands of experience a drill gives each battalion below Veteran; none beyond Veteran | 0.05 bands | #805 |
| `exp.battle` | The bands of experience a battle won at even odds gives; up to twice that against the odds, next to none in a sure win | 0.1 bands | #830 |
| `exp.guard` | The share of a battle's experience a battle against the Home Guard gives | 25% | #830 |
| `exp.lost` | The share of a battle's experience the loser gains | 50% | #830 |
| `guard.share` | The Home Guard's strength, as a share of a nation's army by today's formula, worked out live | 50% | #829 |
| `leave.most` | The most days a leave can be asked for | 14 days | #852 |
| `leave.over` | The days in which leave.total is counted | 60 days | #852 |
| `leave.total` | The most days of leave a nation can have within leave.over | 21 days | #852 |
| `leave.wait` | How long after it is asked for a leave begins | 24 hours | #852 |
| `loss.guard` | The share of its units an attack on the Home Guard loses, whoever wins: at even odds or worse, and at 90% or above | 0.2%, 0.1% | #830 |
| `loss.heal` | How long the wounded lie, on the region's clock | 24 hours | #830 |
| `loss.lose` | The share of its units the loser of a battle loses: when the winner had even odds or worse, and when it had 90% or above | 8%, 15% | #830 |
| `loss.refill` | How long the young take to fill half of the places of the soldiers killed in the manpower pool, on the region's clock | 12 days | #830 |
| `loss.win` | The share of its units a battle's winner loses: at even odds or worse, and at 90% or above; a straight line between | 3%, 1% | #830 |
| `loss.wounded` | The share of a lost unit's crew that is wounded, not killed, with no Field Hospital | 60% | #830 |
| `manpower.ages` | The fighting age the manpower pool counts: its youngest and its oldest year | 18, 40 years | #803 |
| `manpower.rate` | The mobilisation rate: the share of the fighting-age people the manpower pool holds, without and with Conscription | 1%, 3% | #803 |
| `march.max` | Hexes a march's route may have at most, from its base to its target | 120 hexes | #825 |
| `march.rail` | How much faster land units march on their own land with Rapid Mobilisation, by rail (never less than by road) | 2 times | #825 |
| `march.range.artillery` | Hexes from its base artillery reaches and defends at tier I, V and X (the tiers between on a straight line) | 12, 30, 60 hexes | #829 |
| `march.range.infantry` | Hexes from its base infantry reach and defend at tier I, V and X; a division goes by its shortest-ranged unit | 12, 24, 48 hexes | #829 |
| `march.range.tanks` | Hexes from its base tanks reach and defend at tier I, V and X (the tiers between on a straight line) | 18, 36, 72 hexes | #829 |
| `march.road` | How much faster land units march on their own land, by its roads (and on friendly land and through a sea tunnel) | 1.5 times | #825 |
| `march.sea` | Hexes of shallow sea a march may cross in a row until the navy comes (deep sea never) | 3 hexes | #825 |
| `march.speed.artillery` | Hexes an hour artillery marches at tier I, V and X (the tiers between on a straight line) | 2, 5, 10 hexes an hour | #825 |
| `march.speed.infantry` | Hexes an hour infantry marches at tier I, V and X (tiers between on a line); a division goes at its slowest unit's pace | 2, 4, 8 hexes an hour | #825 |
| `march.speed.tanks` | Hexes an hour tanks march at tier I, V and X (the tiers between on a straight line) | 3, 6, 12 hexes an hour | #825 |
| `morale.battle` | Morale a base gains at once from a battle its division lost, and from one it won | -8, 6 points | #804 |
| `morale.desert` | Morale under which units desert a base | 25 points | #804 |
| `morale.food` | Morale from food: with none of the army's food there, and with all of it | -30, 5 points | #804 |
| `morale.furlough` | Morale from furlough, in peacetime | 5 points | #804 |
| `morale.loss` | The share of a base's units that desert it a day | 2% | #804 |
| `morale.paid` | The defence budget that pays the soldiers in full | 8 % of the budget | #804 |
| `morale.pay` | Morale from pay: with no defence budget, and with twice what pays the soldiers in full | -20, 10 points | #804 |
| `morale.played` | Hours since a nation was last played within which its units may desert (real time) | 48 h | #804 |
| `morale.room` | Morale from room: with no Barracks blocks, and with room for every soldier | -10, 5 points | #804 |
| `morale.start` | Morale a new base starts at, before what its life adds or takes away | 60 points | #804 |
| `morale.step` | The most a base's morale moves in a day | 5 points | #804 |
| `morale.weary` | Morale at full war weariness | -25 points | #804 |
| `muster.divisions` | Muster Day: divisions the units are dealt out between (each nation gets at least one unit for each) | 2 divisions | #807 |
| `muster.exp` | Muster Day: the experience band mustered units start in (0 Green to 4 Legendary) | Green | #807 |
| `muster.grade` | Muster Day: the readiness grade each mustered division starts at (1 to 5, grade I to V) | grade V | #807 |
| `muster.mix` | Muster Day: small-arms units and tanks, in that order, in every group of units mustered | 2, 1 units | #807 |
| `muster.perBrigade` | Muster Day: tier I units a nation gets for each brigade of its army today | 1 unit | #807 |
| `muster.refund` | Muster Day: the share of the tier I prices refunded to a nation that stands its army down | 100% | #809 |
| `npc.base.days` | Days of the region’s own time until a computer nation founds a base again after losing one | 3 days | #810 |
| `npc.division` | Units in each division of a computer nation | 60 units | #810 |
| `npc.refill.hours` | Hours of the region’s own time between a computer nation’s reinforcements | 6 hours | #810 |
| `npc.refill.share` | The most units a reinforcement brings a computer nation, as a share of its whole army | 5% | #810 |
| `npc.tier.days` | Real regions: days from the go-live before computer nations may reach each next tier | 30 days | #810 |
| `npc.tier.modern` | The share of a computer nation’s units that is of its highest tier (the rest is one tier below) | 50% | #810 |
| `npc.tier.people` | People a computer nation needs for an army of tier II, III… (a real region holds it to the players’ tier too) | 10,000,000, 40,000,000 people | #810 |
| `order.arms.minutes` | Minutes a production line takes for one batch of small arms, tier I, II, III and on | 10, 20, 30 minutes | #786 |
| `order.batch` | Units a production line builds in one batch’s time | 10 units | #786 |
| `order.bulk.cut` | The bulk discount at each step, as a share of the list price (0.05 is 5% off) | 5%, 10% | #820 |
| `order.bulk.from` | Units in one order from which it costs less: the first and the second step of the bulk discount | 25, 100 units | #820 |
| `order.floor` | The least an order pays, as a share of the list price, whatever is taken off it | 50% | #820 |
| `order.queue` | Orders one factory holds at once, the ones it is building included | 5 orders | #819 |
| `order.tanks.minutes` | Minutes a production line takes for one batch of tanks, tier I, II, III and on | 15, 30, 45 minutes | #786 |
| `phase.minutes.t1` | Minutes each of the five design phases of a tier I model takes (a whole build: 32 minutes, the region's own time) | *set in the portal* | #814 |
| `phase.minutes.t2` | Minutes each of the five design phases of a tier II model takes (a whole build: 3 hours, the region's own time) | *set in the portal* | #814 |
| `phase.minutes.t3` | Minutes each of the five design phases of a tier III model takes (a whole build: 6 hours, the region's own time) | *set in the portal* | #814 |
| `phase.units` | A whole build's price: that many units of the model at their price, tier I, II, III and on; a fifth per phase | *set in the portal* | #814 |
| `power.titles` | Military Power Index where each title after Militia begins: Standing Army, Regional, Great, Super, Hyperpower | 100, 250, 1,000, 4,000, 15,000 power | #790 |
| `price.arms.gold` | Gold bars for one unit of small arms, tier I, II, III and on (a batch costs order.batch times as much) | 0, 0, 0.35 gold bars | #786 |
| `price.arms.goods` | Goods for one unit of small arms, tier I, II, III and on (a batch costs order.batch times as much) | 1, 7.5, 35 goods | #786 |
| `price.arms.iron` | Iron for one unit of small arms, tier I, II, III and on (a batch costs order.batch times as much) | 2.5, 18, 87.5 iron | #786 |
| `price.arms.oil` | Oil for one unit of small arms, tier I, II, III and on (a batch costs order.batch times as much) | 0, 0, 7 oil | #786 |
| `price.tanks.gold` | Gold bars for one tank, tier I, II, III and on (a batch costs order.batch times as much) | 0, 0, 0.7 gold bars | #786 |
| `price.tanks.goods` | Goods for one tank, tier I, II, III and on (a batch costs order.batch times as much) | 1.5, 12, 56 goods | #786 |
| `price.tanks.iron` | Iron for one tank, tier I, II, III and on (a batch costs order.batch times as much) | 6, 45, 210 iron | #786 |
| `price.tanks.oil` | Oil for one tank, tier I, II, III and on (a batch costs order.batch times as much) | 2, 15, 70 oil | #786 |
| `protect.base` | A new nation stays out of wars with players until this long after its first military base (idea 491) | 3 days | #839 |
| `protect.people` | Too small to attack: an attacker with this many times a nation's people may not declare war on it (idea 452) | 3 times | #839 |
| `protect.power` | Too small to attack: an attacker with this many times a nation's Military Power may not declare war on it | 3 times | #839 |
| `protect.size` | and at the latest this long after it reaches the people for its first base (bases.popFor, 10 million) | 14 days | #839 |
| `quit.loss` | The share of a base's units that desert it a day while its nation is Neglected or in Unrest | 5% | #851 |
| `ready.cost.goods` | Raising a division's readiness grade: goods, to grade II, III, IV and V | 20, 45, 90, 170 goods | #802 |
| `ready.cost.iron` | Raising a division's readiness grade: iron, to grade II, III, IV and V | 70, 140, 270, 460 iron | #802 |
| `ready.cost.timber` | Raising a division's readiness grade: timber, to grade II, III, IV and V | 100, 200, 380, 650 timber | #802 |
| `ready.extra` | Readiness points the +3 bonus adds to every division: an Arsenal, veterans in the reserve or research that holds more | 1 point | #802 |
| `ready.gold` | Raising a division's readiness grade: gold bars, to grade II, III, IV and V (grade V needs a Staff HQ) | 0, 0, 0, 2 gold bars | #802 |
| `ready.minutes` | Minutes until one readiness point comes back, at grade I, II, III, IV and V | 30, 25, 20, 15, 12 minutes | #802 |
| `ready.points` | Readiness points a division holds at grade I, II, III, IV and V | 3, 4, 5, 6, 8 points | #802 |
| `ready.rapid` | How much shorter Rapid Mobilisation makes the wait for a readiness point | 20% | #802 |
| `ready.reserve` | Readiness points the Army Reserve policy adds to every division | 1 point | #802 |
| `refit.minutes` | Minutes a battalion’s refit takes before its marks behind are added | 10 minutes | #821 |
| `refit.most` | The longest a battalion’s refit takes, however far behind it is | 120 minutes | #821 |
| `refit.perMark` | Minutes each mark its oldest unit is behind adds to a battalion’s refit; nothing while unset | *set in the portal* | #821 |
| `refit.share` | What a refit costs besides its marks, as a share of the unit’s price (0: only the marks count; 1: the whole price too) | 0% | #821 |
| `refit.step` | What each mark behind adds to a refit’s price, as a share of the unit’s price (0.01 is 1%) | 1% | #821 |
| `refit.weak` | What a battalion in a refit bay loses of its strength in defence (0.2 is 20%) | 20% | #821 |
| `section.losses` | The share of its losses a unit is spared by self-defence, level I to V | 5%, 10%, 15%, 20%, 25% | #815 |
| `section.step` | How much more each section level of a model costs than the one bought before it | 12% | #815 |
| `section.units` | All 30 section levels of a model cost: that many units of it at their price, tier I, II, III and on | *set in the portal* | #815 |
| `section.weak` | The share of its weaknesses (counters below 0) self-defence takes away, level I to V; nothing while unset | *set in the portal* | #815 |
| `siege.fort` | What a military base adds to the defence of its own hex (ground bucket), by its level; nothing while unset | *set in the portal* | #832 |
| `siege.hours` | Hours of the region's own time a military base is besieged before the final storm, by its level | 2, 4, 6, 9, 12 hours | #832 |
| `siege.rebuild` | What raising a fallen base's ruin costs, as a share of the price of a new base | 50% | #832 |
| `siege.rest` | Hours the survivors of a fallen base's last stand get no readiness back; none while unset | *set in the portal* | #832 |
| `spy.divs` | How far a spy's count of a nation's divisions may be off; no file on its forces while unset | *held back from players* | #853 |
| `spy.fresh` | How long a spy's file narrows the odds of an attack; not at all while unset | *held back from players* | #853 |
| `spy.strength` | How far a spy's estimate of its divisions' strength may be off; no file on its forces while unset | *held back from players* | #853 |
| `spy.week` | Hostile spy missions a nation may send against another player's nation in a week | 2 missions | #853 |
| `starter.units` | The free starter division of a newly founded base: tier I small-arms units and tanks, in that order | 20, 10 units | #820 |
| `strength.exp` | The experience factor of each band: Green, Trained, Veteran, Elite, Legendary | 1, 1.05, 1.1, 1.2, 1.3 times | #791 |
| `strength.morale` | Morale's factor at a base with morale 0 and at one with morale 100 | 0.85, 1.1 times | #791 |
| `undecl.blame` | Days a war begun without a casus belli counts against its attacker's reputation; nothing while unset | *set in the portal* | #843 |
| `undecl.wait` | Hours before the first attack may set out in a war begun without a casus belli | 12 hours | #843 |
| `undecl.weary` | How much faster a war begun without a casus belli wears its attacker down | 1.5 times | #843 |
| `upkeep.food` | Food an army eats a day for every 1,000 soldiers | 0.25 food | #804 |
| `upkeep.iron` | Iron a unit wears out a day, by its tier (the last value for any tier after it) | 0.02, 0.05, 0.1 iron | #804 |
| `upkeep.large` | Units an army may have before every unit costs more upkeep (by the square root of its size) | 300 units | #804 |
| `upkeep.oil` | Oil a tank burns a day, by its tier (the last value for any tier after it) | 0.08, 0.2, 0.4 oil | #804 |
| `upkeep.reserve` | The share of its upkeep a unit in reserve costs | 25% | #804 |
| `war.hold` | Hours the attacker must hold all the land it demands before the war ends with its demands met | 24 hours | #844 |
| `war.idle` | Days without a battle won by the attacker after which a war ends | 7 days | #844 |
| `war.max` | Days a war lasts at the most | 21 days | #844 |
| `war.truce` | Days of truce between two players' nations after any peace | 30 days | #844 |
| `warn.left` | The share of an attack's way left when each warning level sees it, the free border patrols first; 0 sees nothing | 10% | #856 |

## 7. The balance simulation

1,000 battles between the typical nations below, fought with the battle formula, and the tier ladder of every
branch (#795, ideas 112, 320 and 463; `functions/ca-balance.js`). The same seed fights the same battles wherever it
runs (seed 795). It runs in CI with stand-in numbers (`node tools/ca-balance.mjs --check`), because the game's own battle
numbers are set in the portal and are not in this repository: CI catches a change to the formula that breaks a
promise. The portal runs it on the game's own numbers whenever one is saved, and refuses a set that breaks a promise.
The tools read the thresholds here from `specData().balance`. It also fights a full-cap campaign for every pair of
typical nations (#830, idea 465; `functions/ca-loss-core.js`), and two nations that attack a third in one day, under the caps on what it can
lose (#849, idea 451; `functions/ca-cap-core.js`); #837 adds battles between divisions and sieges.

**The typical nations** are the economy sheet's five sizes (figures of 2026-12-14). Each has the army today's game
gives its median people at middle settings (military and science at 50, the budget in equal shares, no laws and no drills),
and brings one division as Muster Day deals it (section 1), at a tier from I to X. Some battles add artillery and
planes, and one in ten is fought at sea.

| Size | People | Brigades today |
| --- | ---: | ---: |
| **Young** | 16.9M | 48 |
| **Growing** | 32.7M | 67 |
| **Established** | 68.3M | 97 |
| **Large** | 132.5M | 135 |
| **Leading** | 370.9M | 226 |

**Its promises.** Each battle, and each step of the ladder, keeps every one:

1. Every battle’s odds stay between the lowest and the highest chance (`battle.odds.min`, `battle.odds.max`).
2. No battalion’s forces (experience × morale × role) go above the forces cap.
3. No model’s rating goes above its tier’s, raised by the sections’ cap.
4. No battalion’s slowdowns together go below the floor (`battle.slow.floor`).
5. No bucket gives more than its cap, a bucket piled above its cap gives exactly the cap, and only the defender has ground.
6. A side’s whole strength is never more than its battalions’ with every bucket full and, for the defender, on mountains.
7. More units never lower a side’s odds.
8. A higher tier never lowers a side’s odds.
9. A fresh model of the next tier beats a fully upgraded model of the tier below, one on one in equal numbers on open ground, in every branch, attacking or defending (the tier promise, idea 464).
10. A fresh model of the next tier wins 55% to 80% of the time, one on one in equal numbers on open ground, against a fresh model of the tier below.
11. A full-cap campaign (28 hexes won in open country) against a quit nation no larger than the attacker, which only its Home Guard defends, costs the attacking division at most 15% of its units, and 10% on average.
12. Two nations that attack a third together, 60 times each in one day, take no more land from it than a day may cost it (`caps.land`), destroy no more of its units than that (`caps.units`), and leave it the others, at worst all of them battered (`caps.weak`).

## 8. Signed off

- [x] The Muster Day formula, section 1 (the owner, 18 December 2026).
- [x] The names of the tier I–III models, section 2 (the owner, 18 December 2026).
- [ ] The balance promises and the typical nations, section 7 (#795).
