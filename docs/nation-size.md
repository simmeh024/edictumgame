# How large a nation may be

A nation is three documents: the shared half (`nations/<uid>`, packed), the private half (`nationx/<uid>`) and the own
half (`nationp/<uid>`). A half that does not fit cannot be saved, and the player plays on in one browser only.

## The limits

| | Limit | Where |
| --- | --- | --- |
| Shared half, packed | 750,000 bytes | `NATION_PACKED` (functions/nationtext.js), `validNation` (firestore.rules) |
| Shared half, before packing | 3,000,000 characters | `NATION_CHARS` (functions/nationtext.js), `MAX_JSON` (src/shim.js) |
| Each private half | 750,000 characters | `HALF_CHARS` (functions/nationtext.js), `MAX_HALF` (src/shim.js), `validPrivate` (firestore.rules) |

The packed size is the one that counts, because that is what the database stores (1 MiB a document). Until 25 December 2026
the shared half was held to 700,000 characters before packing, which said little about its real size: Tela tyhate was two
days from it with 200 KB packed.

## Why it stays within them

Everything in the shared half has a most, or is held by the map: 7,000 claims, 170 captured cities, 640 routes, 400 land
transfers. Captured hexes have no most of their own. Each carried up to three signatures of 86 characters that do not
pack, some 180 bytes a hex, and a nation at war takes about 30 hexes a day.

Since 1 January 2027 the server checks a capture's signatures once, when it is first saved, and keeps `ok: 1` in their
place (`functions/conq-keep.js`): some 15 bytes a hex. A nation with everything else at its most has room for 25,000
captured hexes, two fifths of all the land in the largest region (`test/nation-size.test.mjs`).

- Only the server writes `ok`. One it did not give is taken off at every save, so a page may trust it.
- A capture whose signature does not hold keeps it. Pages leave it out and staff see it, as before.
- The proof of an older capture is the saved record. A nation put back from a copy must be put back by the server or an
  admin script, which write the record as it is. A page that sends an entry with `ok` that the record does not have
  loses the mark, and the hex no longer counts.
- Captures from before 19 November 2026 (`CQ_FROM`) keep their signatures: they were signed over other hex numbers.

## When something changes

- **The map's numbers (`MAP_VER`).** Pages renumber the hexes of their nation; the server looks for them under the old
  numbers and would not find them. Renumber the saved entries in `conqSettle` too. `test/conq-keep.test.mjs` fails until
  somebody looks at this.
- **Going back to a build from before 25 December 2026.** Do not, once signatures have been taken off (1 January 2027):
  its pages do not know `ok` and show captured land as its former owner's.
- **A new list in the record.** Give it a most, and add it to `largest` in `test/nation-size.test.mjs`.

## The warning

The server logs an error when a half passes 50%, 70% and 85% of its limit, once each (`sizeTell`, functions/civic.js).
Cloud Monitoring mails and texts the owner about errors in the log.
