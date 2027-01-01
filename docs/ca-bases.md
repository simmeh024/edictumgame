# Military bases

Operation Citadel Ares, part 1b (#797 and #798; ideas 38 to 42, 51, 438 and 477 in the private design document). Code:
`functions/ca-bases.js` (the server's ops), `functions/ca-base-levels.js` (how many, the levels, and the resolver's
handler), `functions/ca-starter.js` (the starter division, #820) and `game/parts/js/2026-12-18-ca-bases.js` (the page).

A Military Base is a new kind of city. A nation founds it on its own land, from the Cities page or from the map. It is
not one of the nation's cities:

- it does not count against the city cap;
- it has no shops or houses;
- it does not trade, pay taxes or grow.

It is not in the nation's record (`n.cities` or any other field), so nothing of the economy ever sees it. Only the price
set aside for a founding or an upgrade is, for the moment it takes (`n.cbe`, below). How many a nation may hold and
the levels are below (#798); its buildings (#799) are in `docs/ca-base-buildings.md`. A city or a gold town may not be founded on a base's hex.

## Where it may stand

The page checks these in this order and says the first that fails (`cabSpotWhy`, between the `cab-rules` marks):

1. The nation is on the map: its capital is placed.
2. The hex is land: not sea, not a lake, and on the map.
3. The hex is the nation's own land.
4. The hex is empty: no city, free city, gold town or base, the nation's own or another's.
5. The hex is no gold deposit, river or wonder site (the Great Statue, the Lighthouse, the Dam, the Hall of Edicts).
6. Every base of the region, foreign ones too, is at least `bases.gap` hexes away (3), across the map's east–west seam
   as well.
7. The nation holds fewer bases than it may (How many, below).

The server checks again, in the transaction that founds the base, what it can read for itself:

- rule 2: the hex is on the region's map and is land. The map's land is `functions/ca-base-land.json`, which
  `tools/build-civic.mjs` makes from the game's own map generator (CI's `build-civic --check` keeps it current). A hex
  the nation's saved record has reclaimed from the sea or raised as an island (`n.rec`, `n.isl`, `n.isx`) is land too,
  as the game counts it.
- part of rule 4: no free city stands on the hex (`freeCities/{reg}_{c}` with `st` `free`,
  which only the server writes).
- rule 6, and the count (rule 7), from the people and the General Staff of the nation's saved record. The server holds
  every base of the region, in one document: the region's base map ([ca-base-map.md](ca-base-map.md), #1200). Two nations
  founding side by side at the same moment get one base: both read and write that document, so their transactions follow
  each other, and the second sees the first.

The rest is the game's alone. Whose land a hex is (rule 3), and which of a nation's cities and gold towns stand on it,
the game works out from every nation's record, with its claims, wars, land deals and dormant decay (`territory()`); the
server has no such map, as for every city and claim. The gold deposits move with time, and the rivers and the wonder
sites are worked out on the page. So a player who calls the op by hand, past the page, could still found a base on
land the page would refuse, a neighbour's included, but never at sea, on a free city, on top of a base or inside the
gap, and only with the price paid. Such a base blocks other bases around it (rule 6), and nothing else: not cities,
claims or trade.

## Its name and its drawing

**The name** is its kind and a word: Fort Ardent, Camp Marrow (idea 51).

- The kinds are Fort and Camp for a base on land; Air Station and Naval Station come with the airstrip and the naval
  base in part 2.
- The page suggests a Fort on hills and mountains and a Camp below; the player may choose either.
- The word is drawn for the hex from 64 (`BASE_WORDS`, the same list in the game), passing over the words the nation's
  bases have. "Another name" draws the next. A word is added at the end of the list, never removed.
- The server refuses a name the nation's bases already have. Two nations may have the same.

**The drawing** shows walls, two rows of barracks and a flag mast flying the nation's colour, and nothing of what is
inside. It is in the theme's own colours (CSS variables: `--sheet-2`, `--ink`, `--ink-3`; the stamp's for a nation with
no colour), so it works in the light theme and the dark. On the map's canvas it is drawn with the same colours, read
from the same variables. A Camp (level 2) adds towers, a Garrison (level 4) a third row of barracks (#798 raises them).

## How many

`bases.popFor` in `functions/ca-config.json`: a nation may hold one base from 10 million people, two from 25 million,
three from 50 million and four from 100 million, and one more each for a General Staff and for its retool, High
Command: six at most (idea 39). A base's Staff HQ counts as a General Staff, and from level IV as High Command (#808;
[ca-bld-move.md](ca-bld-move.md)). The base Muster Day gives (#807 marks it `mu: true`; docs/ca-muster.md) counts neither here nor in the
price's number (idea 438).

- **The page** reads them live: `popNow` and `gsOwn` (a General Staff counts while the nation holds its city; once it
  has moved to a base, always). The
  Cities page says how many the nation may hold, and when it holds them all, what brings the next: "One more comes at
  50 million people, or with a General Staff."
- **The server** reads them from the saved record, in the founding transaction: the people with `popOf`
  (`functions/people-rules.js`) and the General Staff with `gsTier` (`functions/war-rules.js`). The record leaves out the
  people still being counted in, so the server allows 2% more than it holds (`BASE_POP_SLACK`): never stricter than the
  game. Refused, it says how many the nation may hold (`ca_base_max`, with `may` and `next`).
- Never more than `MAX_BASES` (12), the most the public summary shows: six thresholds and two for the staff at most.

## Levels

| Level | `lv` | Divisions | Building slots |
| --- | ---: | ---: | ---: |
| Outpost | 1 | 1 | 5 |
| Camp | 2 | 2 | 6 |
| Fort | 3 | 3 | 7 |
| Garrison | 4 | 4 | 8 |
| Command Base | 5 | 6 | 9 |

`bases.level.divisions` and `bases.level.slots`, one value a level. A base is founded an Outpost; an Outpost's first
factory is free (idea 477: #799 builds the factories, and the airstrip and the naval base bring slots of their own in
part 2). The slots above the Outpost's are proposed and wait for the owner's OK: one more a level.

**Raising a base** one level costs materials (`bases.up.timber`, `.iron`, `.goods`), gold bars from Fort on
(`bases.up.gold`, as a building's tier III takes them) and hours of the region's own time (`bases.up.hours`): one value
for each of Camp, Fort, Garrison and Command Base. The economy sheet (`docs/ca-economy.md`, section 8) holds each price to
the hours of income of the size likely to raise a base that far, and to its stockpile room. In the Forbidden Reach the
hours run four times as fast; the quote still gives the region's own hours, and the countdown the real time left.

| To | Timber | Iron | Goods | Gold bars | Hours |
| --- | ---: | ---: | ---: | ---: | ---: |
| Camp | 300 | 195 | 35 | 0 | 4 |
| Fort | 650 | 395 | 100 | 2 | 8 |
| Garrison | 1,350 | 860 | 250 | 4 | 12 |
| Command Base | 2,450 | 1,500 | 600 | 8 | 18 |

These are proposed and wait for the owner's OK.

- The base's card (the Cities page and the map's panel) shows its level, its divisions and slots, and for the nation's
  own: the next level with its price and hours and a **Raise to Camp** button, or the upgrade under way with the time
  left. Another nation's base shows its level alone.
- The price is set aside as a founding's is (below), gold bars and all: the page takes them from the treasury (`n.au`)
  into `n.cbe` and saves, then asks.
- The server starts the upgrade (op `caBaseUp`, below): it writes it on the base, `up: {lv, at, end, p, pay, cv}`, and
  adds a due event of kind `baseUp` at its end (`functions/ca-resolver.js`). The base keeps its level until then.
- At the end the region's resolver raises the level (`BASE_UP_DUE`, `functions/ca-base-levels.js`): the base gets its
  new level and keeps the upgrade in its history (`ups`, the last 8), the level is sealed in the army ledger (a `base`
  entry, `o: 'baseUp'`), and the public summary is written again. The tick finds it within five minutes (75 seconds in
  the Reach), and a page that sees the hours are up asks at once (op `caResolve`), each base once every 30 seconds at
  most. An upgrade called off has no `up` left, and its event is dropped (`ca_base_stale`).
- One upgrade at a time for a base; several bases may be raised at once.

## The starter division

Every base a nation founds comes with a small division, free (#820): `starter.units` of the tier I small-arms model and
the tier I tank, 20 Bolt-action rifles and 10 Landships.

- **It is written by the server**, in the founding's own transaction (`baseFound`, `starterOf`). Its units are sealed in
  the army ledger as built (`build`, `r` the base's id) and its forming as a `div` entry, in one seal with the base.
- **It is a division like any other**: the next number of the nation's, Green, at readiness grade I, under a Colonel. Its
  units have the mark the nation's design of the model has at that moment. The nation may move, split or disband it.
- **Once a base.** It comes from a founding alone: a base raised a level brings none, and a founding refused or a payment
  sent again writes nothing.
- **The base Muster Day gives brings none** (`docs/ca-muster.md`): `musterNation` writes that base itself, with the
  divisions it musters. The first base a nation founds after that brings one, as each founding does.
- **No room for a division**: when the nation has as many divisions as it may (`DIVS_MAX`, 60), or the config lets the
  base hold none, the units wait in the new base's reserve.
- **Past the manpower pool, or without Barracks blocks**, it still comes. Both only warn, as for an order for units
  (`docs/ca-manpower.md`). Its 18,000 soldiers fit the first level of Barracks blocks.
- **It counts at once** for the nation's Military Power, so the founding writes the title the army has now
  (`docs/ca-power.md`).

With `starter.units` at 0, 0 a founding brings none.

## The price

`bases.price.timber`, `bases.price.iron` and `bases.price.goods` in `functions/ca-config.json`: one value for each base by
its number (the first, the second…, not counting Muster Day's), the last for any after it. The economy sheet (`docs/ca-economy.md`, section 7)
holds each to about 12 hours of what the nation size that may first hold that many bases banks a day, in its slowest
material, and to that size's stockpile room.

| Base | Timber | Iron | Goods |
| --- | ---: | ---: | ---: |
| First | 225 | 145 | 25 |
| Second | 325 | 195 | 50 |
| Third | 450 | 285 | 80 |
| Fourth | 725 | 450 | 180 |
| Fifth and after | 1,050 | 560 | 340 |

These are proposed and wait for the owner's OK. The first base of a nation that is playing on Muster Day is free (#807).

The price is set aside first, as a land deal's payment is (`functions/land.js`). An upgrade's is set aside the same way,
with its gold bars; a payment pays once, whether for a founding or an upgrade (each base keeps the ids of what paid
for it: `pay`, `up.pay`, `ups[].pay`; its buildings' `bb.*.pays` and `bu.pay`, docs/ca-base-buildings.md; and its
divisions' readiness raises, `rdp`, docs/ca-readiness.md).

1. The page takes the price of the nation's next base from its stock into its saved record, `n.cbe` `{id, r, t}` (one
   at a time; `id` is `cb` and ten letters or digits), and saves.
2. It asks for the base with that payment's id (`pay`).
3. The server reads the saved record in the founding transaction. It founds the base only when the payment there has
   that id, covers the price of the nation's next base (by the config at that moment), and has founded no base before:
   each base keeps the id of the payment that founded it (`pay`).
4. Founded, the page lets the payment go. Refused, it gives it back to the stock.
5. With no answer (the page closed, or the network failed), the payment stays set aside. It is let go as soon as the
   page reads a base with that payment's id. If none has it, it goes to the nation's next base when it covers that
   base's price, and otherwise back to the stock first. Meanwhile the Cities page says what is set aside, with a button
   to give it back. Nothing waits on a clock.

The base keeps what it cost (`p`) and the config's version (`cv`). The page asks for no base while it is still reading
the nation's bases, since the price goes by the base's number.

## The op

Through the civic callable: `civic({op: 'caBase', c, k, w, pay})`

- `c` the hex, `k` the kind (`'fort'` or `'camp'`), `w` the name's word, `pay` the id of the payment set aside.
- → `{ok: true, base: {id, c, k, w, nm, lv, at, p, n, pay, cv}, starter: {div, units: [{m, mk, c}]}, sealed}` (`div`
  is `''` when its units wait in the reserve), or refused with a code:

| Code | Why |
| --- | --- |
| `ca_base_bad` | not a hex, a land kind, a word of the list and a payment's id |
| `ca_base_nation` | the caller has no nation in the region |
| `ca_base_map` | the hex is off the region's map (`civic-data.json`, `cols` × `rows` from `tools/build-civic.mjs`) |
| `ca_base_sea` | the hex is water, and not land the nation made |
| `ca_base_free` | a free city stands on the hex |
| `ca_base_taken` | a base stands on the hex |
| `ca_base_near` | a base stands closer than `bases.gap` |
| `ca_base_name` | one of the nation's bases has the name |
| `ca_base_max` | the nation holds as many bases as its people and its General Staff allow (`may`, `next`) |
| `ca_base_spent` | the payment has paid for a base or an upgrade already |
| `ca_base_unpaid` | the saved record holds no payment with that id that covers the price |

Paced per player (`cab:`): ten at once, then one every five seconds.

In one transaction the server:

- reads the nation's ledger head, its saved record (its region, the payment, the land it made), its army record, its
  designs of the models it has units of, its bases, its public summary, the hex's free city and the region's base map;
- seals the founding in the army ledger: a `base` entry, the base at level 1, the starter's units built and its division
  formed (`functions/ca-ledger.js`, `o: 'caBase'`);
- writes the army record with the starter division, `caForces/{uid}` (`docs/ca-divisions.md`);
- writes the base where the nation alone reads it, `caForces/{uid}/bas/{id}` (`functions/ca-forces.js`, kind `bas`);
- writes the nation's public summary again, `caPublic/{uid}`: its bases `{id, hex, lv, nm}` and the title of
  its army as it is now (the one it had, while a number of the strength formula is not set);
- and with it the nation's place on the region's base map, `caBaseMap/{reg}` ([ca-base-map.md](ca-base-map.md)).

### Raising a base: `caBaseUp`

Through the civic callable too, and paced with the founding: `civic({op: 'caBaseUp', id, pay})`

- `id` the base, `pay` the id of the payment set aside.
- → `{ok: true, base: {id, …, up: {lv, at, end, p, pay, cv}}, level}` (the level it is becoming), or refused:

| Code | Why |
| --- | --- |
| `ca_base_bad` | not a base's id and a payment's id |
| `ca_base_nation` | the caller has no nation in the region |
| `ca_base_none` | no such base of the caller's, in its region |
| `ca_base_busy` | the base is being raised already (`end`) |
| `ca_base_top` | the base is a Command Base |
| `ca_base_spent` | the payment has paid for a base or an upgrade already |
| `ca_base_unpaid` | the saved record holds no payment with that id that covers the next level's price |

In one transaction the server reads the nation's saved record (its region and the payment), the base and the nation's
other bases (for the payments they took); writes the upgrade on the base; and adds the due event `baseUp` at its end,
`{u, x: the base, d: {lv}}`. The resolver's run that handles it reads the nation's ledger head, bases and summary once a
run, so two upgrades of a nation due together are both raised; it writes the base, the ledger and the summary.

## Where it lives

| Document | Holds | Read by | Written by |
|---|---|---|---|
| `caForces/{uid}/bas/{id}` | the base: `{c, k, w, nm, lv, at, p, n, pay, cv, v, t, reg}`, an upgrade under way `up: {lv, at, end, p, pay, cv}`, the past ones `ups: [{…, done}]`, Muster Day's `mu` (#807); its buildings `bb` and the build under way `bu` (#799, `docs/ca-base-buildings.md`); a siege of it `sg`, how the last one ended `sl`, and on a base raised from its ruin the payments of the one that fell `py` (#832, `docs/ca-sieges.md`); its standing order `so` when one was given (#860, `docs/ca-plan.md`) | that nation alone | the server |
| `nations/{uid}`, field `cbe` | the price set aside for a founding, an upgrade or a building, `{id, r, t}` (`r` may hold `gold`), while it is under way | as the record | the page |
| `caPublic/{uid}` | `bases: [{id, hex, lv, nm}]`, with the rest of the summary | anyone | the server |
| `caLedger/{uid}` | each level, sealed: the founding at 1, each upgrade at its end | that nation alone | the server |
| `caDue/{id}` | an upgrade's end, kind `baseUp`, and a building's, kind `bldUp` (`functions/ca-resolver.js`) | nobody (the server) | the server |
| `caBaseMap/{reg}` | every nation's summary of the region in one document, for the map and the gap ([ca-base-map.md](ca-base-map.md)) | anyone | the server |

All in the database of whoever calls: a Forbidden Reach test nation's bases are in the Reach's own database.

## The page

- It follows the nation's own bases (`caForces/{uid}/bas`) and the region's base map, one document (`caBaseMap/{reg}`),
  named `ca.bases` and `ca.base-map`, while `ca1` is on there; it stops when it is off.
- **The map** draws every base of the region with its name, has it in the legend and the tooltip, and its side panel
  shows a base's card, or on a hex of the nation's own land the form: the name with "Another name", the kind, the price
  and the button.
- **The Cities page** has a Military bases section under the cities: how many the nation may hold, its bases with their
  levels and upgrades, the price of the next, and up to three places one could stand, nearest the capital, each with its
  button and a way to the map.
- **An upgrade's end**: a timer waits for the next upgrade due; when its hours are up the page asks the resolver
  (`caResolve`, referee callable), and the bases read bring the new level.

## The gate

Everything ships dark (`docs/forbidden-reach.md` › The ship-dark gate):

- `caBase`, `caBaseUp` and `caBld` (#799) are `ca1` ops (`CA_OPS`, server and page alike), so the civic callable refuses them (`ca_off`)
  outside the Forbidden Reach while `ca1` is off, before anything is read. The writes are gated again (`forcesSet`,
  `publicSet`, `ledgerSeal`, `dueAdd`), and so is every resolver run.
- The page draws, follows and offers nothing unless `caHere('ca1')`. Its sections carry `data-ca="ca1"`.
- One field of the nation's record, `cbe` (the price set aside), registered under `ca1` in `CA_FIELDS` (server and page
  alike). Only a founding or an upgrade writes it, so a real region's record never holds it while `ca1` is off (the suite
  `ca-dark` checks).

## Reads and writes

| What | Reads | Writes |
|---|---|---|
| A base founded | ledger head, nation, army record, the region's base map, its own summary, free city, one design for each model it has units of (at least 2) and the nation's bases (≤ 12) | 6: base, army record, ledger head, ledger page, summary, base map; and the nation's two saves (set aside, let go) |
| An upgrade started | nation, the base, the nation's bases (≤ 6) | 2: base, due event; and the nation's two saves |
| An upgrade's end (a resolver run) | run record, the due events, and once a run for each nation: ledger head, its bases, its summary | 6: base, ledger head, ledger page, summary, base map, the event deleted; and the run record and its log |
| A page of the region open | the nation's bases and the region's base map, then their changes | 0 |

Neither grows with the number of nations of the region: every base of it is in one document
([ca-base-map.md](ca-base-map.md), #1200).

## Tests

- `test/ca-bases.test.mjs` (in `test:fx`):
  - every placement rule, one test each, on the game's own rules, and their order;
  - the server's part of the placement against the game's, and the same hex distance;
  - the same kinds, words and materials on both sides, and every name kept by the public summary;
  - the price by number, the config entries, every region's grid;
  - the server's land (every region's, from the build) and the land a nation made; the payment it takes;
  - the page setting the price aside and saving it before it asks, letting it go once founded, giving it back when
    refused, keeping it after no answer for the next base or a "give it back"; nothing sent while the bases are being
    read, for a hex the rules refuse, short of the price or when the save fails;
  - no city or gold town on a base's hex where `ca1` is on, and nothing changed where it is off;
  - the Cities page and the map's panel, each in a `data-ca="ca1"` section;
  - the page's reads: its own bases and one document for the region's, with 250 nations in it (#1200);
  - dark: nothing followed, drawn, offered or sent in a real region;
  - the ops registered under `ca1`, gated before they are dispatched, and paced;
  - the drawing in the theme's own colours, each set for light and dark;
  - how many (#798), one test a threshold: 10, 25, 50 and 100 million people, a General Staff and High Command, Muster
    Day's base not counted, the summary's most, and not ready without the numbers;
  - the game and the server agreeing on the limit, the levels' names, each upgrade's price and hours, the payments a base
    took and the bases that count; the config's entries (an Outpost's 5 slots, gold bars from Fort);
  - the card: level, divisions and slots, the next upgrade with its price and hours, the upgrade under way and
    finishing, short of gold, a Command Base, another nation's base;
  - an upgrade's price set aside with its gold bars, saved, sent and let go; refused, all of it back; nothing sent when
    short, busy, at the top, still reading or not its own; the resolver asked once the hours are up, not again at once,
    and again once the 30 seconds are over (a building's end too, #799);
  - the server's span on the region's clock, its due event and the handler registered.
- `test/ca-starter.test.mjs` (in `test:fx`), the starter division on a fake Firestore: its record, its ledger entries and
  the chain; one with each base, numbered on, the rest of the army record kept; its marks; nothing written for a founding
  refused or a payment used again; the division limit; past the manpower pool; none for Muster Day's base, for a base
  raised or when the config gives none; the title; refused in a real region while `ca1` is off.
- `test/ca-economy.test.mjs`: each level's price held to its target and its size's room, gold bars from Fort.
- `test/ca-bases-store.test.mjs` (in `test:admin`), on the emulators: the founding sealed and written, the price, the
  payment (none, another, short, spent, deflated record), land and sea (and land the nation made), free cities, the
  gap (own and foreign, exactly the gap, three nations at once), every refusal, a real region's nation refused, and a
  test account's base in the Reach's own database alone; how many, threshold by threshold from the saved record (with
  the 2% to spare) and Muster Day's base not counted; each upgrade, Outpost to Command Base (its price and gold bars, the
  Reach's quarter of the hours, busy until its end, raised by the resolver at its end and not a moment before, the
  ledger, the summary, its history), the top, every refusal, two due in one run, one called off, a real region's
  nation refused through the callable, and a test account's base raised through the civic and referee callables in the
  Reach's own database alone.
- `test/ca-base-e2e.mjs` (`npm run test:ca-base`): an admin's own test nation founds a base from the map, and the suite
  checks the documents, the price set aside and let go, no city on the base's hex, the drawing in light and dark, a
  foreign base's gap, a payment the server does not find, and Show on the map; then raises the Outpost to a Camp from
  its card, moves its end to now, waits for the page to ask the resolver and checks the Camp's level, divisions and
  slots, the ledger and the summary.
- `test/ca-dark-e2e.mjs`: a real-region nation follows and draws no base.
