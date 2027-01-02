# People of the place

Built 28 November 2026 from the owner's request for "a population tied to a territory or city, rather than to a state".
The owner picked all 24 ideas. The code is in `game/edictum.html` ("people of the place", the last section before
the start), `functions/people-rules.js`, `functions/free-cities.js` and the referee (`functions/index.js`).
It is tested in `test/place-people.test.mjs`.

## The model

A nation's population is still one figure, `popNow`, growing towards its ceiling. What changed is where its people live:

- **Cities** hold their natural share of the nation (`cpState`: land, yields, buildings, coast, river, age). That share
  is also the city's *room* under the nation's ceiling.
- **Anchors** (`ppa[cell] = [people, at, holder's people then]`) let a city hold more or fewer people than its share.
  This happens to a city taken in war, sacked, resettled or rebuilt. An anchored city drifts back towards its share,
  closing half the gap every `PP_HALF` (12) days. That drift is internal migration.
- **The countryside** holds whatever the cities do not, spread over the hexes by their land.
- **The share in towns and cities** (`ppu`) moves towards its natural value gradually instead of at once.
- **A besieged capital** loses up to `PP_FLEE` (30%) of its people to the rest of its nation.
- **A city’s reach** (`mpReachPeople`, 2 January 2027, VIT-V8A95): a city works three hexes from two million people, counted
  as the page shows them, with those still arriving and the people it kept when it changed hands. Before, the reach went by
  its natural share alone, so a city shown with 2.4 million could stay at two hexes. It never falls below what the share
  gives: a siege or a sack takes no land away. What a city eats still goes by its share.
- **Day one:** a record with no anchors and no `ppu` has the same figures as before (idea 24).

## People who change nations

- **Conquest.** A hex won in battle takes its people. The attacker's game counts them (`ppWantAt`). The referee holds
  that figure to the defender's record (`ppHeld`: half the nation at most on a city hex, a few percent on any other)
  and seals it as `s3` over `edictum-people-1|uid|c|t|d|pp`. The conquest carries `pp` and `s3`. Every game subtracts
  exactly that sealed figure from the defender (`ppView`), and the defender's own save folds it in (`ppf`, `ppw`).
- **Land handed over.** Every new `bx` entry gets `pp` from the giver's save: deals, border swaps, cessions, a city
  given back, a hand-over in war. The receiver gains those people.
- **People sent without land.** These go in `ppx`: refugees from a razed (60%) or sacked (25%) city, settlers turned
  out (50%), and the foreign-born expelled (80%).
- **Gains are counted in gradually.** `ppr` entries `{p, t, u}` count people into the census over hours: at most 12%
  of the nation a day plus 1.2 million, inside the rules' ×1.35 a day plus 3 million. `jobs/fx/engine.mjs` counts them
  the same way.
- **Limits on losses (idea 23).** No nation loses more than 20% of its people a day this way, nor falls below
  0.5 million. A capital keeps at least 40% of its share.
- **Fair play.** `ppg` (all the people taken in) is added to the fair-play age bound.

## Roots and loyalty

`prt[cell]` records:

| Field | Meaning |
|---|---|
| `f`, `fn` | the founding nation and its name |
| `n0` | the city's first name |
| `h` | the holders before |
| `fb`, `ft` | the foreign-born share, as of `ft` (it fades with a time constant of 14 days) |
| `sk` | sacked |
| `rn` | renamed |
| `ch` | charter |
| `cd` | crackdown |
| `gr` | garrison |
| `hm` | home again |

Loyalty (0–100) feeds the city's mood:

- At most −40 from loyalty, and +10 for a city home again.
- Mood in turn affects the city's output and defence.
- A charter keeps a tenth of the city's output for itself.
- A city below 15 for three days breaks away as a free city.
- A nation's armies fight 10% harder to take back a city it founded.

## Free cities

`freeCities/{reg}_{cell}` is written only by the referee (`op: 'fc'`).

- A **free city** belongs to no nation: its hex is nobody's and cannot be claimed or attacked.
- **Courting:**
  - Envoys cost 30 goods and 20 food and add 10 goodwill, once a day.
  - At 10 goodwill the city trades.
  - At 40 it can be bought.
  - At 60 a referendum can be held. A lost referendum costs 25 goodwill and three days.
  - A nation that razed or sacked a city in the last month is refused.
- **A nation that is gone leaves no city behind** (31 December 2026, the owner). When a nation is dissolved or falls
  asleep for good, its cities go with it and only its land is left. Until then they stayed as **settlements**
  (`k: 'left'`, `st: 'settle'`): whoever claimed the hex got the city and its people, on land won in war they joined the
  captor by themselves, and one left a week rose as a free city. The referee writes none any more, and gives none out to
  a page from before (`leave`, `sleep`, `claim`, `rise`). Those still on record stay in the database, but the referee
  (`goneCity`) and the page (`fcNorm`) pass over them: they are on no map and keep no hex. What a nation had taken in
  before is its own city, which it can abandon like any other. Tested in `test/gone-cities.test.mjs`.

## Seen

- The city's People tab has a census: people, room, moving in or out, people fled from a siege, founded by, born
  elsewhere, changed hands, loyalty and its parts.
- Map inspector rows, and the people line in the attack panel.
- A People lens that shades each hex by its people.
- Statistics › People › Great cities.
- The Population tab gains "where the people live", people abroad and lost lands.
- Province cards show their towns against their countryside.
- Six edicts about places: unrest, a city come home, the foreign-born, settlers, people abroad, the great census.
