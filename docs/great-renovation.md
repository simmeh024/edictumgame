# The Great Renovation, the region's ninth wonder

3 January 2027. The owner asked for "another wonder, but this time a renovation of the first wonder, the statue", directly
after the Mountain of Faces, and picked from twenty ideas: the statue leans, more so when nobody gives; it is inspected before
anybody knows the bill; three teams "players can sign up for first, 4 days before start and during the event as well, but not
allowed to change"; a picture of then and now; and Bartholomew the snail, who climbs it while the region works. And: "build
it, but also update the graphics".

Code: `game/parts/js/2027-01-03-renovation-edicts.js` (four edicts), `…-renovation-rules.js` (the rules, the record, the
prizes), `…-renovation-page.js` (menu, map, notices, letters, Dispatch, help), `game/lazy/renovation.js` (the pictures and the
wonder's page, fetched when it is first shown), `game/parts/css/2027-01-03-renovation.css`. The card back is in
`functions/parpari-core.js`. Tests: `test/great-renovation.test.mjs`, in a browser `npm run test:renovation-page` (a made-up
region) and `npm run test:renovation` (emulators, five nations).

There is no document of its own on the server: like the wonders before it, everything is worked out from what each player
nation keeps in its own public record (`n.rno`, written out at the top of the rules) by `rnoTally`, a pure function.

## How it goes

1. **The sign-up** starts the moment the Mountain of Faces is unveiled (`mofState().T.at`), without a vote, and lasts four
   days (`RNO_SIGN`). Each record keeps that moment (`a`); what most records have is what counts.
   As the renovation begins at once, a line at the top of its page says that the mountain is finished and leads to it; once the
   work is on, the mountain has a card at the foot.
2. **The work**: three teams side by side, eight phases each, 40,000 resources a team.
3. **The last four phases**, 30,000, for all three together: the ropes, the big pull, the sheet, the unveiling.

150,000 in all when nothing is missed, up to 162,000 with surprises, and 500 iron for each idle day.

## Teams

Plinth (timber, iron), Bronze (iron, oil) and Gold (goods, oil). A nation chooses one (`tm`) before the start or at any time
until the end. It is for good: the button asks once more, and `rnoJoin` refuses a second choice.

- A team is full while it has two nations more than the smallest (`RNO_ROOM`). Nations that have not played for three days
  (`RNO_AWAY`) are not counted, so a team of sleepers does not close the others.
- Without a team a nation can look (the inspection) but not give.
- No nation may give more than 40% of a phase of a team (`RNO_CAP`) or 30% of one of the last four (`RNO_CAPS`).
- A phase to which nobody gave for a day opens to everybody without a limit, and stays open until it is finished (whoever uses
  the opening writes it down in `o`). A team whose own work is done may help the others, within the 40%.
- Whatever a nation gives, and to whom, counts for its place in its own team.

Why these numbers: simulated with what 7 to 13 nations of the present regions gave to earlier wonders, the work takes 12 to 16
days in the middle case. Without the help rule it took 25 to 30 days and sometimes 48. With the 40% limit the team of the
largest giver wins about half of the time; without it two times in three.

## The inspection

Twelve spots (`RNO_SPOT`), four for each team, each tied to one of that team's phases. During the sign-up a nation may look at
one a day (`lk`). When three nations (`RNO_LOOKS`) have looked at a spot it is settled; every look brings a clearer line. A
spot that is not settled at the start makes its phase 1,000 dearer. From the start on every record keeps the settled spots as
it saw them (`s`), and the answer most records have is used, so that a nation that leaves takes nothing with it.

## The lean

8° at the start, 0.25° less for each finished phase of a team, 0.5° more for each whole day of the work on which nobody gave
anything, at most 12°. Each such day also makes the big pull 500 iron dearer (`RNO_PROP`). Counting stops when the ropes are
tied. A giver's record keeps every day of the work on which it knows that somebody gave (`dy`).

The shadow of the statue falls on the camp of the team that is furthest behind.

## The big pull

When the 26th phase has what it needs, five nations must take a rope within a day of each other, with somebody of every team
that has members. For each full day that nothing happens one nation fewer is enough, down to two, and after the first day any
team will do. After it the statue is upright, whatever it leant.

## Bartholomew

He starts with the work and is at the top 18 days later (`RNO_SNAIL`), at a steady pace. If the statue is finished before that,
every nation that gave gets the epithet *Faster than a Snail*. If not, *Slower than a Snail*, and he sits on the scroll in
gold. Pressing him gives a line for how far he is.

## Prizes

- 3 land credits a phase for 5% of its drawn price (a surprise does not raise that share).
- 25, 15 and 10 land credits for the members of the team that finishes its own eight first, second and third, for those who
  gave 5% of three of their own team's phases. The cloak takes the colour of the first.
- The first giver of each team: 20 land credits and its name on a plate at the foot.
- The first three of each team: the flag design *Under Scaffolding* and the Par Pari card back *Bartholomew's Climb*.
- The region: building upgrades take 5% less (`rnoCut`, on `cxUpQuote`) for as long as the statue stands.
- Three gold achievements: 4,000 given, first of a team, and a gift to all nine wonders.

`rnoRaise` settles all of it, once, when a record sees that it has happened, and never before the nations of the region are
loaded (`mofHeard`).

## The pictures

`scene` draws the whole thing as one picture of 960 × 640. It is flat, in the style of the
wonders before it: a plain shape for each part, one soft run of colour from left to right (`MAT`: verdigris, bronze, gold,
stone, enamel), a thin outline and hardly a line inside. The statue is the first wonder's own figure, drawn larger. A part
changes metal when its phase is finished. There are no filters, so the drawing stands in the page as it is. What moves
(sparks, glints, birds, torches, rain, fireworks) lies over it and is left out with reduced motion.

*Then and now*: the slider under the picture, or the bar on it, draws the statue as it was over the statue as it is. Then is
the new drawing in its old state, not the first wonder's own drawing, so that the two halves fit.

`print` is the same statue for the Dispatch, white in black lines. On the map the Great Statue's own hex shows it leaning, with
the scaffold, the crane and the camps (`rnoMapDraw`, called by the statue's layer).
