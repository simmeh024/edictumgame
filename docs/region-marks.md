# Region marks

What a nation's steps (docs/server-pages.md, Steps) put on the map of its region, for everyone to see. The server writes them
in one public document a region; every page of the region reads it, draws the marks and says what they are.

## The document

`regionMarks/<region>` is `{m: {id: mark}, at}`. Everybody may read it, only the server writes it. A mark:

| Field | What |
|:--|:--|
| `k` | the hook it hangs on, a plain name |
| `u`, `f`, `nm` | whose it is: the account, when its nation was founded, the nation's name |
| `c`, `t` | the hex it stands on, and since when |
| `st` | 1 when it stays though its nation moves or is gone |
| `v` | what its nation did or chose for it: `n` parts done, `s` a shape, `nm` a name |
| `w` | its words and its drawing, as one JSON text (a drawing is a list of lists, which Firestore does not take) |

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
- A nation without a place chosen reads nothing more, and a region has room for 400 marks.

## On the page

`game/parts/js/2026-12-27-region-marks.js` reads the document 3 seconds after the game has started and then every 15 minutes, draws the marks
over the map's cities, names them on a hover and from close by, and tells of them in the panel. A mark's drawing is a list of SVG
paths with colours for light and dark (the format is at the top of the file); anything else in it is ignored.

## Tests

- `test/region-marks.test.mjs` (`test:fx`): the rules and the page.
- `test/server-steps-ops.test.mjs` (`test:server-steps`): placing, moving and deleting, against the emulators.
- `test/server-pages-rules.test.mjs` (`test:rules`): read by everybody, written by nobody.
