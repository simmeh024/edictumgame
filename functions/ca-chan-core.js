/* The war channel: what it holds and who hears what (#847; docs/ca-channel.md; ideas 401, 402, 404, 412, 414 and 446 in the
   private design document). Pure: no import, no clock, no Firebase. functions/ca-chan.js writes what comes out of here.

   A channel opens between two nations with a casus belli, or with a war begun without one, and goes on until there is peace. It
   is a page of lines each of them keeps for itself: every line is written once for each nation that hears it, into that nation's
   own documents, and holds only what CHAN_LINES lists for its kind. So no nation's copy ever holds what it does not know. Nobody
   writes in it: the game does, and there is no field for a player's words.

   Two kinds of document, in the private collections of a nation (functions/ca-forces.js FORCE_KINDS):
     chn/{casus belli}  the channel itself (chanHead): {c, a, an, d, dn, s, nd?, at, w, aw?, st, wt?, j?, ed?, lf?, exp?}
                          c            its casus belli's id, which is the channel's
                          a, d         who sent the casus belli and to whom, with their names as they were
                          s            whose side this nation is on: a or d
                          at           when it opened
                          w, aw        when the first attack can come at the earliest; aw: that is the latest it can be, as the
                                       other side has not opened the game since
                          st           cas: a casus belli and no war yet; war; end: over, and read only
                          wt           when the war began
                          j            who joined it: {uid: {nm, s, t, x?}}, on whose side, since when, and when it left again
                          ed           how it ended: {t, w} (CHAN_ENDS)
                          lf           when this nation itself left a war it had joined: its copy is read only since
                          mu           true while this nation, the one attacked, has it muted (#848, functions/ca-chan-mute.js)
                          exp          when Firestore deletes it, CHAN_DAYS after its end
     chl/{id}           a line: {c, k, at, …, exp}: the channel, the kind, when it happened, and that kind's fields

   Who hears a line (to):
     two   the two nations whose channel it is
     all   those two, and every nation that joined and has not left: what the whole region may see too (the map, the wars)
     own   one nation alone, or each of the two its own version: battles, and marches seen */

export const CHAN_KIND = 'chn', LINE_KIND = 'chl';
/* how long a line is kept, and a channel after its end: as long as the battle reports its lines open (functions/ca-report-core.js
   REPORT_DAYS) */
export const CHAN_DAYS = 90;

/* the lines that are a deal card while what they offer stands (#848): a muted channel still counts these */
export const CHAN_CARDS = Object.freeze(['open', 'offer', 'cfo', 'pco']);

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const uidOk = u => typeof u === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(u);
const idOk = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(x);
const timeOk = t => typeof t === 'number' && Number.isFinite(t) && t > 0;
const text = v => (typeof v === 'string' ? v.trim().slice(0, 80) : '');
/* a nation the game plays reads nothing */
export const chanReads = u => uidOk(u) && !u.startsWith('npc-');

/* how a field is held: what it may be, or undefined, and then the line goes without it */
const T = Object.freeze({
  uid: v => (uidOk(v) ? v : undefined),
  id: v => (idOk(v) ? v : undefined),
  hex: v => (Number.isInteger(v) && v >= 0 ? v : undefined),
  time: v => (timeOk(v) ? v : undefined),
  num: v => (Number.isInteger(v) && v >= 0 ? v : undefined),
  yes: v => (v === true ? true : undefined),
  won: v => (typeof v === 'boolean' ? v : undefined),
  side: v => (v === 'a' || v === 'd' ? v : undefined),
  /* a name the game keeps: a nation's, a base's */
  name: v => text(v) || undefined,
  how: v => (typeof v === 'string' && /^[a-z]{2,10}$/.test(v) ? v : undefined),
});
const line = (to, f) => Object.freeze({ to, f: Object.freeze(f) });
/* the kinds of line: who hears one, and every field it may hold. A field that is not here reaches nobody */
export const CHAN_LINES = Object.freeze({
  /* the channel opens: by sent the casus belli, or began the war without one (nd), or to stand by its ally al (#850) */
  open: line('two', { by: 'uid', nd: 'yes', al: 'name' }),
  /* the demands refused; a counter-offer to them, and that refused (#848) */
  no: line('two', { by: 'uid' }),
  offer: line('two', { by: 'uid' }),
  ofr: line('two', { by: 'uid' }),
  /* what was settled was not handed over by by: the casus belli stands again, and the channel with it */
  broke: line('two', { by: 'uid' }),
  war: line('all', { by: 'uid' }),
  /* a battle, as one of its two sides may know it: b its report, h the hex, as this side attacked (a) or defended (d), w it won,
     fs the final storm of a siege */
  battle: line('own', { b: 'id', h: 'hex', as: 'side', w: 'won', fs: 'yes' }),
  /* the land of a hex passed to by */
  hex: line('all', { h: 'hex', by: 'uid' }),
  /* a base besieged by by, and how that ended (functions/ca-siege-core.js SIEGE_ENDS) */
  siege: line('two', { h: 'hex', by: 'uid', nm: 'name' }),
  lift: line('two', { h: 'hex', by: 'uid', nm: 'name', how: 'how' }),
  /* a march of by, seen by the nation it is coming to: m the warning that says when it is there (caForces/{uid}/wrn/{m}) */
  seen: line('own', { m: 'id', h: 'hex', by: 'uid' }),
  /* a ceasefire: offered for n days, refused, begun until x, and ended early */
  cfo: line('two', { by: 'uid', n: 'num' }),
  cfr: line('two', { by: 'uid' }),
  cf: line('all', { x: 'time' }),
  cfe: line('all', { by: 'uid', x: 'time' }),
  /* peace offered (#848): g how many hexes by hands over itself, q how many it asks for; and refused */
  pco: line('two', { by: 'uid', g: 'num', q: 'num' }),
  pcr: line('two', { by: 'uid' }),
  /* a nation joins the war on side s, or leaves it */
  join: line('all', { who: 'uid', nm: 'name', s: 'side' }),
  left: line('all', { who: 'uid', nm: 'name' }),
  /* over: w is one of CHAN_ENDS; o: by the counter-offer */
  end: line('all', { w: 'how', o: 'yes' }),
});
/* how a channel ends: the ends of a war (functions/ca-war-core.js WAR_ENDS), and of a casus belli that led to none: settled
   (gave), or run out (lapse); void: a nation of the two is gone, or the feature was closed */
export const CHAN_ENDS = Object.freeze(['held', 'give', 'idle', 'max', 'terms', 'surr', 'gave', 'lapse', 'void']);

/* one line of kind k from what the server knows (src): only the fields its kind lists, each held to what it may be */
export function chanLine(k, src) {
  if (!Object.prototype.hasOwnProperty.call(CHAN_LINES, k)) throw new Error('no such line of a war channel: ' + k);
  const out = { k }, s = plain(src) ? src : {};
  for (const [f, t] of Object.entries(CHAN_LINES[k].f)) { const v = T[t](s[f]); if (v !== undefined) out[f] = v; }
  return out;
}

/* a channel (C) from its casus belli (functions/ca-casus-core.js), or from its war (functions/ca-war-core.js), which knows who
   joined: {c, a, an, d, dn, jn} */
export const chanOf = x => (plain(x) ? (typeof x.u === 'string' ? { c: x.id, a: x.u, an: x.un, d: x.d, dn: x.dn, jn: {} } : { c: x.c, a: x.a, an: x.an, d: x.d, dn: x.dn, jn: plain(x.jn) ? x.jn : {} }) : null);
/* those of its nations that hear a line for `to`, computer nations left out */
export function chanHears(C, to) {
  const joined = to === 'all' ? Object.keys(C.jn).filter(u => plain(C.jn[u]) && !C.jn[u].x && u !== C.a && u !== C.d) : [];
  return [C.a, C.d, ...joined].filter(chanReads);
}
/* what happened, told to each that hears it → [{u, l}]. src: what the server knows of it; for a line of kind own, by the nation it
   is for: {uid: src}, and nobody else hears of it */
export function chanTell(C, k, src) {
  const to = CHAN_LINES[k] && CHAN_LINES[k].to;
  if (to === 'own') return chanHears(C, 'two').filter(u => plain(src) && plain(src[u])).map(u => ({ u, l: chanLine(k, src[u]) }));
  return chanHears(C, to).map(u => ({ u, l: chanLine(k, src) }));
}

/* who joined, as a copy of the channel says it */
export const chanJoined = jn => Object.fromEntries(Object.entries(plain(jn) ? jn : {}).filter(([u, x]) => uidOk(u) && plain(x) && (x.s === 'a' || x.s === 'd'))
  .map(([u, x]) => [u, { nm: text(x.nm), s: x.s, t: x.t, ...(timeOk(x.x) ? { x: x.x } : {}) }]));
/* nation u's copy of a channel as it opens, or as the nation joins it. c: its casus belli; at: since when; st: cas or war; wt: when
   the war began; jn: who joined */
export function chanHead(c, u, { at, st = 'cas', wt = 0, jn } = {}) {
  const j = chanJoined(jn), s = u === c.u ? 'a' : u === c.d ? 'd' : j[u] ? j[u].s : '';
  if (!s) throw new Error('not a nation of this war channel');
  return { c: c.id, a: c.u, an: text(c.un), d: c.d, dn: text(c.dn), s, ...(c.nd === true ? { nd: true } : {}), at, w: c.w, ...(c.aw === true ? { aw: true } : {}), st, ...(timeOk(wt) ? { wt } : {}), ...(Object.keys(j).length ? { j } : {}) };
}
/* which war a nation joins as its own begins. A war between X and Y begins, and X is at war with Z already: when Y and Z are in one
   defence pact, Y joins that war, on Z's side. new: the war that begins, {a, an, d, dn}; wars: the wars that are on of each of its
   two, {uid: [war, …]}; pact: the defence pact of each nation concerned, {uid: id} → [{V: the war joined, who, nm, s}] */
export function chanJoins(war, wars, pact) {
  const out = [];
  for (const [x, y, nm] of [[war.a, war.d, war.dn], [war.d, war.a, war.an]]) {
    if (!chanReads(y) || !pact[y]) continue;
    for (const V of wars[x] || []) {
      const z = V.a === x ? V.d : V.a;
      if (V.st !== 'war' || !V.c || z === y || !chanReads(z) || pact[z] !== pact[y] || out.some(o => o.V.p === V.p)) continue;
      out.push({ V, who: y, nm: text(nm), s: V.a === z ? 'a' : 'd' });
    }
  }
  return out;
}
