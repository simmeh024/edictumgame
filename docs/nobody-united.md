# Nobody United

A second long citizen story in letters, after Letters from Willow Street (README.md). The worst club in the country, of
one of the nation's own small towns, has finished last thirty-nine times and is to be struck off. Three people write to the
nation's leader about it: Ignatius Birdwood, the groundsman (letters 1, 3, 7 and 8), Zadie Cricklewood, the captain (2 and
6), and Hettie Radley, who keeps the shirts and the money (4 and 5). **Act I**, eight letters, is in the game. Two more acts are planned; until
they are there, the story says only that Nobody United will write again.

The code is `game/parts/js/2026-12-31-nobody-united.js`, the text `2026-12-31-nobody-letters.js`, the looks
`game/parts/css/2026-12-31-nobody-united.css`.

## When a letter comes

- The first after **1,100 enacted edicts**, then at 1,175, 1,225, 1,275, 1,325, 1,375, 1,425 and 1,475 (`NU_AT`). The count is
  Willow Street's (`n.ws.e`): enacted edicts without the letters of either story, and no vetoes.
- A nation past those counts gets the letters it earned one at a time, with ten enacted edicts between two (`NU_GAP`).
- A letter takes an ordinary arrival slot, so it follows the pace in Settings and never pushes an edict off a full desk. One
  story letter lies on the desk at a time; a Willow Street letter that is due goes first (`nuDue`, a `nextEntry` wrapper).
- Before the first letter nothing in the game mentions the story, except how to earn its three pieces, in Customise.

## The letters

Eight edicts, `nu-1` to `nu-8`, numbered after every other edict and never drawn at random (`fo`). Their title, text and
answers are marks (`{NUT}`, `{NUQ}`, `{NU1}`, `{NUX1}`) that `fill` resolves from where the story stands.

`NU_STORY.fam` has all eight in full for each of the eight kinds of state (`fdFam`), each with its own three officials. What
an answer *does* is the same in all of them (`NU_STEPS`): its effects on the nation and the facts it leaves.

| Letter | Facts |
|---|---|
| 1 Struck Off | `lf`: the rule goes, one last season, or one win |
| 2 Two Names Short | `tm`: the old players, open trials, the works |
| 3 The Woman Over the Laundry | Magda Gantry, `mg`: back, on the pavement outside, still banned |
| 4 The Biscuit Tin | `mn`: the state's money, the tin, Mr Moule |
| 5 What Shall We Wear? | `sh`: the town's shirt, the nation's, a new one |
| 6 The First Point | `fp`: the point claimed (`w1`, a win on paper), let stand, played again |
| 7 The Locked Cupboard | `ky`: the key sent, the state looked first, never found |
| 8 The Last Day | `th`: the order made public, kept quiet, or asked about |

Three more add up: `ht` (Heart), `sk` (Skill) and `fr` (Fairness). A Skill of 3 or more wins the last match in letter 8. The
facts are never stored; `nuFacts` works them out from the answers.

**Writing.** `[[cond|yes|no]]` reads the facts (`lf:one`, `!mg:ban`, `sk3`, several with `&`), `{~key}` puts in a passage of
`NU_STORY.sh` that all eight share, `{TOWN}` is the club's town and `{COM}` the sports official. The game's own marks work too.
The club plays the nation's own sport, whatever it is, so no letter uses a word of one sport (goal, ball, pitch, net…); the
test looks for them.

**The town** is found with letter 1: the least built, then newest, of the nation's own cities beside the capital, not a
captured one. Its name, the sport and the mascot are then kept (`tn`, `ci`, `sp`, `an`), so a later change does not rewrite
the club. A nation with only a capital has the club at Tramway End (`one`). If the city is lost, the club plays outside it and
the next letter says so, once. A change of government is noticed once, in the next letter.

A letter keeps the kind of state it arrived under, through a reload or another device. **A veto** files it unanswered: the
story goes on, and the next letter says that nobody answered.

## What it gives

- **3 land credits** for each letter answered, 24 in all (`NU_LAND`). A veto gives none.
- Three pieces for Customise (`NU_KEEP`): letter 2 the **Whistle** emblem, letter 5 the **Scarf** frame, letter 8 the epithet
  **the Good Loser**.
- In letter 5 the player chooses the club's shirt, under the motion and before the vote: two colours and a pattern
  ([edict-colours.md](edict-colours.md)), to be changed later on the story's page. Untouched, it is the one the answer brings (`nuDye`).
- After letter 8 the shirt lies in a glass case in the leader's office, in all thirteen rooms (`NU_OFC`), for every visitor.
  Its owner can put it away. If letter 5 was filed unanswered it is the old shirt, washed to no colour at all.

## What is stored

| Field | Where | What |
|---|---|---|
| `n.nu` | private (`NX_KEYS`) | `{v: 1, c: [{o, f, t, e, x, ex?}], tn, ci, sp, an, one?, sh?}`: each letter resolved (answer 0 to 2 or -1, kind of state, time, count, the history line), the club, the shirt |
| `n.nul` | shared | the land it brought, a multiple of 3, at most 24 |
| `n.nus` | shared | the shirt once Act I is over: `{a, b, p, h?}` or `{p: 'old'}`; `h` put away |

`nul` and `nus` are written from `n.nu` at every commit and load of the player's own nation, so they cannot drift from it. Each
is bounded when another nation's record is read.

The text is a file of its own (`story-nu.<hash>.js`, docs/game-source.md), loaded when a letter first reaches the page. An answer
waits for it, so the history never keeps a hole.

## Tests

`test/nobody-united.test.mjs` reads every letter for every road and every kind of state, and plays the story against the game's
real edict clock. `npm run test:nobody` plays it in a browser.
