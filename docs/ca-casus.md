# A casus belli with demands

Operation Citadel Ares, part 1e (#840, #841 and #842; ideas 326, 327, 330, 331, 353, 444, 445, 455 and 693 in the private
design document). Before a war with a player's nation, a nation sends a **casus belli**: a reason, and one to three
demands. The other side has 2.5 hours to answer, from when it next opens the game: it can give in, or make a
counter-offer, and then there is no war. Otherwise the war may begin. Dark until Citadel Ares 1 goes live: it works in the
Forbidden Reach alone, and only while the lever **Casus belli** (`cb`) is open.

Code:

- `functions/ca-casus-core.js`, the rules: what may be demanded, the times, the phases, the words. The game runs the same
  module as the lazy page `cacasuscore` (`game/lazy/cacasuscore.js`, written by `node tools/ca-casus-lazy.mjs`).
- `functions/ca-casus.js`, the ops `caCasus` and `caCasusSee`, and the save that starts a war (`casusWars`,
  `casusWarNote`).
- `functions/ca-casus-due.js`, what ends one: the due event `casus`'s handler (`CASUS_DUE`), and the battle that counts
  (`casusFought`); the time to answer that starts (`casusOpen`).
- `functions/ca-casus-settle.js`, the op `caCasusAns` (#842): giving in, a counter-offer, taking one, and what a
  settlement's land deal tells the casus belli. What keeps or breaks one is in `functions/ca-casus-due.js` (`casusKept`,
  `casusBroken`).
- `game/parts/js/2026-12-23-ca-casus.js` follows them and gates every declaration; `game/lazy/cacasus.js` draws the
  forms, the pop-ups and the boxes. `2026-12-23-ca-casus-honour.js` has the two achievements.
- With it opens the two nations' war channel ([ca-channel.md](ca-channel.md), #847), where its demands and a counter-offer are
  cards.

## Its course

| Phase | From | Until | What |
|---|---|---|---|
| wait | sent (`at`) | `w`, 2.5 hours after the other side opens the game (below) | the other side has its time to answer. No war may begin |
| ready | `w` | `x`, 3 days later | either of the two may begin the war |
| over | the war, or `x` | `a`, 14 days after it was sent | its sender can send the same nation no other. The nation it was sent to can |
| settled | an answer, before the war | `a` | neither side can send the other one |

All spans are the region's own time, four times shorter in the Forbidden Reach. The numbers are the portal's:

| Number | Default | What |
|---|---|---|
| `casus.window` | 2.5 hours | the time to answer, from when the other side opens the game |
| `casus.wait` | 24 hours | when that time ends at the latest, from when it was sent |
| `casus.stand` | 3 days | how long the war may begin after that |
| `casus.again` | 14 days | before a nation can send the same nation another |
| `casus.blame` | 30 days | how long one that ended without a battle counts against its sender |

**The time to answer follows the nation it is sent to** (#841). `casWindow` picks one of three, by that nation's fade stage
(`functions/fade-rules.js`) as it is sent:

| The other side | Its time to answer | In the document |
|---|---|---|
| active: played in the last 14 days, or on Leave | `casus.window` from when it next opens the game: 2.5 hours after it was sent at the least, 24 hours (`casus.wait`) at the most | `aw: true` and `w` at its latest, until it opens the game; `ws` is the time it then has |
| Quiet: not played for 14 to 25 days | none: the war may begin at once | `nw: true`, `w` = `at` |
| Neglected or worse: 25 days and more | it is sent none (`ca_cas_fade`): nobody can begin a war with it in the game | |
| a computer nation, in the Forbidden Reach | `casus.window` from when it was sent | |

- **Opening the game** is told by the other side's own page: `civic({op: 'caCasusSee', id})`, once for each that waits. It
  counts while the page is in view and somebody is at it: just loaded, or something pressed in the last ten minutes. A game
  left open overnight does not start the time. Answering one starts it too, whatever the page said. The server then sets
  `w` (`casOpened`), and `x` moves with it, so the war may begin for three days all the same; `a` stays.
- **Never opened:** after 24 hours the war may begin. A page that is changed to say nothing gains that and no more.
- **On Leave** (`n.away`, today's holiday) a nation does not fade, so it counts as active.
- **The Forbidden Reach** has no fading, so the tester asks for it: the form for a computer nation has "As if nobody had
  played it for 14 days" (`nw: true`, which the server takes for a computer nation alone), and the scenario "Go to war with
  me while I was away" shows the other side.

**The defender's clock.** The sender's box says "It is about 03:10 in Brask", so they know why nothing happens. `caCasusSee`
tells it to the sender alone (`z`, minutes from UTC), while theirs stands: from `n.crz`, which the defender's game keeps in
its private half for the hour a crisis may come. It is written nowhere else, and not told for a player who hides when they
are online (`dmx.on`), nor for a computer nation.

**Who may send the next one** (`casHeld`). While one stands, waiting or ready, neither of the two can send another. Once it
has run out, or its war is over, the side it was sent to can send its own at once. The sender cannot until `a`. One that was
settled holds both until `a`: they agreed on it, and without that a new war could end the tribute the next day. If the 14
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

## Giving in, and a counter-offer

`civic({op: 'caCasusAns', id, a, m?, cv?})`, with `a` one of four:

| `a` | Who | Until | What |
|---|---|---|---|
| `give` | the side it was sent to | the war, or `x` | it does everything demanded |
| `offer` | the side it was sent to | `w` | its one counter-offer `m`: less than what is demanded, or an apology instead (`casLess`) |
| `take` | the sender | the war, or `x` | it takes the counter-offer |
| `no` | either | the war, or `x` | the side it was sent to refuses the demands (`no`), or the sender the counter-offer (`o.no`) (#848, [ca-cards.md](ca-cards.md)) |

A counter-offer is any of the demands, with fewer of the hexes, a shorter tribute or a smaller share, and an apology can
always be added or offered instead. It cannot be something that was not demanded, nor all that was. The sender may begin
the war all the same once the time to answer has passed.

**Refusing** ends nothing. Refused demands stay on the table: the time to answer is what it was, and the side they were sent to can
still give in. A refused counter-offer is gone, what was set aside for it goes back, and there is no second one.

Giving in and taking settle it (`st: 'gave'`), in one transaction:

- **Hexes, a city and reparations** go through one land deal in the giver's name, `land/{giver}_{x}`, marked with the casus
  belli's id (`cas`). The server keeps no land, so the giver's game hands its hexes over by itself, as in any deal
  ([land.md](land.md)), within three real days. The reparations are the share of the stock saved at that moment, at most
  5,000 of each material, set aside in the save before the answer (`n.lne`) and checked against it. What the counter-offer
  to the same casus belli set aside counts as stock too (`casAside`), so an offer made first does not make giving in
  cheaper; it comes back once the nation has given in. Stamp duty takes its
  tenth. Such a deal is no trade: it cannot be answered or withdrawn on the Land tab, and counts for no price, tally or
  achievement.
- **A city** goes with its hex. The entry in the giver's record (`n.bx`) says so (`ci: 1`), and the map then treats the hex
  as land taken in war: the city keeps working, and its new holder decides what becomes of it.
- **Tribute:** 15% of the giver's spare materials a day until `g.te`, as after a surrender (`casTribs`, in `wrTribute`).
  Both games read it from this document. A new war between the two ends it.
- **An alliance** is left at once, and not joined again before `a` (the alliance's `bar`).
- **An apology:** the region's news and the Dispatch carry it, in fixed words.

**Kept, or broken.** A settlement is kept once its land has been handed over, or at once where there is none. It is then
sealed in both ledgers (the record `casus`, `v` 2 for the sender, 3 for the giver), and nobody's reputation suffers. When a
hex can no longer be handed over, or was not in three days, it is broken: the deal is void, the casus belli stands again
with `casus.stand` days for its war, and it can be answered no second time (`brk`).

**Won Without a Shot.** The sender of a kept one has the honour: `hon` in the document, one more in its public summary
(`caPublic/{uid}.wn`, shown in its factbook), and the achievements at 1 and at 5. Not when the two were in one alliance of
any kind as it was settled, and not when either has had it from the other in the last 60 days of the region's time.

| Code | When |
|---|---|
| `ca_cas_late` | a counter-offer after the time to answer |
| `ca_cas_offered`, `ca_cas_none` | a second counter-offer; none to take or refuse |
| `ca_cas_less` | a counter-offer that is not less than what is demanded |
| `ca_cas_lost`, `ca_cas_moved` | the city is no longer the giver's: said to the giver, and to the sender that takes a counter-offer |
| `ca_cas_twice` | a hex is in another open land deal of the giver's |
| `ca_cas_unpaid` | the reparations are not set aside in the saved nation |
| `ca_cas_broke` | the giver's word was broken on this one before |
| `ca_cas_settled` | one of the two sends the other one before `a` |

## Who may be sent one

The server refuses it, with a code and a sentence (`CAS_WHY`):

| Code | When |
|---|---|
| `ca_war_small`, `ca_war_new` | the other nation may not be attacked: too small, or a new nation, or the sender is one ([ca-power.md](ca-power.md)) |
| `ca_cas_again` | the sender sent this nation one in the last 14 days, or one between the two still stands, whoever sent it |
| `ca_cas_many` | three of the sender's own stand already |
| `ca_cas_war`, `ca_cas_truce` | the two are at war, or a truce holds, 30 days after any peace ([ca-wars.md](ca-wars.md) › The truce) |
| `ca_cas_ally`, `ca_cas_pact` | they share a defence pact, or a non-aggression pact, joint training or a recruit's pact binds them |
| `ca_cas_shield` | the other nation has just come back from its fall |
| `ca_cas_fade` | nobody has played the other nation for 25 days or more |
| `ca_cas_peaceful` | the sender has a pacifist constitution |
| `ca_cas_hex`, `ca_cas_city`, `ca_cas_leave` | a demand is not the other side's to give |
| `ca_cas_away` | either of them is on leave ([ca-leave.md](ca-leave.md), #852) |
| `ca_cas_gone`, `ca_cas_nation` | one of the two is not in the region |
| `ca_cas_unset`, `ca_cas_bad` | a number is not set; the request is not a casus belli |

A nation too small to attack may send one to the bigger one, and gives its protection up once the war begins.

**Computer nations** are declared on as before, without one. In the Forbidden Reach alone they can be sent one too, to
test it, and the scenario "Send me a casus belli" has one send it to the tester
([forbidden-reach.md](forbidden-reach.md) › 13). It never begins the war itself, and takes any counter-offer at once. The
scenario "Answer my casus belli" has it answer one of the tester's with an apology, and "Go to war with me while I was away"
has it send one with no time to answer, with its war begun.

## The war

The save that starts a war with a player's nation (`functions/civic.js` settleSave, `casusWars`) needs a casus belli of
the two in its phase *ready*, whoever sent it. The server's clock decides, with 5 seconds to spare before and a minute
after. Without one the save is refused: in the protection's words where the nation may not be attacked at all, with
`ca_war_casus` otherwise. A save that says so begins a war without one, at a price ([ca-undeclared.md](ca-undeclared.md)). The game takes the war back out of the record and sends the rest again (`cpwRefused`).

- Who may attack whom was judged when it was sent, and is not judged again. The war is noted as one that started legally
  (`caForces/{uid}/dec/{foe}`), so its marches set out.
- With the war the casus belli is spent (`st: 'war'`). What it demanded is now the war's goal: its score and its end are
  [ca-wars.md](ca-wars.md). The nation it was sent to can still accept the demands while the war is on, which ends it.
- With the lever closed a war is declared as #839 left it: judged at the declaration, with no casus belli. Those that
  stand end as `void`.

## What ends one

One due event ([ca-resolver.md](ca-resolver.md)), of kind `casus`, at `x`, and a second at `a` where a war began:

- **No war by `x`:** `idle`. It ended without a battle.
- **A war, and a battle between the two by `a`:** `done`. A battle is one a march fought (`bt`, noted as it is fought), or
  one of today's attacks in either nation's log.
- **A war, and no battle by `a`:** `idle` too.
- **Its demands accepted in the war it led to** (#844): settled too, and both are then held until that war's truce ends.
- **Settled:** a look a minute after the three days for its land (only while that is not handed over), one at `a`, and one
  when the tribute ends. A deal that was done and never told here is found then.
- **A nation gone, founded again or moved to another region, or the lever closed:** `void`, and nobody pays.

An `idle` one costs its sender's reputation: `caPublic/{uid}.bl` says until when. The label is **Sabre-Rattler**
([reputation.md](reputation.md)), below a Warmonger, and a computer nation asks 10 more affinity before it signs a treaty.
It is sealed in the sender's ledger as the record `casus` with `v` 0 (`v` 1 when it was sent).

## The document

`caCasus/{id}`, read by everyone of the region's database and written by the server alone: `{v, t, reg, p, u, un, d, dn,
r, m, at, w, x, a, st, live, open, cv, due, aw?, ws?, nw?, bt?, wt?, wb?, npc?, o?, g?, hon?, brk?, nd?, al?, aln?}`. `al` and `aln` are the ally and its name of a war joined beside it ([ca-pacts.md](ca-pacts.md), #850). `nd` is true for a war begun without one (#843): no reason, no demands, and `w`
is when its attacker's first attack may set out.  `o` is the counter-offer `{m, at, l?,
pay?}` and `g` what was agreed `{m, at, o?, l?, pay?, te?, h?, ok?}`: `l` the land deal, `te` the end of the tribute, `h`
that it can earn the honour, `ok` when it was kept. `p` is the pair, `u` the sender and `d` the other side,
with their names as they were. `live` is true while its time runs, and until `a` once it is settled: the whole region follows those. `open` is true until
its sender is free again and its tribute is paid: a nation follows its own. All queries are equalities, so there is no composite index. A nation
that is deleted takes its own with it.

`civic({op: 'caCasus', id, d, r, m})` sends one. The page makes the `id` (`cb` and ten letters or digits), so a request
sent twice makes one; a repeat is answered with `dup: true`. Six in a row, then one every 20 seconds.
`civic({op: 'caCasusSee', id})` is either side's look at one (above): `{ok, casus, z?}`. Twelve in a row, then one every 5
seconds.

## On the page

- **The war box** (a nation's page, the map, the War Room) has "Send a casus belli…" where "Declare war…" was. While it
  waits, the box shows the demands and counts down; then "Begin the war…". Any other button that declares a war on a
  player opens the form.
- **The form:** the reason, the demands, and what follows. The hexes are picked on a small map of the border, one stretch
  at a time. It says how the time to answer runs, with the latest it can end. For a nation nobody has played for 14 days it
  says "the war starts at once", with who will defend it, and its button is "Send it and begin the war": the same press
  sends it and declares the war. If only the server knew, nothing begins by itself: the war box then offers the war.
- **Giving in** is a page of its own that says line by line what will happen, with the reparations worked out, before the
  press that does it. The counter-offer's form shows the same for what is offered; hexes are picked on a map of those
  demanded.
- **The other side** gets a pop-up once on each device while its time runs, a notice, a push message, and a letter if its
  player takes war letters (`warWord`, `functions/letters.js`). When its war had begun before it could answer, or begins
  later, a second pop-up says so: a nation that was away sees it when it comes back.
- **What you can do now:** both pop-ups list what the nation can do at once, each with a button: a counter-offer, giving in,
  its divisions (move battalions, raise readiness, order home), refits when a division at home has a battalion behind the
  current mark (#821, `docs/ca-refits.md`), and in a war an offer of peace or accepting the
  demands; and its defence plan: which bases hold and which fall back (#860, [ca-plan.md](ca-plan.md)). A part that brings another adds
  it to `CAS_READY`.
- **The sender** gets a pop-up for a counter-offer, where it takes it, and one when its demands are met; its other side one
  when its counter-offer is taken. Each comes with a notice, a push message and a letter (`casans`).
- **Everyone:** a countdown at both capitals on the map ("Up to 24 hours" until the other side has opened the game), the demanded hexes outlined, a line in the region's news, and
  "Ardent gives Brask until 14:32" in the Dispatch; "Brask gives in to Ardent" when there is no war.

## Before it goes live

To do before Citadel Ares 1 is switched on in the real regions (the run book of #873):

- **The privacy page** (`src/privacy.html` and `src/privacidad.html`) has to say that a player who sends a casus belli sees
  what time it is where the other player lives, unless that player hides when they are online.

## Tests

- `test/ca-casus.test.mjs` (in `test:fx`): each limit; the times on the region's clock, the shortest and the longest time to
  answer, none from Quiet on, a nation on Leave; the document and its seal; the war
  before, in and after its time; each ending; the reputation; the letter; the page; the gate.
- `test/ca-casus-settle.test.mjs` (in `test:fx`): what a counter-offer may be; each demand carried out and sealed; a
  settlement kept, broken, and holding both; the honour's limits; the page of both sides.
- `test/ca-casus-store.test.mjs` (in `test:admin`), on the emulators: sent and saved through the civic callable, refused
  too early, the time to answer that starts when the other side looks, spent by the war, given in to and countered through
  the land deal, the rules, the reputation, the scenarios, a real region.
- `test/ca-casus-e2e.mjs` (`npm run test:ca-casus`), in a browser in the Reach: one sent to a computer nation with hexes
  picked on the map, the pop-up of one received, a player's nation from the form to the war, a counter-offer taken each way, a
  city and hexes handed over to a player's nation, a war that starts at once and one that began while its nation was away,
  the pop-up's ready actions, the defender's clock, at phone width.
