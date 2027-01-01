# Orders for units

Operation Citadel Ares, part 1c (#819; its lines and discounts #820; ideas 71, 81 to 83, 85, 482 and 484 in the private
design document). A nation orders any model it holds, of any tier, 1 to 500 units at a time, and sees the price and the
time at once. The orders queue at a base's factory, which builds them on one to three production lines. A large order
costs less. New units go into a division or into the base's reserve. An order called off gives back what was paid, less
what the units built cost.

Code:

- `functions/ca-order-core.js`, the rules. It has no imports, so the game runs the very same code: `game/lazy/caordercore.js`
  is written from it by `node tools/ca-order-lazy.mjs`, with the models that can be ordered from `functions/ca-models.json`.
- `functions/ca-order.js`, the ops `caOrder` and `caOrderOff`, the due event `orderUp`'s handler (`ORDER_UP_DUE`), and
  what a factory's queue does when the factory gets another line (`ordersLines`, called by `functions/ca-base-bld.js`).
- `functions/ca-div-core.js` (`divDeliver`), which puts new units into a division or a reserve.
- `game/lazy/caorders.js`, the section on the Cities page, and its stub `game/parts/js/2026-12-22-ca-orders.js`: the
  listeners, the payment's hooks and the clicks.

## The rules

- **What** (idea 71): any model the nation holds, a blueprint or a design of its own, of any tier. No division is needed.
- **Where** (idea 81): at a base with the model's factory. The Motor Pool builds tanks, the Armoury small arms
  (`ORD_FAC`; the base buildings: `docs/ca-base-buildings.md`).
- **The price** is the units' at their own price (`price.<office>.iron`, `.oil`, `.goods` and `.gold`, #786). Each
  material is rounded up once, for the whole order. The unit's price as paid is kept on the order (`u`), and with a
  discount its price in each smaller order too (`us`), so a config change never moves what an order gives back.
- **The discount** (idea 82): an order of 25 units or more costs 5% less, and one of 100 or more 10% less
  (`order.bulk.from`, `order.bulk.cut`). It goes by the order's own units, not by the queue's. So 25 units can cost a
  little less than 24; the page's "You can pay for" counts with that.
- **The floor** (idea 484): whatever is taken off, an order pays at least half its list price (`order.floor`). `ordShare`
  is the one place a price is lowered, so a later part's cut (a pricing law, a doctrine) goes in there, before the floor.
- **The time** (idea 85): a line builds `order.batch` units (10) in `order.<office>.minutes` of the region's own time.
  A last batch that is not full takes as long as a full one. Each batch comes in when it is done.
- **The lines** (idea 482): a factory has 1, 1, 2, 2 or 3 production lines, by its level (`bb.lines`).
- **The queue**: a factory has one queue, of `order.queue` orders at once, those being built included. A line that is free
  takes the next batch of the first order that has one left. So an order alone is built on every line, and the lines its
  last batches leave free start on the next order. A nation's factories work side by side.
- **Another line** counts from the moment the building is finished. The order being built gets it too, and those waiting
  move up. Prices do not change, and no batch is ever later than it was. An order never loses a line it has, should the
  config give the factory fewer later.
- **Where they go** (idea 83): into the division named, as long as it stands at that base, or into the base's reserve.
  In a division the units first fill up its battalions of that model, then its free slots. The rest go to the reserve,
  as all of them do when the division is away or gone by then. A unit is built **Green**, at the mark its design has when
  its batch is done (`markNow`, `docs/ca-designs.md`). A battalion's experience is averaged by count.
- **Called off**: what is built stays, and comes in if it has not yet. The batch being built is not built. The units
  built cost what an order of that many does (`ordKept`), and the rest of the price paid is given back (`ordBack`). So a
  discount goes with the units not built: ten Landships of an order for a hundred cost 60 iron, as an order for ten does,
  not 54. The built units never cost more than was paid: 24 of 25 give nothing back, and nothing more is charged. An order
  without a discount gives back exactly the price of the units not built. The orders behind it move up.

The page's preview is the charge: both run `ordPlan`. `test/ca-orders.test.mjs` places sixty orders of any model and
count and compares the price and the times to the unit and the millisecond, and what calling one off gives back. It also
plays 120 factories against a simulation that hands out one batch at a time, with orders placed and called off and lines
built at any moment: the times are the same to the millisecond, and none is ever later than it was.

The Barracks blocks' room and the manpower pool (`docs/ca-manpower.md`) are warnings on the form, and both count what is
on order already. Nothing is refused for them.

## An order

`caForces/{uid}/ord/{id}`, readable by that nation alone (`docs/ca-forces.md`):

| Field | What |
|---|---|
| `b`, `f` | its base and factory (`motor`, `armoury`) |
| `ws`, `tier`, `m` | the model, with its design office and tier |
| `c`, `to` | how many, and the division they go to (`''` for the reserve) |
| `at`, `u`, `p`, `cv` | when it was placed, the unit's price as paid, the price paid, and the config's version |
| `dc` | the discount in that price, as a share (0.05); not there without one |
| `us` | with a discount: the unit's price by the size of an order, as it was then: `[{n: 1, u}, {n: 25, u}, …]`, up to its own size |
| `q` | its place in the factory's queue: one above the last order's then |
| `l`, `s` | when each of the factory's lines is free for it, by the line's number, and the first of them, its start |
| `bm`, `bt` | a batch's time in real milliseconds, and its units: with `l`, every other time follows from these |
| `n`, `due`, `dn` | the units brought in, the due event of its next batch, and when the last came in |
| `st`, `open` | `on`, `done` or `off`; `open` while there is still something to do with it |
| `off`, `cut`, `rf` | called off: when, the units built by then, and what is given back |

`ordDeal` works out `l` again for the whole queue when an order leaves it or the factory gets another line: a batch that
has begun stays on its line, and the others go to the lines as they are free, order by order.

An order placed before #820 has no `l` and no `q`. It is built on one line, from `s`, as it said, ahead of the newer
ones. The next order placed there, or the factory's next line, gives it the other lines.

A finished order stays as a record (`open` false), for the unit's history (#822).

Refits of older units have their own bays at the same factories and take no line (#821, `docs/ca-refits.md`).

## The ops

**`civic({op: 'caOrder', id, b, m, c, to})`** places an order. The page makes the `id` (`co` and ten letters or digits),
and the payment has the same one. A request sent again, or after its answer went missing, is answered with the order that
stands (`dup`): it is never placed or paid twice.

**`civic({op: 'caOrderOff', id})`** calls one off. Sent again, it gives the same answer.

Both are rate-limited together: 20 a nation, one more every 3 seconds. They refuse:

| Code | When |
|---|---|
| `ca_ord_bad`, `ca_ord_count` | not an order, or not 1 to 500 units |
| `ca_ord_nation` | no nation, or not in this region |
| `ca_ord_base`, `ca_ord_model` | not a base of its own, or a model it does not hold |
| `ca_ord_motor`, `ca_ord_armoury` | the base does not have the factory |
| `ca_ord_queue` | the factory holds as many orders as it can |
| `ca_ord_div` | no such division at that base |
| `ca_ord_unset`, `ca_cfg_unset` | a price or a time has no value yet |
| `ca_ord_unpaid` | the price is not set aside in the saved record under that id, or not all of it (with the `price`) |
| `ca_ord_none`, `ca_ord_done` | called off: no such order, or every unit is built |
| `ca_ord_stale` | in the resolver only: a due event that no longer counts (its order was called off or moved up) |

An order placed and an order called off are both sealed in the army ledger as kind `order` (`docs/ca-ledger.md`): `x` the
order, `m` the model, `v` its units, and below 0 the units not built.

## A batch is done

An order has one due event at a time, of kind `orderUp`, for its next batch (`docs/ca-resolver.md`). The handler brings in
every batch done by then, on every line, so a late run catches up in one step. It:

- seals the units as built (kind `build`, `r` the order), at the model's mark of that moment;
- puts them into the division or the reserve, and raises the army record's revision (`rv`);
- adds the next batch's event, or marks the order done.

It shares the nation's ledger head, bases, army record and orders with the run's other handlers. So a battle, an upgrade,
a new line and a batch of one nation in one run follow each other. For that, the battles share their ledger heads too (`ledgerShare`,
`functions/ca-ledger.js`); before #819 a battle and another seal of the same nation in one run could overwrite each other.

When a factory is raised a level (kind `bldUp`), its handler reads the nation's open orders and gives those in that
factory's queue their new times. An order's due event moves only when its next batch does.

New units may raise the nation's Military Power title: it is worked out again after the run (`docs/ca-power.md`, #839).

While nobody plays the nation, from 14 days on, a batch that is done waits at the factory: the event looks again every hour and brings in
nothing ([ca-quit.md](ca-quit.md), #851). The order says when it looks next (`wt`). The order's own times stay as they are.

While the Cities page is open it asks the server for a batch that is due (`caResolve`), once every 30 seconds at most.
Otherwise the region's tick brings it in within minutes.

## The materials

- **Paying.** The page takes the price out of the stock and sets it aside in the saved record, `n.coe {id, r, t}`, as a
  base's price is in `n.cbe`. Once that is saved, it sends the request. A refusal gives it back. With no answer, the page
  looks the order up by its id: found, the payment is let go; not found, it waits for the next order or is given back
  when the player asks.
- **Giving back.** An order called off keeps what it gives back (`rf`). The page puts that into the stock and lists the
  order in `n.cor`, in one commit, so it happens once however many tabs are open. It goes back **in full**, above the
  warehouses' limit too (`n.whPeak` keeps it through a load). The next op that sees the order listed closes it.

## The config

| Key | What | Default |
|---|---|---|
| `order.queue` | the orders one factory holds at once | 5 |
| `order.batch` | the units a line builds in one batch's time (#786) | 10 |
| `bb.lines` | a factory's production lines, by its level (#799) | 1, 1, 2, 2, 3 |
| `order.bulk.from` | the units from which an order costs less: the first and the second step (#820) | 25, 100 |
| `order.bulk.cut` | the discount at each step, as a share of the list price (#820) | 0.05, 0.1 |
| `order.floor` | the least an order pays, as a share of the list price (#820) | 0.5 |
| `order.tanks.minutes`, `order.arms.minutes` | a batch's minutes, tier I, II, III and on (#786) | 15, 30, 45 and 10, 20, 30 |
| `price.*` | a unit's price (#786) | set |

## On the page

The Cities page shows **Unit orders** under the base buildings, for a nation with a base:

- the form: the base (with more than one), the model with its mark, how many (typed, or 10, 50, 100 or 500), and where
  they go. Under it: the price with its discount, when the first batches and the last are done, how long it waits behind
  other orders, what is missing and how many the stock pays for;
- each factory's lines and orders: how many units are built, the next batch, the last, and **Call off**, which says what
  stays and what comes back before it does anything, and that the units built lose some of the discount when they do. With
  several lines, more than one order can be "Being built".

A base with no factory is told to build one: a base's first is free.

## Dark

Both ops are Citadel Ares 1's (`CA_OPS`), so the callable refuses them (`ca_off`) outside the Forbidden Reach while the
switch is off; `forcesGate`, `forcesSet`, `ledgerSeal` and `dueAdd` refuse again. The section, its listeners and its lazy
pages need `caHere('ca1')`, and `n.coe` and `n.cor` are fields of `ca1`. Real regions are unchanged: the suite ca-dark
checks this.

## Not yet

- **War surge** (idea 86) comes later: building faster in a war is not in #820.
- **A unit's history** from the ledger's `build` and `order` entries is #822's.
- French and Spanish text come with #823.

## Reads and writes

| What | Reads | Writes |
|---|---|---|
| An order placed | 6 (the nation, the order, the base, the army record, the design, the ledger's head) + the open orders | 4 (the order, its due event, the ledger's head and page) + 1 for each order closed |
| An order called off | 3 (the nation, the order, the ledger's head) + the open orders | 4 or 5 (the order, its event, the ledger's head and page) + 1 to 3 for each order that moves up + 1 for each order closed |
| A factory raised a level | the open orders, more than the build itself reads (`docs/ca-base-buildings.md`) | 1 to 3 for each order with new times |
| A batch brought in | 5 (the order, the army record, the ledger's head, the public summary, the design) + the bases | 5 (the order, the army record, the ledger's head and page, the next event) |
| The Cities page opened | the open orders and the designs, at least 2 | 0 |

Each op also reads the nation once for its region (none for a test account).

## Tests

- `test/ca-orders.test.mjs` (in `test:fx`): the price, the discount's steps and the floor; the time on one to three lines,
  on both clocks; the queue against a simulated factory; the preview against the charge; the refund at every moment of an
  order; units coming in; both ops and every refusal; the resolver, late runs, a run shared with a battle, and a factory
  that gets another line in mid-queue; orders placed before the lines came; the gate; the page, the payment and the refund
  taken in once.
- `test/ca-orders-e2e.mjs` (`npm run test:ca-orders`), in a browser in the Forbidden Reach: ten tanks ordered, built and
  brought into a division; two orders with the first called off; sixty tanks on two lines, 5% off, called off after a
  batch, the built ones at the price of an order of that many; at phone width.
- `test/ca-dark-e2e.mjs`: a real region draws no section, follows no order and fetches neither lazy page.

## Design choices awaiting the owner's sign-off

Of #819:

1. A factory holds 5 orders at once (`order.queue`, a number in the portal), those it is building included.
2. Two factories, or two bases, build side by side.
3. A last batch that is not full takes a full batch's time.
4. The price is rounded up once per material for the whole order, not per unit.
5. Units come in batch by batch, not all at the end, at the mark their design has then.
6. New units are Green, and a battalion they join averages its experience down.
7. Units that do not fit their division go to the base's reserve, as all do while the division is away.
8. Barracks room and the manpower pool only warn. Muster Day's armies may already be past them.
9. The batch being built when an order is called off is not kept, and is paid back in full.
10. What comes back goes into the stock in full, above the warehouses' limit too.

Of #820:

1. A factory's lines work through one queue together, and one order can use all of them. A single batch is no faster.
2. Another line helps at once, from the moment the building is finished: the order being built and those waiting. The queue
   stays 5 orders whatever the lines.
3. An order keeps the lines it has when the config later gives the factory fewer.
4. The discount goes by one order's units, not by the queue's or the day's. So 25 units can cost a little less than 24.
5. The units built of an order called off cost what an order of that many does, so a large order called off early is no way
   to the discount (decided by the owner on 23 December 2026). They never cost more than was paid.
6. The floor counts for everything taken off together. Each material is still rounded up once.

The starter division's choices are in `docs/ca-bases.md`.
