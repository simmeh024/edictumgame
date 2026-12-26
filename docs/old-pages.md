# Pages of an older build

A tab keeps the build it loaded, for days or weeks on a phone. When it wakes it reads its nation's record, plays on and
saves, on the right revision, so nothing looks wrong to the server. Three things keep such a page from harming what newer
builds saved.

| What the older page does | What stops it |
| --- | --- |
| It is on an older **map**: every hex has another number | `mv` on the record, `mapBehind` and `mapAhead` (`newer_map`) |
| It does not know a **field** of the record | the field is kept as it was and saved in the private half (`n._fk`, `normalize`, `splitNation`) |
| It does not know something **inside a field it does know** | `bv` in the record, `buildBehind` (`newer_map`): this page |

## What happened

On 24 December 2026 at 22:26 UTC a tab that still ran the build of 5 December saved Nilfgaard (bug reports VIT-AK0JE and
VIT-VFSAG). That build had never heard of the Gold Mine, the Aqueduct, the Temple and 16 other kinds of building, and held
at most 3,000 claims. It read the nation, left out what it did not know, and saved the rest: 49 buildings and the 33 oldest
claims were gone. The player saw towns on unclaimed land and no Gold Mines.

It was the third loss of this kind, after a Lunar Colony (`functions/space-keep.js`) and captured cities
(`functions/city-keep.js`), each put right for its own case. `bv` is the general answer.

## How it works

- `SAVE_BV` (`game/parts/js/0190-regions-after-load.js`) is a number that goes up by one whenever an older page would leave
  something out. Every nation the page reads or founds carries it as `bv`, in the shared half of the record.
- `functions/civic.js`, `buildBehind`, called for both ways of saving (`settleSave`): a page whose `bv` is lower than the
  record's is refused with `newer_map`. Every build since 19 November 2026 answers that by saving nothing more and
  loading the new build once the player is done typing (`src/shim.js`, `newerMap`).
- A page from before `bv` sends none: it does not know the field, so it keeps the number it read in the private half,
  which the server does not look at.
- The new page does not send what the old one left unsaved in the browser. That copy still has the old page's number
  (`buildOf`, `loadLocal`), so the first read (`connect`) takes the record and sets the copy aside in the account menu,
  as it does when another device saved since. "Keep this copy instead" is refused for it (`useUnsaved`).
- The server logs `old-page` with the account, the region and both numbers.

A page is refused only once a build that carries a higher `bv` has saved the nation. So a nation last saved before this
change went live is safe from the first time its player opens the game on the new build.

## When to raise SAVE_BV

By one, in the same pull request, when you add

- a kind of building, or raise `CLAIM_MAX`: `test/old-pages.test.mjs` fails until you do, and prints the line to add;
- anything else an older page would drop from a field it knows: a new kind of entry in a list that is checked on load, a
  longer list, a new value of a setting that falls back to the default. No test can see these.

Then run `node tools/build-civic.mjs`, which gives the server the number (`functions/civic-data.json`). A new top-level
field needs nothing: older pages keep it.

Never lower it. To take a build back, deploy the older one as it is: a page as new as the server is never refused
(`buildBehind` compares with the server's own number too), and it saves on over records with a higher number.

## Tests

`test/old-pages.test.mjs`, `test/first-read-own-save.test.mjs`, a save in `test/server-save.test.mjs`, and in a browser
`npm run test:old-pages`: this build's script without the Gold Mine and without `bv` plays the older tab.
