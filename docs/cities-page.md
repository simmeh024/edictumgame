# The Cities page (redesigned 30 November 2026)

The owner found the Cities page long, and a chore with nineteen cities. Measured before the redesign, with four cities
in local mode: the page was 3,460 px tall on a desktop and the open city started 1,500 px down; the Build tab made it
10,300 px. The same "what the builders do" showed four times. All 26 ideas from the review were picked, with a clickable
mockup first, plus slower city matters.

The code is in `game/edictum.html`, section "the Cities page, redesigned". `citiesView`, `cxPage` and `cityCard` were
rewritten in place; the rest is new.

## Three views (`S.cxv`)

- **All cities** (`all`): one "Needs you" line (matters, idle builders, empty blocks, no mayor, a full queue, a city to
  found), a slim stockpile, the construction queue folded to one line (`cxQLine`, opening `bqPanel`), the matters inbox
  with "Let the councils decide all", the totals (`cxTotHTML`) and the cities as cards (`cxCardHTML`: the game's own
  scene, blocks, three crews, a badge for what needs you). The cards sort and filter; Table shows the old sortable table
  (`cxOverview`). A nation with one city has nothing to choose between, so it opens on its city (with the totals and
  the inbox under it).
- **One city** (`city`): the list of cities beside it (`cxItem`, scrolling on its own, keeping its place, bringing the
  open city into view); the city's scene full size (`cxSkyHTML`); a sticky name bar with a switcher (‹ select ›), four
  tabs (Buildings, People, Defence, More) and Build…; a strip at a glance (`cxGlance`); the buildings as tiles
  (`cxTile`) or as the old rows (List). A tile shows its upgrade colours, what it makes here and its one action (start
  the next upgrade, or queue it while the crew is busy). The tile opens the building's panel (`cxBpHTML`, a drawer with
  the old row: upgrades, Details, ⋯). Build… and the empty "+ Build" tiles open the plans (`cxPickHTML`: Best here,
  then the catalogue, sorted by kind, gain, time or cost). More holds the map, seat, rename, abandon, production area,
  crest and statues. Abandon says first whether another city may be founded afterwards (`c3AgainNote`, from the limit
  with the land the nation would keep), and the limit names the captured cities it leaves out (`cityCqNote`).
- **Upgrades** (`up`): the gold ↑ block on the right of the search opens it (key U). Every building of every city that
  can take its next upgrade or a retool (`cxUpRows`), with filters and sorting (`cxUpShown`). The chips on top show each
  row's state (`cxUpState`) with a count: available now (nothing grey), can start now, can be queued, not available. The
  other filters: city, building or a group of them, tier, work time, kind, colours, affordable; on a phone they fold behind
  More filters. All but the city and the building are kept in this browser (`uf` in `edictum.cx`). Rows start an
  upgrade (`cx-up`), queue one (`bq-up-add`), queue up to gold, or open a retool's lines (`tierBits`). "Choose all
  shown" (`cx-up-all`) ticks every row shown that can be ordered, and unticks them once all are. "Upgrade or queue the
  chosen" and "Fill the queue: the cheapest in each city" order all of theirs with one save and one message
  (`cxUpBulk`). `cxUpTry` works out which can go ahead together: free crews first, then the queue, and one that cannot
  is passed over for the next. The page tries the chosen the same way, for the price and the line on how many can go.

The search over every building (`cxFindHTML`) sits in the head and opens under the field (key F). Only what is open is
drawn: the search results, a drawer, the queue panel and the active tab.

## Where a hex ranks (the map panel, `0070-cities.js`)

A hex of your land has two places, for two questions:

- **Ranks** (`siteSpots`): among the hexes where a city could stand, by what is left there for a new city (`siteRing` leaves out
  what a nearer city works). Only such a hex has it. The three suggested sites come from here.
- **Its land ranks** (`landRanks`, 2 January 2027): among every land hex you hold, by all your land within `CITY_DISTRICT`
  hexes, whoever works it. Every land hex has it: a city's, one too close to a city, one with a base or a discovery
  (`landRows`). Lakes have none. `bestLandBox` lists the three best, spread out, in the panel of your own territory.

Both weigh land with `landWorth`. They are worked out once a `cityState` (`siteNear`'s memo). On another nation's land, and on a
discovery, the hex's own facts (`inspectFacts`) stand open under Tile details; what the player folds is kept for the visit.

## Landings, memory, keys

- A landing from elsewhere (links, the search, the bell) on a building, plan, roads, walls, matter or the found form
  opens the city's view (`cxvLand`, called from `uxPrepare`). A jump into a drawer scrolls the drawer (`uxJump`). A
  visit that is not a landing opens with no drawer.
- The view, city, tab, tiles or list, cards or table, card order and filter, and whether the queue is open are kept in
  this browser (`localStorage['edictum.cx']`).
- Keys on the page: F find, U upgrades, [ and ] the city before and after, B build, 1 to 4 the tabs, Esc closes a
  drawer. They are listed under ? as well.
- On a phone (≤ 760 px) the list gives way to the switcher (≤ 860 px), drawers are sheets from the bottom, tiles sit two
  to a row and cards one.

## Matters at a pace

Each city's gap between matters (one to three days) is multiplied by `k = cities / 5` once a nation holds more than
five, so a nation hears of about two or three a day however many cities it has. `k` is kept on the nation as a
history, `n.cxp = [{t, k}]`, one entry each time the number of cities changes it. The save writes it (a COMMIT_HOOK);
`NORM_HOOKS` cleans it. An arrival's gap uses the `k` of its own moment (`cxPaceAt`), so every arrival already worked out
stays where it was, for the player and for visitors. Before the first entry `k` is 1, the old pace. Every caller of
`cxArr` passes the history (`cxPaceOf(fn)`).

"Let the councils decide all" (`cxCouncilAll`) asks first. It then writes each waiting matter's council answer (the
free answer that does least, as after two days) into the city's chronicle, and the nation's own matter too, in one save.

## Speed

Measured on 30 December 2026 with 24 cities (207 buildings) and with 42 (645); what keeps the page quick:

- **City pictures** (`cxSkyPaint`, `cxSkyDraw`): a redraw keeps the canvases (`rpAttrsSame`, `RP_SKY`), and each is drawn
  again only when the string of all it is made from changes (`CX_SKY`: size, colours, land, buildings, colours of
  upgrades, wonders, walls, flag). Whatever is added to a picture belongs in that string too. The frames' sizes are asked
  for all pictures before the first is drawn, so the page is laid out once.
- **Upgrades** (`cxUpRows`): the stockpile and the works waiting are worked out once and handed to every `bqUpPlan`
  (`held`), not once a building. Outside a drawing nothing remembers them: "Choose all shown" took 1.5 s with 645 buildings.
- **Crests** (`ccDef`): the list of free charges is made once a pass (`passGet`).
- **Game words** (`glossIn`): only a row with a word that is not marked yet is gone through text by text.
- **Styles**: a rule with `+` or `~` has a class, id or attribute on its left side, or one line put in at the top of the
  page restyles all of it (`test/sibling-rules.test.mjs`).
- Not done, on purpose: `content-visibility` on the rows of Upgrades. It halves the time to open the page, but the rows
  differ in height, and on a phone an upgrade or a return to the page then left the reader far from where they were.

## Tests

- `test/cities-redesign-page.mjs` (`npm run test:cities-redesign`, a CI browser suite): the three views, tiles, drawers, keys,
  Upgrades (one, chosen, fill, the filters), councils, pace, reload memory, a link landing, the phone.
- `test/city-matters.test.mjs`: the pace history, stable arrivals, about two or three a day.
- Older page tests set `edictum.cx` to `{ v: 'city', bv: 'list' }` once per session where they read rows
  (build-queue, works-done, factory tiers, military buildings, provinces, city sites).
