# Computer nations' armies

Operation Citadel Ares, part 1b (#810; ideas 486, 30, 106, 350 and 442 in the private design document). Computer nations get
an army of the same kind as a player's: units in a ledger, divisions, military bases on the map and a Military Power title.
Players march on their land, besiege their bases and see the odds first. Dark until Citadel Ares 1 goes live: until then only
the Forbidden Reach has them.

Computer nations still start no war and send no march of their own: that is #854.

Code:

- `functions/ca-npc-core.js`: the rules. Pure, no database;
- `functions/ca-npc.js`: the store: one turn of one nation, a region's turn, the timer, the Reach's reset and ca1's go-live step;
- `functions/ca-npc-land.json`: where each computer nation's capital, cities and land are. `tools/build-civic.mjs` writes it
  with the game's own code (`tools/npc-land.mjs`), and fails when it is out of date;
- the config's `npc.*` numbers (`functions/ca-config.json`), all public and all changeable in the portal.

## What the server works out

A computer nation has no saved record. The game works everything about it out from its founding papers, and the server does the
same from the same papers (`functions/civic-data.json`): its people today, its budget and its army number. A test runs the
game's own code beside the server's for every computer nation there is.

Two things the server leaves out, so its number can be a little off the one on the nation's page: what its buildings give its
army, and laws it has changed since its founding.

## What each gets

| What | How |
| --- | --- |
| Units | `ceil(brigades × muster.perBrigade)`, in the ratio `muster.mix`: what Muster Day gives a player of as many brigades. The number grows with its people |
| Tier | by its people: II from 10 million, III from 40 million (`npc.tier.people`). Half its units (`npc.tier.modern`) are of that tier, the rest of the one below |
| Models | offensive ones for a martial nation (military score 60 and up), defensive ones for a peaceful one (40 and under), balanced ones in between |
| Marks | from tier II, each combat section at level 0, 1 or 2 by its science. As drawn while the sections' numbers are not set |
| Divisions | one for every 60 units (`npc.division`), the first its Guard, at a readiness grade of I to IV by its military score |
| Bases | one, and one more for each step of `bases.popFor` its people reach, but never more than it has divisions. Each is a Fort, no higher than its divisions need |
| A title | its Military Power title, on its factbook, worked out as a player's |

**Where its bases stand.** On its own land, the hex nearest its capital that is empty: never its capital or a city, nor land a
player claimed, took or lives next to, nor a free city. Each keeps the gap (`bases.gap`) from every other base. Its first base
may stand closer than the gap when its land has no better hex. With no hex at all it has no base, only its Home Guard, and
looks again three days later.

**Real regions are held to their players.** There a computer nation's tier is also at most:

- one above the region's median player's. A player's tier is that of the best model they hold; a region's median is counted
  once a day, from saved nations alone;
- one more for every 30 days since the go-live (`npc.tier.days`). So everyone starts at tier I on the first day.

In the Forbidden Reach neither counts, so testers meet tiers I to III today. A new tier joins as the catalogue takes it.

**They are no players.** They have no saved nation, so no ranking, median or count of players has them. Know-how (idea 271),
once it is built, counts saved nations too.

## Reinforcement

Every 6 hours of the region's time (`npc.refill.hours`; an hour and a half in the Reach) each takes a turn, in one transaction:

1. **Losses come back**, at most 5% of the whole army at a time (`npc.refill.share`). An army lost whole is back after 5 days,
   30 hours in the Reach. A division that was lost whole is formed again.
2. **The army full, its oldest models make way** for its newest, as many at a time.
3. **A base that fell** is founded again after 3 days (`npc.base.days`), one at a time. Until then its other bases rise a level
   a turn if its divisions have no room.

Nothing comes into a base under siege. Every unit is sealed in its ledger (`caLedger/{npc}`, origin `npc`): built, lost in
battle, or disbanded for a newer one.

Who runs it:

| Region | When | One quiet run costs |
| --- | --- | --- |
| The Forbidden Reach | its own tick, every 75 seconds. The first tick after this ships musters them | 1 read |
| Real regions | `caResolveTick`, every 5 minutes, only while `ca1` is on | 1 read |
| At ca1's go-live | the step `npcs`, after Muster Day, so the players' free bases have their pick | |
| The Reach's reset | every army is taken away and mustered afresh | |

## War with one

A war with a computer nation is declared as today, and ends as today: it takes every peace at once. In that war:

- **marches** set out against its land, and may pass through it;
- **a battle** is fought by the same rules: its best division in range defends, or its Home Guard. Its losses are sealed;
- **land** won passes to the player, as today's attack on it does. Its capital and its cities stay its own, and the division
  holds the hex;
- **a base** is besieged and then stormed, with real dice. When it falls the land passes and its divisions go to its other
  bases. (The Reach's scenario "Besiege and take a base" keeps its own base, Camp Ember, which always falls.);
- **the odds** are shown first. Its army number is never classified;
- a player gets a battle report; a computer nation gets no report and no warning.

Today's Attack button and today's counter-attacks stay beside this until Citadel Ares goes live, as on a player's land.

## What to know

- **When the Home Guard defends instead.** The best defender of a hex stands for it, and a Home Guard is worth half the nation's
  whole army (`guard.share`), as tier I units. A nation of more than about 120 units therefore needs newer models before one of
  its divisions is the stronger. At 60 units a division, a division defends wherever the choice matters in the Forbidden Reach
  today; in the real regions on the first day, when everyone has tier I, the Home Guard defends about 50 of the 223, the largest. A
  test holds the Reach's side.
- **Divisions on its land after a peace.** A war with a computer nation that began without a casus belli is not among the
  server's wars, so no clock calls divisions home when it ends. A siege ends on its own, and no new attack sets out; a division
  that holds a hex there stays until it is ordered home.
- **The exiles of Haalesh** settle in Cloudspine while the server runs and have no ground of their own on it. They have no army,
  and a march against them is refused (`ca_mar_npc`).
- **Spies** bring no file on a computer nation's divisions, as before.

## Tests

- `test/ca-npc.test.mjs`: the server's numbers against the game's own code, where each stands, the tier, the roster of every
  computer nation today and in a year, the bases, the store, the timer, the reset, the go-live step, and that a real region
  stays as it is while `ca1` is off;
- `test/ca-npc-war.test.mjs`: marches, battles, sieges, odds and titles against an army that was mustered;
- `test/ca-send.test.mjs`, `test/ca-power.test.mjs`: the page's list and title;
- `test/ca-npc-e2e.mjs`: in a browser, in the Forbidden Reach. Its check that the server's ground is the page's lets a
  nation trade up to three hexes at its edge for as many others: of two hexes equally far from the capital, the last
  decimals of a sum decide, and that sum moves with the clock (`grow`).

## Design choices (signed off by the owner, 29 December 2026)

1. Units: the same rule and mix as a player's Muster Day.
2. Tiers by people: II from 10 million, III from 40 million; half the units at the top tier.
3. Real regions: at most one tier above the median player, and at most one more every 30 days.
4. Models by military score, marks by science (never above level 2).
5. Divisions of 60 units, at readiness grade I to IV.
6. Bases: one, and one more for each step of people a player needs for one; only as high as its divisions need.
7. Reinforcement: 5% of the army every 6 hours; old models replaced at the same pace; a lost base back after 3 days.
8. A siege of a computer nation's base uses real dice and the land passes, except the scenario's Camp Ember.
9. Its capital and cities cannot be taken by a division, as with a player's. Its capital falls to a siege and a final assault,
   and the nation with it ([npc-falls.md](npc-falls.md)): its army is then gone, and the job musters it no more.
10. The Reach's reset gives every computer nation a fresh army.
