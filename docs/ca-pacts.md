# Pacts at war

Operation Citadel Ares, part 1e (#850). What a defence pact does while there is war. Three things change where the server keeps the
wars, which is where Citadel Ares 1 is on and its lever **Casus belli** (`cb`) is open: for now the Forbidden Reach alone. Everywhere
else alliances, calls to arms and battles are as they were ([alliances.md](alliances.md)).

1. A nation at war joins or leaves a defence pact **at peace**.
2. **Nobody is at war because an ally is**, and no ally adds half its strength to a battle. A member that is attacked calls the others to
   arms, and each of them joins the war itself, or does not.
3. A nation too small to attack keeps that protection whatever its allies do, **until it joins a war** beside an ally bigger than itself.

"At war" here is a war the server keeps (`caWars`, [ca-wars.md](ca-wars.md)), which is one between two players' nations.

| What | Where |
|---|---|
| the rules, with no import, clock or Firebase | `functions/ca-pact-core.js`; the game's copy is `game/lazy/capactcore.js` (`node tools/ca-pact-lazy.mjs`) |
| where they hold, who is at war, who is put on the list | `functions/ca-pact.js` (`pactHere`, `pactWars`, `pactAtWar`, `waitSet`) |
| joining and leaving, as asked and as settled | `functions/alliances.js` (`alRequest`, `alAnswer`, `alInvite`, `alLeave`, `alRemove`; `waitRead`, `waitWrite`) |
| the due event that settles it | `functions/ca-pact-due.js` (`PACT_DUE`) |
| a call to arms answered | `functions/ca-pact-war.js` (`allyBegin`, `allyNote`, `allyTell`) |
| the exception to the protection | `functions/ca-power.js` (`besideAlly`) |
| on the page | `game/parts/js/2027-01-12-ca-pacts.js`, and the question before joining in `game/lazy/capact.js` |

## Joining and leaving at peace

- A nation at war that is let into a defence pact (by asking an open one, by taking an invitation, or as an officer approves it) is put
  on the alliance's list and joins when its last war is over. Meanwhile it takes no place and no seat.
- A member at war that leaves, or that an officer removes, stays a member until then. The leader too.
- In `alliances/{id}`: `wt` `{uid: {k, t, by?, g?}}`, with `k` `in` or `out`, `t` since when, `by` who let it in or removed it, and `g`
  which nation of that account it was. `wtl` is the same nations as a list, which the server finds them by. The op answers
  `{ok: true, waits: true}`.
- **Called off.** The nation itself takes back its joining with `alCancel`, and its leaving with `alCancel {stay: true}`. An officer
  withdraws a joining with `alUninvite`. A nation that was removed has no say in it.
- **Settled.** A war that a waiting nation has is told so (`caWars.wl`). As it ends, by any peace or as void, it sets the due event
  `pact` for that nation. With another war still on it goes on waiting, and that war is told. Leaving goes before joining. One run settles
  one nation, as two of one pact would change the same document.
- **How soon.** The region's tick settles the event within minutes. A page whose nation waits and is at peace asks for it at once (op
  `caResolve`), twice a minute at most.
- **Judged again at peace**, as anyone who joins is: the same nation of the account, in the region, not barred, with a seat for a defence
  pact and a slot free. If the alliance has no place left it gets an invitation instead. Otherwise the wait is dropped.
- The daily count (`alTally`) sets the event for everyone who waits, should the end of a war have been missed, and clears the list where
  the part is off.

At once, war or not: founding a pact, the last member leaving, a nation that has moved to another region, one that is gone, and leaving an
alliance because a casus belli was settled so ([ca-casus.md](ca-casus.md)). A trade bloc, a cultural union and a research accord are
joined and left at any time.

What touches every member waits for all of them:

| What | While a member is at war |
|---|---|
| ending the pact (`alLeave {disband: true}`) | refused, `al_war_end` |
| its only player turning it into another type, or another type into a pact | refused, `al_war_type` |
| a vote that passed to do so | the type changes at peace |
| a merger of two pacts that both voted for | they become one at peace |

## A call to arms

A member that is attacked calls the others, as it always did. Answering used to send the army off at once; now it opens a question with what
joining means, and "Join the war" declares a war of its own, with a mark in the nation's record: `n.wars[d].al`, the ally. The save that
carries it begins the war (`casusWars`, `functions/ca-casus.js`). The server asks:

- what it asks of any war: no truce, no treaty, no pacifist constitution, no leave, no protected nation, no declaration of its own on that
  nation in the last `casus.again` days ([ca-undeclared.md](ca-undeclared.md));
- that there is something to join (`callWhy`):

| Code | |
|---|---|
| `ca_al_pact` | the two are not in one defence pact |
| `ca_al_none` | the ally has no war with that nation now |
| `ca_al_began` | the ally began that war itself |
| `ca_al_side` | the enemy is only helping an ally of its own in it |
| `ca_al_old` | the war began before the nation joined the pact |

The page lists no call against a nation that the player has a truce with: its own war beside that ally is over.

It needs no casus belli, has no wait before the first attack, and costs no reputation, whether or not it comes to a battle. It is written as
`caCasus/{id}` with `al` and `aln` (the ally and its name), reason `ally` and no demands; as `caWars` with the same two; and in the
nation's ledger as `casus` with `v` 5. A casus belli of its own that is ready goes first, and then the mark is taken off. The mark is the
server's word, as `nd` is: a page cannot put it on a war that began otherwise, nor take it off.

It is a war like any other from then on: its own score, its own end, its own peace. When the ally's war is over it goes on. The ally's
channel notes who joined ([ca-channel.md](ca-channel.md)), and both the enemy and the ally get a push message and a letter.

With a computer nation everything is as it was: a war with one is declared on the map, and a computer nation still stands by an ally that was
attacked. What its army does in a pact is #854.

**In battle.** The referee (`functions/index.js` battle) refuses an attack for an ally (`w`) by a nation that has no war of its own with that
enemy, and adds no allied army. An ally helps with divisions that stand there. Stationing them at an ally's base is #885, and marching to
relieve one is #930. Land of an ally beside a hex still counts as friendly ground.

## The smaller nation

`judged` in `functions/ca-power.js` refuses a war on a nation with a third of the attacker's people or power ([ca-power.md](ca-power.md)).
That does not hold when all of these are true, at the moment of the declaration:

- the smaller nation has joined a war: it began one itself with an enemy of its ally, and both those wars are still on (`caWars.ji`);
- that ally is still in its defence pact, and has more people or more power than it has;
- the attacker is on the other side: at war with that ally itself, or in one defence pact with the enemy.

It is asked only where the answer would be no. A nation that was attacked itself has joined nothing, and a member that stays out keeps its
protection, however big its allies are. The protection of a new nation is not touched. `caPower {d}` names the ally in `bes`.

## Tests

`test/ca-pact.test.mjs` (`npm run test:fx`) has each rule and the gate, `test/ca-pact-store.test.mjs` (`npm run test:admin`) the alliance's own
calls on the emulators, and `test/ca-pact-e2e.mjs` the page (`npm run test:ca-pact`).
