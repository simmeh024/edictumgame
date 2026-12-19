// Two admin portal pages as lazy pages since 19 December 2026 (docs/game-source.md › Lazy pages), so no player
// downloads them with the game: the start-up total had reached its ceiling (scripts/load-budget.json) after the staff
// roles (#1208). Diplomatic relations (game/lazy/faadmin.js) and Online players (game/lazy/onlineadmin.js) are fetched
// the first time staff open them. The game keeps what must work before: the Diplomatic relations state (FAA), the admin
// menu's count (faaCount), the menu entry and the way in; and what every player's tab reports for the Doing column
// (aonDoing, read by src/shim.js). Here: the split, and the Diplomatic relations page drawn and worked from the file.
// The Online players page from its file: test/admin-online.test.mjs. Both in a real portal: test/fa-relations-e2e.mjs,
// test/admin-online-e2e.mjs.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const ROOT = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, ROOT), 'utf8');
const src = gameSource();
const faa = read('game/lazy/faadmin.js'), aon = read('game/lazy/onlineadmin.js');

test('the game no longer carries the two pages: it keeps their state, counts and ways in, and asks for the files', () => {
  for (const s of ['async function faaReq(', 'function faaLoad(', 'function faaRow(', 'function faaInspect(', 'function faaStats(', 'function faaView(',
    'Relationships between alliances of the same type, across every region', "e.target.id!=='faa-search'"]) {
    assert.ok(!src.includes(s), 'not in the game: ' + s); assert.ok(faa.includes(s), 'in game/lazy/faadmin.js: ' + s);
  }
  for (const s of ["const AON={q:''", 'function aonRows(', 'function aonChart(', 'function aonWhere(', 'function aonMarks(', 'function aonTipAt(',
    'Everyone with the game open in the last three minutes', "t.id!=='aon-q'"]) {
    assert.ok(!src.includes(s), 'not in the game: ' + s); assert.ok(aon.includes(s), 'in game/lazy/onlineadmin.js: ' + s);
  }
  /* what works before a file has come stays in the game */
  for (const s of ["const FAA={d:null,", 'function faaCount(){', "ADM_VIEWS.push('admin-diplomacy');", "['admin-diplomacy','Diplomacy',()=>faaCount()]",
    'const AON_ACT={t:Date.now(),k:0};', 'function aonDoing(now=Date.now()){', 'if(window.__edictum)window.__edictum.doing=aonDoing;',
    "if(v==='admin-online')body=admOnlineBody();", "try{localStorage.removeItem('ed.admOnline.log');}catch(e){}"]) assert.ok(src.includes(s), s);
  assert.ok(src.includes("const m=lzMod('faadmin');return m?m.view():admShell('admin-diplomacy',`<p class=\"eyebrow\">Admin portal</p><h1 class=\"display\">Diplomatic relations</h1>${lzWait('faadmin','the Diplomatic relations page')}`);"),
    'the page with the file, or its title and the loader’s line');
  assert.ok(src.includes("function admOnlineBody(){const m=lzMod('onlineadmin');return m?m.body():lzWait('onlineadmin','the Online players');}"));
  /* lent after the loader makes LZ_API (1250-lazy-pages.js), and the wrapped functions as calls */
  const at = s => src.indexOf(s);
  assert.ok(at('const LZ_API=') < at('LZ_API.faadmin=') && at('const LZ_API=') < at('LZ_API.onlineadmin='));
  assert.match(src, /LZ_API\.faadmin=\(\)=>\(\{[^}]*render:\(\.\.\.a\)=>render\(\.\.\.a\)\}\);/);
  assert.match(src, /LZ_API\.onlineadmin=\(\)=>\(\{[^}]*findNation:\(\.\.\.a\)=>findNation\(\.\.\.a\),render:\(\.\.\.a\)=>render\(\.\.\.a\)\}\);/);
});

/* game/lazy/faadmin.js in a realm of its own, with a stand-in of what the game lends it */
function faadmin({ preview = false } = {}) {
  const on = {}, calls = [], drawn = { n: 0 };
  const document = { addEventListener: (t, f) => { on[t] = f; }, querySelector: () => null, getElementById: () => null };
  const ctx = vm.createContext({ window: {}, document, setTimeout: () => 0, confirm: () => true, prompt: () => 'Spam' });
  vm.runInContext(faa, ctx);
  const FAA = { d: null, busy: false, err: '', act: '', q: '', st: '', ty: '', reg: '', rows: null, rid: '', ins: null, tid: '', rep: null, aud: null, chk: null, stats: null, why: '', ask: '', tst: '', ex: null, cfgWhy: '', serial: 0 };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const answers = {
    dash: { cfg: { mode: 'staff', tst: ['t1'], ex: { saffron: true } }, open: 2, reports: [{ id: 'r1', post: 'fa:' + 'A'.repeat(20) + ':m1', x: 'rude' }],
      rows: [{ id: 'R1', n: { a1: { nm: 'Iron Pact' }, a2: { nm: 'Sea League' } }, ty: 'trade', rg: ['meridian', 'saffron'], st: 'active', t: 1, pc: 3, tu: 2 },
        { id: 'R2', n: { a3: { nm: 'Old Guard' }, a4: { nm: 'Night Watch' } }, ty: 'trade', rg: ['meridian'], st: 'ended', why: 'Quarrel', t: 1, pc: 0 }] },
    inspect: { rel: { id: 'R1', n: { a1: { nm: 'Iron Pact' }, a2: { nm: 'Sea League' } }, al: ['a1', 'a2'], ty: 'trade', rg: ['meridian'], st: 'active', t: 1, pc: 3 },
      priv: { mc: 1, tc: 0, rc: 0 }, chat: [{ nm: 'Ana', al: 'a1', ro: 'ld', t: 1, x: 'Hello there', id: 'm1' }], topics: [], cq: [], reqs: [] }
  };
  const G = {
    S: { view: 'admin-diplomacy' }, FAA, REGIONS: [{ id: 'meridian' }, { id: 'saffron' }], AL_TY_UI: { trade: { n: 'Trade league', p: 'Trade leagues' } }, AL_TY_KEYS: ['trade'],
    esc, rel: () => 'just now', fmtDate: () => '19 Dec 2026', fmtTime: () => '12:00', regName: r => ({ meridian: 'Meridian Reach', saffron: 'Saffron Coast' })[r] || r,
    faaCount: () => (FAA.d && Array.isArray(FAA.d.reports) ? FAA.d.reports.length : 0), modPreview: () => preview, portalOk: v => v === 'admin-diplomacy',
    admShell: (v, h) => `<main data-v="${v}">${h}</main>`, admSkel: n => `<div class="adm-skel" data-n="${n}"></div>`,
    adminRequest: async d => { calls.push(JSON.parse(JSON.stringify(d))); return answers[d.act] || {}; }, render: () => { drawn.n++; }
  };
  const M = ctx.window.EdictumLazy.faadmin(G);
  const flush = () => new Promise(r => setImmediate(r));
  const press = async (act, data = {}) => { await on.click({ target: { closest: () => ({ dataset: { act, ...data } }) }, preventDefault() {} }); await flush(); };
  return { M, FAA, on, calls, drawn, flush, press };
}

test('the Diplomatic relations file: grey rows while it loads, then the switch, the counts, the reports and the relationships', async () => {
  const { M, FAA, on, calls, drawn, flush } = faadmin();
  assert.deepEqual(Object.keys(M).sort(), ['load', 'view']);
  assert.deepEqual(Object.keys(on).sort(), ['change', 'click', 'input', 'submit'], 'the page’s own listeners, made once with the file');
  let h = M.view();
  assert.match(h, /^<main data-v="admin-diplomacy"><p class="eyebrow">Admin portal<\/p><h1 class="display">Diplomatic relations<\/h1>/);
  assert.match(h, /<div class="adm-skel" data-n="5"><\/div>/, 'grey rows until the relationships come');
  M.load(); await flush();
  assert.deepEqual(calls, [{ op: 'faAdmin', act: 'dash' }], 'the dashboard, once');
  assert.ok(drawn.n >= 1, 'and the page is drawn again');
  h = M.view();
  assert.match(h, /<b>1<\/b> active<\/span><span><b>0<\/b> suspended<\/span><span><b>1<\/b> ended<\/span><span><b>2<\/b> requests waiting<\/span><span><b>1<\/b> reports on diplomatic posts/);
  assert.match(h, /Now: <b>staff and testers only<\/b>/);
  assert.match(h, /<input type="checkbox" data-faa-ex="saffron" checked> Saffron Coast/, 'the regions left out, from the saved switch');
  assert.match(h, /value="t1"/, 'the testers');
  assert.match(h, /data-act="faa-open" data-id="R1">Iron Pact &amp; Sea League<\/button><\/td><td>Trade league<\/td><td>Meridian Reach · Saffron Coast<\/td>/);
  assert.match(h, /<span class="chip warn">Ended<\/span> <span class="hint">Quarrel<\/span>/);
  assert.equal(FAA.d.open, 2);
});

test('the Diplomatic relations file: a relationship inspected, a search, and nothing changed from the moderator preview', async () => {
  const { M, FAA, on, calls, flush, press } = faadmin();
  M.load(); await flush();
  await press('faa-open', { id: 'R1' });
  assert.deepEqual(calls.at(-1), { op: 'faAdmin', act: 'inspect', rid: 'R1' });
  const h = M.view();
  assert.match(h, /<section class="adm-card faa-ins" aria-labelledby="faa-ins-h"><h2 class="h3" id="faa-ins-h">Iron Pact &amp; Sea League<\/h2>/);
  assert.match(h, /<summary>The channel \(1\)<\/summary>[\s\S]*Hello there/);
  on.input({ target: { dataset: { faaF: 'q' }, value: 'iron' } });
  on.submit({ target: { id: 'faa-search' }, preventDefault() {} }); await flush();
  assert.deepEqual(calls.at(-1), { op: 'faAdmin', act: 'list', q: 'iron', st: '', ty: '', reg: '' }, 'a search lists what matches');
  const P = faadmin({ preview: true });
  P.M.load(); await P.flush();
  await P.press('faa-cfg');
  assert.equal(P.FAA.act, 'The moderator preview is read-only.');
  assert.equal(P.calls.length, 1, 'only the dashboard was asked for');
  assert.ok(FAA.rid === 'R1');
});
