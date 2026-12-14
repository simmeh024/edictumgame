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
  - Answer: `{ok: true, n, runs, more}`, or `{ok: false, why: 'nation'}` for a caller with no nation.
  - It is paced: 20 at once, then one every 5 seconds.
- **The tick:** the scheduled job of #793 calls the same `resolveRegion` for each region.

## The kinds

| Kind | What | Its handler comes with |
|---|---|---|
| `arrive` | a march arrives | 1d-01, 1d-04 (the battle at arrival) |
| `siege` | a siege ends | 1d-08 |
| `warn` | a warning (a march on its way) | 1d-02, 1d-03 |

None has a handler yet, so `dueAdd` refuses each of them (`ca_due_kind`) until its feature comes. A handler is
`{n, load?(tx, ev, ctx), run(tx, ev, loaded, ctx)}`, added to `RES_KINDS`. A kind is added, never renamed, because its
key is stored in every event.

## Where it lives

In the database of whoever calls (`functions/db.js`). The Forbidden Reach's events are in its own database.

| Document | Holds |
|---|---|
| `caDue/{id}` | a due event: `{reg, k, at, dep, t, u?, x?, d?}` |
| `caRes/{reg}` | the region's run record: `{n, t, c, by, last: {at, dep, id}}` |
| `caRes/{reg}/log/{n}` | each run that handled anything: `{n, t, by, ev: [{id, k, u?, at, dep, ok, why?}]}` |

The fields of a due event:

- `reg` is its region and `k` its kind.
- `at` is when it falls due and `dep` when it set off, both in ms by the server's clock. The Forbidden Reach's faster
  clock is already in the times its features give it (`regionMs`).
- `t` is when it was added.
- `u` is whose it is, `x` what it is about (a march), and `d` a small payload for its handler (at most 2,000
  characters).

**The index** is `caDue` by `reg`, `at` and `dep`, ascending (`DUE_INDEX`, in `firestore.indexes.json`). Both
databases get it; deploy sends the same indexes to the Forbidden Reach's.

**The rules:** no client reads or writes any of them. Admins read them.

## The gate

`resolveRun`, `resolveRegion` and `dueAdd` are refused (`ca_off`) outside the Forbidden Reach while `ca1` is off.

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
- `test/ca-resolver-store.test.mjs` (in `test:admin`), on the emulators:
  - two triggers at once (the tick and a player) over 30 events, each handled exactly once, with the runs in order;
  - events not due yet, and another region's, staying;
  - the referee's `caResolve` refused for a real-region nation while `ca1` is off, and run once it is on.
