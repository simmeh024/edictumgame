# Settings › Numbers and units

Since 31 December 2026 a player chooses how the game writes amounts, dates, times and measures (VIT-52A0C, "Trillions vs
billions"). American is the standard for number names and separators; the day first, 24 hours, kilometres and Celsius stay
the standard for the rest, as the game always had them.

| File | What it holds |
| --- | --- |
| `game/parts/js/0010-known-world.js` | `NUMP_OPT` (every choice, its standard first), `numpClean`, `NUMP` (the choices now), `FMUX` (worked out from them) |
| `game/parts/js/2026-12-31-numbers-core.js` | applying them: `numAs` for exact amounts, `fmuText` for everything on the page, keeping them (`fmuSet`), other devices (`fmuFollow`) |
| `game/parts/js/2026-12-31-numbers-page.js` | the tab, the quick sets, the browser's suggestion, the full number under the pointer, the Help topic |
| `game/parts/css/2026-12-31-numbers-page.css` | their styles |

## The choices (`NUMP`)

| Key | What | Values, the standard first |
| --- | --- | --- |
| `nm` | names of big numbers (English pages) | `us` million, billion, trillion · `eu` million, milliard, billion, billiard · `in` lakh, crore, lakh crore |
| `n` | big numbers | `w` words · `s` short · `f` in full · `p` powers of ten |
| `m` | money, when it should differ | empty: like people · `w` `s` `f` `p` |
| `dc` | decimals of a big number | `a` automatic · `0` to `3` |
| `sp` | separators | empty: as the language writes them · `us` 1,234.56 · `eu` 1.234,56 · `sp` 1 234,56 · `ch` 1’234.56 |
| `cu` | a currency | `n` its name · `s` its symbol, before or after the amount as the currency was designed |
| `d` | dates | `gb` 31 Dec 2026 · `us` Dec 31, 2026 · `iso` 2026-12-31 |
| `c` | clock | `24` · `12` |
| `w` | a wait | `d` time left · `c` the time it ends · `b` both |
| `u` `t` `r` | measures | `km`/`mi` · `c`/`f` · `mm`/`in` |
| `tp` | the full number under the pointer, or on a tap | `1` · `0` |

They are kept in `localStorage['statehood.fmt']`. With "All my devices" they are also in the private half of the nation, as
`dmx.nu`: only what differs from the standard, such as `nm=eu;c=12`. `localStorage['statehood.fmtsync']` says what this
device does: `1` keeps them with the nation, `0` keeps its own, nothing chosen follows the nation when it has them.

## How it works

The game goes on writing one way: American numbers, "31 Dec 2026", kilometres, Celsius. That is what it stores, sends and
compares, so what one player chose never reaches another. Two things follow the choices.

1. **An exact amount** goes through `numAs(value, 'p' | 'm', standard)`. `fmtPop`, `fmtBig`, `cpFmt` and `popAmt` already do.
   It picks the style and the decimals from the real value, and notes that value for the full number under the pointer.
2. **The page itself**: `fmuText` rewrites each text, `title`, `placeholder` and `aria-label` once it is drawn, after the
   French and Spanish, and in the same way (0370). It does the names, separators, currency symbols, dates, the clock in a
   text that names UTC, measures, and waits. It keeps the text as the game wrote it, so the next choice starts from that.

With everything as it started `FMUX.on` is false: no observer runs and `fmuText` is never called.

On a French page the numbers normally become French while the page is translated. With a choice made, `FR_RAW` keeps them
American until `fmuText` writes them. `frTr` is wrapped so a sentence with a short or full amount still finds its
translation, which is written for amounts in words.

### What is left alone

`FMU_NO` lists it: the player's own words (messages, letters, mottos, posts), edict and story texts, notes and coins, code,
and anything marked `data-no-tr` or `.fmu-no`. Map labels drawn on a canvas keep the game's own way.

## When you add something

- Write amounts as always (`fmtPop`, `fmtBig`, `fmt0`), dates with `fmtDate`, clocks with `fmtTime`. Nothing else is needed.
- Write a nation's currency after an amount with `curPl(n)`, not `plural(n.currency)`: that is how its symbol is known.
- A text players write themselves needs a class in `FMU_NO`.
- Read a number back from the record, never from the page.
- A size that must stay in millimetres (a banknote, a coin) is safe: only rain is turned into inches.

## Tests

`test/numbers-units.test.mjs` runs the engine. `npm run test:numbers-units-page` drives the tab in a browser, with every page
of the game, French, Spanish, dark and a phone.
