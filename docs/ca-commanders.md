# Commanders with preset ranks, and the slot rule

Operation Citadel Ares, part 1b (#801; ideas 163, 164, 166 and 478 in the private design document). Code:

- `functions/ca-cmd-core.js`: the rules, with no imports: the ranks, the names, merit and promotion;
- `functions/ca-cmd.js`: the server's op `caCmdUp`;
- `functions/ca-div-core.js`: the slot rule (`RANK_SLOTS`, `divSlots`, `divFit`), with the other division rules;
- `game/lazy/cacmdcore.js`: the same rules as a lazy page, written from the core by `node tools/ca-cmd-lazy.mjs`. Never
  edit it by hand: a test fails while the copy is not current;
- `game/lazy/cadivs.js`: the division cards on the Cities page (docs/ca-divisions.md), which show the commander and
  promote;
- `game/parts/js/2026-12-20-ca-commanders.js`: registers the rules' lazy page.

Every division has a commanding officer. The commander's rank caps how many battalions the division may have, so a
nation that wants bigger divisions needs senior officers as well as division upgrades.

## Ranks

The ranks are the **Classic** preset's (idea 163), by NATO officer code. A division's commander holds one of five:

| Code | Rank | Battalions it allows (idea 478) | Merit to reach it (`cmd.need`) |
| --- | --- | --- | --- |
| OF-5 | Colonel | 4 | (every new commander starts here) |
| OF-6 | Brigadier | 5 | 5 days |
| OF-7 | Major General | 6 | 10 days |
| OF-8 | Lieutenant General | 7 | 20 days |
| OF-9 | General | 8 | 40 days |

The battalions a rank allows are fixed in code (`RANK_SLOTS` in `functions/ca-div-core.js`), not a config number: idea
478 fixes them, and Doctrina's promotion modifiers change how fast officers rise, never what a rank allows. A rank
keeps its code, so the Rank Designer and the other presets (#886, later) rename ranks and never change what they do.
OF-10, the supreme rank (idea 167), comes later too.

## The slot rule

A division fills **the lower of two numbers** of battalion slots (idea 478):

- its own, `div.slots` (4 now; division upgrades will raise it, up to 8);
- its commander's rank's (above).

So today every division has 4 slots, whatever its commander's rank: a Brigadier's fifth slot opens once division
upgrades exist. The rule holds:

- **when a division is formed**: a new division's commander is a Colonel, so at most 4 battalions;
- **when units move in as a new battalion** (`divMove` to `{d}`); joining a battalion the division has needs no slot;
- **on every read** (`divFit`): battalions beyond a division's slots, the last ones in slot order, **wait in its base's
  reserve**, with their experience and wounded, joining the reserve's battalion of the same model and experience or
  starting one. The page and the server both read the record this way, and the server writes it back at the next
  change. A battalion stays where it was only when the reserve is full and has none to join, or when the division's
  base is no longer the nation's.

A division can hold more than its slots only when its slots drop: a lower `div.slots` set in the portal, a commander
replaced by a Colonel (when commanders can be lost, part 1d), or a record written before this rule. Mustered divisions
hold at most two battalions each (#807), so the rule never moves a mustered battalion.

When the rank is the lower limit, the refusal says so: "Its commander's rank allows no more battalions: a promotion
gives the division another slot." (`ca_div_rank`); otherwise the division's own (`ca_div_slots`).

## The commander's record

Kept in the army record (docs/ca-divisions.md), in the division: `c: {nm, r, t, m}`.

| Field | What it is |
| --- | --- |
| `nm` | the name, from two word lists |
| `r` | the rank, by officer code: 5 (OF-5) to 9 (OF-9) |
| `t` | since when the commander holds the rank |
| `m` | merit banked in the rank, in days (training, victories, and what was left over at the last promotion) |

The server writes it when a division is formed. A division with no `c` (formed before commanders, or by Muster Day) is
commanded by a Colonel named from the division's id, in the rank since the division's forming; the server writes that
commander the first time it changes it (a raise, a promotion).

### Names

A name is a given name and a family name from two word lists in `functions/ca-cmd-core.js` (64 × 96 pairs), never typed:
rank names, medal names and memorials stay word lists (the owner's decision 4, idea 694); only mottos are free text.
The division's id picks the pair (an FNV-1a hash), so the page and the server give the same name; a pair another of the
nation's commanders holds is skipped. The lists are invented and hold no famous soldier's name.

## Merit and promotion

A commander is promoted through **victories, training and time** (idea 164). Merit is counted in days of service in the
rank, in the region's own time (the Forbidden Reach's days are a quarter of a real one):

- **time**: every whole day in the rank counts one;
- **training**: each readiness grade the division is raised (docs/ca-readiness.md) banks `cmd.train` (3) days;
- **victories**: each battle won banks `cmd.win` (2) days: the attacking division's commander on a win, the defending
  division's on a defence held (#828, the battle at arrival, `cmdWin`).

The next rank needs `cmd.need` days (5, 10, 20 and 40): a General in 75 days by time alone. The player presses
**Promote to …** on the division's card once the merit is there; a promotion costs nothing else. Merit beyond what the
rank needed carries into the new rank, so waiting to press loses nothing. A promotion is never automatic and never
taken back.

## The op: `caCmdUp`

`civic({op: 'caCmdUp', rv, d})` → `{ok, rv, id, c, rank}`

The server, in one transaction:

1. reads the ledger head, the nation's region and the army record;
2. refuses a request drawn from an older revision (`ca_cmd_stale`, with the revision now);
3. refuses what the rules refuse (`cmdWhy`): no such division (`ca_cmd_none`), a General (`ca_cmd_top`), the config's
   numbers missing (`ca_cmd_cfg`), not enough merit yet (`ca_cmd_merit`);
4. writes the commander's new rank from now, with the merit left over, into the army record, its revision one up,
   every other field kept;
5. seals the promotion in the army ledger: kind `cmd`, `x` the division, `v` the new rank's code (6 to 9;
   docs/ca-ledger.md).

Paced per nation (`ccm:`): ten at once, then one every five seconds. A readiness raise (`caReadyUp`) banks the training
in the same transaction as the raise. Forming a division (`caDivNew`) gives it its commander.

## The page

Each division's card on the Cities page has a **Commander** line: the rank and name ("Colonel Vera Wren"), the code, and
how many battalions the rank allows (and the division's own slots when they are fewer). Below it, for the nation's own
players: the merit ("Merit 3 of 5 days for Brigadier"), when the next rank is due by time alone, and **Promote to …**,
off until the merit is there. The card's slot count ("2 of 4 battalion slots"), the Move… targets and the Form a
division form all use the slot rule. The reserve lists the battalions that do not fit ("Waiting for a slot: …").

## The config

Part `ca1`, issue 801 (docs/ca-config.md):

| Key | What it is | Default |
| --- | --- | --- |
| `cmd.need` | Merit to become Brigadier, Major General, Lieutenant General and General | 5, 10, 20, 40 days |
| `cmd.train` | Merit for each readiness grade the division is raised | 3 days |
| `cmd.win` | Merit for each victory (part 1d) | 2 days |

## The gate

- `caCmdUp` is a `ca1` op (`CA_OPS`, server and page alike). The civic callable refuses it (`ca_off`) outside the
  Forbidden Reach while `ca1` is off, before anything is read. The writes are gated again (`forcesSet`, `ledgerSeal`).
- The page draws, fetches and offers nothing unless `caHere('ca1')`, as for the divisions. The suite `ca-dark` checks
  that a real region never fetches `cacmdcore`.

## Reads and writes

| What | Reads | Writes |
| --- | --- | --- |
| A promotion | the ledger head, the nation (its region), the army record, the config (cached) | 3: army record, ledger head, ledger page |
| Merit coming in | none: counted when read | none |

## Tests

- `test/ca-commanders.test.mjs` (in `test:fx`): the config; the ranks and the battalions each allows; the slot rule when
  forming, moving and reading (`divFit`); the names; the record kept through every change; merit, what each rank needs,
  why a promotion waits, what carries over; the input; the op's registration, gate, pacing and seal; forming and
  training feeding it; the lazy copy current; the card, the reserve's waiting list and the promotion in a sandbox; the
  part.
- `test/ca-commanders-store.test.mjs` (in `test:admin`), on the emulators: a promotion in the Reach's days, sealed;
  every refusal with nothing written; a new division's commander; a readiness raise banking training; the slot rule at
  the server, extras written back into the reserve; `ca_off` in a real region, directly and through the callable; a test
  account in the Reach's database alone.
- `test/ca-base-e2e.mjs` (`npm run test:ca-base`), section 11: the formed division's commander on its card, the raise's
  training banked, and Promote to Brigadier from the Cities page.
- `test/ca-dark-e2e.mjs`: a real region never fetches `cacmdcore`, and the page's registry has `caCmdUp`.

## Design choices (awaiting the owner's sign-off)

1. Merit is counted in days of service in the rank (region time): 1 a day, 3 for a readiness grade raised (training),
   2 for a victory; 5, 10, 20 and 40 days for OF-6 to OF-9 (`cmd.*`, new config entries, issue 801).
2. A raise of readiness grade is the "training" of idea 164 until training courses come (part 3).
3. The player presses Promote; it is free, never automatic, and merit beyond the need carries into the new rank.
4. The battalions each rank allows (4 to 8) are fixed in code, not a config number.
5. Battalions beyond a division's slots move to its base's reserve on read and are written back at the next change; they
   stay in the division only when the reserve is full with none to join.
6. A division with no commander kept reads as a Colonel named from its id, in the rank since its forming.
7. Names: 64 given names × 96 family names, invented, never twice in a nation; no traits yet (idea 166's traits wait for
   victories, part 1d).
