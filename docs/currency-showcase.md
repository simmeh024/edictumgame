# Banknotes, round four

Added 29 November 2026. The owner picked eight of the currency ideas (1, 2, 3, 4, 6, 9, 12, 13, 14 and 23 of the
list given that day): grow the Note Studio's design system, and show the notes and coins in more places.

## What players get

| Idea | Where | What |
|---|---|---|
| 1 Series sheet | Note Studio › Series | Every value on one sheet. Each value can have its own subject on the front and picture on the back; "A different subject on each value" fills the series in one go. A family check warns when neighbouring values look alike or every value is one size. |
| 2 Coin set | Note Studio › Coin › Set | Each value struck in the metal its place gives it: the 1, 2 and 5 in one metal, the 10 and 20 in another, the 50 bimetallic (or not), sizes stepping up gently or steeply, and any value a shape of its own. |
| 3 Own sign | Note Studio › Sign | Draw the currency's sign on the Script Studio's 10 × 14 grid (curved or straight strokes, three weights, dots, a fine grid, four starting shapes). It prints in the see-through mark of every note, on the bank's cheques, bonds, tickets, wax seal and decree stamp, beside the symbol on the currency card and in the converter. The typed symbol stays for plain text. |
| 4 One look | Note Studio › Style › One look; Customise | Besides the passport: Banknote Paper (letters in the note's colours and type), Bank Wax (a seal in the note's colour with its sign) and Bank Stamp (the decree stamp). Free, chosen one by one, and changed back in Customise. |
| 6 Bank paper | Note Studio › Paper | Cheques (Classic or Modern), treasury bonds (four, six or eight coupons) and lottery tickets (a panel to scratch, or six numbers), all in the note's design. A cheque is a new gift kind; every gift to an alliance treasury is shown as a bond in the Currency Gallery; the forgery reward comes on a lottery ticket. |
| 9 Secret | Note Studio › Security | Up to 40 words and a mark (eye, key, star, moon, fish, crown) that only UV light shows, at a spot the nation's seed picks. Visitors find it with the UV lamp in the up-close view; the owner sees how many nations of the region found it. |
| 12 Shimmer | Every note with a shimmering effect | A band of light over notes with holographic, foil, metal, glitter, iridescent, pearlescent or special-ink effects, following the mouse, or the phone's tilt (iOS asks once, from the up-close view). Off with reduced motion. |
| 13 Currency Gallery | Museum › Currency gallery (hall XVI) | Every currency of the region (players' and computer nations'), filtered by whose, era and colour, ordered by name, newest series or this month's Note of the Month votes; each opens the up-close view. Below: the museum's nation's treasury bonds. |
| 14 Banknote Album | Museum › Banknote album (hall XVII) | A pocket for every nation of the region. A note goes in the first time the nation trades with another, sends or answers a gift, visits its page, or opens an embassy there. |
| 23 Spot the forgery | Dispatch › Features, after the riddle | Each reader's own seizure each day: a genuine note and three seized ones of one nation of the region, one with a single detail wrong. "Look closer" sets a seized note beside a genuine one. One guess a day; a right one pays half a day of one material's income (at least 30 food, 25 timber or 15 iron, oil or goods), on a lottery ticket to scratch. |

Honours (category Currency): Pocket Money (5 notes in the album), Numismatist (15), A Complete Set (every other nation
of the region, at least 8); Keen Eye (a secret found), Under the Lamp (10); Customs Officer (a forgery spotted), Forgery
Squad (10), Chief Inspector (50). How to play has a "Banknotes, the bank and forgeries" entry.

## The record

All design choices are fields of the currency the nation already keeps (`n.cur`, cleaned by `cuNoteClean` and
`cuCoinClean`), so drafts, versions, commemoratives, remixes and the Shop's try-on carry them:

- `note.ov[den].por`, `note.ov[den].bk`: a value's own subject and back picture (`'map'` asks for the map).
- `note.sgn`: the drawn sign, in the Script Studio's code for a hand-drawn sign (`@` strokes, `:` dots), checked by
  `cuSgnOk` (at most 10 strokes, 6 dots, 480 characters).
- `note.sct`, `note.scs`: the secret's words and mark.
- `note.pcs` (`'m'`), `note.pbc` (4 or 8), `note.ptk` (`'n'`): cheque style, bond coupons, ticket face.
- `coin.st` (1), `coin.lm`, `coin.hm`, `coin.tb` (0), `coin.ss` (`'s'`), `coin.cv` ({den: shape}): the coin set.

A remix drops the neighbour's sign and secret. Locked designs a nation does not hold fall back in `cuOf`, per value too.

Three new fields on the nation's record, all in the shared half (other players read them):

- `n.cuA` {id: [first collected, how (`t` trade, `g` gift, `v` visit, `e` embassy), name]}, at most 300; filled by a
  commit hook (`COMMIT_HOOKS.unshift`, so the honours see it in the same save) from `deals`, `gft`, `gfr`, `ems`
  (level 1 or more) and the passport's stamps `pp.v`, for nations of the region only.
- `n.cuSe` [ids]: the nations whose secret this one found (at most 200).
- `n.cuFh` [{d, ok, r, a, x, f, p, dk}]: forgery answers, the last 30. A guess goes through `n._cuFg`; the commit hook
  keeps one a day (today's or yesterday's), and pays a right one at most a quarter above the nation's own share.

The puzzle is `cuFgPuzzle(now, reader)`: a seed of the reader's id and the UTC day picks the nation (every other nation
of the region, in id order), the detail (`CU_FG_DIFF`: second or main colour, flag side, corners, strip, engraving,
emblem, picture, border, capitals, value ink), which of three is forged, and the material. Nothing goes to a server.

Every forgery can be seen on the note (VIT-1G6G3, December 2026):

- A colour is turned round the wheel, and has to look at least `CU_FG_SEE` different on the printed note (`cuFgFar`,
  CIELAB; more for the second colour, which is only a strip and thin lines). Black, white, greys and colours close to them have no hue to turn, so there `cuFgInk` mixes in a classic
  banknote ink (`CU_SWATCH`) until the difference shows.
- `cuFgDetails` leaves out what the note does not show: a detail in a layer that is faded or printed for UV light, a
  second colour the note hardly prints (Futurist notes, and Art Deco ones without a plain strip), a border or corners drawn
  in a line as dark as the ground, the picture of a 50 that the Face Value edict decides.
- With Colour blindness set (Settings › Accessibility, `axCb`), the details told by colour alone (`col`: both colours
  and the value's ink) are left out. The nation, the forged note and the prize stay the same.
- Today's answered puzzle is drawn with the detail it was answered with (`n.cuFh[].dk`), whatever has changed since.

## Code

- `game/edictum.html`, pure currency block: `CU_SGN_MAX`, `cuSgnOk`, `CU_SCTS`, the new fields in `cuNoteClean` and
  `cuCoinClean`, `cuCoinAt`, `cuCoinScale`, `cuBkAt`, the locks in `cuOf`. `cuSubject` and the backs read each value's
  own subject and picture.
- `game/edictum.html`, section "banknotes, round four (29 November 2026)", before the embassies: wrappers of
  `cuCoinSVG`, `cuRegArt`, `cuUvMark`, `cuViewHTML`/`cuViewOpen`, `cstRight`, `cstStage`, `cstCoinRight`,
  `cstCoinLeft`, `cstRemix`, `gfArt`, `lpClass`/`lpGlyph`/`dmPaper`, `dmWaxN`, `czStampArt`, `museumView`; the sign
  (`cuSgn*`), paper (`cuChqSVG`, `cuBondSVG`, `cuTktSVG`), secret (`cuSct*`), shimmer (`cuSheen`, `cuTilt*`), gallery
  (`cuGal*`), album (`cuAlb*`) and forgery (`cuFg*`). Probe `CUX`. Styles between `/* cux:start */` and `/* cux:end */`.
- The Dispatch's features list (`dspSide` keys) has `forge` after `riddle`; test/riddle.test.mjs pins the list.
- Tests: test/currency-showcase.test.mjs (in test:fx), test/currency-showcase-page.mjs (`npm run test:currency-showcase`,
  a CI browser suite).
