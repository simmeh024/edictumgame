/* Deal cards, how many one side may send (#848; docs/ca-cards.md; ideas 403 and 446 in the private design document). No import, and
   nothing here reads or writes.

   What two nations in a war offer each other is a card in their war channel: the demands of a casus belli, a counter-offer to them,
   a ceasefire and the terms of a peace. Each side has one open card of a kind at most, and a new one takes the place of the old:
   the war keeps one offer of a ceasefire (functions/ca-cease-core.js co) and one of peace (functions/ca-peace-core.js po). And a side
   sends CARD_MAX in any CARD_SPAN of the region's own time, of all kinds together. An answer is no card, and nothing else ever holds
   one up: no slow mode and no mute (functions/ca-chan-mute.js) is read here or where a card is sent.

   On the war (caWars/{pair}): cd  when each side sent its last cards {[nation]: [t, …]}, those of the last span alone */
export const CARD_MAX = 3, CARD_SPAN = 3600000;

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const lately = (W, uid, now, span) => (plain(W) && plain(W.cd) && Array.isArray(W.cd[uid]) ? W.cd[uid] : []).filter(t => fin(t) && t > now - span);

/* until when nation uid has to wait before its next card, or 0. span: CARD_SPAN as it passes in the region */
export function cardWait(W, uid, now, span) {
  const l = lately(W, uid, now, span).sort((a, b) => a - b);
  return l.length < CARD_MAX ? 0 : l[l.length - CARD_MAX] + span;
}
/* the war once nation uid has sent one */
export const cardSent = (W, uid, now, span) => ({ ...W, cd: { ...(plain(W.cd) ? W.cd : {}), [uid]: [...lately(W, uid, now, span), now].slice(-CARD_MAX) } });
/* those of the casus belli a war began with (functions/ca-casus-core.js): the demands, and the counter-offer. → {cd}, or {} */
export function cardsOf(c) {
  const cd = { ...(c.nd !== true && Array.isArray(c.m) && c.m.length ? { [c.u]: [c.at] } : {}), ...(plain(c.o) && fin(c.o.at) ? { [c.d]: [c.o.at] } : {}) };
  return Object.keys(cd).length ? { cd } : {};
}
