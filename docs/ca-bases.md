# Military bases

Operation Citadel Ares, part 1b (#797; ideas 38, 40, 51, 438 and 477 in the private design document). Code:
`functions/ca-bases.js` (the server) and `game/parts/js/2026-12-18-ca-bases.js` (the page).

A Military Base is a new kind of city. A nation founds it on its own land, from the Cities page or from the map. It is
not one of the nation's cities:

- it does not count against the city cap;
- it has no shops or houses;
- it does not trade, pay taxes or grow.

It is not in the nation's record (`n.cities` or any other field), so nothing of the economy ever sees it. Only the price
set aside for a founding is, for the moment the founding takes (`n.cbe`, below). Its levels and how many a nation may
hold come with #798, its buildings with #799. A city or a gold town may not be founded on a base's hex.

## Where it may stand

The page checks these in this order and says the first that fails (`cabSpotWhy`, between the `cab-rules` marks):

1. The nation is on the map: its capital is placed.
2. The hex is land: not sea, not a lake, and on the map.
3. The hex is the nation's own land.
4. The hex is empty: no city, free city, gold town or base, the nation's own or another's.
5. The hex is no gold deposit, river or wonder site (the Great Statue, the Lighthouse, the Dam, the Hall of Edicts).
6. Every base of the region, foreign ones too, is at least `bases.gap` hexes away (3), across the map's east–west seam
   as well.
7. The nation holds fewer bases than it may: 12 until #798 (`MAX_BASES`, the most the public summary shows).

The server checks again, in the transaction that founds the base, what it can read for itself:

- rule 2: the hex is on the region's map and is land. The map's land is `functions/ca-base-land.json`, which
  `tools/build-civic.mjs` makes from the game's own map generator (CI's `build-civic --check` keeps it current). A hex
  the nation's saved record has reclaimed from the sea or raised as an island (`n.rec`, `n.isl`, `n.isx`) is land too,
  as the game counts it.
- part of rule 4: no free city or settlement stands on the hex (`freeCities/{reg}_{c}` with `st` `free` or `settle`,
  which only the server writes).
- rule 6, and the count (rule 7). The server holds every base of the region. Two nations founding side by side at the
  same moment get one base: the region's founding lock (`caBaseReg/{reg}`) makes their transactions follow each other,
  and the second sees the first.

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

## The price

`bases.price.timber`, `bases.price.iron` and `bases.price.goods` in `functions/ca-config.json`: one value for each base by
its number (the first, the second…), the last for any after it. The economy sheet (`docs/ca-economy.md`, section 7)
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

The price is set aside first, as a land deal's payment is (`functions/land.js`):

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
- → `{ok: true, base: {id, c, k, w, nm, lv, at, p, n, pay, cv}, sealed}`, or refused with a code:

| Code | Why |
| --- | --- |
| `ca_base_bad` | not a hex, a land kind, a word of the list and a payment's id |
| `ca_base_nation` | the caller has no nation in the region |
| `ca_base_map` | the hex is off the region's map (`civic-data.json`, `cols` × `rows` from `tools/build-civic.mjs`) |
| `ca_base_sea` | the hex is water, and not land the nation made |
| `ca_base_free` | a free city or a settlement stands on the hex |
| `ca_base_taken` | a base stands on the hex |
| `ca_base_near` | a base stands closer than `bases.gap` |
| `ca_base_name` | one of the nation's bases has the name |
| `ca_base_max` | the nation holds `MAX_BASES` |
| `ca_base_spent` | the payment has founded a base already |
| `ca_base_unpaid` | the saved record holds no payment with that id that covers the price |

Paced per player (`cab:`): ten at once, then one every five seconds.

In one transaction the server:

- reads the nation's ledger head, its saved record (its region, the payment, the land it made), its bases, the region's
  public summaries, the hex's free city and the region's founding lock;
- seals the founding in the army ledger: a `base` entry, the base at level 1 (`functions/ca-ledger.js`, `o: 'caBase'`);
- writes the base where the nation alone reads it, `caForces/{uid}/bas/{id}` (`functions/ca-forces.js`, kind `bas`);
- writes the nation's public summary again, `caPublic/{uid}`: its bases `{id, hex, lv, nm}` and the title it had;
- counts the founding in `caBaseReg/{reg}` `{n, t}` (no rule: no client reads or writes it).

## Where it lives

| Document | Holds | Read by | Written by |
|---|---|---|---|
| `caForces/{uid}/bas/{id}` | the base: `{c, k, w, nm, lv, at, p, n, pay, cv, v, t, reg}` | that nation alone | the server |
| `nations/{uid}`, field `cbe` | the price set aside for a founding, `{id, r, t}`, while it is under way | as the record | the page |
| `caPublic/{uid}` | `bases: [{id, hex, lv, nm}]`, with the rest of the summary | anyone | the server |
| `caLedger/{uid}` | the founding, sealed | that nation alone | the server |
| `caBaseReg/{reg}` | the region's founding count, `{n, t}` | nobody (the server) | the server |

All in the database of whoever calls: a Forbidden Reach test nation's bases are in the Reach's own database.

## The page

- It follows the nation's own bases (`caForces/{uid}/bas`) and the region's public summaries (`caPublic` where `reg` is
  the region's), named `ca.bases` and `ca.base-map`, while `ca1` is on there; it stops when it is off.
- **The map** draws every base of the region with its name, has it in the legend and the tooltip, and its side panel
  shows a base's card, or on a hex of the nation's own land the form: the name with "Another name", the kind, the price
  and the button.
- **The Cities page** has a Military bases section under the cities: the nation's bases, the price of the next, and up
  to three places one could stand, nearest the capital, each with its button and a way to the map.

## The gate

Everything ships dark (`docs/forbidden-reach.md` › The ship-dark gate):

- `caBase` is a `ca1` op (`CA_OPS`, server and page alike), so the civic callable refuses it (`ca_off`) outside the
  Forbidden Reach while `ca1` is off, before anything is read. The writes are gated again (`forcesSet`, `publicSet`,
  `ledgerSeal`).
- The page draws, follows and offers nothing unless `caHere('ca1')`. Its sections carry `data-ca="ca1"`.
- One field of the nation's record, `cbe` (the price set aside), registered under `ca1` in `CA_FIELDS` (server and page
  alike). Only a founding writes it, so a real region's record never holds it while `ca1` is off (the suite `ca-dark`
  checks).

## Reads and writes

| What | Reads | Writes |
|---|---|---|
| A base founded | ledger head, nation, lock, free city, the nation's bases (≤ 12), and one per nation of the region with a summary | 5: base, ledger head, ledger page, summary, lock; and the nation's two saves (set aside, let go) |
| A page of the region open | the nation's bases, and one per nation of the region with a summary, then their changes | 0 |

Both grow with the number of nations of the region that have a summary. In the Reach that is a handful. Before `ca1`
goes live in the real regions, a region-wide document of every base's hex, kept by the same transaction, would make both
one read: issue #1200.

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
  - dark: nothing followed, drawn, offered or sent in a real region;
  - the op registered under `ca1`, gated before it is dispatched, and paced;
  - the drawing in the theme's own colours, each set for light and dark.
- `test/ca-bases-store.test.mjs` (in `test:admin`), on the emulators: the founding sealed and written, the price, the
  payment (none, another, short, spent, deflated record), land and sea (and land the nation made), free cities, the
  gap (own and foreign, exactly the gap, three nations at once), every refusal, a real region's nation refused, and a
  test account's base in the Reach's own database alone.
- `test/ca-base-e2e.mjs` (`npm run test:ca-base`): an admin's own test nation founds a base from the map, and the suite
  checks the documents, the price set aside and let go, no city on the base's hex, the drawing in light and dark, a
  foreign base's gap, a payment the server does not find, and Show on the map.
- `test/ca-dark-e2e.mjs`: a real-region nation follows and draws no base.
