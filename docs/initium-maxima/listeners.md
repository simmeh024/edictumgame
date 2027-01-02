# Listeners

Operation Initium Maxima, idea 10 (11 December 2026). Each listener the game keeps open on Firestore has a name, written
`feature.purpose`. The game passes the name with `.as(name)` on the document or query, just before `onSnapshot`.
`src/shim.js` (`lstOpen`) keeps a registry of the listeners that are open.

- **Duplicates.** If a listener with the same name and target is already open, a second one is refused and counted. The
  caller gets the first listener's stop function.
- **Errors.** A listener that fails is closed by the database, and its slot is freed so the caller can retry.
- **Diagnostics.**
  - In the browser console, `__edictum.listeners()` lists the open listeners with their targets, snapshot and error
    counts, and when each started.
  - The bug report's details include a "Listeners" row: the counts by feature, nothing more.
- **Checks.** `test/listener-names.test.mjs` fails when a call site has no name, when a name is used twice, or when a
  name is missing from this table (or listed here but no longer in the code).

## Starts and stops

**When a listener starts:**
- *load*: when the page connects.
- *engage*: on the player's first click or focus, or at once for a nation that is playing (`hmEngage`, connect's `listen`).
- *page*: when its page opens.
- *role*: only for holders of a role.
- *quiet*: the listener sleeps in a hidden or idle tab (`quietListen`).

**When a listener stops:**
- *region*: when the region changes.
- *account*: when the account changes.
- *leave*: when the player leaves its page.
- *never*: it stays open for as long as the page is open.

## The listeners

| Name | Owner | Purpose | Starts | Stops |
|---|---|---|---|---|
| region.nations | region | This region's nations, in full | engage, quiet | quiet |
| space.records | space | Every region's Moon, Mars and belt records | engage, once the nation plays in space or a player looks at it | quiet |
| board.region | board | The old region board's last 60 posts | engage, quiet | quiet |
| staff.mods | staff | Moderators | engage, quiet | quiet |
| staff.roles | staff | Staff roles | engage, quiet | quiet |
| staff.ambassadors | staff | Ambassadors | engage, quiet | quiet |
| staff.wiki | staff | Wiki admins | engage, quiet | quiet |
| region.commended | region | Commended nations | engage, quiet | quiet |
| region.status | region | Which regions are open | engage | never |
| region.freecities | region | Free cities | engage | region |
| region.fadehold | region | Fading nations held back | engage | region |
| portal.prefs | portal | A staff member's own settings, such as their time zone | role (staff), quiet | quiet |
| portal.regionchat | portal | One region's chat, on the admin portal's Region chats page | page | leave |
| event.dhaluun | event | Dhaluun's world event | load, in its region, quiet | quiet |
| event.haalesh | event | Haalesh's world event | load, in Cloudspine, quiet | quiet |
| event.dhc | event | The Cloudspine event | load, in Cloudspine, quiet | quiet |
| event.dbl | event | The Double's windows (worldEvents/double) | load, quiet | quiet |
| news.latest | news | The newest dev news post | load | never |
| news.posts | news | One dev news page's posts | page | leave |
| board.counts | board | Topic counts per board | page (Community, Region) | never |
| board.topics | board | One board's topics | page | leave |
| board.pins | board | One board's pinned topics | page | leave |
| board.topic | board | One topic | page | leave |
| board.replies | board | One topic's replies | page | leave |
| board.poll | board | One topic's poll counts (cbPoll), while the topic is open | page | leave |
| board.page | board | One page of a board's topics (the 2026-12-14 redesign) | page (a board's page) | leave, another page |
| board.page-pins | board | The pinned topics on a board's first page | page (a board's page) | leave, another page |
| notices.mentions | notices | Mentions of the player, for the bell | load | account |
| notices.watched | notices | Topics the player watches, for the bell | load | account |
| supply.in | supply | Supply caches on their way to the player | engage | account |
| supply.out | supply | Supply caches the player sent | engage | account |
| shop.own | shop | The player's purchases | engage | account |
| shop.finery | shop | Finery on show in the region | engage | account |
| alliance.list | alliance | The region's alliances | engage | region |
| alliance.chat | alliance | The open alliance channel: its newest 20 lines, then 60 (rgcFeed) | as soon as connect knows the region, for the alliance this browser kept; else from alliance.list | when the player changes channel |
| alliance.badge | alliance | The last 30 lines of each other alliance the player is in, for the unread badges | engage | when the player leaves that alliance |
| alliance.plan | alliance | The alliance's private plan | page (Diplomacy) | when the alliance changes |
| diplomacy.treaties | diplomacy | The region's treaties | engage | region |
| diplomacy.borders | diplomacy | Border proposals | engage | region |
| land.deals | land | Land deals | engage | region |
| land.grants | land | Land-credit grants for the player | engage | account |
| frontier.ventures | frontier | Frontier ventures | engage | region |
| frontier.calls | frontier | The venture board: the region's calls for partners | engage | region |
| gateway.links | gateway | World Gateway: the links nations of this region have with other regions | engage | region |
| gateway.world | gateway | World Gateway: links between regions, closed lanes, the World Fair, calls for help | engage | region |
| war.sieges | war | Sieges | engage | region |
| war.citysieges | war | City sieges | engage, after war.sieges | region |
| market.open | market | Open offers on the nation market | engage | region |
| research.licences | research | Research licences shared with the player | engage, if the nation does research | account |
| riddle.current | riddle | This week's riddle | engage | weekly |
| riddle.previous | riddle | Last week's riddle | engage | weekly |
| riddle.guess | riddle | The player's own guesses | engage | weekly |
| certamen.edition | certamen | The current Certamen editions | engage | when the edition changes |
| certamen.plan | certamen | The Certamen plan | engage | when the edition changes |
| chat.region | chat | The region's chat: its newest 20 lines, then 60 (rgcFeed) | as soon as connect knows the region (or engage), unless battery saver keeps it for the open dock | when the region or setting changes |
| chat.tab | chat | The other chat tabs (world, French, ambassadors, WAC, mentors), one per tab the player can open: each its newest 20 lines, then 60 (rgcFeed) | with the region's chat, per tab | when the player can no longer open that tab |
| chat.pin | chat | The shown chat's pinned line, rcpin/<chat>/chat/now (rgpSync, 19 Dec 2026) | when the drawer opens on a region, World or other chat tab | when the drawer closes or shows another tab |
| colloquium.now | colloquium | The Colloquium's current session, for the menu badge | load | never |
| colloquium.admin | colloquium | Every session, for the owner | role (owner) | never |
| colloquium.posts | colloquium | A live session's questions | page, while the session is live | leave |
| mentor.pub-mentors | mentor | Who the mentors are, for badges and the Mentor pill | load (world mode) | account |
| mentor.pub-duty | mentor | Who is on duty | page (Get help, Mentor Desk) or role (mentor) | account |
| mentor.pub-month | mentor | The mentor of the month | load (world mode) | account |
| mentor.mine-req | mentor | The player's own help requests | load (world mode) | account |
| mentor.mine-app | mentor | The player's own mentor application | page (Get help, Mentor Desk) or role (mentor) | account |
| mentor.mine-mail | mentor | Letters from the office team | load (world mode) | account |
| mentor.mine-welcome | mentor | A new nation's welcome from its mentor, its gift box and who its mentor is (`ambGreet/{uid}`) | load (world mode), for a nation in its first 17 days | account |
| mentor.desk-queue | mentor | Open help requests | role (mentor) | when the role is lost |
| mentor.desk-held | mentor | Requests the mentor holds | role (mentor) | when the role is lost |
| mentor.desk-stats | mentor | The mentor's own statistics | role (mentor) | when the role is lost |
| mentor.look | mentor | in a look at a nation its player allowed: does the permission still hold (`looks/{by~to}`) | as the look opens (`lookStart`) | when it ends (`lookOver`) |
| mentor.look-letter | mentor | in Messages: a request to observe, its answer and the last look (`looks/{by~to}`) | a conversation with a player opens that staff are in (`lookFollow`) | another conversation opens (`lookFollow`) |
| relations.config | relations | Diplomatic relations settings | engage, with the alliance chat | never |
| relations.list | relations | Relations of each of the player's alliances | engage | per alliance |
| relations.private | relations | One relation's private state | engage | per relation |
| relations.chat | relations | One relation's chat: its newest 20 lines, then 60 (rgcFeed) | while it is shown | when it is no longer shown |
| relations.topics | relations | One relation's topics | while it is shown | when it is no longer shown |
| relations.replies | relations | One topic's replies | while it is shown | when it is no longer shown |
| relations.queue | relations | One relation's queue | while it is shown | when it is no longer shown |
| reach.role | reach | The player's Forbidden Reach role | role | never |
| ca.config | ca | One Citadel Ares part's numbers players may see, as an admin changed them (caCfg/<part>, docs/ca-config.md) | while the part is on here (caHere): the Forbidden Reach, or a real region once its switch is on | when the part is off here again |
| ca.bases | ca | The nation's own military bases (caForces/<uid>/bas, docs/ca-bases.md) | while Citadel Ares 1 is on here (caHere('ca1')), once the nation is loaded | when ca1 is off here again, or another nation or region is loaded |
| ca.base-map | ca | Every base of the region, and each nation's Military Power title and reputation marks, in one document (caBaseMap/<region>, docs/ca-base-map.md) | while Citadel Ares 1 is on here (caHere('ca1')), once the nation is loaded | when ca1 is off here again, or another nation or region is loaded |
| ca.army | ca | The nation's own army record: its divisions and each base's reserve (caForces/<uid>, docs/ca-divisions.md) | while Citadel Ares 1 is on here (caHere('ca1')), once the nation is loaded | when ca1 is off here again, or another nation or region is loaded |
| ca.ledger | ca | The head of the nation's own army ledger: its units by model and mark (caLedger/<uid>, docs/ca-ledger.md) | while Citadel Ares 1 is on here (caHere('ca1')), once the nation is loaded | when ca1 is off here again, or another nation or region is loaded |
| ca.designs | ca | The nation's own design records (caForces/<uid>/des, docs/ca-designs.md), for the Design Bureau (docs/ca-bureau.md) | while the Design Bureau is open where Citadel Ares 1 is on (caHere('ca1')) | when the player leaves the page, ca1 is off here again, or another nation or region is loaded |
| ca.design-builds | ca | The nation's own builds of new models in their five design phases (caForces/<uid>/dph, docs/ca-phases.md), for the Design Bureau (docs/ca-bureau.md) | while the Design Bureau is open where Citadel Ares 1 is on (caHere('ca1')), beside ca.designs | when the player leaves the page, ca1 is off here again, or another nation or region is loaded |
| ca.orders | ca | The nation's own orders for units that are still open: being built, waiting, or called off with materials to give back (caForces/<uid>/ord, docs/ca-orders.md), for the Cities page | while the Cities page of a nation with a military base is open where Citadel Ares 1 is on (caHere('ca1')) | when the player leaves the page, ca1 is off here again, or another nation or region is loaded |
| ca.order-designs | ca | The nation's own design records (caForces/<uid>/des, docs/ca-designs.md), for the models and marks of the order form (docs/ca-orders.md) | while the Cities page of a nation with a military base is open where Citadel Ares 1 is on (caHere('ca1')), beside ca.orders | when the player leaves the page, ca1 is off here again, or another nation or region is loaded |
| ca.refit-designs | ca | The nation's own design records (caForces/<uid>/des, docs/ca-designs.md), for Keep current's refits and the Refit button in a casus belli's pop-up (docs/ca-refits.md) | while a division of the nation keeps current, or a casus belli against it stands and it has a base, where Citadel Ares 1 is on (caHere('ca1')), on every page | when neither is so any more, ca1 is off here again, or another nation or region is loaded |
| ca.cap-day | ca | What the nation itself lost of late (caForces/<uid>/cap/day, docs/ca-caps.md): the hexes others took and the units destroyed in its defence, for the limits the War Room shows | while the War Room is open where Citadel Ares 1 is on (caHere('ca1')) | when the page is left, ca1 is off here again, or another nation or region |
| ca.marches | ca | The nation's own marches that are not over: on their way, in the field, on their way home (caForces/<uid>/mar, docs/ca-marches.md), for the division cards, the land a division takes and the World map's arrows | while Citadel Ares 1 is on here (caHere('ca1')), once the nation is loaded | when ca1 is off here again, or another nation or region is loaded |
| ca.warnings | ca | The attacks on the nation that its border patrols have seen and that have not arrived yet (caForces/<uid>/wrn, docs/ca-warnings.md), for the card on the World map’s panel, the ring round the hex, the red arrow and the bell (#859) | while Citadel Ares 1 is on here (caHere('ca1')), once the nation is loaded | when ca1 is off here again, or another nation or region is loaded |
| ca.passing | ca | The friendly armies that passed through the nation's land, one document a nation (caForces/<uid>/pas, docs/ca-marches.md › Passage), for the quiet notice and the line under the World map (#925) | while Citadel Ares 1 is on here (caHere('ca1')), once the nation is loaded | when ca1 is off here again, or another nation or region is loaded |
| ca.asks | ca | The nation's own requests for passage and those made to it, one document a nation, with what allies told it in confidence (caForces/<uid>/ask, docs/ca-passage.md), for the room, the war box, the War Room, the march planner and the World map (#927) | while Citadel Ares 1 is on here (caHere('ca1')), once the nation is loaded | when ca1 is off here again, or another nation or region is loaded |
| ca.battles | ca | The reports of the nation's own last eight battles (caForces/<uid>/rep, docs/ca-battle-report.md), for the battle pop-up, the list on the Cities page and the division cards | while Citadel Ares 1 is on here (caHere('ca1')), once the nation is loaded | when ca1 is off here again, or another nation or region is loaded |
| ca.channels | ca | The nation's own war channels (caForces/<uid>/chn, docs/ca-channel.md): the last twenty, for the tabs of the chat drawer, the war office and the war box | while Citadel Ares 1 is on here (caHere('ca1')), once the nation is loaded | when ca1 is off here again, or another nation or region is loaded |
| ca.channel-lines | ca | The last sixty lines of the nation's own war channels (caForces/<uid>/chl, docs/ca-channel.md), for the drawer, the war office and the count of what is new | while one of its channels is open, or has been over for less than a day | when none is any more, ca1 is off here again, or another nation or region is loaded |
| ca.casus | ca | The region's casus belli whose time still runs (caCasus, docs/ca-casus.md), for the countdowns on the map, the region's news and the Dispatch | while the casus belli are on here: Citadel Ares 1 (caHere('ca1')) with its lever Casus belli open | when either is off here again, or another nation or region is loaded |
| ca.casus-out | ca | The casus belli the nation sent that still bind the two nations (caCasus, docs/ca-casus.md), for the war box, the war office and the notices | while the casus belli are on here: Citadel Ares 1 (caHere('ca1')) with its lever Casus belli open, once the nation is loaded | when either is off here again, or another nation or region is loaded |
| ca.casus-in | ca | The casus belli sent to the nation that still bind the two nations (caCasus, docs/ca-casus.md), for the pop-up, the war box, the war office and the notices | while the casus belli are on here: Citadel Ares 1 (caHere('ca1')) with its lever Casus belli open, once the nation is loaded | when either is off here again, or another nation or region is loaded |
| ca.spies | ca | What the nation’s own agents know of other nations, and when its hostile missions went (caForces/<uid>/spy, docs/ca-spies.md), for the files, the reports and the limit on missions | while the Intelligence page is open where Citadel Ares 1 is on (caHere('ca1')) | when the player leaves the page, ca1 is off here again, or another nation or region is loaded |
| ca.wars | ca | The region's wars the server keeps, on or not yet written down by both sides (caWars, docs/ca-wars.md), for the peace that counts everywhere, the news and the Dispatch | while Citadel Ares 1 is on here (caHere('ca1')) | when it is off here again, or another nation or region is loaded |
| ca.wars-a | ca | The nation's own wars as the attacker, until their truce is over (caWars, docs/ca-wars.md), for the war box, the peace card, the notices and its record | while Citadel Ares 1 is on here (caHere('ca1')), once the nation is loaded | when it is off here again, or another nation or region is loaded |
| ca.wars-d | ca | The nation's own wars as the defender, until their truce is over (caWars, docs/ca-wars.md), for the war box, the peace card, the notices and its record | while Citadel Ares 1 is on here (caHere('ca1')), once the nation is loaded | when it is off here again, or another nation or region is loaded |
| reach.grants | reach | Tester tools' grants to a test nation (the Reach alone) | load, in a test session | account |
| letters.inbox | letters | Letters to the player (src/shim.js) | engage, plus 1.5 s | account |
| letters.seen | letters | Read receipts (src/shim.js) | the read-receipts setting | when the setting is switched off |
| bugs.letters | bugs | Staff answers to the player's bug reports (src/shim.js) | load, for the messages list | account |
| desk.peers | desk | Which ticket each of the bug desk's staff has open (deskView/, docs/bug-desk.md part 3) | page (Bug reports) | leaving the page |
| desk.inbox | desk | Tickets given to the staff member and notes that name them (deskInbox/<uid>/items) | load, for an admin or desk moderator | account |
| deploy.live | deploy | The release train's summary (deployOps/live, docs/deploy-ops.md) on Deployment Operations | page (Deployment Operations) | leaving the page |
