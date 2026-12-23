# A casus belli with demands

Operation Citadel Ares, part 1e (#840; ideas 326, 331 and 445 in the private design document). Before a war with a
player's nation, a nation sends a **casus belli**: a reason, and one to three demands. The other side has 2.5 hours to
answer. Then the war may begin. Dark until Citadel Ares 1 goes live: it works in the Forbidden Reach alone, and only
while the lever **Casus belli** (`cb`) is open.

Code:

- `functions/ca-casus-core.js`, the rules: what may be demanded, the times, the phases, the words. The game runs the same
  module as the lazy page `cacasuscore` (`game/lazy/cacasuscore.js`, written by `node tools/ca-casus-lazy.mjs`).
- `functions/ca-casus.js`, the op `caCasus`, and the save that starts a war (`casusWars`, `casusWarNote`).
- `functions/ca-casus-due.js`, what ends one: the due event `casus`'s handler (`CASUS_DUE`), and the battle that counts
  (`casusFought`).
- `game/parts/js/2026-12-23-ca-casus.js` follows them and gates every declaration; `game/lazy/cacasus.js` draws the form,
  the pop-up and the boxes.

## Its course

| Phase | From | Until | What |
|---|---|---|---|
| wait | sent (`at`) | `w`, 2.5 hours later | the other side has its time to answer. No war may begin |
| ready | `w` | `x`, 3 days later | either of the two may begin the war |
| over | the war, or `x` | `a`, 14 days after it was sent | its sender can send the same nation no other. The nation it was sent to can |

All spans are the region's own time, four times shorter in the Forbidden Reach. The numbers are the portal's:

| Number | Default | What |
|---|---|---|
| `casus.window` | 2.5 hours | the time to answer |
| `casus.stand` | 3 days | how long the war may begin after that |
| `casus.again` | 14 days | before a nation can send the same nation another |
| `casus.blame` | 30 days | how long one that ended without a battle counts against its sender |

**Who may send the next one** (`casHeld`). While one stands, waiting or ready, neither of the two can send another. Once it
has run out, or its war is over, the side it was sent to can send its own at once. The sender cannot until `a`. If the 14
days held both sides, a weak nation could send a casus belli to keep a stronger one from its war: after the 3 days in
which that war may begin, nobody could begin one for about 11 days.

So two of one pair can be open at once, one of each side. A war and its battle count for the one they belong to: the latest
that led to a war, or else the latest that stands (`casFor`). When an earlier one is closed, wars and battles since the
next one was sent are not its own.

A casus belli keeps the times it was sent with. A change in the portal counts from the next one.

## What it says

**The reason**, one of six: a border dispute, an insult, a broken treaty, defence of an ally, lost land, defiance of
sanctions. It is the sender's word. Nobody checks it.

**The demands**, one to three, each of another kind:

| Kind | What | Checked |
|---|---|---|
| `hex` | 1 to 10 hexes | that they are land of the region |
| `city` | a city | that it is theirs, and not their capital |
| `tribute` | 7, 14 or 30 days of tribute | |
| `leave` | leaving an alliance | that they are a member of it |
| `pay` | 10%, 25% or 50% of their stockpile, once | |
| `sorry` | a public apology | |

Giving in to them, and a counter-offer, come with #842. Until then a demand is what the war is about, in words.

## Who may be sent one

The server refuses it, with a code and a sentence (`CAS_WHY`):

| Code | When |
|---|---|
| `ca_war_small`, `ca_war_new` | the other nation may not be attacked: too small, or a new nation, or the sender is one ([ca-power.md](ca-power.md)) |
| `ca_cas_again` | the sender sent this nation one in the last 14 days, or one between the two still stands, whoever sent it |
| `ca_cas_many` | three of the sender's own stand already |
| `ca_cas_war`, `ca_cas_truce` | the two are at war, or a truce holds (72 hours after a peace, 14 days after a surrender) |
| `ca_cas_ally`, `ca_cas_pact` | they share a defence pact, or a non-aggression pact, joint training or a recruit's pact binds them |
| `ca_cas_shield` | the other nation has just come back from its fall |
| `ca_cas_peaceful` | the sender has a pacifist constitution |
| `ca_cas_hex`, `ca_cas_city`, `ca_cas_leave` | a demand is not the other side's to give |
| `ca_cas_gone`, `ca_cas_nation` | one of the two is not in the region |
| `ca_cas_unset`, `ca_cas_bad` | a number is not set; the request is not a casus belli |

A nation too small to attack may send one to the bigger one, and gives its protection up once the war begins.

**Computer nations** are declared on as before, without one. In the Forbidden Reach alone they can be sent one too, to
test it, and the scenario "Send me a casus belli" has one send it to the tester
([forbidden-reach.md](forbidden-reach.md) › 13). It never begins the war itself.

## The war

The save that starts a war with a player's nation (`functions/civic.js` settleSave, `casusWars`) needs a casus belli of
the two in its phase *ready*, whoever sent it. The server's clock decides, with 5 seconds to spare before and a minute
after. Without one the save is refused: in the protection's words where the nation may not be attacked at all, with
`ca_war_casus` otherwise. The game takes the war back out of the record and sends the rest again (`cpwRefused`).

- Who may attack whom was judged when it was sent, and is not judged again. The war is noted as one that started legally
  (`caForces/{uid}/dec/{foe}`), so its marches set out.
- With the war the casus belli is spent (`st: 'war'`).
- With the lever closed a war is declared as #839 left it: judged at the declaration, with no casus belli. Those that
  stand end as `void`.

## What ends one

One due event ([ca-resolver.md](ca-resolver.md)), of kind `casus`, at `x`, and a second at `a` where a war began:

- **No war by `x`:** `idle`. It ended without a battle.
- **A war, and a battle between the two by `a`:** `done`. A battle is one a march fought (`bt`, noted as it is fought), or
  one of today's attacks in either nation's log.
- **A war, and no battle by `a`:** `idle` too.
- **A nation gone, founded again or moved to another region, or the lever closed:** `void`, and nobody pays.

An `idle` one costs its sender's reputation: `caPublic/{uid}.bl` says until when. The label is **Sabre-Rattler**
([reputation.md](reputation.md)), below a Warmonger, and a computer nation asks 10 more affinity before it signs a treaty.
It is sealed in the sender's ledger as the record `casus` with `v` 0 (`v` 1 when it was sent).

## The document

`caCasus/{id}`, read by everyone of the region's database and written by the server alone: `{v, t, reg, p, u, un, d, dn,
r, m, at, w, x, a, st, live, open, cv, due, bt?, wt?, wb?, npc?}`. `p` is the pair, `u` the sender and `d` the other side,
with their names as they were. `live` is true while its time runs: the whole region follows those. `open` is true until
its sender is free again: a nation follows its own. All queries are equalities, so there is no composite index. A nation
that is deleted takes its own with it.

`civic({op: 'caCasus', id, d, r, m})` sends one. The page makes the `id` (`cb` and ten letters or digits), so a request
sent twice makes one; a repeat is answered with `dup: true`. Six in a row, then one every 20 seconds.

## On the page

- **The war box** (a nation's page, the map, the war office) has "Send a casus belli…" where "Declare war…" was. While it
  waits, the box shows the demands and counts down; then "Begin the war…". Any other button that declares a war on a
  player opens the form.
- **The form:** the reason, the demands, and what follows. The hexes are picked on a small map of the border, one stretch
  at a time.
- **The other side** gets a pop-up once on each device while its time runs, a notice, a push message, and a letter if its
  player takes war letters (`warWord`, `functions/letters.js`).
- **Everyone:** a countdown at both capitals on the map, the demanded hexes outlined, a line in the region's news, and
  "Ardent gives Brask until 14:32" in the Dispatch.

## Not in it

The time to answer that follows the defender's own hours, and more to do from the pop-up (#841); giving in and
counter-offers (#842); an attack without one (#843); how wars end (#844).

## Tests

- `test/ca-casus.test.mjs` (in `test:fx`): each limit; the times on the region's clock; the document and its seal; the war
  before, in and after its time; each ending; the reputation; the letter; the page; the gate.
- `test/ca-casus-store.test.mjs` (in `test:admin`), on the emulators: sent and saved through the civic callable, refused
  too early, spent by the war, the rules, the reputation, the scenario, a real region.
- `test/ca-casus-e2e.mjs` (`npm run test:ca-casus`), in a browser in the Reach: one sent to a computer nation with hexes
  picked on the map, the pop-up of one received, a player's nation from the form to the war, at phone width.
