# The Edictum Frontier Orchestrator

A deterministic, server side orchestration layer that watches how fast nations are founded, decides
which region a new nation should start in, predicts when a region will run out of room, and prepares
or opens further regions when the projection calls for it.

Status: design, awaiting sign off. Nothing in this document is built yet. Branch
`frontier-orchestrator`.

No AI and no external service takes part in any decision. Every number below comes from a formula in
`functions/efo-rules.js`, a module with no input or output of its own, so the same inputs always give
the same answer and the whole engine can be tested without a database.

## 1. The constraint to settle first

Edictum has 27 regions. 26 are open and one, Terra, is marked `soon: true` in
`functions/civic-data.json`, which reads as dormant until an admin opens it. Room is 250 active
nations a region and 300 for Terra, so the world holds about **6,800 active nations**. (Since 19 December 2026 there
are 39: twelve more, all `soon` like Terra, which make room for about 3,000 more once opened; since 1 January 2027 there
are 45, six more `soon` ones with room for 1,500.)

Predictive expansion therefore has exactly one region to expand into, once. After Terra opens, EFO
can orchestrate and protect what exists but it cannot make more room. Creating regions at runtime
means generating a map grid, an NPC roster, names, a board and a chat for each one, and it would
touch every invariant in `test/frontier.test.mjs`. That is a separate project and is out of scope
here, as agreed.

So EFO's job at the top of the world is to warn, not to expand: when the last region fills it raises
a critical capacity warning for the admins and shows players a clear message instead of a founding
form. Section 14 says how.

## 2. What already exists, and is reused rather than rebuilt

The investigation found far more of this already in place than the brief assumed.

| What EFO needs | Where it already is |
| --- | --- |
| A 250 nation regional limit | `REGION_CAP` and `regCap(id)`, `game/edictum.html:35912`, with Terra at 300. Enforced in the browser only. |
| Regional availability, server written | `regionStatus/<reg>` `{enabled, mode, def}`, write denied to everyone in `firestore.rules:1020`, changed only by the audited `region` admin op |
| A dormant state | `soon: true` in `functions/civic-data.json`, read the same way by `regionEnabled()` in `firestore.rules:104` and `regionClosed()` in `functions/eligibility.js:11` |
| A chokepoint every founding passes through | `nations/<uid>` can only be created with a permit the server issued, `firestore.rules:207` and `permitted()` at 227. The server sees every founding and can refuse one. |
| Founding times | `summaries/<uid>.f`, already read in bounded form by `runHome` and by the alerts job |
| A founding surge signal | `spikeAlerts()` in `functions/alerts.js:85`, which already compares the last hour against the week's hourly average |
| A five minute evaluation tick | `homeLive`, `functions/home-live.js`, Cloud Scheduler `*/5 * * * *` |
| Region population counts | `count()` aggregation per region in `runHome`, published in `home/live.r[reg]` |
| Claimed land per nation | `cl` on `nations/<uid>`, "the claims on record" (`firestore.rules:141`), so a `sum('cl')` aggregation gives claimed land a region |
| Active players a region | `regionOnline()` in `functions/presence.js:45`, from `saveHealth` |
| An allocation heuristic that gathers players | `foundAutoRegion()`, "the fullest region with room". EFO keeps that intent. |
| A config document pattern | `adminCfg/alerts` with `alertConfig()` clamping every value to a limit |
| An admin portal with tabs and ops | `admShell(v, ...)` in the game, `adminConsole` op dispatcher in `functions/admin.js:790` |
| An audit log | `adminAudit`, one event per administrative action |
| An announcement channel every game listens to | `devnews/<id>` and `devnewsMeta/latest`, `firestore.rules:717` |
| Staff alerts | `adminAlerts/<id>`, filed once per id by the alerts job |

Two consequences matter.

**Autonomous activation is securely achievable.** The evaluation runs inside a scheduled Cloud
Function as the project's service account, which already writes `regionStatus`. No player permission
changes, no rule is loosened, and no ordinary player gains an administrative claim. The brief's
fallback for an architecture that cannot do this safely is not needed.

**The hard capacity limit is today a client side check only.** `regFull()` hides a full region in the
browser. Nothing on the server or in the rules stops a crafted request from founding the 251st nation
in a region. Closing that is the security critical part of this work, and it is the one change that
alters production behaviour, so it sits behind its own flag.

## 3. Architecture

Five pieces, two of them new files.

```
functions/efo-rules.js     new    the whole engine as pure functions: windows, modes, scoring,
                                  lifecycle, prediction, expansion count, abuse signals.
                                  No Firestore, no clock of its own, no randomness.
functions/efo.js           new    Firestore: the evaluation run, the founding ledger, the region
                                  counters, the admin ops, the simulator.
functions/civic.js         edit   two call sites inside the founding transaction
functions/home-live.js     edit   calls the evaluation on the existing five minute tick
functions/home.js          edit   publishes the player facing labels into home/live
functions/admin.js         edit   four new ops, each audited
firestore.rules            edit   four new collections, read and write denied
firestore.indexes.json     edit   two TTL field overrides, so Firestore expires the ledger and
                                  the log for us
game/edictum.html          edit   the dashboard, the simulator, the founding page labels
tools/build-civic.mjs      edit   bakes the land figure a region (section 7)
functions/civic-data.json  edit   the baked land figure, and a per region room override
jobs/fx/world.mjs          edit   carries the room override through to the regions it maps
```

The split is deliberate. Everything that decides anything lives in `efo-rules.js` and is tested by
`node --test` with no emulator. `efo.js` reads, writes and calls, and holds no formula.

## 4. Firestore data model

Every collection is new and additive. Nothing existing changes shape, so no nation needs migrating.

```
adminCfg/efo              the configuration. Shape and limits in section 5. Read by admins,
                          written by the audited efoCfg op only.

efo/state                 one document, the orchestrator's whole memory:
                          { v, at, mode, modeSince, modeFrom, calm, frontier, frontierBy, frozen,
                            frontierSet: { reg, at, by },        what an admin designated, or null
                            frontierWait,                        why it is not the frontier now, or ''
                            trunc, read,                         window truncated, documents read
                            w:  { m1, m5, m15, m60, h24 },       valid foundings a window
                            tw: { m1, m5, m15, m60, h24 },       trusted foundings a window
                            v5, v15, v60, tv5,                   foundings a minute
                            acc,                                 acceleration, foundings/min^2
                            world: { active, cap, available, open, dormant, eff, demand,
                                     needed, opened, short, critical },
                            susp: { score, why: [...] },
                            regions: { <reg>: { n, cap, occ, online, land, claimed, acres,
                                                r5, r15, r60, f15, f60, eff, ttc, state, score,
                                                parts, why, prep, prio, alloc } },
                            hist: [ { t, mode, f5, frontier } ] }  288 points, one a run, 24 hours
                          Read through the admin callable only. The engine never reads it to decide
                          anything except hysteresis, cooldowns and the manual overrides
                          (`frontierSet`, `prio`, `alloc`, `frozen`), which are explicitly stateful.
                          `parts` is each scoring factor's share, value and points, which is what
                          lets the dashboard explain a choice (section 9).

efo/salt                  { s } the grouping salt, written once, read by the founding path and
                          never leaving the server. Section 12 explains what it is for.

efo/act~<reg>~<day>       the marker that opens a region exactly once, created in the same
                          transaction as the regionStatus write. Section 13.

efoLog/<autoid>           the decision log. { t, k, ti, x, reg?, from?, to?, by?, exp }
                          k is one of MODE_CHANGED, REGION_PREPARATION_STARTED, REGION_ACTIVATED,
                          FRONTIER_CHANGED, CAPACITY_WARNING, SUSPICIOUS_GROWTH, MANUAL_OVERRIDE,
                          ALLOCATION_FAILED, NORMALIZED, TRANSACTION_CONFLICT, SIM.
                          Bounded: written only when something changed, and `exp` is a Firestore
                          TTL field, so Firestore deletes each entry EFO_LOG_KEEP (30 days) after
                          it was written at no cost in reads, writes or code.

foundings/<autoid>        the authoritative founding ledger, one document a founding:
                          { reg, at (server timestamp), rg (1 registered, 0 guest),
                            ip0 (a salted 8 hex prefix of the hash of the caller's address),
                            ac (the same of the account), via (the same of the recruit channel),
                            exp (TTL, EFO_FOUND_KEEP 30 days) }
                          Written inside the founding transaction, and nowhere else. Server only,
                          and not readable from any browser: the dashboard asks the server for the
                          windows it needs. Section 12 explains the three hashes.

regionCount/<reg>         { n, pend, at } the committed active count, the permits issued since the
                          last recount that have not been seen committed, and when it was last
                          recounted. Server write and server read only.
```

Two deliberate departures from a first sketch of this model. The ledger stores `ac`, a salted hash
of the account, rather than the account itself, because every decision the engine makes needs only
to know that two foundings came from the same place, never which place (section 12). And the counter
is not publicly readable, because nothing in the game needs to read it: the numbers players see on
the front page and the founding screen come from `home/live`, which the front page job already
writes every five minutes.

`efo/state` is one document, so the dashboard costs one read however many admins open it, the same
reasoning as `home/live`.

Rules for all four collections: `allow read, write: if false`. Not one of them is readable or
writable from a browser, an administrator's browser included, so none of it is a boundary a client
can push on; the dashboard reads them through the audited admin callable instead. `test/rules.test.mjs`
asserts the denial for a player, a signed out client, a moderator and an administrator.

Pruning is Firestore's, not ours. `foundings.exp` and `efoLog.exp` are TTL fields declared in
`firestore.indexes.json`, and Firestore's own expiry deletes the documents. That is free, it cannot
fall behind, and it removes the prune query, the `EFO_PRUNE_MAX` budget and the `last.prune`
bookkeeping that an earlier draft of this document carried.

## 5. Configuration

`adminCfg/efo`, read through `efoConfig(raw)` in `efo-rules.js`, which clamps every value to a limit
and falls back to the default for anything missing or out of range. The same shape as
`alertConfig()`, for the same reason: a malformed document can never widen a threshold.

The document is flat, exactly as `adminCfg/alerts` is: `monitor`, `wLand`, `prepareAt` and the rest
are all top level keys. The groups in the table below are how the dashboard lays them out, not a
shape in Firestore, because a flat document is what a single clamping pass can guarantee.

```
flags      monitor      true    gather metrics and write the ledger, state and log
           shadow       false   record what allocation and activation would have done
           allocate     false   let EFO choose the recommended region (Phase III)
           enforce      false   refuse a founding that would exceed a region's room (Phase III)
           activate     false   prepare and open regions without an admin (Phase IV)
           announce     false   post "A New Frontier Opens" when a region opens
           dryRun       false   decide everything, write the log, change nothing else

modes      normal 0, elevated 10, surge 25, breakout 50, hypergrowth 100
           valid foundings in the five minute window, each 0..100000
           cooldown     60      minutes before a downgrade may take effect
           stabilize    2       consecutive runs below the lower band before a downgrade

weights    land 35, density 25, capacity 20, pressure 15, performance 5
           each 0..100, renormalised over the factors that are enabled

region     cap          250     default room a region, per region override from the game's own data
           prepareAt    80      per cent occupancy at which the next region is prepared
           redirectAt   90      per cent at which automatic allocation is reduced
           leadTime     15      minutes of preparation lead
           horizon      15      minutes of demand to cover beyond the lead time
           safety       20      per cent safety buffer on predicted demand
           minSamples   3       foundings in the hour below which no rate is estimated
           bandLow      30      density band, per cent occupancy
           bandHigh     70
           pressureRef  10      regional foundings in 15 minutes that score pressure at zero
           maxPrep      normal 0, elevated 1, surge 1, breakout 2, hypergrowth 3
                                regions that may be prepared or opened in one run
```

## 6. Measuring growth

**What counts.** One document in `foundings` is written inside the same transaction that creates a
nation, and only there. A retry of a save, a failed transaction, a page reload and an update to an
existing nation write nothing. The create path is reached once a nation, because the transaction
refuses a save whose revision is not the one it follows (`settleSave`, `save_conflict`), so the
ledger cannot double count.

**Authoritative time.** `at` is a Firestore server timestamp, set by the database, not by the
player's device. `summaries.f` is sent by the browser and bounded only to `t + 60000`, so it is used
for nothing but history from before EFO was deployed, and the dashboard says so where it does.

**Windows.** One bounded query a run:

```
foundings.orderBy('at','desc').limit(EFO_WINDOW_MAX = 3000).select('reg','at','rg','via','ip0')
```

From those documents every window (1, 5, 15 and 60 minutes) and every per region split is computed in
memory. The 24 hour figure is a separate `count()` aggregation, one read.

If the oldest document returned is newer than 60 minutes ago the hour is saturated: the window is
reported as truncated, and the rate is taken over the span actually covered,
`3000 / (now - oldestAt)`, which understates nothing and is marked `trunc: true` on the state
document and on the dashboard. At 3,000 foundings an hour, which is six times the brief's viral
scenario, this still reads one page.

**Velocity and acceleration.** Velocity is foundings a minute over the five minute window.
Acceleration is `(v5 - v15) / 5` foundings a minute a minute, a difference between two windows rather
than a derivative of a noisy series, so a single quiet minute cannot swing it.

**Effective regional rate**, the one prediction uses, is the median of the per region 5, 15 and 60
minute rates, and zero when fewer than `minSamples` foundings were seen in the hour. A median of
three discards a single spike or a single gap, deterministically, with no smoothing constant to tune.

**Region population** is the count of active nations, the same definition the game already uses for
`regFull()`: summaries saved since `dormSince(now)`, plus those kept awake by holiday mode. Two
`count()` aggregations a region, exactly as `runHome` does today, and in fact shared with it.

**Claimed land** is `sum('cl')` over `nations` where `reg == <id>`, one aggregation a region.

**Active players** come from one `saveHealth` query for the last 15 minutes, grouped by region in
memory, rather than `regionOnline()` a region.

## 7. The land figure

A region's score needs the land it has, not just the nations in it. The game knows: each charted grid
is sized so its land comes to about `REGION_LAND` (30,000) hexes, and the frontier adds about a third
more. The true figure a region differs.

`scripts/bake-maps.mjs` already compiles slices of the game's own generators through `mapKit`, which
is why a baked figure cannot drift from what players see. `tools/build-civic.mjs` gained that step:
for each of the 27 regions it sets up `mapKit`, generates the terrain and counts the hexes that are
land, then writes the figure as `land` onto the region in `functions/civic-data.json`. The generators
are the ones the game itself runs, so the figure is the map players walk on, and `node
tools/build-civic.mjs --check` in CI fails if the baked data ever drifts from them.

The figures run from 33,342 hexes (Meridian) to 40,882 (the Driftlands), so the spread is real and
the land factor earns its 35 points. It takes about half a minute to bake all 27, which is why it is
a build step and not something the orchestrator computes.

Where a figure is missing the land factor is simply dropped for that region and the remaining weights
are renormalised, the same treatment the brief asks for the performance factor. Nothing has to be
done for a new region beyond baking it.

## 8. Operational modes

The five minute window decides the mode. The other windows are context on the dashboard and in the
log, and are not inputs to the decision.

| Mode | Valid foundings in 5 minutes |
| --- | --- |
| Normal | 0 to 9 |
| Elevated | 10 to 24 |
| Surge | 25 to 49 |
| Breakout | 50 to 99 |
| Hypergrowth | 100 and above |

An upgrade takes effect on the run that sees it. A downgrade needs all three of:

* the five minute count below the band's lower edge for `stabilize` consecutive runs, default 2,
  so a single quiet measurement changes nothing;
* `cooldown` minutes since the mode last changed, default 60;
* no region in a capacity critical state.

Capacity protection is never held back by any of this. A region reaching `redirectAt` or filling, and
the critical warning when the world fills, act on the run that sees them whatever the mode and
whatever the cooldown.

## 9. Allocation scoring

For each region that passes the eligibility gate, a score in 0 to 100. All four live factors
normalise to 0..1 first.

```
land      = 1 - claimedHexes / regionLand                          clamped to 0..1
density    occ = active / cap
           occ <  bandLow   ->  occ / bandLow
           occ <= bandHigh  ->  1
           otherwise        ->  (1 - occ) / (1 - bandHigh)         clamped to 0..1
capacity  = (cap - active) / cap                                   clamped to 0..1
pressure  = 1 - min(1, regionFoundings15m / pressureRef)
```

`density` is the factor that keeps regions sociable. A region at 5 per cent occupancy scores 0.17 on
it, one at half full scores 1, one at 95 per cent scores 0.17 again. So an empty region is not
preferred merely for being empty, which is what the brief asks and what the game's own
"fullest region with room" already does.

`pressure` is what stops a surge piling into one region: 10 foundings into a region in 15 minutes
takes its pressure factor to zero and costs it 15.8 points.

`performance` is disabled. No reliable per region performance measurement exists today.
`saveHealth` error rates are reported by the client, are dominated by the player's own network, and
would make a region look bad for a bad week of mobile connections. The weight renormalises over the
four live factors:

```
land 36.84%   density 26.32%   capacity 21.05%   pressure 15.79%
score = 100 * (0.3684*land + 0.2632*density + 0.2105*capacity + 0.1579*pressure)
```

**Eligibility gate**, applied before scoring. A region is excluded when it is closed or suspended
(`regionStatus.enabled == false`), at or above its room, has no land figure and no fallback, has
`alloc: 'off'` set by an admin, or is dormant and not yet opened.

**Tie breaking** is deterministic and uses no clock and no randomness: higher score first, then the
larger active population (so players gather), then the region's index in the game's own `REGIONS`
order. Two regions can never swap places between runs for the same inputs.

**Explanation.** Every decision carries the sentence the brief asks for, built from the same numbers:

```
Selected region: Mistral Sea
EFO mode: Elevated
Allocation score: 87.4
Available capacity: 218
Settlement availability: Healthy
Recent founding pressure: Low
```

`Healthy`, `Limited` and `Scarce` are the land factor above 0.5, above 0.2 and below. `Low`,
`Moderate` and `High` are the pressure factor above 0.66, above 0.33 and below. The sentence is
stored on `efo/state.regions[reg].why` and in the log entry, so any decision can be read back.

## 10. Regional lifecycle

The brief's seven states are derived from what the database already holds, plus two new fields. No
new stored enum, and nothing that could disagree with `regionStatus`.

| Lifecycle | How it is derived |
| --- | --- |
| Dormant | no `regionStatus` document and `soon: true`, or `enabled: false` with `mode: 'coming_soon'`. Once an admin enables a `soon` region (`enabled: true`) it is open like any other |
| Preparing | `efo/state.regions[reg].prep` is set and the region is still dormant |
| Open | `regionStatus.enabled != false` and occupancy below `redirectAt` |
| Frontier | open and `efo/state.frontier == reg` |
| Limited | open and occupancy at or above `redirectAt` (90 per cent, 225 nations) |
| Full | occupancy at or above 100 per cent (250 nations) |
| Suspended | `enabled: false` with `mode: 'maintenance'` |

Thresholds, on the default room of 250: standard below 200, prepare the next region at 200, reduce
automatic allocation at 225, refuse at 250.

A region is never closed because growth slowed. `Limited` and `Full` change only where automatic
allocation sends newcomers; they change nothing for the nations already there, who keep playing,
saving, moving in and being allocated to by an explicit choice. Dropping out of `Frontier` is not a
state change for anybody in the region.

## 11. Predicting exhaustion

```
remaining  = cap - active
eff        = median(r5, r15, r60) foundings a minute, 0 below minSamples in the hour
ttc        = remaining / eff minutes, Infinity when eff is 0
```

`ttc` is the figure the dashboard shows a region, and the figure the capacity warning is built from.
It is deliberately **not** on its own a reason to open a dormant region. Edictum has 26 open regions,
so the answer to one of them running out is to move the frontier to another, which the allocation
order of section 9 has already done by the time the region reaches `redirectAt`. A region filling up
is the system working, not an emergency.

A dormant region is taken on in exactly two cases:

1. the world arithmetic below asks for one, which is a statement about every open region together;
2. or no eligible region is left below `prepareAt`, which is the point at which there is nowhere
   comfortable for a newcomer to go.

The brief's worked example reads correctly under this rule: Mistral Sea at 180 of 250 with 20
foundings in five minutes is `eff = 4`, `remaining = 70`, `ttc = 17.5` minutes, so the dashboard shows
it quarter of an hour from full and the frontier moves off it, while Terra stays dormant because the
other 25 regions still have thousands of places between them. An earlier draft of this document had
the per region trigger prepare Terra in that situation, which would have opened the last region in the
world over one busy region. It does not.

In Breakout and Hypergrowth more than one region may be prepared in a run:

```
demand    = worldEff * (leadTime + horizon) * (1 + safety/100)
available = sum over eligible regions of (cap - active)
needed    = max(0, ceil((demand - available) / cap))
opened    = min(needed, dormantCount, maxPrep[mode])
```

`maxPrep` is 0 in Normal and 1, 1, 2, 3 upward, so a temporary spike cannot open every dormant region
at once. `worldEff` uses the **trusted** rate of section 12, not the raw one.

With one dormant region today, `opened` is 0 or 1 and the deficit that remains after it is a critical
capacity warning rather than another activation.

## 12. Suspicious growth

Signals, all from what the server already has or can record on the ledger without any new collection
and without fingerprinting a browser:

* **registered share**: the fraction of the window's foundings with `rg: 1`. `registered()` in
  `functions/eligibility.js` already distinguishes a linked sign in from a guest.
* **account concentration**: foundings a distinct account in the window, grouped by `ac`, the hash
  above rather than the account itself. A legitimate player founds once; repeated foundings from one
  account mean deletes and re foundings.
* **address concentration**: foundings a distinct `ip0` in the window. `ip0` is the first 8 hex
  characters of `sha256('efo:' + kind + ':' + salt + ':' + value)` with a salt the server generates
  once and keeps to itself (`efo/salt`), so it groups requests without storing an address or anything
  that identifies a person, and it cannot be reversed to one. `ipOf(req)` is already read by
  `pace.js` for rate limiting. The account (`ac`) and the recruit channel (`via`) are hashed the same
  way with their own `kind`, so a value cannot be matched across the three columns either.
* **recruit concentration**: foundings a distinct `via` channel in the window.
* **banned identity refusals**: `refuseBannedIdentity()` already refuses a founding from a sign in a
  banned account used. Those refusals are counted.
* **save errors**: the `saveHealth` error share the alerts job already computes.

Each signal contributes to a suspicion score in 0..100 by a fixed piecewise function, and the reasons
are listed in words on `efo/state.susp.why`.

Three rules keep this honest.

1. **Guests are not bots.** An unverified or guest account lowers the registered share and nothing
   else. Edictum's whole front page founds guests by design, so a world of guests is normal growth,
   and the default for `minAccountAge` is zero.
2. **Suspicion restrains expansion, never capacity.** The expansion arithmetic uses the trusted rate,
   which excludes foundings in a flagged cluster, so a flood cannot talk EFO into opening regions.
   Occupancy and the hard limit use the real count, always, whatever the classification, because the
   nations are really there and really occupy room.
3. **Nobody is banned by EFO.** A suspicion score files an `adminAlerts` entry and a
   `SUSPICIOUS_GROWTH` log line, and shows on the dashboard. It never bans, hides or refuses a
   player. Moderation stays entirely with the existing tools.

## 13. Concurrency and capacity protection

This is the security critical section, and the one place the brief's requirements are not already met
by the codebase.

**The chokepoint.** `firestore.rules:207` lets a client create `nations/<uid>` only with a permit the
server issued, and `nationPermits` is write denied to everyone (`firestore.rules:240`). So every
founding in Edictum passes through a Cloud Function. There is no path that reaches a region's
population without the server's consent, and therefore no need to express the capacity limit in rules
at all. The limit is enforced where the count can be read and written in the same transaction, which
rules cannot do.

Two founding paths exist and both are covered.

**The modern path, `serverSave`.** The server writes the nation itself inside one transaction. On a
founding, and only on a founding, the region's counter is read inside that transaction, so the check
and the increment are atomic with the create. An ordinary save of an existing nation reads nothing of
EFO's and costs nothing extra, which is why the counter is read where the save already knows it is
dealing with a new nation (`!e.saved.exists`) rather than joining `saveReads` for every save:

```
on create (rev 0), inside the existing transaction:
  read regionCount/<reg> with the other saveReads documents, no extra round trip
  if flags.enforce and n + pend >= capOf(reg):
      refuse('region_full', '<Region> is full: it has room for <cap> active nations.')
  write the nation, the summary and the rest as now
  increment regionCount/<reg>.n
  create foundings/<autoid>
```

Two players racing for the last slot both read the same `n`, both try to commit, and Firestore's
transaction serialisation lets exactly one through; the other retries, reads `n + 1`, and is refused
with an alternative. That is the brief's "two users attempting to occupy the final regional slot",
and it is correct by the database's own guarantee rather than by a check of ours.

**The legacy path, `permit`.** Older builds ask for a permit and then write the nation themselves,
up to 120 seconds later. A permit is a reservation: `pend` is incremented when one is issued for a
create and the check is `n + pend >= cap`. An abandoned permit leaves `pend` high until the next
recount, so the region is briefly pessimistic rather than briefly overfull, which is the safe
direction. The recount closes it within five minutes. The reservation is the only thing this path
writes: no ledger entry is filed, because the permit promises a nation and does not make one, and a
ledger entry for a founding that never happened would bias every window and every rate.

**Reconciliation.** Each evaluation sets `n` to the true count from the `count()` aggregations it
already performs and `pend` to 0. The counter is therefore fast and advisory between runs and
authoritative at every run, and drift cannot accumulate.

**Revalidation.** A region can be suspended or fill between the allocation decision and the commit.
`settleSave` already re reads `regionStatus` inside the transaction and refuses a closed region; the
counter check joins it. For automatic allocation the client retries with the next eligible region
returned in the refusal. For an explicit choice the player is told, in words, which region is full
and which are open, and nothing is moved for them.

**What cannot happen, and why.**

| Hazard | What prevents it |
| --- | --- |
| Overcapacity | counter read and incremented in the create transaction |
| Duplicate nation | the revision check already in `settleSave` (`save_conflict`) |
| Two players on one settlement tile | `stamps/<reg>/c<cell>/<uid>` already, untouched |
| Duplicate region activation | `tx.create` on a per run activation marker; a second run's create fails |
| Conflicting frontier assignment | `efo/state` is one document written in one transaction a run, `maxInstances: 1` on the schedule |
| Stale allocation | the region is revalidated in the founding transaction |
| Client side counter tampering | `regionCount` is read and write denied; no browser ever sees it |
| Founding into a closed region | already refused by `regionClosed()` in `settleSave` and by `regionEnabled()` in rules |

**Rules changes** are four new collections, each denied both read and write, and nothing else. No
existing rule is loosened and no new permission is granted to anybody. `test/rules.test.mjs` asserts
the denial of every read, query, write, update and delete on all four, as a player, as a signed out
client, as a moderator and as an administrator.

**What EFO does not solve.** A single region taking more than about one founding a second concentrates
writes on one counter document, which is above Firestore's sustained per document guidance. The
transaction retries and the foundings still succeed, with added latency, and the 250 slot cap bounds
the total writes that document will ever take. In Hypergrowth, allocation spreads across every
eligible region, which spreads the counters too. This is a documented limit, not a correctness bug.

## 14. Failing safe

If the evaluation stops running, nothing breaks. `efo/state` goes stale, the dashboard says when it
was last written, allocation falls back to the game's own `foundAutoRegion()` and `hmDef()`, which
need no EFO, and the hard limit keeps working because it lives in the founding transaction and not in
the orchestrator. Existing nations are untouched by any EFO state in every case; no state EFO sets
changes gameplay for a nation already founded.

If every eligible region is full and nothing can be opened:

* founding is refused with `region_full` and the player sees "Every region is fully settled. A new
  frontier is being prepared." instead of a founding form;
* a `CAPACITY_WARNING` log entry and an `adminAlerts` entry at level `alert` are filed, once an hour
  by id, with the world's remaining capacity in the title;
* nothing is deleted and no region is opened without the `activate` flag.

## 15. Administrator controls

A new tab, **Game Control > Frontier Orchestrator**, built with the portal's own `admShell` and the
existing table, bar, chip and KPI components. The mock up in `tools/mockups/frontier-orchestrator.html`
was rendered and signed off before `game/edictum.html` was touched, and the page was ported from its
markup and CSS.

Four new ops on `adminConsole`, every one of them writing an `adminAudit` event with the actor, the
action, the before and after values and a reason:

```
efo                read the dashboard: efo/state, adminCfg/efo, the last 200 efoLog entries
efoCfg             set any configuration value, clamped by efoConfig()
efoAct             frontier <reg> | activate <reg> | prepare <reg> | allocOff <reg> | allocOn <reg>
                   | priority <reg> <n> | freeze | unfreeze | defaults | recount
                   every one of them requires a reason, which goes into the audit event
efoSim             run a scenario through the engine and return the result (section 16)
```

The dashboard shows the operational overview, the five founding windows with a 24 hour chart and the
mode transitions on it, a row a region with population, room, occupancy, active players, land, recent
rate, time until full, lifecycle state, score, priority and recommendation, and the decision log.

**Manual overrides win.** A frontier an admin designated, a priority an admin set and an
`alloc: 'off'` an admin applied are read by the engine as inputs and are never overwritten by it.
The designated frontier is kept apart from the frontier of the moment, as `frontierSet` `{reg, at, by}`:
while its region is closed, full or set aside (`frontierWait` says which) the engine recommends another,
and goes back to it by itself once it can take nations. Only another designation or `defaults` ends it.
A run writes the state in a transaction that looks at it again first, and decides once more where an
admin acted while it was measuring. A run that cannot read `regionStatus` decides nothing.
`freeze` stops automatic activation while leaving monitoring and allocation running. Each override is
stored on `efo/state` with the actor and the time, and the dashboard shows which values are an
admin's rather than the engine's.

## 16. The simulator

Admin only, and it cannot touch production data because of how it is built rather than because of a
check: the engine is pure, so the simulator calls `efo-rules.js` with a fabricated snapshot and
returns the result. It has no database handle. `efoSim` reads `adminCfg/efo` for the thresholds and
writes one `SIM` log entry recording that a scenario was run, and nothing else.

The eight scenarios in the brief become fixtures, asserted in `test/efo-rules.test.mjs` as well as
offered in the dashboard:

| Scenario | Foundings | Expected |
| --- | --- | --- |
| Quiet day | 5 an hour | Normal |
| Community post | 15 per 5 min | Elevated |
| Reddit exposure | 40 per 5 min | Surge |
| YouTube coverage | 80 per 5 min | Breakout |
| Viral exposure | 500 per 5 min | Hypergrowth |
| Extreme traffic | 5,000 per 5 min | Hypergrowth, window truncated, capacity critical |
| Suspicious attempts | 1,000 from few accounts | high suspicion, trusted rate near zero, no expansion |
| Normalization | rapid decline after a surge | downgrade only after stabilize and cooldown |

## 17. Cost

EFO's reads do not grow with the number of nations. Every read is bounded by the region count (27),
by a document limit (3,000 for the window) or by a time window. That is the point of the design, and
it is why the table below is nearly flat.

**Per evaluation run**, 288 runs a day:

| Read | Count |
| --- | --- |
| `adminCfg/efo`, `efo/state` (read again as it is written) | 3 |
| founding window query | 1 to 3, bounded at 3,000 documents |
| 24 hour founding count | 1 |
| region population counts, 2 a region | 54, shared with `runHome` |
| region land sums, 1 a region | 27 |
| `regionStatus` | 1 query |
| `regionCount`, 1 a region | 27 |
| `saveHealth` last 15 minutes | 1 query, already read by the alerts job |
| **about** | **115** |

Writes a run: `efo/state` always, `home/live` already written, log entries only when something
changed, counter resyncs only where they drifted. Call it 3 to 30. No deletes: expiry is Firestore's
TTL, which costs nothing.

**Per founding**: one extra read and two extra writes, the ledger document and the counter increment,
all three inside the transaction the save already makes. The configuration is cached for 60 seconds
in each function instance and the grouping salt is read once in the life of an instance, so neither
is a per founding cost. An ordinary save of an existing nation costs nothing at all.

| Registered nations | Active nations | Foundings a day | EFO reads a month | EFO writes a month | Cost a month |
| --- | --- | --- | --- | --- | --- |
| 300 | about 150 | about 5 | 1.0 M | 0.3 M | under $1 |
| 1,000 | about 500 | about 15 | 1.0 M | 0.3 M | under $1 |
| 10,000 | about 4,000 | about 150 | 1.0 M | 0.4 M | under $1 |
| 100,000 | beyond the world's room | n/a | 1.0 M | 0.5 M | under $1 |
| 1,000,000 | beyond the world's room | n/a | 1.0 M | 0.5 M | under $1 |

Registered nations, active nations and founding activity are three different things here. Room is
counted in **active** nations, so dormant records never consume capacity, and the 100,000 and
1,000,000 rows are reachable as registered totals long before they are reachable as active ones. The
last two rows are honest about the ceiling in section 1: EFO's own overhead stays flat, but the
region model does not hold that many active nations, whatever EFO does.

One cost **falls slightly**, and an earlier draft of this document overstated it. The founding page's
54 `count()` aggregations (`regStatsSoon`, two a region) are already short circuited for most
visitors, because `hmLiveApply` fills the counts from a fresh `home/live` document. What EFO adds is
the words beside each region, which ride along in the same document, so no visitor pays a read for
them. The saving is real but small, and EFO should not be justified by it.

## 18. Deployment

Feature flags in `adminCfg/efo`, each independently switchable, in the brief's five stages.

| Phase | Flags on | Production behaviour |
| --- | --- | --- |
| I Observation | `monitor` | unchanged. Metrics, ledger, state and log are written. |
| II Shadow | `monitor`, `shadow` | unchanged. Every decision is recorded as a recommendation. |
| III Allocation | `+ allocate`, `enforce` | EFO recommends the region, the server enforces the room limit |
| IV Autonomous | `+ activate`, `announce` | regions prepared and opened without an admin |
| V Readiness | all | after the concurrency tests, the surge simulations and the cost review |

Default on deployment is Phase I alone. `allocate`, `enforce`, `activate` and `announce` all default
false, so merging this branch changes nothing a player can see. Phase IV is not enabled without
explicit approval, as the brief requires.

## 19. Player facing integration

EFO is invisible. No mode, no score and no suspicion signal reaches a player.

`home/live` gains
`efo: { frontier, lab: { <reg>: 'open' | 'frontier' | 'thriving' | 'limited' | 'full' } }`,
which costs nothing because every visitor already reads that document once.

That block is published **only while `allocate` is on**. In Phase I and Phase II `home/live` carries
nothing of EFO's at all, so the founding page and the region carousel are byte for byte what they are
today and there is no way for an observation run to change a word a player reads. The recommendation
and the labels appear with Phase III, and with nothing earlier.

The page renders the words it already uses:

```
Recommended frontier         the frontier region, in the carousel and the region list
Thriving region              within the density band
Limited capacity             at or above redirectAt
```

An open region below the density band gets no chip, because a chip on every region says nothing, and
a full region is already marked by the page's own `regFull()`, which needs no help from EFO. A region
EFO names as the frontier is only shown as such if the page's own checks agree it is open and has
room, so a stale live document can never point a newcomer at a closed or full region.

Quick Found takes EFO's recommendation where `allocate` is on and `hmDef()` otherwise. Customize
First keeps the full region list with the labels, and an explicit choice is never overridden: a
player who picks an open region with room gets it, and one who picks a full region is told so and
shown the alternatives, which is what the page does today.

When a region opens with `announce` on, one `devnews` post is published through the existing channel
every game listens to, with the brief's text. The post id is derived from the region and the day, so
`tx.create` refuses a second one and two simultaneous evaluations cannot announce twice.

## 20. Known limitations

1. **The world holds about 6,800 active nations.** One dormant region exists. EFO warns and cannot
   make more room. Section 1.
2. **Per region counter contention** above roughly one founding a second into a single region adds
   latency through transaction retries. Section 13.
3. **The legacy permit path is briefly pessimistic.** An abandoned permit holds a reservation until
   the next recount, up to five minutes.
4. **History before deployment is approximate.** The ledger is authoritative from Phase I onward;
   earlier founding times come from the client supplied `summaries.f`, and the dashboard labels them.
5. **Failed founding attempts are only partly measurable.** Server refusals are counted exactly.
   The front page funnel goes to Google Analytics, which Firestore cannot query, so abandoned
   foundings are not counted.
6. **The regional performance factor is disabled.** No trustworthy per region measurement exists.
7. **Occupancy falls on its own.** Room is counted in active nations, so dormancy frees capacity
   without anybody leaving, and a region can move from Limited back to Open with no founding
   activity at all. That is intended and matches `regFull()`.
8. ~~**The land figure needs a bake.**~~ **Closed.** `tools/build-civic.mjs` bakes the land hex count
   for all 27 regions from the game's own generators, and `--check` in CI catches drift. The land
   factor is live at its full 35 points. Section 7.

## 21. Migration and rollback

**Migration** is additive. Four new collections, one new field a region in `civic-data.json`, and no
change to the shape of `nations`, `summaries`, `nationx`, `nationp` or `regionStatus`. No existing
document is read, rewritten or deleted by the deployment. Nations founded before EFO are counted by
the recount like any other, so no backfill is required for correctness; a one off script can seed
`foundings` from `summaries.f` for a nicer first chart, and it is optional.

**Rollback**, in the order to do it:

1. Set every flag in `adminCfg/efo` to false through the dashboard. Behaviour returns to today's on
   the next founding, with no deploy. This is the whole rollback for anything behavioural.
2. If the schedule itself must stop, set `monitor` false. The evaluation returns immediately.
3. To remove the code, revert the branch's commits. The two `functions/civic.js` call sites are
   guarded by `flags.monitor` and `flags.enforce`, so reverting them cannot strand a nation.
4. `efo`, `efoLog`, `foundings` and `regionCount` can be deleted with `recursiveDelete` afterwards.
   Nothing reads them but EFO, and `regionCount` is advisory.
5. No player data is touched at any step. No nation is moved, hidden or deleted by any part of this
   work, in either direction.

## 22. Tests

`test/efo-rules.test.mjs`, `node --test`, no emulator: windows, truncation, velocity, acceleration,
every mode boundary, hysteresis and cooldown, every scoring factor at its edges, renormalisation when
a factor is disabled, tie breaking, the lifecycle mapping, time to capacity including division by
zero and insufficient data, the expansion count including the dormant and `maxPrep` limits, every
suspicion signal, and the eight scenarios of section 16.

`test/efo-firestore.test.mjs`, Firestore emulator (`npm run test:efo-firestore`): `monitor` false
writes nothing at all; one run measures, picks, writes and logs, and a second run on the same picture
logs nothing; the counters are reconciled every run; a founding counts once and files one ledger
entry, asserted on the exact key set, with no address, account or recruiter in it; a permit reserves
without counting; the room check counts reservations and the refusal names the room; a region opens
once and is audited; the announcement publishes once and rebuilds the news index; the dashboard's
shape; the settings clamped, audited, logged and visible to the founding path; a manual action
refused without a reason, overrides surviving a run and cleared by `defaults`; a simulation writes one
`SIM` line and changes nothing; concentrated foundings file one alert an hour, open nothing and touch
no player; a dry run changes nothing.

`test/efo-e2e.mjs`, the auth, Firestore and functions emulators (`npm run test:efo-e2e`): a founding
through the real `civic` callable is counted once and filed once and a later save of the same nation
counts nothing; with `monitor` off a founding writes neither a ledger entry nor a counter and the
nation is written exactly as today; with the room enforced a founding into a full region is refused
by name, writes no nation and no summary, and another region still takes the player; a permit's
reservation holds the last place and the next evaluation clears it; two players racing for the last
place leave exactly one nation, one refusal and one ledger entry; a suspended region is refused before
the room is looked at; and the labels reach `home/live` only when `allocate` is on.

The rules denials live with the other rules, in `test/rules.test.mjs`: every read, query, write,
update and delete on `efo`, `efoLog`, `foundings` and `regionCount`, as a player, as a signed out
client, as a moderator and as an administrator.

All three run in CI (`.github/workflows/preview.yml`): the pure suite inside `test:fx`, the rules
denials inside `test:rules`, and the two emulator suites as their own step. The emulator suites need
Java, which the workflow installs.

Security critical behaviours with an automated test, as the brief requires: the room limit under
concurrency, the rules denying reads and writes to all four collections, the refusal of a closed or
suspended region, the once-only activation, and the impossibility of reaching the create path without
a server permit.
