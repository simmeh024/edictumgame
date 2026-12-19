# Deployment Operations

The admin portal's control room for the release train (portal › Health › Deployment Operations, `#admin-deploy`,
admins; moderators read it since 18 Dec 2026, without the controls or the stale-page sync). It answers four questions at a glance: **what is live, what is deploying, what is waiting, and is
everything healthy**, and keeps the history of every deploy since the first.

It adds no second deploy system. The release train stays what it was (`scripts/release-train.mjs`,
`.github/workflows/deploy.yml`, the `trainBell` function, `AGENTS.md` › Deploying). This page watches it.

## How it works

```
Deploy run asked for / ended ─┐            ┌─ deployOps/live      (one listener while the page is open)
Preview run asked for / ended ├─ workflow_run ─▶ Deployment Operations ─▶ ├─ deployOps/index     (read when the page opens)
every two hours (back-up)     │   (.github/workflows/deploy-ops.yml)      ├─ deployOps/stats     (read when the page opens)
Sync now on the page ─────────┘   reads GitHub, writes Firestore          ├─ deployOps/history/trains/r<run>  (when a row opens)
                                                                           ├─ deployOps/state     (the watcher's own memory)
                                                                           └─ adminAlerts/deploy~…  (Watchlist & alerts, Needs attention, Discord)
```

- **The watcher** (`scripts/deploy-ops.mjs`, run by `jobs/stats/deploy-ops.mjs` in the workflow
  `.github/workflows/deploy-ops.yml`) reads GitHub's own records with the workflow's read-only `GITHUB_TOKEN`: the
  Deploy runs on main and each run's steps, the commits between two trains, the pull requests merged and open, their
  checks. It writes what it found to Firestore with the service account the other jobs use.
- It runs **apart from Deploy**: a different workflow, its own concurrency group (`deploy-ops`, never `deploy-live`),
  read-only permissions on GitHub. Nothing it does or fails to do can start, stop, slow or change a deploy.
- It wakes on GitHub's `workflow_run` events: when a Deploy or Preview run is asked for and when it ends. While a Deploy
  run is going it stays and looks every 12 seconds (20 while one is queued), for at most 35 minutes. A schedule every two
  hours is the back-up for a missed event (GitHub fires it only a few times a day here, which is enough).
- **Each look rebuilds the records from GitHub's**, so a missed, repeated, late or out-of-order event changes nothing:
  the next look puts it right. Two looks at once cannot both write: the state carries a revision, checked in a
  transaction, and the later one stands down (`superseded`).
- **Writes only on change.** A manifest is written when it differs from what is stored, the index when a row changed,
  the figures when a row changed or a new day began, the summary when it changed (or every five minutes, so "last
  synchronised" stays true). A look that finds nothing new writes nothing at all.
- **The browser never asks GitHub.** The page reads Firestore only: one listener on `deployOps/live` (named
  `deploy.live`, stopped when the page is left), the index, the figures and the control log read once (and again when a
  train moves), a train's manifest only when its row is opened.
- The first look reads the whole history (every Deploy run since October 2026, about 800, with each run's jobs: some
  1,500 GitHub calls). The workflow's token allows 1,000 calls an hour, so the watcher spends at most 200 on its first
  look and 40 on each later one, and stops 150 short of the limit: the history is read over a few looks. Until it has
  been read the page says so and makes no claim about what is live or waiting. To read it faster: Actions › Deployment
  Operations › Run workflow with a bigger budget (say 1,000).

## The trains

**A train** is a Deploy run that departed: its step "Check the release train" said go, so it went on to build and
deploy. A run the train held (a merge between slots), one skipped as not main's newest commit, and one that stopped
before deciding are not trains. Before the release train (11 December 2026, 15:00 UTC) every merge deployed, so every
such run is a train too, marked "before the train".

**The number**, `EDR-0001`, `EDR-0002`… (Edictum Deployment Release), is given once, by the watcher, in the order the
trains departed. A train's records are keyed by its run's id (`r<run id>`), so a re-run of a failed train keeps its
number and adds an attempt. A train under way is numbered as soon as every run before it has been read.

**Why it left** (`kindOf`, from what GitHub records; GitHub does not say which inputs a run had):

| Kind | How it is told |
|---|---|
| Scheduled slot (the bell) | Run workflow (`workflow_dispatch`) within five minutes after a slot's hour (the bell rings at the slot) |
| Scheduled slot (back-up schedule) | GitHub's own cron (`schedule`) |
| First merge after a slot | a merge (`push`) that the train let go: the first after a slot that no bell or schedule had checked (until 18 December 2026 also after a slot whose bell found nothing new) |
| [deploy now] in the merge | a merge whose commit message carries `[deploy now]` |
| Hotfix label | a merge of a pull request labelled Hotfix |
| Run workflow (by hand) | Run workflow at any other time (also Depart now on this page) |
| Re-run of a failed deploy | the run's attempt is above one |
| Merge (before the release train) | any run before 11 December 2026, 15:00 UTC |

**The stages** are made of the steps the workflow really has (`STEP` in `functions/deploy-ops.js`, which a test holds to
`deploy.yml`'s step names):

| Stage | Steps |
|---|---|
| Boarding | the time before the run: pull requests merged and waiting |
| Departure | Check the repository settings, Check out, Check that this is main's newest commit, Check the release train |
| Building | Set up Node.js, Install the pinned packages, Build public/ |
| Pre-flight check | Check the Forbidden Reach database |
| Deploying | Deploy the referee (Cloud Functions), Deploy the Firestore rules and indexes, Deploy the site to Firebase Hosting |
| Production verification | the watcher's look at the live site's `/version.json` (and the rules, below); the bug desk's step |
| Arrival | Hosting went live |

There is no separate test stage in Deploy (the tests run on each pull request, before merging) and no database
migration step, so the page shows neither.

**The outcome**: *arrived* (Hosting went live), *partial* (the functions or the rules went out, the site did not, so the
functions may be ahead of the page), *failed* (stopped before deploying anything: a build or a check), *cancelled*
(stopped by hand or out of time). Whether production changed: *yes* (a part went live), *possibly* (a part began and
failed: a functions deploy can fail after some functions were updated), *no*.

**Verification.** After a train arrives the watcher reads `https://edictumgame.com/version.json` (`build.py` writes the
commit into it) and compares the commit with the train's. A different commit for more than ten minutes is a *version
mismatch*. When the watcher itself runs the train's commit, it also compares its `firestore.rules` with the ruleset in
production (`firebase-admin/security-rules`) and records its functions' build (`functions/build-id.js`); the page
compares that with the admin console's own build, since one source deploys every function. The last known good release
is the newest train that arrived and did not fail its live check.

**Scope.** What a train changed, by the files between the previous train's commit and its own (`componentOf`):
Frontend application (`src/`, `game/`, `build.py`, `firebase.json`, the packages), Static assets (pictures, fonts,
sounds), Cloud Functions (`functions/`), Firestore security rules, Firestore indexes, Forbidden Reach database
(`firestore.forbidden.rules`), Deploy pipeline and jobs (`.github/`, `jobs/`, `scripts/`: live on merge), No runtime
effect (tests, docs, tools). **The train always deploys every part** (AGENTS.md: never only part of it, because the
referee refuses saves from a page built on an older map), so every train is a full deployment: the scope says which
parts it really changed. For a pull request still waiting, its own files.

**Pull request states** on the boarding queue: *Awaiting checks* (its newest commit's checks are running or have not
started), *Blocked* (draft, conflict with main, failed check), *Ready to board* (every check passed, merges cleanly),
*Assigned to train* (merged into main: it rides the next departure), *Deploying* (on the train under way), *Failed* (its
train failed; it stays aboard for the next), *Deployed* (in the history). The train assigns every merged pull request
at once, so the brief's *Queued* and *Assigned* are one state here.

## The figures

All over the period chosen (today, 7, 30 or 90 days), and only over the days the records cover: a day before the first
record is not counted as a day without trains. What is not known shows as "–", never as nought.

- **Success rate**: arrived ÷ departed (failed, partial and cancelled count against).
- **Average duration**: departure (the train check's end) to arrival (Hosting's end), arrived trains.
- **Average PR wait**: merge to arrival, each pull request on an arrived train.
- **Time in each stage**: Building, Pre-flight check and each part's deploy, averaged over arrived trains.
- **Deployment frequency** (DORA): arrived trains ÷ days covered.
- **Change lead time** (DORA): the median from a pull request being opened to its train arriving.
- **Change failure rate** (DORA): of the arrived trains, the share followed within 24 hours by a train that carried a
  revert or left by the Hotfix label. GitHub knows nothing of incidents, so this is the nearest fact it keeps.
- **Failed deployment recovery time** (DORA): the median from a failed, partial or cancelled train ending to the next
  train arriving.
- **Deployment rework rate** (DORA): of the arrived trains, the share that left outside the timetable (`[deploy now]`,
  Hotfix, Run workflow, a re-run). Some of those were not rework, so this is the most it can be.
- **Deploys saved by batching** (an estimate): before the train every merge deployed; each train since carried its pull
  requests in one deploy, so the count is the sum over arrived trains of (pull requests carried − 1). Pull requests
  merged in one push would not have deployed apart, so the true number may be a little lower.
- **Expected arrival** of a train under way: its departure plus the median duration of the last ten arrived trains
  since the release train began, once there are three.

## Incidents and alerts

The page shows an incident panel when the newest train failed, stopped half-way or was cancelled (with the failed
stage, the error lines from the job's log while GitHub keeps it, what production holds now, the last known good, and
what to try), when the live site serves another build, or when a slot passed by twenty minutes with pull requests
waiting and no departure. When the bell or a back-up schedule checked a slot and found nothing to deploy, the slot has
had its turn: a pull request merged later waits for the next slot, which is not late (since 18 December 2026). When no
bell or schedule checked the slot, a pull request merged later in it leaves with its own Deploy run, so its twenty
minutes count from its merge. Each also files one admin alert
(`adminAlerts/deploy~<train>~<kind>`, kind `deploy`), which
the portal's Watchlist & alerts and Needs attention show and the staff Discord receives when the alerts' Discord switch
is on (`STAFF_ALERT_WEBHOOK`), each once.

## Controls

Through the admin console (`functions/deploy-ops-admin.js`, op `deployOps`, admins only), each confirmed on the page
with a reason, each refused while a Deploy run is queued or under way, each in the audit log (`adminAudit`: who, what,
when, the target, the outcome) and in the page's activity.

| Control | What it does |
|---|---|
| Depart now / Retry | Run workflow on main (AGENTS.md, Deploying, way 3): the whole train, main's newest commit, at once. The same button retries a failed train or sends an emergency fix. A second ask within three minutes is the same request. |
| Suspend departures | Switches the Deploy workflow off on GitHub: no merge, bell or schedule deploys, not even a hotfix, until resumed. Refused while a deploy runs, so it never stops one half-way. A reason is required. |
| Resume departures | Switches it on again; the next slot (or a departure) deploys what waited. |
| Sync now | Asks the watcher to look at once (also asked by the page itself, quietly, when the records are over ten minutes old). |

The controls use the release train's GitHub token (Firebase secret `GITHUB_TRAIN_TOKEN`, which `trainBell` already
uses; Actions: read and write on the repository). With the bell off (`TRAIN_BELL` not `on`) the console has no token
and the page shows the GitHub links instead.

**Not controls, on purpose:**
- **Rollback.** Firebase Hosting's own rollback would put the page behind the functions and the rules, and the referee
  refuses saves from an older map. A rollback is a revert pull request on main (its page › Revert), merged with
  `[deploy now]`. The page shows the last known good release and the changes since it.
- **Selective deploys.** Never only part of the train (AGENTS.md).
- **Maintenance mode.** A region's maintenance notice is in Region control; it is not part of a deploy.

## Records and retention

| Record | Holds | Kept |
|---|---|---|
| `deployOps/live` | the summary: what is live and verified, the train under way, the boarding queue, open pull requests (25), health, incident, activity (80 events, two days) | always one |
| `deployOps/index` | one row per train, newest first: number, status, kind, times, pull requests and their titles, commit, scope, stage seconds, waits | 1,000 trains |
| `deployOps/stats` | the figures for 1, 7, 30 and 90 days, and 90 days day by day | always one |
| `deployOps/history/trains/r<run>` | the release manifest: pull requests, commits compared, previous production, stages, parts, steps, attempts, failure and its log lines, verification, builds | one year |
| `deployOps/control` | the controls' claims, the suspension, the last 30 control actions | always one |
| `deployOps/state` | the watcher's memory: the runs read and their numbers, the cursor, caches | always one |

The Firestore rules let admins read `deployOps/**` and no one write it (the watcher and the console write with the
admin SDK).

## When something is wrong

- **"Synchronised … stale"**: no look for six hours. Actions › Deployment Operations shows its runs; Sync now (or Run
  workflow there) looks at once.
- **The watcher fails**: it changes nothing of the deploys. Its run's log says why; the next event or the schedule tries
  again, and the records catch up from GitHub's.
- **A step renamed in deploy.yml**: rename it in `STEP` (`functions/deploy-ops.js`) too; `test/deploy-ops.test.mjs`
  fails until then.
- **A new step or stage**: add it to `STEP` and to a stage in `STAGE_STEPS`; a new part that changes production goes in
  `PARTS` and in the page's `DOP_PARTS` (the test holds the page's tables to the watcher's).
- **A new way to deploy** (another trigger): add a kind to `KIND` and `kindOf`, and to the page's `DOP_KIND`.
- **More history than 1,000 trains**: raise `KEEP_ROWS` (the index stays well under Firestore's 1 MiB a document at
  about 400 bytes a row).

## Files

- `functions/deploy-ops.js`: the rules (stages, outcome, scope, kind, pull request states, health, figures), pure
- `scripts/deploy-ops.mjs`: the watcher's look (`syncOnce`), the records, the alerts
- `jobs/stats/deploy-ops.mjs`: the job (Firestore, the live site, the rules in production, Discord); `--dry <file>` runs
  a look against real GitHub into a file instead of Firestore
- `.github/workflows/deploy-ops.yml`: when it runs
- `functions/deploy-ops-admin.js`: the controls; `functions/admin.js` routes op `deployOps` to it
- `game/parts/js/2026-12-12-deploy-ops.js`: what the game keeps (the menu entry, the listener, the reads, the
  manifests, `LZ_API.deployops`)
- `game/lazy/deployops.js`: the page itself, a [lazy page](game-source.md#lazy-pages-code-fetched-when-its-page-is-first-opened)
  that only an admin who opens it downloads (about 14 KB brotli kept out of every player's game.js)
- `game/parts/css/2026-12-12-deploy-ops.css`: its styles
- `test/deploy-ops.test.mjs`: the tests (`npm run test:fx` runs them)
