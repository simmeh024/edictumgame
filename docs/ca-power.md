# Military Power, protection and new nations

Operation Citadel Ares, part 1e (#839; ideas 20, 274, 452 and 491 in the private design document). Code:
`functions/ca-power.js` (the index, the title and who may be attacked), `game/parts/js/2026-12-22-ca-power.js` and
`game/lazy/capower.js` (the page). Dark until Citadel Ares 1 goes live: it works in the Forbidden Reach alone.

## The index

The server sums a nation's armed forces into its **Military Power Index**, to one decimal:

| Part | What counts | At |
|---|---|---|
| Divisions | every division, wherever it stands: at its base, on a march, on a hex in the field, at another nation's base | their strength ([ca-strength.md](ca-strength.md)): tier, sections, experience, the base's morale |
| Reserve | every unit in no division | the experience and base morale it is kept with; units no base holds yet are Green |
| Home Guard | today's army number, as it defends in a battle ([ca-marches.md](ca-marches.md)) | its own strength |

- The units come from the army ledger, each once. A number typed into a record changes nothing.
- It is worked out when it is needed and stored nowhere. While a number of the strength formula is not set there is no
  index.
- **Only the nation itself is told it** (civic op `caPower`). It is in no public document, no refusal names it, and the
  log does not hold it.

## The title

Militia, Standing Army, Regional Power, Great Power, Superpower, Hyperpower: the title is public. It is
`caPublic/{uid}.title` ([ca-forces.md](ca-forces.md)), picked by the thresholds `power.titles` (100, 250, 1,000, 4,000
and 15,000 unless the portal says otherwise). It is written again:

- after a resolver run that changed the nation's ledger or fought a battle (`powerTitles`, called by `resolveRegion`);
- on Muster Day ([ca-muster.md](ca-muster.md)), and when that army is stood down ([ca-stand.md](ca-stand.md));
- when the nation's own page asks for its index.

A nation without a public summary has no base yet, and shows as a Militia.

## Too small to attack

A nation may not declare war on a player's nation, nor march on it, when:

| Code | Why | Number |
|---|---|---|
| `people` | it has 3 times the other one's people, or more | `protect.people` |
| `power` | its index is 3 times the other one's, or more | `protect.power` |
| `open`, `openMe` | either has fewer people than a first Military Base needs | `bases.popFor`, 10 million |
| `new`, `newMe` | either is a new nation (below) | `protect.base`, `protect.size` |

- One ratio is enough. The small one may always attack the big one.
- A nation that has quit (Quiet: 14 days without a save, [fading.md](fading.md)) may be attacked whatever the gap. The
  10 million rule still holds for it.
- While there is no index only the people are compared.
- Whoever attacks a nation already is added to the next attacker (`peopleAll`, `powerAll`): [ca-caps.md](ca-caps.md) (#849).
- Computer nations are not part of it. They have a title like any nation, once they have an army
  ([ca-npc-armies.md](ca-npc-armies.md), #810).

**When it is checked**, each time by the server:

1. **When a casus belli is sent** (#840, [ca-casus.md](ca-casus.md)): a nation that may not be attacked is sent none, and
   a war that begins on one is not judged again. A war begun without one is judged as it is declared
   ([ca-undeclared.md](ca-undeclared.md)); its note has `ho` too, until when its attacker's marches wait.
2. **At the declaration**, where the lever Casus belli is closed or there is none. The save that starts a war with a player's nation (`functions/civic.js` settleSave,
   `warDeclared`) is refused: `ca_war_small` for a ratio, `ca_war_new` for the other two, with `{d, by, until?}`. One
   that is let through is noted for the attacker with the declaration's own time, `caForces/{uid}/dec/{foe}` `{w}`.
3. **At every march's departure** (`functions/ca-march.js` marchDepart, `marchBarred`), for every nation it marches on:
   `ca_mar_small` or `ca_mar_new`.

**A war that started legally carries on**, whatever the two nations become: the note says the declaration was let
through, so no march of that war is judged again. The same goes for a war the other side declared. Attacking first gives
up the protection, in that war and towards that nation alone. One that joins a war beside a bigger ally gives it up towards the other side
of that war ([ca-pacts.md](ca-pacts.md) › The smaller nation, #850). A war with no note, one from before the part went live, is
judged as each march sets out. An enemy division standing on the nation's own land may always be attacked.

The attacks, landings and sieges of today's wars are not changed.

## New nations

- Below 10 million people a nation takes no part in wars with players, and its Military power card is locked: "Opens at
  10M".
- The save that takes a nation past 10 million (`grownRead`, `grownNote`) notes in its public summary when its
  protection ends: `sf`, 14 days later (`protect.size`).
- The first Military Base it founds (`functions/ca-bases.js`, `foundedSf`) brings that forward to 3 days later
  (`protect.base`), never back. Muster Day's gift is not a founding.
- The spans are the region's own time: four times shorter in the Forbidden Reach.
- A nation already past 10 million when the part goes live has no such protection.

## On the page

- **Nation page › Overview › Military power:** the title, the index and how far the next title is, until when a new
  nation is protected, or the 10M lock. Drawn by the lazy page `capower`. It links to the Armed Forces page ([ca-army.md](ca-army.md)).
- **Every player's nation page:** the title, a line of the factbook under Army.
- **The war box** (the nation's page, the map, the War Room): the page asks `caPower {d}` once in five minutes and
  shows the server's own sentence, "Brask is too small to attack…", instead of the button; and "Brask cannot attack
  you…" where it could not. Declaring war on such a nation warns that it gives that up.
- **Declaring** waits for the server's word. Should the save still be refused, the war is taken back out of the record
  (`cpwRefused`), and the rest of the save goes again.

`civic({op: 'caPower', d?})` → `{ok, power, title, sf, vs?: {out, in, spy}}`: `spy` why it may send no hostile spy mission there (the power gap alone, `gapWhy`, [ca-spies.md](ca-spies.md)), `out` why this nation may not start a war with
`d`, `in` why `d` may not start one with it, each `{why: '' | code, say?, until?}`. Thirty at once, then one every three
seconds. Refusals: `ca_pow_bad`, `ca_pow_gone`, `ca_pow_nation`, and `ca_off` where the part is off.

## Tests

- `test/ca-power.test.mjs` (in `test:fx`): the index, both ratios, new nations, the declaration, the departure, a war
  that started legally carrying on, the title after a battle, the page on stand-ins, and that it is dark.
- `test/ca-power-store.test.mjs` (in `test:admin`), on the emulators: a declaration saved and refused through the civic
  callable, the note, reaching 10 million, the op, and a real region unchanged.
- `test/ca-power-e2e.mjs` (`npm run test:ca-power`), in a browser in the Reach: the 10M lock, the title on both nation
  pages, a nation too small to attack, and a war that may be declared.
