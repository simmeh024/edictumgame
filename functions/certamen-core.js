// Certamen's rules, with no Firebase in them: the weekly calendar, the seasons and their order, what an entry keeps of
// a nation's design, the ballot and how the votes decide the places. functions/certamen.js applies them;
// game/edictum.html keeps a copy of the calendar and the numbers for the page (test/certamen.test.mjs holds the two
// together).
//
// One competition a week for every region together, in seasons of seven, one category a week. Every edition runs on
// the same UTC clock: entries from Saturday 12:00 to Wednesday 00:00, voting from then to Saturday 00:00, and the
// results stand for twelve hours of celebration before the next edition opens at Saturday 12:00. Edition I opened on
// Saturday 5 December 2026. Editions are numbered for good (the global edition) and within their season (the week).
const DAY = 86400000;
export const CT = Object.freeze({
  START: Date.UTC(2026, 11, 5, 12),   // Edition I opens: Saturday 5 December 2026, 12:00 UTC
  WEEK: 7 * DAY,
  ENTER_MS: 3.5 * DAY,                // Saturday 12:00 to Wednesday 00:00
  VOTE_MS: 3 * DAY,                   // Wednesday 00:00 to Saturday 00:00
  /* the categories, in the order of Season I. A category added later goes at the end of this list and of CT_CAT on
     the page; seasons already written keep the categories they had (a season's list is stored, not worked out again) */
  CATS: Object.freeze(['sedes', 'scutum', 'vexillum', 'scriptura', 'moneta', 'persona', 'diploma']),
  MAX_SWAPS: 2,                       // a new season is Season I's order with one or two swaps of neighbours
  VOTES: 3,                           // distinct votes on a ballot, when there are that many entries besides one's own
  PRIZES: Object.freeze([300, 150, 75]),   // goods for first, second and third place
  CLUB_DAYS: 7,                       // days of the Chancery Club for every first place
  ENTER_AGE: 0,                       // how old a nation must be to enter (ms): any nation, a guest one too
  VOTE_AGE: DAY,                      // and to vote: a day, as for the Assembly (a guest nation too)
  SNAP_MAX: 30000,                    // most characters of a stored entry
  REPORT_MAX: 20,                     // entries one voter may report in an edition
  PAGE: 24                            // entries in a page of the gallery
});
export const CT_REPORT = Object.freeze(['hate', 'copy', 'personal', 'other']);

/* ── the calendar ── */
export const ctOk = e => Number.isInteger(e) && e >= 1 && e < 100000;
/* the edition of a moment: the latest to have opened (Edition I before the first opens) */
export function ctEd(now) { return now < CT.START ? 1 : Math.floor((now - CT.START) / CT.WEEK) + 1; }
export function ctTimes(e) { const open = CT.START + (e - 1) * CT.WEEK, close = open + CT.ENTER_MS, end = close + CT.VOTE_MS; return { open, close, end, next: open + CT.WEEK }; }
/* the phase by the clock alone; finalising becomes results once the summary says the count is published */
export function ctClock(e, now) { const t = ctTimes(e); return now < t.open ? 'scheduled' : now < t.close ? 'entries' : now < t.end ? 'voting' : 'finalising'; }
/* the phase shown: the clock's, unless the edition is cancelled or its results are out (st from certamen/{e}) */
export function ctPhase(e, now, st) {
  if (st === 'cancelled') return 'cancelled';
  const c = ctClock(e, now);
  if (c !== 'finalising') return c;
  return st === 'archived' ? 'archived' : st === 'results' ? 'results' : 'finalising';
}

/* ── Roman numerals, for seasons and editions ── */
export function roman(x) {
  let n = Math.floor(Number(x) || 0), out = '';
  if (n <= 0 || n >= 4000) return String(n);
  for (const [v, s] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']])
    while (n >= v) { out += s; n -= v; }
  return out;
}

/* ── the seasons ──
   The plan is stored (certamenPlan/main {s: {season: {e: its first edition, c: [categories, a week each]}}}), so a
   season once written never changes by itself; only staff change the weeks not yet opened (ctPlanEdit). Season I is
   CT.CATS in order. Each season after is Season I's order with one or two swaps of neighbours (never overlapping, so no
   category moves more than a week), chosen from the season's number: recognisable, a little different each time, never
   the same as the season before, and never the same category two weeks running across the turn of a season. */
function hash(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
/* every way of making at most MAX_SWAPS non-overlapping swaps of neighbours (at least one), as lists of positions */
function swapSets(len) {
  const out = [];
  for (let i = 0; i < len - 1; i++) out.push([i]);
  if (CT.MAX_SWAPS >= 2) for (let i = 0; i < len - 1; i++) for (let j = i + 2; j < len - 1; j++) out.push([i, j]);
  return out;
}
const swapped = (base, set) => { const a = base.slice(); for (const i of set) [a[i], a[i + 1]] = [a[i + 1], a[i]]; return a; };
/* the order of a season after Season I: prev is the season before (its list), base Season I's */
export function ctSeasonOrder(season, prev, base = CT.CATS) {
  const b = [...base], sets = swapSets(b.length);
  if (season <= 1 || sets.length === 0) return b;
  const start = hash('certamen:' + season) % sets.length;
  for (let k = 0; k < sets.length; k++) {
    const c = swapped(b, sets[(start + k) % sets.length]);
    if (prev && prev.length && (c.join() === prev.join() || c[0] === prev[prev.length - 1])) continue;
    return c;
  }
  return b;
}
/* is this a season's list: every category once, each a known one */
export function ctSeasonOk(c, cats = CT.CATS) { return Array.isArray(c) && c.length === cats.length && new Set(c).size === c.length && c.every(x => cats.includes(x)); }
const seasonKeys = plan => Object.keys((plan && plan.s) || {}).map(Number).filter(s => Number.isInteger(s) && s >= 1).sort((a, b) => a - b);
/* the plan made whole up to the season after the one edition e falls in, adding seasons and never changing one. Returns
   {plan, added: whether anything was added} */
export function ctPlanFill(plan, e) {
  const s = { ...((plan && plan.s) || {}) };
  let added = false;
  if (!s[1]) { s[1] = { e: 1, c: [...CT.CATS] }; added = true; }
  /* while e lies in the last season written (or past it), write the season after: once e lies in an earlier season,
     the season after e's exists */
  for (let guard = 0; guard < 2000; guard++) {
    const keys = seasonKeys({ s }), last = keys[keys.length - 1], L = s[last];
    if (e < L.e) break;
    s[last + 1] = { e: L.e + L.c.length, c: ctSeasonOrder(last + 1, L.c) };
    added = true;
  }
  return { plan: { ...(plan || {}), s }, added };
}
/* where edition e stands in the plan: {s: season, w: its week (1 on), c: the category}, or null if not planned */
export function ctWhere(plan, e) {
  for (const k of seasonKeys(plan)) { const S = plan.s[k]; if (e >= S.e && e < S.e + S.c.length) return { s: k, w: e - S.e + 1, c: S.c[e - S.e] }; }
  return null;
}
/* staff change a season's weeks that have not opened: the new list must keep every opened week as it was, hold every
   category once, and put no category two weeks running (with the weeks either side of the season). Returns an error
   word or '' */
export function ctPlanCheck(plan, season, list, now) {
  const S = plan && plan.s && plan.s[season];
  if (!S) return 'no_season';
  if (!ctSeasonOk(list)) return 'not_a_season';
  for (let i = 0; i < list.length; i++) if (ctClock(S.e + i, now) !== 'scheduled' && list[i] !== S.c[i]) return 'opened';
  const before = plan.s[season - 1], after = plan.s[season + 1];
  if (before && before.c[before.c.length - 1] === list[0]) return 'repeat';
  if (after && after.c[0] === list[list.length - 1]) return 'repeat';
  return '';
}

/* ── an entry ──
   What an entry keeps is a copy of the parts of the nation's saved record that draw the design, taken by the server
   from the save itself (so it is the nation's own design, unlocked parts and all), as compact JSON: no picture is
   stored. CT_KEYS lists those parts for each category; the page draws the copy with the same functions that draw the
   nation's own. A nation's name, ruler and other words that would give it away are not kept for the gallery: the page
   draws the entry under a neutral name while voting is open, and the hall says whose it was afterwards. */
export const CT_KEYS = Object.freeze({
  sedes: Object.freeze(['ofc', 'flag', 'cz', 'rpt', 'ruler', 'seed', 'name', 'founded', 'la', 'ach', 'ofu', 'm400', 'm500', 'ny27']),
  scutum: Object.freeze(['cz', 'motto', 'scr', 'seed', 'name', 'animal']),
  vexillum: Object.freeze(['flag']),
  scriptura: Object.freeze(['scr', 'seed', 'name']),
  moneta: Object.freeze(['cur', 'cuF', 'cuI', 'scr', 'name', 'seed', 'leader', 'ruler', 'capital', 'animal', 'motto', 'flag', 'founded', 'sport', 'cz', 'rpt', 'cab', 'la', 'cities', 'sp']),
  persona: Object.freeze(['rpt', 'cpt', 'cdc', 'cz', 'ruler', 'seed', 'name', 'founded', 'la', 'flag', 'cab']),
  diploma: Object.freeze(['pp', 'name', 'pretitle', 'flag', 'cz', 'founded', 'demonym', 'capital', 'seed'])
});
/* ── Sedes Potestatis: any office ──
   A nation may enter its own office (n.ofc, which the crimson edict builds, a room fit for its government) or a room
   for Certamen (n.cto {r, d?}): any of the thirteen rooms, decorated in Redecorate for the competition alone, so every
   nation has the same rooms to work with, and a nation without an office yet may enter too. The entry's choice (opt)
   is 'own' or 'ct'; when the nation has only one of the two, that one is entered. */
export const CT_ROOMS = Object.freeze(['oval', 'throne', 'glass', 'bunker', 'squat', 'board', 'committee', 'gilded', 'atrium', 'parlour', 'patriarch', 'circle', 'sanctum']);
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
/* the room for Certamen as it may be entered: a known room, and its decoration only if it was made for that room */
export function ctRoomOf(c) {
  if (!isObj(c) || !CT_ROOMS.includes(c.r)) return null;
  return isObj(c.d) && c.d.r === c.r ? { r: c.r, d: c.d } : { r: c.r };
}
/* which office an entry shows: {o: 'own' | 'ct', v: the office as drawn}, or null when the nation has neither */
export function ctOffice(n, opt) {
  const own = n && isObj(n.ofc) ? n.ofc : null, ct = n ? ctRoomOf(n.cto) : null;
  if (opt === 'ct' && ct) return { o: 'ct', v: ct };
  if (own) return { o: 'own', v: own };
  return ct ? { o: 'ct', v: ct } : null;
}
/* what a category must have to be entered: an office of either kind, a flag; the others draw a default */
export function ctHas(cat, n) {
  if (cat === 'sedes') return !!ctOffice(n, 'own');
  if (cat === 'vexillum') return !!(n && n.flag);
  return !!n;
}
/* the achievements that unlock the office's six furniture sets (game/edictum.html OFC_SETS): only these are kept.
   The pieces an edict's answer gave (ofu, game/edictum.html OFC_ED) are kept whole, or the gallery would leave them out,
   and so are the 400- and 500-nation gifts' boxes (m400, m500), which hold the office pack and the Winter Lodge, and the
   New Year gift's (ny27), which holds the New Year's Eve Gala */
export const CT_OFC_ACH = Object.freeze(['dip-pax', 'sp-two', 'ds-seas', 'asm-senate', 'mus-wonder', 'eco-hard']);
const PP_SHARED = ['c', 'g', 's', 'ds', 'hs', 'cr'];
/* one part, as the copy keeps it: the office sets' achievements only, the city count and the Moon (all the banknote's
   era asks of them), the passport's design without the stamps collected */
function part(k, v) {
  if (k === 'ach') { if (!v || typeof v !== 'object') return undefined; const o = {}; for (const id of CT_OFC_ACH) if (v[id]) o[id] = v[id]; return o; }
  if (k === 'cities') return Array.isArray(v) ? v.length : undefined;
  if (k === 'sp') return v && typeof v === 'object' && v.moon ? 1 : undefined;
  if (k === 'pp') { if (!v || typeof v !== 'object') return undefined; const o = {}; for (const f of PP_SHARED) if (v[f] !== undefined) o[f] = v[f]; return o; }
  return v;
}
const ALIAS = { cities: '_nc', sp: '_moon' };
/* the copy: the listed parts of a nation (n, its saved record's JSON) that it has, plus a choice the category takes
   (opt: which character for Persona, which note for Moneta, which office for Sedes, kept as the office entered), as JSON text; null if there is nothing to enter or it is
   too large. A large wardrobe of unlocks (cz) is cut to the arms and the holdings first.
   fin: the Shop pieces the player holds, by the server's own word (finery/{uid} c). The record's cz.u is written by the
   player's game and cannot vouch for a Shop piece, and a game drawing the entry has no player to look up (the gallery is
   anonymous, and from every region), so a copy with cz carries the Shop pieces of cz.u that fin confirms as _sh (an empty
   list when none), and the game draws an entry's Shop pieces only from that (game/edictum.html CT_SH). */
export function ctSnap(cat, n, opt, fin) {
  const keys = CT_KEYS[cat];
  if (!keys || !n || typeof n !== 'object') return null;
  if (!ctHas(cat, n)) return null;
  const office = cat === 'sedes' ? ctOffice(n, opt) : null;
  if (office) opt = office.o;
  const out = {};
  for (const k of keys) {
    const raw = office && k === 'ofc' ? office.v : n[k];
    if (raw === undefined || raw === null) continue; const v = part(k, raw); if (v !== undefined) out[ALIAS[k] || k] = v;
  }
  if (opt !== undefined && opt !== null && opt !== '') out._o = opt;
  if (Array.isArray(fin) && out.cz) out._sh = ctShop(out.cz, fin);
  const text = o => { try { const t = JSON.stringify(o); return typeof t === 'string' && t.length <= CT.SNAP_MAX && !/<\/?script/i.test(t) ? t : null; } catch { return null; } };
  let t = text(out);
  if (!t && out.cz && typeof out.cz === 'object') { out.cz = { a: out.cz.a, u: out.cz.u }; t = text(out); }
  return t;
}
/* the Shop pieces a copy may show: those of the record's holdings (cz.u) that the server's list (fin) confirms, sorted */
export function ctShop(cz, fin) {
  if (!cz || typeof cz !== 'object' || !Array.isArray(cz.u) || !Array.isArray(fin)) return [];
  const ok = new Set(fin.filter(id => typeof id === 'string'));
  return [...new Set(cz.u.filter(id => typeof id === 'string' && ok.has(id)))].sort();
}
/* the gallery's copy: the same design under neutral words, so the names a banknote, a passport or a portrait's ring
   would print do not say whose it is while the voting runs. What the names seed is kept as it was: the leader's face
   (game/edictum.html ptLeadSeed) and the passport's default look (ppDefault, its hash of the name) */
export const CT_ANON = Object.freeze({ name: 'Civitas', ruler: 'Civis', leader: 'Civis', capital: 'Caput', demonym: 'Civitan', pretitle: '' });
function hash32(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function ctMask(text) {
  let o;
  try { o = JSON.parse(text); } catch { return null; }
  if (!o || typeof o !== 'object') return null;
  const r = o.rpt && typeof o.rpt === 'object' ? o.rpt : null;
  if (r || o.ruler || o.name) {
    const seed = r && typeof r.s === 'string' && r.s ? r.s : (o.ruler ? 'ruler:' + o.ruler : 'leader:' + ((o.seed || o.name) || ''));
    if (r || 'rpt' in o || o.ruler) o.rpt = { ...(r || {}), s: seed };
  }
  if (typeof o.name === 'string') o._pph = hash32(String(o.name || 'x') + ':passport');
  for (const [k, v] of Object.entries(CT_ANON)) if (k in o) o[k] = v;
  return JSON.stringify(o);
}

/* the choice an entry may carry: Persona's character ('l' the leader, 'm:<portfolio>' a minister), Moneta's note (an
   index into the game's denominations, CU_DENOMS: 0 is the 1, 9 the 1000), Sedes Potestatis's office ('own' or 'ct',
   the room for Certamen). Anything else falls back to the default */
export function ctOpt(cat, o) {
  if (cat === 'sedes') return o === 'ct' ? 'ct' : 'own';
  if (cat === 'persona') return typeof o === 'string' && /^(l|m:[a-z]{2,12})$/.test(o) ? o : 'l';
  if (cat === 'moneta') return Number.isInteger(o) && o >= 0 && o <= 9 ? o : 3;
  return null;
}

/* ── the ballot ── */
/* votes a voter may cast: VOTES, or every entry but their own when there are fewer */
export function ctAllow(entries, ownIn) { return Math.max(0, Math.min(CT.VOTES, (entries || 0) - (ownIn ? 1 : 0))); }
/* a ballot as sent: distinct entry ids (20 characters), at most allow of them, never own; null if it breaks a rule */
export function ctBallot(v, allow, own) {
  if (!Array.isArray(v) || v.length > allow) return null;
  const out = [];
  for (const x of v) { if (typeof x !== 'string' || !/^[A-Za-z0-9]{20}$/.test(x) || out.includes(x) || x === own) return null; out.push(x); }
  return out;
}

/* ── the places ──
   entries: [{id, uid, t}], ballots: [{uid, v: [entry ids]}]. Each vote counts one; a vote for an entry that is gone,
   for the voter's own entry, or a second vote for the same entry on one ballot counts nothing. Entries are ranked by
   votes; equal votes share a place (1, 1, 3: both are first and both win the first prize), and an entry needs one vote
   at least to place. Returns {ranked: [{id, uid, t, v, pl}] best first (pl 0: no vote, no place), votes, voters}. */
export function ctRank(entries, ballots) {
  const by = new Map((entries || []).map(e => [e.id, { id: e.id, uid: e.uid, t: e.t || 0, v: 0, pl: 0 }]));
  let votes = 0, voters = 0;
  for (const b of ballots || []) {
    const seen = new Set();
    let cast = 0;
    for (const id of (b && Array.isArray(b.v) ? b.v : []).slice(0, CT.VOTES)) {
      const e = by.get(id);
      if (!e || seen.has(id) || e.uid === b.uid) continue;
      seen.add(id); e.v++; cast++;
    }
    if (cast) { voters++; votes += cast; }
  }
  const ranked = [...by.values()].sort((a, b) => b.v - a.v || a.t - b.t || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  ranked.forEach((r, i) => { r.pl = r.v ? (i && ranked[i - 1].v === r.v ? ranked[i - 1].pl : i + 1) : 0; });
  return { ranked, votes, voters };
}
/* the prize of a place: goods, and the Club days for first */
export function ctPrize(pl) { return pl >= 1 && pl <= CT.PRIZES.length ? { goods: CT.PRIZES[pl - 1], club: pl === 1 ? CT.CLUB_DAYS : 0 } : null; }

/* ── the announcement ──
   When an edition opens for entries, every region's chat gets one short line (functions/certamen.js, announce): the
   edition, the category in its own words, and when entries close. It is written under one id in every region
   (ctAnnId: 20 letters and digits, so staff can remove it like any line). The game draws it with the category's icon
   and a link to the page from c and e; these words are what an older game, the staff's chat view and a notice show. */
export const CT_ANN = Object.freeze({
  sedes: 'Sedes Potestatis is open: show the world your seat of power.',
  scutum: 'Scutum is open: enter your coat of arms.',
  vexillum: 'Vexillum is open: enter your national flag.',
  scriptura: 'Scriptura is open: enter your nation’s script.',
  moneta: 'Moneta is open: enter your finest banknote.',
  persona: 'Persona is open: enter a portrait of your leader or a minister.',
  diploma: 'Diploma is open: enter your passport.'
});
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const ctAnnId = e => 'certamen' + String(e).padStart(12, '0');
export function ctAnnText(e, c) {
  const d = new Date(ctTimes(e).close);
  return `Certamen, Edition ${roman(e)}. ${CT_ANN[c] || 'A new contest is open.'} Entries close on ${DAY_NAMES[d.getUTCDay()]} ${d.getUTCDate()} ${MONTH_NAMES[d.getUTCMonth()]} at 00:00 UTC.`;
}

/* ── staff marks (never applied by themselves) ──
   For the staff's page: entries whose votes look gathered rather than earned. ballots: [{uid, v, f: when the voter's
   nation was founded}], at: when voting opened. An entry is marked
     'young': half or more of its votes (three at least) come from nations founded less than YOUNG before voting opened;
     'lone':  half or more of its votes (three at least) come from ballots that voted for nothing else;
     'guest': half or more of its votes (three at least) come from guest nations (g: no sign-in linked). */
export const CT_SUS = Object.freeze({ YOUNG: 3 * DAY, MIN: 3, SHARE: 0.5 });
export function ctSuspect(ballots, at) {
  const per = new Map();
  for (const b of ballots || []) {
    const v = [...new Set((b && Array.isArray(b.v) ? b.v : []))], young = b.f && at - b.f < CT_SUS.YOUNG, lone = v.length === 1, guest = !!(b && b.g);
    for (const id of v) { const x = per.get(id) || { n: 0, young: 0, lone: 0, guest: 0 }; x.n++; if (young) x.young++; if (lone) x.lone++; if (guest) x.guest++; per.set(id, x); }
  }
  const out = {};
  for (const [id, x] of per) {
    const notes = [];
    if (x.young >= CT_SUS.MIN && x.young >= x.n * CT_SUS.SHARE) notes.push('young');
    if (x.lone >= CT_SUS.MIN && x.lone >= x.n * CT_SUS.SHARE) notes.push('lone');
    if (x.guest >= CT_SUS.MIN && x.guest >= x.n * CT_SUS.SHARE) notes.push('guest');
    out[id] = { n: x.n, young: x.young, lone: x.lone, guest: x.guest, notes };
  }
  return out;
}
