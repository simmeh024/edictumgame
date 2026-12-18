# Colonies joined to the homeland: Dominions and incorporation

Asked by the owner on 18 December 2026, after the player valoria (Mistral Sea) wrote that their colonies on the same continent as their homeland had grown to where the two lands should meet, but the game would not join them, and merging the provinces did not help.

Before this build a colony joined the homeland only when its land touched the capital's land hex to hex (`lndGeo`: the colony's landing hex in the same `landPatches` patch as the capital). Two things kept valoria's colonies apart:

- A colony claims only within `LND_RULES.colReach` (8) hexes of where it landed, and round its cities. The last hexes between the colony and the homeland can lie outside every reach (the capital's 68, the homeland cities' 15 to 45, the colony's 8), so the colony could not claim its way across.
- Merging provinces only changes how the land is divided up; it never changes which land is joined.

Of 15 ideas the owner picked 5 (with four days in place of fourteen), 6, 7, 8, 10 and 12. Idea 9 (keeping the colony type's bonus after joining) was not picked, so a colony that joins the homeland loses it.

Code: `game/parts/js/2026-12-18-colony-union.js` (prefix `lnu`), styles in `game/parts/css/2026-12-18-colony-union.css`, a few lines in `1060-landing-parties-and-colonies.js` and `1080-world-assembly-council-in-the-portal.js`. Tests: `test/colony-union.test.mjs`.

## The ladder: Colony, Dominion, part of the homeland (6)

| Step | Needs | Costs | What changes |
| --- | --- | --- | --- |
| Colony | A landing | Its upkeep each day | As before |
| Dominion | A city of its own in the colony | 5 days of its full upkeep, once (`LND_UNION.dm`) | Upkeep halved (`dmUp` 0.5); keeps its type's bonus; marked **Dominion** on its card |
| Part of the homeland | 4 days a Dominion (`wait`); on the capital's landmass, or within `SEA_LINK` (12) hexes of water of the homeland | 3 days of its full upkeep (`inc`), by referendum or decree | No upkeep, no type bonus; slot freed; attacks from it count as from home; its Overseas Territory gets a homeland name |

The last step is called "part of the homeland" (incorporated), not "province", because the game's provinces are already the nation's divisions.

The steps cost at least 10 of each resource the colony's upkeep uses (`LND_UNION.min`). A Dominion's cost is worked out from the full upkeep (`lnuUpFull`), not the halved one.

A Dominion that lies too far across the sea can never join the homeland. It stays a Dominion, and the form says so before the player pays.

## Incorporation (5) and its two ways (7)

The **Make it a Dominion…** button changes to **Incorporate it…** once the colony is a Dominion. Like **The colony's future…**, it sits beside **Change its type** in all three places a colony shows (`cleBtn` is wrapped). It opens a form in the Map's Landing parties tool (`lnuForm`). The form shows the three steps, what the next one does, and why it cannot be taken yet when it can't.

- **A referendum** (`lnuVote`): the colonists vote for a day (`LND_UNION.vote`). The chance of a Yes is set when the vote begins: 30 + half the government's approval (`govApproval`), +10 on the capital's landmass, kept between 20% and 90%. The answer comes from a hash of the colony and the vote's start time (`lnuYes`), so a reload never re-rolls it. Yes makes the colony part of the homeland. After a No (`rfx`), the colony stays a Dominion and the next referendum waits 4 days (`again`). A decree is still allowed.
- **A decree** (`lnuDecree`): at once, for 4 mandate (`MD_COST.union`, kept off the Government page's list like the other hidden decree costs) and civil rights −1 (`decFx`). It counts as a decree (`gvDecree`).

Both ways cost the same 3 days of upkeep in resources.

### The edict: The Question of {COLONY}

`lnd-union` (in `LNU_ISSUES`, pushed after every older edict, so no edict number moves) comes due once, when the first Dominion may join the homeland. It is dated from when that Dominion's four days ended. It has three answers:

1. Put it to the colonists: civil rights +2, happiness +1, and a referendum begins (no resource cost).
2. Sign it today: political freedom +1, civil rights −1, and the Dominion is part of the homeland at once (no resource or mandate cost).
3. Not yet: economy +1; it stays a Dominion. The player may still use the form later.

The answers reach the game through an `lndInc` effect that the `applyEffects` wrapper takes out before applying the rest.

## Links: bridges and sea tunnels (8)

A finished bridge or sea tunnel of the nation's own (`n.infra`, kinds `bridge` and `tunnel`), in this region, with both ends held, joins the patches at its two ends (`lnuLinks`). A bridge whose span crosses land the nation doesn't hold is cut. The homeland's land (`hp`) starts from the capital's patch and the patches of incorporated colonies, and grows along those links. A colony in it is joined with `how` set to `'link'`. Chains work: a colony linked to an incorporated colony is joined too.

Roads and railways run only over the nation's own land (`mpLandPath`), so a road between a colony and the homeland means the land is joined already. Joint-venture tunnels are between two nations and do not count.

## What "joined" means in the code

`lndGeo` is wrapped (memo keyed on the base result, the colonies' incorporated flags and the active link ids). A colony whose land is in the homeland's land becomes `joined: true` with `how` (`'land'`, `'link'` or `'inc'`) and no cells of its own. Its cells leave `byCell`, so the war treats an attack from them as from home (`lndSourceCol`). `lndActive` leaves it out, so `lndEcon` charges no upkeep for it. The base memo key now also holds the new fields (`dm`, `inc`, `rf`, `rfx`, `ap`, `un`), so a changed colony is never read stale.

**Slots** (`lndSlots`): one, plus one for each colony held with a city of its own, joined or not, up to six. Before this build a joined colony's city stopped counting, so joining a colony took a slot away. Now incorporating one truly frees its slot for a new landing party. For a colony joined by land, a city counts only if it lies within the colony reach of the landing hex and was founded at or after the landing, so the homeland's own older cities don't count twice.

**Provinces**: `lndProvinceHome` renames an Overseas Territory seated on land that is now part of the homeland, by any of the three ways (`lndHomeAt`). Its history line says "is part of the homeland" for incorporated or linked land (`d` on the `lndj` record), and "joined to the homeland by land" as before.

## The union moment (10)

Each tick (`lndTick` wrapper, after the colonies' own work), in this order and one save at a time:

1. A referendum whose day is over is settled. If the colony was lost or joined meanwhile, the vote lapses quietly.
2. Colonies standing apart from the homeland are marked `ap` (once, silently, in one save).
3. A colony marked `ap` that is now joined (by land or link) and not yet celebrated gets its union: `un`, `uh`.

Incorporation is celebrated as it is done. The union (`lnuUnionInto`) writes a history line (`lndun`), a bell notice (Colonies), a Dispatch story (`DSP_LOG.lndun`), the tally `lnd:un` (achievement **One Nation**), and 5 land credits (`addBonusCredits`, within the credit cap) for each of the first 6 unions (`giftMax`). Colonies that joined by land before this build were never marked `ap`, so they get no late gift.

## Merging divisions (12)

The selected division's panel (`prvSide` wrapper) adds a **Colonies here** note after the merge controls when the division holds a colony not joined to the homeland. The note says that merging divisions does not join a colony, explains the three ways that do, and shows each colony's next-step button.

## Record fields (on each `n.cln` entry, kept by `lndCleanC`)

| Field | Meaning |
| --- | --- |
| `dm` | Made a Dominion at |
| `inc`, `ih` | Part of the homeland since; how (`ref` referendum, `dec` decree, `ed` the edict) |
| `rf`, `rp` | A referendum under way since; its odds in per cent (dropped once incorporated) |
| `rfx` | The last referendum said No at |
| `ap` | Once stood apart from the homeland (1) |
| `un`, `uh` | Union celebrated at; how (`land`, `link`, `inc`) |

Times before the colony's landing are dropped.

## History, bell and Dispatch

| Log key | Line | Bell | Dispatch |
| --- | --- | --- | --- |
| `lnddm` | X became a Dominion | Colonies | yes |
| `lndrf` | The colonists of X began voting | Colonies | no |
| `lndrn` | The colonists of X voted to stay a Dominion | Colonies | yes |
| `lndun` | By referendum, decree, link or land | Colonies | yes |

How to play (landing parties) has a paragraph on Dominions and the homeland.
