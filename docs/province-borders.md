# Provinces: suggested borders

A player asked on 11 December 2026:

> when you enable provinces, it automatically draws borders for you. It would be great to have a button that does a
> new suggestion, so that after you've grown it can make a new suggestion of provinces and their borders (so I might
> go from 2 to 3 now, with the suggestion, and it would draw the borders)

The owner picked ideas 11 to 18 and 21 of the list made from it (the titles half, ideas 1 to 10, is a separate PR).
Not built: 19 (several plans side by side with a score), 20 (undo), 22 (a better first draw when provinces are
switched on), 23 and 24.

- **Game**: one block in `game/edictum.html`, "provinces: suggested borders (11 December 2026)", just before the
  flag designer's round 12. Small changes to the Provinces page (`prvView`: the button, the panel, the map layers,
  the help paragraph), `PRV` (`ui.sg`, `sgMemo`), `NTF_GROUPS`, `ST_LOG`/`ST_LAST` and the CSS after `.prv-msg`.
- **Server**: none. A plan is saved as any border edit is, through `prvEdit`. The one new field is `n.prm`, kept in
  the private half of the record (`src/shim.js`, `NX_KEYS.prm`).
- **Tests**:
  - `test/province-borders.test.mjs` (in `test:fx`) runs the planner on a small made-up map with a ridge, a
    river, five cities and an island.
  - `test/province-borders.mjs` (`npm run test:province-borders`, browser suite `province-borders`) runs
    the panel, Use these, Redraw everything and the bell in the game's local mode (no emulators).

## What the player sees

On the Provinces page, beside Edit borders, a **Suggest borders** button opens a panel above the map:

| Control | What it does |
|---|---|
| How many | − and + from 1 to as many as the land has room for (one for every 6 hexes, at most 88). Starts at one more than now. |
| Way | **Add to my map** (the default) or **Redraw everything**. |
| Balance by | **Land**, **People** or **Cities**. |
| Use these | Saves the plan. |
| Try another | Draws again with other seats (a new seed each press). |
| Cancel | Closes the panel. Nothing changes. |

While the panel is open the map shows the plan: dashed borders, the plan's names, a dot on each seat (filled for
new ones). The panel says what happens to each division you have, lists each division of the plan with its hexes and
its share of land or people, and says how many land credits come with it. Edit borders closes the panel.

### Add to my map

Keeps every seat, old seat, name and hand-moved hex. Only new seats are placed:

- each new one goes into the largest division (by land; by people not counting its largest city, which cannot be
  split) and takes the part of it nearer to the new seat, evened out to about half;
- by cities, the new seat goes on the largest city that is not a seat yet;
- no other border moves.

Asking for fewer than now merges the smallest division (never the capital's) into its smallest neighbour that it
can join, as Merge does: its old seats are kept and its governor steps down.

### Redraw everything

Places every seat again: the capital first, then each island of 6 hexes or more (largest first), then the largest
city of whichever division is largest, then open land. By land or by people the borders are evened out.

Each division you have goes to the new one it overlaps most and keeps its id, name, governor, council, flag,
autonomy and dates. The capital's division always stays with the capital. New ones get a name the way a new
division does by hand (`prvNameIdea`). One left without a match ends, and its governor steps down. Hexes moved by
hand and old seats are cleared, and the panel says how many.

### Borders follow the land

A step into hills costs 1.6, into mountains 3.2, over a river 3 more, along a stream 0.6 more, across a strait
4 + half its length. Borders bend along ranges, rivers and coasts. The record keeps only seats, so a plan's borders are
saved as hand-moved hexes wherever they differ from the nearest seat.

### The bell

When the land grows enough for one more division, the bell says "Westmark has room for a third duchy. Suggest
borders?" It opens the Provinces page with the panel ready. It comes once for each new step, for 14 days, and only
while there is still room. Nothing for computer nations or with provinces off. It can be muted in Settings under
"Room for another province, state or county".

## Kept until the nation's own land changes (29 December 2026)

Any change of land in the region makes a new land map (`territory()`), in a full region every few minutes. Every nation's
divisions were then worked out again: the borders, the neighbours, and above all the sea links. With 100 nations on the
largest map that stopped the World map for about 0.3 s on a laptop and seconds on a phone, though one nation had changed.

- `prvState` takes a nation's divisions over from the state before (`prvKeep`) when everything `prvBuild` and `seaLinks`
  read is the same: the region, the reclaimed land (`RECL.sig`), the capital, the record's borders (`prvSigOf`), the
  finished shipping links and tunnels (`seaShips`), and every hex. They are copies, numbered for the new state.
- **When `prvBuild`, `prvSplit` or `seaLinks` starts reading something new** (another nation's land, a law, a building),
  add it to `by` in `prvState`, or the map keeps old borders.
- The map's key asks only whether any nation has divisions (`prvAnyOn`), and the World map's two layers look at the zoom
  before they ask for them. Zoomed out, no provinces are worked out at all.
- One tap on the World map is one pass (`passRun` round `mapClick`, part 1080): land, claims and cities are worked out
  once for the whole tap. The founding map is left out, as a tap there moves the draft's capital.

Longest stop of the page after a neighbour's new land, before and after side by side, with 100 nations that all have
provinces on 184,465 hexes: 0.61 to 0.68 s and 0.26 to 0.31 s on a laptop, 2.6 to 3.5 s and 1.4 to 2.0 s at a phone's
speed. A tap on another nation's land is handled 40% sooner (242 to 306 ms and 148 to 179 ms at a phone's speed); other
taps take as long as before.

`test/province-keep.test.mjs` (quick) makes 480 changes to a small region and compares what is kept with what is worked
out from nothing.

## Choices made without the owner

- **The record**: `n.prm = {s, t}`: the most divisions the land has had room for, and when that last grew. Private half
  of the record, not the history log, so it neither shows to others nor falls out when the log is trimmed. The first
  step a record meets (switching provinces on, or this build's first save) is kept without a word, so nobody gets a
  notice for land they already had.
- **The hand-moved budget**: a plan may bring a record to at most 400 hand-moved hexes (`PRV_SG_X`), or, in Add to my map,
  add at most 400 to those there are (since 27 December 2026, when foundings began to keep borders this way). One that would need
  more is drawn plainer: first without the evening out, then by nearest seat alone. In Add to my map the old hand-moved
  hexes are kept as they were. The record itself keeps up to 1,000 (`PRV_MAXX`, since 25 December 2026; 400 before), so
  after any plan there is room for 600 more by hand.
- **At the limit** (VIT-QYVKI, 25 December 2026): `prvEdit` refuses an edit that would leave more than `PRV_MAXX`
  hand-moved hexes, whatever tool makes it, and says what frees some. Before, only Move islands looked at the limit: a
  single hex was accepted and saved, and the next load cut the record to its first 400 by hex number, so a nation at the
  limit saw its southernmost moves go back each time (`test/province-moved-hexes.test.mjs`).
- **Moving a seat moves no border** (VIT-2PIWS, 26 December 2026): the place the seat left stays as an old seat, as a
  merged division's seat does, under the division's own id in `q.m`, and `q.sm` says that the borders are drawn from
  `q.m` alone. Before, every border was drawn again from the seat's new place, so land changed hands, and the move was
  refused when any division would have been cut by it. The hex the seat left can be moved by hand (an old seat from a
  merger cannot), and either can be founded on. `test/province-seat-move.test.mjs`.
- **A new division divides only the one it is founded in** (VIT-2PIWS, reopened 26 December 2026).
  Before, the new seat drew every border again: it took land from every neighbour, and was refused when
  any division would have been cut, 73% of the time on made-up nations with hand-moved borders. Now `prvHalf` shares the
  host between the two seats, both parts grown from their seat, and `prvDraw` keeps every other border where it is, with
  hand-moved hexes (`P.x`) where the nearest seat would put it elsewhere, as Suggest borders does. No new field. An old
  seat of the host that falls to the new division is forgotten. Refused only when a part would hold one hex, when the
  host needs an island whole, or at the limits above. Measured: 60 foundings use 200 to 330 of the 1,000 hexes on a nation of
  600 to 1,200 hexes, and about 650 on one of 2,400. A colony's Overseas Territory is founded as before.
- **Removing old seats shows its plan first and is never refused for a cut** (the same ticket: keep the
  borders, or say clearly how each would change). The borders are drawn from the seat again, as before; the Land tab asks
  first (`prvpOldAsk`), naming each division that gains or loses land, from whom, and its hexes before and after. A piece
  that would be cut off joins the neighbour it touches most (`prvMend`), where it was refused 74% of the time. If that would
  leave a division too small, no border moves at all (`prvDropPlan`). Undo takes it back.
- **A count that does not fit** (too many for the land in one piece) is tried with one and two fewer; the panel says
  how many fit. If none fit it says to try fewer.
- **Every plan passes the same checks as an edit by hand** (`prvCheck`: at least 2 hexes in one piece, no more
  pieces than before), so a plan can never be saved that a hand edit could not.
- **Land credits** follow the most divisions ever held (`prvPeak`), so redrawing to fewer and back cannot farm them.
- **Dormant divisions** (held by no land) are left as they are.
- **Islands**: 6 hexes or more get a division of their own in Redraw everything; smaller ones go to the nearest.
- **Balance numbers**: up to 24 rounds of evening out, stopping when every division is within about 4% on average.
  A region down to its last 3 hexes is never squeezed further.
- **By people**: country people by each hex's share, city people on the city's hex. A big capital city cannot be
  split, so the capital's division may be small in land.
- **The notice**: sender "Home Office", key `provroom`, deep link `prvplan`. History line: "Drew suggested borders:
  3 provinces".
- **Ordinals** in the notice: "a second" up to "a twelfth", then "a 13th"; "an eighth", "an eleventh", "an 18th".
- **No French** yet: the Provinces page has no French strings, so neither has the panel.
