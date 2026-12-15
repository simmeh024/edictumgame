# Community Board

Every region's board and a few more, under News and people › Community Board, laid out like a classic forum (phpBB,
Tweakers) since the 2026-12-14 redesign: an index of boards in categories, a page per board with one-line topic rows,
and the topic pages. Registered Nations open topics and reply on any board they may read; guests read, follow and
react. Everything is written by the server (civic ops `cb*` in `functions/board.js`); the page only reads.

## The 2026-12-14 redesign

**The index** (`cbIndex`, `game/parts/js/2026-12-14-board-redesign.js`), category by category, each board one row:
icon, name, description, sub-boards, Topics, Posts and Last post.

| Category | Boards | Who sees them |
| --- | --- | --- |
| General | General discussion (`general`), Suggestions (`suggestions`), Off-topic (`offtopic`), World Assembly Council (`council`), Colloquium Conditorum (a link to its own page) | everyone; the Council's row shows locked to the rest |
| The Chancery | The Chancery (`chancery`) | everyone sees the row; Club members and Founding Supporters open it |
| Regions | the player's own region first ("Your region"), then the regions with topics; the rest behind *Show them* | everyone |
| Staff | Admins & Moderators (`staff`), Ambassadors & Mentors (`ambmentors`) | only those roles |

Each region's icon wears the region's colour from the Assembly's palette (`CHAT_DEL_COLORS`), so a region looks the
same on the board, in chat and in the Assembly. Above the index: New topic, search, and quick links (New since your
last visit, Unanswered, Active today, Your topics, Following); below it, *Who is about* and the board in numbers.

**Who may post where** (`cbMay` in `functions/board.js`; the same in `firestore.rules`, `cbShutOk`):

| Board | Reads and posts |
| --- | --- |
| `council` | a seat in `councilSeats/{uid}` (Delegates and Envoys) or the Chair (`council/state.ch.id`), and staff |
| `staff` | admins and moderators |
| `ambmentors` | Ambassadors (the `amb` claim or `ambassadors/{uid}`), Mentors (`mentors/{uid}`), and staff |
| `suggestions`, `offtopic` | every Registered Nation, like General discussion |

Refused, the server says `cb_closed`. Mentions on a closed board reach only its readers. Staff move topics between the
regions and the open boards, never onto a closed one.

**A board's page** (`cbBoardPage`, `#community/<board>`): the trail, the board's header, sub-boards for a region
(Trade, Diplomacy, War, Help: the topic's kind), Sort by (last post, newest topic, most replies), Show topics from (a
day, a week, a month, a year), pages of 30, the legend and Jump to board. A row is one line: a state icon (new, read,
hot at 25 replies, sticky or announcement, locked), the title, who started it, the time of the last reply (who wrote it
in its title and for screen readers) and the replies. On a phone a row keeps the icon, the title and the replies.

**Keeping it quick**:
- the index paints from the boards' summaries alone (`cb/{board}` with `lp`, its last post); nothing else is read;
- this device keeps the summaries (`edictum.cbMeta`) and the first pages of the last 8 boards opened
  (`edictum.cbPages`), so a board paints at once and the listener only corrects it;
- one query per page of 30 (`board.page`, plus `board.page-pins` on the first); no per-row presence reads;
- the next page is fetched when the browser is idle, and a topic when the pointer rests on its row or it takes focus;
- no new fonts or pictures: one inline SVG icon set, the game's own fonts.
The board's code stays in the main script rather than a lazy file: it is woven through the bell, the Region page, the
desks, search and the admin portal, which all need it at once.

`lp {tid, ti, nm, t}` is written with every topic and reply on an open board. Hiding, showing, moving or deleting a
topic rewrites it from the six newest topics (`lpFix`). The closed boards' summaries never carry it (anyone may read a
summary), so their rows show the last post only to their members, from one small query kept for two minutes.

**Colloquium Conditorum**, the developer's AMA, is one more board (`cb/colloquium`), with its own page under News and
people and a row in the General category of the Community Board: each question is a topic and the discussion under it
replies, written by the same ops, with sessions, votes and official responses on top. See
[colloquium.md](colloquium.md).

The Region page's **Board** tab shows the same board: the region's topics first, then its **Quick messages** (the
short-message board, `boards/{reg}`, up to 400 characters, unchanged), so each region has one place to talk.

## Topic pages (2026-12-14, part 2 of the redesign)

A topic reads like a classic forum thread (`game/parts/js/2026-12-14-board-topics.js`, with the hooks in
`0580-400-nation-gift.js`). The replies still come from one listener (`board.replies`); the pages are cut from them in
the browser, so a page turn reads nothing.

- **Pages of 20 replies** (`CB_SHOW`), numbered: the topic is #1, its replies #2 on. Each number links to its post,
  `#community/<board>/<topic>/<n>`, which opens the topic on that post's page. A topic opens on its first unread reply's
  page, on the last page if the player read it before, on the first if they never opened it. A board's row links to a
  long topic's pages. *Read as one page* (Topic tools) shows them all; *Print* prints them.
- **The author column**: a title earned by board posts (`cbUser n`): Plebeian, Citizen (10), Orator (50), Tribune
  (150), Senator (400), Consul (1,000), Pater Patriae (2,500), with a mark for each step; a Chancery Club member may
  write their own (Customise › Community Board, `cbSig ct`, 24 characters, `cb_club` for anyone else); *Since* the
  month they first posted (`cbUser f`, from profiles made since 14 Dec); **TS** on the topic starter's replies. The
  name opens a card: visit the nation, send a letter, ignore their posts.
- **Topic tools**: follow, bookmark, copy the link, read as one page, print, report.
- **Bookmarks and the ignore list**: `cbMe/{uid}` `{bm: {tid: [board, title, time]}, ig: {uid: name}}`, written by the
  player's browser and read by no one else (firestore.rules: at most 100 bookmarks and 200 nations), read once when the
  board first needs it. Bookmarks is a quick link on the index; an ignored nation's posts fold to one line with *Show
  it*. Closing the account deletes it (`cbForget`).
- **Edits** say who, how often and why: `en` (count), `er` (the latest reason, 80 characters, or none), `eb` (when an
  admin edits the team's post).
- **A moderator's note** under a post: staff, `cbMod act note` (`mo {x, t}`, 200 characters; empty removes it).
- **Quotes**: Quote adds a post to the reply's quotes, up to five (`qs [{i, x?}]`, `q` the first for older pages), with
  the words selected in it when there are any; Quote again takes it out.
- **A reply shows at once**, greyed, while it is sent; the server's copy replaces it, or the words go back in the box.
  The greyed copy waits in `.cbt-pends` just below the replies, so `.cb-reps` only ever holds what the server has
  (tests that wait for a reply there still wait for the server).
- **The summary**: the topic starter may keep the first post as the topic's summary (`sm`, set in the edit form); it
  says when it was last updated, and later pages point to it.
- **New here**: a nation's first post on the board marks its topic (`nh`) and lists it in `cbNew/{tid}` until someone
  else answers; after 12 hours without an answer the Ambassadors & Mentors board shows it (one query, at most every two
  minutes, for ambassadors, mentors and staff only).
- **Templates**: Trade, Diplomacy and Help topics start from an outline (a trade one with a game offer) when the post is
  empty or still another kind's outline.
- **The editor**: strike (`~~`), headings (`# ` and `## `), spoilers (`||`), links with words of their own
  (`[words](link)`, links to the game only, as before) and emoji, beside bold, italic and the lists.


- **Topics and replies** with a kind (General, Trade, …), @mentions (the bell), edits and deletes of their own posts,
  reports of others'. Staff pin, lock, hide, move and delete inside the board; admins post on several boards at once
  from the admin portal.
- **Follow a topic.** The author follows their topic from the start, and so does everyone who replies, unless they
  muted it. Each new reply puts a notice in the bell ("Readerland replied on “Trade fair”", or "3 new replies on …"),
  under its own switch in Settings › Notifications. **Follow** / **✓ Following** sits under the topic; pressing it
  while following mutes the topic, so replying again does not follow it again.
- **What is new.** The menu counts the followed topics with unread replies. Above the boards, *Topics you follow*
  lists them, the newest news first, with *Mark all as read*. On a board, a topic shows **2 new** (replies since the
  player last read it) or **New** (never opened). Opening a topic scrolls to a *New since you last read* line.
  Followed topics are counted by the server, so this works across devices; other topics are remembered in the
  browser (`edictum.cbSeen.<uid>`).
- **Reactions** on topics and replies: the region page board's four (👍 ❤️ 🎉 🤔), one per nation on each post.
  The same reaction again takes it back. Hovering a reaction names who gave it.
- **Quote** a post into a reply. The reply shows the quoted post's words as they read now, and a link to jump to it.
  A post that was hidden or deleted shows as "no longer shown".
- **Formatting**: `**bold**`, `*italic*` (or `_italic_`), and lists of `- ` or `1. ` lines, with buttons and
  Ctrl+B / Ctrl+I. *Preview* shows the post as it will read. A link to edictumgame.com becomes a link. A nation's
  page (`#visit/<id>`) or a topic (`#community/<region>/<topic>`, from the topic's *Copy link*) shows as a card. The
  text is escaped before formatting, so only those few tags are ever made.
- **Author column**: flag, name, rank colour, alliance initials, a Club mark, online state, the Founder and staff
  badges, the region, and the total number of posts. Under each post, the author's **signature**, written in
  Customise › Community Board (up to 100 characters). Staff can remove a signature with *Remove signature*.
- **Finding topics** (2026-11-22): buttons for a kind, and for *Unanswered*, *Started by me* and *Following*, apply
  to Latest and every board, and are kept on the device (`edictum.cbFlt`). A row shows the post's first line and
  who replied last (`lr`). *Latest on every board* reads each board with topics once every 90 seconds (15 topics
  each); the boards open on the page stay live.
- **Reading a long topic**: it opens on its latest 20 replies, or from the first unread one, with *Show N earlier
  replies*. Every post has *Reply* (which names its author in the box, a mention). A *Reply* bar stays at the foot of
  the screen while the replies scroll by and comes to rest above the reply box. At the bottom: back to the boards
  (where the list was left) and the previous and next topic of the list the topic was opened from.
- **Drafts**: a topic or reply being written is kept on the device for 14 days (`edictum.cbDraft.<uid>`, a reply per
  topic). A topic left unfinished is offered on the front page: *Continue writing* or *Discard*.
- **When the next post may go**: the form says so ("You can post again in 25 seconds."), from the device's own posts
  and the wait the server last gave. *Post* stays pressable; the server's pacing decides.

## Part three (2026-12-15): polls, views, suggestions, answers, labels, players

Server: `functions/board.js` (`cbSeen`, `cbVote`, `cbSupport`, `cbAnswer`, `cbDeal`, `cbMod {act: 'status'}`) and
`functions/civic.js` (an Assembly debate's result). Page: `game/parts/js/2026-12-15-board-features.js` and its CSS.

- **The Help board** (`help`, in General, after General discussion): questions about the game, open to everyone.
  Every topic on it is a help topic (`tg: 'help'`, whatever kind is picked, unless the team signs it; a player's edit
  keeps it one), so it waits on the Mentor Desk (`mq`, `functions/mentors.js` MT_BOARD_SHARED) and takes an accepted
  answer. Staff move topics to and from it like the other open boards.
- **Polls**: *+ Add a poll* under a new topic's words: a question (the title if left empty), 2 to 8 different answers
  (one a line) and 1, 3, 7 or 14 days. The poll is `pl {q, o, e}` on the topic. The counts are `cbPoll/{tid}
  {n: [per answer], v: voters}`, which anyone signed in reads, and only while the topic is open. Each vote is
  `cbPv/{tid}~{uid} {a, tid, i, t}`, which only its nation reads. A vote may change until the poll closes or the topic
  is locked. A reader sees the counts after voting; the author and staff see them at once. Not in the Colloquium.
- **Views**: a nation's first look at a topic each UTC day (`cbSeen`, sent 1.5 s after the topic opens, never for
  the author's own). `cbVw/{uid} {d, l}` keeps the day's list (at most 300). The exact count is `cbVc/{tid} {n}`.
  The topic's own `vw` follows it in steps (every view to 20, then every 5th to 200, every 50th to 2,000, every 500th
  after), so a topic read by many does not redraw every board page that lists it. Views show by the title and on
  the row's reply count (hover). 300 views make a topic Hot, as 25 replies do.
- **Suggestions**: every topic on the Suggestions board has `up`, the nations that support it (`cbSupport {on}`,
  `cbSu/{tid}~{uid}`, never the author's own). Staff give it a status with `cbMod {act: 'status', v}`: Planned,
  Building, Live, Declined or none (`ss`). The row shows the status and ▲ support.
- **Accepted answer**: under a help topic's replies, *Accept as the answer* for the author, an ambassador or staff
  (`cbAnswer {reply}`). It marks the topic solved as the Mentor Desk does (`sv {by, nm, t, r}`) and takes it off the
  desk. The reply is marked, and the first post links to it.
- **Labels the game keeps**: *Deal done* on a trade topic (`dl`, its author or staff, `cbDeal {on}`); *Passed* or
  *Failed* on an Assembly debate topic when its count closes (`ps`, written in the transaction that closes it);
  a suggestion's status; *Solved* (the Mentor Desk's).
- **YouTube and Spotify**: a link alone on a line (youtube.com, youtu.be, shorts, with `t=` for a start time;
  open.spotify.com track, album, playlist, episode, show or artist) shows a player. Until the reader presses play it
  is a plain button, so nothing is loaded from YouTube or Spotify. Then the frame loads from `youtube-nocookie.com`
  or `open.spotify.com/embed`, sandboxed without top navigation. `build.py`'s `frame-src` allows only those two, and
  the privacy notice says so (`#players`). The editor's *▶ Media* button puts a line ready to paste a link over. A
  playing video survives redraws: the page patcher keeps an unchanged frame as it is.
- **Deleting**: a topic takes its poll, votes, support and view count with it; an account (`cbForget`) its votes,
  support and day's views.
- Tests: `test/board-features.test.mjs` (polls, view steps, the players, the CSP), `test/civic.test.mjs` *Community
  Board part three* and the Assembly test (`ps`), `test/rules.test.mjs` (polls, votes, support), and
  `test/board-features-e2e.mjs` (`npm run test:board-features`) in the browser.

## How it works

| Data | What it holds | Who reads it |
| --- | --- | --- |
| `cb/{reg}` | topic and reply counts, last activity, posts today, `lp` the last post (open boards only) | everyone |
| `cb/{reg}/posts/{tid}` | a topic; `rv {uid: kind}` reactions; `lr` who replied last | everyone (the Chancery and the closed boards: their members) |
| `cb/{reg}/posts/{tid}/posts/{rid}` | a reply; `q` the post it quotes, `rv` | as above |
| `cbSubs/{tid}` | `{reg, f: {uid: 1 following, 0 muted}}` | server only |
| `cbWatch/{uid}/t/{tid}` | the player's copy: `{reg, ti, f, n, t, nt, nm, s}` | the player, who may only set `n` to 0 and `s` |
| `cbUser/{uid}` | board profile: `{n, t, nm, rg, rk?, al?, cl?, fd?, sg?}` | everyone |
| `cbRx/{uid}` | where the player reacted, so reactions leave with the account | server only |

- **Reply** (`cbReply`): one transaction writes the reply and the counts. It adds the replier to `cbSubs` unless they
  muted the topic, and adds one to `n` on every other follower's copy, up to 200 followers per topic. A topic from
  before following began picks up its author at its first reply.
- **Follow** (`cbFollow {reg, topic, on}`): following or muting, for any nation that can read the board.
- **React** (`cbReact {reg, topic, reply?, e}`): paced like the region page's reactions (20 at once, then one every
  4 s).
- **Signature** (`cbSig {sg}`) for a Registered Nation. Staff remove one with `cbMod {act: 'nosig'}`.
- **Profile**: refreshed with every post. The rank is the index the author's own game sends (`rk`). The alliance is
  read from `allyOf/` and `alliances/`, the Club and Founder marks from `shop/`. The first post after this shipped
  counts the posts already on the boards. Deleting posts lowers the count. Posts signed by the Edictum team count for
  nobody.
- **Moderation**: hiding a topic blanks its title in the followers' copies until it is shown again. Moving a topic
  moves the copies; deleting one deletes them.
- **Account closed or nation removed** (`cbForget`): its reactions, follows, copies, `cbRx` and profile go.

## Tests

- `test/civic.test.mjs`: following, notices and muting; reactions and quotes; the profile, counts and signature.
- `test/rules.test.mjs`: `cbWatch` read and mark-read only; `cbUser` public and server-written; `cbSubs`/`cbRx`
  closed.
- `test/board-e2e.mjs` (`npm run test:board`): the whole flow in the browser, from preview and formatting through
  notices, the New line, reactions, quotes and muting, to the signature and staff removing it. Screenshot:
  `test/out/board-following.png`.
- `test/board-redesign-e2e.mjs` (`npm run test:board-redesign`): the index and its categories, the own region first
  in its colour, Suggestions from the form, the last post on the index, the device cache, a board of 35 topics in pages
  of 30, sub-boards, sort and period, quick links, the prefetch, the closed boards (rules and server), and a phone.
  Screenshots: `test/out/board-redesign-index.png`, `board-redesign-board.png`, `board-redesign-phone.png`.
- `test/board-topics-e2e.mjs` (`npm run test:board-topics`): the topic pages above, in the browser.
- `test/civic.test.mjs`, *Community Board redesign*: the new boards, who may post on each, and `lp` through hide,
  unhide, move and delete. `test/rules.test.mjs`: the closed boards read only by their members and staff.
- `test/board-round3-e2e.mjs` (`npm run test:board-round3`): the index and Show them, a board's rows, a 34-reply thread
  (Show earlier, Reply, the bar, the way on), drafts across a reload, the pacing line, the Region page's Board tab, and
  a phone. Screenshots: `test/out/board3-topic.png`, `board3-region.png`, `board3-phone.png`.
