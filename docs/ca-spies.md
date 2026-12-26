# Spies in the fog of war

Operation Citadel Ares, part 1e (#853; ideas 96, 433 and 458 in the private design document). A nation's armed forces are
private ([ca-forces.md](ca-forces.md)), so a spy's page cannot read them and is not to. What agents bring home about another
player's forces is a file the server writes, in ranges. And hostile missions have a limit: so many a week against one nation,
and none against a nation that is too small to attack. Dark until Citadel Ares 1 goes live: it works in the Forbidden Reach
alone.

Code:

- `functions/ca-spy-core.js`: the rules, with nothing of the database in them.
- `functions/ca-spy.js`: the civic op `caSpy`, which writes the file, and `spySaves` and `spyNote`, which judge and count a
  save's new hostile missions (`functions/civic.js` settleSave).
- `game/parts/js/2026-12-26-ca-spies.js`: the Intelligence page's side.

Military missions of their own (reconnaissance, stealing a design, sabotage) come in part 3. Until then today's military
mission, the twenty-sided die, stays as it is, with the file in place of the exact army.

## The file

`civic({op: 'caSpy', d})` → `{ok, f}`. After a mission that read nation `d`'s forces, the page asks for the file once its own
record, with the mission in it, is saved. The server finds the mission there, reads the forces itself, and writes
`caForces/{uid}/spy/{d}`, which only the spy's own nation can read:

| Field | What it says |
|---|---|
| `f.dv` | how many divisions have units, `[low, high]` |
| `f.st` | how strong those are together, `[low, high]`, in the Military Power Index's measure |
| `f.md` | which models were seen in them, by catalogue id, without how many |
| `f.t`, `f.i` | when it was written, and for which mission |
| `w` | this nation's hostile missions against `d` in the last week, each with its time and its own mark (below) |

`viewOf('spy', …)` makes it, the one writer of what others may see of a nation's forces: only those three fields, each by its
own rule. So a file never holds a private document or a piece of one: no division, unit count, mark, section, experience,
readiness, reserve, design, given name, march or base. `test/ca-spies.test.mjs` looks for each.

**Which missions.** A covert Gather intelligence that succeeded (the game's own roll, worked out again here), or a military
mission that brought a dossier home: a dossier, an informant or a masterstroke. The mission may be a day old at most (and a
day ahead, for a device whose clock is). One mission writes one file; asked again, the answer is the file there is.

**What the ranges give away.** Their widths are secret numbers (`spy.divs`, `spy.strength`). Beyond those:

- the truth is anywhere in the range, never always in the middle;
- the ranges are the rungs of a fixed ladder, so every mission, and every spy, finds the same rung until the truth leaves it.
  Ten missions, or notes compared with an ally, narrow nothing;
- a nation without a division is no secret to a spy: no models, and a strength from 0 to next to nothing;
- where a nation's ladder starts comes from a secret the server makes for itself once (`referee/spy`, which no rule opens), so
  this public code does not tell it.

**The exact army is no longer copied.** Today's file and report hold the nation's exact brigades and readiness. Where the part
is on they leave both out for a player's nation, and keep the rest: defence spending, alliance, wars, military policies. The
other sections of a file (stockpile, cabinet, trade, building sites, the Assembly) are as they were. So are files on computer
nations, which have no private forces, and what a joint drill tells an ally.

## Hostile missions

| | Key | Counts |
|---|---|---|
| The scandal, stolen blueprints, a sabotaged deal, counterfeiting, the ratings scare, the cyberattack | `s` `b` `d` `c` `r` `y` | yes |
| A military mission | `w` | yes: it can cut the defences and mark the weakest hex |
| Gathering intelligence, bribing a minister | `g` `m` | no: they only learn something |
| Swaying a vote | `v` | no: it is aimed at the Assembly |

A mission counts when it is sent, whether it succeeds or not. Against a computer nation nothing counts.

**The week.** At most `spy.week` of them against one player's nation in seven days of the region's own time, counted back from
each mission. The server keeps the times itself (`w`), by its own clock: a mission counts at the time it says, but never before
the nation's last save nor later than now, and once, however often a save carries it. A record that forgets its old missions
forgets none here.

**The power gap.** None against a nation that is too small to attack: `protect.people` or `protect.power`
([ca-power.md](ca-power.md), `gapWhy`). It is the gap alone: spying has no 10 million people to reach, and today's three days of
protection for a new nation stay. Three things open a nation that is too small, and none of them adds a mission to the week:

- a war between the two, whoever began it;
- retaliation (today's right to answer a mission that was exposed or traced), as long as that nation has indeed run one;
- it has quit: nobody has played it for 14 days.

**Where it is judged.** In the save that carries the mission, in its transaction and before its first write, as a declaration
of war is. A save with one mission too many is refused whole (`ca_spy_week` or `ca_spy_small`, with `d` the nation and `i` the
mission). The page takes that mission back out of the record, with its price and what it brought, and saves again: what it
changed is kept from the moment it is sent, apart from the work a commit does of its own. After a reload that is gone, and the
mission goes with its price alone. The page says all this before the mission is sent, so a refusal is rare: a second device, or a nation that shrank meanwhile. For the
gap it asks `caPower`, whose answer has it as `vs.spy`.

A military mission is kept in the private half of the record, which only the save in one trip (`serverSave`) carries. A save
by the older way (`authorizeSave`, for a page sent back to it) has its covert operations judged, and not those.

## In the odds of an attack

While it counts (`spy.fresh` hours of the region's time), a file narrows the worst end of the odds: no single division can be
stronger than the file's higher number for all of them ([ca-odds.md](ca-odds.md)). The panel says which it went by. The
file is of the moment it was written: an army that has grown since can be stronger than it says.

## The numbers

| Key | What | Who may see it |
|---|---|---|
| `spy.week` | hostile missions a week against one nation | everyone |
| `spy.divs`, `spy.strength` | how far a count, and a strength, may be off | the server alone |
| `spy.fresh` | how many hours a file narrows the odds | the server alone |

The secret ones have no value in this public repository: they are set in the portal (Numbers › Citadel Ares numbers). Until
both widths are set, `caSpy` refuses with `ca_spy_cfg` and the page says that reports are not ready yet; the rest of the file
works. Until `spy.fresh` is set, no file touches the odds.

## Reads and writes

| What | Reads | Writes |
|---|---|---|
| A save without a new hostile mission | 0; the switches, which an instance keeps for 30 seconds, when the private half is new | 0 |
| A save with one | both nations' records, summaries and fade holds, the count; both armies only when the people do not decide | 1 |
| The file | both records, the asker's private half, the file there is, the other's ledger head, army and designs | 1 |
| The Intelligence page open | one listener (`ca.spies`): a document for each nation spied on | 0 |

Refusals: `ca_spy_bad`, `ca_spy_nation`, `ca_spy_gone`, `ca_spy_none`, `ca_spy_cfg`, `ca_off`. Ten questions at once, then one
every ten seconds.

## Tests

- `test/ca-spies.test.mjs`: no spy result holds a private forces document; the ranges; one mission, one file; the weekly limit
  and the power gap; the page's side; dark in a real region.
- `test/ca-odds.test.mjs`: a file narrows the odds, and they stay honest.
- `test/ca-spies-e2e.mjs` (`npm run test:ca-spies`): in a real page on the emulators, from a mission to the file, and to the
  limit; a save refused and taken back; phone width.

## Left for later

Part 3 (3-01): military missions of their own, agents who narrow a range by their skill, files that go stale line by line, and
counter-intelligence that widens them.
