# The bug desk

The admin portal's **Bug reports** page (Today › Bug reports, just below the Overview, and again under Support) is a service desk for the bug and edict reports
players send from the Report a bug page, and for the Forbidden Reach's test reports. It is laid out the way IT service
desks such as Halo ITSM are: saved views on the left, one compact table of tickets, and the ticket you open beside it.

The game code is `game/parts/js/2026-12-11-bug-desk.js` (the page) on top of the reports' loader and actions in
`game/parts/js/0590-community-board-round-two.js` (`BGA`, `bgaLoad`, `bgaAct`, `btAction`, `kbaSection`) and
`bugsApi` in `src/shim.js`. Styles: `game/parts/css/2026-12-11-bug-desk.css`.

It was built in five parts (December 2026). This page grows with each.

## Part 1: the look

### Views

The left column lists views, each with the number of tickets in it:

| View | Shows |
| --- | --- |
| My tickets | open tickets you own |
| Unassigned | open tickets nobody owns |
| Needs your reply | open tickets the player answered last (red when any) |
| New | tickets nobody has looked at |
| Waiting for player | tickets waiting on the player |
| Forbidden Reach | open test reports from the Reach |
| Recently fixed | fixed in the last 7 days |
| All open | everything not fixed or closed |
| Closed, All tickets | as named |
| Known bugs | the public Known bugs list (add, edit, link), which used to sit above the queue |

On a narrower screen the views move into a row above the table.

### The table

Columns: Ticket, Summary, Status, Priority, Owner, Area, Age (shown by default), From and Last change (off by default).
**Columns** picks them. Click a column's heading to sort by it, again to reverse. The default sort is priority,
Urgent first, then the ticket waiting longest. Tickets the player has added to since you last opened them are bold
(remembered in this browser).

### Search

Words must all appear somewhere in the ticket (number, title, description, nation, area, owner). Fields narrow it:

| Field | Examples |
| --- | --- |
| `is:` or `status:` | `is:new`, `is:open`, `is:waiting`, `is:confirmed`, `is:progress`, `is:fixed`, `is:closed`, `is:replied`, `is:unassigned` |
| `pri:` or `priority:` | `pri:urgent`, `pri:high`, `pri:normal`, `pri:low`, `pri:none` |
| `area:` | `area:map`, `area:shop` (the page the report came from) |
| `owner:` | `owner:me`, `owner:none`, `owner:yal` (part of a name) |
| `from:` | `from:reach`, `from:real` |
| `has:` | `has:shot`, `has:reply`, `has:note`, `has:known` |

Two values of one field mean either (`pri:urgent pri:high`). Quotes keep words together (`"stays blank"`). Enter
opens the first ticket found.

### The ticket

A ticket opens in a large window over the list (since 12 Dec 2026; it used to sit beside the table). The list
waits behind it, dimmed and out of reach (`inert`), and Tab stays inside the window. **← Back to the list** (or to
the board, the dashboard…), **×**, **Esc** or a click beside the window closes it on the ticket's own row: brought into
view, focused, lit for a moment and marked as the last one opened. In a box, the first **Esc** leaves the box (the draft
is kept) and the second goes back. ↑ ↓ (or j / k) move to the next ticket of the list without closing the window. On a
screen at least 1000 × 640 the conversation and the side panel scroll on their own; smaller, the whole window scrolls,
and on a phone it fills the screen. The side panel puts each label above its field.

A header bar with the number, title, status, priority and owner; one row of actions (Reply, Private note, Take it,
Resolve, Close, and under More: Inspect the player, Add to known bugs, Delete); then the report, its screenshot
(loaded by itself; click it to see it larger), the technical details and the conversation with the player. The side
panel holds the properties: priority and owner (saved as soon as you change them), area, how often, dates, the
reporter, the known bug it is linked to, and private notes only staff read.

Each status change still sends the player a letter.

### Owners

A ticket's owner is picked from the admins (`staff/` marks without `m`). It is kept in `bugStaff/<id>.own` beside
`priority` and `notes`. A ticket that had a free-text "Assigned to" before shows it as "Earlier noted as".

### Keyboard

Not while typing in a box: `j`/`k` next and previous ticket, `/` search, `r` reply, `n` private note, `a` take the
ticket, `1` to `4` priority (Urgent, High, Normal, Low), `e` resolve, `Esc` back to the list, `?` shows the keys.

### Saved per admin

Your view, sort and columns are kept in `deskPrefs/<uid>` `{v, s, d, c, t}` (firestore.rules: your own, admins only).

## Part 2: the timeline

### One timeline

Everything that happened to a ticket is one list, oldest first, each entry with who and when:

- the report itself;
- the conversation with the player (`bugThreads/<id>/items`): their messages, and the staff's replies marked *letter sent*;
- status changes, which the conversation already kept as "Status: …" (each sent the player a letter);
- **private notes** (yellow, with a lock): only staff read them;
- the staff's own changes: took the ticket, gave it to someone, set the priority, set the resolution.

Private notes and changes are the ticket's staff-only log, `bugStaff/<id>.log` `[{k: 'n' | 'e', by, x, t}]`, the newest 300
kept (`bugsApi.staffSave(id, fields, entry)` adds one in the same write). Free-text notes saved before the log show as
"Private notes from before" until the first new note.

### One composer

Below the timeline, one box with two modes: **Reply to the player** (they get a letter and read it on their Report a
bug page) or **Private note** (staff only). *and set the status to* sends a status with it:

- a reply with a status is the status's note, so the player gets one letter, not two (at most 1,000 characters);
- a note with a status keeps the note the player already has;
- **Fixed** needs a word to the player (a reply now, or the note they already have); so does **Waiting for player**.

Reply, Private note, Resolve and Close in the action row (and `r`, `n`, `e`) open the composer set for it. The status
picker in the side panel sets the other statuses at once and sends Fixed, Closed and Waiting to the composer.

### Saved replies

*Insert a saved reply…* adds one to the box, with `{player}`, `{ticket}` and `{title}` filled in. Six are built in
(Ask for a screenshot, Ask for the steps, Please reload, Known issue, Fixed in today's update, Can't reproduce); the team
adds its own under *The team's saved replies* (`deskCanned/<id>` `{ti, x, by, t}`, admins only).

### Resolution codes

Fixed and Closed ask for a resolution: Fixed, Duplicate, Can't reproduce, Works as intended, Won't fix or Player side.
It is kept in `bugStaff/<id>.res`, shown in the side panel, and goes on the timeline.

## Part 3: the team

### The Support role: moderators on the desk

An admin gives a moderator the desk on the moderator's player page (Inspect › roles › **Bug desk**). That sets the claim
`desk` beside `mod` (functions/admin.js `setDesk`, audited as `desk_given` / `desk_taken`) and `deskStaff/<uid>` `{t, by}`,
which lists them in the owner picker. Standing down as a moderator takes the desk too. The moderator sees the change
after reloading the game.

A desk moderator's portal shows **Bug reports** under Support, beside their moderation pages, and nothing else of the
admin's. They reply, set statuses, priorities, owners and resolutions, write private notes and keep the known bugs.
Deleting a ticket, a screenshot or a known bug stays the admins'. In firestore.rules this is `isDesk()` (an admin, or a
moderator with `desk`), used for `bugs` (read, update), `bugStaff`, `bugThreads` (staff messages), `bugLetters`, `bugImg`
(read), `known` (write), `bugTicketKeys` (read) and the desk's own collections. The Reach's rules are generated from them
as usual.

Since 18 December 2026 every moderator **reads** the desk (Today › Bug reports): each ticket, its thread and its picture,
the saved replies and who is on the desk (`deskRead()` in the rules). The writing parts are not drawn for them and what
they press changes nothing (`dkSee`, `dkRO`, game/parts/js/2026-12-18-staff-roles.js); they keep no `deskPrefs` and write
no `deskView`. See docs/staff-roles.md.

### Who is looking

Each of the desk's staff writes `deskView/<uid>` `{id, w, t}`: the ticket they have open, and whether they are writing a
reply (refreshed every 50 seconds while open, cleared when they leave). The desk shows an eye on the row and, on the
ticket, "Yal is looking at this ticket" or "Yal is writing a reply". Only those changes are redrawn, never what you are
typing. An entry older than two minutes is ignored.

### The inbox

`deskInbox/<uid>/items` `{k, tk, ti, x, by, t}` holds:

- `own`: a ticket someone else gave you (the owner picker, or several at once);
- `at`: a private note that names you: `@` followed by your nation's name.

The count shows beside Bug reports in the portal menu and as the **Your inbox** view. A notice comes up anywhere in the
game when a new one arrives (the inbox listens from the start for admins and desk moderators). Opening the ticket
clears its lines; *Clear them all* clears the rest.

### Urgent tickets reach the staff Discord

The staff alerts job (functions/alerts.js, `bugAlerts`) files each open ticket marked **Urgent** once as
`adminAlerts/bugurg~<id>` (Watchlist & alerts, kind *Urgent bug tickets*), and posts the new ones to the staff Discord
channel when `STAFF_ALERT_WEBHOOK` is set. The job runs when GitHub starts it, so this can take a few hours: the
desk's own counts are the quick way.

### Several at once

Tick tickets in the table (or all shown, with the box in the heading) and set a status (Investigating, Confirmed, In
progress or Closed with a resolution), a priority or an owner for all of them. A status asks first, saying how many
players get a letter. Fixed and Waiting for player need a word to each player, so they are set one ticket at a time.

### Answering takes the ticket

Replying to, or setting the status of, a ticket nobody owns makes you its owner ("took the ticket by answering it" on
the timeline).

### The playbook

The **Playbook** view: how the team works the desk (first look the same day, priorities, answering, notes and @names,
duplicates, resolving, the Reach, keys).

## Part 4: the clocks and the train

### The clocks

Each priority has two targets: the first reply and the fix. The owner's defaults (11 Dec 2026):

| Priority | First reply | Fix |
|---|---|---|
| Urgent | 4 h | 1 d |
| High | 1 d | 3 d |
| Normal (and no priority) | 3 d | 14 d |
| Low | 7 d | 30 d |

The reply clock runs from the report until someone on the team answers (a reply or a status), and again from each
message the player writes after that. The fix clock runs from the report while the ticket is open. Waiting for player
and On train stop both. The table's **Due** column shows the nearer one ("Reply in 3 h", "Fix 2 d late"; amber within
six hours, red when late) and sorts by it; the **Overdue** view lists the late ones; the side panel shows both clocks,
when the ticket closes itself, and the targets that apply.

The admins change the targets in **Playbook › The clocks** (`deskConfig/sla`: `{Urgent: [reply h, fix h], High, Normal,
Low, w, by, t}`); the desk's moderators read them. `w` is the days a ticket Waiting for player stays open without an
answer (7).

### Impact × urgency

Two pickers beside the priority (`bugStaff.imp`, `.urg`); both chosen set the priority:

| Impact \ Urgency | Can wait | Soon | Now |
|---|---|---|---|
| One player | Low | Low | Normal |
| Some players | Low | Normal | High |
| Many players | Normal | High | Urgent |
| Everyone | Normal | High | Urgent |

### Fixed by: the train

**Fixed by** (side panel) links the pull request that fixes the ticket (`bugStaff.pr`). With one linked, **Resolve**
first asks GitHub (`api.github.com/repos/simmeh024/edictumgame/pulls/<n>`, public, no token):

- **not merged**: refused, nothing changes ("Resolve the ticket once it is merged");
- **merged, and already in the game** (in the commit of the newest deploy that went live, `deskTrain/last`):
  **Resolved** at once;
- **merged, not live yet**: **On train** (`st: 'train'`, `eta` when the fix reaches the game, `pm` when the pull request
  was merged). `eta` is the next slot of the release train (00:00, 06:00, 12:00, 18:00 UTC), or a quarter of an hour
  after the merge for a pull request with the hotfix label or [deploy now] in its title. The player gets a letter:

  > The fix is finished. It moves to the game at 18:00 today (your time). You do not need to do anything: if the game
  > is open, your browser refreshes itself. If it is still not fixed after that, let us know by replying to this letter.

  The time is shown in the player's own time zone (the letter carries `eta`). The letter has a **Reply about this
  report** button, which opens the report's conversation.

Without a pull request linked, Resolve is Resolved at once, as before. The team cannot set On train or Reopened by
hand. The status Fixed is shown as **Resolved** everywhere (the stored value is still `fixed`).

### Tickets named in a pull request's title

Asked by the owner on 19 December 2026. A pull request whose title names a ticket, such as *Claim a discovery's hex on
its own (VIT-VAF17)*, moves that ticket by itself, so nobody has to fill Fixed by or press Resolve:

| The pull request | The ticket | The player |
| --- | --- | --- |
| opened, or its title edited to name the ticket | **In progress**, Fixed by = the pull request | a letter: work on a fix is under way |
| merged | **On train**, with the time the fix reaches the game (the next slot, or ~15 minutes for a hotfix or `[deploy now]`) | a letter with that time, in their own zone |
| merged when its fix is already live | **Resolved** | the fixed letter |
| the deploy went live (*After each deploy*, below) | **Resolved** | the fixed letter: "The fix is now in the game: the problem you reported has been fixed. Thank you for helping improve Edictum!…" |
| closed without merging | stays as it is; the staff log says so | nothing |

- **Where**: `.github/workflows/bug-pr.yml` runs `scripts/bug-pr.mjs` on `pull_request` (opened, edited, reopened,
  closed) for pull requests to main. The script is main's own copy (the checkout is `ref: main`); the pull request's
  code is never checked out, and its title is read from the event file as data. It is not `pull_request_target`:
  GitHub blocks that event on public repositories by default, and every run of it ended in *startup_failure*
  (19-20 Dec 2026). The secrets reach only a branch of this repository, as for the preview; a fork's pull request gets
  none, so its run says so and moves nothing. *Run workflow* with a pull request's number does the same for one pull
  request, from its state (open, merged or closed): for a fork's, one merged before this worked, or a run that failed.
- **Which tickets**: `VIT-XXXXX` and `FR-VIT-XXXX`, any capitals, each once (`ticketsIn`). An FR-VIT- ticket is looked
  for in the Reach's database; a VIT- one in (default) first, then the Reach's (older Reach tickets have plain numbers).
  A number no ticket has is reported in the run's summary. The rest of a ticket's known bug group moves with it, as the
  desk's Resolve moves it.
- **Left alone**: a ticket On train, Resolved or Closed. A ticket already In progress only gets Fixed by (the staff log
  names the pull request it replaced). Re-running, or editing the title again, moves nothing twice.
- **Who**: opening a pull request moves a ticket only from a branch of this repository or a member's pull request
  (`OWNER`, `MEMBER`, `COLLABORATOR`), so a stranger's fork names no ticket. A merge is always the team's.
- **The timeline**: the changes are by `github`, which the desk shows as **GitHub**; the status lines are in the
  conversation (`Status: In progress. Work on a fix has started.`, `Status: On train. The fix reaches the game at …`).
  The staff fields set: `pr`, and at the merge `res: 'fixed'`, `dep: ''`.
- The deploy then resolves the ticket exactly as one the team put on the train by hand (`trainPlan`,
  `inCommit` below). When the merge and an immediate deploy race, the tidying (`housePlan`, after the next deploy
  and from the alerts job) resolves it.

### After each deploy

`.github/workflows/deploy.yml` › *Move the bug desk's tickets on the train* runs `scripts/bug-train.mjs` after the
deploy, also when it failed (`if: always()`, `continue-on-error`: it never fails the deploy), in both databases:

- **the deploy went live**: each ticket On train whose pull request is in the deployed commit (`inCommit`) becomes
  **Resolved** (`uby: 'train'`), its player gets a letter ("The fix is now in the game…"), the conversation and the staff
  log say so, a linked known bug is marked fixed, and `deskTrain/last` `{ok, headT, pr, sha, run, t}` is written;
- **in the deployed commit** (`inCommit`, the same rule for the pull request script and the desk's Resolve): merged at or
  before that commit was made (`pm` ≤ `headT`), or merged by it (the ticket's Fixed by is `pr`, read from the commit's
  "Merge pull request #1276 from …"). GitHub notes the time of a merge just after it makes the commit, often a second
  later, so by time alone a hotfix's own deploy left its ticket On train until the deploy after (VIT-LPG31, 22 December
  2026);
- **the deploy failed**: the staff see **Error, not deployed** on the ticket (`bugStaff.dep: 'err'`, `depT`, `depRun`
  the run's link), only they; the player keeps On train. The next slot of the train deploys again by itself. The ticket
  gets the next slot's time, and the player a letter with it, only when the time moved.

### Closing by itself; after Closed, a new report

`scripts/bug-train.mjs` also tidies, after each deploy (both databases) and from the staff alerts job
(`jobs/stats/alerts.mjs`, a few times a day; the real world's tickets only, as no job reads the Reach's database):

- a **Resolved** ticket closes after 5 days (quietly: the conversation and the staff log say so);
- a ticket **Waiting for player** closes after 7 days (`deskConfig/sla.w`) without an answer, with a letter saying so;
- a ticket still On train whose pull request is already live (`deskTrain/last`) is Resolved.

On the player's page:

- **On train**: when the fix reaches the game;
- **Resolved**: *Did this fix it?* **Yes** closes the report (with "Yes, it is fixed" on the conversation); **No** opens
  the reply box: a reply to a report On train or Resolved **reopens** it (`st: 'reopened'`, which the desk shows as
  Reopened under Needs your reply);
- **Closed**: no more replies (firestore.rules refuses them too). **Report it again** starts a new report with the old
  title, which names the old one (`bugs.prev`, shown on the form as "This report follows VIT-…").

## Part 5: context and overview

### On the ticket

- **The reporter** (under Reporter): their nation's size and how long they had played when they reported (from the
  report's technical details), their other bug reports among those loaded, and, for an admin, their help queries.
  Inspect is beside their name as before.
- **Old build**: when the report's game version (a build's hash) is not the build this tab runs, the ticket says so:
  "Sent from build 0123456789; the game is now on …". Every deploy reloads open tabs, so this tab's build is the live one.
  **Ask them to reload** puts a reply in the composer asking the player to reload and to answer if it still happens.
- **Similar tickets** (side panel): up to eight of the loaded tickets of the same world (the Reach's with the Reach's):
  the same first error in *Recent errors* (numbers and addresses left out), two words of the title in common, or the
  same area and one word. With known bugs, **Link this one and N more** (or, on a ticket already linked, **Link the N
  open ones**) links the open, unlinked ones to one known bug in one go; each player gets the usual letter.
- **Area**: a picker of the game's pages, as on the report form. The staff's choice (`bugStaff.area`) wins over the
  player's in the table, the search (`area:`) and the dashboard; the panel still says what the player chose.
- **Copy for Claude** (More): the ticket as a brief for a Claude session or a GitHub issue: title, status, priority,
  area, what the player wrote, the technical details, the conversation, the private notes (marked to leave out of a
  public issue) and the linked pull request. It leaves out the player's account, nation and its size. Where the
  browser does not let the page copy, the text is shown to select.

### The dashboard

The **Dashboard** view, over the tickets loaded:

- figures: open (and new), needs your reply, overdue (each opens its view), the median first reply and the median time
  to resolve over the last 30 days, each with the share within its priority's target;
- **New and resolved tickets per day, the last 30 days**: two bars a day (New in `--series-1`, Resolved or closed in
  `--series-2`, checked for colour blindness in light and dark), a readout on pointing or focusing a day, and the same
  numbers as a table;
- open by area (each opens those tickets), open by owner, and the five oldest open.

The first answer and the resolution are timed from the day part 5 went live: `bugStaff.fa` is written at the team's first reply
or status, `bugStaff.rs` at each Resolve or Close (by the team or by the release train). Older tickets count as resolved
on the day of their last change, and are left out of the medians.

### The board

The **Board** view: a column per status (New, Investigating, Confirmed, In progress, Waiting for player, Reopened, On
train, and Resolved for seven days), the search applied. Dragging a card to another column sets that status, with the
player's letter as usual. Resolved and Waiting for player open the ticket's composer, as they need a word.
On train and Reopened cannot be dropped on: they change by themselves.

### One queue

The **One queue** view lists everything waiting on the team in one table, the team's turn first and the longest waiting
first: the open bug reports (the Reach's too) and the player reports, and for the admins the help queries and the emails
to support. Chips narrow it to one kind. A bug report opens here. The others open on their own page (Help queries,
Inbox, Reports), where they are answered.
