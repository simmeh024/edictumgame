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

- **A recipe, not a recording.** An anthem is `{s, v, st, mo, k, sc, bpm, du, ins, mv?}`: a seed, the composer's
  version, a style, an atmosphere, a key and scale, a tempo (60–160), a length (15/30/45/60 s, always ending on a held
  chord), the instruments (at least one that plays notes) and the melody's moved notes.
- **The same recipe gives the same notes everywhere.** The seeded generator uses its own `exp` and `sin` (`pexp`,
  `psin`), never the browser's, so every browser makes the same choices. `test/anthem.test.mjs` pins fingerprints of
  version 1.
- **Versions are kept for good.** `COMPOSERS = {1: compose1}`. A composer that writes differently is a new version
  (`COMPOSERS[2]`), never an edit of an old one, so an adopted anthem never changes. The game keeps an anthem from a
  newer version as it came, and plays it once the page is reloaded with the newer build.
- **Playing.** The AudioContext is created only after a tap. One anthem plays at a time (`ANP`). Leaving its page,
  closing the Studio or closing the tab stops it. Nothing ever plays by itself.

Fourteen styles (three of them the Club's), ten atmospheres, twelve keys in major or minor, twenty instruments (eight
of them the Club's).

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
| `anth` | shared (`nations/{uid}`) | everyone | the adopted anthem: `{nm, s, v, st, mo, k, sc, bpm, du, ins, at, ly?}` |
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
  nothing more.

The drafts and lyrics are in halves only their player writes, and the save already bounds their size (`validPrivate`).

## The Chancery Club

|  | Everyone | Club |
| --- | --- | --- |
| Lengths | 15 and 30 s | also 45 and 60 s |
| Styles | 11 | also Cathedral chorale, Grand fanfare, Court waltz |
| Instruments | 12 | also timpani, French horns, carillon bells, glockenspiel, synth pad, electric piano, bagpipes, accordion |
| Drafts | 1 | 5 |

Anyone can hear the Club's choices in the Studio. Only a member can keep or adopt them. An anthem adopted in the Club
keeps playing after the membership ends, and may be renamed; only new Club music needs the Club.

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
- `test/anthem-page.mjs` (`npm run test:anthem-page`, browser group 2) runs on a desktop in light and a phone in dark. It
  covers the locked card, the edict (blue, after 15 decisions), the Studio opening in the answer's style, the sequencer,
  a preview that really plays, drafts kept over a reload, adoption, the Overview player, and stopping when the page is left;
  the note editor (keys, buttons, a tap, one section put back, moves left with an old tune and brought back by Undo,
  adopted), rock, K-pop and cyberpunk with their bands, played, and the anthem's card before the script's.
- `test/anthem-recorded.test.mjs` (in `npm run test:fx`) covers the server's rule for recordings, the game's cleaning, the
  card for visitors and for the admin, adopting and taking off, and the files and the build.
- `test/anthem-recorded-page.mjs` (`npm run test:anthem-recorded-page`, browser group 10) runs the recording in a real
  browser. It previews and adopts a recording, plays, pauses and seeks it, stops it when the page is left, checks "As
  others see it" and a reload, and takes it off again. It also checks that a player who is not an admin is offered
  nothing and that the file is downloaded only once play is pressed.
