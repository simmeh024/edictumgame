/* ───── the World Gateway's rules (30 December 2026; docs/world-gateway.md) ─────
   What the server checks when nations of two regions link up, and what the game has to agree with: the same numbers stand in
   WG_RULES of the game (2027-01-02-world-gateway.js), and test/gateway-rules.test.mjs holds the two to each other.

   A link (regionLinks/{uid of the one who asked}_{its id}) is
     k      twin  two cities, one of each nation, are twinned
            fly   a passenger flight from a's Gateway to b's Airport
            deal  a's goods for b's by air, ag and bg [resource, a day]
            cons  a's consulate with b
            fleet a world airline, nm its name, m {uid: {nm, rg, ok}}, its founder a
            aid   materials on their way to b, which asked for help: cg {resource: units}
     a, b   the two nations (no b for a fleet), an, bn their names, ra, rb their regions; p every nation in it, r every region
     st     offered until x, active since at, declined, or over (ob ended it at ot); the last two go once the other side has
            seen them, so that its game can say so and give back what was paid
     ca, cb the hexes it starts from and lands on (a twin's: the cities), cn, dn the names of those cities
     v      whose Gateway a flies through (a layover), if not its own or its region's; vn its name
     al     the airlines, fl the flags, tr the Tourism, g 0 when the Airport is gone, sh the share of a deal it can deliver, sy when each
            was last told (gwSync); gb the guest book {uid: {x, t}}
   What anything pays is worked out by the game. The state of the world is one document, gatewayState/world:
     n {pair: links between two regions}, cl {pair: closed until} by the Council, w the week, fair {rg, w} the region that
     holds the World Fair, last {w, L [[region, links]]} last week's table, help {uid: {nm, rg, t, n}} who asks for help, op
     {region: since when its Regional Gateway is open}. A Regional Gateway being paid for is gatewayState/r-<region>. */
const DAY = 86400000;
export const GW = {
  tier: 4, near: 2, offer: 5 * DAY, max: { twin: 1, fly: 3, deal: 2, cons: 5, fleet: 1 }, trade: 3, one: 1, land: 6,
  units: [25, 500], fair: 1.25, worth: { food: 1, timber: 1, iron: 1.5, oil: 2, goods: 2 }, bridge: 10, lane: 14 * DAY,
  fleet: { min: 3, max: 6, nm: [3, 24] }, aid: { units: 500, each: 7 * DAY, per: 3, crisis: 3 * DAY, ask: 3 * DAY }, book: 90,
  fund: { food: 6000, goods: 4000, oil: 2500, iron: 2000 },
};
export const GW_KINDS = ['twin', 'fly', 'deal', 'cons', 'fleet', 'aid'], GW_RES = ['food', 'timber', 'iron', 'oil', 'goods'];
export const GW_ID = /^[a-z0-9]{6,16}$/, GW_DOC = /^[\w-]{1,128}_[a-z0-9]{6,16}$/;
/* where every region lies on the Great Map (the game's WORLD_AT and WORLD, 2026-12-28-air-routes.js) */
export const WORLD = { W: 4400, H: 2760, near: 390, far: 2995 };
export const WORLD_AT = { northernpale: [1413,255,-29], frostmarch: [3477,338,-29], stormwrack: [1925,434,20], sunkenkingdoms: [852,312,-30], driftlands: [3183,856,68], ashen: [1503,1138,23], cedarshore: [1073,716,-3], ambershallows: [2490,307,-111], greywater: [409,568,-27], silentmoors: [2968,203,4], inlandseas: [3634,716,-111], thornwood: [2461,1186,-157], ironsteppe: [2664,808,-164], scatteredcrown: [1603,744,20], highcrags: [2080,924,6], meridian: [3387,1336,0], wildwood: [29,868,102], longvalley: [2841,1421,29], gilded: [680,972,-104], mistral: [3849,1599,13], turquoise: [1994,1373,-26], jadeterraces: [960,1811,25], hollow: [1284,1505,29], cypressbayou: [3915,1179,102], cloudspine: [4360,1353,118], lanterncoast: [367,1608,17], rumcays: [2884,1875,-153], saffron: [1992,2109,68], obsidianrim: [3402,2182,-28], jaguarhighlands: [2324,2528,-86], emberisles: [281,2039,12], terra: [4045,2450,-6], coralreach: [1574,2474,-161], verdantbasin: [756,2248,98], acaciaplains: [3900,2048,-37], condorheights: [4252,1791,36], redoutback: [1580,1995,-106], windward: [2667,2199,20], australice: [2369,1746,23], birchlands: [182,214,-9], storiedrealms: [4066,222,7], sardinecoast: [4050,664,98], peacockhills: [3408,1735,-4], vanillacoast: [1094,2462,104], fernlands: [182,2432,12] };
/* how many hexes a flight between two regions takes: lo to the closest pair, hi to the two furthest apart (airFarD) */
export function farHexes(a, b, lo = 400, hi = 600) {
  const p = WORLD_AT[a], q = WORLD_AT[b]; if (!p || !q) return (lo + hi) / 2;
  const x = Math.abs(p[0] - q[0]), dx = Math.min(x, WORLD.W - x), dy = p[1] - q[1];
  return lo + Math.round((hi - lo) * Math.min(1, Math.max(0, (Math.sqrt(dx * dx + dy * dy) - WORLD.near) / (WORLD.far - WORLD.near))));
}
const num = v => typeof v === 'number' && Number.isFinite(v) ? v : 0, arr = v => Array.isArray(v) ? v : [], obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
export const pairOf = (a, b) => a < b ? a + '|' + b : b + '|' + a;
/* the week, from Monday 00:00 UTC (5 January 1970 was a Monday) */
export const gwWeek = now => Math.floor((now - 4 * DAY) / (7 * DAY));

/* a nation's finished Airports, the best first: [{c, t, ln, nm}], from its saved record */
export function gwPorts(rec, now) {
  const out = [];
  for (const c of arr(rec && rec.cities)) for (const b of arr(c && c.b)) {
    if (!b || b.k !== 'airport' || !(num(b.d) > 0 && b.d <= now)) continue; const tu = obj(b.tu), up = num(tu.d) > 0 && tu.d <= now;
    out.push({ c: c.c, t: Math.min(4, Math.max(1, Math.floor(num(up ? tu.l : b.tr)) || 1)), ln: String((up ? tu.ln : b.ln) || ''), nm: cityName(rec, c) });
  }
  return out.sort((p, q) => q.t - p.t || p.c - q.c);
}
export function cityName(rec, c) { const s = c && typeof c.nm === 'string' && c.nm.trim() || c && typeof c.name === 'string' && c.name.trim() || (rec && typeof rec.capital === 'string' && rec.capital) || 'its capital'; return s.slice(0, 40); }
/* how a nation reaches other regions: {w 'own', A} by a Gateway of its own; {w 'region', A} by its region's; {w 'lay', A} by
   the Gateway of host (its record), which has not shut it to others; or null. A its own Airport the flight starts from */
export function gwAccess(rec, now, open, host) {
  const P = gwPorts(rec, now), A = P[0]; if (!A) return null;
  if (A.t >= GW.tier) return { w: 'own', A }; if (A.t < GW.near) return null;
  if (open) return { w: 'region', A };
  return host && !host.gwno && gwPorts(host, now).some(p => p.t >= GW.tier) ? { w: 'lay', A } : null;
}
/* the most links of a kind a nation may have asked for: a guest at another's Gateway has one of each */
export function gwMax(k, acc) { const m = GW.max[k] || 0; return acc.w === 'own' ? k === 'deal' && acc.A.ln === 'hub' ? GW.trade : m : Math.min(GW.one, m); }
/* the two sides of a deal, cleaned: [resource, whole units a day] */
export function gwSide(v) { const [r, n] = arr(v); return GW_RES.includes(r) && Number.isInteger(n) && n >= GW.units[0] && n <= GW.units[1] ? [r, n] : null; }
/* are they worth about the same: neither side more than GW.fair times the other */
export function gwFair(a, b) { const x = a[1] * GW.worth[a[0]], y = b[1] * GW.worth[b[0]]; return Math.max(x, y) <= Math.min(x, y) * GW.fair + 1e-9; }
/* materials for an aid flight: {resource: units}, GW.aid.units at most together; null when there are none */
export function gwCargo(v, max = GW.aid.units) { const o = {}; let t = 0; for (const r of GW_RES) { const n = obj(v)[r]; if (n === undefined) continue; if (!Number.isInteger(n) || n <= 0) return null; o[r] = n; t += n; } return t > 0 && t <= max ? o : null; }
/* has a crisis hit it: one on its desk now, or one dealt with in the last GW.aid.crisis */
export const gwCrisis = (rec, now) => arr(rec && rec.inbox).some(x => x && x.cr) || now - num(rec && rec.crt) < GW.aid.crisis && num(rec && rec.crt) > 0;

/* ── the state of the world ── */
export function gwState(v) { const s = obj(v); return { n: { ...obj(s.n) }, cl: { ...obj(s.cl) }, w: num(s.w), fair: obj(s.fair).rg ? s.fair : null, last: obj(s.last).L ? s.last : null, help: { ...obj(s.help) }, op: { ...obj(s.op) } }; }
/* the regions by how many links they have, the most first */
export function gwTable(n) { const m = {}; for (const [k, v] of Object.entries(obj(n))) if (v > 0) for (const r of k.split('|')) m[r] = (m[r] || 0) + v; return Object.entries(m).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); }
/* the state as it stands now: a new week keeps the old one's table and hands the World Fair to its first region; lanes whose
   time is up are open again, and calls for help older than GW.aid.ask are gone */
export function gwRoll(s, now) {
  const w = gwWeek(now); if (!s.w) s.w = w;
  if (s.w < w) { const L = gwTable(s.n).slice(0, 10); s.last = { w: s.w, L: L.map(([r, n]) => ({ r, n })) }; s.fair = L.length ? { rg: L[0][0], w } : null; s.w = w; }
  for (const k in s.cl) if (!(num(s.cl[k]) > now)) delete s.cl[k];
  for (const k in s.help) if (now - num(obj(s.help[k]).t) > GW.aid.ask) delete s.help[k];
  return s;
}
export function gwCount(s, regs, by) { const L = [...new Set(regs)]; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const k = pairOf(L[i], L[j]), v = num(s.n[k]) + by; if (v > 0) s.n[k] = v; else delete s.n[k]; } return s; }
export const gwShut = (s, a, b, now) => num(obj(s && s.cl)[pairOf(a, b)]) > now;
/* the regions a link counts between: a fleet's are those of its members who joined */
export const gwRegs = V => V.k === 'fleet' ? [...new Set(Object.values(obj(V.m)).filter(m => m.ok).map(m => m.rg))] : [V.ra, V.rb];
export const gwLive = V => !!V && V.st === 'active';
export const gwWaiting = (V, now) => !!V && V.st === 'offered' && now < num(V.x);
/* does it count against the limits of nation id: what it asked for, and a twin or a world airline on either side */
export const gwHolds = (V, id, k, now) => V.k === k && (gwLive(V) || gwWaiting(V, now)) && (k === 'fleet' ? !!(V.m[id] && (V.m[id].ok || V.a === id)) : k === 'twin' ? V.a === id || V.b === id && gwLive(V) : V.a === id);
