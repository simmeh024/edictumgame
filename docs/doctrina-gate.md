# Doctrina Imperii behind the gate (#960)

Doctrina Imperii ships dark like every part of the update (docs/forbidden-reach.md › The ship-dark gate). Its pull
requests are merged and deployed as usual, but in a real region, until its switch is on, nothing of it is written or
shown:

- the server saves none of its fields in a nation's record (`gv`, `dc`, `dct`, `ih`, `inm`);
- none of its edicts enters any pool;
- none of its names is used: the Ministry of Custard is not listed;
- the Government page and the Museum look as they do today.

In the Forbidden Reach it is always on, so testers try it there first.

## The two parts and their switches

| Part | What | Goes live | Lever |
|---|---|---|---|
| `di1` | The identity layer: names, the settled government, its edicts, the Ministry of Custard, the institutions' history | with the update | `gov` |
| `di2` | Doctrines and modifiers | with its own switch, later | `doc` |

Each part has its switch in `regionStatus/_ca`, turned on by the go-live switch (Admin portal › Forbidden Reach › Put a
part live). Beside it, each has a lever (Admin portal › Forbidden Reach › Feature switches): an admin can stop the
identity layer, or the doctrines, in the real regions or everywhere, without turning the part back. A piece of Doctrina
runs only where its part is on and its lever lets it: `docOn(reg, part)` and `docHere(part)` in the game ask both.

## The fields

All in the shared half of the record, because other players see names, doctrines and history.

| Field | Part | Holds |
|---|---|---|
| `gv` | `di1` | The settled government `{c, o, t, p, pt}`: the settled category, the one before, settled since, the category pending (`-1` for none), pending since |
| `ih` | `di1` | The institutions' history, a list |
| `inm` | `di1` | The institution names the player built |
| `dc` | `di2` | The doctrine `{k, f, t, pt}`: the doctrine, the one before (`''` for none), started at, the previous start |
| `dct` | `di2` | The days held per doctrine |

- **Saved only where the part and its lever are on.** The rules cannot read the record's text, so they save only what
  the server permitted. The server's save (`settleSave`, `functions/civic.js`) keeps each field whose part or lever is
  off in the record's region as the saved record had it (`caHold`, `functions/ca-gate.js`; `gov` for `gv`, `ih` and
  `inm`, `doc` for `dc` and `dct`). A real region's record gains none of them before the switch, whatever a page sends.
  One that has them, saved while a part was on, keeps them if the part or its lever is turned back. A lever turned off
  everywhere holds them in the Forbidden Reach too.
- **The shared half alone.** The private halves (`nationx/`, `nationp/`) are the page's to write: the server stores
  their text unread and the rules check only its size. So none of the five is ever read from them: `src/shim.js`
  (`SHARED_ONLY`) drops them from both halves when it joins a nation, for its player and for anyone opening it, and saves
  them only in the shared half; the Statistics page joins the halves alike (`privHalf`, `functions/stats.js`). Tabs from
  before #960 would save them into the private half, where they are no longer read: they are long gone before `di1` goes
  on.
- **Kept at load.** The game keeps each field as it was saved (a `NORM_HOOKS` entry in
  `game/parts/js/2026-12-18-doctrina-gate.js`), so it stays in the shared half, and it adds none. Each has a size,
  five times the design's: the history (`ih`) over it keeps its latest entries that fit; any other field over it, which
  no page writes, is not read, and is saved without it once its part is on.
- **No migration.** A record without `gv` counts as settled in its current category since the switch (`since.di1` in
  `regionStatus/_ca`, which the go-live switch writes), with nothing pending. A record without `dc` holds no doctrine.
  A field that is there but malformed counts as absent. The server reads them with `gvOf` and `dcOf`
  (`functions/gov-rules.js`), the game with `docGv(n)` and `docDc(n)`; the two copies answer alike.

## For a builder

Every piece of Doctrina goes through one of these (`game/parts/js/2026-12-18-doctrina-gate.js`):

- **Anything that shows or runs** asks `docHere(part)`, or `docOn(reg, part)` for another region's nation.
- **A line on a page** (the Government page, the Museum or any other) is `docLine(part, html)`: `''` while the part is
  dark, and otherwise the line with its first element marked `data-ca="<part>"`, so the browser suite `ca-dark` finds
  any line that slips through.
- **An institution's name** is `docName(part, name, today)`: today's name while the part is dark, and `''` for an
  institution that does not exist today.
- **Edicts** are marked with `docMark(part, list)`: each gets its part and lever (`ca` and `lv`). For any other part
  (`dil`, which has no lever yet, a part of Citadel Ares, a misspelling) it marks nothing and answers `[]`; `docOn` and
  every helper answer "off" for `dil`, in the Forbidden Reach too, until it gets its lever. `regionIssueOk` keeps
  them out of every pool while either is off, the Settings page's counts leave them out, and computer nations never draw
  them; a chained follow-up and an edict a neighbour shares ask it too (`nextEntry`, `incomingShared`). The builder adds them after every other edict, as each new set is added (`ISSUES.push`, `no`, `ISSUE_BY_ID`,
  `ISSUES_RANDOM` unless a follow-up), and moves the tests that pin the last push along; this PR adds none.
- **A new field** goes into `CA_FIELDS` under its part, in `functions/ca-gate.js` and in the game, with its size in
  `DOC_KEEP`.
- **On the server**, code that has the region at hand asks `caOn(reg, part, await caParts(db))` and
  `caLvOpen(reg, lever, await caLevers(db))`. A callable op goes into `CA_OPS` under its part and into its group's
  `ops`, and the callables refuse it on their own.

## The tests

- `test/doctrina-gate.test.mjs` (`test:fx`): the parts and levers; the fields, kept at load and never made up; the
  server's hold for every real region, field and switch; the defaults for old saves, alike in the game and on the
  server; edicts, names and page lines, each dark in all 27 real regions and on in the Forbidden Reach; no name of
  Doctrina in the game outside its gate.
- `test/ca-dark.test.mjs` and `test/ca-levers.test.mjs` (`test:fx`): one registry in the game, the server and the rules.
- `test/doctrina-rules.test.mjs` (`test:rules`): the rules refuse the fields as fields of the stored document, and take
  a record carrying them only as the server permitted it.
- `test/doctrina-save.test.mjs` (`test:admin`): saves through the server, in a real region and in the Forbidden Reach,
  with the switches off, on and turned back.
- The browser suite `ca-dark`: a real region's nation walks every page, the Government page and every hall of the
  Museum, and nothing of Doctrina shows, comes up or is saved; its self-test catches a Doctrina line, edict and field
  that it adds on purpose.
