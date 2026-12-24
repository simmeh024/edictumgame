/* The construction queue (game/edictum.html, "the construction queue"): what the server holds a nation's works to.

   Every city has three crews, each on one work at a time: the builders (new buildings, c.b {k, s, d, p}), the upgrade
   crew (a building's coloured upgrades: uu {u, s, d, p} under way, uq [{u, s, d, p, q}] waiting after it; or a retool,
   tu) and the masons (walls: wu {l, s, d, p}, wq [...]). A work ordered while its crew is busy waits in the nation's one
   queue: at most BQ_BASE works for everyone, BQ_CLUB while the Chancery Club covers the moment (the membership's runs in
   shop/<uid>.vip). Works under way do not count. Waiting works are paid for when ordered: p is what they cost.

   functions/civic.js (settleSave) calls bqSettle on every save, by the server's clock, for the cities the saved record
   already had (a city founded or taken in this save has nothing of its own to check yet). It holds the queue: the works
   waiting at the server's time. Works under way are the game's, as they were before the queue (a test or an older build
   that finishes one early is left alone):
     - a new waiting work (one the saved record did not have) takes at least what its building's hours allow (BQ_B, times
       BQ_MIN_K, the most every speed-up together can take off; BQ_QUICK_MS for one of a nation's first three buildings),
       and an upgrade or wall level follows the one below it;
     - a work the saved record had waiting keeps at least the time it had (reordering and timing a crew again move its
       start and end together);
     - a new or moved waiting work does not overlap the one ahead of it in its crew: it starts when that one ends (and an
       upgrade no sooner than its building is up);
     - no more works wait than the room allows; past it (the Club ended, or a forged save), the newest new works come out,
       with what they cost back in the stockpile. Works the saved record already had waiting stay.
   What the save asked that the rules do not allow is taken back or retimed, and bqSettle says what it changed (x: the
   works taken out, f: the works given another start and end): the game does the same (edictum:saved, detail.bq).
   The stockpile itself is the game's to count, as before: the server checks the queue's room and times, not a nation's
   materials. Pure: test/build-queue.test.mjs runs it, and checks BQ_B against the game's buildings. */
export const BQ_BASE = 5, BQ_CLUB = 8, BQ_SKEW = 3600000, BQ_SLACK = 1000, BQ_MIN_K = 0.1, BQ_QUICK_MS = 110000;
/* each building's hours (BUILDINGS[k].h), generated from the game (node test/lib-buildings.mjs); null: timed otherwise */
export const BQ_B = {"farm":2,"sawmill":2,"mine":2,"oilwell":6,"orepit":4,"factory":4,"harbour":4,"market":3,"university":6,"hospital":4,"housing":3,"theatre":3,"barracks":4,"fortress":6,"cathedral":24,"library":24,"colossus":24,"wall":24,"spaceport":24,"tslodge":4,"tsoasis":4,"tsbeacon":4,"tsobserv":4,"tsmason":4,"tsgrain":4,"rail":5,"stadium":6,"power":6,"airport":8,"vfarm":8,"fusion":24,"arcology":36,"hyperloop":24,"orbital":72,"elevator":72,"lunar":96,"palace":8,"mint":6,"monastery":4,"oracle":6,"parliament":6,"press":5,"collfarm":3,"culture":6,"secpol":6,"parade":4,"exchange":8,"freeport":4,"outfit":3,"caravan":4,"maproom":5,"xclub":12,"diplo":6,"cbank":12,"court":4,"baths":4,"recycle":4,"reserve":2,"observ":6,"gardens":24,"aqueduct":5,"temple":3,"philo":3,"conserv":6,"digs":8,"granary":3,"mctrl":4,"dsts":8,"robo":12,"crewc":24,"brewery":3,"cannery":4,"techcol":8,"teachhosp":10,"datacen":10,"signals":8,"windfarm":6,"scipark":16,"polarst":12,"filmst":10,"natarch":8,"drillyard":4,"armoury":6,"dockyard":5,"milhosp":5,"shorebat":6,"residence":10,"staffhq":12,"treasury":6,"goldmine":12,"highways":5,"bridgewk":6,"hydro":6,"lockwk":6,"tunnelwk":12,"customs":6,"counting":6,"assay":8,"savings":6,"keyhall":8,"warehouse":null};
export const BQ_W = ["cathedral","library","colossus","wall","spaceport","elevator","lunar","gardens"];
/* the upgrade blocks' and wall levels' share of time (the game's CX_UG h and CX_WALL h) */
export const BQ_UG_H = [0.5, 0.8, 1.2, 1.7, 2.4], BQ_WALL_H = [0, 4, 8, 12];
const RES = ['food', 'timber', 'iron', 'oil', 'goods'];
const num = v => typeof v === 'number' && Number.isFinite(v) ? v : NaN;
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const arr = v => Array.isArray(v) ? v : [];

/* the room at a moment, from the shop record's runs ([{s, e}]) */
export function bqClubAt(vip, t) { return arr(vip && vip.runs).some(r => r && num(r.s) <= t && t < num(r.e)); }
export const bqCapAt = (vip, t) => bqClubAt(vip, t) ? BQ_CLUB : BQ_BASE;

/* every work of a record's cities: {id, w (b, u, w or t, a retool), cid, k, u|l, s, d, p, ref (to change it)} */
export function bqWorks(n) {
  const out = [];
  for (const c of arr(n && n.cities)) {
    if (!isObj(c) || typeof c.id !== 'string') continue;
    for (const b of arr(c.b)) {
      if (!isObj(b) || typeof b.k !== 'string') continue;
      if (Number.isFinite(b.s) && Number.isFinite(b.d)) out.push({ id: c.id + ':' + b.k, w: 'b', cid: c.id, k: b.k, s: b.s, d: b.d, p: b.p, ref: b, c });
      for (const q of [b.uu, ...arr(b.uq)]) if (isObj(q) && Number.isInteger(q.u) && Number.isFinite(q.s) && Number.isFinite(q.d))
        out.push({ id: c.id + ':' + b.k + ':' + q.u, w: 'u', cid: c.id, k: b.k, u: q.u, s: q.s, d: q.d, p: q.p, ref: q, b, c });
      if (isObj(b.tu) && Number.isFinite(b.tu.s) && Number.isFinite(b.tu.d)) out.push({ id: c.id + ':' + b.k + ':t', w: 't', cid: c.id, k: b.k, s: b.tu.s, d: b.tu.d, ref: b.tu, b, c });
    }
    for (const q of [c.wu, ...arr(c.wq)]) if (isObj(q) && Number.isInteger(q.l) && Number.isFinite(q.s) && Number.isFinite(q.d))
      out.push({ id: c.id + ':w' + q.l, w: 'w', cid: c.id, k: '', l: q.l, s: q.s, d: q.d, p: q.p, ref: q, c });
  }
  return out;
}
/* the least time a new work may take. The floor is a span of the region's own time, like the work it measures: span
   says how long such a span takes in real time, the span itself anywhere but the Forbidden Reach, where a work takes a
   quarter of it (docs/forbidden-reach.md, part 0 PR 9b). */
export function bqMinMs(x, quick, span = ms => ms) {
  if (x.w === 'b') {
    if (!Object.hasOwn(BQ_B, x.k)) return span(BQ_QUICK_MS);
    const h = BQ_B[x.k];
    if (h == null) return 0;
    if (quick && !BQ_W.includes(x.k)) return span(BQ_QUICK_MS);
    return span(h * 3600000 * BQ_MIN_K);
  }
  if (x.w === 'u') { const h = BQ_B[x.k]; return span(h ? h * BQ_UG_H[Math.min(4, Math.max(0, x.u - 1))] * 3600000 * BQ_MIN_K : BQ_QUICK_MS); }
  if (x.w === 'w') return span((BQ_WALL_H[x.l] || 4) * 3600000 * BQ_MIN_K);
  return 0;
}
const lane = w => w === 't' ? 'u' : w;
/* refund what a work cost into the record's stockpile (its snapshot at stockAt) */
function refund(n, p) {
  if (!isObj(p)) return;
  if (!isObj(n.stock)) n.stock = {};
  for (const r of RES) { const v = num(p[r]); if (v > 0) n.stock[r] = (Number.isFinite(n.stock[r]) ? n.stock[r] : 0) + Math.min(v, 1e7); }
}
/* take a work out of the record: a building with its upgrades, an upgrade or wall level with those above it */
function takeOut(n, x, all, gone) {
  const drop = [x, ...all.filter(y => !gone.has(y.id) && y.cid === x.cid && y !== x && (
    x.w === 'b' && y.w === 'u' && y.k === x.k || x.w === 'u' && y.w === 'u' && y.k === x.k && y.u > x.u || x.w === 'w' && y.w === 'w' && y.l > x.l))];
  for (const y of drop) {
    if (gone.has(y.id)) continue;
    gone.add(y.id);
    refund(n, y.p);
    if (y.w === 'b') y.c.b = arr(y.c.b).filter(b => b !== y.ref);
    else if (y.w === 'u') { if (y.b.uu === y.ref) delete y.b.uu; y.b.uq = arr(y.b.uq).filter(q => q !== y.ref); if (!y.b.uq.length) delete y.b.uq; }
    else if (y.w === 'w') { if (y.c.wu === y.ref) delete y.c.wu; y.c.wq = arr(y.c.wq).filter(q => q !== y.ref); if (!y.c.wq.length) delete y.c.wq; }
  }
}

/* n: the record this save asks for (changed in place); before: the saved record; now: the server's time; savedAt: when the
   saved record was written (its ts); cap: the room now (bqCapAt, read by the caller only when more than BQ_BASE wait);
   span: how long a span of the caller's own region's time takes in real time (bqMinMs) */
export function bqSettle(n, before, now, savedAt, cap = BQ_BASE, span = ms => ms) {
  const kept = { ok: true };
  if (!isObj(n) || !isObj(before) || !Array.isArray(n.cities)) return kept;
  const had = new Map(bqWorks(before).map(x => [x.id, x]));
  const oldCities = new Set(arr(before.cities).filter(isObj).map(c => c.id));
  const quick = arr(before.cities).reduce((s, c) => s + arr(c && c.b).length, 0) < 3;
  let all = bqWorks(n).filter(x => oldCities.has(x.cid));
  const gone = new Set(), fixed = new Map();
  /* 1. a new waiting work: long enough, after its block or level below */
  /* new: not in the saved record, or there finished and here going again (built again, or a block fitted again after a retool) */
  const isNew = x => { const o = had.get(x.id); return !o || o.d <= now && x.d > now && o.s !== x.s; };
  const waitsNow = x => x.w !== 't' && x.s > now + BQ_SLACK;
  for (const x of all) {
    if (gone.has(x.id) || !isNew(x) || !waitsNow(x)) continue;
    const short = x.d - x.s < bqMinMs(x, quick, span) - BQ_SLACK;
    const orphan = x.w === 'u' && x.u > 1 && !all.some(y => y.w === 'u' && y.cid === x.cid && y.k === x.k && y.u === x.u - 1) && !(Number.isInteger(x.b.ug) ? x.b.ug >= x.u - 1 : false)
      || x.w === 'w' && x.l > 1 && !all.some(y => y.w === 'w' && y.cid === x.cid && y.l === x.l - 1) && !((x.c.wl || 0) >= x.l - 1)
      || x.w === 'u' && (x.u < 1 || x.u > 5) || x.w === 'w' && (x.l < 1 || x.l > 3);
    if (short || orphan) takeOut(n, x, all, gone);
  }
  /* 2. a work the saved record had waiting keeps its time */
  for (const x of all) {
    if (gone.has(x.id)) continue;
    const o = had.get(x.id);
    if (!o || o.s <= now || o.d <= now || x.w === 't') continue;
    const was = o.d - o.s;
    if (x.d - x.s < was - BQ_SLACK) { x.ref.d = x.ref.s + was; x.d = x.ref.d; fixed.set(x.id, x); }
  }
  all = all.filter(x => !gone.has(x.id));
  /* 3. one work at a time in each crew: a new or moved work that overlaps the one ahead starts when it ends */
  const byLane = new Map();
  for (const x of all) { if (x.d <= now) continue; const key = x.cid + '|' + lane(x.w); if (!byLane.has(key)) byLane.set(key, []); byLane.get(key).push(x); }
  for (const L of byLane.values()) {
    L.sort((a, b) => a.s - b.s || (a.u || a.l || 0) - (b.u || b.l || 0));
    let end = -Infinity;
    for (const x of L) {
      const o = had.get(x.id), moved = !o || o.s !== x.s || o.d !== x.d;
      let at = end;
      if (x.w === 'u') { const bw = all.find(y => y.w === 'b' && y.cid === x.cid && y.k === x.k); if (bw && bw.d > now) at = Math.max(at, bw.d); }
      if (moved && waitsNow(x) && x.s < at - BQ_SLACK) { const ms = x.d - x.s; x.ref.s = at; x.ref.d = at + ms; x.s = at; x.d = at + ms; fixed.set(x.id, x); }
      end = Math.max(end, x.d);
    }
  }
  /* 4. the room: works waiting at the server's time */
  const waits = x => !gone.has(x.id) && x.w !== 't' && x.s > now + BQ_SLACK, wasWaiting = x => had.has(x.id) && had.get(x.id).s > now;
  const allowed = Math.max(cap, all.filter(x => waits(x) && wasWaiting(x)).length);
  if (all.filter(waits).length > allowed)
    for (const x of all.filter(x => waits(x) && !wasWaiting(x)).sort((a, b) => b.s - a.s)) {
      if (all.filter(waits).length <= allowed) break;
      if (!gone.has(x.id)) takeOut(n, x, all, gone);
    }
  if (gone.size || fixed.size) {
    kept.ok = false;
    kept.now = now;
    if (gone.size) kept.x = [...gone].slice(0, 60);
    const f = [...fixed.values()].filter(x => !gone.has(x.id)).slice(0, 60).map(x => ({ id: x.id, s: x.s, d: x.d }));
    if (f.length) kept.f = f;
  }
  return kept;
}
/* how many works wait in a record at a moment (whether the caller needs to read the Club's runs) */
export function bqWaitingCount(n, now) { return bqWorks(n).filter(x => x.w !== 't' && x.s > now + BQ_SLACK).length; }
