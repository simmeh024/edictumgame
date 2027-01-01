# Keepsakes: a hundred edicts whose every answer brings a small design

1 January 2027. The owner asked to "edit 100 existing edicts to also give a small customization reward depending on the
answer".

Code: `game/parts/js/2027-01-10-edict-keepsakes.js` and its styles of the same name. Tests:
`test/edict-keepsakes.test.mjs`, and in a browser `npm run test:edict-keepsakes-page`.

## What a player sees

- **On the edict**, under the heading: "Every answer also brings a keepsake for Customise, each its own." It never says
  which answer brings what. Once a nation holds one or two of the three it says how many.
- **Under the decision**: the piece itself, its name and kind, **Use it** and **See it in Customise**. This card stands in
  place of the usual line "New for your nation: …".
- **In Customise**: the pieces are in the picker of their kind and in the Collection, locked ones too, with the title of
  the edict that brings them.

Looks and nothing else: the effects of the hundred edicts are what they were.

An edict stays away for at least 30 days, and a nation first gets the ones it has never seen. So the other two pieces of
an edict come much later, if at all. That makes two nations look different, which is the idea.

## The pieces

300 of them, three to an edict, in four kinds Customise already had:

| Kind | How many | Where it shows |
| --- | --- | --- |
| Epithet (`t`) | 106 | after the nation's name: "Valoria the Correctly Topped" |
| Decree stamp (`s`) | 94 | on the result of every edict |
| Banner pattern (`p`) | 54 | behind the nation's banner |
| Marker (`n`) | 46 | over the capital on the map |

No accent colours and no tinctures: Settings and the Arms Studio list all of those at once, and would fill up.

The patterns and markers share 95 line drawings (`KS_ART`), each in a square of 24. A pattern repeats its drawing in the
accent colour; a marker is the same drawing in white on a round sign of its own colour.

## The table

`KS_ROWS` has one line per edict: its id, then the piece of each answer, in the order of the edict's own answers. The part
fills `UNLOCKS` from it (`src: 'edict'`) and sets the option effect `ul` of each answer, so the grant, the cleaning of
`n.ppx` and the words "Comes with one answer to the edict …" are those of every design that comes with an edict
(`0530-support-tickets.js`).

**Never move, remove or insert a line.** A piece's id holds the number of its line and the letter of its answer
(`t-k2b`: line 2, second answer), and nations hold those ids. A test checks the order. New edicts go at the end.

An edict fits when any nation can draw it at random (no condition, no chain, no crisis), it has three answers and none of
them brings a design by `ul` yet. Seven of the three hundred answers also bring a piece for the leader's office, as they
did before (`OFC_ED`); those bring both. A name must not be taken by another piece, and fits the joke of that answer's outcome.

## What else to know

- A nation that decided one of the hundred lately gets that answer's piece at its next load, as far back as its record of
  decisions goes (the last 80). It is not announced.
- The part is eager: the cleaners drop an id that `UNLOCKS` does not know, and the nation page draws the epithet and the
  banner first. For the same reason `SAVE_BV` went to 15 (docs/old-pages.md): an older page would take the pieces away.
- An answer that brings a keepsake can still be taken back, and given together with another
  (`2026-12-27-edict-hooks.js`, `ksAll`). Taken back, its piece goes too, unless the nation had it already; two answers
  given together bring both pieces. The seven with a piece for the leader's office could never be taken back, and still
  cannot.
- All 300 together take under 3 KB of a nation's record.
