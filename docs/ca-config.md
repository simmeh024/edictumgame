# The Citadel Ares numbers: one server config (#785)

Every balance number of Operation Citadel Ares, Pax Aeterna and Doctrina Imperii (prices, times, ratios, caps and
rates) lives in one config held by the server. The game and the referee read the same values, and no number is written
into code a second time. An admin changes values in the portal, under **Numbers › Citadel Ares numbers**, without a
deploy. Every change is a new version, logged with who made it and when, and a battle or an order records the version
it used.

Like everything of the update, it ships dark (docs/forbidden-reach.md › The ship-dark gate). A page reads a part's
numbers only where the part is on: in the Forbidden Reach now, and in the real regions once the part's switch is on.

## Where the numbers are

| Where | What | Who reads it |
|---|---|---|
| `functions/ca-config.json` (code) | Each entry: its part, type, range, unit and label, and for a number players may see, its default | The server; the build gives the game the entries players may see |
| `caCfgSrv/all` | The values an admin set (`over`), the version `v`, and `h`, the hash of the entries of the build that wrote it | The server alone |
| `caCfgVer/{v}` | Every number's value at version `v` | The server alone |
| `caCfgLog/{id}` | One per version: who, when, the note, and what changed, from what to what | The server alone (the portal shows it) |
| `caCfg/{part}`, in (default) and in the Forbidden Reach's database | The values an admin set of that part's numbers players may see, and the version | A page where the part is on, and admins |

All of it is in `(default)`, whoever calls, because the numbers are the real world's: the Forbidden Reach uses the same
ones. Only `caCfg/{part}` is also written into the Reach's own database, because the Reach's pages read only there.

**This repository is public.** A number players must not see (`"secret": true`) never has a value in
`functions/ca-config.json`: its value is set in the portal and stays in `caCfgSrv/all` and `caCfgVer/`. Its key, range
and label are in the repository; its value never is, and it never reaches a page. The tests and the build check this.

## The value of a number

Each number's value is, in order:

1. the value an admin set, if the entry allows it;
2. else the entry's default;
3. else none: the number is **not set**. The server refuses what needs it (`ca_cfg_unset`), and the game gets
   `undefined`. A feature then shows itself as not ready rather than guessing a number.

The types are `int` and `num` (one number in a range), `bool` (yes or no), and `ints` and `nums` (a list of 1 to 50
numbers in a range; `len` narrows the count, and `rising` asks each to be no smaller than the one before).

## Versions

A version is a whole number that rises by one with every change. It covers two kinds of change:

- **An admin's change** in the portal (kind `admin`).
- **A deploy that changed `functions/ca-config.json`** (kind `deploy`): a new entry, default or range. The first server
  read after the deploy makes the new version, in one transaction, so two servers make only one. It drops any value an
  admin set that the new entries no longer allow, and the log names those values. The very first read ever makes
  version 1 (kind `first`).

`caCfgVer/{v}` keeps every number of each version, so an entry sealed with version `v` can be checked against the
numbers it used, even after they changed.

## For a builder

**Adding a number.** Add an entry to `functions/ca-config.json` under your part's key (docs/forbidden-reach.md lists
the parts):

```json
"drill.minutes": { "part": "ca1", "type": "int", "min": 1, "max": 120, "unit": "minutes", "def": 10,
                   "label": "How long a drill takes", "issue": 805 }
```

Keys are words joined by dots. Give a default only to a number players may see; mark one they must not see
`"secret": true` and give it no default. `npm run test:fx` checks the file.

**On the server:**

```js
import { caCfgLoad, caCfgGet, caSeal, caCfgAt } from './ca-config.js';
const cfg = await caCfgLoad();                 // at most 30 seconds old on this server instance
const minutes = caCfgGet(cfg, 'drill.minutes'); // refuses (ca_cfg_unset) while the number has no value
await ref.set(caSeal({ kind: 'drill', minutes }, cfg)); // the entry carries cv, the version it used
const then = await caCfgAt(entry.cv);          // the numbers of that version, later
```

**In the game:** `caCfg('drill.minutes')` is the value, or `undefined` while the number is not set. `caCfgV('ca1')`
is the version the page has. A number players must not see is not in the game at all.

## Pax Aeterna's numbers

Every number of Pax Aeterna lives here too, in Pax's own parts of the config: `pa1`, `pas`, `pa2` and `pal` (#931). Its
key is `pax.<feature>.<what>`, after the feature's switch where it has one (`pax.appeals.open`, `pax.neutral.days`), and
no other part's entry is keyed `pax.`. `pax.<word>` alone is never a number: those are the Pax switches, which sit beside
the part switches in the switches' document (docs/forbidden-reach.md › The Pax switches). The schema check
(`checkSchema`) refuses a file that breaks either rule, so the server would not start with it and `test:fx` fails.

Like every entry, a Pax number is read by the game (`caCfg('pax.appeals.open')`) and by the server
(`caCfgGet(await caCfgLoad(), 'pax.appeals.open')`), is edited under its part in the portal, and each change is a logged
version. `test/pax-gate.test.mjs` checks that the game and the server read the same value of every Pax number, of each
kind and in each Pax part, whatever an admin set.

A page reads its part's numbers whole (`caCfg/{part}`, while the part is on): the rules cannot leave some of a
document's fields out. So once `pa2` is on in a real region, its pages see the values set for `pax.prize.*` even while
`pax.prize` is still off, as they see the defaults in this public repository. A Pax number that must stay unseen until
its switch turns is `"secret": true`, like any number players must not see: the server alone has it.

## Checks across numbers

Each entry's range is checked on its own. Some numbers must also hang together: a module whose numbers do lists, in
words, what a whole set gets wrong, and the portal refuses to save a change that would add such a problem
(`SET_CHECKS` in `functions/ca-config.js`). A problem the stored numbers already had, as a deploy that changed an entry
could leave, does not stop an unrelated change. The first is the battle formula's (docs/ca-battle.md): the tier promise,
and the odds' lowest below their highest. The second is Muster Day's (`functions/ca-muster.js`): the muster never
gives a nation less than today's army, in strength or in readiness. The third is the balance simulation's
(`functions/ca-balance.js`, docs/ca-battle.md › The balance simulation): once every battle number has a value, each
save re-fights 1,000 battles and the tier ladder with the numbers it would make, and is refused if a promise breaks. A
broken balance promise is one problem whichever battle shows it (`problemKey`), so a set a deploy left broken can be
mended a step at a time. The fourth is the design phases' (`phProblems` in `functions/ca-phase-core.js`,
docs/ca-phases.md): a whole build of any tier takes at most 24 hours. It runs before the balance simulation, the slowest.

## The specification

`docs/citadel-ares-spec.md` sets out the part 1 rules in plain words, with every number filled in from this config,
the models (`functions/ca-models.json`) and the Muster Day formula (`functions/ca-muster.js`) (#787). It is written by
`node tools/ca-spec.mjs`; `test/ca-spec.test.mjs` (`test:fx`) fails when it is not current, so a change to an entry
here needs the specification written again in the same pull request. It shows the defaults in this repository, never
a number players must not see, and "set in the portal" for one with no default.

## The portal: Numbers › Citadel Ares numbers

Admins only (not moderators). The page is a lazy page (`game/lazy/cacfg.js`; docs/game-source.md › Lazy pages). For
each part, every number with what it allows, its default, its value now, and a field to change it. A number players
must not see is marked **Server only**. Typed values are checked by the server; one out of range is refused, naming
the number, and nothing is saved.

- **Save as version N** saves every change at once, with an optional note, as one new version. If someone else saved
  meanwhile, nothing is written and the page fetches the numbers again, keeping your changes.
- **Back to the default** clears an admin's value.
- **Versions** lists the last 25, newest first: who, when, the note, and what changed. Each is also in the Audit log
  (`ca_config`).
- If the Forbidden Reach's copy is behind (its write failed, or it was lost), the page says so, and **Copy them into the
  Reach again** writes it.

A change reaches the server within 30 seconds (each server instance reads the numbers at most that often), and the open
pages that follow the part's numbers at once.

## The rules

One block, `match /caCfg/{part}`: an admin reads it, a page reads it where the part is on (`caOn(database, part)`, which
is always true in the Forbidden Reach's database), and no client writes it. The server-only collections have no rule at
all, so no client reads or writes them: Firestore refuses what no rule allows, and one block keeps the rules within
their size budget (test/rules-size.test.mjs).

## Reads and writes

- **A page:** while a part is on, one listener on `caCfg/{part}` (listener `ca.config`): one read when it starts and
  one per change. A real region reads nothing while the part is off.
- **The server:** one read of `caCfgSrv/all` per server instance at most every 30 seconds, only when a feature asks.
- **A save in the portal:** one transaction of six writes (the values, the version, the log, the Audit log and each
  part's document), then each part's document in the Forbidden Reach's database.

## Tests

- `test/ca-config.test.mjs` (`test:fx`): the file, the value rules, the game's copy answering as the server does, what
  the game is given, the version hash, the rules block, the game following a part only while it is on, and the editor.
- `test/ca-config-admin.test.mjs` (`test:admin`): who may use the ops, versions, the log, both databases, a stale page,
  sealed entries, a deploy's new version, the Reach's copy written again, and the checks across numbers.
- `test/ca-spec.test.mjs` (`test:fx`): the specification is current, Muster Day keeps its promises, and the models.
- `test/ca-balance.test.mjs` (`test:fx`): the balance simulation; `test/ca-config-admin.test.mjs` also has the portal
  refusing a set that breaks a balance promise, and mending one a deploy left broken.
- `test/ca-rules.test.mjs` and `test/forbidden-db-rules.test.mjs` (`test:rules`): who reads a part's numbers in each
  database, and that nobody reads the server-only part or writes any of it.
- Browser suites: `ca-dark` (a real region reads none of it; switching part 1 on makes the page follow it) and
  `forbidden-enter` (the Reach's page follows the numbers, and a change in the portal reaches it at once, never the one
  players must not see).
