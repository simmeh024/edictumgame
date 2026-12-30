# Deal cards that always get through (Citadel Ares, R1 1e)

From [#848](https://github.com/simmeh024/edictumgame/issues/848) (ideas 403 and 446 in the private design document). Demands, a
counter-offer, a ceasefire and an offer of peace are cards in the two nations' war channel ([ca-channel.md](ca-channel.md)). Each
is answered there: accept it, refuse it, or make an offer of one's own. The server judges an answer, seals it and carries it out,
once. Dark until Citadel Ares 1 goes live: it works in the Forbidden Reach alone, and the ops also need the lever **Casus belli**
(`cb`) open.

Code:

- `functions/ca-card-core.js`: the limit on cards. `functions/ca-peace-core.js`: the rules of a peace by a card. Both are pure.
- `functions/ca-peace.js`: the civic op `caPeace`, the word to the other side, the Reach's scenario (`peaceFromNpc`), and what a
  peace's land deal does to it (`peaceKept`, `peaceBroken`).
- `functions/ca-chan-mute.js`: the civic op `caChanMute`.
- `game/parts/js/2027-01-03-ca-cards.js`: an offer of peace laid over the records (`pairWar`), the war box's buttons, the notices
  and the mute button. `game/lazy/cacards.js`: the form that offers peace, and the question before one is taken.
- `game/lazy/cachan.js`: the cards and their buttons.

## The four cards

| Card | Who answers | Accept | Refuse | An offer of one's own |
|---|---|---|---|---|
| Demands (`open`) | the side they were sent to | gives in, in the form of [#842](ca-casus.md) | says so, and no more: the time to answer runs on, and they can still be met until the war ends | its one counter-offer, before that time is up |
| Counter-offer (`offer`) | the side that sent the casus belli | takes it | it is gone, what was set aside for it goes back, and there is no second one | none: the demands stand |
| Ceasefire (`cfo`) | the other side | it holds at once ([ca-ceasefires.md](ca-ceasefires.md)) | it is gone | another, which takes its place |
| Peace (`pco`) | the other side | the war is over at once | it is gone | another, which takes its place |

Whoever made the offer has *Change it…* and *Take it back* there for the last two. The same buttons are in the war box and the war
office. A card about land of the reader's own, or a form with choices, opens a window first, over the chat drawer.

## Limits

- **One open card of a kind for each side.** A new one takes the place of the old, and of the other side's of that kind.
- **Three cards an hour for each side** (`CARD_MAX`, `CARD_SPAN`), of the region's own time, all kinds together, in one war. The
  demands and a counter-offer count too. A fourth is refused with the time from which it can go (`ca_cf_many`, `ca_pc_many`,
  `until`). An answer, a refusal and taking one back count for nothing.
- `cease.offer` ([ca-ceasefires.md](ca-ceasefires.md)) still sets how long a ceasefire's offer stands. Its wait before the next one
  counts once none of that side's stands: after a refusal, or after taking it back.

## Nothing holds a card up

- A deadline is judged by when the server received the answer: `civic` notes the time before it does anything else. An answer
  sent in time is not late because the server was slow.
- The ops read no slow mode, no mute and no chat setting. A guest may offer and answer, and so may a nation that is hidden while
  it is under moderation: nobody is kept from a peace.
- **The defender may mute the channel** (`caChanMute {c, on}`). It is kept on its own copy (`mu`), so it holds on every device, and
  the other side is not told. The lines of a muted channel are no longer news; its cards still are, and still come as a notice, a
  push message and a letter.

## Peace by a card

`civic({op: 'caPeace', d, a, g?, k?, cv?, t?})` → `{ok, war, dup?}`. `d` is the other nation; `a` is `offer`, `take` or `off` (the
offer made at `t`; `off` refuses the other's, or takes back one's own).

In a war the server keeps ([ca-wars.md](ca-wars.md)) every button that offers peace or accepts it goes this way. Any other war, and
an offer that stands in a record alone, from a page of before this, goes by the two records as it always has.

- **The terms.** Each side keeps the land it holds, but for the hexes the offer names: `g`, those the offering side hands over, and
  `k`, those it asks for. At most `PEACE_HEX_MAX` together. The page offers the land each of the two took from the other.
- **Taken,** the war is over in that one transaction: the peace (`terms`), sealed in both ledgers, the truce, both channels'
  end, and the divisions called home. The same answer sent again changes nothing and is answered as the first was (`dup`).
- **Left unanswered,** an offer that asks for no land takes effect by itself after the wait of the side that owes the answer
  (`peaceWaitMs`), as it always has. Until then the side that made it holds its fire. An offer that asks for land never takes effect
  by itself: it lapses after `PEACE_ASK` hours of the region's time, and the war goes on until it is taken.
- **The land** goes by one land deal, `land/{who offered it}_{casus belli}p`, marked with the pair (`pw`). Both games hand their
  hexes over by themselves ([land.md](land.md)); a hex its side holds no longer is passed over. A hex promised in another open deal
  can be neither offered nor accepted (`ca_pc_twice`). Not handed over within three real days, the deal is called off, what was
  handed over goes back, and the truce falls (`brk`).
- **A computer nation** in the Reach takes any peace at once, hands over no land, and does not sign while its own land is held. The
  scenario **Offer me peace** has one offer it ([forbidden-reach.md](forbidden-reach.md) › 13).

It is kept on the war, `caWars/{a~b}`: `po` what is offered, `pr` the last one refused, `cd` when each side sent its last cards;
and on the peace `pc`: `by` who offered it, `ok` who took it (none: it took effect by itself), `ot` when it was offered, `g` and `k`,
`l` its land deal and `lk` when that was handed over.

| Code | When |
|---|---|
| `ca_pc_war` | the two are not at war any more |
| `ca_pc_none` | the offer does not stand any more: refused, replaced, taken back or lapsed |
| `ca_pc_many` | a fourth card within the hour |
| `ca_pc_twice` | a hex is promised in another open deal |
| `ca_pc_npc` | land asked of a computer nation |

## Tests

- `test/ca-cards.test.mjs` (in `test:fx`): the limits; peace offered, replaced, refused, taken back and taken, carried out exactly
  once; its land; demands and counter-offers refused; the mute; the scenario; the gate, with real regions unchanged.
- `test/ca-cards-page.test.mjs` (in `test:fx`): the page against the server's rules; the form, the notices, the sealed card.
- `test/ca-channel-page.test.mjs` (in `test:fx`): each card's buttons, for each side.
- `test/ca-channel-e2e.mjs` (`npm run test:ca-channel`), in a real game page in the Reach, with the neighbour's own account
  answering: offers refused on their cards, peace offered and accepted twice at once, the hex handed back, the mute.
