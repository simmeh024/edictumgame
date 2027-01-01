# Computer nations fall too (31 December 2026)

The owner: "remove the brakes so that players can also take over npc nations. They will then fall and they are gone from the
assembly. However other npc nations might condemn them (roll a dice, 30% chance)".

Until now a player could take every city of a computer nation but its capital, so none of them ever ended.

## How one falls

As a player's nation does: a war of conquest, a siege of its capital that stands for a day (six hours in the Forbidden
Reach), and a final assault that is won. Two things differ:

- **Its other cities go first.** Its capital can be besieged only once every other city is out of its hands. The war box
  names the ones it still holds (`wrSiegeWhy`). A player's government moves to its biggest city when the capital falls; a
  computer nation's goes nowhere, so this keeps a large one from ending in one battle. The page holds this rule, as it holds
  the one about the hexes round a capital.
- **The odds** of the final assault are held by the referee to the army its papers give it (`npcArmy`, `npcDefence`), as a
  player's are to the army of its last save. Its other battles have no such bound, as before.

Guests may do it, since a guest may declare war on a computer nation.

The referee (`functions/index.js`) checks the region, the war, that the hex is its capital, that the siege has stood, and that
it has not fallen already. An ordinary battle for a computer nation's capital is refused (`why: 'siege'`).

## What is left

It is gone for good, for everyone in the region:

- **The map.** The conqueror and everyone else keep what they took from it, as their own land. What it had taken from others
  goes back to them. The rest is open land that anyone may claim or settle. Nobody else's borders move (`npcLaid` and
  `npcSettle` in part 0050).
- **Its capital** goes to the conqueror as any capital taken does: the edict on what becomes of it, the monument, the news.
- **What ran with it** ends: wars, treaties, trade, joint ventures, blocs and alliances, letters and visits. The page counts
  none of it from that moment, and the server ends the documents (`functions/npc-sweep.js`). A railway line goes on without
  it where it stood at an end.
- **The Assembly.** It has no seat: it does not vote, back a Delegate, table or support anything, and cannot be named in a
  motion. A vote that was open when it fell is counted without it. Votes that closed before keep their result. The fall marks the
  Assembly's own document (`npcf`), so its view is read again at once and not when the minute it is kept for is over.
- **The currency exchange** and the daily jobs leave it out. Its past rates are kept.

## The dice

Every other computer nation of the region that still stands rolls once, on the server, in the same transaction as the fall:
**30%** each (`COND_P` in `functions/npc-falls.js`; `NPC_COND_P` in part 0050 is the same number, for the guide). With five
others, at least one condemns it five times in six. The ones that do:

- lose 10 goodwill toward the conqueror (`NPC_COND_GW`);
- are named to the conqueror, in the region's happenings and in the Dispatch;
- put **one** motion to condemn the conqueror to the Assembly together, and vote for it. It is a motion like a member's: it
  waits its turn behind one with more support, needs two votes for every one against, and lapses after the same time. The
  Assembly's own rules hold: a nation in its first fortnight cannot be condemned.

Asked again after a lost answer, the referee gives the same battle and the same dice.

## Where it is kept

| | |
|---|---|
| `sieges/{a}_{npc}_{t}` | the fall every page reads: `st: 'fell'`, `ft`, `cd` (who condemned it), `m` (for its monument) |
| `npcFalls/{reg}` | `{reg, f: {npc: {t, by, an, dn, id, cd}}}`: the region's falls together, for the server alone. No rule names it, so no page can read or write it |

Both are kept for each database, and the Forbidden Reach's reset clears its own (`functions/fr-reset.js`): its computer nations
stand again.

**To bring one back by hand,** delete the siege's document and its entry in `npcFalls/{reg}`. The conqueror then no longer holds
the capital; the land others took from it is theirs as land taken in war again. Its treaties and its army do not come back by
themselves: the army is mustered anew by the job, a treaty has to be signed again.

## In the page

`npcDown(at)` is the set of those that had fallen at a moment (null: now), `npcFell(id, at)` asks for one, and `npcsUp(at)` is the
roster still standing. `NPC_NATIONS`, `NPC_SET` and `NPC_BY_ID` stay the whole roster, so a name in an old log or treaty can still be
shown. **New code that lists or draws from the computer nations uses `npcsUp()`.** On the server, `npcFell(tx, db, reg, id)`.

`SAVE_BV` went to 12: a page from before this does not know that the land is open, and would drop the claims made on it.

## Honours (1 January 2027)

The owner: "Add achievements as well for this". Ten, 885 prestige together, in `2027-01-08-npc-fall-honours.js`. The names, goals and
tiers are Claude's.

| Achievement | Tier | For |
|---|---|---|
| New Locks on the Palace | Silver | taking over a conquered capital as a city |
| Not a Murmur | Silver | no other computer nation condemning it, while three or more others stand |
| Three Stiff Letters (secret) | Silver | three or more condemning it at once |
| Hostile Takeover | Gold | the first conquest |
| Punching Up | Gold | one with more people than the conqueror |
| Too Big to Fail | Gold | one of 50 million people or more: every region has one |
| Domino Theory | Platinum | three |
| The Last Flag Flying (secret) | Obsidian | every one of the region, all by the same nation |
| Motion Denied (Peace & diplomacy) | Gold | the Assembly voting down the motion to condemn it |
| For the Empty Chair (Peace & diplomacy) | Bronze | voting for such a motion against somebody else |

Each is counted when the nation saves, from the region's list of falls and its own Assembly record (`nf:` and `nfx:` in `n.tly`), so a
conquest from before this came counts too. **A region has only four to eight computer nations and none comes back**: once they are gone,
nobody else there can earn these. The Forbidden Reach's stand again at its reset, but each counts once for a nation.

## Tests

`test/npc-falls.test.mjs` (the map, the siege's rule, the dice, the Assembly), `test/npc-fall-honours.test.mjs` (the achievements), `test/referee.test.mjs` (the siege, the final assault,
the fall and what ends with it, on the emulators), `test/npc-fall-e2e.mjs` (from the war box to the Assembly, with a second player), and lines in `capital-move`, `war-capital`, `treaties`, `ventures` and
`old-pages`.
