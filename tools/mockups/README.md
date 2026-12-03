# Mock-ups

Throwaway prototypes, kept out of `game/edictum.html` so a change to generated or drawn content can be looked at
before the game is touched.

- `amb-desk.html` — the design the Ambassador's Desk was built from (25 Nov 2026). Self-contained: open it.
- `render-desk.mjs` — draws every page of the desk **as the game draws it**: the view functions are sliced straight
  out of `game/edictum.html` and run against made-up data, with the built stylesheet. Run `python3 build.py` first,
  then `node tools/mockups/render-desk.mjs tools/mockups/built [dark]`. It keeps only the stylesheet rules the desk
  uses, so a page is small enough to open straight from disk.
- `war-office.html` — a war office view, which gathers the fronts, the state of the army, the reachable hexes ranked by
  the odds, and what the war layer draws, in one place (26 Nov 2026). Self-contained: open it.
- `battle-die.html` — the referee's die in front of the player when an attack is rolled, in four states, with the
  attack's factors as a list (26 Nov 2026). Self-contained: open it.
- `dip-wars.html` — the Wars section of the Diplomacy page as it is today beside what it could be: each war's
  figures and aim on its row, the rows ordered by what needs an answer, the state as chips, the clock on an
  unanswered peace offer, and an ally's war drawn by one component (26 Nov 2026). Self-contained: open it.
- `weariness.html` — war weariness in the war office: the rate it climbs at and the day it reaches 100, what makes it
  climb, what it costs in mood and people, the warning past 75, what would bring it down, and the recovery at peace
  (26 Nov 2026). Three states, strip cell and card. Self-contained: open it.
- `render-war.mjs` — shoots all four, light and dark, plus the war office and the Wars section at phone width.
  Run `node tools/mockups/render-war.mjs`.
- `trade-floor.html` — the Board of Trade split four ways, Floor, Deals, Market and Ledger, instead of the one long
  page it is today (1 Dec 2026, built from `origin/main` at 5278d5a, so it carries the sanctions of #660 and the
  nation market of #670). The Floor carries the resource strip, the three effect figures and the propose form;
  the world-market chip list is dropped, so the board is the one partner picker; Market holds the board as
  **Standing offers** and #670's nation market as **One-time exchanges**, ruled apart, because they are different
  mechanics. A fifth tab lists what moved where and what the build turned up. Self-contained: open it.
- `build-trade-floor.mjs` — generates it, slicing the rules it needs out of a game file so the mock-up is the
  game's own colour, type and components. Takes the file to draw from as its first argument, so it can be built
  against a branch this checkout is not on:
  `git show origin/main:game/edictum.html > /tmp/main.html && node tools/mockups/build-trade-floor.mjs /tmp/main.html "origin/main @ 5278d5a"`
- `render-trade.mjs` — shoots each of its tabs, with the Floor light, dark and at phone width, and Deals and
  Market at phone width. Run `node tools/mockups/render-trade.mjs` (needs `npm i`, for playwright).
- `render-milestone-300.mjs` — the three new Customise pieces of the 300-nation gift beside the 100- and 200-nation
  ones (2 Dec 2026), the shield paths and the earlier card patterns sliced out of the game. Run
  `node tools/mockups/render-milestone-300.mjs`, then open `milestone-300.html`.
- `built/` — what the last run produced. Generated; delete it whenever.

Nothing here is served or tested. `test/ambassador-desk.test.mjs` is the version of this that runs in CI.
