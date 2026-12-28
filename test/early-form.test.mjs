// The founding form the page comes with (docs/load-speed.md, "Ready to play sooner"): build.py writes it into the front
// page (EARLY) with src/early-form.js, and the game takes it over as it draws its own (hmTake, hmLay in
// game/parts/js/0470-front-page.js). Here: that the two forms are the same to a visitor and to hmLay, what the script
// does without the game, and that the game draws its first page after founding before that page's map. The hand-over in a
// browser, with the game held back, is test/front-page-e2e.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { gameSource } from '../game/source.mjs';
import { page } from '../scripts/first-styles.mjs';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), game = gameSource();
const script = readFileSync(path.join(DIR, 'src', 'early-form.js'), 'utf8');
/* build.py's own page around the game's own words (only those lines go in: the whole game takes Python a while) */
const words = [...game.matchAll(/^const (?:HOME_(?:FEATS|LEDE|FREE|H1|SUB|LEGAL)|PRETITLES|NAME_IDEAS) ?=[\s\S]*?;$/gm)].map(m => m[0]).join('\n');
const py = spawnSync('python', ['-c', 'import build,sys;g=sys.stdin.buffer.read().decode("utf-8");sys.stdout.buffer.write((build.BOOT%dict(build.home_copy(g),desc="A game",early="")+"\\0"+build.early_script(g,False)).encode("utf-8"))'], { cwd: DIR, input: words, encoding: 'utf8', maxBuffer: 1e8 });
assert.equal(py.status, 0, py.stderr);
const [BOOT, SCRIPT] = py.stdout.split('\0');

/* a function of the game as written, from its line to the next line that starts a new one */
const cut = name => { const i = game.search(new RegExp(`^(?:async )?function ${name}\\(`, 'm')); assert.ok(i >= 0, name); const rest = game.slice(i), j = rest.search(/\n(?=\S)(?!\})/); return rest.slice(0, j < 0 ? undefined : j); };
/* the game's front page for a draft, with all but the founding card left empty */
function drawn() {
  const ctx = vm.createContext({ setTimeout() {}, sessionStorage: { getItem: () => null }, matchMedia: () => ({ matches: false }),
    S: { draft: { name: 'Corvania', pretitle: 'Republic' }, foundErr: '' }, HM: { wait: '', browse: '', qErr: '', viewed: true }, HM_PEND: 'x' });
  vm.runInContext(`const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');const hmStat=()=>{},hmLoad=()=>{},hmMapLoad=()=>{},hmResume=()=>{},hmMapsSoon=()=>{},foundWarm=()=>{};
    const hmSel=()=>'greywater',regName=()=>'Greywater',hmBlocked=()=>'',hmThemeBtn=()=>'',hmLiveBar=()=>'',hmStats=()=>'<dl class="hm-stats"></dl>',hmCarousel=()=>'',homeTryHTML=()=>'',hmShowcase=()=>'',hmCtaInner=()=>'',hmPreviewHTML=()=>'';
    ${words}\n${cut('pretitleSelect')}\n${cut('hmQuickCard')}\n${cut('hmView')}`, ctx);
  return page('<div id="app">' + vm.runInContext('hmView()', ctx) + '</div>');
}
const at = (P, id) => P.all.find(e => e.attrs.id === id);
const way = e => { const L = []; for (; e.attrs.id !== 'app'; e = e.parent) L.unshift(e.tag + '.' + [...e.classes].filter(c => c !== 'home-static').join('.')); return L.join(' > '); };
/* the words inside an element of the source, tags aside */
const inner = (html, re) => { const m = re.exec(html); assert.ok(m, String(re)); return m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); };

test('the way to each field is the same in the page’s form and in the game’s, so hmLay can draw round it', () => {
  const A = page(BOOT), B = drawn();
  const lay = Object.fromEntries([...game.match(/const HM_LAY=\{(.*?)\};/)[1].matchAll(/'([\w-]+)':'([\w-]+)'/g)].map(m => [m[1], m[2]]));
  assert.deepEqual(Object.keys(lay).sort(), ['ef-go', 'ef-name', 'ef-type']);
  for (const [a, b] of Object.entries(lay)) assert.equal(way(at(A, a)), way(at(B, b)), `${a} and ${b}`);
  assert.equal(at(A, 'ef-name').attrs.maxlength, at(B, 'd-name').attrs.maxlength);
  const types = P => P.all.filter(e => e.tag === 'option').map(e => e.attrs.value + ('selected' in e.attrs ? '*' : ''));
  assert.deepEqual(types(A), types(B), 'the same types of state, and the same one chosen');
  assert.ok(types(A).length > 15);
});

test('it says what the game’s form says', () => {
  const card = cut('hmQuickCard'), form = /<section class="hm-qf"[\s\S]*?<\/section>/.exec(BOOT)[0];
  for (const [what, a, b] of [
    ['the heading', /<h2[^>]*>(.*?)<\/h2>/, /<h2[^>]*>(.*?)<\/h2>/],
    ['the name’s label', /<label for="ef-name">(.*?)<\/label>/, /<label for="d-name">(.*?)<\/label>/],
    ['the type’s label', /<label for="ef-type">(.*?)<\/label>/, /<label for="d-pretitle">(.*?)<\/label>/],
    ['the way to another region', /data-ef="region">(.*?)<\/button>/, /aria-controls="hm-browse-card">(.*?)<\/button>/],
    ['the suggestion’s button', /data-ef="suggest">(.*?)<\/button>/, /data-act="suggest-name">(.*?)<\/button>/],
    ['the line beside the buttons', /class="hm-qf-free">(.*?)<\/p>/, /class="hm-qf-free">(.*?)<\/p>/]]) assert.equal(inner(form, a), inner(card, b), what);
  for (const w of ['Quick Found', 'Start playing in seconds →', 'Customize first', 'Founding…', 'Opening…']) { assert.ok(card.includes(w), 'the game: ' + w); assert.ok((form + script).includes(w), 'the page: ' + w); }
  const legal = vm.runInNewContext(words.match(/const HOME_LEGAL=(.*);/)[1]);
  assert.ok(form.includes(legal) && card.includes('${HOME_LEGAL}'), 'the same small print');
  assert.ok(script.includes('Give your nation') === false && form.includes('Give your nation a name of at least two characters.') && cut('hmQuick').includes('Give your nation a name of at least two characters.'));
  assert.match(form, /^<section class="hm-qf" id="ef"[^>]* hidden>/, 'nobody sees it where scripts do not run');
});

/* ── the script, on a page of stand-ins ── */
function run({ local = {}, session = {}, search = '', back = false } = {}) {
  const L = {}, make = (id, o = {}) => { const e = { id, hidden: false, attrs: {}, on: {}, textContent: '', value: '', setAttribute(k, v) { e.attrs[k] = v; }, getAttribute: k => e.attrs[k] ?? null, removeAttribute(k) { delete e.attrs[k]; },
    addEventListener(t, f) { (e.on[t] = e.on[t] || []).push(f); }, focus() { e.focused = (e.focused || 0) + 1; fire(e, 'focus'); }, select() { e.selected = (e.selected || 0) + 1; }, ...o }; return L[id] = e; };
  const fire = (e, t, x = {}) => { let stopped = false; for (const f of e.on[t] || []) f({ target: e, preventDefault() { stopped = true; }, ...x }); return stopped; };
  const note = make('note', { textContent: 'Loading the game…' }), store = o => ({ getItem: k => o[k] ?? null, setItem(k, v) { o[k] = v; } });
  const parts = ['suggest', 'region'].map(k => { const b = make('b-' + k); b.attrs['data-ef'] = k; return b; }), own = make('ef-own'); own.attrs['data-ef'] = 'custom';
  make('ef', { hidden: true, parentNode: { querySelector: () => note }, querySelectorAll: () => [...parts, own] });
  for (const k of ['form', 'name', 'nm', 'pre', 'reg', 'err']) make('ef-' + k); L['ef-err'].hidden = true;
  make('ef-go', { firstChild: { textContent: 'Quick Found' }, lastChild: { textContent: 'Start playing in seconds →' } });
  const TYPES = ['Republic', 'Kingdom', 'Colony']; let type = 'Republic';
  const sel = make('ef-type'); delete sel.value; Object.defineProperty(sel, 'value', { get: () => type, set(v) { type = TYPES.includes(v) ? v : ''; } }); Object.defineProperty(sel, 'selectedIndex', { get: () => TYPES.indexOf(type) });
  if (back) local['statehood.nation.v1'] = '{}';
  const w = make('window'), ctx = vm.createContext({ document: { getElementById: id => L[id] || null }, location: { search }, localStorage: store(local), sessionStorage: store(session), JSON, Math, Date, Array });
  ctx.window = ctx; ctx.addEventListener = w.addEventListener; ctx.__edictum = {};
  vm.runInContext(SCRIPT, ctx);
  const type_ = v => { L['ef-name'].value = v; fire(L['ef-form'], 'input', { target: L['ef-name'] }); };
  return { L, local, F: ctx.__edictum.form, fire, note, leave: () => fire(w, 'pagehide'), type: type_, pick: v => { type = v; fire(L['ef-form'], 'input', { target: sel }); }, press: k => k === 'quick' ? fire(L['ef-form'], 'submit') : fire(k === 'custom' ? own : L['b-' + k], 'click') };
}
const IDEAS = vm.runInNewContext(words.match(/const NAME_IDEAS = (\[[\s\S]*?\]);/)[1]);

test('a newcomer has the form at once, with a name to go with', () => {
  const p = run();
  assert.equal(p.L.ef.hidden, false);
  assert.ok(IDEAS.includes(p.L['ef-name'].value) && p.L['ef-nm'].textContent === p.L['ef-name'].value);
  const seen = new Set(); for (let i = 0; i < 30; i++) { const was = p.L['ef-name'].value; p.press('suggest'); assert.notEqual(p.L['ef-name'].value, was); seen.add(p.L['ef-name'].value); }
  assert.ok(seen.size > 10);
  assert.equal(JSON.stringify(p.F.take()), JSON.stringify({ name: p.L['ef-name'].value, type: 'Republic', typed: false, picked: false, touched: true, want: '' }));
  assert.equal(p.F.take(), null, 'taken once');
});

test('nobody else has it: a returning player, a known account, the Forbidden Reach, an admin’s views', () => {
  for (const o of [{ back: true }, { local: { 'edictum.uid': 'abc' } }, { session: { 'edictum.fr': '1' } }, { session: { 'edictum.observe': 'saffron' } }, { session: { 'edictum.pview': 'x|saffron' } }]) {
    const p = run(o); assert.equal(p.L.ef.hidden, true, JSON.stringify(o)); assert.equal(p.F, undefined);
  }
  assert.equal(run({ local: { 'edictum.uid': '-' } }).L.ef.hidden, false, 'signed out');
});

test('what is typed, chosen and pressed is there for the game', () => {
  const p = run(); p.type('  '); p.press('quick');
  assert.equal(p.L['ef-err'].hidden, false, 'a nation needs a name'); assert.ok(p.L['ef-name'].focused);
  p.type('Testhaven'); assert.equal(p.L['ef-err'].hidden, true); p.pick('Kingdom');
  assert.equal(p.L['ef-nm'].textContent, 'Testhaven'); assert.equal(p.L['ef-pre'].textContent, 'Kingdom');
  p.press('region'); assert.match(p.note.textContent, /list of regions/);
  assert.equal(p.press('quick'), true, 'the form is not sent');
  assert.equal(p.L['ef-go'].firstChild.textContent, 'Founding…'); assert.equal(p.L['ef-go'].attrs['aria-disabled'], 'true'); assert.match(p.note.textContent, /founded as soon as/);
  p.press('custom'); p.press('region'); p.type('Testhaven Bay');
  assert.equal(JSON.stringify(p.F.take()), JSON.stringify({ name: 'Testhaven Bay', type: 'Kingdom', typed: true, picked: true, touched: true, want: 'quick' }), 'the first of the two buttons, and the name as it stands');
  p.type('Later'); assert.equal(p.L['ef-nm'].textContent, 'Testhaven Bay', 'the form is the game’s from then on'); assert.equal(p.press('quick'), false);
});

test('coming into the name’s box selects a suggested name, not a typed one', () => {
  const p = run(); p.L['ef-name'].focus(); assert.equal(p.L['ef-name'].selected, 1);
  p.type('Mine'); p.L['ef-name'].focus(); assert.equal(p.L['ef-name'].selected, 1);
});

test('a page left before the game came keeps what was typed, and so does a failed download', () => {
  const p = run(); p.leave(); assert.equal(p.local['statehood.draft'], undefined, 'nothing touched, nothing kept');
  p.type('Testhaven'); p.pick('Colony'); p.leave();
  const q = run({ local: p.local }); assert.equal(q.L['ef-name'].value, 'Testhaven'); assert.equal(q.F.take().typed, true); assert.equal(q.L['ef-type'].value, 'Colony');
  const r = run(); r.type('Lostmoor'); r.press('quick'); r.F.fail();
  assert.equal(JSON.parse(r.local['statehood.draft']).d.name, 'Lostmoor'); assert.equal(r.L['ef-go'].firstChild.textContent, 'Quick Found'); assert.equal(r.L['ef-go'].attrs['aria-disabled'], 'true'); assert.equal(r.F.take(), null);
  assert.equal(run({ local: { 'statehood.draft': JSON.stringify({ at: Date.now() - 2 * 864e5, d: { name: 'Old', nmAuto: false } }) } }).F.take().typed, false, 'a day, as the game keeps it');
});

test('the region is never named: the game chooses it', () => {
  assert.match(BOOT, />In <b id="ef-reg">the recommended region<\/b>/);
  assert.equal(run().L['ef-reg'].textContent, '');
  for (const o of [{ local: { 'statehood.region': 'saffron' } }, { search: '?recruit=abc&rg=saffron' }]) assert.equal(run(o).L['ef-reg'].textContent, 'your chosen region');
});

/* ── the game's half ── */
function taker(form, { off = false, chosen = false } = {}) {
  const log = [], timers = [];
  const ctx = vm.createContext({ log, setTimeout: (f, ms) => { timers.push(f); }, performance: { now: () => ctx.t }, t: 900,
    S: { draft: { name: 'Corvania', pretitle: 'Republic', demonym: 'Corvanian', nmAuto: true }, nation: null, mode: 'local' }, HM: { wait: '', browse: '', live: null, at: 0, busy: false }, RCTRL: { ready: false }, RSTAT: { nm0: null } });
  ctx.window = ctx; ctx.__edictum = { off, form: { take: () => { const v = form; form = null; return v; } } };
  vm.runInContext(`const OBS=null,PV=null,FR_IN=false,PRETITLES=['Republic','Kingdom'],demonymOf=s=>s+'er',hmEngage=()=>log.push('engage'),foundWarm=m=>log.push('warm '+m),hmChosen=()=>${chosen},hmQuick=()=>log.push('quick '+S.draft.name+(HM.wait?' busy':'')),hmCustom=()=>log.push('custom');
    ${game.match(/const HM_EARLY_MS=\d+;/)[0]}\n${cut('hmTake')}\n${cut('hmEarlyGo')}\nhmTake();`, ctx);
  return { ctx, log, turn(n = 1) { while (n--) { ctx.t += 150; for (const f of timers.splice(0)) f(); } } };
}
const V = o => ({ name: 'Testhaven', type: 'Kingdom', typed: true, picked: true, touched: true, want: '', ...o });

test('the draft takes what the form held', () => {
  const a = taker(V()); a.turn();
  assert.equal(JSON.stringify(a.ctx.S.draft), JSON.stringify({ name: 'Testhaven', pretitle: 'Kingdom', demonym: 'Testhavener', nmAuto: false, ptAuto: false })); assert.deepEqual([...a.log], ['engage', 'warm true']);
  const b = taker(V({ name: 'Halveth', type: 'Republic', typed: false, picked: false, touched: false })); b.turn();
  assert.equal(a.ctx.RSTAT.nm0, '', 'a named nation is not sent to another region by itself'); assert.equal(b.ctx.RSTAT.nm0, null);
  assert.equal(b.ctx.S.draft.name, 'Halveth', 'the name the visitor saw stays, still as a suggestion'); assert.equal(b.ctx.S.draft.nmAuto, true); assert.equal('ptAuto' in b.ctx.S.draft, false); assert.deepEqual([...b.log], []);
  assert.equal(taker(V({ want: 'region' })).ctx.HM.browse, 'card'); assert.equal(taker(null).ctx.S.draft.name, 'Corvania');
});

test('a returning player’s start leaves the draft unmade', () => {
  const S = { nation: {}, get draft() { throw new Error('read'); } };
  vm.runInNewContext(`const OBS=null,PV=null,FR_IN=false,window={__edictum:F?{form:{take:()=>F}}:{}};${cut('hmTake')}\nhmTake();`, { S, F: null });
  vm.runInNewContext(`const OBS=null,PV=null,FR_IN=false,window={__edictum:{form:{take:()=>F}}};${cut('hmTake')}\nhmTake();`, { S, F: V({ want: 'quick' }) });
});

test('a press is carried out once the page knows the regions, and never twice', () => {
  const a = taker(V({ want: 'quick' })), go = () => a.log.filter(x => !/^(engage|warm)/.test(x)).join();
  assert.equal(a.ctx.HM.wait, 'quick', 'the button says so meanwhile'); a.turn(5); assert.equal(go(), '');
  a.ctx.S.mode = 'world'; a.turn(3); assert.equal(go(), ''); a.ctx.RCTRL.ready = true; a.turn(3); assert.equal(go(), '', 'the recommended region is not in yet');
  a.ctx.HM.live = {}; a.turn(5); assert.equal(go(), 'quick Testhaven');
  const b = taker(V({ want: 'custom' }), { chosen: true }); b.ctx.S.mode = 'world'; b.ctx.RCTRL.ready = true; b.turn(2); assert.ok(b.log.includes('custom'), 'a region the visitor chose needs no recommendation');
  const c = taker(V({ want: 'quick' }), { off: true }); c.turn(); assert.ok(c.log.includes('quick Testhaven'), 'offline: at once');
  const d = taker(V({ want: 'quick' })); d.turn(98); assert.ok(!d.log.includes('quick Testhaven')); d.turn(5); assert.ok(d.log.includes('quick Testhaven'), 'no longer than fifteen seconds');
  const e = taker(V({ want: 'quick' })); e.ctx.S.nation = {}; e.turn(3); assert.equal(e.ctx.HM.wait, ''); assert.ok(!e.log.includes('quick Testhaven'), 'an account that has a nation founds no other');
});

test('the head start: the rivers, then the pins in slices, for everyone; the relief for who touched the form', () => {
  const log = [], tasks = [], N = 400;
  const ctx = vm.createContext({ log, now: 0, S: { nation: null }, MAP: { N, T: new Uint8Array(N).fill(2) }, rvQ: false, rvTried: false, rlfF: null, requestIdleCallback: f => tasks.push(f), setTimeout: f => tasks.push(f) });
  ctx.window = ctx; ctx.performance = { now: () => ctx.now };
  vm.runInContext(`const fdRings=()=>({at(i){log.push(i);now+=.05;}}),rvIdle=()=>log.push('rivers'),rlfCached=()=>({then:f=>f(false)}),rlfStart=()=>log.push('relief');${cut('foundWarm')}`, ctx);
  const run = n => { while (n-- && tasks.length) tasks.shift()(); }, go = more => vm.runInContext(`foundWarm(${more || ''})`, ctx);
  go(); go(); run(5); assert.deepEqual([...log], ['rivers'], 'once, and the pins wait for the rivers');
  ctx.rvTried = true; run(1); const first = log.length - 1; assert.ok(first >= 64 && first < N, `a slice at a time, ${first} cells`);
  run(50); assert.deepEqual([...log].slice(1), Array.from({ length: N }, (_, i) => i), 'every cell once'); assert.equal(vm.runInContext('foundWarm.on', ctx), 2);
  go(true); go(true); run(9); assert.deepEqual([...log].slice(N + 1), ['relief']);
  assert.match(game, /if\(e\.target&&e\.target\.id==='d-name'\)foundWarm\(true\);/); assert.match(cut('hmView'), /if\(!foundWarm\.on\)setTimeout\(foundWarm,0\);/);
});

test('the page founding draws is shown before its map is made, and no other page’s', () => {
  const order = [], frames = [], tasks = [];
  const ctx = vm.createContext({ order, pendingDraw: new Set(), requestAnimationFrame: f => frames.push(f), setTimeout: f => tasks.push(f), performance: { now: () => 0 }, mapMoving: () => false, mapFar: () => false, drawMap: cv => order.push('map ' + cv.id) });
  vm.runInContext(`${cut('schedule')}\n${game.match(/^const MAP_AFTER=.*$/m)[0]}`, ctx);
  const cv = id => ({ id, isConnected: true }), frame = () => { for (const f of frames.splice(0)) f(); order.push('paint'); for (const f of tasks.splice(0)) f(); };
  ctx.a = cv('a'); vm.runInContext('schedule(a)', ctx); frame(); assert.deepEqual(order.splice(0), ['map a', 'paint']);
  ctx.b = cv('b'); vm.runInContext('MAP_AFTER.on=true;schedule(b);MAP_AFTER.on=false;schedule(b)', ctx); frame(); assert.deepEqual(order.splice(0), ['paint', 'map b']);
  const f = game.slice(game.indexOf('found=(f=>function(){\n  const had=S.nation;RENDER_HOLD.n++')); assert.match(f.slice(0, 500), /MAP_AFTER\.on=!!S\.nation&&S\.nation!==had;try\{render\(\);\}finally\{MAP_AFTER\.on=false;\}/);
});
