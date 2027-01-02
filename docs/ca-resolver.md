# One resolver per region

Operation Citadel Ares, part 1a (#792; idea 435 in the private design document). Code: `functions/ca-resolver.js`.

Everything that falls due in a region is a **due event**: a march arriving, a siege ending, a warning. One resolver
handles them all, in order of arrival. Each run is one transaction, and it doesn't matter whether the tick or a
player's request set it off.

## The order

1. When the event falls due (`at`).
2. Ties: when it set off (`dep`), the earlier first.
3. Then its id.

`dueCmp` is that order. A run sorts what it read by it, whatever order the database returned.

An event is never due before it was added: `dueAdd` holds `at` to the server's time. So a run never meets an event
earlier than one it has already handled, and the order holds across runs.

## A run

`resolveRun(db, reg, { now, by, kinds })` is one transaction:

1. It reads the region's run record (`caRes/{reg}`) and its earliest due events, at most 50 (`RES_BATCH`), by region
   and time.
2. It runs every handler's `load` first, in the events' order. Firestore wants a transaction's reads before its writes.
3. It runs every handler's `run`, in the same order.
   - `ctx.state` is shared by the run's handlers, so a later event sees what an earlier one changed (a ledger head, an
     army).
   - `ctx.run` holds the ids of the run's own events, so a handler can leave alone one the run is about to handle (a
     change of the ground leaves a march arriving in the same run as it was timed).
   - `ctx.add(tx, {k, at, dep, u, x, d})` adds a due event in the run's transaction (a march turning home after a battle
     lost, #828). It falls due in a later run. `ctx.drop(tx, db, id)` calls one off (an order's next batch, when its
     factory has another line and the batch comes sooner, #820).
   - `ctx.conf` and `ctx.dice` are set only in tests (`resolveRun`'s and `resolveRegion`'s `conf` and `dice`): the config a
     battle is fought with, and its dice. Otherwise a battle reads the config (`caCfgLoad`) and rolls on the server.
4. It deletes the events it handled.
5. It moves the run record on (`n`, `t`, `c`, `by`, and `last`, the key of the last event) and writes the run's log
   (`caRes/{reg}/log/{n}`).

A run with nothing due writes nothing.

**Exactly once.** Two runs at once might be the tick and a player, two players, or two server instances. They meet on
the run record and on the events. Firestore lets one commit; the other runs again and finds those events gone. Every
event is handled exactly once, and the runs taken in turn handle them in order.

**A handler refuses** by throwing before it writes. Its event is dropped, the reason goes in the run's log, and the run
goes on. A poisoned event never holds up its region. An event of a kind with no handler is dropped the same way.

**A backlog.** `resolveRegion(db, reg, …)` runs again while a run was full, up to 10 runs a call (`RES_RUNS`). The rest
waits for the next call, still in order.

## Who sets it off

- **A player's request:** the referee callable's op `caResolve` (`functions/index.js`). It runs inside the existing
  callable, so nothing new is deployed.
  - It resolves the caller's region (`caRegionOf`): a Forbidden Reach test account's, or its nation's.
  - Answer: `{ok: true, n, runs, more}` (`n` leaves out the looks at marches and the warnings told later, so that nobody learns from it that one is near:
    [ca-warnings.md](ca-warnings.md)), or `{ok: false, why: 'nation'}` for a caller with no nation.
  - It is paced: 20 at once, then one every 5 seconds.
  - The page asks through the shim's referee client, `window.claude.use('referee')` › `caResolve()` (`src/shim.js`, added
    with #798: the referee client has named methods, no `request`). A base's card asks once its upgrade's hours are up.
- **The tick:** every five minutes in the real regions and every 75 seconds in the Forbidden Reach, it calls the
  same `resolveRegion` for each region with something due (#793, below).

Whichever comes first handles an event; the other finds it gone.

## The tick

Code: `functions/ca-tick.js` (`resTick`). It waits for nobody: a march arrives and a siege ends while every player of
the region is away.

| Where | How often | Run by | Database |
|---|---|---|---|
| The real regions | every 5 minutes | its own scheduled function, `caResolveTick` (`TICK_SCHEDULE`) | `(default)` |
| The Forbidden Reach | every 75 seconds (5 minutes at the Reach's rate) | the Reach's own tick, job `resolver` in `FR_TICK_JOBS` (`functions/forbidden-tick.js`), on the every-minute `haaleshExileClock` | the Reach's, as the Reach |

**It reads only what is due.**

1. One query asks for the earliest events due (`at <= now`), at most 100 (`TICK_SCAN`), with their region alone
   (`select('reg')`).
2. Each region it names is resolved in turn, the one with the earliest event first.
3. A full answer means a backlog, which could hide another region's events behind it. Then every other known region
   is asked on its own (one read each, the same shape as a run's query), and each one with something due is resolved.
   The known regions are the game's list (`functions/civic-data.json`) in `(default)`, and the Reach's own region in
   the Reach's.

**The real regions while `ca1` is off.** The tick reads the switches (one document) and stops. Nothing can fall due
there before go-live (`dueAdd` refuses), and events left by a turn-back wait until the part is on again. The Reach
needs no switches: every part is always on there.

**An event in the wrong database** (another region's in the Reach's, the Reach's in `(default)`) is never resolved
there. The tick leaves it and names its region in the report (`stray`), which the logs show as a warning.

**A failure.** One region's failure keeps no other waiting: its events stay for the next tick or a player's request,
and the logs show it as an error. A tick that fails is not retried (`retryCount` 0): the next one finds the same events
still due. Ticks never overlap: one instance, and a timeout (240 s) under the five minutes between them.

**The logs** (Firebase console › Functions › caResolveTick): nothing for a quiet tick, a line for one that resolved
something. The Reach's tick logs its whole report (`Forbidden Reach tick`), the resolver's part included.

**The set-up.** Like `homeLive`, it needs the project's Cloud Scheduler set-up (README.md, Owner setup, step 5.2).
Where `scripts/schedule-ready.mjs` finds it missing (the staging project today), Deploy and Preview leave the
scheduled functions out with a warning and deploy everything else. Cloud Scheduler's job is
`firebase-schedule-caResolveTick-europe-west1`; it can be forced to run from the Google Cloud console.

**What else runs on it**, after what was due and only while `ca1` is on: the computer nations' turns (`npcTick`,
[ca-npc-armies.md](ca-npc-armies.md)) and, on the tick of each full hour, the regions' base maps (`mapTick`, one read a region;
[ca-base-map.md](ca-base-map.md), #1200). In the Reach both are jobs of its own tick (`npcs`, `basemap`).

The emulator runs no schedules, so the tests call `resTick` and `frTick` directly.

## The kinds

| Kind | What | Its handler comes with |
|---|---|---|
| `arrive` | a march arrives: a move arrives, an attack fights its battle (or becomes a move, or stops); a march home frees its division | #825, #827 and #828, `MARCH_ARRIVE_DUE` in `functions/ca-march-due.js` (`docs/ca-marches.md` › The march rules, The battle at arrival) |
| `siege` | a base's siege ends: the final storm, or it is lifted (`x` the base, `d.c` its hex, `d.o` its nation) | #832, `SIEGE_DUE` in `functions/ca-siege-due.js` (`docs/ca-sieges.md` › What ends it) |
| `warn` | a march is looked at, and the nation it is on warned if it is seen (`x` the march) | #856, `WARN_DUE` in `functions/ca-warn-due.js` (`docs/ca-warnings.md`) |
| `pass` | an army comes onto friendly land, and its host gets its line (`u` whose march, `x` the march, `d.i` the stretch) | #925, `PASS_DUE` in `functions/ca-pass.js` (`docs/ca-marches.md` › Passage) |
| `ask` | a request for passage was not answered in time, or a passage is over: what is still on that land clears it (`u` the guest, `d.p` the two nations, `d.w` `war` when a war ends it) | #927, `ASK_DUE` in `functions/ca-ask-due.js` (`docs/ca-passage.md` › How it ends) |
| `tell` | a warning held back is told (`x` the march), or a player's gathered letter goes (no `x`); `u` whom | #859, `TELL_DUE` in `functions/ca-warn-tell.js` (`docs/ca-warnings.md` › How it reaches the player) |
| `baseUp` | a military base's upgrade ends: the base gets its new level | #798, `BASE_UP_DUE` in `functions/ca-base-levels.js` (`docs/ca-bases.md` › Levels) |
| `bldUp` | a base building's build ends: the building stands at its new level | #799, `BLD_UP_DUE` in `functions/ca-base-bld.js` (`docs/ca-base-buildings.md`); it shares `baseUp`'s load, and a factory's reads the open orders too, whose queue gets its new line (#820), and the army record, whose refits get its new bay (#821) |
| `ground` | the ground changed on some hexes: every march on its way through them is timed again | #825, `MARCH_GROUND_DUE` in `functions/ca-march-due.js` (`docs/ca-marches.md` › When the ground changes) |
| `phaseUp` | a design phase ends: the server seals it (`x` the model, `d.n` the phase) | #814, `PHASE_UP_DUE` in `functions/ca-phase.js` (`docs/ca-phases.md` › Sealed by the server) |
| `orderUp` | a batch of an order for units is done: the units come in (`x` the order) | #819, `ORDER_UP_DUE` in `functions/ca-order.js` (`docs/ca-orders.md` › A batch is done) |
| `refitUp` | a battalion's refit is done: its units get their new mark (`x` the refit) | #821, `REFIT_UP_DUE` in `functions/ca-refit.js` (`docs/ca-refits.md` › A refit is done) |
| `drillUp` | a division's drill is done: its battalions below Veteran gain the drill's experience (`x` the division) | #805, `DRILL_UP_DUE` in `functions/ca-drill.js` (`docs/ca-drills.md` › A drill is done) |
| `morale` | a day of a nation's base morale: each base moves a step, units may desert, and the next day is put down. The army of a Dormant nation leaves on it (#851, `docs/ca-quit.md`) | #804, `MORALE_DUE` in `functions/ca-upkeep.js` (`docs/ca-upkeep.md` › The server's day) |
| `casus` | a casus belli's last day passes, or its sender is free again: it ends, and one without a battle costs its sender's reputation (`x` the casus belli) | #840, `CASUS_DUE` in `functions/ca-casus-due.js` (`docs/ca-casus.md` › What ends one) |
| `war` | a war is over as things stand, an offer of peace takes effect, or its truce ends (`d.p` the two nations) | #844, `WAR_DUE` in `functions/ca-war-due.js` (`docs/ca-wars.md`) |
| `halt` | a ceasefire, a peace or the end of a war whose other nation is gone (#851) takes effect in the field: marches called back, sieges stopped or lifted, divisions home (`d.p` the two nations, `d.w` `cease`, `peace` or `gone`) | #845, `HALT_DUE` in `functions/ca-halt-due.js` (`docs/ca-ceasefires.md`) |
| `pause` | the wars of the region are paused, or that pause ends sooner or later: marches, sieges, wars and casus belli move, 40 a run (`d.i` the pause, `d.c` how far it came) | #846, `PAUSE_DUE` in `functions/ca-pause-due.js` (`docs/ca-pause.md`) |
| `leave` | a leave begins, if no war and no casus belli is open then, or it ends (#852, [ca-leave.md](ca-leave.md)) |
| `pact` | a nation that waited for peace joins or leaves its defence pact (#850, [ca-pacts.md](ca-pacts.md)) |

`baseUp` was the first with a handler, then `bldUp`, `arrive`, `ground`, `phaseUp`, `orderUp`, `refitUp`, `casus`, `war`, `siege`, `warn`, `halt`, `pause`, `leave` and `pact`. Handlers that seal in a
nation's ledger share its head through the run (`ledgerOfRun`; one that read the head itself, as a battle does, shares it
with `ledgerShare`), so two seals of one nation in a run follow each other. A kind named with no
handler yet is refused by `dueAdd` (`ca_due_kind`) until its feature comes. A handler is
`{n, load?(tx, ev, ctx), run(tx, ev, loaded, ctx)}`, added to `RES_KINDS`. A kind is added, never renamed, because its
key is stored in every event.

## Where it lives

In the database of whoever calls (`functions/db.js`). The Forbidden Reach's events are in its own database.

| Document | Holds |
|---|---|
| `caDue/{id}` | a due event: `{reg, k, at, dep, t, u?, x?, d?}` |
| `caRes/{reg}` | the region's run record: `{n, t, c, by, last: {at, dep, id}, pz?}`; `pz` is the latest pause of its wars ([ca-pause.md](ca-pause.md)), and an event it holds up is moved before it runs |
| `caRes/{reg}/log/{n}` | each run that handled anything: `{n, t, by, ev: [{id, k, u?, at, dep, ok, why?}]}` |

The fields of a due event:

- `reg` is its region and `k` its kind.
- `at` is when it falls due and `dep` when it set off, both in ms by the server's clock. The Forbidden Reach's faster
  clock is already in the times its features give it (`regionMs`).
- `t` is when it was added.
- `u` is whose it is, `x` what it is about (a march), and `d` a small payload for its handler (at most 2,000
  characters).

**The index** is `caDue` by `reg`, `at` and `dep`, ascending (`DUE_INDEX`, in `firestore.indexes.json`). Both
databases get it; deploy sends the same indexes to the Forbidden Reach's. A second one, by the hexes of an arrival's
route (`d.h`) and `reg` (`MARCH_INDEX`, #825), serves a change of the ground's question (`docs/ca-marches.md`).

**The rules:** no client reads or writes any of them. Admins read them.

## The gate

`resolveRun`, `resolveRegion` and `dueAdd` are refused (`ca_off`) outside the Forbidden Reach while `ca1` is off. The
tick asks the switches before it reads any event, and does nothing in a real region while `ca1` is off.

The op `caResolve` is registered under `ca1` (`CA_OPS`, server and page alike), so the gate refuses it before the
referee dispatches. The page doesn't send it yet; 1d's marches will, when an arrival falls due.

## For a builder

```js
import { dueAdd, dueDrop } from './ca-resolver.js';
// in your transaction, when a march sets off:
const id = dueAdd(tx, db, { reg, parts, k: 'arrive', at: arrival, dep: now, u: uid, x: marchId, d: { to: hex } });
// recalled:
dueDrop(tx, db, id);
```

Add the kind's handler to `RES_KINDS` in the same PR:

- `load` reads what the handler needs, for example `forcesLoad` for both sides of a battle (`docs/ca-strength.md`).
- `run` writes.
- A handler that may refuse checks before it writes.

## Reads and writes

| What | Reads | Writes |
|---|---|---|
| A run with nothing due | 2 (the run record, an empty query) | 0 |
| A run handling k events | 1 + k, plus its handlers' | k deletes + 2 (run record, log), plus its handlers' |
| `caResolve` from a player | 1 for the region (none for a test account), plus the runs | as the runs |
| A quiet tick, real regions, `ca1` off | 1 (the switches) | 0 |
| A quiet tick, real regions, `ca1` on | 2 (the switches, one empty query) | 0 |
| A quiet tick, the Forbidden Reach | 1 (one empty query), beside the Reach tick's own read for a test nation | 0 |
| A tick with work | the above, plus 1 for each event the first query names, plus each region's runs | as the runs |
| A tick in a backlog | the above, plus 1 for each known region the first query did not name | as the runs |

So a quiet world costs the tick 288 reads a day while `ca1` is off and 576 once it is on, and the Reach 1,152 more a
day while it holds a test nation (measured on the emulators: `test/ca-tick-store.test.mjs`). The switches are read at
each real tick: an instance keeps them 30 seconds, and the ticks are five minutes apart.

## Tests

- `test/ca-resolver.test.mjs` (in `test:fx`) covers:
  - the order, ties included, from any order read;
  - a run's loads before its handlers, in order, sharing state;
  - refusals and kinds with no handler dropped, while the run goes on;
  - nothing written when nothing is due;
  - a backlog over several runs, still in order;
  - `dueAdd`: never before now, never setting off after it is due, only kinds with a handler, payload limits;
  - the index;
  - the gate, the op inside the referee after the gate, the page's registry, and the rules.
- `test/ca-tick.test.mjs` (in `test:fx`) covers the tick:
  - the schedule, its deploy, and its absence where the project has no schedules (also `test/schedule-ready.test.mjs`);
  - real regions while `ca1` is off: the switches read and nothing else, all 27 regions' events left;
  - a quiet tick: one read and no transaction;
  - what is due resolved region by region, earliest first, refusals counted;
  - the Reach: its region alone, no switches; strays left and named both ways;
  - a backlog asking every region, with the resolver's index;
  - one region's failure, and the logs;
  - no new index; the Reach's tick running it.
- `test/ca-tick-store.test.mjs` (in `test:admin`), on the emulators: real regions untouched while `ca1` is off and
  resolved once it is on; a backlog; the Reach by its own tick with `(default)` untouched; the reads of a quiet tick
  counted on the real client.
- `test/ca-resolver-store.test.mjs` (in `test:admin`), on the emulators:
  - two triggers at once (the tick and a player) over 30 events, each handled exactly once, with the runs in order;
  - events not due yet, and another region's, staying;
  - the referee's `caResolve` refused for a real-region nation while `ca1` is off, and run once it is on.
