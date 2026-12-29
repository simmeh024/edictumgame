# Edicts that ask for a colour

When a motion settles what colour something will be, the player chooses it there, under the motion's own words, before the
vote: which colour every park bench should be, which two tins of paint the colony gets for its flag, what Petunia the ewe is
dyed next. The outcome names what was chosen ("every park bench is marmalade orange").

One colour is chosen from the start, so a player who does not care votes as before. One press changes it, and marks
its motion, so that on a phone the bar at the foot of the screen is ready to vote for it. The swatches are
twelve named colours, the colours of the nation's flag, and the last one, which opens the browser's own colour window for
any colour at all. A small drawing of the thing follows along.

## Giving an edict a question

Give the motion a `hue` and put `{HUE}` in its outcome:

```js
{t:'“One nation, one parliament, one colour of bench,” says Interior Minister {INT}. …',e:{…},
 hue:{pic:'bench',q:'Which colour should every bench be?',d:['bottle']},
 fx:'every decision in {N} is still taken in {CAP}, every park bench is {HUE}, and …'}
```

| Key | What it is |
|---|---|
| `pic` | The drawing: a name in `game/lazy/edcart.js` |
| `q` | The question. For two colours, the two things they are for: `['The fish','The field']` |
| `ask` | With two colours, the question over them |
| `d` | What is chosen at first: keys of `EDC_PAL`. Without it, the flag's most colourful colours |
| `s` | The swatches, in place of the usual twelve and the flag's: the faded flag offers pastels only |
| `pt`, `later` | A pattern too, drawn on the club's shirt, and a line under the result: Nobody United's shirt uses both |

- `{HUE}` and `{HUE2}` are the names of the colours. They read as adjectives ("a {HUE} cape", "painted {HUE}"), and "a" becomes
  "an" where it must.
- The words of the motion are read before anything is chosen, so they never name the colour or use `{HUE}`.
- An edict with one such motion shows its swatches at once. With more questions, each shows its colour and a *Change* button.
- `test/edict-colours.test.mjs` checks every question; `test/edict-colours.mjs` votes for each of them in a browser.

## The drawings

`game/lazy/edcart.js` has 25 of them, small scenes of 160 by 120: the bench stands in a park, with the tin that painted it. The
file is fetched when the first edict that asks is opened. A new one is made of the helpers at its top (a path, a circle, a
tin of paint, a passer-by) and of classes, never of colours:

- `a` and `b` are the chosen colours, `as` and `bs` the same in the shade, `ah` and `bh` in the light, `lna` and `lnb` lines.
  The browser works the shades out (`color-mix`), so any colour a player finds has light and shade. A drawing without them looks flat.
- `i` iron, `w` white, `wd` wood, `brs` brass, `st` stone, `gd` grass, `t` leaves, `pav` paving, `wa` water, `s` shadow, and the
  others in `css/2026-12-31-edict-colours.css`. Those of the open air mix with the page, so the scene is light on a light page
  and dark on a dark one, and never so light or dark that a white or a black thing is lost in it. Look at both.
- Flat, and never in perspective: a thing is seen straight from its side (bus, lorry, ship) or its front (parliament, houses,
  robot), in even colours with a darker part in the shade. What makes it good is the right proportions and small things to find.
- `mt` lays a plane in metres over the picture; on it `bo` is a box, `rp` a shape with round corners, `di` a disc, `pl` a line,
  `wo` a word, `whl` a wheel, `win` a window in a wall, `pane` a pane of a bus and `sit` who sits behind it.
- A class of a drawing may not be one the page's styles know already (`.la`, `.gl` and `.pv` were): the quick test looks.
- `kit` is the club's shirt in each of the five patterns (`NU_PAT`).

## Where it lives

- `EDC_PAL`, the names, and `edcName`, which gives a colour of the player's own the nearest name: `js/0040-helpers.js`, before
  `fill`. `edcWord` is what `{HUE}` becomes. A computer nation, which chooses nothing, has two colours of its own.
- The question, its presses and what is shown afterwards: `js/2026-12-31-edict-colours.js`, called by `issueView` and `resultView`
  (0450), and by `skOpts` (1050) for the edicts about a minister. What is chosen before the vote is in `S.edc` and is not saved.
- `answer` (0480) takes the colours (`edcTake`), hands them to `fill`, and writes them down with the decision as `k`, one or two
  codes. `normalize` (0410) keeps nothing in `k` but colours. The lists of decisions show a dot of each (`edcDots`).

## Which edicts ask

27 edicts, with 30 motions: `umbrella`, `dress-code` (the serious tie, the tunic), `community-paint`, `bike-thieves`, `faith-dress`,
`f2-team-kit`, `w2-navy` (the ferries, Determination), `rob-mech-1`, `gov-devolution`, `fin-fan-token`, `yth-guarantee-jobs`,
`lnd-flag`, `dsk-flag-fade`, `pgt-pink-ewe`, `pgt-no-national-costume`, `fwk-wrong-colours` (the club's, the neutral ones),
`wac-agenda-flood`, `arena-awning`, `jve-i-bus-route`, `jve-abattoir-cold-store`, `sys-beige-whistle`, `ecn-uniform-bill`,
`ecn-cement-town`, `wrd-lavender-town`, `jve-v-bridge-paint`, `sk-cul-kit`, `wnd-hoarding`. And letter 5 of
[Nobody United](nobody-united.md), where the club's shirt used to be chosen after the vote.

Edicts whose joke is the colour itself (the pink parliament that tourists love, the beige flag, the tower that must be green)
keep it.
