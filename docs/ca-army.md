# Citadel Ares: the Armed Forces page

Issue #806; ideas 19, 58, 128 and 279. One page for a nation's whole army, in two views. It is at `#army`, in the menu after Cities,
only where Citadel Ares 1 is on: the Forbidden Reach while the switch is off.

It has no rule of its own and sends nothing of its own. Everything on it is followed by the game already, and every button on it is the
one of the page it comes from (divisions, refits, commanders, readiness, drills).

## Where it is

- `game/parts/js/2027-01-09-ca-army.js`: the hooks. The menu entry, the address, the view chosen, what is folded, and drawing it
  again as news comes in.
- `game/lazy/caarmy.js`: the page. It asks for `cadivcore`, `careadycore`, `cadivs`, `camarchcore`, `castrcore`, `cabattle` and
  `caordercore`; the refits' page (`carefits`) and the sections' names (`cabureaucore`) are filled in as they arrive.
- `functions/ca-strength-core.js`: the strength formula, which the server runs ([ca-strength.md](ca-strength.md)). `game/lazy/castrcore.js`
  is written from it by `node tools/ca-strength-lazy.mjs`. The page shows the number the server counts with.
- Tests: `test/ca-army.test.mjs`, and in the browser `npm run test:ca-army` and `npm run test:ca-dark`.

## The top

The whole army in four numbers: the strength of all divisions together (and of the reserves), how many divisions, how many units, and the
readiness points of all divisions. Beside them is the switch between Simple and Expert. A player starts with Simple. The choice is kept
on the device (`localStorage`, `statehood.armyView`), not in the nation.

## Simple

A line for each division, in the order of their numbers:

- its name and type, its base, where it is or what it is busy with, and its units;
- its strength in one number: units × base rating × experience × the morale of its base;
- its readiness points, and when the next one comes;
- its refit: a Refit button with the price, or when the refit is done, or why it cannot be refitted, or Up to date. The button is the same
  one as on the Cities page, and refits every battalion of the division that is behind or has battered units ([ca-refits.md](ca-refits.md)).

On a phone each division is a few short lines in one list.

## Expert

- **Order of Battle**: a tree. A base (its level, divisions, strength and morale) holds its divisions and its reserve, and a division its
  battalions. Divisions whose base fell stand under At the capital. An opened division is its card from the Cities page, with every order
  on it, and with what this page adds to it:
  - each battalion's strength, mark by mark, and the levels of the sections of each mark ([ca-sections.md](ca-sections.md));
  - what the division is strong and weak at, as tags;
  - the self-defence of each of its models, and the next one it still lacks. The lowest level among the units of a model counts.
- **Counter table**: the battle formula's own tables (`battle.counter.*`, `battle.terrain.*`), for the three branches that fight on land.

A base starts open on a computer, and folded on a phone when there are several. Divisions start folded. What the player folds or opens is kept
for the visit.

## When it is drawn again

Once a second the page looks whether there is news: a change of the army record, the ledger, the designs, the bases or the marches. Only
then is it drawn again. A new minute draws it again for what counts down, unless a form is open or the focus is in the page. The designs
are followed while the page is open (`ca.refit-designs`), as for the War Room ([ca-war-room.md](ca-war-room.md)).

## Where it does not show

Where Citadel Ares 1 is off there is no entry in the menu, and `#army` shows the Nation page, as an address the game does not know does.
Nothing of the page is fetched. It does not redirect, because the news that the switch is on may come after the page has loaded.
