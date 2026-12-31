# The Almanac (14 December 2026)

The owner asked for one new feature that ties other features together. From a list of seven ideas they picked the
Region Almanac, to sit under News and people. They approved the mock-up (`mockups/almanac-mockup.html` in the owner's
folder) with "Build it as shown".

The Almanac is one page listing everything in the game that has a date on it. Each row opens the page it comes from,
and a bell on the row reminds the player before it happens. Until now the game had no calendar and no reminders of
events: the bell, push and letters by post covered letters, mentions, sieges and fading only.

Code:
- `game/parts/js/2026-12-14-almanac.js` and `game/parts/css/2026-12-14-almanac.css` hold the page, the sources, the
  bells, the strip on other pages and the Nation page card.
- `functions/almanac-core.js` holds the parts that touch no database: cleaning the list, the words of a notification,
  the letter's list and the iCalendar text.
- `functions/almanac.js` holds the accounts step, the five-minute tick, the calendar feed, and forgetting a closed
  account.

Tests: `test/almanac.test.mjs` (in `test:fx`).

## The page

- **Where:** News and people, right after the Dispatch. On a phone it is in More.
- **The menu's badge:** the urgent dates the player hasn't seen on the page yet: a crisis's deadline, an Assembly vote
  you haven't voted in, an enemy landing, a final assault on your capital. Opening the Almanac clears it; a new urgent
  date brings it back. Builds, studies and other reminders don't count. A scope turned off on the page doesn't count
  either. The keys of the urgent dates seen are kept on the device (`sk` in `statehood.alm.<uid>`, the last 80).
  Until 4 January 2027, a "New" chip shows until the player first opens the page.
  - Changed on 14 December 2026: the badge first counted every reminder still to come that day. With reminders for
    builds on by default, every build in the queue added one, and opening the page never cleared it.
- **Next up:** four cards. The first are the urgent ones and the ones with a bell, then the soonest. Urgent cards are
  red: a crisis's deadline, an Assembly vote you haven't voted in, an enemy landing, a final assault on your capital.
- **Scopes:** five buttons with counts, each turning its colour on or off:
  - Your nation (green)
  - your region (blue)
  - your alliances (purple)
  - the world (gold)
  - seasons and the shop (red)
- **Agenda or Month:**
  - The agenda groups by day: Today (with the time now), Tomorrow, each weekday, then Later.
  - The month shows thin bars at the top of a day for things that run for days, and up to four titles. Pick a day to
    list it below. You can go two months ahead. On a phone the days show dots.
- **Times:** shown in the player's own time. Hovering over a time shows it in UTC.
- **"Only what I'm reminded of"** hides the rows without a bell.
- **Under way:** progress bars for things that run for days: the Assembly vote, the Games, the famine relief, the
  Certamen, a festival, the Colloquium, the Twenty-Five Lights, packs in the shop.
- **Every day:** the next Dispatch edition, the exchange rates (00:17 UTC), the desk tasks, the edict pace, the next
  Christmas letter.

## What it lists

Each source is a function in `ALM_SOURCES` and runs inside its own try/catch, so one that fails leaves the others
alone.

- **Your nation:**
  - crises and their 12-hour deadlines
  - the next edict (not while the desk is full or you are away)
  - builds and the building queue
  - studies, and the Research Lab's works and new wing
  - embassy stages
  - the Materials Laboratory's running costs: three days before they run out, when they do, when it turns itself off, and
    its restart ([materials-centre.md](materials-centre.md))
  - Intelligence training
  - the next parade
  - when taxes may go up or down again
  - the legendary desk task
  - truces, and peace that takes effect
  - your protection after a fall
  - sieges both ways, with the final assault
  - landing parties both ways
  - trade deals ending
  - market orders lapsing (the next 8 days)
  - land auctions you run or bid on
  - treaties in their 3 days' notice
  - space missions
- **Your region:**
  - the Assembly vote closing (with whether you voted) and the next three openings
  - an emergency session
  - sanctions, commendations and condemnations lapsing
  - this week's Games results and next week's opening
  - the riddle and weekly goals
  - the famine relief drive (on, and the next one)
  - the wonder vote
  - the Note of the Month
- **Your alliances:**
  - a cultural alliance's festival, from 40 days ahead
  - the vote on its type
  - a merger vote
  - your loan falling due
  - a joint study ending
  - rival clashes ending
- **The world:**
  - the Certamen: entries closing, results, next week's category
  - the Council chair election, opening or closing (once the Council is seated)
  - the Colloquium, opening or closing
  - the World Ranking count
- **Seasons and the shop:**
  - the Twenty-Five Lights letters and the Christmas page closing
  - the New Year gift
  - packs coming to or leaving the shop (only ones you don't own)
  - the Founder's Package leaving
  - a sale ending
  - the Chancery Club's monthly pieces

## Reminders

- **A bell on any row** (also on the strip and the page's cards). Pressing it again silences it.
- **"Always remind me of"** sets bells for whole kinds:
  - crises; builds, studies and embassies; Assembly votes; alliance votes, loans and festivals; a
    building short of its running costs are on by default
  - Games results, Certamen entries and shop items leaving are off by default

  A row of a kind that is on can still be silenced on its own.
- **How early:** 15 minutes, 1 hour, 3 hours or the day before (one lead for every reminder).
- **How:**
  - **In the game's bell, while the game is open.** A 30-second check (`almCheck`) moves reminders whose time has
    come into the bell (kind `alm`, which counts as needing you) and shows a toast. Settings › Notifications has a
    switch for "Almanac reminders".
  - **Push, when the game is closed.** homeLive's five-minute tick (`almanacTick`) sends it to every device that
    turned on notifications. It sends nothing while the player has been online in the last 3 minutes, because the
    game's own bell shows it then. One that is more than 10 minutes late is dropped, never sent late. Each reminder
    goes once, even if the player changes how early afterwards.
  - **By post, with the letters.** The mail job (`jobs/mail/run.mjs`, section 6) writes a short letter with the next
    day's reminders to a player who chose it and confirmed an address. Each reminder goes in one letter only (the
    mail account's `amk`). The job runs about three times a day, so post is for the day ahead rather than the minute.
- **Where the choices live:** on the device (localStorage `statehood.alm.<uid>`). The server keeps what it needs to
  send: the list of reminders, the lead, the channels, the time zone and the nation's name. Another device picks up
  its bells and the calendar link when the game starts (`step:'alm', get:true`).

## The calendar link (.ics)

- **Making it:** "Make my calendar link" asks for a secret key (`step:'cal', on:true`). The link is
  `https://edictumgame.com/cal/<key>.ics`. Google, Apple and Outlook calendars can subscribe to it.
- **New link or Turn off:** both shut out the old link.
- **Serving it:** Hosting sends `/cal/**` to the `paddle` function (`functions/shop.js`), the project's one public HTTP
  function, because a new public function cannot be deployed from CI. It answers `text/calendar`, private for 5
  minutes, `noindex`, and 404 to any key that isn't the player's current one.
- **What it holds:** the next 45 days' events (at most 80) as the game last wrote them. The game writes them at most
  every 30 minutes while it is open, so a closed game's feed shows what was known then.
- **Privacy:** anyone with the link sees your nation's dates, and the page says so.

## Storage (server only)

- `almRem/<uid>`:
  - `r`: the reminders `[{k, a, f, t, l, p, s}]`: the key, the event's time, the fire time, title, line, page and
    whether sent
  - `ld`, `ch {p, m}`, `tz`, `nm`
  - `nx`: the next fire time, the field the tick queries
  - `cal`, plus `ev` and `evt` for the feed
  - `own`, `ot`: the player's own dates and when that list last changed (round two)
  - `t`
- `almCal/<key> {u, t}`: whose feed a link opens.

`firestore.rules` closes both to the client. Closing an account deletes both (`forgetAlmanac`).

## The accounts op

`accounts({op:'letters', step:'alm' | 'cal', …})` runs in `functions/letters.js`. The game calls it through
`ltApi().push`, and `src/shim.js` allows both steps.

- `step:'alm', get:true` returns `{r, ld, ch, cal, own, ot}`.
- `step:'alm', r, ld, ch, tz, nm, ev?, own?, ot?` returns `{ok, n}`. The game sends it 4 seconds after a change, only when
  something changed.
- `step:'cal', on` returns `{key}`.

## Round two (15 December 2026)

The owner picked ideas 1, 2, 3, 4, 5, 6, 8, 10 and 17 from a list of 25. They come in three PRs:

- **Part 1** adds own dates, the team's dates and sharing (`game/parts/js/2026-12-15-almanac-plus.js`, its CSS,
  `game/lazy/almadmin.js`).
- **Part 2** adds alliance and region events with "I'll be there" (`game/parts/js/2026-12-15-almanac-rsvp.js`, its CSS,
  `functions/almanac-events.js`).
- **Part 3** adds the Founding Day, holidays by edict, the nation's own month names and the Past view
  (`game/parts/js/2026-12-15-almanac-year.js`, its CSS, `fdGreet` in `functions/almanac-events.js`).

### Your own dates

- **+ Add a date** in the tool bar opens a form above the list. It asks for the words (up to 80 characters), a day, a
  time, a repeat (once, every day, week, month or year) and an optional note (up to 120 characters).
- Each date is a row in "Your nation" with the kind `own` ("Your own dates" under Always remind me, on by default), so
  it has a bell like any other row.
- **Edit** under the row opens the same form, which can also remove the date.
- Times are in the player's own clock. A monthly date on the 31st falls on the last day of shorter months.
- The page shows up to 7 days of a daily date, 9 weeks of a weekly one, 3 months of a monthly one and 2 years of a
  yearly one, within about two months ahead.
- A player can keep at most 40 dates.
- Storage:
  - On the device, in `statehood.almo.<uid>` as `{own, t}`.
  - On the server, the step `alm` carries `own` and `ot` once this device has made or fetched a list.
  - On start-up, the server's copy replaces the device's when its `ot` is newer.
- Server check (`almOwn` in `functions/almanac-core.js`):
  - ids are 4–12 characters of a–z and 0–9;
  - a date is at most two years ahead;
  - a single date may be at most 30 days past, a repeating one at most 5 years.

### The Edictum team's dates

- **Where to write them:** admins use the portal page **Events › Almanac dates** (`admin-almanac`), a lazy page.
- **Kinds:** a live stream, maintenance, an event on Discord, a game update, or "Edictum team" for anything else.
- **Each date has:**
  - a title (up to 80 characters);
  - a line (up to 160 characters);
  - a start, in the portal's zone;
  - an optional end, at most 14 days later;
  - an optional link: https only, to edictumgame.com, Discord, YouTube or Twitch.
- **Saving:** the whole list goes at once.
  - The call is `adminConsole({op:'almWorld', e:[…]})`, behind the admin check.
  - `almWorldSave` checks every date (at most 20). It writes `almWorld/now {e, t, by}`, which is readable by all and
    written only by the server, and adds `almanac_world` to the audit log.
  - If any date fails the check, nothing is saved and the reason names the date.
- **Reading:** the game reads `almWorld/now` once, 20 seconds after it connects. It reads again when the Almanac is open
  and its copy is ten minutes old. There is no listener.
- **On the page:** each date is a row in "The world" with the kind `team`, on by default.
  - A date with an end also shows under "Under way" while it runs.
  - A link opens in a new tab.

### Sharing a date

- **Who can share:** "Share" appears under a coming row of the region, an alliance, the world or the seasons, and under
  the player's own dates. It opens a row of buttons below.
- **Chat targets:** the region's chat, the World chat, or each alliance's channel.
  - The line carries the words "Almanac: <title>" and a card `cd {k:'alm', t, at, ky?, go?, sc?}`.
  - The server checks the card with `almCardIn`; `rcCardIn` and `alPost` both accept it.
  - The key `ky` is the row's key. A player's own date has no key.
  - Older games show the words alone.
- **Board target:** "A new Board topic" opens the new-topic form with a line like
  `[date: 2026-12-20 18:00 UTC · title]`.
  - A post line that holds only that is drawn as the same card (`cbEmbedOf`).
- **The card shows:**
  - the words;
  - the reader's own day and time, with the time in UTC on hover;
  - a countdown;
  - a link to the page the date belongs to;
  - **Remind me**. If the reader's Almanac has the same row (by key), it rings that row's bell; otherwise it adds the
    date to the reader's own dates. A card already in the reader's Almanac says so instead.

### Alliance and region events (part 2)

- **Who posts:**
  - In an alliance, those who pin its orders: the leader, the Second and the Herald.
  - In a region, the Delegate and the cabinet (Vice-Delegate, Envoy, Herald) as the Assembly has them now.
- **Where:** they use the Almanac's own form. **+ Add a date** shows **Who sees it** to anyone who may post: "Only me"
  (a date of one's own), each alliance whose orders they may pin, or the region.
- **The event:** words, a day, a time (five minutes to 90 days ahead) and an optional note of up to 160 characters. It
  does not repeat. **Also post it in the alliance's channel / the region's chat** is ticked by default; it sends the
  Almanac's card, whose key is the event's row.
- **Edit** under the row changes or removes it. Removing asks twice, because everyone loses it. A changed event keeps
  its answers.
- **Rows:**
  - Every member, or every nation of the region, sees the event under the alliance or the region.
  - **I'll be there** answers; "✓ You'll be there" undoes it. The row counts who is going, with up to 12 names on
    hover. Answering rings the row's bell.
  - Kinds: `alev` (alliance events, on by default) and `rgev` (region events, off until answered).
- **Storage:**
  - `alliances/{aid}/priv/events {e, t}`, which only members read (the existing `priv` rule).
  - `almRegion/{reg} {e, t}`, which anyone reads.
  - Only the server writes either.
  - Each event is `{i, t, l?, at, by, nm, ed?, p: {uid: t}}`, with at most 10 events per list and 1,000 answers per
    event. Events over a day past are dropped at the next write.
- **Ops (civic):**
  - `alEvent {aid, i?, t, l?, at, del?}` (duty `pin`) and `alEventGo {aid, i, on}` (any member) (`functions/alliances.js`).
  - `rgEvent {i?, t, l?, at, del?}` and `rgEventGo {i, on}` (`functions/almanac-events.js`), with the officers from
    `regionOfficers` in `functions/civic.js`.
  - The lists' rules are `almEvPut`, `almEvGo` and `almEvKeep` in `functions/almanac-core.js`.
  - Each op returns the whole list, which the game keeps at once.
- **Reading:** the game reads both 25 seconds after it connects, and again when the Almanac is open and its copy is
  five minutes old. There is no listener.

### Founding Day, holidays, months and the Past (part 3)

- **Founding Day** (idea 5):
  - It comes every year on the day the nation was founded (UTC), from its first birthday on. A nation founded on
    29 February keeps it on the 28th in an ordinary year. It is yearly only (the owner's choice), so the first ones come
    in October 2027.
  - On the day, every city the nation founded and still holds has its mood up 5 for the whole UTC day. The game works
    this out from `n.founded` and the date, so every page reckons it alike and nothing is stored.
  - The Almanac shows it under the nation (kind `hol`). The nations on its borders, and its nearest three over sea, see
    "Velavel turns 1" under the region within 30 days of it.
  - **Greetings:** on the day (half a day of grace either side, for the time zones) a nation of the same region may send
    greetings once a year: civic op `fdGreet {to}`. They are kept in `almGreet/{uid} {y, g: [{u, nm, t}], t}`, at most
    200 a year, which only the nation greeted reads and only the server writes (`fdNear`, `fdGreetPut` in
    `functions/almanac-core.js`).
  - The nation greeted reads that document once, 30 seconds after it connects, from half a day before its Founding Day
    to three days after, and again while the Almanac is open. Each greeting comes to the bell ("X sends greetings on your
    Founding Day.") for four days, and its own row counts them, with the names on hover.
- **Holidays by edict** (idea 6):
  - Six edicts each offer a holiday on a fixed day: Paperwork Day (2 March), Kite Day (15 April), Midsummer Day
    (21 June), Bridge Day (12 August), Harvest Day (23 September) and Lantern Night (21 December). Each has two ways to
    say yes and one to say no, and comes no more once its holiday is law.
  - A holiday is a law (`holPaper` … `holLantern` in `n.policies`), listed under Laws and repealed like any other.
  - On its day every city's mood is up 3. With the Founding Day the boost is at most 8 in a day.
  - The Almanac lists the nation's holidays, its national holiday from Customise (a date only, no effect), and under the
    region the holidays its other nations keep.
- **The nation's own months** (idea 8):
  - The calendar-reform edict (`aly-cal`) brings the Roman names (Ianuarius …), the farmers' months (Frostmonth …) or
    names of the nation's own, or keeps the usual ones. A second edict (`aly-cal-back`) takes a reformed nation back.
  - Each calendar is a law (`calFasti`, `calFarm`, `calOwn`), one at a time (`POLICY_CONFLICTS`).
  - The Almanac's Holidays card lists the months; with `calOwn` it holds twelve boxes of up to 16 characters, kept in
    `cz.sy.mn` with the national symbols. An empty box keeps the Roman name.
  - The Almanac writes the month's name beside each day of the agenda and beside the month's header.
- **The Past view** (idea 10):
  - A third view beside Agenda and Month: the last 30 days, day by day, with three figures on top (edicts decided,
    built, Assembly votes won).
  - It lists edicts and crises decided, buildings and works finished, the Assembly's outcomes with the player's own vote
    won or lost, the log's events and the holidays that fell in those days.
  - Most of it is read from the record as it is (`n.answered`, buildings' finish times, `n.wd`, `n.asm.h`, `n.log`).
    The number of edicts and crises decided each day is kept from now on in `n.ald` `[[day, edicts, crises]]` (the last
    31 days, in the private half, `src/shim.js` `NX_KEYS`); days before it began show what `n.answered` still holds.
- **Edicts:** eight, in `ALY_ISSUES`, pushed after every older edict so no number moves (`test/edict-order.txt`), and
  drawn at random when they fit. Their texts go to the content file (`scripts/split-content.mjs`).
- **Tests:** `test/almanac-year.test.mjs` (in `test:fx`); the greeting on the emulator in `test/civic.test.mjs`
  ("Founding Day greetings in the Almanac"); the rule in `test/rules.test.mjs`.
