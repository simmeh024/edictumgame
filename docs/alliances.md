# Alliances and the Diplomacy page

Alliances used to live inside the founder's nation record (`alli` in the founder's record, `allyOf` in each member's).
The founder leaving dissolved the alliance, and nothing else could be shared. They are now a server record of their own.

## Data (written only by `functions/alliances.js`, civic ops `al*`)

| Path | What it holds |
| --- | --- |
| `alliances/{aid}` | `reg, name, mo` (motto), `em` (banner: a flag object), `col` (map colour), `ty` (type), `acc` (who may join), `t`, `fd` (founder), `ld` (leader), `tyAt`, `mem {uid: {t, r?, g}}` (`r` an office, `s p g w x`, or `'o'` an officer from before, `g` = the nation's generation when it joined), `npc {id: t}`, `iv {uid: t}`, `rq {uid: {t, x}}`, `xp`, `tt` (last tally), `tr` (treasury), `dn {uid: {res…, lt, xd, xq}}`, `pj {project: level}`, `log` (last 40 events), `cl {uid: until}` (members in a clash), `tv` (a vote on a new type `{ty, t, end, by, y, n}`), `sd` (a research accord's study `{k, t, end, by}`), `ct` (a trade bloc's common tariff), `ac` (its second colour; without it the game takes one from the banner) and `ar` (its coat of arms `{s, d, t: [field, second], c, ct}`: shield, division, two tinctures, a charge or none and its tincture; without it the game draws arms from the banner). Read by everyone. |
| `alliances/{aid}/chat/{id}` | The members' channel `{a, nm, x, t}`. Only members read it (rules check `mem`). Not called `posts`: every `posts` collection is readable by anyone, so players can find their own posts when deleting their account. |
| `allyOf/{id}` | `{v: 2, reg, t, s {ty: aid}, w {ty: [aid]}, a, npc?}`: the alliances a nation (or computer nation) belongs to, one of each type (`s`), those waiting for a seat it already holds (`w`, a clash), and the one whose code it wears in chat and on the board (`a`). The battle referee reads the defence pact's seat (`s.def`, else the first waiting) to decide whose armies help an attack, and every seat for a pact between alliances. An entry from before (no `v`) names one alliance in `a`, whose type is read from the alliance; the daily tally rewrites it in the new shape. |
| `alPace/{uid}` | Channel pacing (one message every 8 s, 40 an hour). Server only. |

New fields in the nation record: `alm` (the alliance whose code it wears, for the statistics), `alw` (the alliance
whose code it wears in chat, chosen by the player), `alg` (`{to, t}`: the ally in its defence pact it stands guard
for), `alp` (treasury pledges, which the server credits), `cta` (calls to arms answered) and, in the private half
(`NX_KEYS`), `gwl` (why goodwill moved).

## Ops

`alFound, alEdit, alInvite, alUninvite, alRequest, alCancel, alAnswer, alLeave, alRemove, alRole, alDonate, alBuild,
alPost, alPostDel, alTally, alMigrate, alVote, alWear, alStudy`, the roles' `alGrant, alAsk, alAskNo, alPin, alPlan,
alPlanJoin, alMotw, alRevels, alBack, alMerge, alMergeAnswer, alMergeVote` (and the relations: `alPact, alPactAnswer, alPactEnd, alRival`). Founding needs a nation of 7.5 million (the saved `pop`, `AL_FOUND_POP`; the game's `FEATURE_AT.alli`). All of it
works for guests too (since 26 December 2026; before, only joining, asking, leaving and giving did).

- **Roles.** The leader edits the charter and gives each member an office of its type, each with its duties and seats
  (Alliance roles, below; until 4 December 2026, up to 5 officers). If the leader leaves, or the daily tally finds them
  away for 7 days, the Second, else the longest-serving office holder (or else member) who still plays takes over.
- **Treasury.** A member pledges resources in their own record (`alp`), which takes them from their stock in the same
  save. `alDonate` credits the pledges the saved record holds that are newer than the last one credited, so nothing is
  counted twice and nothing is given that was not taken.
- **Renown.** `alTally` runs at most once every 20 hours, asked by any member's game. It reads the members' records and
  pays renown for each member who played, each trade deal between members, each gift between members, each battle
  fought in an ally's war and each call to arms answered. It also removes members whose nations are gone and computer
  members whose values drifted from the leader's. Joining and giving also earn renown.
- **Places.** An alliance starts with 15 member places (players and computer nations alike), two more for each level of
  renown and two more for each level of the Alliance Hall: at most 39.
- **Projects.** Alliance Hall (places), Shared Granary (growth), Common Market (deal flow and a slot), Joint Fleet (attacks
  across the sea), Arsenal of the Alliance (army), Embassy Row (gift goodwill), and three later ones: Beacon Towers
  (levels 2/4/6: members' land 4% harder to take a level, defending allies count a fifth more a level), Alliance Academy
  (levels 3/5/8: prosperity +1.5% a level) and Hall of Chronicles (levels 2/4/7: the daily tally earns 10% more renown a
  level, `parts.chron` in the tally's log). The game applies the members' effects in `alFx`; the server only the tally's.
- **Rules shared with the game.** `functions/alliance-rules.js` holds levels, places, projects and renown values; the game
  keeps a copy in `AL_RULES`. `test/alliances.test.mjs` fails if they differ.

## Alliance types (21 November 2026)

Asked by the owner: four alliances at once, one of each type, a clear mark for each, a member holding two of one type
after a leader changes it asked to leave one, and each type to feel and look different. All 22 ideas were built.

- **Seats.** A nation belongs to at most one alliance of each type (`def`, `trade`, `culture`, `research`), and to as
  many as its people allow (`AL_SEAT_POP`: any size, any size, 7.5 and 10 million, the saved `pop`). `alFound`, `alRequest`,
  `alAnswer` and `alInvite` refuse a second of a type (`al_member`, `al_taken`) and one more than the people allow
  (`al_seats`; `alAnswer` returns `why: 'seats'`).
- **Only defence pacts fight together.** (Where Citadel Ares keeps the wars this is another rule: [ca-pacts.md](ca-pacts.md).) The referee counts the defence pact's members as allies in a battle, and the
  game's `allianceOf`, `alliesOf` and `sameAlliance` (every war sum) are the defence pact. A pact between two alliances
  of any type still bars war between their members (the referee checks every alliance of each side).
- **Bonuses by type.** Each alliance gives its own type's bonus, and only the projects of its type work (`AL_TY_PJ`: Hall
  and Chronicles for every type; Arsenal, Beacons and Fleet for a defence pact; Market, Granary and the new Bloc
  Exchange for a trade bloc; Embassy Row and the new Grand Theatre for a cultural union; Academy, the new Joint
  Observatory and Cipher Office for a research accord). `alBuild` refuses another type's (`al_pj_type`); one built
  before the type changed stays and works again if the type returns. `alFx` sums every alliance a nation holds.
- **Changing the type.** `alEdit {ty}` changes it at once in an alliance of one player, else opens a vote (`tv`, two
  days, `alVote {yes}`): it passes once more than half the members say yes, is lost once half say no, and otherwise is
  decided when it closes (by `alVote` from any member's game, or the tally). The type changes at most once a week.
- **Clashes.** When an alliance takes a type a member already holds elsewhere, the seat stays with the first and the
  member waits in the second (`cl`, `w`) for a week: it leaves one of the two (Diplomacy's strip, the bell and the
  Alliance tab say so), and the tally takes it out of the one that changed when the week is up. A computer member
  leaves at once.
- **Each type its own way.** A defence pact: calls to arms, a war room with every member's army and readiness, and
  standing guard for an ally (`alg`, +8% defence for each guard, up to three, in `BATTLE_MODS`). A trade bloc: no
  tariffs and more flow between members, fellow members first on the Trade page, a common tariff on outsiders (`ct`,
  `alEdit {ct}`: members count as having Import Tariffs for outside goods, +2% prosperity) and a market ledger. A
  cultural union: a festival every month's first week, hosted by each player member in turn (host +4% prosperity and
  +3% growth, others +1% prosperity; the Grand Theatre half as much again a level). A research accord: joint studies
  from the treasury (`alStudy`, one at a time, 7 days plus 2 a level of the Observatory, 20 renown) and spy reports
  shared into its channel from the Bureau.
- **Renown by type** (`AL_XP_TY`): battles and calls count twice in a defence pact, deals in a trade bloc, gifts in a
  cultural union, members who play in a research accord.
- **Marks and looks.** Each type has a mark and colour (`AL_TY_UI`: a red shield, gold scales, a purple laurel, a teal
  flask) and its titles (Marshal and Commander, Steward and Factor, Patron and Curator, Chancellor and Fellow). The
  Alliance tab has four type tabs; each alliance's pages carry its type's look (steel band, ledger rules, ornate frame,
  blueprint grid). The nation card shows four slots. Chat and the board show the code of the alliance the player
  wears (`alWear`, `n.alw`), with its type's mark (`al.y` on world chat lines and board profiles). The chat drawer
  has a tab for each of the player's alliances' channels, in type order, each led by its type's mark when there are
  two or more: the one being read is `ally` (`AL.chat`), each other `ally-<type>`, and choosing one reads it instead
  (`AL.cty`, kept in this browser as `edictum.rgc.aty`). The others' newest lines are heard too (`AL.bg`), so each
  tab, each type on the Alliance tab and the Chat button count what is new, and each channel keeps its own draft. Map layers draw
  each type its own way (defence outlines, trade routes, a culture wash, a research network). The Region page ranks
  alliances by type, and the admin Alliances page filters by type.
- **From before.** Existing alliances keep their type and members; the computer alliances are defence pacts.

## Alliance looks (22 November 2026)

Asked by the owner: take alliances to the next level visually. Fourteen ideas were built, all drawn in the page from what
the records already hold; the server only keeps the charter's two new fields (`ac`, `ar`, checked in `alEdit` and
`alFound`).

- **Frames.** From level 4 the banner stands in a frame of bronze, from 7 silver and at 10 gold (`alTier`), wherever it is
  drawn; drawn large it carries the level's medallion, and gold a laurel and a slow glint.
- **Arms.** Every alliance has a coat of arms: the leader's from the charter's designer (free shields, divisions, base
  tinctures and free charges only), else drawn from the banner (`alArmsAuto`). The full achievement takes the type's
  supporters (lions, elephants, doves, owls), its compartment, a crest that rises with the frame (a wreath, a helm, a
  coronet, a crown), mantling from silver, and the motto on the scroll. In the head, the charter and the public page.
- **Second colour.** `ac`, or the banner's second colour. The head's livery, the channel's band, the plaza, the seat, the
  court, the web and the map layers use both (a defence pact's outline lined within, a union's wash edged, capitals filled).
- **The seat.** Over the Alliance tab and the public page: the type's building (a fortress, a market hall, a theatre, an
  observatory), larger with each level of the Alliance Hall and finer with the frame, the banner flying from it, and a
  house for every member (a computer member's roof is slate).
- **The plaza.** The Treasury's projects as buildings, a storey and a pennant a level, scaffolding where none is built and
  grey where the type no longer uses them; a building opens its card.
- **The court.** Members (and the public page) as a court: the leader on high in the frame's metal, the officers below, the
  members sized by their people, lit when they played today and grey when they do not count; or the roll alone
  (`edictum.al.mv` in the browser).
- **The chronicle.** History as a timeline by month, a mark for each event and the great ones larger. The Hall of
  Chronicles illuminates it: gold initials, then gold rules, then parchment and its title. Votes, studies and clashes
  have words at last.
- **The week.** Under the renown bar: renown each day for two weeks from the daily tallies, this week against the last,
  and what earned it.
- **The web.** Relations (and the public page) open on the region's alliances round this one, sized by members, joined by
  pacts, pacts offered and rivalries; lines between two others are fainter. Each circle is a link.
- **Moments.** A level risen, or a project built, is shown once in each member's browser the next time it plays
  (`edictum.almo.<aid>` holds what it last saw; the first sight only notes it). The player who built a project gets no
  moment for it. Hidden from browsers driven by tests unless `window.EDICTUM_ALMO`.
- **Sealed letters.** An invitation waits in its envelope under the alliance's wax seal (the type's mark) until it is
  opened, once (`edictum.al.ltr`); the waiting strip carries the seal too.
- **The channel.** The alliance's band over it, the leader's and officers' lines in their titles' colours, and the
  alliance's events between the messages, in the Diplomacy channel and the chat drawer's alliance tab.
- **The war horn.** A defence pact's unanswered call to arms sounds over the Diplomacy page, the channel and the war room:
  who attacked whom, how long the ally has been under attack (calls to arms have no deadline, so it counts up), the land
  where they meet, and a flag for each ally that fills in as it answers.
- **The rooms.** A defence pact's war table (each member's army as a token on its capital, guards as shields, attackers'
  arrows), a trade bloc's flows (a ribbon for the deals between each two members), a research accord's study on a
  blueprint ring, a cultural union's festival under bunting with its host's flag.

Tests: `test/alliance-looks.test.mjs` (in `test:fx`), the charter's fields in `test/civic.test.mjs`, and
`test/alliance-looks-e2e.mjs` (`npm run test:alliance-looks`).

## Alliance roles (4 December 2026)

The officer (`r: 'o'`) gave way to **offices that fit the type**. `alRole {aid, id, r}` takes `'m'` (no office),
`'ld'` (hand over the leadership; the old leader becomes the Second when that office is free) or an office, and refuses
`'o'` (`al_office`). Officers from before keep their duties until the leader gives them an office.

| Office | `r` | Defence pact | Trade bloc | Cultural union | Research accord | Seats (levels 1-3 / 4-6 / 7+) |
| --- | --- | --- | --- | --- | --- | --- |
| Leader | `ld` | Marshal | Steward | Patron | Chancellor | 1 |
| The Second | `s` | Lieutenant Marshal | Deputy Steward | Vice-Patron | Vice-Chancellor | 1 / 1 / 1 |
| The purse | `p` | Quartermaster | Treasurer | Almoner | Bursar | 1 / 1 / 2 |
| The gate | `g` | Recruiting Sergeant | Registrar | Envoy | Provost | 1 / 2 / 3 |
| The works | `w` | Master of Fortifications | Master Builder | Architect | Clerk of Works | 1 / 2 / 2 |
| The type office | `x` | Herald of War | Customs Master | Master of Revels | Dean of Studies | 1 / 1 / 2 |
| Diplomatic Officer | `d` | Legate | Consul | Emissary | Attaché | 1 / 1 / 1 |

- **Duties** (`AL_DUTY`, the leader holds all of them): gate (invitations, requests, removing plain members), works
  (projects and research projects), study (joint studies), purse (grants, requests), mod (deleting channel lines), pin
  (pinned orders), and each type office's own: plan (a defence pact's war planner), tariff (a trade bloc's common
  tariff), revels (a cultural union's festival host), study (a research accord), and dip (diplomatic relations with
  other alliances, the Diplomatic Officer's: see docs/diplomatic-relations.md). `dutyRoles` (server) and
  `alDutyRoles` (game) agree; refusals name who may (`Only the Steward, Deputy Steward or the Treasurer can do that.`).
- **The Second** is the heir: first in line when the leader leaves or is replaced, and acts as leader (charter, purse
  rules, member of the week) once the leader has not played for 3 days (`AL_SECOND_ACTS`, read from the leader's
  nation), never proposing a new type.
- **Titles.** The leader's title rises with the alliance: Grand at level 5, High at level 10 (`alTitle`). The leader may
  rename the offices in the charter (`alEdit {ot: {p: 'Keeper of Coin'}}`, 3-30 letters; `''` gives back the type's).
- **Ranks** (`alRank`, from the join time `mem.t`): Recruit under 3 days, Member, Veteran from 30, Elder from 90.
  Recruits receive and ask for no supplies, and vote only while the alliance itself is younger than 3 days. The founder
  shows no Recruit mark.
- **The reserve** (`rs {uid: since}`): the daily tally puts members away 7 days (`AL_RESERVE`) in the reserve, where they
  take no place and no vote; `alBack` (the member's game, on its next play) brings them back.

### The purse: grants from the treasury

`alGrant {aid, to, r, k?, w?, m?}` (leader, Second or purse) sends up to **600** materials (`AL_GRANT.max`) from the
treasury as a sealed **Alliance Supply Cache**: `supply/{aid}_{id}` with `f: aid, al: {aid, by, k}`, opened like any
cache (`scOpen`), which reads up to `SC_AL_MAX` (1,200). Never to oneself; to a member of 3 days who played this week;
one a day per member; within the day's budget (`pb`, 5-50% of the treasury, default 15%: `gd {d, cap, used}`) and above
the floor (`tf {res: n}`), unless the leader gives; nothing while the leader has frozen the purse (`pz`). Kinds
(`AL_GRANT_KINDS`): `g` supplies; `w` a defence pact's War Chest (to a member at war with `w`, twice as much and twice a
day); `l` a trade bloc's loan (owed back with 5% more within 14 days from the member's next pledges, `ln {uid: {o, q, due}}`;
nothing more while one is overdue); `h` a cultural union's Host's Purse (to the festival's host during its week, twice
as much, once a festival: `hp`); `s` a research accord's scholarship (costs the treasury 80%, one a week). The open
ledger keeps the last 80 grants (`gl`), each member's totals (`gr`), and the game shows given and received for every
member; the leader sees a weekly watch line for members given a lot.

- **Requests.** `alAsk {aid, r, why}` (one at a time, up to 1,200, a reason from `AL_ASK_WHY`), `alAsk {aid, cancel}`;
  `alAskNo {aid, id}` declines (kept 3 days so the member sees it). Requests wait in the purse holders' strip, and a
  grant to the member clears its request.
- **Leaving with supplies.** A member leaving within 7 days of a grant, or owing a loan, is marked in the ledger (`lf`),
  logged (`leftsup`), barred from joining again for 30 days (`bar {uid: until}`, `al_barred`) and listed in the public
  `alMarks/{uid}` (`{l: [{aid, an, t, q}]}`, the last 5), which the gate sees on its requests to join. It is not a
  reputation label.
- **The tithe.** A member may pledge 1-10% of each day's surplus (`alt {a, p, d}` in its record): once a UTC day its
  game pledges that share (`_alt` commit hook) as ordinary pledges marked `ti: 1`, which count as given and pay a loan
  first, but never as gifts for the reputation.

### Pins, the planner, the week, the festival, the board, mergers

- **Pinned orders.** `alPin {aid, pid, on}` (leader, Second or type office): up to 3 channel lines (`pin`) shown at the
  top of the channel.
- **The war planner** (defence pacts): `alPlan {aid, tg, at, h, nt?}` (leader, Second or Herald of War) names a nation in
  the region outside the pact and a march of 1-24 hours starting within a week, in `alliances/{aid}/priv/plan`, which
  only members read; `alPlanJoin {aid, on}` says who marches; `alPlan {aid, clear}` calls it off.
- **Member of the week.** `alMotw {aid, id}` (leader, or the Second for one away; never oneself): the first naming of a
  UTC week (Monday to Sunday) earns 15 renown; `mw {w, id, t}` and the count of weeks named, `mwh`.
- **The festival host.** `alRevels {aid, id}` (a cultural union's Master of Revels, leader or Second) chooses next
  month's host (`fh {m: 'YYYY-MM', id}`), instead of the member whose turn it is.
- **Looking for an alliance.** A nation without a seat of a type may list itself on that type's alliances' Invite tab
  (`als {ty: [..], t}` in its record, dropped once it holds the seat).
- **Mergers.** `alMerge {aid, to, keep?: 'them'}` (a leader offers; two alliances of one type and region; the merged one
  must hold both memberships), `alMergeAnswer {aid, yes}` (the other leader), then both alliances vote for 2 days with
  `alMergeVote {aid, yes}` (a call without `yes` counts a closed vote). Once both pass, the one that stays takes in the
  other's members (its leader as the Second when that office is free), treasury, ledgers and loans, the better of each
  project, the larger renown and a quarter of the smaller (`AL_MERGE_SHARE`); the other is deleted with its channel
  and plan. An offer stands a week; `alMerge {aid, cancel}` withdraws it or calls the merger off.

`test/civic.test.mjs` (three alliance roles cases), `test/alliances.test.mjs` (rules, titles and duties shared with the
game), `test/supply.test.mjs` (`SC_AL_MAX`), `test/reputation.test.mjs` (the tithe), `test/rules.test.mjs` (the plan
and the marks) and `test/alliance-roles-e2e.mjs` (`npm run test:alliance-roles`).

## Alliances from before

`politics()` in the game still reads the old records. When the founder or any member of an old alliance plays, the game
asks `alMigrate`, which creates `alliances/{founderUid}` from the founder's record (members whose `allyOf` names the
founder and whose invitation is newer than their last departure), with 5 renown per day it has stood (at most 500).
The game then clears `alli`/`allyOf` from its own record. The referee accepts either while a region moves over.

## The Diplomacy page

Five tabs (`AL.tab`, `#diplomacy/<tab>`): Overview, Alliance, Relations, Wars, Gifts. Above them, a strip lists what waits
for the player, each with its own buttons. An alliance's public page is `#alliance/<aid>`. The spy die moved to the
Intelligence page only. Two map lenses were added: Diplomacy and Alliances. The Region page ranks the region's alliances.

Since 10 December 2026 a **Foreign Affairs** tab follows Alliance: the alliance's diplomatic relations with alliances
of the same type in every region, their shared channels (also in the chat's Diplomacy category), forums and joint
communiques. See docs/diplomatic-relations.md.

Since 11 December 2026 the eleven tabs sit in five groups (`DP_GROUPS`), because one row of them no longer fitted:

| Group | Pages |
| --- | --- |
| Overview | Overview |
| Alliance | Alliance, Foreign Affairs |
| Nations | Relations, Embassies, Gifts |
| Agreements | Treaties, Ventures, Land |
| Conflict | Wars, Sanctions |

The groups make the top row (`#dp-grp-<group>`, underlined like any tab bar). Under it, the open group's pages show as
pills (`#dp-tab-<page>`); a group of one page has no second row. Every group's row is drawn and the others are hidden,
so turning a page only switches what shows. A group opens on the page last open in it (`AL.gp`), else its first.
Links (`#diplomacy/<page>`), the bell and the buttons on the page still name a page; its group opens with it. A tab
that a later part adds to `DP_TABS` without a place in `DP_GROUPS` goes to a group of its own, More.

A page's figure is `dpBadges`: the page's own (`dpBadgeBase`) plus what later parts add through `DP_BADGES`
(Embassies, Foreign Affairs). A group's figure is the sum of its pages'. Each Diplomacy entry of the menu's ball
(`nvxCompute`) points at its page with `dpAt(page)`: the ball shows on the page's group while another group is open,
and on the page's own pill once it is. Where the ball shows, the grey figure beside it is hidden. In tests,
`dpTab(page, k)` in `test/lib.mjs` clicks the group and then the page.

## Deploying

Nothing to set up by hand. Merging deploys the changed functions (`civic`, `referee`, `accounts`, `admin`), the rules and
the index overrides (`chat.a` for deleting an account's messages, `chat.x` not indexed). Old alliances move over as
their players come back.

## Tests

`test/alliances.test.mjs` (in `test:fx`), the alliance cases in `test/civic.test.mjs` (alliance types: seats, votes,
clashes, wearing, studies, project types), `test/rules.test.mjs` and `test/referee.test.mjs` (only a defence pact
helps in battle), `test/diplomacy-e2e.mjs` (`npm run test:diplomacy`) and `test/alliance-types-e2e.mjs`
(`npm run test:alliance-types`), and `test/alliance-roles-e2e.mjs` (`npm run test:alliance-roles`).

## Research (the National Research Programme)

Each type helps two research tracks (docs/research.md): a defence pact War and Statecraft, a trade bloc Trade and
Exploration, a cultural union Growth and Culture, a research accord all six, and the accord adds 5% to its members' Research Credits. The projects keep their old
benefits and gain a research one (cheaper research of their kind; the Alliance Academy +5% credits a level), and the
five joint studies also make their track cheaper while they run. A **research project** lives on the alliance's
document as `rp {k, ty, t, by, need, got, c, w, done, end}`: an officer begins one with `alRsStart {aid, k: 'p' | 'g'}`
(paid from the treasury; `g`, the alliance's Grand Challenge, from level 4), and a member's game credits the Research
Credits it pledged in its own record (`nrp.ap`, spent there and held by the save permit) with `alRsGive {aid}`, once
each (watermark `w[uid]`), at most 300 (1,200) a member. Completed, the members who gave (`c`) have its discount for 30
(90) days and the alliance earns 60 (150) renown. Nothing researched is ever given, and leaving takes nothing away.
