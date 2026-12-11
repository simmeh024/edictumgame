# The bug desk

The admin portal's **Bug reports** page (World › Bug reports, just below Statistics) is a service desk for the bug and edict reports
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

On a narrower screen the views move into a row above the table, and an open ticket takes the table's place, with
**← All tickets** to go back.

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

A header bar with the number, title, status, priority and owner; one row of actions (Reply, Private note, Take it,
Resolve, Close, and under More: Inspect the player, Add to known bugs, Delete); then the report, its screenshot
(loaded by itself; click it to see it larger), the technical details and the conversation with the player. The side
panel holds the properties: priority and owner (saved as soon as you change them), area, how often, dates, the
reporter, the known bug it is linked to, and private notes only staff read.

Resolve marks the ticket Fixed and needs the note to the player first, as before. Each status change still sends the
player a letter.

### Owners

A ticket's owner is picked from the admins (`staff/` marks without `m`). It is kept in `bugStaff/<id>.own` beside
`priority` and `notes`. A ticket that had a free-text "Assigned to" before shows it as "Earlier noted as".

### Keyboard

Not while typing in a box: `j`/`k` next and previous ticket, `/` search, `r` reply, `n` private note, `a` take the
ticket, `1` to `4` priority (Urgent, High, Normal, Low), `e` resolve, `Esc` back to the list, `?` shows the keys.

### Saved per admin

Your view, sort and columns are kept in `deskPrefs/<uid>` `{v, s, d, c, t}` (firestore.rules: your own, admins only).
