# The nation's script and the Script Studio

Every nation writes in an alphabet of its own: 36 signs, A to Z and 0 to 9, drawn from a seed in one of nineteen
families. It is a skin over the words: the record keeps them as typed, and `n.scr` only says how they are drawn. A nation
that never chose has the script its seed gives it, always from the first six families (`SCR_FAM0`), so a family added
later never changes anybody's script.

## Where the code is

| What | Where |
| --- | --- |
| The recipe and how it is drawn (families, letters, lines, colours) | `game/parts/js/0430-nation-script.js` |
| The Studio (a lazy page: fetched when it is opened) | `game/lazy/scriptstudio.js`, its styles inside |
| The way into both, the places outside the Studio, kept and earlier alphabets | `game/parts/js/2026-12-31-script-studio.js` |
| The Codebreaker (a lazy page) | `game/lazy/codebreaker.js` |
| The region's script | `0200`, `0210` (`regscript`), `functions/civic.js` (`identityOf`, `scriptOf`) |

## The recipe, `n.scr`

`scrClean` keeps only what it understands. A field that is not there has its usual value.

| Field | What |
| --- | --- |
| `s`, `f` | the seed (0 to 2³²−1) and the family |
| `w`, `sl`, `tm` | weight 1 to 3, slant −14 to 14, ends of the strokes |
| `ink` | one of six inks, or a colour `#rrggbb` |
| `fx` | what the ink does: `gold` leaf, `bleed`, `aged` |
| `rd`, `ct` | how round the strokes turn, how much thick differs from thin (0 to 3) |
| `ht`, `gp` | height against width (80 to 130), room between letters (−2 to 8) |
| `cp`, `jn`, `nm` | first letters (larger, framed), joined writing, numerals of their own |
| `dr` | direction: `rtl`, `ttb`, `bou` |
| `mx`, `mp` | a second family for a share of the letters |
| `lf`, `cg` | a family, or a sign drawn by hand, for one letter |
| `rr` | how many times a letter was drawn again |
| `pn` | a locked letter: `<seed, base 36>.<family>.<how many times drawn again>` |
| `on` | the places it shows (`SCR_ON`) |

**No two letters alike.** `scrGlyphs` compares every two letters of an alphabet as they look (`scrAlike`: how far the
points of one lie from the other) and draws the second again until it is clearly apart. `SCR_ALIKE` is what counts as the
same, `SCR_APART` what a new drawing must reach.

**Cyrillic and Greek** names are written with the letters they sound like (`SCR_FOLD`, `scrChars`).

A family, a field or a value that an older page would leave out of a field it knows raises `SAVE_BV` (0190); version 6 is
this one.

## The places

`scrFor(n, place)` gives the script when the nation turned that place on, else nothing. `title`, `arms`, `note`, `sign`,
`val` (the value on banknotes), `coin` (the name round the foot, the year split either side; a commemorative coin keeps its
words), `pass` (identity card), `map` (the capital's name, close up, where there is room), `city`, `air`, `edict`.
`scrPlate` is the line over or under a plain name; `scrCanvas` draws on a canvas and keeps its paths per nation.

The **flag** is drawn where the nation is not at hand, so it carries what its letters need: `flag.tf` `'scr'` with
`flag.ts` (`scrForFlag`, at most 1,500 characters). A commit hook renews it when the script changes.

## Kept and earlier alphabets

`n.scrV` holds up to five alphabets the player keeps (`{nm, t, c}`), `n.scrH` up to six the nation wrote in before
(`{a, b, c}`), `n.scrT` when the one in use was saved. Together at most 24,000 characters (`SCR_ROOM`), the oldest earlier
ones leaving first. A script in use for less than a day leaves no trace. The museum's Gallery of Leaders shows them.

## The Codebreaker

On another nation's page, **Break their cipher** opens two lines in its signs, put in another order every week (Mondays,
UTC) from the nation's id and the week. The first line is its motto (its name when it has none), the second one of the
`LINES` in the file. Three hints a cipher. `n.cb` holds how many were broken and the last 150 marks, so one counts once.
It pays nothing: three achievements in Intelligence (`cbk-1`, `cbk-10`, `cbk-30`).

To add dispatches: 28 to 72 letters, words only, no punctuation, nothing about a real country. Adding one changes the
dispatches of the current week for everybody.

## The region's script

A member can propose that the region writes in the script of one of its nations (`regscript`, "Decide for the region").
The server checks that the nation has designed one, and when it passes keeps the script as it was in
`regionIdentity/<region>.sc`. The Region page, the Rulebook and the head of the chamber write the region's name in it.
After a change to the Assembly's code run `node tools/build-civic.mjs`.

## Tests

`test/nation-script.test.mjs` (the letters), `test/script-places.test.mjs` (kept, earlier, flag, cipher, region), and in a
browser `test/script-studio.mjs` and `test/script-studio-2.mjs` (`npm run test:script-studio`).
