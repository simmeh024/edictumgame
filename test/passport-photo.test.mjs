// The photograph on a passport's identity page (1 January 2027, docs/customise.md › The passport photograph, game/lazy/ppphoto.js):
// a holder keeps the skin, hair, hairstyle, beard and glasses of the first photographs, every picture is whole and its
// gradients are its own, and the game shows a grey figure until the file is in, then puts the photograph in its place.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL('../game/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const helpers = read('parts/js/0040-helpers.js'), office = read('parts/js/0530-support-tickets.js'), pages = read('parts/js/2027-01-01-passport-pages.js'), FILE = read('lazy/ppphoto.js');
const fn = (src, n) => { const i = src.indexOf('\nfunction ' + n + '(') + 1; assert.ok(i > 0, n); const one = src.slice(i, src.indexOf('\n', i)); try { new vm.Script(one); return one; } catch (e) { return src.slice(i, src.indexOf('\n}', i) + 2); } };
const c = vm.createContext({ window: {} }); vm.runInContext(fn(helpers, 'rng') + '\n' + fn(office, 'ppMix') + '\n' + FILE, c);
const rng = vm.runInContext('rng', c), ppMix = vm.runInContext('ppMix', c), M = c.window.EdictumLazy.ppphoto({ rng, mix: ppMix });
const list = k => JSON.parse(new RegExp('const ' + k + ' = (\\[.*?\\]);').exec(FILE)[1].replace(/'/g, '"'));
const SKIN = list('SKIN'), HAIR = list('HAIR'), CLOTH = list('CLOTH'), STYLE = ['crop', 'crop', 'side', 'long', 'long', 'bun', 'curly', 'bald', 'wavy', 'bob'];
/* who the first photographs (31 December 2026 and before) drew for a seed, in the order they drew it */
const person = (seed, age) => { const r = rng(seed ^ 0x27d4eb2f), pk = a => a[Math.floor(r() * a.length)], skin = pk(SKIN), hair = age >= 58 && r() < .75 ? pk(['#9a9a98', '#c9c9c4', '#e4e4df']) : pk(HAIR), cloth = pk(CLOTH); r(); r(); r();
  const style = pk(STYLE), beard = r() < .18, mous = !beard && r() < .12, glasses = r() < .22; return { skin, hair, cloth, style, beard, mous, glasses }; };
const CROWD = Array.from({ length: 600 }, (_, i) => { const seed = (i * 2654435761 + 17) >>> 0; return { seed, age: 18 + i * 7 % 62, p: person(seed, 18 + i * 7 % 62) }; });

test('a holder is who they were: skin, hair and glasses', () => {
  const seen = { style: new Set(), skin: new Set(), beard: 0, mous: 0, glasses: 0 };
  for (const h of CROWD) { const s = M.art(h, 0, 'a'), at = `seed ${h.seed}, ${h.age}`; assert.ok(s.includes(`fill="${h.p.skin}"`), at + ': skin');
    assert.ok(s.includes(`fill="${h.p.hair}"`), at + ': hair'); assert.equal(/fill-opacity="\.13"/.test(s), h.p.glasses, at + ': glasses');
    seen.style.add(h.p.style); seen.skin.add(h.p.skin); seen.beard += h.p.beard; seen.mous += h.p.mous; seen.glasses += h.p.glasses; }
  assert.equal(seen.style.size, new Set(STYLE).size); assert.equal(seen.skin.size, SKIN.length); assert.ok(seen.beard > 50 && seen.mous > 20 && seen.glasses > 70, JSON.stringify([seen.beard, seen.mous, seen.glasses]));
});

test('every picture is whole, small, and the same each time', () => {
  for (const h of CROWD) for (const g of [0, 1]) { const s = M.art(h, g, 'q7'), at = `seed ${h.seed}, ${h.age}`; assert.doesNotMatch(s, /NaN|undefined|null|Infinity/, at); assert.ok(s.length < 24000, at + ': ' + s.length); assert.equal(s, M.art(h, g, 'q7'), at);
    const open = []; for (const [, end, tag, self] of s.matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g)) { if (end) assert.equal(open.pop(), tag, at); else if (!self) open.push(tag); } assert.deepEqual(open, [], at);
    const ids = [...s.matchAll(/ id="([^"]+)"/g)].map(m => m[1]), used = new Set([...s.matchAll(/url\(#([^)]+)\)/g)].map(m => m[1])); assert.equal(new Set(ids).size, ids.length, at); assert.deepEqual([...used].filter(u => !ids.includes(u)), [], at); assert.ok(ids.every(i => i.startsWith('q7')), at);
    assert.equal(/type="saturate"/.test(s), !!g, at + ': only the one beside the stamp is grey'); }
});

test('the game shows a figure until the file is in, then the photograph', async () => {
  let give; const p = new Promise(ok => { give = ok; }), LZ = { mods: {}, ld: {}, bad: {} }, seen = [];
  const el = () => ({ dataset: {}, innerHTML: '', removeAttribute(k) { assert.equal(k, 'data-ppf'); delete this.dataset.ppf; } });
  const w = vm.createContext({ LZ, performance, lzMod: n => { seen.push(n); if (LZ.mods[n]) return LZ.mods[n]; if (!LZ.bad[n] && !LZ.ld[n]) LZ.ld[n] = p; return null; }, ppSeq: 0, els: [], document: { querySelectorAll: q => { assert.equal(q, 'svg[data-ppf]'); return w.els.filter(e => e.dataset.ppf); } } });
  vm.runInContext('let ppPhotoAt=0;\n' + fn(office, 'ppPortraitSVG') + '\n' + fn(office, 'ppPhotoIn'), w);
  const draw = (h, o) => { w.__h = h; w.__o = o; return vm.runInContext('ppPortraitSVG(__h,__o)', w); };
  const h = { seed: 4242, age: 33 }, a = draw(h, { x: 18, y: 62, w: 84, h: 108 }), b = draw(h, { x: 236, y: 176, w: 44, h: 56, ghost: 1, op: .3 });
  for (const s of [a, b]) { assert.match(s, /viewBox="0 0 80 100"/); assert.ok(s.length < 900, 'a plain figure'); }
  assert.match(a, /data-ppf="4242,33,0"/); assert.match(b, /opacity="0\.3" data-ppf="4242,33,1"/); assert.ok(seen.every(n => n === 'ppphoto'));
  w.els = [a, b].map(s => Object.assign(el(), { dataset: { ppf: /data-ppf="([^"]+)"/.exec(s)[1] } })); LZ.mods.ppphoto = M; give(M); await p; await null;
  const id = s => / id="(ppf\d+)f"/.exec(s)[1]; assert.equal(w.els[0].innerHTML, M.art(h, 0, id(w.els[0].innerHTML))); assert.equal(w.els[1].innerHTML, M.art(h, 1, id(w.els[1].innerHTML)));
  assert.notEqual(id(w.els[0].innerHTML), id(w.els[1].innerHTML)); assert.ok(w.els.every(e => !e.dataset.ppf), 'each is filled once');
  const d = draw(h, {}); assert.doesNotMatch(d, /data-ppf/); assert.ok(d.includes(`fill="${person(h.seed, h.age).skin}"`), 'from then on the photograph itself');
});

test('a file that did not come is asked for again after a minute, not at once', () => {
  const LZ = { mods: {}, ld: {}, bad: { ppphoto: 'failed' } }, clock = { now: () => 5e6 }, w = vm.createContext({ LZ, performance: clock, lzMod: () => null, ppSeq: 0 }); vm.runInContext('let ppPhotoAt=5e6-3e4;\n' + fn(office, 'ppPortraitSVG'), w);
  const go = () => vm.runInContext('ppPortraitSVG({seed:1,age:30})', w); go(); assert.ok(LZ.bad.ppphoto); clock.now = () => 5e6 + 31e3; go(); assert.ok(!LZ.bad.ppphoto);
});

test('the game lends what the file takes, and keeps none of the drawing', () => {
  const want = /const \{ ([^}]+) \} = G;/.exec(FILE)[1].split(',').map(s => s.trim()), lent = /\nLZ_API\.ppphoto=\(\)=>\(\{([^}]+)\}\);/.exec(pages)[1].split(',').map(s => s.split(':')[0]);
  assert.deepEqual(want.sort(), lent.sort()); assert.doesNotMatch(office, /PP_SKIN|PP_HAIR|PP_CLOTH/);
});
