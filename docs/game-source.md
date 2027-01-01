# The game's source files

Since December 2026 (Operation Initium Maxima) the game is kept in `game/parts` instead of one 19 MB file,
`game/edictum.html`. Players get exactly what they got before: the game is still one page with one stylesheet and one
script, and the build joins the parts back into it byte for byte. The first build after the split was identical to
the last one before it (same `game.<hash>.js`, same `content.<hash>.js`, same everything).

The split has two purposes:

- **Fewer merge conflicts.** Branches that add to the end of the script, or near the same hooks, collided in the one
  file. New code now goes into a new file of its own.
- **Files that tools and people can handle.** GitHub shows and merges them, editors open them, and a diff names the
  part that changed.

## How they join

```
game/parts/page/head.html     the page up to <style>
game/parts/css/*.css          the stylesheet, by name
game/parts/page/mid.html      </style>, the page's body, <script> up to the game's 'use strict'
game/parts/js/*.js            the game's code (the body of its one function), by name
game/parts/page/tail.html     the line that starts the game, and the end of the script
```

Joined in that order, with nothing added between them. `game/source.mjs` (`gameSource()`) does it for Node and
`build.py` (`game_source()`) for the build. A test checks they agree.

## Where a change goes

- **A change to existing code:** edit the part that holds it. `git grep -n 'function asmTally' game/parts` finds it.
- **New code (a feature, an Ares issue):** a new file named by the date and a few words:
  `game/parts/js/2026-12-15-ares-armory.js`, and the same for styles: `game/parts/css/2026-12-15-ares-armory.css`.
  - Dated names sort after every numbered part. A dated file runs after all of the existing code and before the game
    starts, just like code added at the end of the script used to. It can use anything defined earlier and wrap
    `tick`, `go`, `shell` and the other hooks the usual way. Not the functions the map's pass keeps (`render`,
    `drawMap`, `updateMapPanel`, `territory` and the rest in test/map-speed.test.mjs): their pass wrappers must stay
    the outermost, so a new hook of one of them goes in a numbered part before 0960.
  - Its styles come after all the existing rules.
  - Two branches adding two new files never conflict.
  - **It is lazy by default** (since 19 December 2026, when `game.js` stood at 2,905 of its 3,000 KB and grew by about
    30 KB a day). A script part that is not on `game/eager-parts.txt`, the list of the parts from before, is in the
    lazy section `after`: what nothing at start-up uses leaves `game.js` for a file every page
    fetches as soon as the game runs. You need do nothing: what the rest of the game uses (a page you register in
    `VIEWS_EXT`, a hook you wrap, a list you add to, a probe for the browser tests) stays in the game with all it
    needs, and the part's own functions, constants and listeners move. Mark a page function `/*@lazy-view*/` to move
    it too: until the file is in (a moment after the first page), it shows "Loading…". A page that need not be there
    the moment the game runs is better marked `/*@lazy-page pages*/` (below, "Pages marked one by one").
  - **To keep a part with the game**, say why on its first line: `/*@eager: the first page draws it*/`. Opt out when
    the part must act before the file arrives: a listener for something the first page shows (a pop-up at start-up, a
    button a player may press at once), an interval that must not miss its first round, or a listener that must run
    before an older one on the same event (a moved listener is added later, so it runs after the game's own). A
    marker without a reason fails the build. Its styles are not affected: a part's stylesheet always stays in
    `app.css`.
  - Never add a name to `game/eager-parts.txt`; take one off to move an older part into the section.
    `test/lazy-default.test.mjs` fails when the list grows or names a part that is gone, or when an `@eager` marker
    has no reason.
- **New code that must run earlier:** give it a number between two parts, such as `0425-…` between `0420-…` and
  `0430-…`.
- **A new function needs a name of its own.** Every part shares the game's one function, so a second
  `function btPanel(…)` does not fail: it replaces the first for every caller, wherever the callers are. Before
  naming one, `git grep -nw 'function btPanel' game/parts`. `test/function-names.test.mjs` fails on any name declared
  twice in one function (two clashes were found that way on 14 December 2026: the Belt's side panel, now `beltPanel`,
  and the passport's punched number, now `ppNoPerf`). To change what an existing function does from a new part, wrap
  it the usual way (`tick=(f=>…)(tick)`) instead of declaring it again.
- **To wrap an earlier part's hook** in a list such as `MAP_PANEL_TOP` or `MAP_LEGEND`, find it by reference: give the
  hook a name where it is added (`function lndThreatTop(){…}` and `MAP_PANEL_TOP.push(lndThreatTop)`), then use
  `MAP_PANEL_TOP.indexOf(lndThreatTop)`. Don't search the hooks' code for a function's name
  (`/lndThreatCard/.test(String(f))`): the live build minifies the game and renames every name in it, so the search
  finds nothing there, although it works in an unminified copy. On 18 December 2026 that is why the landing alert
  showed twice in the map room. A search for text that survives, such as a class name or a sentence the hook writes
  (`/mp-tools/`), still works. `test/hook-lookups.test.mjs` minifies the game as the build does and fails on any
  lookup by code that finds nothing.
- **Rules (checked by `test/game-source.test.mjs`):**
  - names use lowercase letters, digits, dots and dashes;
  - a script part holds whole statements, so it parses on its own;
  - a stylesheet part holds whole rules.

## Lazy pages: code fetched when its page is first opened

Every player downloads and runs the game's script before they can play (`game.js`, 2.8 MB brotli in December 2026),
and the [load-speed budget](load-speed.md) holds it under a ceiling. Code that only some players open (a page few
visit, an admin's tool, Citadel Ares's military pages) is a **lazy page** instead: a file of its own under `game/lazy`,
which the game fetches the first time it is needed (since 12 December 2026, #784). The first one is the tester tools'
form, `game/lazy/frtools.js`; the admin portal's Deployment Operations (`game/lazy/deployops.js`) and Citadel Ares
numbers (`game/lazy/cacfg.js`, #785) followed, and the Mentor Desk's pages (`game/lazy/mentor.js`: Get help, the desk's
tabs and Support › Mentors, about 7 KB brotli out of game.js), and the admin Shop statistics page
(`game/lazy/shopstats.js`: its look on 18 December 2026, 2.8 KB brotli out of game.js, when the start-up total had
reached its ceiling, and the page itself on 19 December, about 3 KB more; the money helpers stay in the game), and
the admin portal's Diplomatic relations (`game/lazy/faadmin.js`) and Online players (`game/lazy/onlineadmin.js`)
pages, 19 December, about 8.4 KB brotli out of game.js together after the staff roles had used up the room (the game
keeps the Diplomatic relations state and menu count, and the Doing column's report every player's tab sends).
`game/lazy/mountain.js` (2 January 2027, docs/mountain-of-faces.md) holds the Mountain of Faces' pictures and page, about
16 KB brotli that only a region at its eighth wonder needs; what is counted, voted and won stays in the game.
`game/lazy/renovation.js` (3 January 2027, docs/great-renovation.md) does the same for the Great Renovation, about 22 KB.
`game/lazy/ppstudio.js` (31 December 2026, docs/customise.md) is the Passport Studio, about 18 KB: the passport itself, its
pieces, how they are drawn and what is saved stay in the game. `game/lazy/ppphoto.js` (1 January 2027) is the photograph
on its identity page, about 6 KB, fetched with the first identity page a tab draws.
`game/lazy/citynames.js` (19 December 2026) holds the city name lists, in the flavour of each region and type of state:
the game fetches it the first time a player is offered a name for a new city, and the old roots and endings stand in
until it has arrived (`game/parts/js/2026-12-19-city-names.js`).
`game/lazy/mapgl.js` (28 December 2026) draws the maps' land, rivers and hex signs by WebGL, `game/lazy/moongl.js` (30 December)
the ground of the Moon and Mars, and `game/lazy/mapnames.js`
(29 December) keeps the maps' names and cities ready for the next picture and for a swipe, where the land is drawn by WebGL (docs/map-webgl.md).
`game/lazy/cabattle.js` is the battle formula (#788),
written from the referee's own `functions/ca-battle.js` by `node tools/ca-battle-lazy.mjs`: never edit it by hand
(docs/ca-battle.md). `game/lazy/cabldcore.js` is the base buildings' rules (#799), written the same way from
`functions/ca-bld-core.js` by `node tools/ca-bld-lazy.mjs`, and `game/lazy/cablds.js` their Cities page section
(docs/ca-base-buildings.md).
Divisions (#800, docs/ca-divisions.md) come as two: `game/lazy/cadivcore.js`, the rules, written from the server's
`functions/ca-div-core.js` by `node tools/ca-div-lazy.mjs` (never edit it by hand either), and `game/lazy/cadivs.js`,
the section on the Cities page. Their readiness (#802, docs/ca-readiness.md) adds a third, `game/lazy/careadycore.js`,
written from `functions/ca-ready-core.js` by `node tools/ca-ready-lazy.mjs`, and their commanders (#801,
docs/ca-commanders.md) a fourth, `game/lazy/cacmdcore.js`, written from `functions/ca-cmd-core.js` by
`node tools/ca-cmd-lazy.mjs`.
Soldiers, manpower and crews (#803,
docs/ca-manpower.md) are two more: `game/lazy/cacrewcore.js`, written from `functions/ca-crew-core.js` by
`node tools/ca-crew-lazy.mjs`, and `game/lazy/cacrews.js`, the soldiers on a base's card and their section.
The Design Bureau (#812, docs/ca-bureau.md) is a page of its own from two: `game/lazy/cabureaucore.js`, its catalogue,
written from `functions/ca-models.json`, `functions/ca-designs.js`, the design phases' rules,
`functions/ca-phase-core.js` (#814, docs/ca-phases.md), and the section upgrades', `functions/ca-section-core.js` (#815,
docs/ca-sections.md), by `node tools/ca-bureau-lazy.mjs`, and `game/lazy/cabureau.js`, the page. Its models are drawn by
`game/lazy/cakit.js`, the kits of parts (#817, #818, docs/ca-kits.md).
Military Power (#839, docs/ca-power.md) has `game/lazy/capower.js`, the card on the Nation page and the war box's word on
protection.
Marches (#825, docs/ca-marches.md) have their rules as `game/lazy/camarchcore.js`, written from the server's
`functions/ca-march-core.js` by `node tools/ca-march-lazy.mjs`; the division cards and the map ask for it. On the World map
(#836) they are drawn by `game/lazy/camarchmap.js`, asked for once the nation has a division or a march.
The list of divisions that can go to a hex, with their odds (#826, docs/ca-odds.md), is `game/lazy/casend.js`, asked for once
a nation with a division looks at a hex another player holds, or one of its own.
Warnings and the Home Guard layer (#856, docs/ca-warnings.md) are `game/lazy/cawarn.js`, asked for with a nation's first warning or when
the layer is ticked in the map key, and with it the red arrows, the bell's notices and the card in Settings (#859);
`game/parts/js/2026-12-27-ca-warnings.js` follows the warnings and keeps the hooks of the map, the bell and Settings.
The Defence Plan (#860, docs/ca-plan.md) is `game/lazy/caplan.js`, asked for with the Cities page of a nation with a base, a warning or an
alert, and its rules `game/lazy/caplancore.js`, written from the server's `functions/ca-plan-core.js` by `node tools/ca-plan-lazy.mjs`.
The battle pop-up (#834, docs/ca-battle-report.md) is `game/lazy/careport.js`, asked for with a nation's first battle, beside the
kits that draw its units; `game/parts/js/2026-12-26-ca-battle-popup.js` says when it opens.
The war channel (#847, docs/ca-channel.md) is `game/lazy/cachan.js`, asked for when a channel is opened or the War Room is
shown with one; `game/parts/js/2026-12-31-ca-channel.js` follows the channels and puts their tabs into the chat drawer.
Spies in the fog of war (#853, docs/ca-spies.md) are a part alone, `game/parts/js/2026-12-26-ca-spies.js`: the limit on hostile
missions and the server's file on the Intelligence page.
Orders for units (#819, docs/ca-orders.md) are two: `game/lazy/caordercore.js`, the rules, written from
`functions/ca-order-core.js` by `node tools/ca-order-lazy.mjs`, and `game/lazy/caorders.js`, the section on the Cities page.
Refits (#821, docs/ca-refits.md) are two as well: `game/lazy/carefitcore.js`, the rules, written from
`functions/ca-refit-core.js` by `node tools/ca-refit-lazy.mjs`, and `game/lazy/carefits.js`, what the divisions' cards show
of them. The drill (#805, docs/ca-drills.md) has its rules in `game/lazy/cadrillcore.js`, written from
`functions/ca-drill-core.js` by `node tools/ca-drill-lazy.mjs`; `cadivs.js` draws it.
The pictures of the Research Lab and of the embassies are `game/lazy/labart.js` (docs/research.md) and
`game/lazy/embart.js` (docs/embassies.md), which draws with the first one's pieces and so asks for it too.
A region's symbols (docs/region-symbols.md) are `game/lazy/regsym.js`: 64 drawings, the ballot, the suggestions and the
chat's cards.
Which picture goes with which edict is `game/lazy/edpics.js` (docs/edict-pictures.md), written from
`tools/edict-pics/edicts.txt` by `node tools/edict-pics.mjs` (never edit it by hand); the Edicts page asks for it.
A casus belli (#840, docs/ca-casus.md) is two: `game/lazy/cacasuscore.js`, the rules, written from
`functions/ca-casus-core.js` by `node tools/ca-casus-lazy.mjs`, and `game/lazy/cacasus.js`, the form, the pop-up and the
war box. A war begun without one (#843, docs/ca-undeclared.md) adds `game/lazy/caundecl.js`, the warning and its countdown.
The brush of the World map's Claim and Plan tools and of land deals (docs/picking-hexes.md) is `game/lazy/pickmany.js`.
The war either leads to (#844, docs/ca-wars.md) has `game/lazy/cawar.js`, the score, the end and the peace card.
A ceasefire in it (#845, docs/ca-ceasefires.md) has `game/lazy/cacease.js`, the box's part and its two forms. The two windows of a
peace offered by a card (#848, docs/ca-cards.md) are `game/lazy/cacards.js`; `game/parts/js/2027-01-03-ca-cards.js` keeps the rest.
Muster Day's question, keep your army or stand it down (#809, docs/ca-stand.md), is `game/lazy/castand.js`, asked for by a mustered
nation at its first visit.

The War Room (#861, docs/ca-war-room.md) is `game/lazy/cawarroom.js`, asked for when the page at `#war` is opened where Citadel Ares 1 is on,
with the pages of the divisions beside it. A page that is in the menu only while a test holds goes on `NAV_WHEN`
(`game/parts/js/0380-round-11.js`): `NAV_WHEN.push([view, label, test])`, with its icon, its words and its group.
The Armed Forces page (#806, docs/ca-army.md) is `game/lazy/caarmy.js`, asked for when `#army` is opened where Citadel Ares 1 is on, with the
divisions' pages and `game/lazy/castrcore.js`, the strength formula, written from `functions/ca-strength-core.js` by
`node tools/ca-strength-lazy.mjs`.
Upkeep and base morale (#804, docs/ca-upkeep.md) are two: `game/lazy/caupkeepcore.js`, the rules, written from
`functions/ca-upkeep-core.js` by `node tools/ca-upkeep-lazy.mjs`, and `game/lazy/caupkeep.js`, the section on the Cities page and a base's
morale on its card; `game/parts/js/2027-01-07-ca-upkeep.js` charges the stock.
What a nation can lose at most (#849, docs/ca-caps.md) has `game/lazy/cacapcore.js`, the rules, written from
`functions/ca-cap-core.js` by `node tools/ca-cap-lazy.mjs`; `game/parts/js/2027-01-06-ca-caps.js` asks for it with the War Room.

```
game/lazy/<name>.js                       the page's own code (a lowercase name, digits and single dashes)
  → build.py → /assets/lazy-<name>.<hash>.js   long-cached; the service worker keeps it once a browser has used it
game/parts/js/1250-lazy-pages.js          the loader: LZ_URL (the addresses, written by the build), LZ_API, lzMod, lzWait
```

**The file** registers one function under its own name. The game is one function, so the file cannot see the game's
names: it gets, as one object `G`, the game's own state and functions it may use, and names them in one line.

```js
(window.EdictumLazy || (window.EdictumLazy = {})).atlas = function (G) {
  'use strict';
  const { S, esc, render } = G;
  document.addEventListener('click', e => { /* the page's own buttons */ });
  return { view() { return `<h1 class="display">Atlas</h1>…`; } };
};
```

**The game** lends it those, beside the code that draws the page, and asks for the module where the page is drawn:

```js
LZ_API.atlas=()=>({S,esc,render});                 // an object's keys survive minification; the game's names do not
VIEWS_EXT.atlas=()=>{const m=lzMod('atlas');if(m)return m.view();return lzWait('atlas','the atlas');};
```

- `lzMod(name)` is the module once it has arrived, or `null`. The first call fetches the file, once per page load, and
  the page is drawn again when it arrives. Files that arrive together share one redraw (`lzDraw`): at once when nothing
  else is under way, otherwise after the last of them, or 0.3 s after the first. Code that waits for a file must not call
  `render()` for it as well: `lzDraw()` if it needs the page drawn.
- `lzWait(name, label)` is what the page shows meanwhile ("Loading the atlas…"), and, if the download failed, the
  message with a **Try again** button. Nothing is fetched again until it is pressed.
- **Keep in the game what must work before the page is opened**: a save hook, a menu entry, the button that opens the
  page, the check of who may see it. Only the page's own drawing and actions move to the file. The tester tools keep
  their grants, the portal row's button, the banner's button and the menu entry in
  `game/parts/js/2026-12-11-reach-tester-tools.js`.
- A lazy file is checked by the build (it must register under its own name) and by `test/lazy-pages.test.mjs`: every
  file parses on its own, every name the game lends to has a file and the other way round, and every name a file
  takes from `G` is one the game lends. It also reads each file for names that are neither its own, nor taken from `G`,
  nor the browser's: such a name is "not defined" on the player's page, and only once the line that reads it runs. A
  page's own behaviour is tested from the file alone, with a stand-in `G`.
- A drawing (a picture, a big table of data) that only the page needs goes in the same file, or in `src/` as its own
  asset, as the Office's pictures do.

## Lazy sections: code the build moves into a lazy page

A lazy page is written as a file of its own. A **lazy section** stays in its part, as written, where its tests read it,
and the build moves it out of `game.js` (since 19 December 2026: the staff pages, about 97 KB brotli of the start-up
total). Mark it with two comments, each between two statements of the game:

```js
/*@lazy staff*/
const DESK={…};
/*@lazy-view*/                                // the next function draws a page the rest of the game asks for
function bgaView(){ … }
document.addEventListener('click',e=>{ … });  // the page's own buttons
/*@lazy-end*/
```

and, in a part's styles, `/*@lazy staff*/ … /*@lazy-end*/` around rules only those pages use. `scripts/lazy-split.mjs`
(run by `build.py`, `lazy_sections`) then works out the rest:

- **What moves**: the section's declarations, its listeners (`addEventListener`, `setInterval`) and any other statement
  that, as the game starts, touches only the section's own names (`DK_VIEWS.splice(…)`, `bgaView=(f=>…)(bgaView)`).
- **What stays**: anything the rest of the game uses, with everything it needs, so a section marked too widely costs only
  bytes; and any statement that does its work on the game's own lists as the game starts (`VIEWS_EXT.x=…`,
  `ADM_VIEWS.push(…)`, `shell=(f=>…)(shell)`, a probe: a statement that names `EDICTUM_PROBE` never moves, since
  a browser test reads it as soon as the page is up; players do not download it either, see below). A function marked `/*@lazy-view*/` is the one exception: the game
  keeps a stand-in of the same name that draws the page from the file once it is in, and "Loading…" (`lzWait`) until
  then. A page marked so that something else in the game needs (or writes) fails the build, saying what.
- **The file**, `assets/lazy-<name>.<hash>.js`: the moved statements as written, given the game's names they use as one
  object read when it arrives (the lend, `LZ_API.<name>`, which the build writes just after `LZ_API` itself, since a page
  that opens on `#help` is drawn before the script ends); a name the
  game assigns again as it runs is read through that object every time. Its styles go in with it, added to the page as
  it arrives. The build prints what moved: `build.py: lazy section staff: … statements …`.
- **When it loads**: when a page draws one of its stand-ins, like any lazy page. The staff section also loads as soon as a
  tab knows it is a staff member's (`2026-12-19-staff-lazy.js`, as each page is drawn), so the portal's own buttons
  that the rest of the game draws (the menu's folds and pins, a Take it in the chat) work from the start. The section
  `after` loads for every player as soon as the game runs (`AT_START` in `scripts/lazy-split.mjs`: the build adds
  `lzLoad("after")` at the end of the game), and the page is drawn again when it arrives.
- **A dialog can wait for its file too.** The player survey (section `survey`, `1010-player-survey.js`) is asked for only
  when one is due: `svOpen` is a `/*@lazy-view*/`, so the first call fetches the file and opens nothing, and `svTick`,
  which asks every five seconds, opens the dialog at the next calm moment. Do this only where something asks again by
  itself; for a button, wait for `lzLoad(name)` and then open (the staff's preview does).
- **The default section, `after`**: the build marks it itself (`scripts/lazy-default.mjs`, which `build.py` reads the
  game through): every script part not on `game/eager-parts.txt` and without `/*@eager: <why>*/` is put between
  `/*@lazy after*/` and `/*@lazy-end*/`, all of it but the sections it marks itself. The parts as written have no such
  markers; the build checks that the markers are all it adds. Where a change goes (above) says when to opt out.

Put `/*@lazy-view*/` on a line of its own: tests find a function by `\nfunction name(`.

**How to play is such a section, `help`** (25 December 2026), and gathers itself. Its topics are added from some
eighty places all over the parts (`HELP_EXT.push(…)`, `HELP_SUM.x=…`), so none of them is marked: the splitter knows the
section by name (`GATHERS`), and a statement anywhere in the game that, as it starts, touches only the guide's own
names goes into the guide's file with it, as do the functions only the guide uses. Write a topic as you always did,
beside the feature it explains; docs/help.md says what else a topic needs (a chapter, a line, In short). Three things to
know:

- **A topic's text is a function that calls yours**: `body:n=>myHelp(n)`, not `body:myHelp`. Naming the function there
  reads it as the game starts, and then it, the topic and the whole list stay in the game. The build's report lists such
  statements (`stuck`), and `test/help-on-demand.test.mjs` fails on one, with its line.
- **Code outside the guide that reads it waits for it**: `helpReady(then)` gives whether the guide is in, fetches it if
  not, and calls `then` when it arrives. The "?" beside a page's title (`HELP_FOR`) and the game
  words (`GLOSS`) stay in the game and need only the topic's title: `HELP_T.<key>='…'`, where it is not in `HELP_SECS`.
- **The file is fetched** when How to play is opened, a link to a topic is followed, the game's search is opened, or a
  chat shows a topic's card or `/help` is typed in it; an admin's Help queries that name a topic fetch it too.

### Pages marked one by one: `/*@lazy-page pages*/`

Most of `game.js` is the pages' own code, written in numbered parts that hold many things at once, so no section can be
drawn around it. Since 1 January 2027 one mark is enough, on a line of its own before the function that draws the page,
outside any section:

```js
/*@lazy-page pages*/
function museumView(now){ … }
```

The function goes into the file `assets/lazy-pages.<hash>.js`, and with it **everything that only pages marked this way
use**, wherever it is written: their helpers, their lists with what is added to them, and the wrappers of the page
(`museumView=(f=>…)(museumView)`), those in the default section too. `scripts/lazy-split.mjs` works out what that is
(what nothing else in the game reaches), and then checks it as it checks any section. The game keeps a
stand-in of the page. Twenty-two pages are marked: the Museum, Intelligence, the Daily Dispatch, Space, the Foreign
Exchange, the development posts, the community board, bug reports, the five wonders' pages, the Chronicle, the Certamen,
the Christmas calendar, Research, the Council, an alliance's page, the Colloquium, the Almanac and the page for a nation
that comes back: 614 KB as written, about 150 KB brotli off `game.js`.

- **New code for such a page goes with it by itself**, so it no longer counts towards `game.js`'s 3,000 KB. That ends where
  something else uses it: a helper a second page in the game calls, or a name a test's window (`EDICTUM_PROBE`) mentions,
  stays in the game.
- **When it loads**: for every player, quietly, once `after` and whatever else the first page asked for is in
  (`lzSoon`). Its arrival draws nothing again unless a page waits for it. A page opened sooner, or by its address,
  fetches it at once and says "Loading…" until it is drawn; a quiet failure is tried again when a page is opened. The
  service worker keeps the file, so a returning player has it at once and offline.
- **Listeners stay** in the game, and with them what they call.
- **The build stops** with the reason when a marked page cannot move, mostly "it assigns X, which stays": the page
  sets a variable that other code reads. Three pages are not marked for that: the Assembly (`asmDrawn`), the Flock
  (`fkXR`) and the Shop (wrapped in 1230).
- Mark a page that few players open first, not one most see in their first minute. Another name than `pages` makes another
  file; what two such files share stays in the game, and only the names in `SOON` are fetched without being asked for.
- `test/pages-after-start.mjs` holds the file back in a browser, lets it fail, and opens every page; the list of marked pages
  is in `test/lazy-split.test.mjs`.

**A listener moves with no check**: nothing refers to it, so nothing keeps it. Keep a player's button out of a section:
a handler that serves players and staff alike (Support's tickets, a link in a development post, the board's Reply as,
the Doing column's activity, a closed region's Check again) stays outside the markers, or is split in two, as 0500's
click handler was. `test/lazy-split.test.mjs` checks the split on a small game and on the real one, and that those
handlers stay in the game. `LZ_API.staff` exists only in a built game, so the parts as written (the unit tests) keep
every page in the game.

## Lazy regions: a region's details loaded only in that region

A region's details (its description and alliances, the names of its lands, frontier and Southern Reaches, and its
computer nations with their flags, laws, quirks, letters and cities) are about 3 KB brotli each, and only a page in
that region uses them, or the World page when it opens that region. Every region but Meridian Reach is a
**lazy region** (the twelve of 19 December 2026 from the start, the 26 before them since 25 December 2026, 30 KB brotli
out of `game.js`): every page downloads only what every page shows of a region it is not in (about 0.1 KB brotli
each), and a page in one of them downloads the rest before play, from a file of its own.

```
game/parts/js/0010-known-world.js   REGIONS_EXTRA is /*REGX*/[ …the lazy regions, whole… ]/*REGX_END*/
  → build.py → scripts/split-regions.mjs
      game.js                       each lazy region with its id, name, the, short, geo, soon and cap, and its
                                    computer nations' names (nn), marked lz:1 (lz:2, Terra: no
                                    frontier and no Southern Reaches)
      /assets/regx-<id>.<hash>.js   the rest: desc, blocs, lands, frontier, south and the computer nations in full
      /assets/regn.<hash>.js        every region's computer nations in brief: id, name, motto and flag
game/parts/js/0020-forbidden-reach.js   regxFill(REG): merges the region's file in as the page decides its region
                                        regxLoad(R): loads another lazy region's file, for the World page
```

- **The Forbidden Reach is split the same way** (1 January 2027, 12 KB brotli), though it is in no list: `REGION_FR`, between
  `/*FRX*/` and `/*FRX_END*/`. Its file is `regx-forbidden.<hash>.js`, which only a page in the Reach (or an admin's that
  observes it) downloads; it is not in `regn.js`.
- **The source holds every lazy region whole**, inside the marks. Tools, tests and the server's data
  (`tools/build-civic.mjs`, `jobs/fx/world.mjs`, `scripts/bake-maps.mjs`) read them as any other region, and a debug
  build (`--no-minify`) leaves them whole in `game.js`.
- **The page loader** (`game_loader` in build.py, entries marked `'@regx'`) adds a region's file before the game only
  in a tab that shows that region, decided as it decides the map (`'@map'`): the nation's region, the one chosen for
  founding, a recruiting link's, the region observed or visited, an admin's player view. The file is needed: should it
  fail to download, the loader says so. A page whose region the loader did not foresee fetches it at once
  (`REGX_URLS`, written by the build), and without it says the files could not be downloaded.
- **What other pages read of a lazy region** is in the slim entry: the World page's cards (name, summary, climate,
  how many computer nations: `regNpcNames`), a name check against its computer nations (`npcNamesOf`), the Council
  chamber, the front page's region browser (its map comes from the region's baked map file). The World page's detail
  of a lazy region shows its summary and "Loading its computer-run nations…" until `regxLoad` has its file, then
  draws it again with the description, alliances and nations. `regGrid` reads `lz` 1 as "has a frontier and Southern
  Reaches" and 2 as "has neither"; `split-regions.mjs` refuses a region with one of the two. A field it does not know stops the build, so add
  a new region field to its `LEAN` or `LAZY` list (`rp`, the mark of a region for roleplay, is a lean one: `regRpChip`).
- **What two pages show of every region's nations** (the Moon's and Mars's landmarks, and the flags of the computer
  nations Par Pari meets) comes from `regnOf(R)`: the region's own list when it is whole, else the nations in brief,
  `regn.<hash>.js` (8 KB brotli), fetched the first time either page asks. It is null until the file is in; the page is
  then drawn again. Read another region's nations through it, never through `R.npcs`.
- **The Moon's landmarks** are those of the first `REGX_AT` (27) regions' computer nations only, so the Moon looks the
  same from every region.
- **A new region** goes inside the marks too (they stay last in `REGIONS_EXTRA`: the Council's back row and the Moon's
  landmarks count on the first 27 regions keeping their places).
- **Tests**: `test/lazy-regions.test.mjs` (the split, the fill and the load, the loader's choice, map sizes, the
  rules, the chamber) and `test/lazy-regions-page.mjs` (a browser on the built site: which files each page downloads,
  every list of regions, the World page's load).

## The players' file and the tests' file

The browser tests look into the game through windows such as this one, which do nothing in a player's browser:

    if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.late=()=>({L:lteX(),lteOn});}catch(e){}

There are more than 160 of them, so the build makes two files of the finished script (25 December 2026):

- **`assets/game.<hash>.js`** is what every player downloads. `scripts/test-windows.mjs` (run by `build.py`,
  `players_game`) has taken the windows out, and the functions that only they used.
- **`assets/game-test.<hash>.js`** is the same script with the windows in it. The page's loader takes it instead of the
  players' file where `window.EDICTUM_PROBE` is a function before the page loads (`addInitScript` in a browser test,
  `jobs/stats/*.mjs`), and nowhere else. It is served with the rest of the build, but no player's page asks for it: the
  service worker does not keep it and `scripts/bundle-size.mjs` does not count it.

The cut is the last thing done to the script before it is minified, so all other files (the lazy ones, the texts, the
maps) are one and the same for both, and the two scripts differ in nothing but the windows.

- **Write a window in exactly that form**: an `if` whose test starts with `typeof window.EDICTUM_PROBE==='function'`,
  without an `else` and without a `var` inside. More conditions may follow after `&&`. Any other mention of the name
  outside a comment stops the build with the line it is on.
- **Nothing in a window may be needed by a player.** What a window does, a player never gets.
- **`test/players-game.mjs`** plays the players' file: it sets nothing, founds a nation and opens every page. A new page
  that is in the menu is opened by itself; add one that is not to its list.
- A test that blocks, holds or replaces the game's file means `game-test.` (`/\/assets\/game(-test)?\./` for either).
- A debug build (`--no-minify`) has one file, with the windows.

## Story text after the first page

Since 19 December 2026 the edicts' text and the stories' letters no longer load before play (start-up ideas 1 and 2).
`scripts/split-content.mjs` takes text out of the content catalogues (its `CATALOGS` list) and puts it in one of three
kinds of file. Since 20 December 2026 (start-up ideas, round two) a text goes if it has 80 characters or more, or 30 or
more with a space in it (`movable`): prose goes, and a one-word value such as an id, a key, a colour or an address stays
where code can match it. The same round added 16 tables that are mostly words rather than edicts (`TEXT_TABLES`:
`POLICIES`, `GV_BRIEF`, `RS_DATA`, `COL_SETS`, `CX_EVENTS`, `TUT_LISTS`, the help and tutorial summaries and others),
which took about 144 KB off `game.js`.

Since 24 December 2026 the code hands a table's texts out in order. Only the table's first text says its number,
`__edictumAt(1615)`; each one after it is `__edictumNext()`, the next number. The 38,000 numbers it used to write out only
counted up, and were 79 KB of `game.js`. This is right only for a text that is read once, in the order it is written. So a
text inside a condition, a `&&`, a `?.` or a class, or in a table that is not a statement of the game's own function, keeps
its number (`__edictumTexts[1615]`), and every table starts from a number of its own. Nothing in the game's parts changes;
`test/content.test.mjs` compares every table of the real game as the source has it and as the built code makes it.

| File | What | When it loads |
|---|---|---|
| `texts.<hash>.js` | the regions' and computer nations' texts (`CORE`: `REGIONS_EXTRA`, `NPCS_MER`, `NPC_VOICE`, `NPC_CULTURE`, `NPC_CITY_DEF`), about 14 KB | before the game, as all text did until then |
| `content.<hash>.js` | every other catalogue: the edicts, about 1.1 MB | as soon as the game runs |
| `story-ws`, `story-mc`, `story-xm`, `story-nu.<hash>.js` | Willow Street, Mission Control, the Christmas letters, Nobody United (`STORIES`) | the first time one of the story's texts reaches the page |

Until its file is in, a text is a placeholder: U+2063, the text's number in eight zero-width digits, U+2063. It shows as
nothing, and a copy of it is still a placeholder. `game/parts/js/0005-late-texts.js` loads the files and, when one
arrives, swaps every placeholder for its text. It does this in the places the build lists (`__edictumRoots`: the
catalogues, every top-level binding their start-up code puts values into, and `S`), on the page and in values held back
from storage. Then it draws the page again: at once if a text could not be put in its place or the page is in French or
Spanish, otherwise with the next drawing, at most a few seconds later (`lteDraw`). While the page waits for a file, a small "Loading text…" note shows, and an
open edict says its text is loading instead of offering motions with nothing written on them.

What this means for new code:

- **A new catalogue:** add it to `CATALOGS` as before. It loads after start unless it is also in `CORE`. Put it in `CORE`
  only if the front page or the game's set-up reads its text, because `CORE` is start-up weight. A new story with letters
  of its own can get a file of its own in `STORIES`.
- **Not every big table of strings is text.** `TEXT_TABLES` leaves out `COL_G` (the collections' SVG glyphs, which
  `colGlyph()` fills with colours and keeps in a memo: a placeholder kept there came back as `fill="$b"`) and `FKW`
  (lines of the form `key|text` that code splits on `|` and caches). Leave out a table whose strings code takes apart,
  fills and keeps, or matches before drawing; `npm run test:late-texts` counts unfilled `{N}`-style words and `="$b"`
  colours, so a memo like that fails it.
- **Read a catalogue's text when you draw, not while the game sets itself up.** Code that copies a text into another
  top-level value at start-up is fine: the build lists that value, and the swap fixes the copy. Code that works on the
  text at start-up (a test of it such as `NB_RE.test(is.q)`, a template filled from it with `fill`, `.length`, a key
  made from it) sees the placeholder, not the text, and the swap cannot mend its answer. Run such code again once the
  text is in, with `lteAfter('main', f)`: it calls `f` at once if the text is already in, and otherwise when it
  arrives, before the page is drawn again. Or have the code wait for it with `lteReady('main')`. For example, the edicts
  that need a neighbour (`nbx`) are marked again, the computer nations take no law, and the desk deals no new edict
  until the text is in. A function that tests lift out of the game on its own should use
  `typeof lteReady==='function'&&…`.
- `npm run test:late-texts` loads the same nation twice: once with the text in before the game, and once with it held
  back while every page is visited. Once all text is in, it checks that no top-level value holds a placeholder, that no
  template is left unfilled, and that the edicts and the computer nations are the same both ways. It uses an audit build
  (`LATE_AUDIT=1 python build.py`), which lists every top-level binding and logs, when the text arrives, how many
  placeholders each held (`late texts: swapped in …` in the console). It also names any text the page had to mend
  in place (`late texts: healed on the page …`).
- **Nothing with a placeholder is stored.** A save of the nation that would carry one (`flushRemote`) and a
  localStorage or sessionStorage value that holds one wait until the text is in. Text numbers change from build to
  build, so a stored placeholder could come back as another text. The computer nations' laws kept in IndexedDB are the
  exception: they are kept under the build's own key, so a placeholder there names the same text.
- **A browser test that reads text straight from the game** (`EDICTUM_PROBE`) should first wait for
  `window.__edictum.lateAll()`. A test that reads the page can wait for the text as it would for anything else.
- **A debug build** (`--no-minify`) does not split the text, so it has no placeholders.

`scripts/bundle-size.mjs` counts `texts.js` in the start-up total, not `content.js` or the stories. It still watches
`content.js`, because every player downloads it soon after play starts.

## Reading the game from a script or a test

```js
import { gameSource } from '../game/source.mjs';   // the whole page, as game/edictum.html was
const game = gameSource();
```

In Python: `import build; build.game_source()`.

**Never read `game/edictum.html` itself.** `scripts/game-readers.mjs --check` (run by the test) fails on any code that
does. `node scripts/game-readers.mjs` rewrites such readers.

To have the page as one file, for a person or a tool that wants a path:

```
npm run game:join                         (writes game/edictum.html, git-ignored)
python build.py --game game/edictum.html  (builds a page you give it instead of the parts)
```

## A branch from before the split

Such a branch still changes `game/edictum.html`. Merging main then stops with
`CONFLICT (modify/delete): game/edictum.html`. To finish the merge:

```
git merge origin/main
node scripts/game-port.mjs
git commit
```

`game-port.mjs` does three things:

1. A three-way merge of the whole page: the common ancestor's `game/edictum.html`, the branch's own, and main's
   parts joined.
2. It cuts the result where main's parts are cut, moving each cut past the lines the branch changed. Main's file
   names stay, and each change lands in the part it belongs to. Lines added just before a part's first line go to the
   part before it, at the end of the earlier section.
3. It removes `game/edictum.html` and stages the parts.

If the merge has real conflicts, it names the parts that hold the `<<<<<<<` markers. Resolve them there, then
`git add` and commit.

## Cutting again

`node scripts/game-split.mjs --from <page.html>` cuts a whole page into parts, replacing all of them. It is
deterministic and checks that the parts join back to the page byte for byte. It cuts:

- the stylesheet only between top-level rules;
- the script only between two top-level statements, preferably at a section's heading
  (`/* ───────── simulation ───────── */`), at roughly 600–3,000 lines a part;
- and names each part after its first heading.

Cutting again renames parts, so every open branch would have to port. Do it only when the parts have drifted far
from a sensible size.
