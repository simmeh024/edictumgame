// How to play is a file of its own (lazy section help: 0970-how-to-play-rebuilt.js; docs/game-source.md › Lazy sections):
// every part's additions to it leave the game, and what works before the file is in needs nothing of it but titles.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { lazySplit } from '../scripts/lazy-split.mjs';
import { gameSource } from '../game/source.mjs';
import { buildSource } from '../scripts/lazy-default.mjs';

const src = gameSource(), built = lazySplit(buildSource().match(/<script>([\s\S]*)<\/script>\s*$/)[1]);
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };

test('the whole guide leaves the game: nothing any part adds to it is held back', () => {
  const rep = built.report.help, code = built.code.replace(/^LZ_API[^\n]*/gm, '');
  assert.deepEqual(rep.stuck, [], 'a statement that adds to HELP_EXT, HELP_CH or HELP_SUM may touch nothing else as the game starts (wrap a named body: body:n=>xHelp(n))');
  assert.deepEqual(rep.kept, []); assert.deepEqual(rep.stayed, []);
  for (const n of ['HELP_EXT', 'HELP_CH', 'HELP_SUM']) assert.equal((code.match(new RegExp('(?<![.\\w])' + n + '\\b *[.=[]', 'g')) || []).length, 0, n + ' is not in game.js');
  assert.ok(rep.chars > 200000, 'about 250 KB as written, ' + rep.chars);
  assert.ok(built.modules.help.includes("k:'parpari'") && built.modules.help.includes("k:'captured'"), 'the newest parts’ sections too');
});

test('the titles the game shows before the guide is in are the guide’s own', () => {
  const secs = vm.runInNewContext(cut('const HELP_SECS=[', '\n/*@lazy help*/') + ';HELP_SECS'), title = new Map(secs);
  for (const m of src.matchAll(/HELP_EXT\.push\(\{k:'([a-z0-9-]+)',t:'((?:[^'\\]|\\.)*)'/g)) title.set(m[1], m[2]);
  for (const m of cut('/* sections the guide lacked (2026-11-20)', '/* /help <topic>').matchAll(/^H\('([a-z0-9-]+)','((?:[^'\\]|\\.)*)'/gm)) title.set(m[1], m[2]);
  const T = vm.runInNewContext(cut('const HELP_T={', '\nconst GLOSS_VIEWS').replace('const HELP_T=', 'HELP_T=') + ';HELP_T', {});
  for (const m of src.matchAll(/HELP_T\.([a-z]\w*)='([^']*)'/g)) T[m[1]] = m[2];
  const own = new Set(secs.map(s => s[0])), want = new Set();
  for (const m of cut('const HELP_FOR={', '};').matchAll(/:'([a-z0-9-]+)'/g)) want.add(m[1]);
  for (const m of src.matchAll(/HELP_FOR\.\w+='([a-z0-9-]+)'/g)) want.add(m[1]);
  for (const m of cut('const GLOSS=[', '\n];').matchAll(/,'([a-z0-9-]+)'\],?$/gm)) want.add(m[1]);
  assert.ok(want.size >= 30, [...want].join());
  for (const k of want) { assert.ok(title.has(k), 'no section ' + k); assert.equal(own.has(k) ? title.get(k) : T[k], title.get(k), 'HELP_T.' + k + ' in 0970-how-to-play-rebuilt.js'); }
  for (const k of Object.keys(T)) assert.ok(want.has(k) && !own.has(k), 'HELP_T.' + k + ' is not needed');
});

/* glossIn (30 December 2026) looks at the whole text of a row before it goes through it: right for words of plain letters
   only, since a word end, a start or a look around means something else in the middle of a longer text */
test('the game words are plain letters, so a row passed over holds none of them', () => {
  const words = [...cut('const GLOSS=[', '\n];').matchAll(/^\s*\['((?:[^'\\]|\\.)*)'/gm)].map(m => m[1]);
  assert.ok(words.length >= 23, words.length + ' words'); for (const w of words) assert.match(w, /^[A-Za-z |?]*(?:\((?:\?:)?[a-z|]+\)\??[A-Za-z |?]*)*$/, w);
  const fn = cut('function glossIn(', '\n}\n') + '\n}', walked = [], box = t => ({ textContent: t, closest: () => null });
  const ctx = { GLOSS: words.map(w => [w]), glossRe: () => 0, document: { createElement: () => ({ dataset: {}, setAttribute() {} }) },
    helpWrap: (b, re, make, pick) => { walked.push(b.textContent); const i = words.findIndex(w => new RegExp('\\b(' + w + ')\\b', 'i').test(b.textContent)); if (i >= 0) { const m = []; m[i + 1] = 'x'; pick(m); } } };
  vm.runInNewContext(fn + ';glossIn', ctx)({ querySelectorAll: () => ['Iron 20', 'A Truce for a week', 'Another truce', 'Crises and a truce', 'Oil 5'].map(box) });
  assert.deepEqual(walked, ['A Truce for a week', 'Crises and a truce'], 'only rows with a word not marked yet');
});

/* helpReady, helpTitle and helpLater as written, with a stand-in for the loader */
function kit() {
  const loads = [], ctx = { S: { view: 'trade', nation: {} }, HLP: {}, LZ: { mods: {}, ld: {}, bad: {} }, HELP_SECS: [['war', 'War']], HELP_T: { shop: 'The Shop' }, RS_BY: {}, BUILDINGS: {}, helpSecList: () => [['war', 'War'], ['shop', 'The Shop'], ['late', 'A late one']],
    lzLoad: n => { const p = new Promise((ok, no) => loads.push({ ok: () => { ctx.LZ.mods[n] = {}; delete ctx.LZ.ld[n]; ok(); }, no: () => { ctx.LZ.bad[n] = 'failed'; delete ctx.LZ.ld[n]; no(new Error('x')); } })); ctx.LZ.ld[n] = p; return p; } };
  vm.createContext(ctx);
  vm.runInContext(cut('const HLR=new Set();', '/*@lazy help*/') + cut('function helpTitle(k){', '\nconst helpTxt') + cut('function helpLater(target){', '/*@lazy help*/'), ctx);
  return { ctx, loads };
}
test('helpReady fetches the guide once, tells everyone who waits, and after a failure waits for Try again', async () => {
  const { ctx, loads } = kit(), said = [];
  assert.equal(ctx.helpTitle('war'), 'War'); assert.equal(ctx.helpTitle('shop'), 'The Shop'); assert.equal(ctx.helpTitle('late'), '');
  assert.equal(loads.length, 0, 'a title fetches nothing');
  const list = () => said.push('list'), card = () => said.push('card');
  assert.equal(ctx.helpReady(list), false); assert.equal(ctx.helpReady(list), false); assert.equal(ctx.helpReady(card), false); assert.equal(ctx.helpReady(), false);
  assert.equal(loads.length, 1);
  loads[0].ok(); await new Promise(r => setTimeout(r, 5));
  assert.deepEqual(said, ['list', 'card']); assert.equal(ctx.helpReady(list), true); assert.equal(ctx.helpTitle('late'), 'A late one');
  const b = kit(); b.ctx.helpReady(card); b.loads[0].no(); await new Promise(r => setTimeout(r, 5));
  assert.equal(b.ctx.helpReady(card), false); assert.equal(b.loads.length, 1, 'no storm of downloads'); assert.deepEqual(said, ['list', 'card']);
});
test('a jump to a section made before the guide is in is kept for it, and no other jump is', () => {
  const { ctx } = kit(), at = (view, t) => { ctx.HLP = {}; ctx.S.view = view; ctx.helpLater(t); return [ctx.HLP.jump, ctx.HLP.late]; };
  assert.deepEqual(at('help', '#hh-war'), ['war', true]); assert.deepEqual(at('help', '#hb-account-types mark.hq'), ['account-types', true]); assert.deepEqual(at('help', '#help-tut'), ['tut', true]);
  assert.deepEqual(at('trade', '#hh-war'), [undefined, undefined]); assert.deepEqual(at('help', '.hero'), [undefined, undefined]); assert.deepEqual(at('help', null), [undefined, undefined]);
  ctx.LZ.mods.help = {}; assert.deepEqual(at('help', '#hh-war'), [undefined, undefined]);
});
