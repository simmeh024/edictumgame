# Drills

A division at its base can train: a 10-minute drill, paid in food, which gives a little experience (Operation Citadel
Ares, #805; ideas 491, 485 and 9 in the private design document). Peacetime training makes a battalion Veteran at the
most: Elite and Legendary come from real battles alone ([docs/ca-losses.md](ca-losses.md)). Courses and war games come
with a later part.

- `functions/ca-drill-core.js`, the rules. It has no imports, so the game runs the very same code:
  `game/lazy/cadrillcore.js` is written from it by `node tools/ca-drill-lazy.mjs`.
- `functions/ca-drill.js`, the op `caDrill` and the due event `drillUp`'s handler (`DRILL_UP_DUE`).
- `game/lazy/cadivs.js` (`drHTML`, `drill`), the Drill line on a division's card. The payment is
  `game/parts/js/2026-12-18-ca-bases.js` (`cabPaid`), and the timer that asks the server when a drill's time is up is in
  `game/parts/js/2026-12-23-ca-refits.js` (`crfDue`).

It is part of Citadel Ares 1 (`ca1`): while the switch is off, a drill can be begun in the Forbidden Reach alone.

## The rules

- **Where.** The division is at its base, and the base has a Training Range or a Drill Ground, built. Either will do.
- **Who.** Its battalions below Veteran. One that is Veteran or better stands aside: it is not fed and learns nothing. When
  all of them are, there is no drill to begin.
- **What it costs.** `drill.food` (1) food for every 1,000 soldiers who take part, rounded up, at least 1. A battalion's
  soldiers are its crews ([docs/ca-manpower.md](ca-manpower.md)). Units the army ledger does not hold do not count.
- **How long.** `drill.minutes` (10), on the region's own clock.
- **What it teaches.** `drill.xp` (0.05) of a band to every battalion that takes part. A Training Range adds its share
  (`bb.xp`: 10 to 30% by its level). A battalion's experience stops at 2, Veteran. That limit is in the code (`DR_TOP`), not
  in the portal. From Green to Veteran by drills alone takes about forty of them.
- **How often.** `drill.rest` (21) hours of the region's own time from the start of one drill to the start of the next. A
  division disbanded leaves its wait on the army record (`dlx`), and the next one formed takes it over, so forming a division
  anew is no way round it.
- **Meanwhile** the division stays at its base as it is. It cannot march (`ca_mar_drill`), no unit is moved into or out of it
  and it is not disbanded (`ca_div_drill`). It does not fall back by its base's standing order
  ([docs/ca-plan.md](ca-plan.md)); it defends as it always does. Its readiness comes back, its battalions can be refitted,
  its commander can be promoted, and units built for it still come in. A drill is not called off.
- **When its base falls** the drill is broken off: nothing is learned, the food is not given back, and the wait counts from
  its beginning.
- **What it gives is fixed when it begins.** Another number in the portal, or another level of the Training Range, counts from
  the next drill.

A drill earns a commander no merit, and changes neither readiness nor morale.

## The record

A division keeps its drill in the army record, `caForces/{uid}` `div.{id}.dl`:

| Field | What it is |
|---|---|
| `t` | when its last drill began |
| `end` | while one is under way: when it is done |
| `xp` | while one is under way: the bands each battalion gains |
| `cv` | while one is under way: the config's version it was worked out with |
| `due` | while one is under way: its due event |

`dlx`, on the army record itself, is when the last drill of a disbanded division began. It goes when the wait is over.

## The op

`civic({op: 'caDrill', rv, d, pay})` → `{ok, rv, id, dl, price}`

1. The page sets the food aside in the saved record under a payment's id (`n.cbe`) and saves.
2. The server, in one transaction, reads the ledger's head, the saved record, the army record and the bases. It refuses a
   request it cannot do (below), works the price out from the same layout the page drew, and checks the payment.
3. It writes the drill on the division, the record's revision one up, keeps the payment's id on the base (`rdp`, with those
   of the readiness raises, the last 20), and adds a due event `drillUp` (`x` the division) for its end.
4. The page lets the payment go once the base shows it.

| Refused | Why |
|---|---|
| `ca_dr_bad` | it is no request for a drill |
| `ca_dr_nation` | the nation has no record in this region |
| `ca_dr_stale` | it was drawn from an older revision of the army |
| `ca_dr_none` | no such division |
| `ca_dr_cfg` | a number is missing in the config |
| `ca_dr_on` | it is in a drill already |
| `ca_dr_away` | it is away on a march |
| `ca_dr_base` | it has no base just now |
| `ca_dr_bld` | its base has neither building |
| `ca_dr_empty` | it has no units |
| `ca_dr_top` | every battalion is Veteran or better |
| `ca_dr_rest` | it has drilled already and still rests |
| `ca_dr_spent` | the payment has paid for something already |
| `ca_dr_unpaid` | the food is not set aside, or not enough |
| `ca_dr_due` | (the due event) that drill is no longer under way |

Paced per nation (`cdr:`): twelve at once, then one every five seconds.

## A drill is done

The due event `drillUp` runs in the region's resolver ([docs/ca-resolver.md](ca-resolver.md)). Each battalion below Veteran
that still has units gains the drill's experience, up to Veteran, from where it is then: a battle meanwhile may have changed
it. The drill is sealed in the army ledger, `{k: 'drill', x: the division, v: the experience in thousandths of a band}`
([docs/ca-ledger.md](ca-ledger.md)). When nobody gains anything, nothing is sealed.

## The config

`drill.minutes`, `drill.food`, `drill.xp` and `drill.rest`, part `ca1`; and `bb.xp`, the Training Range's
([docs/ca-base-buildings.md](ca-base-buildings.md)).

## Tests

- `test/ca-drills.test.mjs` (in `test:fx`): the Veteran cap; the price, the gain and every refusal; the op and the resolver
  on a fake Firestore; what a division in a drill cannot do; the wait a disbanded one leaves; the page's price against the
  server's; the card at every moment; dark while the switch is off.
- `test/ca-plan.test.mjs` and `test/ca-siege.test.mjs`: a division in a drill stays, and a base that falls ends it.
- `test/ca-drills-store.test.mjs` (in `test:admin`): the callable on the emulators, dark in a real region.
- `test/ca-drills-e2e.mjs` (`npm run test:ca-drills`), in a browser in the Forbidden Reach.
