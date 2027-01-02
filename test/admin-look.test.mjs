// The admin portal's look, 25 Dec 2026 (the owner's picks 2, 8, 11, 12, 14, 20 and 23): one refresh on every page, the
// portal's own tab icon, the game's notices and windows held back while a staff member is in it, the trend lines on the
// Overview and the nightly counts behind them, reports drawn as what was reported, and pages with nothing on them drawn.
//   node --test test/admin-look.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import { standing, trend, TREND_NIGHTS } from '../functions/trend.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const game = gameSource(), part = read('game/parts/js/2026-12-25-admin-look.js');
const lazy = readdirSync(new URL('../game/lazy/', import.meta.url)).filter(f => f.endsWith('.js')).map(f => [f, read('game/lazy/' + f)]);
/* a top-level function or const by name, up to where its brackets close */
const grab = (src, head) => { const i = src.indexOf('\n' + head); assert.ok(i >= 0, head); let d = 0, q = '', k = i + 1;
  for (; k < src.length; k++) { const c = src[k]; if (q) { if (c === '\\') k++; else if (c === q) q = ''; continue; }
    if (c === '\'' || c === '"') { q = c; continue; }
    if ('{(['.includes(c)) d++; else if ('})]'.includes(c)) { d--; if (!d && c === '}' && head.startsWith('function')) return src.slice(i + 1, k + 1); }
    else if (c === ';' && !d) return src.slice(i + 1, k + 1); } return src.slice(i + 1); };
const esc = 'const esc=v=>String(v==null?"":v).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[c]));';
const run = (code, box = {}) => { const c = vm.createContext(box); vm.runInContext(code, c); return c; };
const plain = x => JSON.parse(JSON.stringify(x));

/* ── 2: one refresh ── */
function freshPage() {
  const box = { NOW: 1.8e12 };
  run(`${esc}const DAY=864e5;const Date={now:()=>NOW};let R="admin",PLAYER=null;const portalRole=()=>R;const S={isOwner:true};const rel=t=>Math.round((NOW-t)/6e4)+" min ago";const stAdmin=()=>R==="admin";
    const ambRegName=r=>r,ADMX={player:null,busy:false,loadedAt:0},ADM={at:NOW-6e4,busy:false},AMB={at:NOW-6e4,busy:false,d:{reg:"Meridian"}},AMB_VIEWS=["amb","amb-rooms"];
    const ADM_PAGES=["admin","admin-regions","admin-reports","admin-hidden","admin-bans"],ADM_EXTRA=["admin-players","admin-health","admin-online","admin-alliances","admin-audit"],ADM_TIMED=ADM_PAGES.concat(ADM_EXTRA,"admin-triage","admin-balance");
    const admAt=()=>NOW-6e4,admBusyOn=()=>false;
    const at=NOW-12e4,ADMST={d:{"":{at}},reg:"",busy:false},SPGA={d:{at}},ADSH={d:{at}},AF={d:{at}},AW={d:{}},EFO={d:{}},ADMH={d:{}},CBA={list:[]},BGA={at},DESK={open:""},CTA={d:{}},ACX={last:{}},AGN={d:{at}},ALS={d:{7:{at}},days:7},ASV={d:{}},WCA={at},ABN={at},FUA={at},FADE_UI={adm:{at}},FBR={adm:{at}},FAA={d:{}},MTR={adm:{at}},PPHA={d:{now:at}},CFGA={d:{}},RPA={d:{at}},RPP={d:{at}};let RPT='up';const rppTab=()=>RPT;
    ${grab(game, 'const ADM_LOADS={')}\n${grab(game, 'const ADM_SEEN=')}\n${grab(game, 'function admSeenAt(')}\n${grab(game, 'const ADM_RF_SVG=')}\n${grab(game, 'function admFreshHTML(')}\n${grab(game, 'function admFresh(')}
    this.T={rpTab:t=>{RPT=t;},admFresh,ADM_LOADS,ADM_PAGES,ADM_EXTRA,AMB_VIEWS,ADMST,DESK,ADMX,as:r=>{R=r;S.isOwner=r==="admin";}};`, box);
  return box.T;
}
test('every page that counts has one refresh line, in one look and with one wording', () => {
  const T = freshPage(), pages = [...Object.keys(T.ADM_LOADS), ...T.ADM_PAGES, ...T.ADM_EXTRA, 'admin-triage', 'admin-balance', ...T.AMB_VIEWS];
  for (const v of pages) {
    const h = T.admFresh(v);
    assert.equal((h.match(/<button/g) || []).length, 1, v + ' has one button: ' + h);
    assert.match(h, /^<p class="adm-fresh adm-rfl/, v); assert.match(h, /Updated \d+ min ago/, v); assert.match(h, />Refresh<\/button>/, v);
  }
  assert.match(T.admFresh('admin-roleplay'), /data-act="rpa-load"/); T.rpTab('in'); assert.match(T.admFresh('admin-roleplay'), /Updated \d+ min ago[^]*data-act="rpp-load"/, 'the nations in the region have a list of their own');
  assert.match(T.admFresh('admin'), /data-act="admin-refresh"/); assert.match(T.admFresh('admin-audit'), /data-act="admin-extra-refresh"/);
  assert.match(T.admFresh('amb'), /· Meridian<\/span>/, 'an ambassador’s line names the region');
  /* a load under way: the button waits, and says so */
  T.ADMST.busy = true; assert.match(T.admFresh('admin-stats'), /Refreshing…<\/span>\s*<button[^>]* disabled>/);
  T.ADMST.busy = false; T.ADMST.d[''] = null; assert.match(T.admFresh('admin-stats'), /Not loaded yet/);
  /* a ticket's window over the bug desk: the line under it cannot be reached; a player's page has none */
  T.DESK.open = 'b1'; assert.match(T.admFresh('admin-bugs'), / inert>/);
  T.ADMX.player = {}; assert.equal(T.admFresh('admin-players'), '');
  T.as('mod'); assert.doesNotMatch(T.admFresh('admin-stats'), /<button/, 'a moderator sees when, and cannot start a count');
  assert.equal(T.admFresh('admin-inbox'), '', 'a moderator’s Inbox is Act Now, which listens');
});
test('no page keeps a refresh of its own beside that line, but for the one next to an error', () => {
  const acts = ['admin-refresh', 'admin-extra-refresh', 'st-refresh', 'sh-refresh', 'af-refresh', 'aw-refresh', 'efo-refresh', 'admh-refresh', 'admi-refresh', 'cba-reload', 'bga-refresh', 'cta-refresh', 'acx-reload',
    'agn-reload', 'als-reload', 'asv-reload', 'rpa-load', 'fua-refresh', 'fadm-reload', 'fbra-reload', 'cag-reload', 'faa-refresh', 'pphe-reload', 'cfga-reload', 'amb-refresh'];
  for (const [name, src] of [['the game', game], ...lazy]) for (const a of acts) for (const m of src.matchAll(new RegExp(`<button[^>]*data-act="${a}"[^>]*>([^<]*)<`, 'g')))
    assert.match(m[1], /^Try again/, `${name}: ${m[0]}`);
  /* and every action on the line is one a click handler knows */
  for (const m of game.matchAll(/\{a:'([a-z-]+)',b:/g)) assert.ok(new RegExp(`['"=]${m[1]}['"\\]]`).test(game.replace(m[0], '')) || lazy.some(([, s]) => s.includes(m[1])), m[1] + ' is handled');
});

/* ── 12: no game in the portal ── */
function door(view = 'admin') {
  const shown = [], T0 = 5e6, box = { shown, S: { view }, NOW: T0, TOASTQ: { q: [], cur: null }, document: { addEventListener() {}, querySelector: () => null }, TAB: {}, fetch: async () => ({ ok: false }) };
  run(`const Date={now:()=>NOW};let go=v=>{S.view=v;},toast=m=>{shown.push(m&&m.m||m);},toastClose=()=>{TOASTQ.cur=null;},tabIcon=()=>{},tabTitle=()=>{};
    const toastKind=o=>o.k||(/^Achievement/.test(o.m)?"rw":/^Step done/.test(o.m)?"tut":"");
    ${part.slice(part.indexOf('function admHere'), part.indexOf('/* The tab.'))}
    this.T={toast:m=>toast(m),go:v=>go(v),ADH,press:()=>{ADH.press=NOW;},admHere};`, box);
  return { ...box.T, box, shown };
}
test('in the portal a game notice waits and is told on the way out; the answer to a press shows at once', () => {
  const P = door(); P.go('admin'); P.press();
  P.toast('Achievement earned: Bicorne'); P.toast({ m: 'New for your portraits: the Bicorne', links: [{ kind: 'portrait' }] });
  P.toast({ m: 'Your expedition is back.', go: { v: 'expeditions', l: 'See it' } }); P.toast({ m: 'Reminder: the vote', k: 'alm' }); P.toast('Step done: build a farm');
  assert.deepEqual(P.shown, [], 'none of the game’s own');
  P.toast('The role is given.'); P.toast({ m: 'A ticket for you', go: { v: 'admin-bugs' } }); P.toast({ m: 'Sent.', p: 1 });
  assert.deepEqual(P.shown, ['The role is given.', 'A ticket for you', 'Sent.'], 'staff answers are told');
  P.box.NOW += 60e3; P.toast('Svoboda would like to twin its Willow Street with yours.');
  assert.equal(P.shown.length, 3, 'plain words nobody pressed for wait too');
  P.go('admin-bugs'); assert.equal(P.shown.length, 3, 'from page to page they still wait');
  P.go('nation'); assert.equal(P.shown.length, 3 + 5, 'the newest five are told in the game'); assert.match(P.shown.at(-1), /Willow Street/);
  P.toast('Achievement earned: again'); assert.match(P.shown.at(-1), /again/, 'and from then on as they come');
});
test('what the game was still telling waits as well when the portal opens', () => {
  const P = door('nation'); P.box.TOASTQ.cur = { m: 'New in the Museum', links: [] }; P.box.TOASTQ.q = [{ m: 'Half of the set', links: [] }, { m: 'Sent', p: 1 }];
  P.go('admin-reports'); assert.equal(P.box.TOASTQ.cur, null); assert.deepEqual(plain(P.box.TOASTQ.q.map(x => x.m)), ['Sent']);
  P.go('map'); assert.deepEqual(P.shown, ['New in the Museum', 'Half of the set']);
  for (const [v, is] of [['admin', true], ['admin-bugs', true], ['amb', true], ['amb-rooms', true], ['nation', false], ['ambassadors', false], ['', false]]) { P.box.S.view = v; assert.equal(P.admHere(), is, v); }
});
test('every window that opens by itself asks whether this is the portal', () => {
  /* the lines that hold a pop-up back in another tab hold it back in the portal; the two below only save, and show nothing */
  const lines = game.split('\n').filter(l => /document\.hidden\|\|/.test(l) && /tabPassive\|\|regBlocked\(\)/.test(l)), quiet = lines.filter(l => !l.includes('admHere()'));
  assert.ok(lines.length >= 18, String(lines.length));
  assert.deepEqual(quiet.map(l => /n\.npc\|\|!n\.name\|\|/.test(l)), [true, true], quiet.join('\n').slice(0, 600));
  assert.match(game, /if\(admHere\(\)\|\|v==='war'\)return false;/, 'the survey'); assert.match(game, /if\(admHere\(\)\|\|\[\.\.\.document\.querySelectorAll\('dialog\[open\]'\)\]/, 'the capital’s note');
});

/* ── 11: the tab ── */
test('the portal’s tab icon is the site’s own seal, in purple with a white E', () => {
  const T = run(`${part.split('\n').find(l => l.startsWith('function admTabSvg('))}\nthis.f=admTabSvg;`), site = read('src/favicon.svg'), svg = T.f(site);
  assert.notEqual(svg, site); assert.doesNotMatch(svg, /#1d6a5c|#12292a|#f3f8f5/i); assert.match(svg, /fill="#6a3db3"/); assert.match(svg, /fill="#ffffff"/); assert.match(svg, /stroke="#c9b6ee"/);
  assert.equal((svg.match(/<path/g) || []).length, (site.match(/<path/g) || []).length);
});
test('the icon and the title change at the portal’s door, and the game’s come back', async () => {
  const link = { h: '/favicon.svg', getAttribute() { return this.h; }, setAttribute(k, v) { this.h = v; } }, drawn = [];
  const box = { S: { view: 'nation' }, TAB: { base: '', dot: true, href: '', svg: 'dotted' }, link, drawn, encodeURIComponent, fetch: async () => ({ ok: true, text: async () => read('src/favicon.svg') }),
    document: { querySelector: q => q.includes('icon') ? link : { textContent: 'Reports' } } };
  run(`function admHere(){return /^admin/.test(S.view);}let tabIcon=on=>{drawn.push(on);TAB.dot=on;},tabTitle=()=>{drawn.push(TAB.base);};
    ${part.slice(part.indexOf('const ADT='), part.indexOf('/*@lazy staff*/'))}this.T={icon:on=>tabIcon(on),title:()=>tabTitle()};`, box);
  box.S.view = 'admin-reports'; box.T.icon(false); await new Promise(r => setTimeout(r, 5));
  assert.match(decodeURIComponent(link.h), /^data:image\/svg\+xml,<svg[\s\S]*#6a3db3/); assert.deepEqual(drawn, []);
  box.T.title(); assert.equal(drawn.pop(), 'Reports · Edictum portal');
  box.S.view = 'nation'; box.T.icon(true); assert.equal(link.h, '/favicon.svg'); assert.deepEqual(drawn, [true], 'the red dot is drawn afresh');
});

/* ── 14: the trend ── */
const T14 = run(`${esc}const DAY=864e5,AO_HOUR=36e5,AOQ_WEEK=7;${['const aoqNum=', 'function aoqLine(', 'function aoqDelta(', 'function aoqOf(', 'function aoqLive('].map(h => grab(part, h)).join('\n')}
  ${['aoDay', 'aoNextSlot', 'aoSlotStart', 'aoPerTrain'].map(n => grab(game, 'function ' + n + '(')).join('\n').replace(/^/, 'const AO_SLOTS=[0,6,12,18];')}this.T={aoqOf,aoqLive,aoqLine,aoPerTrain,aoSlotStart};`).T;
const night = (i, o) => ({ d: new Date(Date.UTC(2026, 11, 10 + i)).toISOString().slice(0, 10), ...o });
test('a figure’s line runs over its nights, and the last is held against the one a week before', () => {
  const days = Array.from({ length: 15 }, (_, i) => night(i, { nations: 4000 + i * 10, rep: i === 14 ? 9 : 2 })), t = T14.aoqOf(days, 'nations', false);
  assert.match(t.d, /akc-up"><span aria-hidden="true">▲<\/span><span class="u-sr">up<\/span> 70<\/span> in a week/);
  assert.match(t.spark, /title="Counted every night from 10 Dec to 24 Dec: between 4,000 and 4,140"/);
  assert.equal((/class="akc-sl" d="([^"]+)"/.exec(t.spark)[1].match(/L/g) || []).length, 14, 'a point a night');
  assert.match(T14.aoqOf(days, 'rep', true).d, /akc-down"><span aria-hidden="true">▲<\/span>.*7<\/span> in a week/, 'more work waiting is no good news');
  assert.match(T14.aoqOf(days.slice(0, 9).map(x => ({ ...x, nations: 5 })), 'nations').d, /no change in a week/);
});
test('a figure counted since the other night says how many days it has; one night is no line; a missing night is no zero', () => {
  assert.match(T14.aoqOf([night(0, {}), night(1, { act: 10 }), night(3, { act: 7 })], 'act').d, /▼.*3<\/span> in 2 days/);
  assert.equal(T14.aoqOf([night(0, { act: 10 })], 'act'), null); assert.equal(T14.aoqOf(null, 'act'), null); assert.equal(T14.aoqLine([4], 't'), '');
  const gap = [night(0, { a1: 50 }), night(6, { a1: 60 }), night(9, { a1: 80 })];
  assert.match(T14.aoqOf(gap, 'a1').d, /20<\/span> in 3 days/, 'no record a week before: the oldest within the week, and its days');
});
test('Playing now is held against the same hour a week ago; the train card counts each train', () => {
  const H = 36e5, now = Math.floor(1.8e12 / H) * H + 20 * 6e4, h0 = now - 20 * 6e4, t = Array.from({ length: 170 }, (_, i) => h0 - (169 - i) * H);
  const L = T14.aoqLive({ t, n: t.map((x, i) => i === 0 ? 1 : i === 168 ? 12 : 5) }, now);
  assert.match(L.d, /▲.*11<\/span> on last week/, 'the last whole hour, not the one under way');
  assert.equal(T14.aoqLive(null, now), null); assert.equal(T14.aoqLive({ t: t.slice(-3), n: [1, 2, 3] }, now).d, '', 'no hour a week ago: no change told');
  const at = Date.parse('2026-12-25T13:00:00Z'), pr = m => ({ merged_at: m, updated_at: m, base: { ref: 'main' } });
  assert.deepEqual(plain(T14.aoPerTrain([pr('2026-12-25T12:30:00Z'), pr('2026-12-25T07:00:00Z'), pr('2026-12-25T11:59:00Z'), pr('2026-12-24T23:00:00Z'), { merged_at: null }], at, 4)), [1, 0, 2, 1]);
  const many = Array.from({ length: 100 }, () => pr('2026-12-25T06:30:00Z')); assert.deepEqual(plain(T14.aoPerTrain(many, at)), [0], 'a train further back than GitHub’s list is not counted as empty');
});
/* Firestore, as far as functions/trend.js goes: rows, where, count, orderBy, limit, select */
function fire(data) {
  const Q = (rows, sel) => ({ where: (f, op, v) => Q(rows.filter(r => r[f] !== undefined && (op === '==' ? r[f] === v : op === '>' ? r[f] > v : r[f] <= v))), count: () => ({ get: async () => ({ data: () => ({ count: rows.length }) }) }),
    orderBy: (f, dir) => Q(rows.slice().sort((a, b) => (a[f] < b[f] ? -1 : 1) * (dir === 'desc' ? -1 : 1))), limit: n => Q(rows.slice(0, n)), select: (...s) => Q(rows, s), get: async () => ({ docs: rows.map(r => ({ data: () => r })), sel }) });
  return { collection: n => { if (data[n] instanceof Error) return { where() { return this; }, count: () => ({ get: async () => { throw data[n]; } }) }; return Q(data[n] || []); } };
}
test('the nightly count: the figures the Overview counts live, one that fails left out', async () => {
  const now = Date.parse('2027-06-01T00:07:00Z'), D = 864e5;
  const db = { summaries: [{ reg: 'mer', t: now - D }, { reg: 'mer', t: now - 60 * D, e: now + D }, { reg: 'mer', t: now - 60 * D, e: now - 55 * D }, { reg: 'saf', t: now - 49 * D }, { reg: 'saf', t: now + 5 * D }],
    space: [{}, {}], reports: [{}, {}, {}], support: [{ st: 'open', w: 's' }, { st: 'open', w: 'p' }, { st: 'closed' }], bugs: [{ st: 'new' }, { st: 'fixed' }] };
  assert.deepEqual(await standing(fire(db), ['mer', 'saf'], now), { act: 3, space: 2, rep: 3, help: 1, bugs: 1 });
  assert.deepEqual(await standing(fire({ ...db, bugs: new Error('index') }), ['mer', 'saf'], now), { act: 3, space: 2, rep: 3, help: 1 });
});
test('what the Overview is given: the last nights, oldest first, these figures and no others', async () => {
  const days = Array.from({ length: 30 }, (_, i) => ({ d: `2026-11-${String(i + 1).padStart(2, '0')}`, all: { nations: i, a1: 1, a7: 2, feat: { secret: 1 } }, ...(i > 27 ? { std: { act: 5, rep: 0 } } : {}) }));
  const r = await trend(fire({ statsDays: days }));
  assert.equal(r.days.length, TREND_NIGHTS); assert.equal(r.days.at(-1).d, '2026-11-30');
  assert.deepEqual(r.days.at(-1), { d: '2026-11-30', nations: 29, a1: 1, a7: 2, act: 5, rep: 0 }); assert.deepEqual(r.days[0], { d: '2026-11-16', nations: 15, a1: 1, a7: 2 });
  assert.match(read('functions/admin.js'), /if \(d\.op === 'trend'\) return trend\(db\);/); assert.match(read('jobs/stats/run.mjs'), /day\.std = await standing\(db, Object\.keys\(day\.regs\), now\)/);
});

/* ── 20: reported things ── */
const T20 = run(`${esc}const NAV_SVG=p=>"<svg>"+p+"</svg>";const findNation=id=>id==="u1"?{n:{flag:{}}}:null;const rgcFlagSVG=(f,l)=>"<svg class=flag></svg>";
  ${['const ADR=', 'function admRepFlag(', 'function admRepDraw('].map(h => grab(part, h)).join('\n')}this.d=admRepDraw;`).d;
const words = h => h.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '|');
test('each kind of report looks like what was reported, and keeps every word of it', () => {
  const r = (kind, post, x) => ({ kind, post, x, target: 'u1' });
  for (const [t, cls, has] of [[r('post', 'rc:mer:ab', 'you are all fools'), 'chat', ['adr-bub', 'you are all fools']], [r('post', 'cb:mer:t1', 'Free gold: click here'), 'post', ['adr-ti">Free gold<', 'click here']],
    [r('post', 'cb:mer:t1:r2', 'Well: no'), 'post', ['>Well: no<']], [r('post', 'ad:mer:u1:0', 'Cheap ships'), 'ad', ['Classified advertisement', 'Cheap ships']], [r('post', 'flk:u1:5', 'a peep'), 'peep', ['a peep']],
    [r('post', 'news:a:b', 'a comment'), 'post', ['a comment']], [r('letter', 'a~b~1', 'Dear you'), 'letter', ['Dear you']]]) {
    const h = T20(t, 'Aldara'); assert.match(h, new RegExp(`^<blockquote class="adm-quote adr adr-${cls}">`)); for (const w of [...has, 'Aldara']) assert.ok(h.includes(w), t.post + ': ' + w);
  }
  const n = T20({ kind: 'nation', target: 'u1', x: 'Ever onward · We like rude words · Anthem: March · la la' }, 'Aldara');
  assert.match(n, /class="flag"|class=flag/); for (const w of ['Ever onward', 'We like rude words', 'Anthem: March', 'la la']) assert.ok(words(n).includes(w), w);
  assert.match(T20({ kind: 'nation', target: 'zz', x: '' }, 'the Aldara'), /adr-no" aria-hidden="true">A<[\s\S]*Its name or its flag was reported/, 'no flag at hand: its letter');
  assert.match(T20(r('post', 'rc:world:1', '(a picture) look'), 'A'), /A picture<\/span>look/); assert.match(T20(r('post', 'rc:world:1', '(a GIF)'), 'A'), /A GIF<\/span>/);
  assert.equal(T20(r('post', 'rc:mer:1', ''), 'A'), '', 'a ticket without words shows none');
  assert.doesNotMatch(T20(r('post', 'cb:mer:1', '<img src=x>: <b onx>'), '<i>'), /<img|<b onx|<i>/, 'the reported words are never markup');
});

/* ── 23: nothing on the page ── */
test('a page with nothing on it is drawn, its sentence kept, and every mark names a drawing', () => {
  const T = run(`${grab(part, 'const ADN={')}\n${grab(part, 'function admEmpty(')}\n${grab(part, 'const admNone=')}this.T={ADN,admNone};`).T;
  const h = T.admNone('<h2>A</h2><p class="hint" data-none="tray">Nothing is waiting. The queues are empty.</p><p class="hint">Small.</p>');
  assert.match(h, /<div class="adl-none"><svg viewBox="16 8 88 68"[\s\S]*<p><b>Nothing is waiting\.<\/b> <span class="hint">The queues are empty\.<\/span><\/p><\/div><p class="hint">Small\.<\/p>$/);
  assert.doesNotMatch(T.admNone('<p class="hint" data-none="book">No posts yet.</p>'), /class="hint"/, 'one sentence: no second line');
  const used = [game, ...lazy.map(x => x[1])].flatMap(s => [...s.matchAll(/data-none=\\?"(\w+)\\?"/g)].map(m => m[1]));
  assert.ok(used.length >= 24, String(used.length)); for (const k of used) assert.ok(T.ADN[k], k);
  assert.match(game, /\$\{admFresh\(v\)\}\$\{admNone\(body\)\}<\/main>/, 'the frame draws them');
});

/* ── 8: one card, one set of labels ── */
test('each tone of a status label has a mark of its own shape, and the styles are the portal’s alone', () => {
  const css = read('game/parts/css/2026-12-25-admin-look.css');
  for (const v of ['up', 'mu-gold', 'down', 'accent']) assert.match(css, new RegExp(`--lc:var\\(--${v}\\);--lm:""`), v);
  assert.match(css, /linear-gradient\(90deg,var\(--lc\) 50%,transparent 50%\)/); assert.match(css, /::before\{border-radius:2px\}/); assert.match(css, /::before\{border:2px solid var\(--lc\);background:none\}/);
  for (const l of css.replace(/\/\*[\s\S]*?\*\//g, '').split('\n')) if (/\.(chip|adm-kpi|adm-card|card|fua-card)\b/.test(l)) assert.match(l, /^\.adm-main /, l.slice(0, 80));
});
