/* Flag Studio uploads (6 December 2026): the server's rules for an uploaded picture (functions/flagup-rules.js), the
   picture layer of a flag (game/edictum.html, fglNorm and fglArt), and how a flag with a picture becomes an image
   (fuIn, fuReady). The ops themselves, with the emulators: test/flag-upload-ops.test.mjs. docs/flag-uploads.md */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FU_MAX, FU_SIDE, FU_GAP, FU_DAY, FU_GUEST_DAY, fuId, fuPath, fuData, fuPicIn, fuWait, fuHeaders, fuRow, FU_MISS, FU_STALE } from '../functions/flagup-rules.js';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const json = v => JSON.parse(JSON.stringify(v));
/* a real 1×1 PNG, and the first bytes of a JPEG and a WebP */
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(40, 7)]);
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.from([40, 0, 0, 0]), Buffer.from('WEBPVP8L'), Buffer.alloc(30, 1)]);
const url = (kind, buf) => `data:image/${kind};base64,${buf.toString('base64')}`;
const ID = 'AbCdEfGhIjKlMnOpQrSt', ID2 = 'ZyXwVuTsRqPoNmLkJiHg';

test('a PNG, JPEG or WebP data URL is taken when its bytes are what it says', () => {
  assert.equal(fuData(url('png', PNG)).kind, 'png');
  assert.equal(fuData(url('jpeg', JPEG)).kind, 'jpeg');
  assert.equal(fuData(url('webp', WEBP)).kind, 'webp');
  assert.deepEqual(fuData(url('png', PNG)).buf, PNG);
});
test('SVG, GIF, a wrong label, broken base64 and anything too big are refused', () => {
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  assert.equal(fuData(url('svg+xml', svg)), null);
  assert.equal(fuData(`data:image/png;base64,${svg.toString('base64')}`), null, 'an SVG labelled PNG');
  assert.equal(fuData(url('png', JPEG)), null, 'a JPEG labelled PNG');
  assert.equal(fuData(url('gif', Buffer.from('GIF89a......'))), null);
  assert.equal(fuData('data:image/png;base64,iVBOR!!w0KGgo='), null);
  assert.equal(fuData('data:image/png;base64,iVBORw0KGgo'), null, 'not a multiple of four');
  assert.equal(fuData(url('png', Buffer.concat([PNG, Buffer.alloc(FU_MAX)]))), null, 'over FU_MAX');
  assert.equal(fuData(' ' + url('png', PNG)), null);
  for (const v of [null, undefined, 42, {}, [], '']) assert.equal(fuData(v), null);
});
test('an upload needs its size in whole pixels, and its hash names its bytes', () => {
  const p = fuPicIn({ d: url('png', PNG), w: 1, h: 1 });
  assert.equal(p.kind, 'png'); assert.equal(p.w, 1); assert.match(p.hs, /^[0-9a-f]{40}$/);
  assert.equal(fuPicIn({ d: url('png', PNG), w: 9, h: 9 }).hs, p.hs, 'the same bytes, the same hash');
  assert.notEqual(fuPicIn({ d: url('jpeg', JPEG), w: 1, h: 1 }).hs, p.hs);
  for (const [w, h] of [[0, 1], [1, 0], [1.5, 1], [FU_SIDE + 1, 1], ['1', 1], [-1, 1], [NaN, 1]]) assert.equal(fuPicIn({ d: url('png', PNG), w, h }), null, `${w} × ${h}`);
  for (const v of [null, [], 'x', { w: 1, h: 1 }]) assert.equal(fuPicIn(v), null);
});
test('uploads are paced: a gap between two, and a cap a day that is smaller for guests', () => {
  const now = 1e12;
  assert.deepEqual(fuWait([], now), { wait: 0, recent: [], day: FU_DAY, full: false });
  assert.equal(fuWait([now - 1000], now).wait, FU_GAP - 1000);
  assert.equal(fuWait([now - FU_GAP], now).wait, 0);
  const day = Array.from({ length: FU_DAY }, (_, i) => now - 3600e3 * (20 - i));
  const w = fuWait(day, now);
  assert.equal(w.full, true); assert.equal(w.wait, day[0] + 86400e3 - now);
  assert.equal(fuWait(day.slice(1), now).full, false);
  assert.equal(fuWait(day.slice(0, FU_GUEST_DAY), now, true).full, true, 'a guest has fewer');
  assert.equal(fuWait([now - 86400e3 - 1, now + 5000, 'x', null], now).recent.length, 0, 'old, future and odd times do not count');
});
test('a served picture can run nothing, is taken as its type, and is cached an hour at most', () => {
  const h = fuHeaders('webp', 1234, ID);
  assert.equal(h['Content-Type'], 'image/webp'); assert.equal(h['Content-Length'], '1234');
  assert.equal(h['X-Content-Type-Options'], 'nosniff');
  assert.match(h['Content-Security-Policy'], /default-src 'none'/); assert.match(h['Content-Security-Policy'], /sandbox/);
  assert.equal(h.ETag, `"${ID}"`);
  const age = Math.max(...[...h['Cache-Control'].matchAll(/max-age=(\d+)/g)].map(m => +m[1]));
  assert(age > 0 && age <= 3600, h['Cache-Control']);
  assert.equal(fuHeaders('svg', 1, ID)['Content-Type'], 'application/octet-stream');
  assert.match(FU_MISS['Cache-Control'], /max-age=300/);
});
test('after its hour a picture shows at once and is asked for again behind it; a removed one gets no such grace', () => {
  const c = fuHeaders('png', 1, ID)['Cache-Control'];
  assert.equal(c, 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=' + FU_STALE);
  assert(FU_STALE >= 86400 && FU_STALE <= 7 * 86400, 'a day to a week: ' + FU_STALE);
  assert.doesNotMatch(FU_MISS['Cache-Control'], /stale/, 'the 404 of a removed picture');
  for (const h of [c, FU_MISS['Cache-Control']]) assert.doesNotMatch(h, /immutable|stale-if-error/, h);
});
test('only a path of an upload id is served, and only ids are taken', () => {
  assert.equal(fuPath('/fu/' + ID), ID);
  for (const p of ['/fu/' + ID + '/x', '/fu/../x', '/fu/' + ID.slice(1), '/fu/' + ID + '.png', '/x/fu/' + ID, '', null]) assert.equal(fuPath(p), '', String(p));
  assert.equal(fuId(ID), ID);
  for (const v of [ID + 'a', 'abc', '../' + ID.slice(3), 7, null]) assert.equal(fuId(v), '');
});
test('a row of the portal shows who removed one and why only once it is removed', () => {
  const base = { a: 'u1', nm: 'Ardent', reg: 'greywater', k: 'png', w: 640, h: 400, sz: 9000, t: 5, st: 'new', hs: 'secret' };
  const r = fuRow(ID, base);
  assert.deepEqual(r, { id: ID, a: 'u1', nm: 'Ardent', reg: 'greywater', k: 'png', w: 640, h: 400, sz: 9000, t: 5, st: 'new', g: false });
  assert.equal(fuRow(ID, { ...base, st: 'seen', sb: 'm1', sat: 9 }).sb, 'm1');
  const g = fuRow(ID, { ...base, st: 'gone', gby: 'm1', gt: 10, why: 'rude' });
  assert.deepEqual([g.st, g.gby, g.gt, g.why], ['gone', 'm1', 10, 'rude']);
  assert.equal(fuRow(ID, { ...base, st: 'odd' }).st, 'new');
});

/* ── the picture layer, as test/flag-layers.test.mjs runs the layers ── */
function layers() {
  const plain = { p: 'plain', c: ['#112233', '#FFFFFF', '#445566'], e: 'star', ec: '#F2C230' }, f = json(plain), FG = { hist: new WeakMap() };
  const ctx = vm.createContext({ S: { nation: {} }, pgAvailable: () => true, FG, FID: 0, FG_C4D: '#FFFFFF', FG_EP: ['c', 'k', 'h', 'f'], PATTERNS: { plain: ['Plain', 1] }, DEF_FLAG: json(plain), EMBLEMS: { none: 'None', star: 'Star' }, FG_PU: {},
    document: { addEventListener() {} }, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), clone: json, czHas: (o, k) => Object.hasOwn(o, k), safeColor: (v, d) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d,
    czU: () => null, czHolds: () => false, fgHeld: () => false, fgSay: () => {}, fgDescribe: () => '', fgTarget: () => f, emblemSVG: (e, x, y, r, c) => `<path data-emblem="${e}" fill="${c}"/>` });
  vm.runInContext(src.slice(src.indexOf('function fgOpt('), src.indexOf('NORM_HOOKS.push((n,d)=>{', src.indexOf('function fgOpt('))), ctx);
  vm.runInContext(src.slice(src.indexOf('function fgPush('), src.indexOf('function fgDone(')), ctx);
  vm.runInContext(src.slice(src.indexOf('const FGL_MAX='), src.indexOf('/* ───────── Round 13, RD: the map', src.indexOf('const FGL_MAX='))), ctx);
  ctx.f = f;
  vm.runInContext('this.norm=fglNorm;this.art=fglArt;this.adds=FGL_ADDS;this.kinds=FGL_KINDS;this.edit=(a,v)=>fglEdit("s",a,v);', ctx);
  return { f, c: ctx };
}
const pic = (extra = {}) => ({ k: 'img', u: ID, x: 50, y: 50, w: 100, h: 100, r: 0, c: '#FFFFFF', ...extra });
test('a picture layer keeps its upload id and how it sits in its box, and nothing else of its own', () => {
  const { c } = layers();
  const [a, b] = c.norm([pic({ sl: 1, href: 'javascript:alert(1)', onload: 'x', e: 'star' }), pic({ u: ID2, sl: 2 })]);
  assert.deepEqual(json(a), { k: 'img', u: ID, x: 50, y: 50, w: 100, h: 100, r: 0, c: '#FFFFFF', sl: 1 });
  assert.equal(b.u, ID2); assert.equal('sl' in b, false, 'sl is 1 or absent');
});
test('a picture layer without a proper upload id is dropped', () => {
  const { c } = layers();
  for (const u of [undefined, '', 'short', ID + 'x', '"/><script>', 'https://evil.example/p.png', '../../' + ID.slice(6), 12]) assert.equal(c.norm([pic({ u })]).length, 0, String(u));
});
test('a picture is drawn from /fu/<id>, filling its box or fitting inside it', () => {
  const { c } = layers();
  const fill = c.art([pic({ sl: 1 })]), fit = c.art([pic({ u: ID2 })]);
  assert.match(fill, new RegExp(`<image href="/fu/${ID}"[^>]*preserveAspectRatio="xMidYMid slice"`));
  assert.match(fit, new RegExp(`<image href="/fu/${ID2}"[^>]*preserveAspectRatio="xMidYMid meet"`));
  assert(!/NaN|undefined|javascript/.test(fill + fit));
});
test('a picture comes only from an upload: the Studio\'s add buttons and edits cannot make one', () => {
  const { f, c } = layers();
  assert.equal(c.kinds.img, 'Picture');
  assert(!c.adds.includes('img') && c.adds.length === Object.keys(c.kinds).length - 1);
  assert.equal(c.edit('add', 'img'), false); assert.equal(f.layers, undefined);
});

/* ── a flag with a picture made into an image: the picture goes into the SVG as a data URL first ── */
function inline(fetchImpl) {
  const a = src.indexOf('const FU_DATA=new Map()'), b = src.indexOf('/* ── made smaller without losing quality', a);
  assert(a > 0 && b > a, 'the inlining code is where the test expects it');
  let redraws = 0;
  const ctx = vm.createContext({ FU_ID: /^[A-Za-z0-9]{20}$/, fuSrc: id => '/fu/' + id, fuErr: (c, m) => Object.assign(new Error(m || c), { code: c }), fvRedraw: () => { redraws++; }, fetch: fetchImpl,
    FileReader: class { readAsDataURL(blob) { this.result = blob.d; setTimeout(() => this.onload()); } }, Date, Promise, Map, Set, String });
  vm.runInContext(src.slice(a, b) + ';this.fuIn=fuIn;this.fuReady=fuReady;this.fuPending=fuPending;this.fuKeep=fuKeep;this.FU_DATA=FU_DATA;this.FU_FAIL=FU_FAIL;', ctx);
  return { c: ctx, redraws: () => redraws };
}
const svgOf = (...ids) => `<svg>${ids.map(id => `<image href="/fu/${id}" x="0"/>`).join('')}</svg>`;
test('fuReady puts every picture into the SVG, fetching each once; a removed one draws as nothing', async () => {
  const asked = [], DATA = 'data:image/png;base64,' + PNG.toString('base64');
  const { c, redraws } = inline(async p => { asked.push(p); return p.endsWith(ID) ? { ok: true, status: 200, blob: async () => ({ d: DATA }) } : { ok: false, status: 404 }; });
  const out = await c.fuReady(svgOf(ID, ID2, ID));
  assert.equal(out, `<svg><image href="${DATA}" x="0"/><image href="" x="0"/><image href="${DATA}" x="0"/></svg>`);
  assert.deepEqual(asked.sort(), ['/fu/' + ID, '/fu/' + ID2].sort());
  assert.equal(c.fuPending(out), false);
  assert.equal(c.fuIn(svgOf(ID)), `<svg><image href="${DATA}" x="0"/></svg>`, 'kept: no second fetch');
  assert.equal(asked.length, 2); assert(redraws() >= 1, 'the map redraws once a picture arrives');
});
test('fuIn leaves a picture it does not have yet, and does not ask again for a minute after a fetch failed', async () => {
  let n = 0;
  const { c } = inline(async () => { n++; throw new Error('offline'); });
  const s = svgOf(ID);
  assert.equal(c.fuIn(s), s); assert.equal(c.fuPending(s), true);
  assert.equal(await c.fuReady(s), '<svg><image href="" x="0"/></svg>');
  assert.equal(c.fuIn(s), '<svg><image href="" x="0"/></svg>'); assert.equal(n, 1);
});
test('only picture data URLs are kept, and the cache stays small', () => {
  const { c } = inline(async () => ({ ok: false, status: 404 }));
  assert.equal(c.fuKeep(ID, 'data:text/html;base64,PHNjcmlwdD4='), '');
  assert.equal(c.fuKeep(ID, 'javascript:alert(1)'), '');
  for (let i = 0; i < 80; i++) c.fuKeep(String(i).padStart(20, 'A'), 'data:image/png;base64,AAAA');
  assert(c.FU_DATA.size <= 48);
});

/* ── where the uploads are kept, and who may read them ── */
test('rules: no client reads the bytes or the pacing; staff and the uploader read the record; nobody writes', () => {
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
  assert.match(rules, /match \/flagImg\/\{id\} \{ allow read, write: if false; \}/);
  assert.match(rules, /match \/fuPace\/\{uid\} \{ allow read, write: if false; \}/);
  const up = rules.slice(rules.indexOf('match /flagUp/{id}'), rules.indexOf('}', rules.indexOf('allow write', rules.indexOf('match /flagUp/{id}'))));
  assert.match(up, /allow read: if isStaff\(\) \|\| signedIn\(\) && resource\.data\.a == request\.auth\.uid;/);
  assert.match(up, /allow write: if false;/);
  const fb = JSON.parse(readFileSync(new URL('../firebase.json', import.meta.url), 'utf8')), h = Array.isArray(fb.hosting) ? fb.hosting[0] : fb.hosting;
  assert(h.rewrites.some(r => r.source === '/fu/**' && r.function && r.function.functionId === 'paddle'), 'served through the paddle function');
  const ix = JSON.parse(readFileSync(new URL('../firestore.indexes.json', import.meta.url), 'utf8'));
  assert(ix.indexes.some(i => i.collectionGroup === 'flagUp' && i.fields.map(f => f.fieldPath).join() === 'st,t'));
  assert(ix.fieldOverrides.some(o => o.collectionGroup === 'flagImg' && o.fieldPath === 'd' && o.indexes.length === 0), 'the bytes are not indexed');
});
