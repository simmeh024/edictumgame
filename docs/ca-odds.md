# A division for a hex, and its odds

Operation Citadel Ares, part 1d (#826; ideas 59, 285, 400, 433 and 476 in the private design document). A player taps a hex
on the World map and sees which of their divisions can go there. On land of another nation every division comes with
its odds, and one is marked Best choice. The division is sent from the same place. Dark until Citadel Ares 1 goes live: it
works in the Forbidden Reach alone.

Code:

- `functions/ca-odds.js`: the civic op `caOdds`, which answers with the odds, their parts and the best choice.
- `game/lazy/casend.js`: the list in the map's panel, and the order. `game/parts/js/2026-12-26-ca-send.js` hooks it in.
- `functions/ca-fight.js` `attackOn` and `functions/ca-march.js` `marchReady`: what the odds share with the battle and with
  the departure, so that they cannot drift apart.

## What the asker knows, and nothing else

The odds are worked out by the server, from what the asking nation knows (idea 433). `caOdds` never opens the other nation's
private documents: not its army, divisions, designs, ledger or marches, nor who holds a hex in the field. It reads three:

| Document | What it takes from it | Who can see that today |
|---|---|---|
| `caPublic/{nation}` | its Military Power title, and where its bases are and their levels | everyone |
| `nations/{nation}` | its army number, whether it classifies that, and the land it took in war | everyone |
| `caForces/{asker}/spy/{nation}` | the file the asker's own agents brought home: the higher number of its divisions' strength together ([ca-spies.md](ca-spies.md), #853) | the asker alone |

So two nations that look alike from outside, and to the asker's agents, get the same answer, whatever they hold. A test holds it to that, and to the list
of documents it reads.

An army number a government keeps classified counts only if the asker's agents read it in the last 7 days, as on that
nation's own page. Otherwise it is unknown here too.

## Why a range

Nobody can know yet which divisions the other side has, or where. So the odds have two ends. Both are the real battle
(`attackOn`), against two different defenders:

| End | Who defends | The attack |
|---|---|---|
| at best | its Home Guard alone: no division of its is in range | it was seen by the border patrols every nation has ([ca-warnings.md](ca-warnings.md), #856). With their number at 0: nobody saw it coming, if this division has not fought since it left its base |
| at worst | one division with everything the nation's title allows, dug in, of the branch that does best against this attack on this ground, with its models' weaknesses worked away | it was seen, and the alert was raised there ([ca-plan.md](ca-plan.md), #860): counted for every player's nation alike, as nobody is told whether one stands |

A title is a limit: a Standing Army has under 250 in all (`power.titles`), so no division of its can be stronger, and its Home
Guard is part of that. The highest title has none, and there the worst end is the lowest chance a battle can have.

What narrows the range is public: a low title, and having no base within the longest range there is (`march.range.*`), as a
division that far from home is out of supply. So does a file of the asker's agents, while it counts (`spy.fresh`): no single
division is stronger than all of them together may be.

What widens it:

- a classified army: its Home Guard is not known;
- land it took in war: a division may still hold it, and then its Home Guard does not fight there, so at best next to nobody
  does.

**The chance of the battle itself lies inside the range.** `test/ca-odds.test.mjs` fights 600 battles against armies made at
random, by the real rules, and checks each. With no division of theirs in range, the battle is fought at the best end exactly.

Where the range can be wrong:

- the title is worked out again when something changes a nation's forces, not every minute, so a nation can be just past a
  limit its title does not show yet;
- the defender's Home Guard, and the attacker's own strength, are those of the moment it is asked, not of the arrival;
- a file is of the moment it was written: an army that has grown since can be stronger than it says;
- a third nation's division that holds the hex in the field is not known to the asker, so the page does not name it. The
  server fights whoever stands there.

## The answer

`civic({op: 'caOdds', c, f, d})`: the hex, the nation it belongs to, and up to 40 divisions as `[id, over the sea 0 or 1]`, in
the order the page lists them. → `{ok, rv, c, f, g, mt, dig, al, pat, foe, d, best}` (`pat`: the border patrols see it, so it is no
surprise):

- `g`: the ground, `{terrain, forest}`; `mt`: the asker has Mountain Troops; `dig`: what being dug in is worth; `al`: what an alert is (#860; 0 for a
  computer nation, which raises none).
- `foe`: `t` its title, `top` the limit that sets (null: none), `gs` its Home Guard's strength (null: not known), `gu` its
  units, `hid` classified, `taken` land it took in war, `near` a base of its is in range, `fort` what a base of its on the hex
  adds to whoever defends it (`siege.fort`, [ca-sieges.md](ca-sieges.md)), `seen` the file that counts (`{t, hi}`), when there is one.
- `d[id]`: `p` the two ends of the chance, rounded outwards; `why` it cannot set out now (`ca_mar_ready` with `next`,
  `ca_mar_refit`) or `''`; `su`, `sea`, `out`, `sup` what the surprise, the crossing and the supply do; `lo` and `hi`, each end
  with the four buckets of both sides (`a`, `d`); `u` its battalions one by one.
- `best`: the best odds of those that can set out now, both ends added up. Level to half a percent, the first listed: the one
  that is there soonest.

A division on its way somewhere, or without units, is left out. Refused with `ca_odd_bad`, `ca_odd_nation`, `ca_odd_gone`,
`ca_odd_cfg` (a number of the battle has no value yet) and `ca_off`.

It writes nothing, in a read-only transaction. Thirty questions at once, then one every two seconds.

| Reads | Documents |
|---|---|
| each question | both nations' records, the other's summary, the asker's army, ledger head and designs, its bases (1 query), and 1 for each of its divisions asked about that stands in the field |
| the asker's file on the other nation | 1 |
| the other's army is classified | 1 more: the asker's own private half |

## On the page

Under the panel of the hex the player tapped (`MAP_PANEL`), for a nation with at least one division.

**Land of another player's nation: "Attack with a division".** One row for each division that can reach the hex, the soonest
there first: its name, its odds, Best choice, its readiness, the hexes, how long it takes and when it is there. Then what
speaks for it and against it, only where it counts on this hex: this ground, the branches of the Home Guard, its experience,
battalions below half strength, marks behind, the sea crossing, supply, the surprise and Mountain Troops.

- **The way** is worked out on the page by the server's own rules (`marchRoute`), from its base or from the hex it stands on.
  An attack starts from a hex the nation holds beside the target. It leads through friendly land, and around the land of
  anyone else (#925, [ca-marches.md](ca-marches.md) › Passage). A row names the friends whose land it passes through, and the
  nation whose land it goes around with how much longer that takes. Hexes a nation let it over for a time are open too, as long as the
  division is off them in time (#927, [ca-passage.md](ca-passage.md)); the row says until when.
- **Closed land in the way** can be asked for, where its nation can be: "Ask Zatra for passage…" opens the private room (#927). It also has
  a question under the list: whose it is, how much longer the way round takes, or that there is
  none, and a button "Go to war with Zatra too?". It opens the declaration that nation's own war box offers: the casus belli's
  form, or that box. It looks at the three starting places that are there first, or the three nearest where no
  division has a way, and asks about at most two ways, each at least a tenth longer than it would be.
- **A row opened** shows the battle: forces, situation, ground, support and the strength in all, for both sides, each at both
  ends. Every number is a button that opens its parts; the enemy's only as far as they are known.
- **The order** sends the march (`caMarch`), which the server judges again by its own rules. A refusal is shown in its words.
- **Not at war:** the odds are there all the same, to plan with. The order waits, and the way to an attack without a casus
  belli is offered (`cundAsk`, [ca-undeclared.md](ca-undeclared.md)). It waits too, with the reason, in a truce, while a peace
  offer stands, in days of grace, in the hours after an undeclared war began, with a full conquest cap, and in a war that is
  only an ally's.
- **The Staff HQ** (#808) is among the parts of the support: the asker's own as it is; for a player's nation that has a base,
  none at the best end and one of level V at the worst, for what stands in its bases is never told.
- **A capital or a city** says that winning only lets the division hold the hex.
- **A hex with a military base** says that winning besieges the base ([ca-sieges.md](ca-sieges.md)). The base's own defence is
  in both ends of the odds, and among the parts of the ground.

**The nation's own land, or a hex it holds in the field: "Send a division here…".** Opened, it lists the divisions that can
move there, with their time and whether they would be in supply. A move costs no readiness and has no odds.

A computer nation's land has the same list once its army is there ([ca-npc-armies.md](ca-npc-armies.md), #810). Its army
number is worked out as its page does, and it has a title and bases like any nation. Nothing is listed for an ally, a nation
the moderators have hidden, or a computer nation with no army. Today's Attack button stays as it is until Citadel Ares goes live.

The page asks once for a hex and keeps the answer for a minute, or until the nation's army, the other one's title, bases or
army number change. It listens to nothing new.

## Tests

- `test/ca-odds.test.mjs`: no private document is read; alike from outside, alike in the answer; the range holds, and is no
  wider than it has to be; what narrows and widens it; the buckets add up; the best choice; the refusals and the gate.
- `test/ca-send.test.mjs`: the list, the rows, the numbers' parts, the order and why it waits, on the server's own answers.
- `test/ca-send-e2e.mjs` (`npm run test:ca-send`): in a real page on the emulators, from a tap on the map to the battle, whose
  chance is inside the range that was shown.

## Left for later

Air wings, fleets and allies in the support bucket; the report of battles while away (#835); the planned way drawn on the map before it is sent.
