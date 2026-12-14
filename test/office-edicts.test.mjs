// Office pieces that come with edicts (Dec 2026; game/edictum.html, OFC_ED): twenty-five pieces for Redecorate, each the
// gift of one answer to one edict. The answer gives it with a note from the Office (geoAfter); n.ofu, shared, lists a
// nation's own, and a nation that gave the answer before gets it from its record on load; until then it is locked like
// a set's piece: tried on in the editor, left out on saving, never shown to visitors. Run with: npm run test:fx
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const dir = new URL('../src/office/', import.meta.url);
const J0 = JSON.parse(readFileSync(new URL('decor.json', dir), 'utf8'));
const has = f => existsSync(new URL(f, dir));
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
/* a balanced {…} or function body from i, skipping strings */
function block(i) {
  let d = 0, k = src.indexOf('{', i), q = null;
  for (; k < src.length; k++) {
    const c = src[k];
    if (q) { if (c === '\\') { k++; continue; } if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') { q = c; continue; }
    if (c === '{') d++; else if (c === '}' && !--d) break;
  }
  return src.slice(i, k + 1);
}
const fn = name => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); return block(i); };
const issueSrc = id => { const i = src.indexOf(`{id:'${id}',`); assert.ok(i >= 0, id); return block(i); };
const J = x => JSON.parse(JSON.stringify(x));

const OFC_ED = vm.runInNewContext('(' + block(src.indexOf('const OFC_ED={')).slice('const OFC_ED='.length) + ')');
const KEYS = Object.keys(OFC_ED);

const ctx = vm.createContext({ console });
vm.runInContext(`
  var ISSUE_BY_ID={${KEYS.map(k => `'${OFC_ED[k][0]}':(${issueSrc(OFC_ED[k][0])})`).join(',')}};
  var NORM_HOOKS=[];var geoAfter=function(){return [];};
  var OFC_DIR='/office/',S={nation:null},OFC={t:'day'};
  var esc=s=>String(s),safeColor=(c,f)=>c||f,toast=()=>{},clone=o=>JSON.parse(JSON.stringify(o)),myId=()=>'me';
  ${cut('const OFC_ROOMS={', '\nconst OFC_RANGE=').replace(/^const /gm, 'var ')}
  var ofcGo=r=>OFC_ROOMS[r][1];
  ${cut('const OFC_DV=', "\n/* ── the nation's own pieces").replace(/^const /gm, 'var ')}
  ${cut('const ofcR1=', '\n').replace(/^const /gm, 'var ')}
  ${cut('/* ── the editor: Redecorate', "\n/* ── the editor's page ──").replace(/^const /gm, 'var ')}
  ${['ofcEdT', 'ofeSwatch', 'ofeEarn', 'ofeCap', 'ofeTabBody'].map(fn).join('\n')}
  ${cut('/* ── the pieces that come with edicts (OFC_ED)', '\n/* ── the six offices earned').replace(/^const /gm, 'var ')}
  function normalize(d){const n=JSON.parse(JSON.stringify(d));for(const h of NORM_HOOKS)h(n,d);return n;}
`, ctx);
const K = k => vm.runInContext(k, ctx);
K('OFC_DEC').j = K('ofcDecPrep')(J(J0));
const D = K('OFC_DEC').j;
const nation = (ofu, r = 'oval') => ({ name: 'Selenia', ach: {}, answered: [], ofc: { r, t: 1 }, ...(ofu ? { ofu } : {}) });

test('twenty-five pieces, one for each of twenty-five edicts, every one in the catalogue with its pictures', () => {
  assert.equal(KEYS.length, 25);
  assert.equal(new Set(KEYS.map(k => OFC_ED[k][0])).size, 25, 'one piece per edict');
  const role = { m: ['item', 'plant'], d: ['desk'], s: ['sofa'], l: ['lamp'] };
  for (const k of KEYS) {
    const [id, o, label, say] = OFC_ED[k], c = J0.cat[k];
    assert.ok(c, `${k} is in decor.json`);
    assert.match(k, /^[mdsl]_[a-z0-9_]{1,22}$/, k);
    assert.ok(role[k[0]].includes(c.role), `${k}: ${c.role}`);
    assert.equal(c.label, label, `${k}: the same name in the game and the catalogue`);
    assert.equal(c.set, 'Edicts'); assert.equal(c.lock, undefined, `${k} is not a set's piece`);
    assert.ok(c.w > 0 && c.h > 0 && c.hull.length >= 3, `${k}: drawn, with an outline`);
    assert.ok(has(`p_${k}.webp`) && has(`th_p_${k}.webp`), `${k}: picture and thumbnail`);
    if (c.role === 'desk') assert.deepEqual(c.lead, [0, -72, 0], 'the leader sits at it');
    if (c.role === 'lamp') assert.ok(c.glow && c.glow.length, 'it lights the room at night');
    assert.ok(say.includes('{R}') && /[.!?”]$/.test(say) && !/\s{2}/.test(say), `${k}: the Office’s words`);
    assert.ok(Number.isInteger(o) && o >= 0, k);
  }
  assert.equal(D.cat.m_parrot.ed, 'm_parrot', 'marked when the catalogue is read');
  assert.equal(D.cat.m_globe.ed, undefined);
});

test('each edict reaches every nation, and the answer that gives the piece is a plain one, not a gamble', () => {
  for (const k of KEYS) {
    const [id, o] = OFC_ED[k], is = K('ISSUE_BY_ID')[id];
    assert.ok(is && is.t && !/[{}]/.test(is.t), `${id} has a plain title`);
    assert.equal(is.req, undefined, `${id} reaches every nation`);
    assert.equal(is.pf, undefined, `${id} is an edict, not a minister's proposal`);
    assert.ok(is.o[o], `${id} has answer ${o + 1}`);
    assert.equal(is.o[o].g, undefined, `${id} answer ${o + 1} is no gamble`);
  }
});

test('the answer gives the piece once, with a note from the Office saying where to find it', () => {
  const geo = K('geoAfter'), I = K('ISSUE_BY_ID'), now = Date.now();
  const n = nation();
  const notes = J(geo(n, I['parrot-witness'].o[2], { id: 'parrot-witness' }, now));
  assert.deepEqual(notes, [['The Office', 'New for your office: Admiral, on his perch. Admiral has been given a perch in your office too, for the deterrent effect, and has said “Kevin” twice already. Place it with Redecorate, under More.']]);
  assert.deepEqual(J(n.ofu), ['m_parrot']);
  assert.equal(geo(n, I['parrot-witness'].o[2], { id: 'parrot-witness' }, now).length, 0, 'no second note');
  /* in a throne room, and a desk, which is chosen under Desks */
  const t = nation(['m_parrot'], 'throne');
  const [[who, say]] = geo(t, I['meta-desk'].o[2], { id: 'meta-desk' }, now);
  assert.equal(who, 'The Office');
  assert.equal(say, 'New for your throne room: The desk that never empties. Your private secretary has found your throne room a desk for the questions. It is already full, and there is a plant on it. Place it with Redecorate, under Desks.');
  assert.deepEqual(J(t.ofu), ['m_parrot', 'd_nevers'], 'kept in the catalogue’s order');
  /* the other answers give nothing; a nation with no office yet is told it will wait */
  const o = nation(); I['parrot-witness'].o.forEach((x, k) => { if (k !== 2) geo(o, x, { id: 'parrot-witness' }, now); });
  assert.equal(o.ofu, undefined);
  const early = { name: 'Newland', answered: [] };
  assert.match(geo(early, I['lamplighters'].o[0], { id: 'lamplighters' }, now)[0][1], /^New for your office: Gas lamp, lit by hand\. .* It will be waiting in Redecorate once you have an office\.$/);
  for (const k of KEYS) {
    const m = nation(), [id, i] = OFC_ED[k], [[, s]] = geo(m, I[id].o[i], { id }, now);
    assert.ok(!/[{}]/.test(s) && !/\s{2}/.test(s), `${k}: ${s}`);
  }
  /* a failed gamble's answer (another object than the edict's own) and an NPC get nothing */
  assert.equal(geo(nation(), { ...I['parrot-witness'].o[2] }, { id: 'parrot-witness' }, now).length, 0);
  assert.equal(geo({ ...nation(), npc: true }, I['parrot-witness'].o[2], { id: 'parrot-witness' }, now).length, 0);
});

test('the save keeps n.ofu clean, and a nation that gave the answer before gets the piece from its record', () => {
  const norm = K('normalize');
  assert.deepEqual(J(norm({ ofu: ['m_goose', 'nope', 7, 'm_parrot', 'm_goose'], answered: [] }).ofu), ['m_parrot', 'm_goose']);
  assert.equal(norm({ ofu: 'm_goose', answered: [] }).ofu, undefined);
  const old = norm({ answered: [{ id: 'odd-partisan-goose', o: 1, t: 1 }, { id: 'meta-desk', o: 0, t: 2 }, { id: 'lamplighters', o: 0, t: 3, g: 0 }, { id: 'rob-pets', o: -1, t: 4 }] });
  assert.deepEqual(J(old.ofu), ['m_goose'], 'only the answer that gives one; a failed gamble or a veto gives none');
  assert.deepEqual(J(norm({ ofu: ['m_crown'], answered: [{ id: 'odd-partisan-goose', o: 1, t: 1 }] }).ofu), ['m_goose', 'm_crown']);
  assert.equal(norm({ npc: true, answered: [{ id: 'odd-partisan-goose', o: 1, t: 1 }] }).ofu, undefined);
});

test('locked until held: visitors never see a piece the nation does not hold, and saving leaves it out', () => {
  const lk = K('ofcLk'), view = K('ofcView');
  assert.equal(lk(nation(), D.cat.m_parrot), true);
  assert.equal(lk(nation(['m_parrot']), D.cat.m_parrot), false);
  assert.equal(lk(nation(['m_parrot']), D.cat.m_goose), true);
  assert.equal(lk(nation(), D.cat.m_globe), false, 'the free pieces stay free');
  const d = { r: 'oval', p: [['ov_desk', 640, 222, 0], ['m_parrot', 400, 500, 0], ['m_goose', 800, 500, 0]] };
  assert.deepEqual(J(view(nation(['m_parrot']), D, d).p.map(q => q[0])), ['ov_desk', 'm_parrot']);
  /* the editor: both added, one tried on */
  const n = nation(['m_parrot']); ctx.S.nation = n; const O = K('OFE');
  Object.assign(O, { on: true, d: K('ofeFrom')(K('ofcDefault')(D, 'oval')), sel: -1, hist: [], fut: [] });
  K('ofeAdd')('m_parrot'); K('ofeAdd')('m_goose');
  assert.deepEqual(J(K('ofeTryOn')(n).map(o => o.label)), ['Constance, the opposition goose']);
  const out = K('ofeOut')(n);
  assert.equal(out.dropped, 1);
  assert.ok(out.d.p.some(q => q[0] === 'm_parrot') && !out.d.p.some(q => q[0] === 'm_goose'));
  /* the desk that never empties takes the place of the room's own, and the leader sits at it */
  K('ofeSwap')('desk', 'd_nevers');
  assert.ok(O.d.p.some(q => q.k === 'd_nevers') && !O.d.p.some(q => q.k === 'ov_desk'));
});

test('Redecorate lists them under More, the nation’s own first, each with the edict it comes with', () => {
  const n = nation(['m_crown', 'l_gaslamp']); ctx.S.nation = n; const O = K('OFE');
  Object.assign(O, { on: true, d: K('ofeFrom')(K('ofcDefault')(D, 'oval')), sel: -1, hist: [], fut: [], tab: 'more' });
  const h = K('ofeTabBody')(n), [mine, edAll] = h.split('<h4 class="ofe-h">From edicts '), ed = (edAll || '').split('<h4 class="ofe-h">From the 400-nation gift ')[0];
  assert.ok(ed, 'its own heading');
  /* the catalogue's own pieces and the sets' signature pieces (with the Winter Lodge's fir, test/milestone-500.test.mjs,
     the New Year's Eve Gala's champagne tower, test/new-year-gift.test.mjs, and Willow Street's sack, test/office-willow.test.mjs) */
  assert.equal((mine.match(/data-ofe="add"/g) || []).length, 29, 'the free pieces as before, without the edicts’');
  assert.ok(ed.startsWith('<span class="ofe-edn">2 of 25</span></h4>'));
  const v = [...ed.matchAll(/data-ofe="([a-z-]+)" data-v="([a-z0-9_]+)"/g)].map(m => [m[1], m[2]]);
  assert.deepEqual(v.slice(0, 2), [['add', 'm_crown'], ['pick-lamp', 'l_gaslamp']], 'held first, in order');
  assert.equal(v.length, 25);
  assert.deepEqual(v.filter(x => x[0] !== 'add').map(x => x.join(' ')).sort(), ['pick-desk d_nevers', 'pick-lamp l_gaslamp', 'pick-sofa s_napbench']);
  assert.ok(ed.includes('<span class="ofe-cap">The four-kilo crown</span><span class="ofe-set">From “Four Kilos of Crown”</span>'));
  assert.ok(ed.includes('<span class="ofe-cap">Robot dog</span><span class="ofe-earn">An answer to “Who’s a Good Robot?”</span>'));
  assert.ok(ed.includes('title="Robot dog (try on)"'));
  /* the Desks tab shows the desk too, locked */
  O.tab = 'desk';
  assert.match(K('ofeTabBody')(n), /data-ofe="pick-desk" data-v="d_nevers"[^>]*title="The desk that never empties">.*An answer to “The Desk That Never Empties”/);
});
