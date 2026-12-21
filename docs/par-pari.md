# Par Pari

*Par pari refertur*: like for like. Par Pari is Edictum's ranked head-to-head: two nations from anywhere in the world
lay their strongest stats on the table, the cards turn over, and the better nation takes the Seals. Everyone starts in
the Paper group and works up to Porphyry. Designed with the owner on 20 December 2026 (ideas 1-63, the owner said "all
yes"); this file is part 1 plus the Par Pari chat. Parts 2 and 3 are at the end.

## The match

Every week has **one hand of five cards**, the same for every nation in every region (`ppHand(week)`). Each card is a
nation stat with a face: **Most** (the higher number wins) or **Least** (the lower number wins). A nation's numbers are
its saved stats (`n.s`, 0 to 100, one decimal), so size, age and population never count.

1. The player sees the five cards with their own numbers, and where they stand in their own region on each card
   ("4th of 31"). They never see the other nation's numbers before the cards turn.
2. They pick **two** cards they think they can win with. The other nation's two picks are its **defence hand** for the
   week (set on the page), or, when it set none, its two strongest cards in the hand (`ppAuto`).
3. **The Lot** draws one more card at random from the cards nobody picked.
4. The cards turn over one at a time: the player's picks, the opponent's picks, a **Face-off** (a card both picked,
   played once), then the Lot. Each card is one point to the nation with the better number. Equal numbers: nobody.
5. More points wins. Still level: **sudden death**: the Lot turns the hand's unplayed cards, then cards from the rest of
   the deck, one at a time, until one nation leads (`ppResolve`). Twenty cards and still level is a draw.

Nothing else decides a match: you pick two stats and hope for the best.

### The deck

Twenty stats, two faces each: forty cards. A Most card is called by the game's own ranking title, a Least card by its
opposite (`PP_MOST`, `PP_LEAST`):

| Stat | Most | Least |
| --- | --- | --- |
| Civil Rights | Most Liberal | Fewest Civil Rights |
| Economic Freedom | Most Free-Market | Most State-Run |
| Political Freedom | Most Democratic | Least Democratic |
| Prosperity | Richest Citizens | Poorest Citizens |
| Income Equality | Most Equal Incomes | Most Unequal Incomes |
| Public Health | Healthiest Citizens | Sickest Citizens |
| Education | Smartest Citizens | Least Schooled |
| Safety | Safest Streets | Most Dangerous Streets |
| Crime | Highest Crime Rates | Lowest Crime Rates |
| Eco-Friendliness | Greenest Nations | Most Polluting |
| Religiousness | Most Devout | Most Secular |
| Social Conservatism | Most Conservative | Most Progressive |
| Happiness | Most Cheerful Citizens | Gloomiest Citizens |
| Militarism | Most Militaristic | Most Pacifist |
| Corruption | Most Corrupt Governments | Cleanest Governments |
| Income Tax | Highest Taxes | Lowest Taxes |
| Culture | Most Cultured | Least Cultured |
| Tourism | Top Tourist Destinations | Fewest Tourists |
| Science & Technology | Most Advanced | Least Advanced |
| Weirdness | Weirdest | Most Ordinary |

Each card's edge says what winning it means: **gold** a good thing (Richest Citizens, Lowest Crime Rates), **red** a bad
thing (Most Corrupt Governments, Poorest Citizens), **purple** a stance that is neither (Most Devout, Lowest Taxes). A
hand always holds at least one gold, one or two red and at least one purple card, and never both faces of one stat.

**The art.** Every face has a painted window above its title: a motif in gilded relief (metal, an ink line, a
highlight, its shadow) standing on a small landscape lit by the card's colour: gold a dawn with rays, red a smoky dusk,
purple a starry twilight. The words *Higher wins* or *Lower wins* lie across its foot as a pill, and the *Your defence*
and tutorial tags in its top corner. A match's rows wear the same motif as a round medallion. The landscape fills the
window whatever its shape; the motif is always whole (two SVG layers, `artSvg` in `game/lazy/parpari.js`). They are
fixed shapes: nothing a player writes goes into them. A stat whose faces mean opposite things has two motifs:

| Stat | Most | Least |
| --- | --- | --- |
| Civil Rights | a broken chain | shackles |
| Economic Freedom | a merchant ship | the fasces |
| Political Freedom | a ballot urn | the same |
| Prosperity | a cornucopia | the same |
| Income Equality | scales | the same |
| Public Health | the rod of Asclepius | the same |
| Education | a scroll and stylus | the same |
| Safety | city walls | the same |
| Crime | a dagger and a forced padlock | a key |
| Eco-Friendliness | an olive tree | the same |
| Religiousness | a temple | an owl |
| Social Conservatism | a column | a torch |
| Happiness | the mask of comedy | the mask of tragedy |
| Militarism | a helmet and crossed spears | a dove with an olive sprig |
| Corruption | a purse of coins | an oil lamp |
| Income Tax | stacks of coins | a feather |
| Culture | a lyre | the same |
| Tourism | the Colosseum | the same |
| Science & Technology | an armillary sphere | the same |
| Weirdness | the all-seeing eye | a plain urn |

### The week and the season

The week turns on **Monday at 00:00 UTC**. Week 0 starts on Monday 14 December 2026 (`PP.START`), so Par Pari is open
the moment it is live; before `PP.START` the page would say when it opens.

**The preseason** (the owner, 20 December 2026: "lets start the preseason now, people can get used to play, rank up as
well, but make clear the first real season starts 28th of jan and is now a month instead, at the beginning of each season
players are set up in the 3 bottom ladders as how they did, and can skip some ladders") runs from `PP.START` to **Season
I, Thursday 28 January 2027 00:00 UTC** (`PP.S1`). Matches and Seals in it are real. The page shows a Preseason panel
above the standing with the day Season I starts, the placement rule, and where the player would start Season I.

**A season lasts a month**, from the 28th to the 28th (Season I to 28 February 2027, Season II to 28 March, …;
`ppSeason`, `ppSeasonStart`, `ppSeasonEnd`; season 0 is the preseason). **When a season starts, every nation is placed
again** by the group it ended the last one in (`PP_PLACE`, `ppPlace`), at the first division (III):

| Ended in | Starts the next season in |
| --- | --- |
| Paper, Parchment | Paper III (0) |
| Vellum, Bronze | Parchment III (300) |
| Marble, Gold, Porphyry | Vellum III (600) |

So a strong nation skips one or two groups. Won, lost, drawn, the run, the shield and the highest Seals start again;
`ls` keeps how the last season played ended (`{k, g, s, w, l, d}`), shown on the page. A nation that sits a season out
is placed again for each season it missed, so it slides on down. Nothing runs at the turn of a season: a record is
carried into the new season (`ppRoll`) the first time the server reads it, when the nation opens the page (`ppState`,
written once), plays, or is met. For a season's first 14 days the matching also looks among the records not yet carried
over (`ss` = the last season, index `ss, k`), because they are still filed under last season's group; any older record
is asleep. Rewards for a season come in part 2.

## Groups and Seals

| Group | Seals | Divisions |
| --- | --- | --- |
| Paper | 0-299 | III, II, I (100 Seals each) |
| Parchment | 300-599 | III, II, I |
| Vellum | 600-899 | III, II, I |
| Bronze | 900-1,199 | III, II, I |
| Marble | 1,200-1,499 | III, II, I |
| Gold | 1,500-1,799 | III, II, I |
| Porphyry | 1,800 and up | none (part 2: the top 50 only) |

Every nation starts in Paper III with 0 Seals (`ppGroup`).

- **A win** pays 24 Seals, one more for every 25 the opponent has above you, one less for every 25 below (16 to 32).
- **A loss** costs 18 Seals, one more for every 25 you have above the opponent, one less for every 25 below (10 to 26).
- **A draw** changes nothing.
- **Win streak:** from the third win in a row, +5 more, below Gold.
- **First win of the day:** the first match a nation wins by attacking each UTC day pays `PP.FIRST_WIN` (10) Seals more,
  against a computer nation too (the half is taken before the bonus). A defence held is not one. The record keeps the day
  (`fw`); the page shows it waiting or won, and the result says it.
- **Paper floor:** Seals never go below 0.
- **Promotion shield:** for three matches after moving up a group, a loss cannot take you back below it.
- **Away cushion:** a nation that loses a defence loses half; a defence won pays 5.
- **Computer nations** pay and cost half.
- **Guests** stop at the top of Vellum (899) until they link a sign-in.

## Who you meet

One world ladder: every nation of every open region, in one pool (`ppLadder`). The Forbidden Reach and the regions still
coming soon are not in it. The server finds the opponent when you press Play:

- a nation in **your own group** (par pari), from any region;
- never one in **your own alliance**, never one you already met today (UTC), never one asleep (no match for 14 days);
- never one that has already defended **5** ranked matches today;
- not banned, hidden or under moderation, and in a region that is open.

When nobody fits, a **computer nation** from any open region stands in (the 208 of `functions/civic-data.json`), with
its own stats, at half the Seals.

### Limits

- A nation a day old may play (`PP.AGE`), a guest nation too.
- **10 ranked matches a day** (UTC); defences do not count.
- The server decides every match from both nations' saved records. Nothing the page sends but the two picks counts.

## While you were away

Your defence hand plays for you. The page lists every match you played and every one played against you, newest first,
and marks those since you last looked. The Par Pari chat says them too.

The record also keeps a report of the defences since the player last looked (`ay: {n, w, l, d, s, f, t}`: matches,
held, lost, drawn, the Seals they moved, the first and the last). The bell tells it as one entry, wherever the player
is ("While you were away, your Par Pari defence hand played 3 matches: held 2, lost 1. +1 Seals."), from a read of the
nation's own `ppLadder` record every ten minutes (`PP_AWAY_EVERY`) and never for a computer nation or staff observing;
the page shows it above the hand. Once the page has told the server the matches are seen (`ppSeen`), the report is gone
from the record and from the bell.

## Why it ended so

Under a match's result, one line says what decided it: the card that put the match out of reach (the winner's point
that came after as many points as the loser took, `ppWhy`), whose pick it was (your own, theirs, the Face-off, the Lot or
sudden death), both numbers and the gap. A loss adds the nearest card it lost (`ppNearest`) when that was within 5. A
draw says nobody took the match.

## Places

The page asks `ppState` for the places (`pos: true`) when it opens, at most every ten minutes after, after each ranked
match and when the week has turned. The server counts them on the ladder (Firestore `count()`, 13 queries, no documents
read) and answers `pos: {wd, gp, rg, cards, al?}`, each `[place, of how many]`:

- `wd`: in the world, this season; `gp`: in the nation's group; `rg`: in its region;
- `cards`: on each of the week's five cards, in its group, among the nations whose record holds this week's strengths
  (`hw`, `h0`…`h4`, written by every match and by `ppState` once a week or when the record was last written over an
  hour ago), so a nation that has not played or looked this week is not counted;
- `al`: its alliance's members on the ladder (up to 50), when it is in one.

Equal Seals (or strengths) share the better place. The nation itself is counted once, whether or not it has a record
yet. A place of one ("1st of 1") is not shown. The standing shows "12th of 340 in Bronze · 1,203rd of 9,800 in the world ·
3rd of 31 in Meridian Reach"; each card shows its place in the group above its place in the region.

## Boards

The **Boards** button on the page opens seven boards:

| Board | What | Record |
| --- | --- | --- |
| The world | the 100 nations with the most Seals this season (`PP.BOARD`) | `ppBoard/world` |
| A group | the top 25 of any group (`PP.BOARD_G`), the nation's own first | `ppBoard/groups` |
| The region | the region's best 25 (`PP.BOARD_R`) | `ppBoard/r-{region}` |
| Your alliance | its members on the ladder (from the places) | none: `pos.al` |
| The week's cards | the best 10 of a group on each of the week's cards (`PP.BOARD_C`), by its number | `ppBoard/c-{group}` |
| Regional Cup | this week's table and last week's winner | `ppBoard/cup` |
| Hall of Champions | the last six seasons' champions and the weekly Cup winners | `ppHall/s{season}`, `ppHall/cups` |

The boards are records of their own, rebuilt by `ppBoardTick` on `homeLive`'s five-minute tick (`functions/home-live.js`):
the world and the groups every run; the regions and the week's cards every quarter of an hour, or when the week or the
season has turned (`ppBoard/meta`); the Cup every run. A player opening a board reads one document, not the ladder; the
page keeps it two minutes. A row is `{u, nm, rg, fk?, s, g, w, l, d, v?}` (`v`: a Season I Victor, who wears the
laurel), plus `h` (the strength, 0 to 100, higher is better) on the week's cards; the page shows the number itself. A
nation that has not played this season is on no board. The Forbidden Reach and the regions still coming soon have
none.

### The Hall of Champions

When a season ends (the preseason too, at Season I), the next run keeps its champions in `ppHall/s{season}`:
`{k, t, top: the 10 with the most Seals (PP.HALL), rg: {region: its best}, us: [uids]}`, from the records still in that
season and those carried on (`ls`). It tells the champion in the Par Pari chat and each region's best in its region's
chat. Once only (`ppBoard/meta.hd`).

## The Regional Cup

Every week the regions play for a Cup. Each ranked match between nations of two different regions counts for both
(computer nations do not): one played, and one won for the winner's region. The count is kept in eight shards,
`ppCup/{week}-{0…7}` `{w, r: {region: {p, w}}}`, written outside the match's transaction (`PP_CUP_SHARDS`), so a busy
week never waits on one document. The table (`ppCupTable`) ranks the regions with at least 10 such matches (`PP.CUP_MIN`)
by the share won, then the matches won, then the matches played; the others follow, out of the Cup.

When the week has turned, the next run names last week's winner once (`ppBoard/meta.cd`): it is kept in
`ppHall/cups` `{list: [{w, rg, p, ww}]}` (the last 52) and told in the Par Pari chat and the winning region's chat.

## Shout-outs

The server tells a region's own chat what is worth its while, as lines from Par Pari (`sys: 'pps'`), written in the
match's transaction:

- **a promotion** to Vellum or above (`PP.SHOUT_G`), in the nation's region: "Valoria moved up to Vellum in Par Pari.";
- **an upset**: a win over a nation 150 Seals or more above (`PP.UPSET`), in both nations' regions;
- **the champions** of a season and **the Regional Cup**'s winner, from `ppBoardTick`, also in the Par Pari chat.

A line is `{a: 'parpari', nm: 'Par Pari', x, t, exp, st: 'admin', tm: true, sys: 'pps', k: 'up' | 'upset' | 'champ' |
'cup', u?: the nation, m?: the match}`, with the id `pps` + the kind + the match (or season, or week) and region, 20
characters (`shoutId`), so a line is written once. The game draws it as a line of its own with a laurel (a promotion,
the champions) or a star, and a way to Par Pari; it takes reactions and answers, and staff may remove it
(`game/parts/js/2026-12-20-par-pari-chat.js`, `ppShoutLine`). A closed account's shout-outs are removed with it.

## Your record

The **Your record** button opens the nation's record of every season: matches played, won, lost and drawn, the win
rate, attacks won and defences held, its longest run, its best and worst card (of those decided at least three times),
its nemesis (the nation that has beaten it at least twice and more often than it beat it), the five nations it met
most, and every card it has played with how often it took, lost and drew it and how often it was its own pick. The
ladder record keeps them for good (they do not start again with a season):

- `xa`, `xd`: attacks and defences as `[won, lost, drawn]`; `bs`: the longest run of wins;
- `cs: {card id: [taken, lost, level, own pick]}`, every card in the matches, sudden death's included;
- `nb: {uid: {n: name, w, l, d, t}}`: the 30 nations met most (`PP.FOES`; a computer nation's id is `npc-…`).

## The Par Pari chat

A chat every nation reads and writes, of every region: the **Par Pari** tab, a group of its own in the chat drawer (before Happenings, so World stays a plain tab),
beside World (rchat/pp, `RC_PP`). It works as the world chat does: lines, answers, mentions, reactions, reports,
staff removal, a pinned line, its own pacing (`rcPace` pp, pph: `p` already holds the hour's lines). A player can hide the tab in Settings › Chat (`dmx.pp` 0).

Every ranked match is a line there, written by the server (`sys 'pp'`): both nations with their flags, regions and
groups, the score, the cards in play with their winners, and the Seals. A promotion gets a laurel. People answer and
react to results like any line. A game from before Par Pari draws the line's words.

## The Card Studio

Every nation designs its own cards from pieces its groups unlock. The studio is on the Par Pari page for everyone
(the **Card Studio** button beside the standing), so a player can try any piece and see where it is won. A design is
kept only from **Vellum** (`PP_STUDIO_AT`), and only with pieces the nation has unlocked.

A design has six kinds of piece (`PP_STUDIO`, `PP_STUDIO_KINDS`): the **back** (the pattern), its **colours**, the
**emblem** in the middle of the back, the **frame** inside the edge of each face, the **seal** stamped on the cards the
nation wins, and the **finish** (a sheen over back and face). The first piece of each kind is the classic one, everyone's
(`PP_CD0`: the aubergine classic back with PP, plain frame, red wax, matte).

Pieces are unlocked by `top`, the **highest group the nation has ever reached**. A promotion raises it; losses and the
placement at a new season never lower it, so a Gold nation placed in Vellum keeps what Gold unlocked. The studio's
level is `ppStudioLv(record)`: `top`, or `PP_VICTOR` (7, one above Porphyry) for a Season I Victor, whose four pieces
nobody else can keep (`ppDesign` refuses them, and `ppCd` draws anyone else's as the classic piece).

| Group | Pieces | In all | What |
| --- | --- | --- | --- |
| Vellum | 16 | 16 | opens the studio. Backs Lattice, Stripes, Chequer, Dots; colours Navy, Forest, Crimson, Slate, Teal; emblems Your initials, Star, Moon; frames Double rule, Corners; Blue and Green wax |
| Bronze | 9 | 25 | backs Meander, Scales; colours Bronze, Copper; emblems Tower, Shield; frame Rope; Black wax, Bronze |
| Marble | 9 | 34 | backs Marble veins, Laurel; colours Marble, Onyx; emblems Column, Scales; frame Columns; Silver; finish **Gloss** |
| Gold | 9 | 43 | backs Sunburst, Mosaic; colours Gold, Ivory and gold; emblems Crown, Wreath; frame Filigree; Gold seal; finish **Gold foil** (moving) |
| Porphyry | 7 | 50 | back Imperial stone; colours Porphyry, Imperial; emblem Sol; frame Imperial; Porphyry seal; finish **Holographic** (moving) |
| Season I Victor | 4 | 54 | back **The Colosseum**; emblem **Palm of victory**; frame **Victor’s laurel**; seal **Victor’s gold** (a wreath of laurel round the letters). Only for Porphyry reached in Season I (below) |

Where it shows: on the nation's own hand (the back as the cards are dealt, the frame and finish on the faces), on the
page before Par Pari opens, beside each nation's name in a match (a small back) with its seal on the cards it took, and
on each side of the result line in the Par Pari chat. The edge colours of the cards (gold, red, purple) never change:
they say what winning a card means. Moving finishes stand still when the player asks for less motion.

The back is an SVG drawn by `ppBackSvg(cd, name)` from the pieces' own numbers and colours; the only thing of the
player's in it is the initials (`ppInitials`: the first letter or number of the name's first and last words). The seal
is `ppSealSvg(id, size)`. Both are in the rules, so the page, the chat and the server draw and check the same thing.
After a match that raises `top` to Vellum or above, the result says how many pieces are new, with a way to the studio.

## The Season I crates

Season I only, for now (`PP_CRATE_SEASON`). Each group from **Parchment** up has a crate of pieces for Customise, on
the theme of the Colosseum: 30 pieces in six crates (`PP_CRATES` in the rules; the game's copy, with the pieces' names
and art, is `game/parts/js/2026-12-21-colosseum.js`, and `test/colosseum.test.mjs` keeps the two the same).

| Crate | Group | Pieces |
| --- | --- | --- |
| I The Tessera | Parchment | epithet *the Spectator*; Tessera entry stamp (the bone token at the gate); Notice of the Games paper; Arena Sand colour |
| II The Procession | Vellum | Let the Games Begin edict stamp; Laurel Seal (gold wax); Venatio Post (a lion); Ave sign-off ("Ave! Those about to govern salute you.") |
| III The Gladiators | Bronze | Parmula shield; Murmillo Helmet (charge and flag emblem); Retiarius Net banner; Podium Wall border |
| IV The Arena | Marble | Raked Sand territory; Travertine Arcade flag frame; Arcades banner; Travertine map colour; Bread and Games passport inscription |
| V The Emperor’s Games | Gold | Velarium flag pattern; Flavian Amphitheatre nation card; Colosseum Arcades banknote; Aureus gold coin; Emperor’s Box paper; epithet *the Crowd’s Favourite* |
| VI The Victor | Porphyry | the Colosseum on the map beside the capital; Palm of Victory (charge and emblem); Victor’s Laurel colour; Imperial Porphyry map colour; epithet *of the First Games* |

**Earned:** `c1`, a field of the ladder record: the highest group the nation stood in during a match of Season I,
before or after it (the placement counts once the nation has played there, attacking or defending). `ppSettle` raises
it in Season I only; nothing lowers it, and later seasons keep it. A nation whose `c1` is a group may open that
group's crate and every crate below it. A crate earned and not opened stays openable after Season I.

**Opened:** on the Par Pari page, the **Season I crates** row (six crates: shut, ready with a glow, or open). A ready
crate opens in a dialog: the lid lifts, the wax cracks, light and laurel leaves, then each piece with what it is for,
and **Try them on in Customise**. After a match, a line says when a crate is waiting. The crate's bit is kept in the
nation's record (`n.ppc`, six bits); the pieces are the nation's from then on (`UNLOCK_SOURCES`, src `ppcrate`), in
Customise and Settings like any other, saying which crate gives them while locked.

**Checked:** the save (`settleSave` in `functions/civic.js`) holds a crate bit or crate piece that the saved record did
not have to the crates `c1` has earned (`ppCrateNew`, `ppCrateKeep`), reading `ppLadder/{uid}` only then.

**The Victor** (Porphyry in Season I, `c1` 6): the sixth crate, the Victor's four pieces in the Card Studio, a laurel
beside its name in every match and on the Par Pari chat's result lines (`v: 1` on the side, the server's word), and the
Obsidian achievement **Victor of the First Games** (`odd-ppvictor`, secret, earned with the Victor's crate).

The pieces are in game.js (the part is `@eager`), as every other piece is: the cleaners drop a piece they do not know,
and the first save must know them. The crates' page and dialog are in the lazy Par Pari page.

## The tutorial

Three practice games against **Ludus Magnus**, a computer nation that only teaches, with the Magister speaking for it.
A nation that has never played is offered it above the week's hand (**New to Par Pari?**, with **Not now**), and a
**Tutorial** button beside the Card Studio's opens it at any time, showing how far the player got (`0 of 3`, `done`).

The practice games are played on the page alone, with the same rules (`ppResolve`) and this week's hand, against a
tutor built from the player's own numbers by `ppTutor(k, hand, stats, seed)`. Nothing is sent: no Seals, none of the
day's ten matches, no record, no chat line. The result says "Practice: no Seals" and the Magister says what happened.

| Practice | The Magister teaches | Ludus Magnus |
| --- | --- | --- |
| 1 Lay your strengths | the cards, Most and Least, the edges; marks the nation's two strongest cards | 12 behind on the nation's three strongest cards, 12 ahead on its two weakest, which it lays: the marked two win 3–2, the Lot drawing the third |
| 2 Their defence hand | the defence hand, the Face-off, the Lot, sudden death; its two cards are shown before the match | 10 behind on the two strongest, 10 ahead on the two weakest (which it lays), level on the middle card: laying the two strongest leaves it to the Lot, and then sudden death |
| 3 On your own | red and purple cards; nothing marked | any nation: each stat within 12 of the player's, its own two strongest cards |

After the third, **You know the ropes** sums up the real thing (two cards each and the Lot, Seals, the defence hand,
the Card Studio). Each practice can be played again (a new seed). How far the player got, and a Not now, are kept in
the browser (`localStorage` `edictum.prp.tu.<uid>`: `{n, off?}`), so another device offers it again.

## Where things live

- `functions/parpari-core.js`: the rules, no Firebase: the deck, the week's hand, a match, Seals and groups.
  `game/lazy/ppcore.js` is written from it by `node tools/pp-lazy.mjs` (never edit it by hand).
- `functions/parpari.js`: the civic ops `pp*` and the records.
- `game/lazy/parpari.js`: the page (view `parpari`, under Abroad). `game/parts/js/2026-12-20-par-pari.js`: the menu
  entry, the lend, the chat's result line.

### Ops

| Op | What |
| --- | --- |
| `ppState {pos?}` | the week, the hand, the player's record, their defence hand and their last 20 matches; with `pos: true` the places |
| `ppDefend {p: [i, j]}` | sets this week's defence hand |
| `ppPlay {p: [i, j]}` | finds an opponent, plays the match, writes everything, returns the match |
| `ppSeen` | marks the matches as seen, and clears the report of the defences while away |
| `ppDesign {cd}` | keeps the nation's Card Studio design |

### Firestore

| Path | Who reads | What |
| --- | --- | --- |
| `ppLadder/{uid}` | signed-in players | `{u, nm, rg, s, g, w, l, d, st, sh, hi, ss, ls, top, c1?, cd?, at, k, al, gu?, fk?, dd, dn, df, sn}` |
| `ppHand/{uid}` | server | the defence hand `{w, p: [i, j], t}` |
| `ppMatch/{id}` | signed-in players | `{w, t, pl: [a, b], A: side, B: side, c: [card], sa, sb, win, npc?}` |
| `rchat/pp/chat/{id}` | every saved nation | chat lines; results are `{a 'parpari', nm 'Par Pari', sys 'pp', m, ...}` |
| `rchat/{region}/chat/{id}` | its region | shout-outs `{a 'parpari', sys 'pps', k, ...}` (› Shout-outs) |
| `ppBoard/{id}` | signed-in players | the boards: `world`, `groups`, `r-{region}`, `c-{group}`, `cup`, `meta` (› Boards) |
| `ppHall/{id}` | signed-in players | `s{season}` the champions, `cups` the weekly Cup winners |
| `ppCup/{week}-{n}` | server | the Regional Cup's shards |

A side is `{u, nm, rg, fk?, s: Seals before, d: Seals change, g: group after, cd?: its design, v?: 1 for a Season I Victor, fw?: 1 when its Seals hold the day's first win}`. A card is `{c: card id, by: 'a' | 'b' |
'ab' | 'lot' | 'sd', va, vb, w: 'a' | 'b' | ''}`. `ppLadder` fields: `s` Seals, `g` group index (for matching), `w l d`
wins, losses, draws (this season), `st` the current run of wins, `sh` shield matches left, `hi` highest Seals this season, `ss` the
season the record is in, `ls` how the last season played ended, `top` the highest group ever reached, `c1` the highest
group stood in during a match of Season I (the crates), `cd` the Card
Studio design (only the pieces that differ from the classic look; none for the classic look), `at` the last match, `k` a random number for matching, `al` the alliance, `gu` 1 for a guest, `fk` the flag's key
(chatFlags), `dd` the UTC day the counts are for, `dn` ranked matches played that day, `df` defences that day, `sn` when
the matches were last seen, `fw` the UTC day of the last first-win bonus, `bs xa xd cs nb` the record of every season
(› Your record), `ay` the defences since the matches were last seen (› While you were away), `hw h0`…`h4` the week the
strengths are of and the nation's strength on each of its cards (› Places).

### The result line

The server writes one line in `rchat/pp/chat/{id}` for every ranked match, in the match's own transaction, with the id
`pp` + the start of the match id, 20 characters (`ppLineId`):

```
{a: 'parpari', nm: 'Par Pari', x: the words, t, exp (RC_KEEP), st: 'admin', tm: true, sys: 'pp',
 m: match id, w: week, A: side, B: side, c: [{c: card id, w: winner 'a' | 'b' | ''}, ...], sc: [sa, sb], win: 'a' | 'b' | ''}
```

`A` is the nation that pressed Play, `B` the one it met. A side here is `{u, nm, rg, fk?, g: group index after,
gn: group name after ('Paper II'), d: Seals change, up?: 1 promoted, npc?: 1, cd?: its design}`. The words (`x`), for a game that draws
the line as plain text: "Valoria (Mistral Sea) beat Svoboda (Frostmarch) 3–2 in Par Pari." or "… drew with …".

### What the ops answer

- `ppState` → `{now, w, open, start, s1, season, ends, next, hand: [card ids], me, def: {p: [i, j], auto}, matches,
  unseen, reg, readyAt}`. `season` is 0 in the preseason; `ends` is when this season (or the preseason) ends; `next`
  when the week's hand changes. `me` is `{s, g, gn, w, l, d, st, sh, hi, tickets, toNext, pl, ls?, top, cd}`, already carried into
  this season (`cd` the whole design, every kind, as `ppCd` gives it): `pl` the group index it would start the next season in, `ls` how the last season it played ended. `matches` are the last 20, newest first, each
  `{id, t, role: 'a' | 'b', them: {nm, rg, fk?, npc?}, res: 'w' | 'l' | 'd', sc: [mine, theirs], d: my Seals change,
  up?: 1, seen: true | false}`. `open` is false before `PP.START`; `hand` is then the first week's. `me` also holds `fw`
  (1 once today's first win is taken), `bs`, `xa`, `xd`, `cs`, `nb` and `ay?` (› Your record, › While you were away);
  with `pos: true` the answer holds `pos` (› Places).
- `ppDefend {p}` → `{ok: true, def: {p, auto: false}}`.
- `ppPlay {p}` → `{match, me}`: `match` is the stored match (the player is always `A`) with its id; `me` as in `ppState`.
- `ppSeen` → `{ok: true}`.
- `ppDesign {cd}` → `{ok: true, cd, top}`: `cd` the whole design as kept. An empty `cd` is the classic look.

Refusals (`failed-precondition`, `details.code`): `pp_closed` before Par Pari opens, `nation_too_young` (with
`readyAt`), `pp_tickets` when the day's ten matches are played, `pp_picks` for picks that are not two cards of the hand, `pp_design` for a design with a kind or a piece the studio
has not, `pp_locked` (with `need`, the group index that unlocks it) for a piece not unlocked yet.

## Part 2 and part 3

- **Part 2:** the boards (world, group, region, alliance, the week's cards), the Hall of Champions, the Regional Cup and
  the shout-outs are built (20–21 December 2026, with the places, the report while away, why a match ended, the first
  win of the day and the record page). Still to come: seasons' rewards by the highest group, the Favoured card, the
  final week at 1.5× (placing every nation again at a season's start is already part 1, and replaces ideas 19 and 21),
  a friends board, Porphyry for the top 50, the rival region of the week.
- **Part 3:** achievements (with Globetrotter and a passport stamp per region beaten), unlocks (card backs designed in
  the Flag Studio, shiny cards, trophies, epithets, ribbons, rank badges), live duels, rival challenges, revenge,
  replays, scouting hints, edict hints.
