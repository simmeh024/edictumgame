# Airline edicts: 50 about the national airline

30 December 2026. The owner asked for a studio for the national airline's logo (docs/air-routes.md, "The Airline Studio")
and to "write 50 new edicts for this".

Code: `game/parts/js/2027-01-01-airline-edicts.js` (one list, `ALN_ISSUES`). Tests: `test/airline-edicts.test.mjs`.

## What a player sees

Fifty edicts (`aln-*`) join the random draw of a nation with an Airport of its own (weight 2, like the economy edicts):
uniforms, slogans and safety films, overbooked flights and lost suitcases, captains who sing, geese in the engines, routes
to an island of twelve seats, and who gets seat 1A. They are numbered after every older edict and kept out of the computer
nations' replays (`nr`). Each has three answers, nearly every answer costs something, and a minister gives about one in eight.

`{AIRLINE}` in a text is the airline's name as its nation wrote it in the Airline Studio, or its nation's name with Airways.
It is a name: never write "a {AIRLINE}".

## What an answer can do

The same as an economy edict's (docs/economy-edicts.md): the statistics by 1 to 3 points, now and then a budget line, the
stockpile (`stk`), a resource's income for some days (`inc`), a minister's loyalty (`cab`) or unemployment (`jb`).

## Adding more

A nation remembers the edicts it has seen by number, so never add to the middle of `ALN_ISSUES`, move an edict or remove
one. New edicts go in a list of their own, pushed after this one. Ids are permanent once live.
