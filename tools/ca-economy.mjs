// The economy sheet (#786, idea 490; docs/ca-economy.md): what nations of five typical sizes bank a day, every Citadel
// Ares price set so far in functions/ca-config.json, what each costs in hours of that income, and gold in each region.
// It is written before prices are fixed and run again whenever the economy or a price changes; the balance simulation
// (#795) starts from its typical nations.
//
//   node tools/ca-economy.mjs --from <export.json>   the admin portal's "Export everything" file: its anonymous figures
//                                                    go to docs/ca-economy-figures.json, then the sheet is written
//   node tools/ca-economy.mjs                        the sheet, from those figures, the config and the game
//   node tools/ca-economy.mjs --check                change nothing; exit 1 if docs/ca-economy.md is not current
//
// Anonymous: the figures file keeps counts, medians and means per size band and per region, never a nation's name, id
// or own numbers, and a band with fewer than MIN_BAND nations is left out. The region maps are generated only with
// --from (about 15 seconds); the plain run reads the land's average yields from the figures file.
//
// Nothing is written twice: the income model's numbers (what land grows, what people use, the state's share, buildings,
// warehouses, gold mines) are read from the game's own source, and the prices from the config. What the model leaves
// out is said in the sheet.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import { mapKit } from '../scripts/bake-maps.mjs';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const SHEET = ROOT + 'docs/ca-economy.md';
export const FIGURES = ROOT + 'docs/ca-economy-figures.json';
export const RES = ['food', 'timber', 'iron', 'oil', 'goods'];
const LAND = ['food', 'timber', 'iron', 'oil'];
const DAY = 86400000;
/* the five typical sizes, in millions of people: where a nation may hold one, two, three and four military bases
   (bases.popFor, 1b-03), and beyond */
export const BANDS = Object.freeze([[10, 25], [25, 50], [50, 100], [100, 250], [250, Infinity]]);
export const BAND_NAMES = Object.freeze(['Young', 'Growing', 'Established', 'Large', 'Leading']);
/* a nation counts as playing when it was active in the export's last ACTIVE days */
const ACTIVE = 14;
export const MIN_BAND = 5;

const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const median = a => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const num = v => typeof v === 'number' && Number.isFinite(v) ? v : 0;
export const bandOf = pop => BANDS.findIndex(([lo, hi]) => pop >= lo && pop < hi);

/* ── the game's numbers, from its source ── */
export function gameModel(source = gameSource()) {
  const line = start => { const a = source.indexOf('\n' + start); if (a < 0) throw new Error(`ca-economy: the game no longer has ${start}`); return source.slice(a + 1, source.indexOf('\n', a + 1)); };
  const block = (from, to) => { const a = source.indexOf('\n' + from), b = a < 0 ? -1 : source.indexOf(to, a); if (b < 0) throw new Error(`ca-economy: the game no longer has ${from}`); return source.slice(a + 1, b + to.length); };
  const one = re => { const m = source.match(re); if (!m) throw new Error(`ca-economy: the game no longer has ${re}`); return +m[1]; };
  const ctx = { Math, Object, Array, Number, JSON };
  vm.createContext(ctx);
  vm.runInContext([line('const clamp = '), line('const budgetOf='), line('const CORE_HEXES='), line('const DEMAND='), line('const FOOD_SPOIL='),
    line('const FOOD_EAT='), line('const TIMBER_BURN='), line('const GB={'), line('const CITY_BASE_INCOME='), block('const BUILDINGS={', '\n};'),
    block('const CX_UG=[', '\n];'), line('const CX_UG_MAX='), line('const WH_BONUS='), line('const GD_N='), line('const GT_COST=')]
    .join('\n').replace(/(^|;)(const|let) /gm, '$1var '), ctx);
  laterBuildings(source, ctx.BUILDINGS, { Math, CX_LV: ctx.CX_LV });
  return {
    budgetOf: ctx.budgetOf, foodTier: ctx.foodTier, CORE_HEXES: ctx.CORE_HEXES, DEMAND: ctx.DEMAND, FOOD_SPOIL: ctx.FOOD_SPOIL,
    FOOD_EAT: ctx.FOOD_EAT, TIMBER_BURN: ctx.TIMBER_BURN, GB: ctx.GB, CITY_BASE_INCOME: ctx.CITY_BASE_INCOME, BUILDINGS: ctx.BUILDINGS,
    CX_LV: ctx.CX_LV, WH_BONUS: ctx.WH_BONUS, GD_N: ctx.GD_N, GD_RATE: ctx.GD_RATE, GD_LIFE: ctx.GD_LIFE, GT_RATE: ctx.GT_RATE,
    STOCK_CAP: one(/\bSTOCK_CAP=(\d+)/), CITY_DISTRICT: one(/\bCITY_DISTRICT=(\d+)/), MP_CITY_MAX: one(/\bMP_CITY_MAX=(\d+)/),
  };
}

/* the buildings the game adds after its first list (Object.assign(BUILDINGS, {…}) and BUILDINGS.k = {…}), in the order
   it adds them. Each literal is read on its own: a name it uses that is not here reads as nothing, so a text comes out
   empty and a number that depends on another part of the game is not a number (and that building's output is skipped). */
function literalAt(source, i) {
  let d = 0, q = '', tpl = [];
  for (let j = i; j < source.length; j++) {
    const c = source[j];
    if (q) { if (c === '\\') { j++; continue; } if (q === '`' && c === '$' && source[j + 1] === '{') { tpl.push(d); d++; j++; q = ''; continue; } if (c === q) q = ''; continue; }
    if (c === '/' && source[j + 1] === '*') { j = source.indexOf('*/', j + 2) + 1; if (!j) return null; continue; }
    if (c === '/' && source[j + 1] === '/') { j = source.indexOf('\n', j); if (j < 0) return null; continue; }
    if (c === "'" || c === '"' || c === '`') { q = c; continue; }
    if (c === '{') d++;
    else if (c === '}') { d--; if (tpl.length && d === tpl[tpl.length - 1]) { tpl.pop(); q = '`'; continue; } if (!d) return source.slice(i, j + 1); }
  }
  return null;
}
function laterBuildings(source, B, known) {
  const stub = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => NaN : stub, apply: () => stub });
  const scope = new Proxy({}, { has: (t, k) => typeof k === 'string', get: (t, k) => typeof k !== 'string' ? undefined : k in known ? known[k] : k === 'undefined' ? undefined : stub });
  const read = lit => { try { return new Function('P', 'with(P){return (' + lit + ');}')(scope); } catch { return null; } };
  const re = /Object\.assign\(BUILDINGS,\s*\{|\bBUILDINGS\.([a-z][a-zA-Z0-9]*)\s*=\s*\{/g;
  for (let m; (m = re.exec(source));) {
    const lit = literalAt(source, m.index + m[0].length - 1); if (!lit) continue;
    const o = read(lit); if (!o || typeof o !== 'object') continue;
    if (m[1]) B[m[1]] = o; else Object.assign(B, o);
  }
}

/* ── the anonymous figures, from an admin export ── */
/* each region's land: its land hexes and what an average one grows a day (food, timber, iron, oil), from its map */
export function regionLand(source, ids) {
  const out = {};
  for (const id of ids) {
    const kit = mapKit(source, id, {}, true), m = kit.generate(), C = kit.CELL_RES;
    if (kit.REG.id !== id) throw new Error(`ca-economy: could not set up region ${id}`);
    let n = 0; const s = { food: 0, timber: 0, iron: 0, oil: 0 };
    for (let i = 0; i < m.T.length; i++) if (m.T[i] >= 2) { n++; for (const r of LAND) s[r] += C[r][i]; }
    out[id] = { hexes: n, ...Object.fromEntries(LAND.map(r => [r, n ? Math.round(s[r] / n * 1000) / 1000 : 0])) };
  }
  return out;
}

/* the figures: per band the playing nations' count and medians, and the mean of each building kind and its upgrades;
   per region the nations, the playing ones, and the gold mines by upgrade level; land, each region's average hex */
export function figuresFrom(exp, land) {
  const at = num(exp.at) || Date.parse(exp.exportedAt) || 0, rows = Array.isArray(exp.nations) ? exp.nations : Object.values(exp.nations || {});
  const playing = rows.filter(n => n && num(n.pop) > 0 && num(n.lastActive) > at - ACTIVE * DAY);
  const bands = [];
  BANDS.forEach(([lo, hi], i) => {
    const B = playing.filter(n => bandOf(num(n.pop)) === i);
    if (B.length < MIN_BAND) { bands.push({ name: BAND_NAMES[i], lo, hi: hi === Infinity ? null : hi, n: B.length }); return; }
    const kinds = {};
    for (const n of B) for (const b of Array.isArray(n.buildings) ? n.buildings : []) {
      if (!Array.isArray(b) || typeof b[0] !== 'string' || !b[2]) continue;
      const k = kinds[b[0]] || (kinds[b[0]] = { n: 0, lv: 0 });
      k.n++; k.lv += Math.max(0, Math.min(5, num(b[1])));
    }
    const per = {};
    for (const k of Object.keys(kinds).sort()) per[k] = [r2(kinds[k].n / B.length), r2(kinds[k].lv / kinds[k].n)];
    const regs = {};
    for (const n of B) regs[n.reg] = (regs[n.reg] || 0) + 1;
    bands.push({ name: BAND_NAMES[i], lo, hi: hi === Infinity ? null : hi, n: B.length, pop: r1(median(B.map(n => num(n.pop)))),
      hexes: Math.round(median(B.map(n => num(n.claims)))), cities: median(B.map(n => num(n.cities))), regions: regs, buildings: per });
  });
  const regions = {};
  for (const n of rows) {
    if (!n || typeof n.reg !== 'string') continue;
    const g = regions[n.reg] || (regions[n.reg] = { nations: 0, playing: 0, mines: [0, 0, 0, 0, 0, 0] });
    g.nations++; if (playing.includes(n)) g.playing++;
    for (const b of Array.isArray(n.buildings) ? n.buildings : []) if (Array.isArray(b) && b[0] === 'goldmine' && b[2]) g.mines[Math.max(0, Math.min(5, num(b[1])))]++;
  }
  const keep = Object.keys(regions).sort();
  return { v: 1, at: new Date(at).toISOString().slice(0, 10), active: ACTIVE, nations: rows.length, playing: playing.length, bands,
    regions: Object.fromEntries(keep.map(k => [k, regions[k]])), land: Object.fromEntries(Object.keys(land).sort().filter(k => keep.includes(k)).map(k => [k, land[k]])) };
}

/* ── a typical nation's day ── */
/* the factor a building's output has at an average of lv upgrades (CX_LV, between whole levels) */
const lvFactor = (G, lv) => { const i = Math.max(0, Math.min(G.CX_LV.length - 1, Math.floor(lv))), j = Math.min(G.CX_LV.length - 1, i + 1); return G.CX_LV[i] + (G.CX_LV[j] - G.CX_LV[i]) * (lv - i); };
/* the band's average hex of land: each region's, weighted by the band's nations there (regions not in the figures left out) */
export function landOf(band, land) {
  let w = 0; const y = { food: 0, timber: 0, iron: 0, oil: 0 };
  for (const [reg, n] of Object.entries(band.regions || {})) { const L = land[reg]; if (!L) continue; w += n; for (const r of LAND) y[r] += L[r] * n; }
  return Object.fromEntries(LAND.map(r => [r, w ? y[r] / w : 0]));
}
/* what a band's typical nation banks a day, by the game's main terms: its land's yield, the goods its natural size makes,
   its buildings (their output on the land of a full city district, with their average upgrades) and the cities' own
   income, less what its people and buildings use; never less than the state's share of what it makes (GB.SHARE); food
   less what spoils without a Granary; goods plus the population's share. cap: its stockpile room (warehouses at level 0).
   Left out: research, edicts and policies, trade deals, building tiers, fishing grounds, wars and colonies. */
export function income(band, land, G) {
  const y = landOf(band, land), held = band.hexes, z = Math.max(G.CORE_HEXES, G.budgetOf(band.pop)), beyond = Math.max(0, held - z);
  const R = G.MP_CITY_MAX, dist = Math.min(1 + 3 * R * (R + 1), band.cities ? held / band.cities : 0);
  const prod = {}, use = {}, skip = [];
  for (const r of RES) { prod[r] = LAND.includes(r) ? held * y[r] : 0; use[r] = z * G.DEMAND[r]; }
  prod.goods = z * (0.7 + 50 / 150 + 40 / 150);
  use.food += G.FOOD_EAT * G.foodTier(band.pop) * beyond;
  use.timber += G.TIMBER_BURN * beyond;
  let wh = 0;
  for (const [k, [per, lv]] of Object.entries(band.buildings || {})) {
    if (k === 'warehouse') { wh = per; continue; }
    const B = G.BUILDINGS[k], fin = o => !o || Object.values(o).every(v => Array.isArray(v) ? v.every(Number.isFinite) : Number.isFinite(v));
    if (!B || !fin(B.res) || !fin(B.up)) { skip.push(k); continue; }
    const f = lvFactor(G, lv);
    if (B.res) for (const r in B.res) { const [m, add] = B.res[r]; prod[r] += per * (m * dist * (y[r] || 0) + add) * f; }
    if (B.up) for (const r in B.up) use[r] += Math.max(0, per - (k === 'factory' && r === 'oil' ? 1 : 0)) * B.up[r] * f;
  }
  const day = {};
  for (const r of RES) day[r] = Math.max(0, prod[r] - use[r], G.GB.SHARE * prod[r]);
  day.food *= 1 - G.FOOD_SPOIL;
  day.goods += G.GB.POP_K * Math.sqrt(band.pop);
  for (const r in G.CITY_BASE_INCOME) day[r] += band.cities * G.CITY_BASE_INCOME[r];
  return { z, held, dist: r1(dist), prod, use, day: Object.fromEntries(RES.map(r => [r, r1(day[r])])), cap: G.STOCK_CAP + Math.round(wh * G.WH_BONUS[0]), skip: skip.sort() };
}

/* ── the prices, from the config ── */
export const BRANCH_NAMES = Object.freeze({ tanks: 'Tanks', arms: 'Small arms' });
const PRICE_RES = ['iron', 'oil', 'goods', 'gold'];
const TIER = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
/* every entry's value: the default (the sheet is about the numbers in the code; an admin's later change shows in the
   portal, and the sheet is run again from a config with it written in) */
const val = (entries, k) => entries[k] && 'def' in entries[k] ? entries[k].def : null;
/* the branches with prices: price.<branch>.<material>, each a list by tier */
export function pricesOf(entries) {
  const out = {};
  for (const k of Object.keys(entries)) {
    const m = k.match(/^price\.([a-z][a-zA-Z0-9]*)\.([a-z]+)$/); if (!m || !PRICE_RES.includes(m[2])) continue;
    const v = val(entries, k); if (!Array.isArray(v)) continue;
    (out[m[1]] || (out[m[1]] = { tiers: 0 }))[m[2]] = v;
    out[m[1]].tiers = Math.max(out[m[1]].tiers, v.length);
  }
  for (const b of Object.keys(out)) out[b].minutes = val(entries, `order.${b}.minutes`);
  return out;
}

/* the reasoning the prices are held to: a batch of each tier is worth at most so many hours of what the smallest size
   expected to build it banks a day, and fits that size's stockpile room. With the owner's factors of 15 December 2026
   tier I is quick for a Young nation and tier III is for Large nations: an Established one needs upgraded warehouses */
export const TARGETS = Object.freeze([{ tier: 1, band: 0, hours: 8 }, { tier: 2, band: 1, hours: 36 }, { tier: 3, band: 3, hours: 72 }]);
/* the hours of a band's income a batch costs: its slowest material (gold left out: it is not banked by the day) */
export function batchHours(price, tier, batch, I) {
  let worst = { h: 0, r: '' };
  for (const r of ['iron', 'oil', 'goods']) {
    const c = ((price[r] || [])[tier - 1] || 0) * batch; if (!c) continue;
    const h = I.day[r] > 0 ? c / I.day[r] * 24 : Infinity;
    if (h > worst.h) worst = { h, r };
  }
  const room = ['iron', 'oil', 'goods'].every(r => ((price[r] || [])[tier - 1] || 0) * batch <= I.cap);
  return { ...worst, room };
}

/* founding a military base (#797, idea 477): bases.price.<material>, a list by the base's number. The nth base is held
   to what the size that may first hold n bases banks a day (1b-03: one from 10M people, two from 25M, three from 50M,
   four from 100M; the fifth and sixth, from the General Staff and High Command, a Leading nation's): at most
   BASE_HOURS of its income in its slowest material, and within its stockpile room */
export const BASE_RES = Object.freeze(['timber', 'iron', 'goods']);
export const BASE_BAND = Object.freeze([0, 1, 2, 3, 4, 4]);
export const BASE_HOURS = 12;
export function basePrices(entries) {
  const out = {}; let n = 0;
  for (const r of BASE_RES) { const v = val(entries, 'bases.price.' + r); if (Array.isArray(v)) { out[r] = v; n = Math.max(n, v.length); } }
  return { ...out, n };
}
/* the hours of a band's income the nth base costs (its slowest material), and whether it fits the band's room */
export function baseHours(P, nth, I) {
  let worst = { h: 0, r: '' };
  const at = r => { const v = P[r] || []; return v.length ? v[Math.min(nth, v.length) - 1] || 0 : 0; };
  for (const r of BASE_RES) { const c = at(r); if (!c) continue; const h = I.day[r] > 0 ? c / I.day[r] * 24 : Infinity; if (h > worst.h) worst = { h, r }; }
  return { ...worst, room: BASE_RES.every(r => at(r) <= I.cap) };
}

/* raising a military base a level (#798, idea 477): bases.up.<material>, a list for Camp, Fort, Garrison and Command
   Base. Each is held to what the size likely to raise a base that far banks a day: at most UP_TARGETS' hours of its
   income in its slowest material, and within its stockpile room. Gold bars from Fort on are not banked by the day, so
   they are left out of the hours and shown against what the regions' mines dig (section 6) */
export const UP_RES = Object.freeze(['timber', 'iron', 'goods']);
export const UP_LEVELS = Object.freeze(['Camp', 'Fort', 'Garrison', 'Command Base']);
export const UP_TARGETS = Object.freeze([{ band: 0, hours: 16 }, { band: 1, hours: 24 }, { band: 2, hours: 36 }, { band: 3, hours: 40 }]);
export function upPrices(entries) {
  const out = {}; let n = 0;
  for (const r of [...UP_RES, 'gold']) { const v = val(entries, 'bases.up.' + r); if (Array.isArray(v)) { out[r] = v; n = Math.max(n, v.length); } }
  return { ...out, hours: val(entries, 'bases.up.hours'), n };
}
export function upHours(P, i, I) {
  let worst = { h: 0, r: '' };
  for (const r of UP_RES) { const c = (P[r] || [])[i] || 0; if (!c) continue; const h = I.day[r] > 0 ? c / I.day[r] * 24 : Infinity; if (h > worst.h) worst = { h, r }; }
  return { ...worst, room: UP_RES.every(r => ((P[r] || [])[i] || 0) <= I.cap) };
}

/* ── the sheet ── */
const fmt = v => v == null ? '—' : v >= 1000 ? Math.round(v).toLocaleString('en-GB') : String(v < 1 ? r2(v) : r1(v));
const hrs = h => h === Infinity ? 'never' : h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : `${r1(h)} h`;
const cap1 = t => t ? t[0].toUpperCase() + t.slice(1) : t;
const popName = b => b.hi == null ? `${b.lo}M and more` : `${b.lo}–${b.hi}M`;
export function sheet(F, entries, G) {
  const bands = F.bands.map(b => ({ ...b, I: b.pop ? income(b, F.land, G) : null }));
  const P = pricesOf(entries), batch = val(entries, 'order.batch') || 1, L = [];
  const row = c => L.push('| ' + c.join(' | ') + ' |');
  L.push('# The economy sheet', '',
    'Written by `node tools/ca-economy.mjs`; do not edit by hand (#786, idea 490). Run it again after a change to a price in',
    '`functions/ca-config.json` or to the economy, and with `--from <export.json>` after a new admin export (Statistics >',
    'Export everything) for fresh figures. CI fails when this file is not current.', '',
    `**Figures:** the admin export of ${F.at}: ${F.nations} nations, ${F.playing} of them played in the last ${F.active} days. Only`,
    'counts, medians and means are kept (`docs/ca-economy-figures.json`), never a nation\'s name or own numbers, and a size',
    `with fewer than ${MIN_BAND} nations playing is left out.`, '',
    '**The model.** A typical nation of each size is the median playing nation\'s people, land and cities, with the mean',
    'number of each building and its mean upgrades. What it banks a day follows the game\'s own sums, with the numbers read',
    'from the game\'s source: what its land grows (each region\'s average hex, from the region maps), the goods its natural',
    'size makes, its buildings working the land of a full city district, and the cities\' own income, less what its people',
    'and buildings use; never less than the state\'s share; food less what spoils without a Granary; goods plus the',
    'population\'s share.', '',
    '**Left out**, so real nations differ: research, edicts and policies, trade deals, building tiers, fishing grounds,',
    'wars and colonies. Warehouses count at level 0 (the export does not show their levels), so the stockpile room is the',
    'least it can be.', '');

  L.push('## 1. Five typical nations', '');
  row(['Size', 'People', 'Playing nations', 'Land (hexes)', 'Cities', 'Natural size (hexes)', 'Stockpile room']);
  row(['---', '---:', '---:', '---:', '---:', '---:', '---:']);
  for (const b of bands) row(b.I ? [`**${b.name}** (${popName(b)})`, `${fmt(b.pop)}M`, b.n, fmt(b.hexes), b.cities, b.I.z, fmt(b.I.cap)]
    : [`**${b.name}** (${popName(b)})`, '—', b.n, '—', '—', '—', '—']);
  L.push('', 'The sizes follow the military bases a nation may hold (1b-03): one from 10M people, two from 25M, three from 50M',
    'and four from 100M. Below 10M the military card is locked (idea 491).', '');

  L.push('## 2. What each banks a day', '');
  row(['Size', ...RES.map(r => r[0].toUpperCase() + r.slice(1))]);
  row(['---', ...RES.map(() => '---:')]);
  for (const b of bands) row([`**${b.name}**`, ...RES.map(r => b.I ? fmt(b.I.day[r]) : '—')]);
  const skip = [...new Set(bands.flatMap(b => b.I ? b.I.skip : []))].sort();
  if (skip.length) L.push('', `Buildings whose output depends on more of the game than the sheet reads, so it is not counted: ${skip.join(', ')}.`);
  L.push('');

  L.push('## 3. The prices', '', `From \`functions/ca-config.json\`, per unit; a production line builds ${batch} units (\`order.batch\`) in one batch's time.`, '');
  for (const [br, p] of Object.entries(P)) {
    L.push(`### ${BRANCH_NAMES[br] || br}`, '');
    row(['Tier', 'Iron', 'Oil', 'Goods', 'Gold bars', `A batch of ${batch}`, 'Minutes a batch']);
    row(['---', '---:', '---:', '---:', '---:', '---', '---:']);
    for (let t = 1; t <= p.tiers; t++) {
      const v = r => (p[r] || [])[t - 1] || 0;
      const b = ['iron', 'oil', 'goods', 'gold'].filter(r => v(r)).map(r => `${fmt(v(r) * batch)} ${r === 'gold' ? 'gold' : r}`).join(', ');
      row([TIER[t - 1], fmt(v('iron')), fmt(v('oil')), fmt(v('goods')), v('gold') ? fmt(v('gold')) : '—', b, p.minutes ? fmt(p.minutes[t - 1]) : '—']);
    }
    L.push('');
  }

  L.push('## 4. A batch in hours of income', '',
    'How many hours of what each size banks a day one batch costs: its slowest material (gold apart: section 6). ✗ room:',
    'one of its materials is more than the size\'s stockpile room, so it cannot be paid at once.', '');
  for (const [br, p] of Object.entries(P)) {
    L.push(`### ${BRANCH_NAMES[br] || br}`, '');
    row(['Tier', ...bands.map(b => b.name)]);
    row(['---', ...bands.map(() => '---:')]);
    for (let t = 1; t <= p.tiers; t++) row([TIER[t - 1], ...bands.map(b => { if (!b.I) return '—'; const h = batchHours(p, t, batch, b.I); return `${hrs(h.h)}${h.r ? ' ' + h.r : ''}${h.room ? '' : ' ✗ room'}`; })]);
    L.push('');
  }

  L.push('## 5. The reasoning, and its checks', '',
    'The first prices started from idea 84\'s table (12 iron, 4 oil and 3 goods for a tier I tank, 2.5 times that at tier',
    'II and twice again at tier III, gold from tier III), with small arms at about a third of a tank in materials and no oil',
    'until tier III. On 15 December 2026 the owner multiplied every price by tier: tier I ×0.5, tier II ×1.5 and tier III',
    '×3.5, so tier I is cheap to start with and tier III is a large nation\'s weapon. A tank and a small-arms unit of the same',
    'tier have the same base rating (`battle.tier.base`), so the tank\'s dearer materials are paid back by its counters and',
    'terrain (`battle.counter.*`, `battle.terrain.*`, set by the owner) and by needing fewer soldiers (crews, 1b-08). The',
    'prices are held to these targets:', '');
  const ok = c => c ? '✓' : '✗';
  for (const tg of TARGETS) {
    const b = bands[tg.band];
    for (const [br, p] of Object.entries(P)) {
      if (tg.tier > p.tiers) continue;
      if (!b || !b.I) { L.push(`- ${ok(false)} ${BRANCH_NAMES[br] || br}, tier ${TIER[tg.tier - 1]}: no figures for the ${b ? b.name : '?'} size`); continue; }
      const h = batchHours(p, tg.tier, batch, b.I);
      L.push(`- ${ok(h.h <= tg.hours && h.room)} ${BRANCH_NAMES[br] || br}, tier ${TIER[tg.tier - 1]}: a batch is at most ${tg.hours} h of ${/^[AEIOU]/.test(b.name) ? 'an' : 'a'} ${b.name} nation's income and fits its room: ${hrs(h.h)} (${h.r || 'nothing'})${h.room ? '' : ', more than its room'}`);
    }
  }
  for (const [br, p] of Object.entries(P)) {
    const tot = t => ['iron', 'oil', 'goods'].reduce((s, r) => s + ((p[r] || [])[t - 1] || 0), 0);
    const steps = []; for (let t = 2; t <= p.tiers; t++) steps.push(`${TIER[t - 2]} to ${TIER[t - 1]} ×${r2(tot(t) / tot(t - 1))}`);
    L.push(`- ${BRANCH_NAMES[br] || br}: each tier costs (iron, oil and goods together) ${steps.join(', ')}.`);
  }
  if (P.tanks && P.arms) {
    const tot = (p, t) => ['iron', 'oil', 'goods'].reduce((s, r) => s + ((p[r] || [])[t - 1] || 0), 0);
    L.push(`- A tank costs ${[1, 2, 3].map(t => `×${r2(tot(P.tanks, t) / tot(P.arms, t))}`).join(', ')} a small-arms unit's materials at tiers I, II and III.`);
  }
  const tb = val(entries, 'battle.tier.base');
  L.push(`- What a tier is worth against the one below (idea 84: about 3 times) follows \`battle.tier.base\`, which ${Array.isArray(tb) ? `gives ${tb.slice(1, 3).map((v, i) => `×${r2(v / tb[i])}`).join(' and ')}` : 'the owner sets in the portal and is not in this repository'}.`, '');

  L.push('## 6. Gold in each region', '',
    `Each region has ${G.GD_N} gold deposits at any time, each lasting ${G.GD_LIFE[0]} to ${G.GD_LIFE[1]} days. A Gold Mine digs ${G.GD_RATE} bar a day and one more`,
    `for each upgrade (${G.GD_RATE * (G.CX_LV.length)} at gold), so a region's mines can dig at most ${G.GD_N * G.GD_RATE * G.CX_LV.length} bars a day. Gold towns dig too`,
    `(${G.GT_RATE.join(', ')} a day by their level), but the export does not show them. Demand: tier III buildings, and from now the`,
    'tier III prices in section 3.', '');
  const tg3 = Object.entries(P).filter(([, p]) => ((p.gold || [])[2] || 0) > 0).map(([br, p]) => [br, p.gold[2] * batch]);
  row(['Region', 'Nations', 'Playing', 'Gold mines (count × upgrades)', 'Bars a day now', 'Playing at 50M+', ...tg3.map(([br, g]) => `${BRANCH_NAMES[br] || br} III, a batch a day each (${fmt(g)} bar${g === 1 ? '' : 's'} a batch)`)]);
  row(['---', '---:', '---:', '---', '---:', '---:', ...tg3.map(() => '---:')]);
  let now = 0, big = 0;
  for (const [reg, g] of Object.entries(F.regions)) {
    const dig = g.mines.reduce((s, c, lv) => s + c * G.GD_RATE * (1 + lv), 0), at50 = bands.slice(2).reduce((s, b) => s + ((b.regions || {})[reg] || 0), 0);
    now += dig; big += at50;
    row([reg, g.nations, g.playing, g.mines.some(Boolean) ? g.mines.map((c, lv) => c ? `${c}×${lv}` : '').filter(Boolean).join(', ') : 'none', fmt(dig), at50, ...tg3.map(([, gb]) => fmt(at50 * gb))]);
  }
  L.push('', `In all, today's mines dig about ${fmt(now)} bars a day, and ${big} nations of 50M people or more are playing.` +
    (tg3.length ? ` One tier III batch a day each would take ${tg3.map(([br, g]) => `${fmt(big * g)} (${(BRANCH_NAMES[br] || br).toLowerCase()})`).join(' or ')}: gold, not materials, is what limits tier III, as idea 490 expects; its computer trader (a fixed amount of each rare material every week, at a fixed price) is not built yet.` : ''), '');

  const BP = basePrices(entries);
  if (BP.n) {
    const NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
    L.push('## 7. Founding a military base', '',
      'From `functions/ca-config.json` (`bases.price.*`, #797): what founding a nation\'s first, second, third… base costs.',
      `Each is held to about ${BASE_HOURS} hours of what the size that may first hold that many bases banks a day (1b-03), in its`,
      'slowest material, and to that size\'s stockpile room: half a day of building, the price of a choice that lasts. The',
      'first base of a nation that is playing on Muster Day is free (#807).', '');
    row(['Base', ...BASE_RES.map(r => r[0].toUpperCase() + r.slice(1)), 'Held to', 'Hours of its income', 'Fits its room']);
    row(['---', ...BASE_RES.map(() => '---:'), '---', '---:', '---']);
    for (let i = 0; i < Math.max(BP.n, BASE_BAND.length); i++) {
      const b = bands[BASE_BAND[Math.min(i, BASE_BAND.length - 1)]], v = r => (BP[r] || [])[Math.min(i + 1, (BP[r] || []).length) - 1] || 0;
      const h = b && b.I ? baseHours(BP, i + 1, b.I) : null;
      row([cap1(NTH[i] || `${i + 1}th`), ...BASE_RES.map(r => fmt(v(r))), b ? b.name : '—', h ? `${hrs(h.h)} ${h.r}` : '—', h ? (h.room ? 'yes' : 'no') : '—']);
    }
    L.push('');
    for (let i = 0; i < BASE_BAND.length; i++) {
      const b = bands[BASE_BAND[i]];
      if (!b || !b.I) { L.push(`- ${ok(false)} The ${NTH[i]} base: no figures for its size`); continue; }
      const h = baseHours(BP, i + 1, b.I);
      L.push(`- ${ok(h.h <= BASE_HOURS && h.room)} The ${NTH[i]} base: at most ${BASE_HOURS} h of ${/^[AEIOU]/.test(b.name) ? 'an' : 'a'} ${b.name} nation's income and fits its room: ${hrs(h.h)} (${h.r || 'nothing'})${h.room ? '' : ', more than its room'}`);
    }
    L.push('');
  }

  const UP = upPrices(entries);
  let sec = BP.n ? 8 : 7;
  if (UP.n) {
    const lv = (k, i) => { const v = val(entries, k); return Array.isArray(v) ? v[i] : null; };
    L.push(`## ${sec}. Raising a military base`, '',
      'From `functions/ca-config.json` (`bases.up.*`, `bases.level.*`, #798): what raising a base from one level to the next costs,',
      'and what each level holds. Each price is held to some hours of what the size likely to raise a base that far banks a',
      'day, in its slowest material, and to that size\'s stockpile room; the hours are the region\'s own (a quarter as long in',
      'the Forbidden Reach). Gold bars come from Fort on, as tier III buildings take them, and are left out of the hours: they',
      'are not banked by the day (section 6).', '');
    row(['Level', 'Divisions', 'Building slots', ...UP_RES.map(r => r[0].toUpperCase() + r.slice(1)), 'Gold bars', 'Hours', 'Held to', 'Hours of its income', 'Fits its room']);
    row(['---', '---:', '---:', ...UP_RES.map(() => '---:'), '---:', '---:', '---', '---:', '---']);
    row(['Outpost (founded)', fmt(lv('bases.level.divisions', 0)), fmt(lv('bases.level.slots', 0)), ...UP_RES.map(() => '—'), '—', '—', '—', '—', '—']);
    for (let i = 0; i < UP.n; i++) {
      const T = UP_TARGETS[i], b = T && bands[T.band], h = b && b.I ? upHours(UP, i, b.I) : null;
      row([UP_LEVELS[i] || `Level ${i + 2}`, fmt(lv('bases.level.divisions', i + 1)), fmt(lv('bases.level.slots', i + 1)), ...UP_RES.map(r => fmt((UP[r] || [])[i] || 0)),
        fmt((UP.gold || [])[i] || 0), fmt((UP.hours || [])[i]), b ? b.name : '—', h ? `${hrs(h.h)} ${h.r}` : '—', h ? (h.room ? 'yes' : 'no') : '—']);
    }
    L.push('');
    for (let i = 0; i < UP.n; i++) {
      const T = UP_TARGETS[i], b = T && bands[T.band];
      if (!b || !b.I) { L.push(`- ${ok(false)} ${UP_LEVELS[i]}: no figures for its size`); continue; }
      const h = upHours(UP, i, b.I);
      L.push(`- ${ok(h.h <= T.hours && h.room)} ${UP_LEVELS[i]}: at most ${T.hours} h of ${/^[AEIOU]/.test(b.name) ? 'an' : 'a'} ${b.name} nation's income and fits its room: ${hrs(h.h)} (${h.r || 'nothing'})${h.room ? '' : ', more than its room'}`);
    }
    const g = (UP.gold || []).reduce((a, x) => a + (x || 0), 0);
    if (g) L.push(`- Gold: ${fmt(g)} bars take one base from Outpost to Command Base; today's mines dig about ${fmt(Object.values(F.regions).reduce((s, x) => s + x.mines.reduce((t, c, l) => t + c * G.GD_RATE * (1 + l), 0), 0))} bars a day in all.`);
    L.push('');
    sec++;
  }
  L.push(`## ${sec}. For the owner to review`, '',
    '- [ ] The five sizes and the income model are a fair picture of the game today.',
    '- [ ] The targets in section 5, and the first prices for tanks and small arms, tiers I–III.',
    '- [ ] Gold as the brake on tier III, and when the computer trader of idea 490 should come.',
    ...(BP.n ? ['- [ ] The price of founding a military base in section 7, and its target of half a day.'] : []),
    ...(UP.n ? [`- [ ] Raising a base in section ${sec - 1}: the prices, their targets (16 to 40 h), the gold bars, the hours, and the building slots (an Outpost's 5, one more a level).`] : []), '');
  return L.join('\n');
}

/* ── the command ── */
export function build({ from = null, check = false, source = null } = {}) {
  let F;
  if (from) {
    const exp = JSON.parse(readFileSync(from, 'utf8')), rows = Array.isArray(exp.nations) ? exp.nations : Object.values(exp.nations || {});
    const ids = [...new Set(rows.map(n => n && n.reg).filter(r => typeof r === 'string' && /^[a-z]+$/.test(r)))].sort();
    F = figuresFrom(exp, regionLand(source || gameSource(), ids));
    if (!check) writeFileSync(FIGURES, JSON.stringify(F, null, 1) + '\n');
  } else F = JSON.parse(readFileSync(FIGURES, 'utf8'));
  const text = sheet(F, SCHEMA.entries, gameModel(source || gameSource()));
  let was = ''; try { was = readFileSync(SHEET, 'utf8'); } catch {}
  if (!check && was !== text) writeFileSync(SHEET, text);
  return { text, current: was === text, figures: F };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === (await import('node:path')).resolve(process.argv[1])) {
  const a = process.argv.slice(2), i = a.indexOf('--from'), check = a.includes('--check');
  const r = build({ from: i >= 0 ? a[i + 1] : null, check });
  if (check) { if (!r.current) { console.error('docs/ca-economy.md is not current: run node tools/ca-economy.mjs'); process.exit(1); } console.log('docs/ca-economy.md is current'); }
  else console.log(`docs/ca-economy.md written (${r.figures.playing} playing nations, figures of ${r.figures.at})`);
}
