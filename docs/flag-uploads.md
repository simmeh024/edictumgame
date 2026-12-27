# Flag Studio uploads

A player puts a picture of their own on their flag, from the Flag Studio's **Upload** tab (6 December 2026). Everyone
sees it as soon as the flag is saved; an admin or a moderator looks at every upload afterwards on the portal's **Flag
uploads** page, marks it seen, or removes it, and a removed picture comes off every flag.

## What players get

- **The Upload tab** (after Words). Two choices for where the picture goes: **Cover the whole flag** (the default: the
  picture fills the flag and the edges that do not fit are cropped) or **As an emblem** (whole, in the middle, about
  half the flag's height). Then **Choose a picture**, or drop one on the box: a PNG, JPEG, WebP or GIF (AVIF and BMP
  where the browser reads them) of up to 25 MB. An SVG is refused.
- **Made smaller without losing quality** (`fuShrink`). The browser draws the picture anew on a canvas, so nothing a
  camera wrote into the file goes with it (the place a photo was taken included), at most 2048 pixels on its long side
  (more than any flag, share size or export shows; a smaller picture keeps its own size, never enlarged). It keeps the
  smaller of a PNG and a lossless WebP that fits 740 KB, each read back first to check it gives exactly the pixels
  drawn. Only a photograph too detailed for that goes as a WebP at 95% quality (then 92%, 90%; a JPEG where the browser
  writes no WebP and nothing is see-through), and only if even that does not fit is it drawn smaller, never under 1024
  pixels. The tab then says what was kept: "900 × 600 pixels, 41 KB (from 1.2 MB), kept pixel for pixel".
- **A layer of its own.** The picture becomes a layer (`{k: 'img', u: <id>}`) in front of the rest: moved, sized,
  turned, mirrored, made see-through, hidden, locked and grouped like any other layer. The inspector adds **Fill the
  box** or **Fit inside**. The tab lists the pictures on the flag with **Place it** (selects the layer) and **Take it
  off**. A picture comes only from an upload: the add buttons make none, and a pasted or edited layer must name an
  upload id (`fglNorm`).
- **Everywhere the flag shows.** Pages draw it from `/fu/<id>`. Where a flag becomes a picture (PNG export, share
  sizes, the map's flags, the identity card, the poster, the office), an SVG drawn on a canvas cannot load an address,
  so the game fetches the picture first and writes it into the SVG as a data URL (`fuIn`, `fuReady`); the map redraws
  when one arrives. A removed picture draws as nothing.
- **Limits.** One upload each 15 seconds, 12 in any 24 hours (4 for a guest, with a nudge to link a sign-in); the civic
  pace allows four tries in a row, then one each 15 seconds. The same picture uploaded again by the same player is the
  upload they made before. A picture a moderator removed cannot be uploaded again, by anyone. A nation needs to be
  founded, not banned, not under moderation and not in a closed region. An alliance's banner takes no upload.
- **Removed.** When the uploader next opens the Studio (or saves), a picture a moderator removed comes off their flag,
  the flag is saved without it, and a notice says so (`fuCheckMine`).

## Staff: the Flag uploads page

In the portal's Moderation group, for admins and moderators alike (moderator preview: read-only). The menu counts the
new uploads, and Needs attention has a row for them.

- A counter: new, seen, removed, and uploaded in all.
- Filters: **New** (the default: no one of the staff has looked yet), **Seen**, **Removed**, **All**; 60 a page,
  newest first, with **Show older uploads**.
- Each upload: the picture (opens full size), the nation and region at upload time, guest or not, its size in pixels
  and bytes and its kind, and who saw or removed it. **Mark as seen**, **Back to new**, **Inspect player**, **Remove**.
- **Remove** asks for a reason (kept with the record and in the audit log) and to confirm. The picture's bytes are
  deleted at once: `/fu/<id>` answers 404, every flag that shows it draws nothing. Browsers or Hosting's cache that
  already have it keep it for an hour; for a week after that they may show it once more while they ask again, and then
  no longer (`stale-while-revalidate`, `fuHeaders` in functions/flagup-rules.js). Its hash stays, so the same picture cannot come back.
- **Mark all N as seen**: every new upload up to the newest the page showed, 400 at a time.
- A nation an admin removes or bans has its uploads removed with it (`fuStrike`); an account deleted takes its uploads
  with it (`fuForget`).

## Server

- `functions/flagup-rules.js`: the pure rules (kinds, sizes, pacing, headers, rows), shared with the tests.
- `functions/flagup.js`: civic op `fuUp`; admin ops `flagUps` (list, counts) and `flagUp` (`seen`, `new`, `remove`,
  `allSeen`) in `adminConsole`, open to the moderator claim; `fuServe` for `GET`/`HEAD /fu/<id>`, through the
  project's one public HTTP function (`paddle`, functions/shop.js; firebase.json rewrites `/fu/**` there), because a
  new function fails the CI deploy (Cloud Run IAM).
- The server takes only a data URL of a PNG, JPEG or WebP of at most 750 KB, 1–4096 pixels a side, whose first bytes
  are that kind, and keeps the bytes as they are. A served picture goes with `Content-Security-Policy: default-src
  'none'; sandbox`, `nosniff`, its own type, an ETag (304 while it stands), and an hour of cache; a missing one with
  five minutes.

| Collection | Fields | Read by |
|---|---|---|
| `flagUp/{id}` | `a` uploader, `nm` nation, `reg` region, `k` kind, `w` `h` pixels, `sz` bytes, `hs` hash, `t` time, `st` new/seen/gone, `g` guest, `sb` `sat` seen by/at, `gby` `gt` `why` removed by/at/why | staff, and its uploader |
| `flagImg/{id}` | `a`, `d` the bytes, `k`, `t` (not indexed) | no client: served by `fuServe` |
| `fuPace/{uid}` | `p` times of the last day's uploads | no client |

No client writes any of them (firestore.rules). Index: `flagUp` (`st` ascending, `t` descending).

## Tests

- `test/flag-upload.test.mjs` (in `npm run test:fx`): the rules, the picture layer, the inlining, the rules file.
- `test/flag-upload-ops.test.mjs` (`npm run test:flagup`, emulators): upload, serve, 304, dedupe, refusals, pacing,
  the portal's list, seen, remove, every new one seen, a removed nation's uploads.
- `test/flag-upload.mjs` (`npm run test:flag-upload`, a CI browser suite): the Upload tab, pixel-for-pixel compression, a
  big photograph made smaller, the layer, a flag made into an image, the PNG export, refusals, saving, and the portal
  page for an admin and a moderator.
