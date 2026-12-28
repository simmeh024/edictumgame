# Warnings, and the Home Guard layer (Citadel Ares, R1 1f)

From [#856](https://github.com/simmeh024/edictumgame/issues/856) (ideas 151, 440, 460, 487 and 491 in the private design
document). A nation hears of an attack while it is on its way, as much of it as its warnings can tell. The first level is
free and covers every border hex: the border patrols. Dark until Citadel Ares 1 goes live: it works in the Forbidden Reach
alone while `ca1` is off (`functions/ca-gate.js`).

- `functions/ca-warn-core.js`: the ladder's rules, pure: the levels, what covers a hex, when one looks, what a warning says.
- `functions/ca-warnings.js`: what is kept, and how it follows a march: a look planned, moved, and called off.
- `functions/ca-warn-due.js`: the look itself, the resolver's due event `warn` ([ca-resolver.md](ca-resolver.md)).
- `game/parts/js/2026-12-27-ca-warnings.js` and `game/lazy/cawarn.js`: the card, the ring and the Home Guard layer.

## The ladder

A march is seen when a level covers its target and no more of its way is left than that level sees at. The level that counts
is the best one covering the target at that moment. A march nobody saw before it arrived is unseen.

| Level | Who | Covers | Sees it with | Tells |
|---|---|---|---|---|
| 1 | border patrols, free | every border hex | 10% of the way left | the hex, when, and whose troops |

- **The share** is the config's `warn.left`, one number a level, level 1 first. 0, or no number, and that level sees nothing.
- **By the way, not by the clock**: the share is of the hexes to go, as `marchShare` counts them. `marchWhen` is the other way
  round: when a march has gone a share of its way.
- **A border hex** is one the attack steps onto from land the attacker holds itself; or a hex held in the field, which is the
  front (`warnCover`). The server has no map of whose land is whose, so the attack's own route tells it.
- An attack may set out only onto such a hex (`marchRules`). **So the border patrols see every attack by land**, unless on
  its way the attacker loses the last hex before the target: then the target is no border hex any more.
- Only an attack, and only in a war between the two. A move is nobody's business.
- Once a nation has seen a march it stays seen by it.

**A later level** adds its line to `WARN_LEVELS` with what it tells, its share to `warn.left`, and what it covers to
`warnCover`. `warnOf` makes a warning from that line alone: whatever else the server knows of a march is never copied.

## What it does to the surprise

An attack that was seen has no surprise ([ca-undeclared.md](ca-undeclared.md) › The surprise). With the border patrols on, that
is every attack by land but the one above. The odds a player is shown say so ([ca-odds.md](ca-odds.md)).

## Where it is kept

| Document | What | Who reads it |
|---|---|---|
| `caForces/{uid}/wrn/{march}` | the warning: `{reg, v, t, l, sn, c, end, f}`: its level, when it was seen, the hex, the arrival and the attacker | the nation warned |
| `caDue/{id}`, kind `warn` | the next look: `u` whose march, `x` the march | nobody (admins) |
| `caDue/{id}`, kind `arrive`, `d.wn` | what the server knows of the march: `i` the next look, `p` the share of the way it is for, `sn` when it was seen, `u` by whom, `l` at which level | nobody (admins) |
| `caBattles/{id}`, `sn` | when the nation it was fought with had seen it | nobody (admins) |

**A march nobody has seen leaves nothing in the defender's documents.** There is no empty warning and no sign that something
was looked at; and the resolver's answer to a page that asks (`caResolve`) does not count the looks. Nor does the attacker's own march say that it was seen, or how well its target is watched.

## Its life

- **It sets out** (`marchStart`): the first look is due when the lowest level may see it. It falls due before the arrival also
  when both come at the same moment.
- **The look** (`WARN_DUE`): whom the attack would be fought with now, as at its arrival (`aimOf`: who holds the hex in the field,
  else whose land it is), a war between the two (`warAt`), and the best level covering the hex. Seen, the warning is written.
- **The ground changes on the way** ([ca-marches.md](ca-marches.md) › When the ground changes): the look moves with the march's
  times, and a warning given says the new time. When the target, or the hex it steps from, changed hands, it is looked at
  again at once: a warning to the wrong nation goes, and the right one gets its own.
- A hex taken in a war whose land stays where it was (a raid) changes no warning: whoever took it stands there, so an attack on
  it is no surprise to them.
- **It ends** with the arrival, whatever comes of it, and when the march is called back, by its own nation or by a ceasefire
  or a peace ([ca-ceasefires.md](ca-ceasefires.md), #845). A battle put off keeps it.
- A nation the game plays gets none.

**How soon it is told.** The server looks at what is due every five minutes (the Reach: 75 seconds), and when a page asks. The page
of a nation at war with another player's asks once a minute while it is on the screen (`caResolve`), knowing nothing of what is
due. A tenth of a short march is only a minute or two: with no page open, its warning can come after the battle. The surprise
goes by when the patrols saw it, not by when the player read it.

## On the page

The page follows the nation's own warnings (listener `ca.warnings`).

- **The card**, first of the alerts above the tabs of the World map's panel: every warning, the soonest first, with the hex, the
  time, whose troops, and Show. On a phone the folded sheet says that troops are coming. It says what the patrols cannot tell: what is coming, and how much of it.
- **On the map**: a red ring round the hex, its line on the hover, and the map key's. The map's War switch hides the ring, never
  the card.
- Not here: the bell, the push message, the letter, and the arrow on the map
  ([#859](https://github.com/simmeh024/edictumgame/issues/859)).

## The Home Guard layer

A tick box in the map key, **Home Guard alone**, off until it is ticked. It hatches the nation's own hexes that no division of
its can defend, by the rule the battle goes by (`defendersOf`, [ca-marches.md](ca-marches.md) › The battle at arrival): no
division with units is at home with the hex in its base's supply range, and none holds it in the field or has moved there. The
panel says it in words: of the hex chosen where that is the nation's own, else of the whole nation.

- It shows reach, not strength: where a division can come, the battle still takes the Home Guard if that is stronger.
- It leaves out the short rest after a battle (one a tick), which is over before a player could act on it.
- It reads nothing: the page has the nation's divisions, bases and marches already, and nobody else sees any of it.

## Reads and writes

| | Reads | Writes |
|---|---|---|
| An attack sets out | none more | 1 due event |
| A look | the march, its arrival's event, who holds the hex (and that nation's marches there), the two nations, their war (as at an arrival) | the arrival's event; seen, the warning; the look deleted |
| A change of ground, for each attack it touches | none more | the look moved (2), the arrival's event, the warning if there is one |
| The arrival, or a recall | a recall: 1 | the warning deleted |
| A page | the warnings as they come | none |

## Tests

- `test/ca-warnings.test.mjs` (in `test:fx`): the ladder; a march nobody has seen leaves nothing in the defender's documents, and
  nothing on the attacker's; a warning holds what its level tells; the surprise; a changed time, another target, a battle put
  off, a recall, peace, a march that is gone; the card, the ring and the words; the layer against the battle's own rule, over
  120 nations made at random; the gate.
- `test/ca-warnings-e2e.mjs` (`npm run test:ca-warnings`), in a real game page in the Reach: nothing half way there, in no document
  the player can read; the warning, the card and the ring; closed to a second tester; the battle; the attack no patrol sees;
  the layer; dark, and at phone width.
- `test/ca-send-e2e.mjs`: an attack a player sends gets its look.
- `test/ca-forces-rules.test.mjs` (`npm run test:rules`): no other player reads a warning.
