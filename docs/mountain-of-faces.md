# The Mountain of Faces, the region's eighth wonder

2 January 2027. The owner asked for "a new wonder, the grandest so far" and picked the fifth of sixteen ideas: a mountain
with the leaders of the five nations that give the most carved into it. "The real leaders need to be carved though": each
face is the leader's own portrait from Customise. Also the owner's: thirty phases and more iron than before; a Par Pari
piece and a new flag design for the first ten; 50 down to 10 land credits and a letter paper each, from legendary to
common, for the first five; an expression for each leader, blast days, gold seams and race news; and "2 edicts that change
something about the project, the majority wins, some choices make more materials required for next phases".

Code: `game/parts/js/2027-01-02-mountain-edicts.js` (six edicts), `…-mountain-rules.js` (the rules, the record, the
prizes), `…-mountain-page.js` (menu, map, notices, letters, Dispatch, help), `game/lazy/mountain.js` (the pictures and the
wonder's page, fetched when it is first shown), `game/parts/css/2027-01-02-mountain.css`. The card back is in
`functions/parpari-core.js`. Tests: `test/mountain-of-faces.test.mjs`, in a browser `npm run test:mountain-page` (a made-up
region) and `npm run test:mountain` (emulators, five nations).

## How it goes

- **It begins** when the seventh wonder of the region opens (`gwsPlan().mode === 'done'`), without a vote.
- **Thirty phases** (`MOF_PH`), 146,000 resources in all, 58,400 of them iron. No nation may give more than 30% of a phase
  (`MOF_CAP`), so each needs at least four nations. A finished phase pays 2 land credits to each nation that gave 5% of it.
- **The five** that gave the most are on the rock: chalk from phase 2, carved one a phase in 16 to 20, then eyes, hats, hair
  and beards, collars, names. The first is the largest and in the middle. Until the last phase is finished the order can
  change, and the picture with it.
- **An expression** (`MOF_XPR`): each of the five chooses how their leader looks (as in the portrait, stern, smiling,
  winking, one eyebrow raised) until the unveiling.
- **The unveiling** settles the places and freezes the faces: whoever leads those nations later, the mountain stays as it was.
  A name is shown only while its nation exists.
- While it stands, every nation of the region has room for 2 more mandate (3 or 1, by the second vote).

## The wall at the foot

Every nation that gives anything has a stone in the wall under the picture, in the order in which they came, wider the more it
gave (`mofWall`). Cut into it is the emblem on its flag, else the uppermost of its flag's layers, else its arms' charge, else
its first letters (`mofMark`). A nation's own stone is inlaid with gold; one that has given nothing sees *Your stone?* in chalk.
Pointing at a stone names its nation, and pressing it opens that nation. The stones as they were at the opening are kept with
the five faces, without names, so a stone stays when its nation goes. The wall they are set in is of blank stones, drawn as
the list's background (`.mof-wall`), so a short course is never left open.

## Blast days

Phases 10 to 14 are blasted. When such a phase has everything it needs the powder is laid (`rx`), and five nations must
have their hand on the plunger within one day of each other (`mofLive`). For every full day that nothing happens one hand
fewer is enough, down to two, so a quiet region is never stuck. The page of whoever presses last shakes at once; everybody
else sees the blast once, the next time they open the page within three days.

## Gold seams

Three phases strike gold, one in each of phases 6 to 9, 15 to 19 and 22 to 28, drawn from the region's id (`mofSeams`), so
they differ from region to region and need no record. Each nation that gave 5% of such a phase gets a share of ten gold bars
by what it gave, at least one (`mofBars`). The page shows a seam only after it was struck.

## The two votes

| Edict | On the desk after | Settled after | For phases |
| --- | --- | --- | --- |
| Powder or Chisel? (`mof-powder`) | phase 5 | phase 10 | 11 to 20 |
| The Goat Ate the Drawings (`mof-height`) | phase 15 | phase 20 | 21 to 30 |

| Answer | What it does |
| --- | --- |
| Hammer and chisel | 40% more iron; each phase pays 3 land credits; no more blasts |
| Powder, as drawn | nothing changes |
| Twice the powder | 20% less of everything; seven hands on the plunger |
| Bigger, hats and all | 30% more of everything; room for 3 more mandate |
| As they were drawn | nothing changes; room for 2 |
| Stop at the chins | 25% less of everything; room for 1 |

The answer most nations give is followed. Between answers with the same number, the one that reached it first; with no votes
at all, as drawn. Each motion on the edict says what it does to the project and how many nations chose it so far
(`mof-opt`), and the wonder page keeps the count. An answer given after the vote is settled counts as any edict's does, for
the nation alone. Some phases have another name and text by what was decided (`MOF_ALT`, `mofPh`): nothing called a blast
is done by hand.

These two land on a full desk too (`mv`, the desk hook in `1130-economic-sanctions.js`): behind ten other edicts a vote would
come after it had closed. The other four (after phases 10, 20, 25 and 30) are ordinary ones and wait for room.

## The prizes

| Place | Land credits | Letter paper | |
| --- | --- | --- | --- |
| 1 | 50 | Summit Gold (`lp-mof-1`) | Legendary |
| 2 | 40 | Amethyst Seam | Epic |
| 3 | 30 | Blue Slate | Rare |
| 4 | 20 | Mossy Ledge | Uncommon |
| 5 | 10 | Mason's Brown Paper | Common |

The first ten also get the flag design **Cliff Face** (`fp-cliff`) and the Par Pari card back **Carved in Stone**
(`pb-mountain`). The server gives the back to a nation whose record holds a place (`ppDeedBacks`, docs/par-pari.md). Three
gold achievements: Mountain Mover (4,000 given), Carved in Stone (one of the five) and The Eighth Wonder (gave to all eight).

## The record

`n.mof`, for the region it stands in (`r`); a nation that moves keeps what it earned in `n.mofx` (land credits `l`, phases
`c`, place `k`) and starts again there. Both are top-level fields, so older pages keep them and `SAVE_BV` stays
(docs/old-pages.md).

| Field | |
| --- | --- |
| `p` | what it gave: phase → resource → amount |
| `ph`, `fx` | phases seen finished, and when this nation finished one |
| `rx` | when the powder of the phase at work was laid, by who brought the last of it |
| `b` | phase → when it last pressed the plunger |
| `v`, `q` | its votes, and what it saw the region decide (kept, so a late vote changes nothing) |
| `x` | the expression it asked for |
| `h`, `e` | its last gifts, and places it took among the five (race news) |
| `k`, `kn` | its place at the end, 1 to 10, or that it had none |
| `cv` | the five as they were carved (`f`) and the stones of the wall (`m`: id, size, emblem), kept by those five and by whoever finished it |

Everything else is worked out from the records of the region (`mofTally`), as with the other wonders: there is no document of
the mountain's own, and nothing for the server to run.

## The pictures

`mofScene` draws the mountain as one SVG that grows with the work. The rock is light on a height map: SVG filters read how
dark each line of a portrait is as how deep it was cut. A leader comes from `ptBust`, the portrait's own drawing, with the
lines of brow, eye and mouth exchanged for those of the expression (`MOF_LINE` finds them: a test fails when the portrait
draws them differently). Painting takes a quarter to half a second, so it is done once on a canvas and kept until something
on it changes (`mofKey`); until then, and where it is small, a flat drawing stands there (`mofFlat`). In dark mode it is
evening, with the lamps lit. The Dispatch has a print of its own in black and white (`mofPrint`).

What moves (smoke, stone chips, the fuse, birds, fireworks for three days) lies over the picture and is not there with
reduced motion. The blast's sound is under the switch of the stamp's in Settings.
