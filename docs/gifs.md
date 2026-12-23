# GIFs in the chats

Players add GIFs from GIPHY to their chat lines (7 December 2026). The owner asked "can we add giphy to the chat
somehow?" and chose "GIPHY, cached" from three options: GIPHY searched through our own server with a shared cache;
GIPHY searched straight from each browser; or Klipy, a smaller service. Tenor's API closed on 30 June 2026.

## What players get

- **GIF** in the + menu beside the writing box, with the script marks and, for an admin, a picture
  ([docs/region-chat.md](region-chat.md), "The + menu"), wherever a player can write: the region's chat, the World and Français
  tabs, and the alliance channel in the chat drawer. It shows only when an admin has switched GIFs on (`home/gifs`). It
  never shows for an observer or for a reader who may not write there. The alliance tab on the Diplomacy page still has
  plain words only, but it shows the GIFs posted from the drawer.
- **The GIPHY search** opens above the writing box:
  - It starts with what is trending. Typing at least two letters searches; it waits 0.45 s after the last key, and
    Enter searches at once. **More GIFs** loads the next page, three pages at most.
  - Each GIF is labelled with its title on GIPHY, minus GIPHY's "GIF by …" ending, for screen readers.
  - "Powered by GIPHY" shows at its foot, as GIPHY's terms ask.
  - Keys: Escape closes the search and not the drawer, whether the focus is in the search or in the writing box, and
    gives the focus back to the + button. Down
    goes from the words to the GIFs, the arrows walk the grid three to a row, and Up from the first row goes back to the
    words.
  - It closes when the tab changes or the drawer closes.
  - The page keeps the answers for ten minutes, so retyping the same words asks the server nothing.
- **Choosing a GIF sends it at once**, with the words in the box if there are any (a caption), else alone. A line
  carries either a picture (admins only) or a GIF, never both. A newcomer's question is words alone.
- **A line's GIF** is drawn from GIPHY's servers by its id: `https://media.giphy.com/media/<id>/200w.webp`, 240 × 200 at
  most (180 × 140 in the admin portal's log). The page sends no referrer. If GIPHY no longer has the GIF, its frame says
  "This GIF is no longer on GIPHY".
- **Answers** to a GIF line quote it with a small GIF mark, and the answering bar reads "GIF · <words>" or "A GIF".
  Reports of the line say "(a GIF)", and mention notices and pushes say "A GIF" when there are no words.
- **Settings › Chat › GIFs**, kept on the device (`edictum.gif.show`):
  - **Play them**, the default.
  - **Show a still picture; tap a GIF to play it** (`200w_s.gif`). This is the default where the device asks for
    reduced motion.
  - **Show nothing until I tap a GIF**: an empty frame of the GIF's size, and GIPHY is asked nothing until the tap.
  - In the last two modes a tap plays the GIF and another tap stops it.

## The admin's part (Admin portal › Region chats, owner only)

The **GIFs in the chats** card, below **To every region**, holds:

- the state: on with the key's last four characters, the rating and the date it was set; switched off with the key
  kept; or no key yet;
- a box for the GIPHY API key, and a rating choice (G, or PG);
- **Save** (labelled **Save and switch GIFs on** while GIFs are off), and **Switch GIFs off** while they are on.

`adminConsole` handles it with two admin-only ops in functions/admin.js:

- **gifCfg** returns `{on, has, tail, rating, at}`. The key itself is never returned.
- **gifKey** `{key?, rating?, off?}`:
  - A new key is tried once on GIPHY (`/v1/gifs/trending`, limit 1) before it is kept. A 401 or 403 is refused with
    "GIPHY did not accept that key". If GIPHY cannot be reached it says so, and a 429 is taken as a working key.
  - It writes `authConfig/giphy` `{key, rating, off, at, by}`, which only the server reads, and `home/gifs` `{on, at}`,
    which every game reads.
  - It writes `adminAudit` (`gifs_key`, `gifs_rating`, `gifs_off` or `gifs_on`) with the key's last four characters
    only.
  - Switching off keeps the key, so saving again with the box empty switches GIFs back on.
  - Each server instance re-reads the settings within a minute (the instance that saved, at once).

### Getting a key (owner, once)

1. Sign in at <https://developers.giphy.com> and choose **Create an API key**. Pick **API**, not SDK, and give it a
   name such as "Edictum".
2. Paste the key on Admin portal › Region chats › GIFs in the chats, choose G or PG, and press **Save and switch GIFs
   on**.
3. A new key is a beta key, limited to 100 calls an hour for the whole game. The cache makes that go far. For more,
   apply in GIPHY's dashboard for a production key, which GIPHY reviews; the review asks for the attribution, which the
   search has. Paste the production key the same way.

## How it works

The search runs on the server (functions/gifs.js, civic op `gifFind {q?, page?}`, paced in the civic pace as
`gf:<uid>`, 8 at once and then one every 2 s). The page never calls GIPHY's API, so the key stays on the server and
every player shares one cache.

- **The cache**, `gifs/cache/chat/{sha256 of the key}` `{k, r, more, t, exp}`. The cache key is
  `trend|q : rating : page : words`, with the words tidied by `gifQ`: NFKC, lower case, one space, 50 characters.
  - Trending is kept 1 hour and a search 24 hours. When GIPHY refuses (its hourly limit, 429) or does not answer within
    8 s, an older copy of the same search is used ("stale"); with none, the player sees "The GIF search is resting for
    a moment".
  - The documents sit under a `chat` collection, so the existing time-to-live policy (collection group `chat`, field
    `exp`) deletes them a day later. They have no `a` field, so the account and moderation clean-ups
    (`collectionGroup('chat').where('a', …)`) never see them.
- **What GIPHY is asked:** `/v1/gifs/search` or `/v1/gifs/trending` with `api_key`, `limit` 24, `offset` (24 × page),
  the rating, `bundle=messaging_non_clips`, and for a search `q` and `lang=en`. Nothing about the player goes with it.
- **The answer is trimmed** by `gifTrim` to `[{id, w, h, t}]` from `images.fixed_width`, and anything rated above the
  admin's rating is dropped (G takes g only, PG takes g and pg; PG-13 and R never show).
- **The player's record**, `gifPace/{uid}` `{p, s}`: the times of their searches in the last hour (60 at most, then
  "Search again in N minutes") and the ids of the last 300 GIFs the server showed them. Account deletion removes it
  (functions/accounts.js).
- **Posting:** `rcPost` (functions/regionchat.js) and `alPost` (functions/alliances.js) take `gf {id, w, h}`.
  - `gifIn` checks it: an id of 5–40 letters and digits, sizes 1–1000, else `gif_bad`.
  - Inside the post's transaction, `gifShown` checks that the server showed this player that GIF (`gifPace.s`), else
    `gif_unknown`. So nobody posts a GIF the rating filter would have hidden from them, or anything that is not a GIPHY
    GIF.
  - The line keeps `gf`, and an answer's quote keeps `gf: true`. The same GIF twice in a row counts as a repeat.
- **The game** (game/edictum.html, the "GIFs in the chats" block after the chat drawer's wrappers):
  - `gifBtnHTML` says whether GIFs show; `rgcAddHTML` draws the GIF item of the + menu inside `rgcFoot` (the foot's
    key changes when GIFs go on or off).
  - `gifOpen`, `gifMount`, `gifLoad`, `gifPaint` and `gifClose` run the search; `gifSend` sets `RGC.gfOut` and calls
    `rgcSend` or `rgcAllySend`, which read and clear it first.
  - `gifHTML` draws a line's GIF in the three Settings modes.
  - Wrappers on `rgcLineOf`, `rgcBody`, `acxLine`, `rgcFoot`, `rgcOpen` and `rgcSetPane`; direct edits in
    `alChannelHTML`, the alliance listener, `rgcAllyLines`, the pending line, `rgcQuote`, the answering bar,
    `rgcReport` and `acxLogHTML`.
  - `gifFlag` reads `home/gifs` when the drawer opens, at most once in two minutes.
  - The probe is `EDICTUM_PROBE.GIF`.
- **Rules** (firestore.rules): `gifs/**` and `gifPace/{uid}` are the server's alone; `authConfig/**` already was.
  `home/gifs` is public to read like the rest of `home/`, and written by the server only.
- **Security policy:** `img-src` already allows `https:`, and the search goes through the server, so `connect-src`
  needs nothing new.
- **Privacy:** src/privacy.html and src/privacidad.html, item `#gifs` and the paragraph on who processes data. Each
  browser fetches the GIFs it shows from GIPHY, which sees its IP address. Searches go through Edictum's server without
  the player.
- **Emulators:** `authConfig/giphy.base` may point GIPHY at `http://127.0.0.1:<port>`, and only when
  `FUNCTIONS_EMULATOR` is `true`. That is the tests' stand-in for GIPHY.

## Costs

The cost is about one small Firestore read and write per search (the cache, and `gifPace`), plus a read of `gifPace`
in each GIF post's transaction. GIPHY is free within its limits. GIF images come from GIPHY's servers, never through
Hosting.

## Tests

- `test/gifs.test.mjs` (in `test:fx`) covers:
  - `gifQ`, `gifIn`, `gifTrim` and `gifTitle`;
  - the cache (trending for an hour, a search for a day), the stale copy, `gif_busy`, the 60-an-hour limit, the pages,
    the emulator-only address and the minute's memo;
  - `gifShown`;
  - the wiring in civic, rcPost, alPost, admin, accounts, the rules, both privacy pages and the game;
  - the game's GIF block run on its own: the three modes, the button and its states, the wrappers, the Settings card
    and the admin card.
- `test/rules.test.mjs`: the key, the cache and `gifPace` are unreadable and unwritable; `home/gifs` is readable by
  anyone and written by the server only.
- `test/chat-gifs-e2e.mjs` (`npm run test:chat-gifs`, a CI browser suite) runs on the emulators with a stand-in GIPHY. It
  covers:
  - no key, no GIF and no + menu (the script button alone);
  - the + menu: its items, the keys, a click elsewhere, In your script, an admin's Picture, and a phone;
  - a refused key, then a good one (kept server-side and audited without the key);
  - trending (G only), words and More;
  - sending with words and alone;
  - another player's search answered from the cache, and the page never calling GIPHY's API;
  - Escape;
  - the answer's quote;
  - `gif_unknown` and `gif_bad`;
  - Settings' still and tap modes;
  - the admin's log;
  - switching off and back on;
  - a phone.
