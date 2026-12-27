# The Provinces page

Redrawn on 23 December 2026. The owner picked ideas 1 to 19 of a list of 28 for easier management, layout and visuals.
The record and everything that changes it stay in `game/parts/js/0380-round-11.js` and `0390-provinces.js`; the page is
drawn in `game/parts/js/2026-12-23-province-page.js`, styled in `game/parts/css/2026-12-23-province-page.css`.

## What is on it, from the top

| Piece | Function | Notes |
|---|---|---|
| Header | `prvView` | One line of figures: how many, people, average loyalty, what they do together |
| Needs you / You could | `prvpNeedHTML` | Disloyal and acting leaders, dormant divisions; empty council seats, room for more. Each has its fix |
| Fill the empty seats | `prvpFillHTML` | Only when opened. Preview first, then one change for all |
| Bar of shares | `prvpShareHTML` | Divisions with 3% of the people or more (at least six), the rest as "N smaller" |
| Map | `mapBox('prov')` | Edit borders, Suggest borders, Undo, Colour by |
| List | `prvpListHTML` | Table or cards, sorted, filtered; Find from 10 divisions on; boxes to tick |
| Panel | `prvpPanel` | Overview, People, Land, Look. Beside the list; under 960 px a sheet |
| Rules for new divisions, How they work | `prvpRulesHTML`, `prvpHowHTML` | Folded |

## New fields in the record

- `n.prov.l[].am`: the division's aim, a key of `PRV_AIMS`. Absent: none.
- `n.prov.nr`: the rules for new divisions, `{a, c, am, nm}`: autonomy (1 to 3), 1 to fill the council, an aim, and how
  they are named (a key of `PRV_NAMING`). A missing key means "as before".

`prvNorm` keeps only known values. The server does not read either field.

## How it decides

- **Best fit** (`prvpScore`): a candidate's effects in steps of `PRVP_U`, weighed by the aim (`PRV_AIMS[].w`) plus a
  small weight for what is good anywhere (`PRVP_GOOD`). Without an aim the candidates keep their usual order, so an heir
  still comes first.
- **Fill the empty seats** (`prvpFill`) leaves a seat empty when each of its three candidates would do more harm than
  good. Filling an empty seat costs no loyalty. An acting leader is replaced only when the box is ticked.
- **What asks first** (`PRV.ui.ask`, `prvpAskOf`): a merger, less autonomy with a leader in office, dismissing a leader,
  removing old seats (docs/province-borders.md).
  More autonomy, appointments and aims happen at once, since Undo takes them back.
- **Undo** (`PRV_EDIT_HOOKS`, `prvpUndo`): up to 20 steps, kept in the open page only. A step can be taken back while the
  divisions are exactly as that step left them (`prvpKey`; the economy's own books `fa` do not count). An edict or another
  device that changes them ends it. Undo also gives back the lines in the history and the happiness the change cost.
  Land credits a division earned stay earned (`n.prpk`), so dividing and undoing earns nothing twice.

## Hooks for other parts

- `PRV_EDIT_HOOKS`: `{pre(n, P, T, i, n0), post(n0, n)}` around every `prvEdit`.
- `PRV_LAND_X`: `(n, p, T) => HTML` on the Land tab, after the merger (the colonies' note uses it).
- A notice may carry `dl: 'prv:<id>'` to open one division on its People tab with the candidates.

## In the browser

`localStorage['edictum.prv']` holds the view, the order, the map's colours and the last tab. Keys: `[` `]` the one before
and after, `1` to `4` the tabs, `F` find, `Ctrl+Z` undo, `Esc` puts away a question or the sheet.

## Tests

- `test/province-page.test.mjs`: aims, filling, rules, several at once, Undo, costs.
- `test/province-page.mjs` (`npm run test:province-page`): the page in a browser, desktop and phone.
- `province-links`, `province-titles`, `province-borders`, `province-flag-studio` and `sea-links` also use this page.
