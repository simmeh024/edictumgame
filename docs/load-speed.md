# The load-speed budget (#784)

Citadel Ares 1a, *Foundations*: before any Citadel Ares code lands, measure how fast the game starts on a phone, and
make CI fail when the game's main file grows past a budget or its first paint gets slower than a margin. New pages that
only some players open load their code only when opened (lazy pages).

In short:

| What | Where | Fails a pull request when |
|---|---|---|
| **Size ceilings** | the **Bundle size** check (`.github/workflows/size.yml`, `scripts/bundle-size.mjs`) | game.js or the start-up total weighs more than its ceiling in `scripts/load-budget.json` (and grew) |
| **Growth budget** (since November) | the same check | a watched file grows by more than 20 KB brotli, unless it has the label `size-ok` |
| **First paint** | the **Load speed** check (`.github/workflows/load-speed.yml`, `scripts/load-speed.mjs`) | first paint on a phone is slower than its base's by more than the margin, in two rounds, unless it has the label `speed-ok` |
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
  1.4 s four times (`warm` p75 1.33 s). So the Load speed check compares builds at the 25th percentile (the quicker
  runs), not the median: medians of five runs would flip between the two and fail pull requests that changed nothing.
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
| `quantile` | 0.25 | the builds are compared at their 25th percentile, the quicker runs: noise on a shared machine only ever adds time |
| `slowerPct`, `slowerMs` | 15, 200 | the margin: 15% of the base's figure or 200 ms, whichever is more |

## The Load speed check

On every pull request that changes more than documents:

1. It builds the pull request (the merge commit GitHub tests) and the commit it merges into, with their own `build.py`.
2. It runs the start-up harness (`test/perf/baseline.mjs`, [docs/initium-maxima/baseline.md](initium-maxima/baseline.md))
   on both, **taking turns run by run** on the same runner: a busy or slow runner slows both alike, and the phone is
   throttled the same way for both. The game runs in its local mode (no backend).
3. It compares the builds at their 25th percentile (with five runs, the second quickest). When first paint is over the
   margin, it measures **a second round** and judges both rounds together: a slowdown has to show twice.
4. It writes a table to the run's summary: first paint (judged), time to play (the game's page on screen), how long
   game.js takes to compile and run, and the KB downloaded, for the base and the pull request. Only first paint is
   judged; the rest is there so a change can be seen. The download is held by the size ceilings.

The measurement is kept in the Actions cache under both commits, so a re-run or the label `speed-ok` judges again
without measuring. The runs are attached to the workflow run for 14 days (`load-speed-<PR>-<attempt>`). It takes about a
quarter of an hour; it never delays the required checks.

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

## Lazy pages

The pattern, with its rules, is in [docs/game-source.md › Lazy pages](game-source.md#lazy-pages-code-fetched-when-its-page-is-first-opened).
The working example is the Forbidden Reach's tester tools: the form is `game/lazy/frtools.js`, fetched the first time
it is shown in the admin portal or in the Reach; the game keeps the grants, the buttons that open it and the menu entry.
The form is 6.5 KB of minified code (2.3 KB brotli) that no player downloads any more; game.js came out 0.8 KB
brotli smaller, since it now holds the loader (about 1 KB brotli), which every later lazy page shares. The pattern
pays off with Citadel Ares's pages, each far larger than this form. The Mentor Desk's pages (`game/lazy/mentor.js`, 14
December 2026) took 7.0 KB brotli out of game.js; the file is 38 KB minified (10.4 KB brotli), fetched only by the
players who open Get help or the desk.

## Tests

- `test/bundle-size.test.mjs`: the ceilings (past one fails however little it grew, `size-ok` does not lift it, a file
  already over passes while it does not grow, the report), and that the workflow passes the budget file.
- `test/first-paint.test.mjs`: the margin, the verdict on one and two rounds, `speed-ok`, too few runs, and the
  workflow (labels, cache key, both builds).
- `test/lazy-pages.test.mjs`: the loader (fetched once, drawn again on arrival, Try again after a failure, refusals),
  every lazy file registering under its name and taking only what the game lends, and the tester tools' form from its
  file alone.
- `test/forbidden-enter-e2e.mjs`: in the Reach the tester tools page loads and works, and in the portal the form's file
  is fetched only when a tester's row is opened.
