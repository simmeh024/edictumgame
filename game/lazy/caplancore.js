// GENERATED from functions/ca-plan-core.js by tools/ca-plan-lazy.mjs: do not edit. After changing it, run
//   node tools/ca-plan-lazy.mjs
// The Defence Plan's rules of Operation Citadel Ares as a lazy page (docs/ca-plan.md): the very module the server runs.
(window.EdictumLazy||(window.EdictumLazy={})).caplancore=function(G){
'use strict';
const {} = G;
/* The Defence Plan: the rules (#860; docs/ca-plan.md; ideas 469, 272, 233 and 155 in the private design document). Pure: it
   reads and writes nothing and imports nothing. The server runs it, and the game as a lazy page (game/lazy/caplancore.js,
   written by node tools/ca-plan-lazy.mjs). Where a rule needs the march rules, it is handed them: K, functions/ca-march-core.js.

   A standing order. Each base has one, on its own document (so): h, Hold, or f, Fall back. A base with none holds.
     Hold       its divisions defend every hex in their supply range, and the base to the last (functions/ca-fight.js)
     Fall back  when the server sees troops coming, in a war, to a hex they would defend, they leave for the nearest other base
                before the attack is there. The Home Guard defends the hex, with the divisions of bases that hold
   Orders answer only what the server itself detects (a warning, functions/ca-warn-due.js), never what a page says.

   An alert. A nation warned of an attack may raise one: every defence of its near the hex the troops are coming to is stronger
   for some hours. In its army record: al [{c, r, b, t, end, cv}] (the hex, how far round it, what it adds, from when until when,
   the config's version), and alp, the payments it took (each pays once). */

/* the orders, by the letter a base stores. One is added, never renamed */
const PLAN_ORDERS = Object.freeze({ h: 'Hold', f: 'Fall back' });
/* the most bases one request names: as many as a nation may hold (functions/ca-forces.js MAX_BASES) */
const PLAN_MAX = 12;
const PLAN_WHY = Object.freeze({
  ca_pl_bad: 'That is not a standing order.',
  ca_pl_nation: 'Found your nation first.',
  ca_pl_none: 'No such base of yours.',
  ca_pl_one: 'You have one military base, so its divisions have nowhere to fall back to.',
  ca_al_bad: 'That is not an alert.',
  ca_al_none: 'No attack your border patrols have seen is on its way there any more.',
  ca_al_on: 'That hex is on alert already.',
  ca_al_off: 'Alerts are not ready yet.',
  ca_al_unpaid: 'The price of the alert was not set aside. Try again.',
  ca_al_spent: 'That payment has paid for something already. Try again.',
});
/* the numbers (functions/ca-config.json, part ca1). What an alert adds has no default: none can be raised while it is unset */
const ALERT_RES = Object.freeze(['timber', 'iron']);
const ALERT_CFG = Object.freeze({ hours: 'alert.hours', reach: 'alert.reach', bonus: 'alert.bonus', price: Object.freeze(Object.fromEntries(ALERT_RES.map(r => [r, 'alert.price.' + r]))) });
/* the payments kept, the latest ones: as many as a ruin keeps */
const ALERT_PAYS = 60;

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const has = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);
const idOk = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(x) && x !== '__proto__';

/* ── standing orders ── */
/* a base's order: Hold unless it says Fall back */
const planOf = b => (plain(b) && b.so === 'f' ? 'f' : 'h');
/* orders as asked for: {o: {[base]: 'h' | 'f'}}, or null */
function planInput(d) {
  const o = plain(d) && plain(d.o) ? Object.entries(d.o) : [];
  return o.length && o.length <= PLAN_MAX && o.every(([id, x]) => idOk(id) && has(PLAN_ORDERS, x)) ? { o: Object.fromEntries(o) } : null;
}
/* the bases the divisions of base b may fall back to, nearest first (then the one founded first): not one that is besieged, and
   not the one the troops are coming to (to: that hex, or -1). bases: [{id, c, at, sg?}] of one nation */
function planShelters(bases, b, to, cols, K) {
  return (Array.isArray(bases) ? bases : []).filter(x => plain(x) && x.id !== b.id && Number.isInteger(x.c) && x.c !== to && !plain(x.sg))
    .map(x => ({ x, d: K.marchDist(b.c, x.c, cols), t: fin(x.at) ? x.at : 0 })).sort((p, q) => p.d - q.d || p.t - q.t || (p.x.id < q.x.id ? -1 : 1)).map(p => p.x);
}
/* the ground as divisions fall back over it. Whose land is whose is the game's word and a standing order acts with no game
   open, so any land counts as the nation's own; shallow sea and its sea tunnels as on any march. land, shallow: hex by hex;
   made: the hexes the nation made into land; tunnels: the water over its tunnels; not: a hex to keep off */
const planGround = ({ land, shallow, made, tunnels, not = -1 }) => c => (c === not ? '' : tunnels && tunnels.has(c) ? 't' : land[c] || (made && made.has(c)) ? 'o' : shallow[c] ? 's' : '');
/* the way base b's divisions fall back: to the nearest other base a march can reach. p: the pace of one of them (marchPace);
   ground: planGround's; scale: the region's clock. → {b: that base, h, g, ms}, or null: then they hold */
function planWay({ b, bases, to = -1, cols, rows, ground, p, cfg, scale, K }) {
  for (const x of planShelters(bases, b, to, cols, K)) {
    const w = K.marchRoute({ from: b.c, to: x.c, cols, rows, groundOf: ground, p, cfg, scale });
    if (w) return { b: x, h: w.h, g: w.g, ms: w.ms };
  }
  return null;
}
/* the divisions of base b that leave when troops come to hex `to`: at home, with units, in supply range of it (whoever would be
   asked to defend it), and with no battalion in refit and in no drill (kept(D): it cannot march). divs: the army record's; cat: {model: {branch,
   tier}}. By number */
function planLeave({ b, divs, to, cols, cfg, cat, kept, K }) {
  const D = plain(divs) ? divs : {};
  return Object.keys(D).filter(id => {
    const d = D[id];
    if (!plain(d) || d.b !== b.id || d.mr || (typeof kept === 'function' && kept(d))) return false;
    const units = K.marchUnits(d.s, cat);
    return units.some(u => u.count > 0) && K.marchSupply(b.c, to, units, cols, cfg).ok;
  }).sort((x, y) => (D[x].n || 0) - (D[y].n || 0) || (x < y ? -1 : 1));
}
/* the plan the game recommends, from what the player can see: every base holds, but at war with a nation of a higher Military
   Power title a base falls back where the base it would go to is of a higher level: the smaller one saves its divisions for the
   larger. bases: [{id, lv}]; shelter(b): where it would go (planWay), or null; mine: the nation's own title, foes: those of the
   nations it is at war with, by rank (0 the lowest). → {[base]: 'h' | 'f'} */
function planAdvice({ bases, shelter, mine, foes }) {
  const over = (Array.isArray(foes) ? foes : []).some(t => t > mine), out = {};
  for (const b of Array.isArray(bases) ? bases : []) { const s = over ? shelter(b) : null; out[b.id] = s && (s.lv || 1) > (b.lv || 1) ? 'f' : 'h'; }
  return out;
}

/* ── the alert ── */
/* the alert's numbers: get(key) gives an entry's value → {ms: how long on the region's clock before it is scaled, reach, bonus,
   price {material: amount}}, or null while one it needs is not set */
function alertCfg(get) {
  const v = k => (typeof get === 'function' ? get(k) : undefined), h = v(ALERT_CFG.hours), r = v(ALERT_CFG.reach), b = v(ALERT_CFG.bonus), price = {};
  for (const m of ALERT_RES) { const x = v(ALERT_CFG.price[m]); if (!fin(x) || x < 0) return null; if (x > 0) price[m] = x; }
  return fin(h) && h > 0 && Number.isInteger(r) && r >= 0 && fin(b) && b > 0 ? { ms: Math.round(h * 3600000), reach: r, bonus: b, price } : null;
}
/* an alert as asked for: {m: the march warned of, pay: the payment set aside or ''}, or null */
const alertInput = d => (plain(d) && idOk(d.m) && (d.pay === undefined || idOk(d.pay)) ? { m: d.m, pay: d.pay || '' } : null);
/* a nation's alerts that still stand at a time, from its army record */
const alertsAt = (army, at) => (plain(army) && Array.isArray(army.al) ? army.al : []).filter(a => plain(a) && Number.isInteger(a.c) && Number.isInteger(a.r) && fin(a.b) && fin(a.t) && fin(a.end) && a.t <= at && at < a.end);
/* those that cover hex c */
const alertsOver = (army, c, at, cols, K) => alertsAt(army, at).filter(a => K.marchDist(a.c, c, cols) <= a.r);
/* what they add to a defence of hex c (ground bucket): the strongest one alone, never two together; 0 for none */
const alertBonus = (army, c, at, cols, K) => alertsOver(army, c, at, cols, K).reduce((m, a) => Math.max(m, a.b), 0);
/* the record with one more alert: those that are over go, the payments stay. A: the army record; a: the alert; pay: its payment */
function alertAdd(A, a, pay) {
  const was = plain(A) ? A : {};
  return { ...was, al: [...alertsAt(was, a.t), a], alp: [...(Array.isArray(was.alp) ? was.alp : []), ...(pay ? [pay] : [])].slice(-ALERT_PAYS) };
}
return Object.freeze({PLAN_ORDERS, PLAN_MAX, PLAN_WHY, ALERT_RES, ALERT_CFG, ALERT_PAYS, planOf, planInput, planShelters, planGround, planWay, planLeave, planAdvice, alertCfg, alertInput, alertsAt, alertsOver, alertBonus, alertAdd});
};
