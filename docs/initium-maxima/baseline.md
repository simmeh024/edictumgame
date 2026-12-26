# Start-up baseline (Operation Initium Maxima, idea 1)

One yardstick for how fast the game starts, measured the same way before and after each start-up change. It runs in
the lab, on one PC, with the game in its local mode. It is not field data: players' phones, networks and Firebase are
not in it.

## Running it

```
python build.py --out C:\dev\im-pub-a          # or use public/ after python build.py
node test/perf/baseline.mjs --pub C:\dev\im-pub-a --out result.json
node test/perf/baseline.mjs --pub C:\dev\im-pub-a --pub-b C:\dev\im-pub-b     # compare two builds
npm run perf:baseline -- --pub public
```

| Option | Default | |
|---|---|---|
| `--pub` | (required) | the build folder to measure (build A) |
| `--pub-b` | none | a second build (B): A and B take turns run by run, and B − A is printed |
| `--runs` | 10 | runs per build, profile and scenario |
| `--profiles` | `phone,desktop` | also `phone-fast` |
| `--scenarios` | `cold,warm,deploy` | |
| `--out` | none | write every sample, the summary and the machine to this JSON file |
| `--window` | 15000 | the long-task window (ms from the start of the navigation) |
| `--settle` | 5000 | how long a run goes on after the game's page is shown (and at least `--window`) |
| `--max-busy` | 60 | before each run, wait for the PC's CPU to fall below this % (0: never wait); a run that starts above it anyway is marked `noisy` |
| `--busy-wait` | 60000 | how long to wait for that, in ms |
| `--timeout` | 120000 | a run that has not shown the game by then fails (it is tried once more) |
| `--tmp` | the system temp folder | browser profiles go here (removed at the end unless `--keep`); compressed copies of the build are kept in `<tmp>/compressed` for the next time |

A full run (10 runs, phone and desktop, three scenarios) took 23 minutes on this PC, plus any waiting for a quiet
CPU; with `--pub-b` it takes twice as long. The first run on a new build also spends about half a minute compressing
it. It needs Playwright's chrome-headless-shell (`npx playwright install chromium-headless-shell`, already there if
the browser tests run); `CHROME_HEADLESS_SHELL` or `--chrome` points at another. It is not part of
`npm run test:fx`: it needs a browser and takes minutes.

## What it does

`test/perf/serve.mjs` serves the build like Firebase Hosting (the same Cache-Control headers as firebase.json, ETags
and 304 answers, brotli at quality 11 as Hosting sends it). There is no `/__/firebase/init.json`, so the game starts
in its local mode: no backend, the nation kept in localStorage. Each run starts a new chrome-headless-shell, opens the
site and reads the page's own clocks.

Scenarios:

- **cold**: a first visit. A new, empty browser profile; the front page.
- **warm**: a returning player. A saved nation (founded once in local mode, its capital settled, past the first
  steps) and a browser that has visited three times before: everything is in the HTTP cache, and V8 has had the
  visits it needs to make and use its code cache. Only index.html is asked for again (a 304).
- **deploy**: a returning player right after a deploy. As warm, but `game.<hash>.js` has a new name and index.html
  points at it (the harness makes this variant itself, Content-Security-Policy hash included), so game.js is
  downloaded and compiled again while everything else comes from the cache.

Every warm and deploy run starts from a fresh copy of the same primed browser profile, so runs do not drift.

Profiles:

- **phone**: CPU 4× slower, 390×844 at 3×, touch, an Android user agent, "slow 4G" (150 ms more on every request,
  1.6 Mbit/s shared by all downloads).
- **phone-fast**: the same phone on 4G (50 ms, 9 Mbit/s).
- **desktop**: no throttling, 1440×900.

## The figures

Times count from the start of the navigation, as the page measures them (milliseconds in the JSON; seconds in the
tables, TTFB in ms). The observers and hooks go in with `Page.addScriptToEvaluateOnNewDocument`, before any of the
page's own scripts.

| Figure | What it is |
|---|---|
| TTFB | the first byte of index.html (navigation timing `responseStart`) |
| FCP, LCP | first and largest contentful paint (paint timing; a buffered `largest-contentful-paint` observer) |
| render | the game's first render: `window.__edictum.painted()`, which `start()` calls at the end of game.js |
| shown | two frames after that: the game's page is on screen |
| game.js | compiling and running game.js, its first render included: from when it could start (downloaded, put in the page, and the script before it run) to its load event |
| LT15, LT15 n | total time and number of long tasks (over 50 ms) in the first 15 s (`--window`) |
| LT boot | total long-task time from the start until 5 s after shown (the cold phone has not even downloaded game.js by 15 s) |
| heap MB | JS heap in use at the end of the run (`Runtime.getHeapUsage`) |
| DOM | elements in the document at the end of the run |
| KB in | bytes over the wire (resource timing `transferSize`); 0 for a file from the cache |

The JSON also has DOMContentLoaded, load, when the loader added the scripts (`scripts`), when game.js finished
downloading (`gameDl`), when the adapter started (`adapter`, src/shim.js) and when start-up settled (`settled`), CLS,
the longest task, and per group (html, game, content, maps, shim, firebase, css, fonts, images, other) the bytes in,
the bytes of body and how many came from the cache. "other" is the missing init.json's 404.

The page's own start-up trace (`game_start` in src/shim.js: script_ms, wait_ms, …) goes to Firebase Performance and
only after sign-in, so local mode never records it. The harness reads the same moments through small hooks on
`window.__edictum` (src/stub.js): `loading` (the loader adds the scripts), `painted` (first render), `started` (the
adapter begins: about the shim's `script_ms`) and `state` (settled).

## Measurement rules

These were learned the hard way. Keep them when changing the harness.

1. **No Playwright for timings, and never the DevTools Network domain** (`Network.enable`, or tracing with v8
   categories). With it, Chrome keeps a JavaScript stack for every request a script starts and parses the 10 MB game
   script again, which fakes a 4–6 s "compile". The harness talks to the browser over a bare DevTools WebSocket
   (Node's own `WebSocket`) and uses only the Target, Page, Runtime and Emulation domains (plus `Browser.close`, so
   the browser writes its caches), and measures in the page: PerformanceObserver, performance entries, hooks.
   test/perf/cdp.mjs refuses Network, Tracing, Fetch, Debugger and the profilers.
2. **chrome-headless-shell**, the newest under `%LOCALAPPDATA%\ms-playwright\chromium_headless_shell-*` (on Linux
   `~/.cache/ms-playwright`). Full chrome.exe fails to start here ("spawn UNKNOWN"). It starts with
   `--remote-debugging-port=0` (the DevTools address comes from its stderr), its own `--user-data-dir` per run, and
   `--no-first-run`.
3. **Throttle in the server, not in the browser**, since the Network domain is off limits: test/perf/serve.mjs adds
   the latency to every answer and sends the bodies in 16 KB pieces through one shared line of the given speed.
   CPU throttling and the viewport are Emulation (`setCPUThrottlingRate`, `setDeviceMetricsOverride`).
4. **This PC is noisy** (other sessions build and test). Builds A and B take turns run by run (A first, then B first),
   and the summary is the median and p75 of at least 10 runs (p75 interpolated between the sorted samples, as numpy
   does). Each run records how busy the whole CPU was just before and during it, from `os.cpus()` times (Windows has
   no load average), and the free memory; the machine's CPUs and memory are in the JSON. Before each run the harness
   waits for the CPU to calm down (`--max-busy`, `--busy-wait`); a run that starts on a busy machine anyway is marked
   `noisy` and counted in the summary. Read a difference smaller than the spread between median and p75 as no
   difference.
5. **Never measure a hidden window**: the desktop app's hidden browser pane runs about 4.5× slower. The headless shell
   is fine; a run whose page was not visible counts as failed.

Other differences from the live site: HTTP/1.1 with six connections (Hosting speaks HTTP/2 and HTTP/3), no backend
(online start-up waits for Firebase as well), and `navigator.webdriver` is true, which keeps the game's once-only
celebration pop-ups away.

## Later results

- **12 December 2026**, main at fcdd3d4, the baseline of the load-speed budget before any Citadel Ares code (#784):
  [docs/load-speed.md](../load-speed.md), raw samples in [baseline-2026-12-12.json](baseline-2026-12-12.json). Pull
  requests are now measured against their base on every change by the Load speed check (`scripts/load-speed.mjs`).

## First result: 11 December 2026

Lab results on this PC, local mode without a backend, not field data. Build: a local build of main at a41ea1d
(C:\dev\im-pub-base), build `437561859290` (game.9cddfe9146.js, content.f76cb4597f.js, app.be013e5dbd.css). The
live site served other asset names that day, so compare a change with a build of its base, not with these numbers.
PC: Intel Core i5-1235U (2 performance and 8 efficiency cores, 12 logical CPUs), 16 GB, Windows 11 (10.0.26300),
Node 24.19.0, chrome-headless-shell 156.0.8078.4 (Playwright's chromium_headless_shell-1248). Before each run the CPU
was 6–57% busy (median 26%); no run started above 60% (`--busy-wait 180000`). Median (p75) of 10 runs; times in
seconds unless named.

| profile | scenario | TTFB ms | FCP | LCP | render | shown | game.js | LT15 | LT15 n | LT boot | heap MB | DOM | KB in |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| phone | cold | 233 (234) | 2.33 (2.42) | 2.33 (2.42) | 27.31 (28.01) | 27.46 (28.08) | 2.77 (3.00) | 0.13 (0.16) | 2 (2) | 3.23 (3.43) | 46.5 (52.5) | 385 (385) | 4880 (4880) |
| phone | warm | 233 (236) | 0.76 (0.99) | 0.85 (1.13) | 6.89 (8.35) | 7.28 (8.74) | 6.11 (7.20) | 10.51 (12.29) | 14 (15) | 10.51 (12.94) | 62.3 (69.3) | 1119 (1119) | 2.7 (2.7) |
| phone | deploy | 268 (273) | 0.75 (0.95) | 0.75 (0.95) | 20.88 (21.29) | 21.35 (21.69) | 6.45 (6.83) | 0.54 (0.61) | 3 (3) | 10.34 (11.85) | 64.6 (66.1) | 1119 (1119) | 2673 (2673) |
| desktop | cold | 60 (67.3) | 0.19 (0.19) | 0.19 (0.19) | 1.02 (1.09) | 1.04 (1.11) | 0.67 (0.71) | 0.59 (0.61) | 2 (2) | 0.59 (0.61) | 41.7 (41.7) | 385 (385) | 4979 (4979) |
| desktop | warm | 98 (103) | 0.90 (0.94) | 0.91 (1.00) | 0.88 (0.96) | 0.91 (0.99) | 0.47 (0.56) | 0.93 (1.11) | 3 (3) | 0.93 (1.11) | 59.3 (73.3) | 1080 (1080) | 2.7 (2.7) |
| desktop | deploy | 102 (106) | 0.48 (0.48) | 0.48 (0.48) | 1.18 (1.26) | 1.21 (1.29) | 0.70 (0.75) | 1.01 (1.08) | 3 (3) | 1.01 (1.08) | 56.7 (57.2) | 1080 (1080) | 2673 (2673) |

Raw samples: [baseline-2026-12-11.json](baseline-2026-12-11.json).

What was downloaded on a first visit (brotli, KB): game.js 2667, content.js 1191, pictures 277 on the phone and 376
on the desktop, the stylesheet 182, fonts 181, Firebase 179, maps 157, the adapter 40, index.html 4. Warm, only
index.html is asked again (a 304) and the missing init.json; after a deploy, index.html and game.js (2673 KB).

What the figures say, in short:

- **Phone, first visit: the download.** The front page paints at 2.3 s, but game.js has arrived only at 24.6 s
  (4.9 MB in all on slow 4G), and the game's own front page renders at 27.3 s. Running game.js then takes 2.8 s.
- **Phone, returning: running game.js.** Nothing is downloaded, yet the game's page renders at 6.9 s: 6.1 s of it is
  game.js running, mostly one long task (median 6.1 s). The V8 code cache saves little here: right after a deploy,
  without it, game.js takes 6.5 s. Whether V8 uses its cache for this script at all is a question for the next step.
  (Answered on 26 December 2026: it does, on every returning visit. docs/load-speed.md, "The game read twice".)
- **Phone, after a deploy: both.** game.js arrives at 14.5 s and the page renders at 20.9 s.
- **Desktop: about a second** in every scenario. Returning, the first paint (0.90 s) comes with the game's own page:
  the scripts from the cache run before the "Opening your nation…" screen is ever painted. (Since 26 December 2026 that
  screen is painted first: docs/load-speed.md.)
- The phone's returning runs vary most (game.js 2.5–10.4 s over the 10 runs, on a quiet PC). This CPU mixes fast and
  slow cores, and with 4× throttling the core the page's main thread lands on matters; take more runs (`--runs 20`)
  before trusting a small change there.

A first attempt the same afternoon ran into other sessions' test suites (the CPU at 100% for three of its ten
rounds): its desktop medians came out up to 40% slower and its p75s more than twice as high. That is why the harness now waits
for a quiet PC and marks the runs it could not wait for.
