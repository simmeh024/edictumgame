# Forces are private

Operation Citadel Ares, part 1a (#790; ideas 433 and 95 in the private design document). Code: `functions/ca-forces.js`.

A nation's army, designs and marches live in documents only that nation can read. The server writes them, and it
decides what anyone else may see. Today that is a public summary: the nation's bases and its Military Power title, and
nothing about its divisions.

## Where it lives

In the database of whoever calls (`functions/db.js`). A Forbidden Reach test nation's forces are in the Reach's own
database.

| Document | Holds | Read by | Written by |
|---|---|---|---|
| `caForces/{uid}` | the army record: `{div, rs, rv, …}`, its divisions with their battalion slots and each base's reserve ([docs/ca-divisions.md](ca-divisions.md), #800) | that nation alone | the server |
| `caForces/{uid}/{kind}/{id}` | the rest of its forces, one collection per kind | that nation alone | the server |
| `caPublic/{uid}` | the public summary: `{v, t, reg, bases, title?, sf?, bl?, wn?, ag?, mb?, lv?}` | anyone | the server |
| `caBaseMap/{region}` | every public summary of the region in one document, which the region's pages follow ([docs/ca-base-map.md](ca-base-map.md), #1200) | anyone | the server |
| `caNpc/{region}` | when the server last looked at that region's computer nations, and how far it came ([docs/ca-npc-armies.md](ca-npc-armies.md), #810) | nobody | the server |

A computer nation's id (`npc-…`) stands in the place of `{uid}` for its own army: the same documents and shapes, and an
army record with its mark `np`.

- **The kinds.** Each kind's collection is listed in `FORCE_KINDS`: `des` (designs: the record is in
  `docs/ca-designs.md`), `mar` (marches), `bas` (military bases, `docs/ca-bases.md`, #797), `dph` (the builds of
  new models in their five design phases, `docs/ca-phases.md`, #814), `dec` (the declarations of war the server let
  through, `docs/ca-power.md`, #839) and `ord` (the orders for
  units, `docs/ca-orders.md`, #819) `spy` (what its agents know of other nations, `docs/ca-spies.md`, #853) `rep` (what it
  may know of its battles, `docs/ca-battle-report.md`, #834) and `cap` (what it lost in a day, `docs/ca-caps.md`, #849) today.
  - The Defence Plan, charges, decoys and side rooms (idea 433) get their own kinds as their parts come.
  - The rule covers every collection under `caForces/{uid}`, so a new kind needs no new rule.
  - A kind is added, never renamed.
- **Nobody else reads it.** That means no other nation, no moderator, and no admin's page. Admins' tools read forces on
  the server, which the rules don't govern.
- **No client writes either document**, the nation itself and admins included.
- **No arrays inside arrays.** Firestore can't store them, so a battalion slot (idea 473's model, experience, peak, units
  by mark and wounded crew) is a map `{m, x, pk, u: {mark: count}, wc}`, not `[model, count, experience]`.
- **The army record's other fields** (each base's morale `bm` and its days `mo`, #804, `docs/ca-upkeep.md`) are kept by every division change: the
  ops write `div`, `rs` and `rv` and leave the rest as they found it. The refits' payments used (`rfp`) and the prices they
  give back (`rfo`) are two of them (`docs/ca-refits.md`, #821), the ruins of its fallen bases (`ru`) one more
  (`docs/ca-sieges.md`, #832), what is left to say of an army that left with its nation (`lf`, and `qt` in the Forbidden Reach; `docs/ca-quit.md`, #851)
  another, and its alerts with their payments (`al`, `alp`; `docs/ca-plan.md`, #860) two, and the wait before the next drill that a disbanded division leaves (`dlx`,
  `docs/ca-drills.md`, #805) one. Muster Day's mark (`mu`) also keeps the nation's answer to "keep your army, or stand it down?", and what
  standing it down gives back waits in `rfo` too (`docs/ca-stand.md`, #809). A division whose base fell and found no other has no base: its `b` is `''`.

## One writer for what others see

`viewOf(level, src)` makes every copy of a nation's forces that someone else reads.

- `src` is what the server knows: its bases, its Military Power Index, and anything else.
- Each view lists its fields (`CA_VIEWS`), and only those fields are made, each by its own rule. Nothing else in `src`
  is ever copied, so division data can't reach a view by mistake.

| View | Fields | Who reads it |
|---|---|---|
| `public` | `bases`, `title`, `sf`, `bl` (until when a casus belli that ended without a battle counts against it) and `wn` (how often the demands of one were met without a shot, [ca-casus.md](ca-casus.md)), and `ag` (until when a war it began without a casus belli counts against it, [ca-undeclared.md](ca-undeclared.md)), and `mb` (when its military buildings moved to its first base, [ca-bld-move.md](ca-bld-move.md)), and `lv` (until when it is on leave, [ca-leave.md](ca-leave.md)) | everyone: `caPublic/{uid}` |
| a defence-pact member's copy | (part 3) | the pact's members |
| a spy's file | `dv` (how many divisions) and `st` (how strong together), each as a range, and `md` (the models seen), [ca-spies.md](ca-spies.md) (#853) | the spy's nation: `caForces/{uid}/spy/{nation}` |
| a battle's report | its own side whole; of the enemy the division's number and type, the models that came and its losses by branch as a range, [ca-battle-report.md](ca-battle-report.md) (#834) | each side's nation: `caForces/{uid}/rep/{battle}` |
| a warning | the hex troops are coming to, when, and whose they are: what its level of warning tells and no more, [ca-warnings.md](ca-warnings.md) (#856) | the nation they are coming to: `caForces/{uid}/wrn/{march}` |
| a request for passage | what was asked, offered and answered, without whom the host told; an ally that was told: who asked whom, for which hexes, and against whom if that was said ([ca-passage.md](ca-passage.md), #927) | each of the two: `caForces/{uid}/ask/{the other}`; the ally: `caForces/{uid}/ask/t-{request}` |
| a war channel's line | what its kind lists and no more, its own version for each side where the two know different things, [ca-channel.md](ca-channel.md) (#847) | each nation that hears it: `caForces/{uid}/chl/{id}`, its channel `caForces/{uid}/chn/{casus belli}` |

- **A base, as everyone sees it:** `{id, hex, lv, nm?, air?, sea?}`. That is where it is, its level, its name (#797:
  two or three capitalised words, such as Fort Ardent), and any airstrip or naval base. At most 12 bases are shown,
  each once.
- **The title.** The Military Power titles run Militia, Standing Army, Regional Power, Great Power, Superpower,
  Hyperpower (`CA_TITLES`).
  - They are the same for everyone, so rankings compare like with like (decision 20).
  - The thresholds are the config's `power.titles`: the Military Power Index at which each title after Militia begins
    (Numbers › Citadel Ares numbers).
  - The index is the server's sum of division strengths, the reserve and the Home Guard (idea 452;
    `functions/ca-power.js`, #839, [ca-power.md](ca-power.md)). It is in no document: only the nation itself is told it.
  - While a number of the strength formula is not set there is no index, and the title stays as it was.
  - Written again without an index (a base raised, #798), the summary keeps the title it had: `src.title`, when it is
    one of the titles and `src.power` is not given. Every writer that has no new title or `sf` keeps the old ones with
    `publicKeep(snap)`.
- **The end of a new nation's protection** (`sf`, #839), in ms: no player's war starts with it before then.

The six bands of the Military Power profile (idea 399) will be a field of the public view when the profile is built.

## The gate

Every write is refused (`ca_off`) outside the Forbidden Reach while `ca1` is off, so nothing is written in a real region
before the part goes live. Reading needs no gate: there is nothing to read in a real region until then. Nothing here is
a callable op or a field of a nation's record, so the gate's registries are unchanged.

## For a builder

- **A private document**, in your transaction or batch:
  - the army: `forcesSet(tx, db, uid, { reg, parts, data })`;
  - one of a kind's documents: `forcesSet(tx, db, uid, { reg, parts, kind: 'des', id, data })`.

  The server adds `v`, `t` (its time) and `reg`.
- **The public summary**, whole each time from the server's own data:
  - in your transaction or batch: `publicSet(tx, db, uid, { reg, parts, src, titles })`;
  - on its own: `await publicWrite(db, { uid, reg, src })`, which reads the switches and the thresholds itself (each
    cached for 30 seconds).

  Write it whenever what it shows changes: a base founded, raised or lost, or the index crossing a threshold. Its copy on
  the region's base map goes with it: the writers in `functions/ca-forces.js` write both, so never write `caPublic` yourself
  ([docs/ca-base-map.md](ca-base-map.md); `test/ca-base-map.test.mjs` checks it). `publicKeep` also tells the writer the region
  the summary was in, so that it leaves that region's map.
- **A new view** (part 3) goes into `CA_VIEWS` with its fields, and into `viewOf` with a rule for each field.

**When it goes.**

- A nation that is gone (the referee's `forget`) loses its forces, its summary and its place on the base map, with its ledger.
- Resetting the Forbidden Reach clears each test nation's forces and summary before it is founded again.

## Reads and writes

| What | Reads | Writes |
|---|---|---|
| The public summary written | 0 (the switches and thresholds are cached) | 2: the summary, and its copy on the base map |
| Another nation's summary read | 1 | 0 |
| A nation's own forces read | 1 for the army, plus 1 per design or march | 0 |
| A nation gone, or reset in the Reach | a listing of its documents | one per document |

The summary changes only when a base or a title does: a few writes per nation per week. What writes these documents:

- founding a military base (`functions/ca-bases.js`, #797): the base's own document in `bas` and the summary, in the
  transaction that seals it in the ledger.
- a base's buildings (`functions/ca-base-bld.js`, #799, `docs/ca-base-buildings.md`): the build under way (`bu`) and
  what stands (`bb`), in the base's own document in `bas`. The summary does not show them.
- a model's design phases (`functions/ca-phase.js`, #814, `docs/ca-phases.md`): its build in `dph`, when a phase starts
  (`caPhase`), when the resolver seals it, and at the finale (`caPhaseFin`), which also writes the design in `des`. The
  summary does not show them.
- a march (`functions/ca-march.js`, #825, #827 and #828, `docs/ca-marches.md`): its route, ground and the time of each
  hex, its kind, its readiness spent and its place in the conquest cap, in `mar`, when it sets out (`caMarch`) or is
  called back (`caMarchBack`); the resolver marks it arrived, stopped or home, works its times out again when the ground
  changes on the way, and fights an attack's battle at arrival: both sides' losses in their ledgers and divisions, the
  winner's commander's merit, and the battle's outcome on the march (`bt`, `w`). Its division is away meanwhile
  (`div.{id}.mr`). The summary does not show it.
- a siege of a base, and its fall (`functions/ca-siege-due.js`, #832, `docs/ca-sieges.md`): `sg` on the base and on the
  besieger's march while it is on; at the fall the base goes, and the army record gets its ruin. `caRebuild` raises it again.
- a warning of an attack (`functions/ca-warnings.js`, #856, `docs/ca-warnings.md`): in `wrn`, one document a march, from when it was
  seen until it arrives, turns back or is aimed at another nation. The summary does not show it.
- how warnings reach the player (`functions/ca-warn-tell.js`, #859, `docs/ca-warnings.md`): in `tel`, one document (`me`): the
  player's choices, and when the last messages went. The summary does not show it.
- a base's standing order, `so` on its document in `bas`, and an alert, `al` and its payments `alp` in the army record
  (`functions/ca-plan.js`, #860, `docs/ca-plan.md`); and the marches of the divisions that fall back, when the resolver writes the
  warning (`functions/ca-fall.js`). The summary does not show them.
- a war channel and its lines (`functions/ca-chan.js`, #847, `docs/ca-channel.md`): in `chn` and `chl`, with whatever it tells of:
  a casus belli, a war, a battle, a siege, a march seen, a ceasefire, the peace. The summary does not show them.
- a declaration of war the server let through (`functions/ca-power.js`, #839, `docs/ca-power.md`): `{w}`, the declaration's
  own time, in `dec`, one document a nation declared on, with the save that declares it. The summary does not show it;
  the same file writes the summary's title and `sf`.
- an order for units (`functions/ca-order.js`, #819, `docs/ca-orders.md`): the order in `ord`, when it is placed
  (`caOrder`), called off (`caOrderOff`) or moves up; the resolver brings each batch into the army record. The summary does
  not show it.
- a refit (`functions/ca-refit.js`, #821, `docs/ca-refits.md`): it stands on its battalion in the army record (`rf`), when it
  is placed (`caRefit`), called off (`caRefitOff`) or moves up; the resolver takes it off when it is done. A division's Keep
  current (`kc`, `caRefitKeep`) is there too. The summary does not show them.
- a drill (`functions/ca-drill.js`, #805, `docs/ca-drills.md`): it stands on its division in the army record (`dl`), when it
  begins (`caDrill`); the resolver ends it, and a base that falls breaks it off. The summary does not show it.
- base morale (`functions/ca-upkeep.js`, #804, `docs/ca-upkeep.md`): `bm` and `mo` in the army record, written by the resolver once a
  day, and `bm` after a battle. The summary shows neither, nor what the army's upkeep is.

## Tests

- `test/ca-forces.test.mjs` (in `test:fx`):
  - the titles and their thresholds;
  - the writer copying nothing but the view's fields from a source full of division data;
  - bases cut to what everyone sees;
  - the gate;
  - the kinds;
  - the config entry;
  - the rules and the deletions (in the source).
- `test/ca-forces-rules.test.mjs` (in `test:rules`):
  - the owner reads the army and every kind's documents, and nobody else does: not another nation, a moderator, an
    admin or a guest;
  - anyone reads the summary;
  - no client writes either.
- `test/ca-forces-store.test.mjs` (in `test:admin`), on the emulators:
  - the summary written by the server holds no division data;
  - refused in a real region while `ca1` is off, and written once it is on;
  - private documents written;
  - all of it gone with the nation.
