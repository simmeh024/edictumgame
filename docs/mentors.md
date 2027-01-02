# Mentors (5 Dec 2026)

Players ask for help in the game; **mentors** answer them. Mentors are players with a linked sign-in account whom an admin
has accepted. **Ambassadors are mentors and more**: every mentor tool, plus their own duties. The Ambassador's Desk is no
longer a portal of its own. It becomes tabs on the same in-game **Mentor Desk**.

Server: `functions/mentors.js` (ops on the existing `civic` callable; admin ops on `adminConsole`), with small changes to
`functions/regionchat.js`, `functions/board.js`, `functions/admin.js` and `functions/accounts.js`. Page:
`game/parts/js/1190-mentor-desk.js` (the section "the Mentor Desk": the listeners, the pills, the frame, the chat's and
the board's marks, the bell, the letters). The pages themselves, Get help, the desk's own tabs and Support › Mentors, are
a lazy page since 14 December 2026, `game/lazy/mentor.js`, fetched the first time one is shown ([game-source.md ›
Lazy pages](game-source.md#lazy-pages-code-fetched-when-its-page-is-first-opened); what it may use is `LZ_API.mentor` in
`game/parts/js/2026-12-14-mentor-lazy.js`). No new Cloud Function: CI cannot deploy one (README).

## Who is who

| Role | How | Pill | Server check |
|---|---|---|---|
| Mentor | `mentors/{uid}` doc, written by the server when an admin accepts an application or appoints one | light blue `.staff-pill.mentor`, "Edictum Mentor" | the op reads `mentors/{uid}` |
| Ambassador | claim `amb` + `ambassadors/{uid}` (unchanged, `setAmb`) | blue (unchanged) | `who.amb` |
| Moderator | claim `mod` (since 18 Dec 2026 every ambassador tool, docs/staff-roles.md) | unchanged | `who.mod` |
| Admin | claim `admin` | unchanged | `who.admin` |

`mentorish(who)` = admin, moderator, ambassador or a `mentors/{uid}` doc. Every mentor op accepts all of them.
Ambassador-only ops accept an ambassador, a moderator or an admin. A mentor must have a **registered** (linked) account: `mtApply`, `mtDecide` and `setMentor` refuse
otherwise (`who.registered` / `registered(user)` in `functions/eligibility.js`).

Role order for the name colour and the pills: admin, moderator, wiki administrator, ambassador, mentor. A mentor who is
Mentor of the Month wears the light blue pill with a **gold star**, "Mentor of the Month", for the whole calendar month
after the month they won.

## Collections (firestore.rules)

| Path | Shape | Read | Write |
|---|---|---|---|
| `mentors/{uid}` | `{t, by, nm, reg, lang:['en'\|'fr',…]}` | everyone (pills, online list) | server |
| `mentorDuty/{uid}` | `{on: bool, t: request.time}` | everyone | the owner, if `mentors/{uid}` exists or the `amb` claim holds; keys exactly `on`,`t` |
| `helpReq/{id}` | see below | the asker (`by`), the mentor holding it (`m`), and anyone mentorish (exists `mentors/{uid}`, or claim `amb` or `admin`) | server |
| `mentorApps/{uid}` | `{t, nm, reg, lang, why, when, exp, st:'new'\|'accepted'\|'declined'\|'withdrawn', dt?, dby?, reason?, en:[{by,nm,v:'yes'\|'concern',x,t}]}` | the applicant | server |
| `mentorStats/{uid}` | `{take, ans, solved, thanks, esc, amb, rsum, rn, last, rem?, kept, hrs?, wl?, wlfr?, wles?, mon:{'YYYY-MM':{th,k,s,a}}}`: `take` requests taken (or given to them), `ans` first answers (desk, chat or board), `rsum`/`rn` the sum and count of the waits before those first answers (ms), `solved`/`thanks` from the players, `esc` sent on to the team, `amb` second opinions asked, `last` their last mentor op (ms), `rem` when the idle reminder went, `kept` (`k` in a month) the newcomers who stayed, `hrs` when they are usually around and `wl…` their saved welcomes (docs/newcomers.md) | the owner, ambassadors, admins | server |
| `mentorMail/{uid}/items/{id}` | `{k, x, t, by?, nm?, hr?, m?}`: letters from the Edictum team to this player (see Letters); `hr` the request a coaching note is about, `m` the month a `motm` letter is for | the owner | server |
| `mentorMonth/current` and `mentorMonth/{YYYY-MM}` | `{m:'YYYY-MM' (the month won), uid (null if nobody qualified), nm, th, k, s, a, t, v}`; `v` the rules it was chosen by (`MT_MONTH_RULES`) | everyone | server |
| `mentorSweep/last` | `{t, th}`: when the sweep last ran, and its hourly idle check | nobody | server |

Every per-player doc goes into the account-close delete list in `functions/accounts.js`. Keep `'ambassadors/', 'wikiAdmins/',`
next to each other: a test pins that string.

### A help request: `helpReq/{id}`

```
{ by, nm, reg, lang: 'en'|'fr', topic, x (≤1000), t (ms), la (last activity, ms),
  st: 'open'|'claimed'|'answered'|'amb'|'team'|'solved'|'closed',
  aw: 'm'|'p'            who is awaited: a mentor, or the player
  m?, mnm?, mr?: 'mentor'|'amb'|'admin', ct? (claimed at), at? (first answer at),
  src: 'page'|'urgent'|'chat'|'board'|'ticket', ref?: {rc, id} | {reg, tid}, tk? (src 'ticket': the support ticket),
  esc?: {to: 'amb'|'team', by, nm, why, t, auto?: true}, sup?: support ticket id,
  th?: {t, x?}, sv? (solved at), rp? (the player's report ticket id),
  due? (ms: the sweep's next look; absent once there is nothing left for it to do),
  msgs: [{a: 'p'|'m'|'s', by?, nm?, r?: 'mentor'|'amb'|'admin', x, t}]   (at most 40) }
```

As built: the server never makes `src:'board'` (board help topics are answered on the board: `mh`, `sv`). `due` is how the
sweep finds work with one range on one field (`where('due','<=',now)`), so no composite index; every write of a request
works it out again (`mtWrite`). The ops strip it from what they return.

Indexes (`firestore.indexes.json`): `chat` (hq ASC, t DESC) for the desk's chat questions; for the page's live queries on
`helpReq`: (by ASC, t DESC) "your requests", (m ASC, la DESC) "mine", (st ASC, t ASC) the queue. The server's own queries
on `helpReq` need none of them (equality on one field, or `due`). `msgs` and `x` are left out of the single-field indexes.

- **Open** for the limit means `st` in open, claimed, answered or amb. A player may have **5** open at once (`MT_OPEN_MAX = 5`).
  New requests are paced at one a minute. As built: a chat question a mentor took (`src:'chat'`) does not count toward the
  five, as the player did not ask on the Get help page.
- **Topics** a mentor answers (`MT_TOPICS`): `start` (getting started), `econ` (money, goods, buildings), `land` (land and
  the map), `war`, `diplo` (letters, alliances, the Assembly), `look` (Customise, flags, studios), `other`.
- **Topics that skip mentors** (`MT_TEAM_TOPICS` = `['shop', 'account', 'bug', 'report']`): payments and the Shop, account /
  sign-in / lost save, a bug, reporting a player. The page sends these straight to the existing support ticket form
  (`support/`, "Ask the team"). `mtAsk` refuses them (`mt_team_topic`).
- **Languages**: English and French. A request carries one. A mentor carries the languages they speak.

### Lifecycle

```
open ──take──▶ claimed ──answer──▶ answered ──player replies──▶ claimed (aw:'m')
  ▲              │ 12 h with no answer: back to open (a system line says so)
  │              └─ release (the mentor, or an ambassador): back to open
  ├── escalate 'amb' (mentor): st 'amb', m cleared → an ambassador takes it → claimed (mr:'amb')
  └── escalate 'team' (mentor or ambassador, reason required): a support/ ticket is made with the whole thread → st 'team'
any open state, 24 h since t with no mentor answer (no at): escalated to 'team' automatically (esc.auto)
answered, 7 days with no word from the player: closed
the player: solve (optionally thank) → solved · withdraw → closed · report the mentor → a support/ ticket
```

`MT_CLAIM_WAIT = 12 h`, `MT_AUTO_TEAM = 24 h`, `MT_IDLE_CLOSE = 7 d`. The sweep runs lazily, at most once a minute
(`mentorSweep/last`), at the start of `mtDesk`, `mtAsk` and `mtMine`. There is no scheduled function.

As built:
- A chat question a mentor took (`src:'chat'`) and nobody answered in a day is **closed**, not sent to the team: the player
  never asked the team. Its `t` is when it was taken.
- Only a request with no answer at all (`at` unset) goes to the team on its own. Once answered, it never does.
- An ambassador or an admin answering a request nobody holds (open or amb) takes it (`m`, `mr`).
- A mentor steps down (removed, lapsed or account closed): the requests they held but had not answered go back to open.

## Ops on `civic` (functions/mentors.js, `MT_OPS`, `isMtOp`)

Player ops (any nation):

| Op | Data | Does |
|---|---|---|
| `mtAsk` | `{topic, x, lang, to?}` | Makes a request. With `to`, it goes to that mentor directly, provided they are on duty and seen in the last 5 minutes (st claimed, src urgent). Otherwise it is open. The bell goes to `to`, or to every mentor and ambassador who speaks `lang` (at most 60). |
| `mtTicket` | `{id, lang}` | Puts the player's own support ticket about playing on the Mentor Desk (see below). `{ok, id, linked}`; once per ticket. |
| `mtMine` | `{}` | The player's requests, newest first (also readable live through the rules). |
| `mtReply` | `{id, x}` | Adds a player line. answered → claimed (aw 'm'). With no mentor, the request stays open. Bells the mentor. |
| `mtSolve` | `{id, thank?: bool, tx?}` | Sets solved. A thank adds to the mentor's thanks (stats and the month) and bells them. |
| `mtClose` | `{id}` | Withdraws the request (closed). |
| `mtReport` | `{id, x}` | Makes a support ticket "about mentor <name>" with the thread (`src:'mentor-report'`). |
| `mtApply` | `{why ≤600, when ≤200, exp ≤600, lang:[…]}` | Requires a registered account and a nation at least 3 days old, not banned, and not already a mentor, ambassador or staff. One application at a time. After a decline, 30 days must pass. |
| `mtWithdraw` | `{}` | Withdraws a new application. |

Mentor ops (mentorish):

| Op | Data | Does |
|---|---|---|
| `mtDesk` | `{}` | Runs the sweep, then returns `{now, me:{role, lang, duty}, stats (own), month (current award), board:[unanswered help topics, every board, at most 40], chatQs:[help questions in the chats, 24 h, not taken, at most 40], online:[mentors on duty now]}`. An ambassador or admin also gets `mentors:[{uid,nm,reg,lang,since,stats,duty,last}]`, `apps:[new applications, with endorsements]` and `fresh:[mentors in their first 7 days, with their last answers]`. |
| `mtTake` | `{id}` | Takes an open request (transaction: never two mentors). Requests in `amb` need an ambassador or admin. |
| `mtAnswer` | `{id, x}` | Only the holder (or an ambassador or admin) may answer. Sets st answered and aw 'p'. The first answer sets `at` and adds to stats `ans`, `rsum`, `rn`. Bells the player. |
| `mtRelease` | `{id}` | Sends a claimed request back to open (the holder, an ambassador or an admin). |
| `mtEscalate` | `{id, to:'amb'\|'team', why ≥10}` | Sends the request to the ambassadors, or makes a support ticket and sets st 'team'. |
| `mtTakeChat` | `{rc, id}` | Takes a help question in a chat. The line gets `hm:{by,nm,r,t}`, so everyone sees "a mentor is on it", and a request (src chat, claimed) is made for the stats. |

To look at a player's nation, a mentor asks its player in Messages: [observe.md](observe.md).

To welcome a new nation, with a gift box, and be its mentor for two weeks: the Newcomers tab, [newcomers.md](newcomers.md).

Ambassador ops (ambassador or admin):

| Op | Data | Does |
|---|---|---|
| `mtAssign` | `{id, to}` | Gives a request to a mentor (claimed by them) and bells them. |
| `mtNudge` | `{uid, x ≤600}` | Sends a mentor a team letter (k 'nudge'). |
| `mtCoach` | `{uid, x ≤600, id?}` | Sends a mentor in their first week private feedback (letter, k 'coach'). |
| `mtEndorse` | `{uid, v:'yes'\|'concern', x ≤300}` | Adds an endorsement to a new application. One per ambassador; a second one replaces the first. |
| `mtBoardSolve` | `{reg, tid}` | Marks a board help topic solved: `sv:{by,nm,t}`. The topic's own author may do this too. |

The existing ambassador ops (`ambDesk`, `ambGreet`, `ambPass`, `ambCommend`, `ambAsk`, `ambLedger`) stay as they are. Since 2 January 2027 the page
welcomes with the `nw…` ops instead of `ambGreet`, which answers only pages opened before.

### Admin ops on `adminConsole` (admins only, after the moderators' gate)

| Op | Data | Does |
|---|---|---|
| `mtApps` | `{}` | Lists new applications and the last 30 decided, each with the nation, registered or not, the endorsements, and the account's age. |
| `mtDecide` | `{uid, ok, reason ≥10}` | Accept: writes `mentors/{uid}` and mentorMail k 'accepted' (the reason, the tour, the expectations), and sets the application accepted. Decline: mentorMail k 'declined' with the reason. Both are audited (`mentor_accepted` / `mentor_declined`). |
| `setMentor` | `{uid, on, reason}` | Appoints or removes a mentor directly. Removing sends mentorMail k 'removed' with the reason. Audited. **Do not place it between `setWiki` and the "ambassadors' notes" comment** (a test slices that span). |
| `mtList` | `{}` | Every mentor with their stats, duty and last activity, plus the current Mentor of the Month. |

### As built: what each op returns, and the details

Every op refuses with an `HttpsError`: `invalid-argument` for a malformed request, `permission-denied` for the wrong role, and
`failed-precondition` with `details.code` for everything else (the list below). Pacing on `civic`: every mentor op 20 at once
then one every 2 s (`mt:`); `mtAsk` 5 then one a minute (`mta:`); `mtReply`/`mtAnswer` 8 then one every 10 s (`mtr:`);
`mtApply`/`mtReport` 3 then one every 5 minutes (`mtp:`).

Player ops:
- `mtAsk` → `{ok, id, st:'open'|'claimed', t}`. `x` is 10 to 1000 characters, `lang` defaults to 'en'. With `to`: that player
  must have a `mentors` or `ambassadors` record (`mt_not_mentor`) and be online (`mt_offline`); the request is claimed by them
  (`mr` 'amb' for an ambassador) and counts as a take in their stats. Without `to`, the bell (`ev:'new'`) goes to the mentors
  whose `lang` holds the request's language and to **every** ambassador, whatever their languages (at most 60, never the
  asker). Errors: `mt_team_topic`, `mt_own`, `mt_limit`, `mt_paced` (with `details.wait`, ms).
- `mtMine` → `{now, reqs:[request + id, newest first], open (the count toward the limit), max: 5, app: application | null}`.
- `mtReply` → `{ok, id, st}`. At most 5 player lines in a row (`mt_wait`) and 40 lines in all (`mt_full`). An answered request
  goes back to claimed when a mentor holds it, to open when nobody does. Errors: `mt_gone`, `mt_closed`.
- `mtSolve` → `{ok, id, st:'solved', thanked?: uid}`. A thank needs an answer first (`mt_no_mentor`); it goes to the holder,
  or else the last mentor who wrote. Solving an answered request counts as `solved` for that mentor even without a thank.
- `mtClose` → `{ok, id, st:'closed'}`.
- `mtReport` → `{ok, id, ticket}`. Once per request (`rp`, else `mt_reported`); ticket `topic:'other'`, `src:'mentor-report'`,
  `hr`, the text naming the mentor and their uid, then the thread. A hidden (moderated) nation may still report.
- `mtApply` → `{ok, st:'new', t}`. `why` at least 20 characters, `when` and one language required. Errors:
  `registration_required`, `mt_staff`, `mt_amb`, `mt_already`, `mt_young` (`details.readyAt`), `mt_app_open`, `mt_app_wait`
  (`details.readyAt`). A withdrawn application, or a mentor removed since, may apply again at once.
- `mtWithdraw` → `{ok, st:'withdrawn'}` (`mt_no_app`).

Mentor ops (an admin, an ambassador or a `mentors` record; anyone else `permission-denied` `mt_mentor_only`; banned `banned`):
- `mtDesk` `{refresh?: true}` →
  ```
  { now, me: {uid, role: 'mentor'|'amb'|'admin', nm, reg, lang, since, duty: {on, t, online}},
    stats: {take, ans, solved, thanks, esc, amb, rsum, rn, last, rem?, mon}, month: mentorMonth/current | null,
    board:  [{reg, tid, ti, nm, a, rg, t, rc}]          help topics waiting for a mentor, oldest first, at most 40
    chatQs: [{rc, id, a, nm, x, t, rg, q?}]             untaken help questions of the last 24 h, newest first, at most 40
    online: [{uid, nm, reg, lang, r: 'mentor'|'amb', t}] on duty and seen in the last 5 minutes
    queue:  [request + id]   open requests (not the mentor's own), their languages first, then oldest first
    mine:   [request + id]   the requests they hold that are still open, latest activity first
    // an ambassador or an admin also gets:
    second: [request + id]   requests waiting for a second opinion (st 'amb'), oldest first
    mentors: [{uid, nm, reg, lang, since, by, stats, duty, last}], apps: [application + uid], 
    fresh: [{uid, nm, since, answers: [{hr, topic, pnm, q, x, t}]}]   mentors in their first 7 days, their last 5 answers }
  ```
  `board`, `chatQs` and `online` are kept 30 s per server instance; `refresh: true` reads them again (a take or a solve also
  throws them away). Opening the desk counts as a mentor op for the idle check (at most every 10 minutes).
- `mtTake` → `{ok, id, st:'claimed', already?: true}`. Errors: `mt_own`, `mt_taken`, `mt_amb_only` (a mentor and a request in amb).
- `mtAnswer` → `{ok, id, st:'answered', first}`. Errors: `mt_own`, `mt_not_yours` (permission-denied), `mt_closed`, `mt_full`.
- `mtRelease` → `{ok, id, st:'open'}`. A claimed or answered request. Errors: `mt_not_held`, `mt_not_yours`.
- `mtEscalate` → `{ok, id, st:'amb'|'team', ticket?}`. A mentor sends on only a request they hold or nobody holds, and not one
  already with the ambassadors (`mt_not_yours`, `mt_amb_only`); `mt_amb_already`. To the team: ticket `topic:'play'`,
  `src:'mentor'`, `hr`, the text with who sent it, why, and the thread (the first question always kept, at most 2000 characters).
- `mtTakeChat` `{rc, id}` → `{ok, id (the request), rc, line, already?: true}`. `rc` is a region or 'world' / 'fr'. The line's
  `hm` is `{by, nm, r, t, hr}` (`hr` the request). Errors: `mt_gone`, `mt_not_q`, `mt_taken`, `mt_own`.

Ambassador ops (an ambassador or an admin; anyone else `permission-denied` `mt_amb_only`):
- `mtAssign` → `{ok, id, st, m}`. To a mentor or an ambassador (`mt_not_mentor`); an answered request stays answered.
- `mtNudge` / `mtCoach` → `{ok, uid, k}`. `x` 10 to 600 characters. `mtCoach` only for a mentor in their first 7 days
  (`mt_not_fresh`); `id` (a request) is kept on the letter as `hr`.
- `mtEndorse` → `{ok, uid, en}`. A concern needs 10 characters of reason; the last 30 endorsements are kept (`mt_no_app`).
- `mtBoardSolve` `{reg, tid}` → `{ok, sv, already?: true}`. `reg` a region, 'general' or 'chancery'; also deletes `mq`.

Admin ops:
- `mtApps` → `{at, apps, decided}`; each row is the application plus `{registered, acct (account created, ms), age (days),
  nation: {name, reg, pop, f} | null}`.
- `mtDecide` → `{uid, ok, st:'accepted'|'declined'}`. An accept needs a linked sign-in and refuses staff and ambassadors
  (`failed-precondition`); an unknown player is `not-found`. The letter's `x` is the reason alone: the page adds the tour and
  what is expected of a mentor for k 'accepted'.
- `setMentor` `{uid, on, reason, lang?}` → `{uid, mentor, already?: true}`. Appointing needs a linked sign-in, refuses staff
  and ambassadors, sends an 'accepted' letter too (the reason, or "Appointed a mentor by the Edictum team."), and accepts a
  waiting application. Removing needs the reason (10 characters).
- `mtList` → `{at, mentors: [as on the desk], month}`.
- Audit actions: `mentor_accepted`, `mentor_declined`, `mentor_appointed`, `mentor_removed`, `mentor_lapsed` (actor 'system').

## The sweep (lazy, at most once a minute)

1. A claimed request with `aw:'m'` that the holder has not answered for 12 h since it was claimed (or since the player's last
   line) goes back to open. The holder is cleared, a system line is added, and the mentor is belled "returned to the queue".
2. A request in open, claimed or amb with no mentor answer (`at` unset) for 24 h since `t` is escalated to the team
   automatically (`esc.auto`, with a support ticket). A request from a support ticket (`src:'ticket'`) is with the team
   already: it goes to st 'team' with `sup` = that ticket, and no second ticket is made.
3. An answered request with no word from the player for 7 days is closed.
4. **Mentor of the Month**: if `mentorMonth/current.m` is not last month, find the winner among `mentorStats` for last month.
   Most thanks and newcomers who stayed, counted together, wins, then most solved, then most answered, with at least one of
   the first two needed. Write `mentorMonth/{last}` and
   `mentorMonth/current`, and send the winner a letter (k 'motm'). Ambassadors may win too; **admins and moderators
   never** (the owner, 2 Jan 2027): they use the desk and their thanks are counted, but `staffAmong` takes them out by
   their claims before the winner is picked. If nobody qualifies, write `current` with `uid:null`. Last month's award
   with an older `v` is chosen once more by today's rules (December 2026 had gone to an admin); a letter goes out only
   if the winner changes.
5. **Inactive mentors** (doc mentors only, not ambassadors): `stats.last` older than 30 days and no reminder sent → a
   reminder letter (k 'reminder', `rem` set). Older than 37 days and already reminded → the mentors doc is deleted and a
   letter k 'lapsed' is sent. Any mentor op updates `stats.last`.
   As built: the idle check runs at most hourly (`mentorSweep/last.th`); a lapse needs the reminder to be at least 7 days
   old, so a week's notice always comes first; `rem` is cleared once the mentor is back. A player's thanks does not count
   as the mentor's activity. Each run looks at no more than 60 due requests.
6. **Newcomers who stayed** (`sweepKept`, in the hourly part, before the month is decided; `mentorSweep/kept.t` says how far
   it has looked): see docs/newcomers.md.
7. **Play tickets nobody linked**: open support tickets with topic 'play' from the last 14 days (at most 60) that have no
   `hr`, were written by a player (no `src`) and are not on the desk yet are put there, as `mtTicket` does.

## Support tickets about playing (5 Dec 2026)

A ticket from the support form ("Ask the team" on the Help page) with the topic **Playing the game** goes to the Mentor
Desk as well as to the team:

- The page writes the ticket as before (`support/{id}`, src/shim.js `sendTicket`), then calls `mtTicket` with its id. The
  server makes `helpReq/{id}` (same id as the ticket) with `src:'ticket'`, `tk:id`, `topic:'other'`, st open, the
  ticket's text as the first line, and sets the ticket's `hr`. Every mentor and ambassador who speaks the language is
  belled ("… asks about playing, in a support ticket"). The sweep catches any ticket the page missed (step 6).
- Only the ticket's writer can link it, only once, only a topic 'play' ticket that is open, from a player (no `src`:
  not one the server opened for a help request, nor mail) and at most 14 days old (`mtTicketOk`, `MT_TICKET_DAYS`).
- It does not count toward the player's five open requests (`mtCounts`).
- On the desk it is labelled "· a support ticket about playing". A mentor takes and answers it as any other. Each mentor
  answer is also added to the ticket as the team's word, with who wrote it ("Name, an Edictum Mentor, answered on the
  Mentor Desk: …", `mt:1`), and the ticket then waits for the player (`w:'p'`). So the player reads the answer on the Help
  page with the ticket, and staff see it in the inbox.
- No mentor answer in 24 h: st 'team' (step 2), the ticket simply stays with the team.
- The toast for a play ticket says it is with the Mentors and the team.

## Bell

On the server, `mentions/{uid}/m/{id}` `{k:'mentor', reg:'mentor', by:'mentor-desk', nm:'Mentor Desk', ev, x, hr, t}`. The
page drops mention docs without a string `reg`, so `reg` must be set. `ev` is one of:

- `new`: a new request, for mentors (and for the chosen mentor of an urgent ask: "… asks you directly: …")
- `assigned`: given to you, for a mentor
- `reply`: the player wrote, for the holder
- `answer`: a mentor answered, for the player
- `thanks`: for the mentor
- `returned`: a 12 h release, for the old holder
- `amb`: a second opinion asked, for ambassadors
- `team`: sent to the team, for the player

## Chats

- `rcPost` marks a line as a help question with `hq: true` when it is a first-week question (`q`) or when its words ask for
  help. The check is `MT_HELP_RE`, exported from `functions/mentors.js`, and covers English and French ("can someone help",
  "how do I", "help me", "I'm stuck", "quelqu'un peut m'aider", "comment je", "besoin d'aide", "aidez-moi", …).
- The page draws a **(!)** on such a line's bubble for everyone. Once taken (`hm`), it shows "a mentor is on it" instead.
- When a mentorish player replies to a help question (`rp` = its id), the server sets `hm` if it is not set. If that player
  took it, the linked request is answered.
- As built: the reply is the chat's ordinary answer to a line (`rcPost` `re` = the question's id; there is no `rp`). `hq` is
  never set on a team line, an admin's, a moderator's, an ambassador's or a mentor's, nor in a closed chat (amb, wac,
  mentors). The first mentorish answer sets `hm:{by, nm, r, t}` and counts as an answer in their stats (`ans`, `rsum`, `rn`);
  `mtTakeChat` adds `hr` to it, and that mentor's answer then goes on the request too. `rcPost` returns `hq: true`,
  `hm: true` (this line took the question) and `hr` (the request it answered) when they apply.
- New closed shared chat **`mentors`** (`RC_MENTORS`, `rchat/mentors/chat/{id}`): mentors, ambassadors and staff. It is
  added to `RC_SHARED`, and `rcMayUse` allows it for mentorish players.
- As built: `rcMayUse('mentors', who)` reads `who.mt`, which every chat op sets from `mentors/{uid}` (`withSeat`); a player
  is refused with `rc_mentor_only`. Paced on its own (`rcPace` `m`, `mh`); a mention there names only mentors, ambassadors
  and staff. The rules let a reader in with a `mentors` or an `ambassadors` record (or staff). Not done (outside the server
  files of this change): `functions/letters.js` names no chat for 'mentors', so a mention's push there says "the region chat".
- Index: `rchat/{reg}/chat` on `(hq ASC, t DESC)` for `mtDesk`'s chat questions.
- Since the chat categories (5 Dec, docs/region-chat.md): a help question closes on its first answer, from anyone. Each
  answerer is counted once (`qa`). A mentorish answer counts `ans`, and `solved` with its wait for the closing one. A
  request taken from the chat is solved by its mentor's answer or closed by anyone else's (`mtChatSolved`). The desk's chat
  list and Questions waiting leave out answered lines (`qn > 0`), and `mtTakeChat` refuses them (`mt_answered`), taking
  both copies of a question when it was taken. Mentors read and write in every region's chat from the Region list.

## Board

- `cbTopic`: a topic posted as `general` whose title or words match `MT_HELP_RE` is tagged `help` (`ta: 1` marks it as
  tagged by the game).
- `cbReply`: when a mentorish player replies to a `help` topic, the topic gets `mh:{by, nm, r, t}` (the first one only), and
  this counts as an answer in their stats. The page shows "Answered by a mentor" or "Answered by an ambassador".
- `mtBoardSolve` sets `sv`.
- `mtDesk` reads `tg == 'help'` topics on every board with equality queries only (no composite index) and keeps those
  without `mh` or `sv` that are younger than 14 days.
- As built (instead of the equality query): a help topic carries **`mq`**, its own `t` (ms), while it waits for a mentor.
  `cbTopic` sets it on a help topic (tagged by the game or by its author; never a team post or the Colloquium's), `cbReply`
  deletes it with the first mentorish reply (`mh`), `mtBoardSolve` deletes it with `sv`, and `cbEdit` sets or deletes it when
  the topic is retagged. `mtDesk` reads `where('mq','>',now-14d).orderBy('mq','desc').limit(15)` on every region's board and
  General discussion: one field, so no composite index, and old topics drop out by themselves.
- `cbReply` returns `{id, mh: true}` when the reply was the first mentorish one.

## Letters from the team (`mentorMail/{uid}/items`)

These are written by the server and turned into letters by the page, from the office "The Edictum Team"
(`OFFICES['office-team']`, the same way bug-fix letters are). `k` is one of:

- `accepted`: the reason, a link to the tour of the Mentor Desk, and what is expected of a mentor
- `declined`: the reason
- `removed`: the reason
- `reminder`: you have been away 30 days
- `lapsed`: you have been away 37 days and are no longer a mentor; you may apply again
- `motm`: you are Mentor of the Month
- `nudge`: from an ambassador
- `coach`: feedback from an ambassador

## Cross-region letters

Every player may write to every other, in any region, since 30 December 2026 (docs/letters.md); before that only admins,
mentors and ambassadors could.

## Pages

- **Get help** (`#gethelp`, every player, in the menu next to How to play):
  - "Need urgent help? These mentors are online now": mentors on duty, seen in the last 5 minutes, with their languages,
    each with an Ask button that sends the request straight to them.
  - With nobody online, just the request form.
  - Topics that skip mentors open the support ticket form instead.
  - "Your requests": each thread, with reply, solve and thank, withdraw, and report the mentor.
  - "Become a mentor": the application form, or its status.
- **Mentor Desk** (`#mentors`, mentorish only, in the menu):
  - Mentor tabs:
    - Queue (open requests, in the mentor's languages first; the viewer's own open requests are listed too, marked
      "Your own request" with no Take, so a mentor testing the desk sees theirs)
    - Newcomers (every nation founded in the last three days, its welcome, and the mentor's own newcomers: newcomers.md)
    - Mine
    - Questions (chat help questions and board help topics, each with "Take it")
    - Stats (your own; Mentor of the Month)
    - an on-duty switch
  - Ambassadors also get:
    - Second opinion (requests in amb)
    - Mentors (everyone's stats, nudge, coaching for new mentors, reassign)
    - Applications (endorse or flag)
    - the old desk's tabs: Your round, Quiet rooms, Silences, Passed to staff, Commendations and What players ask
  - The ambassador portal shell goes.
- **Chat**: everyone sees "Need a mentor?" with the mentor icon in the drawer's head, linking to Get help. Mentors and
  ambassadors get a channel switcher instead of the tab row: unread counts, a (!) on channels with an open question, the
  busiest first, Alt+1…9 to jump, and a Questions view across channels.
- **Admin portal**:
  - Support › Mentors: applications (accept or decline, with a reason), mentors (stats, remove with a reason) and the
    Mentor of the Month.
  - A "Mentor" section on the player page.
  - Escalated requests are ordinary support tickets, so they show in Help queries and triage as they do today.
- **How to play**: a "Mentors" section in the Your region chapter, and "Ask a mentor" in Still stuck?.
