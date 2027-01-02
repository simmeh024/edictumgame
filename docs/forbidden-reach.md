# The Forbidden Reach (part 0 of Operation Citadel Ares)

On 8 December 2026 the owner asked for "a testing region only visible to me and open to invite". It is where the Armed
Forces update is built and tried first: Operation Citadel Ares, with Pax Aeterna and Doctrina Imperii, first released on
28 February 2027. Each small piece is its own pull request. The region was first called the Proving Grounds; the owner
renamed it **the Forbidden Reach** the same day. (The **Test Range** is something else: the in-game simulator of idea 280.)

The design is in the owner's `armed-forces-design.md`:

- section AR (ideas 334–345): the test region and the one switch;
- AT (349–352): every timer at 4×, about 40 computer nations (31 since PR 10), scenario buttons;
- AV (356–359): one switch between real and test, the go-live switch, two ways back, the cleanup;
- BF (697–703, round eleven): the role, the switcher, the Ministry's letter and the bug report.

A review on 8 December changed it:

- The Forbidden Reach **stays open after go-live** until the last part of the update ships. It is **reset, not wiped**.
- **Test nations never fade** (Quiet, Neglected, Unrest, Dormant: `FADE` in the game, `functions/fade-rules.js`).
- **Playing a linked test nation counts for the real nation's fade clock**, so testing never lets the real one decay.
- **Nothing from the Forbidden Reach may appear in, or count towards, anything real.** That covers:
  - region pickers and lists;
  - the World Ranking, statistics and the Statistics Bureau;
  - milestone tallies (the citizens and nation-count gifts) and the front page's figures (`functions/home-live.js`);
  - Certamen entries and votes, and chat outside the region;
  - referrals, and Paddle and Shop revenue.
- **Shop unlocks are free inside the Forbidden Reach only**, without Paddle, and never carry over to the real nation.

The owner's answers in round eleven:

- **35.** Yes, the Forbidden Reach gets its own Firestore database.
- **36.** Invitations are replaced by a **Forbidden Reach role** given in the admin portal. Holders get a switcher, a
  letter from The Ministry of Secret Development with the rules, and a bug report on every page (697–703).
- **37.** Yes, the owner's own test nation gets admin tools, in the Forbidden Reach only.
- **38.** Yes, testers are told the codename: Operation Citadel Ares, with Pax Aeterna and Doctrina Imperii.

And the owner's rule for building it: **"once we start building, make sure PRs only for this update get deployed to the
test region"**. Merging to `main` deploys to the live game, so every part of the update ships dark. It runs in the
Forbidden Reach and nowhere else until its part's switch is turned on (the gate is PR 2, the go-live switch PR 15).

## What the code does today

**Regions.** A region is an entry in `REGIONS_EXTRA` (or `REGION_MER`) in `game/edictum.html`. `REGIONS` lists them all,
and `REG_BY_ID` finds one by id. About fifty places walk `REGIONS`:

- the founding list (`regionsForFounding`, `regionsByAvail`) and the World page;
- the newcomer's region (`FIRST_REG`, the "Quieter regions" offer) and region counts (`RSTAT`, `sumActive`);
- the Dispatch's regions (`dspRegs`) and the Community Board's "post on every board";
- the World Assembly Council's seats, and the admin portal's region filters and overview.

The page's own region is `HOME_REG`, from the `reg` of the nation saved in this browser. Observing (`OBS`) and the admin's
player view (`PV`) pick another by id. One region is outside all of this: `REGION_FR`, the Forbidden Reach, which only
`REG_BY_ID` knows (PR 5 below). The server learns the regions from `functions/civic-data.json`, which
`tools/build-civic.mjs` writes from the game through `jobs/fx/world.mjs` (`loadWorld`, which evaluates `REGIONS_EXTRA`).
The save refuses any other region (`functions/civic.js`, `regions.has(p.reg)`), and so do the rules (`region()` in
`firestore.rules`). `regionStatus/<id>` disables a region, and a region marked `soon` (Terra) is closed until an admin
opens it. `build.py` bakes every region's map (`scripts/bake-maps.mjs`).

**Identity.** One nation per Firebase account: `nations/{uid}` (shared half), `nationx/{uid}` (private half),
`nationp/{uid}`, `summaries/{uid}`, `space/{uid}`, and dozens of collections keyed by the same uid. The rules check
`request.auth.uid == uid` (`isSelf`), and every callable identifies the caller with `identity(uid)`
(`functions/eligibility.js`). A newcomer is an anonymous guest at once. Linking Google, Discord (a custom claim, `dc`) or
an email address makes a Registered Nation (`registered()`).

**Roles.** Roles are custom claims:

- `admin`, set by `tools/admin/set-admin.mjs`;
- `mod` and `amb`, set from a player's page in the portal (Staff tools › Roles) by `setMod`/`setAmb` in
  `functions/admin.js`, which merge the account's other claims.

The rules have `isAdmin()`, `isMod()` and `isStaff()`. The callables check `req.auth.token.admin`. The game asks
`user.isOwner()` (which fetches a fresh token on every load), `isMod()` and `isAmb()`. Who is staff is public through
`staff/`, `ambassadors/` and `wikiAdmins/`.

**The admin portal.** Pages are views named `admin-…`, drawn inside `admShell` (whose menu groups are written out there)
and listed in `ADM_VIEWS`. A page added later registers its icon (`ADM_ICONS`), pushes its view onto `ADM_VIEWS` and
wraps `shell` and `go` (as Fading nations does). Its server side is an op of the existing `adminConsole` callable,
audited in `adminAudit/`. A player's page builds its role tiles in `adminRoles`; the mentor tile is added the same way
from its own section.

**Letters from offices.** An office is an entry of `OFFICES` (a name, a seal, a line for Settings › Letters), and a
source in `DM_SOURCES` gives its letters. The game writes them from what it already knows, as the Edictum Team's letters
about the Mentor Desk do (`mentorMail/`). Offices take no replies, and each can be switched off in Settings › Letters.

**The bug report.** `bugs/{id}` holds what happened, where, how often, the device line and whether a picture is
attached. The player writes it under the rules' limits. The admin portal's bug page lists reports and sets their status
(new, seen, fixed, closed). The first change to fixed writes the reporter a letter (`bugLetters/`).

**The server's clock and jobs.** `homeLive` (every 5 minutes, `functions/home-live.js`) runs the Colloquium, Certamen,
citizens and front-page ticks. `homeRegions()` walks `DATA.regions`, but `runHome` (`functions/home.js`) also reads whole
collections: nations saved since the last run, and counts and foundings over all summaries. `haaleshExileClock` runs
every minute, and carries the Forbidden Reach's own tick (every 75 seconds, PR 11). GitHub workflows run:

- the staff alerts (every 15 minutes) and letters by post (hourly);
- the currency job (daily, over `loadWorld`) and statistics (daily, every nation and account);
- the region maps (nightly, all nations grouped by region) and the riddle (weekly);
- the World Ranking (Mondays, every nation; a region the page does not know fails the whole run).

Most of these read whole collections. So do the citizens tally (`sum('pop')` over every summary), the client's
nation-count gifts (counts over every summary), the game's listener on every `space/` record, and name searches.

**The Shop.** `shop/{uid}` (the owner reads it) and `finery/{uid}` (public) are written only by `functions/shop.js`,
from Paddle's verified reports. The game holds the first in `SHOP.doc` (`shopConnect`, `shopTake`) and answers from it
(`shopOwns`, `shopVip`, `shopMember`, `shopHeld`). It judges other nations' cosmetics by `finery/` (`czHolds`). A
checkout is `shopBuy` → `src/shim.js` `Paddle.Checkout.open`, prepared by the server in `shopStep`. The rules'
`chanceryMember()` reads `shop/{uid}`.

**Guest nations and one-time links.** The server already mints custom tokens, all from the existing `accounts`
callable: guest recovery, one-time sign-in links (`functions/once.js`) and Discord sign-in. Discord moved into
`accounts` because a brand-new public function needs a Cloud Run invoker binding that the deploy's service account may
not set. So new server operations go into existing callables (`accounts`, `civic`, `adminConsole`).

**Fading.** The clock runs from the last save (`nations.ts` on the server, `updatedAt` in the game).
`fadeHold/{uid}` `{u}` stands it still until `u` (admin op `fadeHold`), and `fadeClock` counts a hold as being seen. The
warning letters and the admin's Fading list read `summaries.t` with the hold; the front page's count of a region's
active nations reads the holds as well since part 0, PR 8b (`functions/home.js heldSince`).

## Decisions

### The role is the access

The Forbidden Reach role works like the other roles. An admin ticks it on a player's page in the portal (Staff tools ›
Roles), and unticks it to take it away. There is no invitation to accept. Only a registered nation can hold it: the
test nation hangs off the player's own account, and a guest's account is lost with the browser. The role is three
things, written and removed together by the admin console (`functions/forbidden.js`):

- **the claim `fr`** on the account, merged with its other claims. The server and the database rules check it;
- **`frRole/{uid}`** `{t, name, ok?}`, the holder's own record. Only the server writes it, except one field: the
  holder stamps `ok` once, at the server's time, when they press "I understand" under the Ministry's letter.
- **its copy, `frRole/{uid}` `{t, name}` in the `forbidden` database** (PR 3), which that database's rules look for.
  Nobody but the server reads or writes it.

A token keeps its claims for up to an hour, so the record is what closes the Reach at once:

- The holder's game listens to its record (only a holder's game does: everybody else reads nothing). When the record
  goes, the page, the letter and the menu entry go too, in an open tab, and the game fetches a fresh token.
- Every op of the Reach (`frEnter` and later) checks the record as well as the claim.
- The copy in the `forbidden` database is written last when the role is given (if it cannot be written, the grant is
  undone and the admin is told to try again) and deleted first when it is taken away (if it cannot be deleted, nothing
  else changes). Its rules check the copy on every request, so a stale token opens nothing there either. Giving the
  role again mends a missing copy, and the admin portal's list of holders brings the copies up to date each time it is
  fetched: a holder without one gets it, and a copy with no role behind it is deleted. Closing an account deletes it.
- Taking the role away also disables the holder's test account and revokes its sessions (PR 6).

### Where the region's data lives: a second Firestore database (decided: yes)

Everything of the Forbidden Reach lives in a **named Firestore database, `forbidden`**, in the same project. Real
players' pages, the server's jobs and every statistic read the `(default)` database, so nothing of the Forbidden Reach
can appear in them, whatever reads them now or later. Whole-collection reads, the space listener, name searches, the
World Ranking's run and the citizens tally all stay as they are, with nothing to filter. Resetting the Forbidden Reach
means clearing that database, which cannot touch a real record. Its rules can refuse everyone but admins and test
accounts without changing a line of the real rules.

- **The page.** The compat SDK has no public call for a named database, but the modular provider behind it does:
  `app.container.getProvider('firestore').getImmediate({identifier: 'forbidden'})`, wrapped in
  `firebase.firestore.Firestore`. PR 4 built it as a prototype, `window.__edictum.frDb(app)` in `src/shim.js`: one
  instance for each app, sent to the emulators as the page's own database is, never terminated (that would take the
  app's own database with it) and with no offline cache. The browser suite `forbidden-db-page` proves it reaches the
  emulator's `forbidden` database behind its wall. PR 5 made the shim its only caller: a tab observing the Forbidden
  Reach boots with `A.fs` pointed at it (`observingFr()`), so the observer's every read is of the Reach's database. The
  game itself never calls it; PR 6 signs the test account in on its own app. Had it proved brittle, a small modular bundle (`getFirestore(app, 'forbidden')`, built by esbuild in
  `build.py`) would have been loaded for test sessions only; it was not needed.
- **The server** (PR 4). `functions/db.js` exports a `getFirestore()` that answers the database of the call it is in:
  `forbidden` when the caller's verified token carries a non-empty string claim `frt` (a test account), `(default)` for
  everyone else, and `(default)` with no caller at all (the scheduled functions, the Discord trigger, the Paddle and
  mail webhooks). The four callables (`accounts`, `adminConsole`, `civic`, `referee`) run each request in its caller's
  context (`inCaller`, AsyncLocalStorage), decided from `request.auth.token` alone, never from what the request sends.
  The fifteen modules that called the SDK's `getFirestore()` import it from there instead, and `index.js` asks for it in
  each function rather than once at load. `defaultDb()` and `frDb()` name a database outright, for the few things that
  are the real world's whoever calls (see PR 4 below). Every cache a module keeps of Firestore data is kept for each
  database (`perDb`), so what the Reach's calls read never answers a real one, nor the other way round.
- **Triggers.** A trigger listens to one database, and every trigger here listens to `(default)`. So a write in
  `forbidden` fires none: the Reach posts nothing to Discord (`discordDispatch` follows `(default)`'s `devnews/` only).
  None is added: the Reach's own tick (PR 11) does what the Reach needs of the server's jobs, and the Reach posts
  nothing to the real Discord.
- **The rules.** `tools/forbidden-rules.mjs` generates `firestore.forbidden.rules` from `firestore.rules`: every `allow`
  gains `frIn() &&`, and `region()` names `forbidden` alone. `frIn()` lets in an admin, or a test account (the claim
  `frt`, naming its holder) whose holder's copy of the role, `frRole/{holder}`, is in that database. Rules read only
  their own database, which is why the copy lives there. CI checks the file is current, as it does
  `functions/civic-data.json`. After any change to `firestore.rules`, run `node tools/forbidden-rules.mjs` and commit
  both files.
- **Deploying it.** `firebase.json` names the `(default)` database only, and `firebase.forbidden.json` names both, with
  `(default)` first. Deploy and Preview deploy the real rules as before, then the wall with
  `firebase deploy --config firebase.forbidden.json --only firestore:forbidden`. Two things about the Firebase CLI shape
  this:
  - The Firestore emulator loads no rules at all when `firebase.json` names more than one database ("does not support
    multiple databases yet"), so every emulator suite would run wide open. `firebase.json` therefore stays as it was,
    and `test/forbidden-db-rules.test.mjs` loads the wall onto the emulator's `forbidden` database itself.
  - A deploy creates the first database it is given if that database is missing (in its default location, `nam5`). With
    `(default)` first, it never creates `forbidden`.
- **The database must exist first.** Before anything is deployed, Deploy and Preview run `scripts/forbidden-db.mjs`,
  which asks Firestore for the `forbidden` database with the deploy's own service account. If it is missing, or cannot
  be checked, the workflow stops there with an error saying what to do, so nothing is half-deployed. The service account
  needs leave to read database metadata (`datastore.databases.getMetadata`). Nothing in the workflows creates a
  database.
- **Owner setup (done 8 December 2026).** The database `forbidden` exists in staging (`edictum-staging`) and live
  (`edictum-b30de`): Native mode, Standard edition, `eur3` like `(default)`. To make it again:
  Firebase console › Firestore › Add database, or
  `gcloud firestore databases create --database=forbidden --location=eur3 --type=firestore-native --project=<project>`.
  Billing is already on; a region of 30 testers costs a few cents a day.

### Test identities: a second account by custom token

Three ways were weighed:

1. **A second nation document for the same uid** (`nations/<uid>~fr`). Too much, and too easy to miss one: every rule
   that checks `isSelf(uid)` and every server path that keys by `request.auth.uid` would have to learn a second key. That
   is the referee, saves, letters, alliances, treaties, the market and about ninety modules.
2. **A second account, signed in by a custom token** (chosen). The test nation is then an ordinary nation of an
   ordinary account, and all that code works unchanged. The codebase already mints custom tokens from the `accounts`
   callable (guest recovery, one-time links, Discord), so no new function is needed.
3. Guest nations and one-time links are the machinery for 2, not an alternative.

How it works:

- **Entering.** The real account calls `accounts` op `frEnter`. It must hold the role (the claim `fr` and the record,
  with `ok` set by "I understand") and not be banned.
- **The test account.** The server makes or finds it: a random uid, kept in the server-only `frAcct/{realUid}` and
  `frOf/{testUid}`. It sets the account's claims, then returns a custom token. The claims are:
  - `frt: <realUid>`;
  - `frr: 1`, so `registered()` treats it as registered (every holder is);
  - for an admin's own test account (decision 37), `fra: 1`. That gives admin tools in the Forbidden Reach only: only
    the `forbidden` database's rules and the Reach's own ops honour it. Never the claims `admin` or `mod`.
- **The second app.** The page signs the token in on a **second Firebase app instance** (`forbidden`), so the real
  session is never signed out. Switching is a reload with a session flag; switching back needs no token. There is no
  new sign-in, as the design asks.
- **Leaving.** Taking the role away disables the test account and revokes its sessions; giving it again enables it.
  Closing the real account deletes the test account and its Forbidden Reach records.

### The ship-dark gate

One gate covers every part of the update, in the game, the server and the rules. The parts go live at different times
(the owner's round eleven put Citadel Ares 2 and 3, the Pax Aeterna stretch set and Doctrina Imperii R2 each behind
their own switch), so **each part has its own switch**.

**The parts.** A part's key is stored in the switches' document, so it never changes: a part is added, never renamed.
An issue's milestone tells its part.

| Key | Part | Milestones |
|---|---|---|
| `ca1` | Citadel Ares R1: parts 0 and 1, with the pieces moved into it | Citadel Ares 0, 1a to 1f |
| `ca2` | Citadel Ares 2: campaigns, air and sea | Citadel Ares 2 |
| `ca3` | Citadel Ares 3: intelligence and war channels | Citadel Ares 3 |
| `ca4` | Citadel Ares 4: industry, the Defence Fund and aid | Citadel Ares 4 |
| `ca5` | Citadel Ares 5: the Military Wing and Expositio Militaris | Citadel Ares 5 |
| `ca6` | Citadel Ares 6: peacetime uses, world reactions and extras | Citadel Ares 6 |
| `ca7` | Citadel Ares 7: tier waves IV to X | Citadel Ares 7 |
| `pa1` | Pax Aeterna R1: neutrality, appeals and Humanitas | Pax Aeterna R1 |
| `pas` | Pax Aeterna R1 stretch: centres, vehicles, teams and Pax Day | Pax Aeterna R1 stretch |
| `pa2` | Pax Aeterna R2: centres in full, teams, hosts and the Peace Prize | Pax Aeterna R2 |
| `pal` | Pax Aeterna later: eras IV to X, neutral missions and exports | Pax Aeterna later |
| `di1` | Doctrina Imperii R1: identity | Doctrina Imperii R1 |
| `di2` | Doctrina Imperii R2: doctrines and modifiers | Doctrina Imperii R2 |
| `dil` | Doctrina Imperii later: deeper pools and the 2027 foundations | Doctrina Imperii later |

- **The switches.** One server-written document, `regionStatus/_ca` `{parts: {<key>: true}, t}`.
  - Only `true` turns a part on. No document, no key or any other value is off.
  - It sits beside the regions' status, which every page already reads and follows. So it costs players no read while
    it is absent, and one document while it exists, and a switch turned on reaches open pages at once.
  - The rules let no client write it. Only the go-live op (PR 15) writes the parts, part by part, and the levers' op
    (#794) the levers beside them, both audited. The Pax switches (#931, below) sit beside them too.
- **The game.**
  - `caOn(reg, part)` is true in the Forbidden Reach for every known part, and in a real region only when that part's
    switch is on. An unknown key is off everywhere, so a misspelt key shows nothing.
  - `caHere(part)` asks it for the nation on the page.
  - Admin portal › Forbidden Reach lists the switches, read only.
- **The server.** `functions/ca-gate.js` has:
  - `caOn(reg, part, parts)`, which answers as the game does;
  - `caParts(db)`, the switches, read at most every 30 seconds by an instance;
  - `caGate(db, reg, part)`, which refuses with `ca_off`.

  The four callables (`civic`, `accounts`, `adminConsole` and the referee) call `caGateOp` before they dispatch. An op
  registered under a part is refused unless the caller is in the Forbidden Reach (a test account) or the part's switch
  is on. Any other op returns at once, having read nothing.
- **The rules.** `caOn(r, part)` and `caParts()` in `firestore.rules`, for the collections the update adds that a client
  writes.
- **The registry.** Each part lists what it adds: callable ops (`CA_OPS`), fields of a nation's record (`CA_FIELDS`)
  and page markers (`data-ca="<key>"` on its UI). The game, the server and the rules hold the same registry. The first
  fields are Doctrina Imperii's (#960, docs/doctrina-gate.md): `gv`, `ih` and `inm` under `di1`, `dc` and `dct` under
  `di2`.
- **The record's fields.** The rules cannot read a nation's record (its JSON text, `j` or `z`): they save only what the
  server permitted (`permitted` in `firestore.rules`). So the server holds the fields: every save (`settleSave` in
  `functions/civic.js`) keeps a field of `CA_FIELDS` whose part, or the lever its fields answer to, is off in the
  record's region as the saved record had it (`caHold` in `functions/ca-gate.js`): never added, changed or taken away. A
  record of a real region gains none before the switch, and one that has them keeps them through a turn-back. The
  switches are read only when a save touches such a field (in the Forbidden Reach too: a lever can be off there). The
  game keeps each field at load as it was saved, and reads it from the shared half alone (`SHARED_ONLY` in
  `src/shim.js`): the private halves are written by the page, unread by the server.
- **The proof.**
  - `test/ca-dark.test.mjs` (in `test:fx`) checks that:
    - the game, the server and the rules hold one registry;
    - with no switch document every part is dark in all 27 real regions and on in the Forbidden Reach;
    - the game and the server answer the same for every region, part and switch document;
    - every registered op is refused in a real region, and an op outside the registry reads nothing;
    - every callable calls the gate before it dispatches;
    - every `data-ca` marker names a registered part.
  - `test/ca-rules.test.mjs` (in `test:rules`) checks that the rules answer as the server does, and that no client
    writes the switches.
  - The browser suite `ca-dark` plays a real-region nation with no switch document. It checks that no `[data-ca]`
    element shows on any page, no `CA_FIELDS` key is saved and no `CA_OPS` op is called. Then it turns one switch on
    and off under the open page. Its self-test adds a deliberately ungated marker, field and op, and checks that each
    check catches its own.
  - Each later PR registers what it adds, so the proof grows with the update.

### How to gate a feature

For anyone building a part of the update:

1. **Find your part's key** from your issue's milestone, in the table above.
2. **On the page**, draw the feature only when `caHere('<key>')` is true (or `caOn(reg, '<key>')` for another region's
   nation). Put `data-ca="<key>"` on its outermost element: a page, a section, a button, a menu entry or a popup.
3. **On the server**, add each new callable op to `CA_OPS` under your key, in `functions/ca-gate.js` and in the game.
   The callable then refuses it outside the Forbidden Reach while the part is off: you need no check of your own. A
   scheduled job, or code that has the region at hand, asks `caOn(reg, '<key>', await caParts(db))`.
4. **In the record**, add each new field of a nation's record to `CA_FIELDS` under your key, in both places, and write
   it only while the part is on. The server saves it only where the part is on (`caHold`), and the game must keep it at
   load (a `NORM_HOOKS` entry), or it goes into the private half as a field no code reads.
5. **In the rules**, a new collection that a client writes checks `caOn(<the region written>, '<key>')`.
6. **Changed numbers** (timers, prices, caps and edicts that the update changes) keep their old values while the part
   is off.
   **A number of the update** (a price, a time, a ratio, a cap or a rate) is an entry of the server's config,
   `functions/ca-config.json`, read with `caCfg(key)` in the game and `caCfgGet(await caCfgLoad(), key)` on the
   server, never written into code (docs/ca-config.md, #785).
7. **Run** `test:fx` and the browser suite `ca-dark`. A test fails if the registries differ, or if a marker names a key
   that is not registered.

Turning a part off again keeps what players built while it was on: the gate hides and refuses, it never deletes.

### The levers

A switch per feature group (#794), beside the part switches. An admin can stop one group without turning its whole part
back: for a bug, an exploit or a quarrel, in one region or all of them.

| Key | Feature group | Parts |
|---|---|---|
| `cb` | Casus belli | `ca1` |
| `camp` | Campaigns | `ca2` |
| `mkt` | The market and aid | `ca4` |
| `spy` | Spies, leaks and bombing | `ca3` (spies, leaks), `ca2` (bombing) |
| `dmg` | Demolitions, floods and mines | `ca6` |
| `fake` | Forgery and interception | `ca3` |
| `gov` | Doctrina: names, the settled government and its edicts | `di1` |
| `doc` | Doctrina: doctrines and modifiers | `di2` |

- **The states.** In the same document, `regionStatus/_ca` `lv {<group>: 'reach' | 'off'}`:
  - **On**: no key. The group runs wherever its part is on.
  - **Forbidden Reach only** (`reach`): the real regions are spared it, and testers keep it.
  - **Off everywhere** (`off`): the Forbidden Reach too.
- **Off until their part ships.** A lever never opens what its part has not. Until the part's switch is on, its groups
  run in the Forbidden Reach alone, whatever their lever says.
- **The admin portal.** Admin portal › Forbidden Reach › Feature switches, just below the part switches
  (`game/lazy/calevers.js`). A change takes one confirmation, with a note if wanted.
- **The server.** `functions/ca-levers.js` writes the levers through the admin console's ops `caLv`, `caLvSet` and
  `caLvSync`, admins only:
  - each change goes into `caLvLog` (server only) and the audit log (`ca_lever`), in one transaction;
  - each change is copied into the Forbidden Reach's own database, whose pages read the regions' status there.
  `functions/ca-gate.js` reads the levers with the part switches: one read, every 30 seconds.
- **Gating a feature with its lever.**
  - **The callable ops.** Put each op in `CA_GROUPS` under its group, in `functions/ca-gate.js` and in the game, besides
    `CA_OPS` under its part. The callables then refuse it with `ca_lever` where its lever is off, after the part's own
    check (`ca_off`).
  - **Other server code** asks `caLvOpen(reg, '<group>', await caLevers(db))`, or calls `caLever(db, reg, '<group>')`,
    which refuses.
  - **On the page**, draw the feature only when `caHere('<part>') && caLvHere('<group>')`.
  - **An edict of the update** carries its part (`ca: '<part>'`) and its group (`lv: '<group>'`): `regionIssueOk` keeps
    it out of every pool where either is off (`caIssueOn`), and the Settings page's counts leave it out there too. A
    chained follow-up (`nextEntry`) and an edict a neighbour shares (`incomingShared`) ask `regionIssueOk` as well.
- **Doctrina's two** (#960): `gov` and `doc`, one for each of its parts, so the identity layer, which goes live with
  the update, and doctrines and modifiers, which go live with their own switch, can each be stopped on their own.
  Doctrina asks for both at once with `docHere(part)` (docs/doctrina-gate.md).
- **What is left out.** Pausing every war in a region, and the dashboards of design idea 434, are not part of #794.

### The Pax switches

Pax Aeterna ships dark like every part of the update, and each of its own features has a switch besides its part's
(#931, design idea 598). A part can then go live while one of its features waits: Pax R2 goes live with `pax.prize` still
off, and each later wave of eras is pressed when it is green.

| Switch | Feature | Parts its features ship in |
|---|---|---|
| `pax.neutral` | Neutrality: the declaration, the register of neutrals, the white pennant and what it protects | `pa1`, `pal` |
| `pax.appeals` | Appeals: missions, consignments, Humanitas, and their edicts and honours | `pa1`, `pas`, `pa2`, `pal` |
| `pax.centres` | Civil Protection Centres: centres, vehicles, teams, deployments and Pax Day | `pas`, `pa2`, `pal` |
| `pax.eras` | The civil eras after the first two: era III, then IV to X, wave by wave | `pa2`, `pal` |
| `pax.prize` | The International Peace Prize | `pa2` |

- **Where they are.** In the switches' document, beside the part switches and the levers: `regionStatus/_ca`
  `pax {<key>: true}`. Only `true` turns one on; no document, no key or any other value is off. The keys are stored, so a
  switch is added, never renamed; a later feature may add a part to a switch's list.
- **What they mean.** Unlike a lever, a Pax switch is off until it is turned on. A Pax feature runs in the Forbidden
  Reach always, and in a real region only once **both** its part and its switch are on. A part on with its switch off,
  or a switch on with its part off, leaves the real regions as they are.
- **Who turns them on.** The go-live, pressed by an admin, as it turns the parts on. It learns them in Pax's go-live
  issues: `pax.neutral` and `pax.appeals` with Pax R1 (#950), `pax.centres` with the stretch set (#959), `pax.prize` and
  `pax.eras` with Pax R2 and the later waves (#1003, #1014). Until then nothing turns one on: no op writes them, and no
  client can (the rules on `regionStatus`).
- **The admin portal.** Admin portal › Forbidden Reach › The Pax switches, between the part switches and the levers:
  each switch, its parts and whether they are live, whether it is on in the real regions and where it runs now. Read
  only, like the part switches above it.
- **The registry.** `PAX_SW` in `functions/ca-gate.js` and in the game's ca-core block, and `paxParts()` in
  `firestore.rules`: each switch's name, its parts, and what its features add: callable ops (`ops`, each also in
  `CA_OPS` under its part), collections (`docs`) and fields of a nation's record (`fields`, each also in `CA_FIELDS`).

**Gating a Pax feature.** Besides "How to gate a feature" above:

- **On the page**, draw it only when `paxHere('<switch>', '<part>')` (`paxOn(reg, '<switch>', '<part>')` for another
  region's nation), and mark its outermost element `data-ca="<part>" data-pax="<switch>"`, in that order.
  - **An edict:** give its `ISSUES` entry `pax: '<switch>', ca: '<part>'`. `regionIssueOk` and `safeReq` keep it out of
    every pool and chain where its feature is off. Computer nations never pass one, in any region and whatever the
    switches say: `npcPoolMake` leaves every Pax edict out. Their laws are replayed from `NPC_EPOCH` and their pool is
    kept between visits (`npcKeyOf`), so a pool that followed the switches would rewrite every computer nation's history
    when a switch turned, and a browser with a kept pool would disagree with one that made a new one. Pax gives computer
    nations their part as hosts of missions instead (below; #946).
  - **An honour:** `achDef(…, paxAch('<switch>', '<part>', need?))`. It is then off (`achOn`) where its feature is off:
    neither listed nor earned.
  - **A page:** `paxView('<switch>', '<part>', '<view>')`. Where its feature is off the nation's page is drawn instead,
    also for an old link to it.
  - **A map layer:** `MAP_LAYERS.push(paxLayer('<switch>', '<part>', {stage, kinds, draw}))` (and `MFX_LAYERS`). It draws
    nothing where its feature is off.
  - **Any other map hook** (`MAP_TERR_COL`, `MAP_CONTROLS`, `MAP_LEGEND`, `MAP_PANEL_TOP`, `MAP_PANEL`, `MAP_CLICK`,
    `MAP_TIP`, `BATTLE_MODS`, `EXP_MODS`): `MAP_TIP.push(paxHook('<switch>', '<part>', ctx => …))`. It answers `null`
    where its feature is off, which every one of these lists takes as nothing.
  - Write `paxLayer(` or `paxHook(` in the push itself: a part file that asks a Pax switch or a Pax part, or carries a
    Pax marker or tag, and pushes, unshifts, splices or assigns into a map hook any other way fails the test.
- **On the server**, put each callable op in `PAX_SW` under its switch (and in `CA_OPS` under its part), in
  `functions/ca-gate.js` and in the game. The callables then refuse it with `pax_off` where its switch is off, after
  the part's own check (`ca_off`). Other server code asks `paxOn(reg, '<switch>', '<part>', await caParts(db), await
  caPax(db))`, or calls `paxGate(db, reg, '<switch>', '<part>')`, which refuses. The Pax switches come from the same
  read as the part switches: one read every 30 seconds.
- **In the rules**, a collection a client writes checks `paxOn(<the region written>, '<switch>', '<part>')`. Register the
  collection in `docs`.
- **Its numbers** are entries of the config keyed `pax.<feature>.<what>` (docs/ca-config.md › Pax Aeterna's numbers).

**Missions and their realm.** Every Pax document that names a world carries its realm (`functions/pax-realm.js`):

- a mission created in the Forbidden Reach carries `realm: 'reach'`, one of the real world `realm: 'real'`.
  `paxMission(m, reg)` sets it from the region the mission is for, and refuses (`pax_host`) a host that is not one of that
  realm's own computer nations: the Reach's are its 31 `npc-forbidden-*` nations, which no real region knows. Player
  hosts come with Pax R2 (#994);
- a document is shown only in its own realm: `paxSees(reg, d)` on the server and on the page, `paxSeesDb(db, d)` for what
  a database returns, and `paxSees(d)` in the rules by the database read (`'reach'` in the Reach's, `'real'` in
  `(default)`). One with no realm, or any other value, is shown nowhere. The Reach's missions are written into its own
  database anyway; the realm keeps them apart wherever they are read.

**The proof.**

- `test/pax-gate.test.mjs` (in `test:fx`): one registry in the game, the server and the rules; with no switch document
  every Pax feature dark in the 27 real regions and on in the Reach; a part or a switch alone leaves it dark; the game
  and the server answer the same for every region, switch, part and switch document; the server reads the switches
  with the part switches and refuses a Pax op (`pax_off`); missions and their realm; the page holding back a Pax
  feature's edicts, honours, pages and map layers; every marker and literal switch registered; every map hook of every
  part file that touches Pax made by `paxLayer` or `paxHook` (with made-up files the check must fail); computer nations'
  pool never holding a Pax edict; the admin's list; and the Pax numbers read alike by the game and the server.
- `test/pax-rules.test.mjs` (in `test:rules`): the rules' `paxOn` and `paxSees` answer as the server does.
- The browser suite `ca-dark` turns the four Pax parts on with every Pax switch off and walks a real region's every page
  and every registered Pax page: no Pax marker, edict, honour, op, record field or document; no map hook tagged Pax that
  `paxLayer` or `paxHook` did not make, and no legend, control, side-panel or tip hook answering with a Pax marker (the
  built game is minified, so the hooks' code is held by the source check above). Then it turns `pax.appeals` on and off
  under the open page: the nation's own pool takes an appeals edict while computer nations' pool, made afresh, leaves
  it out. Its self-test adds an ungated Pax marker, a Pax map layer pushed past `paxLayer` and a legend hook with a Pax
  marker, which each check must catch.

### How a part registers its go-live

A part reaches the real regions only through the go-live switch (PR 15, `functions/ca-golive.js`): Admin portal ›
Forbidden Reach › Put a part live. The switch runs the part's own go-live steps and then turns its switch on. A part
with nothing to do at go-live has no steps: its switch alone opens it.

For the builder of a part's go-live issue (1f-18 for `ca1`, pa-20, pa-29, di-16 and so on):

1. **Mark the part ready.** In `CA_GOLIVE` in `functions/ca-golive.js`, set `ready: true` in the part's entry, in the
   pull request that finishes wiring it in. Until a part is ready, its dry run says so and a press is refused, so a part
   still being built can never be put live by mistake.
2. **Add its steps**, in the order they must run:

   ```js
   ca1: { ready: true, steps: [
     { id: 'muster', label: 'Muster Day: every nation’s army becomes units',
       dry: async ctx => ({ ok: true, lines: ['331 nations would be mustered'] }),
       run: async ctx => ({ lines: ['331 nations mustered'] }) },
   ] },
   ```

   ca1's first three steps are registered already: Muster Day (`MUSTER_STEP` in `functions/ca-muster-day.js`, docs/ca-muster.md),
   the military buildings that move to the first base (`MOVE_STEP` in `functions/ca-bld-move.js`, docs/ca-bld-move.md)
   and the computer nations' armies (`NPC_STEP` in `functions/ca-npc.js`, docs/ca-npc-armies.md).

   - `ctx` is `{ db, part, now, nations, press }`. In the dry run, `nations` is
     `{ total, regions: { <region>: n }, npcs }` and `press` is null. In `run()`, `nations` is null and `press` is the
     press being run.
   - `dry()` only reads: the dry run writes nothing, which `test/ca-golive-admin.test.mjs` checks in both databases.
     Return `ok: false`, with lines that say why, to keep the part from going live.
   - `run()` may write. It must be safe to run again, because a press that failed half-way is pressed again after a new
     dry run. It should finish within a couple of minutes. Longer work goes in batches, or in a job of its own that the
     step starts.
   - A step never writes `regionStatus/_ca`. The switch turns the part on after its last step. What a step has for that document
     beside the switch (the regions' pauses, #846) it returns as `ca: {pz}`, and it is written with the switch.
3. **Add its turn-back steps**, if turning it back must do anything (#778). They go in `back`, in the same shape:

   ```js
   ca1: { ready: true, steps: [/* … */], back: [
     { id: 'slots', label: 'Keep the city slots its wars freed for 48 hours',
       dry: async ctx => ({ ok: true, lines: ['14 freed city slots would be kept'] }),
       run: async ctx => ({ lines: ['14 city slots kept until 2 March 18:00 UTC'] }) },
   ] },
   ```

   - They run after the part's switch is off, so its server requests already refuse and what it saved stands still
     while they run. `ctx.press` is the turn-back's own record (`kind: 'back'`).
   - Nothing is deleted by turning back: the gate hides what the part saved and refuses its requests, and the part finds
     it all again if it goes live once more. A turn-back step only does what the old system needs to carry on. For `ca1`
     that is the city slots its wars freed, which stay reserved for 48 hours (idea 441); conquests and deaths since the
     switch stand.
   - A failing step does not turn the switch back on. The turn-back is recorded as failed, and an admin runs its steps
     again from the same place, so they must be safe to run again. A step's dry-run problem is shown as a warning and
     holds nothing up: turning back is the way out, so it always goes ahead.
4. **Test it** like any other step: call `caGoDry`, `caGoPress` and `caGoRun` (and `caBackDry`, `caBack` for its
   turn-back steps) in your test with the part's plan, as `test/ca-golive-admin.test.mjs` does with `plansWith`.

### The region itself: its geography and its computer nations (decided: PR 5)

**Kept out of `REGIONS`.** The region is `REGION_FR` in `game/edictum.html`, written next to `REGIONS` and left out of
it; only `REG_BY_ID` is built from `REGIONS.concat([REGION_FR])`. Every one of the fifty enumerations above walks
`REGIONS`, and nothing in the game walks `REG_BY_ID` (all 129 uses look a region up by key, and `test/forbidden-region.test.mjs`
holds that line). So the region is reachable by id and invisible to every list, count, filter and page. Its id is
`forbidden`, its name "the Forbidden Reach", in French "les Confins interdits".

**Its geography.** A region "that appears on no map": the sheets the cartographers threw away, stitched into a sea.
Broken continents, long archipelagos and open water, and every landmass named for a part of a map that is not the map
(Nullmark, The Margin, The Fold, Erratum, Cartouche, Palimpsest, Marginalia, Colophon, The Last Sheet). The parameters
are `land: 0.34`, `cores: 28`, `size: 0.035`, `isles: 1.2`, `relief: 0.38`, `wet: 0.45`, `forest: 0.6`,
`lat: [34, -22]`, which generate, on the charted grid of 443 × 278 hexes:

- **41,872 hexes of land** in **136 landmasses**, of which 44 are named;
- three large ones (10,112, 9,255 and 8,506 hexes) and nothing that takes the region over: the biggest is 24% of the
  land, where a one-continent region is most of it;
- **34 islands** between 16 and 420 hexes, so there is somewhere to put a tester who wants an island.

Low relief (0.38) was chosen over the more dramatic 0.55 of the first drafts because the Reach is a place to try
features, not to fight the terrain: most of the land is usable. Room is `cap: 350`, which at about 120 hexes a nation is
the 30 testers and the 40 computer nations of PR 10 several times over, with no squeeze to confuse a test.

**No frontier, no Southern Reaches.** `MAP_COLS == CHART_COLS` and `MAP_ROWS == FRONT_ROWS` for the Reach: its grid
never grows, so there is no record to remap (`remapFront`) and no lost tribes (`tribes: []`, as Terra has). One less
moving part behind the wall.

**Baked into a file of its own (since 11 December 2026).** `scripts/bake-maps.mjs` bakes `REGIONS.map(r => r.id)`, so
the real maps file (`public/assets/maps.*.js`) still has no entry for the Reach: it stays byte-identical, and the Reach's
shape is not shipped to every player's browser. Until Operation Initium Maxima the Reach's page ran `genMap()` at every
load (about half a second on a laptop, two on a phone). Now `reachScript` bakes its map, checked hex for hex like the
others, into `maps-reach.*.js`, which adds its entry to `window.__edictum.maps`. The page loader fetches it only in a tab
that is in the Reach (`build.py`, `game_loader`'s `'@reach'`): an observing tab by the region it observes, a player view
by that player's region, otherwise a tester's tab (`edictum.fr`). Without it the page generates the map, as before.
`test/reach-map.test.mjs` proves the decoded map and the loader's choice.

**Its computer nations: six to start.** `npc-forbidden-nullmark` (Nullmark, the Unlisted Republic), `-errata` (Errata,
the Corrected Commonwealth), `-palimpsest` (Palimpsest, the Twice-Written Kingdom), `-marginalia` (Marginalia, the Free
Cities of the Margin), `-keyline` (Keyline, the Surveyors' Directorate) and `-overleaf` (Overleaf, the Archipelagic
Union) — two coastal, two inland, two island, so a tester has every kind of neighbour to try a feature against. Their
ids are prefixed `npc-forbidden-`, they are in `REGION_FR.npcs` alone, and they appear in no real region's list on the
page or on the server. PR 10 added 25 more, 31 in all (below, "10. A crowded region").

**The referee learns them in PR 6, not now (decided).** `functions/alliances.js` builds its table of computer nations
from `DATA.regions.flatMap(...)` into a Map that belongs to the whole instance: one table serves real and test callers
alike. Making it caller-aware is the same work as `perDb`, and it is only needed once a test account can fight — which
is PR 6, the first PR that creates one. Until then the Reach's computer nations are the page's alone, and the referee
never knows them for any caller, real or test. `test/forbidden-region.test.mjs` holds that: the table is built from
`DATA.regions` and never from `DATA.hidden`.

**What a real caller may name.** The save's region check is by database (`saveRegion` in `functions/civic.js`): the 27
real regions for a real caller, the Forbidden Reach alone for a test account, whose every call reads and writes
`forbidden`. So a real account's save naming `forbidden` is refused and a test account's save naming a real region is
refused, and the rules say the same thing in each database. `functions/efo.js` keeps `REGIONS` (its evaluations, labels
and reports) to the real world and knows the Reach by id alone, for its room and its name.

## The pull requests of part 0

Each PR is small and merges on its own. **Every PR from 3 on sits behind the gate of PR 2:** with its part's switch
off, it changes nothing for anyone outside the Forbidden Reach, and the `ca-dark` checks prove it. PR 1 needs no gate. Only
admins and role holders see it, through their own claim, and nothing of the update itself is in it. Each PR names its
GitHub issue.

### 1. The role and the Ministry's letter (merged, #765)

**Scope.**

- **The role.** A Forbidden Reach tile among the roles on a player's page in the admin portal (Staff tools › Roles). It
  uses the `adminConsole` ops `setFr` and `frRoles` in `functions/forbidden.js`:
  - the claim `fr` (merged) and `frRole/{uid}` `{t, name}`, written and removed together;
  - audited (`fr_granted`, `fr_removed`);
  - registered accounts only;
  - refused for a banned player, a player with no nation, or a test account.
- **The holders' list.** Admin portal › Forbidden Reach (`#admin-forbidden`, World group, after Region control) lists the
  holders with a count, when each was given the role and when they pressed "I understand". It can take the role away,
  after a confirmation.
- **The holder's game.** It learns of the role from the token it already fetches (`user.frRole()`), and only then
  listens to its record.
- **The letter.** The holder gets a sealed letter from **The Ministry of Secret Development**: an office of their
  letters, with its own seal, and of nobody else's. It is the owner's draft, in English or French with the game's
  language, and has "I understand" under it. Pressing it stamps `ok` at the server's time, once.
- **The page.** `#forbidden` in the holder's menu repeats the rules, and has the way in: locked until "I understand",
  then "Opens soon" until PR 6.
- **Taking it away** closes the page, the letter and the menu entry at once, in an open tab.
- **Closing an account** deletes its record.
- **The region's id** is in no list of real regions.

**Acceptance.**

- Only admins give or take the role or list the holders: players, holders, moderators and ambassadors are refused.
- A guest, a banned player, a player with no nation and a test account cannot hold it.
- The claim keeps the account's other claims. Given twice, it is given once; given again later, it writes a new letter.
- Only the holder reads their record. They write nothing to it but `ok`, once, at the server's time, with the claim on
  their token.
- No save of the real world may name `forbidden`.
- A player without the role sees no menu entry, letter, office or page, and their game reads nothing more.
- Taking the role away closes it in an open tab.

**Tests.**

- `test/forbidden-role.test.mjs` (in `test:admin`);
- `test/rules.test.mjs`;
- `test/forbidden-reach.test.mjs` (in `test:fx`);
- the browser suite `forbidden` (`test/forbidden-e2e.mjs`).

**Depends on** nothing.

### 2. The ship-dark gate (merged, #763)

- **Scope.**
  - the parts and their keys (`CA_PARTS`), one switch each;
  - in the game, `caOn(reg, part)`, `caHere` and `caLive`;
  - on the server, `functions/ca-gate.js` (`caOn`, `caParts`, `caGate`, `caGateOp`), and the gate in the four callables
    before they dispatch;
  - in the rules, `caOn(r, part)` and `caParts()`;
  - the registry (`CA_OPS`, `CA_FIELDS`, `data-ca`), empty today;
  - the switches in `regionStatus/_ca`: server-written, public read, absent means off. Admin › Forbidden Reach lists
    them, read only;
  - `test/ca-dark.test.mjs`, `test/ca-rules.test.mjs` and the browser suite `ca-dark`.
- **Acceptance.**
  - With no switch document, every part is off in all 27 real regions and on in `forbidden`, in the game, on the server
    and in the rules.
  - One part's switch turns on that part only.
  - A registered op is refused with `ca_off` for a real region, and an op outside the registry costs no read.
  - The dark suite passes on `main` unchanged (nothing is registered yet). Its self-test fails each check on a
    deliberately ungated marker, field and op.
- **Depends on** nothing.

### 3. The Forbidden Reach database and its wall (merged, #1020)

- **Scope.**
  - `firebase.forbidden.json` names both databases, `(default)` first; `firebase.json` and the emulators keep the real
    rules alone (see "Deploying it" above for why).
  - `tools/forbidden-rules.mjs` generates `firestore.forbidden.rules`, with a `--check` in CI (Preview's rules job, and
    a predeploy hook in `firebase.forbidden.json`).
  - Deploy and Preview check that the database exists (`scripts/forbidden-db.mjs`) before deploying anything, then
    deploy both rules files.
  - `setFr` writes and deletes the holder's copy of the role in `forbidden`; listing the holders brings the copies up to
    date, and the portal says when it did; closing an account deletes the copy.
  - Tests: `test/forbidden-db.test.mjs` (the generator, the configs and the workflows), `test/forbidden-db-rules.test.mjs`
    (the wall on the emulator's second database) and `test/forbidden-role.test.mjs` (the copy).
  - Nothing joins the gate's registry: the database is part 0, the ground every later part stands on, and no player
    sees anything of it.
- **Acceptance.**
  - In the `forbidden` database, every read and write is refused for anyone but an admin, or a test account whose
    holder's copy of the role is there, at every path the rules name, including those the real rules open to everyone.
    Behind the wall, an admin and a test account may do just what the real rules let them do.
  - A test account cannot write a record naming a real region there, and neither can an admin.
  - Taking the copy away shuts the test account out at once.
  - The real rules are unchanged byte for byte, and the Preview deploy to staging is green.
- **Depends on** the owner creating the database in staging and live (done). Behind the gate.

### 4. The server picks the database by caller (merged, #1021)

- **Scope.**
  - `functions/db.js`: `getFirestore()` by caller (see "The server" above), `defaultDb()`, `frDb()`, `isTestCaller`,
    `inCaller` and `perDb`. `accounts`, `adminConsole`, `civic` and `referee` run in their caller's context. The modules
    import `getFirestore` from it (`FieldValue` and `Timestamp` still come from `firebase-admin/firestore`), and
    `index.js`'s module-level `db` is gone: each function asks for it. No module calls `.settings()`, so there is
    nothing to mirror.
  - **Always `(default)`, whoever calls:**
    - the gate's switches, `regionStatus/_ca` (`caParts` in `functions/ca-gate.js`): they are the real world's, and the
      Reach has every part on anyway. Given the Reach's database, `caParts` reads `(default)`'s;
    - the Forbidden Reach role (`functions/forbidden.js`): its record `frRole/{uid}`, the claim and the audit, on
      `(default)` for the admin console's `frRoles` and `setFr`; the copy is always on `frDb()`. Closing an account
      deletes the record and the copy for a real account only: a test account holds no role, and its uid's records in
      `(default)` are not its own to delete;
    - the exiles of Haalesh as a computer nation (`refreshExileNPC` in `functions/exile-npc.js`): the computer nations
      are the whole instance's, so their event is read from `(default)`, and a call from the Reach can neither add them
      nor miss them;
    - the hold a test nation's save credits its player's own nation with (`frCredit`, part 0 PR 8b):
      `fadeHold/{holder}` in `(default)`, because it is the real nation's clock that it stands still. It is the one
      write a test account's call makes outside the Reach, and it carries a time and a region and nothing else.
  - **Caches, kept for each database** (`perDb`, or the database's name in the key): the admin console's directory,
    online set, engagement scores and statistics count (`admin.js`); the Assembly's region views, closings and the
    Council's flags (`civic.js`); the Ambassador's desk (`ambassador.js`); Certamen's plan and its due run
    (`certamen.js`); the Council's noted seats (`council.js`); the founding checks' configuration and salt (`efo.js`, so
    the Reach groups its foundings with a salt of its own); the activity feed and its names (`feed.js`); the GIPHY
    settings (`gifs.js`); the push keys (`letters.js`); the Mentor
    Desk (`mentors.js`); who is online (`presence.js`); the recruiting counts (`recruit.js`); and the referee's state
    kept between requests (`index.js`).
  - **Not kept by database, and why:** the gate's switches (pinned to `(default)`, above); the computer nations'
    tables (`alliances.js`, `civic.js`), filled from `civic-data.json` and the pinned exiles' event; the exiles' world
    script (`exile-world.js`, from a file); the mail
    webhook's secret (`mail-in.js`, from Resend, not Firestore); and the rate limits (`pace.js`), kept by account and by
    address, so a tester's real and test accounts share the address's.
  - **Configuration is read from the caller's database.** `authConfig/…` and `adminCfg/…` are not in `forbidden`, so
    for a test account the features they switch on (Paddle checkout, GIPHY, push, Discord linking, the mail settings)
    are off, and the founding checks use their defaults. PR 8 kept it that way: each of those reaches the real world
    outside Firestore, where a test session has no business, and the Shop needs none of it to be free in there (8a).
  - **Firebase Auth is one for both databases.** A test account is an account like any other to it, so anything that
    reads accounts rather than nations has to know one: the figures that count the world's players leave them out
    (`isTestAccount`, 8c). An admin looking up one account by uid is left alone.
  - **The page's prototype** of the second database (see "The page" above).
  - Nothing joins the gate's registry (`CA_OPS`, `CA_FIELDS`): players see no change.
- **Acceptance.**
  - With both databases on the emulator, every op called by a real account reads and writes `(default)` only, and each
    test account's op lands in `forbidden` only, for ops of `civic`, `accounts` and the referee. Each database is
    snapshot whole before and after.
  - Real and test accounts' calls at once, interleaved, each keep to their own database, and a cache filled by one kind
    of caller never answers the other.
  - With no caller, `getFirestore()` answers `(default)`.
  - Every existing suite passes unchanged.
- **Tests.**
  - `test/forbidden-db-caller.test.mjs` (in `test:admin`): `db.js` itself; the ops through the Functions emulator, with
    both databases snapshot; closing a test account; the interleaved calls and the caches, on the handlers in one
    process (the Functions emulator gives calls made at once workers of their own, so they share no cache); the pins.
  - The browser suite `forbidden-db-page` (`test/forbidden-db-page-e2e.mjs`): the page's prototype behind the
    wall, and a player's game that never asks `forbidden` for anything.
- **Known gap, for PR 11:** a write in `forbidden` fires no trigger (see "Triggers" above). PR 11 decided none is
  needed.
- **Depends on** 3. Behind the gate.

### 5. The region itself, hidden (merged, #1022)

The region and its map, its computer nations, the server's view of it and the admin's way in. Nothing of it is in any
list, so no real player meets it. See "The region itself" under Decisions above for the geography and the computer
nations, and why the referee learns them in PR 6.

- **Scope.**
  - **The region** (`game/edictum.html`): `REGION_FR`, written next to `REGIONS` and kept **out of** it;
    `REG_BY_ID` is the only thing that knows it (`REGIONS.concat([REGION_FR])`). Id `forbidden`, name "the Forbidden
    Reach", French "les Confins interdits", 44 named landmasses, six computer nations, `cap: 350`.
  - **Its map**, from `REGION_FR.geo`: no frontier, no Southern Reaches. Never in the real maps file
    (`scripts/bake-maps.mjs` walks `REGIONS`); since 11 December 2026 baked into `maps-reach.*.js`, which only a tab in
    the Reach loads (see "Baked into a file of its own" above).
  - **The server's view** (`jobs/fx/world.mjs`): `loadWorld` evaluates `REGION_FR` beside `REGIONS_EXTRA` and returns it
    apart, as `world.hidden`. `world.regions` is exactly what it was, and `loadWorld` throws if the Reach ever turns up
    in it. `tools/build-civic.mjs` measures and draws the Reach like any other region but writes it apart, so
    `functions/civic-data.json` gains `hidden` and its `regions` is byte-identical. The currency job, the World
    Ranking, statistics and every region list see the regions they saw before.
  - **The save** (`functions/civic.js`): `saveRegion(db, reg)` replaces `regions.has(p.reg)` in `saveInput` and asks the
    database the call is in (`functions/db.js`): the real regions for a real caller, the Forbidden Reach alone for a
    test account. `functions/efo.js` knows the Reach by id (its room, 350, and its name) while its `REGIONS` stays the
    real world's, so no evaluation, label or report gains it.
  - **The admin's way in** (`fbrObsSection` on `admin-forbidden`): a section that says what the region is, names its
    computer nations and offers "Observe the Forbidden Reach", which calls `obsEnter('forbidden')`. `obsEnter` refuses
    the Reach to anyone who is not an admin, and that button is the only door: it is on no other page, and the World
    page offers neither a move to the Reach nor a visit, because the region is in no list.
  - **The observer's data** (`src/shim.js`): `boot()` asks `observingFr()` whether this tab is observing the Reach
    (`sessionStorage` `edictum.observe`, and not the player view) and, if it is, points `A.fs` at `E.frDb(app)` and sets
    `A.dbPath` to `forbidden`, which the two REST reads (`revisionOf`, `count`) now use instead of a hard-coded
    `(default)`. So an observing tab reads the Reach's database and nothing else; the shim is the only caller of
    `frDb`, and the game never calls it.
  - Nothing joins the gate's registry: no player-visible addition, and the admin-only section needs no gate.
- **Known gaps, for PR 6.** An admin observing the Reach is a *real* account, so its `civic` calls still run in
  `(default)` and the ops that name a region (`state`, `online`) are refused there for `forbidden` ("Choose a region.").
  The page swallows it: the map, the computer nations, the region's description and its lists are page-side and work.
  The Assembly's records and who is online stay empty until PR 6 brings the test accounts whose calls reach the Reach's
  own database. Writes in `forbidden` still fire no trigger (PR 4; PR 11).
- **Acceptance.**
  - `REGIONS`, the founding list, the World page and region counts, the Dispatch's regions, the Council, every admin
    region filter, `loadWorld().regions` and `civic-data.json`'s regions are exactly the lists they were before the
    region existed, id for id (the snapshot was taken from `main` first).
  - A real account's save naming `forbidden` is refused by the server and by the rules, and writes nothing in either
    database; a test account's save naming a real region is refused the same way; a test account's save naming
    `forbidden` founds a nation in `forbidden` alone.
  - The admin's observer view opens, draws the region's generated map and shows its six computer nations, reading the
    `forbidden` database and asking the real one for nothing while it observes.
  - A player's game has the 27 regions it always had and nothing in it names the Forbidden Reach.
  - Every existing suite passes unchanged, and the `ca-dark` checks stay green.
- **Tests.**
  - `test/region-ids.json`: the nine lists of region ids, taken from `main` before anything changed, and compared with
    the live ones by `test/forbidden-region.test.mjs`.
  - `test/forbidden-region.test.mjs` (in `test:fx`): the snapshot; `REGION_FR` out of `REGIONS` and nothing walking
    `REG_BY_ID`; the geography through `mapKit` (land, landmasses, islands, capitals, and that the real maps file never
    has it); the computer nations, and that the referee's table is built from `DATA.regions` alone; `loadWorld`'s `hidden`
    and `civic-data.json`'s; `obsEnter` run in a `vm`, which lets an admin into the Reach and nobody else; and the
    shim's boot block.
  - `test/forbidden-region-save.test.mjs` (in `test:admin`): the three save cases through the Functions emulator, with
    both databases snapshot whole before and after.
  - `test/rules.test.mjs` and `test/forbidden-db-rules.test.mjs`: a record naming `forbidden` refused under the real
    rules, and one naming a real region refused behind the wall.
  - The browser suite `forbidden-region` (`test/forbidden-region-e2e.mjs`): a player's game, the admin's
    section, the observer's map and computer nations, which database each tab asks, and the way home.
- **Depends on** 4. Behind the gate.

### 6. Test nations linked to the account (merged, #1023)

A holder goes into the Reach from their own page and plays a test nation there, on a second account the server makes for
them. Their own session is never signed out and their own nation is never touched. See "Test identities: a second
account by custom token" under Decisions above for why it is a second account.

- **Scope.**
  - **The way in and the way home** (`functions/forbidden.js`, reached by the `accounts` ops `frEnter` and `frLeave`).
    `frEnter` asks, in this order: not already inside (`fr_inside`), the account exists and is not disabled, the role
    (the claim `fr` and the record `frRole/{uid}`, `fr_none`), "I understand" stamped on that record (`fr_ack`), not
    banned (`fr_banned`), and registered (`fr_guest`). Then it makes or finds the test account and returns a custom
    token, the test account's uid, the name it proposes, whether that account is an admin's own, and whether it was
    made just now. `frLeave` revokes the test account's sessions and notes the time on the pair.
  - **The test account.** A uid of its own, display name "Forbidden Reach test account", claims `frt` (its holder) and
    `frr: 1`, plus `fra: 1` for an admin's own (decision 37). The two are held together by `frAcct/{holder}` and
    `frOf/{test}`, both in `(default)` and both server only: no client rule names them, and nothing of the pair is
    written in `forbidden`. Entering again finds the same account and the same test nation.
  - **The second app** (`src/shim.js`). `frApp()` finds or starts a second Firebase app named `forbidden`; Firebase
    keeps each app's sign-in under its own name, so the test account signs in beside the player's own session instead
    of replacing it, and both survive a reload. `frEnterGo` asks the server, signs the token in there and reloads;
    `frLeaveGo` asks the server, signs that app out and reloads with the session key gone. `boot()` then puts this tab
    on that app and on the Reach's database (`A.dbPath`), and `frHere()` is what the page asks about. A tab in the
    Reach keeps its own copies in this browser: `LS_NATION`, `LS_UID`, `LS_PARK`, `LS_OUT`, `LS_CARRY` and `LS_CK` all
    gain `.fr`, so the player's own nation, uid and parked work are read and written by nobody but their own tab.
  - **The page** (`game/edictum.html`). `FR_IN` is read from this tab's storage at load, before anything else: with it,
    `HOME_REG` is the Reach, the local keys gain `.fr` (`LS_SUF`), the founding page proposes the name the Ministry sent
    (`frDraftName`, from the player's own nation) and `hmSel()` founds in the Reach. `S.frIn` and `S.frAdmin` come from
    the adapter. The Forbidden Reach page has two faces: outside, the rules and the way in, which opens once the server
    has the stamp; inside, where the tab is, the way home, and for an admin's own test account the line that says the
    Reach's own tools are theirs in here and nowhere else.
  - **The computer nations and the referee** (`functions/alliances.js`, `functions/civic.js`, `functions/index.js`),
    the promise PR 5 made. `NPC` is now a small frozen table that answers from the caller's own world (`inFr()`, PR 4's
    `functions/db.js`): the real regions' computer nations for a real caller, the Reach's six for a test account, and
    never both. The referee, the names a nation may not take, the region a debate belongs to and the sweep over the
    world's regions (`worldRegions()`) all go through it, so no call site changed.
  - **registered()** (`functions/eligibility.js`) honours `frr`, so a test account is registered exactly as its holder
    is, and the ops that ask for a registered nation work in the Reach.
  - **The wall's `isAdmin()`** (`tools/forbidden-rules.mjs`, so `firestore.forbidden.rules`) honours `fra` beside
    `admin`. That claim reaches no further: `firestore.rules` never names it, and neither does the admin portal or its
    callable, so an admin's own test account is an ordinary player everywhere but in the Reach's own database.
  - **The role taken away, and the account closed** (`functions/forbidden.js`). `setFr(off)` disables the test account
    and revokes its sessions, so a tab in the Reach is refused at once and comes home; `setFr(on)` enables it again and
    refreshes its claims, with its test nation as it was. `close` deletes the test account, its nation, its private
    half, its summaries and its space records in the Reach, and the pair.
  - **Shut to a test account** (`functions/accounts.js`): the ops that act in the real world (closing the account,
    recovery, linking, the Shop, the holder's own role) are refused inside with `fr_outside`, and the page's own
    account panel is shut there too (`FR_PANEL`), because a sign-in linked in the Reach would belong to the test
    account. The Reach's test account can never start the way in again from inside, nor sign in anonymously: both are
    guarded in `src/shim.js`.
  - **Not in the gate's registry.** `frEnter` and `frLeave` are deliberately out of `CA_OPS`: the registry is for ops
    that must be dark before a feature ships, and these two are how the Reach is reached at all. The role, its record
    and "I understand" are the gate, and they are checked on the server on every entry.
- **Decided while building it.**
  - The way in opens on the server's stamp, not on this browser's estimate of it. A press of "I understand" shows up at
    once in the holder's own copy of the record (the shim reads snapshots with `serverTimestamps: 'estimate'`), and
    `frEnter` asks the server again, so the button waits for the write to land. Without that wait, a press straight
    after "I understand" was refused (the Reach's browser suite, 9 December 2026).
  - An admin sees the page as an admin, but enters only as a holder: the button is shut for an admin who has not been
    given the role and pressed "I understand", exactly as the server has it.
  - `frLeave` leaves the pair and the test nation where they are. Coming back is the same account and the same nation,
    which is what a tester wants between sittings; the reset (PR 17) is what clears the Reach.
- **Known gaps, for the pull requests after this one.** Nothing yet says on every page that this is a test session (the
  switcher, banner and watermark, PR 7); the Shop, fading and the real tallies are not yet kept apart (PR 8); the
  Reach's clock is still the world's (PR 9); writes in `forbidden` fire no trigger (PR 4, PR 11); and a test nation is
  cleared by the reset (PR 17), not by leaving.
- **Acceptance.**
  - A holder enters from their own page with no new sign-in, founds the test nation in the Reach, plays there and comes
    home to their own nation, which is as they left it, on the server and in this browser.
  - A registered session survives the round trip: the holder's own account is still signed in and still a holder when
    the tab comes home, and the test account is registered while it is in there.
  - A player without the role, and a holder before "I understand", are refused by the server.
  - A test account's save naming a real region, or anything of its naming `(default)`, is refused; its tab asks the
    real database for nothing at all while it is in the Reach.
  - An admin's own test account has the Reach's own tools in there (the claim `fra`, which only that database's rules
    honour) and nothing of the real world's: the admin portal and its callable are shut to it.
  - The role taken away disables the test account and revokes its sessions; given again, it opens with its nation
    still there. Closing the real account takes the test account and its nation in the Reach with it.
- **Tests.**
  - `test/forbidden-enter.test.mjs` (in `test:fx`): the caller-aware computer nations through `asCaller`, `registered`
    with `frr`, why the two ops stay out of the gate's registry, the order of `frEnter`'s checks, the wiring of shut,
    open and delete, the page's `FR_IN`, `LS_SUF`, `HOME_REG` and proposed name run in a `vm` against four states of
    this browser's storage, the second app and the two anonymous-sign-in guards with `FR_PANEL`, and the order of
    operations in `frEnterGo` and `frLeaveGo`.
  - `test/forbidden-reach.test.mjs` (in `test:fx`): the page's two faces, the button shut before the stamp and while
    the stamp is on its way, the refusal shown on the page, and the French of all of it.
  - `test/forbidden-enter-acct.test.mjs` (in `test:admin`): the server's side through the Functions emulator. Every
    refusal, the claims as the test account's own token carries them, the pair in `(default)` and nowhere else, the
    custom token signing in and founding in `forbidden`, a save naming a real region refused, the ops shut inside, the
    role off and on, and `close` taking the test account, its nation and the pair.
  - `test/forbidden-db.test.mjs` (in `test:fx`): `fra` in the wall's `isAdmin()`, and nowhere in `firestore.rules`.
  - The browser suite `forbidden-enter` (`test/forbidden-enter-e2e.mjs`): the whole round trip in a real game
    page, with every request counted against the database it names and the two nations' copies in this browser read
    apart.
- **Depends on** 3, 4, 5. The role is the gate, so these ops are not in the ship-dark registry (see Scope).

### 7. The switcher, the banner and the watermark (merged, #1027, #1028, #1030; issue #767 closed)

The menu switch is the way in and the way home. A test session also says on every page what it is, so a tester always knows which nation a tab is
playing, and a picture of a test session cannot be taken for the real game. All of it is in the game's own Reach
section (`game/edictum.html`); no server operation and no rule changed.

- **Scope.**
  - **The switch** (`frSwap(shape)`), in two shapes: a pill that goes home in the test-session banner, and a pair of buttons that marks the side it is on, in the menu (both layouts) and
    in Settings › Account. Pressing the side you are not on is PR 6's way in or way home (`fbrGo`), so there is one
    control for both. It is drawn for a holder of the role and for a tab in the Reach (`frSwapMay`) and for nobody
    else: an admin without the role has the page but nothing to switch to, and a tab observing or in the player view
    has neither. Before "I understand" it is there and locked, with the reason beside it, exactly as the way in is
    (`fbrOk`, which waits for the server's own stamp).
  - **The banner** (`frBar`), drawn in `render` above every page of a test session, the founding page included: what
    the tab is ("Forbidden Reach: test region"), which nation it is playing, that nothing in there counts anywhere,
    and the way home. It reuses the observer bar's shape, which already wraps and keeps clear of a phone's safe area,
    in the Reach's own colour.
  - **The frame and the colour.** `data-fr` goes on the root at load, beside `FR_IN`, and every style that belongs to
    a test session alone hangs on that attribute: a border inside the window, the side bar's own edge, and the page's
    watermark. The colour itself is a pair of variables of the Reach's own (`--fr`, `--fr-ink`, written once for each
    theme), because the switch wears it on the holder's own page as well; nothing else in the sheet reads them, and
    no variable of the real world's changes.
  - **The watermark** (`frMarkUrl`, `frMarkPaint`): the test nation's name, repeating and faint, as a picture made on
    the spot and taken by the page's own background (`--fr-mark`, which `.main`'s rule reads). The name is escaped
    before it is drawn. One switch in Settings › Account turns it off for this device (`edictum.fr.mark`, the pattern
    the other display switches use). The picture is painted on the root after every drawing (`navAfter`, as `sgDom`
    and `czDom` do their own work) rather than written into the markup.
  - **The page each side was left on.** `frSwapKeep` notes this tab's page as the switch is pressed, under a key of
    its own per side; at load, before anything reads the hash, the key for this side is read once, removed, and the
    hash put back with `replaceState`. So coming home lands on the page the player was on in their own nation and not
    on the page they were on in the Reach, a plain reload stays where it is, and no entry is added to the history.
  - **The account's own deletion** is left out of Settings in a test session, because `accounts close` is refused in
    there with `fr_outside` (PR 6) and the row would ask for something the server will not do. The sign-in card says
    instead whose account the test nation is played on, and points home for the account panel.
  - **No founding page** (`frSeedKeep`, `frSeedRead`, `frFoundNow`). A tester goes in to try the game, not to fill in
    the charter again, so the Ministry founds the test nation for them. The switch, pressed on the way in, keeps the
    player's own name, flag and particulars in this tab (`edictum.fr.seed`: exactly the fields the founding page
    asks for, and nothing else), and the Reach's page founds from them through the page's own `found` as soon as it
    knows there is no test nation yet. The tab lands on the new nation, and from the first paint it shows a word
    about what is happening rather than the front page. Everything the seed does not carry starts as a new nation's
    does: the founding principles at their defaults, no capital on the map, the first edicts on the desk and the
    tutorial at its first task. Nothing of this reaches the server, which hands over the name alone, and nothing of
    the player's progress comes along.
  - **A clean case in one step.** Settings › Danger zone › Dissolve nation, inside the Reach, erases the test nation
    as it erases any nation, and the Ministry founds the next one from the same particulars straight away (the
    `dissolve` wrapper), so a tester who wants to start a case over gets a new test nation without meeting the
    charter. The row says so before it is pressed. **Start over** is the one founding a tester still does by hand:
    it carries that nation's own answers, so its page stays as it is. The start-over carry is now kept per side
    (`SG_CARRY_KEY` + `LS_SUF`), because a start over begun in the player's own nation is none of the Reach's
    business, nor the other way about.
- **Decided while building it.**
  - Two shapes, one control: a pair of buttons where there is room (the menu, Settings), a pill where there is not
    (beside the nation's name, in the banner), and the pill says where it goes rather than where you are.
  - The switch is a holder's, not an admin's. The page is wider than the switch (`fbrMay` against `frSwapMay`): an
    admin may read the Reach's page without having a test nation to switch to.
  - The watermark is drawn by the page rather than kept as a file, because it carries the nation's name; and it goes
    off by a switch rather than by a page of its own, because a tester taking pictures of a bug wants it gone for a
    minute, on the device they are on.
  - The frame is `body::after`, which nothing else used, so no card, bar or dialog had to move for it.
  - The test nation is the player's own name, flag and particulars, and nothing more. A true copy cannot work: a
    nation's capital, provinces and borders are places on its own region's map, and the Reach is a region of its own,
    so they would land in open water. Its progress is not copied either, because a tester wants the case they choose
    rather than whatever their nation happens to be: that is what the tester tools of PR 12 are for.
  - The seed is taken in the game, not on the server. The switch is pressed on the player's own page, where their
    nation is already in hand, so nothing new crosses the wall between the two databases and `frEnter` is unchanged.
  - The watermark cannot be an inline style in the markup. The patcher keeps `#main`'s own `style` attribute exactly
    as scripts leave it (`RP_MAIN_EXTRA`, which is how `--sg-top` survives a drawing), so a style the markup carried
    went on once and never came off again: the switch turned the watermark on but not off. Painting the variable on
    the root after each drawing is what the game's other measured styles do (the Reach's browser suite caught this).
- **Known gaps, for the pull requests after this one.** The banner says nothing of the Reach's clock or its tallies,
  which are still the world's (PR 8, PR 9). The watermark's switch is per device and per browser, like the other
  display switches, so it does not follow a tester to another machine. A test nation founded in a browser that had
  no copy of the player's nation (another machine, the same account) still meets the founding page, with the name
  filled in; so does one whose name the Reach already has.
- **Acceptance.**
  - Entering the Reach the first time asks the tester for nothing: their test nation is founded with their own name,
    flag and particulars, and the tab lands on it, with its capital still to place as any new nation's is.
  - Dissolving a test nation in the Reach gives the tester a fresh one, founded the same way, in one step.
  - The switch, the banner and the watermark are on every page of a test session, on a phone too.
  - A player without the role has no switch and no hint that the Reach is there, and nothing of their game changes.
  - The switch takes a holder in and brings a test session home, and coming home lands on the page they left.
  - Before "I understand" the switch is locked, with the reason on it.
- **Tests.**
  - `test/forbidden-found.test.mjs` (in `test:fx`): what the switch keeps and what it leaves behind, the seed read
    back as the founding page's own fields alone, the founding from it with the defaults for the rest, the tab
    landing on the new nation, the word on the page while it happens, the charter with the reason on it when the
    founding is refused, and a dissolve in the Reach founding the next one at once while Start over keeps its page.
    Both of this file's own wrappers (`found`, `dissolve`) run as the section loads, so every page test of the
    Reach keeps a stub of each in its context. The same holds for the Shop's four questions of PR 8: a new wrapper
    in the Reach's section means a new stub in each of the three page harnesses, and the full `test:fx` list is the
    only thing that says so.
  - `test/forbidden-switch.test.mjs` (in `test:fx`): who sees the switch and who does not, both shapes and the lock,
    the banner in English and French, the watermark's own picture and its switch, the page each side keeps, the five
    places the game hangs all of it, and the styles read for the Reach's own attribute.
  - The browser suite `forbidden-enter` (`test/forbidden-enter-e2e.mjs`) gained this PR's acceptance: the
    passer-by with no switch and no hint, the locked switch before the stamp and the open one after, the banner, the
    frame, the watermark and the switch on three pages of a test session and on a phone, the watermark's switch
    turning it off and on, and a round trip made with the switcher itself that comes back to the page it left.
- **Depends on** 6. Behind the gate.

### 8. Kept apart: the Shop free inside, fading, and every real tally (#768, #769)

Too large for one pull request, so it came in three: **8a** the Shop, **8b** fading, **8c** the tallies that are the
real world's. All three are done.

- **8a. The Shop in the Reach (done).**
  - **Everything is the tester's.** In a test session `shopOwns`, `shopVip`, `shopMember` and `shopHeld` all answer
    yes, from one block in the Reach's own section: every piece of finery is in Customise, every pack counts as
    owned, and The Chancery Club is open until 2099. The membership carries no `status`, so nothing offers to manage
    a subscription that does not exist.
  - **Nothing is for sale.** `shopCta` gives a word instead of a price and a button, the Shop page carries a line
    under its heading saying everything there is theirs and nothing is charged, and a test session's stylesheet
    hides every `.shop-buy` and the gift box, whatever path drew them.
  - **Nothing is asked of the real Shop.** `shopStatus` does nothing and `shopReq` refuses in the tab, so no call
    leaves a test session. The server was already shut: `op: 'shop'` is in `FR_SHUT_OPS` from PR 6, which is what
    keeps the real `shop/` and `finery/` untouched whatever a page does.
  - **Gifts to a test account** are refused where they are asked for: `giftCheck` reads `nations/{to}` in the
    caller's own database, and the real world holds no nation of a test account's uid. No new code, and a test says
    so.
  - **Tests.** `test/forbidden-shop.test.mjs` (in `test:fx`) and section 8 of `test/forbidden-enter-e2e.mjs`: the
    page in a real test session, with no price, no basket, no gift box and no buy button shown, every item marked as
    the tester's own, and the player's own Shop clean of it afterwards.

- **8b. Fading (done).**
  - **Nothing in the Reach fades.** The fade clock already has a way to stand still, an admin's hold
    (`fadeHold/{uid}` `{u}`, `functions/admin.js fadeHoldSet`), which it counts as the nation having been seen. In the
    Reach every nation has one that never runs out: `functions/forbidden.js fadeHoldOf` is the one helper every server
    path now reads a hold through (the referee's wars and landings in `index.js`, the breakaway cities in
    `free-cities.js`, the alliances' quiet members, the admin portal's Fading list), and it answers `FR_HELD` for a
    caller of the Reach whatever the document says. The game's side is two lines in the Reach's own section,
    `fadeHoldOf` and `fadeSumAsleep`, so nothing fades whether the page reads a record or a summary. A test nation
    left standing for months is Active, no land lapses, no city breaks away and nobody falls asleep.
  - **A test nation's save keeps the real nation awake.** `frCredit`, after the save itself and never in its way,
    writes `fadeHold/{holder}` `{u: the time of the save, reg, fr: 1}` in `(default)`: at most once an hour for a
    tester, and never over a hold that still stands, so an admin's hold and its note are left alone (one that has run
    out is written over; the admin audit keeps the record of it). The region is the real nation's, read there rather
    than taken from the save, because a game listens to the holds of its own region alone (`fadeHoldConnect`). It is
    hung on `civic`'s two save paths, the server's save and the permit, so it does not matter which way a page saves.
  - **The letters, the lists and the counts.** The warning letters (`jobs/mail/run.mjs`) and the admin portal's Fading
    list already read the hold beside the summary, so a credited nation is Active there and owed no letter. The front
    page's count of a region's active nations now reads them too (`functions/home.js heldSince`: one query for the
    holds fresher than the window, one read of each one's summary, and nothing counted twice), which mends admin holds
    in that count as much as the Reach's credits. The Frontier Orchestrator counts what `runHome` hands it.
  - **The tester is told.** The Reach's own page says that nothing fades in there, and that the days spent in it count
    for their own nation, in English and French.
  - **Tests.** `test/forbidden-fade.test.mjs` (in `test:fx`): the game's clock held in the Reach and running outside
    it, the helper, the counts and the source. `test/forbidden-enter-acct.test.mjs` (in `test:admin`): the credit
    written by a real save on the emulators, the hour's rest, an admin's hold left standing, and nothing written for a
    player with no nation. Section 8b of `test/forbidden-enter-e2e.mjs`: a real page in the Reach, the hold arriving in
    the player's own region, and their own nation Active after 40 days unplayed.

- **8c. Every real tally (done).**
  - **The figures are the region's own, by construction.** Every job and trigger that writes a real figure runs with no
    caller at all, so the Admin SDK answers it with `(default)` and a test nation is not there to count: the front
    page's figures and the Frontier Orchestrator (`home-live.js`), the World Ranking, the currencies, the statistics
    record, the warning letters, and the Discord trigger, which watches `devnews` in `(default)` and so posts no
    Dispatch of the Reach. The region itself is in no list either (`DATA.hidden`, PR 5). A test names each of them.
  - **Accounts were the one real gap, and it is closed.** Firebase Auth is one for both databases, so a test account is
    an account like any other wherever accounts are listed. `functions/stats.js gather` now leaves them out
    (`isTestAccount` in `functions/db.js`, the claim `frt` on Auth's own record of the account), which mends both of its
    callers at once: the nightly statistics record (`statsDays/{date}`, and so the Statistics page's whole history of
    accounts, visitors and registrations) and the admin console's Statistics page. A holder's own account is a real
    player's and still counts.
  - **Chat, the Certamen, referrals and payment.** A test session's lines in the world chat and the French chat, and
    its Certamen entries and votes, are written in the Reach's own database, so the real ones never hold them and no
    tally of them counts a test nation. The Reach's own tick (PR 11) moves its Certamen on and scores it there.
    Referrals and payment are shut to a test account rather than contained: `op: 'shop'`, `mail`, `discord`, `recruit`,
    `recruitOpen`, `recruitNote`, `joinLink` and `joinCard` are all in `FR_SHUT_OPS` (PR 6), so no checkout opens, no
    referral is filed and the Paddle webhook, which runs with no caller and reads only what a real checkout wrote, can
    never be about a test account.
  - **A call's region is its own world's.** Who is online asked the real world's list of regions, so the green dots
    never came up inside the Reach. It asks `ownRegion` now, as a save asks `saveRegion`: the real regions for a real
    caller, the Forbidden Reach alone for a test account.
  - **Tests.** `test/forbidden-real.test.mjs` (in `test:fx`): the account rule, `gather` leaving test accounts out of
    the day's record, and the source of every job, the trigger and the region check.
    `test/forbidden-tallies.test.mjs` (in `test:admin`): on both databases, every figure the real world keeps is taken
    with the Reach empty and again with a test session as busy as a tester can make it (a founding, two saves, lines in
    its own chat and in the world's and the French one, the Certamen, the survey, going online) and comes out
    identical, down to the front page's whole live document; the only thing written in `(default)` is PR 8b's hold,
    which moves no figure; and the Reach's own database holds all of the session.

- **Scope.**
  - **The Shop.** In a test session the game's `shopOwns`, `shopVip`, `shopMember` and `shopHeld` answer yes, and
    checkout is hidden. The server's `shopStep` and `checkout` refuse a test account, and gifts to one. Nothing is
    written to the real `shop/` or `finery/`.
  - **Fading.** Test nations never fade (every hold read through `fadeHoldOf`, and the game's own two lines). A
    test nation's save credits its real nation: the server writes `fadeHold/{realUid}` `{u: now, reg, fr: 1}` in
    `(default)`, at most once an hour and never shortening an admin's hold. The warning letters and the admin's Fading
    list read holds already; the active counts learn to (`functions/home.js heldSince`).
  - **Everything else real.** World and French chat, Certamen entries and votes stay in the Reach's own database;
    referrals and payment are refused to a test account outright; the account listings that count the world's players
    leave test accounts out, Auth being one for both databases.
- **Acceptance.** There is a test per item:
  - free unlocks in the Forbidden Reach, and none outside; no checkout possible;
  - a real nation idle for 40 days whose test nation saved yesterday is Active;
  - a test nation idle for 120 days does not fade;
  - statistics, the World Ranking, the front page's figures, the citizens tally and the gift counts are the same with
    and without a busy Forbidden Reach.
- **Depends on** 6. Behind the gate.

### 9. The region clock: 4× in the Forbidden Reach, 1× everywhere else (#770, #771, #772, #773)

Too large for one pull request, so it comes in three: **9a** the clock itself and the server's own timers, **9b**
edicts, growth and building, **9c** research, the Moon and gold. All three are done.

- **9a. The clock, and the sieges on it (done).**
  - **The clock.** `regionMs(reg, ms)` is how long a span of a region's own time takes in real milliseconds, and
    `regionNow(reg)` is the region's own clock; `regionSpeed(reg)` is the rate, 4 for `forbidden` and 1 for every other
    region. The rate is the server's (`functions/forbidden.js`, with `FR_SPEED` and `FR_CLOCK`), and the Reach's
    section of the game keeps a mirror of the same three, held to the server's by a test that runs both and compares
    their answers. The rate is read from the region's own id and from nothing else, so neither the gate's switch nor
    anything else can move a real region.
  - **Every stamp is real time; the waiting is what scales.** A stamp is read by the server, by every game of the
    region and by the jobs, so one clock for all of them is the only safe rule: a siege stamped in the region's own
    time would read to the game as a siege laid days from now, and it would ignore it. So nothing is stored on the
    region's clock. What a timer does instead is ask for its span in real milliseconds before it compares it with the
    clock: `SIEGE_MS` is a day of the region's own day, which is six hours in the Reach. The server asks through
    `callerMs` (a test account's call is the Reach's, every other caller's the real world's) and the game through its
    own `regMs`, which is the region the tab is playing in. A span kept in a record or a document, like a city siege's
    `ms` or a building's length, is a span of its region's time too, and is scaled where it is read.
  - **What accrues.** `regionNow` is for the other kind of timer, where the question is not a deadline but how much of
    the region's own time has passed between two real stamps: `regionNow(reg, b) - regionNow(reg, a)`, four times the
    real span in the Reach. The game's growth is of that kind (9b).
  - **The sieges.** Every wait the referee keeps for a siege is a span of the region the siege is in: the day before
    the final assault, the three days it may still come in, the city siege the people of the hex time, the hold after
    it is ready, and the hours an Economic Defence took to build. In the Reach a siege of a day stands ready in six
    hours and a city of under a million falls in seven and a half minutes instead of half an hour. The game reads the
    same sieges and scales the same waits through `regMs`, so what it draws and what the referee allows agree. The
    fade is on no region's clock at all: it is the real world's own, and nothing in the Reach fades (PR 8b).
  - **The lint list.** `test/region-clock.json` lists, by file, every raw read of the wall clock that still feeds a
    timer: 303 of them, 279 in the game. A read counts when it is compared with a stamp or subtracted from one, which
    is what a timer does with a clock; a stamp kept for the record, a cache key or a line of pacing does not.
    `test/region-clock.test.mjs` holds every file to its figure, so the list can only shrink. The daily jobs read
    `(default)` alone, so they never run the Reach and their own reads stay as they are.
  - **Tests.** `test/region-clock.test.mjs` (in `test:fx`): real time for all 27 real regions and for an id of no
    region at all, whatever the switch says; four times as fast in the Reach, so a week of it passes in 42 hours; the
    two helpers each other's inverse; the game's copy answering exactly as the server's, region by region; the war
    rules shortening every wait and no stamp; and the list. `test/forbidden-clock.test.mjs` (in `test:admin`) asks the
    referee itself on the emulators: a siege laid in the Reach is stamped with real time and stands ready in six real
    hours, the same siege laid in a real region waits its full day, and a city siege the same, seven and a half
    minutes against half an hour.
- **9b. The game's own three: building, the edict desk and growth (done).**
  - **Building.** Every work's length is a span of its region's own time, asked for in real milliseconds where the work
    is started: city buildings and their upgrades, walls and Economic Defence, the protection works, the bureau and the
    outfitters, bridges, roads, rails and crossings (laid and planned alike), the free factory, the monuments, and the
    blocks the build queue projects ahead of the one in hand. In the Reach a work quoted at eight hours is finished in
    two. The quote still says eight, because eight hours of the region's own time is what it costs; the countdown
    beside it is real, and runs from two. The floor the server holds a new waiting work to (`bqMinMs`, a tenth of
    its building's hours) is a span of the caller's own region's time as well, so the game's quarter lengths are
    not retimed as too short.
  - **The edict desk.** The gap between edicts is the region's own time, so a desk set to half-hourly brings one every
    seven and a half minutes in the Reach, with the head start after founding shortened to match, and a works an edict
    opened opens a quarter as soon. Nothing about the desk's own record changes: `issueClock` is a real stamp, as
    every stamp is, and only the gap it is stepped by is the region's.
  - **Growth.** What a nation's Productivity and Density have grown through is the days of its region's own time, so
    six real hours in the Reach are a day of growing. A computer nation grows with the world instead, whose age is
    real. The allowance the save permit keeps for a population follows the same clock, so a test session's growth is
    not refused as a save from the future.
  - **Left after 9b:** research, the Moon programme and the gold towns, which 9c took.
  - **Tests.** `test/region-clock.test.mjs` (in `test:fx`) runs the game's own growth clock at both rates (six real
    hours are a quarter of a day in a real region and a whole day in the Reach, and a computer nation is unmoved), and
    lists every site that writes a length, so none can go back to the wall clock; it also holds the save permit's
    allowance and the queue's floor to the region's clock. `test/forbidden-enter-e2e.mjs` (a CI browser suite) asks a
    real test session in the browser: a work of eight hours takes two in there, a real region asked from inside is
    untouched, the desk's pace is seven and a half minutes, and at home a work of eight hours takes eight again.
- **9c. Research, the Moon and the gold towns (done).**
  - **Research.** A study takes its region's own hours, so in the Reach it is finished in a quarter of the real time:
    the research edicts and laws have their say in those hours first, and the clock turns the result into the real wait
    the queue is stamped with. The works a laboratory or an institute builds go the same way, as do the floor
    emergency funding may not pass, the bounds an edict moves a study inside, the window a research effect runs for and
    the wait before a mandate may be ordered again. Research Credits come in over the days of the region's own time,
    four for each real day in there.
  - **The server's permit.** `rsSettle` takes the caller's own span and clock (`callerMs`, `callerNow`), so a study
    stamped for a quarter of its hours is not put back as too quick, and the credits counted since the last save are
    allowed at the region's own rate. Nothing else on the server knows these timers: the Moon and the gold towns are
    the game's to keep, as the stockpile is.
  - **The Moon.** A mission takes its region's own hours, and so do the second dish and what a mandate takes off a
    mission under way. An outpost's record already keeps its works in minutes since the landing, which are now read as
    the region's own minutes: the clock turns them into real time on the way out, and real time back into them on the
    way in. A colony's landing stays a real stamp, as every stamp does, so who reached the Moon first is unchanged.
  - **The gold towns.** Setting one up, growing it into a Town or a Boomtown, the time a hex on the road, the wait
    before it picks its next deposit, the day before it flees land it has lost, the tents a worked-out deposit leaves
    and the prospectors' hunch are all spans of the region's own time. The bars a day it digs are counted over the
    region's own days, upgrade by upgrade and rush by rush, as they always were.
  - **What a wait says.** A sentence that says when something will be ready now gives the real wait, in the Reach as
    anywhere: the second dish, an outpost's works, a town setting up or growing. A price still reads in the region's
    own hours, because that is what it costs.
  - **Left over**, in `test/region-clock.json`: the spans a record keeps for a truce, a tribute, a grace or a joint
    exercise (with the war timers); the world's own gold deposit calendar, which is shared by every nation in the
    region and would need the clock's inverse to scale; what the stockpile makes and eats a day, which growth and
    building now outrun in the Reach; and the windows that only show a thing for a while, which nothing waits on.
  - **Tests.** `test/region-clock.test.mjs` runs the server's permit both ways: a study stamped for a quarter of its
    hours is put back in a real region and kept in the Reach, and a day's credits counted in six hours are refused
    outside and allowed in there. It also lists every site in the game that writes one of these lengths.
- **Scope.**
  - One helper in the game and one on the server, `regionNow(reg)` and `regionMs(reg, ms)`: 4× for `forbidden`
    (`FR_SPEED`) and 1× elsewhere.
  - Every timer goes through it: edicts, growth, building, research, the Moon, gold, and the war timers as they are
    built.
  - Too large for one PR, so it comes in three:
    - 9a: the helpers, the server, and a lint test listing every raw `Date.now()` that feeds a timer (done);
    - 9b: edicts, growth and building (done);
    - 9c: research, the Moon and gold (done).
  - The daily jobs read only `(default)`, so they never run the Forbidden Reach.
- **Acceptance.**
  - A test proves every helper returns real time for all 27 real regions (and with the switch on).
  - A week of the Forbidden Reach passes in 42 hours.
  - The lint list only shrinks.
- **Depends on** 5. Behind the gate.

### 10. A crowded region: 31 computer nations (#774)

- **Built (11 December 2026).** The owner asked for 25 more, named as the first six are, of every size: some medium,
  some with several cities, roads and bridges, small ones, and two of 200 hexes. They are records in `REGION_FR.npcs`
  like the first six (`game/parts/js/0020-forbidden-reach.js`), not documents seeded into `forbidden`: a computer
  nation is worked out by every page from its record, so the region is the same everywhere with nothing to seed and
  nothing written to either database.
  - **Who.** Two great powers of 200 hexes, Graticule (the Gridded Dominion) and Mappa Mundi (the Illuminated Empire);
    six of 50 to 64 hexes with three or four cities each, Cartouche, Portolan, Cadastre, Rhumbline, Incunabula and
    Imprimatur; eight middling ones of 17 to 24 hexes, Neatline, Hachure, Isobar, Colophon, Stipple, Toponymy, Rubric
    and Azimuth; and nine small ones of a town, Inset, Stet, Ibidem, Obelus, Deckle, Trap Street, Lacuna, Watermark and
    Kerning.
  - **Where (`placeNpcs`).** `wave: 2` places them after the first six, which keep their capitals. `on` stands a nation
    named like a landmass on it (Cartouche, Watermark, Colophon, Stet, Obelus, Ibidem, Deckle on the Deckle Edge). A
    nation with `land` stands far enough from the others to hold it, and on a landmass big enough. A nation that builds
    bridges stands on a strait, where land of another landmass is one or two water hexes away (a great power within 4
    hexes of one). Real regions' records carry none of these fields, and every real capital is where it was.
  - **Land (`npcLandOf`).** `land` gives a nation its hexes outright; without it a nation holds what its people give it,
    as before. The territory and the cities both honour it.
  - **Cities (`npcCities`).** A nation with more than two city names (only these eight) has one city for every 16 hexes,
    as far as its names go, 4 hexes apart and up to 13 from the capital: Graticule 7, Mappa Mundi 6, the six 4 each.
    Every other nation keeps the old rule.
  - **Roads and bridges (`frNpcRoutes`, `game/parts/js/2026-12-11-reach-nations.js`).** `roads: true` joins each city
    to the nearest one on the network over the nation's own land; `bridges: n` lays up to n bridges across one or two
    water hexes between parts of its land that are far apart over land or not joined at all, each with a road on to the
    nearest city. They are routes of the kind a player's record holds (`n.infra`, `mpRouteShape`), worked out once on
    the land the computer nations hold with no players around, finished long ago, and carried as a getter that is never
    saved. So the map draws them and a hex a player takes cuts them as it would a player's own. 32 roads and 5 bridges
    (Graticule, Mappa Mundi, Portolan 2, Rhumbline). `mpRouteStatus` counts a computer nation's routes in the region it
    is in.
  - **Tests.** `test/forbidden-nations.test.mjs` (in `test:fx`) runs the game's own placement, land, cities and routes on
    the Reach's generated map. `test/forbidden-region-e2e.mjs` checks the same in a browser: 31 nations, 200 hexes each
    for the great powers, every route whole and open.
- **Still open.** Tiers I to X, and the bases, divisions, designs, pacts, stalls and wars of idea 350, come with the
  parts that build them.
- **Depends on** 5, 9. Behind the gate.

### 11. The Forbidden Reach's own tick (#772, done)

- **Built (11 December 2026).** `functions/forbidden-tick.js`, run by the every-minute `haaleshExileClock`, so no new
  scheduled function is deployed.
  - **The rate.** The server's five-minute work runs every 75 seconds in the Reach (`FR_TICK_MS`, 300 s / `FR_SPEED`).
    The clock fires every minute, and a minute that starts a 75-second slot runs the tick (`frTickDue`): four minutes in
    five, so every slot runs once, 1,152 times a day. The minute is the one the scheduler meant (`scheduleTime`), so a
    late start keeps its slot.
  - **The cost.** Between slots it reads nothing. In a slot its first read asks the Reach's database for one test nation
    (`nations`, one document, no fields); with none, it stops there. So while nobody tests, it costs one read every 75
    seconds.
  - **The context.** The jobs run as the Reach (`asReach` in `functions/db.js`): the context a test account's call has,
    with no caller. Every helper they call reads and writes the Reach's database and keeps its clock, including the
    helpers that pick their database by context (the Certamen's Club week, `grantPrizeWeek`), so nothing reaches
    `(default)`. A job's failure is reported and stops no other job; the tick's own failure is logged and never stops
    the exile timer or the Greywater tide that share the clock.
  - **What it runs: the Certamen.** The Reach's edition opens, its gallery opens, its results are published and its
    winner's Club week is granted on time, whether or not a tester has the page open (until now only a tester's call
    moved it on). It keeps the world's calendar, because the page draws its dates from the same one. Its line goes to
    the Reach's own chat alone (`annRegions` in `functions/certamen.js`): before, a test account's call wrote it under
    the 27 real regions' ids in the Reach's database, where nobody read it.
  - **And the resolver** (#793, `docs/ca-resolver.md` › The tick): what has fallen due in the Reach (a march arriving,
    a siege ending) is resolved every 75 seconds, in its own database. One read when nothing is due.
  - **What it will run.** `FR_TICK_JOBS` is the list. The computer nations' own turns (idea 351) are one of its
    jobs: their armies (`functions/ca-npc.js`, docs/ca-npc-armies.md, #810). So is the region's base map
    (`functions/ca-base-map.js`, docs/ca-base-map.md, #1200). Whatever a later trigger would have done in the
    Reach joins it too.
- **Every job, and the Reach.** Each of the server's jobs either runs the Reach at its rate or skips it:

  | Job | Runs | The Reach | Why |
  | --- | --- | --- | --- |
  | Certamen (`ctTick`) | `homeLive`, 5 min | runs, every 75 s | a test session's entries and votes are in the Reach's database |
  | Citadel Ares resolver (`resTick`, #793) | `caResolveTick`, 5 min | runs, every 75 s | the Reach's marches and sieges fall due in its own database; the real tick does nothing while `ca1` is off |
  | Computer nations' armies (`npcTick`, #810) | `caResolveTick`, 5 min | runs, every 75 s | the Reach's are mustered and reinforced in its own database, at its rate; the real tick does nothing while `ca1` is off |
  | Base map (`mapTick`, #1200) | `caResolveTick`, once an hour | runs, every 75 s | the Reach's document is in its own database; one read while its daily check is not due. The real tick does nothing while `ca1` is off |
  | Colloquium (`ccTick`) | `homeLive` | skips | staff hold a session from their own accounts, so it is always in `(default)` |
  | Citizens (`citizensTick`) | `homeLive` | skips | the gamewide count leaves test nations out (PR 8c) |
  | New-edict reminders (`edictPushTick`) | `homeLive` | skips | a phone reminder for new players; a tester sees the edicts in the game |
  | Front page, Frontier Orchestrator (`runHome`, `efoRun`) | `homeLive` | skips | the Reach is never on the front page or a frontier |
  | The exile's computer nation (`refreshExileNPC`) | `homeLive` | skips | Cloudspine's own |
  | Haalesh exile timer, Greywater tide | every minute | skips | events of two real regions |
  | Staff alerts | GitHub, 15 min | skips | real reports, payments and saves; the Reach's bug reports are on the portal's Bug reports page (PR 14b) |
  | Letters by post | GitHub, hourly | skips | mail is shut to a test account (`FR_SHUT_OPS`) |
  | Currency | GitHub, daily | skips, for now | see below |
  | Statistics | GitHub, daily | skips | real figures only (PR 8c) |
  | Region maps, World Ranking | GitHub, nightly and weekly | skip | the Reach is on neither the front page's maps nor the ranking |
  | Riddle | GitHub, weekly | skips | one riddle a week for each real region; the Reach has none |
  | Discord (`discordDispatch`, a trigger on `devnews/`) | on a write | no trigger added | the Reach posts nothing to the real Discord |

- **Left over.**
  - **Currency rates.** The currency engine (`jobs/fx`) values one day of a region at the world's date, so the Reach's
    currencies show no rates. Running it at 4× means four of the Reach's days for every real day, caught up by each
    run of the job (GitHub starts it about three times a day here), in the Reach's database. It is its own pull
    request, if testers need rates.
  - **The Certamen's calendar** stays the world's: a week of it in 42 hours would need the page's calendar on the
    Reach's clock as well.
- **Tests.** `test/forbidden-tick.test.mjs` (at the front of `test:admin`): the rate (every slot of a day once, four
  minutes in five); the cost (no read between slots, one read and no job with no test nation); the context (every job
  as the Reach, its database and clock, a failing job stopping no other, nothing left on the caller's context); on the
  emulators, the Reach's Certamen moved by the tick alone from its announcement (in the Reach's chat only) to its
  results and its winner's Club week, all in the Reach's database, with `(default)` snapshot whole before and after and
  unchanged; and the wiring (the clock runs the tick on the scheduler's minute, and `homeLive`, the Discord trigger and
  every GitHub job never open the Reach's database).
- **Acceptance.** The tick touches only the `forbidden` database, and with no test nation it costs one read.
- **Depends on** 4, 9. Behind the gate.

### 12. Tester tools (#775, done)

- **Built (11 December 2026).** The owner: "add the testers today". An admin grants a test nation materials, gold bars
  or a research era, or resets it:
  - **in the admin portal**, Forbidden Reach › Testers: each holder's row has **Tester tools** once they have a test
    nation, and opens the form under the table;
  - **inside the Reach**, from an admin's own test account (the claim `fra`, PR 6): **Tester tools** in the banner opens
    a page of its own, with any test nation of the region to choose, its own first.
- **The form is a lazy page** (since 12 December 2026, #784; docs/game-source.md › Lazy pages). Only admins open it, so
  it is `game/lazy/frtools.js`, a file the game fetches the first time the form is shown, not part of the script every
  player downloads. The game keeps what must work before then: the grants a tester's game applies, the portal row's
  button, the banner's button, the menu entry and who may see them.
- **The tools** (`FR_TOOLS` in `functions/forbidden-tools.js`):
  - **Materials:** up to 100,000 of any of the five, added to the stockpile as far as its storage allows.
  - **Gold:** 1 to 1,000 bars (gold has no storage limit).
  - **Research era:** eras 2 to 6. Every technology of the eras before it, on all six tracks, and the institution's
    level those allow (era 3: tiers I–VIII, 240 technologies, level 2). Research is never taken away, so an earlier era
    gives nothing; to go back, reset. It waits until the nation has founded its National Laboratory, and the tester is
    told so.
  - **Finish everything** (27 December 2026): every technology of the Research Programme, and, for the steps kept on the
    server (docs/server-pages.md, Steps), `FR_ALL_RC` Research Credits once and whatever is under way at its end. Used
    again it ends the next studies. For an admin's own test nation alone: those pages open to no other test account.
  - **Reset:** the test nation is dissolved and the Ministry founds it again at once from the same particulars, as
    Settings › Dissolve nation does in the Reach (PR 7).
  - **Units** (19 December 2026, #800): up to 500 each of the tier I models the blueprints have (`FR_UNIT_MODELS`:
    bolt-action rifle squads and landships), at the mark the test nation's design has now (#815,
    [docs/ca-sections.md](ca-sections.md): Mk 1 until a section is upgraded). The server seals them in the test nation's army ledger in the Reach
    (`build` entries, `o: 'frTool'`) before it writes the grant, so they are there at once: they wait in the reserve of
    the nation's first military base, ready to form divisions ([docs/ca-divisions.md](ca-divisions.md)). The game
    marks the grant taken with a line in its record and changes nothing else.
  - An optional note goes in the audit log and in the tester's record.
- **How a tool reaches the game.** The test nation's record is its own game's to save, so the server never writes
  it. A tool writes a grant: `frGrant/{test account}` `{g: [{id, k, …, t, by, why}]}` in the Reach's database, the last
  40 kept, written by the server alone and read by that test account's game alone (`firestore.rules`). The game
  listens to it, applies each grant once to the nation that held the account when it was given (founded before `t`),
  remembers it (`n.frgd`) and writes a line in its record (`frgift`). A game open at the time takes a grant at once,
  and a closed one when it is next opened. A grant given before a reset never reaches the new nation.
- **The save permit.** The research rules take back technologies nobody paid for, so a research era would not
  survive a save. For a test account whose research has changed, the permit reads its grants (one read, in the Reach
  only) and lets in exactly what its era grants, or *Finish everything*, give (`frGiven`, `rsSettle`'s `given`): those technologies count as
  held, and the institution may jump to their level. Anything beyond them is still taken back.
- **Checks.** Every tool is refused unless its target is a Forbidden Reach test account (`frOf/{uid}` in `(default)`)
  with a nation in the Reach, so a real account and a real region are never touched. The portal's way in is an
  admin's (the console's own check); the Reach's is a test account with the claim `fra` whose holder is still an admin.
  Every tool is written to the audit log (`adminAudit`, action `fr_tool`, with the tool, the way in, the holder and a
  line saying what was given).
- **The hook for later grants.** A later part adds its own kind of grant (a design tier; units, #800, are the first) as an entry of
  `FR_TOOLS` on the server (what it takes, and its line in the audit log) and of `FRG_APPLY` in the game
  (`game/parts/js/2026-12-11-reach-tester-tools.js`: how it changes the record, or `null` while it cannot yet be
  applied), and, if the save permit would take it back, lets it in there as the research era is. A game that does not
  know a kind leaves it waiting.
- **Tests.**
  - `test/forbidden-tools.test.mjs` (at the front of `test:admin`): what each tool takes; the technologies and level
    each era gives; the research rules keeping an era's research with a grant, taking it back without one, and
    taking back whatever lies beyond the grant; on the emulators, every tool refused for a real account, for a test
    account with no nation and for a bad amount, with both databases unchanged; each tool writing one grant in the
    Reach's database and one audit entry, and nothing else; the last 40 kept; the portal's list naming each test
    nation; the Reach's way in for an admin's own test account and for nobody else; and the save permit, through
    the Functions emulator.
  - `test/forbidden-enter-e2e.mjs`: the admin's test account opens the tools from the banner, grants its own nation gold
    and materials (taken at once, with a line in its record), sees a research era wait for the laboratory, grants the
    other tester gold (taken when they next come in), and resets its own nation, whose new founding takes none of the
    old grants. Back in the portal, the admin opens the tester's row: the form's file is fetched only then.
  - `test/lazy-pages.test.mjs` (`test:fx`): the form, its portal section and its buttons, from the lazy file alone.
- **Depends on** 6. Behind the gate: the tools act in the Reach alone, and no player sees them.

### 13. Scenario buttons (#776, done)

- **Built (14 December 2026).** Every tester inside the Reach (not only an admin's test account) has **Scenarios** in
  the banner, beside the tester tools, and in the menu. It opens a page of its own with six scenarios, each setting a
  situation up at once between the tester's own test nation and one of the Reach's 31 computer nations, which the
  tester picks (those sharing a land border first, each marked if a war or a pact already stands between them):
  - **Start a war with me:** the computer nation declares war, as the computer nations' own declarations do
    (`npcWarTick`): `n.wars[npc] = {t, by: 1}`, any old peace gone, the old war kept in the history, and a line
    (`npcwar`) in the record.
  - **Besiege my capital:** the computer nation lays siege to the test nation's capital, declaring war first if there
    is none. It is the same `sieges/{a}_{d}_{t}` document a player's siege is (with `npc: true`), so the Overview's
    notice, the notices list and the computer nation’s war box show it. A computer nation makes no final
    assault: the siege lifts when `SIEGE_MAX` has passed (the notices say when), with a peace, or with a surrender.
    At most three stand at once; asking for the same one again is answered with the one standing.
  - **Send me a casus belli** (#840, [ca-casus.md](ca-casus.md)): the computer nation sends one with three demands. The
    tester sees the pop-up, the countdown and the headline, and may begin the war once the time to answer has passed;
    the computer nation does not. Refused while at war and under a pact; asked again, the one that stands.
  - **Go to war with me while I was away** (#841): as if nobody had played the test nation for 14 days, the computer
    nation's casus belli leaves no time to answer and its war has begun, with the same grant as the first scenario. The
    tester sees the pop-up a player finds who comes back to a war. Refused as "Start a war with me" is, and when there has
    been a casus belli between the two lately (`fr_scen_casus`).
  - **Declare war on me without a cause** (#843, [ca-undeclared.md](ca-undeclared.md)): the computer nation declares war
    without a casus belli, with the same grant as the first scenario. The tester sees the pop-up, the countdown to its first
    attack and the headline. The countdown is a player's: the computer nation's own strikes do not wait for it. Refused as
    the one above is.
  - **Answer my casus belli** (#842): the computer nation answers the one the tester sent it, with an apology as its
    counter-offer. Refused while none of the tester's to it stands, or once it has been answered (`fr_scen_casus`).
  - **Besiege and take a base** (#832, [ca-sieges.md](ca-sieges.md)): the computer nation gets a base on its land near the
    tester's, with the same grant as the first scenario when there is no war yet, and the tester's first division at home
    besieges it. The final storm comes after two minutes and always wins; the land stays the computer nation's. Refused
    with no division at a base (`fr_scen_div`), while such a siege of that nation is on (`fr_scen_many`), with no way
    there over land (`fr_scen_far`) and while the battle's numbers are not set (`fr_scen_cfg`).
  - **Offer me a ceasefire** (#845, [ca-ceasefires.md](ca-ceasefires.md)): the computer nation offers one of two days, in a war
    the server keeps: *Go to war with me while I was away* begins one. A computer nation takes every ceasefire it is offered.
  - **Offer me peace** (#848, [ca-cards.md](ca-cards.md)): in such a war the computer nation offers peace, each side keeping the
    land it holds. The tester answers on the card in the war channel, or in the war box. Refused with no such war
    (`fr_scen_peace`).
  - **Ask me for passage** (#927, [ca-passage.md](ca-passage.md)): the computer nation asks to let its armies over a few hexes of the
    tester's land for a day, against a promise. The tester answers in the private room, and can call it off after that. No army of its
    comes: computer nations do not march. Refused while at war, while there is a request or a passage between the two, and for 7 days after
    the tester refused it (`fr_scen_ask`).
  - **Let my army fade** (#851, [ca-quit.md](ca-quit.md)): the tester's army counts as one nobody has commanded for 14, 25, 35 or 50 days, or as
    played again, for 6 hours, and a day of its bases runs at once at every press. No computer nation is asked for. Refused without a
    base (`fr_scen_base`).
  - **Offer me a pact:** the computer nation offers a treaty (non-aggression by default; trade, research or joint
    training to choose), which waits on the Diplomacy page under Treaties as a player's offer does. Signing it
    (`trAnswer`) puts it in force at once: the computer nation has no record to read, so its side is not checked.
- **The page is a lazy page** (`game/lazy/frscen.js`); the game keeps the war's grant, the banner's button, the menu
  entry and who may see them (`game/parts/js/2026-12-14-reach-scenarios.js`).
- **How it reaches the game.** The server never writes the record. A war is a grant (`k: 'war'`, section 12's
  `frGrant`, applied once by `FRG_APPLY.war`); a siege and a pact are the documents the game already reads.
- **Checks** (`functions/fr-scenario.js`, `civic` op `frScenario`):
  - refused for any account outside the Reach (`fr_scen_real`, before anything is read), for a test account with no
    nation in the Reach (`fr_scen_nation`), and for any computer nation that is not one of the Reach's;
  - a war is refused while one stands (in the record, or a war grant the game has still to take: `fr_scen_war`), and
    a war or a siege while a non-aggression pact or joint training binds the two (`fr_scen_pact`);
  - a pact is refused while at war (`fr_scen_peace`) and while one of that kind is in force (`fr_scen_exists`);
  - a fourth standing siege is refused (`fr_scen_many`);
  - a dozen presses in a row, then one every five seconds (`fs:{uid}`).
  No admin audit entry: the grant, the siege and the treaty are the trail, in the Reach's database alone.
- **The hook for later scenarios.** A later part adds its own (part 1's "Send me a convoy" and "Spy on me", still to
  build) as an entry of `FR_SCENARIOS` on the server (what it writes, in the same transaction) and of `FRS` in the game,
  with its words in `frsDone`; one that changes the record adds its grant to `FRG_APPLY`. The unit test checks the two
  lists match.
- **Tests.**
  - `test/fr-scenario.test.mjs` (`test:fx`): the scenarios the same in the server and the game; every one refused
    outside the Reach before anything is read; civic's route and pace, and `trAnswer`'s branch for a computer nation;
    the war's grant (once, and only a computer nation); the computer nations to choose from and what each press sends;
    the page from its lazy file alone; the war box and the notices of a computer nation's siege; and nothing of it in
    a real region (menu, banner, page, press).
  - `test/fr-scenario-admin.test.mjs` (`test:admin`, through the Functions emulator): every refusal above, with both
    databases unchanged for a real account; each scenario writing what it should in the Reach's database and nothing
    in the real world's; signing and declining a computer nation's offer.
  - `test/forbidden-enter-e2e.mjs`: the tester opens Scenarios from the banner, starts a war (the game takes it at
    once), is told the war is on when pressing again, sees the siege on the Overview, signs the offered pact on the
    Diplomacy page, and finds neither the button nor the page once home.
- **Depends on** 6 and 12 (the grants). Behind the gate: scenarios act in the Reach alone, and no player sees them.

### 14. Report a bug on every page (#929)

Too large for one pull request, so it comes in two: **14a** the tester's side, the button, the picture, the form and
the report itself, and **14b** the team's side, the Reach's reports on the admin portal's own bug page with their
tag, their filter and their statuses. Both are done.

- **14a. The button, the picture and the report (done).**
  - **The button.** In a test session one button sits in the banner's top right corner on every page, above every
    popup, and it is in no real region at all. The banner keeps room for it, so its words never run under it, and on
    a phone it says "Bug" alone. (Until 11 December 2026 it sat in a corner of the screen, in a root of its own, where
    it covered the toasts and the phone's menu; the owner asked for it in the banner.) The sheet it opens still has a
    root of its own outside the game's (`fr-bug-root`), so a drawing never takes it away. The picture leaves the
    button out, and pressing it is no step of the trail. While the tutorial's guide is open the whole page waits for
    it, the banner too, so the button is pressed once the guide is closed.
  - **The picture.** Pressing the button draws the page again inside an SVG and paints it onto a canvas, so the
    picture is the screen as it was before the sheet opened, with no permission asked and no second window. The
    page's own styles come along, every canvas and every picture of our own is baked in, scripts are left out, the
    button's own root is left out, and every password box is blanked. A tester whose picture came out wrong swaps in
    their own, chosen or pasted, and no report is sent without one.
  - **The form.** What happened (required), what they expected, and how bad it is: "I can't go on", "Something is
    wrong", "It looks wrong" or "An idea".
  - **What goes with it**, listed in the sheet before it is sent and nowhere else: the game's build and the server it
    is talking to, the region, the page and any popup that was open, the browser, the screen, the language, the time
    zone, the Reach's clock, the nation in a line, the load time and the memory, the errors and warnings this tab
    hit, the calls that failed and why, and the last thirty things the tester did. What the sheet lists is what the
    report carries, line for line, which a test holds it to.
  - **Never sent.** No password, no sign-in token, no letter and no line of chat is gathered at all. The trail of
    what was done keeps a button's own words, but inside a letter or a chat it keeps only the press. It is held in
    the tab's memory alone, under no key anywhere.
  - **Where it goes.** The report is the Reach's own: the test account writes it in the Reach's own database, beside
    everything else of the region, so it is wiped with the region at the end and the real world's records never hold
    it. Its number says where it came from: `FR-VIT-XXXX`, beside the `VIT-XXXXX` of a report from a real region, and
    the number is reserved as any other number is (`bugTicketKeys`, in the rules of both databases). The tester reads
    their own reports, and the team's answers, on the Reach's own Report a bug page as they would at home.
  - **Tests.** `test/forbidden-bug.test.mjs` (in `test:fx`): the button is a test session's alone, the picture comes
    before the sheet, no words and no picture are each refused, the report carries the page, the words, the severity
    and the picture, what the sheet shows is what is sent, and the trail is thirty long and in no store.
    `test/forbidden-db-rules.test.mjs` (in `test:rules`): a tester's report is written in the Reach's database with
    its number reserved, names no real region, is read by its tester and the team and by nobody else, and is refused
    in `(default)` to everyone. Section 14a of `test/forbidden-enter-e2e.mjs` does the whole of it in a browser on the
    emulators: no button at home, the button in the banner's top right corner of every page in there (and on a
    phone), the picture, the refusals, the
    `FR-VIT` number, the report and its picture in the Reach's database and nothing of it in the real world's, the
    sheet's own lines against what was sent, and a token and a typed line in neither.
  - **Left for 14b:** the admin portal's bug page showing the Reach's reports beside the real ones, tagged and
    filtered, with their statuses and the letter that tells a tester theirs is fixed; drawing a box or an arrow on
    the picture; and the server's own build in the technical details, which the game is not told today.

- **14b. The team's side, the marks on the picture and the server's build (done).**
  - **On the portal's Bug reports page.** The Reach's reports are listed beside the real ones, newest first, each
    wearing a "Forbidden Reach" tag in the Reach's colour, and a second row of filters, Everywhere, Real regions and
    The Forbidden Reach, picks them out (it shows only once a report of the Reach is there, so the page is otherwise
    as it was). The count beside the page in the menu and on the overview counts the Reach's new ones too, once the
    page (or Needs attention) has listed them in that tab: the admin's own game asks the Reach's database for nothing
    until then, as it asks it for nothing before observing (PR 5). Every status
    is theirs too (New, Investigating, Waiting for player, Confirmed, In progress, Fixed, Closed), with the note, the
    conversation, the staff's own notes and the picture on request. A test account has no real nation to inspect and
    the public known bugs are the real world's, so a Reach report offers neither Inspect nor Add to known bugs nor
    Link duplicate.
  - **Answered in the Reach.** The admin's own tab reads and writes a Reach report in the Reach's own database
    (`src/shim.js`, `bugFs`: PR 4's handle, signed in as the admin, whom the wall lets in), never in `(default)`:
    its status and note, the letter that tells the tester, its conversation, its staff notes and its deletion.
    Confirming one lists it on the Reach's own known bugs, which its testers read beside their form, never on the
    public list. A Reach that cannot be read leaves the real reports listed, with a line saying so.
  - **The tester is told** by the game's own letter, written in the Reach under the test account, and by the game's
    own notice at their next load in the Reach; their Report a bug page shows the status and the team's note.
  - **A box or an arrow.** Under the picture the tester chooses a box or an arrow and drags across it; Undo and Clear
    take marks away. The marks are kept in the picture's own pixels, drawn over it in the sheet, and drawn into it
    only when the report is sent, so the team gets what the sheet showed. A new picture starts with none.
  - **What we send, taken at the press.** The rows under What we send are worked out once, when the button is
    pressed, as the picture is taken, and the report sends those same rows. 14a worked them out again at sending, so
    the seconds in the session and every "ago" in them had moved on by then for a tester who took their time.
  - **The server's build.** The server works out its own build from its own source (`functions/build-id.js`: a hash
    of every `.js` and `.json` at the top of `functions/`, read once per instance), the way the game's build is the
    hash in its file name. Deploy writes nothing into it, so a deploy still skips the functions that did not change.
    The test account asks once a tab, when the button is pressed (`accounts` op `frBuild`, a test account's or an
    admin's question alone), and the report says `Server: <project> · build <hash>`, or that it could not be had.
    `node tools/server-build.mjs` gives the build of a checkout, to match a report against a commit.
  - **Tests.** `test/forbidden-bug.test.mjs`: the marks over the picture and drawn into what is sent, the server's
    build asked once, its hash and who may ask, the portal's tag, filter and missing Inspect and known-bug buttons,
    both pages loaded and counted (the count never asking the Reach), and every answer to a Reach report routed to
    the Reach's database.
    `test/forbidden-db-rules.test.mjs`: the admin answers a tester's report in the Reach, the tester reads the
    letters, nobody else does, and the real world's records hold none of it. `test/forbidden-enter-acct.test.mjs`: the
    server tells a test account and an admin its build, and nobody else. Section 14b of
    `test/forbidden-enter-e2e.mjs` does it in a browser: a box and an arrow drawn and found in the picture sent, the
    server's build named, the portal's tag and filter beside a real report, Confirmed and Fixed with a note written in
    the Reach, the tester told and their page showing the note, and nothing of it in `(default)`.

- **Scope.**
  - **The button.** In the Forbidden Reach, a "Report a bug" button sits on every page and above every popup, always in
    the banner's top right corner.
  - **The screenshot is mandatory.** Pressing the button takes a picture of the screen as it is, before the form opens,
    and the report cannot be sent without one. The tester may draw a box or an arrow on it, or swap in their own
    picture.
  - **The form.** It asks:
    - what happened (required);
    - what they expected;
    - how bad it is: "I can't go on", "Something is wrong", "It looks wrong" or "An idea".
  - **Technical data, attached by itself:**
    - the build of the game and of the server;
    - the region, the page and any popup that is open;
    - the device: browser, system, screen size, language, time zone, and touch or mouse;
    - the latest console errors and warnings, with where they happened;
    - the last 30 things the tester did (buttons pressed and pages opened), with times;
    - failed server calls in the session: which call, the error and the time, but not what was sent;
    - the load time, and the memory used where the browser gives it;
    - the Reach's clock, and a summary of the nation: its tier, its wars and its marches under way.
  - **Never sent:** passwords, sign-in tokens, letters or chat text. A "What we send" link shows the exact data before
    sending. The list of recent actions is kept in the tab's memory only, and leaves only inside a report.
  - **The team's side.** Reports go to the existing bug page in the admin portal, tagged Forbidden Reach, with a filter.
    Each has its picture, its data in a panel that opens, and a status: New, Seen, Fixed, or Won't fix (the page's
    closed). The tester is told in the game when theirs is fixed, by the existing letter. Reports are never copied into
    the public GitHub issues; a fix names only the report's number.
  - **Kept until 30 days after go-live**, then deleted with the rest of the Forbidden Reach.
  - The bug report in real regions stays exactly as it is.
- **Acceptance.**
  - A report cannot be sent without a picture.
  - "What we send" matches what is sent, byte for byte. A test that seeds a password field, a token, a letter and a chat
    line finds none of them in a report.
  - No storage key holds the recent actions.
  - The bug page filters Reach reports and sets their status, and Fixed tells the tester.
  - Outside the Forbidden Reach, the bug report is unchanged (the gate's checks).
- **Depends on** 6, 7. Behind the gate.

### 15. The go-live switch (#777 and #778 built; the rollback export, #779, in 16; the Reach afterwards, #780, in 17)

**#777, the go-live button with a dry run (built).** The machinery, which turns nothing on by itself:

- **Where.** Admin portal › Forbidden Reach › Put a part live, below the switches. Admins only, through
  `adminConsole` (ops `caGoDry`, `caGoPress`, `caGoList`, `caGoCancel`). These ops are not in `CA_OPS`, because they act
  on the real world whatever the switches say. They always use the real world's database.
- **The dry run.** Tick the parts still dark and run it. It shows:
  - the nations in each real region, counted on the server, and the computer nations;
  - the server build;
  - for each part: whether it is still dark, whether it is ready, any press already waiting for it, and each go-live step
    with its own dry-run report;
  - what stands in the way, if anything.

  It writes nothing, not even the audit log.
- **One press, now or at a time.** A time is typed in the portal's own clock (Times shown in) and shown in UTC beside
  it. It can be a minute to thirty days ahead. The server runs the dry run again, and refuses the press if it fails or
  if its digest no longer matches the one the admin read. The digest covers the parts, their switches, whether each is
  ready, its steps, their verdicts, any press waiting and each part's last turn-back. It leaves out the nation counts, which change every few
  minutes.
- **Going live** (`caGoRun`). First the rollback export of every nation (#779, section 16): if it fails, nothing goes
  live. Then for each part, in the gate's order: its steps, then its switch (`parts.<key>: true`, `since.<key>`, `t`),
  written beside the switches already on. A press runs once:
  - a transaction takes it from `scheduled` to `running`, so a double click, a request sent again, and the clock
    arriving beside the admin's own call all find it taken;
  - a part already on is left as it is;
  - a press made again within ten seconds is the same document.

  A step that fails stops the press: that part's switch stays off, the parts after it are not touched, and the parts are
  free for a new dry run and press. The ready check runs again at go-live, so a press set for a time that meets a build
  in which its part is no longer ready puts nothing live.
- **At a time.** The press waits in `caGoLive/_next` (the queue). The every-minute `haaleshExileClock` reads the queue
  once a minute and runs each press in the minute it falls due. A failure there is logged and stops neither of the
  clock's other jobs. An admin can cancel a waiting press until it goes live.
- **A press that stopped half-way** (its instance died) is marked failed after 15 minutes, by the clock or by an admin
  (Stopped? Mark it…), so its parts can be pressed again.
- **Records.** `caGoLive/{press}`: parts, time, who pressed, state, results and any error. No rule lets a client read or
  write them. The audit log gets `ca_golive_pressed`, `ca_golive_scheduled`, `ca_golive_cancelled`, `ca_part_on` (one
  per part), and `ca_golive_done` or `ca_golive_failed`.
- **Nothing is ready yet.** Every part's entry in `CA_GOLIVE` has `ready: false` and no steps, so today every dry run
  says "not ready" and every press is refused. Each part's own go-live issue marks it ready (see "How a part registers
  its go-live" above).
- **Tests.**
  - `test/ca-golive.test.mjs` (in `test:fx`): the rules, the wiring and the portal's section.
  - `test/ca-golive-admin.test.mjs` (in `test:admin`) on the emulators: admins only; the dry run writes nothing; a press
    runs once; a time fires once; a cancellation; failures; a digest that no longer matches.
  - The browser suite `forbidden-region` checks the section and a dry run on the admin's page.

**#778, turning a switch back within 48 hours (built).** Ideas 342, 358 and 441: the first of the two ways back, the
one that keeps everyone's progress.

- **Where.** Admin portal › Forbidden Reach › Put a part live › Live in the real regions. Each part that is on is listed
  with the time it went live and the time its 48 hours end. Ops `caBackDry` and `caBack`, admins only, through
  `adminConsole` beside the go-live ops, always on the real world's database.
- **The 48 hours** run from `since.<key>`, which going live writes. Whether they are over is the server's answer: the
  list (`caGoList`'s `live[].open`), the dry run, and the confirmation's own transaction all decide it on the server's
  clock. After them, Turn back… is disabled with "Its 48 hours are over", and a confirmation is refused (`ca_back_late`).
  A part with no recorded time of going live cannot be turned back here.
- **The dry run** (Turn back…): when the part went live, how long is left, the nations, each of its turn-back steps with
  its own dry-run report, and what stands in the way (the 48 hours, a press for it still under way). It writes nothing.
  A step's dry-run problem is a warning only: turning back always goes ahead.
- **One confirmation, now only.** The server runs the dry run again and refuses it if it fails or if its digest no
  longer matches the one the admin read. Then one transaction:
  - turns the switch off: `parts.<key>: false`, with `off.<key>` (when) and `back.<key>` (the turn-back's id). The game,
    the server and the rules count only `parts.<key> === true` as on, so the part's pages, buttons and server requests
    close in every real region at once (an instance that read the switches less than 30 seconds before follows within
    that). `since.<key>` is kept for the record;
  - records the turn-back beside the presses (`caGoLive/{id}`, `kind: 'back'`);
  - logs `ca_part_off`.

  Then the part's turn-back steps run, and the turn-back ends `done` (`ca_back_done`) or `failed` (`ca_back_failed`).
  Confirmed twice within ten seconds, it is one turn-back.
- **Nothing is deleted.** Everyone's progress is kept, and the old war system is back because it never left: the parts
  add new fields and records beside the old ones and leave the old ones alone. What a part saved is set aside by the
  gate (hidden, its requests refused), and it is all found again if the part goes live once more. That takes a new dry
  run and press, with 48 hours of its own. Conquests and deaths since the switch stand.
- **A failed step** leaves the switch off. The section lists the part under Live in the real regions with "Run them
  again…", which runs the same dry run and one confirmation for its steps (`ca_back_again`). Finishing a turn-back
  already made needs no 48 hours. Until its steps have run, the part cannot be put live again: its go-live dry run says
  so.
- **Tests.**
  - `test/ca-golive.test.mjs`: the 48 hours, the digest, that the turn-back code deletes nothing and turns the switch off
    before its steps, and the section (Turn back… disabled once the server says the 48 hours are over, the dry run, the
    one confirmation).
  - `test/ca-golive-admin.test.mjs` on the emulators: on, off and on again, with every old field of the nations exactly
    as it was and what the part added set aside, not deleted; the 48 hours to the millisecond, through the console too;
    the dry run writes nothing; one turn-back for two confirmations; a failing step, run again; a digest that no longer
    matches, a press under way, a part that is off.
  - The browser suite `forbidden-region` checks the section's Live in the real regions on the admin's page.

**Left to other issues.**
- The old army fields are removed a week after go-live, in a PR of their own (section 16).
- Wars running at go-live pause for 12 hours: 1e-08, the one pause rule ([ca-pause.md](ca-pause.md)), registered as the last go-live step of `ca1`.
- What turning `ca1` back must do for the old system (the freed city slots kept for 48 hours, idea 441): its turn-back
  steps, in `ca1`'s go-live issue (1f-18), once the systems that free them exist.
- What each part does to the nations at go-live (Muster Day and so on): each part's own go-live issue.

### 16. The rollback export and the cleanup (#779 built; the cleanup next)

- **Scope.**
  - An export of every nation just before the switch, with an admin restore (dry run first, audited).
  - The export is deleted after 48 hours.
  - The old army fields are removed a week later, in a PR of their own.
- **Acceptance.** A restore in the emulators brings back the exact records, and the export is gone after 48 hours.
- **Depends on** 15.

**#779, the rollback export (built).** Ideas 358, 359 and 441: the second way back, for an emergency only. The first,
turning a switch back (#778), keeps everyone's progress; this one does not.

- **The export** (`functions/ca-export.js`, `caExportMake`). Each press makes one, just before its first switch goes
  on and before any go-live step runs. If it fails, nothing goes live: the press fails (`ca_export_failed`,
  `ca_golive_failed`), and the half-made export is deleted in the clock's next minute. A press whose parts are all on
  already, or not ready, makes none.
  - Every nation in the real regions: its five documents (`nations/`, `nationx/`, `nationp/`, `space/`,
    `summaries/`), each exactly as it is, in `caExport/{press}/caxRows/{uid}~{collection}`.
  - A nation's five are read together, in pages of 100 nations, each page at one moment (a read-only transaction). A
    record and its private halves therefore always agree (`xt`, `pt`).
  - `caExport/{press}` holds the parts, who pressed, when (`at`), the end of its 48 hours (`until`), how many nations
    and documents, and its state (`making`, `ready` or `failed`).
  - It is logged (`ca_export_made`), and the press records what it exported (`x`).
- **Admins only.** No rule lets a client read or write `caExport` or its rows, admins included
  (`test/ca-rules.test.mjs`). Admins see the exports only through the console.
- **Deleted after 48 hours**, whatever its state:
  - the every-minute clock reads `caExport/_live` beside the press queue, in one trip. In the minute an export's 48 hours
    end, it deletes the export and every row (`ca_export_deleted`);
  - Firestore's TTL on `exp` is the backstop;
  - point-in-time recovery (7 days) stays behind both ways back. The privacy page's promise holds: what a player deletes
    is gone from every backup within 14 days.
- **Where.** Admin portal › Forbidden Reach › Put a part live › Rollback exports, below Live in the real regions.
  - Each export shows when it was made, its parts, how many nations, and when it is deleted.
  - **Restore…** is offered only once each of its parts is off. A part still live shows "Turn ca1 back first." After 48
    hours the button is disabled.
  - Ops `caRestoreDry` and `caRestore`, admins only, through `adminConsole`, always on the real world's database.
- **The dry run** writes nothing. It shows:
  - when the export was made and how long is left;
  - the nations it would put back;
  - those deleted since (they stay deleted: a player's deletion stands);
  - those founded since (kept as they are);
  - the accounts that paid since.

  It refuses while a part is still live, while a turn-back's own steps have not finished, or while a press for the
  part waits or runs.
- **One confirmation, with RESTORE typed.** The server runs the dry run again and refuses it if it fails or if its
  digest no longer matches (`ca_changed`). The 48 hours and the switches are checked again inside the confirmation's
  own transaction (`ca_restore_late`, `ca_restore_live`). The restore is recorded on the export and logged
  (`ca_restore`); two confirmations at once are one restore. Then:
  - **each nation is put back in a transaction of its own**: its five documents as they were exported. One absent then
    is removed (a space record started since). Its revision moves one past the one it holds now, so every open page
    takes the restored record as the newest save (`syncOwnNation`), and a page's next save meets the newer revision
    rather than writing over it. `storageV` and `iq` stay where they are set, as a save keeps them;
  - **the purchases are applied again.** A restore never touches the billing records, `shop/` or `finery/`, so nothing
    bought is lost. Every account with a payment, a subscription change, a refund or a chargeback since the export
    (`shopTx.paid`, `shopSubs.occ`, `shopAdj.occ`) is worked out again from its billing records (`shopResettle`, the
    same `settle` a Paddle notification runs).

  It ends `done` (`ca_restore_done`) or `failed` (`ca_restore_failed`). A failed or stopped restore is run again from
  where it stopped (`ca_restore_again`): each nation put back is marked on its row, and none is put back twice. A
  restored export cannot be restored again.
- **What it does not undo.** Nations founded since are kept. Alliances, wars, chat, the Assembly and the market are not
  in the export. A nation's game catches up the hours since the export on its next visit, as after any time away.
- **Tests.**
  - `test/ca-golive.test.mjs`: the export before the switches and the steps, nothing live without it, the clock's
    deletion, a restore that never founds or revives a nation, what a confirmation must match, and the section's exports
    (Restore… once the part is turned back, the dry run, RESTORE typed before it goes).
  - `test/ca-golive-admin.test.mjs` on the emulators: the export of every nation's five documents, exactly, before the
    go-live step; the rehearsal (export, players play on, a space record, a deletion, a founding and a purchase, the
    part turned back, the restore: the records exactly as exported, the purchase still owned and worked out again); two
    confirmations; the 48 hours to the millisecond; the clock's deletion in its minute; a failing export; admins only.
  - `test/ca-rules.test.mjs`: closed to every client, admins included.
  - The browser suite `forbidden-region` restores an export on the admin's page, after typing RESTORE.

### 17. After go-live: reset, not wiped (#780 built; the final closing after the last part)

- **Scope.**
  - The Forbidden Reach stays open until the last part of the update ships.
  - An admin reset puts test nations back to a seeded state.
  - The final closing comes only after the last part: read-only for 24 hours with a thank-you, then the database is
    cleared, with the role taken from every holder.
  - Testers get a "Forbidden Reach Veteran" badge on their real nation.
- **Depends on** 6, 15.

**#780, the Reach stays open (built).** Ideas 442 and 341: at go-live the Reach is reset, not wiped, and each later
part goes live there first.

- **It stays open.** A part going live closes nothing in the Reach. Every part is always on there (the gate, PR 2), so
  the testers carry on with the parts still dark. Going live touches no role, no test account, no pair and no test
  nation's record: the tests check the roles and pairs are exactly as they were.
- **At go-live** (`functions/ca-golive.js` `caGoRun`, then `frAfterGoLive` in `functions/fr-reset.js`), once a press
  has turned at least one switch on:
  - **the reset**, when the press asked for one and every one of its parts went live. The press chooses the start, or
    leaves the Reach as it is (`fr` on `caGoPress`: one of `FR_STARTS`, or `''`). The portal's dry run says how many
    test nations there are, and the start is picked under it, a new founding by default;
  - **the Veteran badge**, once any part went live: see below.

  Neither can undo the go-live. A failure is in the press's results and the audit log, the part stays live, and the
  admin resets the Reach again from the portal.
- **The reset.** Each test nation is founded again from its tester's particulars, as the tester tools' reset does (PR
  12), and the chosen start follows it. Nothing is deleted: the testers, their test accounts, their roles, the test
  nations' records and the rest of the Reach (chat, alliances, bug reports) stay. A tester who is not playing is reset
  the next time they come in. A test nation whose tester's account has gone is left as it is. The computer nations' armies
  are taken away and mustered afresh (`npcReseed`, docs/ca-npc-armies.md, #810).
  - **The starts** (`FR_STARTS`, and `CAG_FR` in the page, kept equal by `test/fr-reset.test.mjs`): a new founding;
    a head start (research to era 2, 20,000 of each material, 50 gold bars); the middle game (era 4, 60,000, 200 bars);
    the late game (era 6, 100,000, 500 bars). The amounts are the builder's choice and can be changed.
  - **How the start reaches the new nation.** The reset is a grant (`{k: 'reset', s: <start>}`) and the start's grants
    name it (`af: <reset id>`). The game that carries out the reset keeps its id in the browser (`frgAfter`) and writes
    it on the nation founded after it (`n.frrs`); a grant with `af` reaches that nation and no other, never the one
    before it (`frgDue`). The save permit lets its research era in the same way (`frGiven(list, founded, frrs)`). Two
    resets waiting at once found one nation, with the newer reset's start. A game from before this build takes the
    reset and leaves the start, as it leaves every grant given before a reset.
  - **At any other time:** Admin portal › Forbidden Reach › Reset the Forbidden Reach, below Put a part live (the
    owner's, as going live is). A start, a dry run that writes nothing (op `frResetDry`: the test nations by name, each
    tester's own nation, how many would become Veterans), then one confirmation (`frReset`). The server runs the dry
    run again and refuses if the test nations changed since (`fr_changed`). Logged as `fr_reset`.
- **The Forbidden Reach Veteran badge**, once and for good, to every tester who holds the role, has a test nation in
  the Reach, has a nation of their own in the real world and is not banned:
  - the server writes `frVet/{uid}` in `(default)` (when, which parts, the press, their nation's name and the test
    nation's), with a create, so it is written once; and the claim `frv` on their own account, beside every other
    claim. Logged as `fr_vet`, once per tester. A tester with two test nations is counted once;
  - no rule lets a client read or write `frVet`, the Veteran included (`test/ca-rules.test.mjs`). The game reads the
    claim from the sign-in token it already fetches (`S.frVet`, no read), so it shows within the hour, or at once when the
    page is opened again after the claim was set;
  - the Veteran's game puts `n.frv` on their real nation, once, and says so. The save keeps it only for an account with
    the claim, and never in the Reach (`functions/civic.js`): a badge nobody gave is taken off at the next save, and so
    is one whose claim was taken away;
  - it is worn beside the nation's name wherever the Shop's marks are (`shopBadge`), in the Club seal's shape;
  - the reset at any other time can give it too, but only once a part is live in the real regions (`fr_vet_dark`
    before): for a press whose own grant did not finish;
  - closing the account takes the record with it (`frForget`).
- **Each part's switch, region by region.** Admin portal › Forbidden Reach › The switches has a table that folds out:
  the Forbidden Reach (every part on, always) and each of the 27 real regions, one column a part. A switch is one for
  every real region, so a part turned on is on in all of them at once.
- **Not in this PR:** the final closing after the last part (read-only for 24 hours with a thank-you, then the
  database cleared and the role taken from every holder), and resetting the Reach's computer nations, which keep their
  own state.
- **Tests.**
  - `test/fr-reset.test.mjs` (`test:fx`): the starts, the same in the server and the page; a reset's grants; the save
    permit and a start's era; the game taking a reset and its start (in this browser, never on the nation before, nor on
    one another browser founded, two resets at once); the Veteran's badge and its claim; the switches region by region;
    the Reach's box in the go-live dry run, the start sent with the press and what the press did; the reset section.
  - `test/ca-golive-admin.test.mjs` on the emulators: a part going live keeps the Reach, its test nations, the roles and
    the pairs, resets the test nations to the press's start and makes two testers Veterans (not the one without a
    nation of their own, nor the banned one); a second press gives nobody the badge again; the reset at any other time
    (a dry run that writes nothing, refused when the Reach changed, the badge only once a part is live, admins only);
    real saves keeping the badge for a Veteran's account and taking it off anyone else's.
  - `test/ca-rules.test.mjs`: a Veteran's record closed to every client.
  - The browser suite `forbidden-region`: the switches region by region, the Reach's box in the go-live dry run, the
    reset to a head start, and the Veteran badge given from the portal, put on by the tester's own game, kept by the
    server and worn beside the nation's name.

## Open points for the owner

1. **The French names.** In French the region is *les Confins interdits* and the Ministry is *le ministère du
   Développement secret*. Change them if you prefer others.
2. **When to give the role.** The letter tells testers about the switch at the top of the screen and the Report a bug
   button. Those arrive with PRs 7 and 14. Until then, the role is best kept for the team.
3. **A ban.** A ban does not take the role away by itself: an admin takes it away on the holders' list (a banned player
   cannot be given it). Should a ban take it away by itself?
4. **Admins.** An admin may hold the role, like any registered player, and then gets the letter and the page too.
5. **The Reach's geography** (PR 5). Broken continents, long archipelagos and open water: 41,872 hexes of land in 136
   landmasses, three of them large, 34 islands, room for 350 nations. It is generated from eight numbers in
   `REGION_FR.geo`, so another shape is a one-line change and a rebuild. Say the word if you want more land, fewer
   islands, or one continent.
