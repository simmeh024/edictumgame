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
| `rules` | What the server holds a save to. Never sent to a page |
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

All but the last are in the real world's database, whoever calls. No rule in `firestore.rules` or `firestore.forbidden.rules`
names any of them, so no page reads or writes them, an admin's included (`test/server-pages-rules.test.mjs`).

## The way to a page

1. The game asks (`civic` op `spAsk {p}`), and is given an address: `/sp/<43 random characters>.js`.
2. `spgLoad` (`game/parts/js/2026-12-27-server-pages.js`) loads it like a lazy page.
3. The project's one public web function (`paddle`, `functions/shop.js`) takes the address out of the store and answers it,
   once, within five minutes, with `no-store`. After that it is a 404.

It has to be an address of the game's own site: the page's content policy allows scripts from nowhere else.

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
