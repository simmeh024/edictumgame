# The army ledger

Operation Citadel Ares, part 1a (#789; ideas 431 and 108 in the private design document). Code: `functions/ca-ledger.js`.

Every change to a nation's forces is an entry the server seals, with the server's time. Unit counts are worked out from
the ledger alone. The referee (#791) and the resolver (#792) will read them from here, never from the browser.
Players cannot write it.

## What goes in

| Kind | Fields | What it is |
|---|---|---|
| `build` | `m`, `mk`, `c`, `r`? | `c` units of model `m`, mark `mk`, built; `r`, when there is one, is the order they were built for (#819) or the base they came with (#820) |
| `buy` | `m`, `mk`, `c`, `r` | bought on the market; `r` is the sale, sealed from the seller's ledger |
| `get` | `m`, `mk`, `c`, `r` | received as aid; `r` is the shipment |
| `lose` | `m`, `mk`, `c` | lost: in battle, to a siege, to sabotage |
| `desert` | `m`, `mk`, `c` | deserted a base whose morale is very low (#804, [docs/ca-upkeep.md](ca-upkeep.md)), or an army nobody commands, which at Dormant leaves whole (#851, [docs/ca-quit.md](ca-quit.md)); counted apart from what is lost |
| `sell` | `m`, `mk`, `c`, `r` | sold; `r` is the sale |
| `give` | `m`, `mk`, `c`, `r` | given as aid; `r` is the shipment |
| `disband` | `m`, `mk`, `c` | disbanded |
| `refit` | `m`, `mk`, `to`, `c`, `r` | `c` units refitted from mark `mk` to mark `to`, when it is done; `r` is the refit (#821, [docs/ca-refits.md](ca-refits.md)) |
| `base` | `x`, `v` | a base's level (`x` the base, `v` its level; 0 when it is gone) |
| `bld` | `x`, `v` | a base building's level (`x` is `<base id>_<key>`, `v` its level; #799, `docs/ca-base-buildings.md`) |
| `post` | `x`, `v` | a post's level on a hex |
| `mine` | `x`, `v` | the mines on a hex (0 when cleared) |
| `charge` | `x`, `v` | the charges on a hex |
| `upgrade` | `x`, `v`, `m` | a section upgrade of a design (`x` the section, `s0` to `s4` combat and `s5` self-defence, `v` its new level, `m` the model; #815, [docs/ca-sections.md](ca-sections.md)) |
| `phase` | `x`, `v` | a design phase sealed (`x` the model, `v` the phase, 1 to 5, or `finale`; #814, [docs/ca-phases.md](ca-phases.md)) |
| `course` | `x`, `v` | a course a division took |
| `edict` | `x`, `v` | an edict's outcome |
| `div` | `x`, `v`, `m` | a change to a division (`x` the division; `v` is `form`, `move` or `disband`; `m` the model moved), [docs/ca-divisions.md](ca-divisions.md) |
| `ready` | `x`, `v` | a division raised a readiness grade (`x` the division, `v` the new grade, 2 to 5), [docs/ca-readiness.md](ca-readiness.md) |
| `cmd` | `x`, `v` | a division's commander promoted (`x` the division, `v` the new rank's officer code, 6 to 9), [docs/ca-commanders.md](ca-commanders.md) |
| `drill` | `x`, `v` | a drill done (`x` the division, `v` the experience each battalion below Veteran gained, in thousandths of a band; #805, [docs/ca-drills.md](ca-drills.md)) |
| `order` | `x`, `v`, `m` | an order for units placed (`x` the order, `v` its units, `m` the model), or called off (`v` the units not built, below 0); #819, [docs/ca-orders.md](ca-orders.md) |
| `casus` | `x`, `v`, `r` | a casus belli sent (`x` the other nation, `v` 1, `r` its id), ended without a battle (`v` 0), settled with its demands met (`v` 2) or by meeting the other's (`v` 3); a war begun without one (`v` 4, `r` its document's id); an ally's war joined (`v` 5, `r` its document; #850, [ca-pacts.md](ca-pacts.md)); #840, #842, [docs/ca-casus.md](ca-casus.md), #843, [docs/ca-undeclared.md](ca-undeclared.md) |
| `war` | `x`, `v`, `r` | a peace the server sealed (`x` the other nation, `v` how the war ended, 1 to 6, `r` its casus belli); #844, [docs/ca-wars.md](ca-wars.md) |
| `cease` | `x`, `v` | a ceasefire (`x` the other nation; `v` 1 it began, 2 this nation ended it early, 3 the other did); #845, [docs/ca-ceasefires.md](ca-ceasefires.md) |
| `stand` | `x`, `v`, `r`? | the answer to Muster Day's question (`x` is `keep` or `down`, `v` the units it was about, `r` the refund's id); #809, [docs/ca-stand.md](ca-stand.md) |
| `refund` | `x`, `v`, `r` | what standing an army down gave back (`x` the material, `v` how much, `r` the refund's id); #809, [docs/ca-stand.md](ca-stand.md) |

- **Units** are counted per model and mark, never one entry per soldier. `c` is 1 to 1,000,000, and a mark is 1 to 999.
- **Levels** (base, bld, post, mine, charge): the head keeps the latest value of each.
- **Records** (upgrade, phase, course, edict, div): they stay in the pages alone.
- **Names.** Models and subjects are short names: letters, digits, `-` and `_`, at most 40.
- **New kinds.** A kind's key is stored in every entry of it, so a kind is added to `LEDGER_KINDS`, never renamed.
  Each feature that needs a kind of its own adds it in its own PR.

## The counts

For each model and mark:

    count = built + bought + received − lost − deserted − sold − given − disbanded + refitted in − refitted out

An entry that takes away more units than there are (`lose`, `desert`, `sell`, `give`, `disband`, or a `refit` from that mark) is
refused with `ca_ledger_short`. Nothing in the same seal is written. A count never goes below zero.

- `ledgerCount(head, model, mark)`: one count.
- `ledgerCounts(head)`: every model and mark with units, `{model: {mark: count}}`.

## Where it lives

In the database of whoever calls (`functions/db.js`). A Forbidden Reach test nation's ledger is in the Reach's own
database.

| Document | Holds |
|---|---|
| `caLedger/{uid}` | **the head**: `{v, n, t, h, p, pn, u, lv}` |
| `caLedger/{uid}/p/{page}` | `{e: [entry, …]}`: the entries, oldest first, 500 to a page (`LEDGER_PAGE`), pages 0, 1, 2 … |

The head's fields:

- `n`: the last entry's number (1, 2, 3 …); `h` its seal; `t` its time, in ms by the server's clock.
- `p`: the page the next entry goes to; `pn` the entries already in it.
- `u`: `{model: {mark: {b, y, g, l, s, a, d, ri, ro}}}`, the counters (built, bought, received, lost, sold, given,
  disbanded, refitted in, refitted out). Only non-zero counters are kept.
- `lv`: `{kind: {subject: value}}`, the latest levels. A level of 0 takes its subject away.

An entry is `{n, t, k, o, h, …its kind's fields, r?}`:

- `n` its number, `t` its time, `k` its kind;
- `o` what sealed it: the op or the job, for example `resolver`;
- `h` its seal;
- `r` what it came from (a battle, a sale, a shipment). Needed for `buy`, `get`, `sell` and `give`.

All the entries of one seal share one time. That time is never earlier than the entry before, so the ledger reads in
order even if a server's clock steps back.

**The seal.** The first 16 hex characters of sha256 over the seal before it and then the entry (its keys sorted). If
an entry is changed, dropped or put in later, every seal after it breaks. `ledgerVerify(head, entries)` checks:

- every seal and number;
- that times never go back;
- that the head is exactly what the entries make (`ledgerFold`).

**The rules.** Its own nation and admins read the head and the pages. No client writes them, admins included
(`test/ca-ledger-rules.test.mjs`).

**When it goes.**

- A nation that is gone (the referee's `forget`) loses its ledger, so a nation founded again starts with none.
- Resetting the Forbidden Reach (`functions/fr-reset.js`) clears each test nation's ledger before it is founded again.

## The gate

Every seal is refused (`ca_off`) outside the Forbidden Reach while `ca1` is off, so nothing is written in a real region
before the part goes live (docs/forbidden-reach.md › The ship-dark gate). Reading needs no gate: there is nothing to read
in a real region until then. The ledger adds no callable op and no field of a nation's record, so the gate's registries
are unchanged. The features that seal entries register their own ops.

## For a builder

- **In a transaction of your own** (the resolver seals the attacker's and the defender's losses together):

  ```js
  const L = await ledgerLoad(tx, db, [attacker, defender]);   // with your other reads
  // … your reads …
  ledgerSeal(tx, L.get(attacker), { reg, parts, o: 'resolver', entries: [{ k: 'lose', m, mk, c, r: battleId }] });
  ledgerSeal(tx, L.get(defender), { reg, parts, o: 'resolver', entries: [...] });   // with your writes
  ```

  Firestore wants every read before the first write. `ledgerLoad` is the read, and `ledgerSeal` only writes. Two
  seals of one nation in one transaction follow each other, because `ledgerSeal` keeps the new head in `L`.
- **On its own:** `await ledgerAppend(db, { uid, reg, o: 'build', entries })`, one transaction. It reads the
  switches itself if `parts` is left out (cached for 30 seconds).
- **One seal holds 1 to 100 entries** (`LEDGER_BATCH`). A bad one refuses them all (`ca_ledger_bad`).
- **Read** the counts from the head, with one read. Read the whole history with `ledgerEntries(db, uid)`, which costs
  one read for the head and one per page.

## Reads and writes

| What | Reads | Writes |
|---|---|---|
| One seal, 1 to 100 entries | 1 (the head) | 2 (the head and its page); 3 when it fills a page |
| The counts, for the referee or a page | 1 | 0 |
| The whole history | 1 + one per 500 entries | 0 |
| A nation gone, or reset in the Reach | a listing of its pages | 1 + one per page |

**A nation's day, as the update is planned.** About 10 builds, drills and refits, 5 upgrades or base levels, and up to
10 battles, each sealing both sides' losses in the resolver's own transaction. That comes to about **25 seals: about
25 reads and 50 writes a day**, and about 5 KB of entries, so a page lasts a few weeks. A quiet nation seals nothing
and costs nothing. Each feature that seals entries says so in its own doc: military bases and their levels
([docs/ca-bases.md](ca-bases.md)), divisions ([docs/ca-divisions.md](ca-divisions.md)), and the Forbidden Reach's
tester tools, which build tier I units for a test nation (`o: 'frTool'`).

## Tests

- `test/ca-ledger.test.mjs` (in `test:fx`):
  - every kind, and every malformed entry refused;
  - the counts by the formula, and refusal below zero;
  - refits and levels;
  - seals, and `ledgerVerify` catching an entry changed, dropped, moved or added;
  - pages of 500;
  - a clock stepping back;
  - the gate;
  - the rules and the deletions (in the source).
- `test/ca-ledger-store.test.mjs` (in `test:admin`), on the emulators:
  - a seal in one transaction;
  - two nations in one transaction;
  - six seals at once, all in order with every seal sound;
  - pages rolling over at 500;
  - refused in a real region while `ca1` is off, and sealed once it is on;
  - the ledger gone with the nation.
- `test/ca-ledger-rules.test.mjs` (in `test:rules`): its nation and admins read, nobody else does, and no client writes
  it.
