# Citadel Ares: leave, made safe

Issue #852, part ca1: ideas 450 and 270. A player who goes away asks for leave. While it lasts nobody can begin a war with the nation.
Where Citadel Ares 1 is off, holiday mode is as it was.

| What | Where |
|---|---|
| the rules, with no import, clock or Firebase | `functions/ca-leave-core.js`; the game's copy is `game/lazy/caleavecore.js` (`node tools/ca-leave-lazy.mjs`) |
| the op, the due event and the look at a save | `functions/ca-leave.js` (`caLeaveOp`, `LEAVE_DUE`, `leaveSave`) |
| who is at war, or has a casus belli open | `openWith` in `functions/ca-quit-leave.js`, which a move to another region asks too |
| who may begin a war with whom | `judged` in `functions/ca-power.js`, by `lvWar` |
| on the page | `game/parts/js/2027-01-11-ca-leave.js`, and the card in `game/lazy/caleave.js` |

## The limits

| Number | Default | What |
|---|---|---|
| `leave.most` | 14 days | The most days a leave can be asked for |
| `leave.total`, `leave.over` | 21 days in 60 | No more leave than that in any sixty days. Every window that ends while the new leave is on is held to it |
| `leave.wait` | 24 hours | How long after it is asked for it begins |

They are in the portal. While one of them is empty no leave is given (`ca_lv_unset`). Days and hours are the region's own, so in the
Forbidden Reach they go four times as fast.

## From asking to coming back

`civic({op: 'caLeave', a: 'ask', n})` and `civic({op: 'caLeave', a: 'end'})`, paced 10 a nation, one back every 5 seconds.

1. **Asked for.** The army record gets `lv {q, a, b, due}`: when it was asked for, when it begins and ends, and its due event. Nobody else can
   see it. Until it begins the nation can be attacked as ever, and it can be called off.
2. **It begins** with the due event `leave`, only if no war and no casus belli is open then, with a computer nation neither. Otherwise it is
   off: `lv.no {w, t}` says why, and the player gets a notification, and a letter when they take war letters.
   - Every division in the field is called home, as its player would call it. It spends the time on the road.
   - Every base is on Hold ([ca-plan.md](ca-plan.md)): an order to fall back is taken back.
   - The public summary says until when (`lv`, [ca-forces.md](ca-forces.md)), and so does the region's base map.
3. **While it is on**
   - nobody begins a war with the nation: no casus belli, no declaration without one, and no march on a war that is not there;
   - it begins none itself, with a computer nation neither, and no division of it sets out (`ca_mar_leave`);
   - its army costs what units in reserve cost (`upkeep.reserve`), and its days of morale pass with nothing changed: nobody deserts;
   - no edicts come, and the fade clock waits, as in holiday mode.
4. **It ends** by itself, or sooner when the player says so. What it had of it counts towards the limit (`lv.l`). A new one takes its 24 hours
   again, so nobody steps out for an attack and back in.

Buildings, upgrades, research and orders go on. So do readiness and trade.

## The saved record

- `n.away {a, b}` is the holiday in the nation's shared record. With leave it is the leave's own window, future ones too. The edict clock and
  the fade clock skip it, as they always did.
- `leaveSave` looks at a save that changes it. Where leave is the rule, the record keeps the leave, the holiday it had already, the same one
  ended sooner, or none. So nobody stretches a holiday by changing the record.
- A holiday from before the go-live runs on until its end. It protects from nothing, as before.
- A leave that did not begin still keeps edicts away until its end, as the player is not there. The card offers to let them come.
- `n.cup.lv {a, b, food, oil, iron}`, in the half only its player reads, is what the army costs in reserve. The stock that grew while the
  player was away is counted in parts, each at its own rate. The army record says when leave was on; the saved bill is for a page that has
  not read it yet.

## The refusals

`ca_lv_bad`, `ca_lv_nation`, `ca_lv_unset`, `ca_lv_days`, `ca_lv_on`, `ca_lv_asked`, `ca_lv_full`, `ca_lv_room`, `ca_lv_war`, `ca_lv_casus`,
`ca_lv_none`: the words are in `LV_WHY`. A war refused for leave, on either side, is `ca_cas_leave`, and the page takes it back.

## What the player sees

- **Settings › Edicts**: the card Leave in place of Holiday mode: what it does, how many days there are, when it begins, and how to end it.
- **A word at the top** of the first page, the War Room and the Armed Forces page, from the day it is asked for.
- **On a phone** a nation with divisions sees "Going away?" on its first page. Not now puts it away for a month.
- **On another nation's page**: until when it is on leave, and no war to declare.

## Design choices, for the owner to sign off

1. **Leave takes the place of holiday mode** where Citadel Ares 1 is on, so there is one way to go away. It lasts two weeks at the most, where a
   holiday lasted up to a month.
2. **A nation on leave begins no war and sends no division out.** It cannot attack from behind its own protection.
3. **Nations with no army can have it too**, as they can be attacked as well.
4. **Its player can keep playing.** Leave stops wars and edicts, not building or trading.
5. **A casus belli stops it too**, one the nation sent itself as well. Otherwise it could threaten a war and be out of reach before the answer.
6. **Readiness goes on.** The divisions are fresh when the player is back.
7. **A leave that does not begin** still keeps edicts away.
8. **Propaganda** is not in the game yet. The part that adds it has to leave a nation on leave alone: `lvOn` says whether it is.

## Dark

`caLeave` is a ca1 op, every write is gated, and `leaveSave` reads nothing for a save that changes neither the holiday nor a war. In a real
region nothing of it is asked, drawn or kept while the switch is off.

## Tests

`test/ca-leave.test.mjs` and `test/ca-leave-page.test.mjs` (`npm run test:fx`), `test/ca-leave-store.test.mjs` (`npm run test:admin`), and
`test/ca-leave-e2e.mjs` in a browser (`npm run test:ca-leave`).
