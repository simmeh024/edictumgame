// People of the place, made clear (29 November 2026; game/edictum.html, "people of the place, made clear"): the bell,
// the war reports, the edicts' notes on people, loyalty badges, the attack panel, lost lands, the Nation page's card,
// How to play, the People lens key and tip, and the Dispatch. Checked with the game's own code, cut from its source.
// Run with: npm run test:fx
import fs from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const vars = s => s.replace(/^const /gm, 'var ').replace(/^let /gm, 'var ');
function fn(name) {
  const at = src.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = src.indexOf('{', at), depth = 0;
  for (; i < src.length; i++) { const ch = src[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return src.slice(at + 1, i + 1);
}
const DAY = 864e5, H = 3600000;
const SEC = cut('/* ───────── people of the place, made clear (29 November 2026)', "\nif(hot&&typeof hot.snapshot==='function')");
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const cpFmt = v => (Math.round(v * 100) / 100) + 'M';

test('the section comes last, after the first one', () => {
  assert.ok(src.indexOf('people of the place, made clear (29 November 2026) ─') > src.indexOf('───────── people of the place (28 November 2026)'));
});

test('loyalty as a badge: steady from 70, uneasy from 40, restive below; home again in green', () => {
  const g = vm.createContext({ esc });vm.runInContext(vars(SEC.match(/^const PPC_GOOD=.*$/m)[0]) + fn('ppcBand') + fn('ppcBadge'), g);
  assert.equal(g.ppcBand(70)[0], 'steady');assert.equal(g.ppcBand(69)[0], 'uneasy');assert.equal(g.ppcBand(40)[0], 'uneasy');assert.equal(g.ppcBand(39)[0], 'restive');
  assert.match(g.ppcBadge({ v: 35, home: false }), /class="chip war pp-loy pp-loy-restive"[^>]*>Loyalty 35</);
  assert.match(g.ppcBadge({ v: 100, home: true }), /chip ok[^>]*>Home again</);assert.equal(g.ppcBadge(null), '');
});

test('the people still being counted in: how many, how far along, and by when', () => {
  const g = vm.createContext({ Math, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), DAY });
  vm.runInContext(fn('ppRampLeft') + fn('ppcCounting'), g);
  const t0 = 2e12, n = { popAt: t0, ppr: [{ p: 10, t: t0, u: t0 + 10 * H }, { p: 2, t: t0 + 10 * H, u: t0 + 12 * H }] };
  const C = g.ppcCounting(n, t0 + 5 * H);
  assert.ok(Math.abs(C.left - 7) < 1e-9);assert.equal(C.tot, 12);assert.ok(Math.abs(C.done - 5 / 12) < 1e-9);assert.equal(C.end, t0 + 12 * H);
  assert.equal(g.ppcCounting(n, t0 + 13 * H), null, 'all counted');assert.equal(g.ppcCounting({}, t0), null);
});

test('every captured-city answer and every edict about places says what it does to the people', () => {
  const CCL = (() => { const c = vm.createContext({}); vm.runInContext(vars(cut('const CC_ISSUES=[', '\n/* numbered after every other edict')), c); return c.CC_ISSUES; })();
  const PPL = (() => { const c = vm.createContext({}); vm.runInContext(vars(cut('const PP_ISSUES=[', '\nconst PP_SET=')), c); return c.PP_ISSUES; })();
  const g = vm.createContext({ Math, cpFmt, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), CC_SET: new Set(CCL.map(i => i.id)), PP_SET: new Set(PPL.map(i => i.id)), PP_NOW: null,
    ccCityOf: () => ({ c: 7, fn: 'Avaria', nm: 'Kaltheim' }), ppHex: () => 2.5, territory: () => ({}), ppPick: () => ({ c: 7, nm: 'Kaltheim' }), nameOf: id => id === 'av' ? 'Avaria' : id,
    cityState: () => ({ byCell: new Map([[7, { c: 7 }]]) }), cpPop: () => 2.5, ppRootsOf: () => ({ home: false, f: 'av', foreign: 0.4 }) });
  vm.runInContext(fn('ppcOptNote'), g);
  for (const is of CCL) for (const o of is.o) assert.ok(g.ppcOptNote(o, {}, { id: is.id }).length > 20, `${is.id}: ${o.t.slice(0, 30)}`);
  const raze = CCL[0].o.find(o => o.e.ccr);assert.match(g.ppcOptNote(raze, {}, { id: CCL[0].id }), /Its 2\.5M people: about 60% flee home to Avaria/);
  for (const is of PPL) for (const o of is.o) if (Object.keys(o.e).some(k => /^pp[A-Z]/.test(k))) assert.ok(g.ppcOptNote(o, {}, { id: is.id }).length > 15, `${is.id}: ${Object.keys(o.e)}`);
  const ex = PPL.find(i => i.id === 'pp-expel').o.find(o => o.e.ppExpel);assert.match(g.ppcOptNote(ex, {}, { id: 'pp-expel' }), /About 1M people born elsewhere leave Kaltheim; 80% of them reach Avaria/);
  assert.equal(g.ppcOptNote({ e: { happy: 1 } }, {}, { id: 'other' }), '');
  g.ppHex = () => 0;for (const o of CCL[0].o) assert.doesNotMatch(g.ppcOptNote(o, {}, { id: CCL[0].id }), /\bits its\b/i, 'a city not counted yet');
  assert.match(SEC, /gmbOdds=\(f=>function\(o,n,x\)\{const h=f\.apply\(this,arguments\);try\{const t=ppcOptNote\(o,n\|\|S\.nation,x\);if\(t\)return h\+`<p class="hint people-note no-gl">/);
});

test('the war reports count the people taken in and lost with land, and keep them through a reload', () => {
  assert.match(SEC, /if\(r&&s\)\{if\(s\.pg>0\)r\.pg=s\.pg;if\(s\.pl>0\)r\.pl=s\.pl;\}/, 'the report takes the tally');
  assert.match(SEC, /<dt>People taken in<\/dt>/);
  assert.ok(src.includes("ppcWarAdd(n,en.id,'pg',ppGot);"), 'an attack adds what it took');
  assert.ok(src.includes("for(const it of r.items)if(it.cut>0&&it.e.k==='q')ppcWarAdd(n,it.e.by,'pl',it.cut);"), 'a fold adds what was lost in war');
  const g = vm.createContext({ Number, Math, Array, ppN: v => Math.round(v * 1e4) / 1e4, NORM_HOOKS: [] });
  vm.runInContext(SEC.match(/NORM_HOOKS\.push\(\(n,d\)=>\{\n  const P=v=>[\s\S]*?\n\}\);/)[0], g);
  const n = { wst: { foe: { t: 1, a: 2 } }, wrp: [{ id: 'foe', t0: 1 }] };
  g.NORM_HOOKS[0](n, { wst: { foe: { pg: 1.5, pl: 0.25 } }, wrp: [{ id: 'foe', t0: 1, pg: 3, pl: 'x' }] });
  assert.equal(n.wst.foe.pg, 1.5);assert.equal(n.wst.foe.pl, 0.25);assert.equal(n.wrp[0].pg, 3);assert.equal(n.wrp[0].pl, undefined);
});

test('the bell: people moving, as Census office notices, each with a sentence and a way to the hex', () => {
  const g = vm.createContext({ NOTIF_SOURCES: [], BELL_ACT: new Set(), NTF_GROUPS: [], myId: () => 'me', logLine: l => 'line ' + l.k, NOTIF_K: {}, ST_LOG: {} });
  vm.runInContext(vars(SEC.match(/^const PPC_BELL=.*$/m)[0]) + '\n' + SEC.match(/^NOTIF_SOURCES\.push\(.*$/m)[0] + '\n' + SEC.match(/^try\{for\(const k of PPC_BELL\).*$/m)[0] + '\n' + SEC.match(/^\{const g=\['census'.*$/m)[0], g);
  const items = g.NOTIF_SOURCES[0]({ log: [{ t: 5, k: 'pplost', c: 12 }, { t: 4, k: 'conq' }, { t: 3, k: 'ppbreak', a: 'Kaltheim' }] });
  assert.equal(items.length, 2);assert.equal(items[0].kl, 'Census office');assert.equal(items[0].dl, 'hex:12');assert.equal(items[0].txt, 'line pplost');assert.equal(items[1].go, 'cities');
  assert.ok(g.BELL_ACT.has('ppin') && g.BELL_ACT.has('pphome'));assert.equal(g.NTF_GROUPS[0][0], 'census');
  /* and the lines themselves: written when people move, read in the record's own words */
  assert.ok(src.includes("try{ppcLogMoves(n,r.items,now);"));assert.ok(src.includes("n.log.unshift({t:now+2,k:'ppin',a:landName(cell),b:en.n.name,fx:cpFmt(ppGot),c:cell});"));
  for (const k of ['pplost', 'ppgot', 'ppin', 'pphome']) assert.match(SEC, new RegExp(`l\\.k==='${k}'`), k + ' has a sentence');
  assert.ok(['pplost', 'ppgot', 'ppsettle', 'pphome'].every(k => k.length <= 10), 'the record keeps kinds of ten letters');
});

test('the Dispatch: five stories from the record, and an exodus from a besieged capital', () => {
  const DSP_GO = (() => { const c = vm.createContext({}); vm.runInContext(vars(src.match(/^const DSP_GO=.*$/m)[0]), c); return c.DSP_GO; })();
  const g = vm.createContext({ DSP_LOG: {}, DISPATCH_SOURCES: [], WR: { docs: new Map() }, SIEGE_MS: DAY, PP_FLEE: 0.3, Math });
  const part = (a, b) => { const i = SEC.indexOf(a), j = SEC.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return SEC.slice(i, j + b.length); };
  vm.runInContext(part('Object.assign(DSP_LOG,{', '\n});\n') + part('DISPATCH_SOURCES.push(ctx=>{', '\n});'), g);
  for (const k of ['ppbreak', 'pplet', 'ppjoin', 'ppsettle', 'pphome']) {
    const D = g.DSP_LOG[k];assert.ok(D && D.h.length && D.b, k);assert.ok(['front', 'politics', 'world', 'business', 'crime', 'society', 'sport', 'culture'].includes(D.sec));assert.ok(DSP_GO[D.go], D.go);
  }
  const now = 5 * DAY;g.WR.docs = new Map([['s1', { id: 's1', st: 'on', t: now - DAY / 2, d: 'b', a: 'a', an: 'Axe', dn: 'Bel', cn: 'Ostra' }], ['s2', { id: 's2', st: 'fell', t: now - DAY / 2 }]]);
  const out = g.DISPATCH_SOURCES[0]({ from: now - DAY, to: now, now });
  assert.equal(out.length, 1);assert.match(out[0].h, /Exodus from Ostra/);assert.match(out[0].b, /about 15% of the people of Ostra/);assert.equal(out[0].k, 'ppx:s1');
});

test('How to play, the lens key and tip, the attack card, lost lands and the Nation page card are wired in', () => {
  assert.match(SEC, /HELP_EXT\.push\(\{k:'people',t:'People of the place'/);
  assert.match(SEC, /const c=HELP_CH\.find\(x=>x\[0\]==='land'\);if\(c&&!c\[2\]\.includes\('people'\)\)\{const i=c\[2\]\.indexOf\('pop'\);/);
  assert.match(SEC, /MAP_TIP\.push\(ctx=>\{\n  if\(ctx\.kind==='mini'\|\|ctx\.kind==='atlas'/);
  assert.match(SEC, /if\(k>=0\)MAP_LEGEND\[k\]=nf;else MAP_LEGEND\.push\(nf\);/, 'the first key is replaced, not doubled');
  assert.match(SEC, /NATION_SECTIONS\.push\(nvTag\('people',\(x\)=>\{try\{return ppcWhereSection\(x\)\+ppcLostSection\(x\);\}catch\(e\)\{return '';\}\}\)\);/);
  assert.match(SEC, /return h\.replace\(\/\(<div><dt>Population<\\\/dt><dd>\[\\s\\S\]\*\?<\\\/dd><\\\/div>\)\/,'\$1'\+r\);/, 'a factbook row after Population');
  for (const k of ['People living here', 'Yours if you take it', 'Loyalty to start', 'Counted into your census', 'may still lose today']) assert.ok(SEC.includes(k), k);
});

/* VIT-GYTHR: this section's note, bar and swatch were called pp-opt, pp-bar and pp-sw, as the passport designer's button,
   bar and colour already were. The note stood in a round button, cut into columns; the passport's bar was 14 px high */
test('the passport and the people of the place share no class', () => {
  const dir = new URL('../game/parts/css/', import.meta.url), where = new Map();
  for (const f of fs.readdirSync(dir)) {
    const css = fs.readFileSync(new URL(f, dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (/^\s*animation:none!important;?\s*$/.test(body)) continue;   // the reduced-motion lists name any class
      for (const s of sel.split(',')) { const m = s.trim().match(/^\.(pp-[\w-]+)$/);if (m) where.set(m[1], (where.get(m[1]) || new Set()).add(f)); }
    }
  }
  assert.ok(where.has('pp-opt') && where.has('pp-bar') && where.has('pp-sw') && where.has('pp-home-banner'), 'the rules are read');
  for (const [c, files] of where) assert.equal(files.size, 1, `.${c} is styled in ${[...files].join(' and ')}: one of them needs a name of its own`);
  for (const c of ['pp-opt', 'pp-bar', 'pp-sw']) assert.doesNotMatch(SEC, new RegExp(`class="[^"]*\\b${c}\\b`), c + ' is the passport’s');
  assert.match(src, /<p class="hint people-note ck-opt">/, 'the Hall of Keys’ note beside it');
});
