# Embassies

Added 28 November 2026. A player opens a mission in another nation of its region (a player or a computer nation it is
at peace with) on the Diplomacy page's **Embassies** tab, and raises it through three levels. Each level is built the
way the Research Lab's laboratory is: in stages, each stage paid for in materials from the stock (in parts, as they
come), then built in hours that pass on their own (`emAdvance`, run by a commit hook and a 5-second timer).

| Level | Stages | Hours | Materials in all | Goodwill a day / ceiling | War seen ahead | Other |
|---|---|---|---|---|---|---|
| Outpost | 3 | 10 | 45 food, 35 timber, 60 goods | +1 / +8 | 6 h | warns at a player's record ≤ −15 |
| Foreign Office | 4 | 30 | 70 food, 105 timber, 75 iron, 10 oil, 190 goods | +2 / +16 | 12 h | army measured, warning at +25%; record ≤ −8; gifts +1 (to +18) |
| Embassy | 5 | 60 | 290 food, 260 timber, 180 iron, 50 oil, 530 goods | +3 / +24 | 24 h | army warning at +10%; record ≤ −3; gifts +2 (to +21) |

A player you keep a mission with who keeps one with you adds a goodwill a day more (`emRecip`).

## Places and prices

A nation may keep **fifteen** missions at most (`EM_MAX`, since 23 December 2026; five until then). The places grow with
its people: one at any size and one more for every 5 million, the fifteenth at 70 million (`EM_SEATS`). Statecraft's
extra mission at once (docs/research.md) brings each place 5 million people sooner; it never makes a sixteenth.

Each mission costs **10% more in materials** than the one opened before it, at every level (`EM_STEP`, `emMul`): the table
above is the first mission's price, the second costs 1.1 times that, the sixth 1.61, the fifteenth 3.80. The hours are the
same for all. What counts is a mission's place in the order of opening (`emOrd`, by `o`), read from the record each time
and stored nowhere, so when a mission closes, those opened after it move up and their next stages get cheaper. Research and the
Delegate's chair take their share off that price. When a price falls to what a stage was given already, its works begin with
the next save (`emPaid`).

## The missions, drawn

Since 23 December 2026 every mission has a picture of a street in its host's capital (`game/lazy/embart.js`, a lazy page
made of the laboratory's pieces, `kit` in `game/lazy/labart.js`; the page's side is `js/2026-12-23-embassy-art.js`).

- **The levels.** An outpost is a narrow house in a terrace; a Foreign Office three storeys of stone with a telegraph on
  its roof; an Embassy a residence with a portico and a golden dome, a wing on each side, a ballroom of glass, a garden
  and gates of its own.
- **The stages.** Each stage's own words are what is seen: the boarded house to let, the flagpole, the crates; the walls
  rising behind scaffolding, the desks carried in, the aerial, the attachés and their cars; the railings and gates, the
  residence, the wings, the ballroom, and the carriage on the day the credentials are presented. What is still to come is
  a plan in dashed outline. While a level rises, the building the mission still works from stands beside it with its flag.
- **The host.** Its record with you shows at the door: placards at −10 or lower, bunting at +10 or higher. Its capital
  decides what lies behind (the coast, hills or a town, `emSiteOf`), and each host has its own stone, roofs and street. In a war
  the lights are out, the flag is down and the door is barred; an expelled staff stands outside with its cases.
- **One picture, one element.** A picture is an image made once for its state (`pic`, a `blob:` address; the works in
  twentieths), shared by the plot and the card, so fifteen missions cost the page little. The two flags are laid over it
  (`flags`) and stir there, and stand still for players who prefer reduced motion. Nothing is fetched until the
  Embassies tab is the one shown.

The tab opens with **Embassy Row** (`emRow`): a plot for each mission, for each free place with what a mission there costs,
and for the next place to come; more than four free places are shown as three and one tile for the rest. A mission's plot goes to its card. The card has its place in the order, how it stands, the
envoy's portrait, and what the mission reports: the two records on a scale from −40 to +40 (`emGauge`; the gold mark is
how far this mission takes it) and the two armies as shares of a bar.

## War warnings

Computer nations declare war in six-hourly rolls (`npcWarTick`) that are known in advance: each slot's time and roll
come from the player's seed. The chance of one roll is `npcWarP`, shared by the roll and by the forecast
(`emWarCast`), so the warning says exactly when the declaration will come if nothing changes. It says whether
goodwill of −5 or better would stop it, and a non-aggression pact always does. Warnings show in the tab's cables,
in **Waiting for you** and on the bell (`NOTIF_SOURCES`, label "Embassies").

## What waits, and the bell

A mission whose builders wait for materials counts as something waiting (`emWaiting`): a stage to give to, its works
not begun, in a level under way. That is the outpost being set up, or a later level once one of its stages is done or
given to. An open mission whose next level is not begun waits on no one, because going up is the player's choice. Each one
counts on the menu's Diplomacy ball, on the Embassies tab and its Nations group, and as a line in **Waiting for you**
with a button that opens the mission.

When works end (`emAdvance`), the mission keeps when (`f`). For two weeks the bell says what they finished (`emDone`):
a level open ("Your outpost in … is open."), or a stage done and the next one waiting for materials. As every bell
entry does, it lights the menu's news dot until it is read.

## The record (the shared half)

- `n.ems = {<host id>: {l, s, g, u, us, o, dt, ap, apt, f}}`: levels finished (0–3), stages finished of the next
  level, materials given to the stage in progress, when its works end and began, opened, goodwill counted to, the
  host's army as last measured (Foreign Office and up, every two days), and when the last works ended (since
  11 December 2026, for the bell). Loading keeps only these fields (`emNorm`).
- `n.emh`: the highest level reached (keeps the unlocks when a mission closes); `n.em3`: the most Embassies at once.
- `n.emx = {<opener id>: when}`: missions this nation has expelled. Expelling costs the host 5 goodwill with the
  opener (`EM_EXPEL_GW`); the opener's mission does nothing until it is let back.

None of it is checked by the server, like goodwill and gifts. A war with the host closes a mission until peace.

## Unlocks (kept for good, `EM_UNL`)

- Outpost: Outpost Notepaper, Outpost Wax, the Envoy.
- Foreign Office: Foreign Office Minute, Foreign Office Seal, By Order of the Minister (signature), Noted by the
  Foreign Office (decree stamp).
- Embassy: Ambassador's Letterhead, Embassy Crest, The Ambassador's Compliments (signature), Diplomatic Pouch
  (postage stamp), Embassy Row (card), the Ambassador.
- Three Embassies at once: Corps Diplomatique (paper), the Doyen.

Honours: A Flag Abroad, Chancery Hours, Credentials Presented, Corps Diplomatique (`dip-emb*`).

## Tests

`test/embassies.test.mjs` (in `test:fx`): the tables, stages and levels, places and prices, goodwill, gifts, and the
forecast checked against `npcWarTick` itself. `test/embassy-art.test.mjs` (in `test:fx`): every picture. `test/diplomacy-e2e.mjs`: an outpost in another player's nation from the stock, its
stages finishing on their own, a day's goodwill, the host's list, expelling and letting back.
