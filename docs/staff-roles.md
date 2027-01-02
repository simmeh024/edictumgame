# Staff roles in the portal (18 Dec 2026)

Below an admin there are two staff roles. **A moderator can always do everything an ambassador can, and a little more.**
`test/role-parity.test.mjs` checks this rule on the server's ops, the game's page lists, the menu and the rules.

| | Ambassador (claim `amb`) | Moderator (claim `mod`) |
|---|---|---|
| Portal | opens on **Your round**; the Ambassador pill and the header open it | opens on Reports |
| Ambassador's desk | round, newcomers ([newcomers.md](newcomers.md)), quiet rooms, silences, passed to staff, commendations (3 a week), what players ask | the same, but **Passed to staff** (they read those as Ambassadors' notes); 5 commendations a week |
| Mentor Desk | every tool | every tool (`mtRole` → `mod`, `mtAmbGate` lets a moderator in) |
| Observing a nation | with its player’s permission, asked for in Messages ([observe.md](observe.md)) | the same |
| Help queries | read, reply in the game (no email, no address shown, signed "An Edictum ambassador") | also mark answered, close, reopen, delete; email the reply when the player gave an address. Tickets by email, and blocking a sender's address, stay an admin's (the Inbox), and so does the tab The guide (what readers say of How to play) |
| Reports | their own region's, read-only, with **Pass to a moderator…** | every region, with the actions |
| Region chats | every chat they may use, read-only, with the ambassadors' silences (never staff's). Never replace a running silence that is not theirs; lift one they set; **Hold for a moderator…** on one line, 10 an hour | delete lines, set or lift any silence, decide on a held line (put it back or delete it; the note is settled with it) |
| Player search | the nation's public side only (no engagement score) | also the case file (reports, decisions, staff notes, watchlist); write a note, never delete one |
| Online players, Fading, Recently dissolved | read | read |
| World Assembly Council, Colloquium | read | Council: clear words; Colloquium: read |
| Flag uploads | read, **Ask a moderator to look…** | mark seen / new, remove |
| Ambassadors' notes | (their own, as Passed to staff) | read and settle |
| Statistics | – | read the count there is, however old; only an instance with none counts (counting again is an admin's) |
| Deployment Operations | – | read (depart, suspend, resume and sync are an admin's) |
| Bug reports | – | read every ticket, thread and picture; the bug desk's moderators (claim `desk`) work them |

An admin's **role preview** (Moderator / Ambassador) shows either portal with real data, read-only:
`adminConsole` with `previewRole` runs the role's own table and only its reads (`CONSOLE_READS`).

## Where it lives

- **Server.** `functions/admin.js`: `AMB_CONSOLE_OPS ⊂ MOD_CONSOLE_OPS`, `AMB_ACTIONS ⊂ MOD_ACTIONS` (help-query actions),
  `AMB_FIELDS ⊂ MOD_FIELDS` (a player's page), `staffConsole`, `ambReports`, `ambPlayer`.
  `functions/support.js`: `supportStaffList`, `staffTicket` (no addresses), replies keep `r` (`amb`/`mod`).
  `functions/regionchat.js`: `rcMute` (an ambassador never replaces a silence that is not theirs), `rcUnmute` (an
  ambassador's own silences), `rcHold`/`rcRelease` (`rcHeld/{reg~id}`, its picture in `rcHeldImg/{reg~id}`, an
  ambassador's pace in `rcHoldPace/{uid}`, with an Ambassadors' note of kind `held`), `rcHeldForget` (a deleted
  account's held lines, from functions/accounts.js). `functions/ambassador.js`: `deskRole`, `credOf`, `STAFF_CRED`, the note
  kinds `upload` and `report`. `functions/mentors.js`: `mtRole`, `mtAmbGate`, `deskRoleOf`.
- **Rules.** `isAmb()`; `deskRead()` (the bug desk read by every moderator, written by the desk); ambassadors read
  the ambassadors' silences (`rcMute` with `amb`, index amb + until), the Colloquium and their own `staffPrefs`;
  moderators read `deployOps`. `rcHeld`, `rcHeldImg` and `rcHoldPace` are the server's.
- **Game.** `0440-quiet-tabs.js`: `portalRole()`, `portalOk()`, `MOD_VIEWS`, `AMB_PORTAL`.
  `2026-12-12-admin-menu.js`: the menu's marks (`m` moderators, `a` ambassadors and moderators, `A` ambassadors).
  `2026-12-18-staff-roles.js`: player search below an admin, the pages an admin's wrappers kept to admins, and the
  bug desk read-only (`dkSee`, `dkRO`).
