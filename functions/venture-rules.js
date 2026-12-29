/* The rules of joint ventures that the server (functions/ventures.js) and the game must agree on. game/edictum.html keeps
   the same table (JV_RULES, beside TY_RULES), and test/ventures.test.mjs checks that the two copies match.

   A joint venture is a border road, a border railway, a toll bridge or a sea tunnel that two neighbouring nations build
   together, each paying JV_COST[k] (its half). A sea tunnel (29 Nov 2026) runs under at most JV_TUNNEL hexes of water from a
   shore of one to land of the other, so the two need not share a border; the server knows no map, so the game finds and
   checks the route, and this reads only its shape. It is ventures/{uid}_{id}, filed by the nation that proposes it (uid):
     {k, reg, p: [lo, hi], a (proposed it), b, ca (a's end: a city, or for a bridge a's hex at the river), cb (b's end),
      path (the hexes from ca to cb; a bridge's is [ca, cb]), st, t (proposed), x (the offer lapses), at (accepted),
      d (built), end (notice runs out), by (who declined, withdrew or ended it), f {uid: founded}, npc, exp}
   st 'offered' until b accepts (by x); 'active' once accepted (built from d); 'ending' while the notice runs (in force
   until end); 'declined' when b declined or a withdrew it. A declined or ended venture stays JV_KEEP (Firestore's TTL on
   exp), so both games see how it ended and settle what they paid: a half paid for a venture never accepted comes back.
   f {uid: founded} holds each player's nation as it joined: a nation founded again is not bound by its old ventures.

   The payment is the Supply Caches' pattern (functions/supply.js): the game's save takes the half from the stockpile and
   lists it in the record (jvp, the shared half), and the server reads it there, so nothing is proposed or accepted that
   was not paid for. a's entry {id, w:'a', k, to, ca, cb, path, t} carries the whole proposal; b's {v (the venture's
   document id), w:'b', k, t}. Each side's game, not the server, works out what a venture gives: only while the route's
   hexes still belong to the two nations, neither is at war with the other, and it is built. */
const DAY = 86400000;
/* since 28 December 2026 also a joint air route (docs/air-routes.md): it joins a city of each with a finished Airport, however
   far apart (path: the two), so the two need share no border. The server checks the Airports (jvAirport); how far they
   reach is a matter of the map, which each game checks. Since 29 December 2026 also a shared airline: kind air as a line
   (m, c below), m[0] its hub, with a name (nm). */
export const JV_KINDS = ['road', 'rail', 'bridge', 'tunnel', 'air'];
/* what each side pays for its half (the owner's numbers, 16 Nov 2026; the sea tunnel, 29 Nov 2026, dearer than any a nation
   bores alone) */
export const JV_COST = { road: { iron: 120, goods: 20, food: 250 }, rail: { goods: 50, iron: 80, timber: 400 }, bridge: { timber: 120, iron: 60 }, tunnel: { iron: 380, goods: 250, oil: 120, timber: 200 }, air: { goods: 200, iron: 120, oil: 100 } };
/* hours to build, once accepted */
export const JV_HOURS = { road: 6, rail: 12, bridge: 4, tunnel: 48, air: 12 };
/* the most a nation takes part in at once: offered by or to it, being built, open, or under notice */
export const JV_MAX = 5;
/* joint air routes have a limit of their own, beside those five */
export const JV_AIR_MAX = 3;
export const jvMaxOf = k => k === 'air' ? JV_AIR_MAX : JV_MAX;
/* an offer waits two days for an answer; ending one takes notice; a finished one is kept two months */
export const JV_ANSWER = 2 * DAY, JV_NOTICE = 3 * DAY, JV_KEEP = 60 * DAY;
/* a half packed in the record must be filed within a day, or it comes back */
export const JV_OLD = DAY;
/* the affinity a computer nation needs to join one, and the goodwill a nation loses with the other by ending one */
export const JV_NPC_MIN = 45, JV_LEAVE_GW = 10;
/* a road or railway runs at most this many steps between its two cities */
export const JV_PATH = 16;
/* a sea tunnel runs under at most this many hexes of water, so its route is 3 to JV_TUNNEL + 2 hexes, shore to shore */
export const JV_TUNNEL = 10;
/* a Tunnelling Works (21 Dec 2026, the game's 2026-12-21-infra-reach.js): a joint sea tunnel may run JV_BORE hexes further
   when either nation's saved record holds a finished one (jvBores) */
export const JV_BORE = 2;
export function jvBores(rec, now = Date.now()) {
  return !!rec && Array.isArray(rec.cities) && rec.cities.some(c => c && Array.isArray(c.b) && c.b.some(b => b && b.k === 'tunnelwk' && typeof b.d === 'number' && b.d <= now));
}
/* a finished Airport in the city on this hex, in a nation's saved record */
export function jvAirport(rec, cell, now = Date.now()) {
  return !!rec && Array.isArray(rec.cities) && rec.cities.some(c => c && c.c === cell && Array.isArray(c.b) && c.b.some(b => b && b.k === 'airport' && typeof b.d === 'number' && b.d <= now));
}
/* what each gives both sides while it is open: a share more output in the city at each end, deals between the two flowing
   a share more, and a bridge's or a sea tunnel's tolls a day */
export const JV_FX = { road: { city: 0.04, flow: 0.05 }, rail: { city: 0.08, flow: 0.05 }, bridge: { toll: { goods: 8, timber: 4 } }, tunnel: { city: 0.12, flow: 0.08, toll: { goods: 20, iron: 8 } }, air: { city: 0.06, flow: 0.05 } };
/* a venture's id in the proposer's record (jvp), and its document's id (ventures/{uid}_{id}) */
export const JV_ID = /^[a-z0-9]{6,16}$/;
export const JV_DOC = /^[\w-]{1,128}_[a-z0-9]{6,16}$/;

const num = v => Number(v) || 0;
/* accepted and not ended (a notice runs until end) */
export const jvLive = (V, now) => !!V && (V.st === 'active' || (V.st === 'ending' && now < num(V.end)));
/* an offer still waiting for its answer */
export const jvWaiting = (V, now) => !!V && V.st === 'offered' && now < num(V.x);
/* what counts against a nation's limit */
export const jvHolds = (V, now) => jvLive(V, now) || jvWaiting(V, now);
/* a nation founded again since it joined is not bound: recs {id: its record as saved} for the parties at hand */
export function jvVoid(V, recs) {
  for (const [id, f] of Object.entries((V && V.f) || {})) {
    const r = recs[id];
    if (f && r && Number(r.founded) > 0 && Number(r.founded) !== f) return true;
  }
  return false;
}
/* a proposal's route as the record holds it: [ca, ..., cb] of whole hex numbers, two for a bridge or an air route, 3 to JV_TUNNEL + 2 for a
   sea tunnel (JV_TUNNEL + 2 + more: JV_BORE with a Tunnelling Works), 2 to JV_PATH + 1 for a road or railway, no hex twice;
   null when malformed */
export function jvRoute(k, ca, cb, path, more = 0) {
  const cell = v => Number.isInteger(v) && v >= 0 && v < 1e7;
  if (!JV_KINDS.includes(k) || !cell(ca) || !cell(cb) || ca === cb || !Array.isArray(path) || !path.every(cell)) return null;
  if (path[0] !== ca || path[path.length - 1] !== cb || new Set(path).size !== path.length) return null;
  if (k === 'bridge' || k === 'air' ? path.length !== 2 : k === 'tunnel' ? path.length < 3 || path.length > JV_TUNNEL + 2 + Math.max(0, Math.min(JV_BORE, more | 0)) : path.length < 2 || path.length > JV_PATH + 1) return null;
  return path.slice();
}

/* ───── wider ventures (17 December 2026, docs/region-ventures.md part 2): levels, regional lines and right of way ─────
   Levels: lv (1 when absent). Any member proposes the next with its part paid (its record's jvp {w:'u', v, id, k, lv});
   the others pay theirs within JV_ANSWER_WIDE, or every part comes back. The upgrade is up {id (the proposer's entry),
   lv, by, t, x, ok [members paid], st 'offered' | 'active' | 'declined', at, d}: the venture stays open at its level
   while it is built, and is at up.lv from up.d. A new upgrade folds a built one into lv first.
   A regional line: m (its members in order, JV_LINE.min to JV_LINE.max; a, the proposer, is m[0]) and c (a station hex
   of each, in order, on path), a road or a railway from c[0] to its last station, each leg at most JV_PATH steps. ok
   lists the members who have paid (a computer nation at once); it is built once all have. A station at either end may
   leave with notice (out {uid: end}) and the rest goes on; one in the middle can only end the whole line.
   Right of way: w lists up to JV_WAY player nations a road or railway crosses without a station there, wg those that
   granted it. Each earns JV_WAY_TOLL a day while it is open, and may withdraw with notice (wo {uid: end}), which cuts it
   until a member builds it round (jvRound: a new path between the same stations, rd the hour it is ready). A pair with
   a right of way, or a line, is built once every member has paid and every nation crossed has granted. */
export const JV_LV_MAX = 3;
/* the time open at the level before, what a part costs and the hours, as a share of the first level's, and what it gives */
export const JV_LV_AGE = { 2: 7 * DAY, 3: 14 * DAY }, JV_LV_COST = { 2: 1.5, 3: 2.5 }, JV_LV_ADD = { tunnel: { 2: { food: 700 }, 3: { food: 1500 } } }, JV_LV_HOURS = { 2: 2, 3: 3 }, JV_LV_FX = { 1: 1, 2: 1.5, 3: 2 };
/* a line: three to six nations, a road, a railway or (29 Dec 2026) a shared airline, whose name is nm[0] to nm[1]
   characters; each station city gains stop more for every station beyond two */
export const JV_LINE = { min: 3, max: 6, kinds: ['road', 'rail', 'air'], stop: 0.01, nm: [3, 24] };
/* the kinds that run over land: they may cross a nation by right of way, and be built round */
export const JV_LAND = ['road', 'rail'];
/* a shared airline's name as it is kept, or '' when it is no name */
export function jvLineName(v) {
  const s = typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim() : '';
  return s.length >= JV_LINE.nm[0] && s.length <= JV_LINE.nm[1] ? s : '';
}
/* right of way: at most two nations crossed, each earning a toll a day (times the level's share) */
export const JV_WAY = 2, JV_WAY_TOLL = { road: { goods: 5 }, rail: { goods: 8, iron: 3 } };
/* an offer with more than one nation to answer (a line, a right of way), and an upgrade, waits three days */
export const JV_ANSWER_WIDE = 3 * DAY;

/* the members in order and a station of each: a pair's two, or a line's */
export const jvMembers = V => Array.isArray(V && V.m) && V.m.length >= 2 ? V.m : [V && V.a, V && V.b];
export const jvStops = V => Array.isArray(V && V.c) && V.c.length >= 2 ? V.c : [V && V.ca, V && V.cb];
export const jvIsLine = V => Array.isArray(V && V.m) && V.m.length >= 2;
/* a part of a level: the half times its share, rounded, and what the level takes on top (JV_LV_ADD: food for a sea
   tunnel's, the owner's prices of 26 Dec 2026) */
export const jvCostAt = (k, lv) => ({ ...Object.fromEntries(Object.entries(JV_COST[k] || {}).map(([r, v]) => [r, Math.round(v * (JV_LV_COST[lv] || 1))])), ...((JV_LV_ADD[k] || {})[lv]) });
/* the level now, and when it was reached (the venture built, or the upgrade) */
export function jvLevel(V, now) { const u = V && V.up; return u && u.st === 'active' && num(u.at) > 0 && now >= num(u.d) ? num(u.lv) : Math.max(1, num(V && V.lv)); }
export function jvLevelSince(V, now) { const u = V && V.up; return u && u.st === 'active' && num(u.at) > 0 && now >= num(u.d) ? num(u.d) : num(V && (V.lvd || V.d)); }
/* an upgrade waiting for parts, and the hours one takes (each leg of a line takes the kind's hours) */
export const jvUpWaiting = (V, now) => !!(V && V.up && V.up.st === 'offered' && now < num(V.up.x));
export const jvBuildHours = (k, legs, lv) => (JV_HOURS[k] || 0) * Math.max(1, legs) * (JV_LV_HOURS[lv] || 1);
/* a line as it stands now: the stations at either end whose notice ran out have left (it keeps two at the least) */
export function jvNowLine(V, now) {
  const m = jvMembers(V).slice(), c = jvStops(V).slice(), out = (V && V.out) || {}, gone = id => num(out[id]) > 0 && now >= num(out[id]);
  /* a shared airline: any station but the hub (m[0]) may have left */
  if (V && V.k === 'air') { for (let i = m.length - 1; i > 0 && m.length > 2; i--) if (gone(m[i])) { m.splice(i, 1); c.splice(i, 1); } return { m, c, path: c.slice() }; }
  for (let moved = true; moved && m.length > 2;) {
    moved = false;
    if (gone(m[0])) { m.shift(); c.shift(); moved = true; } else if (m.length > 2 && gone(m[m.length - 1])) { m.pop(); c.pop(); moved = true; }
  }
  const P = Array.isArray(V && V.path) ? V.path : [], i = P.indexOf(c[0]), j = P.lastIndexOf(c[c.length - 1]);
  return { m, c, path: i >= 0 && j >= i ? P.slice(i, j + 1) : P.slice() };
}
/* a member now (one whose notice to leave ran out is not), and what counts against a nation's limit */
export const jvMemberNow = (V, id, now) => jvNowLine(V, now).m.includes(id);
export const jvHoldsFor = (V, id, now) => jvHolds(V, now) && (V.st === 'offered' ? jvMembers(V).includes(id) : jvMemberNow(V, id, now));
/* the nations crossed that grant the right of way now (granted, and not withdrawn) */
export function jvWays(V, now) { const wo = (V && V.wo) || {}, g = Array.isArray(V && V.wg) ? V.wg : []; return g.filter(id => !(num(wo[id]) > 0 && now >= num(wo[id]))); }
/* every member has paid, and every nation crossed has granted */
export function jvComplete(V) {
  const ok = new Set(Array.isArray(V && V.ok) ? V.ok : []), wg = new Set(Array.isArray(V && V.wg) ? V.wg : []);
  return jvMembers(V).every(id => ok.has(id)) && (Array.isArray(V && V.w) ? V.w : []).every(id => wg.has(id));
}
/* a line's route as the record holds it: three to JV_LINE.max stations, in order on one path with no hex twice, the
   first and last at its ends, each leg 1 to JV_PATH steps (a shared airline's is its Airports, hub first); null when
   malformed */
export function jvLineRoute(k, c, path) {
  const cell = v => Number.isInteger(v) && v >= 0 && v < 1e7;
  if (!JV_LINE.kinds.includes(k) || !Array.isArray(c) || c.length < JV_LINE.min || c.length > JV_LINE.max || !c.every(cell)) return null;
  if (!Array.isArray(path) || !path.every(cell) || new Set(path).size !== path.length || path.length > (c.length - 1) * JV_PATH + 1) return null;
  if (path[0] !== c[0] || path[path.length - 1] !== c[c.length - 1]) return null;
  if (k === 'air') return path.length === c.length && c.every((x, i) => path[i] === x) ? path.slice() : null;
  let at = 0;
  for (let s = 1; s < c.length; s++) { const i = path.indexOf(c[s]); if (i <= at || i - at > JV_PATH) return null; at = i; }
  return path.slice();
}
/* who leaves when a station at either end goes: the line without it (two stations at the least), or null when the one
   leaving is not at an end of the line as it stands, or only two are left; any station of a shared airline may leave but
   its hub */
export function jvLeave(V, id, now) {
  const L = jvNowLine(V, now);
  if (V.k === 'air') {
    const i = L.m.indexOf(id); if (L.m.length <= 2 || i < 1) return null;
    const m = L.m.filter((_, q) => q !== i), c = L.c.filter((_, q) => q !== i); return { m, c, path: c.slice() };
  }
  if (L.m.length <= 2 || (L.m[0] !== id && L.m[L.m.length - 1] !== id)) return null;
  const at = L.m[0] === id ? 0 : L.m.length - 1, m = L.m.filter((_, i) => i !== at), c = L.c.filter((_, i) => i !== at);
  const i = L.path.indexOf(c[0]), j = L.path.lastIndexOf(c[c.length - 1]);
  return { m, c, path: L.path.slice(i, j + 1) };
}

/* ── the venture board (17 December 2026, docs/region-ventures.md part 3) ──
   A nation's call for partners, one a nation: jvcalls/{uid} {a, reg, nm, k, c, cn, to, tn, dir, x, t, ex, ans,
   au, st, bt?, bv?}. k is what it wants built (a kind, 'lroad'/'lrail' for a regional line, 'lair' for a shared airline;
   by air it starts at a finished Airport), c and cn the city it
   starts from, to and tn the one nation it looks for or '' for anyone, dir 'n', 'e', 's' or 'w' for anyone in that
   direction (or ''), x a note of up to JV_CALL.note characters. It is open until ex (JV_CALL.days after t) unless it is
   closed sooner. ans lists who counted themselves in ({u, nm, t}) and au their ids, so a deleted nation's answers can be
   found. st is 'open', or 'built' once a venture its nation proposed from it is built (bt, bv), shown so for
   JV_CALL.built. Written only by functions/ventures.js (jvCall, jvCallAnswer, jvCallClose). */
export const JV_CALL = { days: 7, note: 140, kinds: ['road', 'rail', 'bridge', 'tunnel', 'lroad', 'lrail', 'air', 'lair'], dirs: ['', 'n', 'e', 's', 'w'], answers: 40, built: DAY };
export const jvCallOpen = (C, now) => !!C && C.st === 'open' && num(C.ex) > now;
