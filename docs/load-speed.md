# The load-speed budget (#784)

Citadel Ares 1a, *Foundations*: before any Citadel Ares code lands, measure how fast the game starts on a phone, and
make CI fail when the game's main file grows past a budget or its first paint gets slower than a margin. New pages that
only some players open load their code only when opened (lazy pages).

In short:

| What | Where | Fails a pull request when |
|---|---|---|
| **Size ceilings** | the **Bundle size** check (`.github/workflows/size.yml`, `scripts/bundle-size.mjs`) | game.js or the start-up total weighs more than its ceiling in `scripts/load-budget.json` (and grew) |
| **Growth budget** (since November) | the same check | a watched file grows by more than 20 KB brotli, unless it has the label `size-ok` |
| **First paint** | the **Load speed** check (`.github/workflows/load-speed.yml`, `scripts/load-speed.mjs`) | first paint on a phone is slower than its base's by more than the margin, in two rounds and by more than chance explains, unless it has the label `speed-ok` |
| **Lazy pages** | `game/lazy/<name>.js`, [docs/game-source.md › Lazy pages](game-source.md#lazy-pages-code-fetched-when-its-page-is-first-opened) | (a way to stay under the ceiling) |

Neither check is required for merging (Settings › Branches decides that); both show a red cross and a table on the pull
request.

## The baseline: 12 December 2026, before any Citadel Ares code

Lab figures from `test/perf/baseline.mjs` ([docs/initium-maxima/baseline.md](initium-maxima/baseline.md) says how it
measures and how to read it): one PC, the game in its local mode (no backend), not field data. Build: main at
fcdd3d4 (`game.d408d1a0ad.js`, 10.6 MB, 2,797 KB brotli). PC: Intel Core i5-1235U, 16 GB, Windows 11, Node 24.19,
chrome-headless-shell 156. 10 runs of each; no run started on a busy PC (median 19% busy before a run). Raw samples:
[initium-maxima/baseline-2026-12-12.json](initium-maxima/baseline-2026-12-12.json).

**Phone** (CPU 4× slower, 390×844 at 3×, slow 4G: 150 ms more a request, 1.6 Mbit/s), median (p75):

| Scenario | First paint | Time to play | game.js runs | Downloaded |
|---|--:|--:|--:|--:|
| cold: a first visit (the front page) | 2.36 s (2.52) | 27.4 s (29.3) | 2.4 s (4.0) | 4,954 KB |
| warm: a returning player, everything cached | 0.77 s (1.33) | 6.9 s (12.2) | 5.7 s (10.2) | 3 KB |
| deploy: a returning player after a deploy | 0.77 s (0.90) | 21.5 s (22.2) | 5.9 s (6.5) | 2,738 KB |

**Desktop** (no throttling, 1440×900), median (p75):

| Scenario | First paint | Time to play | game.js runs | Downloaded |
|---|--:|--:|--:|--:|
| cold | 0.19 s (0.22) | 0.91 s (1.19) | 0.49 s (0.69) | 5,053 KB |
| warm | 0.89 s (1.01) | 0.89 s (1.00) | 0.47 s (0.55) | 3 KB |
| deploy | 0.47 s (0.48) | 1.18 s (1.41) | 0.70 s (0.83) | 2,738 KB |

- **First paint** is the first thing painted (FCP). **Time to play** is the game's own page on screen ("shown": two
  frames after its first render). **game.js runs** is compiling and running game.js, its first render included.
- **On a phone the download decides a first visit**: the front page paints at 2.4 s, but the game is ready only at
  27 s, after 4.9 MB on slow 4G. Every 100 KB of brotli is about half a second more there. That is why the ceilings
  are on the download.
- **A returning phone player waits for game.js to run**: 5.7 s of the 6.9 s, in one long task. Lazy pages keep code
  that only some players need out of that.
- **First paint varies most for a returning phone player**: in ten runs it came at about 0.7 s six times and at about
  1.4 s four times (`warm` p75 1.33 s). Why, and what was done about it on 26 December 2026: "The loading screen is
  painted first", below.
- Against the first Initium Maxima baseline (11 December, main at a41ea1d), a day and about 130 KB of brotli earlier,
  the figures are within the spread (phone cold first paint 2.33 → 2.36 s, time to play 27.5 → 27.4 s).

## The budget (`scripts/load-budget.json`)

**Ceilings** (`ceilingsKb`): the most a file may weigh, in brotli KB (1 KB = 1,000 bytes), as Firebase Hosting serves it.

| File | On 12 Dec | Ceiling | Room |
|---|--:|--:|--:|
| game.js | 2,797 KB | 3,000 KB | 203 KB (7%) |
| start-up total (everything loaded before play) | 4,599 KB | 4,800 KB | 201 KB (4%) |

- The Bundle size check fails a pull request that leaves one of them over its ceiling, if it grew. The label `size-ok`
  does not lift a ceiling: that is what the per-pull-request budget is for.
- A file already over its ceiling (say a ceiling was lowered) passes as long as a pull request does not make it bigger.
- 200 KB of brotli is about 750 KB of minified code: room for Citadel Ares's rules, its ledger and the like, which every
  page needs. Its pages, and anything only some players open, go into lazy pages.
- To move a ceiling, change the number in `scripts/load-budget.json` in a pull request of its own, saying why. The
  numbers were chosen when the budget was set, without a decision from the owner: change them freely.

**First paint** (`firstPaint`): how the Load speed check judges.

| Setting | Value | |
|---|---|---|
| `profile` | `phone` | CPU 4× slower, 390×844 at 3×, touch, slow 4G (150 ms more a request, 1.6 Mbit/s) |
| `scenarios` | `cold`, `warm` | a first visit (the front page); a returning player with a saved nation and warm caches |
| `runs` | 5 | of each build per round |
| `minRuns` | 3 | of each build must reach the game, or there is no verdict (and the check fails) |
| `slowerPct`, `slowerMs` | 15, 200 | the margin: 15% of the base's average or 200 ms, whichever is more |
| `chancePct` | 1 | a slowdown over the margin counts when dealing the same runs out at random gives one as big in at most 1% of the deals |
| `maxRounds` | 3 | while a slowdown is over the margin but in doubt, it measures on, up to three rounds |

## The Load speed check

On every pull request that changes more than documents:

1. It builds the pull request (the merge commit GitHub tests) and the commit it merges into, with their own `build.py`.
2. It runs the start-up harness (`test/perf/baseline.mjs`, [docs/initium-maxima/baseline.md](initium-maxima/baseline.md))
   on both, **taking turns run by run** on the same runner: a busy or slow runner slows both alike, and the phone is
   throttled the same way for both. The game runs in its local mode (no backend).
3. It compares the builds' averages. When first paint is over the margin, it measures **a second round** and judges both
   rounds together: a slowdown has to show twice. It also has to be **more than chance**: the check deals the measured
   runs out to the two builds at random, 20,000 times, and a slowdown counts only if at most 1% of the deals show one as
   big. When two rounds leave that open, it measures a third; still open after that, the check passes with a warning
   ("in doubt").
4. It writes a table to the run's summary: first paint (judged), time to play (the game's page on screen), how long
   game.js takes to compile and run, and the KB downloaded, for the base and the pull request. Only first paint is
   judged; the rest is there so a change can be seen. The download is held by the size ceilings.

The measurement is kept in the Actions cache under both commits, so a re-run or the label `speed-ok` judges again
without measuring. The runs are attached to the workflow run for 14 days (`load-speed-<PR>-<attempt>`). It takes about a
quarter of an hour, half an hour with a third round; it never delays the required checks.

Until 26 December 2026 it compared the builds at their 25th percentile. A returning player's first paint then came in two
groups ("The loading screen is painted first", below), and which group the 25th percentile fell in was chance. Of 29 runs
of the check on 24 and 25 December, the old rule fails three and the new one one: there the pull request's game was 1.3 s
slower to draw, in both rounds, and first paint waited for that. In pull requests simulated from those runs' figures (300
of each kind), the share that fails:

| | 25th percentile | Average, and not by chance |
|---|--:|--:|
| Same code, 20 to 50% of the visits painting early | 10 to 18% | 1 to 2% |
| Every visit paints 0.3 s later | 100% | 100% |
| The early paint is lost altogether | 100% | 100% |
| The early paint is lost in half of the visits | 8% | 87% |
| A first visit's paint 20% slower | 100% | 100% |

**When it fails:**

- *Slower than the margin:* look at what the pull request adds to the start-up path (the front page, the stylesheet,
  the scripts before the first paint). Move what is not needed at once into a lazy page. If the slowdown is wanted,
  add the label `speed-ok`.
- *Could not judge:* too few runs reached the game. The harness's output in the job's log says why (a page error, a
  timeout). A pull request that breaks start-up shows here first.

To run it on this PC (the CPU must be quiet: other sessions' test suites slow the runs):

```
python build.py --out C:\dev\ls-base     (on the base, e.g. a worktree of main)
python build.py --out C:\dev\ls-head     (on the branch)
node scripts/load-speed.mjs --base C:\dev\ls-base --head C:\dev\ls-head --out C:\dev\ls-result
node scripts/load-speed.mjs --judge C:\dev\ls-result
```

## Start-up made smaller (14 December 2026)

On 14 December the start-up total was 4,793 KB, 7 KB under its ceiling. Measured options went to the owner, who picked
four. This pull request carries three of them; the Mentor Desk as a lazy page is a pull request of its own.

| Change | Start-up saving (brotli) |
|---|--:|
| **One map file per region.** Every region's baked map is a file of its own, `assets/maps-<region>.<hash>.js` (`scripts/bake-maps.mjs --split`), and the page loader fetches only the one the page will show (build.py, `game_loader`'s `'@map'`), decided by the game's own rule: a tester's tab in the Reach, a region observed or seen in an admin's player view, the saved nation's region, the region chosen for founding, a recruiting link's, or the first region. All 27 together were 161 KB; the largest region is 8 KB. | 152 KB |
| **The Firebase SDK bundled without re2js.** The compat app, auth and firestore are one esbuild bundle, `assets/firebase.<hash>.js` (build.py, `firebase_js`), with `src/re2js-stub.js` in place of re2js, a regular-expression engine Firestore 12 carries for three functions of its Pipelines queries, which the game never builds. | 38 KB |
| **Unreachable code removed.** 70 functions and constants nothing in the game, its tests or its tools reaches. | about 3 KB |

- The front page's region browser shows any region's map: it fetches that region's file the first time it shows the
  region (`hmGeoFetch`, from `window.__edictum.mapUrls`, which the loader fills), and draws it once it is in.
- Should the loader ever pick another region than the game, the game generates its map, as it did without the file:
  a second or two on a phone. `test/region-maps.test.mjs` holds the loader's choice to the game's own, run from its
  source (`gameRegion` in `scripts/bake-maps.mjs`), in every case the game tells apart.
- The service worker no longer precaches a map for everyone: it fetches the region file this browser used last time,
  as it does `fr.js` and `es.js`.
- In the Bundle size table the `firebase` row is the bundle and `maps.js` the largest region's file, the most a page
  loads before play, so the rows compare with older builds.

## The game waits for the stub's early reads (14 December 2026)

On a returning visit, `src/stub.js` starts three reads while the game's scripts download:

- the kept river network, from IndexedDB;
- the computer nations' laws, from IndexedDB;
- the typefaces the last visit's first page used.

The game takes each one only if it is already in when it asks. When all the scripts come from the browser's cache, as
they do for a returning player, `game.js` used to run before these reads were in. The page then made its rivers again
(about half a second on a phone) and laid its first page out again as the fonts arrived.

`test/load-speed.mjs` did not catch this before because its own server sent `/vendor/firebase/` files as `no-cache`.
So each reload downloaded the SDK again, which gave the reads time. Hosting caches `/vendor/**` for a year. Once
Firebase moved to `/assets/` (PR #1131), the test saw what players get.

How it works now:

- **The stub** counts its early reads (`hold()`). `window.__edictum.early(f)` calls `f` once none is left.
- **The loader** (`build.py`, `game_loader(..., wait_from=js_url)`) adds Firebase, the map and the story text at once.
  It adds `game.js` and the adapter through `early`, after `EARLY_MS` (600 ms) at most.
- **A first visit** has nothing to read, so nothing waits.

Locally the game's script went in about 40 ms later, and the first page was in at about 450 ms rather than 900–1000.
The kept rivers were taken in 5 ms.

## The loading screen is painted first (26 December 2026)

A returning player's first paint on a phone came at about 0.55 s or at about 2.3 s, by chance, with nothing in between.
On GitHub's machines main had it early in 6 visits of 10 in one run, 4 of 10 in the next and none in a third.

**Why.** `src/stub.js` hid the loading screen ("Opening your nation…") for the first 350 ms, so that a quick start would
not flash it, and a timer showed it after that. But timers and `game.js` share the page's one thread. If the timer fired
before `game.js` began, the screen was painted at about 0.55 s (the page's own 0.2 s and those 350 ms). If `game.js` began
first, the timer waited until the game had run, and by then the game had drawn itself: an empty page for two seconds. The
quicker a machine got to `game.js`, the likelier it was to lose. Since `game.js` runs far longer than 350 ms everywhere,
the wait never did what it was for.

Measured by moving only that timer, returning visits, on one PC:

| | Painted before the game drew | First paint, median |
|---|--:|--:|
| The timer after `game.js` has begun (chrome-headless-shell) | 0 of 6 | 3.25 s |
| The same timer, the screen not waiting for it | 6 of 6 | 0.44 s |
| The timer after `game.js` has begun (Google Chrome 159) | 0 of 4 | 2.17 s |
| The same timer, the screen not waiting for it | 4 of 4 | 0.22 s |

**Now** the loading screen is in the first frame (build.py's first `<style>`), and the loader adds `game.js` only once a
frame has been painted (`game_loader`, `F`; `EARLY_MS` caps the wait, and a tab in the background does not wait). The front
page's "Loading the game…" line, which newcomers see under a page already painted, still waits 350 ms.

On a quick computer the screen now shows for the moment the game takes to run, where the page was empty before.

## The game read twice (26 December 2026)

A returning visit on the phone profile drew the game at about 2.0 to 2.4 s or at about 3.3 to 4.0 s, with the same code.
In the Load speed check whole groups of five runs were quick or slow, so "time to play" said little about a change.

**Not the compiled code.** V8 keeps game.js compiled after a second visit and uses it from the third. In 80 returning
visits from 80 separately prepared browsers, quick and slow alike, it was there and was used.

**Why.** Compiled code comes without line numbers. When something asks which line is running, V8 reads the function
around that line again to work them out (`V8.CollectSourcePositions` in a trace). Chrome asks each time the page makes it
create a promise, and one statement at `game.js`'s own level did: `document.fonts.ready.then(…)`, which draws the
ornaments and maps again once the typefaces are in. The function around it is the whole game, 10 MB. Chrome often has
that promise already and asks nothing, so it went by chance.

How it was pinned down: with a time noted after each of the 5,325 statements at that level, all 17 slow visits of 40 lost
their time in that one, and it took 0 ms in the other 23. With V8 told to keep line numbers from the start
(`--no-enable-lazy-source-positions`), 0 of 16 visits were slow; with ten other V8 settings, about half were.

**Who had it.** Returning players in Chrome, and so in what is built on it (Edge, Samsung Internet), and in a way the check
did not show. The harness has no service worker unless it is asked for (`--sw`). Without one, a second visit that
happened to be slow stored the line numbers with the compiled code, and that browser was quick from then on: hence the
whole groups. The worker, which real players have, compiles game.js while it installs, without line numbers, and that copy
is never made again. So each visit was a new throw: with the worker and the 4× slowdown, 80 of 176 returning visits were
slow. On a computer, with no slowdown, all 24 were. None of 20 first visits were. Safari and Firefox do not run V8 and were not
measured.

**Now** both places that did this go through a small function (`fontsIn`, `0490-events.js`), so V8 reads that one line
again. Main at 552637c0 and the same commit with the fix, on GitHub's machines (`test/perf/baseline.mjs`,
chrome-headless-shell), taking turns; the time is the game's first drawing:

| | Slow before | Slow now | Average before | Average now | Slowest before | Slowest now |
|---|--:|--:|--:|--:|--:|--:|
| Phone, returning, with the worker | 8 of 24 | 0 of 24 | 2.86 s | 2.44 s | 3.98 s | 2.59 s |
| Phone, returning, no worker (as in the check) | 22 of 24 | 0 of 24 | 3.84 s | 2.41 s | 4.20 s | 2.55 s |
| Phone, just after a deploy, with the worker | 3 of 8 | 0 of 8 | 2.55 s | 2.08 s | 3.39 s | 2.15 s |
| Phone, a first visit | 0 of 8 | 0 of 8 | 19.34 s | 19.35 s | 19.45 s | 19.37 s |
| Computer, returning, with the worker | 24 of 24 | 0 of 24 | 0.81 s | 0.55 s | 0.82 s | 0.57 s |

And in Google Chrome 159 itself (one build, with only those two places changed in the copy it was compared with, CPU 4×
slower, 24 returning visits each):

| | Slow before | Slow now | Average before | Average now | Slowest before | Slowest now |
|---|--:|--:|--:|--:|--:|--:|
| With the worker | 18 of 24 | 0 of 24 | 4.01 s | 2.78 s | 4.54 s | 2.99 s |
| No worker | 17 of 24 | 0 of 24 | 2.66 s | 1.86 s | 3.05 s | 1.91 s |

Traces of returning visits to the nation, the map, the world, Messages, the Shop and the edicts, in French and in dark
mode, showed the second reading in 30 of 96 before and in none of 96 now.

`test/top-level-promises.test.mjs` fails when a part of the game asks the browser for a promise at its own level again
(`document.fonts.ready`, `fetch()`, `caches.…`, `navigator.serviceWorker.ready` and the like). Inside a function it is fine.

## The first page carries its own styles (27 December 2026)

The front page and the "Opening your nation…" screen are plain HTML in `index.html` (build.py, `BOOT`), but neither was
painted before all of `app.css` was in and read: 253 KB of brotli, 1.7 MB as text, 20,175 rules. The two use 202 of them.

**Now** `build.py` writes those 202 rules into the page (`scripts/first-styles.mjs`, 12 KB, 3 KB of brotli; the page is
8.6 KB in all, so it still comes in the connection's first round trip), and the loader (`game_loader`'s `sheet`) adds
`app.css` after the first frame, ahead of the scripts' downloads. The game's own script waits for it, however long it
takes, since the game reads colours and sizes from it as it draws. Should it fail to download, the game runs without it,
as it did before.

First visits, `chrome-headless-shell` 156 on one PC, the network played by `test/perf/serve.mjs`, medians, the versions
taking turns. The PC was busy with other work, so the slowed-down rows are rough:

| | Runs of each | First paint before | First paint now |
|---|--:|--:|--:|
| Phone, CPU 4x slower, slow 4G (150 ms, 1.6 Mbit/s) | 5 | 3.05 s | 1.00 s |
| Phone, CPU 4x slower, 4G (50 ms, 9 Mbit/s) | 4 | 1.72 s | 1.06 s |
| Phone screen, CPU not slowed, 4G | 4 | 0.95 s | 0.50 s |

In the last row the founding form was there at 4.9 s, before that at 5.6 s: the game is not held up. Starting the
download of `app.css` at once, at low priority, instead of after the first frame made no difference to either figure.

- **Which rules.** Every rule with a selector that can match something on the page, with `<html>` in every state
  `src/stub.js` can give it before the first frame (theme, festive day, returning player); when in doubt a rule is kept.
  Custom properties, animations and typefaces stay only if a kept rule uses them. Nothing is listed by hand: a change to
  the front page or its styles is picked up by the next build.
- **`app.css` keeps all of its rules**, these too. It stands later in the page with the same rules in the same order, so
  its arrival changes nothing on screen, and the windows the game prints from still find everything in one file.
- **The typefaces now come after the first paint** more often than before, so the text is first drawn in the browser's
  own and moves when they arrive (layout shift 0.03 to 0.05 on a phone, where it was 0 to 0.01; up to 0.1 counts as good).

`test/first-styles.test.mjs` holds how the rules are picked and that `src/stub.js` sets nothing on `<html>` the script
does not know of; `test/region-maps.test.mjs` the loader's order; and `test/startup-e2e.mjs` compares the computed style of
every element with and without `app.css`, in three sizes and six states, and holds the stylesheet back to see the page
painted and the game wait.

## Ready to play sooner (28 December 2026)

A first visitor saw the front page after a second, but could not do anything there until the whole game was in and
running. Three changes, picked by the owner from a study of the way from the first click to the nation's page
(19 seconds to a form that takes typing on slow 4G):

1. **The page comes with the founding form.** `build.py` (`EARLY`) writes the front page's founding card into `index.html`
   and `src/early-form.js` runs it: a suggested name, Suggest, the type of state, the preview of the title, and the three
   ways on. What only the game knows (flag, capital, motto, the region) keeps its room, empty.
   - *Typing goes on through the change of page.* The game's first drawing is laid round the box being used (`hmLay`):
     the element, its caret and a phone's keyboard stay, and it becomes the game's `#d-name`, `#d-pretitle` or
     `#found-btn`. The draft takes what was typed and chosen (`hmTake`, in `start()` before the first drawing).
   - *A press before the game is in* says "Founding…" and is carried out by the game once it knows the regions
     (`hmEarlyGo`), in the region it would have chosen anyway, at most fifteen seconds after its start. Customize first
     and Change region likewise. A download that fails takes the promise back and keeps the name for the reload.
   - *Who sees it:* newcomers only. A browser with a nation or a known account gets the loading screen or "Opening your
     nation…", and the Forbidden Reach and the admin's views have no form. Without JavaScript it stays hidden.
   - *Its weight.* The page has to stay under 13 KB of brotli (`test/startup-e2e.mjs`), so that it comes in the
     connection's first round trip: 12.5 KB now, 8.7 before. One in three of the suggested names is in it; all of them
     would have been 1.1 KB more. A suggested name that turns out to be taken gives way to a free one (`hmQuick`).
   - *Nothing moves.* The front page's header is as tall as with the account's button from the start (`.hm-head`).
2. **The head start is for everyone.** `foundWarm()` does the map work a press waits for (the rivers, and what lies round
   every cell for the advisors' pins) while the visitor reads and types. It ran only once the name box was entered; now it
   runs as soon as the founding form stands, in idle moments and slices of 5 ms. The relief, 1.7 s of processor on a
   busy PC against 0.7 s for those two, starts only once a visitor has touched the form: no press waits for it.
3. **The nation's page is painted before its map.** A map asked for by the page founding draws waits for the task after
   that page's first frame (`MAP_AFTER`, `schedule`). Every other page still has its maps in its first frame.

First visits, `chrome-headless-shell` on one PC, a phone's screen, CPU not slowed, the network played by
`test/perf/serve.mjs`, the game offline, medians. The visitor types for six seconds and presses Quick Found. "Before" is
the live site of 27 December:

| | Runs of each | Form takes typing, before | now | Nation's page painted, before | now |
|---|--:|--:|--:|--:|--:|
| Slow 4G (150 ms, 1.6 Mbit/s) | 2, side by side | 18.9 s | 0.9 s | 26.9 s | 21.1 s |
| 4G (50 ms, 9 Mbit/s) | 3, in turns | 4.7 s | 0.4 s | 13.6 s | 8.5 s |

Not measured: a real phone, and the online game, where a founding also waits for the server. A newcomer whom the game
sends to another region than the page's own founds after a reload into it, and the head start is made again there.

## A lighter start and three lighter pages (22 December 2026)

Measured on the live build with a small new nation: a returning player's start did a good part of its work twice.

- **The World map's base picture is drawn once.** The Nation page prepares it for the World map in an idle moment
  (`mapNear`, `MAP_WARM`). The sea is worked into it and came in a moment later, so the picture was drawn again, whole.
  Now the sea is asked for first and the drawing waits for it (`mapSeaIn`), 8 s at most; a reader who scrolls to the map
  has it at once.
- **One drawing when the edicts' text arrives.** The texts are put into their places on the page (`lteDom`), and the page
  is drawn again at once only if something is still unfinished, or in French or Spanish (`lteDraw`). Edicts that came
  since the player's last act join the desk at that moment, so they show at once too, by the clock's rule (`tick`): the
  Nation page renews its menu, bell and notices, any other page is drawn. Otherwise it waits for the page's next drawing,
  which the region's nations bring, or makes one after 3 s.
- **Firebase's configuration is asked for as the page starts** (`src/stub.js`), not once the game has run, so signing in no
  longer waits a round trip for it. It still comes from Hosting, so a change to it needs no deploy.
- **Achievements draws the groups near the reader**, within a screen and a half, not all 25,000 elements at every visit.
  Printing, a link to a card and the browser's own search (Ctrl+F, F3) draw the rest at once. The search in a phone
  browser's menu tells the page nothing, so it finds only the groups drawn so far.
- **The World page draws the maps near the screen**, and keeps each region's terrain between visits in IndexedDB
  (`edictum-cache`, key `wrt`), under the map generators' fingerprint (`RV_SIG`) and the region's geography.

`test/start-faster.test.mjs` holds each of them; `test/load-speed.mjs` reads the register down to its last group.

## Less waiting on Firestore (24 December 2026)

- **The browser remembers the permission check.** The functions are on another address than the site, so before a save, a
  chat line or a battle the browser asks the function whether it may call (an `OPTIONS` request). Firebase does not say how
  long the answer holds, and the browser forgot it after 5 seconds: one trip to Europe more for nearly every call, about
  0.17 s from Mexico (28 November 2026). `functions/callable.js` is `onCall` with that said (`PREFLIGHT_KEEP`, 2 hours, the
  most Chrome takes; Safari keeps it 10 minutes). In Chromium, three calls 7 s apart now ask once instead of three times. A
  new callable takes `onCall` from there, not from Firebase.
- **The packed nation texts are not indexed** (`firestore.indexes.json`: `nations.z`, `nationx.j`, `nationp.j`, beside
  `nations.j`). Firestore indexed the start of each on every save, for searches nobody makes. The gain on a save is small
  and was not measured.

`test/firestore-quick.test.mjs` holds both.

## Four admin pages open sooner (26 December 2026)

The Overview, Statistics, Shop statistics and Bug reports were slow for the admins. Each waited for all of its answers
before it showed any, and Statistics and Shop for a count of every nation and account.

- **Statistics** opens on the last count. Each finished count is kept as the page shows it, deflated, in
  `statsKept/world` and `statsKept/<region>` (`functions/stats-kept.js`; about 73 KB for the world with 590 nations). The
  page reads its copy straight from Firestore (admins and moderators, one document at a time), shows it with its time,
  and counts again behind it when the copy is older than ten minutes. The nightly job (`jobs/stats`) keeps a copy for the
  world and every region, so a deleted account is gone from the copies within a day. A copy an older or newer build
  cannot draw gives way to a count. The count itself reads nations (four runs by id), accounts and the rest at the same
  time.
- **The nightly job had stopped.** From 10 to 26 December 2026 it recorded no day: `functions/stats.js` read one small
  check from `db.js`, which needs the Admin SDK, and the job has only the packages of `jobs/stats`. GitHub showed the
  runs green, because the job's output goes through `tee`. The check is now in `functions/test-account.js`, the workflow
  step fails when the job does, and a test walks every job's imports. The missing days cannot be counted afterwards.
- **Shop statistics** counts no world any more. It needed only when the buyers' nations were founded and how many edicts
  they had decided: that is kept in `statsEngage/founded` with each count, and a buyer it does not know is read alone.
  All its reads go out together, and the ECB gets 1.5 s instead of 6 s when there are older rates to show.
- **Overview** sends the same questions but shows each figure as it comes in. The counts of the last visit are kept on
  the device (`edictum.adm.figures`: numbers only, no names, reports or bans) and show first, with their time.
- **Entering the portal on another page** sent all of the Overview's counts too, for the two figures the menu shows
  (reports and help queries). It asks for those two alone now (`admMenuLoad`): 3 reads instead of about 120.
  Their answers are drawn when they come (`admShowNew`), because by then the page may be Reports, drawn with the last
  visit's list. Each question has a number (`admTake`), so an older answer never replaces a newer one.
- **The admin console stays awake** (`functions/warm.js`): one instance of `adminConsole` is kept running, as for `civic`,
  `accounts` and the referee, so the first question after a quiet spell does not wait two to three seconds for a start.
- **Bug reports** keeps its list while you are elsewhere in the portal and reads it again behind it. Staff notes are read
  thirty reports at a time, not one by one, and the real reports no longer wait for the Forbidden Reach's database.

## Lazy pages

The pattern, with its rules, is in [docs/game-source.md › Lazy pages](game-source.md#lazy-pages-code-fetched-when-its-page-is-first-opened).
The working example is the Forbidden Reach's tester tools: the form is `game/lazy/frtools.js`, fetched the first time
it is shown in the admin portal or in the Reach; the game keeps the grants, the buttons that open it and the menu entry.
The form is 6.5 KB of minified code (2.3 KB brotli) that no player downloads any more; game.js came out 0.8 KB
brotli smaller, since it now holds the loader (about 1 KB brotli), which every later lazy page shares. The pattern
pays off with Citadel Ares's pages, each far larger than this form. The Mentor Desk's pages (`game/lazy/mentor.js`, 14
December 2026) took 7.0 KB brotli out of game.js; the file is 38 KB minified (10.4 KB brotli), fetched only by the
players who open Get help or the desk. On 18 December 2026 main's start-up total had come within 2.2 KB of its
4,800 KB ceiling, and the Citadel Ares gates still to merge (#931, #960) needed more than that: the admin Shop
statistics page's look moved to `game/lazy/shopstats.js` (12.9 KB minified, 4.6 KB brotli, fetched only by an admin
who opens the page), taking 2.8 KB brotli out of game.js (start-up total 4,797.9 KB to 4,795.1 KB). On 19 December
the rest of that page followed into the same file (its sections, the funnel, the founders' gift, the packs given, the
latest purchases), about 3 KB brotli more, for the staff roles' portal (#1208). With the staff roles merged, the total
stood at 4,799.5 KB, 0.5 KB under the ceiling, so two more admin pages followed the same day: Diplomatic relations
(`game/lazy/faadmin.js`, 17.0 KB minified) and Online players (`game/lazy/onlineadmin.js`, 12.5 KB minified), taking
8.4 KB brotli out of game.js (start-up total 4,799.5 KB to 4,791.1 KB, game.js 2,996.7 KB to 2,988.3 KB).
Later that day the rest of the staff pages (the admin portal, the bug desk, the Ambassador's Desk, the portal's
statistics, Deploy, and the other pages only staff open) became one **lazy section** (docs/game-source.md › Lazy
sections): they stay in their parts, marked, and the build moves them with their styles into `assets/lazy-staff.<hash>.js`
(111.7 KB brotli, fetched by a staff member's tab as it starts). Start-up total 4,792.4 KB to 4,695.9 KB (−96.4 KB):
game.js −89.9 KB, app.css −6.6 KB.

## Tests

- `test/bundle-size.test.mjs`: the ceilings (past one fails however little it grew, `size-ok` does not lift it, a file
  already over passes while it does not grow, the report), that the workflow passes the budget file, and the `firebase`
  and `maps.js` rows of the bundled SDK and the region files.
- `test/region-maps.test.mjs`: the page loader fetches the map of the region the game will show and no other, in 23
  cases from a newcomer to a tester in the Reach and storage that cannot be read; every region's address for the front
  page; each region's file adding its map beside the others; the game's own script waiting for the stub's early
  reads (added once they are done, by the cap if they never are, and never twice).
- `test/load-speed.mjs`: a returning page takes the kept rivers, and the noted fonts are in before the game draws.
- `test/startup-e2e.mjs`: the files in loading order, one map file per region, the SDK without re2js, and a page
  loading its own region's map alone.
- `test/admin-speed.test.mjs`: the four admin pages above: every nation read once whatever its id, the kept count and who
  reads it, the page on an old, fresh, missing or damaged copy, the Overview's figures one by one and what stays on the
  device, and the bug desk's list. The server's side is in `test/admin.test.mjs`, the rule in `test/rules.test.mjs`.
- `test/first-paint.test.mjs`: the margin, the verdict on one to three rounds, what chance explains (a figure in two
  groups, as CI measured it) and what it does not, `speed-ok`, too few runs, and the workflow (labels, cache key, both
  builds).
- `test/top-level-promises.test.mjs`: no part of the game asks the browser for a promise at its own level ("The game read
  twice", above), and that the check sees such a call in a block and leaves one in a function alone.
- `test/first-styles.test.mjs`: the first page's own styles: which rules are picked, on a small sheet and on the game's, and that
  `src/stub.js` puts nothing on `<html>` that the picking does not know.
- `test/early-form.test.mjs`: the page's founding form beside the game's (the way to each field, the words, the types of
  state), its script on a page of stand-ins, what the draft takes over, when a press is carried out, and the page of a
  new nation painted before its map. `test/front-page-e2e.mjs` does it in a browser, with the game's file held back.
- `test/startup-e2e.mjs`: a returning player sees the loading screen before the game draws, on every visit, however late
  the stub's timer.
- `test/lazy-split.test.mjs`: the lazy sections' split, on a small game (what moves, what stays and why, the stand-ins,
  the markers' errors) and on the real one (the staff section, the lend, the players' buttons kept in the game).
- `test/lazy-pages.test.mjs`: the loader (fetched once, drawn again on arrival, Try again after a failure, refusals),
  every lazy file registering under its name and taking only what the game lends, and the tester tools' form from its
  file alone.
- `test/forbidden-enter-e2e.mjs`: in the Reach the tester tools page loads and works, and in the portal the form's file
  is fetched only when a tester's row is opened.
