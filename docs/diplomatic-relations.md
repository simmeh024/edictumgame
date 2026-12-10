# Diplomatic Relations

*Empires have borders. Diplomacy does not.*

Added 10 December 2026, live for every player from the first deploy (no dark launch). Alliances of the **same type**, in
any eligible region, establish permanent diplomatic relationships with each other: a shared channel, a shared forum,
joint pinned messages and joint communiques, with a public record on both alliances' pages. Diplomatic relations are
social and cooperative only. They give no military access, resources, bonuses, shared treasury or trade advantage, and
they change no pact or rivalry.

The server is `functions/diplomacy.js` (civic ops `fa*`, the admin console's `faAdmin`) with its pure rules in
`functions/diplomacy-rules.js`. The game's part is one block of `game/edictum.html` ("Diplomatic Relations (10
December 2026)"), its admin page right after it, and its styles at the end of the head's `<style>`.

## The rules

- **Same type only.** A defence pact relates to defence pacts, a trade bloc to trade blocs, and so on. The directory
  shows every type, but only the alliance's own can be asked: *Diplomatic relations cannot be established between
  alliances of different types.*
- **One relationship per region, for each alliance**, the alliance's own region included, enforced on both sides. An
  alliance's slots are its own record's `dp {region: rid}`. If Alliance A (Meridian) holds relations with Alliance B
  (Northlands), A has no free slot in the Northlands and B none in Meridian. *Your alliance already maintains diplomatic
  relations in this region.* There is no limit beyond the number of regions.
- **Who takes part.** Any alliance the server keeps, in a region that is one of the game's and open (an admin can let
  a restricted region in, `faCfg.inc`, or leave an open one out, `faCfg.ex`), with at least one member and a member who
  played in the last 10 days (`faActive`). Never with itself. Not from the Forbidden Reach.
- **Who speaks for an alliance.** Its leader and its **Diplomatic Officer** (office `d`) ask for, answer and withdraw
  requests, pin and unpin, moderate the shared forum and draft, approve and publish communiques. The Second acts for a
  leader away 3 days (`AL_SECOND_ACTS`), as it does elsewhere. **Only the leader** (or that Second) severs relations.
- **No reservation.** A request reserves no slot. When one is accepted, the server checks both alliances, both types
  and both slots again inside the same transaction; if a slot is taken by then the answer is refused with the reason,
  the request stays open and its sender is told (`e: 'slot'`).

## The Diplomatic Officer

A new office in every type (`AL_OFFICES` gains `'d'`, one seat at every level, duty `dip`): Legate (defence pact),
Consul (trade bloc), Emissary (cultural union), Attaché (research accord); the leader may rename it in the charter like
any office. It is named and removed from a member's row like the others, and shown wherever offices are: the members'
list, the alliance's public page, the directory, a relationship's page and, as a star beside the name, every line and
post a representative writes in a diplomatic channel or forum (`ro: 'ld' | 'd'`). Its appointment goes into the public
history (`k: 'officer'`).

## Requests

`faReq {aid, to, x?}` (x: up to 600 characters). Refused, each with its reason: different types, itself, a region not
taking part, an inactive alliance, a slot taken on either side, relations already in force, a request already open
between the two, a request declined or cancelled less than 7 days ago (`faPair.nd`), more than 6 waiting from the
alliance or 10 sent today. A request when the other alliance has already asked accepts theirs instead.

The leader and Diplomatic Officer of the other alliance are told on the bell and in an official letter from the
**Foreign Office** (`OFFICES['office-foreign']`). `faAnswer {q, yes}` accepts or declines; `faCancel {q}` withdraws.
The same person cannot sign for both sides. `faPair/{k}` (the sorted pair of alliance ids) is read and written by every
request, answer and ending, so two answers at once cannot both establish a relationship, and a pair never holds two.

Accepted: one transaction writes the relationship (`faRel/{rid}`), its shared record (`priv/s`) with the forum's six
categories (General Diplomacy, Treaties and Agreements, International Cooperation, Cultural Exchange, International
Summits, Events and Competitions), both slots, both alliances' logs (`faon`, which every member's news and bell show), a
line in the new channel, the public history, the audit and both signers' achievement record (`faCred`).

## Together

- **The channel**: `faPost {rid, x?, gf?, mn?, rk?}`. In the chat drawer's **Diplomacy** category (one channel for each
  relationship, `fa-<rid>`), on the relationship's page, with reactions (the chat's first eight), GIFs, @mentions of
  members of both alliances, reporting, blocking, deletion (the writer, or either side's representatives) and the region
  chat's silencing. 4 seconds between lines, 60 an hour. Unread counts come from `priv/s.mc` against what this browser
  read.
- **The forum**: `faTopic`, `faReply`, `faFollow` (replies to a followed topic reach the bell), `faFReact`, `faMod`
  (pin, lock, move, delete) and `faCats` (add, rename, remove categories, 12 at most). Never public: topics and replies
  live under the relationship, never in a collection called `posts`.
- **Pinned messages**: `faPin`, five at most, shared by both alliances, each saying who wrote it and who pinned it.
- **Joint communiques**: `faCq {act: draft | edit | submit | approve | reject | withdraw | publish}`, from ten
  templates (Declaration of Friendship, Treaty of Mutual Understanding, Cultural Cooperation Agreement, Declaration of
  Neutrality, International Summit Announcement, Joint Declaration, Formal Protest, Scientific Cooperation Agreement,
  Sporting Cooperation Agreement, or the alliances' own words). Draft, submitted, approved by both (each approval is of
  one version; any edit asks for both again), published. A published communique is public for good (`faCq/{cid}`), on
  both alliances' pages and in their news; it may supersede an earlier one. The same words cannot be published twice
  between the same alliances. Roleplay only: nothing else in the game reads them.
- **What waits**: since 11 December 2026 each step of a communique keeps, on the shared record, which alliance's
  approval it waits for (`priv/s.aw`, a list of `{a: alliance, c: communique}`, forty at most). A submitted
  communique waits on the alliances that have not approved its present words; a draft, an approved one and a closed
  one wait on no one. A representative's game counts those of the alliances it speaks for (`faWaitCount`), with the
  requests for relations it has to answer, on the menu's Diplomacy ball, on the Foreign Affairs tab and its Alliance
  group, and in **Waiting for you**, whose button opens the first relationship's communiques.

## The record

- **Public**: the relationship itself (`faRel`, names and banners as they were), published communiques (`faCq`) and the
  history (`faHist`: established, ended and why, communiques, anniversaries, officers, suspensions). Both alliances'
  public pages show their relations, communiques and history; an alliance of another region opens on a page drawn from
  its public record.
- **Private**: the audit (`faAudit`): every request, answer, ending, pin, deletion, moderation and communique step, with
  who and in which office. Read through `faAudit {aid}` by the leader, the Diplomatic Officer and the Second, and by
  admins.

## Endings

- **Severed** (`faSever {aid, rid, why?}`): by the leader. Both slots are freed at once; the channel, forum and
  communiques stay readable to both alliances' members as an archive (read-only); both alliances are told. Relations can
  be established again as a new relationship, which links the old one (`pv`).
- **Alliance type incompatibility.** A type change (`alEdit` for a lone member, or a vote that passes) ends every
  relationship of the alliance in the same transaction (`faTypeRead`/`faTypeApply`); the charter warns before saving,
  naming each partner.
- **Dissolved, merged, gone.** A dissolved alliance's relationships end (`disband`); the alliance absorbed in a merger
  ends its own (`merge`, the one kept keeps its own); an alliance that is gone in some other way is found by the daily
  sweep (`faTick`, `gone`).
- **By the Edictum team** (`admin`), or **suspended** and **restored** (a suspended relationship keeps its slots and can
  be read, and nothing new is written).

Anniversaries at 7, 30, 100, 180 and 365 days, then every year, are marked once by `faTick` (asked when a member opens
Foreign Affairs, at most hourly for each alliance): a line in the channel, both alliances' news and the history.

## Achievements

Category Diplomacy. Counted from what the server keeps for the player (`faCred`: each pair once, however often it is
made again), the alliance's slots, and relationships still in force.

| Name | Tier | What |
|---|---|---|
| A Hand Extended | bronze | sign for your alliance when relations are established |
| Across the Waters | silver | relations with an alliance of another region |
| The Diplomatic Corps | silver | sign as Diplomatic Officer |
| Beyond Borders | silver | belong to an alliance with relations in 3 regions |
| The International Community | gold | 5 regions |
| Pax per Verba | silver | sign a published joint communique |
| The Pen Is Mightier | silver | 10 substantial forum posts (40 characters or more) on 3 different days |
| The Art of Negotiation | gold | sign for 5 different relationships |
| A Friendship That Endures | bronze | relations that lasted 30 days |
| A Century of Friendship | silver | 100 days |
| Old Friends Abroad | gold | a full year (the spec's "Old Friends": that name belongs to staying 100 days in an alliance) |
| The World Is Our Neighbour | silver | speak for an alliance with relations in 10 regions |
| The World at Our Table | gold | 15 regions |
| The Grand Diplomat | gold | 20 regions |

## The switch, and the admin page

Live with no document. `faCfg/main.mode` is `'on'` (the default), `'staff'` (admins, moderators and the players in
`tst` only) or `'off'`; closed, every relationship and archive is kept and nothing new can be asked for or written.
`inc` and `ex` let a region in or leave it out. All of it is on the admin portal's **Diplomatic relations** page
(admins only), which also lists, searches and filters every relationship, inspects one (its channel, forum,
communiques and requests, each post removable; every inspection is in the admin audit log as `fa_read`), suspends,
restores or ends it with a reason, reads its audit, runs the consistency check (orphans, slots missing or stale, type
mismatches, pair records) and repairs it, hides a published communique from the public pages, and shows the analytics
(requests sent, accepted, declined; relationships by type, within and across regions, average length; participation
and retention). Moderators judge reported diplomatic posts in the Reports queue (`fa:`, `fat:`, `far:`, `facq:`).

## Accounts, privacy

Deleting an account removes its lines, topics, replies, reactions and records (`faForget`, the collection-group sweep
of `chat`), and leaves the signatures of communiques both alliances published, which are a public act of the alliance.
A player who leaves an alliance stops reading its relationships at once (the rules read membership).

## Tests

- `node --test test/fa-client.test.mjs` (in `test:fx`): the game's tables match the server's, where everything is wired.
- `npm run test:civic` runs `test/fa-relations.test.mjs` on the emulators: requests, slots, same type, races, the
  channel and forum, communiques, endings, type changes, mergers, the admin page's ops and the switch.
- `npm run test:rules` runs `test/fa-rules.test.mjs`: who reads what, and that no client writes anything.
- `npm run test:foreign-affairs` (`test/fa-relations-e2e.mjs`) plays it in the browser: the directory, a request and
  its acceptance, the channel on the page and in the chat drawer, the forum, a communique to publication, the public page,
  the admin page, a phone's width and severing.
- `test/alliances.test.mjs` checks the Diplomatic Officer's titles and seats match between the game and the server.
