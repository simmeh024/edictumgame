# What a nation can lose at most

Operation Citadel Ares, part 1e (#849; ideas 269, 451, 465 and 467 in the private design document). A nation that several others
attack at once loses no more than a nation one other attacks. There are limits on the land and on the units a day can cost it,
everyone who attacks it is added up in the power gap, and each extra attacker wears the attackers down.

Code:

- `functions/ca-cap-core.js`, the rules. It has no imports, so the game runs the very same code: `game/lazy/cacapcore.js` is written
  from it by `node tools/ca-cap-lazy.mjs`.
- `functions/ca-cap.js`, reading and writing a nation's count: for the march rules (`capRead`), in a run of the resolver (`capLoad`,
  `capNow`, `capSet`), and for the referee's attack of today's wars (`capAttack`, `capTook`).
- Where they hold: `functions/ca-march-due.js` (`fightKeep`, `landShut`), `functions/ca-siege-due.js` (`baseFall` and the storm),
  `functions/ca-march.js` (`marchDepart`), `functions/index.js` (`battle`), `functions/ca-power.js` (`protectAll`, `attackersOf`).
- Battered units: `bt` on a battalion, kept by `functions/ca-div-core.js`; slowed in `functions/ca-strength.js` (`armyOf`), cut in
  `functions/ca-loss-core.js` (`slotAfter`), made whole by `functions/ca-refit-core.js`.
- `game/parts/js/2027-01-06-ca-caps.js`: the count followed while the War Room is open, the weariness, and what a refused attack says.

## Land

- In any 21 hours a nation loses at most `caps.land` hexes (28), to all its attackers together. The 21 hours are real time, as
  long as the cap on what a nation takes (`CONQ_WIN`).
- **A hex it wins back does not count**, for either side: it goes off the loser's count, and the one it is won back from loses
  nothing that counts. A nation may always win back what it lost itself in that time, however much the other one has lost.
- **When it is full**, no attack that would take its land sets out (`ca_mar_full`, with until when). One already on its way stops
  on the last hex it holds, with no battle; its readiness point and its place in the conquest cap come back (`st` stop, `fu` until
  when). Nothing is reserved as a march sets out: with one hex left and two attacks on their way, the first to arrive takes it.
- **What takes no land is not held back**: a raid, an attack on a hex held in the field, freeing one's own land, and a siege. A base falls while the
  land is full, but its hex stays its owner's (`ls` full) and the besieger holds it.
- Today's attacks, which the referee fights at once, count and are held to it as well (`why: 'full'`). A capital that falls,
  land deals and a peace are not attacks on a hex, and do not count.

## Units

- In any 24 hours of the region's time (6 real hours in the Forbidden Reach) at most `caps.units` (25%) of a nation's units are
  destroyed in its defence. It is a share of what it has now and what it lost so in that time together, rounded up, so the last
  few units of a small army can fall too.
- **In its defence** is every battle in which it defends, a base's last stand, and the reserve of a base that falls. What it loses
  as the attacker neither counts nor is capped. Desertion (#804, [docs/ca-upkeep.md](ca-upkeep.md)) does not count, and defection, which does not exist yet, will not.
- Beyond that a loss is **a battered unit**. It stays with its battalion, and its crew is not hurt. It fights `caps.weak` (20%) less
  well, and its battalion does so by its share of battered units. A division's own strength and the nation's index stay whole, so
  a beating makes nobody a target that was none.
- The next losses of a battalion take its battered units first. Units moved to another division, a new one or the reserve take
  their share of them along, rounded up.
- **A refit makes them whole** (docs/ca-refits.md), also at the current mark. Each costs one mark's price (`refit.step`) more, and
  Keep current sees to it by itself.
- A fallen base's reserve is destroyed as far as the limit goes. The others reach the reserve of the nearest base with room,
  battered. With no such base they wait for one, as units no battalion names do.

## Several attackers

- **The power gap** (docs/ca-power.md) adds up the people and the index of the attacker and of every player's nation that attacks
  the same one already (`attackersOf`: the wars the server keeps in which it is the defender). Three times or more is too many:
  `peopleAll`, `powerAll`. A nation it attacked itself does not count, nor does a computer nation. It is asked where the gap always is: as a war
  is declared and as a march sets out in a war that did not start legally. A war already on goes on.
- **Weariness**: each other player's nation that attacks the same one wears an attacker down `caps.gang` (25%) faster in that war,
  beside what a war without a casus belli costs (`cpsGang`). The nation attacked gets no wearier by it.

## Where it is kept

`caForces/{uid}/cap/day`, for a player's nation and a computer nation alike. Its own nation may read it; the server alone writes it:

| Field | What it is |
| --- | --- |
| `h` | the hexes it lost, `{[hex]: {t, u}}`: when, and to whom. Those older than 21 hours go at the next change |
| `u` | the units destroyed in its defence, `[{t, c}]`, added up by the hour of the region's time |

## What each side sees

- The War Room shows both limits beside what was lost, by the server's own count (docs/ca-war-room.md).
- The battle report tells the defender how many units were battered. The attacker is told in one line that the limit held the losses
  down, without a number (`hc`).
- A battalion's line and the division's card say how many units are battered and what a refit costs.

## The numbers

| Key | Default | What it is |
| --- | --- | --- |
| `caps.land` | 28 | the most hexes a nation loses in 21 hours |
| `caps.units` | 25% | the most of its units destroyed in its defence in 24 hours |
| `caps.weak` | 20% | how much less a battered unit fights at |
| `caps.gang` | 25% | how much faster a war wears its attacker down for each other attacker |

They are set in the portal (docs/ca-config.md). The balance simulation (`functions/ca-balance.js`, `twoOnOne`) has two typical nations
attack a third sixty times each in one day, and the portal refuses a set of numbers that lets it lose more than these limits.

## Dark

Only where Citadel Ares 1 is on: the Forbidden Reach while its switch is off. In a real region `capAttack` reads nothing and answers
nothing, no count is written (`forcesSet` refuses) and the page follows none.

## Tests

- `test/ca-caps.test.mjs`: every limit in the rules and in the resolver on a stand-in database, the referee's attack, the power gap,
  the simulation, the page's part and the gate.
- `test/ca-caps-e2e.mjs` (`npm run test:ca-caps`): the War Room, a battalion's line, a refit and a refused attack in a browser.
