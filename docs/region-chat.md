# Region chat

A live chat for each region: the nations of a region talk to each other in short lines, from any page of the game.

## What players get

- **The Chat button** (a speech bubble). Its number counts the lines not yet read; lines from blocked nations are not
  counted. By default it sits beside the bell and the search button. Settings › Chat can make it float over the page
  instead (or show both): a round button in the bottom-right corner (above the tab bar on a phone). Dragged, it snaps
  to the nearer side and keeps its height, and it stays there on that device. It steps up over a bar at the foot of
  the page (unsaved changes, the shop's basket, the map's panel on a phone), moves beside the open drawer on a wide
  screen, and on a phone hides under the drawer and while the player types in the page. Notices step aside for it.
- **The drawer.** It opens on the right of any page (the whole screen on a phone) and shows the newest 60 lines of
  the region: each with its nation's flag, name, marks and time, a divider for each day and a "New" divider before the
  first line not yet read when the drawer opened. Lines by one nation within five minutes run together under one
  heading. The header says how many nations of the region are online (the same count as the green dots on the Region
  page).
- **A line's heading** (23 November 2026). The name keeps its room: the region (in a shared chat) and the marks beside
  it (rank, alliance, Founding Supporter, Chancery seal, flag champion) give way first, and a mark that does not fit
  drops out whole rather than squeezing the name. Staff, moderators, wiki administrators and ambassadors show their role
  as a small round badge, first among the marks, with the name in the role's colour (the role's words stay there for
  screen readers). A player with more than one role shows every badge, highest first, and the name takes the colour of
  the highest: admin, moderator, wiki administrator (silver, a book), ambassador (`roleOf`, `rolePills`; the Community
  Board and the nation card show the same pills in the same order).
  Another nation's name opens its card in the line: its flag, name and full style, its region, and each mark beside
  its name in words, with **Open its page** for a nation of this region; Escape, Close or the name again puts it away.
  The player's own name is plain.
- **WA Delegates** wear an open Assembly seat beside their name, in a stable colour unique to their region. It appears
  in region, world, French, ambassador and alliance chats, the separate alliance channel views, and private and group
  letters. The seat has its own space beside the name, so other marks cannot push it out. Its tooltip and accessible
  label name the office and region; a staff or ambassador badge can appear alongside it. The read-only `chatDelegates`
  civic operation checks authors' current regions and the protected Assembly records, once per region in a batch of
  up to 80 authors. The server keeps each region's delegate for ten minutes (`keptChair`, functions/chat-delegates.js)
  and the page keeps an answer for ten more (`CHAT_DEL_KEEP`), so a new delegate's seat shows, and a former one's goes,
  within about twenty minutes; a failed ask is tried again after a minute. Visible marks refresh without replacing the
  chat or its composer; old lines show the office holder as last known. A team announcement carries no nation's seat.
- **Writing.** Every nation writes lines of up to 300 characters: Enter sends. A line shows at once as
  "Sending…" and is replaced by the server's copy. A guest (a nation with no linked sign-in) writes 20 lines in any
  hour (10 until 26 December 2026): under the box the drawer says how many are left ("Guests can send 20 lines an hour: 7 are left."), and once
  they are used, when the guest can write again, each time with a **Link a sign-in** button. A Registered Nation's
  limit is 150 an hour, which no one is told of.
- **Words in the nation's own script.** Words between `[[` and `]]` are drawn in the writer's own alphabet (the
  Script Studio), as in a letter, with a small **Translate** button beside them that shows the words and turns into
  **Hide**. The script button beside the writing box (**In your script** in the + menu, when there is more to add)
  puts the marks around the chosen words, or around the line being written, and takes them off again; the letters' formatting bar has the same button (`scrFmt`). The line is kept and
  sent with the marks, so it reads plainly everywhere else: the server's copy, a quoted answer, a notice, the admin
  portal and a moderator's report. The drawing carries the plain words as its accessible name and tooltip. A line
  whose nation this page does not hold reads plainly: one from another region in the world chat, a computer nation,
  or the Edictum team. It works in every tab of the drawer (region, world, French, alliance) and in the alliance
  channel on the Diplomacy page.
- **The + menu** (7 December 2026; the owner, of the script, GIF and picture buttons beside Send: "lets turn this into
  a dropdown as well"). When a writing box has more than the script marks to add (GIFs are on, or the writer is an
  admin), one **+** button beside Send holds them: **In your script**, **GIF** and, for an admin, **Picture**, each with
  a line saying what it does. With the script marks alone, they stay one button, as before.
  - The menu opens above the +, its right edge with the +'s (below it when there is no room). It is fixed in place, so
    a phone's scrolling foot does not clip it.
  - Keys: Down or Up on the + opens it at the first or the last item; the arrows, Home and End walk it; Escape closes it
    (and not the drawer) and gives the focus back to the +; Tab leaves it. A click elsewhere closes it. It moves
    with the + when the window changes size or the foot scrolls (a phone's keyboard going away resizes the window as
    the + is tapped).
  - Each item does what its button did (`data-rgc="scr"`, `data-gif="open"`, `data-pic="pick"`), then the menu closes;
    the picture's file input stays outside the menu. Closing the GIF search gives the focus back to the +.
  - Code: `rgcAddHTML(to, pic)` in `rgcFoot`, `rgcAddSet` and `rgcAddPlace` (after the GIF block); probe
    `EDICTUM_PROBE.ADD`. Tests: `test/gifs.test.mjs` and `test/chat-gifs-e2e.mjs`.
- **Alliance reactions.** Both alliance channel views offer eight reactions; selecting another replaces yours, and selecting it again removes it.
- **Alliance mentions.** In either view of an alliance channel, type @ to choose a fellow member. The member receives a bell notice and, subject to chat notification settings, a push; the server checks membership and blocks before notifying.
- **Mentions.** A line that names the player's nation (as a word of its own, with or without @) is highlighted,
  and, with the drawer shut, told in a notice (at most one every 30 seconds).
- **A line's menu** (⋯, on hover or focus):
  - *Report to the moderators*: the game's report dialog, with the line quoted. The report reaches the admin
    portal's Reports queue as "Region chat", where **Remove the line** deletes it for everyone.
  - *Block (nation)*: the same block as in Messages. Its lines are hidden (the drawer says how many) and its letters
    stop. The blocked nation is not told. Unblocking is in Settings › Letters.
  - *Delete* one's own line; staff see *Remove the line* on every line, which the audit log keeps with its words.
- **Settings › Chat** (its own tab, after Letters; `#settings/chat`): where the Chat button sits on this device
  (Beside the bell, the default; Floating; or Both, and *Put it back in the corner* after a drag; localStorage `edictum.rgc.place`
  and `edictum.rgc.fab`), turning the chat off (the button goes, and the game stops listening) and the mention notice
  (both kept with the nation, `dmx.rc` and `dmx.rcn`). The drawer's gear button opens it. The settings search finds
  both cards ("Chat button", "Region chat").
- An admin observing another region sees its chat read-only, with *Remove the line*.
- **Silenced players** see, in place of the writing box, that a moderator silenced them, until when and why; they
  still read the chat. Lines the **Edictum team** signs show the team's mark and name, never a nation's.

- **Tabs** in the drawer: **Region** (the region chat), **Alliance** (for a member of a player alliance: the alliance's
  channel, the same one as on the Diplomacy page) and **Happenings** (the region's happenings, as on the Region page,
  newest first). Each tab counts what is new in it; the Chat button counts Region and Alliance. Happenings counts from
  the player's first look, so a new player is not shown the region's whole past.
- **A new nation is welcomed in the chat**: when a nation is founded, the region chat shows "Welcomia has been founded,
  welcome to #Meridian Reach!" as an announcement (a "New nation" label, the nation's flag and a link to its page), with
  a **Welcome** button for the others for a week, until they have greeted it, and **Say hello** ("Hello, everyone!") for
  the new nation itself until it has written a line. The line counts as new on the Chat button like any other; it is
  not the new nation's own line (no guest line counted, no tutorial step done). Its menu reacts to it and reports it;
  the nation itself deletes it and staff remove it.
- **Welcome**: beside a nation founded in the last week, in Happenings. It starts a line in the region chat that
  @mentions the nation ("Welcome to the Meridian Reach, @Pocketland!"), ready to send.
- **@mentions**: typing @ offers the region's nations (arrows and Enter or Tab pick one, Escape closes the list). The
  nation mentioned gets a notice in its bell ("… mentioned you in the region chat"), and a push notification when it is
  not in the game.
- **Answer** (a line's menu): the answer quotes the line it answers (a click on the quote shows it), and the line's writer
  is told in their bell ("… answered you in the region chat").
- **Reactions** (a line's menu, or a click on a reaction under a line): 👍 Hear, hear, 😄 Ha!, 👏 Bravo, 👎 Shame. One per
  nation per line; the same again takes it back. Hovering a reaction names who gave it.
- **Badges beside a name**: the rank's colour (a small diamond in the colour of the rank's card border), the alliance's
  initials, and the Founding Supporter badge the nation wears. The Chancery Club is not shown: the privacy notice keeps
  a membership private.
- **Docked** (a wide screen, 1100 pixels or more): the drawer's dock button puts it beside the page, which makes room for
  it, instead of over it; it stays as the pages change. The choice is kept in the browser.
- **Full screen** (wider than a phone, 601 pixels or more; a phone's drawer fills the screen already): the button beside
  the dock button lets the drawer fill the browser tab (not the browser's own full screen), its lines in a column of at
  most 900 pixels in the middle. Escape, the button again, or opening a nation's page or Chat settings from the drawer
  ends it, and a docked drawer docks again; the next Escape closes the drawer. Closing and opening the drawer keeps it
  full screen until the game is reloaded (`RGC.full`, `html.rgc-full`).
- **The tutorial**: "Say hello in the region chat" (Take your place in the region, an optional group): 4 land credits
  and 10 food, timber and goods for a first line. Its button opens the chat. A guest nation may do it too.

- **Pictures from admins.** An admin's line may carry a picture: **Picture** in the + menu beside Send (a PNG, JPEG, WebP
  or GIF), a picture pasted into the writing box, or one dropped on the drawer. It is prepared at once (a bar above the box
  shows a small copy, its size and an × to take it away) and goes with the words, or alone. Everyone sees a small copy
  under the line's words (at most 240 × 200 pixels on the page); a click shows the picture over the page, fitted to the
  window, with who posted it, when and its words, and a click on it shows it at its own size. Escape or a click beside it
  closes it. Players, moderators and guests have no Picture item, and the server refuses theirs. Answering a picture
  quotes it as "📷 A picture"; a mention in a line with only a picture reads the same in the bell.

## World chat

- **The World tab** (after Region): one chat that the nations of every region read and write in, beside the region's own.
  Its header says "World chat · Every region" and how many regions wrote there in the last day. Everything the region
  chat does works there too: writing (300 characters, Enter sends), runs, the day and New dividers, answers, reactions,
  reporting, blocking, deleting one's own line, staff removal and silences, an admin's pictures, and the writing box keeps
  its own draft and answer. Guests write there within the same 20 lines an hour as in the region chat.
- **Who wrote it**: each line shows its nation's flag, name and badges and, for a nation of another region, a quiet
  "of Greywater" after the name (none for the player's own region). A nation of the player's own region is drawn from
  the region's data, as in the region chat, and its card opens its page; one of another region from what its line
  carries (the server stamps its region, flag, rank, alliance and Founding Supporter mark on the line), and its card
  has no page to open.
- **Counts**: the World tab counts its new lines. The Chat button counts only the world lines that mention the player's
  nation, name it or answer it, so a busy world chat does not keep the button lit; those also show a notice ("Frostia
  mentioned Chatterly in the world chat."), a bell entry that opens the World tab at the line, and a push notification
  (to `/#chat/world`, which opens the tab) for a player not in the game.
- **@mentions**: typing @ on the World tab offers the region's nations and the nations that wrote in the world chat lately,
  of any region; the server keeps a mention of any nation, of any region.
- **Settings › Chat › World chat** (`#set-chat-world`): a switch for the World tab, kept with the nation (`dmx.rw` 0: no
  tab, no listening, no push for world lines).
- No welcome lines and no messages to every region go to the world chat.
- **Admin portal › Region chats** lists **World chat** first: its lines (with each writer's region), the team's box, and
  Remove, Silence… (whose "remove its lines of the last 24 hours" then means the world chat) and Inspect. A report of a world
  line reads "World chat" in the Reports queue and is filed as `rc:world:<line>` under its writer's region.

## Wiki administrators

- **What**: a title an admin gives on a player's portal page (Inspect › Wiki administrator), for the players who look
  after the Edictum Wiki (edictum.fandom.com). It carries no power in the game: no claim, no Silence, no portal, no
  Ambassadors' tab. `functions/admin.js` `setWiki` writes `wikiAdmins/{uid}` `{t}` (admins only, audited as
  `wiki_appointed` / `wiki_removed`), every player reads it, and a deleted account loses it.
- **Looks**: a silver pill with an open book, "Wiki Administrator", on the nation card, beside the name in every chat
  and on Community Board posts; the name in silver.
- **With other roles**: it goes with any of them (an admin, a moderator or an ambassador may hold it). Every role's pill
  shows, highest first, and the name takes the highest role's colour: admin, moderator, wiki administrator, ambassador.
  A moderator still stops being an ambassador when appointed (their powers include the ambassador's), and keeps the
  wiki title.
- **Tests**: `test/wiki-admin.test.mjs` (in `test:fx`), `test/admin.test.mjs` (the server), `test/wiki-admin-e2e.mjs`
  (`npm run test:wiki-admin`, a CI browser suite).

## Par Pari chat (20 Dec 2026)

- **Par Pari**, in the World list after the World chat (21 Dec 2026; a tab of its own before): `rchat/pp/chat`, the
  chat of Par Pari (docs/par-pari.md), for every player of every region. It counts only the lines that mention the
  player's nation or answer it (`rgcTabNew`), and its star on porphyry shows only while one waits unread. It shows for
  everyone, as the World chat does, unless the
  player turned it off in **Settings › Chat › Par Pari chat** (`dmx.pp`: 0 off, anything else on). Every nation of
  every region reads it (firestore.rules, as `world`, `fr` and `es`).
- The server writes every ranked match there as a line of its own (`a` 'parpari', `sys` 'pp', `tm`; docs/par-pari.md
  › The result line), drawn as a card by game/parts/js/2026-12-20-par-pari-chat.js: both nations with their flags,
  regions and groups after the match, the score, the Seals each won or lost (+24 / −18), a laurel for a promotion, the
  cards in play coloured by who took them, and a link to the Par Pari page. The cards' titles come from the rules
  module (lazy `ppcore`); until it has arrived the card shows the line's words. A result takes reactions and answers
  as any line; an answer quotes it as "Par Pari" and notifies no one; staff remove it. A result counts on the tab's
  own badge as any new line; on the Chat button only for the two nations it names (its words name them).
- Players talk there as in the world chat, paced on its own (`rcPace` `pp`, `pph`; `p` is the hour's lines); staff
  removal is audited as "Removed from the Par Pari chat". A mention is told in the bell and by a push to `/#chat/pp`
  (none when `dmx.pp` is 0). Help questions there reach the Mentor Desk (`MT_CHAT_SHARED`). **Admin portal › Region
  chats** lists **Par Pari chat** after the Spanish chat, a result marked "System · Par Pari result"; a reported line
  reads "Par Pari chat" (`rc:pp:<line>`). No Colloquium proclamation goes there (`ccChats`), so it stays on its topic.
- Colour: porphyry (`#6a2c8e`, white ink; dark theme `#c9a3f0` on `#1e0b2a`).

The Assembly writes three lines of its own in a region's chat for the vote on its symbols (`a` 'assembly', `sys` 'sym', `tm`;
docs/region-symbols.md): the Delegate asks for suggestions, a vote opened, its result. The page draws them as cards
(game/lazy/regsym.js), and adds a last call of its own for a member who has not voted; nothing is stored for that one.

## War channels (31 Dec 2026)

Where Citadel Ares 1 is on (the Forbidden Reach while it is dark), the drawer has a category **War**, before Happenings, with a
tab for each war channel of the nation (`war-<casus belli>`). The game writes them; nobody can type in one, so the foot has no
box. They are private documents of the nation, not chat: no report, no reactions, no moderation. See [ca-channel.md](ca-channel.md).

## Spanish chat (19 Dec 2026)

- **The Español tab**, after Français: `rchat/es/chat`, the French chat's twin for the nations that play in Spanish.
  It shows by itself when the interface is in Spanish (Settings › Display › Language), unless the player turned it
  off, and for anyone who turned it on in **Settings › Chat › Spanish chat** (`dmx.rs`: 1 on, 0 off, unset follows
  the language). Every nation of every region reads it (firestore.rules, as `world` and `fr`).
- It works as the world chat does, paced on its own (`rcPace` `s`, `sh`); staff removal is audited as "Removed from
  the Spanish chat". Its header, intro, writing box and quiet-chat starters are in Spanish in the Spanish interface,
  and the starters are Spanish in any interface. Help questions there (Spanish help words in `MT_HELP_RE`) reach the
  Mentor Desk, and a Colloquium proclamation goes there too.
- A mention is told in the bell and by a push to `/#chat/es` (none when `dmx.rs` is 0). **Admin portal › Region
  chats** lists **Spanish chat** after the French chat; a reported line reads "Spanish chat" (`rc:es:<line>`).
- Colour: rose (`#a8326e`, dark theme `#f08cbc`), with no flag: Spanish is spoken in many countries.

## Ambassadors' chat

- **The Ambassadors tab** (after World, Français and Español, with the ambassador's blue globe): a closed chat, `rchat/amb/chat`,
  for the Edictum Ambassadors, moderators and admins alone, to talk over help questions, players who need a hand and
  ideas for the game. Players never see the tab, and the rules refuse them its lines.
- **Who**: an ambassador (the `amb` claim on the server; `ambassadors/{uid}` in the rules and, once heard, in the game, so
  an appointment or a stand-down in the portal takes effect at once) or staff (`admin` or `mod`). Everyone else's line or
  reaction is refused (`rcMayUse`, permission-denied).
- It works as the world chat does: lines carry the writer's region, flag, rank, alliance and Founding Supporter mark;
  answers, reactions, reporting, deleting one's own line, staff removal (audited as "Removed from the ambassadors’ chat")
  and team lines. It is paced on its own (`rcPace` `b`, `bh`).
- **Counts**: the Chat button counts every new line there, not only those naming the player, as it is a small room.
- **@mentions** offer, and the server keeps, only ambassadors and staff (`ambassadors/{uid}` or `staff/{uid}`): no one
  else could read the line. A mention is told in the bell and by a push to `/#chat/amb`.
- **Admin portal › Region chats** lists **Ambassadors’ chat** third, after the French chat. A reported line reads
  "Ambassadors’ chat" in the Reports queue (`rc:amb:<line>`).

## Channels in categories (5 Dec 2026)

The owner asked for categories in place of one long row of tabs, each with a list (▾):

- **Region**: the player's region. Mentors, ambassadors, moderators and admins get a ▾ that lists their own region first,
  then every other region that has active nations (the founding page's counts, `RSTAT`, read when the list opens) or
  whose chat spoke in the last three days. The busiest chats come first, then the quiet regions by their nations. Each
  row shows how many lines it had in the last day, when it last spoke, its nations, a dot for lines they have not read
  and a (!) for questions waiting there.
- **World**: the World chat, Français (for French players, or when turned on), Español (for Spanish players, or when
  turned on), the Council (for its seats) and Par Pari (for everyone, unless turned off; here since 21 Dec 2026).
- **Staff**: the ambassadors' chat and the mentors' chat.
- **Alliance**: one channel for each alliance.
- **Happenings**: unchanged.

A category with only one channel is that channel's own tab (`#rgc-tab-<k>`), as before. Since 21 Dec 2026 a player's
World holds the World chat and Par Pari, so a player sees Region, World ▾ and Happenings. A category with more than one is a tab (`#rgc-cat-<c>`) that opens the channel
last read in it (`edictum.rgc.cat.<c>`). Its ▾ (`#rgc-catc-<c>`) opens `#rgc-cmenu`, and the items there carry the
channels' ids while the list is open. The tab shows the sum of its channels' counts and a (!) when any has a question.
Alt+1…9 follow the channels in category order (`rgcFlat`). In the list, the arrow keys, Home and End move, Escape closes
the list (not the drawer), and Tab leaves it.

**Reading another region.** `RGC.reg` follows `rgcWantReg()`, the region picked (`edictum.rgc.pick`) when the player may
roam (`rgcRoam`: the owner, a moderator or a mentor/ambassador by `mtrMay`). So the region chat's own listener, posting,
reactions and Take it all work there unchanged. The head names the region and says "Visiting: your lines show X. Back
to X". A visitor's lines carry their own region (`rg`, with flag, rank and alliance, as in the World chat), so the
nations there read "of X" after the name. Newcomer questions (Ask the region) stay in the player's own region.

**Each region's chat stays its own** (7 December 2026; the owner, visiting the Sunken Kingdoms, saw the Meridian Reach's
Conservatory premieres there). While a roaming reader reads another region's chat (`rgcAway`):
- The writing box ("Write to the Sunken Kingdoms…"), its label, the intro, the empty chat's words, a new nation's welcome
  line ("welcome to #Sunken Kingdoms!") and a Welcome's words name that region (`rgcIn`, `rgcChan`, `rgcChatR`). The
  writing box is drawn again when another region is picked (its key has `RGC.reg`), and an answer begun, an open nation
  card or the team's card of the last region do not come along.
- The lines each game draws from its own region's records are left out: the Games (`gmChatLines`), the Conservatory's
  premieres (`cb3PremLines`) and the milestone gift's line (`cz83ChatMix`). They are the reader's own region's, so another
  region's chat shows none of them (a wrapper of `gmChatMix`). The Christmas line is the same everywhere and stays.
- A nation of that region shows its flag: `rcPost` now keeps the writer's flag (`fl`, `rcFlagOf`) and rank (`rk`, which
  the game sends with every line) on every region line, not only a visitor's, and `rcHello` keeps the new nation's flag on
  its welcome line. No more reads: the nation's record is open in the transaction already. The page draws a line's own
  flag wherever it does not hold the nation (`rgcLine`, `rgcSysLine`). Lines written before this have no flag.
- A line meant for the reader's own region brings them home first (`rgcHome`): a Welcome from Happenings (the Happenings
  tab is always the reader's own region's, `rgcHomeIn`), thanks for a welcome basket, the tutorial's Say hello and the
  Note Studio's question on banknotes. A mention in the bell opens the chat of the region its line is in: home, or,
  for a roaming reader, that region.

Tests: `test/region-chat-away.test.mjs` (in `test:fx`) and `test/chat-categories-e2e.mjs`.

**Activity.** Every region line updates `rchat/{reg}` `{t: newest line, h: {hour: lines}}`, keeping only the last 24 hours
(`rcActNext`). The list reads `rchat` where `t` is within the last three days, and only roaming roles may read it
(firestore.rules). The rules also let a `mentors` or `ambassadors` record read any region's lines (staff could already).
On the server, `rcPost` and `rcReact` accept another region's chat from the same roles (`rcRoams`, plus the `mentors`
record).

**A help question closes on its first answer.** A newcomer's question (`q`) or a line asking for help (`hq`) counts each
answerer once (`qa`, up to 50 uids). The first answer names the answerer (`qb`) and closes the question on both of its
copies (the region's line and its World chat copy, `qr` / `uw`). The page shows ✓ and "Answered by X and N more" in place
of the (!) and Take it, and the question leaves Questions waiting and the Mentor Desk's chat list. `mtTakeChat` refuses an
answered one (`mt_answered`). Who is credited:
- every answerer, once: the `qans` tally (the server returns `qa: true` only on that nation's first answer);
- a mentor, ambassador or admin: `mentorStats` `ans`, plus `solved` (and its wait time) for the answer that closed it;
- a request a mentor took from the chat (`hm.hr`): solved by their own answer, or closed by anyone else's answer with a
  note on the request ("X answered it in the chat, so it is closed", `mtChatSolved`).

"Questions waiting" (and "Need a mentor?" for players) is a small pill under the Discord button. It has its own blue
colours for each theme (`--mtr-*` on `.rgc-mtr`, set again under dark), so its words stay readable on dark and light, and it
turns orange (`.rgc-mtr.on`) while questions are waiting.

Tests: `test/chat-categories.test.mjs` (unit), `test/chat-categories-e2e.mjs` (`npm run test:chat-categories`), and the
rules in `test/rules.test.mjs`. Other suites open a channel with `chatTab(p, k)` from `test/lib.mjs`, which clicks the tab or
opens its category's list first. The probe's `G.CHAT()` gives `cats`, `flat` and `news` (what is new in each channel).

## Staff tools

- **Admin portal › Moderation › Region chats** (`#admin-chat`, admins): every region, busiest first, with its newest
  line; the chosen region's chat as it happens (its newest 100 lines); a box to **write in it as the Edictum team**
  (signed "Edictum team", with no nation needed there, in any region, open or closed); and on each line **Remove**,
  **Silence…** and **Inspect**. Under the chat, the players silenced now, each with **Lift**.
  The team's box takes a picture as the drawer does (its picture button, a paste or a drop), and the log shows each
  line's small copy, which opens the picture.
- **To every region** (same page, admins): one system message in every region's chat at once (all of them, open,
  coming soon or in maintenance), signed "Edictum team" and drawn in the chat as a yellow system notice: a gold flag with a
  gearwheel, marked "System · To every region".
  Send asks once more ("Send this to all 27 regions?"). Players who are in the game when it arrives, but not reading the
  chat, also see it as a notice ("System · To every region: …"). In the log it is marked **System · To every region**, with **Remove here** (that region's copy)
  and **Remove from every region** (all copies at once). Both are in the audit log (`chat_broadcast`,
  `chat_broadcast_delete`) with the words and how many regions. Words only: no picture, mention or answer.
- **Silence** (from that page, or from a line's menu in the chat for admins and moderators): an hour, 24 hours,
  7 days, 30 days or until lifted, in every region's chat, with a reason the player sees, and optionally removing the
  player's lines of the last 24 hours in that region. Staff cannot be silenced. Silencing and lifting are in the audit
  log (`chat_silence`, `chat_unsilence`) with the reason, the end and how many lines went.

## How it works

- The world chat is `rchat/world/chat/{id}` (`RC_WORLD`), the same ops with `reg: 'world'`:
  - `rcPost {reg: 'world', x, re?, mn?, rk?, pic?}`: any nation whose saved region is one of the game's (`rc_region`
    otherwise). The line is `{a, nm, x, t, exp, rg, fl?, rk?, al?, fd?, st?, r?, mn?, im?}`: besides what a region line
    keeps, the author's region (`rg`), flag (`fl`, as JSON, up to 4,000 characters), rank (`rk`, the index the game sends,
    0 to 99, as the Community Board takes it), alliance (`al {n, c?}`, from `allyOf/` and `alliances/` when the nation is a
    member) and Founding Supporter mark (`fd`, from `shop/`). A team line (`team: true`) has none of these. Mentions keep
    any nation named after an @ who has not blocked the writer, of any region; the bell's mention is `{k: 'chat', reg:
    'world', rc, …}` and the push says "in the world chat" and opens `/#chat/world` (not sent when the player turned the
    World tab off, `dmx.rw` 0).
  - Pacing: a world line counts in the player's hour and minute with their region lines (`rcPace p`), and comes at most
    one every `RC_WORLD_GAP` (4 seconds, `rcPace w`); the repeat check is its own (`rcPace wh`), so the same words in the
    region chat and the world chat are not a repeat. `rcPace` is written with merge, so neither chat's fields wipe the other's.
  - `rcReact`, `rcDelete` (audited as "Removed from the world chat") and `rcMute`'s `wipe` take `reg: 'world'`; any nation
    reacts there. `rcForget` always takes the world chat's reactions with an account. `functions/admin.js` `delete_post`
    takes `rc:world:<line>`.
  - `firestore.rules`: the world chat's lines and pictures are read by any signed-in player with a saved nation, and by
    admins; nobody writes them but the server.
  - Game: `RGW` (beside `RGC`) keeps its lines, listener (`rgwConnect`, `rgwHear`), last line read (`localStorage`
    `edictum.rgc.world`), divider, lines on their way, draft and answer; `rgcCh()` is the shown tab's chat, and a line's
    menu acts in the line's own chat (`m.w`).

- `functions/regionchat.js`, in the existing `civic` callable (CI cannot deploy a new public function):
  - `rcPost {x, reg?}`: `eligibility()` (not banned, not under moderation, region open; a guest too). The
    region is the one in the player's saved record; a `reg` from the browser must match it. The server cleans the
    text (one line, no control characters, at most 300 characters) and writes
    `rchat/{reg}/chat/{id} {a, nm, x, t, exp, st?, fl?, rk?}`: the author's uid, their nation's name, the words, the
    server's time, `exp` 30 days on, `st` 'admin' or 'mod' for staff, and (since 7 December 2026) the nation's flag from
    its record and the rank index the game sent, for a reader visiting from another region. Nothing else from the browser
    is kept.
  - Pacing in the same transaction (`rcPace/{uid} {p, h}`): 1.5 seconds after the last line, at most 12 lines in any
    minute and 150 in any hour (`rcWait`), and never the same words twice within two minutes (a hash of the words
    without spaces, punctuation or case). A guest writes `RC_GUEST_HOUR` (20) lines in any hour: the twenty-first is
    refused with `rc_guest {wait, max}` ("Guests can send 20 lines an hour. You can write again in 23 minutes, or link a
    sign-in to chat freely."), and a guest's line comes back with `guest: true`, `left` (lines left this hour) and `gt`
    (the times of their lines this hour), which the drawer counts from. A sign-in lifts the limit at once: the same
    `rcPace` times count against 150. The callable's in-memory token bucket (`rc:` 15 at once, then one a second)
    stops a flood before it reads anything.
  - `rcPost {team: true, reg, x}` (staff): a line signed by the team, `{tm: true, nm: 'Edictum team', a: <staff uid>}`,
    in any region; the staff member's own pacing applies.
  - `rcPost` also takes `re` (a line of the same chat to answer: the line keeps `r {id, a, nm, x}` with up to 90
    characters of it, `rc_gone` if it is no longer there) and `mn` (up to 5 uids the writer's game picked: the server
    keeps those of the region whose saved name follows an @ in the words and who have not blocked the writer, as
    `mn {uid: name}`). Each one mentioned, and the writer of the line answered, gets `mentions/{uid}/m/{id}
    {k: 'chat', by, nm, reg, rc, x, t, rp?}` (the bell, beside the Community Board's mentions), and
    `pushChatMention` (functions/letters.js) sends a push notification to one not in the game, at most once every ten
    minutes a player (`rcNote/{uid}`, server-only), unless they blocked the writer or turned the chat or its notices off.
  - `rcPost` also takes `pic {th, w, h, d, fw, fh}` from an **admin** (an admin claim; a moderator is refused with
    `permission-denied`), with words or with none. The game draws the picture anew on a canvas, so nothing of a camera's
    metadata goes with it: `d` is the picture, at most 1920 pixels a side and 690 KB as WebP (JPEG where the browser
    cannot write WebP), or a GIF of at most 690 KB kept as it is so it still moves; `th` is a small copy of at most
    440 × 360 pixels and 46 KB. The server (`rcPicIn`, `rcPicData`) takes only `data:image/…;base64,` URLs of those
    kinds (no GIF for the small copy, never SVG), checks each one's first bytes are what it claims, and refuses more than
    48 KB for the small copy or 700 KB for the picture (which keeps its document under Firestore's 1 MiB) or a side over
    640 (small copy) or 4096 pixels (`rc_pic`). The line keeps `im {s, w, h, fw, fh, k}` (the small copy, its size, the
    picture's size and kind), which every reader of the chat gets with the line; the picture is
    `rcimg/{reg}/chat/{line} {a, d, k, t, exp}`, read only when someone opens it. `rcimg`'s collection is named `chat` on
    purpose: the time-to-live policy on the `chat` group's `exp` deletes it after 30 days with its line, and an account's
    deletion or an admin removing a nation (both delete the `chat` documents whose `a` is theirs) take it too.
    `rcDelete`, the Reports queue's `delete_post` and a silence's wipe delete it with its line; the audit entry of a
    removed line says `pic: true`. A repeat check counts the picture with the words. An answer to a picture keeps
    `r.im: true`; a mention of a line with no words reads "📷 A picture". `firestore.indexes.json` exempts `chat`'s `im`
    and `d` from indexing.
  - `rcReact {reg, id, k}`: one of `hear`, `ha`, `bravo`, `shame` per nation per line, kept as `rv {uid: kind}` on the
    line (a guest of the region may react too). `rcForget` takes a nation's reactions away with its account or its
    removal by an admin.
  - `rcMute {uid, hours, why, reg?, wipe?}` (staff): `rcMute/{uid} {until, perm?, why, by, t, nm, reg}`; `hours` is one of
    1, 24, 168, 720 or 0 (until lifted: `until` 1 Jan 2100 and `perm`). `wipe` deletes the player's lines of the last 24
    hours in `reg` (their own region if not given). `rcPost` refuses a silenced player (`rc_silenced`, with `until`,
    `perm` and `why` in the details). `rcUnmute {uid}` (staff) deletes it.
  - `rcHello {}`: the game asks it once a new nation's record is saved (`edictum:saved`, within the hour of founding,
    once per nation: `localStorage` `edictum.rgc.hello.<uid>`). The server writes `rchat/{reg}/chat/{id} {a: the new
    nation's uid, nm, x: "<name> has been founded, welcome to #<region>!", t, exp, sys: 'found'}` only for a nation whose
    birth (`eligibility()`, the record's creation, never `founded`) is within `RC_HELLO_AGE` (an hour); once a day an
    account (`rcHello/{uid} {g, t}`), so founding again and again names no one; once a day a name in a region (a nation
    carried into another account on signing in is saved anew there); at most `RC_HELLO_HOUR` (20) a region an hour
    (`rcHello/~{reg} {w: [{t, k}]}`); never for a silenced account. Otherwise it answers `{ok: true, skip}`
    (`done`, `old`, `again`, `busy`, `silenced`) and writes nothing. `rcHello/` is server-only and goes with the
    account. No new Cloud Function: it is a `civic` op like the others.
  - `rcRoute {rg}` (31 December 2026): "Eternia is the first nation in this region to open a route to Mistral Sea." The game
    asks it after a save, once for each route the nation has opened to another region
    (`game/parts/js/2026-12-31-first-route.js`, `localStorage` `edictum.rgc.rt.<uid>.<region>`). A route is a long-haul
    flight in the saved record (docs/air-routes.md), or a World Gateway flight or trade this nation asked for and the other
    accepted (docs/world-gateway.md); a twin city, a consulate, a world airline and an aid flight are not. The server
    writes `{a, nm, x, t, exp, sys: 'rt', to: rg, fk?}` in the region's chat, drawn as a card from the system.
    `rcHello/~rt~{reg} {region: when}` keeps which regions have been reached, so each is named once for each region,
    also when the route is closed or the line removed. Nothing kept yet: the region's records and links are read once for
    an earlier route, as routes were flown before this line existed. A route from before `RC_ROUTE_FROM` or more than a
    week old is kept without a line. Skips: `done`, `later` (another was first), `old`, `silenced`, `none` (no such
    route in the saved record), `region`.
  - `rcCast {x}` (admin claim only): `rchat/{reg}/chat/{id} {a, nm: 'Edictum team', x, t, exp, st: 'admin', tm: true,
    sys: 'all'}` in every region, all under one `id`, in one transaction with the admin's `rcPace` (the same gap and
    repeat check as `rcPost`, so a double click sends it once: `rc_same`), and an `adminAudit` entry `chat_broadcast`
    `{line, x, regions}`. Answers `{ok, id, t, regions}`. A game from before this draws the line as an ordinary Edictum
    team line. `rcUncast {id}` (admin claim only) deletes the copies still there, only lines with `sys: 'all'`, and
    writes `chat_broadcast_delete` `{line, x, removed}`; answers `{ok, removed}`.
  - `rcDelete {reg, id, report?}`: the author deletes their own line; staff (admin or mod claim) any line, which
    writes an `adminAudit` entry `chat_delete` with the words and closes the report if one is named.
  - `rcReact` and `rcDelete` take any line's id (`rcLineId`): Firestore's own 20 characters, or the name of a system line
    written once, such as `ws3-<uid>`, `sym-<id>-o` and `wac-count-<month>` (until 31 December 2026 those were refused).
    Answers, pins, duels and holding a line for a moderator still take the 20 characters alone.
- `functions/admin.js` `delete_post` takes `rc:<region>:<line>` from the Reports queue.
- The lines are a `chat` collection with the author in `a`, as the alliance channels are, so deleting an account
  (`functions/accounts.js`) or an admin removing or banning a nation (`functions/admin.js`) deletes them too;
  `rcPace/` goes with the account.
- `firestore.rules`: a line is read by a signed-in player whose saved nation (`nations/{uid}.reg`) is in that region,
  and by admins; nobody writes one but the server. A line's picture (`rcimg/{reg}/chat/{id}`) is read the same way, and written
  only by the server. `rcPace/` is the server's alone. `rcMute/{uid}` is read by that player and by
  admins, and written only by the server; it goes with the account.
- Reports are ordinary `post` reports (`src/shim.js` files kind `chat` as `post`, with `post: rc:<reg>:<line>`).
- `game/edictum.html`, section "Region chat" (prefix `rgc`, state `RGC`): the button is drawn by `shell()`
  (`rgcButton`) and kept current between drawings by `rgcBadge`; the drawer is made once in `<body>`, outside
  `#app`, and drawn by its own `rgcPaint`, so the game drawing itself again never touches what is being typed. The
  listener (`rgcConnect`) follows the region as the game connects; a nation founded a moment ago is not saved yet,
  so a refused listener tries again after 3, 6, 12 and then every 30 seconds. The last line read is kept per region
  in `localStorage` (`edictum.rgc.<region>`). The settings are `dmx.rc` (0: chat off) and `dmx.rcn` (0: no mention
  notice) in the private half of the record.
- Opening quickly (24 Dec 2026, `game/parts/js/2026-12-13-chat-load-fast.js`): a chat opens on the lines last heard of it,
  and the server's answer takes their place. The page keeps up to 60 chats (`RGC_KEPT`). The browser keeps the newest 30
  lines of the last 12 open chats (regions, World, French, Spanish, Par Pari) in IndexedDB `edictum-cache`, kv `rgc:lines`,
  for this account in this region alone, written at most every 4 seconds; the Ambassadors', Council and Mentors' chats are
  never kept on the device. Kept lines older than 30 days are not shown. The first, short answer (20 lines) keeps the kept
  lines above it only when the two meet; otherwise only the server's stand. A chat still on kept lines after 1.5 seconds is
  drawn paler until the server answers: until then a line removed meanwhile can still show. In the list of regions, the
  region the pointer rests on is read ahead once (20 reads; not with the data saver on). An answer for another tab redraws
  the head, the tabs and the foot only, and an answer that changes nothing leaves the list as it is. Dates and times come
  from formatters that are kept (`fmtWith`), not made again for each line.
- Opening and sending at once (28 Dec 2026, `game/parts/js/2026-12-28-chat-instant.js`). The alliances and their chat are
  asked for beside the region's chat, before the region's big feeds; until the server has given the alliances, the player's
  own are taken from this browser's copy (`a` beside the kept lines: the alliance documents). The alliance channels
  (`al:<alliance>`) and diplomatic channels (`fa:<relationship>`) are kept on the device too, for this account in this region
  alone; a channel goes from the device when the player has left the alliance, the relationship has ended, or the server
  refuses it. The browser keeps the last 16 chats. The player's own line stands in an alliance or diplomatic channel the
  moment it is sent, with the clock, in the drawer and on the Diplomacy page; when the server refuses it, the line goes and
  its words come back to the box. The drawer writes its new lines before it measures anything, so opening it costs one
  layout; its newest 24 lines are laid out first and the older ones in two steps just after (`rgcCut`), and while it is shut
  the lines it will open on are drawn ahead in idle moments, at most every 8 seconds (`rgcAhead`).
- Nothing is written over the nation by an automatic step (`alTick`) before its own save has been read (`S.ownIn`): the
  alliances can now be there earlier than the save.

## Costs

The world chat: every open game (with the World tab on) listens to its newest 60 lines, so each world line is one read for
every player in the game, of every region; a world line's transaction also reads the player's shop and alliance records.

A line with a picture weighs up to about 65 KB more (its small copy) for every reader; the picture itself (up to about
930 KB) is one read, and only for whoever opens it. Every open game of the region listens to the newest 60 lines: opening the game reads up to 60 documents, and each new
line is one read for every player of the region with the game open (a region holds at most 250 or 300 nations). A
player who turns the chat off reads nothing. Each region line carries its writer's flag (its JSON, a few hundred characters as a rule, at most 4,000), so
every reader of the region reads that much more with each line. Each line is one callable call, one transaction (the player's record,
ban, moderation and account documents, the region's status and the pacing document) and two writes.

## Owner setup (once per project)

**Lines deleted after 30 days.** The privacy notice says lines are deleted 30 days after they were written. Switch on
Firestore's TTL policy for the `exp` field of the `chat` collection group (the alliance channels' lines have no `exp`
and are not touched):

```bash
gcloud firestore fields ttls update exp --collection-group=chat --enable-ttl --project=edictum-b30de
```

Or in the Firebase console: Firestore › Time-to-live › Create policy, collection group `chat`, field `exp`. The
repo's `firestore.indexes.json` leaves TTL out, so deploys leave the policy alone.

## Tests

- `test/regionchat.test.mjs` (in `test:fx`): the pacing; which pictures the server takes (kinds, first bytes, sizes).
- `test/civic.test.mjs`: writing, pacing, repeats, the region check, deleting, staff removal and its audit, bans; the
  welcome of a new nation and each case that writes none.
- `test/rules.test.mjs`: who reads a region's chat and its pictures; nobody writes them.
- `test/civic.test.mjs`, to every region: only an admin (not a moderator or a player) sends one; one line in every region
  under one id, marked `sys: 'all'`; the same words again are refused; removal takes every copy and nothing else; both
  audited.
- `test/civic.test.mjs`, pictures: only an admin posts one, with words or alone; refused kinds and sizes; repeats;
  answers and mentions of a picture; the team's picture in another region; removal by staff or the Reports queue takes
  the picture; it is a `chat` document of its author.
- `test/civic.test.mjs`, world chat: lines from two regions with the author's marks; the world gap and its own repeat
  check; answers and mentions across regions, with the bell and push; reactions, deletion, the Reports queue, the team's
  line, a silence's wipe; a nation with no region.
- `test/rules.test.mjs`: the world chat is read by players with a nation of any region, not without one, and written by
  nobody.
- `test/world-chat-e2e.mjs` (`npm run test:world-chat`, CI suite "World chat"): two nations of two regions; the World tab,
  its count and the Chat button's; the writer's flag, name and region; drafts per chat; @, the notice and the bell; answers,
  reactions, a report and its removal; the admin portal's world chat and the team's line; the setting; `#chat/world` and a
  guest on a phone.
- `test/chat-load-fast.test.mjs` (in `test:fx`): the answer in two steps, the kept lines (joined, with a gap, per account,
  never for the closed chats), the redraws left out and the reading ahead.
- `test/chat-instant.test.mjs` (in `test:fx`) and `test/chat-instant-e2e.mjs` (`npm run test:chat-instant`): opening and
  sending at once, with every trip to the server slowed: the line before the answer, a refusal, the alliance's lines after
  a reload, the newest lines first.
- `test/region-chat-e2e.mjs` (`npm run test:region-chat`, CI suite "Region chat"): the button and drawer, two
  players writing, the count, the mention notice, runs and dividers, guests, the menu, reporting and removal from the
  Reports queue, blocking and unblocking, deleting, staff removal, a phone, and the setting; words in the nation's own
  script (the button marks the chosen words and unmarks them, the line is stored with the marks, the reader sees the
  drawing with the plain words as its label, and Translate shows them and hides them again); every nation founded is
  welcomed once, and a nation founded later shows its welcome line with Welcome and Say hello. Pictures: only an admin has
  Picture in the + menu; a picture chosen, pasted, taken away and sent with words or alone; the small copy in the others'
  drawers and on a phone; opening it (fetched at full size, then at its own size) and closing it; answering it; the
  server refusing a player's; the admin portal's log, its newest-line preview and the team's picture; removing a line
  takes its picture.

## Quick commands

`/stock`, `/rank` and `/nation <name>` (a nation of the writer's region, matched by its name or the start of it) post a
card instead of words, in the region chat and the world chat. The writer's game fills the card (`rgcCmd`); rcPost keeps
it as `cd` after `rcCardIn` has kept only its fields in range, and a nation card's nation must be in the region (any
region in the world chat), named as saved. `/help` and an unknown command show what there is and send nothing. Tests:
`npm run test:chat-commands`, `test/regionchat.test.mjs`.

## GIFs (7 Dec 2026)

**GIF** in the writing box's + menu (region, World, Par Pari, Français, Español and the alliance channel) searches GIPHY through the
server (functions/gifs.js, gifFind, cached) and sends the chosen GIF at once with the words in the box; rcPost and alPost
keep it as `gf {id, w, h}`, only if the server showed it to the writer. An admin sets the GIPHY key on Admin portal ›
Region chats. Everything else: [docs/gifs.md](gifs.md).

## Look and feel (18 Dec 2026)

The owner's picks 1, 2, 5, 6, 7, 11, 12, 16, 17, 18 and 19 of 23 ideas. The code is in
`game/parts/js/2026-12-18-chat-look.js` and `game/parts/css/2026-12-18-chat-look.css`, plus the folding in `rgcPaint`
and the weekday names in `rgcDayWords` (0900).

- **Your own lines** have a faint tint and an edge on the right in the channel's colour. A small **You** follows your
  name, and the name itself stays (the `rgcLine` wrapper; not on runs, staff lines or notices).
- **Names** are plain bold words. They are underlined on hover and on keyboard focus, and still open the nation's page.
- **Times** within the hour read "now" or "N min", refreshed every 30 s while the drawer is open. Older lines show the
  clock time as before, and the full date and time stay in the tooltip. A day divider in the last week names the weekday
  ("Monday"). Today and Yesterday are unchanged.
- **Notices as slim rows** (`rgc-cmp`): a new nation, the Games, a premiere, a call for partners and the festive line
  are one row each, with the flag or icon, the sentence, the time, the menu and a small button. The kind of notice stays
  for screen readers, and is shown for a call for partners, whose words do not say it. Staff broadcasts (`all`, `wac`,
  `ct`, `mile`) stay cards.
- **Folding** (`rgcBunKey`, `rgcBunHTML`): three or more notices of one kind in a row fold into one line, for example
  "4 new nations: A, B, C and D", with **Welcome all** (or **Welcome N** for those still to welcome) and **Show all N**
  / **Hide**. A day divider or the New marker breaks a run. The reader's own new-nation line never folds, because its
  Say hello waits there. A fold holding the line a link or the bell points to opens by itself. Welcome all writes one
  welcome naming them all into the box; it is not sent.
- **Channel colours** (`data-ch` on the drawer) on the open tab's rule, the writing box's edge and Send: Region uses the
  game's accent, World blue, Français red with a tricolour tab rule, Español rose, Par Pari porphyry, the Council gold, Ambassadors and Mentors blue, and
  an alliance its banner colour. A dark or mid banner colour is darkened until white words reach 4.5:1 on Send, and a
  light one takes dark words. Each colour has a dark-theme variant.
- **The head** (`data-motif`): the Region tab draws a faint landscape along the foot of the header, read from the
  region's geography: dunes where it is dry, peaks where it is high, isles, forest, or hills otherwise. The home region
  also shows its banner and motto as its Assembly voted them (`asmIdent`). World draws a globe, Français a tricolour
  band, and an alliance its banner and a band in its colour.
- **Sending**: a line on its way shows a small clock (with "Sending…" for screen readers). Back from the server it
  shows a tick that fades. A refused line shakes the writing box and turns its edge red, with the reason under it as
  before; typing clears the red edge.
- **Motion**: new lines from others slide in (about 240 ms), never on a first look, a tab switch or when the drawer
  opens. With reduced motion nothing slides, shakes or pulses.
- **Sound**: Settings › Sound has **A quiet chat wakes up** (`SND.k.chat`, off until chosen, with Hear it). It plays a
  soft note when another nation writes in your region chat after ten minutes or more without a line. It plays at most
  once a minute, not for the lines a chat brings when it connects, and not on top of the mention chime, which is its own
  setting ("A mention in the chat").
- **A quiet chat**: when a channel's newest line is three hours old or more, or it has none, a panel says how long it
  has been quiet and offers three first lines. Choosing one fills the writing box; nothing is sent. The empty chat's own
  words ("No lines yet. Say hello to …") stay. The panel does not show where the player cannot write.

Tests: `test/chat-look.test.mjs` (in `test:fx`) and `test/chat-look-e2e.mjs` (`npm run test:chat-look`, CI suite "Chat
look and feel"), with screenshots `chat-look-*.png`.

## A pinned line and duels (19 Dec 2026)

The owner's picks 9 and 11 of that day's 23 chat ideas. The server: `rcPin` and `rcDuel` in `functions/regionchat.js`
(the Delegate comes from the civic callable, `councilDelegate`). The game: `game/parts/js/2026-12-19-chat-duel-pin.js`
keeps what works before anything is fetched; the duel's card, the pin's bar, the card's buttons and clocks are a lazy
page, `game/lazy/chatduel.js`, fetched the first time a duel or a pin is drawn. Styles:
`game/parts/css/2026-12-19-chat-duel-pin.css`.

**A pinned line.** Each chat has at most one, kept in `rcpin/<chat>/chat/now` (read as the chat's lines are, written only
by the server). A bar above the lines shows it, with who pinned it; a tap goes to the line.

- Who pins: Edictum staff (admins and moderators) in any chat; a region's Delegate in its own region's chat only. **Pin
  to the top** is in a line's menu, and **Unpin** on the pinned line and as an × on the bar.
- A pin set by staff stays theirs: the Delegate can neither replace it nor take it down (`rc_pin_staff`).
- The pin is a copy of the line (author `a`, name, the words up to 200 characters, the GIF, picture, card or duel mark)
  with the line's own `exp`, so the chat's TTL and an account's deletion take it with the line's other chat records.
- It goes with its line: a delete by its author or staff, a silence's wipe, a line held for a moderator (a held line is
  never pinned, `rc_held`) and a broadcast removed from every region.
- The game listens to the shown chat's pin while the drawer is open (`chat.pin` in
  [listeners.md](initium-maxima/listeners.md)).

**Duels.** Edict, Army, Gold, best of three: an Edict commands an Army, an Army seizes Gold and Gold buys an Edict; the
same pick is played again.

- Called from the writing box's + menu (**Duel**) or with **/duel**, in the region chat, the World chat and the French
  chat (not the closed chats, and not with a picture, GIF, card or question). Words that @mention exactly one nation make
  the duel that nation's alone (`to`); it hears of it as of any mention. One duel a minute per nation (`rc_duel_pace`).
- The line carries the duel as `du {s, to?, tn?, b?, bn?, r, sc, pk, dl, w?, why?}`: `s` open → on → done (or off), the
  rounds `r` as pairs of picks (`'ea'`: the challenger's Edict against the other's Army), the score, who has chosen this
  round (`pk`), and the deadline `dl`.
- Open for 10 minutes; any nation that may write in that chat (or the one named) takes it up, never the challenger, and
  not across a block. Each round has 90 seconds. Picks wait in `rcduel/<chat>/chat/<line>` (nobody reads it, not even an
  admin) until both have chosen, then the round goes on the line. Two round wins take it; after seven rounds the one
  ahead wins, or it is a draw.
- Deadlines are settled when a duellist's game asks (`act: 'tick'`, once per deadline): an open duel nobody took up is
  off; a round in which one duellist chose is theirs, the duel with it; neither chose, no winner. The challenger may
  withdraw an open duel; a duellist may yield.
- A held line stops its duel and drops the picks. A challenger with the drawer shut is told by a toast when the duel is
  taken up.

Tests: `test/chat-duel-pin.test.mjs` (in `test:fx`: the rules of a duel, the card and the bar drawn, the buttons, the
deadline ticks, `/duel`, the + menu); `test/civic.test.mjs`, "Region chat pins" and "Region chat duels" (the ops on the
emulators); `test/rules.test.mjs` (who reads a pin; nobody reads the picks).
