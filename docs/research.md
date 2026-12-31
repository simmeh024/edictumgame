# The National Research Programme

A long programme for the middle and the end of the game. A nation founds a National Research Laboratory, earns
Research Credits (RC) every day, and spends them on 720 technologies in six tracks (three until 22 December 2026).
Research ties the rest of the game together: it changes the economy, trade, building, war, spies, the currency,
mandate, field digs, space missions, expeditions, colonies, the museum, tourism, city mood, embassies and provinces, and it brings edicts, laws, Assembly conventions, letters, honours and alliance projects of its own.

Code: `game/edictum.html`, the section "the National Research Programme" (just before "military buildings"), with
its styles between `/* rs:start */` and `/* rs:end */`; `functions/research-rules.js` (what the server holds a
save to); `functions/civic.js` (the save permit calls `rsSettle`); `functions/alliances.js` (`alRsStart`,
`alRsGive`); `functions/treaties.js` (`trLic`, `trLicAns`); `functions/war-rules.js` and `functions/index.js`
(readiness); `jobs/fx/engine.mjs` (`researchOf`).

## For players

1. **The petition.** After 40 enacted edicts (60 until 28 December 2026; the count Space and Willow Street
   use: vetoes and letters do not count), the nation's scientists petition the government: the gold-bordered edict
   *A Nation of Discovery*, in the words of the nation's type of state (republic, crown, empire, sultanate, theocracy,
   people's republic, colony, borough). Its
   three answers are three **sites**, shown as pins I, II and III on a map in the edict, the way the founding edict
   shows its places (`rsLabSites`: for each kind, the suitable hex nearest the capital):

   | Site | Where | Advantage |
   | --- | --- | --- |
   | The university quarter | own land within 2 hexes of one of the nation's cities | +2 RC a day, Growth research 5% cheaper |
   | The coast | own coastal land | Trade research 10% cheaper |
   | The hills | own hills or mountains | War research 10% cheaper, and the laboratory's hex 30% harder to take |

   An answer whose kind has no hex within the borders is refused with a toast. A veto does not shut research out: the
   petition comes back after five more enacted edicts. Nations already past 40 get it at once.
2. **The laboratory.** *Research Lab* appears in the menu (Your nation) once the petition is granted, and not before
   (a veto leaves it hidden). The Laboratory tab shows the three kinds of site as buttons and a map framed on the
   nation's own land, with the answer's pin and a dot on every hex the chosen kind may take: never water, a city or
   another nation's land (`rsSiteWhy`). The player keeps the pin or selects another dot, names the
   laboratory and its scientific director, and picks the director's portrait from the Customise › Portraits pieces
   the nation holds. Five stages follow: site preparation; foundations and infrastructure; research facilities;
   scientific equipment and recruitment; inauguration. Each takes materials from the stock (given 10, 50 or all at
   a time, as for the Great Statue) and then hours of works: 1.5, 3, 4.5 and 12 for the first four, 6 for the inauguration
   (27 in all, before research that speeds building; the first three were 3, 6 and 9 until 28 December 2026). In all
   about 120 timber, 95 iron, 155 goods, 15 oil and 130 food, a few days' surplus for a nation of 60 edicts. The
   inauguration is in the national history, the newspaper and the bell, and pays the **Founding Research Grant of 12 RC**: Tier I's 2, 3 and 4.
   Works and studies whose time is up finish by themselves within seconds, whatever page the player is on.
3. **Research Credits.** From the inauguration: `10 + floor(Science & Technology / 5) + the land + the institution's
   bonus` a day, plus a few from technologies and research buildings (Technical College 1, Data Centre 3, Science Park
   6), counted while the player is away. The land (since 28 Dec 2026) gives **1 a day for every 200 hexes held**
   (`RS_RULES.landRc`, `landPer`; the server's `RS_LAND_RC`, `RS_LAND_PER`), up to the 7,000 of `HEX_MAX`, so 35 at
   most (it began at 1 for every 50, for a few hours). `rsTerrHexes` counts what the record shows (its core, claims
   and conquests), or what the map shows if that is less: a claim lost in war stays on record and earns nothing.
   International
   cooperation adds up to 30%, the nation's own science report up to 15%, research edicts and laws up to 30%. Of all
   that the nation keeps 80% (`RS_RULES.rk`, the server's `RS_RC_K`): the rest goes on the laboratory's running costs,
   shown as its own line under the credits a day (a fifth off everything since 24 Nov 2026). At Science 50 the
   laboratory gives 16 a day (20 before running costs) before its land and buildings.
   A laboratory that is not at work (held by an enemy, destroyed, or being rebuilt) earns nothing: see *The laboratory
   at war*.
   **The land office** (Overview, right-hand column) buys credits with land: **25 land credits for 1 RC**
   (`RS_RULES.lcPer`). The box shows the land credits waiting, what they are worth and what has been signed over so
   far, with buttons for 1 RC, 4 RC and everything the nation can afford. Only credits still to be spent are given up:
   land already claimed stays where it is, and nothing on the map changes. The running total (`n.nrp.lx`) comes off the
   land credits earned (`landEarned`), so the map, the land office on the map and Settings › Land all agree at once.
   Gains paused in Settings › Land hold the stored credits back here too; with automatic spending on, new credits may
   be claimed on the map before they can be signed over, and the box says so. The laboratory must be at work.
   **At the land limit** (since 11 Dec 2026: a nation may hold at most 7,000 hexes, `HEX_MAX`, and keeps at most 7,000
   claims, `CLAIM_MAX`) the land office pays **10 land credits for 1 RC** (`RS_RULES.lzPer`), counted apart in
   `n.nrp.lz`. A claim, a landing party or the engineers' reclamation past the limit is refused with the reason, and the
   refusal on the map (the claim panel, the land box, the Nation page's notice) offers the swap with a button
   (`game/parts/js/2026-12-11-hex-cap.js`: `rsCapRate`, `rsLandPer`, `landCapHTML`). The limit's rate needs a record that
   shows at least `RS_RULES.lzMin` (6,000) hexes, its core, claims and conquests (`rsRecHexes`), as the server checks;
   a nation that holds its land without it on record (bought from others) gets the usual 25.
   **The Materials Laboratory** (from 100 million people; [materials-centre.md](materials-centre.md)) turns materials
   and gold into credits, on top of the laboratory's own: no boost raises them and the running costs do not cut them.
4. **The research tree.** Six tracks (Trade, Growth and War, and since 22 December 2026 Exploration, Culture and
   Statecraft: *The six tracks*, below), each 24 tiers in six eras (Foundations I–IV,
   Industrialisation V–VIII, Modernisation IX–XII, National Excellence XIII–XVI, International Leadership XVII–XX,
   Golden Age XXI–XXIV), five technologies a tier: the tier's milestone (from the design's table) and four
   supporting technologies. A tier needs the whole tier before it; the milestone needs its tier's four. Later tiers
   need progress in other tracks too, whichever the player likes:

   | Tier | Also needs |
   | --- | --- |
   | IX–X | Tier IV complete in another track |
   | XI–XII | Tier VI in two other tracks |
   | XIII | Tier VIII in two other tracks |
   | XIV | Tier X in two other tracks |
   | XV | Tier XII in two other tracks |
   | XVI | Tier XIV in two other tracks |
   | XVII | The Grand Academy (the fifth institution) |
   | XVIII | Tier XVI in two other tracks |
   | XX | Tier XVIII in two other tracks |
   | XXII | Tier XX in two other tracks |
   | XXIV | Tier XXII in two other tracks |

   Some technologies also need a technology of another track (a lower tier), buildings (Banking a Market Hall,
   Central Banking a Central Bank, Military Engineering a Barracks and a Fortress, Environmental Restoration a Nature
   Reserve and a Recycling Works, Universal Healthcare a Hospital, Advanced Education a University), cities (Urban
   Planning three, Metropolitan Planning five) or a Grand Challenge. From Tier III every technology costs materials
   of its track (Trade goods and iron, Growth food and timber, War iron and oil, Exploration food and oil, Culture
   goods and timber, Statecraft goods and food). Tiers I–IV are researched at once;
   from Tier V a technology is **studied** once paid for: 2 hours a technology in Industrialisation, 6, 12, 24 and 36
   in the eras after, half as long again for a milestone, one study per track at a time.
5. **The page.** Five tabs: *Overview* (credits, generation, studies under way, what can be researched now, recent
   discoveries, the credits' make-up, scientific initiatives), *Research tree* (track selectors, era tabs, four tier
   columns of five cards with lines between them, a detail panel with the price, prerequisites, materials, study time,
   discounts, exact effects and exactly why a locked one is locked), *Laboratory* (the building drawn as it rises
   and grows, the director, the stages, the eight institutions, the Grand Challenges), *Alliance cooperation* and
   *Scientific record* (every discovery, stage, challenge, grant, letter and award by day, with filters). Above every
   tab stand four figures (`rsFigs`, 22 December 2026): the technologies with their share of the 720 and a bar in six
   parts, the credits with what they go towards (`rsNextUp`: in the first unfinished tier of each track, the cheapest
   that can be had now, else the cheapest to save for, with the time it takes), the credits a day, and the laboratory
   with its way to the next level (`rsLabNext`: the research its next institution asks, then the stages of its works).
   Each track has the owner's colour, one for the light and one for the dark theme, as `--rk`, with a shade of it for
   words as `--rkt` (`game/parts/css/2026-12-22-research-head.css`): on its card (count, share, tier and era, 24 blocks
   for its tiers, and one of its own pictures or else its sign) and on through its tree. Later eras
   can be inspected before they open. Only one era of one track is drawn at a time (20 cards). On a phone the four
   tiers stack in one column and the detail panel follows them.

## The laboratory on the map, and at war

The laboratory stands on one hex (`n.nrp.c`), chosen when it is founded and movable until the builders start
(*Move the site*). The World map, the visiting map and the founding map draw it with its own icon (`RS_FLASK`): a
flask in a paper disc ringed in the owner's colour, dashed while it is being built, with the institution's level
beside it close up. Its tip names the institution and its nation; the hex's panel says whose it is, and a hills site
adds its 30% to the hex's defence (`cityDefMult`, `cityDefNotes`).

Whoever holds the hex holds the laboratory (`rsLabWhere`: `held`, `lost`, `ruined` or `none`):

- **Taken.** If an enemy takes the hex in a war, nothing researched is lost: the technologies, the credits saved, the
  studies and the institution are all kept. But while it is held no research is done (`rsActive`): no credits, no
  discoveries, no studies finished, no works, no expansion and no Grand Challenge begun. The map icon turns red and is
  struck through, the drawing shows the enemy's flags and soldiers behind a line of tape, and the Overview says why.
  Retaking the hex (or getting it back at the peace) sets it to work again at once.
- **Destroyed.** The nation that holds another's laboratory hex can destroy it from the hex's panel (`rsRaze`): it
  salvages `30 + 10 × level` iron and goods, its goodwill with that nation falls by 10, and the deed is in its history (`rsraze`). The owner's
  next save sees it (`n.rsd`, newer than the site's placing `ft`) and the laboratory falls to ruins (`rsRuin`):
  no site, the stages back to the foundations (stage 1 of 5), the research and the institution's level kept.
- **Left behind.** A nation that moves to another region leaves its laboratory behind (`p.rg`), which counts as
  ruined in the same way.
- **Rebuilt.** A ruined laboratory is rebuilt from the Laboratory tab: the player chooses a site again (any kind,
  anywhere within the borders), and the four stages after the foundations are built anew. Research goes on once it
  reopens.

## The laboratory, drawn

`rsLabState` reads how far the works have got and `rsLabArt` draws it (the Overview card, the Laboratory tab and the
founding prompt), with a numbered bar of stages or levels under it (`rsLabProgressHTML`): a stage is three fifths
materials delivered and two fifths works done.

The drawing was made anew on 23 December 2026. It is SVG made in `game/lazy/labart.js`, a lazy page (docs/game-source.md)
fetched the first time the Research page shows it; until it is in, `rsLabArt` keeps its place with an empty picture that
has its words. By theme it is a clear morning (light) or dusk with the windows lit (dark), and the domes and the glass take
the player's accent. Behind it lies the kind of site chosen: a university town, the coast with a lighthouse and sails, or
mountains. The nation's own flag flies on the roof.

- **The works.** What is still to come is drawn in dashed outline. The old warehouse comes down as a digger clears the
  site and the hoardings go up; the foundations rise from their pit as the power line arrives; the walls rise in
  half-laid courses behind scaffolding; then the roof timbers, the slates, the portico, the lantern, the rooftop
  observatory and the mast, while a lorry brings crates and the first scientists arrive. A tower crane stands over it all
  and its load swings while the builders are at work. The inauguration brings bunting, banners, a ribbon and a crowd,
  and for three days fireworks.
- **The institutions.** Each adds its own building, rising the same way: an east wing, a west wing and a dome, a research
  tower, the Grand Academy's colonnade and great dome, an observatory pavilion with the flags of other nations along the
  avenue, a glass hall, a clock tower, and gilding, a fountain and a golden statue for the Eternal Academy. The view is
  close while there is only the laboratory and widens to the whole campus as it grows (`VIEW`).
- **Mishaps.** A destroyed laboratory is broken walls, rubble and smoke in the outline of what stood there; one held by an
  enemy has the enemy's flags, soldiers and tape, and no light on.
- **The small pictures.** The five building stages and the nine institutions are cards with a picture each (`labCards`,
  `js/2026-12-23-lab-art.js`), those to come pale. Each picture is an image made once (`pic`, a `blob:` address) for a
  theme, an accent, a flag and a site, so fourteen of them weigh little on the page.
- **The materials.** Under the cards the stage under way has a row for each material (`rsGiveRow`): its own bar, how much
  has come and what the nation has in store, with the buttons to send more, or the word that it is all delivered. The rising
  institutions and the Grand Challenges use the same rows.
- **Movement** stands still for players who prefer reduced motion. The picture is drawn anew only when the works have
  moved a whole hundredth, so the crane is not started again every few seconds.

`test/lab-art.test.mjs` draws every stage, level and mishap. The embassies are drawn with the same pieces
(`kit`; docs/embassies.md › The missions, drawn).

## Prices and balance

The average price per tier is 5, 8, 12, 18, 25, 35, 48, 65, 85, 110, 140, 175, 220, 275, 340, 420, 480, 550, 630, 720,
820, 930, 1,050 and 1,200 RC. Tier I's five cost 2, 3, 4, 6 and 10. From Tier II the four supporting technologies
cost 0.7, 0.85, 1 and 1.05 of the tier's average and the milestone the rest (1.4). The whole programme costs
**125,415 RC** before discounts.

The institutions (`RS_INST`) and the credits a day each gives at Science 50, before the running costs take a fifth:

| | Institution | Needs | RC a day |
| --- | --- | --- | ---: |
| I | The National Research Laboratory (its own name) | the petition | 20 |
| II | National Research Institute | one track at Tier IV | 30 |
| III | National Academy of Sciences | one track at VIII, another at IV | 40 |
| IV | Advanced Research Complex | one track at XII, two others at VIII | 55 |
| V | The Grand Academy | three tracks at XVI | 70 |
| VI | International Research Institute | three tracks at XVIII | 95 |
| VII | National Innovation Directorate | three tracks at XX | 130 |
| VIII | National (Royal) Society of Sciences | three tracks at XXII | 175 |
| IX | The Eternal Academy | three tracks at XXIV | 250 |

Names follow the type of state (Royal, Imperial, Pontifical, People's, Dominion, Borough; a sultanate's academy is the
House of Wisdom). Each is built in 3 to 8 stages of materials, more each time.

At Science 50 a player who spends everything: Tier I of a track on the first day, the first expansion (Tier IV of one
track) inside two weeks, the Foundations era of three tracks in about a month, Modernisation in months, three tracks to
the end in about three and a half years, and all six in twice that. The late game is held back by the cross-track gates, the materials,
the studies, the buildings and the Grand Challenges more than by credits. These times leave out the land's credits (28 Dec
2026), which shorten them: 1,000 hexes add 20 a day before running costs, the limit's 7,000 add 140.

**Discounts** come from international cooperation (an alliance's type and buildings, a joint study, an alliance's
completed research project, a licence) and the nation's own research committee and laws, **25% at most in all**.
**Credits** from international cooperation are 30% more at most.

## The six tracks

Asked by the owner on 22 December 2026: three more tracks that follow the same system as the first three (24 tiers, five
technologies a tier, the same prices, study times and prerequisites), for the systems the game has gained since.

- **Exploration** (`x`): expeditions, deep-sea finds, colonies and islands.
- **Culture** (`c`): the museum, tourists, parades and the mood in the cities.
- **Statecraft** (`s`): embassies, treaties, provinces, mandate and honest government.

**A nation's best three tracks count** (`RS_BEST`, `rsBest`): the gates of later tiers count any two other tracks, and
the institutions, the era and tier achievements and the Legacy of a Nation any three. Nobody falls behind, and nobody
has to study all six. For a nation that studied the first three only, nothing changed.

The later tracks' technologies are kept in a field of their own, `n.nrp.k2` (index 360 to 719), so a tab still open on
an older build reads and saves `k` as it always did. The server gives a save that lacks `k2` the saved record's back, and
keeps a study of a later track that such a tab dropped (`rsSettle`).

Their effects are hung on the game in `game/parts/js/2026-12-22-research-tracks.js`, whose header says where each acts.

## Effects

Every technology does something (`RS_DATA`, effects in `rsFxBits`), summed and capped at the catalogue's own totals
(`RS_FX_CAP`, so every one counts and nothing stacks past them):

| Effect | Where it acts | All 720 |
| --- | --- | ---: |
| Output of food, timber, iron, oil, goods | `economy()` (`rsEcon`) | +12.5%, +5.5%, +7%, +5.5%, +16.5% |
| Materials consumed | `economy()` demand | −8% |
| Trade efficiency, deals at once | `jvFlow` (every deal's flow), `maxDeals` | +22%, +3 |
| Prosperity, growth, army | the economy's effects, as an alliance's | +14%, +8.5%, +7% |
| Construction time, building costs | `bHours`, `bCost`, the laboratory's works | −11.5%, −9% |
| Land harder to take | `defenceMult` | +15.5% |
| Readiness | `readyMs`, `maxReady`; the referee's `milReady` (`rsWar`) | 18% sooner, +1 point |
| People lost to war, war materials | `wrPopFx`, `wrUpkeep` | −20%, −16.5% |
| Spy rolls, foreign covert operations | `spyParts`, `cvOdds` | +2, −15 points |
| Research Credits | `rsRateParts` | +20 a day |
| Mandate refill, field digs, space missions | `mdRate`, `digMod`, `mcHours` | +26%, +3, −20% |
| Currency | the currency job's development factor and forgery damage (`researchOf`) | +6 points, −30% |
| Expeditions: time, supplies, reach, rest, rolls | `xuTimeK`, `xuResK`, `expRange`, `xuParty`, `EXP_MODS` | −22%, −12%, +6 hexes, −5 minutes, +3 |
| Sea finds, salvage ships' reach | `dsHarbours` (a haul at most `DS_HM_MAX`) | +20%, +9 hexes |
| Settlers' voyages, a new colony's cost, colony upkeep | `lndPlan`, `lndCost` (peaceful landings only), `lndUpkeepOf` | −19.5%, −20%, −28% |
| A Dominion's wait, colony referendums, colonies' reach | `lnuWait`, `lnuOdds`, `lndReachOf` | −24 hours, +9 points, +2 hexes |
| Upkeep of cut-off land | `mpCutBill` | −22% |
| Museum visitors, takings, building time, restoring | `mwVisitors`, `mwTakings`, `mwFloorMs`, `mwRestoreCost` | +30%, +28%, −28%, −27.5% |
| Goods from tourists, appeal to migrants | `fxTouristGoods`, `migAppeal` | +30%, +4 |
| Parades: cost, mood; city mood | `pdCost`, `pdMoodOf`, `cxMood` | −20%, +3, +6 |
| Embassies: building time, materials, missions at once | `emStageCut`, `emSeatsFor` | −28%, −22%, +1 |
| Goodwill a mission can reach, war warnings | `emCapOf`, `emWarnOf` | +5, 9 hours earlier |
| Loss under Assembly sanctions | `sxLevyK` | −20% |
| Governors' loyalty, provincial councils' work | `prvLoyAim`, `prvFxOf` | +12, +24% |
| Mandate you can hold | `mdCap` | +2 |
| Buildings working harder (`bx`) | `nbCity` (output, prosperity, army, growth), `cityDefMult` (Fortress, Naval Dockyard), Military Hospital, Recycling Works, Granary, Observatory, Central Bank | up to +50% each |
| Figures once (`once`) | `applyEffects` when researched | Public Health +21 in all, and so on |

Nine buildings are unlocked by research: the Technical College (Public Education), Teaching Hospital (Advanced
Medicine), Data Centre (Digital Economy), Signals Station (Electronic Warfare), Wind Farm (Renewable Energy),
Science Park (National Innovation), Polar Station (Polar Exploration), Film Studio (Cinema) and National Archive (Civil
Service). No technology needs an alliance or the space programme: the whole programme can be
finished alone, on Earth.

## Mandate

Scientific initiatives (`RS_MD`, through `MD_COST`, `mdOk` and `mdSpend` on a copy, like every mandate spend):
emergency funding (3, halves a study's time, once a study), accelerating construction (3, halves a stage's works,
once a stage), a scientific report (2, RC +10% for three days, weekly), a research committee (3, one track 5% cheaper
for a week, fortnightly) and support for national innovation (2, Science & Technology +1, weekly).

## Edicts, laws, the Assembly, letters

- **Letters from the Laboratory** (`RS_LETTERS`): twelve gold-bordered letters from the scientific director as the
  research goes on (the inauguration, the first discovery, a scientist tempted abroad, medical trials, a foreign
  request, a minister's interference, a budget dispute, an accident, a conference, a new academy, a lifetime award,
  the Grand Academy). They adapt to the type of state, the laws, Science & Technology and earlier answers, some grant
  RC once, and none counts as an enacted edict.
- **Dilemmas** (`RS_DILEMMAS`): eight edicts that a technology makes possible (genetically bred crops, programs that
  decide, satellites over the nation's own streets, the last banknote, a national genome library, robots on the night
  shift, nuclear power, a space agency). Laws that need a technology first come through them (surveillance, data
  protection, a cashless economy, a basic income, a space programme).
- **Laws**: Open Science, Classified Research and a Research Ethics Board, each with an effect on research.
- **Research edicts** (`RSV_ISSUES`, ids `rsv-*`, 23 November 2026): sixty edicts, only once the laboratory is open,
  each of which speeds research up or slows it down, and says so on its options. Thirty-eight dilemmas (one chooses
  the track to put first), ten gambles (a loss has its own research effect) and four stories of three (a comet, two
  feuding professors, a new wing, a child prodigy). Four only come while a study is under way, and name it. The
  effects ride in an option's `e`: `rcb [pct, days]` Research Credits a day, `rcp [pct, days, track?]` prices,
  `rqn pct` the time left on every study under way, `rqs [pct, days, track?]` studies begun in the next days,
  `rcx -days` credits spent (so many days' worth). Four laws do it for as long as they stand: the Research Tenure Act
  (credits +5%), the Science Austerity Act (−10%), the Peer Review Act (studies 15% longer, research 5% cheaper) and
  the Fast-Track Science Act (studies 15% shorter); neither pair can stand together. Together, edicts and laws add at
  most 30% to the credits (`RS_RULES.edMax`); a study is never shorter than half its time (`qMin`) nor longer than
  three times it (`qMax`). The result says what changed; the Research page's overview lists the edicts at work, and
  its credits a day show their share. Credits are counted piece by piece between the moments a boost begins and ends
  (`rseEarn`), so a boost that ends between two saves counts for the hours it ran.
- **The Assembly**: seven scientific conventions (international health cooperation, scientific exchange, trade
  standardisation, environmental protection, international research funding, nuclear safety, arms control),
  proposed only by a nation that has researched their technology (`RS_ASM_REQ`); passed strong, each makes its law.
  They give their members benefits; no technology waits for another player's vote.

## Alliances and licences

- Each alliance type helps two tracks (a defence pact War and Statecraft, a trade bloc Trade and Exploration, a cultural
  union Growth and Culture, a research accord all six, 5% each); the research accord adds 5% RC. Its buildings: the Alliance Academy RC +5% a level;
  the Joint Observatory longer joint studies and cheaper space and astronomy research; the Cipher Office cheaper
  intelligence research; the Common Market, Bloc Exchange and Shared Granary cheaper trade, financial and agricultural
  research; the Grand Theatre social research; Embassy Row scientific exchanges; the Arsenal, Joint Fleet and Beacon
  Towers military engineering, naval and defensive research.
- The research accord's five joint studies (same treasury cost, length and Observatory as before) also make their
  track's research cheaper while they run: agriculture Growth, engineering Trade, warfare War, logistics Trade, Growth
  and Exploration, cryptography War, Statecraft and intelligence.
- **Research projects** (`rp` on the alliance's document): an officer begins one of its type from the treasury (or its
  Grand Challenge from alliance level 4); members give Research Credits, pledged in their own record (`nrp.ap`) and
  spent there, credited by the server once each (`alRsGive`, a watermark per member), at most 300 (1,200) a member.
  Completed, every member who gave has 8–12% off its track for 30 (90) days, and the alliance earns renown.
- **Licences** (`rsLic/<licensee>_<technology>`): a nation with a research pact in force licenses a technology it has
  researched to its partner, for a fee in materials by tier, paid by the licensee and credited once to the exporter
  (`nrx.lr`). The licensee pays 20% less for that technology for 30 days and still researches it itself. Once per
  technology per licensee (a declined one may be offered again after a week), three offers and three acceptances a
  week, both nations a week old with an open laboratory.

## Grand Challenges

`RS_CH`: the Great Accelerator (Tier XIII of Trade, 5 stages), the National Medical Research Centre (XIV of Growth,
5), the National Infrastructure Programme (XV of Growth, a Railway Station in three cities, 6), the Grand Academy
(the fifth institution, 6), the National University City (XVIII, 10), the International Financial Centre (XX of
Trade, 8), the National Heritage Complex (XXII, 60 museum pieces, 8), the Great Circumnavigation (XXI of Exploration, a
Harbour and a Map Room, 7), the World Exposition (XXII of Culture, a Theatre and a Palace of Culture, 8), the Palace of
Nations (XXII of Statecraft, a Diplomata and a Courthouse, 8) and the Legacy of a Nation (three tracks complete and any
six other challenges, 20). Each is drawn stage by stage, gives lasting effects, and several later
milestones need one finished.

## Honours

The Research achievement category: the laboratory, 1 to 720 technologies, every tier in three tracks, every era, every
track, every institution, every Grand Challenge, licences given and taken, a joint study, alliance research and the
twelve letters. Titles: the Scholar, the Innovator, Master of Commerce, Architect of Civilisation, Supreme Strategist,
Grand Explorer, Keeper of the Arts, Grand Chancellor, the Enlightened Nation and Architect of Eternity (360 technologies
and the Legacy of a Nation). An astrolabe for the arms, a
laboratory blueprint for the nation card, and a museum set, *Instruments of Discovery* (an astrolabe, the director's
notebook, a model steam engine, the first stethoscope, a vaccine's vial, a valve computer, a manuscript, the Grand
Academy's seal, the Legacy Register).

## Admin statistics

The admin portal's **Statistics › Research** tab (`game/edictum.html` `stResearch`, counted on the server by
`functions/stats-research.js`: `rowResearch` rides on `functions/stats.js` `nationRow` as `rs`, `researchSummary` on
`summarize` as `rs`) shows, for the world or one region:

- **Where nations stand** now, for this month's players and for all: short of the 40th enacted edict, the petition
  set aside (back five edicts later), the petition due, granted with no site chosen, building (stage I to V), at
  work, held by an enemy, destroyed or left behind, rebuilding.
- **The journey**: how many reached each step, from the 40th edict through the petition, the site, each stage, the
  inauguration, the first discovery and Tier V to 50, 100, 200, 300, 360 and all 720 technologies; the median time from
  the petition to the inauguration, and from founding to the petition.
- **On the way to the petition**: this month's players short of it by enacted edicts, and the ten nearest.
  **Waiting**: this month's players between the 40th edict and an open laboratory, the longest waiting first.
- **The laboratories**: sites chosen, the stage each one being built is on, the institutions reached.
- **The research**: technologies per programme, the furthest era, each track (technologies, the median and furthest
  tier complete, studies under way), discoveries, researchers, petitions and inaugurations each day for 30 days (from
  the scientific record), the most and least researched technologies.
- **Research Credits** earned, spent and held; **Grand Challenges** under way and completed; the research **laws** in
  force and the answers to the **dilemmas** and **letters**; licences, alliance pledges and initiatives; laboratories
  held by an enemy, destroyed, left behind, and enemy laboratories destroyed.
- **Nations with a programme**, the furthest on first, filtered by where they stand; **by region** for the world.

A nation's panel in the **Nations** tab gives its research in one line, and the export carries each nation's
`research` (the glossary explains the fields) and the technologies' names. A laboratory counts as **held by an
enemy** from `n.nrp.lo`, which the owner's game sets the first time it sees the laboratory's hex in another
nation's hands and clears when the hex is held again (or the laboratory falls to ruins), within seconds while the
owner plays (`rsLoDue`): it is as of the owner's last save. Tests: `test/stats-research.test.mjs` (in `test:fx`) and `test/research-stats.mjs`
(`test:research-stats`), and a check in `test/admin-e2e.mjs`.

## Data

`n.nrp`, shared (the save permit, the referee, the currency job and every player's game read it):

| Field | |
| --- | --- |
| `v`, `a`, `o` | version, petition granted, the kind of site (0 the university quarter, 1 the coast, 2 the hills) |
| `c`, `sc`, `rg`, `ft`, `rz` | the laboratory's hex, the petition's suggested hex, its region, when it was placed, when it fell to ruins |
| `lo` | when the owner's game first saw the laboratory's hex held by another nation (cleared when held again) |
| `nm`, `dn`, `dl` | the laboratory's name, director's name and look |
| `st`, `sg`, `su`, `sh` | stages built (0–5), materials given to the stage in progress, its works' end, hurried |
| `i` | inaugurated (credits count from here) |
| `l`, `xs`, `xg`, `xu`, `xh` | the institution (0–8), and the next one's stages likewise |
| `k` | technologies researched: 360 bits, 60 characters of base64url; index = track × 120 + (tier − 1) × 5 + slot, slot 0 the milestone |
| `k2` | the same for Exploration, Culture and Statecraft (index 360 to 719); absent while none is researched |
| `re`, `rs`, `ra` | RC earned and spent in all (the balance is `re − rs`), and the time they were counted to |
| `q` | studies `[index, start, end, paid, halved, saved]` |
| `gr` | grants received (`f` the founding grant, `a`–`d` letters') |
| `lx` | land credits signed over to the laboratory in all (the land office, 25 to 1 RC) |
| `lz` | land credits signed over at the land limit (the land office, 10 to 1 RC) |
| `ch` | Grand Challenges `{id: {s, g, u, h, d}}` |
| `ap` | RC pledged to alliance projects `[{t, a, q}]` |
| `lc`, `dc`, `rp` | licences taken, a research committee, a science report |
| `ed` | research edicts at work `[{k: c credits / p price / q study time, v: share (+ faster or cheaper), a, u: from and until, t: a track or none, id: the edict}]` (the last 12) |

`n.rsd`, shared: laboratories this nation destroyed, `[{d: their nation, c: the hex, t: when}]` (the last 10).

`n.nrx`, private (`NX_KEYS`): `h` the scientific record `[[t, kind, a, b]]`, `md` mandate initiatives, `lt` letters
answered, `lr` licence fees received, `dv`/`dvt` the petition's veto. Normalised on load (`rsCleanP`, `rsCleanX`).
Dissolving or starting over makes a new record, so research starts again; the server sees a new founding and
carries nothing over.

## Fair play

Every save passes the `civic` permit (`authorizeSave`), which calls `rsSettle(n, before, now, savedAt)` by the
server's clock before it signs the save:

- research is never lost: technologies, studies and credits the saved record held stay;
- credits earned grow no faster than `rsRateMax` (the record's Science, land by `rsRecordHexes`, institution and technologies, the research
  buildings, and every boost, less the running costs `RS_RC_K`) from the time they were last counted, never past the server's time; a grant counts once;
- Field Notes (the outfitters' Field naturalists refitted at tier II, 2026-11-23): each first find a save adds to
  `disc` (at most `RS_FN_MAX`, 3) may add as many credits as the line's tier II blocks (`xl.nat` `notes`, `x2.nat`
  1 to 5), once the saved record's laboratory is open (`rsFieldNotes`);
- the Materials Laboratory's credits come on top, at most its daily limit for the time since the save before (`mtcLimit`)
  and one Grand Experiment a week (`mtcSettle`): [materials-centre.md](materials-centre.md);
- land credits signed over (`lx`) never fall and never pass `rsLandMax` for the record's population (the game's
  `budgetOf` and `popMarkCredits`, plus `RS_LC_FREE`, 4,000, for milestones, cities, achievements, provinces, riddles,
  the outfitters and the bureau); what is new buys credits earned at `RS_LC_PER` (25) land credits to one. Land credits
  themselves live in the private half, which the server never sees, so this bound is what keeps the exchange honest;
- land credits signed over at the land limit (`lz`) never fall either, and buy credits earned at `RS_LZ_PER` (10) to
  one; what is new needs a record of at least `RS_LZ_MIN` (6,000) hexes by `rsRecordHexes` (16, its claims and its
  conquests), and `lx` and `lz` together stay within `rsLandMax` (what is new in `lz` gives way first);
- a new technology must follow its prerequisites and gates and be paid for (spent grows by at least its price less
  25%); one of Tier V or above must come from a study the saved record already held, finished by the server's time;
- a study must start after the saved record, last at least half its full time (`RS_Q_MIN`: emergency funding and the
  research edicts together never take more) and be paid when it starts; a study held may end sooner or later, never
  before half its full time from its start nor after three times it (`RS_Q_MAX`);
- the research edicts and laws may add `RS_ED_MAX` (30%) to the credits on top of every other boost;
- the institution rises one level at a time, only as far as the research allows;
- a pledge to an alliance must be paid for.

What it does not allow it takes back, and says so (`rs` in the permit's answer); the game takes the same back and tells
the player (`edictum:saved`). The device's clock is held to the server's (`RSV.skew`). A study's end makes the
technology only once a save carrying its start has landed. Saves from another device conflict on `rev` as always, so
credits are never counted twice. The referee reads readiness research from the record (`rsWar`), applied before the
Drill Ground as the game does; army and defence research flow into the saved army headline the referee and the rules
already bound. Nothing here adds a scheduled job or a listener per player: credits are counted lazily at each commit,
and the only new listener is a player's own licences.

## Tests

- `test/research.test.mjs` (in `npm run test:fx`): the catalogue (720, five a tier, the milestones, ids, icons, an
  effect each), prices (tier I, averages, 125,415, the grant), prerequisites (valid, lower tiers, acyclic, the gates),
  effects within caps, readiness for the referee, the credits formula and institution targets, the server's settle
  (clock manipulation, replayed saves, unpaid research, gates, studies, grants, levels, pledges, a nation founded
  again), the permit and the game's handling, the currency job's agreement, the petition, letters and dilemmas,
  Assembly conventions, alliances and licences, and the land office (the rate in both copies, the server's `budgetOf`
  and `popMarkCredits` against the game's, and a save's `lx` never falling, staying within the nation's size and buying
  credits at the rate).
- `test/research.mjs` (`npm run test:research`, a CI browser suite): the whole path in the browser, desktop light and phone
  dark: the petition at 40, a veto and its return, the menu, founding, five stages, the grant, three discoveries,
  a day away, the head and the six categories at six widths and text sizes, the tree's eras and locks, a study, the
  Grand Challenges, the record and the first letter; no sideways
  scroll on any tab on a phone.
- `test/research-head.test.mjs` (in `npm run test:fx`): the head's four figures and the category cards: the shares, the
  bar, what the credits go towards, the laboratory's next level, the pictures, and the owner's colours with every word
  in them at 4.5:1 or better in both themes.
- `test/research-edicts.test.mjs` (in `npm run test:fx`): the sixty edicts (ids, topics, effects within bounds, gambles,
  stories, appended last), the four laws and their conflicts, the game's bounds agreeing with the server's, the
  server's new study and credit bounds, and the effects' arithmetic on its own.
- `test/research-edicts.mjs` (`npm run test:research-edicts`, a CI browser suite): in the browser, desktop light and phone dark:
  the options' research lines, a boost, a study hurried and held up, studies begun quicker, a law and its rival, a
  track first, credits spent, a gamble, the Research page's edicts at work, and all 180 options ruled without an error.
- `test/civic.test.mjs` (emulators): the permit's settle, an alliance research project, licences.
  `test/rules.test.mjs`: licences readable only by the two nations.
