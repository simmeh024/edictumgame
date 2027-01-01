# The region's base map

Operation Citadel Ares, part 1b (#1200). Code: `functions/ca-base-map.js`.

One document a region holds what every page of it shows of every nation's forces: where the bases are, each nation's
Military Power title and its reputation marks. A page reads that one document. A founding reads that one document to keep
the gap between bases.

Before, each nation's bases were in its public summary alone (`caPublic/{uid}`, [ca-forces.md](ca-forces.md)). Every page of
a region followed every summary of it, and every founding read and locked them all. In the Forbidden Reach that is a handful
of documents; in a real region it is up to about 250 for its players and 4 to 8 for its computer nations.

## The document

`caBaseMap/{region}`, in the database of whoever calls (the Forbidden Reach's in its own):

| Field | What it is |
|---|---|
| `n` | `{uid: {bases: [{id, hex, lv, nm?, air?, sea?}], title?, sf?, bl?, wn?, ag?, mb?, lv?}}`: each nation's public summary as it stands, without its `v`, `t` and `reg` |
| `ck` | when the document was last held against the summaries. Without it, it is not whole yet (below) |
| `v`, `t`, `reg` | the version, when it last changed, the region |

- **Anyone reads it, the server alone writes it** (`firestore.rules`, and the Reach's own rules made from them).
- It shows nothing that the summaries do not: they are public too.
- **By nation, not one list of bases.** A nation's copy is replaced without reading the document first, and two nations that
  change at the same moment never write over each other.
- **Titles and reputation are in it too**, because the page shows them for every nation: with the bases alone it would still
  have to read every summary.
- **So is the mark of the military buildings that moved to a base** (`mb`, [ca-bld-move.md](ca-bld-move.md), #808): every page
  reads it here, for every nation whose cities it draws.
- It is not indexed (`firestore.indexes.json`): every nation's field would be an index entry of its own.
- `caPublic/{uid}` stays, for whoever needs one nation: the battle forecast, the power check, the next writer of it.

## Who writes it

Whatever writes a summary. The writers in `functions/ca-forces.js` write the summary and its copy together, in the same
transaction or batch, so a feature that founds, raises, moves or removes a base has nothing to remember:

| Writer | When |
|---|---|
| `publicSet`, `publicWrite` | a base founded, rebuilt, raised, moved, fallen or left behind; a title that changed (an army stood down too, #809); a new nation's protection; a computer nation's turn; Muster Day; the military buildings that move to the first base, on the go-live and with a first founding (#808) |
| `publicBlame`, `publicWon`, `publicAggress` | a casus belli that ended without a battle; one that was met without a shot; a war without one |
| `forcesForget` | a nation that is dissolved or founded again, a computer nation that fell, a reset of the Reach: it leaves the document |

- A nation whose summary moves to another region leaves the old region's document in the same transaction (`publicKeep` tells
  the writer where it was).
- A copy costs no read and one write.

**Nobody else reads the summaries of a whole region** (`test/ca-base-map.test.mjs` checks the server's files and the page's). Muster
Day's report, which the go-live step `buildings` shows too, takes the bases standing from the document (`mapLook`), and from
the summaries only where it is not whole.

## The gap between bases

A founding, a rebuilt ruin, the free move of Muster Day's base, a computer nation's new base and the siege scenario read the
document in their transaction (`mapRead`) and write it with the summary. **That read is also the region's founding lock.** Two
foundings side by side both read and write the same document, so Firestore makes one follow the other, and the second sees
the first. The lock of its own that there was, `caBaseReg/{region}`, is gone.

## The first time, and when it differs

- **Not whole yet.** A region that had bases before this document has none, and a write since then puts only its own nation in
  it. Such a document has no `ck`. A founding that finds it so reads the summaries once, as it did before, and writes the
  whole document with its own (`mapSeal`).
- **The tick does the same without a founding** (`mapTick`). In the Forbidden Reach it looks every 75 seconds, so the
  Reach's document is there within two minutes of a release. In the real regions it looks on the tick of each full hour.
- **In the real regions nobody waits for it.** There are no bases before the go-live, Muster Day is the first to write one, and it
  makes each region's document whole with its first nation.
- **Once a day** the tick holds each document against its region's summaries in one transaction (`mapCheck`) and writes it again
  when they differ. The summaries are right: they are written from the bases' own documents. The function logs warn which
  nations were wrong, so that the cause can be found. At most 8 regions a tick (`MAP_TICK_MAX`), the longest ago first.

**Through the go-live and back** (#778): the steps `muster`, `buildings` and `npcs` each write a nation's summary and its copy in one
transaction, one nation after another in a region, so the document is right after every step and after one that failed half-way.
Turning ca1 back changes nothing in it: no page follows it any more, no writer is let in, and a nation dissolved meanwhile leaves
it. Live again, the steps go on from it. In the Forbidden Reach, where nations may have moved their buildings before this document
exists, their pages see those marks once the tick has built it.

## Its size

A document may hold 1,048,576 bytes. With the longest names and every mark set:

| Region | Bases a nation | Bytes |
|---|---|---:|
| 250 nations | 7, the most today: four by size, one each for a General Staff and High Command, and Muster Day's | 155,800 |
| 300 nations (Terra) | 7 | 186,900 |
| 300 nations | 12, the most a summary shows (`MAX_BASES`) | 297,900 |
| 250 nations | 3, with a short name, a title and the buildings' mark | 61,800 |

- At 12 bases a nation, more than 1,000 nations would fit.
- **When to split it:** the daily check logs an error for a region over 600,000 bytes (`MAP_WARN`): about 26 bases for each of 300
  nations. Then give each part of the map a document of its own, and let a founding read the parts its gap reaches into.
- **Every change sends the whole document** to each page that is open in the region. The summary of one nation was smaller. For a few
  changes an hour that is little; should it ever grow to many, splitting it helps there too.
- **And every change of the region writes the same document.** Firestore takes about one write a second to a document for long,
  and more for a short while: thousands an hour. Foundings already followed each other through the lock.

## Reads and writes

| What | Before | Now |
|---|---|---|
| A page opened in a region | the nation's own bases, and one read for each nation with a summary (up to about 250) | the nation's own bases, and **1** |
| A founding | one for each nation with a summary, and the lock | **1**, and the nation's own summary |
| A change somewhere in the region, for each open page | 1 | 1 |
| A summary written | 1 write | 2 writes |
| The check | | one a region and hour (real regions); once a day one for each nation with a summary |

## Dark

Nothing of it exists in a real region while `ca1` is off. Every writer of a summary refuses there (`forcesGate`), a founding is
refused before it reads anything, the tick stops before it (`caResolveTick`), and the page follows it only where
`caHere('ca1')`. Dissolving a nation reads its own summary, finds none, and leaves the document alone.

## Tests

- `test/ca-base-map.test.mjs` (in `test:fx`): each writer's copy beside its summary, in any order in one run; a nation gone or moved; a
  founding's reads in a region of 250 nations and of 1; the gap from the document alone; the first founding without a whole
  document; the daily check; the tick in the Reach and in the real regions; dark; the size; the rules, the index, and that no other
  file writes a summary, or reads those of a whole region; with the military buildings' move (#808), a first founding after the muster,
  and the document after each step of the go-live, the turn-back and live again.
- `test/ca-base-map-store.test.mjs` (in `test:admin`), on the emulators: a founding's reads counted on the real client; foundings side by
  side; the move; the first founding; a nation forgotten; the check; a real region with the switch off and on; the go-live's own steps
  in order with the turn-back (#808).
- `test/ca-forces-rules.test.mjs` (`npm run test:rules`): who reads and writes it.
- `test/ca-bases.test.mjs`: the page's reads, one document for 250 nations; dark, none.
- `test/ca-base-e2e.mjs` (`npm run test:ca-base`), in a browser: a base founded is in the document beside a foreign one, and the page
  follows it.
