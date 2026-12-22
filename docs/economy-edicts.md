# Economy edicts: 200 about money, 50 weird

22 December 2026. The owner asked for "200 new economical edicts and 50 weird ones".

Code: `game/parts/js/2026-12-22-economy-edicts.js` (one list, `ECN_ISSUES`). Tests: `test/economy-edicts.test.mjs`.

## What a player sees

Two hundred and fifty new edicts join the random draw (weight 2, like the joint enterprises). They are numbered after
every older edict and kept out of the computer nations' replays (`nr`). The front page now says "over 3,800 edicts".

| Ids | Topic | How many | About |
| --- | --- | --- | --- |
| `ecn-*` | `econ` | 200 | twenty each on shops and prices; work and wages; factories; banks, credit and insurance; taxes and public money; trade and transport; farms, food and drink; raw materials, energy and water; houses, land and building; services, visitors and the newer economy |
| `wrd-*` | `weird` | 50 | things that should not happen: a hat that keeps giving rabbits, a ladder that goes up out of sight, a town that builds in its sleep |

A few are only asked of a nation with the right land (`req`: a coast, mountains, forest or farmland).

## What an answer can do

Each edict has three answers, and nearly every answer costs something. A minister gives about one answer in eight.
None passes or repeals a law.

- The statistics, by 1 to 3 points, and now and then a budget line (`b`), Productivity (`pd`), a hex of land (`land`) or a
  minister's loyalty (`cab`).
- The stockpile (`stk`, in days of briefings, at most 2) and a resource's income for some days (`inc`, at most 30% for a
  week). The joint enterprises' `geoAfter` applies both to any edict; `jveOptLine` names them on the answer's card for
  `jve-`, `sys-`, `ecn-` and `wrd-` ids.
- `wk:[kind, name, need]` on an answer builds a works in a city a week later. It is copied into `EDW_OPTS`.
- `jb` on an answer moves unemployment by that many points, minus for hiring. It is copied into `EDW_JOBS`.

## Adding more

A nation remembers the edicts it has seen by number, so never add to the middle of `ECN_ISSUES`, move an edict or remove
one. New edicts go in a list of their own, pushed after this one. Ids are permanent once live.
