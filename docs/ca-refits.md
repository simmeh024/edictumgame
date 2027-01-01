# Refits at the base

Operation Citadel Ares, part 1c (#821; ideas 130, 131, 133 and 483 in the private design document). A unit is built at the
mark its design has then, and keeps it when the design goes up. A refit brings the units of a battalion up to the current
mark, at their base, for a price and some time. "Refit all" does it for a whole division, and "Keep current" keeps doing it.

Code:

- `functions/ca-refit-core.js`, the rules. It has no imports, so the game runs the very same code:
  `game/lazy/carefitcore.js` is written from it by `node tools/ca-refit-lazy.mjs`.
- `functions/ca-refit.js`, the ops `caRefit`, `caRefitOff` and `caRefitKeep`, the due event `refitUp`'s handler
  (`REFIT_UP_DUE`), and what the refit bays do when a factory gets another line (`refitsLines`, called by
  `functions/ca-base-bld.js`).
- `functions/ca-div-core.js`, which keeps a battalion's refit (`rf`) and a division's Keep current (`kc`), and refuses the
  changes a refit holds back (`ca_div_refit`).
- `functions/ca-strength.js` (`armyOf`), which marks a battalion in refit as slowed in a battle.
- `game/lazy/carefits.js`, what a division's card and a battalion's line show, asked for by `game/lazy/cadivs.js`, and its
  stub `game/parts/js/2026-12-23-ca-refits.js`: the payment, what comes back, Keep current and the clicks.

## The rules

- **What**: the units of a battalion older than the mark their model has now (`markNow`, `docs/ca-designs.md`). They all go
  to that mark, however many marks behind. If the design goes up again meanwhile, the refit still ends at the mark it was
  paid for.
- **Battered units** ([ca-caps.md](ca-caps.md), #849) are refitted too, those at the current mark as well, and are whole when it is done. Each
  costs one mark's price more. Units battered after the refit was placed stay so.
- **Where**: at their base alone. A division has to be at home, and the base needs the factory that builds the model: the
  Motor Pool for tanks, the Armoury for small arms (`RF_FAC`). A battalion of the base's reserve can be refitted too.
- **The price** of a unit is `refit.step` (1%) of its tier's price (`price.<office>.*`, as an order's) for each mark it is
  behind. `refit.share` can add a share of that price besides; it is 0 as it ships. An order's discount does not count.
- **The rounding** (`rfPrice`) is a battalion's, material by material: what the marks above Mk 1 of all its units are worth
  after the refit, rounded up, less what they are worth before it, rounded up. So a battalion refitted a mark at a time
  pays exactly what one big refit takes: 40 tanks of tier III from Mk 1 to Mk 31 take 9 gold bars either way. Nothing is
  remembered between them. A refit always takes at least 1 of the unit's main material, iron, so none is free. That least
  counts only when a refit's own iron comes to less than 1, so never for a full battalion. A small one of a low tier pays
  more in steps: 10 squads of tier I take 8 iron at once and 30 a mark at a time.
- **The time** is the battalion's, whatever its size: `refit.minutes` (10), and `refit.perMark` for each mark its oldest
  unit is behind, never more than `refit.most` (2 hours). It runs on the region's own clock. While `refit.perMark` has no
  value, every refit takes the ten minutes.
- **The bays**: a factory has as many refit bays as production lines (`bb.lines`, by its level), and they are not the lines.
  A refit holds up no order, and an order no refit. A bay takes one battalion at a time. The others wait for the first bay
  that comes free, in the order they were placed. When one is called off, or the factory gets another line, those waiting
  move up. None is ever later than it was (`rfDeal`).
- **What it holds back**: a division with a battalion in refit, or waiting for a bay, cannot march (`ca_mar_refit`) or
  disband, and no unit is moved into or out of that battalion (`ca_div_refit`). Its other battalions still trade units.
  Units just built may join it; they are new already.
- **In battle**: a battalion in a bay when the battle is fought defends at `refit.weak` (20%) less, as a slowdown of the
  battle formula (`docs/ca-battle.md`), which holds all slowdowns together to its floor. One that waits for a bay
  fights whole. A division's own strength, which the Military Power Index and the choice of the defending division read, is
  the whole one.
- **Losses**: units a battle takes from a battalion in refit are gone, and what was paid for them too. The rest are raised
  when the time is up.
- **Called off** before it is done, a refit gives back what was paid for the units that are still there (`rfBack`): the whole
  price when none was lost. The units keep the mark they have.
- **The warning**: from 5 marks behind (`MARKS_BEHIND` in `functions/ca-div-core.js`, `RF_WARN` here), a battalion's line
  shows it in a frame and the division's weaknesses name how many units are that far behind. The attack order (#826) can ask
  `divTraits` for the same line.

The page's preview is the charge: both run `rfPlan`. `test/ca-refits.test.mjs` compares the card with what the server takes
and keeps for forty divisions, to the unit and the millisecond. It also plays 60 factories by chance, with refits placed and
called off and lines built at any moment: none is ever later, no two share a bay, and no bay stands empty while one waits.

## The record

A refit stands on its battalion, in the army record `caForces/{uid}` (`docs/ca-divisions.md`), as `rf`:

| Field | What |
|---|---|
| `id` | its payment's id and its place in it: `cf…_0`, `cf…_1` |
| `to`, `u` | the mark its units go to, and the units paid for, by the mark they had |
| `bt` | the battered units it makes whole, when there are any |
| `n`, `s`, `ms` | its bay, when it starts there, and how long it takes, in real milliseconds |
| `p`, `at`, `cv` | the price paid for this battalion, when it was placed, and the config's version |
| `due` | the due event that ends it |

A division has `kc: true` while it keeps current. The record itself has:

- `rfp`: the payments used, the last 40, so a request sent again is answered and not paid twice;
- `rfo`: `[{id, r, t}]`, the refits called off whose price the game has not taken in yet, 60 at most.

## The ops

| Op | Asks | Does |
|---|---|---|
| `caRefit` | `{id, rv, at}` | refits what `at` names: `{d}` every battalion of a division that is behind and has its factory there, `{d, i}` one of them, `{b, i}` one of a base's reserve |
| `caRefitOff` | `{rv, at}` | calls off the refits of what `at` names; for a division's, Keep current goes off too |
| `caRefitKeep` | `{rv, d, on}` | Keep current on or off |

`rv` is the army record's revision the page drew from, as for every division change. The three share one rate limit: 20 a
nation, one more every 3 seconds. They refuse:

| Code | When |
|---|---|
| `ca_rf_bad` | not such a request |
| `ca_rf_nation`, `ca_rf_div`, `ca_rf_slot`, `ca_rf_base` | no nation in this region, or no such division, battalion or base of its own |
| `ca_rf_stale` | the army changed since (with its `rv`) |
| `ca_rf_away` | the division is on a march |
| `ca_rf_new`, `ca_rf_busy` | nothing is behind, or it is in refit already |
| `ca_rf_model`, `ca_rf_motor`, `ca_rf_armoury` | no factory refits the model, or the base does not have it |
| `ca_rf_unset`, `ca_cfg_unset` | a price or a time has no value |
| `ca_rf_unpaid` | the price is not set aside in the saved record under that id, or not all of it (with the `price`) |
| `ca_rf_none` | called off: nothing is in refit there, or it is done |
| `ca_rf_back` | called off: too many refits' prices still wait for the stock |
| `ca_rf_due` | in the resolver only: a due event that no longer counts (called off, moved up, or the battalion lost) |

## A refit is done

Each refit has one due event, of kind `refitUp` (`docs/ca-resolver.md`; `x` the refit). The handler raises the units that
are still there, seals each mark they come from in the army ledger (kind `refit`, `r` the refit, `docs/ca-ledger.md`), takes
`rf` off the battalion and raises `rv`. The ledger changes only then: a refit placed or called off seals nothing.

It shares the nation's ledger head, bases and army record with the run's other handlers, so a battle, a batch of new units
and a refit of one nation in one run follow each other. The Military Power title is worked out again after the run.

While the game is open it asks the server for a refit that is due (`caResolve`), once every 30 seconds at most.

## The materials

As an order's (`docs/ca-orders.md` › The materials), with its own two fields and the same code (`corPurse`):

- the page sets the price aside in `n.cfe {id, r, t}` and saves; then it asks. Refused, it goes back. With no answer, the
  page looks for the payment in the army record's `rfp`: there, it is let go; not there, it waits for the next refit of that
  price or is given back when the player asks;
- what a refit called off gives back waits in `rfo`. The page puts it into the stock and lists it in `n.cfb`, in one commit,
  so it happens once. All of it goes back, above the warehouses' limit too. The next op drops what is listed.

## Keep current

The stock is the player's saved record, which the server never writes. So it is the game that refits: while it is open,
and a division at home has `kc`, it looks once a minute and at every change of the army or the designs. When a battalion
is behind, a bay of its factory is free at that moment and the stock pays, it places that one refit (`rfKeep`). A
battalion the stock cannot pay for does not hold up a cheaper one after it. It never queues one, and it waits five
minutes after one that did not go through. Nothing goes in while the game is closed.

## The config

| Key | What | Default |
|---|---|---|
| `refit.share` | what a refit costs besides its marks, as a share of the unit's price | 0 |
| `refit.step` | what each mark behind adds, as a share of the unit's price | 0.01 |
| `refit.minutes` | a battalion's refit, in minutes, before its marks are added | 10 |
| `refit.perMark` | the minutes each mark behind adds | none: nothing is added until the portal sets it |
| `refit.most` | the longest a refit takes, in minutes | 120 |
| `refit.weak` | what a battalion in a bay loses of its strength in defence | 0.2 |

`price.*` (#786) and `bb.lines` (#799) are the orders' and the base buildings'.

## On the page

The Cities page's **Divisions** show, for a nation with a base:

- on a battalion's line: how many marks it is behind, and **Refit…**, which opens its own price and time; or where its refit
  stands (waiting for a bay, or to which mark and when it is done), with **Call off…**, which says what comes back first;
- on a division's card: the price and the time of all its battalions that are behind, then **Refit all**; what a refit holds
  back meanwhile; **Keep current**; and **Call off all** when more than one is under way.

The pop-up of a casus belli against the nation, and of the war it led to (`docs/ca-casus.md`), has **Refit your
divisions** among what can be done now, which leads there. It is there only when Refit all would have something to do
(`crfOld`): a division at home with a battalion behind, not in refit, and the factory for it at the base. To know that, the
designs are followed while such a casus belli stands. When they come in after the pop-up opened, it is drawn again.

The **Armed Forces** page ([ca-army.md](ca-army.md), #806) has the same Refit all on a division's line, as **Refit** with its price (`brief` of
`carefits.js`). The designs are followed while that page or the War Room is open.

## Dark

The ops are Citadel Ares 1's (`CA_OPS`), so the callable refuses them (`ca_off`) outside the Forbidden Reach while the
switch is off; `forcesGate`, `forcesSet`, `ledgerSeal` and `dueAdd` refuse again. The page needs `caHere('ca1')`, and
`n.cfe` and `n.cfb` are fields of `ca1`. Real regions are unchanged: the suite ca-dark checks this.

## Not yet

- The warning on the attack order comes with that order (#826).
- French and Spanish text come with #823.

## Reads and writes

| What | Reads | Writes |
|---|---|---|
| A refit placed | 4 (the nation, the army record, the ledger's head, the region) + the bases + a design for each model | 1 (the army record) + 1 for each battalion (its event) |
| A refit called off | 4 + the bases | 1 + 1 for each refit called off + 2 for each that moves up |
| Keep current set | 4 + the bases | 1 |
| A refit done | the ledger's head, the public summary, the army record and the bases | 3 (the army record, the ledger's head and page), and the event itself |
| A factory raised a level | 1 more than before (the army record) | 1 + 2 for each battalion that moves up, if any does |
| A game open with Keep current on, or a casus belli against the nation | the designs | 0 |

## Tests

- `test/ca-refits.test.mjs` (in `test:fx`): the price; the 2 hour limit; the bays by chance; the preview against the charge;
  the ops and every refusal; the resolver, a run shared with a batch, and units lost meanwhile; what a refit holds back; the
  20% in the battle formula; Keep current, with the game's own code and the server's together; the purse; the gate.
- `test/ca-refits-e2e.mjs` (`npm run test:ca-refits`), in a browser in the Forbidden Reach: a division refitted with Refit
  all at the price and time shown, one battalion called off with its price back once, Keep current at work, at phone width.
- `test/ca-dark-e2e.mjs`: a real region draws nothing of it, refuses the ops and fetches neither lazy page.

## Design choices (signed off by the owner, 24 December 2026)

1. A refit costs only the 1% of the unit's price for each mark, not the unit's price with it, as the issue's formula reads.
   The portal's `refit.share` can add a share of that price.
2. Many small refits of a battalion cost the same in all as one big one: each takes the rounded price at the new mark less
   the rounded price at the old one. None is free: it takes at least 1 iron, so a small battalion of a low tier can pay a
   little more in steps. The orders' discounts do not count for refits.
3. The time goes by the battalion and its oldest unit, not by how many units it has. The minutes a mark adds have no public
   number, so `refit.perMark` waits for the portal; until then every refit takes 10 minutes.
4. The refit bays are at the factory that builds the model, as many as its production lines, and apart from them.
5. Any number of battalions may wait for a bay, and they move up when one comes free.
6. While a battalion is in refit or waits for a bay, its division cannot march or disband, and that battalion trades no
   units. The 20% counts only in a bay.
7. Units just built may join a battalion in refit.
8. A refit called off gives back what was paid for the units still there, up to the moment it is done, and turns Keep
   current off for its division.
9. What was paid for units lost in battle during a refit is not given back, whether it is finished or called off.
10. The reserve's battalions can be refitted one by one. Keep current is for divisions alone.
11. Keep current works only while the game is open, takes one battalion for each free bay, and spends from the whole stock:
    there is no amount it leaves alone. A battalion the stock cannot pay for does not hold up a cheaper one.
12. The Military Power Index counts a battalion in refit at its full strength.
