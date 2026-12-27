# Joint enterprises: 150 edicts for working together, 50 that reach into the systems

18 December 2026. The owner asked for "150 new joint venture edicts, randomly given, to push nations more into working
together, or not if they prefer", and "50 new edicts, also random ones, to give players something new but integrate
the systems more with edicts".

Code: `game/parts/js/2026-12-18-joint-enterprises.js` (with `game/parts/css/2026-12-18-joint-enterprises.css`).
Tests: `test/joint-enterprises.test.mjs`.

## What a player sees

Two hundred new edicts join the random draw (weight 2, like the research edicts). They are numbered after every older
edict (`test/edict-order.txt`) and kept out of the computer nations' replays (`nr`).

### Joint enterprises (`JVE_ISSUES`, `jve-*`), 150

| Kind | Ids | How many | Drawn when | What an answer can do |
| --- | --- | --- | --- | --- |
| Enterprise | `jve-<slug>` | 100 | the nation has a neighbour | propose a shared enterprise to it (`jv`: 1 equal shares, 2 the larger share for us, 3 the larger share for them), or go it alone |
| Venture life | `jve-v-<slug>` | 30 | the nation has an open joint venture (of the kind in `vjv`, or `any`) | change the venture's share of output for some days (`e.vb`) |
| Invitation | `jve-i-<slug>` | 20 | a bordering nation at peace has no venture with this one, and this one may propose one | open the Ventures form with a road or railway to it ready (`jvo`) |

Every edict keeps a respectable "no": the answer that goes it alone has an upside of its own (good figures, a
stockpile top-up, an income for some days).

**The neighbour** is picked when the edict is drawn, seeded on the draw: a player three times as likely as a computer
nation, so players meet each other. A venture's edict names the venture's partner, an invitation a bordering nation
with no venture yet.

**An enterprise, proposed.** The answer's card says before the vote what it would bring, and for a computer
neighbour how likely it is to agree.

- *A computer neighbour* decides by goodwill (`coChance`, the same as the cooperation edicts), easier when offered the
  larger share (+0.2) and harder when asked for it (−0.2). Its answer arrives 3 to 6 hours later through the chain, as
  `jve-yes` or `jve-no`.
- *A player neighbour* finds `jve-ask` on its own desk (the shared-edict machinery: `n.sent`, `incomingShared`). Agreeing
  starts its own half at once and sends `jve-yes` back; declining sends `jve-no`. An offer older than five days can no
  longer be agreed to, and goes back as a no. One nobody answers lapses after five days.

**Once agreed**, each partner draws what the enterprise yields for ten days: 15% of its own day's income of that
resource (`bfBase`, the cabinet briefings' measure), ×1.5 for the larger share, ×0.6 for the smaller. It is half as
much again when an open joint venture joins the two nations, a quarter more when one network of ventures does.
Research Credits come as a +10% research boost (`rcb`) where a laboratory works, and as goods where none does.

**The answers to the answer.** `jve-yes` (three ways to mark it) and `jve-no` (build a smaller version alone for five
days, write back kindly, or remember it).

### System edicts (`SYS_ISSUES`, `sys-*`), 50

Each has at least two answers that reach a system, shown on the answer before the vote:

| Effect | Meaning | Where it is applied |
| --- | --- | --- |
| `stk: {res: days}` | days of income into (or out of) the stockpile at once, at most 2, within the store's room | this section's `geoAfter` |
| `inc: [res, share, days]` | a share (≤ 0.3) of a day's income of it, for up to 7 days | `n.edi`, counted with the briefings |
| `pd` | Productivity | `applyEffects` (`pdBoost`) |
| `md` | mandate | 0730 `geoAfter` |
| `land` | a bonus land credit | `geoAfter` |
| `blk` | city blocks | `applyEffects` (`blkApply`) |
| `cab` | cabinet loyalty | `applyEffects` (`cabEffect`) |
| `rcb`, `rcp`, `rqn`, `rqs` | research (only with `req: rseOpen`) | 1030 `geoAfter` |
| `rec` | land from the sea (only on a coast) | `geoAfter` |

**What the card says is what is paid** (27 December 2026). An answer is worked out on a copy of the nation, and the
economy finds a nation by its record, so until then every `stk` and `inc` of an answer, and every agreed enterprise, came
to the smallest nation's amount (6 timber and 8 goods for a day of each) whatever the card said. `econSelf` (beside
`bfBase`) lets a copy of the player's own nation count as the nation; use it wherever `economy().byDoc` is asked about a
record that may be a copy. The card also names no more than the stores have room for. Checked in
`test/edict-amounts-page.mjs`.

## Records (in the shared half, so a partner's page reads them)

- `n.jve` (last 24): `{i edict, w 'a' proposed | 'b' answered, to partner, t when proposed, tm terms, y 1 agreed | 0 not,
  d when a computer partner's answer is due, at when answered (w 'b'), s from, u until, r what it yields, v a day
  (Research Credits: the boost in %), x read}`. A `'b'` entry is found by the proposer through `to` and `t`.
- `n.jvb` (last 8): `{v venture, x change, a from, u until}`. `jvCityFx` multiplies the venture's city share by
  `jveVb`, the sum over every member's entries, so both sides feel it.
- `n.edi` (last 8): `[res, a day, from, until]`, the `inc` effect.

The pacts and `n.edi` reach the stockpile through `BF_ADDS`, a list `bfList` (the cabinet briefings' timed incomes)
now concatenates. `bfOwn` is the briefings' own list: the briefing card and a new briefing's `n.bfx` use it, so the
pacts never get copied into `n.bfx`. The stockpile breakdown moves them out of "Cabinet briefings" into lines of their
own ("Joint enterprises", "Edicts in force").

The settling happens in a `COMMIT_HOOKS` entry: a computer partner's yes once it is due, a player's once its record
has it, a lapse after five days; entries go thirty days after they end. `NORM_HOOKS` cleans all three on load (a pact
longer than ten days, an unknown resource or a bigger venture change than ±0.75 is not believed).

The server does not recompute the stockpile, so nothing changed in `functions/`. The inbox entry keeps the venture an
edict is about (`jv`, in `normalizeGeo`).

## Where it shows

- The answer's card (`gmbOdds`): proposal and yield, odds for a computer nation, venture change, stockpile and income
  amounts, and the other systems in words. Only for `jve-*` and `sys-*`, only for players.
- The result of an invitation: a button that opens the Ventures tab (`jv-go`).
- The Diplomacy page's Ventures tab: "Joint enterprises", the last ten with their state (Waiting, Considering, Agreed,
  Running, Ended, Declined, Lapsed).
- Help: "Joint enterprises". The admin portal's edict catalogue: `stk`, `inc`, `vb`, `jv`, `jvo`, `jvr`.

## Writing

Answers are spoken by named people, double-barrelled surnames checked against the game. About one answer in ten is a
minister's (`{FIN}`, `{FOR}` …). Places are invented and checked too. Typographic quotes only.
