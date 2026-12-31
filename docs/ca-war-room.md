# The War Room

Part of Operation Citadel Ares (#861, on #763, #848 and #859; ideas 387, 443 and 491 in the private design document). One page
for everything to do with war, with the daily muster first. Behind the switch `ca1`: it is in the Forbidden Reach while that
switch is off. A real region keeps its war office, at the same address and as it was.

It is a page and nothing more: it changes nothing on the server, and holds no rule of its own. Each thing on it is worded and
pressed where it belongs (the divisions' cards, a warning's card, the war box, a base's siege), so a button here is the same
button, and a rule that changes there changes here.

## The files

- `game/lazy/cawarroom.js`: the page, with its styles. Fetched when the page is opened, with the divisions' own lazy pages.
- `game/parts/js/2027-01-05-ca-war-room.js`: its hooks. The menu entry, what is folded, the day's older battles, and drawing it
  again as news comes in.
- `NAV_WHEN` in `game/parts/js/0380-round-11.js`: pages that are in the menu only while their test holds. The War Room is the first.
- `woFront` and `woGroundItems` in `game/parts/js/0980-deep-links.js`, `homeHTML`, `whereText` and `marchOf` in
  `game/lazy/cadivs.js`, `brief` in `game/lazy/cawar.js` and `all` in `game/lazy/cawarn.js`: parts of the old pages it shares.
- Tests: `test/ca-war-room.test.mjs`, and in the browser `npm run test:ca-war-room` and `npm run test:ca-dark`.

## Where it is

At `#war`, where the war office is, with an entry of its own in the menu after Diplomacy (the war office was reached from
Diplomacy alone). Links that said "war office" say "War Room" there. The menu entry carries no number: the attacks on their
way are counted on the World map's entry, where they are drawn.

## What is on it, in order

| Section | What it shows | Where it comes from |
| --- | --- | --- |
| Daily muster | readiness as points held of all there are, with the divisions below full (four at most) and when their next point comes; the battalions behind the current mark of their model, with the way to refit them; the warnings, and the divisions that fell back and wait for an order | the army record, the designs, `CWN`, the bases |
| Wars and demands | the casus belli that are open; each war, with its score bar, what is demanded and how it ends; the wars of one's allies | [ca-casus.md](ca-casus.md), [ca-wars.md](ca-wars.md) |
| Marches | the enemy's that the border patrols have seen, the nearest first, with the alert; the nation's own, the next to arrive first, with Order home; how many divisions are at their bases | [ca-warnings.md](ca-warnings.md), [ca-plan.md](ca-plan.md), [ca-marches.md](ca-marches.md) |
| Sieges | the bases of the nation under siege and those it besieges, with when the final storm comes; a capital under siege | [ca-sieges.md](ca-sieges.md) |
| Today's losses | units lost of the army, by model; soldiers; the hexes others took; the day's limit on the hexes the nation takes; the battles, each to see again | the battle reports, the nations' records |
| War channels | those that are open, with their last lines, and the earlier ones | [ca-channel.md](ca-channel.md) |
| The regular army | the old war office's cards: the strip, where one may attack, war weariness, the ground, the cities, the reports | as before |

- **A day** is the one the limit on hexes taken goes by (`gsWin`): the last 21 hours.
- **What it can still lose** ([ca-caps.md](ca-caps.md), #849) stands beside what was lost, by the server's own count: the hexes of the 28,
  until when no more can be taken, and how many more units can be destroyed in its defence before the rest are only battered.
- The Home Guard's losses are not the army's: its battles count, its soldiers count, its units do not.
- **The older battles of a busy day.** The page follows the last eight reports. When all eight are of the last day it reads the
  others of that day once, and again only when more than eight came since, after ten minutes at the soonest (200 at most). It is
  the only read of its own.
- The designs (`ca.refit-designs`) are followed while the page is open, for the refits due, and the nation's count of what it lost
  (`ca.cap-day`), for the limits.

## Drawing it again

News draws the page again within a second: a warning, a march, a battle, a siege, a division that changes. Each minute only the
muster, the marches, the sieges and the losses are drawn again, because times count down there; not while the focus is in them.
While the page is hidden nothing is drawn.

A war is open on a computer, and folded on a phone (700 pixels or less), with its score in its line. So are the regular army's
cards. What the player opens or
folds stays so for the visit, by the game's own memory for folding parts (`data-uxk`).

## On a phone

One list, in the same order: the muster, then the wars, one line each, and the regular army folded at the end. No cards and no
columns. Nothing is left out.

## One pop-up for battles that belong together

Battles against one nation that wait together are one pop-up: [ca-battle-report.md](ca-battle-report.md), "The pop-up".
