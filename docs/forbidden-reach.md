# The Forbidden Reach (part 0 of the Armed Forces update)

The owner asked on 8 December 2026 for "a testing region only visible to me and open to invite", to build and try the
Armed Forces update (Operation Citadel Ares, release 16 January 2027) there first, with one pull request per small
piece. The region was first called the Proving Grounds; the owner renamed it **the Forbidden Reach** the same day. (The
**Test Range** is something else: the in-game simulator of idea 280.)

The design is in the owner's `armed-forces-design.md`: sections AR (ideas 334–345, the test region and the one switch),
AT (349–352: every timer at 4×, about 40 computer nations, scenario buttons) and AV (356–359: invite existing nations,
one switch between real and test, the go-live switch, two ways back, the cleanup). A review on 8 December changed it:

- The Forbidden Reach **stays open after go-live** until the last part of the update ships. It is **reset, not wiped**.
- **Test nations never fade** (Quiet, Neglected, Unrest, Dormant: `FADE` in the game, `functions/fade-rules.js`).
- **Playing a linked test nation counts for the real nation's fade clock**, so testing never lets the real one decay.
- **Nothing from the Forbidden Reach may appear in, or count towards, anything real**: region pickers and lists, the
  World Ranking, statistics and the Statistics Bureau, milestone tallies (the citizens and nation-count gifts), the front
  page's figures (`functions/home-live.js`), Certamen entries and votes, chat outside the region, referrals, and Paddle
  and Shop revenue.
- **Shop unlocks are free inside the Forbidden Reach only**, without Paddle, and never carry over to the real nation.

And the owner's rule for building it: **"once we start building, make sure PRs only for this update get deployed to the
test region"**. Merging to `main` deploys to the live game, so every part of the update ships dark: it runs in the
Forbidden Reach and nowhere else until the go-live switch (PR 2, the gate).

## What the code does today

**Regions.** A region is an entry in `REGIONS_EXTRA` (or `REGION_MER`) in `game/edictum.html`; `REGIONS` lists them all
and `REG_BY_ID` finds one by id. About fifty places walk `REGIONS`: the founding list (`regionsForFounding`,
`regionsByAvail`), the World page, the newcomer's region (`FIRST_REG`, the "Quieter regions" offer), region counts
(`RSTAT`, `sumActive`), the Dispatch's regions (`dspRegs`), the Community Board's "post on every board", the World
Assembly Council's seats, the admin portal's region filters and overview. The page's own region is `HOME_REG`, from the
`reg` of the nation saved in this browser; observing (`OBS`) and the admin's player view (`PV`) pick another by id. The
server learns the regions from `functions/civic-data.json`, which `tools/build-civic.mjs` writes from the game through
`jobs/fx/world.mjs` (`loadWorld`, which evaluates `REGIONS_EXTRA`); the save refuses any other region
(`functions/civic.js`, `regions.has(p.reg)`), and so do the rules (`region()` in `firestore.rules`). `regionStatus/<id>`
disables a region, and a region marked `soon` (Terra) is closed until an admin opens it. `build.py` bakes every region's
map (`scripts/bake-maps.mjs`).

**Identity.** One nation per Firebase account: `nations/{uid}` (shared half), `nationx/{uid}` (private half),
`nationp/{uid}`, `summaries/{uid}`, `space/{uid}`, and dozens of collections keyed by the same uid. The rules check
`request.auth.uid == uid` (`isSelf`), and every callable identifies the caller with `identity(uid)`
(`functions/eligibility.js`). A newcomer is an anonymous guest at once; linking Google, Discord (a custom claim, `dc`) or
an email address makes a Registered Nation.

**Roles.** Custom claims: `admin` (set by `tools/admin/set-admin.mjs`), `mod` and `amb` (set from the portal by
`setMod`/`setAmb` in `functions/admin.js`, which merge the account's other claims). The rules have `isAdmin()`,
`isMod()`, `isStaff()`; the callables check `req.auth.token.admin`; the game asks `user.isOwner()` (which fetches a fresh
token on every load), `isMod()` and `isAmb()`. Who is staff is public through `staff/`, `ambassadors/`, `wikiAdmins/`.

**The admin portal.** Pages are views named `admin-…`, drawn inside `admShell` (whose menu groups are written out there)
and listed in `ADM_VIEWS`. A page added later registers its icon (`ADM_ICONS`), pushes its view onto `ADM_VIEWS` and
wraps `shell` and `go` (as Fading nations does). Its server side is an op of the existing `adminConsole` callable,
audited in `adminAudit/`.

**The server's clock and jobs.** `homeLive` (every 5 minutes, `functions/home-live.js`) runs the Colloquium, Certamen,
citizens and front-page ticks: `homeRegions()` walks `DATA.regions`, but `runHome` (`functions/home.js`) also reads whole
collections (nations saved since the last run, counts and foundings over all summaries). `haaleshExileClock` runs every
minute. GitHub workflows run the staff alerts (every 15 minutes), the currency job (daily, over `loadWorld`), the region
maps (nightly, all nations grouped by region), letters by post (hourly), the riddle (weekly), statistics (daily, every
nation and account) and the World Ranking (Mondays, every nation; a region the page does not know fails the whole run).
Most of these read whole collections, as do the citizens tally (`sum('pop')` over every summary), the client's
nation-count gifts (counts over every summary), the game's listener on every `space/` record, and name searches.

**The Shop.** `shop/{uid}` (the owner reads it) and `finery/{uid}` (public) are written only by `functions/shop.js` from
Paddle's verified reports. The game holds the first in `SHOP.doc` (`shopConnect`, `shopTake`) and answers from it
(`shopOwns`, `shopVip`, `shopMember`, `shopHeld`); it judges other nations' cosmetics by `finery/` (`czHolds`). A
checkout is `shopBuy` → `src/shim.js` `Paddle.Checkout.open`, prepared by the server in `shopStep`. The rules'
`chanceryMember()` reads `shop/{uid}`.

**Guest nations and one-time links.** The server already mints custom tokens, all from the existing `accounts`
callable: guest recovery, one-time sign-in links (`functions/once.js`) and Discord sign-in. Discord moved into
`accounts` because a brand-new public function needs a Cloud Run invoker binding the deploy's service account may not
set: new server operations go into existing callables (`accounts`, `civic`, `adminConsole`).

**Fading.** The clock runs from the last save (`nations.ts` on the server, `updatedAt` in the game).
`fadeHold/{uid}` `{u}` stands it still until `u` (admin op `fadeHold`); `fadeClock` counts a hold as being seen. The
warning letters, the admin's Fading list and the active counts read `summaries.t` instead.

## Decisions

### Where the region's data lives: a second Firestore database (recommended)

Everything of the Forbidden Reach lives in a **named Firestore database, `forbidden`**, in the same project. Real
players' pages, the server's jobs and every statistic read the `(default)` database, so nothing of the Forbidden Reach
can appear in them, whatever reads them now or later: whole-collection reads, the space listener, name searches, the
World Ranking's run and the citizens tally all stay as they are, with nothing to filter. Resetting the Forbidden Reach
is clearing that database, which cannot touch a real record. Its rules can refuse everyone but admins and test accounts
without changing a line of the real rules.

- **The page.** The compat SDK has no public call for a named database. The modular provider behind it does:
  `app.container.getProvider('firestore').getImmediate({identifier: 'forbidden'})`, wrapped in
  `firebase.firestore.Firestore`. PR 4 tries that first; if it proves brittle, a small modular bundle
  (`getFirestore(app, 'forbidden')`, built by esbuild in `build.py`) is loaded for test sessions only.
- **The server.** `functions/db.js` exports a `getFirestore()` that answers the `(default)` or the `forbidden` database
  for the caller (AsyncLocalStorage, set at the top of each callable from the token's `frt` claim). The fifteen modules
  that call `getFirestore()` import it from there. Scheduled functions stay on `(default)`.
- **The rules.** `firestore.forbidden.rules` is generated from `firestore.rules` by `tools/forbidden-rules.mjs`: every
  `allow` gains `frIn() &&` (an admin or a test account) and `region()` names `forbidden` alone. CI checks it is current,
  as it does `functions/civic-data.json`.
- **Owner setup.** Create the database `forbidden` in the same location as `(default)`, in staging and live (Firebase
  console › Firestore › Add database). Billing is already on; a region of 30 testers costs a few cents a day.

If the second database is refused, the fallback is the same database with the region's id filtered out of every reader
listed above, which is weaker: each new reader is one more place to forget.

### Test identities: a second account by custom token (recommended)

Three ways were weighed:

1. **A second nation document for the same uid** (`nations/<uid>~fr`). Every rule that checks `isSelf(uid)` and every
   server path that keys by `request.auth.uid` (the referee, saves, letters, alliances, treaties, the market and about
   ninety modules) would have to learn a second key. Too much, and too easy to miss one.
2. **A second account, signed in by a custom token** (recommended). The test nation is then an ordinary nation of an
   ordinary account, and all that code works unchanged. The codebase already mints custom tokens from the `accounts`
   callable (guest recovery, one-time links, Discord), so no new function is needed.
3. Guest nations and one-time links are the machinery for 2, not an alternative.

How it works:

- `accounts` op `frEnter`, called by the real account: it must carry the `fri` claim (invited) and not be banned. The
  server makes or finds the test account (a random uid kept in the server-only `frAcct/{realUid}` and `frOf/{testUid}`),
  sets its claims (`frt: <realUid>`, and `frr: 1` when the real account is registered, so `registered()` treats it the
  same; never `admin` or `mod`) and returns a custom token.
- The page signs the token in on a **second Firebase app instance** (`forbidden`), so the real session is never signed
  out (a guest's anonymous session would be lost otherwise). Switching is a reload with a session flag; switching back
  needs no token. "With no new sign-in", as the design asks.
- Uninviting removes `fri`, disables the test account and revokes its sessions; inviting again enables it. Closing the
  real account deletes the test account and its Forbidden Reach records.

### The ship-dark gate

One gate for every part of the update, in the game, the server and the rules:

- **The game:** `caOn(reg)` is true for `'forbidden'`, and for every region once the switch is on (`CA.live`, read with
  the other global flags the game already loads). Every new page, button, field, timer and edict of the update asks it.
- **The server:** `functions/ca-gate.js`: `caOn(region)` and `caGate(region)`, which refuses (`ca_off`) every callable op
  of the update unless the caller's region is the Forbidden Reach or the switch (`caSwitch/live`, written only by the
  audited go-live op) is on.
- **The rules:** a `caOn(r)` function guards any collection the update adds that a client writes.
- **The registry:** each part lists what it adds: record fields (`CA_FIELDS`), page markers (`data-ca` on its UI) and
  ops (`CA_OPS`).
- **The proof:** `test/ca-dark.test.mjs` (in `test:fx`) checks that every registered op refuses a real region with the
  switch off and every gated helper answers "off" there; the browser suite `ca-dark` plays a real-region nation with
  the switch off and checks that no `[data-ca]` element shows, no `CA_FIELDS` key is saved and no `CA_OPS` op is
  called. Each later PR registers what it adds, so the proof grows with the update.

## The pull requests of part 0

Each is small and merges on its own. **Every PR from 3 on sits behind the gate of PR 2:** with the switch off it changes
nothing for anyone outside the Forbidden Reach (the `ca-dark` checks prove it). PR 1 needs no gate: it is visible only
to the owner and to invited players, by their own claim.

### 1. The guest list (this PR)

- **Scope.** Admin portal › Forbidden Reach (`#admin-forbidden`, World group, after Region control): search a nation by
  name, invite it, list the invited, uninvite with a confirmation. `adminConsole` ops `frList`, `frInvite` (by name or
  uid), `frUninvite` in `functions/forbidden.js`: `frInvites/{uid}` `{name, reg, t, by}` plus the claim `fri: true`
  (merged), audited (`fr_invited`, `fr_uninvited`), capped at 60. An invited player finds, at their next load, a pinned
  notice in the bell and the page `#forbidden` in the menu, which says the Forbidden Reach opens soon (the token the game
  already fetches carries the claim: no read for anyone). Closing an account deletes its invitation. The region's id is
  in no list of real regions.
- **Acceptance.** Only admins may invite (players, moderators and ambassadors are refused); a player with no nation, a
  banned one and a test account cannot be invited; a name two nations share must be chosen from the search; the claim
  keeps the account's other claims; nobody, admins included, reads or writes `frInvites/` from a client; no save of the
  real world may name `forbidden`; a player not invited sees no menu entry, notice or page; the invitation goes again
  when uninvited.
- **Tests.** `test/forbidden-invites.test.mjs` (in `test:admin`), `test/rules.test.mjs`, `test/forbidden-reach.test.mjs`
  (in `test:fx`), the browser suite `forbidden` (`test/forbidden-e2e.mjs`, group 12).
- **Depends on** nothing.

### 2. The ship-dark gate

- **Scope.** `caOn`/`CA` in the game, `functions/ca-gate.js`, `caOn(r)` in the rules, the registry, `caSwitch/live`
  (server-written, public read, absent means off), `test/ca-dark.test.mjs` and the browser suite `ca-dark`.
- **Acceptance.** With no switch document, `caOn` is false for all 27 real regions and true for `forbidden`, in the game
  and on the server; a registered op is refused with `ca_off` for a real region; the dark suite passes on `main`
  unchanged (nothing is registered yet) and fails when a deliberately ungated marker is added (a self-test).
- **Depends on** nothing; can be built beside PR 1.

### 3. The Forbidden Reach database and its wall

- **Scope.** `firebase.json` names both databases; `firestore.forbidden.rules` generated by
  `tools/forbidden-rules.mjs` with a `--check` in CI; Deploy and Preview deploy both rules files; the emulators load both.
- **Acceptance.** In the `forbidden` database every read and write by anyone but an admin or a test account (`frt`) is
  refused (rules tests against the emulator's second database); a test account cannot write a record naming a real
  region there; the real rules are unchanged byte for byte; the Preview deploy to staging is green.
- **Depends on** the owner creating the database in staging and live.

### 4. The server picks the database by caller

- **Scope.** `functions/db.js` (AsyncLocalStorage); every callable runs in its caller's context; the modules import
  `getFirestore` from it; `index.js`'s module-level `db` becomes a getter; the page side (the second database in the
  shim) is prototyped here.
- **Acceptance.** An emulator test with both databases: every op called by a real account reads and writes `(default)`
  only, a test account's land in `forbidden` only; every existing suite is green unchanged.
- **Depends on** 3.

### 5. The region itself, hidden

- **Scope.** `REGION_FR` in the game, kept **out of `REGIONS`** (only `REG_BY_ID` knows it), so none of the fifty
  enumerations can list it; its geography, a map generated in the page (not baked into the real maps file), a handful
  of computer nations to start. `loadWorld` returns it apart (`world.hidden`), so the currency job and the region lists
  never see it; `civic-data.json` carries it apart; the save accepts `forbidden` only from a test account, in the
  `forbidden` database. The admin can observe it from Admin › Forbidden Reach.
- **Acceptance.** `REGIONS`, the founding list, the World page, region counts, the Dispatch, the Council and every admin
  region filter are unchanged (a snapshot test of their region ids); a real account's save naming `forbidden` is refused
  by the server and the rules; the admin's observer view of the region opens.
- **Depends on** 4. Behind the gate.

### 6. Test accounts, the switch and the banner

- **Scope.** `accounts` ops `frEnter` and `frLeave`; the second app instance in `src/shim.js`; founding the test nation
  (its name proposed from the real one); "Switch to my Forbidden Reach nation" in the menu and in Settings › Account,
  and back; a banner on every page of a test session saying which nation is being played; the page's Enter button opens;
  uninviting disables the test account; closing the real account deletes it.
- **Acceptance.** Browser suite: an invited player enters with no new sign-in, founds, plays and switches back; the real
  nation is untouched; a guest's real session survives the round trip; a player not invited cannot enter (server
  refusal); a test account cannot save into `(default)` or a real region; the banner shows on every page.
- **Depends on** 3, 4, 5. Behind the gate.

### 7. Kept apart: the Shop free inside, fading, and every real tally

- **Scope.** In a test session the game's `shopOwns`, `shopVip`, `shopMember` and `shopHeld` answer yes, checkout is
  hidden, and the server's `shopStep` and `checkout` refuse a test account and gifts to one; nothing is written to the
  real `shop/` or `finery/`. Test nations never fade (`FADE` stages off in the Forbidden Reach, game and
  `fade-rules.js`). A test nation's save credits its real nation: the server writes `fadeHold/{realUid}` `{u: now, reg,
  fr: 1}` in `(default)` at most once an hour, never shortening an admin's hold, and the warning letters, the admin's
  Fading list and the active counts learn to read holds. World and French chat, Certamen entries and votes, referrals
  and the Paddle webhook refuse or ignore test accounts.
- **Acceptance.** A test per item: free unlocks in the Forbidden Reach and none outside; no checkout possible; a real
  nation idle for 40 days whose test nation saved yesterday is Active; a test nation idle for 120 days does not fade;
  statistics, the World Ranking, the front page's figures, the citizens tally and the gift counts are the same with and
  without a busy Forbidden Reach.
- **Depends on** 6. Behind the gate.

### 8. The region clock: 4× in the Forbidden Reach, 1× everywhere else

- **Scope.** One helper in the game and one on the server, `regionNow(reg)` and `regionMs(reg, ms)`, 4× for
  `forbidden` (`FR_SPEED`) and 1× elsewhere. Every timer goes through it: edicts, growth, building, research, the Moon,
  gold, and the war timers as they are built. Too large for one PR: 8a the helpers, the server and a lint test listing
  every raw `Date.now()` that feeds a timer; 8b edicts, growth and building; 8c research, the Moon and gold. The daily
  jobs read only `(default)`, so they never run the Forbidden Reach.
- **Acceptance.** A test proving every helper returns real time for all 27 real regions (and with the switch on); a
  week of the Forbidden Reach passes in 42 hours; the lint list only shrinks.
- **Depends on** 5. Behind the gate.

### 9. A crowded region: about 40 computer nations

- **Scope.** Computer nations of every size and of every tier from I to X, seeded into the `forbidden` database by an
  admin op; the bases, divisions, designs, pacts, stalls and wars of idea 350 are added by the parts that build them.
- **Acceptance.** Seeding twice gives the same region; nothing is written to `(default)`.
- **Depends on** 5, 8. Behind the gate.

### 10. The Forbidden Reach's own tick

- **Scope.** The server work the region needs at 4× (75 s instead of 5 min), run from the existing every-minute
  `haaleshExileClock`, so no new scheduled function is needed; computer nations acting (idea 351) as their systems land.
- **Acceptance.** The tick touches only the `forbidden` database; with no test nation it costs one read.
- **Depends on** 4, 8. Behind the gate.

### 11. Scenario buttons and tester tools

- **Scope.** Admin portal tools: move a tester to any tier, grant materials, rare materials and units, reset a nation.
  Scenario buttons for testers ("Start a war with me", "Besiege my capital", "Send me a convoy", "Spy on me", "Offer me
  a pact") as `civic` op `frScenario`, refused outside the Forbidden Reach. "Report from the Forbidden Reach" on the bug
  report form, which attaches a screenshot and marks the report.
- **Acceptance.** Each button sets its situation up at once in the `forbidden` database; every op is refused for a real
  account and a real region.
- **Depends on** 6, and on the systems each button uses (part 1 onwards). Behind the gate.

### 12. The go-live switch

- **Scope.** Admin › Forbidden Reach › "Put Armed Forces live": a dry run (how many nations, what each gets on Muster
  Day, whether the referee is ready), then one confirmation, now or at a time. It writes `caSwitch/live` (audited); wars
  running at that moment pause for 12 hours; for 48 hours the switch can be turned back (the old army fields are kept).
- **Acceptance.** The dry run writes nothing; turning the switch on and back off in the emulators leaves every real
  record as it was apart from the new fields; the `ca-dark` suite passes again once it is off.
- **Depends on** 2, and on the parts chosen for release.

### 13. The rollback export and the cleanup

- **Scope.** An export of every nation just before the switch, with an admin restore (dry run first, audited); the
  export deleted after 48 hours; the old army fields removed a week later (its own PR).
- **Acceptance.** Restore in the emulators brings back the exact records; the export is gone after 48 hours.
- **Depends on** 12.

### 14. After go-live: reset, not wiped

- **Scope.** The Forbidden Reach stays open until the last part of the update ships. An admin reset puts test nations
  back to a seeded state; the final closing (read-only for 24 hours with a thank-you, then the database cleared) comes
  only after the last part. Testers get a "Forbidden Reach Veteran" badge on their real nation.
- **Depends on** 6, 12.

## Questions for the owner

1. May the Forbidden Reach be a second Firestore database (`forbidden`)? It needs a few clicks in the console for
   staging and live, and costs cents a day.
2. Guest nations (no linked sign-in): may they be invited? The test session hangs off the real one, so a guest who
   clears the browser loses both. Linked accounts only would be safer.
3. Should your own test account carry admin powers inside the Forbidden Reach, or do the tester tools stay in the
   admin portal?
4. The invitation says "the next big update". Name it to invitees, or keep it vague until the announcement?
