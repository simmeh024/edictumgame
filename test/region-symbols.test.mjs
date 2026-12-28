// Regional symbols (functions/region-symbols-core.js, game/lazy/regsym.js, docs/region-symbols.md): what may go together, the
// count with its ties, that the page and the server hold the same things, colours and rules, and that every drawing draws.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SYM, SYM_COLS, SYM_READ, SYM_SHOW, SYM_THINGS, symColWords, symCount, symSetWhy, symTakenBy, symThe } from '../functions/region-symbols-core.js';
import { gameSource } from '../game/source.mjs';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/* the page's file, with a stand-in for what the game lends it; what it asks of the server lands in sent */
function page(over = {}) {
  const sent = [], later = [], on = {}, window = {};
  const S = { nation: { name: 'Verasca' }, view: 'assembly', mode: 'world' }, RGC = { open: false, reg: 'mistral' }, I = { v: {} };
  const G = { S, esc, fmtDate: t => new Date(t).toISOString().slice(0, 10), fmtTime: t => new Date(t).toISOString().slice(11, 16), fmtWait: ms => ms >= 864e5 ? Math.floor(ms / 864e5) + ' days' : Math.floor(ms / 36e5) + ' hours',
    flagSVG: () => '<svg class="flag"></svg>', asmFlag: () => '<span class="mflag"></span>', findNation: id => ({ id, n: { name: id, flag: {} } }), regName: id => id === 'mistral' ? 'Mistral Sea' : 'Calvora',
    rgcRxs: () => '', rgcAsk: () => '', RGC, ASMX: { tab: 'vote' }, go: v => { S.view = v; }, call: d => { sent.push(d); return new Promise(() => {}); }, toast: () => {}, me: () => 'me', reg: () => ({ id: 'mistral', name: 'Mistral Sea' }),
    region: id => id === 'calvora' ? 'Calvora' : 'the Mistral Sea', ident: () => I.v, raw: () => I.v, identLoad: () => {}, redraw: () => {}, paint: () => {}, away: () => false, obs: () => false, tab: () => 'region', closeChat: () => {}, busyText: e => e.message, ...over };
  const document = { addEventListener: (t, f) => { on[t] = f; }, querySelector: () => null, hidden: false }, store = {};
  const localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
  new Function('window', 'document', 'localStorage', 'setInterval', 'setTimeout', readFileSync(new URL('../game/lazy/regsym.js', import.meta.url), 'utf8'))(window, document, localStorage, () => 0, f => { later.push(f); return 0; });
  const m = window.EdictumLazy.regsym(G);
  return { m, S, RGC, I, sent, later, on, _: m._ };
}
const P = page(), H = 3600e3, DAY = 864e5;

test('the page and the server hold the same things, colours and rules', () => {
  assert.deepEqual(Object.fromEntries(Object.entries(P._.THINGS).map(([k, v]) => [k, v[0]])), SYM_THINGS); assert.deepEqual(Object.keys(P._.THINGS), Object.keys(SYM_THINGS), 'in the same order');
  assert.deepEqual(P._.COLS, SYM_COLS); assert.equal(P._.READ, SYM_READ); assert.equal(P._.SHOW, SYM_SHOW);
  for (const [k, v] of Object.entries(P._.RULE)) assert.equal(v, SYM[k], k);
  const ks = Object.keys(SYM_COLS); let n = 0, fine = 0;
  for (const a of ks) for (const b of ks) for (const c of [undefined, ...ks]) { const co = c ? [a, b, c] : [a, b], w = symSetWhy('owl', co); n++; if (!w) fine++; if (P._.why('owl', co) !== w) assert.fail(co.join(' ')); }
  assert.equal(n, 24 * 24 * 25); assert.ok(fine > 2500, 'plenty to choose from: ' + fine);
  for (const k of ks) assert.ok(ks.some(j => !symSetWhy('owl', [k, j])), k + ' can be a field'), assert.ok(ks.some(j => !symSetWhy('owl', [j, k])), k + ' can be a thing');
});

test('64 things, each drawn in the colours of its set and in nothing else', () => {
  assert.equal(Object.keys(SYM_THINGS).length, 64); assert.equal(new Set(Object.values(SYM_THINGS)).size, 64);
  for (const th of Object.keys(SYM_THINGS)) {
    const s = { th, co: ['blue', 'gold', 'white'] };
    for (const h of [P._.seal(s, 100, 't', 'x'), P._.flag(s, 90, 'x'), P._.disc(s, 60, 'x')]) {
      assert.doesNotMatch(h, /undefined|NaN|null/, th);
      const used = new Set([...h.matchAll(/(?:fill|stroke)="(#[0-9A-F]{6})"/gi)].map(m => m[1])); for (const c of used) assert.ok(['#1C4D9E', '#F2C230', '#FFFFFF'].includes(c), th + ' ' + c);
      assert.ok(used.has('#F2C230'), th + ' is there'); assert.equal((h.match(/<g/g) || []).length, (h.match(/<\/g>/g) || []).length, th);
    }
  }
  assert.match(P._.seal({ th: 'owl', co: ['navy', 'white'] }, 100, 'z', ''), /MISTRAL SEA[\s\S]*REGIONAL ASSEMBLY/);
});

test('a set: colours that show on each other, and none twice', () => {
  assert.equal(symSetWhy('lemon', ['blue', 'gold', 'white']), ''); assert.equal(symSetWhy('lemon', ['blue', 'gold']), '');
  assert.equal(symSetWhy('constructor', ['blue', 'gold']), 'th'); assert.equal(symSetWhy('lemon', ['blue', 'toString']), 'co'); assert.equal(symSetWhy('lemon', ['blue']), 'co'); assert.equal(symSetWhy('lemon', 'blue'), 'co');
  assert.equal(symSetWhy('lemon', ['blue', 'gold', 'gold']), 'same'); assert.equal(symSetWhy('lemon', ['gold', 'white']), 'read'); assert.equal(symSetWhy('lemon', ['white', 'navy', 'ice']), ''); assert.equal(symSetWhy('lemon', ['white', 'navy', 'primrose']), '');
  assert.deepEqual(symTakenBy({ a: { th: 'lemon', co: ['blue', 'gold', 'white'] }, b: { th: 'owl', co: ['navy', 'white'] } }, 'c', 'lemon', ['white', 'navy']), { th: 'a', co: 'b' });
  assert.deepEqual(symTakenBy({ a: { th: 'lemon', co: ['blue', 'gold', 'white'] } }, 'a', 'lemon', ['blue', 'gold', 'white']), {}, 'its own is not taken');
  assert.equal(symThe('ship'), 'the sailing ship'); assert.equal(symColWords(['sky', 'navy', 'white']), 'Sky blue, navy and white'); assert.equal(symColWords(['sky', 'navy']), 'Sky blue and navy');
});

test('the count: most votes, ties to the Delegate, only members with a seat, and none of these', () => {
  const o = [{ th: 'lemon' }, { th: 'owl' }, { th: 'fox' }], C = (votes, seats, D, gone) => symCount({ o, vo: Object.fromEntries(Object.entries(votes).map(([u, v]) => [u, { v }])) }, new Set(seats || Object.keys(votes)), D, gone);
  assert.deepEqual(C({ a: 1, b: 1, c: 0 }), { w: 1, n: [1, 2, 0], nn: 0, k: 3 });
  assert.equal(C({ a: 1, b: 0 }, null, 'a').w, 1, 'on a tie the one the Delegate voted for'); assert.equal(C({ a: 1, b: 0 }, null, 'a').tie, 1);
  assert.equal(C({ a: 1, b: 0 }).w, 0, 'else the higher on the ballot'); assert.equal(C({ a: 1, b: 0, d: 2 }, null, 'd').w, 2);
  assert.equal(C({ a: -1, b: 0 }).w, 0, 'none of these comes last'); assert.equal(C({ a: -1, b: 0 }, null, 'a').w, -1, 'unless the Delegate voted for that'); assert.equal(C({ a: -1, b: -1, c: 0 }).w, -1);
  assert.deepEqual(C({}), { w: -1, n: [0, 0, 0], nn: 0, k: 0 });
  assert.deepEqual(C({ a: 1, gone: 1, x: 0 }, ['a', 'x']).n, [1, 1, 0], 'one who left does not count');
  assert.equal(C({ a: 1, b: 1, c: 0 }, null, '', new Set([1])).w, 0, 'taken by another region meanwhile: the next'); assert.equal(C({ a: 1 }, null, '', new Set([1])).w, -1, 'nobody voted for the others');
  assert.equal(C({ a: 7, b: 'x', c: null }).k, 0);
});

/* a region's state as the server tells it */
const O = [{ th: 'lemon', co: ['blue', 'gold', 'white'], u: 'van', nm: 'Vantessa' }, { th: 'swordfish', co: ['sky', 'navy', 'white'], u: 'zef', nm: 'Zefarine' }, { th: 'olive', co: ['white', 'pine', 'sage'], u: '', nm: '' }];
const state = over => ({ reg: 'mistral', now: Date.now(), seat: true, run: false, D: { id: 'tor', nm: 'Torrevela' }, m: 17, sy: null, ag: 0, rd: null, last: null, sg: [], v: null, tk: {}, ...over });
const vote = over => ({ id: 'v1', t0: Date.now() - DAY, t1: Date.now() + 2 * DAY, u: 'tor', nm: 'Torrevela', q: 'One <flag>', o: O, n: [4, 4, 2], nn: 0, k: 10, mine: null, ...over });
const set = (p, st) => { Object.assign(p._.Y, { reg: 'mistral', at: Date.now(), st, pick: null, form: null, pk: null }); };

test('the ballot: a choice of three and none of them, the votes so far, and what the button does', () => {
  const p = page(); set(p, state({ v: vote() })); let h = p.m.ballot();
  assert.match(h, /Which symbol shall stand for the Mistral Sea\?/); assert.equal((h.match(/data-sym="pick"/g) || []).length, 4); assert.match(h, /Choose one first/); assert.match(h, /10 of 17 have voted\. Your vote is not in yet\./);
  assert.match(h, /“One &lt;flag&gt;”/, 'the Delegate’s sentence is text'); assert.match(h, /Suggested by a former member/); assert.match(h, /None of these[\s\S]*Go on without a seal and a flag/);
  p._.Y.pick = 1; h = p.m.ballot(); assert.match(h, /data-sym="vote">Vote for the swordfish</);
  set(p, state({ v: vote({ mine: 0 }) })); h = p.m.ballot(); assert.match(h, /Your vote is in/); assert.match(h, /You voted for the lemon\. You can change it until the vote closes\./);
  p._.Y.pick = -1; assert.match(p.m.ballot(), />Change to none of these</);
  set(p, state({ v: vote(), sy: { th: 'crab', co: ['teal', 'white', 'coral'], t: 1, un: 2 } })); assert.match(p.m.ballot(), /Keep the crab/);
  set(p, state({ v: vote(), seat: false })); h = p.m.ballot(); assert.match(h, /Only members with a seat in the Assembly vote\./); assert.doesNotMatch(h, /data-sym="vote"/);
  set(p, state()); assert.equal(p.m.ballot(), '');
});

test('a press sends the choice on the ballot it was made on', () => {
  const p = page(); set(p, state({ v: vote() }));
  const press = d => p.on.click({ target: { closest: () => ({ tagName: 'BUTTON', dataset: d }) } });
  press({ sym: 'pick', i: '2' }); assert.equal(p._.Y.pick, 2); press({ sym: 'vote' }); assert.deepEqual(p.sent, [{ op: 'symVote', id: 'v1', v: 2 }]);
  press({ sym: 'vote' }); assert.equal(p.sent.length, 1, 'once');
});

test('the suggestions: the maker offers what may be sent in, the Delegate two to four for the ballot', () => {
  const p = page(); set(p, state({ tk: { calvora: { th: 'owl', co: ['navy', 'white'] } } }));
  const press = d => p.on.click({ target: { closest: () => ({ tagName: 'BUTTON', dataset: d }) } });
  let h = p.m.round(); assert.match(h, /No suggestions yet/); assert.match(h, /Suggest a symbol/); assert.doesNotMatch(h, /For the Delegate/);
  press({ sym: 'make' }); h = p.m.round(); assert.equal((h.match(/data-sym="th"/g) || []).length, 64); assert.match(h, /aria-label="Owl, taken by Calvora"[^>]*disabled/); assert.equal(p._.Y.form.th, 'turtle', 'the first that is free');
  press({ sym: 'co', i: '0', k: 'white' }); assert.equal(symSetWhy('turtle', p._.Y.form.co), '', 'a new field takes the colours that show on it');
  for (const k of Object.keys(SYM_COLS)) { press({ sym: 'co', i: '0', k }); assert.equal(symSetWhy('turtle', p._.Y.form.co), '', k); }
  press({ sym: 'co', i: '0', k: 'navy' }); press({ sym: 'co', i: '1', k: 'white' }); press({ sym: 'co', i: '2', k: '' }); h = p.m.round(); assert.match(h, /Calvora already has these colours/); assert.match(h, /data-sym="send" disabled/);
  press({ sym: 'co', i: '1', k: 'gold' }); press({ sym: 'send' }); assert.deepEqual(p.sent, [{ op: 'symSuggest', th: 'turtle', co: ['navy', 'gold'] }]);

  const q = page(), t = Date.now(); set(q, state({ run: true, sg: O.slice(0, 2).map(x => ({ ...x, t })) }));
  const push = d => q.on.click({ target: { closest: () => ({ tagName: 'BUTTON', dataset: d }) } });
  h = q.m.round(); assert.match(h, /For the Delegate/); assert.match(h, /Put 2 to 4 suggestions on the ballot first\. On it now: 0\./); assert.match(h, /Ask the region for suggestions/);
  push({ sym: 'list', k: 'zef:swordfish' }); push({ sym: 'list', k: 'van:lemon' }); h = q.m.round(); assert.match(h, /data-sym="ask">Open the vote/); push({ sym: 'ask' }); assert.match(q.m.round(), /It cannot be called back/);
  q.on.input({ target: { dataset: { sym: 'q' }, value: 'Choose well.' } }); push({ sym: 'open' });
  assert.deepEqual(q.sent, [{ op: 'symOpen', pk: [{ u: 'zef', th: 'swordfish' }, { u: 'van', th: 'lemon' }], q: 'Choose well.' }], 'in the order the Delegate put them');
  set(q, state({ sy: { th: 'crab', co: ['teal', 'white', 'coral'], t: 1, un: t + 9 * DAY }, ag: t + 9 * DAY })); assert.match(q.m.round(), /The crab stands for the Mistral Sea until at least/);
});

test('the chat’s cards, and the last call only for who has not voted, in the last twelve hours', () => {
  const t = Date.now(), line = (sy, over) => ({ id: 'sym-v1-o', a: 'assembly', x: 'plain', t, sys: 'sym', sy, ...over }), o = O.map(({ th, co }) => ({ th, co }));
  const p = page(); set(p, state({ v: vote() })); p.I.v = { sv: { id: 'v1', t1: t + 2 * DAY } };
  let h = p.m.chat(line({ kd: 'open', id: 'v1', t1: t + 2 * DAY, u: 'tor', nm: 'Torrevela', q: 'One <flag>', o }), 'plain', false);
  assert.match(h, /Your region votes/); assert.match(h, /Go and vote/); assert.match(h, /10 of 17 have voted/); assert.match(h, /One &lt;flag&gt;/); assert.doesNotMatch(h, /data-sym="hush"/);
  assert.match(p.m.chat(line({ kd: 'open', id: 'v0', t1: t - 1, u: 'tor', nm: 'T', q: '', o }), 'plain', false), /This vote has closed/);
  assert.equal(p.m.chat(line({ kd: 'open', id: 'v1', t1: t, o: [{ th: 'dragon', co: ['blue', 'gold'] }] }), 'plain', false), 'plain', 'a thing this page does not know yet: the words');
  h = p.m.chat(line({ kd: 'res', id: 'v1', o, w: 0, n: [7, 5, 2], nn: 0, k: 14, m: 17 }), 'plain', false); assert.match(h, /The lemon wins/); assert.match(h, /Blue, gold and white fly over the Mistral Sea from today, with the lemon in the middle\./); assert.match(h, /14 of 17 voted\. Nobody chose “None of these”\./);
  assert.match(p.m.chat(line({ kd: 'res', id: 'v1', o, w: -1, n: [1, 0, 0], nn: 4, k: 5, m: 9 }), 'plain', false), /None of these won/);
  assert.match(p.m.chat(line({ kd: 'res', id: 'v1', o, w: -1, n: [1, 0, 0], nn: 1, k: 2, m: 9, tie: 1, had: { th: 'crab', co: ['teal', 'white', 'coral'] } }), 'plain', false), /The crab stays[\s\S]*It was a tie, and the Delegate decided/);
  assert.match(p.m.chat(line({ kd: 'res', id: 'v1', o, w: -1, n: [0, 0, 0], nn: 0, k: 0, m: 9 }), 'plain', false), /Nobody voted/);
  assert.match(p.m.chat(line({ kd: 'call', id: 'c1', u: 'tor', nm: 'Torrevela' }), 'plain', false), /Torrevela<\/b> asks for symbols for the Mistral Sea/);

  const list = [{ id: 'a', t: t - DAY }, { id: 'b', t: t + 1 }];
  assert.equal(p.m.mix(list), list, 'two days to go: no last call');
  p.I.v = { sv: { id: 'v1', t1: t + 9 * H } }; set(p, state({ v: vote({ t1: t + 9 * H }) })); const L = p.m.mix(list); assert.deepEqual(L.map(m => m.id), ['a', 'b', 'sym-last-v1'], 'under everything said since'); assert.ok(L[2].t >= L[1].t); assert.equal(list.length, 2);
  h = p.m.chat(L[2], '', false); assert.match(h, /The lemon and the swordfish are level\./); assert.match(h, /Only you see this line/); assert.match(h, /data-sym="hide"/);
  set(p, state({ v: vote({ t1: t + 9 * H, mine: 1 }) })); assert.equal(p.m.mix(list), list, 'who has voted sees none');
  set(p, state({ v: vote({ t1: t + 9 * H }), seat: false })); assert.equal(p.m.mix(list), list);
  set(p, state({ v: vote({ t1: t + 9 * H }) })); p.on.click({ target: { closest: () => ({ tagName: 'BUTTON', dataset: { sym: 'hide', id: 'v1' } }) } }); assert.equal(p.m.mix(list), list, 'hidden stays hidden');
});

test('the region’s flag flies where its banner hung, until a banner is voted after it', () => {
  const p = page(), sy = { th: 'lemon', co: ['blue', 'gold', 'white'], u: 'van', nm: 'Vantessa', t: 1000, un: 2000 }, was = '<div class="asm-id"><div class="asm-id-fl"><span>old</span></div><div class="asm-id-t">motto</div></div>';
  const head = '<figcaption class="asm-ch-h"><span class="asm-ch-bn">old</span><span class="asm-ch-ht">x</span></figcaption>';
  p.I.v = { sy, fl: { flag: {}, nm: 'Calvessa', t: 500 } };
  let h = p.m.card(false, was); assert.match(h, /sym-seal/); assert.match(h, /sym-flag/); assert.doesNotMatch(h, />old</); assert.match(h, /motto/);
  assert.match(p.m.head(head), /<span class="asm-ch-bn"><svg class="sym-flag"/); assert.match(p.m.chatId({ k: 'x', fl: 'old', mo: 'm' }).fl, /sym-flag/); assert.equal(p.m.chatId({ k: 'x', fl: 'old', mo: 'm' }).mo, 'm');
  p.I.v = { sy, fl: { flag: {}, nm: 'Calvessa', t: 1500 } };
  h = p.m.card(false, was); assert.match(h, /sym-seal/, 'the seal stays'); assert.doesNotMatch(h, /sym-flag/); assert.match(h, />old</); assert.equal(p.m.head(head), head); assert.equal(p.m.chatId({ fl: 'old' }).fl, 'old');
  p.I.v = { sv: { id: 'v1', t1: Date.now() + DAY } }; assert.match(p.m.card(false, was), /The region is choosing its symbols[\s\S]*Go and vote/);
});

test('the game asks for the page’s file only where it is needed, and reads the server’s lines as it wrote them', () => {
  const src = gameSource(), part = readFileSync(new URL('../game/parts/js/2026-12-24-region-symbols.js', import.meta.url), 'utf8');
  assert.ok(src.includes('LZ_API.regsym='));
  const wrap = new Function('rgcLineOf', part.match(/^rgcLineOf=.*$/m)[0] + 'return rgcLineOf;')((d, w) => ({ sys: '', w }));
  const d = v => ({ data: () => v }), sy = { kd: 'open' };
  assert.deepEqual(wrap(d({ sys: 'sym', tm: true, sy }), false), { sys: 'sym', w: false, sy }); assert.equal(wrap(d({ sys: 'sym', sy }), false).sys, '', 'only a line the server signed'); assert.equal(wrap(d({ sys: 'sym', tm: true, sy }), 'world').sys, '');
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'); assert.match(rules, /match \/regionSymbols\/\{reg\} \{ allow read, write: if false; \}/);
  const shim = readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8'); assert.equal((shim.match(/op === 'symState'\) && data\.obs/g) || []).length, 2, 'read along while observing, nothing more');
});

test('the flag shows as soon as the region’s identity has it, however long that takes', async () => {
  const st = { reg: 'mistral', now: Date.now(), seat: true, run: false, D: null, m: 5, sy: { th: 'lemon', co: ['blue', 'gold', 'white'], u: 'a', nm: 'Torrevela', t: 1000, un: Date.now() + 60 * DAY }, ag: Date.now() + 60 * DAY, rd: null, last: null, sg: [], v: null, tk: {} };
  let asked = 0, drawn = 0;
  const p = page({ call: async () => st, identLoad: now => { if (now) asked++; }, redraw: () => { drawn++; } }), tick = () => p.later.splice(0).forEach(f => f());
  p.later.length = 0; p.m.round(); await new Promise(r => setImmediate(r));
  const before = drawn; for (let i = 0; i < 12; i++) tick();
  assert.equal(drawn, before, 'nothing to draw yet'); assert.equal(asked, 2, 'asked again after five seconds');
  p.I.v = { sy: st.sy }; tick(); assert.equal(drawn, before + 1); tick(); assert.equal(p.later.length, 0, 'and it stops');
  /* it never comes: twenty seconds, and no more */
  p.I.v = {}; p._.Y.at = 0; p.m.round(); await new Promise(r => setImmediate(r)); let n = 0; while (p.later.length && n < 200) { tick(); n++; }
  assert.ok(n < 60, n + ' steps');
});

/* CI, 25 Dec 2026: a page loaded a moment before the close read the region's identity from after it, with the ballot from
   before it, and the flag stayed away from the chat's head for twenty seconds */
test('a result reaches the page whichever of the identity and the ballot is behind', async () => {
  const t = Date.now(), o = O.map(({ th, co }) => ({ th, co })), sy = { th: 'lemon', co: ['blue', 'gold', 'white'], u: 'van', nm: 'Vantessa', t, un: t + 60 * DAY };
  const res = { id: 'sym-v1-r', a: 'assembly', x: 'plain', t, sys: 'sym', sy: { kd: 'res', id: 'v1', o, w: 0, n: [7, 5, 2], nn: 0, k: 14, m: 17 } }, open = state({ v: vote() }), shut = state({ sy });
  const make = () => { const c = { asked: 0, painted: 0 }, p = page({ call: async d => { p.sent.push(d); return shut; }, identLoad: now => { if (now) c.asked++; }, paint: () => { c.painted++; } }); set(p, open); p.RGC.open = true; p.later.length = 0; return { p, c, tick: () => p.later.splice(0).forEach(f => f()), rest: () => new Promise(r => setImmediate(r)) }; };
  for (const [what, iv] of [['the identity not read yet', {}], ['the identity already past the close', { sy }], ['both from before the close', { sv: { id: 'v1', t1: t } }]]) {
    const { p, c, tick, rest } = make(); p.I.v = iv; p.m.chat(res, 'plain', false); p.m.chat(res, 'plain', false); tick(); await rest();
    assert.deepEqual(p.sent, [{ op: 'symState' }], what + ': the ballot is asked for, once'); assert.equal(c.asked, 1, what); assert.ok(c.painted >= 1, what + ': and the chat is drawn'); assert.equal(p._.Y.st.v, null, what);
  }
  /* nothing to ask where the page knows the result already */
  { const { p, c, tick } = make(); set(p, shut); p.I.v = { sy }; p.m.chat(res, 'plain', false); tick(); assert.equal(p.sent.length + c.asked, 0); }
  /* and without the chat's line, on the Assembly page: two seconds of difference, and the ballot is read again */
  { const { rest } = make(), answers = [open, shut], q = page({ call: async d => { q.sent.push(d); return answers.shift() || shut; }, identLoad: () => {} }); q.I.v = { sy }; q.later.length = 0; q.m.round(); await rest(); assert.equal(q._.Y.st.v.id, 'v1');
    let n = 0; while (q.later.length && n < 30) { q.later.splice(0).forEach(f => f()); await rest(); n++; } assert.equal(q._.Y.st.v, null); assert.equal(q.sent.length, 2, 'once'); assert.ok(n < 10, n + ' steps'); }
});

test('the region’s identity draws the open chat as well, whose head shows the flag, the banner and the motto', async () => {
  const src = gameSource(), a = src.indexOf('const ASM_IDENT='), b = src.indexOf('/* the identity now: the stored one', a); assert.ok(a > 0 && b > a);
  let doc = { sy: { th: 'lemon' } }; const n = { page: 0, chat: 0 }, S = { mode: 'world', view: 'nation', db: { doc: () => ({ get: async () => ({ exists: true, data: () => doc }) }) } }, RGC = { open: true };
  const load = new Function('S', 'REG', 'RGC', 'quietRender', 'rgcTab', 'rgcPaintFor', src.slice(a, b) + 'return asmIdentLoad;')(S, { id: 'mistral' }, RGC, () => { n.page++; }, () => 'region', () => { n.chat++; }), rest = () => new Promise(r => setImmediate(r));
  load(true); await rest(); assert.deepEqual(n, { page: 0, chat: 1 });
  load(true); await rest(); assert.deepEqual(n, { page: 0, chat: 1 }, 'the same again draws nothing');
  doc = { mo: { x: 'Onward' } }; S.view = 'region'; load(true); await rest(); assert.deepEqual(n, { page: 1, chat: 2 });
  doc = {}; RGC.open = false; load(true); await rest(); assert.deepEqual(n, { page: 2, chat: 2 }, 'a closed chat is drawn when it opens');
});
