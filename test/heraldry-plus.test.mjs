// Heraldry plus (game/edictum.html, 6 December 2026): the six furs, lines of partition for the division and the
// ordinary, a fuller achievement (beast supporters from the charges held, a sinister supporter of its own, new crests,
// four mantlings, new compartments), the charges turned, tinctured one by one, a field semé, a canton or an inescutcheon;
// and the alliance's banner designed in the Flag Studio, kept to what its level opens. The code runs here as written,
// against made-up records.
//   node --test test/heraldry-plus.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const srv = fs.readFileSync(new URL('../functions/alliances.js', import.meta.url), 'utf8');
const grab = re => { const m = html.match(re); assert.ok(m, String(re)); return m[0]; };
const slice = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert.ok(i > 0 && j > i, a); return html.slice(i, j); };
const plain = v => JSON.parse(JSON.stringify(v));

const FURS = ['ermine', 'ermines', 'erminois', 'pean', 'vair', 'potent'];
const LINES = ['wavy', 'indented', 'dancetty', 'embattled', 'engrailed', 'invected'];

function game() {
  const UNLOCKS = { 'c-lion': { k: 'charge', n: 'Lion', src: 'free' }, 'c-star': { k: 'charge', n: 'Star', src: 'free' }, 'c-rose': { k: 'charge', n: 'Rose', src: 'free' },
    'c-horse': { k: 'charge', n: 'Horse', src: 'free' }, 'c-wolf': { k: 'charge', n: 'Wolf', src: 'free' }, 'c-dragon': { k: 'charge', n: 'Dragon', src: 'ach' }, 'c-unicorn': { k: 'charge', n: 'Unicorn', src: 'ach' } };
  const ctx = vm.createContext({
    Object, Array, Set, Math, JSON, String, Number, encodeURIComponent,
    UNLOCKS, czMine: () => new Set(), mfxRM: () => true, esc: s => String(s), czSeq: 0,
    czShieldPath: () => 'M0,0H100V120H0Z', czDivBody: (d, b) => `<rect class="div" fill="${b}"/>`,
    czCharge: (k, c) => `<path class="ch ch-${k}" fill="${c}"/>`, czChargePos: () => ({ x: 50, y: 56, s: .56 }),
    czText: (v, max) => String(v || '').slice(0, max), czScroll: () => '', cap1: s => s[0].toUpperCase() + s.slice(1)
  });
  vm.runInContext([
    grab(/const czHas=.*;/), grab(/const czU=.*;/), grab(/const CZ_SHIELDS=\{.*\};/), grab(/const CZ_SH_SHOP=\{.*\};/), grab(/function plural\(w\)\{.*\}/),
    slice('const CZ_TINCT={', 'const CZ_DIVS='), grab(/const CZ_DIVS=\{.*\};/), grab(/const CZ_ORD=\{.*\};/), grab(/const CZ_CREST=\{.*\};/), grab(/const CZ_SUP=\{.*\};/), grab(/const CZ_SUP_X=\{.*\};/), grab(/const CZ_COMP=\{.*\};/), grab(/const CZ_CHB=\{[\s\S]*?\};/),
    grab(/function czChargeSpots\(a\)\{[\s\S]*?\n\}/), grab(/function czArmsExt\(a,id,F,c1,c2\)\{[\s\S]*?\n\}/),
    grab(/function czCleanArms\(a,u\)\{[\s\S]*?\n\}/), grab(/function czArmsSVG\(a,o\)\{[\s\S]*?\n\}/), grab(/function czGiltDef\(gid,still\)\{[\s\S]*?\n\}/),
    grab(/function czBlazon\(a\)\{[\s\S]*?\n\}/), grab(/function czSupW\(a\)\{[\s\S]*?\n\}/), slice('function czLnSeg(', 'function czChargePos('),
    'this.X={CZ_TINCT,CZ_FUR,CZ_LN,CZ_CP,CZ_CQ,CZ_MN,CZ_CREST,CZ_COMP,CZ_SUP_B,czTnBg,czLnOk,czLnPath,czDivPolys,czCleanArms,czArmsKeep,czArmsSVG,czBlazon};'
  ].join('\n'), ctx);
  return ctx.X;
}

test('six furs: tinctures of their own, drawn as a pattern and shown on the swatches', () => {
  const X = game();
  for (const t of FURS) {
    assert.ok(X.CZ_TINCT[t] && X.CZ_FUR[t], t);
    assert.match(X.czTnBg(t), /url\("?data:image\/svg\+xml/, 'a swatch shows the fur: ' + t);
    const svg = X.czArmsSVG({ s: 'heater', d: 'pale', t: [t, 'gules'], c: '', ct: 'or' });
    assert.match(svg, new RegExp(`<pattern id="[^"]*f${t}"`), 'the arms define the fur: ' + t);
    assert.match(svg, new RegExp(`url\\(#[^)]*f${t}\\)`), 'and fill with it: ' + t);
  }
  assert.equal(X.czTnBg('gules'), X.CZ_TINCT.gules[1], 'a colour is still a colour');
  assert.equal(X.czCleanArms({ t: ['ermine', 'vair'] }).t.join(), 'ermine,vair');
});

test('lines of partition for divisions and ordinaries, refused where no line can be drawn', () => {
  const X = game();
  for (const ln of LINES) {
    const a = X.czCleanArms({ d: 'fess', t: ['azure', 'or'], ln, or: 'chevron', lo: ln });
    assert.equal(a.ln, ln); assert.equal(a.lo, ln);
    const svg = X.czArmsSVG(a);
    assert.ok((svg.match(/<path d="M/g) || []).length >= 2, 'the fess and the chevron are drawn with the line: ' + ln);
    assert.match(X.czBlazon(a), new RegExp(`per fess ${ln} azure and or`, 'i'));
  }
  for (const d of ['plain', 'bordure', 'chequy', 'gyronny']) assert.equal(X.czCleanArms({ d, ln: 'wavy' }).ln, undefined, d);
  assert.equal(X.czCleanArms({ d: 'pale', ln: 'zigzag' }).ln, undefined, 'only the six lines');
  /* every division and ordinary a line can take has its pieces, and each path closes with finite points */
  for (const d of ['pale', 'fess', 'bend', 'bendsin', 'quarterly', 'perchev', 'persalt', 'chief', 'fessb', 'paleb', 'bendb', 'cross', 'saltire', 'chevron', 'pile', 'paly', 'barry']) {
    assert.ok(X.czLnOk(d), d);
    const P = X.czDivPolys(d);
    assert.ok(P.length >= 1, d);
    for (const ln of LINES) for (const p of P) { const path = X.czLnPath(p, ln); assert.match(path, /^M[\d.-]/, d + ' ' + ln); assert.ok(!/NaN|Infinity/.test(path), d + ' ' + ln); }
  }
});

test('a fuller achievement: beast supporters from the charges held, a sinister of its own, crests, mantlings, compartments', () => {
  const X = game();
  assert.equal(Object.keys(X.CZ_MN).length, 4);
  for (const k of ['plumes', 'cap', 'wings', 'ch']) assert.ok(X.CZ_CREST[k], k);
  for (const k of ['walls', 'ice', 'dunes', 'clouds', 'books', 'coins']) assert.ok(X.CZ_COMP[k], k);
  const a = X.czCleanArms({ c: 'c-lion', su: 'horse', sut: 'argent', su2: 'wolf', sut2: 'sable', cr: 'ch', crc: 'c-star', crt: 'gules', mn: 3, cm: 'clouds' }, ['c-lion', 'c-star', 'c-horse', 'c-wolf']);
  assert.deepEqual([a.su, a.sut, a.su2, a.sut2, a.cr, a.crc, a.crt, a.mn, a.cm], ['horse', 'argent', 'wolf', 'sable', 'ch', 'c-star', 'gules', 3, 'clouds']);
  const b = X.czBlazon(a);
  assert.match(b, /dexter a horse argent, sinister a wolf sable/);
  assert.match(b, /for a crest, on a wreath of the colours a mullet gules/);
  assert.match(b, /on clouds/);
  const svg = X.czArmsSVG(a, { full: true });
  assert.match(svg, /ch-horse/); assert.match(svg, /ch-wolf/);
  /* a beast the nation does not hold is no supporter; a charge crest needs its charge */
  const c = X.czCleanArms({ su: 'dragon', su2: 'unicorn', cr: 'ch', crc: 'c-dragon' }, ['c-lion']);
  assert.equal(c.su, undefined); assert.equal(c.cr, undefined);
  assert.equal(X.czCleanArms({ su: 'lion', su2: 'lion', sut: 'or' }).su2, undefined, 'the same beast twice is one pair');
  assert.equal(X.czBlazon(X.czCleanArms({ su: 'lion', sut: 'or' })).match(/two lions or/)[0], 'two lions or');
  for (const mn of [1, 2, 3, 4]) assert.equal(X.czCleanArms({ mn }).mn, mn);
  assert.equal(X.czCleanArms({ mn: 5 }).mn, undefined);
});

test('a stored record keeps only what is held: a lost dexter beast gives way to the sinister', () => {
  const X = game();
  const holds = id => ['c-wolf', 'c-star'].includes(id);
  const a = X.czArmsKeep({ su: 'horse', sut: 'or', su2: 'wolf', sut2: 'sable', sm: 'c-rose', smt: 'or', cqc: 'c-star', cqct: 'or', cr: 'ch', crc: 'c-rose', crt: 'or' }, holds);
  assert.equal(a.su, 'wolf'); assert.equal(a.su2, undefined);
  assert.equal(a.sm, undefined); assert.equal(a.cqc, 'c-star'); assert.equal(a.cr, undefined);
  const b = X.czArmsKeep({ su: 'horse', sut: 'or', san: 'x' }, () => false);
  assert.equal(b.su, undefined); assert.equal(b.sut, undefined);
  assert.equal(X.czArmsKeep({ su: 'lion', sut: 'or' }, () => false).su, 'lion', 'the old supporters need nothing held');
});

test('the charges turned and tinctured one by one, a field semé, a canton or an inescutcheon', () => {
  const X = game();
  const a = X.czCleanArms({ c: 'c-lion', ct: 'or', cn: 3, cx: ['argent', ''], cp: 'cont', sm: 'c-star', smt: 'argent', cq: 'canton', cqt: 'ermine', cqc: 'c-rose', cqct: 'gules' });
  assert.deepEqual(plain(a.cx), ['argent', '']); assert.equal(a.cp, 'cont'); assert.equal(a.sm, 'c-star'); assert.equal(a.cq, 'canton'); assert.equal(a.cqc, 'c-rose');
  const b = X.czBlazon(a);
  assert.match(b, /semé of stars argent/);
  assert.match(b, /three lions contourné or, argent and or/);
  assert.match(b, /a canton ermine charged with a rose gules/);
  const svg = X.czArmsSVG(a);
  assert.match(svg, /matrix\(-1 0 0 1 100 0\)/, 'turned');
  assert.ok((svg.match(/<use /g) || []).length > 20, 'the semé is a field of small charges');
  assert.ok(svg.indexOf('ch-rose') > svg.lastIndexOf('ch-lion'), 'the canton lies over the charges');
  assert.equal(X.czCleanArms({ cp: 'cont' }).cp, undefined, 'no charge, nothing to turn');
  assert.equal(X.czCleanArms({ c: 'c-lion', cx: ['argent'] }).cx, undefined, 'one charge has one tincture');
  assert.equal(X.czCleanArms({ cq: 'inesc' }).cqt, 'ermine', 'a plain canton or inescutcheon is ermine by default');
});

test('the alliance banner: a design kept to the level, read from fj, standing for a simple banner', () => {
  const ctx = vm.createContext({ Object, Array, JSON, String, WeakMap, Number, isFinite, czHas: (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k),
    PATTERNS: { plain: ['Plain'], 'tri-v': ['Tricolour'], saltire: ['Saltire'], quarters: ['Quarters'], sunburst: ['Sunburst'] }, EMBLEMS: { none: 'None', star: 'Star', crown: 'Crown', anchor: 'Anchor', phoenix: 'Phoenix' },
    safeColor: (v, d) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v.toUpperCase() : d,
    flagNorm: f => JSON.parse(JSON.stringify(f)), AL_RULES: { levels: [0, 100, 250, 450, 700, 950, 1250, 1600, 2000, 2500] } });
  vm.runInContext([
    grab(/const AL_PAT_LV=\{.*\};/), grab(/const AL_EMB_LV=\{.*\};/), grab(/const AL_DEF_EM=\{.*\};/), grab(/const alLevel=.*;/),
    slice('const alPatOk=', 'function alEmOf(f){'), grab(/function alEmOf\(f\)\{.*\}/),
    'this.X={alPatOk,alEmbOk,alFlagGate,alFlagOf,alEmFromFlag,AL_FJ_MAX};'
  ].join('\n'), ctx);
  const X = ctx.X;
  assert.ok(X.alPatOk('tri-v', 1) && !X.alPatOk('saltire', 4) && X.alPatOk('saltire', 5) && !X.alPatOk('sunburst', 8) && X.alPatOk('sunburst', 9));
  assert.ok(X.alEmbOk('none', 1) && !X.alEmbOk('anchor', 3) && X.alEmbOk('anchor', 4) && !X.alEmbOk('phoenix', 8));
  const f = X.alFlagGate({ p: 'sunburst', c: ['#111111', '#222222', '#333333'], e: 'phoenix', ea: 'row', ek: 3, ce: 'phoenix', cn: '#FFFFFF', layers: [{ k: 'emblem', e: 'phoenix' }, { k: 'emblem', e: 'star' }], ar: 'shield', rx: 'n1', mn: { a: 'b' }, bd: 'frame' }, 3);
  assert.equal(f.p, 'plain'); assert.equal(f.e, 'none'); assert.equal(f.ea, undefined); assert.equal(f.ce, undefined);
  assert.deepEqual(plain(f.layers), [{ k: 'emblem', e: 'star' }]);
  assert.equal(f.ar, undefined); assert.equal(f.rx, undefined); assert.equal(f.mn, undefined); assert.equal(f.bd, 'frame', 'a border is open at any level');
  /* read from the alliance: the design where it has one, gated by its level now; else the simple banner */
  const D = { xp: 950, fj: JSON.stringify({ p: 'quarters', c: ['#123456', '#FFFFFF', '#AA0000'], e: 'anchor', ec: '#F2C230', bd: 'saw' }), em: { p: 'bi-h', c: ['#1C4D9E', '#F2C230', '#FFFFFF'], e: 'star', ec: '#FFFFFF' } };
  const g = X.alFlagOf(D);
  assert.equal(g.p, 'quarters'); assert.equal(g.e, 'anchor'); assert.equal(g.bd, 'saw');
  assert.equal(X.alFlagOf(D), g, 'remembered while the design and the level stand');
  assert.equal(X.alFlagOf({ ...D, xp: 0 }).p, 'plain', 'a level lost locks the pattern again');
  assert.equal(X.alFlagOf({ ...D, fj: '' }).p, 'bi-h');
  assert.equal(X.alFlagOf({ ...D, fj: 'not json' }).p, 'bi-h');
  assert.deepEqual(plain(X.alEmFromFlag(g)), { p: 'quarters', c: ['#123456', '#FFFFFF', '#AA0000'], e: 'anchor', ec: '#F2C230' });
  /* the client's limit is the server's */
  assert.equal(X.AL_FJ_MAX, +srv.match(/export const AL_FJ = (\d+);/)[1]);
});
