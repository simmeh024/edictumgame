# The Defence Plan: standing orders and the alert (Citadel Ares, R1 1e)

From [#860](https://github.com/simmeh024/edictumgame/issues/860) (ideas 469, 272, 233 and 155 in the private design document).
What a nation's army does about an attack its border patrols have seen ([ca-warnings.md](ca-warnings.md)), also while its player
is away: each base holds or falls back, and a player who is there can raise the alert. Dark until Citadel Ares 1 goes live: it
works in the Forbidden Reach alone while `ca1` is off (`functions/ca-gate.js`). Orders to counter-attack come with the campaigns
of part 2.

- `functions/ca-plan-core.js`: the rules, pure: the orders, who leaves and where to, the plan recommended, an alert's area and worth.
- `functions/ca-fall.js`: the divisions of a base on Fall back leave.
- `functions/ca-plan.js`: the two civic ops, `caPlan` and `caAlert`.
- `game/parts/js/2027-01-04-ca-plan.js` and `game/lazy/caplan.js`: the section on the Cities page, the alert in a warning's card
  and on the World map, the bell. `game/lazy/caplancore.js` is the rules, written by `node tools/ca-plan-lazy.mjs`.

## Standing orders

| Order | What the divisions of the base do when troops come |
|---|---|
| **Hold** (`h`) | they defend every hex in their supply range, and the base to the last ([ca-marches.md](ca-marches.md) › The battle) |
| **Fall back** (`f`) | they leave for the nearest other base before the attack is there. The Home Guard defends the hex, with the divisions of bases that hold |

- The order is `so` on the base's own document. **A base with none holds**, so every base starts on Hold: one just founded, and
  one raised again from its ruin. Only its own nation reads it.
- **What it answers to** is the server's own sighting of an attack, in a war: the moment a warning is written
  (`functions/ca-warn-due.js`), and nothing a page says. An attack nobody saw finds the divisions at home, and they defend.
- **Who leaves** (`planLeave`): the divisions of the base that would be asked to defend that hex: at home, with units, and with the
  hex in supply range. So it is not only an attack on the base itself. One with a battalion in refit cannot march, and holds;
  so does one in a drill (#805, `docs/ca-drills.md`).
- **Where to** (`planWay`): the nearest other base a march can reach. Not one that is besieged, nor the one the troops are coming
  to. With no such base they hold. A besieged base's divisions stay too: they are its last stand ([ca-sieges.md](ca-sieges.md)).
- **How**: as a move like any other (`caForces/{uid}/mar/{id}`, `k: 'mv'`), at each division's own pace, seen on the map and in the
  division's card. It costs no readiness. `fl: {nm, to, f, c}` says why it left: the base, the one it went to, whose troops were
  coming and to which hex.
- **The way** counts any land as the nation's own, shallow sea and its own sea tunnels as on any march: a standing order acts with no
  game open, and only a game knows whose land is whose.
- **Then** it stands in the field at the other base, whose hex it defends. Its base stays its base, and it takes no place at the
  other. It stays until its player orders it home; the bell says so while it stands there.
- **Given while an attack is on its way**, Fall back works at once.
- A nation with one base cannot order Fall back (`ca_pl_one`).
- Computer nations have no standing orders: their bases hold.

## The recommended plan

`planAdvice`, worked out on the page from what its player can see. Every base holds, but at war with a nation of a higher Military
Power title ([ca-power.md](ca-power.md)) a base falls back when the base it would go to has a higher level: the smaller one saves
its divisions for the larger. The section says why, and one press gives all the orders. When the plan is the recommended one
already, it says that.

## The alert

A nation with a warning can raise the alert against it, from the warning's card on the World map.

| Config | Default | What |
|---|---|---|
| `alert.hours` | 2 | how long it lasts, in the region's own time |
| `alert.reach` | 3 | how far round the hex the troops are coming to, in hexes |
| `alert.bonus` | *set in the portal* | what it adds to a defence. While it is unset no alert can be raised |
| `alert.price.timber`, `alert.price.iron` | 60, 40 | its price |

- **What it does**: whoever defends one of those hexes for the nation is stronger, a division or the Home Guard, and in the final
  storm of a siege too. It is on the ground bucket, with the terrain, digging in and a base's own works, under that bucket's cap
  (`functions/ca-fight.js` `attackOn`).
- **A hex on alert is not put on alert again** (`ca_al_on`), and where two areas overlap the stronger one counts, never both.
- It stays its hours when the attack turns back, and nothing is paid back.
- **Paid** with a price set aside in the saved record, as a base's upgrade is ([ca-bases.md](ca-bases.md)). A payment pays once, for one
  thing: the army record keeps the alerts' in `alp`, and every place that takes a payment looks there (`armyPays`,
  `functions/ca-siege-core.js`).
- **Kept** in the nation's army record: `al: [{c, r, b, t, end, cv}]`, the hex, how far, what it adds, from when until when, and the
  config's version. Those that are over go when the next is raised.

**Who hears of it**: nobody else, neither of an alert nor of a standing order. The attacker's report does not name it, the defender's
own says "on alert"; a spy's file and the war channel have nothing of either. The odds before an attack ([ca-odds.md](ca-odds.md))
count a possible alert in their worst case for every player's nation alike, so they tell nothing about this one.

## The ops

| Op | Takes | Answers |
|---|---|---|
| `caPlan` | `o: {[base]: 'h' \| 'f'}`, one base or all | `{ok, so: {[base]: its order now}, away: how many divisions left}` |
| `caAlert` | `m`: the march it is warned of, `pay`: the payment set aside | `{ok, al}` |

Both are `ca1`'s in `functions/ca-gate.js`: refused (`ca_off`) in a real region while it is off, and every write is gated again.

## On the page

- **Cities › Defence plan**, under the divisions: the recommended plan, and each base with its order, where its divisions would go
  and how long the last of them is on its way.
- **The warning's card**: Raise the alert, with its price, how long it lasts and what it does; then until when the hex is on alert. A
  card of its own stays while an alert does, also when the warning is over.
- **The World map**: a dashed line round the nation's own hexes on alert, with a line on their hover and in the key.
- **The Home Guard layer** counts the divisions of a base on Fall back as no defence of the hexes round it.
- **The bell** has a pinned notice while divisions that fell back stand away.
- **The pop-up of a casus belli** has a button to the plan (`CAS_READY`, [ca-casus.md](ca-casus.md)).

## Left for later

Orders to counter-attack (part 2).

## Tests

- `test/ca-plan.test.mjs`: every base starts on Hold; who leaves on Fall back, when, where to, and who stays; an order given while an
  attack is on its way; the alert's rules, payment and strength in a battle and in a storm; who is told; the recommended plan; the
  page; the copy of the rules is current; a real region refuses all of it while `ca1` is off.
- `test/ca-plan-e2e.mjs` (`npm run test:ca-plan`): the recommended plan confirmed, the alert raised and a division falling back, in a
  real page on the emulators.
