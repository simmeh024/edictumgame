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

BASELINE_TABLE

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
| `slowerPct`, `slowerMs` | 15, 200 | the margin: 15% of the base's median or 200 ms, whichever is more |

## The Load speed check

On every pull request that changes more than documents:

1. It builds the pull request (the merge commit GitHub tests) and the commit it merges into, with their own `build.py`.
2. It runs the start-up harness (`test/perf/baseline.mjs`, [docs/initium-maxima/baseline.md](initium-maxima/baseline.md))
   on both, **taking turns run by run** on the same runner: a busy or slow runner slows both alike, and the phone is
   throttled the same way for both. The game runs in its local mode (no backend).
3. It compares the medians. When first paint is over the margin, it measures **a second round** and judges both rounds
   together: a slowdown has to show twice.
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
It took 4 KB brotli out of game.js.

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
