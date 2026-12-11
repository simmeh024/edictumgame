# What provincial leaders are called

11 December 2026. A player who had renamed their provinces Duchies asked to call the governors Duke and Duchess.
The owner picked ideas 1–10 of the list made for that ask. The other half of the same ask, suggested borders (ideas
11–18 and 21), is a separate PR: `docs/province-borders.md`.

Everything is in one section of `game/edictum.html`, starting at
`provinces: what their leaders are called (11 December 2026)` and ending at its `: end` marker, plus small edits where
the word Governor used to be written out.

## What the player sees

1. **Led by** (Customise → Provinces, under *Call them*): eighteen titles, or *Your own…*. Choosing a word for the
   divisions offers its own title once, in a line under the buttons ("Lead your duchies with dukes and duchesses as
   well?"), and changes nothing until the player says yes.
2. **Two forms.** Duke/Duchess, Count/Countess, Earl/Countess, Baron/Baroness, Margrave/Margravine, Count/Countess
   Palatine, Prince/Princess, Emir/Emira. The form is guessed from the leader's first name, and a switch on the
   leader's card in the division's panel changes it. Neutral titles (Governor, Prefect, Reeve…) have one form and no
   switch.
3. **A title of your own**, one or two forms, 2–24 letters each (Thane/Thaness, Lord Protector).
4. **One division's own title**: a select in the division's panel (*Title in Westmark*). The tables then name every
   leader with their title.
5. **Everywhere Governor was written**: the cards, the panel, the province table, other nations' pages, the hex line
   and Inspect, the bell, toasts, the Flock posts for a new or sacked governor, the help, and the edicts. The province
   edicts use `{GT}` (that division's title), `{GTL}` (lower case), `{GTP}`/`{GTPL}` (all of them, "Dukes and
   Duchesses"), `{GTO}` (the office: governorship, post or title) and `{GTXPL}` (an abolished title). The sacking
   edicts get `{SKTL}`, `{SKTPL}` and `{SKTO}` beside `{SKT}`. "a/an" before a title is fixed to suit.
6. **The formal style** on the card: "Her Grace Ada Drummond, Duchess of Westmark".
7. **The council follows the title**: noble titles bring a court (Chamberlain, Marshal, Steward), others keep the
   civil service (Treasurer, Constable, Planner). Customise has a *Councils* switch to choose either. Only the names
   change; the seats and their effects are the same.
8. **Nine more words for a division**: Earldoms, Marches, Baronies, Palatinates, Voivodeships, Emirates, Satrapies,
   Banates, Territories, each with its own default title.
9. **Three edicts**, drawn at random once a nation with two or more divisions has a noble title:
   - *Titles for Teapots* (abolish): leaders become governors again; titles for life and one division's own noble
     title go too, and so does a court chosen by hand. The old title is remembered.
   - *The Old Titles* (restore): only after an abolition; brings the old title back.
   - *For Life, Please*: one leader asks for the title for life. Granted, they are 10 points more loyal, cannot be
     replaced, dismissed or sacked by an edict, and their card says *For life*.
10. **Heirs**: under a noble title the first candidate to replace a leader takes their surname (or the last one to
    leave, if an acting leader holds the seat), with a chip *Heir of …*. Cosmetic only: same skills and traits as any
    candidate.

## The record

All optional; an absent field is the old behaviour, so existing players see no change.

| Field | Meaning |
| --- | --- |
| `prov.lt` | the nation's title key (`PRV_LT`), or `'x'` for one of the player's own; absent = Governor |
| `prov.lx` | the player's own title: `[one]` or `[male, female]` |
| `prov.cs` | `'c'` court or `'v'` civil service, only when it differs from the title's default |
| `prov.lto` | the noble title abolished by the edict, for the restoration |
| `l[].lt` | one division's own title key |
| `l[].pg` | the name of the last leader to leave, for an heir after an acting leader |
| `l[].g.x` | `'m'` or `'f'`, set by the switch on the card |
| `l[].g.h` | the leader this one is heir of |
| `l[].g.lf` | 1 when the title is held for life |

A `NORM_HOOKS` entry copies these back from the raw record after `prvNorm`, which drops fields it does not know, and
checks each one.

## Choices made without the owner

- **Nothing changes by itself.** A new word offers its title; it never switches it.
- **Edicts use title and full name** ("Duchess Ada Drummond"), not first names.
- **Ending a title for life** is possible from the panel, at a cost: that leader loses 20 loyalty, the others 4.
- **Abolishing** also clears titles for life and any one division's noble title; a title of the player's own is never
  abolished by an edict.
- **The admin ledger keeps the word Governor**, as do achievements, the menu blurb and the tutorial line.
- **Switching provinces on** still posts the Governor Flock line (no title has been chosen yet then).
- **"Deputy governor"** in the province-levy edict stays as written: a deputy is a civil servant whatever their
  superior is called. The same for "a very small governor" in the archipelago edict.
- **The three new edicts** are their own list, `PLT_ISSUES`, pushed after every other edict so no edict's number moves
  (`test/edict-order.test.mjs`), with its texts in the content file (`scripts/split-content.mjs`).
- **French**: the title words are in the French dictionary; the edict texts stay English like every other edict.

## Tests

- `test/province-titles.test.mjs` (first in `npm run test:fx`): the section in a stubbed context, the record, the
  fills, the edicts and where they are pushed.
- `test/province-titles.mjs` (browser suite `province-titles`, group 8): the running game in local mode, from
  Customise to the edicts.
- The order tests of the edicts pushed last (anthem, assembly summons, Bigger Hammer, canals, sieges, General Staff,
  Gerald, landing parties, Office, snail, South Reaches, sacking) now end with these three.
