# Ceasefires, and what a peace does in the field

Operation Citadel Ares, part 1e (#845; ideas 448 and 457 in the private design document). Two nations at war can agree on a
ceasefire: a pause the server enforces for a set time. A peace, however it was made, calls both sides' divisions home from
each other's land. Dark until Citadel Ares 1 goes live: it works in the Forbidden Reach alone. Offering and answering one
also needs the lever **Casus belli** (`cb`) open.

Code:

- `functions/ca-cease-core.js`, the rules: what each side may ask when, how long an offer and a notice last, and how long a
  siege has stood still. No import, no reads and no writes.
- `functions/ca-cease.js`: the civic op `caCease`, the word to the other side, and the Reach's scenario (`ceaseFromNpc`).
- `functions/ca-halt-due.js`: the due event `halt`, which carries out a ceasefire or a peace in the field, or the end of a war whose nation is gone.
- `functions/ca-war-core.js` (`warAfter`): a war's own clocks, which stand still in a ceasefire.
- `game/parts/js/2026-12-27-ca-cease.js`: what must work before a page arrives. `game/lazy/cacease.js`: the war box's part and
  the two forms.

## A ceasefire

| Number | Default | What |
|---|---|---|
| `cease.notice` | 12 hours | how long a ceasefire still holds once a side ends it early |
| `cease.max` | *set in the portal* | the most days one can last. None can be offered while it is unset |
| `cease.offer` | *set in the portal* | hours an offer stands; once a side's is refused or taken back, it waits that long for its next. None can be offered while it is unset |

All spans are the region's own time, four times shorter in the Forbidden Reach.

- **Offered and taken.** Either side offers one of 1 to `cease.max` days, from the war box. The other takes it or refuses.
  One offer stands between two nations: a nation's own takes the place of the other's, or of the one it made before, at once
  (#848). It can take its own back. Offers count for the three cards an hour of [ca-cards.md](ca-cards.md) (`ca_cf_many`).
- **It holds from the moment it is taken.** The next one can be offered once it is over.
- **Ended early.** Either side can give notice, once: it then holds for `cease.notice` hours more. That is what breaking a
  ceasefire means, and the only way: nothing else gets through while it holds. A notice is not taken back, and there is none
  to give when less time than that is left.
- **It is the pair's own.** A war with a third nation goes on, and so does an ally's.
- **It is no peace.** Peace, a surrender and the demands accepted end the war in it as at any other time.

While it holds:

| What | How |
|---|---|
| Marches under way | those of the two against each other are called back where they are: attacks on the other's land or divisions, and moves to a hex held on its land. The readiness point and the place in the conquest cap come back whole, and a warning given of one goes ([ca-warnings.md](ca-warnings.md)) |
| New marches | refused (`ca_mar_cease`) against the other side: its land, on the way or at the end, a division of its anywhere, and a hex held on its land. A division may move on its own land, and be called home |
| Divisions in the field | stand where they are, and defend it against others |
| Base sieges | the final storm comes as much later as the ceasefire lasts (`sg.pz`, `sg.cp`, `siegeStill`) |
| Today's attacks, sieges and landings | refused by the referee (`why: 'cease'`), an ally's in that war too |
| Today's sieges of a capital or a city | ready, and gone, as much later (`pz` on their documents; `functions/war-rules.js`) |
| The war's own clocks | `war.hold`, `war.idle` and `war.max` stand still (`warAfter`). War weariness does not |
| A computer nation's strikes | none (Forbidden Reach) |

A notice brings all of those ends forward again. A battle that fell due before the ceasefire began is fought, however late
the server gets to it.

## A peace

All six ways a war ends ([ca-wars.md](ca-wars.md)) add the same event (`warEnded`), so no division stays behind:

- Marches of the two against each other are called back, as above.
- Sieges between them are lifted (`how: 'peace'`), and the besiegers go home.
- Divisions that hold a hex of the other's land go home, and the hold ends.
- **Land that has passed stays with the nation that holds it**, and so do its divisions there, but for what the terms hand
  over: hexes given in to change hands by their land deal, and a nation that offered its peace with a withdrawal (`pterm`
  `return`) has given back what it took, so its divisions there go home too.
- A hex taken from the other on a third nation's land is none of this peace's business.

A war that is over because one of its nations is gone (`void`: dissolved, Dormant or moved away, [ca-quit.md](ca-quit.md), #851) does the same to
the divisions of the one that stays. No land is handed over, and a march called back says so (`cb: 'gone'`).

## The op and the document

`civic({op: 'caCease', d, a, n?, t?})` → `{ok, war}`. `d` the other nation; `a` is `offer` (for `n` days), `take` or `off` (the
offer made at `t`; `off` refuses the other's or takes back one's own) or `end`. An act sent twice is answered with the war as
it stands (`dup`). Refusals have a code `ca_cf_*` (`CEASE_WHY`).

It is all kept on the war, `caWars/{a~b}`: `co` the offer, `cq` when each side last made one, `cr` the last one refused, `cf`
the latest ceasefire and `pa` the ones before it. A ceasefire's start and early end are sealed in both armies' ledgers as the
record `cease` ([ca-ledger.md](ca-ledger.md)).

The due event `halt` (`d.w` `cease`, `peace` or `gone`) does the field's part in the resolver ([ca-resolver.md](ca-resolver.md)). The op
asks for a run at once; the tick does it within a minute otherwise. It runs again when notice is given, and counts the same
ceasefire once.

## What a player sees

- **The war box:** a button to offer one, with a form that says what it brings; the other's offer with what it brings, to take,
  refuse or answer with another; its own, to change or take back; the time left while it holds, and *End it early…*, with a warning first.
- A notice on the first page while an offer waits, a push message or a letter, the bell, the region's news and the Dispatch.
- Why an attack or a march has to wait, before it is tried: the map's panel of a hex says so, with its button off. A called
  back division's card says what called it back.
- A base's siege says that it stands still, and until when.

In the Forbidden Reach a computer nation takes every ceasefire at once. The scenario **Offer me a ceasefire** has one offer
it ([forbidden-reach.md](forbidden-reach.md) › 13).

## For what comes next

- The one pause rule (#846) can stop a war's and a siege's clocks the same way: `warAfter` counts any list of pauses, and
  `ceaseStill` moves a siege's end.

## Tests

- `test/ca-cease.test.mjs` (in `test:fx`): the rules, the op, the field in a ceasefire and at each peace, the gate.
- `test/ca-cease-page.test.mjs` (in `test:fx`): the page on stand-ins, both sides, and its clocks against the server's.
- `test/ca-casus-store.test.mjs` (in `test:admin`), on the emulators; `test/ca-wars-e2e.mjs` (`npm run test:ca-wars`), in a
  browser in the Reach.
