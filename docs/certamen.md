# Certamen

The weekly competition of every region together. It replaced the monthly flag competition in December 2026: November 2026 was the only monthly one, and the flag now competes in Vexillum, one week a season.

## The calendar

One edition a week, in seasons of seven, one category a week. All times are UTC.

| When | What |
| --- | --- |
| Saturday 12:00 | entries open |
| Wednesday 00:00 | entries close, voting opens (the gallery goes public) |
| Saturday 00:00 | voting closes, the results are published |
| Saturday 12:00 | the next edition opens |

Edition I opened on Saturday 5 December 2026 at 12:00 (`CT.START`). The menu calls the page "Certamen (Contest)", as it calls the Colloquium "Colloquium (AMA)". Editions are numbered for good (Edition IV) and within their season (Season I, Week IV).

Season I runs in this order: Sedes Potestatis (seat of power, the office), Scutum (arms), Vexillum (flag), Scriptura (script), Moneta (banknote), Persona (portrait), Diploma (passport). Each season after that is Season I's order with one or two swaps of neighbours. The swaps are picked from the season's number, never repeat the season before, and never put the same category in two weeks running across a season's turn (`ctSeasonOrder`).

The plan is stored in `certamenPlan/main` and filled ahead: the season after the current one always exists. Once written, a season never changes by itself. An admin may reorder the weeks that have not opened, from the admin portal (Game content › Certamen) or with `ctPlanEdit`. Every category stays once a season, and no category comes two weeks running. An edition already announced follows the change.

To add a category later, add it at the end of `CT.CATS` and `CT_KEYS` in `functions/certamen-core.js`, and of `CT_RULES`, `CT_KEYS`, `CT_CAT` and `ctDraw` in the game. Seasons already written keep their seven.

## Where things live

- `functions/certamen-core.js`: the rules, with no Firebase in them. It holds the calendar, the seasons, what an entry keeps, the masked copy, the ballot, the places and the staff's marks.
- `functions/certamen.js`: the civic ops and the state in Firestore.
- `functions/home-live.js`: runs `ctTick` every five minutes, so each edition moves on with nobody online. Every `ctState` request also moves on whatever is due, which covers the staging project, where the schedule is off.
- `game/edictum.html`, section "Certamen": the page (view `certamen`, under Abroad), the prizes, the laurel, the menu mark and bell, help, achievements (category `cert`) and the staff's page (`admin-certamen`).

### Firestore

| Path | Who reads | What |
| --- | --- | --- |
| `certamenPlan/main` | everyone | `{s: {season: {e: first edition, c: [category a week]}}}` |
| `certamen/{e}` | everyone | `{e, s, w, c, open, close, end, st, n, pub?, res?, hw?, cx?, ann?}` (`ann`: when the region chats were told) |
| `rchat/{reg}/chat/certamen<e, 12 digits>` | the region | the announcement: `{a 'certamen', nm 'Certamen', x, t, exp, st 'admin', tm, sys 'ct', c, e}` |
| `certamen/{e}/gallery/{eid}` | everyone, once `pub == 1` | `{k: place in the shuffle, d: masked copy, c}` |
| `certamen/{e}/hall/{eid}` | everyone | written with the results: `{u, nm, rg, d, o, v, pl, t}` |
| `certamen/{e}/entries/{eid}` | server | `{u, nm, rg, d: the copy, o: the choice, t, k, rp?}` |
| `certamen/{e}/mine/{uid}` | server | `{e: the player's entry}` |
| `certamen/{e}/ballots/{uid}` | server | `{v: [entry ids], t, f: when the voter's nation was founded, rp?}` |
| `certamen/{e}/reps/{eid~uid}` | server | a report `{e, by, why, note, t}` |
| `ctTest/clock` | server | `{skew}`, honoured in the emulators only |

`st` is one of `scheduled`, `entries`, `voting`, `finalising`, `results`, `archived` or `cancelled`. The phase a player sees comes from the clock (`ctPhase`). The summary's `st` only adds whether the results are out, and whether the edition was cancelled. An edition is archived once the one after it has results.

## The announcement

When an edition opens for entries, every region's chat gets one short line: the edition, the category in its own words (`CT_ANN` in `functions/certamen-core.js`), and when entries close. For example: "Certamen, Edition II. Scutum is open: enter your coat of arms. Entries close on Wednesday 16 December at 00:00 UTC."

- `ctDue` writes it (`announce` in `functions/certamen.js`) in the transaction that sets the summary's `ann`, under one id in every region (`ctAnnId`). So an edition is told once, however many requests run at the time.
- A cancelled edition is not told. If an admin puts it back on while entries run, it is told then.
- The game draws the line (`ctAnnHtml`, chat `sys 'ct'`) with the category's icon and colour (`CT_ICON`, `.ct-ann-<category>`). It shows how the edition stands now: entries close at a time, voting open until a time, or results out. A link opens the page.
- A game from before draws it as an Edictum team line with the words. Staff can remove it from a region like any line.
- In the emulators, editions are announced only when a test asks (`ctTest/clock {ann: 1}`), so other suites' chats stay as they expect.

## Entries

Any nation enters with `ctEnter`, during entries only: a guest nation too (owner, 5 Dec). The server takes a copy of the parts of the nation's own save that draw the design (`CT_KEYS`). No picture is stored, and nothing about the account or the nation's state goes in. The page sends any pending save first (`flushNow`), so the copy is the design as it stands. Entering again replaces the copy. `ctWithdraw` takes the entry out. Once voting opens the entry is sealed.

- **Sedes:** any office. The nation may enter its own office (`n.ofc`, which the crimson edict builds from five rooms fit for its government) or a room for Certamen (`n.cto {r, d?}`).
  - The room for Certamen is any of the thirteen rooms (`CT_ROOMS`), decorated in Redecorate for the competition alone (`ofeOpenCt`, saved to `n.cto`, never to the office). Every nation has the same rooms to work with, and a nation without an office yet can enter too.
  - The entry's choice `o` is `own` or `ct`. When the nation has only one of the two, that one is entered (`ctOffice`), and the entry keeps which it was.
  - The six achievement sets stay locked to those who earned them: saving leaves locked pieces out, and only the office sets' six achievements are kept in the copy. The pieces an edict's answer gave (`ofu`) are kept whole, so the gallery draws them.
- **Vexillum:** needs a flag.
- **Moneta:** the player chooses a note (`o`: an index into `CU_DENOMS`, default 10).
- **Persona:** the player chooses the head of government (`l`) or a minister (`m:<portfolio>`).
- **Diploma:** keeps the passport's design (`c g s ds hs cr`), never the stamps collected or anything from the account.

**Shop pieces** (20 Dec 2026). A copy that holds `cz` also carries `_sh`: the Shop pieces of the save's `cz.u` that the shop's own list confirms (`finery/{uid}` `c`, read in the same transaction; `ctShop`). The save's `cz.u` is written by the player's game, so it cannot vouch for a Shop piece. A game drawing an entry has no player to look up either: the gallery is anonymous and from every region.
- The game draws an entry's Shop pieces from `_sh` alone (`CT_SH`, a wrapper on `czHolds` for the stand-in nations `ctStub` makes). Before this, the Shop check found no player for a stand-in and dropped every Shop piece, the Bestiary dragons on a coat of arms among them, in the preview and in the gallery.
- A copy taken before 20 Dec has no `_sh` and shows the Shop pieces its save listed (`cz.u`), so Scutum's entries from Edition III kept their pieces without re-entering.
- The preview of one's own design vouches with the player's own shop (`ctShLocal`, `shopHeld`), as the server will. `ctSame` leaves `_sh` out: it is the server's word on what is held, not part of the design.

The gallery copy is masked (`ctMask`): the name, ruler, leader, capital, demonym and pretitle become neutral words (Civitas, Civis, Caput, Civitan). A design that is itself recognisable, such as one's own flag in Vexillum, cannot be hidden. Masking keeps what the names seed: the leader's face (`rpt.s`) and the passport's default look (`_pph`, the hash of the real name, read by `ppDefault`).

## Voting

Every nation at least a day old may vote with `ctVote`, a guest nation too (owner, 5 Dec). A guest's ballot is marked `g: 1` for the staff's marks. A ballot is up to 3 distinct entries, never the voter's own, each worth one vote. The Chancery Club adds nothing. A ballot is saved whole on every change and can be changed until voting closes; an empty ballot takes the votes back. The gallery is read straight from Firestore, up to 120 entries at a time (`CT_POOL`), from a start point of the voter's own onward by each entry's random `k`, wrapping round. Each batch is then shuffled by a hash of the voter, the edition and the entry, and shown 24 at a time. So the order is random for every voter, and the same at each visit (owner, 23 December 2026; before, every voter went round the same circle from a point of their own). The hall behind the podium comes 48 at a time, by votes. The page after a page starts after a value (`data().k`) or after a document `get()` gave (`startAfter` in `src/shim.js`): the game's documents are wrapped and have no `get()` of their own, which until 23 December 2026 stopped the gallery at its first full page. No total is visible before the results.

Voters can report an entry (`ctReport`: hate, copy, personal details, other). A voter may report up to 20 entries an edition.

## Results and prizes

When voting closes, `ctFinal` counts the votes. An entry needs at least one vote to place, and equal votes share a place and its prize (1, 1, 3). The server publishes `res` once, then grants every first place 7 days of the Chancery Club. That grant is `shopPrize/{uid}.d7['ct-<e>']`, queued after any membership like the won months, and given once whoever calls. Last, it writes the hall. Every step can be taken again if one is cut short.

- **First place:** 300 goods and 7 Club days.
- **Second place:** 150 goods.
- **Third place:** 75 goods.

The goods are added by each podium nation's own game, once, from the public podium (`n.ctp: ['E/place']`), as the flag competition did.

The winners wear a laurel beside their flag until the next results. Every podium hangs in the Hall of Champions.

## Moderation

The staff page (Admin portal › Events › Certamen) shows each edition's entries with their nations, live votes, reports and marks:

- **Young voters:** half an entry's votes or more come from nations founded less than three days before voting.
- **Lone ballots:** half its votes or more come from ballots that voted for nothing else.
- **Guest voters:** half its votes or more come from guest nations, with no sign-in linked. A guest account costs nothing to make, so this is the mark to watch for ballot stuffing.

Staff can take an entry out before the results (`ctRemove`, audited as `certamen_remove`) or dismiss its reports (`ctDismiss`). Admins can cancel the current edition or one of the next eight (`ctCancel`). A cancelled edition gives no prizes, and the calendar goes on. Admins can put a cancelled edition back on while its time lasts.

A closed account or a removed nation leaves an open edition, and its ballots and reports go (`ctForget`). The halls forget its name through `fcForget` (`functions/flagcomp-forget.js`).

## The monthly flag competition

The flag competition ran once a month for every region together, and only once: November 2026. Certamen took its place, and the flag now competes in Vexillum. On 12 December 2026 the monthly competition was removed: its page, the civic ops `fc*`, its rules, its letters, the daily-desk task, the bell, the menu mark, the Hall of Flags, the champion's rosette and the staff page (Admin portal › Game content › Flag competition) are gone. Every way to its page (a link, a notice, an old `#flagcomp` address) lands on Certamen (`VIEW_MOVED`).

What nations earned stays, in the game's section "the flag competition, retired":

- the land credits for judging (`n.fcl`, ten at most), still counted by `landEarned` and `earnedAt`;
- its 19 achievements (category `flag`), with the records they read (`n.fcp`, `n.fce`, `n.fca`, `n.fcd` and the tallies). They are marked `old`: the Achievements page lists them only for a nation that holds one, and the search and the help count leave them out for the rest;
- the Club month the November winner was given (`shopPrize/{uid}.m`, counted by the shop's `entitlement` as `prizes`).

Its records stay in Firestore, server only (no rule matches `flagc/…` or `fcDraft/…` any more). A closed account or a removed nation still leaves them: `fcForget` (`functions/flagcomp-forget.js`) deletes its scores, reports and draft and blanks its uid and name in November's entries, the podium and every hall, Certamen's included.

## Tests

- `test/certamen.test.mjs` (in `test:fx`): the rules, and the page's copies of them.
- `npm run test:certamen`: the server against the emulators. It covers a whole edition, an edition nobody visited, staff removal, cancelling, reordering and the region chats' announcement.
- `npm run test:certamen-e2e`: a season of seven editions in the browser, each announced in the region chat with its own icon. `CT_SHOTS=<folder>` keeps a picture of every category.
- `test/rules.test.mjs`: who reads what.
