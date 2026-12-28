# Region marks

What a nation's steps (docs/server-pages.md, Steps) put on the map of its region, for everyone to see. The server writes them
in one public document a region; every page of the region reads it, draws the marks and says what they are.

## The document

`regionMarks/<region>` is `{m: {id: mark}, w: {key: text}, s: [span], at}`. Everybody may read it, only the server writes it. A mark:

| Field | What |
|:--|:--|
| `k` | the hook it hangs on, a plain name |
| `u`, `f`, `nm` | whose it is: the account, when its nation was founded, the nation's name |
| `c`, `t` | the hex it stands on, and since when |
| `st` | 1 when it stays though its nation moves or is gone |
| `v` | what its nation did or chose for it: `n` parts done, `s` a shape, `nm` a name |
| `x` | `{n}`: how many other nations added a line to it |
| `w` | the key of its words and its drawing: one JSON text beside the marks (`w`), once for all marks that say and draw the same |

The words and the drawing come from the pack (`near[hook].m`), and only for a mark that stands in that region. So the code and the
rules say nothing about what a mark can be.

## A step with a mark

In a pack's rules, `mark: 1` (it goes where its nation goes) or `mark: 'stay'` (it is placed once, and stays), with
`use: {kind: 'hex', as: hook}`. `early: 1` lets its place be chosen before the first study.

- The page asks `spDo {k: 'use', id, c: {c: hex}}`. The server checks what it knows of the map: a hex of land, no city of the nation,
  no other mark (`mkSpotWhy`). Whose land it is, the page checks (`mkSpotProblem`), as for a military base.
- Every `spDo` brings the document up to date (`marksWrite`), and writes it only when something changed. A nation that moved to another
  region takes its marks along to its new capital's hex.
- Closing an account removes its marks; what stays keeps its nation's name and no account (`marksForget`).
- A nation without a place chosen reads nothing more. A region has room for 400 marks (`sp_spot_full` after that); with every text
  there is they stay well below what one document may hold, and one that would not fit is left as it was (`mkFits`).
- A mark whose nation is no more, or was founded anew since, is on no page. Its hex is free again: a place asked for there takes it out.

A pack may ask more of the choice: `sh` (the shapes there are), `nm` (the least and the most letters of its name), `must: 1` (nothing is
studied before it is placed). All three are chosen once, with the place. `every` is the wait between two moves; a hex that another
nation took sends the mark home to the capital, without counting as a move (`spDo {k: 'home', h: hook}`).

## Lines by others

A step with `adds: {to: hook, at: [[lines, figure], …], days}` has a mark that every other nation may add one line to, once and for good.
Its nation must be older than `days`, with an account it can sign in to again. What the most lines reached gives, its owner has as the
hook `to`.

- `civic {op: 'mkAdd', r, id}` adds the line; `civic {op: 'mkBook', r, id, p}` reads a page of fifty of them.
- `markBook/<account>_<founded>_<hook>_<page>` keeps the lines, `markBy/<account>` which marks an account has a line at. No page reads either
  from the database. The count goes into the region's document (`x.n`) and to its nation's next `spDo` (`x`).
- An account that closes leaves its lines without a name or account behind them; a mark that goes takes its book along.

## A time for the whole region

`use: {kind: 'span', as: hook, over: ms, every: ms}` begins a time that every nation of the region has at once: `s` in the document, with
from when (`a`) to when (`b`), the figure (`v`), whose it is and its words. One at a time in a region (`sp_over`); the last four are kept.
While it lasts the mood of every city there is `v` higher, the map has bands of its colours above it, and the desk has one Dispatch line.

## The list of what stays

A mark that stays and has words for a list (`near[hook].m.l`: a heading, how many parts it has) is also in `regionMarks/_all`, once a
part of it stands. The World page shows them, the furthest first (`mkAllHTML`).

## On the page

`game/parts/js/2026-12-27-region-marks.js` reads the document 3 seconds after the game has started, or as soon as it knows its region on a slow device, and then every 15 minutes (a read that failed: again after one minute), draws the marks
over the map's cities, names them on a hover and from close by, and tells of them in the panel. A mark's drawing is a list of SVG
paths with colours for light and dark (the format is at the top of the file); anything else in it is ignored.

`2026-12-27-region-times.js` has the rest: the lines and the book, the time for the region, the list on the World page, and what may not
be built on a hex with a mark (`mkKeeps`).

## Tests

- `test/region-marks.test.mjs`, `test/region-times.test.mjs` (`test:fx`): the rules and the page.
- `test/server-steps-ops.test.mjs` (`test:server-steps`): placing, moving, adding lines, a time for the region and deleting, against the emulators.
- `test/server-pages-rules.test.mjs` (`test:rules`): read by everybody, written by nobody.
