// Recorded anthems (7 Dec 2026): an admin's own song as their nation's anthem, which every player can play. The server's
// rule (functions/anthem-rules.js, anRecSettle), the game's (game/edictum.html, "recorded anthems") and the build's.
// Run with: npm run test:fx
import { readFileSync, existsSync, statSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AN, anRecSettle } from '../functions/anthem-rules.js';

const src = readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const build = readFileSync(new URL('../build.py', import.meta.url), 'utf8');
const civic = readFileSync(new URL('../functions/civic.js', import.meta.url), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const block = cut('/* ── recorded anthems (7 December 2026)', '/* ── the edict: The Sound of a Nation');
const T0 = Date.UTC(2026, 11, 7, 18), T1 = T0 + 3600e3;

test('only an admin adopts a recording; anyone may take theirs off', () => {
  /* an admin adopts: stamped with the server's clock, whatever the page sent */
  let n = { anthR: { id: 'boomboom', at: 5 } };
  assert.equal(anRecSettle(n, {}, T0, true), 'stamped');
  assert.deepEqual(n.anthR, { id: 'boomboom', at: T0 });
  /* saved again: the time of adoption stays */
  n = { anthR: { id: 'boomboom', at: 99 } };
  assert.equal(anRecSettle(n, { anthR: { id: 'boomboom', at: T0 } }, T1, true), 'kept');
  assert.deepEqual(n.anthR, { id: 'boomboom', at: T0 });
  /* a player who is not an admin cannot adopt one */
  n = { anthR: { id: 'boomboom', at: T0 } };
  assert.equal(anRecSettle(n, {}, T1, false), 'refused');
  assert.ok(!('anthR' in n));
  /* nor can anyone adopt a recording the game does not have, or something that is not one */
  for (const bad of [{ id: 'nope' }, 'boomboom', ['boomboom'], { id: 7 }, { id: '__proto__' }]) {
    n = { anthR: bad };
    assert.equal(anRecSettle(n, {}, T1, true), 'refused', JSON.stringify(bad));
    assert.ok(!('anthR' in n));
    n = { anthR: bad };
    assert.equal(anRecSettle(n, { anthR: { id: 'boomboom', at: T0 } }, T1, true), 'refused');
    assert.deepEqual(n.anthR, { id: 'boomboom', at: T0 }, 'what was saved before stays');
  }
  /* a nation that has one (an admin who is one no longer) keeps it, and may take it off */
  n = { anthR: { id: 'boomboom', at: T1 } };
  assert.equal(anRecSettle(n, { anthR: { id: 'boomboom', at: T0 } }, T1, false), 'kept');
  assert.deepEqual(n.anthR, { id: 'boomboom', at: T0 });
  n = {};
  assert.equal(anRecSettle(n, { anthR: { id: 'boomboom', at: T0 } }, T1, false), 'off');
  assert.ok(!('anthR' in n));
  n = { anthR: null };
  assert.equal(anRecSettle(n, { anthR: { id: 'boomboom', at: T0 } }, T1, false), 'off');
  assert.ok(!('anthR' in n));
  /* an ordinary save of a nation without one */
  n = { name: 'X' };
  assert.equal(anRecSettle(n, { name: 'X' }, T1, false), '');
  assert.deepEqual(n, { name: 'X' });
});

test('every save settles the recording with the admin claim, and puts it back if the rules fail', () => {
  assert.match(civic, /anRecSettle\(n, before, now, who\.admin === true\)/);
  assert.match(civic, /if \(before && before\.anthR\) n\.anthR = before\.anthR; else delete n\.anthR;/);
});

test('the game, the server and the build know the same recordings, and each file is there', () => {
  const ctx = vm.createContext({ NORM_HOOKS: [], S: {}, PV: null, OBS: null });
  vm.runInContext(cut('const AN_REC={', '\nconst AN_REC_URL=').replace(/^const /gm, 'var '), ctx);
  assert.deepEqual(Object.keys(ctx.AN_REC).sort(), [...AN.REC].sort());
  for (const [id, r] of Object.entries(ctx.AN_REC)) {
    assert.match(id, /^\w{1,40}$/);
    const f = new URL('../src/anthems/' + r.f, import.meta.url);
    assert.ok(existsSync(f), `src/anthems/${r.f}`);
    const b = readFileSync(f);
    assert.ok(b.subarray(0, 3).toString('latin1') === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0), `${r.f} is an MP3`);
    assert.ok(statSync(f).size < 12e6, `${r.f} stays under 12 MB`);
    assert.ok(r.nm && r.by && r.sec > 0 && r.sec < 600);
  }
  assert.equal(src.split('/*AN_REC_URLS*/{}').length, 2, 'the build fills the addresses in once');
  assert.match(build, /hashed\(out, 'anthems\/' \+ f\[:-4\], 'mp3'/);
  assert.match(build, /script\.replace\('\/\*AN_REC_URLS\*\/\{\}'/);
});

/* the page's block, over stubs of what it wraps */
function page({ admin = false, me = null, others = {} } = {}) {
  const calls = [];
  const ctx = vm.createContext({
    console, window: {}, NORM_HOOKS: [], PV: null, OBS: null, SND: { v: 80 }, ANP: { id: '', busy: '', sess: null, paused: null, arr: null, bar: -1, snd: '' },
    S: { isOwner: admin, nation: me, view: 'nation' }, AN_I: { play: '▶', pause: '❚❚', note: '♪' },
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    anClock: s => { s = Math.max(0, Math.round(+s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); },
    fmtDate: t => new Date(t).toISOString().slice(0, 10), flagSVG: () => '<svg></svg>', clone: o => JSON.parse(JSON.stringify(o)),
    myId: () => 'me1', findNation: id => others[id] ? { id, n: others[id] } : null,
    anOf: n => n && n.anth || null, anOpen: n => !!(n && n.anthU),
    commit: m => { calls.push('commit'); ctx.S.nation = m; }, saveSoon: () => calls.push('save'), toast: t => calls.push('toast:' + t),
    sfx: () => {}, render: () => calls.push('render'), anPaint: () => {},
    document: { addEventListener: () => {}, querySelectorAll: () => [] },
    anHalt: () => calls.push('halt'), anStop: () => calls.push('stop'), anPause: () => {}, anLoop: () => {},
    anPlay: id => calls.push('composed:' + id), anSeek: () => {}, anMark: () => {},
    anCard: x => x && x.n && x.n.anth ? '<div class="an-card-n" id="an-card"><h3>composed</h3></div>' : '',
    anHero: () => '<p>composed hero</p>', anGoldBtn: () => '<button>composed gold</button>', anOffH: () => '<section>studio</section>',
    anAdopt: () => { const m = JSON.parse(JSON.stringify(ctx.S.nation)); m.anth = { nm: 'Studio Hymn' }; ctx.S.nation = m; calls.push('adopted'); },
  });
  vm.runInContext(block.replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), ctx);
  return { ctx, calls, norm: d => { const n = {}; for (const h of ctx.NORM_HOOKS) h(n, d); return JSON.parse(JSON.stringify(n)); } };
}

test('the page reads only a recording it has', () => {
  const { norm } = page();
  assert.deepEqual(norm({ anthR: { id: 'boomboom', at: T0 } }).anthR, { id: 'boomboom', at: T0 });
  assert.deepEqual(norm({ anthR: { id: 'boomboom', at: 'x' } }).anthR, { id: 'boomboom', at: 0 });
  for (const bad of [{ id: 'nope' }, { id: 'toString' }, { id: '__proto__' }, 'boomboom', null, [1]]) assert.ok(!('anthR' in norm({ anthR: bad })), JSON.stringify(bad));
});

test('every player sees and plays the recording on the nation page; the composed anthem plays where there is none', () => {
  const pascal = { name: 'Edictum Prime', anth: { nm: 'Old Hymn', at: T0 }, anthR: { id: 'boomboom', at: T0 } };
  const plain = { name: 'Plainland', anth: { nm: 'Plain Song', at: T0 } };
  const { ctx, calls } = page({ me: { name: 'Visitor' }, others: { p1: pascal, p2: plain } });
  const card = ctx.anCard({ id: 'p1', n: pascal, me: false });
  assert.match(card, /The anthem of Edictum Prime/);
  assert.match(card, /Diplomatic Boom Boom/);
  assert.match(card, /Recording · funksymphonies133 · 4:30/);
  assert.match(card, /data-anp="n:p1"/);
  assert.match(card, /<summary>Lyrics<\/summary>/);
  assert.match(card, /Edi-edi-edi-dum!/);
  assert.doesNotMatch(card, /data-an-rec/, 'a visitor gets no button to change it');
  assert.match(card, /data-an="hall"/, 'the Hall of Anthems, as on every anthem card');
  assert.equal(ctx.anCard({ id: 'p2', n: plain, me: false }), '<div class="an-card-n" id="an-card"><h3>composed</h3></div>');
  assert.equal(ctx.anRecFor('n:p1'), ctx.AN_REC.boomboom);
  assert.equal(ctx.anRecFor('g:p1'), ctx.AN_REC.boomboom);
  assert.equal(ctx.anRecFor('n:p2'), null);
  assert.equal(ctx.anRecFor('r:boomboom'), ctx.AN_REC.boomboom);
  assert.equal(ctx.anRecFor('r:toString'), null);
  assert.equal(ctx.anRecFor('of'), null, 'the Studio plays the composed anthem');
  ctx.anPlay('n:p2');
  assert.deepEqual(calls, ['composed:n:p2']);
  assert.match(ctx.anGoldBtn({ id: 'p1' }), /data-anp="g:p1"[^>]*Diplomatic Boom Boom, the anthem of Edictum Prime/);
  assert.equal(ctx.anGoldBtn({ id: 'p2' }), '<button>composed gold</button>');
});

test('an admin adopts the recording on their own card, and goes back to the composed anthem', () => {
  const me = { name: 'Edictum Prime', anth: { nm: 'Old Hymn', at: T0 }, anthU: T0, anthem: 'Old Hymn' };
  const { ctx, calls } = page({ admin: true, me });
  let card = ctx.anCard({ id: 'me1', n: me, me: true });
  assert.match(card, /<h3>composed<\/h3><div class="an-rec-adm">/, 'the recordings come inside the composed card');
  assert.match(card, /data-anp="r:boomboom"/);
  assert.match(card, /data-an-rec="boomboom"[^>]*>Make it our anthem/);
  assert.equal(ctx.anCard({ id: 'me1', n: me, me: true, prev: true }), '<div class="an-card-n" id="an-card"><h3>composed</h3></div>', 'not in "As others see it"');
  ctx.anRecSet('boomboom');
  assert.deepEqual(ctx.S.nation.anthR.id, 'boomboom');
  assert.equal(ctx.S.nation.anthem, 'Diplomatic Boom Boom');
  assert.ok(calls.includes('commit') && calls.includes('save'));
  const n = ctx.S.nation;
  card = ctx.anCard({ id: 'me1', n, me: true });
  assert.match(card, /Our anthem/);
  assert.match(card, /data-an-rec="off"[^>]*>Back to our composed anthem/);
  assert.match(card, /data-an="open"/);
  assert.match(ctx.anHero(n), /“Diplomatic Boom Boom”[\s\S]*data-anp="n:me1"/);
  assert.match(ctx.anOffH(n), /anthem is the recording “Diplomatic Boom Boom”/);
  ctx.anRecSet('');
  assert.ok(!('anthR' in ctx.S.nation));
  assert.equal(ctx.S.nation.anthem, 'Old Hymn');
});

test('adopting in the Studio takes the recording off', () => {
  const me = { name: 'Edictum Prime', anthR: { id: 'boomboom', at: T0 }, anthU: T0 };
  const { ctx, calls } = page({ admin: true, me });
  ctx.anAdopt();
  assert.ok(calls.includes('adopted'));
  assert.equal(ctx.S.nation.anth.nm, 'Studio Hymn');
  assert.ok(!('anthR' in ctx.S.nation));
});

test('a player who is not an admin cannot adopt one, and is not offered it', () => {
  const me = { name: 'Plainland', anth: { nm: 'Plain Song', at: T0 } };
  const { ctx, calls } = page({ admin: false, me });
  assert.doesNotMatch(ctx.anCard({ id: 'me1', n: me, me: true }), /an-rec-adm|data-an-rec/);
  ctx.anRecSet('boomboom');
  assert.ok(!('anthR' in ctx.S.nation));
  assert.ok(calls.some(c => c.startsWith('toast:Only an admin')));
  assert.ok(!calls.includes('commit'));
});
