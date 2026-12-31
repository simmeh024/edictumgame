// GENERATED from functions/ca-div-core.js and functions/ca-models.json by tools/ca-div-lazy.mjs: do not edit. After changing either, run
//   node tools/ca-div-lazy.mjs
// The division rules of Operation Citadel Ares as a lazy page (docs/ca-divisions.md): the very module the server runs.
(window.EdictumLazy||(window.EdictumLazy={})).cadivcore=function(G){
'use strict';
const {} = G;
/* Divisions, slots and battalions: the rules (#800; docs/ca-divisions.md; ideas 53, 54, 58, 473 and 478 in the private
   design document). One pure module, with no import, no clock and no Firebase: the server's ops (functions/
   ca-divisions.js) run it, and so does the game (game/lazy/cadivcore.js, written from this file by node
   tools/ca-div-lazy.mjs), so a page never shows a division the server would make differently.

   A battalion is a slot record (idea 473), the same in a division and in a base's reserve:
     {m, x, pk, u, wc, wh?, bt?, rf?}
       m   the model, by its catalogue id (functions/ca-models.json)
       x   its experience band, 0 Green to 4 Legendary (the enlisted ranks OR-1, OR-3, OR-5, OR-7 and OR-9); between two
           bands once units join it, because experience is averaged by count
       pk  its peak count: the most units it has held, so a loss can be judged against it (idea 8: losing half drops a
           band)
       u   {[mark]: count}: its units by the mark each was built at (idea 129)
       wc  its wounded crew (#803 counts them), from battles alone (#830, functions/ca-loss-core.js); wh: until when they lie
       bt  how many of its units are battered (#849, functions/ca-cap-core.js): they fight less well until a refit
       rf  its refit to a newer mark while it is in one or waits for a bay (#821, functions/ca-refit-core.js): until then
           no unit is moved out of it or into it, and its division is not disbanded. Units built still join it
   Losses are whole units.

   A nation's army record (caForces/{uid}, functions/ca-forces.js) holds:
     div  {[id]: {b, n, at, rd?, c?, lc?, kc?, s: [slot…]}}: each division's base, its number (its name: 1st Division), when it
          was formed, its readiness (#802: {gr, p, t}, functions/ca-ready-core.js; none until its grade is first raised),
          its commanding officer (#801: {nm, r, t, m}, functions/ca-cmd-core.js; none reads as a Colonel),
          the part of a unit its battles still owe (#830), whether it keeps its units at the current mark (#821),
          its drill (dl, #805: functions/ca-drill-core.js) and its battalions, in slot order
     rs   {[base]: [slot…]}: each base's reserve, the battalions in no division (idea 478)
     rv   the record's revision, one up with every change: an op names the revision it was drawn from, so a page that
          has not seen the last change is refused rather than moving the wrong battalion
   Every count is held to the army ledger (layoutOf): the divisions first (in id order, as the referee's heldOf takes
   them, functions/ca-strength.js), then the reserves, base by base. Units the ledger holds that neither names (units
   built, granted or mustered) wait at the nation's first base, in its Green battalion of their model.

   A division's type follows what is inside (idea 54), and its card names its strengths and weaknesses (idea 58),
   worked out from its battalions, their models and experience, and the battle formula's own tables (functions/
   ca-battle.js: the counters between branches and each branch on each ground).

   The slot rule (#801; idea 478): a division fills the lower of two numbers of battalion slots, its own (the config's
   div.slots, which division upgrades will raise) and its commander's rank's (RANK_SLOTS: a Colonel, OF-5, commands
   four battalions, a General, OF-9, eight). Battalions beyond it wait in the base's reserve (divFit). */

/* the five experience bands, and the enlisted rank each wears (idea 165) */
const EXP_BANDS = Object.freeze(['Green', 'Trained', 'Veteran', 'Elite', 'Legendary']);
const EXP_RANKS = Object.freeze(['OR-1', 'OR-3', 'OR-5', 'OR-7', 'OR-9']);
/* the branches a division holds, and what their units are called. Air wings and fleets are not divisions (part 2) */
const DIV_BRANCHES = Object.freeze(['infantry', 'tanks', 'artillery']);
const UNIT_WORDS = Object.freeze({ infantry: Object.freeze(['squad', 'squads']), tanks: Object.freeze(['tank', 'tanks']), artillery: Object.freeze(['gun', 'guns']) });
/* a division's types, by what is inside (idea 54) */
const DIV_TYPES = Object.freeze({ forming: 'Forming', infantry: 'Infantry', armoured: 'Armoured', artillery: 'Artillery', mechanised: 'Mechanised', mixed: 'Mixed' });
/* the share of a division's weight that names its type: one branch with this much of it, or infantry and tanks
   together with this much (and both there) for Mechanised */
const TYPE_AT = 0.75;
/* how far from even a counter or a ground must be to count as a strength or a weakness: ±8% */
const TRAIT_AT = 0.08;
/* units this many marks behind their model's are named on the card (idea 483) */
const MARKS_BEHIND = 5;
/* the most read or kept: divisions a nation, battalions in a base's reserve, marks a battalion. A division's slots are
   the config's (div.slots, at most DIV_SLOTS_MAX) */
const DIVS_MAX = 60, RESERVE_MAX = 40, DIV_SLOTS_MAX = 8, MARKS_MAX = 31;
/* the battalion slots a commander's rank allows, by its NATO officer code: OF-5 four, OF-6 five, OF-7 six, OF-8 seven,
   OF-9 eight (idea 478). A division's commander holds one of these ranks, from RANK_FIRST, the rank a new commander
   takes (functions/ca-cmd-core.js names them) */
const RANK_SLOTS = Object.freeze({ 5: 4, 6: 5, 7: 6, 8: 7, 9: 8 });
const RANK_FIRST = 5, RANK_TOP = 9;
/* why a change is refused, by its code. The server sends the line; the page says the same before it asks */
const DIV_WHY = Object.freeze({
  ca_div_bad: 'That is not a change to your divisions.',
  ca_div_nation: 'Found your nation first.',
  ca_div_stale: 'Your divisions changed meanwhile. Look again, and try once more.',
  ca_div_base: 'No such base of yours.',
  ca_div_none: 'No such division of yours.',
  ca_div_slot: 'No such battalion there.',
  ca_div_short: 'There are not that many units there.',
  ca_div_far: 'Units move between a division and the reserve of the same base.',
  ca_div_same: 'That battalion is already there.',
  ca_div_model: 'A battalion holds one model: those units need a battalion of their own.',
  ca_div_full: 'That battalion is full.',
  ca_div_slots: 'That division has no free battalion slot.',
  ca_div_rank: 'Its commander’s rank allows no more battalions: a promotion gives the division another slot.',
  ca_div_room: 'That base holds as many divisions as its level allows.',
  ca_div_many: 'Your nation has as many divisions as it may keep.',
  ca_div_reserve: 'That base’s reserve is full: put some battalions into a division first.',
  ca_div_empty: 'A division is formed from at least one battalion of the base’s reserve.',
  ca_div_away: 'That division is away on a march: it can be changed once it is home.',
  ca_div_refit: 'That battalion is in refit: call the refit off, or wait until it is done.',
  ca_div_drill: 'That division is in a drill: it can be changed once that is over.',
});

const has = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const ID = /^[A-Za-z0-9_-]{1,40}$/;
const idOk = v => typeof v === 'string' && ID.test(v) && v !== '__proto__';
const markOk = k => /^[1-9][0-9]{0,2}$/.test(String(k));
const countOk = c => Number.isInteger(c) && c > 0 && c <= 1e6;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const r3 = x => Math.round(x * 1000) / 1000;
/* a refusal: an Error with its code (the server makes it an HttpsError, the page shows DIV_WHY's line) */
function no(code, extra) { const e = new Error(DIV_WHY[code] || code); e.code = code; if (extra) e.extra = extra; throw e; }
const divNo = no;

/* the units a battalion holds, all marks together */
const slotCount = sl => (sl && plain(sl.u) ? Object.values(sl.u).reduce((t, c) => t + (countOk(c) ? c : 0), 0) : 0);
/* units by mark, well formed only, in mark order: {mark: count} */
function unitsOf(u) {
  const out = {};
  if (plain(u)) for (const k of Object.keys(u).filter(markOk).sort((a, b) => a - b).slice(0, MARKS_MAX)) if (countOk(u[k])) out[k] = u[k];
  return out;
}
/* a battalion's wounded crew, and until when they lie (#830: functions/ca-loss-core.js): {wc, wh}, wh only with some */
const hurtOf = sl => { const wc = Number.isInteger(sl.wc) && sl.wc > 0 ? sl.wc : 0; return { wc, ...(wc && fin(sl.wh) && sl.wh > 0 ? { wh: sl.wh } : {}) }; };
/* a battalion's battered units (#849), never more than its n: {bt}, or nothing with none */
const batOf = (sl, n) => (Number.isInteger(sl.bt) && sl.bt > 0 && n > 0 ? { bt: Math.min(sl.bt, n) } : {});
/* of c units that leave battalion s, which has n: how many of its battered ones go along, their share of them rounded up, so
   that moving units about makes none whole again. They are taken off s */
function batGo(s, n, c) {
  const bt = batOf(s, n).bt || 0, k = Math.min(bt, Math.ceil(bt * c / n - 1e-9));
  if (bt > k) s.bt = bt - k; else delete s.bt;
  return k ? { bt: k } : {};
}
/* a battalion's refit (#821: functions/ca-refit-core.js reads and writes it), kept as it is while well formed; anything else
   is dropped, and the battalion is not in refit */
function rfKept(r) {
  if (!plain(r) || !idOk(r.id) || !markOk(r.to) || !Number.isInteger(r.to) || !Number.isInteger(r.n) || r.n < 0 || r.n > 99 || !fin(r.s) || !fin(r.ms) || !(r.ms > 0) || !fin(r.at)) return null;
  const u = unitsOf(r.u), p = Object.fromEntries(Object.entries(plain(r.p) ? r.p : {}).filter(([k, c]) => /^[a-z]{1,12}$/.test(k) && countOk(c)));
  const bt = countOk(r.bt) ? { bt: r.bt } : {};
  return Object.keys(u).length || bt.bt ? { id: r.id, to: r.to, u, ...bt, n: r.n, s: r.s, ms: r.ms, p, at: r.at, cv: Number.isInteger(r.cv) ? r.cv : 0, due: idOk(r.due) ? r.due : '' } : null;
}
const inRefit = sl => { const r = rfKept(sl.rf); return r ? { rf: r } : {}; };
/* a battalion made whole: what is missing or wrong is read as nothing (an empty u, Green, no wounded); null when it is
   not a battalion of a model at all */
function slotOf(sl) {
  if (!plain(sl) || !idOk(sl.m)) return null;
  const u = unitsOf(sl.u), n = slotCount({ u });
  return { m: sl.m, x: r3(clamp(fin(sl.x) ? sl.x : 0, 0, EXP_BANDS.length - 1)), pk: Math.max(n, Number.isInteger(sl.pk) && sl.pk > 0 ? sl.pk : 0), u, ...hurtOf(sl), ...batOf(sl, n), ...inRefit(sl) };
}
/* a division's name: 1st Division, 2nd Division… (the Guard, which Muster Day makes, says so) */
function ordinal(n) {
  const k = Math.max(1, Math.floor(fin(n) ? n : 1)), t = k % 100;
  return k + (t >= 11 && t <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] || 'th');
}
const divName = d => `${ordinal(d && d.n)} Division${d && d.g === true ? ' (Guard)' : ''}`;

/* ── the layout: the army record held to the ledger ── */
/* counts: the ledger's {m: {mk: count}} (functions/ca-ledger.js ledgerCounts); army: the record; bases: the nation's
   bases [{id, at}]. → {divs: {id: {b, n, at, g?, s: [slot]}}, rs: {base: [slot]}, loose: {m: {mk: c}}, home, bases: [id]}
   with only units the ledger holds, battalions left with none dropped, and the units no battalion names at home (the
   first base founded), in its Green battalion of their model (a new one after the others when it has none). With no
   base they stay loose. */
/* a division's readiness (#802; functions/ca-ready-core.js reads and writes it): its grade, the points it held and since
   when, kept as they are while well formed; anything else is dropped, and the division reads as grade I from its forming */
const rdKept = r => (plain(r) && Number.isInteger(r.gr) && r.gr >= 1 && r.gr <= 5 && Number.isInteger(r.p) && r.p >= 0 && r.p <= 40 && fin(r.t) ? { gr: r.gr, p: r.p, t: r.t } : null);
/* a division's commanding officer (#801; functions/ca-cmd-core.js reads and writes it): the name, the rank (an officer
   code of RANK_SLOTS), since when it holds the rank and the merit banked in it, kept as they are while well formed;
   anything else is dropped, and the division reads as commanded by a Colonel named from its id */
const cmdKept = c => (plain(c) && typeof c.nm === 'string' && /^[\p{L}][\p{L}' .-]{0,59}$/u.test(c.nm) && has(RANK_SLOTS, c.r) && Number.isInteger(c.r)
  && fin(c.t) && Number.isInteger(c.m) && c.m >= 0 && c.m <= 1e6 ? { nm: c.nm, r: c.r, t: c.t, m: c.m } : null);
/* the march a division is away on (#827; functions/ca-march.js): its id, kept while well formed. A division away cannot be
   changed, disbanded or sent on another march until it is home */
const mrKept = x => (idOk(x) ? x : null);
/* when a division last defended (#829: one battle a tick), kept as the resolver wrote it */
const dfKept = x => (fin(x) && x > 0 ? x : null);
/* the part of a unit its last battle left it owing (#830: losses are whole units), kept as the resolver wrote it */
const lcKept = x => (fin(x) && x >= 0 && x < 1 ? x : null);
/* a division's drill (#805; functions/ca-drill-core.js reads and writes it): when the last one began, and while one is under
   way when it ends, the experience it gives, the config's version and its due event. A division in a drill is not changed,
   disbanded or sent on a march until it is over */
function dlKept(l) {
  if (!plain(l) || !fin(l.t) || !(l.t > 0)) return null;
  return idOk(l.due) && fin(l.end) && l.end >= l.t && fin(l.xp) && l.xp >= 0 && l.xp <= EXP_BANDS.length - 1 ? { t: l.t, end: l.end, xp: l.xp, cv: Number.isInteger(l.cv) ? l.cv : 0, due: l.due } : { t: l.t };
}
const inDrill = d => !!(d && d.dl && d.dl.due);
/* the rank of a division's commander: its record's, or RANK_FIRST without one */
const rankOf = d => { const c = plain(d) ? cmdKept(d.c) : null; return c ? c.r : RANK_FIRST; };
function layoutOf(counts, army, bases) {
  const left = new Map(), key = (m, mk) => m + '\n' + mk;
  for (const [m, a] of Object.entries(plain(counts) ? counts : {})) if (idOk(m) && plain(a)) for (const [mk, c] of Object.entries(a)) if (markOk(mk) && countOk(c)) left.set(key(m, Number(mk)), c);
  const take = (m, mk, want) => { const k = key(m, mk), have = left.get(k) || 0, got = Math.min(want, have); left.set(k, have - got); return got; };
  const hold = sl => {
    const s = slotOf(sl);
    if (!s) return null;
    const u = {};
    for (const [mk, c] of Object.entries(s.u)) { const got = take(s.m, Number(mk), c); if (got) u[mk] = got; }
    return Object.keys(u).length ? { ...s, u, ...batOf(s, slotCount({ u })) } : null;
  };
  const A = plain(army) ? army : {}, D = plain(A.div) ? A.div : {}, R = plain(A.rs) ? A.rs : {};
  const list = (Array.isArray(bases) ? bases : []).filter(b => b && idOk(b.id)).sort((a, b) => (fin(a.at) ? a.at : 0) - (fin(b.at) ? b.at : 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const ids = list.map(b => b.id), home = ids[0] || '';
  const divs = {};
  for (const id of Object.keys(D).filter(idOk).sort().slice(0, DIVS_MAX)) {
    const d = plain(D[id]) ? D[id] : {}, rd = rdKept(d.rd), c = cmdKept(d.c), mr = mrKept(d.mr), df = dfKept(d.df), lc = lcKept(d.lc), dl = dlKept(d.dl);
    divs[id] = {
      b: idOk(d.b) ? d.b : '', n: Number.isInteger(d.n) && d.n > 0 ? d.n : 1, at: fin(d.at) ? d.at : 0, ...(d.g === true ? { g: true } : {}), ...(rd ? { rd } : {}), ...(c ? { c } : {}), ...(mr ? { mr } : {}), ...(df ? { df } : {}), ...(lc !== null ? { lc } : {}), ...(d.kc === true ? { kc: true } : {}), ...(dl ? { dl } : {}),
      s: (Array.isArray(d.s) ? d.s : []).slice(0, 40).map(hold).filter(Boolean),
    };
  }
  const rs = {};
  for (const b of Object.keys(R).filter(idOk).sort()) {
    const s = (Array.isArray(R[b]) ? R[b] : []).slice(0, RESERVE_MAX).map(hold).filter(Boolean);
    if (s.length) rs[b] = s;
  }
  const loose = {};
  for (const [k, c] of left) if (c > 0) { const [m, mk] = k.split('\n'); (loose[m] = loose[m] || {})[mk] = c; }
  if (home) for (const m of Object.keys(loose).sort()) {
    const r = rs[home] || (rs[home] = []), green = r.find(s => s.m === m && s.x === 0);
    if (green) { for (const [mk, c] of Object.entries(loose[m])) green.u[mk] = (green.u[mk] || 0) + c; green.u = unitsOf(green.u); green.pk = Math.max(green.pk, slotCount(green)); }
    else if (r.length < RESERVE_MAX) r.push({ m, x: 0, pk: Object.values(loose[m]).reduce((t, c) => t + c, 0), u: unitsOf(loose[m]), wc: 0 });
    else continue;
    delete loose[m];
  }
  return { divs, rs, loose, home, bases: ids };
}
/* the record's fields a layout writes back: div and rs, as Firestore keeps them (maps, no nested arrays) */
function layoutRecord(L) {
  const div = {}, rs = {};
  for (const [id, d] of Object.entries(L.divs)) div[id] = { b: d.b, n: d.n, at: d.at, ...(d.g ? { g: true } : {}), ...(d.rd ? { rd: { ...d.rd } } : {}), ...(d.c ? { c: { ...d.c } } : {}), ...(d.mr ? { mr: d.mr } : {}), ...(d.df ? { df: d.df } : {}), ...(lcKept(d.lc) !== null ? { lc: d.lc } : {}), ...(d.kc ? { kc: true } : {}), ...(d.dl ? { dl: { ...d.dl } } : {}), s: d.s.map(s => ({ m: s.m, x: s.x, pk: s.pk, u: { ...s.u }, ...hurtOf(s), ...batOf(s, slotCount(s)), ...inRefit(s) })) };
  for (const [b, list] of Object.entries(L.rs)) if (list.length) rs[b] = list.map(s => ({ m: s.m, x: s.x, pk: s.pk, u: { ...s.u }, ...hurtOf(s), ...batOf(s, slotCount(s)), ...inRefit(s) }));
  return { div, rs };
}
const copy = L => ({ divs: Object.fromEntries(Object.entries(L.divs).map(([id, d]) => [id, { ...d, ...(d.rd ? { rd: { ...d.rd } } : {}), ...(d.c ? { c: { ...d.c } } : {}), ...(d.dl ? { dl: { ...d.dl } } : {}), s: d.s.map(s => ({ ...s, u: { ...s.u } })) }])),
  rs: Object.fromEntries(Object.entries(L.rs).map(([b, l]) => [b, l.map(s => ({ ...s, u: { ...s.u } }))])), loose: L.loose, home: L.home, bases: L.bases.slice() });
/* the divisions at a base, in number order */
const divsAt = (L, b) => Object.entries(L.divs).filter(([, d]) => d.b === b).sort((x, y) => x[1].n - y[1].n || (x[0] < y[0] ? -1 : 1)).map(([id, d]) => ({ id, ...d }));

/* ── the limits a change keeps ── */
/* lim: {cat: {model: {branch, tier, role, name}}, slots: the config's div.slots, cap: {infantry, tanks, artillery} (the
   config's battalion.max), divs: {base: divisions its level holds} (bases.level.divisions)} */
const branchOf = (lim, m) => { const M = lim.cat && has(lim.cat, m) ? lim.cat[m] : null; return M && DIV_BRANCHES.includes(M.branch) ? M.branch : ''; };
const capOf = (lim, m) => { const b = branchOf(lim, m), c = b && lim.cap ? lim.cap[b] : 0; return Number.isInteger(c) && c > 0 ? c : 0; };
const slotsOf = lim => clamp(Number.isInteger(lim.slots) ? lim.slots : 0, 0, DIV_SLOTS_MAX);
/* the slot rule (#801; idea 478): the battalion slots division d may fill, the lower of its own (lim.slots) and its
   commander's rank's. A division not formed yet (d null) is commanded by a new commander, at RANK_FIRST */
const divSlots = (lim, d) => Math.min(slotsOf(lim), RANK_SLOTS[rankOf(d)]);
/* the refusal when a division has no free slot: the commander's rank when that is the lower limit */
const fullWhy = (lim, d) => (RANK_SLOTS[rankOf(d)] < slotsOf(lim) ? 'ca_div_rank' : 'ca_div_slots');
/* experience after c units of band x join a battalion of n units of band y: averaged by count (idea 473) */
const joinExp = (n, y, c, x) => (n + c > 0 ? r3((n * y + c * x) / (n + c)) : 0);
/* units by mark taken from a battalion: u {mark: count}, each at most what it holds, at least one unit in all */
function takeFrom(s, u) {
  const want = unitsOf(u), keys = Object.keys(want);
  if (!keys.length) no('ca_div_bad');
  for (const mk of keys) if (!((s.u[mk] || 0) >= want[mk])) no('ca_div_short', { mk: Number(mk), have: s.u[mk] || 0 });
  for (const mk of keys) { s.u[mk] -= want[mk]; if (!s.u[mk]) delete s.u[mk]; }
  return want;
}
/* units joining a battalion: their experience averaged in, the peak raised, any wounded who came with them added (h:
   {wc, wh}), all of them lying until the last is healed, and the battered among them (bt) */
function join(t, u, x, h) {
  const n = slotCount(t), c = Object.values(u).reduce((a, b) => a + b, 0);
  t.x = joinExp(n, t.x, c, x);
  for (const [mk, k] of Object.entries(u)) t.u[mk] = (t.u[mk] || 0) + k;
  t.u = unitsOf(t.u); t.pk = Math.max(t.pk, n + c);
  if (h && h.wc) { const wh = Math.max(t.wc && t.wh || 0, h.wh || 0); t.wc += h.wc; if (wh) t.wh = wh; }
  if (h && h.bt) t.bt = (t.bt || 0) + h.bt;
}
/* the battalion of a reserve that one coming into it joins: the same model and experience, neither in refit (#821) */
const twin = (r, s) => (s.rf ? undefined : r.find(x => !x.rf && x.m === s.m && Math.abs(x.x - s.x) < 1e-9));
/* a battalion going into a base's reserve: into one of the same model and experience there, or a new one */
function toReserve(L, b, s) {
  const r = L.rs[b] || (L.rs[b] = []), same = twin(r, s);
  if (same) join(same, s.u, s.x, { ...hurtOf(s), ...batOf(s, slotCount(s)) });
  else { if (r.length >= RESERVE_MAX) no('ca_div_reserve'); r.push({ ...s, u: { ...s.u } }); }
}
/* where a battalion is: {d, i} a division's slot, {b, i} a base's reserve → {list, s, b} */
function at(L, p) {
  if (p && has(p, 'd')) {
    const d = has(L.divs, p.d) ? L.divs[p.d] : null;
    if (!d) no('ca_div_none');
    if (d.mr) no('ca_div_away');
    if (inDrill(d)) no('ca_div_drill');
    if (!Number.isInteger(p.i) || !d.s[p.i]) no('ca_div_slot');
    return { list: d.s, s: d.s[p.i], b: d.b };
  }
  const list = p && idOk(p.b) && has(L.rs, p.b) ? L.rs[p.b] : null;
  if (!L.bases.includes(p && p.b)) no('ca_div_base');
  if (!list || !Number.isInteger(p.i) || !list[p.i]) no('ca_div_slot');
  return { list, s: list[p.i], b: p.b };
}

/* ── the three changes, on a layout: each returns a new layout and changes nothing it was given ── */
/* form a division at base b from battalions of its reserve: take [{i, u}], each reserve battalion i once, the units u of
   it becoming one slot. id, n (one above the nation's highest), at: the server's; c, its commander (#801: the server's
   cmdNew, functions/ca-cmd-core.js), kept when well formed; dl {t}: the last drill of a division disbanded before it, whose wait
   it takes over (#805) */
function divForm(L0, { b, take, id, at: when, c, dl }, lim) {
  const L = copy(L0), cmd = cmdKept(c), last = dlKept(dl);
  if (!L.bases.includes(b)) no('ca_div_base');
  if (Object.keys(L.divs).length >= DIVS_MAX) no('ca_div_many');
  if (divsAt(L, b).length >= (Number.isInteger(lim.divs && lim.divs[b]) ? lim.divs[b] : 0)) no('ca_div_room');
  const list = Array.isArray(take) ? take : [];
  if (!list.length) no('ca_div_empty');
  if (list.length > divSlots(lim, { c: cmd })) no(fullWhy(lim, { c: cmd }));
  if (new Set(list.map(t => t && t.i)).size !== list.length) no('ca_div_bad');
  const r = L.rs[b] || [], s = [];
  for (const t of list) {
    const src = Number.isInteger(t && t.i) ? r[t.i] : null;
    if (!src) no('ca_div_slot');
    if (src.rf) no('ca_div_refit');
    const had = slotCount(src), u = takeFrom(src, t.u), c = Object.values(u).reduce((a, k) => a + k, 0), cap = capOf(lim, src.m);
    if (!cap) no('ca_div_model');
    if (c > cap) no('ca_div_full', { cap });
    /* the wounded stay with what is left of the reserve battalion, or come along when all of it does */
    const all = !slotCount(src), bt = batGo(src, had, c);
    s.push({ m: src.m, x: src.x, pk: c, u, ...(all ? hurtOf(src) : { wc: 0 }), ...bt });
    if (all) src.wc = 0;
    src.pk = Math.max(slotCount(src), src.pk - c);
  }
  L.rs[b] = r.filter(x => slotCount(x) > 0);
  if (!L.rs[b].length) delete L.rs[b];
  const n = Object.values(L.divs).reduce((m, d) => Math.max(m, d.n), 0) + 1;
  if (!idOk(id) || has(L.divs, id)) no('ca_div_bad');
  L.divs[id] = { b, n, at: fin(when) ? when : 0, ...(cmd ? { c: cmd } : {}), ...(last ? { dl: { t: last.t } } : {}), s };
  return L;
}
/* move units between a battalion and another, at the same base: from {d, i} or {b, i}; to {d, i} (a battalion of the
   same model), {d} (a new slot of that division) or {b} (the base's reserve); u {mark: count} */
function divMove(L0, { from, to, u }, lim) {
  const L = copy(L0), F = at(L, from);
  const toRes = to && !has(to, 'd'), tb = toRes ? to.b : (has(L.divs, to && to.d) ? L.divs[to.d].b : null);
  if (!toRes && tb === null) no('ca_div_none');
  if (!toRes && L.divs[to.d].mr) no('ca_div_away');
  if (!toRes && inDrill(L.divs[to.d])) no('ca_div_drill');
  if (toRes && !L.bases.includes(tb)) no('ca_div_base');
  if (tb !== F.b) no('ca_div_far');
  if (toRes && !has(from, 'd')) no('ca_div_same');
  if (!toRes && has(from, 'd') && from.d === to.d && from.i === to.i) no('ca_div_same');
  if (F.s.rf) no('ca_div_refit');
  const s = F.s, had = slotCount(s), moved = takeFrom(s, u), c = Object.values(moved).reduce((a, k) => a + k, 0), all = !slotCount(s);
  const hurt = { ...(all ? hurtOf(s) : { wc: 0 }), ...batGo(s, had, c) };
  if (all) s.wc = 0;
  /* what is left keeps its band; its peak drops by what went, never below what it still holds */
  s.pk = Math.max(slotCount(s), s.pk - c);
  if (toRes) toReserve(L, tb, { m: s.m, x: s.x, pk: c, u: moved, ...hurt });
  else {
    const d = L.divs[to.d], cap = capOf(lim, s.m);
    if (!cap) no('ca_div_model');
    if (Number.isInteger(to.i)) {
      const t = d.s[to.i];
      if (!t) no('ca_div_slot');
      if (t.m !== s.m) no('ca_div_model');
      if (t.rf) no('ca_div_refit');
      if (slotCount(t) + c > cap) no('ca_div_full', { cap, room: Math.max(0, cap - slotCount(t)) });
      join(t, moved, s.x, hurt);
    } else {
      /* a new slot: the battalion that units left counts as gone if it is now empty, in the same division */
      const used = d.s.filter(x => x === s ? slotCount(x) > 0 : true).length;
      if (used >= divSlots(lim, d)) no(fullWhy(lim, d));
      if (c > cap) no('ca_div_full', { cap });
      d.s.push({ m: s.m, x: s.x, pk: c, u: moved, ...hurt });
    }
  }
  /* battalions left with no unit go */
  for (const d of Object.values(L.divs)) d.s = d.s.filter(x => slotCount(x) > 0);
  for (const b of Object.keys(L.rs)) { L.rs[b] = L.rs[b].filter(x => slotCount(x) > 0); if (!L.rs[b].length) delete L.rs[b]; }
  return L;
}
/* units built come in at base b (#819, functions/ca-order.js): c units of model m at mark mk, Green. Division d of that
   base takes them when it is home: its battalions of the model with room first (their experience averaged by count, as
   units moved in are), then new battalions while it has a free slot. The rest, or all of them with no division, go to the
   base's reserve: its Green battalion of the model, else a new one; when the reserve is full, into any battalion of the
   model there. What finds no place stays loose: the ledger holds it, and layoutOf puts it at the nation's first base once
   there is room. → {L: a new layout, div, rs, loose: the units that went to each} */
function divDeliver(L0, { b, d, m, mk, c }, lim) {
  const L = copy(L0), D = has(L.divs, d) ? L.divs[d] : null, cap = capOf(lim, m), bat = n => ({ m, x: 0, pk: n, u: { [mk]: n }, wc: 0 });
  let left = c;
  if (D && D.b === b && !D.mr && cap) {
    for (const s of D.s) {
      const n = s.m === m ? Math.min(left, cap - slotCount(s)) : 0;
      if (n > 0) { join(s, { [mk]: n }, 0); left -= n; }
    }
    while (left > 0 && D.s.length < divSlots(lim, D)) { const n = Math.min(left, cap); D.s.push(bat(n)); left -= n; }
  }
  const div = c - left;
  if (left > 0 && L.bases.includes(b)) {
    const r = L.rs[b] || [], any = r.find(x => x.m === m);
    if (r.length < RESERVE_MAX || twin(r, bat(left))) { toReserve(L, b, bat(left)); left = 0; }
    else if (any) { join(any, { [mk]: left }, 0); left = 0; }
  }
  return { L, div, rs: c - div - left, loose: left };
}
/* disband a division: every battalion of it goes to its base's reserve, with its experience */
function divDisband(L0, { d }) {
  const L = copy(L0), D = has(L.divs, d) ? L.divs[d] : null;
  if (!D) no('ca_div_none');
  if (D.mr) no('ca_div_away');
  if (inDrill(D)) no('ca_div_drill');
  if (!L.bases.includes(D.b)) no('ca_div_base');
  if (D.s.some(s => s.rf)) no('ca_div_refit');
  for (const s of D.s) toReserve(L, D.b, s);
  delete L.divs[d];
  return L;
}
/* the slot rule on a layout (#801; idea 478): each division keeps its first divSlots battalions, and the ones beyond
   wait in its base's reserve, with their experience (joining the reserve's battalion of the same model and experience,
   or one of their own). A battalion stays where it is only when the reserve is full and has none to join, or the
   division's base is not the nation's. → a new layout, with fit: [{d, b, m, x, c}] the battalions moved, in division id
   order (the page lists them as waiting) */
function divFit(L0, lim) {
  const L = copy(L0), fit = [];
  for (const id of Object.keys(L.divs).sort()) {
    const d = L.divs[id], room = divSlots(lim, d);
    /* a division away keeps its battalions with it until it is home */
    if (d.s.length <= room || !L.bases.includes(d.b) || d.mr) continue;
    const keep = d.s.slice(0, room);
    for (const s of d.s.slice(room)) {
      const r = L.rs[d.b] || [], same = twin(r, s);
      if (!same && r.length >= RESERVE_MAX) { keep.push(s); continue; }
      if (same) join(same, s.u, s.x, { ...hurtOf(s), ...batOf(s, slotCount(s)) }); else { r.push({ ...s, u: { ...s.u } }); L.rs[d.b] = r; }
      fit.push({ d: id, b: d.b, m: s.m, x: s.x, c: slotCount(s) });
    }
    d.s = keep;
  }
  L.fit = fit;
  return L;
}

/* ── what is inside: type, strengths and weaknesses ── */
/* each battalion's weight: its units at its tier's base rating (cfg.tierBase, the battle formula's; the tier itself
   while it has none), as the battle formula weighs a side's mix */
function weights(slots, cat, cfg) {
  const T = cfg && Array.isArray(cfg.tierBase) ? cfg.tierBase : null;
  return (Array.isArray(slots) ? slots : []).map(sl => {
    const M = cat && sl && has(cat, sl.m) ? cat[sl.m] : null, n = slotCount(sl);
    if (!M || !DIV_BRANCHES.includes(M.branch) || !n) return null;
    const r = T && fin(T[M.tier - 1]) && T[M.tier - 1] > 0 ? T[M.tier - 1] : M.tier || 1;
    return { sl, M, n, w: n * r };
  }).filter(Boolean);
}
/* a division's type (a key of DIV_TYPES) from its battalions (idea 54): Forming with none; Infantry, Armoured or
   Artillery when one branch has TYPE_AT of its weight; Mechanised when infantry and tanks together have it, with both
   there; Mixed otherwise */
function divType(slots, cat, cfg) {
  const W = weights(slots, cat, cfg), all = W.reduce((t, x) => t + x.w, 0);
  if (!(all > 0)) return 'forming';
  const sh = b => W.filter(x => x.M.branch === b).reduce((t, x) => t + x.w, 0) / all;
  const inf = sh('infantry'), tank = sh('tanks'), art = sh('artillery');
  if (inf >= TYPE_AT - 1e-9) return 'infantry';
  if (tank >= TYPE_AT - 1e-9) return 'armoured';
  if (art >= TYPE_AT - 1e-9) return 'artillery';
  if (inf > 0 && tank > 0 && inf + tank >= TYPE_AT - 1e-9) return 'mechanised';
  return 'mixed';
}
/* the enemy branches a land division meets, and the grounds, as the card names them */
const FOES = Object.freeze([['infantry', 0, 'against infantry'], ['tanks', 1, 'against armour'], ['artillery', 2, 'against artillery'], ['planes', 4, 'against aircraft']]);
const GROUNDS = Object.freeze([[0, 'on open ground'], [1, 'in the hills'], [2, 'in the mountains'], [3, 'in forest']]);
/* a division's strengths and weaknesses (idea 58), from its battalions: their models' counters against each branch and
   their strength on each ground (cfg.counter, cfg.terrain: the battle formula's tables, functions/ca-battle.js cfgFrom),
   weighed by each battalion's share; their experience; their models' roles; units MARKS_BEHIND marks or more behind
   their model's latest (opt.marks: {model: its latest mark}); battalions below half their peak. Without the tables yet,
   only what needs none. → {strong: [{k, t, v}], weak: [{k, t, v}]}: k a key, t the words, v how much (most first) */
function divTraits(slots, cat, cfg = {}, opt = {}) {
  const W = weights(slots, cat, cfg), all = W.reduce((t, x) => t + x.w, 0), strong = [], weak = [];
  if (!(all > 0)) return { strong, weak };
  const avg = f => W.reduce((t, x) => t + x.w * f(x), 0) / all;
  const C = cfg && plain(cfg.counter) ? cfg.counter : null, G = cfg && plain(cfg.terrain) ? cfg.terrain : null;
  const row = (tab, b, n) => (tab && Array.isArray(tab[b]) && tab[b].length === n && tab[b].every(fin) ? tab[b] : null);
  if (C && W.every(x => row(C, x.M.branch, 5))) for (const [b, j, t] of FOES) {
    const v = avg(x => row(C, x.M.branch, 5)[j]);
    if (v >= TRAIT_AT - 1e-9) strong.push({ k: 'vs-' + b, t, v }); else if (v <= -TRAIT_AT + 1e-9) weak.push({ k: 'vs-' + b, t, v });
  }
  if (G && W.every(x => row(G, x.M.branch, 4))) for (const [j, t] of GROUNDS) {
    const v = avg(x => row(G, x.M.branch, 4)[j]) - 1;
    if (v >= TRAIT_AT - 1e-9) strong.push({ k: 'on-' + j, t, v }); else if (v <= -TRAIT_AT + 1e-9) weak.push({ k: 'on-' + j, t, v });
  }
  /* experience, by count: Veteran or better on average is a strength, all but untried a weakness */
  const units = W.reduce((t, x) => t + x.n, 0), xp = W.reduce((t, x) => t + x.n * x.sl.x, 0) / units;
  if (xp >= 2 - 1e-9) strong.push({ k: 'exp', t: `${EXP_BANDS[Math.min(EXP_BANDS.length - 1, Math.floor(xp + 1e-9))]} troops`, v: xp / 10 });
  else if (xp < 0.5) weak.push({ k: 'exp', t: 'untried: no battle experience yet', v: -0.05 });
  /* the models' roles, by weight: built to attack or to hold */
  const role = r => W.filter(x => x.M.role === r).reduce((t, x) => t + x.w, 0) / all;
  if (role('offensive') >= 0.6 - 1e-9) strong.push({ k: 'role', t: 'built to attack', v: 0.06 });
  else if (role('defensive') >= 0.6 - 1e-9) strong.push({ k: 'role', t: 'built to hold ground', v: 0.06 });
  /* marks behind, per model, all its battalions together */
  const latest = opt && plain(opt.marks) ? opt.marks : {}, behind = new Map();
  for (const x of W) {
    const top = Number.isInteger(latest[x.sl.m]) ? latest[x.sl.m] : 0;
    if (!top) continue;
    const old = Object.entries(x.sl.u).filter(([mk]) => top - Number(mk) >= MARKS_BEHIND).reduce((t, [, c]) => t + c, 0);
    const e = behind.get(x.sl.m) || { m: x.M, old: 0, n: 0 };
    e.old += old; e.n += x.n; behind.set(x.sl.m, e);
  }
  for (const [m, e] of behind) if (e.old) weak.push({ k: 'marks-' + m, t: `${e.old} of ${e.n} ${e.m.name || m} ${e.old === 1 ? 'is' : 'are'} ${MARKS_BEHIND} marks or more behind`, v: -0.04 });
  const low = W.filter(x => x.n * 2 < x.sl.pk).length;
  if (low) weak.push({ k: 'low', t: `${low === 1 ? 'a battalion' : low + ' battalions'} below half strength`, v: -0.03 });
  strong.sort((a, b) => b.v - a.v);
  weak.sort((a, b) => a.v - b.v);
  /* opt.all: every one of them, for a page that picks those that matter on one hex (game/lazy/casend.js, #826) */
  const most = opt && opt.all === true ? Infinity : 4;
  return { strong: strong.slice(0, most), weak: weak.slice(0, most) };
}

/* ── the requests, checked before anything is read ── */
const posOk = p => plain(p) && ((idOk(p.d) && !has(p, 'b')) || (idOk(p.b) && !has(p, 'd')));
const unitsReq = u => { if (!plain(u)) return null; const k = Object.keys(u); return k.length && k.length <= MARKS_MAX && k.every(x => markOk(x) && countOk(u[x])) ? unitsOf(u) : null; };
/* op caDivNew {rv, b, take: [{i, u}]}, caDivMove {rv, from, to, u}, caDivDisband {rv, d} → the request, cleaned, or
   refused (ca_div_bad) */
function divInput(op, d) {
  const rv = d && d.rv;
  if (!Number.isInteger(rv) || rv < 0 || rv > 1e12) no('ca_div_bad');
  if (op === 'caDivNew') {
    const take = d.take;
    if (!idOk(d.b) || !Array.isArray(take) || take.length > DIV_SLOTS_MAX) no('ca_div_bad');
    const list = take.map(t => ({ i: t && t.i, u: unitsReq(t && t.u) }));
    if (list.some(t => !Number.isInteger(t.i) || t.i < 0 || t.i >= RESERVE_MAX || !t.u)) no('ca_div_bad');
    return { rv, b: d.b, take: list };
  }
  if (op === 'caDivMove') {
    const { from, to } = d, u = unitsReq(d.u);
    if (!posOk(from) || !Number.isInteger(from.i) || from.i < 0 || from.i >= 40 || !posOk(to) || !u) no('ca_div_bad');
    if (has(to, 'i') && (!has(to, 'd') || !Number.isInteger(to.i) || to.i < 0 || to.i >= DIV_SLOTS_MAX)) no('ca_div_bad');
    return { rv, from: has(from, 'd') ? { d: from.d, i: from.i } : { b: from.b, i: from.i }, to: has(to, 'd') ? { d: to.d, ...(has(to, 'i') ? { i: to.i } : {}) } : { b: to.b }, u };
  }
  if (op === 'caDivDisband') {
    if (!idOk(d.d)) no('ca_div_bad');
    return { rv, d: d.d };
  }
  return no('ca_div_bad');
}
/* the units of a battalion to send, newest marks first: n of them (all when n is more) → {mark: count} */
function unitsTake(sl, n) {
  const out = {};
  let k = Math.max(0, Math.floor(fin(n) ? n : 0));
  for (const mk of Object.keys(sl && plain(sl.u) ? sl.u : {}).sort((a, b) => b - a)) { if (!k) break; const c = Math.min(k, sl.u[mk]); if (c > 0) { out[mk] = c; k -= c; } }
  return out;
}
/* the model catalogue (functions/ca-models.json) */
const CAT = {"boltRifle":{"branch":"infantry","tier":1,"role":"balanced","name":"Bolt-action rifle"},"subMachineGun":{"branch":"infantry","tier":2,"role":"offensive","name":"Submachine gun"},"lightMachineGun":{"branch":"infantry","tier":2,"role":"defensive","name":"Light machine gun"},"assaultRifle":{"branch":"infantry","tier":3,"role":"offensive","name":"Assault rifle"},"semiAutoRifle":{"branch":"infantry","tier":3,"role":"balanced","name":"Semi-automatic rifle"},"gpMachineGun":{"branch":"infantry","tier":3,"role":"defensive","name":"General-purpose machine gun"},"landship":{"branch":"tanks","tier":1,"role":"balanced","name":"Landship"},"cavalryTank":{"branch":"tanks","tier":2,"role":"offensive","name":"Cavalry tank"},"infantryTank":{"branch":"tanks","tier":2,"role":"defensive","name":"Infantry tank"},"assaultGun":{"branch":"tanks","tier":3,"role":"offensive","name":"Assault gun"},"mediumTank":{"branch":"tanks","tier":3,"role":"balanced","name":"Medium tank"},"tankDestroyer":{"branch":"tanks","tier":3,"role":"defensive","name":"Tank destroyer"},"fieldGun":{"branch":"artillery","tier":1,"role":"balanced","name":"Field gun"},"lightHowitzer":{"branch":"artillery","tier":2,"role":"offensive","name":"Light howitzer"},"antiTankGun":{"branch":"artillery","tier":2,"role":"defensive","name":"Anti-tank gun"},"rocketArtillery":{"branch":"artillery","tier":3,"role":"offensive","name":"Rocket artillery"},"spHowitzer":{"branch":"artillery","tier":3,"role":"balanced","name":"Self-propelled howitzer"},"antiAircraftGun":{"branch":"artillery","tier":3,"role":"defensive","name":"Anti-aircraft gun"}};
return Object.freeze({EXP_BANDS, EXP_RANKS, DIV_BRANCHES, UNIT_WORDS, DIV_TYPES, TYPE_AT, TRAIT_AT, MARKS_BEHIND, DIVS_MAX, RANK_SLOTS, RANK_FIRST, DIV_WHY, divNo, slotCount, rfKept, slotOf, ordinal, divName, rdKept, cmdKept, mrKept, dfKept, lcKept, dlKept, inDrill, rankOf, layoutOf, layoutRecord, divsAt, capOf, divSlots, joinExp, divForm, divMove, divDeliver, divDisband, divFit, divType, divTraits, divInput, unitsTake, CAT});
};
