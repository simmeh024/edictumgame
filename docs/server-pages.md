# Pages kept on the server

Since 27 December 2026. Most of the game's code is one script that every player downloads, and a page few open is a
[lazy page](game-source.md), a file of its own. Both can be read by anyone, before they have reached the page, and so can
this repository. A page that must stay unread until a nation has reached it is in neither: an admin puts it on the server,
and the server hands it out itself.

What the pages hold is not written down here, in a test, in a pull request or in a commit. This file is about how they are
kept and handed out. The tests make up a pack of their own (`test/lib-server-pages.mjs`).

## Who is handed a page

A nation is handed the pages when **all** of this holds, by the server's own record of it, never by what its page says:

- its research has reached them, as the server reads its saved record (`spWhole`);
- it may act at all: not banned, not under moderation, in an open region (`eligibility`);
- the switch in the portal is on, and the version handed out says it is finished (`ready`).

Anyone else is told "There is nothing here yet.", whatever the reason.

In the Forbidden Reach a tester gets nothing. An admin's own test account (the claim `fra`, its holder still an admin) does,
with the switch off as well, once its test nation has reached them.

## The pack

One JSON file, made outside this repository:

| Field | What it is |
|:--|:--|
| `fmt` | 1 |
| `ready` | `true` once players may have it. Anything else keeps the switch off |
| `label` | A few words for the list in the portal |
| `parts` | `core`, `page` and `pics`, each a script that registers itself as a lazy page does, under `sp-core`, `sp-page` and `sp-pics` |
| `rules` | The steps, their prices, times and figures (below). Never sent to a page |
| `near` | What other players may see of it, thing by thing |

`page.view({look, core, pics})` draws the page; `look` is true when an admin looks at it in the portal.

## Where it lives

| | |
|:--|:--|
| `srvPg/live` | The switch and the version handed out |
| `srvPgVer/{v}` | Every version ever saved, with who, when and a note |
| `srvPgBit/{hash}_{i}` | A part's bytes, by what they are, so versions share pictures |
| `srvPgUp/{admin}_{i}` | A pack on its way in |
| `srvPgTk/{uid}` | A player's one-time addresses, as hashes |
| `srvPgOf/{uid}` | What a nation has done with the steps (below) |

All but the last two are in the real world's database, whoever calls. No rule in `firestore.rules` or `firestore.forbidden.rules`
names any of them, so no page reads or writes them, an admin's included (`test/server-pages-rules.test.mjs`).

## The way to a page

1. The game asks (`civic` op `spAsk {p}`), and is given an address: `/sp/<43 random characters>.js`.
2. `spgLoad` (`game/parts/js/2026-12-27-server-pages.js`) loads it like a lazy page.
3. The project's one public web function (`paddle`, `functions/shop.js`) takes the address out of the store and answers it,
   once, within five minutes, with `no-store`. After that it is a 404.

It has to be an address of the game's own site: the page's content policy allows scripts from nowhere else.

## Steps

A pack may hold **steps**: studies a nation pays for on those pages, one at a time in each track, as the National Research
Programme's are. What they are is in the pack's `rules`, checked when a version is saved (`stRulesErr`); the forms a step may
take are at the top of `functions/server-steps-core.js`: materials handed in first, one that opens alone, one that opens last,
one built in parts, one studied again and again, one that may be used once in so long with a choice.
The choice itself is made by `functions/step-picks.js` where it needs the nation as it is saved (a city of its own, a row of
places filled one by one: words go through the chat's filter there).

- The page asks `civic` op `spDo {k: 'state' | 'seen' | 'start' | 'give' | 'use' | 'note'}` (`spsDo`,
  `game/parts/js/2026-12-27-server-steps.js`), and every answer carries the whole state. Only the server writes it, by its own
  clock, for a nation it would hand the pages to. In the Forbidden Reach the times run four times as fast.
- **Credits.** A start is held against the research credits of the saved record. The server notes what it spent (`sp`), and
  the next save has spent as much more, or is made to (`rsSettle`, `owed`): `nrp.zs` is how much of it the record has counted.
- **What a step gives** goes into the record as `n.sx {f: {hook: figure}, c: {hook: choice}}`, written by the server at every
  save (`stepsSave`). A page cannot give itself any. The game reads it with `sxN(n, hook)` and `sxC(n, hook)`; hooks have plain
  names, and a hook does nothing while no nation has it.
- **Raised once.** A step may raise figures of the nation by so many points, once (`once: {figure: points}`; a row does it for
  each place filled for the first time, `use.gain`). The server says how much in all (`n.sx.o`), and the game adds what the
  record has not had yet (`sxOnce(n)`, `n.sxo`), so it is given once however often it is told.
- **Words that travel.** A pack's `near {hook: {w?, m?}}` is what others may know: `w` goes into the record beside the hook
  (`n.sx.w`, `sxW(n, hook)`), and `m` onto the region's map, once a nation has it (docs/region-marks.md).
- **Answers.** A step may bring something its nation answers (`note: [credits, …]`, one figure an answer; what a track's
  third finished step brings is under its third step). The page tells the server the answer once (`k: 'note'`), and the next
  save has the credits: `nrp.zg` is how much of what was given the record has counted.
- A save reads one document more, and only for a nation that has the whole Research Programme.

## Hooks

The game looks at a hook in `game/parts/js/2026-12-27-research-hooks.js`, or in the file named beside it. What a hook is for
stands with the pack, not here:

| Hook | Where it is looked at | Who else counts it |
|:--|:--|:--|
| `give`, `giveMax` | Technologies, for the nations beside it | – |
| `up` | Technologies, by category; whole numbers go down, never up | `rsTechRcUp` (`functions/research-rules.js`), `researchOf` (`jobs/fx/engine.mjs`) |
| `capLook` | Cities: colours | – |
| `capMood` | Cities: mood | – |
| `seats` | Cities: which, and their blocks | `CITY_BLOCKS` (`functions/step-picks.js`) |
| `busts` | A row on the Nation page | – |
| `keep` | Laws (`2026-12-27-law-hooks.js`) | – |
| `keepMd` | Laws: the mandate | – |
| `pick` | The desk, before an edict (`2026-12-27-edict-hooks.js`) | – |
| `back` | The desk, after an edict | – |
| `both` | The desk, during an edict | – |
| `far` | Expeditions and the Museum (`2026-12-27-list-hooks.js`) | – |
| `num` | The Nation page and the World page | `rankTop` (`jobs/stats/world-rank-core.mjs`), on Mondays |
| `soon` | Works under way (`rshSoonDo`) | `soonOf` for a mission (`functions/embassy-rules.js`) |

A page may also put edicts of its own on the desk: `issue(…)` makes one known, and the page's `desk(n, now)` says which are
due. They are answered like the Letters from the Laboratory, and are in no draw and no count.

## The portal

**Publishing › Pages on the server**, for admins only (`game/lazy/srvpages.js`): save a pack as a new version, look at any
version, choose which one is handed out, and the switch. Every change is in the Audit log. Making an unfinished version the
one handed out turns the switch off.

Under it are **the furthest nations**, from the Statistics page's last count: how many technologies they have, the credits
they still need, and two dates. *At that pace* is their average since the laboratory opened; *Not before* is the day at the
most any nation can earn. The page says so when the earliest of those is within twelve months.

## Tests

- `test/server-pages.test.mjs` (`test:fx`): the pack, who may, the addresses, the loader, the portal's page.
- `test/server-pages-ops.test.mjs` (`test:server-pages`): all of it against the emulators.
- `test/server-pages-rules.test.mjs` (`test:rules`): nobody reads or writes the store.
- `test/server-steps.test.mjs` (`test:fx`) and `test/server-steps-ops.test.mjs` (`test:server-steps`): the steps.
- `test/research-hooks.test.mjs` (`test:fx`): the hooks above, in the game, on the server and in the currency job.
- `test/city-hooks.test.mjs` (`test:fx`): those of cities, and the choices of `functions/step-picks.js`.
- `test/law-hooks.test.mjs` (`test:fx`): those of laws.
- `test/edict-hooks.test.mjs` (`test:fx`): those of the desk.
- `test/list-hooks.test.mjs` (`test:fx`): those of expeditions and lists.
- `test/edict-order.test.mjs` (`test:fx`): those of the desk again, on the whole game (`test/lib-game-code.mjs`).
