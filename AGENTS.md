# Notes for coding agents

Read this before you merge, deploy or edit the game. README.md has the full detail; this file holds the rules that are
easy to get wrong. (CLAUDE.md imports this file, so Claude Code sessions load it on their own.)

## Deploying: the release train

A merge to `main` does **not** go live at once. Since 11 December 2026 `main` goes live at fixed times, **00:00, 06:00,
12:00 and 18:00 UTC**, one deploy per slot (`scripts/release-train.mjs`, `.github/workflows/deploy.yml`). Each slot's
deploy is started by the scheduled function `trainBell` (`functions/train-bell.js`), with GitHub's own crons as a
back-up. A merge between two slots ends its Deploy run green with the notice "Held for the release train" and goes live
at the next slot, also when that slot's bell found nothing to deploy (since 18 December 2026). That is normal, not a
failure.

### When the owner asks for an update now (an emergency, or "deploy this now")

Use one of these, only when the owner asks for it or to fix something broken on the live site:

1. **Before merging:** put `[deploy now]` in the pull request's title. The merge commit carries the title, and the train
   deploys that merge at once. When merging from the command line, put it in the merge commit too:
   `gh pr merge <n> --merge --body "<title> [deploy now]"` (add `--auto` to merge when the checks are green).
2. **Before merging, the other way:** add the label `Hotfix` to the pull request (any capitals). Its merge deploys at once.
3. **Already merged, or nothing to merge:** start Deploy by hand. It always deploys `main`'s newest commit:
   `gh workflow run deploy.yml --ref main -R simmeh024/edictumgame` (or Actions › Deploy › Run workflow).

Then check that the Deploy run's summary says "Release train: deploying" and that the run is green. Open game tabs load
the new build by themselves within about three minutes (`src/shim.js`, "a newer build"), so the owner does not need to
reload; a tab where the player is typing waits until they are done.

### Rules

- Never deploy only part of it. The train holds the functions, the Firestore rules and the site together, because the
  referee refuses saves from a page built on an older map (`newer_map`). Do not run `firebase deploy --only hosting`
  (or `--only functions`) on the live project yourself.
- Merging still needs the owner's OK. `[deploy now]` and `Hotfix` are about when a merge goes live, not about whether to
  merge.
- Re-running an old Deploy run cannot put an older build live: only `main`'s newest commit deploys
  (`scripts/deploy-newest.mjs`).
- Repository variables: `DEPLOY_SLOTS` (hours of the day in UTC, default `0,6,12,18`; `off` = every merge deploys, as
  before; if you change the hours, change `BELL_SCHEDULE` in `functions/train-bell.js` too), `TRAIN_BELL` (`on` creates
  `trainBell`; it needs the Firebase secret `GITHUB_TRAIN_TOKEN`, readable by the deploy's service account, or the whole
  deploy stops with "Permission 'secretmanager.secrets.get' denied": then set `TRAIN_BELL` to `off`, run Deploy again
  and tell the owner, README.md "Switching the bell on" step 3), `WARM_INSTANCES` (`off` drops the kept instances).
- **Deployment Operations** (admin portal › Health) shows every train, what is live and what waits, from GitHub's own
  records (`.github/workflows/deploy-ops.yml` watches each Deploy run; `docs/deploy-ops.md`). A change to a step's name
  in `deploy.yml` must be made in `STEP` in `functions/deploy-ops.js` too (`test/deploy-ops.test.mjs` checks).

## Editing the game: `game/parts`, not `game/edictum.html`

Since Operation Initium Maxima (December 2026) the game is kept in `game/parts` (the stylesheet in `css/`, the code in
`js/`, the page around them in `page/`), and `game/edictum.html` no longer exists. `build.py` joins the parts back into
the same page, byte for byte. See `docs/game-source.md`.

- **A change to existing code:** edit the part that holds it (`git grep -n 'function asmTally' game/parts`).
- **New code:** a new file named by the date and a few words, such as `game/parts/js/2026-12-15-ares-armory.js` (and
  `css/2026-12-15-ares-armory.css`). It runs after all existing code, like code added at the end of the script used to,
  and two branches adding files never conflict.
- **Tests and scripts read the game with `gameSource()`** (`game/source.mjs`), never `readFileSync('game/edictum.html')`.
  `node scripts/game-readers.mjs --check` finds any that do.
- **A branch from before the split:** during `git merge origin/main`, run `node scripts/game-port.mjs`. It carries the
  branch's changes to `game/edictum.html` into the parts.
- **The whole page in one file**, to read or search: `npm run game:join` writes it (git ignores it).
- **A new admin portal page** goes into the menu table `ADM_NAV` (`game/parts/js/2026-12-12-admin-menu.js`), in the
  group for its job: Today (what to look at first), Players, Moderation, Support, Numbers, Events, World (regions and
  the map), Publishing, Health (deploys and saves) or System. Give it words for the search box (`ADM_NAV_WORDS`) and an icon (`ADM_ICONS`). Mark it
  `'m'` only if moderators may open it (`MOD_VIEWS`). No group holds more than eight pages:
  `test/admin-portal.test.mjs` fails a page left out of the menu, a group over eight, or a page without an icon.

## Merging

- A quick test (`test/<name>.test.mjs`) runs by being there: `npm run test:fx` finds it, and `package.json` lists none.
  A browser suite needs a script in `package.json` and one line in `test/browser-suites.json` (README, "Tests").
- `main` requires "Test the game end to end" and the rules and referee checks; `gh pr merge --auto` waits for them.
- The Bundle size check fails a pull request that grows game.js, content.js or app.css by more than 20 KB brotli,
  unless it carries the label `size-ok`. Add the label only when the growth is meant.
