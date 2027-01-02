# One pause rule, and the go-live pause

Operation Citadel Ares, part 1e (#846; ideas 449, 441, 343 and 434 in the private design document). The wars of a region can be
paused: for a fault, for the hours in which the new armies take their posts, or for a holiday. Whoever asks for it, the rule is
the same. Dark until Citadel Ares 1 goes live: it works in the Forbidden Reach alone.

Code:

- `functions/ca-pause-core.js`, the rules: what a pause is, whether one holds, and how each kind of thing it holds up is moved. No
  import, no reads and no writes.
- `functions/ca-pause-due.js`: the due event `pause`, which moves everything in a region that a pause holds up.
- `functions/ca-pause.js`: the admin's ops, and the check on a save that begins a war (`pauseSave`).
- `functions/ca-pause-live.js`: the go-live step (`PAUSE_STEP`).
- `functions/ca-gate.js` `caPause`: the pause that holds in a region now. Whatever begins something asks it.
- `game/parts/js/2027-01-11-ca-pause.js`: what the player sees. `game/lazy/capause.js`: the portal's section.

## The rule

A pause is time that does not pass for a war. It runs from one moment of the real calendar to another, in every region alike: the
Forbidden Reach's quicker clock is not used for it.

| What | In a pause |
|---|---|
| Marches on their way, out or home | stand where they are, and arrive as much later as the pause lasts |
| New marches | refused (`ca_mar_pause`). A division may be called home: it turns round once the pause is over |
| A new war, or a casus belli | refused (`ca_cas_pause`), with a computer nation too. One that stands can be answered |
| Ceasefires | none is offered, taken or ended (`ca_cf_pause`). One that holds does so as much longer |
| Peace | can be offered and made |
| Today's attacks, sieges and landings | refused by the referee (`why: 'pause'`) |
| A computer nation's strikes | none |
| Base sieges, and today's sieges of a capital or a city | the storm comes as much later |
| A war's own clocks, its truce, the time to answer a casus belli | stand still. A ceasefire inside a pause is left out once, not twice |
| Warnings | say the new time. An alert a base was put on runs on |
| Readiness, building, orders, refits, drills, upkeep and morale | go on |
| A leave ([ca-leave.md](ca-leave.md)) | begins and ends at its own time. The divisions it calls home turn round once the pause is over |

An admin can end a pause at once, or set another end. Every clock then moves by the difference, once.

## How it is carried out

A pause is `{i, a, x, w}`: its id, from and until when (ms, real), and why (`admin`, `live`, `truce`). A region keeps its latest.

| Where | What |
|---|---|
| `regionStatus/_ca` `pz.{region}` | in (default), beside the switches and the levers. Every page follows that document already, and the server reads it with them: no read is added. The Reach's database has a copy of the Reach's own, for its pages |
| `caRes/{region}` `pz` | the same pause on the region's resolver, in the region's own database |
| `caDue`, kind `pause` | written together with it. Its handler goes through the region 40 documents a run: marches, base sieges, casus belli, wars and requests for passage by their due events, then today's sieges |
| `pu {i, f, n}` on a march, a siege, a war or a casus belli | the pause it was last moved for: from when, and by how much. That is what makes a second pass move nothing |
| `pz` on a due event | the pause it was last moved for, and its end |
| `caPzLog/{id}` | every change an admin made. Server only |

An event that a pause holds up and that was not moved for it yet never runs as it is: the resolver moves it first (`pauseHolds`),
so it makes no difference how late the server gets to it. What fell due before the pause began is carried out as ever.

An admin's pause is carried out at once. Each server instance hears of it within 30 seconds, as of the switches; until then one
may still let an attack through that was pressed in those seconds.

## The admin's button

Admin portal › Forbidden Reach › Pause the wars. Admins only, with one confirmation that says what it does. One row a region where
Citadel Ares 1 is on: pause its wars for 1 to 720 hours, end the pause now, or change its end. Each change is listed there with its
note, and is in the audit log (`ca_pause`, `ca_pause_sync`).

For a real region the switches' document, the resolver, the log and the audit entry are one transaction. The Reach has a database of
its own, which is written second. Should that fail, the page says so and offers to copy the pause again; until then the Reach refuses
what begins, but holds no march.

## The go-live pause

The last of the go-live steps of `ca1`, after Muster Day, the move of the military buildings and the computer nations' armies. In every
real region:

- The wars between players that are on count as declared. Each gets its document (`caWars`), so it has a score and an end as any
  other. It demands no land, and it is not one begun without a casus belli: its attacker does not wait, tires no faster, and nobody
  owes an answer.
- The region is paused for 12 hours from the switch.

Its dry run says how many wars there are and where, and keeps the part from going live while a number a war needs is not set. The step
is safe to run again. It does not write the switches itself: the go-live writes the pauses together with the switch.

## Cost

Nothing while no pause is asked for. A pause reads the due events of a region once, and reads and writes each march, siege, war
and casus belli once; so does a change of its end.

## Tests

- `test/ca-pause.test.mjs`, `test/ca-pause-due.test.mjs` (in `test:fx`): the rules; what a pause moves, on a stand-in database; the
  go-live step.
- `test/ca-pause-page.test.mjs` (in `test:fx`): the page judges as the server does, and the portal's section.
- `test/ca-pause-admin.test.mjs` (in `test:admin`): the admin's ops, the refusals and the go-live step on the emulators; in a real
  region nothing of it while the part is off.
- `test/ca-pause-e2e.mjs` (group `ca-pause`): an admin pauses the Forbidden Reach's wars in the browser, a march stands still, nothing
  sets out, and the pause is ended.

## Design choices (to be signed off by the owner)

1. A division may be called home in a pause. It turns round when the pause is over.
2. Peace can be made and a casus belli answered in a pause. Ceasefires wait.
3. A truce after a war is a countdown too, so it ends as much later.
4. An offer of peace is not held up, as it can be taken in the pause.
5. At home everything goes on, drills and refits too.
6. An admin's pause lasts 30 days at the most.
7. The wars of the go-live demand no land.
