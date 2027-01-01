# Keep your army, or stand it down

Operation Citadel Ares, part 1b (#809; idea 439 in the private design document). Code:

- `functions/ca-stand-core.js`: the rules, pure;
- `functions/ca-stand.js`: the civic op `caStand`;
- `game/parts/js/2027-01-10-ca-stand.js`: when the page asks, the answer, and the notice that stays until there is one;
- `game/lazy/castand.js`: the window, fetched only by a nation that is asked.

Muster Day ([ca-muster.md](ca-muster.md)) turns a nation's army into units without asking. At its first visit after that the
nation is asked once: keep the army, or stand it down and get its price back. Not every player wants to run an army, and
an army costs food, oil and iron every day ([ca-upkeep.md](ca-upkeep.md)).

## The two answers

| Answer | What happens |
| --- | --- |
| **Keep it** | Nothing changes. The choice is sealed in the army ledger |
| **Stand it down** | The units Muster Day gave are disbanded, and the divisions that leaves empty with them. The nation gets their price back. The free base stays, with its buildings and its free move, and so does the Home Guard, which is worked out live and was never mustered |
| **No answer** | The army is kept. Nothing is written |

An answer is final. Standing down asks once more before it is sent.

**Which units.** The ledger knows them: built with origin `muster`. What left the army since, of the same model, is taken off
first: lost, deserted, sold, given or disbanded. So units the player built and paid for are never stood down. They stay, and so does
a division that still holds some. The units are taken from Muster Day's own divisions first, then from those in no
battalion, the reserves, and last the divisions formed since; within a battalion the oldest marks go first.

**What comes back.** `muster.refund` (the whole) of each unit's tier I price, as the config has it on the day of the answer,
each material rounded up once to a whole unit, as an order's price is. What was paid for refits since is not returned. The refund goes into the stock even
when the warehouses are full.

**When it cannot be done.** Each refusal writes nothing.

| Code | Why |
| --- | --- |
| `ca_sd_away` | a division that holds some of the units is away from its base |
| `ca_sd_drill` | it is in a drill |
| `ca_sd_refit` | some of the units are in refit |
| `ca_sd_siege` | their base is under siege |
| `ca_sd_stale` | the army changed since the window was opened (`rv`): the window looks again |
| `ca_sd_late` | the week is over |
| `ca_sd_done` | answered already, the other way |
| `ca_sd_none` | the nation was not mustered, or has nothing left to stand down |
| `ca_sd_nation`, `ca_sd_bad` | no nation in this region; not an answer |

## Until when

The question waits for the nation's first visit, however late that is. Seeing it starts a week (`STAND_DAYS`, 7) of the
region's own time: 7 days in a real region, 1¾ in the Forbidden Reach. The window opens by itself that one time. If it is closed
with **Decide later**, a notice at the top of the Cities page and of the Armed Forces page asks again until the week is over.

The window waits while the page is hidden, another window is open, the player is typing, or the nation is moving, as the
battle pop-up does ([ca-battle-report.md](ca-battle-report.md)).

## Who is asked

- Every nation with Muster Day's mark (`caForces/{uid}.mu`), players and nations that quit alike. One that quit is asked if it
  comes back and some of its units are still there ([ca-quit.md](ca-quit.md)). With none left the question is closed (`none`).
- **Computer nations are not.** They are mustered apart ([ca-npc-armies.md](ca-npc-armies.md)), have no such mark and keep their armies.

## What is stored

On the mark of Muster Day, in the army record:

- `mu.q`: `{t, x}`, when the question was first shown and until when it can be answered;
- `mu.a`: `{k, t, u, p?, r?, cv?}`, the answer: `keep`, `down`, or `none` when nothing was left to ask about; `u` the units it was about; for `down`, `p` what came back, `r` its id
  and `cv` the config version its price was read from.

In the ledger ([ca-ledger.md](ca-ledger.md)), origin `stand`, in the transaction of the answer: one `stand` entry; for `down` also a
`disband` for every model and mark, a `refund` for every material, and a `div` for every division that went.

The refund waits in `rfo` on the army record, as the price of a refit called off does ([ca-refits.md](ca-refits.md)). The
page puts it into the stock and lists its id in `n.cfb` in one commit, so it is never paid twice. The id comes from the nation and its Muster Day,
so an answer sent twice pays once. The saved nation gets no new field.

## The op

`civic({op: 'caStand', a})`, part ca1, paced 10 a nation, one back every 5 seconds:

| `a` | Answer | Reads | Writes |
| --- | --- | --- | --- |
| `see` | `{ok, rv, x, n, mix, p, s, d, why?, say?}`, or `{ok, n: 0}` | the nation, its army record, its bases, its ledger | 1 the first time, then none |
| `keep` | `{ok, rv, n}` | the same | 3 |
| `down` (with `rv`) | `{ok, rv, army, rfo, n, p}` | the same | 3, and its Military Power |

## Dark until the switch

`caStand` is one of ca1's ops, so outside the Forbidden Reach it is refused (`ca_off`) while the switch is off, and the
writes are gated again. The page asks, draws and fetches nothing where ca1 is off: `test/ca-dark-e2e.mjs` holds it to that.

## Tests

- `test/ca-stand.test.mjs` (test:fx): the rules, 300 drawn armies, the op on a stand-in Firestore, the gate, and the page on a
  stand-in game.
- `test/ca-stand-store.test.mjs` (test:admin, emulators): a mustered nation keeps its army and another stands it down through
  the callable; two answers at once; the ledger's chain; a real region refused.
- `test/ca-stand-e2e.mjs` (`npm run test:ca-stand`): both answers in a browser, in the Forbidden Reach.

## Design choices (signed off by the owner, 1 January 2027)

1. A full refund is the tier I price of each unit, as the config has it on the day of the answer.
2. Only Muster Day's own units go. What the player built stays.
3. Divisions left empty go; one that still holds other units stays.
4. The free base stays, with its free move and its buildings, also those that moved in from the cities (#808).
5. The question waits for the first visit, then stands for 7 days of the region's time.
6. No answer means the army is kept. An answer is final.
7. Not while a division is away, in a drill, in refit or under siege. A war by itself does not stop it.
8. Computer nations are not asked.
