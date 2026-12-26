# Pop-ups (toasts): how many show

Settings › Notifications › **How many pop-ups** (25 December 2026). A large nation gives more orders, finishes more works
and earns more land credits, so it got a pop-up every few seconds. The code is
`game/parts/js/2026-12-25-toast-volume.js`; the queue itself is `toast` and `toastNext` in the numbered parts.

| A pop-up that… | All | Fewer | Very few | Muted |
|:--|:-:|:-:|:-:|:-:|
| is routine: works finished, milestones, land credits, rewards, daily tasks (`small`) | yes | no | no | no |
| confirms an order just carried out (`done`) | yes | the newest only | no | no |
| tells news: a letter, a mention, a reminder, a war's end (`news`) | yes | yes | yes | no |
| says why something could not be done, or answers a request (`bad`, `say`) | yes | yes | yes | yes |
| carries Undo (`undo`) | yes | yes | yes | yes |

- **Automatic** is the default. It goes by population: All, then Fewer from 100 million people (the Superpower milestone),
  then Very few from a billion (World Power). The two figures are `TV_AT`.
- The choice is `vol` in `statehood.notif`, kept on the device like the other pop-up settings.
- "Pop-ups for achievements and finds" set to Always still shows them at Fewer and Very few.
- The bell is not touched: it has everything it had.

## Adding a pop-up

- **An answer to the player's click:** `toast('…')`. After a save (`commit`) in the same breath it counts as an order
  carried out; otherwise as an answer, which always shows.
- **Something the game tells by itself** (from a timer, a listener or a commit hook): `toastNews('…')`, or Muted cannot
  tell it from an answer. What a commit hook returns is marked already.
- **Routine news** that large nations get often: add its first words to `TV_SMALL`, and make sure the bell or a page has it.
- What is not recognised shows. That is on purpose: a player should never wonder why a click did nothing.

Tests: `test/toast-volume.test.mjs` (quick) and `test/notices-e2e.mjs` (in the browser). The other browser suites start with
`vol: 'all'` (`test/lib.mjs`), so they see every pop-up whatever the size of their nation.
