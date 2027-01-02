# Coming back after an absence

Built 2 January 2027 from a support ticket of the day before: a nation that had been away 24 days came back in the middle of two
wars, and in its first seconds its game claimed land its enemies held and offered them peace by itself. Three faults, and one
rule that was not explained. Tested in `test/return-old-map.test.mjs` and `test/claim-times.test.mjs`. What becomes of the land
of a nation that stays away for good is in [fading.md](fading.md).

## The game waits for the server's map

A page opens on this browser's own copy of the region and is told of the changes a moment later. `worldHeardAt` is set by
either, so that the page can be drawn. What the game does for a player **by itself** waits for `landSure()`: the server's own
list of the region's nations is on the map (`worldSureAt`), as of this visit (`landSince`: the page opening, or the listeners
taken up again after a quiet spell), and so are the region's sieges (`wrHeard`), unless they cannot be read.

- **Land credits spent automatically** (`autoLandTry`, `claimAuto`). On the old copy the game planned 240 claims on hexes that
  other nations had taken since. Hexes a player picks by hand still wait for `landWait()` only, which gives up after 20 seconds.
- **The days without new attacks** for a nation that lost land while away (`n.grc`, three days). They were looked for at the
  first save, on a map with no loss on it, and not again.
- **War weariness** (below).

When nothing has come for ten seconds the region is read again, once a minute at most (`regionSince`). `returnTick` makes one
save as soon as the map is in, for a player back after 12 hours or more, so that nobody waits for it until they do something.

## War weariness after an absence

- It climbs from the day each war **began**, and falls 10 a day on the days before (`wwCarry`). Every day since the last save
  used to count as a day of war.
- An absence of 12 hours or more (`GRACE_AWAY`) brings it to **75** at most (`WW_BACK`), the days and the hexes lost together. At
  100 the government offers every enemy peace by itself, so nobody comes back to a peace made without them.
- The cap is not for a nation that stood at 75 or more when its player left: weariness then climbs as it always has. Without that
  exception a player who looks in once a day would never reach 100, and could fight for ever.

## The server's time of a claim

Two nations that claim one hex are put in order by the server's time of the save that first carried each claim
(`stamps/<region>/c<hex>/<player>`). A save writes 200 of these at most, so a claim past the 200th kept the time an earlier claim
of the same player had left there, that of a nation they had before included. `raceV` now sets aside a time more than a day
older than the claim itself: such a claim counts as one without a time, from its record's last save. The server refuses a save
from a clock more than a day ahead, so no true time is that old. The map is worked out from the records on every page, so hexes
that had gone to the wrong nation this way go back by themselves.

## An offer of peace

An offer cannot be refused: unanswered, it takes effect after a while ([fading.md](fading.md), the peace wait). Until then the
war goes on, and the side that was asked may still attack. The nation's page, the War page and the letter with the offer now say
so, with the truce that accepting brings (`peaceOpen`).
