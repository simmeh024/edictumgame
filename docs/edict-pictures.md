# The picture of every edict

Every edict on the Edicts page has a drawing: large on the edict to decide first, on the open edict and on the next one
under a decision, small at the right of a row. The drawings are lines without paper (black on white for the light theme,
white on black for the dark one). The page turns them to grey and washes them in the edict's colour (`--k`,
[edict-page.md](edict-page.md)), so they belong to the edict whichever set they come from.

## Where the drawings come from

| Name in the table | Files | What they were made for |
| --- | --- | --- |
| `b/<name>` | `src/bld/<name>-dark.webp`, `-light.webp` | the Build tab's cards |
| `r/<id>` | `src/rsart/<id>-dark.webp`, `-light.webp` | the Research tree's cards |
| `e/<key>` | `src/edart/<key>-dark.webp`, `-light.webp` | the edicts themselves |

`tools/edict-pics/edicts.txt` is the table: one line an edict, `id|topic|first second third|fit|wanted`. The three drawings
are the ones that fit it best, `fit` says how well the first does (3 is exact, 0 is any drawing), and `wanted` names the
drawing of its own it waits for, if it waits. `tools/edict-pics/drawings.txt` lists those: 295 on 25 December 2026, with what
each shows and how many edicts wait for it. The first 62 came on 26 December: every edict but one that had nothing suitable
(`fit` 0) now has a drawing of its own, 909 edicts in all, and 1,307 still wait. A line stays on the list once its drawing is there.

`node tools/edict-pics.mjs` makes `game/lazy/edpics.js` from the table and from what is in `src/edart`. The Edicts page
fetches that file (43 KB) when it is first shown; until then it has no pictures. `test/edict-pictures.test.mjs` fails while
the file is not current, or when the table names a drawing that is not there.

## Adding drawings

Put the pictures in a folder, named `edict-<key>-dark.png` and `edict-<key>-light.png` (1536 by 512, the subject on the
right, the left empty), and run:

    python tools/edict-pics/add-art.py <folder>

It takes the paper out, evens their strength, writes them to `src/edart` and makes the table's file again. Every edict that
waited for one of them has it as its first choice from then on. Nothing else needs a change, and drawings may come in any
number at a time. A drawing counts once both its files are there.

A new edict needs no line in the table: it gets a drawing of its topic, always the same one. Give it a line when one of the
drawings suits it better, or name the drawing it should have in `wanted` and add that to `drawings.txt`.

## Never the same picture twice

`edDesk` (js/2026-12-31-edict-page.js) gives the desk's edicts their drawings in the desk's order, each its first choice that
no other edict on the desk has, else its second, its third, and then one of its topic. The choice is kept on the device
(`edictum.edpics`) with the last twelve drawings that left the desk, so an edict keeps its picture while it waits and a
picture does not come back at once.

## Without pictures

A player can turn them off: *Show pictures on edicts*, in Settings › Display › Your layout, free for everyone and kept on the
device (`edictum.edpicoff`). `edPicOff` is the one place that decides; a device that saves data
(`navigator.connection.saveData`) has none either. Then no drawing and no table is fetched, and the mark `data-nopics` on the
page closes the room the pictures had (the last rules of `css/2026-12-31-edict-page.css`). The high-contrast settings hide
the pictures too.
