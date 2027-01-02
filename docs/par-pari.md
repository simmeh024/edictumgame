# Par Pari

*Par pari refertur*: like for like. Par Pari is Edictum's ranked head-to-head: two nations from anywhere in the world
lay their strongest stats on the table, the cards turn over, and the better nation takes the Seals. Everyone starts in
the Paper group and works up to Porphyry. Designed with the owner on 20 December 2026 (ideas 1-63, the owner said "all
yes"); this file is part 1 plus the Par Pari chat, the themes (› Themes) and part 2. Parts 2 and 3 are at the end.

## The match

Every match is played in a **theme**: a hand of five cards that belong together (The Legion, The Market, The Plague
Year, …; › Themes). **Find a match** draws the nation the player meets (› Who you meet: five face down, the Lot turns
one over, one free swap) and turns over four themes; the player chooses one, and its five cards are dealt.
Each card is a nation stat with a face: **Most** (the higher number wins) or **Least** (the lower number wins); a few are **Middle** cards, won by the number nearest 50 (› The middle). A
nation's numbers are its saved stats (`n.s`, 0 to 100, one decimal), so size, age and population never count.

1. The player sees the theme's five cards with their own numbers, and where they stand in their own region on each card
   ("4th of 31"). They never see the other nation's numbers before the cards turn.
2. They pick **two** cards they think they can win with. The other nation's two picks are its **defence** in that
   theme (set on the page), or, when it set none, its two strongest cards in the theme (`ppAuto`).
3. **The Lot** draws one more card at random from the cards nobody picked.
4. The cards turn over one at a time: the player's picks, the opponent's picks, a **Face-off** (a card both picked,
   played once), then the Lot. Each card is one point to the nation with the better number. Equal numbers: nobody.
5. More points wins. Still level: **sudden death**: the Lot turns the hand's unplayed cards, then cards from the rest of
   the deck, one at a time, until one nation leads (`ppResolve`). Twenty cards and still level is a draw.

Nothing else decides a match: you pick two stats and hope for the best.

### The deck

Twenty stats and six figures (› The figures), two faces each: fifty-two cards (`PP_DECK`). A Most card of a stat is
called by the game's own ranking title, a Least card by its opposite (`PP_MOST`, `PP_LEAST`):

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
| Government Approval | Most Popular Governments | Least Popular Governments |
| Public Debt | Deepest in Debt | Least Indebted |
| Inflation | Highest Inflation | Most Stable Prices |
| Unemployment | Most Jobless | Fullest Employment |
| Rule of Law | Strongest Rule of Law | Most Lawless |
| Currency Prestige | Strongest Currencies | Weakest Currencies |

Each card's edge says what winning it means: **gold** a good thing (Richest Citizens, Lowest Crime Rates), **red** a bad
thing (Most Corrupt Governments, Poorest Citizens), **purple** a stance that is neither (Most Devout, Lowest Taxes). A
hand always holds at least one gold, one or two red and at least one purple card, and never both faces of one stat.

### The figures

The owner, 21 December 2026: new stats for the nations that Par Pari can play, then "route 1 and create new cards for
these": six figures the game already works out from a nation's stats, laws and budget, played as cards beside the
twenty stats, with no new edicts. Each is the very number the nation's Statistics page shows (`ppFigs`, `ppNums`: the
game's own formulas, as `jobs/fx/engine.mjs` keeps them; `test/par-pari-figures.test.mjs` checks they agree):

| Figure | Its number | Good is |
| --- | --- | --- |
| Government Approval (`appr`) | 3 to 97%, mostly Happiness and clean government | higher (gold on Most) |
| Public Debt (`debt`) | 2 to 240% of the economy: taxes, corruption and the welfare budget against Prosperity; an Oil Fund lowers it; the debt a tax raise still leaves (`n.txb`) adds to it | lower |
| Inflation (`infl`) | 0.2 to 25%: an economy far from the middle, and corruption; price caps and a cashless economy lower it | lower |
| Unemployment (`unemp`) | 1 to 30% (the census estimate): a state-run or poor economy; a minimum wage raises it, a tax above 70 lowers it | lower |
| Rule of Law (`law`) | 0 to 100: clean government, safety, political freedom | higher |
| Currency Prestige (`prest`) | 0 to 100: the Bureau of Exchange's daily rating (`fx/{region}`); a member of a currency union has its issuer's; 50 until a currency is rated | higher |

A figure's number keeps to its range (`ppMax`; the stats 0 to 100) and the page writes a % after Approval, Debt,
Inflation and Unemployment (`PP_UNIT`). The server works out both sides' numbers for every match (`numsOf`: the save,
and the region's `fx` record, kept an hour), and the page shows the player's own as the server read them (`ppState`
`fig`). Computer nations have their own budget (the game's `npcBudget`) and their currencies' ratings. A figure the
server did not give (an older record) is worked out from the stats alone. The automatic defence weighs a figure by its
share of its range (`ppStrength`), and sudden death draws from the whole deck.

Each figure took the place of one card in one theme, the card it overlapped most or a card several themes shared:
Soundest Coin (Strongest Currencies) for the Treasury's Deepest Pockets, Most Popular Consuls (Most Popular
Governments) for the Forum's Honest Senators, Games on Credit (Deepest in Debt) for Bread and Games' Rowdiest Streets,
Fairest Courts (Strongest Rule of Law) for Law and Order's Honest Magistrates, Shuttered Workshops (Most Jobless) for the
Plague Year's Gloomiest Streets and Dearest Prices (Highest Inflation) for the Market's Richest Merchants. Every hand
still keeps its rule (a gold card, one or two red, a purple), and Saturnalia (the Emperor's Court on its other faces) is
untouched. Those six themes are at version 2 (`v`): a defence chosen for them before (› Defence in every theme) is set
aside. The replay (› The replay) after the change: Bread and Games and the Plague Year sort nations less sharply, and
the ten best of each standard theme are 88 nations, against 83 before.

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

## Themes

The owner, 20 December 2026: "Give each battle a theme, the cards closely match that theme", then "Build all" (ideas 1
to 31). A theme is five cards of the deck under names of the theme's own; the card keeps its stat, which is shown in
small print with ▲ (the higher number wins), ▼ (the lower) or ◆ (the nearest 50), so nobody has to learn a second set of rules
(`PP_THEMES`, `ppThemeCard`, `ppThemeCards`). Twelve standard themes (`PP_STD`), Saturnalia, two rare draws, and the three of the middle way (`PP_MIDS`, › The middle):

| Theme | Its line | Its cards (the stat) |
| --- | --- | --- |
| The Treasury | Count your coin. | Fullest Coffers (Richest Citizens), Freest Markets (Most Free-Market), Lightest Taxes (Lowest Taxes), Widest Gap (Most Unequal Incomes), Soundest Coin (Strongest Currencies) |
| The Forum | Speak, and be counted. | Freest Speech (Most Liberal), Boldest Reformers (Most Progressive), Most Popular Consuls (Most Popular Governments), Secular Senate (Most Secular), Fewest Votes (Least Democratic) |
| The Legion | Shields up. | Largest Legions (Most Militaristic), Best Siege Engines (Most Advanced), Fullest War Chest (Highest Taxes), Fittest Recruits (Healthiest Citizens), Bandits on the Roads (Most Dangerous Streets) |
| The Academy | Mind your sums. | Best Engineers (Most Advanced), Finest Poets (Most Cultured), Strangest Philosophers (Weirdest), Freest Thinkers (Most Secular), The Dunce’s Bench (Least Schooled) |
| The Grand Tour | Pack light. | Most Visited (Top Tourist Destinations), Grandest Monuments (Most Cultured), Safest Roads (Safest Streets), Oddest Customs (Weirdest), Smokiest Cities (Most Polluting) |
| The Temple | Light the incense. | Most Devout (Most Devout), Oldest Ways (Most Conservative), Merriest Feasts (Most Cheerful Citizens), Finest Temples (Most Cultured), Fewest Freedoms (Fewest Civil Rights) |
| Bread and Games | The crowd is watching. | Loudest Crowds (Most Cheerful Citizens), Biggest Games (Top Tourist Destinations), Cheapest Bread (Lowest Taxes), Games on Credit (Deepest in Debt), Caesar’s Word Is Law (Least Democratic) |
| The Green Earth | Mind the olive groves. | Greenest Land (Greenest Nations), Healthiest People (Healthiest Citizens), Cleverest Inventions (Most Advanced), Common Lands (Most State-Run), Simplest Living (Poorest Citizens) |
| Law and Order | All rise. | Fewest Thieves (Lowest Crime Rates), Safest Streets (Safest Streets), Fairest Courts (Strongest Rule of Law), Strongest Watch (Most Militaristic), Iron Rule (Fewest Civil Rights) |
| The Plague Year | Wash your hands. | Best Physicians (Most Advanced), Wisest Scholars (Smartest Citizens), Most Prayers (Most Devout), Sickest Citizens (Sickest Citizens), Shuttered Workshops (Most Jobless) |
| The Emperor’s Court | Bow low. | Richest Court (Richest Citizens), Grandest Army (Most Militaristic), Oldest Traditions (Most Conservative), No Elections (Least Democratic), Most Bribes (Most Corrupt Governments) |
| The Market | Everything has a price. | Busiest Ports (Top Tourist Destinations), Freest Trade (Most Free-Market), Dearest Prices (Highest Inflation), Strangest Wares (Weirdest), Smugglers’ Coves (Highest Crime Rates) |
| Saturnalia (17–23 Dec) | Io Saturnalia! The world is upside down. | Everyone Votes (Most Democratic), Honest Courtiers (Cleanest Governments), Swords Laid Down (Most Pacifist), Newest Customs (Most Progressive), Masters Serve at Table (Poorest Citizens) |
| A Golden Age (rare) | Everything shines. | Fullest Granaries (Richest Citizens), Longest Lives (Healthiest Citizens), Greatest Minds (Smartest Citizens), Finest Arts (Most Cultured), Happiest Days (Most Cheerful Citizens) |
| A Dark Age (rare) | Win the worst of it. | Lawless Roads (Highest Crime Rates), Rotten Rulers (Most Corrupt Governments), Plague in the Streets (Sickest Citizens), Lost Learning (Least Schooled), Burning Forests (Most Polluting) |
| The Golden Mean | Nothing in excess. | Comfortably Off (Neither Rich nor Poor), Temple on Feast Days (Moderately Devout), Old Ways, New Sandals (Middle of the Road), A Fair Share (Middling Taxes), Cannot Complain (Neither Glad nor Gloomy) |
| The Fence | On the one hand… | Half State, Half Market (Most Mixed Economies), A Foot in Both Camps (Middle of the Road), One Spear Between Two (Moderately Armed), A Vote Now and Then (Half Democratic), Neither High nor Low (Middling Taxes) |
| The Subura | An ordinary street in Rome. | Rent Paid, Just (Neither Rich nor Poor), Taxes Grumbled At (Middling Taxes), Nothing to See Here (Most Ordinary), Merriest Taverns (Most Cheerful Citizens), Lightest Fingers (Highest Crime Rates) |

Every theme has its own emblem, two colours (`tone`) for its band, frame and cards, and an opening line said when its
hand is dealt. Each mixes Most and Least cards and gold, red and purple edges, so no single kind of nation wins them all
(› The replay). The Golden Mean and the Fence are all blue: they are the middle's own.

### The middle

The owner, 24 December 2026: "add a way to do something for totally average nations, like add cards and themes for closest
to the middle". Most and Least cards reward a nation that stands out; one near 50 in everything had little to lay. Now:

- **Middle cards.** Each of the twenty stats has a third face (`PP_MID`, id `tax=`), won by the number **nearest 50**
  (`PP.MIDDLE`; the owner: "always 50", not the average of the nations playing), on either side of it (`ppOff`, `ppTake`).
  As far away as each other (45 and 55): nobody. A stat with no number counts as 50 here as everywhere (`ppVal`). The six figures have no Middle face: Inflation and
  Unemployment never come near the middle of their range, and a currency not rated yet counts as 50. The faces: Neither Free nor Bound (Civil Rights), Most Mixed Economies (Economic Freedom), Half Democratic (Political Freedom), Neither Rich nor Poor (Prosperity), Middling Incomes (Income Equality), Middling Health (Public Health), Average Marks (Education), Fairly Safe Streets (Safety), Average Crime Rates (Crime), Half Green (Eco-Friendliness), Moderately Devout (Religiousness), Middle of the Road (Social Conservatism), Neither Glad nor Gloomy (Happiness), Moderately Armed (Militarism), Average Corruption (Corruption), Middling Taxes (Income Tax), Middlebrow Culture (Culture), A Fair Few Tourists (Tourism), Neither Ahead nor Behind (Science & Technology), Averagely Odd (Weirdness).
- **Three themes** (`PP_MIDS`): the Golden Mean and the Fence have five Middle cards, the Subura two, with Most Ordinary, Most
  Cheerful Citizens and Highest Crime Rates. In a hand of Middle cards only, sudden death goes on with the other
  stats' Middle cards. They are none of the twelve: not in the cycle of the day, no region's home ground, never the Cup's
  theme, and not needed for the Polymath of the Arena or the Master of the Twelve.
- **Always one on offer** (`ppMidWay`): the fourth theme of every match, the three in turn by the day; the next one when it
  was the last theme played or is the theme of the day.
- **The Ides** (`ppIdes`): the 13th of the month, the 15th in March, May, July and October (UTC). The Golden Mean is the
  theme of the day, on a Sunday too; Saturnalia is never on one.
- **On the card**: a blue edge (`mid`), ◆ and "Middle wins", and a **target line** from 0 to 100 with the middle marked
  and the nation's number on it; in a match both numbers, the winner's lit, and how far each is from 50.
- **Bullseye** (`ppBull`): a number of exactly 50 on a Middle card shows a gold target instead of its mark. It pays no Seals; a match
  won with one is a feat (`bull`, › Achievements).
- **Laurels and titles** as in the other themes, 10, 25 and 50 wins: "the Master of the Golden Mean", "of the Fence" and "of
  the Subura" (`t-ppm-mean`, `t-ppm-fence`, `t-ppm-subura`; `game/parts/js/2026-12-30-par-pari-middle.js`). The nation keeps
  them with its feats, in `n.ppo.f` (`ppMidBits`), not in the twelve's `n.ppw` and `n.ppm`.

What it does (223 computer nations, `node tools/pp-theme-balance.mjs`): choosing the best of the four themes offered wins
78% of the matches, 74% with three. A new nation, whose stats all start near 50, is strong in these themes until its
edicts pull it away from the middle.

#### The most average nation

The board **Most average** (`ppBoard/avg`) has the 25 nations (`PP.BOARD_A`) of the season whose twenty stats lie nearest 50,
the first of them as **the Most Average Nation in the World** ("98.8% average"). How average a nation is (`ppAverage`, `av` on its ladder record,
written with `v`): 100 less twice the mean distance of its twenty stats from 50, so 100 with 50 in everything and 0 with
every stat at an end. Two decimals are kept and one is shown. The figures do not count, and computer nations are not on it.

### The four themes offered

**Find a match** turns over four themes (`ppOffer`), drawn when the page asks (`ppState`) and again after each match,
the same for a nation the whole day until it plays (seeded by the nation, the UTC day and its matches that day):

1. **The theme of the day** (`ppDayTheme`), the same for everyone: twelve days in a cycle, never the Cup's theme on the
   day before or after Sunday. **On Sunday it is the Cup's theme** (› The Regional Cup), and from 17 to 23 December it
   is **Saturnalia** (`ppSaturnalia`). On the Ides it is the Golden Mean (› The middle).
2. **The nation's home ground** (`ppHome`): each region has a theme of its own, as it is played there:

| Theme | Home ground of |
| --- | --- |
| The Treasury | gilded, hollow, peacockhills, turquoise |
| The Forum | meridian, terra, windward |
| The Legion | frostmarch, ironsteppe, jaguarhighlands, stormwrack |
| The Academy | australice, birchlands, cloudspine, condorheights |
| The Grand Tour | coralreach, driftlands, mistral, redoutback, sardinecoast |
| The Temple | cedarshore, jadeterraces, silentmoors |
| Bread and Games | cypressbayou, emberisles, rumcays |
| The Green Earth | acaciaplains, fernlands, longvalley, verdantbasin, wildwood |
| Law and Order | forbidden, highcrags, northernpale, thornwood |
| The Plague Year | ashen, greywater |
| The Emperor’s Court | obsidianrim, scatteredcrown, storiedrealms, sunkenkingdoms |
| The Market | ambershallows, inlandseas, lanterncoast, saffron, vanillacoast |

3. **One the Lot draws** from the twelve, or, one time in 25 each (`PP.AGES`, 4%), **A Golden Age** or **A Dark Age**.
4. **One of the middle way** (› The middle).

The theme of the nation's last match (`lt`) is never offered again, and no theme twice: when the theme of the day or the
home ground is the last one played, or the home ground is the theme of the day, the Lot draws one more instead. The player chooses one of the four; the nation it meets defends in it. A page that sends
no theme (an older game) plays the first, the theme of the day. A theme not offered is refused (`pp_theme`).

### Defence in every theme

A nation sets its defence per theme (`ppDefend {th, p}`), kept in `ppHand/{uid}` `{f: {theme: [i, j]}, fz: {theme: the
version of its cards it was chosen for}, t}`. A defence chosen for an older version of a theme's cards (`PP_THEME` `v`;
none kept: 1) is set aside: its two strongest play, `ppState` names it in `def.old`, and the page says "The cards of
this theme have changed" until it is chosen again (› The figures). A theme
without a choice defends with its two strongest cards there (`ppAuto`), so a nation is never without a defence. The
page lists the eighteen themes (**Your defence in every theme**), each with its two cards and **Choose**; **Back to your
strongest** removes a choice (`p: null`).

### Laurels, masters and the Polymath of the Arena

The ladder record counts every match by theme (`tr: {theme: [won, lost, drawn]}`, attacks and defences, kept for good)
and this week's (`tq: {theme: [week, won, lost, drawn]}`). **Laurels** at 10, 25 and 50 wins in a theme (`PP.MASTER`,
`ppMastery`): bronze, silver and gold. Gold makes the nation **Master of the theme**, a title for Customise (`t-ppm-{theme}`,
"the Master of the Legion"; the twelve standard themes, and the middle way's three). **Polymath of the Arena** (achievement `odd-pppolymath`; the game's other Polymath is a Rules at Work achievement) is a win in each of
the twelve. The game keeps them on the nation as bits in `PP_STD`'s order (`n.ppw`: themes won, `n.ppm`: themes
mastered; `game/parts/js/2026-12-22-par-pari-themes.js`): the page passes the record's `tr` after each read
(`pptSync`), and a save keeps only the bits the ladder record has earned (`ppThemeKeep` in `functions/civic.js`), as the
crates are kept. The record page shows the best and worst theme (of those decided at least three times,
`ppBestWorstTheme`), the laurels, the Polymath of the Arena's count and a table of every theme played.

### The replay

`node tools/pp-theme-balance.mjs` plays every computer nation of every region (254 in 45 regions) against every other
in every theme, both sides laying their two strongest cards, and writes `docs/par-pari-balance.md`: how often the
attacker wins, how lopsided each theme is, the kind of nation each favours, what choosing the theme is worth, and the
home grounds. Run it after changing a theme's cards and before a season.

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
| Marble, Lapis, Gold, Porphyry | Vellum III (600) |

So a strong nation skips one or two groups. Won, lost, drawn, the run, the shield and the highest Seals start again;
`ls` keeps how the last season played ended (`{k, g, s, w, l, d}`), shown on the page. A nation that sits a season out
is placed again for each season it missed, so it slides on down. Nothing runs at the turn of a season: a record is
carried into the new season (`ppRoll`) the first time the server reads it, when the nation opens the page (`ppState`,
written once), plays, or is met. For a season's first 14 days the matching also looks among the records not yet carried
over (`ss` = the last season, index `ss, k`), because they are still filed under last season's group; any older record
is asleep. Rewards for a season come in part 2.

## Groups and Seals

| Group | Seals in the preseason | Seals from Season I | Divisions |
| --- | --- | --- | --- |
| Paper | 0-299 | 0-449 | III, II, I (100 Seals each; 150 from Season I) |
| Parchment | 300-599 | 450-899 | III, II, I |
| Vellum | 600-899 | 900-1,349 | III, II, I |
| Bronze | 900-1,199 | 1,350-1,799 | III, II, I |
| Marble | 1,200-1,499 | 1,800-2,249 | III, II, I |
| Lapis | 1,500-1,799 | 2,250-2,699 | III, II, I |
| Gold | 1,800-2,099 | 2,700-3,149 | III, II, I |
| Porphyry | 2,100 and up | 3,150 and up | none (part 2: the top 50 only) |

Every nation starts in Paper III with 0 Seals (`ppGroup`).

### Longer ladders from Season I

The owner, 26 December 2026: "add more seals needed per ladder, 50% each ladder", every ladder 450, "but only from S1". So a
group takes 300 Seals in the preseason and 450 from Season I (28 January 2027) on, 150 a division (`ppDiv(season)`,
`ppGroupSeals(season)`).

- **Nothing is carried over.** The preseason keeps its ladder to its last minute, and the turn of a season places every nation
  again anyway (`ppPlace`): Vellum III is 900 Seals in Season I. Nobody's Seals change before that.
- **A record's Seals count on the ladder of its own season** (`ss`). Whatever makes a rank of Seals is told the season:
  `ppGroup(seals, season)`, `ppToNext`, `ppRung`, `ppPotOpen`; `ppGroupOf(record)` reads it from the record. One left out
  would count as the preseason, so `test/par-pari-season-ladder.test.mjs` fails on a call without it.
- **The page** gets the season with the nation's standing (`me.ss`) and with each row of a board (`ss`), and takes a match's
  from its time. The preseason panel and How it works tell the players.
- **What a match pays stays as it was**: a win about 24 Seals, a loss about 18, the Pot 50 at most, and the gaps of a challenge,
  an upset and the Giant Killer. From Vellum III, where the strongest start, Porphyry is 2,250 Seals away instead of 1,500.

### Lapis joins the ladder

The owner, 24 December 2026: "lets add 1 more ladder between gold and marble", then "Lapis now", with "Rank goes live in the
preseason, 1,500+ gets +300 Seals; rewards follow". Until then there were seven groups: Gold began at 1,500 Seals and
Porphyry at 1,800. Lapis took 1,500 to 1,799, and the two above it moved up by 300.

The Seals in this part are the preseason's.

- **Nobody loses a rank.** A nation at 1,500 Seals or more is given 300 more, once, so Gold II stays Gold II and Porphyry
  stays Porphyry, as far from the next rank as before. Below 1,500 nothing changes. Lapis is empty at first: nations climb
  into it from Marble.
- **How:** `ppLapisUp(record)` in the rules carries a ladder record over: its Seals, the season's highest and the last
  season's from 1,500 up get 300 more, and the groups it notes by number (`g`, `top`, `c1`, `ls.g`) move up one from Gold on.
  `gv: 1` marks a record that is on the ladder of eight; one with it is left as it is. The server reads **every** ladder
  record through it (`ladderOf` in `functions/parpari.js`; the save and the Shop too), and `ppRecord` writes the mark.
- **Once, for everyone:** the matching, the ranking and the boards ask the database for a group or for Seals, so the first
  Par Pari op after the deploy carries every record at 1,500 or more, or that was once in Gold, over (`lapisCarry`): each in
  a transaction of its own, once for each database, noted in `ppStat/lapis` `{t, n}`. If it fails, the op goes on, and the
  next one tries again.
- **The lists of ranks** (`rr`, `rc`, `n.pprk`, the Shop's `prc`) have four numbers since then. A list of three or fewer is
  from before: its ranks from Gold III (15) on are read three higher (`ppRungs`, `pruRanks` in the game).
- **The page** gets the ranks as `rk` and `ck` (they were `rr` and `rc`), so a game still open from before Lapis, which would
  read Gold's new numbers as Porphyry, reads none until it is loaded again.
- **The achievements** keep their own count of the groups, without Lapis (`g` in `n.ppo`, `PP_HO_TOP`): every nation's save
  holds it so. The staff's counters are kept by the group's name (`gk`), and the days before by number (`ppStatGroups`).
- **Its rewards** came with it (the owner: "Rewards first"), on the sea and the colour of the stone: *the Sea Battle* crate in
  Season I and *the Full Moon* in Season II, a reward for each of its three ranks in every season (Season I's Flooded Arena
  moved there from Gold II, which has a stamp instead), the Club's beside them, nine Card Studio pieces and the achievement
  **Set in Lapis**. It has a bit of its own in `f` (`PP_HO_LAPIS`, 8192), as `g` cannot count it.
- **A nation above Lapis on the day it came** has passed its ranks too: the free rewards come by themselves the next time it
  opens Par Pari (`rr`), and a Club member's with the next look at the Shop's status, or its next rank-up. `ppClubOld(prc)` knows
  such an account by its list of three seasons with Gold or more in it; filled once, the list has four.
- Old matches and lines of the chat keep the name of the group they were played in.

- **A win** pays 24 Seals, one more for every 25 the opponent has above you, one less for every 25 below (16 to 32).
- **A loss** costs 18 Seals, one more for every 25 you have above the opponent, one less for every 25 below (10 to 26).
- **A draw** changes nothing.
- **Wins in a row** fill the Pot, below Gold (› The Pot).
- **Comeback:** after three attacks lost in a row (`PP.COME_FROM`), the next one won pays `PP.COME_BONUS` (10) Seals more, in every group
  (› The Pot).
- **First win of the day:** the first match a nation wins by attacking each UTC day pays `PP.FIRST_WIN` (10) Seals more,
  against a computer nation too (the half is taken before the bonus). A defence held is not one. The record keeps the day
  (`fw`); the page shows it waiting or won, and the result says it.
- **Paper floor:** Seals never go below 0.
- **Promotion shield:** for three matches after moving up a group, a loss cannot take you back below it.
- **Away cushion:** a nation that loses a defence loses half; a defence won pays 5.
- **Computer nations** pay and cost half.
- **Guests** climb as far as anyone, to Porphyry. Until 26 December 2026 a guest nation stopped at 899 Seals, the top of Vellum: its
  wins paid nothing there and its Pot could not be cashed in, which no page said (VIT-JJ6NG). The owner: "guests can go all
  the way to the last ladder, so remove that limit".

### The Pot

The owner, 23 December 2026, chose ideas 207, 211 and 216 for wins in a row, "max 50 seals", and the purple urn for its
picture. It takes the place of the flat +5 from the third win in a row, which no page ever told the player about.

Every attack won in a row puts more Seals in the nation's **Pot** than the one before (`PP.POT_STEP`, `ppPotAdd`):

| Win in a row | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Goes in | 2 | 4 | 6 | 8 | 10 | 12 | 8 |
| In the Pot | 2 | 6 | 12 | 20 | 30 | 42 | 50, full |

- **Cash in** (`ppCash`, `ppCashIn`) at any moment between two matches: the Seals in the Pot become the nation's own, and
  the steps start again at 2. The run of wins itself (`st`, its record and its achievements) goes on.
- **An attack lost** empties it. A draw, and a defence won or lost, leaves it alone.
- **Full** at `PP.POT_MAX` (50): it pays itself out with the match, and starts again empty.
- **Below Gold only**, as the +5 was (`ppPotOpen`). A nation that reaches Gold with Seals in its Pot can still cash them in, or
  lose them.
- **A computer nation** beaten fills it by the whole step: the half is for the win itself, as with the first win of the day.
- **A challenge** below pays its share into the Pot too; a win that pays nothing puts nothing in, and leaves the Pot and the
  comeback as they were.
- **A new season** empties it, and starts the run and the losses in a row again (`ppRoll`). The page warns on the season's last day.
- A promotion by cashing in counts as one in a match: the shield, the rank-up reward, the shout-out in the region. The
  draw of the group left behind goes (`ppHand.dr`).

**The comeback.** `lr` counts the attacks lost in a row; a draw or a defence leaves it as it is. An attack won that pays Seals ends it. At three or more the
page shows *Comeback +10 Seals waiting*, and the card of the nation drawn says it is in what a win pays. Like the first win of
the day it is not halved against a computer nation.

**On the page.** The player's panel has the Pot with its picture, what is in it, what the next win puts in and **Cash in**; the card of the nation
drawn and the challenge say what a win puts in; the result says how many were won in a row and what the match did to the Pot, with
**Cash in** beside Next match. The picture (`potSvg` in `game/lazy/parpari.js`) is an urn of porphyry and gold in eight steps, one for every
win in a row from empty to overflowing (`POT_AT`); an amount in between shows the step below it.

**What it pays.** For 25 attacks a day against level nations, a nation that wins half of them makes about 85 Seals a day without any
bonus, 101 with the old +5 and 110 with a Pot cashed in at the best moment (after one win); one that wins 60%: 190, 217 and 224
(after two); one that wins 74%: 337, 388 and 393 (after four). Always playing on for the full Pot pays less than that.

## Who you meet

One world ladder: every nation of every open region, in one pool (`ppLadder`). The Forbidden Reach and the regions still
coming soon are not in it. The server draws the opponent when you press **Find a match**:

- a nation in **your own group** (par pari), from any region;
- never one in **your own alliance**, never one you already met today (UTC), never one asleep (no match for 14 days);
- never one that has already defended **5** ranked matches today;
- not banned, hidden or under moderation, and in a region that is open.

When nobody fits, a **computer nation** from any open region stands in (the 208 of `functions/civic-data.json`), with
its own stats, at half the Seals. Twenty-two of them play above their own stats:

### The tougher computer nations

The owner, 23 December 2026: ten computer nations "a tiny bit" harder to beat, and two larger ones more; then "10 more
that are even hard to beat, like 55-60% win rate". On the two lists (`PP_TOUGH` and `PP_HARD`,
`functions/parpari-npcs.js`) every stat of a nation is that many points better: higher, and Crime and Corruption lower,
never past 1 or 99, so every card can still be won from it. The six figures follow from those stats, but
for Currency Prestige, which stays as rated. It counts in Par Pari only: on the map, in the rankings and at the Bureau of
Exchange they keep their own numbers, so a card can show a number up to 14 points off the nation's page.

| Points | Computer nations |
|---|---|
| 8 | Vagonar (Iron Steppe), Lumhara (Lantern Coast) |
| 4 | Cardamar, Handelmond, Brimvik, Penvarrow, Apaisance, Wendsey, Calvessa, Denarra, Tickenhorn, Hallowdeep |

The hard ones, each with the points that bring it to about 57% of its matches won:

| Points | Computer nations |
|---|---|
| 14 | Eibenhain, Kettlethwaite |
| 13 | Solfatar |
| 12 | Mallowdene, Pelumoa, Saaveri |
| 9 | Lucanto, Hyalona |
| 8 | Oolanth |
| 4 | Ilmavari |

On a Middle card, better is nearer 50: there they stand so many points nearer the middle instead (`PP_MIDWAY`, 1 to 14, each
nation's own), so that each wins about as often against a nation with four themes to choose from as it did against one with
three. Vagonar, Lumhara and Wendsey have no such points: average in most things, they win about half their matches as it is.

Every one of the 22 is from another region. The shares are counted against every computer nation, each playing the best of
the themes offered and its two strongest cards (`test/par-pari-npcs.test.mjs`, `SHOW=1` prints them). With three themes offered, of
the first list, the ten win about 4 to 6 more matches in a hundred than before, Lumhara about 8 (40 to 48) and Vagonar
about 13 (24 to 37). The average computer nation wins 33 with its own stats. Karvesk, the largest of all, is on neither
list: its stats are so far apart that 8 points win it only about 5 more. The Forbidden Reach's own computer nations are
on neither.

### The draw and the free swap

The owner, 21 December 2026: "allow one free swap of the nations card, randomly choose 1 between 5 randomly drawn
ones". **Find a match** draws `PP.DRAW` (5) nations the matching may put against the player, from a random point in
their group, and deals them face down in a fan. The Lot turns one over (`ppDrawTurn`): the nation the next match is
played against. Its card rises beside the fan before the theme is chosen: its flag, name, region, group and Seals, its
season (won, lost, drawn), its own card back, and what a win and a loss would do to the player (`ppSettle`, the first
win of the day and a comeback in it, and what a win puts in the Pot). Its numbers stay hidden until the cards turn.

- **One free swap** a match (`PP.SWAPS`): the Lot turns over another of the five in its place. The first stays in the
  fan face up, greyed and stamped *Swapped*. There is no paid swap (the Club and the Shop sell no Par Pari advantage).
- **Computer nations** fill only the places the group cannot: with three nations to meet, two of the five are computer
  nations. The Lot turns over a player's nation before a computer nation, at the draw and at the swap.
- **Kept** (`ppHand/{uid}.dr`) for the UTC day and the match it was drawn for (`dn`): reloading the page, or pressing
  Find a match again, shows the same draw and the swap as it was; so does saving a defence (`ppDefend` writes only `f`
  and `t`). Playing a match, a challenge included, lets it lapse.
- **Play** sends only the theme and the two cards: the server plays the nation turned over. If it can no longer be met
  when Play is pressed (it has defended twelve times since, say), another player's nation of the draw stands in, then the
  matching as ever, and the result says so ("Brimvik could no longer be met …: Bland stood in.").
- A **challenge** (› Ladders) picks its nation from the ladder and needs no draw.

Or the player picks the nation: a **challenge** from their ladder's ranking (› Ladders), under the same rules
(`ppMeetWhy` says which one a nation breaks), and never a computer nation in its place. A **revenge** (› Revenge) and a
**friendly match** (› Friendly matches) pick theirs too, by rules of their own.

### Limits

- A nation a day old may play (`PP.AGE`), a guest nation too.
- **25 ranked matches a day** (UTC, `PP.TICKETS`; the owner, 21 December 2026, was 10); defences do not count.
- **25 more at 12:00 UTC** (`PP.TOPUP`, `PP.TOPUP_AT`; the owner, 21 December 2026: "add 10 extra matches to Par Pari
  every day at 12:00 UTC, the max is still 25, so more won't go over it"; 23 December 2026: 25 instead of 10), never more
  than 25 left at once (`ppTickets`): every nation has 25 at noon, whatever it played in the morning, so at most 50 on
  one day. 00:00 UTC gives all 25 back as before. The nations met today (`mt`) are kept for all of them: 50 attacks and
  12 defences. The record counts the day's attacks (`dn`) and those played from noon on (`dp`).
  The page's *Today* says when more come ("+25 at 12:00 UTC", `ppMoreAt`), and reads the state again at that moment.
- **12 ranked matches defended a day** (`PP.ATTACKS`; 23 December 2026, idea 94, was 5). When every nation played its 50
  attacks, five defences each let at most one match in ten be against a player's nation; twelve let about one in four.
  The rest are against computer nations, at half the Seals.
- The server decides every match from both nations' saved records. Nothing the page sends but the two picks counts.

## Ladders

The owner, 20 December 2026: "add a ranking per ladder, you open your place but you can move between ladders to see,
challenging players above you gives a bonus in seals, lower than you gives less to even zero". A ladder is a group
(Paper to Porphyry).

**The ranking.** The **Your ladder** button, and the Boards' **Ladders** tab, show every nation of a group this season,
the most Seals first, with its place, flag, region, division, Seals and results. The player's own ladder opens at
their own row, in the middle of the screen, with the `PP.RANK_UP` (10) nations above it; a row of the eight groups moves
to any other ladder, which opens at its top. **Show the nations above** and **Show more** read a page of `PP.RANK` (25)
more at a time; **Your place** goes back. Equal Seals share a place (`ppRankPlaces`). A ladder read is kept a minute,
and read again after a match. The ranking comes from the server (`ppRank`), not from a board: the boards stop at their
top, a ladder does not.

**Challenges.** On their own ladder every other nation has a **Challenge** button, with what a win and a loss would
change: "+35 or −17". It sends the player to the four themes with the challenge over them ("Your challenge: Tops,
2nd in Paper, 35 Seals above you…"); they choose a theme and two cards and press **Challenge**, and the match is played
against that nation (`ppPlay` with `foe`). A challenge is a ranked match like any other: one of the day's 25, never
against a nation the matching could not put against them (› Who you meet: their alliance, one met today, one asleep,
one that has defended twelve times today, one played in a friendly match today or yesterday), and the row says why instead
of a button ("Your ally", "Met today", "Away", "Defended enough today", "Recent friendly"). What a challenge **won** pays (`ppChallenge`, in `ppSettle` with `ch`):

| The nation challenged | A win pays |
| --- | --- |
| above the player | the win, plus **a Seal for every `PP.CH_STEP` (10) Seals it stands above**, at most `PP.CH_MAX` (10): the challenge bonus |
| level, or under 10 Seals below | the win |
| 10 or more Seals below | **a tenth less for every 10 Seals** below: 50 below pays half |
| 100 or more Seals below | **nothing** |

The share is taken on the whole win, the first win of the day with it; a challenge that pays nothing leaves the first
win of the day still to come. A win far below still counts as a win (results, a run of wins). A loss costs what it
always does, and the nation challenged gains or loses what any defence does. The match, the player's list ("You
challenged Tops: won", "Boss challenged you: held"), the result ("Challenge bonus: +3 Seals in that") and the Par Pari
chat ("A challenge") say it was one.

### Revenge

The owner's pick of 23 December 2026 (idea 46). **Once a UTC day** a nation may take revenge on a nation of a player that
beat it, at its defence or against it, in the last seven days (`PP.REVENGE_FOR`). The player's list has a **Revenge**
button beside every match that may be avenged (`av`), and so has the result of a match just lost; it puts the nation over
the four themes of the next match ("Your revenge: Tops. It beat you 3–1 in the Legion."). `ppPlay` with `rv`, the id of
the match lost, plays it: the server reads the nation from that match.

- **A ranked match like any other**: one of the day's matches, in one of the four themes offered, with the Seals of any
  match (`ppGain`, `ppLoss`; no challenge bonus and no share taken off), the Pot, the Cup and the achievements.
- **It may meet a nation it already met today**, and one that has moved to another group since (`ppMeetWhy` with `rv`).
  Everything else holds: never an ally, one asleep, one that has defended enough today, or one played in a friendly match
  today or yesterday.
- **The whole seven days can be reached.** The list holds the last twenty matches, and a busy nation plays that many in an
  hour. When it does not go back seven days (`ppState` `older`) and today's revenge is still to be taken, **Show older
  losses** stands under it: `ppLost` reads on from there, a hundred matches at a time, and answers with up to twenty that may still
  be avenged. They stay on the page while the list is read again, and are let go when a revenge has been taken.
- **Each match is avenged once** (`rvm`, the matches avenged; `rvd`, the UTC day of the last revenge; `ppRevengeWhy`). A
  revenge lost is a match lost: it can be avenged the next day.
- The match says it was one (`rv: 1`): "Your revenge on Tops: won", "Boss sought revenge on you: held", and "A revenge" in
  the Par Pari chat.

### Friendly matches

The owner's pick of 23 December 2026 (idea 32). A friendly match is played against **any player's nation**: an ally, one
of another group or region, one met today, one that never played Par Pari. **Friendly** stands beside every nation of every
ladder and of the alliance's board, **Friendly match** on a past match ("See the cards"), and **Par Pari friendly** on
another nation's page.

- **Any of the twelve themes** (`PP_STD`; not Saturnalia and the ages), and two of its five cards. The other nation's
  defence in that theme and the Lot play as in a ranked match.
- **Nothing counts** (`ppFriendly`): no Seals, none of the day's 25, neither ladder record, no Pot, Cup, laurel or
  achievement, no line in the Par Pari chat, no report while away. The draw of the next ranked match stays as it was.
  Both nations have it in their list ("Friendly against Tops: won", "Boss played you a friendly: lost"), with *no Seals*.
- **`PP.FRIENDLY` (10) a UTC day**, counted on the server (`ppHand.fm`); the nation played needs to do nothing.
- **It shows the other nation's numbers**, so that nation cannot be met in a ranked match for the rest of the day (UTC) or
  the day after (`ppMeetWhy` "friend", `ppFriendsOut`), a revenge neither: with the day alone, a friendly just before
  midnight would show a defence to attack just after it; and the nation turned over for the next ranked match cannot be played in a
  friendly one first ("next").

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
match and when the week has turned. The server counts them on the ladder (Firestore `count()`, up to 27 queries, no documents
read) and answers `pos: {wd, gp, rg, cards, av, al?}`, each `[place, of how many]`:

- `wd`: in the world, this season; `gp`: in the nation's group; `rg`: in its region;
- `av`: `{v, p}`, how average its stats are and its place on that (› The most average nation);
- `cards`: on each card of the four themes offered, in its group, among the nations of the group this season, by the
  numbers their record holds (`v`: the twenty stats and the six figures, `vd` the UTC day they are of, written by every match and by
  `ppState` once a day);
- `al`: its alliance's members on the ladder (up to 50), when it is in one.

Equal Seals (or strengths) share the better place. The nation itself is counted once, whether or not it has a record
yet. A place of one ("1st of 1") is not shown. The standing shows "12th of 340 in Bronze · 1,203rd of 9,800 in the world ·
3rd of 31 in Meridian Reach"; each card shows its place in the group above its place in the region.

## Boards

The **Boards** button on the page opens ten boards:

| Board | What | Record |
| --- | --- | --- |
| The world | the 100 nations with the most Seals this season (`PP.BOARD`) | `ppBoard/world` |
| Ladders | the whole of any group, the nation's own opened at its own row, with challenges (› Ladders) | none: `ppRank` |
| The region | the region's best 25 (`PP.BOARD_R`) | `ppBoard/r-{region}` |
| Your alliance | its members on the ladder (from the places) | none: `pos.al` |
| Today's theme | the best 10 of a group this season on each card of the theme of the day (`PP.BOARD_C`), by its number (on a Middle card the nearest 50, from both sides) | `ppBoard/c-{group}` `{w, d, th, t, g, hand, cards}` |
| Themes | the 10 nations with the most wins in a theme this week (`PP.BOARD_T`), any theme chosen by its chip | `ppBoard/themes` `{w, t, cup, th: {theme: rows with tw}}` |
| Most average | the 25 nations whose stats lie nearest 50, this season (› The most average nation) | `ppBoard/avg` `{k, w, t, rows with av}` |
| Regional Cup | this week's table and last week's winner | `ppBoard/cup` |
| Hall of Champions | the last six seasons' champions and the weekly Cup winners | `ppHall/s{season}`, `ppHall/cups` |
| Records | the longest runs of wins, the most attacks won in a day and the biggest upsets, for good (› Records) | `ppBoard/records` `{t, run, day, upset}` |

The boards (all but the ladders) are records of their own, rebuilt by `ppBoardTick` on `homeLive`'s five-minute tick (`functions/home-live.js`):
the world and the groups' tops (`ppBoard/groups`, the top `PP.BOARD_G` of each, kept for the server's own use) every run; the regions, today's theme, the themes, the most average and the records every quarter of an hour, or when the
day, the week or the season has turned (`ppBoard/meta`); the Cup every run. The themes' board reads `tk.{theme}` (this
week's wins as `week × 1000 + wins`, `ppThemeTk`), so last week's wins never count. A player opening a board reads one document, not the ladder; the
page keeps it two minutes. A row is `{u, nm, rg, fk?, s, g, w, l, d, v?}` (`v`: a Season I Victor, who wears the
laurel), plus `h` (the nation's number on the card) on today's theme, and `tw: [won, lost, drawn]` this week on the
themes' board. A
nation that has not played this season is on no board. The Forbidden Reach and the regions still coming soon have
none.

### The Hall of Champions

When a season ends (the preseason too, at Season I), the next run keeps its champions in `ppHall/s{season}`:
`{k, t, top: the 10 with the most Seals (PP.HALL), rg: {region: its best}, us: [uids]}`, from the records still in that
season and those carried on (`ls`). It tells the champion in the Par Pari chat, and
under it each region's best, five to a line (`ppBestLines`, `PP_BESTS`). Once only (`ppBoard/meta.hd`).

### The Porphyry awards

The owner's choice of 29 December 2026. When a season ends, the preseason too (so first on 28 January 2027, then every
month), the ten best nations of the Porphyry ladder win an award by their place (`PP_AWARD`, `ppAward(place)`):

| Place | Goods | Iron | Timber | Also |
|---|---|---|---|---|
| 1 | 250 | 100 | 100 | a free pack from the Shop |
| 2 | 100 | 90 | 90 | 5 days of The Chancery Club |
| 3 | 50 | 80 | 80 | |
| 4 | 25 | 70 | 70 | |
| 5 | 10 | 60 | 60 | |
| 6 to 10 | | 50, 40, 30, 20, 10 | the same | |

- **Who** (`ppAwardPlaces`): the nations whose Seals at the season's end are in Porphyry (2,100 in the preseason, 3,150 from
  Season I), of the same list the Hall's champions come from. Fewer than ten there, fewer awards. Equal Seals share a place
  and its award, as on the ladder (1, 1, 3), so two level at the top win a free pack each and nobody the Club days.
- **When**: the run of `ppBoardTick` that writes the Hall, in the same batch and once only. The place goes on the winner's
  own ladder record, `aw: {season: place}` (`ppAwardsOf` cleans it; `ppRecord` carries it, as `ppPlay` writes the record
  whole), and on its row in the Hall (`aw`), where the board says what it won.
- **Goods, iron and timber** are added by the winner's own game (`game/parts/js/2026-12-31-porphyry-awards.js`, `ppaHear`),
  when it hears `aw` from the ladder record (the bell's read, every ten minutes) or from the page. What it hears before the
  nation's own save is read, or while a tab takes no change, is kept and added as soon as it can be. Once a season: `n.ppaw`
  `['season/place', …]`. Also above the storage limit (`xsMark`, `xsMax`), so a full store loses nothing. Told in the bell
  and a pop-up, unless Par Pari's notices are muted or off. A nation founded after the season ended gets nothing: the nation
  before it on that account won.
- **The Shop's part** is given by the server right after (`ppAwardShop`): the free pack as `shopPrize/{uid}.pk['pp-<season>']`,
  the Club days as `.d5['pp-<season>']`. What fails waits in `ppBoard/meta.aq` and is tried again at every run. Both are kept by
  the season's key, so nothing is given twice. The winner chooses the pack in the Shop: docs/shop.md, "A free pack won".
- **On the page** (the owner's wish: "next to the players rank with tiny icons and a hover with more info"): on the Porphyry
  ladder each of the first ten places has its award beside it as tiny icons (`awStrip`: goods, iron, timber, a gift for the
  free pack, a seal for the Club days), and the game's hover box says the amounts and when (`data-tip`; a tap or the
  keyboard's focus opens it too). The same icons stand beside the winners in the Hall and beside the player's own place in the
  standing. A line over the ladder opens the whole list, for a ladder with fewer than ten nations. Also a line in How it works
  and in How to play.

A removed or closed nation has no ladder record any more (`ppForget`), so it wins nothing.

## The Regional Cup

Every week the regions play for a Cup. Each ranked match between nations of two different regions counts for both
(computer nations do not): one played, and one won for the winner's region. The count is kept in eight shards,
`ppCup/{week}-{0…7}` `{w, r: {region: {p, w}}}`, written outside the match's transaction (`PP_CUP_SHARDS`), so a busy
week never waits on one document. **The Cup's theme** (`ppCupTheme(week)`, one of the twelve, shown on the page and
in `ppBoard/cup` `th`): a match between two regions in it counts `PP.CUP_X` (2) times, played and won, and on Sunday,
Cup day, it is everyone's theme of the day. The table (`ppCupTable`) ranks the regions with at least 10 such matches (`PP.CUP_MIN`)
by the share won, then the matches won, then the matches played; the others follow, out of the Cup.

When the week has turned, the next run names last week's winner once (`ppBoard/meta.cd`): it is kept in
`ppHall/cups` `{list: [{w, rg, p, ww}]}` (the last 52) and told in the Par Pari chat.

## Shout-outs

The server tells the Par Pari chat, beside every ranked match, what is worth a line of its own, as lines from Par Pari
(`sys: 'pps'`):

- **a promotion** to Vellum or above (`PP.SHOUT_G`), just after the match's line or when the Pot is cashed in: "Valoria
  (Mistral Sea) moved up to Vellum.";
- **the champion** of a season with **each region's best**, and **the Regional Cup**'s winner, from `ppBoardTick`.

No line of Par Pari's goes to a region's chat. Until 24 December 2026 promotions, a region's best and its Cup were told
there; the owner had them all moved: "move every par pari chat notification to the par pari chat itself, so region chats
wont have this anymore". The lines written there before then live out their 30 days with the server, and the game leaves
them out of a region's chat as it hears them (`rgcHear`), not drawn and not counted.

A line is `{a: 'parpari', nm: 'Par Pari', x, t, exp, st: 'admin', tm: true, sys: 'pps', k: 'up' | 'champ' | 'cup',
u?: the nation, m?: the match}`, with the id `pps` + the kind + the match (or season, or week), 20
characters (`shoutId`), so a line is written once. The game draws it as a line of its own with a laurel (a promotion,
the champions) or a star, and a way to Par Pari; it takes reactions and answers, and staff may remove it
(`game/parts/js/2026-12-20-par-pari-chat.js`, `ppShoutLine`). A closed account's shout-outs are removed with it, and
its name leaves the lines of each region's best (`ppForget`).

Upsets (a win over a nation 150 Seals or more above, `PP.UPSET`) were told in both nations' regions until 23 December
2026, when the owner had them taken out of the chats. An upset still counts for The
Underdog, the Records and the staff portal's page.

## Your record

The **Your record** button opens the nation's record of every season: matches played, won, lost and drawn, the win
rate, attacks won and defences held, its longest run, its best and worst card (of those decided at least three times),
its nemesis (the nation that has beaten it at least twice and more often than it beat it), the five nations it met
most, and every card it has played with how often it took, lost and drew it and how often it was its own pick. The
ladder record keeps them for good (they do not start again with a season):

- `xa`, `xd`: attacks and defences as `[won, lost, drawn]`; `bs`: the longest run of wins;
- `cs: {card id: [taken, lost, level, own pick]}`, every card in the matches, sudden death's included;
- `nb: {uid: {n: name, w, l, d, t}}`: the 30 nations met most (`PP.FOES`; a computer nation's id is `npc-…`);
- `tr`, `tq`, `lt`, `tk`: the record by theme, this week's, the last theme played and the themes' board key (› Themes);
- `fx`, `rb`: the feats and the regions beaten (› Achievements).

The record page also shows the Par Pari achievements (› Achievements).

## Achievements

The owner (21 December 2026): "add achievements to par pari, each rank should give achievements as well as losses,
wins, ties and some rare ones that are very hard to do". They are the game's own achievements, with its prestige and,
from Platinum up, its land credits, in a category of their own in the register, **Par Pari**, before Odd and secret
(`game/parts/js/2026-12-23-par-pari-achievements.js`). The two made before, the Polymath of the Arena and the Victor
of the First Games, join it; their ids (`odd-pppolymath`, `odd-ppvictor`) stay. Everything counts every season, attacks
and defences alike, unless it says otherwise.

| Family | Achievements (tier, goal) |
| --- | --- |
| The groups | **The Cards Turn** (Bronze, a first match: Paper), **Signed on Parchment** (Bronze), **Bound in Vellum** (Silver), **Struck in Bronze** (Silver), **Carved in Marble** (Gold), **Set in Lapis** (Gold), **Gold Leaf** (Platinum), **Clad in Porphyry** (Prismatic): the highest group ever reached |
| Won | **Tiro** (Bronze, 1), **The Crowd Takes Notice** (Bronze, 10), **Veteranus** (Silver, 50), **Primus Palus** (Gold, 100), **Hero of the Sand** (Gold, 250), **Rudiarius** (Platinum, 500), **Mille Victoriae** (Prismatic, 1,000) |
| Lost | **Pollice Verso** (Bronze, 1), **Dust Yourself Off** (Bronze, 10), **Sand in the Teeth** (Silver, 50), **Gracious in Defeat** (Silver, 100), **Morituri Te Salutant** (Gold, 250) |
| Drawn | **Par Pari Refertur** (Gold, 1), **Twice Alike** (Platinum, 2), **Mirror Image** (Prismatic, 3) |
| Defences held | **Hold the Gate** (Bronze, 1), **The Wall Holds** (Silver, 25), **Unbreached** (Gold, 100), **Keeper of the Gate** (Platinum, 250) |
| Runs (attacks won in a row, `bs`) | **Three in a Row** (Bronze, 3), **On a Roll** (Silver, 5), **Ten Without a Fall** (Gold, 10), **Twenty Unbeaten** (Platinum, 20), **The Crowd on Its Feet** (Prismatic, 30), **Invictus** (Obsidian, secret, 50) |
| Feats | **Sudden Death** (Bronze: a win in sudden death), **Five for Five** (Gold: 5–0), **The Underdog** (Gold: beat a nation `PP.UPSET`, 150, Seals above), **Giant Killer** (Platinum: `PP.GIANT`, 250, above), **From Behind** (Platinum: lose both your own picks and still win), **Dawn to Dusk** (Prismatic: all 25 of a day's matches won) |
| The world | **Far and Wide** (Silver, 5 regions), **Across the Seas** (Gold, 12), **Orbis Terrarum** (Prismatic, 20): regions a nation has beaten a nation of, a computer nation's too |
| The themes | **Master of the Twelve** (Obsidian, secret: the gold laurel, 50 wins, in all twelve), **Polymath of the Arena** (Gold, a win in all twelve; › Themes) |
| The middle way | **Perfectly Adequate** (Bronze: a win in one of its themes), **No Strong Feelings** (Silver: a win in each of the three), **Dead Centre** (Silver: a match won with a bullseye), **Nothing in Excess** (Gold: the Golden Mean's gold laurel), **Extremely Average** (Platinum: all three gold laurels) |
| Season I | **Victor of the First Games** (Obsidian, secret; › The Season I crates) |

Like every Obsidian in the game, Invictus and Master of the Twelve stay secret until earned: the register and the
record show a hint, not the name.

**Draws are rare.** A match is drawn only when twenty cards have turned and every one was level, so two nations need
the same numbers on nearly the whole deck: the replay (`docs/par-pari-balance.md`) shows 0% drawn in every theme, over its 891,108 matches.
That is why the drawn ones sit at Gold and above. Two nations with the same numbers (say, two new ones that have
passed no edicts) could draw again and again; a challenge meets the same nation only once a day.

**Where they come from.** The server sees the rare ones in the match, on the winner's ladder record for good
(`ppSettle` → `ppFeats`, `fx`: `PP_FEAT` bits `sd 1, sweep 2, upset 4, giant 8, back 16, day 32, bull 64`). Five for Five is five
cards or more, every one taken (a Face-off hand has four). From Behind needs both of the side's own picks played and
lost (a Face-off is no own pick), so a defence can win from behind too. An upset and a giant are against a nation, never
a computer nation, by the Seals both sides had before the match. Dawn to Dusk is the
attack that makes `dw`, the attacks won on that UTC day (it starts again with `dd`), reach `PP.TICKETS`. The region of
every nation a side beats goes into `rb`, once (`ppRegions`, at most `PP.REGIONS`); `ppSettle` takes it as `ev.org`.
The feats, the regions and `dw` start counting with this update; matches before it show none.

**What the nation keeps.** The achievements read the nation's own figures, `n.ppo` `{w, l, d, h, r, g, b, m, f}`:
won, lost, drawn, defences held, the longest run, the highest group, the regions beaten, the themes mastered and the
feats (`ppHonours`; with the middle way's wins and gold laurels in the bits above them, `PP_MID_WON`, `PP_MID_GOLD`). Won, lost and drawn are the attacks' and defences' counts (`xa`, `xd`), or this season's and the
last one's (`w`, `ls.w`, …) where that is more: `xa` and `xd` began on 21 December 2026, a few hours after the first
matches. The server sends them as `me.ho` (`mineOf`); the page passes them to the game after each read (`ppoSync`),
which saves only what is higher than the nation's own, never lower, and the commit earns and tells the achievements as
it does any other. A save holds them to the ladder record (`ppHonoursNew`, `ppHonoursKeep` in `functions/civic.js`): the
ladder record is read only when a figure is higher or a feat is new, in the same read as the crates and the themes.
(The General Staff keeps `n.ppa`, population anchors: these are `n.ppo`.)

**On the page.** Your record shows how many are earned, the three closest to earning, and all of them folded away;
each opens in the register, and Open in the register opens the Par Pari category (`ppoRows`, `ppoGo`).

## Records

The owner, 21 December 2026, chose idea 140: an all-time records board. The Boards' **Records** tab shows three
records, kept for good (no season takes them back), the `PP.REC` (10) best nations of each, a nation once in each with
its best:

| Record | What | From | Ladder fields |
| --- | --- | --- | --- |
| Longest run of wins | the most attacks won in a row (a defence neither adds to a run nor breaks it) | 3 (`PP.REC_MIN.run`) | `bs`, and `bsd` the UTC day it was reached |
| Most wins in a day | the most attacks won on one UTC day, of the 50 a nation may play | 3 (`PP.REC_MIN.day`) | `bd`, `bdd` its day; `dw` the attacks won today (the day's counts, with `dn` and `df`) |
| Biggest upset | the most Seals a nation stood above the nation that beat it, attacking or defending; computer nations never count | 25 Seals (`PP.REC_MIN.upset`) | `bu`, and `bux {u, n, t}` the nation beaten and when |

`ppSettle` keeps them with every match (`bsd` only when the run grows past the best, `bu` only when an upset is bigger
than the last). `ppBoardTick` builds `ppBoard/records` with the regions' boards, every quarter of an hour, from three
queries on the ladder ordered by `bs`, `bd` and `bu` (single-field indexes); a row is a board's row plus `r` the record,
`dy` the UTC day it was set and, for an upset, `fo` the nation beaten. Under a record the player is not on, the page
says their own best ("You: 6 won, Wednesday 16 December 2026"), and **Your record** shows the best day and the biggest
upset beside the longest run.

The days before the records were kept: the first time an admin opens the staff portal's Par Pari page (› Par Pari in
the staff portal), every nation's best day and biggest upset are worked out once from all the matches so far and
written where they beat what the record holds. A closed account's name leaves the upsets other nations keep of it
(`ppForget`: `bux.n` becomes "A former nation").

## Par Pari in the staff portal

The owner, 21 December 2026, chose idea 117: a page in the staff portal that shows how Par Pari is played, so its
numbers can be tuned before Season I. **Numbers › Par Pari** (`admin-parpari`, admins only; a lazy page,
`game/lazy/pphealth.js`, from the admin op `ppHealth`) shows:

- **Today** (the UTC day): matches, nations playing, new to Par Pari (a first attack ever), matches a nation, the share
  against computer nations, the share won by the attacker, the nations that played all 25, challenges.
- **The pace of the Seals**, over the last seven days: the attacker's Seals an attack on average, a day of all 50
  attacks (`PP.TICKETS` and `PP.TOPUP`) at that rate, and the days from Paper to Porphyry (2,100 Seals, 3,150 from Season I) at that pace, with a warning when that is
  28 days or fewer (sooner than a season lasts); and the Seals all matches put into the ladder (gained less lost, both
  sides).
- The Pots cashed in (`pc`) and their Seals (`ps`) count in the pace and in the ladder's; a Pot paid because it was full is in
  its match's own Seals.
- **The last 14 days**, a row a day: matches, nations, new, against computer nations, challenges, swaps (a match
  played after the free swap), stood in (another nation stood in for the one turned over), won by the attacker,
  drawn, Seals gained, lost and net, Pots cashed in, promotions, upsets (150 Seals or more, `PP.UPSET`), and the nations that played
  all 25.
- **The groups this season**: the nations in each and their average Seals (Firestore `count()` and `average()` on the
  ladder, index `ss, g, s`), and how many nations have a record at all; and the matches by the attacker's group.
- **The themes, last seven days**: each theme's matches, share and the share its attackers won; a theme of 20 matches
  or more whose attackers win two in three, or one in three, is marked.

**How it is counted.** Every match adds to its UTC day's counters after its transaction, as the Regional Cup does:
`ppDayStat(match, flags)` gives the counts (the match's own, plus what it cannot say: the attacker's first attack of
the day, its first ever, its 25th of the day, after the swap, a stand-in), written as increments to one of eight
shards, `ppStat/{day}-{0..7}` (`PP_STAT_SHARDS`), so no one record is written by every match in the world. A count
still at nought is not written. A Pot cashed in adds `{pc: 1, ps: its Seals, up?: 1}` the same way (`statPut`). A match counted so carries `sc: 1`. The first match counted writes `ppStat/meta
{from}`, when the counting began. The matches played before (no `sc`) are counted once, the first time an admin opens
the page (`ppBackfill`): read from `ppMatch` in time order, a thousand at a time, at most 60,000 (`PP_BF_MAX`), into
`ppStat/{day}-bf`; `meta.bf {n, t, more?}` says it is done. Swaps and stand-ins are counted only from `from`. The page
adds the shards up (`ppStatAdd`). `ppStat` is the server's alone (`firestore.rules`).

## The Par Pari chat

A chat every nation reads and writes, of every region: **Par Pari**, in the chat drawer's World list after the World
chat (since 21 December 2026; it was a tab of its own before) (rchat/pp, `RC_PP`). Busy with every region's matches,
it counts only the lines that mention the nation or answer it, on its place in the list, on the World tab and on the
Chat button, and its star on porphyry shows only while such a line waits unread (`ppChatMentioned`); Par Pari's own
lines (results, shout-outs) name nations but never count as a mention. It works as the world chat does: lines, answers, mentions, reactions, reports,
staff removal, a pinned line, its own pacing (`rcPace` pp, pph: `p` already holds the hour's lines). A player can hide the tab in Settings › Chat (`dmx.pp` 0).

Every ranked match is a line there, written by the server (`sys 'pp'`): both nations with their flags, regions and
groups, the score, the cards in play with their winners (by their themed names, the stat in the title), the theme in
the theme's colours in its header, and the Seals. A promotion gets a laurel. People answer and
react to results like any line. A game from before Par Pari draws the line's words.

## Notices

Settings › Notifications › **Par Pari** (21 December 2026) chooses what Par Pari tells the player: **On**, **Muted** or
**Off**. It is kept with the nation, `dmx.ppn` (unset on, 1 muted, 0 off), so every device follows it, and so does the
server's phone notification. The Par Pari page's header has a gear to the card, and Settings › Chat's Par Pari card
links to it. What Par Pari tells: the defence hand's report in the bell (› While you were away), a mention or an
answer in the Par Pari chat (in the bell, as a pop-up with its sound, and on the phone), which its place in the World
list and the Chat button count.

- **Muted**: all of it still comes, quietly. The bell lists it as read, so nothing counts it or marks it new; the Par
  Pari tab and the Chat button count none of its lines; a mention there neither pops up nor sounds, and `pushChatMention` (functions/letters.js) sends nothing.
- **Off**: none of it. Nothing in the bell (the report is not even read), no count, pop-up, sound or phone
  notification. The page and the Par Pari chat are as they were; the
  chat's tab keeps its own switch (`dmx.pp`).

The game's side is `game/parts/js/2026-12-21-par-pari-notices.js`; `dmxClean` keeps `ppn` beside the chat's other
choices (game/parts/js/0900-assembly-page-tabs.js).

## The Card Studio

Every nation designs its own cards from pieces its groups unlock. The studio is on the Par Pari page for everyone
(the **Card Studio** button beside the standing, and since 31 December 2026 a card under Studios in Customise:
docs/customise.md), so a player can try any piece and see where it is won. A design is
kept only from **Vellum** (`PP_STUDIO_AT`), and only with pieces the nation has unlocked.

A design has six kinds of piece (`PP_STUDIO`, `PP_STUDIO_KINDS`): the **back** (the pattern), its **colours**, the
**emblem** in the middle of the back, the **frame** inside the edge of each face, the **seal** stamped on the cards the
nation wins, and the **finish** (a sheen over back and face). The first piece of each kind is the classic one, everyone's
(`PP_CD0`: the aubergine classic back with PP, plain frame, red wax, matte).

Pieces are unlocked by `top`, the **highest group the nation has ever reached**. A promotion raises it; losses and the
placement at a new season never lower it, so a Gold nation placed in Vellum keeps what Gold unlocked. The studio's
level is `ppStudioLv(record)`: `top`, or `PP_VICTOR` (8, one above Porphyry) for a Season I Victor, whose four pieces
nobody else can keep (`ppDesign` refuses them, and `ppCd` draws anyone else's as the classic piece).

| Group | Pieces | In all | What |
| --- | --- | --- | --- |
| Vellum | 16 | 16 | opens the studio. Backs Lattice, Stripes, Chequer, Dots; colours Navy, Forest, Crimson, Slate, Teal; emblems Your initials, Star, Moon; frames Double rule, Corners; Blue and Green wax |
| Bronze | 9 | 25 | backs Meander, Scales; colours Bronze, Copper; emblems Tower, Shield; frame Rope; Black wax, Bronze |
| Marble | 9 | 34 | backs Marble veins, Laurel; colours Marble, Onyx; emblems Column, Scales; frame Columns; Silver; finish **Gloss** |
| Lapis | 9 | 43 | backs Starry vault, Rolling waves; colours Lapis, Midnight; emblems Dolphin, Trident; frame Waves; Lapis seal; finish **Gold flecks** (glinting) |
| Gold | 9 | 52 | backs Sunburst, Mosaic; colours Gold, Ivory and gold; emblems Crown, Wreath; frame Filigree; Gold seal; finish **Gold foil** (moving) |
| Porphyry | 7 | 59 | back Imperial stone; colours Porphyry, Imperial; emblem Sol; frame Imperial; Porphyry seal; finish **Holographic** (moving) |
| Preseason Porphyry | 1 | | back **Gate of Life**: a rank-up's reward (› A reward at every rank-up) |
| Season I, Vellum I | 1 | | colours **Purple and brass**: a rank-up's reward |
| Season I Victor | 4 | 65 | back **The Colosseum**; emblem **Palm of victory**; frame **Victor’s laurel**; seal **Victor’s gold** (a wreath of laurel round the letters). Only for Porphyry reached in Season I (below) |
| Season II, Gold I | 1 | | back **Red-Figure Vase**: a rank-up's reward |
| Season II, Porphyry | 4 | | back **The Temple**; emblem **Olive crown**; frame **Olive branches**; seal **Olive and gold**: the Olive Crown's cards, a rank-up's reward |

### Backs from the Shop

Since 22 December 2026 each Shop pack has a whole card back (`PP_PACK_BACKS`, drawn by `ppPackBackSvg`; the Saga Pack's,
Two Ravens, came with it a day later, the Retro Pack brought four at once, the Medieval Pack one, The Drummer, the Floating World Pack one, Two Carp, the State Banquet Pack one, The Lobster King, the Stained Glass Pack three (Tortoise and Hare, The Moth and the Lamp, The Peacock), and the Once Upon a Nation Pack three (Red and the Wolf, Twelve O’Clock, The Three Bears); the packs and names
are in docs/shop.md, Pieces for the newer parts). A design keeps it as `cd.w`, beside the six kinds: it covers the pattern,
the colours and the emblem, which stay as they are under it, and choosing one of those takes it off. It is the one part of a
design that no group unlocks: an owner may use it at any group, before Vellum too. Anyone can try one in the studio; a back
of a pack not owned names the pack and opens its page. `ppDesign` keeps a back only when the nation's finery, which the
Shop's server writes from what was paid for, lists it (`pp_pack` otherwise). A back is a look: it changes no figure, no
match and no reward.

Where it shows: on the nation's own hand (the back as the cards are dealt, the frame and finish on the faces), on the
page before Par Pari opens, beside each nation's name in a match (a small back) with its seal on the cards it took, and
on each side of the result line in the Par Pari chat. The edge colours of the cards (gold, red, purple, blue) never change:
they say what winning a card means. Moving finishes stand still when the player asks for less motion.

The back is an SVG drawn by `ppBackSvg(cd, name)` from the pieces' own numbers and colours; the only thing of the
player's in it is the initials (`ppInitials`: the first letter or number of the name's first and last words). The seal
is `ppSealSvg(id, size)`. Both are in the rules, so the page, the chat and the server draw and check the same thing.
After a match that raises `top` to Vellum or above, the result says how many pieces are new, with a way to the studio.

### Backs for a deed

Since 2 January 2027 a back can also be won by something a nation did in the game itself (`PP_DEED_BACKS`): Carved in Stone,
for the ten nations that gave the most to their region’s Mountain of Faces (docs/mountain-of-faces.md), and Bartholomew’s
Climb, for the first three of each team at the Great Renovation (docs/great-renovation.md). They stand with the whole backs
in the Card Studio. The server reads the nation’s own record when one is put on (`ppDeedBacks`) and refuses it to
anyone else with `pp_deed`.

## The Season I crates

Season I only, for now (`PP_CRATE_SEASON`). Each group from **Parchment** up has a crate of pieces for Customise, on
the theme of the Colosseum: 36 pieces in seven crates (`PP_CRATES` in the rules; the game's copy, with the pieces' names
and art, is `game/parts/js/2026-12-21-colosseum.js`, and `test/colosseum.test.mjs` keeps the two the same).

| Crate | Group | Pieces |
| --- | --- | --- |
| I The Tessera | Parchment | epithet *the Spectator*; Tessera entry stamp (the bone token at the gate); Notice of the Games paper; Arena Sand colour |
| II The Procession | Vellum | Let the Games Begin edict stamp; Laurel Seal (gold wax); Venatio Post (a lion); Ave sign-off ("Ave! Those about to govern salute you.") |
| III The Gladiators | Bronze | Parmula shield; Murmillo Helmet (charge and flag emblem); Retiarius Net banner; Podium Wall border |
| IV The Arena | Marble | Raked Sand territory; Travertine Arcade flag frame; Arcades banner; Travertine map colour; Bread and Games passport inscription |
| V The Sea Battle | Lapis | the Ram shield (a warship on it); Trident (charge and flag emblem); Warships banner; Rolling Water border; epithet *Admiral of the Arena* |
| VI The Emperor’s Games | Gold | Velarium flag pattern; Flavian Amphitheatre nation card; Colosseum Arcades banknote; Aureus gold coin; Emperor’s Box paper; epithet *the Crowd’s Favourite* |
| VII The Victor | Porphyry | the Colosseum on the map beside the capital; Palm of Victory (charge and emblem); Victor’s Laurel colour; Imperial Porphyry map colour; epithet *of the First Games* |

**Earned:** `c1`, a field of the ladder record: the highest group the nation stood in during a match of Season I,
before or after it (the placement counts once the nation has played there, attacking or defending). `ppSettle` raises
it in Season I only; nothing lowers it, and later seasons keep it. A nation whose `c1` is a group may open that
group's crate and every crate below it. A crate earned and not opened stays openable after Season I.

**Opened:** on the Par Pari page, the **Season I crates** row (seven crates on one line, three to a line on a
phone: shut, ready with a glow, or open). A ready crate opens in a dialog on the season's stage (the arena by torchlight, › How the rewards are drawn): the lid lifts, the
wax cracks, light and laurel leaves, then each piece in a niche of its own with what it is for,
and **Try them on in Customise**. After a match, a line says when a crate is waiting. The crate's bit is kept in the
nation's record (`n.ppc`, a bit for each group); the pieces are the nation's from then on (`UNLOCK_SOURCES`, src `ppcrate`), in
Customise and Settings like any other, saying which crate gives them while locked.

**Checked:** the save (`settleSave` in `functions/civic.js`) holds a crate bit or crate piece that the saved record did
not have to the crates `c1` has earned (`ppCrateNew`, `ppCrateKeep`), reading `ppLadder/{uid}` only then.

**The Victor** (Porphyry in Season I, `c1` 7): the seventh crate, the Victor's four pieces in the Card Studio, a laurel
beside its name in every match and on the Par Pari chat's result lines (`v: 1` on the side, the server's word), and the
Obsidian achievement **Victor of the First Games** (`odd-ppvictor`, secret, earned with the Victor's crate).

The pieces are in game.js (the part is `@eager`), as every other piece is: the cleaners drop a piece they do not know,
and the first save must know them. The crates' page and dialog are in the lazy Par Pari page.

## A reward at every rank-up

Every rank-up gives the nation something for Customise, the sub-ranks included (Paper III to Paper II is one). There
are 22 ranks from Paper III (0) to Porphyry (21), one for every 100 Seals, 150 from Season I (`ppRung`): 21 rank-ups a season, each with a
reward, given once, the first time the nation has the Seals for that rank in that season; a match that skips a rank gives both.
**Once won it is kept for good:** dropping a rank, a new season or a placement never takes one back.

**The preseason, the Training School** (a piece or more at each of the 21; a nation that climbed before this came gets the rewards of its highest
Seals, `hi`, the next time it opens Par Pari):

| Rank | Reward | Rank | Reward |
| --- | --- | --- | --- |
| Paper II | epithet *the Recruit* | Bronze II | Scratched on a Wall, motto style |
| Paper I | Wax Tablet letter paper | Bronze I | Rope and Stakes banner |
| Parchment III | Wicker shield | Marble III | Timber Stand flag frame |
| Parchment II | Ochre passport ink | Marble II | Training Yard map colour |
| Parchment I | Practice Makes Law edict stamp | Marble I | the Training School, banknote |
| Vellum III | Wooden Sword, charge and flag emblem | Gold III | the Yard at Dawn nation card |
| Vellum II | Still in Training sign-off | Gold II | Orichalcum coin metal |
| Vellum I | Beeswax letter seal | Gold I | Wooden Palisade border |
| Bronze III | the Training Post by the capital | **Lapis III** | Dolphins banner |
| **Lapis II** | Bath-House Tiles passport cover | **Lapis I** | Bath-House Floor territory |
| | | Porphyry | epithet *first through the Gate*; the Gate of Life back in the Card Studio; a wooden sword beside the name |

**Season I, the Colosseum:** the seven crates stay at the third rank of each group (Parchment III, Vellum III … Porphyry; ›
The Season I crates), and the fourteen ranks between them give a piece each:

| Rank | Reward | Rank | Reward |
| --- | --- | --- | --- |
| Paper II | epithet *the Early Riser* | Bronze II | Curved Blade charge |
| Paper I | Basalt Paving passport cover | Bronze I | Stans Missus edict stamp |
| Parchment II | Numbered Gate, motto style | Marble II | Roaring Lion on the coin's face |
| Parchment I | Falling Petals passport ornament | Marble I | Hypogeum passport watermark |
| Vellum II | Cornu flag emblem | Lapis II | Flooded Arena territory |
| Vellum I | Purple and brass, Card Studio colours | Lapis I | Lapis Blue passport ink |
| | | Gold II | The Verdict edict stamp |
| | | Gold I | Torchlit Arcade flag frame |

**Season II, Olympia** (28 February to 27 March 2027; 35 pieces for Customise and five for the Card Studio). The first rank
of each group gives a small crate, the others one piece:

| Rank | Reward | Rank | Reward |
| --- | --- | --- | --- |
| Paper II | epithet *the Pilgrim* | Bronze II | Carved Stone, motto style |
| Paper I | Truce Disc entry stamp | Bronze I | Runner on the coin's face |
| **Parchment III**, The Road to Olympia | Papyrus Roll letter paper, Olive Grey accent, *By our fastest runner* sign-off | **Marble III**, The Temple | Doric Temple flag frame, Temple Front banknote, Sacred Truce passport inscription |
| Parchment II | Olive Wax letter seal | Marble II | Fluted Marble passport cover |
| Parchment I | On Your Marks edict stamp | Marble I | Olive Groves territory |
| **Vellum III**, The Stadium | Starting Line border, Discus Thrower charge and flag emblem, Kiln Clay map colour | **Gold III**, The Chariot Race | Four-Horse Chariot nation card, Electrum coin metal, epithet *the Charioteer* |
| Vellum II | Terracotta passport ink | Gold II | Torch Race border: a flame runs along it |
| Vellum I | Running Wave flag pattern | Gold I | Red-Figure Vase, Card Studio back |
| **Lapis III**, The Full Moon | Moonlit Sanctuary territory, Wrestlers charge and flag emblem, epithet *the Unbeaten* | Lapis II | Phases of the Moon passport ornament |
| | | Lapis I | The Games Dial passport watermark |
| **Bronze III**, The Athletes | Boeotian shield, Black-Figure Runners banner, epithet *the Swift* | **Porphyry**, The Olive Crown | the Golden Statue by the capital; epithet *of the Olive Crown*; four Card Studio pieces; the olive wreath beside the name; the secret Obsidian achievement **Crowned at Olympia** (`pp-olive`) |

Season II's crates (`cr` on the rank's entry) open in the rank-up's own pop-up: a chest of painted clay stands where the
rank's badge does and its lid lifts. Their pieces are the nation's with the rank, so there is no second button and nothing
more to keep than the rank. The crates of Season I stay as they are (opened by hand, kept in `n.ppc`).

The word for the modern games and their five rings are protected marks: they are in no name, text or drawing, and the
unit test looks for the word.

The lists are `PP_RUNGS` in the rules; the game's copy (`PRU_SEASONS`), with how each piece is pictured, is
`game/parts/js/2026-12-26-par-pari-rankups.js`, and `test/par-pari-rankups.test.mjs` keeps the two the same. Season II's
names, words and drawings are in `game/parts/js/2026-12-27-par-pari-olympia.js`. **A new season** needs: its entry in both
lists, its dates in `PRU_WHEN`, a file with its pieces, a stage (`stageBg`, `stageFig`), and a bit for each Card Studio reward (`PP_WON_BY`).

**Earned:** `rr` on the ladder record, the highest rank of each season `[preseason, Season I, Season II, Season III]`; a
season that is not in it yet counts as none. `ppRecord` works it out
from the season's highest Seals (`hi`), so records from before it need no change; Season I counts only once the nation has
played in it (the placement is no rank-up, but the ranks up to where it was placed are given with the first match).

**Told:** the Par Pari page reads `me.rk` and hands it to the game (`ranksUp` → `pruSync`), which keeps what is higher in
the nation's record, `n.pprk`. What was new opens a **pop-up**: the rank as a medal in a wreath on the season's stage, each
reward in a niche with its picture and what it is, **Try it on in Customise**, and the next rank's reward with the Seals still to go. After a match it waits until the
last card has turned; a rank gained by a defence while away is told when the page is next opened. Several ranks at once
share one pop-up, and at a crate's rank it opens the crate. The usual unlock toast stays quiet for these pieces.
The game takes the ranks, and the themes and achievements' figures that come with the same answer, only once it has read the
nation's own save (`S.ownIn`): a page left while saving leaves an older copy in the browser, which that save replaces,
and a reward put in before it was gone until the next visit. The page offers them again each time it is drawn (`keep`),
which also puts back what another device's newer save came without; the pop-up comes once a visit.

**Shown:** the **Rank-up rewards** road on the Par Pari page, a tab for each season so far and the next one: the season's stage as its heading, a
bar from Paper III to Porphyry, a panel for each group with its three ranks, and Porphyry across the whole width with everything it gives. Every
rank has its picture: yours, next (with the Seals to go) or still to win. Any of them opens in the same pop-up.

**Checked:** the save holds `n.pprk`, and any of these pieces in `cz.u`, to the ladder record (`ppRungNew`, `ppRungKeep` in
`settleSave`), and puts back what the saved record had if a save comes without it (a tab of the game from before this).

**How the rewards are drawn:** every figure, horse, temple, tree, lion, eagle and key pattern of the three seasons comes from
one drawing kit, `game/parts/js/2026-12-20-prize-art.js` (`pz…`; `PZ_KIT` hands it to the lazy page as `G.rungs.pz`). A
figure is a pose, a head and what is worn and held, one closed outline a limb, so it stays sharp from a coin to a banner.
`crateArt(gk, look)` in `game/lazy/parpari.js` draws all fourteen crates (each Season I crate in its group's stone, each
Season II one of painted clay with its own scene). `stageBg`, `stageFig` and `rankMedal` there draw the **stage** (classes
`prs-`) of a season: the training yard at first light, the arena by torchlight, the black glaze of a vase. The stage has
its own colours by day and by night; the niches stay light in the dark theme, so every piece is seen as it is. Lines of
figures in a banner pattern scale with it (`.pz-s`), the engraved patterns' lines stay a pixel wide. What each piece is
(`TXT`) is on the page itself, and the pop-ups' and the road's styles load as the game runs (`/*@lazy after*/`): only what a
nation can wear is in the script that loads before play.

**The Card Studio pieces** are won by their own bit on top of the studio level: the level's low four bits are the
group (8 the Victor), `PP_GATE` (16) the preseason's Porphyry, `PP_BRASS` (32) Vellum I in Season I,
`PP_VASE` (64) Gold I in Season II, `PP_OLIVE` (128) its Porphyry. `PP_WON_BY` has the words for each. `PP_CD_ALL` has
everything, for drawing a design the server has already checked.

**The wooden sword** (`pf: 1` on a side, as `v` is the laurel): beside the name in matches, on the boards, in the draw and
in the Par Pari chat, for a nation that reached Porphyry in the preseason. **The olive wreath** (`oc: 1`) is in the same
places, for one that did in Season II.

## Club rewards at every rank-up

For members of the Chancery Club every rank-up brings a second reward (owner, 24 December 2026: "Build it as shown"). The
free rewards (› A reward at every rank-up) stay as they are. Club rewards are looks only: no Seals, no better cards, no
extra matches.

**The rules**

1. A nation that reaches a rank has won its Club reward too. It opens at once for a member; for everyone else it waits.
2. Joining opens the rewards of every rank already reached that season. What is open stays open, also after leaving, and
   dropping a rank takes nothing back.
3. A season's set closes with the season: a rank reached without the Club stays closed after it. A season that is over asks
   whether the nation was a member as it ended.
4. Paid, gifted, Founder's and admin-given memberships count. The three free days, and the weeks of the Club that are a
   prize or a gift to everyone (`shopPrize` `d7`: Certamen, the 1,000-nation gift), show the rewards and open none.
5. A refund treats them as it treats the Club's monthly pieces: what was opened is kept. (A Season Pass's is not: rule 7.)
6. A player can leave the Club out of the rank-up's pop-up with a small link, and bring it back from the Club's room.
7. From Season I a **Season Pass** (€2.49, docs/shop.md › The Season Pass) opens one season's rewards as a membership does, without
   the Club. A refund of it takes back what it opened.

**The rewards** (`PP_CLUB_RUNGS`, seventy-two with three card marks; the last rank gives four)

| Rank | Kind | Preseason, The Parade Armoury | Season I, The Golden House | Season II, The Treasure Houses |
| --- | --- | --- | --- | --- |
| Paper II | nameplate | `np-parade` | `np-nacre` | `np-ivorygold` |
| Paper I | letter paper | `lp-i-giltlaurel` | `lp-i-fresco` | `lp-i-goldblue` |
| Parchment III | shield | `sh-gorgon` | `sh-sunshield` | `sh-nike` |
| Parchment II | seal | `ls-s-signet` | `ls-s-amethyst` | `ls-s-lapis` |
| Parchment I | stamp | `s-patron` | `s-goldenhouse` | `s-treasury` |
| Vellum III | card back | `pb-paradehelm` | `pb-turningroom` | `pb-sphinx` |
| Vellum II | charge and emblem | `c-eaglestd` | `c-peacock` | `c-goldgriffin` |
| Vellum I | passport cover | `px-silver` | `px-purplegold` | `px-bronzedoors` |
| Bronze III | flag frame | `f-shields` | `f-palace` | `f-griffins` |
| Bronze II | coin | `cm-beatengold` | `cm-cameo`, `cf-cameo` | `cf-wingedhorse` |
| Bronze I | banner pattern | `p-paradehorses` | `p-palacegarden` | `p-procession` |
| Marble III | nation card | `cd-armoury` | `cd-goldenhouse` | `cd-treasurenight` |
| Marble II | land on the map | `te-chased` | `te-gemfloor` | `te-ivory` |
| Marble I | banknote | `cn-swordsmith` | `cn-palacefront` | `cn-treasurehouse` |
| Lapis III | flag pattern | `fp-vexillum` | `fp-coffers` | `fp-pediment` |
| Lapis II | passport ornament | `po-swords` | `po-goldvine` | `po-palmettes` |
| Lapis I | postage | `lm-armourer` | `lm-peacock` | `lm-wingedpost` |
| Gold III | landmark | `pn-goldtrophy` | `pn-colossus` | `pn-eternalflame` |
| Gold II | border | `tb-goldchain` | `tb-goldgarland` | `tb-goldkey` |
| Gold I | on the Moon | `mo-silvereagle` | `mo-gardenpavilion` | `mo-moonvictory` |
| Porphyry | headwear | `rp-goldhelm` | `rp-suncrown` | `rp-goldolive` |
| | when you win | `pa-gold` | `pa-ceiling` | `pa-wings` |
| | epithet | `t-armourmaster` | `t-goldenhouse` | `t-treasurekeeper` |
| | mark beside the name | the sword in gold | the laurel in gold | the olive wreath in gold |

**When you win** is a kind of its own: a short scene over a match won (`PP_WINS`), on the winner's own screen, chosen in the
Card Studio (`cd.a`). It plays once, never with reduced motion, and changes nothing in the match. The **gold marks** need no
choice: `cg` on a side, on a board's row and in a chat line has a bit for each (1 the sword, 2 the laurel, 4 the olive).

**On the server.** `rc` on the ladder record is the highest rank opened in each season, as `rr` is the highest reached;
`ppClubRise(rr, rc, runs, now)` is the rule. `runs` is when the account was a member, without the trials: `entitlement`'s
`cr` (`functions/shop-core.js`), kept on `shop/{uid}.cr`. The ranks opened are also `shop/{uid}.prc`, and their pieces are in
`finery/{uid}.c` like a pack's, so everything that asks what a nation may wear works as it did. They are opened in three
places: after a match, a defence or a Pot that raised a rank (`clubUp` in `functions/parpari.js`, a transaction of its
own, as a rank-up is rare); whenever the Shop settles an account (a payment, a gift, a refund); and when the game asks for the
Shop's status and a member is behind (`clubBehind`), or an account's list is from before Lapis (`ppClubOld`). `ppDesign` refuses a Club card back or a win's scene the finery does
not list (`pp_club`), and a card design loses one whose reward is gone.

**In the game**

- The switch above the Rank-up rewards, **For everyone** or **Chancery Club**, and the Club's room behind it: a hall for
  each season, the reward looked at on a pedestal (behind glass while it is won and not open), **See it on** the player's own
  nation, the shelves by group with a lamp for each that lights up, and what joining would open, with the price. A member is
  welcomed once, and can put on everything it has opened at once, with an Undo.
- The rank-up's pop-up: the Club's reward beside the free one, open or "not unlocked", with what else would open.
- The Club's page in the Shop, for a nation that is no member: its own map, passport and cards today and in gold, with a
  line to drag between them, what it has won already, and the plans. A member's page leads to its room.
- A nation's page, seen by a visitor, shows the Club rewards it has opened.

**Where it lives.** `functions/parpari-core.js` (the lists and the rule). `game/parts/js/2026-12-30-par-pari-club.js` puts
the pieces into the game and lends the rest what it needs; `game/parts/css/2026-12-30-par-pari-club.css` has the cards,
papers and seals. Two lazy pages: `game/lazy/pcart.js` draws every piece and scene (from the game's drawing kit,
`PZ_KIT`), and Lapis' free pieces with them (`PCL_FREE`: a plain stand-in shows until it has come), and `game/lazy/ppclub.js` is the room, the pop-up's half, the Shop's page and the visitor's, with their styles.
The headwear from above, for the Office, is in `scripts/office-leader-pieces.mjs` (46 to 48).
Tests: `test/par-pari-club.test.mjs` (the rule and the lists), `test/par-pari-ops.test.mjs` and
`test/shop-backend.test.mjs` (with the server), `test/par-pari-club-e2e.mjs` (the pages, on a desktop and a phone).

A new season needs a set in `PP_CLUB_RUNGS`, `PCL_SETS`, `PCL_RUNGS` and its drawings in `pcart.js`; without one the switch
is gone for that season and the Shop's page is the older one.

## The tutorial

Three practice games against **Ludus Magnus**, a computer nation that only teaches, with the Magister speaking for it.
A nation that has never played is offered it above the themes (**New to Par Pari?**, with **Not now**), and a
**Tutorial** button beside the Card Studio's opens it at any time, showing how far the player got (`0 of 3`, `done`).

The practice games are played on the page alone, with the same rules (`ppResolve`), one theme each (`PP_TUTOR.TH`:
the Treasury, the Legion, Bread and Games, so the player meets three), against a
tutor built from the player's own numbers by `ppTutor(k, hand, stats, seed)`. Nothing is sent: no Seals, none of the
day's 25 matches, no record, no chat line. The result says "Practice: no Seals" and the Magister says what happened.

| Practice | The Magister teaches | Ludus Magnus |
| --- | --- | --- |
| 1 Lay your strengths | the cards, Most and Least, the edges; marks the nation's two strongest cards | 12 behind on the nation's three strongest cards, 12 ahead on its two weakest, which it lays: the marked two win 3–2, the Lot drawing the third |
| 2 Their defence hand | the defence hand, the Face-off, the Lot, sudden death; its two cards are shown before the match | 10 behind on the two strongest, 10 ahead on the two weakest (which it lays), level on the middle card: laying the two strongest leaves it to the Lot, and then sudden death |
| 3 On your own | red and purple cards; nothing marked | any nation: each stat within 12 of the player's, its own two strongest cards |

After the third, **You know the ropes** sums up the real thing (two cards each and the Lot, Seals, the Pot, the defence hand,
the Card Studio). Each practice can be played again (a new seed). How far the player got, and a Not now, are kept in
the browser (`localStorage` `edictum.prp.tu.<uid>`: `{n, off?}`), so another device offers it again.

## Drawn quickly (24 December 2026)

The page is some 3,100 elements and 290 KB of markup, five sixths of it the rank-up rewards and the crates, and it is
drawn again at every press, save and turn of a card. What keeps that light:

- **Kept parts.** `roadHtml` and `cratesHtml` are handed over with `far(k, html)` (`prpKeep` in
  `game/parts/js/2026-12-20-par-pari.js`): the page as drawn holds an empty place (`.prp-keep`) with the number of the
  part's last change, `prpKeepFill` fills it right after the drawing, and the redraw does not compare what is in it
  (`rpOwn`). A part that did change is patched where it stands.
- **Out of sight, not laid out.** `.pru-road` and `.prc-crates` have `content-visibility: auto`, and are laid out ahead
  as the reader nears them (`CVA_IN` in `game/parts/js/1200-scroll-speed.js`). Until then each keeps about its own height
  (`contain-intrinsic-size`: change it when a part grows a lot). A browser test brings them on screen before it reads their
  `innerText`, which is empty while they are not drawn, or presses something in them by force.
- **The same page twice is the same markup.** A card's picture keeps its ids from one drawing to the next (`artId`), so
  the game's "nothing changed" check holds with a hand on the page. A new drawing with ids of its own needs the same, or a
  prefix `renderKey` knows.
- **The torches' flames** are small drawings over the stage (`.prs-fire`), not parts of the big one, so that a flame
  moving does not have the whole stage painted again. In the rewards' small pictures flames and petals rest until pointed at.
- **No rule with `:has()` may style just anything** (`.a:has(.b) > *`): with one such rule in the game, every change on any
  page had every element of it restyled. `test/has-subject.test.mjs` holds every stylesheet to it.

## Where things live

- `functions/parpari-core.js`: the rules, no Firebase: the deck, the themes, a match, Seals and groups.
  `game/lazy/ppcore.js` is written from it by `node tools/pp-lazy.mjs` (never edit it by hand).
- `functions/parpari-npcs.js`: the computer nations that play above their own stats (› The tougher computer nations).
- `functions/parpari.js`: the civic ops `pp*` and the records.
- `game/lazy/parpari.js`: the page (view `parpari`, under Abroad). `game/parts/js/2026-12-20-par-pari.js`: the menu
  entry, the lend, the chat's result line. `game/parts/js/2026-12-21-par-pari-notices.js`: Settings › Notifications › Par Pari
  (› Notices). `game/parts/js/2026-12-22-par-pari-themes.js`: the masters' titles, the
  Polymath of the Arena and the bits a save keeps (› Themes). `game/parts/js/2026-12-23-par-pari-achievements.js`: the
  achievements and the figures a nation keeps (› Achievements). `game/parts/js/2026-12-30-par-pari-middle.js`: the middle
  way's titles and achievements (› The middle). `tools/pp-theme-balance.mjs`: the replay.

### Ops

| Op | What |
| --- | --- |
| `ppState {pos?}` | the week, the theme of the day, the four themes offered, the player's record, their defence in every theme and their last 20 matches; with `pos: true` the places |
| `ppDefend {th, p: [i, j] \| null}` | sets (or, with null, removes) the defence in a theme |
| `ppPlay {th?, p: [i, j], foe?, rv?}` | plays in theme `th` (one of the four offered; the first if none), against `foe` (a challenge), the nation that won match `rv` (a revenge) or an opponent it finds, plays the match, writes everything, returns the match |
| `ppFriendly {foe, th, p: [i, j]}` | a friendly match against `foe` in any of the twelve themes (› Friendly matches) |
| `ppLost {t?}` | the matches lost before time `t` that may still be avenged (› Revenge) |
| `ppSeen` | marks the matches as seen, and clears the report of the defences while away |
| `ppRank {g?, at?: 'me', after?: [s, id], before?: [s, id]}` | a page of a ladder's ranking (› Ladders) |
| `ppDesign {cd}` | keeps the nation's Card Studio design |
| `ppCash` | cashes in the Pot (› The Pot) |
| `ppFind` | draws five nations for the next match and turns one over (› The draw and the free swap), or gives back the draw kept |
| `ppSwap` | the free swap: turns over another of the five |

### Firestore

| Path | Who reads | What |
| --- | --- | --- |
| `ppLadder/{uid}` | signed-in players | `{u, nm, rg, s, g, w, l, d, st, sh, pt, pn, lr, hi, ss, ls, top, c1?, rr?, aw?, cd?, at, k, al, gu?, fk?, dd, dn, df, dw, sn, fx, rb, rvd, rvm, rc?}` |
| `ppHand/{uid}` | server | the defence in each theme `{f: {theme: [i, j]}, fz: {theme: version}, t}`; `dr`, the draw of the next match `{d: UTC day, n: matches played that day, p: [{u, npc?}] × 5, i: [places turned over], t}`; `fm`, the friendly matches of the day `{d: UTC day, u: [the nation of each], y: [those of the day before]}` |
| `ppMatch/{id}` | signed-in players | `{w, t, th, pl: [a, b], A: side, B: side, c: [card], sa, sb, win, npc?, ch?, cb?, cx?, rv?, fr?, sc?}` (a challenge: its bonus, or the share of a win it paid; `rv` a revenge; `fr` a friendly match; `sc`: counted for the staff portal as it was played) |
| `rchat/pp/chat/{id}` | every saved nation | chat lines; results are `{a 'parpari', nm 'Par Pari', sys 'pp', m, ...}`, shout-outs `{a 'parpari', sys 'pps', k, ...}` (› Shout-outs) |
| `ppBoard/{id}` | signed-in players | the boards: `world`, `groups`, `r-{region}`, `c-{group}`, `themes`, `avg`, `cup`, `records`, `meta` (› Boards) |
| `ppHall/{id}` | signed-in players | `s{season}` the champions, `cups` the weekly Cup winners |
| `ppCup/{week}-{n}` | server | the Regional Cup's shards |
| `ppStat/{day}-{n}` | server | the day's counters for the staff portal, eight shards and `{day}-bf`; `ppStat/meta {from, bf}` (› Par Pari in the staff portal); `ppStat/lapis {t, n}`: the ladder carried over to eight groups (› Lapis joins the ladder) |

A side is `{u, nm, rg, fk?, s: Seals before, d: Seals change, g: group after, cd?: its design, v?: 1 for a Season I Victor, fw?: 1 when its Seals hold the day's first win, bk?: 1 when they hold the comeback, rn?: the attacks won in a row, from two, pot?: what the match did to its Pot}`. `pot` is `{a: Seals put in, t: Seals in it now, p?: Seals paid because it was full}` or `{x: Seals lost with it}`; none when nothing changed. A card is `{c: card id, by: 'a' | 'b' |
'ab' | 'lot' | 'sd', va, vb, w: 'a' | 'b' | ''}`. `ppLadder` fields: `s` Seals, `g` group index (for matching), `w l d`
wins, losses, draws (this season), `st` the current run of wins, `pt` the Seals in its Pot, `pn` the wins that filled it, `lr` the attacks lost in a row (› The Pot), `sh` shield matches left, `hi` highest Seals this season, `ss` the
season the record is in, `ls` how the last season played ended, `top` the highest group ever reached, `rr` the highest rank of each season, `rc` the highest whose Club reward is open (› Club rewards at every rank-up), `c1` the highest
group stood in during a match of Season I (the crates), `cd` the Card
Studio design (only the pieces that differ from the classic look; none for the classic look), `at` the last match, `k` a random number for matching, `al` the alliance, `gu` 1 for a guest, `fk` the flag's key
(chatFlags), `dd` the UTC day the counts are for, `dn` ranked matches played that day, `df` defences that day, `sn` when
the matches were last seen, `fw` the UTC day of the last first-win bonus, `bs xa xd cs nb` the record of every season
(› Your record), `ay` the defences since the matches were last seen (› While you were away), `v` the nation's numbers
on the whole deck (the twenty stats and the six figures) and `vd` the UTC day they are of (› Places), `av` how average its stats are (› The most average nation), `tr tq lt tk` the record by theme (› Themes),
`fx` the feats and `rb` the regions beaten (› Achievements), `dw bsd bd bdd bu bux` the records, `dw` the attacks won that day (› Records), `rvd` the UTC day of the last revenge and `rvm` the matches avenged (› Revenge);
`rb` is exempt from indexing. `v`, `tr` and `tq`
are exempt from single-field indexes (`firestore.indexes.json`); today's theme reads `(ss, g, v.{stat})`, the most average `(ss, av)`.

### The result line

The server writes one line in `rchat/pp/chat/{id}` for every ranked match, in the match's own transaction, with the id
`pp` + the start of the match id, 20 characters (`ppLineId`):

```
{a: 'parpari', nm: 'Par Pari', x: the words, t, exp (RC_KEEP), st: 'admin', tm: true, sys: 'pp',
 m: match id, w: week, th: theme, A: side, B: side, c: [{c: card id, w: winner 'a' | 'b' | ''}, ...], sc: [sa, sb], win: 'a' | 'b' | '', ch?: 1, rvg?: 1}
```

`A` is the nation that pressed Play, `B` the one it met. A side here is `{u, nm, rg, fk?, g: group index after,
gn: group name after ('Paper II'), d: Seals change, up?: 1 promoted, npc?: 1, cd?: its design}`. The words (`x`), for a game that draws
the line as plain text: "Valoria (Mistral Sea) beat Svoboda (Frostmarch) 3–2 in Par Pari, in the Legion." or "… drew
with …". A challenge (`ch`): "Valoria (Mistral Sea) challenged Svoboda (Frostmarch) in Par Pari, in the Legion: won 3–2." A revenge (`rvg`; `rv` is a chat line's reactions): "Valoria
(Mistral Sea) sought revenge on Svoboda …". A friendly match writes none.

### What the ops answer

- `ppState` → `{now, w, open, start, s1, season, ends, next, day, cup, offer: [{k, why: 'day' | 'home' | 'lot'}] × 3, me,
  def: {f: {theme: [i, j]}}, matches, older?, unseen, reg, readyAt, fr}`. `fr` is how many friendly matches are left today; `older`, the time of the last match listed, when a match lost before it may still be avenged. `day` is the theme of the day, `cup` the Cup's theme this
  week. `season` is 0 in the preseason; `ends` is when this season (or the preseason) ends; `next` when the week turns. `me` is `{s, g, gn, w, l, d, st, sh, hi, tickets, toNext, pl, ls?, top, cd}`, already carried into
  this season (`cd` the whole design, every kind, as `ppCd` gives it): `pl` the group index it would start the next season in, `ls` how the last season it played ended. `matches` are the last 20, newest first, each
  `{id, t, role: 'a' | 'b', them: {nm, rg, u?, fk?, npc?}, res: 'w' | 'l' | 'd', sc: [mine, theirs], d: my Seals change,
  up?: 1, th?: theme, ch?: 1, rv?: 1, fr?: 1, av?: 1, seen: true | false}` (`av`: lost, and it may still be avenged). `open` is false before `PP.START`; `day` is then the first day's theme. `me`
  also holds `fw` (1 once today's first win is taken), `rv` (1 while today's revenge is still to be taken), `pt`, `pn` and `lr` (› The Pot), `bs`, `xa`, `xd`, `cs`, `nb`, `ay?`, `tr`, `tq` and `lt` (› Your
  record, › While you were away, › Themes), and `fx`, `rb` and `ho`, the figures the nation keeps (› Achievements);
  with `pos: true` the answer holds `pos` (› Places).
- `ppDefend {th, p}` → `{ok: true, def: {f}}`.
- `ppPlay {th?, p, foe?}` → `{match, me, offer}`: `match` is the stored match (the player is always `A`) with its id; `me` as in
  `ppState`; `offer` the next four themes. With `foe` (a nation's id) the match is a challenge of that nation; with
  `rv` (the id of a match lost) a revenge.
- `ppFriendly {foe, th, p}` → `{match, fr}`: `match` as `ppPlay`'s, with `fr: 1` and no Seals; `fr` the friendly matches left
  today.
- `ppLost {t?}` → `{rows, next}`: `rows` as `matches`, only those with `av`; `next` the `t` to go on from, 0 when the seven days
  have been read.
- `ppRank {g?, at?, after?, before?}` → `{g, k, at: 'me' | 'top' | 'after' | 'before', own, rows, up, down, n?, me: {s, g, tickets}}`:
  `g` the group (the player's own if none), opened at the player's own place (`at: 'me'`, their own ladder only) or at
  the top; `after` / `before` the row (`[Seals, id]`) a page goes on from. `rows` most Seals first (equal Seals by id),
  each a board's row with `p` its place (null when a count failed) and `me: 1` for the player; on their own ladder `no`
  (why it cannot be challenged, a key of `PP_MEET_WHY`) or `win` and `loss` (the Seals a challenge won or lost would
  move) with `b` (the bonus above) or `x` (the share below). `up` / `down`: more rows that way; `n`: the nations on the
  ladder, opened at the top or at the player's place. Two `count()` queries a page (above and level with its first
  row), and one more when it opens.
- `ppSeen` → `{ok: true}`.
- `ppDesign {cd}` → `{ok: true, cd, top}`: `cd` the whole design as kept. An empty `cd` is the classic look.
- `ppCash` → `{ok: true, d, up?: 1, me}`: `d` the Seals paid, `up` when they moved the nation up a group.
- `ppFind` and `ppSwap` → `{draw: {n, sw, cards}}`: `n` the nations drawn, `sw` the free swaps left, `cards` those turned
  over in order, the last the nation met, each `{at: its place, u, nm, rg, fk?, s, g, gn, w, l, d, cd?, v?, win, loss,
  fw?, bk?, pot?}` (`win` / `loss` the Seals the match would move, `fw` the first win of the day in `win`, `bk` the comeback in it, `pot` what
  a win does to the Pot), or for a computer nation `{at, u, npc: 1, nm, rg, win, loss, fw?, bk?, pot?}`. `ppState` holds the same `draw` while one is kept.

Refusals (`failed-precondition`, `details.code`): `pp_closed` before Par Pari opens, `nation_too_young` (with
`readyAt`), `pp_tickets` when no ranked match is left ("25 more at 12:00 UTC", `ppMoreText`), `pp_picks` for picks that are not two cards of the hand,
`pp_theme` for a theme that is not offered (or, to `ppDefend`, not one), `pp_design` for a design with a kind or a piece the studio
has not, `pp_club` for a Club reward the nation has not opened, `pp_locked` (with `need`, the group index that unlocks it) for a piece not unlocked yet, `pp_foe` (with `why`,
a key of `PP_MEET_WHY`, or `now` when the match found it could no longer be met) for a nation that cannot be met,
`pp_revenge` (with `why`, a key of `PP_REVENGE_WHY`) for a match that cannot be avenged, `pp_friendly` when the day's friendly matches are played,
`pp_draw` for a swap before Find a match, `pp_swap` for a second swap (or none left to turn), `pp_pot` for an empty Pot.

## Part 2 and part 3

- **Part 2:** the boards (world, group, region, alliance, today's theme, the themes), the Hall of Champions, the Regional Cup and
  the shout-outs are built (20–21 December 2026, with the places, the report while away, why a match ended, the first
  win of the day and the record page). Still to come: seasons' rewards by the highest group, the Favoured card, the
  final week at 1.5× (placing every nation again at a season's start is already part 1, and replaces ideas 19 and 21),
  a friends board, Porphyry for the top 50, the rival region of the week.
- **Part 3:** achievements are built (› Achievements, 21 December 2026; the passport stamp per region beaten is still to
  come), unlocks (card backs designed in
  the Flag Studio, shiny cards, trophies, epithets, ribbons, rank badges), live duels, replays, scouting hints, edict hints.
