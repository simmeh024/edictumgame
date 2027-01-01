# The Anthem Studio (Hymnus Nationalis)

A nation composes its national anthem, listens to it, keeps drafts and adopts one. The anthem then plays on its nation
page and at the Games. Released December 2026; the bell announces it for a fortnight from 6 December 2026 (`AN_FROM`).

## How a nation gets it

The Ministry of Culture's edict **The Sound of a Nation** (`an-academy`) comes after the fifteenth decision (`AN_MIN`).
It is printed in royal blue with a gold edge (`--an-blue`, `--an-gold`), as the Office's edict is in crimson. It is
never drawn at random and never sent to a computer nation. Its three answers all found the National Academy of Music
and open the Studio for good (`n.anthU`). Each one chooses the style the first anthem starts in (`AN_PICK`, kept in
`n.anthP`):

| Answer | Who asks | Starts as | Effects |
| --- | --- | --- | --- |
| 1 | Culture Minister `{CUL}` | Orchestral, triumphant: brass, strings, drums, piano | culture +3, tax +1 |
| 2 | bandmaster Odile Marchetti-Brook | Traditional folk, peaceful: strings, piano, flute, harp | culture +2, happy +2, equal +1 |
| 3 | Defence Minister `{DEF}` | Military march, patriotic: brass, strings, drums, flute | mil +2, safety +1, culture +1 |

The Studio opens by itself over the edict's result as soon as the answer is given, and the result page has a button to
open it again. The player can change the style and everything else; a short line in the Studio says what the Academy
started with. A veto sends the edict back in three days. The edict is pushed after every older edict (last, after
Gerald's), so no edict number moves.

The Studio is in Customise › Studios (the card before the Script Studio's) and on the nation page's Overview, above the
script.

From the edict on, the card at the top of the player's own Nation page also has a line into it (`anHero`), with an
anthem or without one: "Compose our anthem in the Anthem Studio", then the anthem's name and "Anthem Studio" once one
is adopted, with the drafts saved or a draft waiting on the device. Other players, and "As others see it", see neither
the line nor the Overview card until an anthem is adopted.

## The composer

`src/anthem.js` (`window.EdictumAnthem`) writes and plays the music in the player's own browser with Web Audio. All
instruments are synthesised. Nothing is rendered on a server, no audio file is stored, and no outside service is used. The build
writes it as its own hashed file (`build.py`, `/*ANTHEM_URL*/`). The game fetches it only when the Studio opens or an
anthem is played (`anLoad`, 25 s time-out, retried on failure).

- **A recipe, not a recording.** An anthem is `{s, v, st, mo, k, sc, bpm, du, ins, mv?, ts?, fm?, sx?, mx?}`: a seed,
  the composer's version, a style, an atmosphere, a key and scale, a tempo (60–160), a length (15 to 90 s, always ending
  on a held chord), the instruments (at least one that plays notes), the melody's moved notes, and from the third edition
  a time signature, the order of the parts, who sits which part out and the mix.
- **The same recipe gives the same notes everywhere.** The seeded generator uses its own `exp` and `sin` (`pexp`,
  `psin`), never the browser's, so every browser makes the same choices. `test/anthem.test.mjs` pins fingerprints of
  version 1.
- **Versions are kept for good.** `COMPOSERS = {1: compose1, 2: compose1}`. A composer that writes differently is a new
  version, never an edit of an old one, so an adopted anthem never changes. The game keeps an anthem from a newer
  version as it came, and plays it once the page is reloaded with the newer build. Version 2 (the third edition, below)
  is the same composer with more to read: a recipe is version 2 exactly when it uses something of the third edition.
- **Playing.** The AudioContext is created only after a tap. One anthem plays at a time (`ANP`). Leaving its page,
  closing the Studio or closing the tab stops it. Nothing ever plays by itself.

Thirty-five styles (three of them the Club's, six opened by the Conservatory, one by the story Letters from Willow Street,
six sold in the Shop's Saga, Retro, Medieval, Floating World, State Banquet and Once Upon a Nation Packs), fifteen atmospheres, twelve keys in major
or minor, four time signatures (the style's own, 6/8, 5/4, 7/8), thirty-three instruments (eight of them the Club's) and
six lengths (60, 75 and 90 s the Club's).

### The second edition (December 2026)

- **Rock anthem, K-pop and Cyberpunk**, under *Popular* in the style list. Each has its own chords (`XPROG`, offered only
  in these three), rhythms, bass (rock eighths, a 3-3-2 pop bass, a synthwave octave bass) and drum-kit groove. Rock
  sets a tune over the guitar's power chords (muted chugs in a verse, ringing in a chorus); cyberpunk puts the guitar
  over the synth's sixteenth-note arpeggios; K-pop is synth-led with a big key change.
- **Energetic** and **Dark** atmospheres.
- **Eight instruments**, in five families (Orchestra, Percussion, Band, Folk, Electronic): electric guitar, bass guitar,
  drum kit and synth lead for everyone; synth pad, electric piano, bagpipes (a chanter over its own drones) and accordion
  for the Club. Every older style has a part and a drum-kit groove (`kt`) for each of them.
- **A suggested band** under the style (`AN_BAND`): *Use these* puts it on in one step, leaving out the Club's
  instruments outside the Club. *Randomise all* starts a popular style from its band.
- The new choices are marked **New** until 6 January 2027 (`AN_NEW_TO`).
- **No adopted anthem changes.** No older recipe can hold a newer style or instrument, so the newer instruments stand in
  the older styles' lists only where no older anthem reaches. 9,504 recipes in the older styles composed identically
  before and after, and the fingerprints are pinned for the newer styles too.

### The Conservatory's styles (6 December 2026)

- **Baroque, Sea shanty, Lullaby, Opera, Big band and Tango**, under *Conservatory* in the style list. A nation opens
  them with the Conservatory, a city building: Baroque with the building, then one more with each of its five upgrades
  (`AN_CV`, `anCvWhy`; see `docs/city-buildings.md`). Anyone may listen; a closed style cannot be saved or adopted.
- Each has its own chords (`YPROG`, keyed by style; `yp:1` in `ST`), rhythms (`RH`) and metre. Baroque runs its lines
  over a walking continuo; the shanty stomps in twelve with a bass drum (`DR.shanty`); the lullaby rocks in a soft 3/4
  with no drums; opera holds an aria's long notes over a swelling orchestra; big band swings its eighths with brass on
  the off-beats and a ride cymbal (`DR.swing`, `KIT.swing`); the tango puts its 3-3-2 in the bass (`DR.tango`,
  `KIT.tango`). The bass guitar leads every bass list, as in the older styles.
- The six are marked **New** until 6 January 2027. No older recipe can hold them, so no adopted anthem changes. Their
  fingerprints are pinned in `test/anthem.test.mjs`.

### Midnight Galop (9 January 2027), from the Shop

Piece `an-galop` of the Once Upon a Nation Pack, under *Once Upon a Nation Pack* in the style list, last in `STYLES`, held in the
Studio and by the server exactly as Skald's Hall is. A ball left in a hurry, at 152 a minute. `hurry` in `ST` plucks the chords
between the beats over a bass note on each. The musical box, the hooves and the clock belong to the kit: `box` rings the tune of
whichever instrument leads on a steel comb (keys 1 to 32, 71 under the note), the near and the off hooves are keys 77 and 78, and
`twelve` strikes the keynote twelve times on the church bell, the twelfth on the last chord: two strokes to a bar, or one on every
beat in an anthem shorter than fourteen bars. Without the kit it is a plain galop. Nothing in the suggested band is the Club's.
Version 2; no older anthem moves.

### Table Music (29 December 2026), from the Shop

Piece `an-tablemusic` of the State Banquet Pack, under *State Banquet Pack* in the style list, held in the
Studio and by the server exactly as Skald's Hall is. A waltz at 156 a minute on whatever is on the table. The glasses, the pot,
the castanets and the gong belong to the kit: `glass` in `ST` rings the tune of whichever instrument leads on tuned glasses
(keys 96 to 127, two octaves over the note), the copper pot is key 47, the lobster's castanets 75 and the gong 52, which is
struck at each chorus (`crk`) and on the last bar (`fin`). Without the kit it is a plain waltz. Nothing in the suggested band
is the Club's. Version 2; no older anthem moves.

### Summer Festival (28 December 2026), from the Shop

Piece `an-matsuri` of the Floating World Pack, under *Floating World Pack* in the style list, held in the
Studio and by the server exactly as Skald's Hall is. A ring dance in four at 104 a minute: a bamboo flute (`flute`) over a
strummed lute (`banjo`), a long zither (`koto`), great drums (`taiko`) and a hand bell that belongs to the kit (keys 81,
ringing, and 80, stopped with a finger). Its tune keeps to five notes (`pent` in `ST`): the fourth and the seventh of the
scale are left out in a major and a minor key alike, as in the songs of such evenings; every note is the composer's own.
Nothing in the suggested band is the Club's. Version 2; no older anthem moves.

### Danse Macabre (25 December 2026), from the Shop

Piece `an-macabre` of the Medieval Pack, under *Medieval Pack* in the style list, held in the Studio and
by the server exactly as Skald's Hall is. A quick dance in three at 132 a minute for a fiddle (`strings`), over chords that
go round between the keynote and the diminished chord a step below it (`YPROG.macabre`, tune and chords the composer's own;
nothing in it is anybody's waltz). The bones are the woodblock, the hand drum the kit's toms, and the church bell belongs
to the kit too (`toll`: keys 84 to 95, the note it tolls), so the suggested band holds nothing of the Club's. A minor key
suits it best, and the Studio's surprise can still give it a major one. Version 2; no older anthem moves.

### Roller Rink (24 December 2026), from the Shop

Piece `an-rink` of the Retro Pack, under *Retro Pack* in the style list, held in the Studio and by the
server exactly as Skald's Hall is (`AN_SHOP` in the game, `SHOP_STYLES` in `functions/anthem-rules.js`). A kick on every
beat at 118 a minute, the open hat between them, claps and the snare on two and four, a bass that jumps in octaves (the
older `octave` bass), an electric guitar's short chords off the beat (`sk`; the suggested band holds nothing of the Club's, so whoever buys the pack
can adopt it) and the tune in high strings, over the round
IV V iii vi (`YPROG.rink`, `RH`, `DR` and `KIT` of its own). Version 2; no older anthem moves (9,600 recipes composed
identically before and after).

### Skald's Hall (23 December 2026), from the Shop

The first style the Shop sells: piece `an-skald` of the Saga Pack (docs/shop.md, The Saga Pack), under *Saga Pack* in the
style list, after every older one in `STYLES`. A lyre (the harp) carries the tune at 72 beats a minute over a drone of low voices without
words and a slow skin drum (the taiko, in the suggested band), in open fifths and a flat seventh (`YPROG.skald`, `RH`, `DR`
and `KIT` of its own, `mode: 1` as Medieval). It needs nothing new of the composer, so no older anthem moves (870 recipes
composed identically before and after). It is version 2, as every style since the third edition.

- The Studio leaves it out while the Shop does not sell the pack (`anStyShown`), then shows it closed (`anCvWhy`) to a
  nation without the piece. Anyone may listen; a closed style cannot be saved or adopted.
- The server holds it too, as it holds the Club's: see The server's part.

### The third edition (7 December 2026): composer version 2

Everything here is open to every nation, except the 60, 75 and 90 second lengths, which are the Club's (45 s left the
Club).

- **Eight styles**: Mariachi (in three, trumpets and an oompah), Samba (a surdo on the second beat, chords chopped around the beat), Reggae (the chords on
  the off-beats, a one-drop), Celtic reel (a reel's eighths and a bodhrán), Gospel (in twelve, organ, choir and claps),
  Chiptune (an 8-bit square lead), Film epic (strings, brass and taiko) and Space ambient (no drums, long pads). The
  style list groups them under *Popular* (reggae, gospel, chiptune), *World* (mariachi, samba, reel) and *Screen* (epic,
  space). Each has its own chords (`YPROG`), rhythms (`RH`), metre, drum pattern (`DR`) and kit groove (`KIT`), and a
  suggested band (`AN_BAND`).
- **Five atmospheres**: Playful, Hopeful, Nostalgic, Defiant and Romantic.
- **Thirteen instruments**: trumpet, saxophone, harpsichord, marimba, steel drum, banjo, mandolin (tremolo), sitar (a
  drone and a buzzing pluck), koto, pan flute, taiko (a great and a small drum), handclaps and an 8-bit chip (a pulse
  wave). Taiko and handclaps are percussion, so they never carry an anthem alone. The families gain *World* (steel drum,
  sitar, koto).
- **Time signature** (`ts`: `'6/8'`, `'5/4'` or `'7/8'`) over any style (`MT`, `metred`): its own bar, beat and rhythms,
  the style's chords and instruments kept. Left out, the style keeps its own (shown as *The style's own · 4/4*).
- **Order of the parts** (`fm`, up to 24 of Theme `A`, Refrain `C`, Bridge `B`, Reprise `R`): the parts after the intro
  in the player's order, dragged or moved with the arrows, with *+ Theme* and the like, *Leave out the bridge* and *The
  refrain once more*. The length holds a number of parts (`a.q`): more are shown dashed and left out, fewer make a shorter
  anthem. A part moved takes its tune with it: its first three bars are the same notes wherever it stands (now and then
  an octave apart), and only its last bar fits what follows.
- **Who plays when** (`sx`, `{part: [instruments]}` for intro, A, C, B, R, coda): a grid of dots; an instrument sitting a
  part out has no notes there, and nothing else changes.
- **Mixer** (below the lyrics; `mx`, `{instrument: [level 0–150 per cent, place −100 left to 100 right]}`): M mutes (level 0), S solos
  (heard alone while listening, in the Studio only, never saved), a level and a place for each. The mix is applied as
  the anthem plays (each lane's gain and stereo panner in `Sess`; `E.mix` while it plays), so moving it composes nothing
  again (`anArrKey` leaves it out) but it is part of the music (`anMusic`), so a new mix is a new adoption.
- **Show me four**: four new tunes with the same settings side by side, each with a player; *Use tune B* makes it the
  tune (Undo brings the old one back).
- **The Hall of Anthems** (below).
- **Versions.** `need` (`E.need`, the game's `anNeed`, the server's `anNeed`) says 2 for a recipe that holds a third
  edition style, atmosphere, instrument, 75 or 90 s, `ts`, `fm`, `sx` or `mx`, else 1. The Studio sets `v` to exactly
  that after every change (`anTidy`), so an anthem that drops the third edition's choices is version 1 again and an
  older page still plays it. The server refuses a recipe whose `v` is below what it needs, and checks `ts`, `fm`, `sx`
  and `mx` strictly (unknown parts or instruments, duplicates, values out of range).
- **No adopted anthem changes.** 9,600 version 1 recipes (every older style, atmosphere and length, six instrument sets,
  moved notes) composed identically before and after. The new styles, atmospheres, metres and the order of the parts
  have pinned fingerprints in `test/anthem.test.mjs`.
- The new choices are marked **New** until 6 January 2027.

### Moving the melody's notes

The sequencer's first lane is the **Melody**, every note of the tune. A player chooses a note by a tap, a click or the
arrow keys (Left/Right, Home/End) and moves it up or down by scale steps: the ▲/▼ buttons, the Up/Down keys (Shift for
seven steps), or a drag up or down. A moved note is marked in violet, and each part's label counts its moved notes. The
editor puts back one note, **one section's notes** (the others keep theirs) or every note. The moved note is heard on its
own when nothing is playing.

- `mv` is `[[tick, steps]]`: in time order, each tick once, 1 to 7 steps, at most 400 notes. The composer applies the moves
  after the tune is written, and every octave is still chosen from the tune as composed, so moving one note never moves
  another. An anthem without moves is the anthem as composed.
- The moves belong to their tune. A change to the seed, style, atmosphere, scale, tempo or length writes another melody,
  so the moves are left behind (a toast says so, and Undo brings them back). The key, the instruments and the title keep
  them.
- The server checks the moves strictly (`anMoves`) and counts them as music: a moved anthem is a new adoption.

## Where it is kept

`src/shim.js` splits the nation's record:

| Field | Half | Who reads it | What |
| --- | --- | --- | --- |
| `anth` | shared (`nations/{uid}`) | everyone | the adopted anthem: `{nm, s, v, st, mo, k, sc, bpm, du, ins, mv?, ts?, fm?, sx?, mx?, at}` |
| `anthL` | private (`nationx/{uid}`) | anyone who opens the nation page | its lyrics, up to 2,000 characters |
| `anthU` | private | as above | when the edict opened the Studio |
| `anthD` | own (`nationp/{uid}`) | the player | the saved drafts, each a recipe with its own lyrics and time |
| `anthP` | own | the player | the edict's answer (0–2): the style a new anthem starts in |

The page cleans every field on every read (`NORM_HOOKS`). Composing, randomising and listening write nothing; only
**Save draft** and **Adopt anthem** commit. Work not saved is kept on the device (`sdrKeep('anthem')`), like the other
Studios.

### On the server

Every save settles the adopted anthem in the save's own transaction (`functions/civic.js`, `settleSave` →
`functions/anthem-rules.js`, `anSettle`):

- an anthem that is not a sound recipe is refused, and the one saved before stays;
- `at` (the adoption) is the server's clock when the music or title changed, else the time saved before;
- music that uses the Club's styles, instruments or lengths is adopted only by a member. A nation outside the Club
  keeps the anthem it had. The Club is read only when such music is new (`anNeedsClub`), so an ordinary save reads
  nothing more;
- new music in a style the Shop sells (`SHOP_STYLES`: Skald's Hall) is adopted only by a nation whose finery
  (`finery/<uid>` c, written by the Shop's server from what was paid for) lists its piece (`anNeedsPiece`, one read, only
  for such music). An anthem already adopted is kept, and may change its title.

The drafts and lyrics are in halves only their player writes, and the save already bounds their size (`validPrivate`).

## The Chancery Club

|  | Everyone | Club |
| --- | --- | --- |
| Lengths | 15, 30 and 45 s | also 60, 75 and 90 s |
| Styles | 25 (the Conservatory's six once its building opens them) | also Cathedral chorale, Grand fanfare, Court waltz |
| Instruments | 25 | also timpani, French horns, carillon bells, glockenspiel, synth pad, electric piano, bagpipes, accordion |
| Drafts | 1 | 5 |

Anyone can hear the Club's choices in the Studio. Only a member can keep or adopt them. An anthem adopted in the Club
keeps playing after the membership ends, and may be renamed; only new Club music needs the Club.

## The Hall of Anthems

Every anthem adopted in the region, to hear and to stand for. It opens from the Studio's bar and from the anthem card on
any nation page, observers included (`anHallOpen`, a dialog). The list is every player nation of the region with an
adopted anthem (`allNations`), each with its flag, title, style, length and a player; it sorts by *Most stood for*,
*Newest* or *A to Z* and searches by nation or title. Closing it stops what it plays.

- **Stand for it.** A nation stands for (or sits down again for) another nation's anthem in its own region, never its
  own: the civic op `anStand {to}` (`functions/civic.js`), in a transaction, with the usual eligibility (guests too),
  paced like the other reactions. It refuses `an_own`, `an_missing` and `an_region`.
- **A count for each adoption.** `anHall/{region}` is `{s: {uid: [at, count]}}`: when a nation adopts anew (a new
  `at`), its count starts again from nothing. What a player stood for is `anHallMe/{uid}` (`{k: ['uid@at', …]}`, the
  latest 300).
- `firestore.rules`: `anHall` is public to read, `anHallMe` only to its player; only the server writes either.
- Offline (local mode), the Hall lists and plays the anthems, and nobody stands.

## The Games

The winner's anthem gets a gold play button on the podium and in the medal ceremony (`anGoldBtn`). It plays only when
tapped, at the game's sound volume.

## Recorded anthems (7 December 2026)

The owner asked for a song of their own as their nation's anthem: "make this song my national anthem, because I am the
admin, and admin says so, other players can play it of course". So a nation can also have a **recording** as its
anthem, an audio file that ships with the site.

- **The files.** Each recording is an MP3 in `src/anthems/`. The build writes it as a long-cached
  `/assets/anthems/<name>.<hash>.mp3` and fills in the game's `AN_REC_URLS`. The game lists the recordings in `AN_REC`
  (name, artist, file, length, lyrics), and the server lists their ids in `AN.REC`. A test checks that the two lists
  agree and that every file is there. The first recording is *Diplomatic Boom Boom* (`boomboom`, 4:30), the owner's own
  song.
- **Who adopts one.** Only an admin, for their own nation. Their own Overview card lists the recordings, each with a
  preview button and **Make it our anthem**. This sets `n.anthR = {id, at}` in the shared half and names the nation's
  anthem after the song (`n.anthem`). The server settles it in every save (`anRecSettle`, after `anSettle`): it is kept
  only from a save by an account with the `admin` claim, and `at` is the server's clock. Anyone else's save keeps what was
  saved before. Anyone may take theirs off.
- **Who hears it.** Every player. The nation page's card shows the recording, with the artist, its length, the date it
  was adopted, a player (play, pause, a click or the arrow keys to seek) and the lyrics. The Games' gold button and the
  Conservatory's premiere line play it too. The own Nation page's top line names it, with a play button. Everything
  plays through the same player as a composed anthem (`ANP`, with one `<audio>` for the whole page), so one anthem plays
  at a time and leaving its page stops it. The file is downloaded only when someone presses play.
- **The composed anthem stays.** `n.anth` is left as it was. **Back to our composed anthem** (or **Stop using the
  recording**, when there is none) takes the recording off, and so does adopting an anthem in the Studio. The Studio says
  when a recording is the anthem.
- A recording does not count for the anthem achievements, which are about composing.
- **A recording made for one nation (14 December 2026).** The owner asked: "add this song as anthem to the player: Roman
  Empire in the sunken kingdoms". *Legions at Dawn* (`legions`, 3:05, by funksymphonies133) is made for that nation: its
  `AN_REC` entry has `for`, the uid of the nation's player (`6ZJ6htyGsKaHuNqQtGCaOcdZgNe2`, the one Roman Empire in the
  Sunken Kingdoms), and the server has the same in `AN.RECFOR`. Only that player may adopt it: not another player, and
  not an admin either (`anRecSettle` takes the saving account's uid). It becomes the nation's anthem by itself at the
  player's next save with this build (`anRecGive`, a commit hook), and a toast tells them so. It is put back at every save
  while the nation has no recording, so a tab of an older build, which does not know the recording and drops it, cannot
  take it away for good. Once the player takes it off (**Back to our composed anthem**, or adopting an anthem in the
  Studio) the id goes into `n.anthRX` (private half) and it is never put back by itself. Their own card then offers it
  under **Recorded for your nation**, with **Make it our anthem**, which takes it out of `anthRX` again. An admin's card
  does not offer another nation's recording.

## Achievements (category The National Anthem)

- Hymnus Primus (bronze): adopt a first anthem.
- National Harmony (bronze): adopt an orchestral anthem.
- Voice of the Nation (silver): adopt an anthem with lyrics.
- Maestro (silver): adopt or save an anthem for five instruments or more.

People's Song and Gloria Aeterna wait for anthem competitions.

## Competitions later (Phase III)

The anthem is ready for Certamen (`docs/certamen.md`) as a category. An entry is an immutable copy of the recipe and
lyrics at the time of entry, `{nm, s, v, st, mo, k, sc, bpm, du, ins, ly}`, held in the entry (`d`) like every other
category's copy. Because the composer keeps every version, a gallery replays exactly what was entered, even after the
nation adopts another anthem. People's Song (most votes in an anthem week) and Gloria Aeterna (three wins) would then be
added to the category `anth`.

## Tests

- `test/anthem.test.mjs` (in `npm run test:fx`) covers the composer's determinism and fingerprints, every setting
  mattering, the game's cleaning, the edict and its picks, the server's rules, and the build and shim wiring.
- `test/anthem-page.mjs` (`npm run test:anthem-page`, a CI browser suite) runs on a desktop in light and a phone in dark. It
  covers the locked card, the edict (blue, after 15 decisions), the Studio opening in the answer's style, the sequencer,
  a preview that really plays, drafts kept over a reload, adoption, the Overview player, and stopping when the page is left;
  the note editor (keys, buttons, a tap, one section put back, moves left with an old tune and brought back by Undo,
  adopted), rock, K-pop and cyberpunk with their bands, played, and the anthem's card before the script's. The third
  edition: every one of the 33 instruments rendered alone offline (sound, no error), the eight new styles with their
  bands played, a time signature, the mixer (mute and solo heard on the playing lanes, a level and a place), the order of
  the parts, who plays when, Show me four, 45 s free and 90 s the Club's, and the Hall from the anthem card.
- `test/anthem.test.mjs` also pins the third edition: the new styles' chords end where their kind ends and every rhythm
  fills its bar, every style composes in every time signature, a moved part keeps its tune, a part sat out loses only
  its notes, the mix changes no note, and the composer, the game and the server agree on the version each recipe needs
  and on its music string.
- `test/anthem-recorded.test.mjs` (in `npm run test:fx`) covers the server's rule for recordings, the game's cleaning, the
  card for visitors and for the admin, adopting and taking off, and the files and the build.
- `test/anthem-recorded-page.mjs` (`npm run test:anthem-recorded-page`, a CI browser suite) runs the recording in a real
  browser. It previews and adopts a recording, plays, pauses and seeks it, stops it when the page is left, checks "As
  others see it" and a reload, and takes it off again. It also checks that a player who is not an admin is offered
  nothing and that the file is downloaded only once play is pressed. With the test nation standing in for the Roman
  Empire, it checks that *Legions at Dawn* becomes the anthem at the next save, plays from its own file, stays off once
  taken off (also after a reload), and is adopted again from **Recorded for your nation**.
