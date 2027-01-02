# An attack without a declaration

Operation Citadel Ares, part 1e (#843; ideas 328, 329 and 487 in the private design document). A nation may begin a war with
a player's nation without sending a [casus belli](ca-casus.md) first. The game warns it: this declares war without a cause.
Going on declares the war by itself, everyone is told, and its own first attack waits 12 hours. Separately, a march nobody
saw coming has a surprise bonus in its first battle. Dark until Citadel Ares 1 goes live: it works in the Forbidden Reach
alone, and only while the lever **Casus belli** (`cb`) is open.

Code:

- `functions/ca-undeclared.js`: how such a war begins (`undeclBegin`, `undeclNote`), what keeps any war from
  beginning (`beginMay`, which a war joined beside an ally asks too, [ca-pacts.md](ca-pacts.md)), the word to the other side
  (`undeclTell`), and `functions/ca-undeclared-hold.js`: the mark on a war, and until when its attacker waits
  (`undeclHold`), for the marches, the resolver and the referee.
- `functions/ca-casus-core.js`: its times, which the game runs too (`casNdTimes`, `casNdBlame`, `casNdHold`).
- `functions/ca-fight.js`: the surprise (`marchSeen`, `surprised`).
- `game/parts/js/2026-12-24-ca-undeclared.js`: what the page does; `game/lazy/caundecl.js`: the warning and the countdown
  boxes. The pop-up of the nation attacked is the casus belli's (`game/lazy/cacasus.js`).

## What it costs

| Number | Default | What |
|---|---|---|
| `undecl.wait` | 12 hours | from the declaration until the attacker's first attack may set out, on the region's clock |
| `undecl.weary` | 1.5 times | how much faster that war wears its attacker down |
| `undecl.blame` | *set in the portal* | days it counts against the attacker's reputation. No cost while it is unset |
| `battle.surprise` | *set in the portal* | the surprise. No bonus while it is unset |

- **The 12 hours** hold the attacker alone. The nation attacked may strike at once.
- **It is the pair's declaration of 14 days** (`casus.again`): until those have passed since it began, its attacker can
  send that nation no casus belli, nor begin another war without one.
- **Reputation:** the label **Aggressor** ([reputation.md](reputation.md)), above a Warmonger: a computer nation asks 10
  more affinity before it signs a treaty. `caPublic/{uid}.ag` says until when.
- **After it ends** the truce of 30 days holds both sides, as after any war ([ca-wars.md](ca-wars.md) › The truce).
- **A war that sees no battle** in its 14 days costs its attacker what a casus belli without a battle does: Sabre-Rattler.

## How it begins

The war box of a player's nation has "Attack without one…" beside "Send a casus belli…". It opens the warning, with every
cost worked out, who will defend that nation, and the choice of war aim. "Declare war without a cause" declares the war as
any war is declared, with a mark in the attacker's own record: `n.wars[d].nd` 1. The save that carries it is the
declaration (`functions/civic.js` settleSave, `casusWars`). In its one transaction the server judges it and writes:

- the public document `caCasus/{id}`, the one record of a war between two players, with `nd: true`, no reason (`r: ''`) and
  no demand (`m: []`), `st: 'war'` from the start, `w` when the first attack may set out;
- the seal in the attacker's ledger: a record `casus` with `v` 4;
- the note its marches ask, `caForces/{uid}/dec/{d}`, with `ho`: until when they wait;
- the war itself, `caWars/{a~b}`, with nothing demanded, so that it has a score and an end as any other
  ([ca-wars.md](ca-wars.md) › A war begun without a casus belli, #844);
- the due event `casus` at `w`, and a second at the end of the 14 days ([ca-casus.md](ca-casus.md) › What ends one);
- the reputation.

It is judged as a casus belli is, and refused with the same codes: a protected nation (`ca_war_small`, `ca_war_new`), an
ally, a pact, a truce, days of grace, a nation nobody has played for 25 days, a pacifist constitution, a casus belli that
stands or was sent lately. One code is its own: `ca_und_unset`, while `undecl.wait` has no value. A refused save changes
nothing: the game takes the war back out of its record and sends the rest again (`cpwRefused`).

The mark is the server's word. A page can neither take it off a war that began so nor put it on one that did not
(`undeclKeep`). A save that starts a war without it is refused as before (`ca_war_casus`).

Not offered against a nation nobody has played for 14 days: a casus belli starts that war at once. Computer nations are
declared on as before, with no cost.

## The 12 hours

| What | Held by | Answer |
|---|---|---|
| a march onto that nation's land, or through it | `marchDepart` | `ca_mar_bare`, `{d, until}` |
| a march that would arrive before then (one sent in an earlier war) | the `arrive` handler | it stops on the last hex it holds, with no battle |
| today's battle, siege, city siege and landing, and an attack on an ally of that nation's in its war | the referee | `{ok: false, why: 'wait', next}` |

The wait goes with that war. When the other side begins a later one, nothing of it is left (`undeclHold`, `theirs`; on the
page `cundOn`).

An enemy division that stands on the nation's own land may still be fought. The page says why before anything is tried
(`wrAttackWhy`).

## War weariness

The war counts `undecl.weary` times in the attacker's daily climb. With other wars it counts so for its own share of their
weight (`wwBare`). The nation attacked wears down as in any war. The War Room names it in the weariness card.

## The surprise

An attack has `battle.surprise` in the situation bucket of the battle formula ([ca-battle.md](ca-battle.md)) when both hold:

- **nobody saw it coming** (`marchSeen`);
- **it is the first battle its division fights** since it left its base. A division that goes on from a hex it won has
  fought already (`fb` on its march).

It counts in any war, begun with a casus belli or without. The battle and the march keep it (`su`), and the division's card
says "Nobody saw it coming".

**What "seen" means today.** A division of the defender's that stands on the target as it arrives has seen it. So has the
warning ladder ([ca-warnings.md](ca-warnings.md), #856), if a level of it saw the march on its way. The free border patrols cover
every border hex, and an attack may set out only onto one, so today that is nearly every attack: the surprise is left to one
whose target is no border hex any more when the patrols look. When it was seen is kept with the arrival, on the server
alone (`d.wn`); `fightAt` hands it to `marchSeen` as `sn`.

## On the page

- **The warning**, as above. `cundAsk(id)` is the one way in; the map uses it too, from the list of divisions for a hex ([ca-odds.md](ca-odds.md), #826).
- **The war box and the War Room** count down to the first attack, on both sides.
- **The nation attacked** gets a pop-up once on each device, with what it can do at once; a notice, a push message, and a
  letter if its player takes war letters (`undecl`).
- **Everyone:** the countdown at both capitals on the map, a line in the region's news, and a headline in the Dispatch.
- **To test it** in the Reach: the scenario "Declare war on me without a cause" ([forbidden-reach.md](forbidden-reach.md) ›
  13). The countdown is a player's: a computer nation's own strikes go as in any war with one.

## Not in it

An Assembly censure (idea 328); the higher levels of the warning ladder (#857, #881). How a warning reaches a player: [ca-warnings.md](ca-warnings.md) (#859).

## Tests

- `test/ca-undeclared.test.mjs` (in `test:fx`): the 12 hours, the 1.5 times, the surprise, each refusal, the mark, the
  reputation, the letter, the page, the gate.
- `test/ca-undeclared-store.test.mjs` (in `test:admin`), on the emulators: saved through the civic callable, refused, held by
  the referee, from its save to its peace, the scenario, a real region.
- `test/ca-undeclared-e2e.mjs` (`npm run test:ca-undeclared`), in a browser in the Reach: the warning, cancelled and gone on
  with, the countdowns, the referee's hold, the pop-up, a protected nation, its score, the peace the server
  makes and the truce after it, in the dark and at phone width.
