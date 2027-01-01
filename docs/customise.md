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

## The Passport Studio

The owner asked for a true studio (31 December) and picked six ideas:

- **The stage.** One side of the passport fills the screen (cover, a page, the identity page, the entry stamp), with zoom to
  500% and a full stage without the tools. What is pressed opens its own tools.
- **The cover in pieces.** Up to twelve: the nation's name, its title, the word PASSPORT, words of its own, emblems, the chip
  mark, lines, rings and boxes. Each is dragged, sized and turned by hand, by the arrow keys or by sliders, and has its own
  foil. Words can bend. The three ready layouts are where one starts.
- **The stamp maker.** The same for the entry stamp: up to nine pieces, three of them devices, three of them words, in two
  inks, the date in three ways, and the wear of the stamp. Seven shapes that are a drawing of their own (`PPL_SET` in
  `2026-12-31-passport-layers.js`) keep their own words.
- **A security print of the nation's own**: petals, depth, lines, weight, and where it stands.
- **Colours of the nation's own** for the cover, the foil, the pages and both inks, once it has 100 entry stamps (the gold
  achievement Ambassador at Large gives `pp-mix`). Before that they can be tried on. Paper is lightened and ink darkened
  as far as reading needs; for foil on a cover the Studio says how well it reads and offers to put it right.
- **Versions.** Six kept by hand, with a name, and the last six designs that were replaced. Two stand side by side.

### The second book and fifteen designs

Players had filled the two hundred places of a passport. Since 1 January 2027 it has forty pages and room for 400 stamps
(`PP_PAGES`), in `game/parts/js/2027-01-01-passport-pages.js` and `0530-support-tickets.js`:

- **Pages I to XX** (`PP_BOOK`) are as they were: a land credit for every 20 stamps, ten in all, and the achievements that
  ask for 200 stamps still do (`PP_FIRST`).
- **Pages XXI to XL** have ten engraved scenes of their own (`PP_VIG2`) and pay no land. Every 20 stamps bring a design
  instead, ten in all, in the order of `PP_GIFTS`:

| Stamps | Design | Stamps | Design |
| --- | --- | --- | --- |
| 220 | Hot-air balloon, a device | 320 | Airmail, a stamp shape |
| 240 | Flight paths, a page print | 340 | Map frame, a cover ornament |
| 260 | Compass, a stamp shape | 360 | Quilted, a cover material |
| 280 | Dusk, a dark page | 380 | Metro map, a page print |
| 300 | Verdigris, a foil | 400 | Night sky, under the UV lamp |

- **Five more are free**: Herringbone (material), Sailor's rope (ornament), Suitcase (stamp shape), Railway line (stamp border)
  and Steam engine (device). None of them is in a list `ppDefault` picks from, so no passport changed by itself.
- `pp.cr` counts the steps of 20 ever paid, 0 to 20, so a stamp taken out does not take a design or a credit away.
- The Arrange tab draws one book of twenty pages at a time. A stamp picked up stays in the hand while the other is opened.
- A new stamp shape is an entry in `PP_SHX`; a dark page is one `ppDark` knows.
- Put right on the way: a name of 20 letters or more lost its first and last letters on a round stamp, and under Arrange a
  stamp could not be picked up with the keyboard, only an empty place.

### The passport photograph

The identity page shows a citizen chosen from the holder's seed (`ppHolder`), or from the one picked under *Passport
Studio › Pages › Holder* (`pp.hs`). `game/lazy/ppphoto.js` draws the photograph: a tab fetches it with the first identity page
it shows, and `ppPortraitSVG` puts a grey figure there until it is in (`ppPhotoIn` then fills every one on the page). A file
that did not come is asked for again a minute later.

The first draws from the seed (skin, hair, colour of the clothes, face, hairstyle, beard, moustache, glasses) are those of
the photographs before 1 January 2027, so every holder stayed who they were. Keep their number and order; what is added
draws from the second row of numbers, `q`. Nobody wears a hat.

### What is stored

All of it in `pp` of the nation, only when it is used, so an older passport is unchanged:

| Field | What it holds |
| --- | --- |
| `c.L`, `s.L` | the pieces as text, `k x,y,s,r,b,f,v` joined by `\|`: kind, place, size, turn, bend (or thickness), foil or ink, words or emblem |
| `c.cc`, `c.fc`, `g.tc`, `s.kc` | own colours of cover, foil, pages and ink, `#rrggbb` |
| `g.gp` | the own print: petals, depth, lines, weight, where |
| `s.i2`, `s.wr` | the second ink and the wear |
| `dv`, `dh` | the versions kept and the designs replaced; private (`NX_PP` in `src/shim.js`) |
| a stamp's 13th item in `v` | what is new about a collected stamp: ink, second ink, wear and pieces, under 500 characters |

Everything read from a record goes through `pplRead`, `ppRgb` and `ppGp`: what is no piece, colour or print comes to nothing.
What a nation does not hold gives way when its passport is drawn (`ppDesign`), as before.

## The files

| File | What it holds |
| --- | --- |
| `game/parts/js/0160-reading-the-catalogue.js` | the page and its sections (`VIEWS_EXT.customise`), as before: each kind is a grid of `czTile` under its heading |
| `game/parts/js/0680-customise.js` | the rail, the dock (`czDock`), the search line (`czTools`), trying on, what is closest (`czNearList`, `czProgMap`) |
| `game/parts/js/0940-customise-around-the-studios.js` | the Studios' row (`czStudios`), what a Studio's bar knows of the others |
| `game/parts/js/2026-12-31-customise-shorter.js` | the rows (`czShort`, `czKr`), the picker (`czPk…`), the Collection (`czCol…`) |
| `game/parts/css/2026-12-31-customise-shorter.css` | their looks, and the slim top |
| `game/parts/js/2026-12-31-passport-studio.js` | opens the Passport Studio (`ppStudio`), and what it lends the lazy file |
| `game/parts/js/2026-12-31-passport-layers.js` | the pieces of a cover and a stamp, own colours, own print, versions: read, cleaned and drawn |
| `game/parts/js/2027-01-01-passport-pages.js` | the second book, what its stamps bring, and the fifteen designs |
| `game/lazy/ppstudio.js` | the Passport Studio |
| `game/lazy/ppphoto.js` | the photograph on the identity page |
| `game/parts/js/2026-12-31-card-studio.js` | the Card Studio's card, its line in the other Studios' menu, its count for the desk |

## How a grid becomes a row

The sections are written as they always were. While the open one is drawn, `czTile` only notes what it was asked for
(`CZ.kit`) and leaves a mark; `czShort` then turns each heading, hint and grid of marks into one row and keeps the notes in
`CZ.kg` (by the grid's own class: `cz-g-bd` is `bd`). Marks outside a grid are drawn as the tiles they were. So:

- a new piece needs nothing: it is in its kind's picker and in the Collection (three hundred came that way with a hundred
  edicts: docs/edict-keepsakes.md);
- a new kind needs a grid of `czTile` with a `cz-g-…` class under an `h3.sub-h`, an entry in `CZ_KNS` (its name in the
  Collection) and, where it is seen somewhere, one in `CZ_GCTX` (the preview its picker shows);
- a link to a piece goes through `uxOpen` with `[data-czid="…"]` or `.cz-g-…` in its target and opens the right picker.

A click on `[data-pps="open"]` opens the Passport Studio, with `data-v` `c`, `g` or `s` at that tab; `ppStudio({tab,id})`
opens it at one piece.

## Tests

`test/customise-shorter.test.mjs` (the parts and the texts), `test/customise-shorter.mjs` (in a browser: rows, picker,
Collection, Passport Studio, a phone). `test/passport-layers.test.mjs` (the pieces, colours, print and versions) and
`test/passport-studio.mjs` (the Studio in a browser: by hand, by keys, on a phone), `test/passport-pages.test.mjs` (the second
book and the fifteen designs), `test/passport-photo.test.mjs` (the photograph). `czSection` and `czPicker` in `test/lib.mjs` open a section and a kind's picker.
