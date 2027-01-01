/* GIFs in the chats (7 December 2026): the server's GIPHY search, its cache and its checks (functions/gifs.js), how the
   chats' posts take a GIF (rcPost, alPost), the admin's key (functions/admin.js), and the game's GIF block (the button,
   a line's GIF in its three Settings modes, the wrappers). With the emulators and a stand-in GIPHY:
   test/chat-gifs-e2e.mjs. docs/gifs.md */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gifQ, gifIn, gifTrim, gifKey, gifSeenNext, gifTitle, gifs, gifShown, gifCfgReset, isGifOp, GIF_LIMIT, GIF_PAGES, GIF_HOUR, GIF_SEEN, GIF_KEEP, GIF_TREND } from '../functions/gifs.js';
import { gameSource } from '../game/source.mjs';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const src = gameSource();
const json = v => JSON.parse(JSON.stringify(v));
const KEY = 'goodkey12345';

/* a small stand-in for Firestore: doc(path).get/set, getAll, and a transaction's get */
function fakeDb(init = {}) {
  const data = new Map(Object.entries(init)), writes = [];
  const snap = path => ({ exists: data.has(path), data: () => data.get(path), get: k => (data.get(path) || {})[k] });
  const doc = path => ({ path, get: async () => snap(path), set: async v => { data.set(path, v); writes.push(path); } });
  return { data, writes, doc, getAll: async (...refs) => refs.map(r => snap(r.path)), tx: { get: async r => snap(r.path) } };
}
const who = { uid: 'u1' };
const base = (extra = {}) => ({ 'authConfig/giphy': { key: KEY, rating: 'g', ...extra }, 'nations/u1': { name: 'Gifland' } });
const giphyBody = (n, o = {}) => ({
  data: Array.from({ length: n }, (_, i) => ({ id: 'gifId' + String(i).padStart(4, '0'), rating: o.rating || 'g', title: 'Funny Cat ' + i + ' GIF by Someone', images: { fixed_width: { width: '200', height: String(100 + i) } } })),
  pagination: { total_count: o.total ?? 100, offset: o.offset || 0, count: n },
});
function fakeFetch(answer) {
  const calls = [];
  const f = async (url, opts) => { calls.push(url); const a = typeof answer === 'function' ? answer(url) : answer; if (a instanceof Error) throw a; return { ok: a.status === 200, status: a.status, json: async () => a.body }; };
  f.calls = calls; return f;
}
const refusal = async (p, code) => { await assert.rejects(p, e => (e.details && e.details.code) === code, code); };
const fresh = () => { gifCfgReset(); delete process.env.FUNCTIONS_EMULATOR; };

test('the words searched are tidied the same way for the cache', () => {
  assert.equal(gifQ('  Happy' + String.fromCharCode(0x2028) + '   CATS  '), 'happy cats');
  assert.equal(gifQ('Ｃａｔ'), 'cat', 'full-width letters fold');
  assert.equal(gifQ('x'.repeat(80)).length, 50);
  for (const v of [null, undefined, 42, {}, []]) assert.equal(gifQ(v), '');
});
test('a line takes a GIF only as {id, w, h} with a GIPHY id and a sensible size', () => {
  assert.deepEqual(gifIn({ id: 'abc12XYZ', w: 200, h: 150, evil: '<b>' }), { id: 'abc12XYZ', w: 200, h: 150 });
  assert.deepEqual(gifIn({ id: 'abc12XYZ', w: '200', h: '150' }), { id: 'abc12XYZ', w: 200, h: 150 }, 'numbers as text are read');
  for (const g of [null, 'abc12', [], { id: 'ab', w: 1, h: 1 }, { id: 'abc12XYZ/../x', w: 200, h: 150 }, { id: 'abc 12345', w: 200, h: 150 },
    { id: 'abc12XYZ', w: 0, h: 150 }, { id: 'abc12XYZ', w: 200, h: 1001 }, { id: 'abc12XYZ', w: 200.5, h: 150 }, { id: 'abc12XYZ' }, { id: 'a'.repeat(41), w: 1, h: 1 }])
    assert.throws(() => gifIn(g), e => e.details && e.details.code === 'gif_bad', JSON.stringify(g));
});
test("GIPHY's answer keeps the id, size and title, and nothing rated above the rating asked", () => {
  const body = { data: [
    { id: 'gAAAAA1', rating: 'g', title: 'Happy Dance GIF by Foo', images: { fixed_width: { width: '200', height: '112' } } },
    { id: 'gAAAAA2', rating: 'pg', title: 'Wink GIF', images: { fixed_width: { width: '200', height: '200' } } },
    { id: 'gAAAAA3', rating: 'pg-13', title: 'x', images: { fixed_width: { width: '200', height: '200' } } },
    { id: 'gAAAAA4', rating: 'r', title: 'x', images: { fixed_width: { width: '200', height: '200' } } },
    { id: 'gAAAAA1', rating: 'g', title: 'again', images: { fixed_width: { width: '200', height: '112' } } },
    { id: 'gAAAAA5', rating: 'G', title: '<script>', images: { fixed_width: { width: '200', height: '0' } } },
    { id: 'bad id!', rating: 'g', images: { fixed_width: { width: '200', height: '100' } } },
    { id: 'gAAAAA6', rating: 'G', images: { fixed_width: { width: '199.6', height: '150' } } },
  ], pagination: { total_count: 50, offset: 0, count: 8 } };
  const g = gifTrim(body, 'g');
  assert.deepEqual(g.r, [{ id: 'gAAAAA1', w: 200, h: 112, t: 'Happy Dance' }, { id: 'gAAAAA6', w: 200, h: 150, t: '' }]);
  assert.equal(g.more, true);
  assert.deepEqual(gifTrim(body, 'pg').r.map(x => x.id), ['gAAAAA1', 'gAAAAA2', 'gAAAAA6'], 'PG takes G and PG, never PG-13 or R');
  assert.equal(gifTrim({ data: [], pagination: { total_count: 24, offset: 0, count: 24 } }, 'g').more, false);
  assert.equal(gifTrim({ data: giphyBody(GIF_LIMIT).data }, 'g').more, true, 'a full page without pagination may have more');
  assert.deepEqual(gifTrim(null, 'g'), { r: [], more: false });
  assert.equal(gifTitle('Cat <b>jump</b> GIF by Bold Co'), 'Cat b jump /b');
  assert.equal(gifTitle(7), '');
});
test('the cache keys a search by its rating, words and page; the GIFs shown are remembered, the newest last', () => {
  const ks = new Set([gifKey('g', '', 0), gifKey('pg', '', 0), gifKey('g', 'cat', 0), gifKey('g', 'cat', 1), gifKey('pg', 'cat', 0)]);
  assert.equal(ks.size, 5);
  assert.deepEqual(gifSeenNext(['a', 'b', 'c'], ['b', 'd']), ['a', 'c', 'b', 'd']);
  const many = Array.from({ length: GIF_SEEN }, (_, i) => 's' + i);
  const next = gifSeenNext(many, ['new1', 'new2']);
  assert.equal(next.length, GIF_SEEN); assert.deepEqual(next.slice(-2), ['new1', 'new2']); assert.equal(next[0], 's2');
  assert.equal(isGifOp('gifFind'), true); assert.equal(isGifOp('rcPost'), false);
});

test('without a key, or switched off, the search says GIFs are off and asks GIPHY nothing', async () => {
  for (const cfg of [{}, { 'authConfig/giphy': { key: KEY, off: true } }, { 'authConfig/giphy': { key: 'short' } }, { 'authConfig/giphy': { key: 'has spaces in it' } }]) {
    fresh(); const db = fakeDb({ ...cfg, 'nations/u1': {} }), f = fakeFetch({ status: 200, body: giphyBody(3) });
    assert.deepEqual(await gifs(db, who, { op: 'gifFind' }, f), { ok: true, on: false, r: [], more: false });
    assert.equal(f.calls.length, 0); assert.equal(db.writes.length, 0);
  }
});
test('a player without a nation cannot search', async () => {
  fresh(); const db = fakeDb({ 'authConfig/giphy': { key: KEY } });
  await refusal(gifs(db, who, { op: 'gifFind', q: 'cat' }, fakeFetch({ status: 200, body: giphyBody(3) })), 'gif_nation');
});
test('a search asks GIPHY once with the key, rating and words, keeps the answer and what the player was shown', async () => {
  fresh(); const db = fakeDb(base()), f = fakeFetch({ status: 200, body: giphyBody(5) }), t0 = Date.now();
  const r = await gifs(db, who, { op: 'gifFind', q: ' Funny  CATS ', page: 1 }, f);
  assert.equal(f.calls.length, 1);
  const u = new URL(f.calls[0]);
  assert.equal(u.origin + u.pathname, 'https://api.giphy.com/v1/gifs/search');
  assert.deepEqual(Object.fromEntries(u.searchParams), { api_key: KEY, limit: String(GIF_LIMIT), offset: String(GIF_LIMIT), rating: 'g', bundle: 'messaging_non_clips', q: 'funny cats', lang: 'en' });
  assert.equal(r.on, true); assert.equal(r.from, 'giphy'); assert.equal(r.r.length, 5); assert.equal(r.more, true);
  assert.deepEqual(r.r[0], { id: 'gifId0000', w: 200, h: 100, t: 'Funny Cat 0' });
  const cache = [...db.data.keys()].find(k => k.startsWith('gifs/cache/chat/'));
  assert.match(cache, /^gifs\/cache\/chat\/[0-9a-f]{40}$/, 'under a chat collection, so the chats\' time-to-live deletes it');
  const c = db.data.get(cache);
  assert.equal(c.k, gifKey('g', 'funny cats', 1)); assert.equal(c.r.length, 5); assert.ok(!('a' in c), 'no author field: the account clean-ups never see it');
  assert.ok(c.exp.toMillis() >= t0 + GIF_KEEP - 1000 && c.exp.toMillis() <= Date.now() + GIF_KEEP + 1000);
  const pace = db.data.get('gifPace/u1');
  assert.equal(pace.p.length, 1); assert.deepEqual(pace.s, r.r.map(x => x.id));
  /* the same words again, by anyone, within a day: no GIPHY */
  const r2 = await gifs(db, { uid: 'u2' }, { op: 'gifFind', q: 'funny cats', page: 1 }, f).catch(e => e);
  assert.equal(r2.details && r2.details.code, 'gif_nation', 'u2 has no nation');
  db.data.set('nations/u2', {});
  const r3 = await gifs(db, { uid: 'u2' }, { op: 'gifFind', q: 'FUNNY cats', page: 1 }, f);
  assert.equal(f.calls.length, 1); assert.equal(r3.from, 'cache'); assert.deepEqual(r3.r, r.r);
  assert.deepEqual(db.data.get('gifPace/u2').s, r.r.map(x => x.id), 'what the cache showed counts as shown');
});
test('trending is kept for an hour, a search for a day', async () => {
  fresh(); const db = fakeDb(base()), f = fakeFetch({ status: 200, body: giphyBody(2) });
  await gifs(db, who, { op: 'gifFind' }, f); await gifs(db, who, { op: 'gifFind', q: 'dog' }, f);
  assert.equal(f.calls.length, 2); assert.match(f.calls[0], /\/v1\/gifs\/trending\?/); assert.doesNotMatch(f.calls[0], /[?&]q=/);
  for (const [k, v] of db.data) if (k.startsWith('gifs/cache/chat/')) db.data.set(k, { ...v, t: Date.now() - GIF_TREND - 60000 });
  await gifs(db, who, { op: 'gifFind', q: 'dog' }, f);
  assert.equal(f.calls.length, 2, 'a two-hour-old search is still fresh');
  await gifs(db, who, { op: 'gifFind' }, f);
  assert.equal(f.calls.length, 3, 'two-hour-old trending is asked again');
});
test('when GIPHY refuses, an older copy of the same search is used; without one the player is asked to wait', async () => {
  fresh(); const db = fakeDb(base()), ok = fakeFetch({ status: 200, body: giphyBody(3) });
  await gifs(db, who, { op: 'gifFind', q: 'owl' }, ok);
  for (const [k, v] of db.data) if (k.startsWith('gifs/cache/chat/')) db.data.set(k, { ...v, t: Date.now() - GIF_KEEP - 60000 });
  const busy = fakeFetch({ status: 429, body: {} });
  const r = await gifs(db, who, { op: 'gifFind', q: 'owl' }, busy);
  assert.equal(busy.calls.length, 1); assert.equal(r.from, 'stale'); assert.equal(r.r.length, 3);
  await refusal(gifs(db, who, { op: 'gifFind', q: 'never searched' }, busy), 'gif_busy');
  await refusal(gifs(db, who, { op: 'gifFind', q: 'down' }, fakeFetch(new Error('timeout'))), 'gif_busy');
});
test('a player may search sixty times an hour; older searches do not count', async () => {
  fresh(); const now = Date.now();
  const db = fakeDb({ ...base(), 'gifPace/u1': { p: [...Array.from({ length: GIF_HOUR }, (_, i) => now - 50 * 60000 + i * 1000), now - 2 * 3600000], s: [] } });
  await assert.rejects(gifs(db, who, { op: 'gifFind', q: 'x1' }, fakeFetch({ status: 200, body: giphyBody(1) })), e => e.details.code === 'gif_paced' && /Search again in 10 minutes/.test(e.message));
  db.data.set('gifPace/u1', { p: Array.from({ length: GIF_HOUR - 1 }, (_, i) => now - 50 * 60000 + i * 1000).concat(now - 2 * 3600000), s: [] });
  await gifs(db, who, { op: 'gifFind', q: 'x2' }, fakeFetch({ status: 200, body: giphyBody(1) }));
  assert.equal(db.data.get('gifPace/u1').p.length, GIF_HOUR, 'the two-hour-old search was dropped');
});
test('there are three pages at most; a page out of range is the first', async () => {
  fresh(); const db = fakeDb(base()), f = fakeFetch(u => ({ status: 200, body: giphyBody(GIF_LIMIT, { offset: Number(new URL(u).searchParams.get('offset')) }) }));
  const last = await gifs(db, who, { op: 'gifFind', q: 'p', page: GIF_PAGES - 1 }, f);
  assert.equal(last.more, false);
  await gifs(db, who, { op: 'gifFind', q: 'p', page: GIF_PAGES }, f);
  assert.equal(new URL(f.calls[1]).searchParams.get('offset'), '0');
  await gifs(db, who, { op: 'gifFind', q: 'p', page: '1' }, f);
  assert.equal(f.calls.length, 2, 'page "1" is no number: the first page, from the cache');
});
test('another address for GIPHY is taken only in the emulators, and only on this machine', async () => {
  for (const [emu, b, want] of [[false, 'http://127.0.0.1:9123', 'https://api.giphy.com'], [true, 'http://127.0.0.1:9123', 'http://127.0.0.1:9123'], [true, 'http://evil.example:80', 'https://api.giphy.com'], [true, 'https://127.0.0.1:9123', 'https://api.giphy.com']]) {
    fresh(); if (emu) process.env.FUNCTIONS_EMULATOR = 'true';
    const db = fakeDb(base({ base: b })), f = fakeFetch({ status: 200, body: giphyBody(1) });
    await gifs(db, who, { op: 'gifFind', q: 'z' }, f);
    assert.equal(new URL(f.calls[0]).origin, want, `${emu} ${b}`);
  }
  fresh();
});
test('the settings are read once a minute, and read again after an admin saves', async () => {
  fresh(); const db = fakeDb(base()), f = fakeFetch({ status: 200, body: giphyBody(1) });
  await gifs(db, who, { op: 'gifFind', q: 'm1' }, f);
  db.data.set('authConfig/giphy', { key: KEY, off: true });
  assert.equal((await gifs(db, who, { op: 'gifFind', q: 'm2' }, f)).on, true, 'within the minute: the copy');
  gifCfgReset();
  assert.equal((await gifs(db, who, { op: 'gifFind', q: 'm3' }, f)).on, false);
});
test('a post may carry only a GIF the server showed its writer', async () => {
  const db = fakeDb({ 'gifPace/u1': { p: [], s: ['shownGif1', 'shownGif2'] } });
  await gifShown(db.tx, db, 'u1', { id: 'shownGif2', w: 1, h: 1 });
  await refusal(gifShown(db.tx, db, 'u1', { id: 'neverShown', w: 1, h: 1 }), 'gif_unknown');
  await refusal(gifShown(db.tx, db, 'u9', { id: 'shownGif1', w: 1, h: 1 }), 'gif_unknown');
  await assert.rejects(gifs(db, who, { op: 'gifNope' }), /Unknown GIF request/);
});

/* ── the wiring ── */
test('the civic call runs the GIF search, paced', () => {
  const c = read('../functions/civic.js');
  assert.match(c, /import \{ gifs, isGifOp \} from '\.\/gifs\.js';/);
  assert.match(c, /isGifOp\(op\) \? \[\['gf:' \+ uid, 8, 1 \/ 2\]\]/);
  assert.match(c, /if \(isGifOp\(d\.op\)\) return gifs\(db, who, d\);/);
});
test('a chat line and an alliance message take a GIF the server showed, and keep it', () => {
  const rc = read('../functions/regionchat.js'), al = read('../functions/alliances.js');
  assert.match(rc, /const gf = d\.gf != null \? gifIn\(d\.gf\) : null;/);
  assert.match(rc, /if \(gf && \(pic \|\| cd\)\) throw/);
  assert.match(rc, /if \(!x && !pic && !gf && !du\) throw/, 'a duel (test/chat-duel-pin.test.mjs) may stand alone too');
  assert.match(rc, /if \(isQ && \(team \|\| world \|\| pic \|\| cd \|\| gf \|\| d\.re\)\)/, 'a newcomer\'s question is words alone');
  assert.match(rc, /if \(gf\) await gifShown\(tx, db, who\.uid, gf\);/);
  assert.match(rc, /\.\.\.\(gf \? \{ gf \} : \{\}\)/);
  assert.match(rc, /'#gif:' \+ gf\.id/, 'the same GIF twice in a row is a repeat');
  assert.match(al, /const x = body\(d\.x, AL_POST\), gf = d\.gf != null \? gifIn\(d\.gf\) : null, cd = [^\n]+\n[^\n]+\n  if \(!x && !gf && !cd\)/);
  assert.match(al, /need\(A, who\.uid, 'm'\);\n    channel = aid;\n    if \(gf\) await gifShown\(tx, db, who\.uid, gf\);/);
  assert.match(al, /\.\.\.\(gf \? \{ gf \} : \{\}\)(, \.\.\.\(cd \? \{ cd \} : \{\}\))? \}\);/);
});
test("the key is an admin's, kept on the server, and goes with nobody's account; the cache and pacing are the server's", () => {
  const a = read('../functions/admin.js'), acc = read('../functions/accounts.js'), rules = read('../firestore.rules');
  const gate = a.indexOf("if (req.auth.token.admin !== true) {"), at = a.indexOf("if (d.op === 'gifKey') return gifKeySet(db, actor, d);"), prev = a.indexOf('if (d.previewRole) {');
  assert.ok(gate > 0 && prev > 0 && at > gate && at > prev, 'after the admin gate and the role previews');
  assert.match(a, /tail: key \? key\.slice\(-4\) : ''/);
  const ret = a.slice(a.indexOf('async function gifCfgRead'), a.indexOf('async function gifKeySet')).match(/return \{.*\};/)[0];
  assert.doesNotMatch(ret, /[{,]\s*key\s*[,}:]/, 'the key itself is never returned');
  assert.match(a, /action, target: 'giphy', reason: off \?/);
  assert.match(acc, /'rcPace\/', 'gifPace\/'/);
  assert.match(rules, /match \/gifs\/\{doc=\*\*\} \{ allow read, write: if false; \}/);
  assert.match(rules, /match \/gifPace\/\{uid\} \{ allow read, write: if false; \}/);
  assert.match(rules, /match \/authConfig\//);
});
test('both privacy notices say where GIFs come from and what GIPHY sees', () => {
  const en = read('../src/privacy.html'), es = read('../src/privacidad.html');
  assert.match(en, /<li id="gifs"><strong>GIFs in the chats\.<\/strong>/); assert.match(en, /GIPHY sees|see your IP address/); assert.match(en, /href="#gifs"/);
  assert.match(es, /<li id="gifs"><strong>GIF en los chats\.<\/strong>/); assert.match(es, /dirección IP/); assert.match(es, /href="#gifs"/);
  /* updated on or after 7 December 2026, when GIFs came in (later changes move the date on) */
  assert.match(en, /Last updated (?:(?:[7-9]|[123]\d) December 2026|\d+ \w+ 20(?:2[7-9]|[3-9]\d))/); assert.match(es, /(?:(?:[7-9]|[123]\d) de diciembre de 2026|\d+ de \w+ de 20(?:2[7-9]|[3-9]\d))/);
});
test('the game sends a chosen GIF with the words in the box, and draws one wherever lines are drawn', () => {
  assert.match(src, /<\/textarea>\$\{rgcAddHTML\('rgc',pk\)\}<button class="btn" type="submit" id="rgc-send">/, "the region's writing box: one + menu beside Send");
  assert.match(src, /<\/textarea>\$\{rgcAddHTML\('ally',false\)\}<button class="btn" type="submit" id="rgc-asend">/, "and the alliance's");
  assert.match(src, /async function rgcSend\(\)\{\n  \/\*[^\n]*\*\/\n  const G=RGC\.gfOut\|\|null;RGC\.gfOut=null;/);
  assert.match(src, /if\(!x&&!P&&!G&&!D\)return;/);
  assert.match(src, /\.\.\.\(P\?\{pic:rgcPicOut\(P\)\}:\{\}\),\.\.\.\(G\?\{gf:G\}:\{\}\)/);
  assert.match(src, /async function rgcAllySend\(\)\{\n  const G=RGC\.gfOut\|\|null;RGC\.gfOut=null;/);
  assert.match(src, /\{op:'alPost',aid:A\.id,x,mn,\.\.\.\(G\?\{gf:G\}:\{\}\)\}/);
  assert.match(src, /const C=AL\.chat,mn=rgcMnIds\(x,A\),p=rgcPendAdd\(C,x,G\);/, 'and the line shows it on its way');
  assert.match(src, /gf:gifOf\(v\.gf\),(cd:[^,]+,)?t:Number\(v\.t\)\|\|0\};\};/, 'the alliance channel keeps a line\'s GIF');
  assert.match(src, /p\.gf\?`<div class="rgc-xc">/, 'a GIF on its way');
  assert.match(src, /r\.gf\?`<span class="gif-qm">GIF<\/span>/, 'the quote of an answer');
  assert.match(src, /\$\{m\.gf\?gifHTML\(m\.gf,\{small:true,nm:m\.nm\}\):''\}<\/span><span class="acx-b">/, 'the admin portal\'s chat log');
  assert.match(src, /acxCastHTML\(\)\+gifAdminHTML\(\)/);
  assert.match(src, /<span class="gif-by">Powered by GIPHY<\/span>/, "GIPHY's attribution in the search");
  assert.doesNotMatch(src, /api\.giphy\.com/, 'the page never asks GIPHY\'s API itself');
});

/* ── the game's GIF block, run on its own ── */
function gifBlock(over = {}) {
  const a = src.indexOf('/* GIFs in the chats (7 December 2026'), b = src.indexOf("if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.GIF");
  assert.ok(a > 0 && b > a);
  const ls = new Map(Object.entries(over.ls || {})), listeners = {};
  const ctx = {
    window: { matchMedia: q => ({ matches: !!over.reduced && /reduce/.test(q) }) }, document: { addEventListener: (k, f) => { (listeners[k] = listeners[k] || []).push(f); } },
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    rgcLS: (k, v) => v === undefined ? (ls.has(k) ? ls.get(k) : null) : ls.set(k, String(v)),
    rgcPicFit: (w, h, W, H) => { const s = Math.min(1, W / w, H / h); return [Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s))]; },
    OBS: !!over.obs, S: { db: null }, RGC: { open: false }, RGC_X_SVG: '<svg></svg>', SG_SCOPE: {}, SG_WORDS: {}, UX_SETTINGS: [],
    rgcFoot() {}, rgcOpen() {}, rgcLineOf: (d, w) => ({ id: d.id, x: String(d.data().x || ''), r: d.data().r ? { id: d.data().r.id } : null }),
    rgcBody: m => `<p class="rgc-x">${m.x}</p>`, acxLine: d => ({ id: d.id }), rgcSetPane: () => '<section>chat</section>',
    fmtDate: t => 'D' + t, toast() {}, alErrText: e => e.message, CSS: { escape: s => s },
  };
  vm.createContext(ctx);
  return { ...vm.runInContext(src.slice(a, b) + '\n;({GIF,gifOf,gifHTML,gifShowMode,gifBtnHTML,gifSetHTML,gifAdminHTML,rgcLineOf,rgcBody,acxLine,rgcSetPane,SG_SCOPE,UX_SETTINGS})', ctx), listeners, ls };
}
const doc = (id, v) => ({ id, data: () => v });
test('the game reads a GIF only with a GIPHY id and a sensible size', () => {
  const B = gifBlock();
  assert.deepEqual(json(B.gifOf({ id: 'abcDEF123', w: 200, h: '150', x: 1 })), { id: 'abcDEF123', w: 200, h: 150 });
  for (const g of [null, [], { id: 'x"y<z', w: 1, h: 1 }, { id: 'abcDEF123', w: 0, h: 1 }, { id: 'abcDEF123', w: 2000, h: 1 }]) assert.equal(B.gifOf(g), null);
});
test('a line plays its GIF, or shows a still or an empty frame that plays when tapped (Settings, this device)', () => {
  const g = { id: 'abcDEF123', w: 480, h: 270 };
  const play = gifBlock().gifHTML(g, { nm: 'Gifland' });
  assert.match(play, /<img class="gif-img" src="https:\/\/media\.giphy\.com\/media\/abcDEF123\/200w\.webp" width="240" height="135" alt="A GIF from Gifland" loading="lazy" decoding="async" referrerpolicy="no-referrer">/);
  assert.doesNotMatch(play, /<button/);
  const still = gifBlock({ ls: { 'edictum.gif.show': 'still' } }).gifHTML(g, { small: true });
  assert.match(still, /<button type="button" class="rgc-pic gif-l gif-tap" data-gif="play" data-id="abcDEF123" data-w="180" data-h="101" aria-pressed="false" aria-label="Play the GIF"/);
  assert.match(still, /200w_s\.gif/); assert.doesNotMatch(still, /200w\.webp/);
  const tap = gifBlock({ ls: { 'edictum.gif.show': 'tap' } }).gifHTML(g);
  assert.match(tap, /<svg class="gif-ph" width="240" height="135"/); assert.doesNotMatch(tap, /giphy\.com/, 'nothing is asked of GIPHY until the tap');
  assert.equal(gifBlock({ reduced: true }).gifShowMode(), 'still', 'reduced motion starts still');
  assert.equal(gifBlock({ reduced: true, ls: { 'edictum.gif.show': 'play' } }).gifShowMode(), 'play', 'unless the player chose otherwise');
  assert.equal(gifBlock({ ls: { 'edictum.gif.show': 'wobble' } }).gifShowMode(), 'play');
  const B = gifBlock({ ls: { 'edictum.gif.show': 'still' } }); B.GIF.play.add('abcDEF123');
  assert.match(B.gifHTML(g), /aria-pressed="true"[^>]*title="Stop the GIF"><img class="gif-img" src="https:\/\/media\.giphy\.com\/media\/abcDEF123\/200w\.webp"/, 'a tapped GIF stays playing when the chat is drawn again');
});
test('the GIF button shows only when GIFs are on and the reader may write', () => {
  const B = gifBlock();
  assert.equal(B.gifBtnHTML('rgc'), '');
  B.GIF.on = true;
  assert.match(B.gifBtnHTML('rgc'), /^<button type="button" class="rgc-hb gif-b" data-gif="open" data-for="rgc" aria-label="Add a GIF"[^>]*aria-expanded="false">/);
  B.GIF.pk = { to: 'ally' };
  assert.match(B.gifBtnHTML('ally'), /aria-expanded="true"/);
  const O = gifBlock({ obs: true }); O.GIF.on = true;
  assert.equal(O.gifBtnHTML('rgc'), '', 'an observer writes nothing');
});
test('a line keeps its GIF, with its words or without; an answer to one says so', () => {
  const B = gifBlock();
  const m = B.rgcLineOf(doc('l1', { x: 'look', gf: { id: 'abcDEF123', w: 200, h: 100 }, r: { id: 'l0', gf: true } }));
  assert.deepEqual(json(m.gf), { id: 'abcDEF123', w: 200, h: 100 }); assert.equal(m.r.gf, true);
  assert.equal(B.rgcLineOf(doc('l2', { x: 'x', gf: { id: '../evil', w: 1, h: 1 } })).gf, undefined);
  assert.match(B.rgcBody(m, 'Gifland'), /^<div class="rgc-xc"><p class="rgc-x">look<\/p><span class="rgc-pic gif-l"><img[^>]*alt="A GIF from Gifland"/);
  assert.match(B.rgcBody({ ...m, x: '' }, ''), /^<div class="rgc-xc"><span class="rgc-pic gif-l">/, 'no empty words');
  assert.equal(B.rgcBody({ x: 'plain' }), '<p class="rgc-x">plain</p>');
  assert.equal(B.rgcBody({ x: 'pic', gf: m.gf, im: { s: 'x' } }), '<p class="rgc-x">pic</p>', 'a picture line stays a picture line');
  assert.deepEqual(json(B.acxLine(doc('a1', { gf: { id: 'abcDEF123', w: 9, h: 9 } }))), { id: 'a1', gf: { id: 'abcDEF123', w: 9, h: 9 } });
});
test('Settings › Chat has a GIFs card; the admin portal has the key card', () => {
  const B = gifBlock({ ls: { 'edictum.gif.show': 'tap' } });
  const h = B.rgcSetPane({});
  assert.match(h, /^<section>chat<\/section><section class="sg-card" id="set-chat-gif">/);
  assert.match(h, /<input type="radio" name="gif-show" value="tap" checked>/);
  assert.equal(B.SG_SCOPE['set-chat-gif'], 'dev'); assert.equal(B.UX_SETTINGS[0].target, '#set-chat-gif');
  B.GIF.adm.asked = true;
  assert.match(B.gifAdminHTML(), /Fetching the GIF settings/);
  B.GIF.adm.cfg = { on: true, has: true, tail: '2345', rating: 'g', at: 5 };
  const on = B.gifAdminHTML();
  assert.match(on, /GIFs are on[^<]*…2345, rating G, set D5\./); assert.match(on, /data-gifadm="off"/); assert.match(on, /value="g" checked/);
  assert.doesNotMatch(on, /goodkey/);
  assert.match(on, /^<section class="acx-gif" id="acx-gif"/, 'a class of its own: .acx-cast is the To every region card');
  B.GIF.adm.cfg = { on: false, has: true, tail: '2345', rating: 'pg', at: 5 };
  const off = B.gifAdminHTML();
  assert.match(off, /GIFs are switched off\. The key ending in …2345 is kept/); assert.match(off, />Save and switch GIFs on</); assert.doesNotMatch(off, /data-gifadm="off"/);
});

/* ── the writing box's + menu (script, GIF, picture), run on its own ── */
function addBlock({ gif = false, add = '' } = {}) {
  const a = src.indexOf("/* the writing box's + menu (7 December 2026"), b = src.indexOf("if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ADD");
  assert.ok(a > 0 && b > a, 'the + menu block');
  const listeners = {};
  const ctx = {
    window: { addEventListener() {} }, document: { addEventListener: (k, f, c) => { (listeners[k] = listeners[k] || []).push({ f, c: !!c }); }, querySelectorAll: () => [], getElementById: () => null },
    RGC: { add, open: true }, RGC_PIC_ACCEPT: 'image/png', RGC_SCR_SVG: '<svg>s</svg>', RGC_PIC_SVG: '<svg>p</svg>',
    rgcScrBtn: to => `<button data-rgc="scr" data-for="${to}">`, gifBtnHTML: to => gif ? `<button data-gif="open" data-for="${to}">` : '', rgcFoot() {},
  };
  vm.createContext(ctx);
  return { ...vm.runInContext(src.slice(a, b) + '\n;({rgcAddHTML,rgcAddSet,rgcAddPlace})', ctx), listeners };
}
test('the writing box has one + menu for the script marks, a GIF and (admins) a picture', () => {
  assert.equal(addBlock().rgcAddHTML('rgc', false), '<button data-rgc="scr" data-for="rgc-x">', 'with the script marks alone, they stay one button');
  assert.equal(addBlock().rgcAddHTML('ally', false), '<button data-rgc="scr" data-for="rgc-ax">');
  const g = addBlock({ gif: true }).rgcAddHTML('rgc', false);
  assert.match(g, /^<span class="rgc-addw"><button type="button" class="rgc-hb rgc-addb" id="rgc-addb-rgc" data-rgc="add" data-for="rgc" aria-haspopup="menu" aria-expanded="false" aria-controls="rgc-addm-rgc" aria-label="Add script or a GIF"/);
  assert.match(g, /<div class="rgc-addm" id="rgc-addm-rgc" role="menu" aria-label="Add to your line" hidden>/);
  assert.match(g, /role="menuitem" class="rgc-ci rgc-addi" data-rgc="scr" data-for="rgc-x" tabindex="-1">[\s\S]*<b>In your script<\/b>/, 'the script item keeps the old button\'s action');
  assert.match(g, /role="menuitem" class="rgc-ci rgc-addi" data-gif="open" data-for="rgc" tabindex="-1">[\s\S]*<b>GIF<\/b><span class="hint">Search GIPHY and send one/);
  assert.doesNotMatch(g, /data-pic|rgc-file/, 'no picture for a player');
  const p = addBlock({ gif: true }).rgcAddHTML('rgc', true);
  assert.match(p, /aria-label="Add script, a GIF or a picture"/);
  assert.match(p, /data-pic="pick" data-box="rgc" tabindex="-1">[\s\S]*<b>Picture<\/b>/);
  assert.match(p, /<\/div><\/span><input type="file" class="rgc-file" id="rgc-file" data-box="rgc" accept="image\/png" tabindex="-1" aria-hidden="true" hidden>$/, 'the file input stays outside the menu');
  assert.match(addBlock().rgcAddHTML('rgc', true), /aria-label="Add script or a picture"/, 'an admin with GIFs off still gets the menu');
  const al = addBlock({ gif: true }).rgcAddHTML('ally', false);
  assert.match(al, /id="rgc-addb-ally" data-rgc="add" data-for="ally"/); assert.match(al, /data-rgc="scr" data-for="rgc-ax"/); assert.match(al, /data-gif="open" data-for="ally"/);
  const open = addBlock({ gif: true, add: 'rgc' }).rgcAddHTML('rgc', false);
  assert.match(open, /aria-expanded="true"/); assert.doesNotMatch(open, /role="menu" aria-label="Add to your line" hidden/, 'drawn again while open, it stays open');
  const B = addBlock({ gif: true });
  assert.equal(B.listeners.keydown.length, 1); assert.equal(B.listeners.keydown[0].c, true, 'its keys come before the drawer\'s Escape');
  assert.match(src, /e\.key==='Escape'\)\{e\.preventDefault\(\);e\.stopPropagation\(\);rgcAddSet\('',false\);const x=document\.getElementById\('rgc-addb-'\+to\)/, 'Escape closes the menu, not the drawer, and goes back to the +');
  assert.match(src, /w=b&&b\.closest\('\.rgc-addw'\),f=w\?w\.querySelector\('\[data-rgc="add"\]'\):b/, 'closing the GIF search goes back to the + when the GIF item is in the menu');
  assert.match(src, /\.rgc-addm\{position:fixed;/, 'fixed, so the phone\'s scrolling foot does not clip it');
});
