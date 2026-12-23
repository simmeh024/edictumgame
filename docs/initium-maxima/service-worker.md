# The service worker's cache (Operation Initium Maxima, idea 17)

Since 12 Dec 2026 the game's service worker (`src/push-sw.js`, served as `/push-sw.js`) keeps the build's files in a
cache as well as showing push notifications for letters. The owner asked for it on 11 Dec ("do 17 now, direct deploy").

## What it does

- **Each build is a new worker.** `build.py` (`service_worker`) writes the build into the worker's `CFG`: the build id,
  the files every player loads (`core`: the Firebase SDK, story text, game, adapter, stylesheet and the two
  preloaded fonts) and every file of the build it may cache (`all`). A region's map is not a core file: since 14
  December 2026 each region's is a file of its own (docs/load-speed.md). The file changes with every deploy, so every
  browser installs the worker anew for each build. The install downloads the core files, and the build's version of
  every other file this browser used before (its region's map, French, the Forbidden Reach's map, the anthem composer, other fonts).
  A file with the same name as one already cached is the same file and is not downloaded again.
- **An open tab downloads a new build before it reloads.** When the page learns of a new build (`src/shim.js`,
  `versionCheck`, every 3 minutes), it asks the browser for the new worker and waits until it is installed (at most
  2 minutes, `SW_PREP`) before it reloads. The player plays on meanwhile and is told nothing. The reload then takes the
  new build from the cache instead of downloading it while the screen waits. A new worker takes over at once
  (`skipWaiting`), except that Chrome can leave it waiting when the last build's worker is just starting at that very
  moment: it then waits until that one has been idle for 30 seconds, which a page at play never allows. So while the new
  worker still waits, the page has it ask again every second (23 December 2026).
- **Served from the cache:** only files whose names settle their content: `/assets/*.<hash>.(js|css|woff2)` and
  `/vendor/firebase/<version>/*.js`, where builds before 14 December 2026 kept the Firebase SDK (`FIXED` in the worker, `SW_FIXED` in build.py; a test keeps them equal). Pictures,
  the anthems' sound, pages, `version.json`, `/__/` paths and anything on another origin go to the network exactly as
  without a worker (the fetch handler does not answer them).
- **Navigation preload:** with a fetch handler, every page of the site would wait for the worker to start before the
  browser asked for it (on a phone the most). The worker turns navigation preload on, so the browser asks for the page
  while it starts the worker, and the worker answers with that response. Pages are never cached.
- **Offline:** the game's page (`/`) always comes from the network. Only when the network fails is the cached copy of
  the build's page served, so the game starts from its local copy, as it does when Firebase cannot be reached.
- **Kept:** the files of this build and the one before (a tab still open on the one before may load one of its files
  later). Older ones are deleted when a new worker takes over.
- **Registration:** the page registers the worker 15 s after its load event (`SW_AFTER`), so the first download, which
  the browser mostly answers from its own cache, never competes with start-up. A browser driven by a test
  (`navigator.webdriver`) registers none unless the test sets `window.EDICTUM_SW_CACHE = 1`, so every other browser suite
  runs as before; `test/sw-cache-e2e.mjs` turns it on.
- **Field numbers:** the start-up trace (`game_start`, attributes `game` and `content`) now says `worker` when the
  script came through the worker, beside `cache`, `revalidated` and `network`.

## The kill switch

1. GitHub: Settings › Secrets and variables › Actions › Variables: set `SW_CACHE` to `off`.
2. Deploy now (`gh workflow run deploy.yml`, or a PR with `[deploy now]` in its title).

The next build's worker has no cache, no fetch handler and navigation preload off: when a browser installs it (at its next visit, or within
3 minutes in an open tab) it deletes the caches, and the page registers no worker for players who never had push
notifications. The browser always fetches `/push-sw.js` from the server to look for a new worker (Hosting serves it
with `no-cache`, and the worker never answers for it), so a deploy always reaches every browser. Remove the variable,
or set it to anything else, and deploy to turn the cache back on.

## Costs

No new service and nothing recurring. Hosting sends the same files as before; an open tab downloads a new build a few
minutes earlier rather than at its reload. A browser keeps about two builds of files in its cache (around 17 MB of
uncompressed scripts each; content.js is shared while the story text is unchanged), in the browser's own storage.

## Tests

- `test/sw-cache.test.mjs` (in `test:fx`): the worker against a fake cache and network (install, the next build, what is
  kept, the fetch handler's rules, offline, the kill switch), and the page's registration and wait.
- `test/sw-cache-e2e.mjs` (a CI browser suite): a real browser against the emulators' Hosting: the next load from the cache,
  an offline start, a deploy while the page is open (the new game.js downloaded by the worker before the reload) and
  the kill switch.
