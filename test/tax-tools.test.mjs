// Income tax, round two (29 November 2026, game/edictum.html "income tax, round two"). A player asked how income tax
// could stand at 80% with the nation still standing, and why the decree could never keep up. The owner picked ideas
// 1-4, 7-13, 16-19 and 23: a card and a gauge of what tax does, a ledger of where it came from, a tax mark on edict
// motions, links and Help, notices at 45/50/70%, bigger and more frequent cuts, a ceiling, funding a rise without new
// taxes, a spending cut, the Finance Minister, a Treasury, a tax revolt, faster easing above 50% and a faster mandate
// between 20% and 45%.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const shim = fs.readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
function fn(name) {
  const at = html.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { if (html[i] === '{') depth++; else if (html[i] === '}' && --depth === 0) break; }
  return html.slice(at + 1, i + 1);
}
function line(start) { const at = html.indexOf(start); assert.ok(at >= 0, start); return html.slice(at, html.indexOf(';\n', at) + 1); }
const sec = (() => { const a = html.indexOf('/* ───────── income tax, round two (29 November 2026)'), b = html.indexOf('/* ───────── a fallen nation stands still (29 November 2026)'); assert.ok(a > 0 && b > a); return html.slice(a, b); })();
const DAY = 864e5, NOW = Date.UTC(2026, 10, 29, 12);
const budgetList = (() => { const at = html.indexOf('const BUDGET = ['); return html.slice(at, html.indexOf('];', at) + 2); })();

/* a context with the tax helpers, a Treasury and a Finance Minister of our choosing */
function load(over) {
  const ctx = vm.createContext(Object.assign({ Math, JSON, Object, Array, Number, String, isFinite, S: { nation: null }, TREAS: { f: 0, l: 0, u: 0, ln: '' },
    FIN: { nm: 'Ada Kettleby', tr: [], sk: 3, lo: 55 } }, over || {}));
  vm.runInContext(['const DAY=' + DAY + ';', 'const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));', 'const fmt1=v=>(Math.round(v*10)/10).toFixed(1);', line('const pctS='),
    budgetList, line('const DRIFT_TO='), line('const GV_SHIFT_MIN='), line('const GV_TAX='), line('const GV_BUD_STAT='),
    line('const TX_GROW='), line('const TX_CUT_GAP='), line('const TX_TRS='), 'var TXS={c:0,t:0};',
    fn('normBudget'), fn('txDriftCalc'), fn('txDriftAt'), fn('txCapOf'), fn('txCapWait'), fn('txSweet'), fn('txRiseRaw'), fn('txRiseOf'),
    fn('txClocks'), fn('txCutSize'), fn('txList'), fn('txNote'), fn('txLedger'), fn('txDebt'), fn('txBorrow'), fn('txSpendPlan'), fn('txBand'),
    fn('txStart'), fn('txTake'), fn('driftTick'), fn('gvTaxNow'), fn('gvTaxPlan'),
    'function txTreasury(){return TREAS;}', 'function cabOf(){return {fin:FIN};}', fn('minMult'), fn('txFin'),
    'this.X={txDriftCalc,txDriftAt,txCapOf,txCapWait,txSweet,txRiseOf,txClocks,txCutSize,txNote,txLedger,txDebt,txBorrow,txSpendPlan,txBand,txStart,txTake,txFin,driftTick,gvTaxNow,gvTaxPlan,TXS:()=>TXS,TX_LINES,TX_CAP_MIN,TX_CAP_MAX};'].join('\n'), ctx);
  return ctx;
}
const nation = (tax, extra) => Object.assign({ name: 'Testmark', s: { tax, weird: 30, corrupt: 35 }, drAt: NOW, budget: {} }, extra || {});

test('easing back: 1.5% of the gap a day, twice as fast above 50%, and smooth through 50%', () => {
  const { X } = load();
  /* below 50% as before */
  assert.ok(Math.abs(X.txDriftCalc(45, 1) - (45 + (35 - 45) * 0.015)) < 1e-9);
  /* at 80%: 3% of the 45-point gap, about 1.35 points a day, where it once was 0.68 */
  const d = 80 - X.txDriftCalc(80, 1);assert.ok(Math.abs(d - 45 * 0.03) < 1e-9, String(d));
  /* a week at 80% now takes about nine points off, not four and a half */
  assert.ok(80 - X.txDriftCalc(80, 7) > 8.5, String(X.txDriftCalc(80, 7)));
  /* in two steps or one, the same rate (the fast stretch ends exactly at 50%) */
  for (const [t, a, b] of [[80, 10, 30], [52, 0.5, 3], [70, 20, 20]]) assert.ok(Math.abs(X.txDriftCalc(X.txDriftCalc(t, a), b) - X.txDriftCalc(t, a + b)) < 1e-9, t + ': ' + a + '+' + b);
  assert.ok(X.txDriftCalc(80, 400) > 35 && X.txDriftCalc(80, 400) < 35.1, 'it never passes 35%');
  assert.ok(X.txDriftCalc(20, 30) < 35 && X.txDriftCalc(20, 30) > 20, 'and from below it rises toward it');
});

test('a ceiling stops easing up past it, but never pushes the rate down', () => {
  const { X } = load();
  assert.equal(X.txDriftAt(nation(20, { txc: { v: 25, t: NOW } }), 20, 60), 25, 'from 20% toward 35%, it stops at a 25% ceiling');
  assert.ok(X.txDriftAt(nation(80, { txc: { v: 25, t: NOW } }), 80, 1) > 78, 'from above the ceiling, it eases down as usual');
  assert.equal(X.txDriftAt(nation(20, { txc: { t: NOW } }), 20, 1), X.txDriftCalc(20, 1), 'a lifted ceiling (no v) stops nothing');
  for (const v of [10, 19, 76, 'x']) assert.equal(X.txCapOf({ txc: { v, t: NOW } }), null, 'out of range: ' + v);
  assert.equal(X.txCapWait({ txc: { v: 40, t: NOW - 2 * DAY } }, NOW), 5 * DAY, 'changed once a week');
  assert.equal(X.txCapWait({ txc: { t: NOW - 2 * DAY } }, NOW), 0, 'but after lifting it, a new one can be set at once');
  const n = nation(30, { txc: { v: 32, t: NOW }, drAt: NOW - 100 * DAY });X.driftTick(n, NOW);assert.equal(n.s.tax, 32, 'driftTick goes through it');
  assert.equal(X.gvTaxNow(nation(30, { txc: { v: 32, t: NOW }, drAt: NOW - 100 * DAY }), NOW), 32, 'and so does the rate the pages show');
});

test('a tax rise: the Treasury keeps its part out, then the ceiling anything past it, and the ledger says how much', () => {
  const c = load(), { X } = c;
  const raw = (cur, v) => v * 0.6 * Math.min(1.3, (100 - cur) / 45);
  let n = nation(40);assert.ok(Math.abs(X.txRiseOf(n, 2) - raw(40, 2)) < 1e-9, 'nothing built, no ceiling: as applyEffects always did');
  c.TREAS = { f: 0.3, l: 1, u: 0, ln: '' };X.txStart(n);
  const r = X.txRiseOf(n, 2);assert.ok(Math.abs(r - raw(40, 2) * 0.7) < 1e-9);assert.ok(Math.abs(X.TXS().t - raw(40, 2) * 0.3) < 1e-9, 'the Treasury’s part is counted');
  n = nation(41.5, { txc: { v: 42, t: NOW } });X.txStart(n);
  assert.ok(Math.abs(X.txRiseOf(n, 2) - 0.5) < 1e-9, 'only half a point of room under the ceiling');assert.ok(X.TXS().c > 0.4);
  n = nation(80, { txc: { v: 40, t: NOW } });assert.equal(X.txRiseOf(n, 3), 0, 'above the ceiling: no rise at all');
  assert.equal(X.txRiseOf(nation(40), 2, true) > 0, true);
  /* dry runs count nothing */
  X.txStart(n);X.txRiseOf(nation(40, { txc: { v: 40, t: NOW } }), 2, true);assert.equal(X.TXS().c, 0);
  /* applyEffects sends a player's tax rises through it, and only rises */
  const ae = fn('applyEffects');
  assert.match(ae, /if\(k==='tax'&&v>0&&n\.s&&!n\.npc&&n\.name&&typeof txRiseOf==='function'\)\{const r=txRiseOf\(n,v\);/);
  assert.ok(ae.indexOf('txRiseOf(n,v)') < ae.indexOf("if(v>0&&(k==='tax'||k==='weird'))v*=0.6;"), 'before the usual scaling, which it does itself');
});

test('the decree: cuts by rate, a point more with a skilled Finance Minister, a mandate less with a loyal one', () => {
  const c = load(), { X } = c;
  assert.deepEqual([30, 39.9, 40, 60, 60.1, 90].map(t => X.txCutSize(nation(t), t)), [3, 3, 5, 5, 8, 8]);
  c.FIN = { nm: 'A', tr: [], sk: 4, lo: 61 };
  assert.deepEqual(X.txFin(nation(50)).pts, 1);assert.equal(X.txFin(nation(50)).md, 1);assert.equal(X.txCutSize(nation(70), 70), 9);
  c.FIN = { nm: 'A', tr: [], sk: 4, lo: 15 };assert.equal(X.txFin(nation(50)).pts, 0, 'a plotting minister (loyalty under 20) works at half strength');
  c.FIN = { nm: 'A', tr: ['workaholic'], sk: 3, lo: 59 };assert.equal(X.txFin(nation(50)).pts, 0, 'skill 3 is no help, however hard they work');
  c.FIN = { nm: 'A', tr: ['genius'], sk: 4, lo: 80 };assert.equal(X.txFin(nation(50)).pts, 1);
  assert.match(fn('mdCost'), /\(k==='tax'\|\|k==='txs'\)&&typeof txDisc==='function'\?txDisc\(n\)/, 'the discount reaches a cut, a rise and a spending cut');
  assert.match(fn('txDisc'), /t\.l>=2&&t\.ln==='audit'/, 'and the Audit Office takes one more off');
  assert.match(line('const MD_CAP='), /txs:3,txc:3,txf:1/);
});

test('a spending cut: the department gives its points, tax falls by the same part, everyone else keeps their money', () => {
  const { X } = load();
  const b = { admin: 5, defence: 20, edu: 10, env: 5, health: 15, commerce: 10, aid: 3, law: 10, transport: 10, equality: 5, spirit: 0, welfare: 7 };
  const n = nation(80, { budget: b }), p = X.txSpendPlan(n, 'defence', NOW), tot = Object.values(b).reduce((a, v) => a + v, 0);
  assert.equal(p.pts, 5);assert.ok(Math.abs(p.t1 - 76) < 1e-9, '5 points of the budget (as the emergency budget moves) off 80%: 76%');
  const money = (bud, t, k) => t * bud[k] / Object.values(bud).reduce((a, v) => a + v, 0);
  for (const k of Object.keys(b)) if (k !== 'defence') assert.ok(Math.abs(money(p.b, p.t1, k) - money(b, 80, k)) < 1e-6, k + ' keeps its money');
  assert.ok(money(p.b, p.t1, 'defence') < money(b, 80, 'defence'));
  assert.deepEqual({ ...p.e }, { mil: -1 }, 'and its own score moves by one, as the emergency budget’s does');
  assert.ok(Math.abs(p.shareA - 20 * 100 / tot) < 1e-9);
  assert.equal(X.txSpendPlan(n, 'spirit', NOW).none, true, 'a department with nothing has nothing to give');
  const small = X.txSpendPlan(nation(80, { budget: b }), 'aid', NOW);assert.ok(small.part && small.pts === 3, 'one with three points gives three');
  const floor = X.txSpendPlan(nation(5.2, { budget: b }), 'defence', NOW);assert.ok(floor.floor, 'not below the decree’s 5%');
});

test('the ledger: each change with the rate after it, and the easing back is what is left between them', () => {
  const { X } = load();
  const n = nation(60);
  /* 60 → an edict +2 → 62; eases to 61; a decree −8 → 53; a crisis −10 → 43, with 0.4 kept out by the ceiling */
  n.s.tax = 62;X.txNote(n, NOW - 3 * DAY, 'e', 2, 'some-edict');
  n.s.tax = 61 - 8;X.txNote(n, NOW - 2 * DAY, 'd', -8, 'cut');
  n.s.tax = 43;X.txNote(n, NOW - DAY, 'c', -10, 'crs-tax-march', { c: 0.4, t: 0, f: 0 });
  n.s.tax = 0;X.txNote(n, NOW, 'e', 0, 'nothing');
  assert.equal(n.txl.length, 3, 'a change of nothing, with nothing kept out, is not written');
  n.s.tax = 42;n.drAt = NOW;
  const R = X.txLedger(n, NOW);
  assert.equal(R.from, 60);assert.equal(R.cur, 42);
  assert.deepEqual([R.src.e.d, R.src.d.d, R.src.c.d], [2, -8, -10]);
  assert.ok(Math.abs(R.other - (-1 + -1)) < 1e-9, 'one point between the edict and the decree, one since the crisis: ' + R.other);
  assert.ok(Math.abs(R.from + R.src.e.d + R.src.d.d + R.src.c.d + R.other - R.cur) < 1e-9, 'every point accounted for');
  assert.equal(R.stop.c, 0.4);assert.deepEqual([...R.top.map(g => g.id)], ['crs-tax-march', 'some-edict']);
  /* thirty days and eighty lines */
  const m = nation(50);for (let i = 0; i < 100; i++) { m.s.tax = 50 + i % 2;X.txNote(m, NOW - (100 - i) * 3600e3, 'e', i % 2 ? 1 : -1, 'e' + i); }
  assert.equal(m.txl.length, 80);
  const old = nation(50, { txl: [[NOW - 31 * DAY, 'e', 1, 'x', 50]] });X.txNote(old, NOW, 'e', 1, 'y');assert.deepEqual([...old.txl.map(r => r[3])], ['y'], 'older than 30 days goes');
});

test('funding a rise without new taxes: public debt instead, fading slowly', () => {
  const { X } = load();
  const n = nation(50);X.txBorrow(n, 1.5, NOW);assert.deepEqual([...n.txb], [6, NOW], 'four points of debt for each point of tax kept out');
  assert.ok(Math.abs(X.txDebt(n, NOW + 10 * DAY) - 6 * Math.pow(0.985, 10)) < 1e-9);
  X.txBorrow(n, 1, NOW + 10 * DAY);assert.ok(Math.abs(n.txb[0] - (6 * Math.pow(0.985, 10) + 4)) < 0.01);
  assert.match(fn('debtOf'), /typeof txDebt==='function'\?txDebt\(n,Date\.now\(\)\):0/, 'Statistics count it in the public debt');
  const a = fn('answer');
  assert.match(a, /txFreeOn\(id,o\)&&mdOk\(n,'txf',now\)/, 'only when asked for, and with the mandate to pay');
  assert.match(a, /delete eff\.tax;txF=r;mdSpend\(n,'txf',now\);txBorrow\(n,r,now\);/);
  assert.ok(a.indexOf('driftTick(n,now)') < a.indexOf('const before={...n.s}'), 'the easing is settled before the edict, so the result page shows only the edict');
  assert.match(a, /txTake\(n,now,ent\.cr\?'c':'e',tx0,id,txF\)/, 'and an edict or crisis goes in the ledger');
});

test('notices at 45%, 50% and 70%, either way, with half a point of slack on the way down', () => {
  const { X } = load();
  assert.deepEqual([...X.TX_LINES], [45, 50, 70]);
  assert.deepEqual([0, 44.9, 45, 49.99, 50, 69, 70, 100].map(X.txBand), [0, 0, 1, 1, 2, 2, 3, 3]);
  const hook = sec.slice(sec.indexOf('COMMIT_HOOKS.push((n,old,now)=>{'), sec.indexOf('NOTIF_SOURCES.push('));
  const ctx = vm.createContext({ TX_LINES: X.TX_LINES, txBand: X.txBand, OBS: false, COMMIT_HOOKS: [], txLineText: (l, up) => (up ? '+' : '-') + l, pctS: v => v + '%' });
  vm.runInContext(hook, ctx);const h = ctx.COMMIT_HOOKS[0];
  const n = { name: 'T', s: { tax: 80 }, log: [] };
  assert.deepEqual([...h(n, n, NOW)], [], 'the first save only remembers the band');assert.equal(n.txn, 3);
  n.s.tax = 69.6;assert.deepEqual([...h(n, n, NOW)], [], 'just under 70%: not yet back under it');
  n.s.tax = 69.4;assert.deepEqual([...h(n, n, NOW)], ['-70']);assert.equal(n.log[0].k, 'txline');
  n.s.tax = 44;assert.deepEqual([...h(n, n, NOW)], ['-45'], 'past two lines at once: the lowest one crossed');
  n.s.tax = 52;assert.deepEqual([...h(n, n, NOW)], ['+50'], 'and up past two: the highest');
  assert.match(sec, /NOTIF_SOURCES\.push\(n=>\(n\.log\|\|\[\]\)\.filter\(l=>l\.k==='txline'\)/, 'in the bell, linked to the tax card');
});

test('the Finance Minister’s tax briefing: above 50%, one day a week, every answer with a price and a reward', () => {
  const T = vm.runInContext(sec.slice(sec.indexOf('const TX_BRIEF=['), sec.indexOf('];', sec.indexOf('const TX_BRIEF=[')) + 2) + ';TX_BRIEF', vm.createContext({}));
  assert.equal(T.length, 3);
  for (const it of T) {
    assert.equal(it.pf, 'fin');assert.ok(/\{FIN\}/.test(it.q));assert.ok(it.o.length >= 2);
    for (const o of it.o) {
      const good = { happy: 1, equal: 1, health: 1, safety: 1, econ: 0, tour: 1, wealth: 1 }, bad = { corrupt: 1 };
      const pro = Object.entries(o.e).some(([k, v]) => k === 'md' ? v > 0 : k === 'cab' ? Object.values(v).some(x => x > 0) : (good[k] && v > 0) || (bad[k] && v < 0) || (k === 'econ' && v > 0));
      const con = Object.entries(o.e).some(([k, v]) => k === 'md' ? v < 0 : k === 'cab' ? Object.values(v).some(x => x < 0) : (good[k] && v < 0) || (bad[k] && v > 0) || (k === 'econ' && v < 0));
      assert.ok(pro && con, it.id + ': ' + o.t);assert.ok(o.r && o.t);
    }
    assert.ok(it.o.some(o => o.e.tax < 0) && it.o.some(o => !o.e.tax), it.id + ': a cut, and a way to keep things as they are');
  }
  assert.match(fn('txBriefFor'), /gvTaxNow\(n,now\)<TX_GROW/);assert.match(fn('txBriefFor'), /\(no\+h\)%7!==0/);
  assert.match(sec, /gvBriefState=\(f=>function\(n,now\)/, 'an answered tax briefing stays on the card for the rest of the day');
});

test('the tax revolt: two crises above 70%, before any other unless one came in the last ten days', () => {
  const T = sec.slice(sec.indexOf('const TX_CRS=['), sec.indexOf('];\n', sec.indexOf('const TX_CRS=[')) + 2);
  const L = vm.runInContext(T + ';TX_CRS', vm.createContext({}));
  assert.deepEqual([...L.map(x => x.id)], ['crs-tax-march', 'crs-tax-strike']);
  for (const is of L) {
    assert.ok(is.crs === 1 && is.cbm === 'FIN' && Number.isInteger(is.cb) && !is.o[is.cb].g, is.id);
    assert.equal(is.req({ s: { tax: 69.9 } }), false);assert.equal(is.req({ s: { tax: 70 } }), true);
    assert.equal(String(is.req), 'n=>n.s.tax>=70', 'a condition with its own number, which keeps its text through the build');
    assert.ok(is.o.some(o => o.e.tax === -10), is.id + ': an emergency ten-point cut');assert.ok(is.o.some(o => !o.e.tax), is.id + ': and holding firm');
    for (const o of is.o) assert.ok(o.t && o.fx && o.e, is.id);
  }
  assert.match(sec, /for\(const is of TX_CRS\)\{ISSUES\.push\(is\);is\.no=ISSUES\.length;ISSUE_BY_ID\[is\.id\]=is;is\.nbx=false;\}\nCRS_ISSUES\.splice\(CRS_ISSUES\.length,0,\.\.\.TX_CRS\);/);
  assert.match(sec, /crsPick=\(f=>function\(m,s\)\{/);assert.match(sec, /today-L\.d<TX_REVOLT_DAYS/);
  assert.match(fs.readFileSync(new URL('../scripts/split-content.mjs', import.meta.url), 'utf8'), /'TX_CRS'/);
});

test('the Treasury: one per nation, after a Market Hall, at 6 million people; the Exchequer in two lines', () => {
  assert.match(sec, /treasury:\{n:'Treasury',c:'soc',one:1,ugx:1,icon:'treasury',needB:\['market'\]/);
  assert.match(sec, /BTIER\.treasury=\{2:\{n:'Exchequer'/);assert.match(sec, /audit:\{n:'Audit Office'/);assert.match(sec, /bank:\{n:'State Bank'[^}]*prosper:0\.02/);
  assert.match(sec, /MILESTONES\.find\(m=>m\.p===6\);if\(m\)m\.b=\(m\.b\|\|\[\]\)\.concat\(TX_TRS\)/);
  assert.match(sec, /DC_GLYPH,\{\n  treasury:/);assert.match(sec, /BLD_ICO\.treasury=/);
  assert.match(line('const TX_TRS='), /TX_TRS_F=\[0\.3,0\.5\],TX_TRS_UG=0\.02/, '30%, 40% at gold, 50% as the Exchequer');
});

test('the sweet spot: between 20% and 45% the mandate refills a quarter faster', () => {
  const { X } = load();
  assert.deepEqual([19.9, 20, 45, 45.1].map(t => X.txSweet({ s: { tax: t } })), [false, true, true, false]);
  assert.match(fn('mdRate'), /govApproval\(n\.s\)\/20\*\(typeof txSweet==='function'&&txSweet\(n\)\?TX_SWEET_MD:1\)/);
  assert.match(line('const TX_GROW='), /TX_SWEET_MD=1\.25/);
});

test('the pages and the record: links, Help, the tax mark, the private half', () => {
  assert.match(shim, /'txd', 'txl', 'txc', 'txk', 'txb', 'txn'/);
  for (const k of ['txl', 'txc', 'txk', 'txb', 'txn']) assert.ok(sec.includes('d.' + k), k + ' is read back on load');
  assert.match(html, /\['Income tax',go\(Math\.round\(n\.s\.tax\)\+'%','data-act="go" data-v="government" data-dl="tax"/, 'the Nation page links to the tax card');
  assert.match(html, /<span class="fig-s">\$\{txGo\('what it does'\)\}<\/span>/, 'and so does the Government overview');
  assert.match(html, /x\.id===myId\(\)&&!OBS\?`<p class="hint">\$\{txGo\(/, 'and Statistics, for your own nation');
  assert.match(sec, /HELP_EXT\.push\(\{k:'tax',t:'Income tax'/);assert.match(sec, /HELP_SUM\.tax=/);
  assert.match(html, /\$\{txOptMarks\(n,o,id,i,x\)\}\$\{gmbOdds\(o,n,x\)\}/, 'every motion that moves tax is marked');
  assert.match(sec, /dlPlan=\(f=>function\(spec\)\{/);
  for (const id of ['gv-txw', 'gv-txs', 'gv-txc', 'gv-txl']) assert.ok(html.includes(`'${id}':'budget'`), id + ' opens on the Budget tab');
  /* every edict that moves tax: far more raise it than cut it, which is why the ledger and the marks matter */
  const up = (html.match(/[^-\w]tax:[1-9]/g) || []).length, dn = (html.match(/tax:-[1-9]/g) || []).length;
  assert.ok(up > 4 * dn, up + ' rises, ' + dn + ' cuts');
});
