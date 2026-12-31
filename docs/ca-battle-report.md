# The battle report and its pop-up

Operation Citadel Ares, part 1d (#834; ideas 207 to 210, 212, 261, 264 and 476 in the private design document). Every battle
of a nation opens a pop-up: about five seconds of the battle, which can be skipped, then the result. Dark until Citadel Ares 1
goes live: it works in the Forbidden Reach alone.

Code:

- `functions/ca-report-core.js`: what each side may know, with nothing of the database in it.
- `functions/ca-march-due.js` (`fightKeep`): writes each side's report in the battle's own transaction; a final storm's too
  (`functions/ca-siege-due.js`).
- `game/parts/js/2026-12-26-ca-battle-popup.js`: which battles open the pop-up, and when; the list; the setting.
- `game/lazy/careport.js`: the pop-up, the scene and the divisions' flags, with their styles; fetched with the first battle.

## The report

`caForces/{uid}/rep/{battle}`, with the battle's own id (`caBattles/{battle}`, which only admins read). A player nation on
either side gets one of its own; a computer nation gets none. Only its own nation can read it, and the server alone writes it.
Firestore deletes it 90 days later (`REPORT_DAYS`, the TTL on `exp` in `firestore.indexes.json`).

| Field | What it says |
|---|---|
| `k` | `at` an attack on a hex, `storm` a base's final storm |
| `s` | this side: `a` it attacked, `d` it defended |
| `o` | the other nation's id |
| `c`, `at`, `g`, `sea` | the hex, the time, its terrain and forest, and whether the attack came over the sea |
| `w` | whether this side won |
| `p`, `q` | the attack's chance and the dice, whole numbers out of 100: the attack wins on a roll under its chance. Rounding never contradicts who won (`diceOf`) |
| `ls` | once the attack won, what became of the land, as in [ca-marches.md](ca-marches.md) |
| `bs` | the name of the base on the hex |
| `me` | this side, whole: its division `d`, its number `n` and type `ty`, or `hg` the Home Guard, or `no` nobody; each battalion `u` by model, mark and sections with how many went in (`c`), were lost (`l`) and were battered instead (`b`, [ca-caps.md](ca-caps.md), #849); its killed `k` and wounded `w`; the experience `xg`; the readiness left `rd`; `dug` in; `al` when it defended on alert ([ca-plan.md](ca-plan.md), #860; the enemy's report never says so); `gone` when it was wiped out; and `f`, what counted |
| `him` | the enemy: its division's number `n` and type `ty`, or `hg`, or `no`; by branch `b` which models `m` came and how many units it lost, as a range (`lo`, `hi`; `hi` null is "or more"); `dug` in; `gone`; `hc` when the day's limit held its losses down, without a number |

**What is seen of the enemy** is what a battlefield shows. Its losses are told as nothing, 1 to 4, 5 to 9, 10 to 24, 25 to 49,
50 to 99, 100 to 249, 250 to 499, 500 to 999, or 1,000 and more (`HURT`): the same steps for every battle. Never in a report:
how many units the enemy had, their marks and sections, its soldiers, experience, readiness, strength or supply. The type and
rough size of a division that was fought is #883's.

**What counted** (`f`) is the share each factor changed this side's own strength by, from the formula's own working
([ca-battle.md](ca-battle.md)): surprise, the ground, experience and morale, what slowed it; and for a defender the
terrain and its works. The match-up is told as better or worse only, since its number would give away what the enemy brought.

`test/ca-report.test.mjs` holds that nothing private of the enemy's changes a report, and that a report has these fields and no
others.

## The pop-up

It opens for each battle whose report arrives while the page is open (listener `ca.battles`: the last eight). What was fought
before is in the list on the Cities page; what happened while the player was away is #835's. It waits while the page is hidden,
another dialog is open or the player is typing. Battles against one nation that wait together are one pop-up (#861): the latest
in full, a line above its result that says there are more, and a list of all of them, each to choose; a battle against the same nation
that comes while the pop-up is open joins its list. Those against another nation wait behind it, and closing one leaves the
rest in the list. Campaigns do not exist yet; when they do, one pop-up tells the battles of one campaign. One tab shows a
battle, not two (`statehood.crp.seen`).
A hex won while the page is open is told by the pop-up alone: the notice "Your division took a hex" would give the end away
(`CMR.told`).

First the scene, with both sides' flags and names above it and no word of who won. Then:

- **Result:** what happened, the dice on the scale of the chance, the units lost by model and mark, the soldiers, the
  experience and the readiness left, and the enemy's losses by branch.
- **Details:** what counted for this side, what was seen of the enemy, where and when.

The attack of today's war, from the Attack button, keeps its own report in the war box until Citadel Ares 1 goes live.

## The scene

`scene(r, {still, quiet})` gives the HTML. It is a stage of 640 by 300 with the ground at the back (lowland, hills or mountains,
a forest, the sea at the attacker's back, a town, a base with its wall) and each unit on a layer of its own. The attacker comes
from the left and the defender is turned round on the right, or stands already behind sandbags when it was dug in.

- The units are the kits' own drawings ([ca-kits.md](ca-kits.md)); a soldier carries the model's real weapon (`soldier`). One's
  own units have the sections of their design; the enemy's are drawn as Mk 1, since its marks are not known.
- How many stand there follows from which models came, never from how many. So the picture tells nothing the words do not.
- Each army's paint follows its nation's colour, toned down; two nations of one colour are told apart by a lighter paint
  (`paints`).
- **The scene as it stands is its last picture.** The class `crp-go` plays what leads up to it, for five seconds
  (`PLAY`), and only by `transform` and `opacity`. So Skip, reduced motion and the switch all do the same: leave that class out.
- Each model is drawn once and pointed at after that (`<use>`).

**The switch** "Play the animation" is in the pop-up, and in Settings, Accessibility, Motion and flashing ("Play battles"), kept
on the device (`statehood.crp`). With reduced motion the picture stands still and the result is there at once. With No flashing
the units move, without a muzzle flash, a burst or a tracer.

## A division's flag

`divFlag(flag, d, label)`: the nation's flag with a gold fringe, the emblem of the division's type on a round shield and its
number on a ribbon; the Home Guard has an emblem and no number; a division that was wiped out has its flag struck through. Any
page may use it.

## Dark

The resolver writes reports where it fights battles: the Forbidden Reach, while `ca1` is off. The page follows, fetches and shows
nothing in a real region until then, and its setting is not there either.

## Tests

- `test/ca-report.test.mjs`: the report: the ranges, the dice, both sides, what is never in it, the resolver's battles and storms,
  the rules.
- `test/ca-popup.test.mjs`: the words for every end of a battle, the scene, the paints, the flags, and which battles open the pop-up.
- `test/ca-popup-e2e.mjs`: a battle in the browser opens it; the rest of this page on the emulators.
- `test/ca-dark-e2e.mjs`: a real region.

## Not here

- "While you were away": #835. The size of the division that was fought, and what else reconnaissance tells: #883.
- The defender's push message and letter about a battle.
