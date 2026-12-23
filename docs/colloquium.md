# Colloquium Conditorum

The official developer AMA: a recurring session in which every ruler of Edictum puts questions to its creator. Built
30 November 2026. Its page is **News and people › Colloquium (AMA)**, right after the Community Board. The Community
Board has it as its own section at the top, and the admin portal manages it under **Events › Colloquium
(AMA)**.

Transparency is never a premium feature here. Every player takes part alike: membership, the Chancery Club, Founder
status, a nation's age, population, influence or purchases make no difference to who may ask, reply or vote, or to how
much a vote counts. Founders keep their usual mark beside their posts and nothing more.

## Who may do what

| | Visitor (no nation) | Any nation, a guest's too | Moderator | Admin (the developer) |
| --- | --- | --- | --- | --- |
| Read sessions, questions, responses, archive | Yes | Yes | Yes | Yes, drafts too |
| Submit questions, reply, follow up | No | Yes, while open | Yes | Yes, also after the close |
| Support (upvote) a question | No | Yes, while open, not their own | Yes | Yes |
| Publish, edit and clarify official responses | No | No | No | Yes |
| Hide, lock or delete posts | No | Their own, while open | Yes | Yes |
| Pin questions, create and manage sessions | No | No | No | Yes |

- "Authenticated" here means a player with a nation. A guest can ask, reply and vote, as a guest can chat. Registration
  is free, but it is not required, because the Colloquium is meant for everyone.
- The usual moderation applies: a banned or hidden nation cannot take part, and a player silenced in the chats
  (`rcMute`) cannot ask or reply for as long as the silence lasts. Reports, staff hiding, locking and deleting work as on
  any board. Questions are never moved off the Colloquium.
- Rate limits: the board's pacing (one post every 30 seconds, 20 an hour, 5 of them new topics), at most **10 questions
  per ruler per session**, and the civic pacing for votes and the other operations.

## Sessions and their lifecycle

Each session is numbered by the server (I, II, III…), in the order it is created.

| Status | Latin | What it means |
| --- | --- | --- |
| `draft` | | Being prepared. Only admins read it. |
| `ann` | Nuntiatum | Announced: public, with an opening time in the future. |
| `open` | Apertum | Players ask, reply and vote. |
| `closed` | Conclusum | New submissions stop. The developer may still answer. |
| `arch` | Archivum | Preserved for good, with an optional concluding statement. |

The developer sets the title, introductory message, optional theme, opening time and duration (72 hours by default,
from 1 hour to 14 days). From there they can:

- **Announce** the session for its time.
- **Open now**, from a draft or an announced session.
- **Extend** it by 1 hour to 7 days at a time (at most 20 times).
- **Close now**.
- **Archive** it, with a concluding statement.
- Delete a draft nobody has seen.

Only one session is announced or open at a time, and sessions go public in their numbered order.

**Server time decides.** Whether a session is open is worked out from its times (`ccPhase`) on every request. A
question one second after the close is refused even if the schedule has not marked the session closed yet. The
schedule then moves the session on:

- It runs every five minutes, inside the `homeLive` scheduled function.
- Any game that sees a time pass also asks (`ccNudge`), spread over a minute.
- Each step is one transaction (`ccAdvance`): it opens an announced session at its time, makes one final call 24 hours
  before the close, and closes the session at its time.
- The final call only goes out when the session lasts at least 36 hours, so it never comes right after the opening.
  There is only ever one, even after an extension.

The first session, **Colloquium Conditorum I, "The First Dialogue"**, is prepared as a draft with the Chancery's
opening address the first time an admin opens the portal page (`ccSeed`). Nothing opens it but the developer.

## Proclamations and the global notice

Every step is told to the whole world twice: in the chats, and in the bell.

**In the chats.** A SYSTEM proclamation goes into every region's chat (open, coming soon or closed for maintenance), the
world chat, the French chat and the Spanish chat. It never goes into alliance channels, letters, the ambassadors' chat or the Council
chat. The line is:

```
{a: 'system', nm: 'SYSTEM', x, t, exp, sys: 'cc', cc: {n, k, op, cl, ti}}
```

Only the server writes chat lines, and no uid is `system`, so no player can make one. The game draws the line as a
proclamation card (dark teal, thin gold borders, a laurel seal with the numeral). Its heading is in Latin, its text in
English, its times in the reader's own time zone, and it ends with a button to the session. A game from before the
change shows the plain text `x`.

| Event | Heading | Button |
| --- | --- | --- |
| `ann` | Praeconium Publicum · *Forum Mox Aperietur* | View the Colloquium |
| `open` | Praeconium Publicum · *Forum Apertum* | Enter the Forum — *In Forum* |
| `remind` | Ultima Vocatio · *The Final Call* | Submit a Question |
| `ext1`, `ext2`… | Praeconium Publicum · *Tempus Prorogatum* | Enter the Forum |
| `close` | Colloquium Conclusum | Read the Proceedings |

**In the bell.** `colloquiumMeta/now` holds the newest public session in brief, with its latest event. Every game listens
to this one small document, which also drives the menu's marks. The game pins the latest proclamation in the bell until
the player opens the Colloquium; their nation's `ccs` (private half) records that, across devices. A player who was away
sees it when they come back. A nation founded during a session sees it at once, because nothing in it depends on when
the player joined. A concluded session's notice stays for a week. No notification document is written per player.

**Exactly once.** Each event has a stable id (`ccEventId`, e.g. `ccsys0001openxxxxxxx`). It is recorded in the session
(`ev.<kind>`) in the same transaction as the status change, and every chat's line is written under that id. Delivering
again rewrites the same line and never adds a second one. A delivery that failed (`ok` still false a minute later) is
retried by the schedule. The admin page can **Verify** which chats have each line (`ccCheck`) and **Deliver again**
(`ccRedeliver`). An extension updates the closing time everywhere: the menu, the session and the older cards, which read
the live close.

**Email and push.** Neither is sent for the global announcements. The in-game notice reaches everyone, and existing
email and push preferences are left as they are.

## The page

- **Overview** (`#colloquium`): the current or upcoming session, with:
  - its numeral, title, status and theme
  - a countdown to opening or closure
  - questions, official answers, participants and support given
  - a **Submit a Question** button while it is open
  - the Chancery's address
  - the three most supported questions
  - every question, sortable by *Most supported*, *Newest*, *Oldest*, *Unanswered* and *Answered*, and searchable
- **A session** (`#colloquium/2`), **a question** (`#colloquium/2/<id>`) and **its response**
  (`#colloquium/2/<id>/response`). A board link (`#community/colloquium/<id>`), a mention or a followed-topic notice
  opens the question here too.
- **A question's thread** is the Community Board's own topic, drawn on this page. It has the author column (flag, name,
  rank, alliance, Founder and staff badges), replies and follow-ups, quotes, reactions, Follow, reports and staff
  controls. Beside it are the support button and the **RESPONSUM OFFICIALE**: a gold block with the seal, *Official
  response from the developer of Edictum*, the developer's chosen name and role, the staff badge, edits marked, dated
  clarifications, and a link to copy.
- **Archivum Colloquiorum — The Archive of Dialogues** (`#colloquium/archive`): every concluded session with its dates,
  theme, counts and concluding statement, and a search through every question, its text and its official responses.
- **The menu**:
  - **AMA OPEN** in gold, with a gold edge on the entry, while a session is open.
  - **SOON** once one is announced.
  - A dot when official responses were published since the player last looked.
  - The tooltip says it is the official developer AMA.
  - On a phone the entry is in the More sheet, with the same marks, and the More tab gets its dot.
- No membership advertisements or purchases anywhere in it.

## Individual notices

- **Official response to your question:** `mentions/{uid}/m/{id}` with `k: 'cca'`.
- **Clarification of that response:** the same, with `k: 'ccc'`.

Both go to the asker's bell and open the response itself. They have their own switch in Settings › Notifications.
Replies to a player's question reach them as any followed topic's do: the asker follows it from the start. The
developer gets one aggregated notice in the bell ("3 new questions have come in…"), counted from the session
(admins only), with no document per question.

## Data

| Path | What it holds | Who reads it |
| --- | --- | --- |
| `colloquium/{n}` | the session: `{n, st, pub, ti, intro, th, op, cl, dur, ce?, q, a, r, v, p, la, lq, ex, ev}` | everyone once `pub`; admins always |
| `colloquiumMeta/now` | the newest public session in brief, with its latest event | everyone, signed in or not |
| `colloquiumStat/{n}` | readers, impressions, chat, bell and menu visits, participants by region, response times | admins |
| `cb/colloquium/posts/{qid}` | a question: a topic plus `cs` (session), `vc` (votes), `qs` (`await`, `answered`, `consider`, `declined`), `an` (`{x, t, nm, rl?, by, ed?, c: [{x, t}]}`) | everyone |
| `cb/colloquium/posts/{qid}/posts/{rid}` | a reply or follow-up | everyone |
| `ccVotes/{qid}~{uid}` | one player's support for one question | that player |
| `ccPart/{n}~{uid}` | the server's record of a player in a session: took part, questions put, telemetry counted | the server |

All of it is written by `functions/colloquium.js` and the board's ops in `functions/board.js`, through the `civic`
callable:

- **Players:** `ccVote`, `ccSeen`, `ccNudge`.
- **Admins:** `ccSeed`, `ccSave`, `ccAnnounce`, `ccOpen`, `ccClose`, `ccExtend`, `ccArchive`, `ccDrop`, `ccRedeliver`,
  `ccCheck`, `ccAnswer`, `ccClarify`.

The board's `cbTopic`, `cbReply`, `cbEdit`, `cbDelete` and `cbReact` pass through `ccGate` for the `colloquium` board.
Every admin step is in the admin audit log.

## Firestore cost

- **Every game:** one listener on one small document (`colloquiumMeta/now`). That is one read on load and one for each
  lifecycle step or first official response, a handful a month.
- **The global notice:** no write per player. A player's read state is a field of their own nation's private half,
  written with their next save.
- **A proclamation:** 29 line writes per event (27 regions, world, French). About five events per session.
- **The page:** while it is open, one listener on the session's questions, live only while the session is open, and one
  query for the player's own votes. Counts shown on the page come from the questions already loaded, so votes don't make
  every reader re-read the session. Archived sessions are read once. Archive search reads the questions once, kept for
  five minutes.
- **Telemetry:** at most five small writes per player per session (`ccSeen`), remembered on the device so they are not
  asked again.
- **The schedule:** one query for announced or open sessions every five minutes, inside a function that already runs.

## Admin page

Events › Colloquium (AMA):

- Sessions: choose one, or create the next.
- The editor: title, theme, introduction, opening time in the admin's time zone (UTC shown), duration, concluding
  statement.
- Lifecycle buttons, each asking to confirm first. Announce and Open save unsaved changes first.
- Previews of every proclamation, the bell notice and the menu mark.
- The proclamations delivered: kind, time, line id, chats reached, state, *Verify*, *Deliver again*.
- The questions without an official response, by support.
- Statistics: unique participants and readers, questions, answered and completion rate, total support, average response
  time, proclamations seen, visits from a chat proclamation, from the bell and from the menu, participants by region, and
  the most supported questions.

The developer answers from the question's own page: status, response, and clarifications under it. The response is
signed with the name and role kept on the Community boards admin page. Pin, lock, hide and delete are the board's staff
controls.

## Tests

- `test/colloquium.test.mjs` (in `npm run test:fx`) covers:
  - numbering and phases
  - the schedule's steps and the single reminder
  - event ids, and the chats a proclamation reaches
  - the first draft
  - no wealth or membership test anywhere
  - the rules, the menu and the routes
  - the proclamations' words, sorting and search
- `test/colloquium-civic.test.mjs` (in `npm run test:civic`) runs on the emulators. It covers:
  - only the developer prepares, opens, extends, closes, archives and answers
  - opening proclaims once in every chat
  - redelivery and the schedule never duplicate
  - guests, Registered Nations, Founders and Club members ask alike; no nation or signed out cannot
  - the ten-question cap
  - votes: one per player per question, withdrawn, never one's own
  - replies notify the asker; answers and clarifications notify them too
  - silenced, hidden and banned players are refused
  - no player can post a SYSTEM proclamation
  - an extension, the scheduled close, and the closed Forum refusing questions, replies, votes and edits while the
    developer still answers
  - the scheduled open, final call and close, a lost line delivered again, and telemetry counted once
- `test/rules.test.mjs`: drafts are admin-only, public sessions and the notice are readable by everyone, votes only by
  their owner, and nothing is writable from a browser (questions, responses and proclamations included).
- `test/colloquium-e2e.mjs` (`npm run test:colloquium`, a CI browser suite) is the whole flow in the browser, on desktop and a
  phone. Screenshots: `test/out/colloquium-*.png`.

## Limitations

- Visitors without a nation: the rules let anyone read, but the game shows the page only once a nation exists.
- The proclamation lines expire from the chats after 30 days, like every chat line (`RC_KEEP`). The session page and
  the archive are the permanent record.
- Reminders and scheduled steps run every five minutes, or sooner when a game nudges. A step can come up to five minutes
  late when nobody is online.
- The Latin headings are fixed. In the French interface the controls (buttons, sorting, statuses, counts) are in
  French; the longer English text (the introduction, the proclamations' sentences) is not translated yet.
