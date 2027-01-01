# Observing a nation with its player's permission (1 January 2027)

A mentor, an ambassador or a moderator can look at a player's nation themselves, once the player says yes. They ask in
Messages; they look and change nothing; the player's letters stay closed. The owner's decisions (1 January 2027): a **No**
is only a no (no waiting period, so a mistake is put right by asking again), and the nation's **secrets stay hidden
unless the player allows them too**.

An admin's **View as player** (docs: the player page of the portal) asks nobody and is unchanged.

Server: `functions/looks.js` (ops on `civic`; no new Cloud Function). Game: `game/parts/js/2027-01-11-observe.js` and its
stylesheet; the tab itself is the player view of `0710-observer-mode.js` with `PV.look`, called `LOOK` in the code.

## For the two of them

1. In a one-to-one conversation with a player's nation, of any region, staff have **Ask to observe** beside the name. They
   may say what they want to look at (300 characters). Computer nations, offices and groups have no button.
2. The player gets a letter with a card (attachment `{k:'look', id, c}`: `id` the permission, `c` when it was asked): who
   asks and their role, what they would see, the tick **Show them my secret parts too**, and **Allow for a day**,
   **Allow for a week**, **No**. The asker's bell tells them the answer.
3. While it runs, the button reads **Observe**. It reloads the tab into the player's nation, with a bar that says until
   when, and the way back to the conversation.
4. The player's conversation shows who may look until when, whether the secret parts are open, when they last looked, and
   **Stop it now**. The asker can give it back. An open look closes by itself when it ends.

## What a look opens

`LOOK_PAGES` is the whole list; a page that is not in it stays closed, so a new page is closed until someone adds it.

| | Pages |
|---|---|
| Open | Nation, Map, Cities, Provinces, Edicts, Government, Trade, Exchange, Diplomacy, Research, Space, airports, the Museum, achievements, the rankings, the region and the world |
| Open unless the player classified the topic | Edicts, stories and the almanac (legislation), Cities, Provinces, Trade (trade, economy), the Exchange (economy, currency), Government (economy, cabinet), Space; the same topics on the Nation page |
| Open with the secret parts only | Intelligence, War, the classified topics, the army's figures anywhere |
| Never | Messages, every chat and board, the bell, Settings, Customise, the Shop, help requests, Par Pari, the staff's pages |

The Armed Forces pages of the Citadel Ares edition (28 February 2027) are in **Never** for now: `caForces` and `caLedger`
are read by their own player alone, and opening them needs a rule of its own.

Without the secret parts, the spies' work (`LOOK_SPY`: spy, intel, ifl, cvIn, cvEx, cvJ, mh) is taken out of the record
before the page reads it (`lookClean`), and the army and the classified topics show as they do to any other nation.

**What this protects, and what it does not.** `nations/` and `nationx/` are public data, as they are for every other
secret of the game (classified topics, the army). The permission decides what the game shows. Letters, settings and
purchases are different: `nationp/`, `letters/` and `shop/` are closed by the rules, whatever the page does, and the
observing tab never asks for them (`looking()` in `src/shim.js`).

Nothing can be done in the tab: it is the read-only player view, and the one call it may make besides reading is `lookOpen`.

## The record: `looks/{by~to}`

`{by, to, nm, r: 'mentor'|'amb'|'mod'|'admin', reg, tnm, st, t, at?, until?, sec?, n?, last?, eb?}`. Read by the two of
them, written by the server alone. One a pair, used again for the next request. `st`: `ask` → `yes` or `no`; `end` when
either of them ends it (`eb`); a `yes` past `until` counts as ended. `n` and `last` count the looks. `lookDay/{uid}`
counts the requests of the day. Both go with the account (`lookForget`, functions/accounts.js).

| Op | Who | Does |
|---|---|---|
| `lookAsk {to}` | staff | Asks. At most 10 a day; not when blocked, nor after ten letters in a row without an answer. Asking twice gives the same request. |
| `lookAnswer {by, ok, days, sec}` | the player asked | `days` 1 or 7; only `sec: true` opens the secret parts. |
| `lookEnd {id}` | either | Ends it, or takes the request back. |
| `lookOpen {to, still?}` | staff | Checks the role, a ban, a block and the time, on every opening and every five minutes of a look (`still`). |

A mentor who loses the role, or is banned or blocked, is out within five minutes; one the player stops is out at once.

## Tests

`test/observe-permission.test.mjs` (the ops), `test/observe-rules.test.mjs` (the rules), `test/observe-look-e2e.mjs`
(`npm run test:observe-look`: asking, a no, a yes, every open and closed page, stopping it, the secret parts).
