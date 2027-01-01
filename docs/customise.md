# Customise: a row per kind, the picker and the Collection

Until 31 December 2026 a section of Customise drew every piece of every kind it has, held or not. For a new nation, which
holds 143 of 1,461, Banner was 22 screens on a laptop and Passport 19 on a phone, and the section began 1.7 screens down
the page. The owner asked for the page "not to be a long scroll list" and picked all eleven ideas (31 December).

## What the player sees

- **The top.** The Studios in one row, one line with the search and how much is held, and one line of folded notices: what
  is new, what is closest to being earned, the Chancery Club.
- **A section** shows what is on now, one row per kind, each with **Change**.
- **The picker** opens over the page: the kinds of the section as buttons, a preview, one line that says what is pointed at
  and how it is earned, then what the nation holds, the four locked pieces closest to being earned, and the Shop's in one
  row at the end. A held piece is put on at once; a locked one is tried on and only the player sees it.
- **The Collection** is a section of its own: every kind with how much of it is held, and one kind at a time with a bar for
  each piece that has a progress, All, Held, Locked and New, 18 to a page.
- **Arms and Passport** are a picture and the way into their Studio. The passport's own designer (three tabs of tiles in
  Customise and on the Passport page) became the **Passport Studio**: cover, pages and entry stamp, one kind at a time, the
  emblems by kind and by word, Undo, Surprise me, a draft kept on the device, Save.

## The Card Studio's card

Par Pari's Card Studio is the ninth card under Studios (31 December 2026). It is a part of Par Pari's page, not a window over
the page, so the card (`cdsGo`) goes to that page with the Studio open.

- **Locked until Vellum** (`CDS_AT`, held to `PP_STUDIO_AT` by a test): `cdsTop(n)` is the highest group the nation has stood
  in, from the ranks and crates it keeps (`n.pprk`, `n.ppc`) or the server's answer. A locked card still opens the Studio,
  where every piece can be tried.
- **"Other Studios…"** in every Studio's bar offers it from Vellum on.
- **The picture** is the nation's own back. The design is in the ladder record, not in the nation, so this browser keeps the
  last one it saw (`edictum.prp.cd.<uid>`); on a new device the card shows the classic back until Par Pari has been opened.
- **The desk's task** "Save a design in one of the Studios" counts a changed design saved there (`n.tly.ppcd`).

## The files

| File | What it holds |
| --- | --- |
| `game/parts/js/0160-reading-the-catalogue.js` | the page and its sections (`VIEWS_EXT.customise`), as before: each kind is a grid of `czTile` under its heading |
| `game/parts/js/0680-customise.js` | the rail, the dock (`czDock`), the search line (`czTools`), trying on, what is closest (`czNearList`, `czProgMap`) |
| `game/parts/js/0940-customise-around-the-studios.js` | the Studios' row (`czStudios`), what a Studio's bar knows of the others |
| `game/parts/js/2026-12-31-customise-shorter.js` | the rows (`czShort`, `czKr`), the picker (`czPk…`), the Collection (`czCol…`) |
| `game/parts/css/2026-12-31-customise-shorter.css` | their looks, and the slim top |
| `game/parts/js/2026-12-31-passport-studio.js` | opens the Passport Studio (`ppStudio`), and what it lends the lazy file |
| `game/lazy/ppstudio.js` | the Passport Studio |
| `game/parts/js/2026-12-31-card-studio.js` | the Card Studio's card, its line in the other Studios' menu, its count for the desk |

## How a grid becomes a row

The sections are written as they always were. While the open one is drawn, `czTile` only notes what it was asked for
(`CZ.kit`) and leaves a mark; `czShort` then turns each heading, hint and grid of marks into one row and keeps the notes in
`CZ.kg` (by the grid's own class: `cz-g-bd` is `bd`). Marks outside a grid are drawn as the tiles they were. So:

- a new piece needs nothing: it is in its kind's picker and in the Collection;
- a new kind needs a grid of `czTile` with a `cz-g-…` class under an `h3.sub-h`, an entry in `CZ_KNS` (its name in the
  Collection) and, where it is seen somewhere, one in `CZ_GCTX` (the preview its picker shows);
- a link to a piece goes through `uxOpen` with `[data-czid="…"]` or `.cz-g-…` in its target and opens the right picker.

A click on `[data-pps="open"]` opens the Passport Studio, with `data-v` `c`, `g` or `s` at that tab; `ppStudio({tab,id})`
opens it at one piece.

## Tests

`test/customise-shorter.test.mjs` (the parts and the texts), `test/customise-shorter.mjs` (in a browser: rows, picker,
Collection, Passport Studio, a phone). `czSection` and `czPicker` in `test/lib.mjs` open a section and a kind's picker.
