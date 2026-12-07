# Canals

The owner asked on 6 December 2026:

> allow nations from 30m people to dig cannels, max 15 hexes, add 55m a 2nd cannel, and at 100m a 3rd cannel, if a
> cannel stops at a border the other nation gets an edict and can also continue the cannel if he meets all the
> requirements

- **Game**:
  - The digging rules sit with the other routes in `game/edictum.html`: `MP_TYPES.canal`, `MP_CNL`, `cnlCap`,
    `cnlRoomWhy`, `cnlOriginWhy`, `cnlOrigins`, `cnlJoins` and `cnlPath`, just before `MP_SEA_CACHE`. There are small
    changes to `mpRouteShape`, `mpRouteStatus`, `mpRoutePreview`, `mpTransportHTML`, the Map click, the map layer and
    the map key.
  - The block "canals: watering the land, and the edict when one stops at a border (7 December 2026)" sits just
    before Gerald's story. It holds the watering, the Aqueduct, the edict, the notice, the Transport panel, the
    drawing and the help text.
  - The edict is pushed after every other edict, so no edict's number moves.
- **Server**: none. A canal is a route in `n.infra`, like a road. Every player works it out from the region's records.
  The only new field on a record is `n.cnl`, the nation's answers. It sits inside the stored nation JSON, so the rules
  are unchanged.
- **Tests**:
  - `test/canals.test.mjs` (in `test:fx`) runs on a small map with two nations: digging, the border, the edict and
    its answers.
  - `test/canals-page.mjs` (`npm run test:canals`, browser suite `canals`) runs on the page itself, desktop light and
    phone dark.

## Who may dig, and how many

| People | Canals a nation may keep |
|---|---|
| under 30 million | none |
| 30 million | 1 |
| 55 million | 2 |
| 100 million | 3 |

The count is checked when a canal is planned. A nation that shrinks keeps the canals it has but cannot dig another
until it is back over the line. Removing a canal under Transport frees its place.

## Where a canal runs

- **Length.** At most 15 hexes from end to end, the hexes at both ends included. It runs only through the nation's
  own land (`mpLandPath`).
- **Start.** A canal starts from water: a land hex beside the sea or a lake, or a hex on a river. It may also start
  from an end of one of the nation's own canals, so canals can be joined into a longer waterway, or from the
  nation's own hex beside a neighbour's canal that it agreed to dig on (below).
- **End.** Any hex of the nation's own land within reach. A canal need not end at a city.
- **Cost.** Each hex costs 40 food, 15 goods, 12 timber and 6 iron, and takes 2 hours to dig. A canal of 7 hexes costs
  6 steps: 240 food, 90 goods, 72 timber and 36 iron, over 12 hours.

## What a canal gives

- **City bonus.** A city on the canal gains +8% on its land, between a road (+4%) and a railway (+10%).
- **Watering.** Food from the land along a finished canal is raised by 25%. This counts each hex the canal runs
  through and each of the nation's hexes beside it, once each, where one of its cities works that hex. The building
  sheet shows the line "canals water X more food a day".
- **Aqueduct.** A finished canal of the nation's own counts as a river or a lake for the Aqueduct (within its 3
  hexes). The Aqueduct's description now says so.
- **Map.** A finished canal is drawn as a blue channel between banks, in the river colours. One still being dug is
  dashed, like any route. The map key gained "Blue lines between banks: canals".

## When a canal stops at a border

The trigger is a finished, whole canal of another player's nation whose far end (`r.b`, where it stops) touches this
nation's land.

- **The edict.** That nation gets the edict "A Canal at the Border", once for each canal end. It comes like any edict,
  when the desk has room, and never jumps the queue.
- **When it does not come.**
  - A computer nation's canal brings no edict.
  - No edict comes if this nation already has a canal ending beside that end.
  - The start of a canal (`r.a`) never counts. The start is where the water is, the far end is where it stops.
- **What digging on needs.** The edict shows it, met or not: 30 million people and a canal free.

The three answers:

| Answer | Effect |
|---|---|
| I: “Dig on from our side” (the Works Minister) | Goodwill +6 with the neighbour, economic freedom, +2 transport. The nation may start a canal from its own hexes beside the end of theirs, for as long as their canal is there. The result page has a **Plan the canal** button that opens Transport with Canal and that origin chosen. |
| II: “Build a quay at the border and leave it there” (trade envoy Odile Varenne-Marsh) | Goodwill +3, prosperity, income tax |
| III: “A canal at the border is a moat with good manners” (the Defence Minister) | Goodwill −5, safety, militarism |

- **Veto.** A veto leaves the canal where it stops, and the nation is never asked about that canal end again.
- **The right to dig on.** It is kept, not spent. It needs the same rules as any canal: the people, a canal free and
  15 hexes. The new canal may stop at another border in turn and bring that nation the same edict.
- **The notice.** When a neighbour digs on, the nation whose canal it was gets a Ministry of Works notice: “X is
  digging on from your canal at …”.

Transport, with Canal chosen, sets all of this out:

- what the nation may dig, and when the next canal opens
- its canals, and where each one stops
- where it may dig on from a neighbour's canal

## Choices made without the owner

These numbers and rules were set here and can be changed in one place (`MP_TYPES.canal`, `MP_CNL`, `CNL_ISSUES`):

1. The cost per hex (40 food, 15 goods, 12 timber, 6 iron) and the 2 hours per hex.
2. The city bonus of +8%.
3. Watering at +25% food on worked hexes along the canal.
4. The Aqueduct taking its water from a canal.
5. The edict waits for room on the desk.
6. Only the far end counts as stopping at a border.
7. A veto means the nation is never asked about that canal again.
8. The right to dig on lasts as long as the neighbour's canal does.
9. The edict's three answers and their effects.

## Records

`n.cnl` is `{s, ok}`:

- `s`: up to 40 canal ends answered or vetoed, each `'region|nation|canal|hex'`.
- `ok`: up to 12 `{nb, id, e, reg}`, the neighbours' canal ends this nation may dig on from.

A normalise hook keeps both lists valid. The desk entry of the edict carries `cnl: {id, e, reg}` beside `nb` and
`nbn`.
