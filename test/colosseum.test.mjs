// Par Pari's Season I crates (docs/par-pari.md › The Season I crates): the highest group a nation stands in during a
// match of Season I (c1) opens a crate of Colosseum pieces for each group from Parchment to it; the preseason and later
// seasons open none; the save keeps a crate, and its pieces, to what the ladder record has earned; the Victor (Porphyry
// in Season I) gets four Card Studio pieces nobody else can keep, and a laurel beside its name; the game's copy of the
// crates is the server's; and the Par Pari page's crates: shut, ready and open, the dialog a crate opens in, the line
// after a match that says one is waiting. The pieces themselves are drawn in the browser: test/colosseum.mjs.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as P from '../functions/parpari-core.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const { PP, PP_TOP, PP_VICTOR, PP_CRATES, PP_CRATE_IDS, PP_CRATE_ALL, PP_CRATE_SEASON, ppCrateBits, ppCrateIds, ppCrateNew, ppCrateKeep, ppStudioLv, ppSettle, ppRecord, ppRoll, ppGroup, ppSeasonStart } = P;
const S1 = ppSeasonStart(1), S2 = ppSeasonStart(2);

test('seven crates, one for each group from Parchment to Porphyry: thirty-six pieces, each in one crate', () => {
  assert.equal(PP_CRATE_SEASON, 1, 'Season I only, for now');
  assert.deepEqual(PP_CRATES.map(c => c.g), [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(PP_CRATE_IDS.length, 36);
  assert.equal(new Set(PP_CRATE_IDS).size, 36, 'no piece twice');
  assert.ok(PP_CRATES.every((c, i) => c.ids.length >= 4 && (i === 0 || c.ids.length >= PP_CRATES[i - 1].ids.length)), 'each crate at least as full as the one below');
  assert.equal(PP_CRATE_ALL, 0b1111111);
  assert.equal(ppCrateBits(0), 0); assert.equal(ppCrateBits(1), 1); assert.equal(ppCrateBits(3), 7); assert.equal(ppCrateBits(5), 31); assert.equal(ppCrateBits(7) & PP_CRATE_ALL, PP_CRATE_ALL); assert.equal(ppCrateBits(9), ppCrateBits(7));
  assert.deepEqual(ppCrateIds(1), PP_CRATES[0].ids);
  assert.deepEqual(ppCrateIds(64), PP_CRATES[6].ids, 'the Victor’s alone');
  assert.deepEqual(ppCrateIds(16), PP_CRATES[4].ids, 'the Sea Battle, Lapis’ own'); assert.equal(PP_CRATES[4].n, 'The Sea Battle'); assert.equal(ppCrateIds(PP_CRATE_ALL).length, 36);
  const L = { ppc: 127 }; assert.equal(ppCrateKeep(L, 5), 31, 'Lapis reached: its crate and those below'); assert.equal(L.ppc, 31);
});

test('c1: the highest group a nation stands in during a match of Season I, the placement included, kept for good', () => {
  const pre = PP.S1 - 86400000;
  /* the preseason opens nothing */
  const a = ppSettle({ s: 880 }, { role: 'a', res: 'w', opp: 900, now: pre });
  assert.ok(ppGroup(a.L.s, 0).g >= 3); assert.equal(a.L.c1, 0, 'a promotion in the preseason is no crate');
  /* Season I: the group it plays in and the group it ends in */
  const placed = ppRoll({ s: 1700, ss: 0, w: 5 }, 1);
  assert.equal(ppGroup(placed.s, 1).g, 2, 'placed in Vellum'); assert.equal(placed.s, 900, 'on Season I’s longer ladder');
  const b = ppSettle(placed, { role: 'a', res: 'l', opp: placed.s, now: S1 + 3600000 });
  assert.equal(b.L.c1, 2, 'the group it was placed in counts once it has played there, even a match lost');
  const c = ppSettle({ s: 1345, ss: 1, c1: 2 }, { role: 'a', res: 'w', opp: 1350, now: S1 + 7200000 });
  assert.equal(ppGroup(c.L.s, 1).g, 3); assert.equal(c.L.c1, 3, 'a promotion to Bronze');
  const d = ppSettle({ s: 1355, ss: 1, c1: 3 }, { role: 'b', res: 'l', opp: 1350, now: S1 + 9000000 });
  assert.equal(d.L.c1, 3, 'a demotion keeps it');
  const e = ppSettle({ s: 1345, ss: 1, c1: 2 }, { role: 'b', res: 'w', opp: 1350, now: S1 + 9000000 });
  assert.equal(e.L.c1, 3, 'a defence won counts as well');
  /* Season II opens nothing more, and takes nothing back */
  const f = ppSettle({ s: 2695, ss: 2, c1: 3 }, { role: 'a', res: 'w', opp: 2700, now: S2 + 3600000 });
  assert.equal(ppGroup(f.L.s, 2).g, 6); assert.equal(f.L.c1, 3);
  assert.equal(ppRoll({ s: 2850, c1: 6, ss: 1 }, 2).c1, 6, 'the new season keeps it');
  assert.equal(ppRecord({ c1: 9 }).c1, PP_TOP); assert.equal(ppRecord({ c1: -2 }).c1, 0); assert.equal(ppRecord({}).c1, 0);
});

test('the save keeps a crate and its pieces to what the ladder record has earned, and reads the record only when it must', () => {
  const n = { ppc: 111, cz: { u: ['t-spectator', 'sh-parmula', 'pn-colosseum', 'sh-hoplon', 'c-vpalm'] } };
  assert.equal(ppCrateKeep(n, 3), 7);
  assert.equal(n.ppc, 7);
  assert.deepEqual(n.cz.u, ['t-spectator', 'sh-parmula', 'sh-hoplon'], 'the Victor’s pieces go, a Shop piece stays');
  const m = { ppc: 1, cz: { u: ['t-spectator', 'te-sand'] } };
  ppCrateKeep(m, 6); assert.deepEqual(m.cz.u, ['t-spectator'], 'only pieces of crates opened, even when more are earned');
  const z = { ppc: 3, cz: { u: ['s-ludi'] } }; ppCrateKeep(z, 0);
  assert.equal(z.ppc, undefined); assert.deepEqual(z.cz.u, []);
  /* ppCrateNew: a new crate bit or a new crate piece, nothing else */
  assert.equal(ppCrateNew({ ppc: 3 }, { ppc: 3 }), false);
  assert.equal(ppCrateNew({ ppc: 7 }, { ppc: 3 }), true);
  assert.equal(ppCrateNew({ ppc: 1 }, { ppc: 3 }), false, 'fewer is no claim');
  assert.equal(ppCrateNew({ cz: { u: ['sh-hoplon'] } }, {}), false, 'a Shop piece is not the ladder’s business');
  assert.equal(ppCrateNew({ ppc: 1, cz: { u: ['t-spectator'] } }, { ppc: 1, cz: { u: [] } }), true);
  assert.equal(ppCrateNew({ ppc: 1, cz: { u: ['t-spectator'] } }, { ppc: 1, cz: { u: ['t-spectator'] } }), false);
  assert.equal(ppCrateNew({ ppc: 1 }, null), true, 'a new nation that claims one');
  const civic = read('functions/civic.js');
  assert.match(civic, /import \{ ppCrateNew, ppCrateKeep, ppRecord, ppLapisUp, ppThemeNew, ppThemeKeep[\w, ]*\} from '\.\/parpari-core\.js';/);
  /* the ladder record is read in the save's own transaction, only when a crate or a theme (test/par-pari-themes.test.mjs) is new */
  assert.match(civic, /const ppC = ppCrateNew\(n, before\), ppT = ppThemeNew\(n, before\)[^;]*;\s+if \(ppC \|\| ppT[^)]*\) \{ const L = await read\('ppLadder\/' \+ who\.uid\), PR = ppRecord\(L && L\.exists \? ppLapisUp\(L\.data\(\)\) : \{\}\); if \(ppC\) ppCrateKeep\(n, PR\.c1\);/, 'read in the save’s own transaction, only then');
});

test('the Victor: Porphyry in Season I; its four pieces in the Card Studio, and the laurel beside its name', () => {
  assert.equal(PP_VICTOR, PP_TOP + 1);
  assert.equal(ppStudioLv({ top: 7 }), 7, 'Porphyry reached in the preseason is not enough');
  assert.equal(ppStudioLv({ top: 7, c1: 6 }), 7);
  assert.equal(ppStudioLv({ top: 7, c1: 7 }), PP_VICTOR);
  assert.equal(ppStudioLv({ top: 3 }), 3); assert.equal(ppStudioLv(null), 0);
  const v = P.ppUnlocksAt(PP_VICTOR);
  assert.deepEqual(v.map(p => p.k + ':' + p.id).sort(), ['b:arena', 'e:palm', 'f:victor', 's:victor']);
  assert.deepEqual(P.ppCdCheck({ b: 'arena' }, 7), { code: 'pp_locked', need: PP_VICTOR });
  assert.deepEqual(P.ppCdCheck({ b: 'arena', f: 'victor', s: 'victor', e: 'palm' }, PP_VICTOR), { code: '' });
  assert.equal(P.ppCd({ b: 'arena' }, 7).b, 'classic', 'shown as the classic back to anyone else');
  assert.equal(P.ppCd({ b: 'arena' }, PP_VICTOR).b, 'arena');
  const back = P.ppBackSvg({ b: 'arena', e: 'palm', t: 'porphyry' }, 'Aland');
  assert.match(back, /a2\.05 2\.05 0 0 1 4\.1 0/, 'the arches'); assert.match(back, /<ellipse[^>]+rotate/, 'the palm’s leaflets');
  assert.ok(P.ppBackSvg({ b: 'arena' }, 'X') !== P.ppBackSvg({ b: 'classic' }, 'X'), 'a back drawn whoever looks');
  const seal = P.ppSealSvg('victor', 30);
  assert.match(seal, /#c9a227/); assert.ok((seal.match(/<ellipse/g) || []).length >= 14, 'a wreath of laurel round the letters');
  const pp = read('functions/parpari.js');
  assert.match(pp, /top: R\.top, c1: R\.c1, lv: ppStudioLv\(R\), cd: ppCd\(R\.cd, ppStudioLv\(R\)\)/, 'the page is told c1 and the level');
  assert.match(pp, /const cdOf = R => ppCdClean\(ppCd\(R\.cd, ppStudioLv\(R\)\)\);/);
  assert.match(pp, /function marksOf\(R\) \{ return \{ \.\.\.\(vOf\(R\) \? \{ v: 1 \} : \{\}\)/); assert.match(pp, /\.\.\.\(x\.L \? marksOf\(x\.L\) : \{\}\)/, 'a side carries the laurel');
  assert.match(pp, /\.\.\.\(A\.v \? \{ v: 1 \} : \{\}\)/); assert.match(pp, /\.\.\.\(Bside\.v \? \{ v: 1 \} : \{\}\)/, 'and the chat line, both sides');
  assert.match(pp, /it is won by reaching Porphyry in Season I/);
  const chat = read('game/parts/js/2026-12-20-par-pari-chat.js');
  assert.match(chat, /npc:o\.npc===1,v:o\.v===1,/, 'the chat keeps it'); assert.match(chat, /\$\{S\.v\?`<span class="prc-vic"/, 'and draws it');
  assert.match(chat, /P\.ppCd\(S\.cd,P\.PP_CD_ALL\|\|7\)/, 'and the Victor’s pieces on its card back');
});

test('the game keeps the same crates as the server, with a name and a word for every piece, and the obsidian achievement', () => {
  const js = read('game/parts/js/2026-12-21-colosseum.js'), page = read('game/lazy/parpari.js');
  assert.match(js, /^\/\*@eager: /, 'loaded at start-up: the cleaners and the first save must know the pieces');
  const m = js.match(/const PPC_CRATES=(\[[\s\S]*?\]\]\]);/);
  assert.ok(m, 'PPC_CRATES');
  const game = JSON.parse(JSON.stringify(vm.runInNewContext(m[1])));
  assert.deepEqual(game.map(c => [c[0], c[3]]), PP_CRATES.map(c => [c.g, [...c.ids]]), 'the same crates, in the same order');
  assert.deepEqual(game.map(c => c[1]), P.PP_GROUPS.slice(1), 'each crate its group');
  for (const id of PP_CRATE_IDS) {
    assert.match(js, new RegExp(`'${id}':\\{k:'[a-z]+',n:'[^']+',src:'ppcrate'\\}`), id + ': an unlock');
    assert.match(page, new RegExp(`'${id}':'[^']{12,}'`), id + ': a word in the crate, on the page');
  }
  assert.match(js, /NORM_HOOKS\.push\(\(n,d\)=>\{const v=d&&Number\.isInteger\(d\.ppc\)\?d\.ppc&PPC_ALL:0;if\(v\)n\.ppc=v;else delete n\.ppc;\}\);/);
  assert.match(js, /UNLOCK_SOURCES\.push\(\{earned:n=>ppcIds\(ppcBits\(n\)\)/);
  assert.ok(!/LZ_API\.parpari\s*=/.test(js), 'the page is lent the crates through its own lend, not a second one');
  assert.match(read('game/parts/js/2026-12-20-par-pari.js'), /ppc:typeof ppcLend==='function'\?ppcLend\(\):null[,}]/);
  assert.match(js, /achDef\('odd','odd-ppvictor','o','Victor of the First Games',[^\n]+achYes\(ppcBits\(x\.n\)&64\)/, 'obsidian, earned with the Victor’s crate');
  assert.match(js, /\{fm:'bool',sec:'[^']+'\}\);/, 'and secret, as every obsidian is');
  /* every kind of piece is drawn by a hook of its own */
  for (const hook of ['czShieldPath=', 'czArmsSVG=', 'czCharge=', 'czEmblemSVG=', 'FG_PAT.velarium=', 'czFrameArt=', 'czPatSVG=', 'SHOP_PIN[\'pn-colosseum\']=', 'MAP_LAYERS.push', 'czStampArt=', 'ctgFinish=', 'ctgBorder=',
    "CTG_MC['#D9C9A3']", "CTG_MC['#6E1F45']", "LP_X['lp-i-libellus']", "LP_X['lp-i-marmor']", 'dmWaxN=', 'dmStampN=', 'dmSignN=', 'cuPattern=', 'CU_METALS.aureus=', 'ppObsSVG=']) assert.ok(js.includes(hook), hook);
  assert.match(read('game/parts/js/0530-support-tickets.js'), /case 'ps-tessera':/, 'the entry stamp’s shape');
  const css = read('game/parts/css/2026-12-21-colosseum.css');
  for (const sel of [':root[data-accent="sand"]', ':root[data-accent="laurel"]', '.cz-asw[data-a="sand"]', '.cz-asw[data-a="laurel"]', '.dm-wax.ls-s-laurel', '.hero.cd-colosseum', '.shop-cm.cd-colosseum', '.prp-fr-victor .prp-orn'])
    assert.ok(css.includes(sel), sel);
  assert.ok(!/\.ppc-/.test(css), 'prc-, not the chat’s ppc-');
  assert.match(css, /prefers-reduced-motion:reduce\)\{[^\n]*\.prc-cf/, 'still under Reduce motion'); assert.match(css, /:root\[data-noflash\] \.prc-cf\{display:none\}/);
});

/* ── the page ── */
function el(tag) {
  const e = { tagName: tag, id: '', className: '', innerHTML: '', style: { cssText: '' }, children: [], listeners: {}, isConnected: true,
    addEventListener(t, f) { (e.listeners[t] = e.listeners[t] || []).push(f); }, appendChild(c) { e.children.push(c); return c; }, remove() { e.removed = true; doc.body.children = doc.body.children.filter(x => x !== e); },
    querySelector: () => null, focus() {} };
  return e;
}
const doc = { documentElement: { dataset: { motion: 'reduce' } }, body: null, listeners: {}, addEventListener(t, f) { (doc.listeners[t] = doc.listeners[t] || []).push(f); },
  createElement: el, getElementById: id => doc.body.children.find(c => c.id === id) || null, querySelectorAll: () => [], querySelector: () => null };
doc.body = el('body');
function page(st, opt = {}) {
  doc.body.children = [];
  const win = { EdictumLazy: {}, matchMedia: () => ({ matches: false }), scrollTo() {}, localStorage: { getItem: () => null, setItem() {} } };
  const ctx = vm.createContext({ window: win, document: doc, setTimeout: (f) => 0, clearTimeout() {}, performance });
  vm.runInContext(read('game/lazy/ppcore.js'), ctx);
  vm.runInContext(read('game/lazy/parpari.js'), ctx);
  const core = win.EdictumLazy.ppcore({});
  const PRP = { st, at: Date.now(), err: '', loading: false, busy: '', msg: '', pick: [], match: null, mine: 'a', show: 0, tick: 0, dealt: -1, dealtAt: 0, peek: false, seen: false, past: '' };
  const nation = { name: 'Aland', reg: 'meridian', s: {}, flag: { p: 'tri-v' }, ppc: opt.ppc || 0 };
  const opened = [], went = [];
  const crates = PP_CRATES.map(c => [c.g, P.PP_GROUPS[c.g], c.n, [...c.ids]]);
  const ppc = { crates, gn: Object.fromEntries(P.PP_GROUPS.map(k => [k, P.PP_GROUP_NAME[k]])),
    bits: () => nation.ppc, open: g => { opened.push(g); nation.ppc |= 1 << (g - 1); return true; }, fig: id => `<i data-fig="${id}"></i>`, name: id => 'Name ' + id, kind: () => '', ach: () => ({ n: 'Obsidian', p: 500 }), customise: () => went.push('customise') };
  const S = { nation, uid: 'u1', view: 'parpari', db: {} };
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const G = { S, PRP, REG: { id: 'meridian' }, UI_D: {}, lang: () => 'en', esc, ordinal: k => k + 'th', regName: () => 'Meridian', rel: () => 'now', fmtDate: () => 'today',
    render() {}, toast() {}, cbCall: async () => ({}), alErrText: e => String(e), lzMod: n => n === 'ppcore' ? core : null, nations: () => [], findNation: () => null, obs: () => false, packBacks: () => [], packWins: () => [],
    flagOf: () => '<svg></svg>', flagOfKey: () => '', ...(opt.noPpc ? {} : { ppc }) };
  const m = win.EdictumLazy.parpari(G);
  const click = (prp, data = {}) => m.on({ type: 'click', preventDefault() {} }, { dataset: { prp, ...data } });
  return { m, PRP, nation, opened, went, click, core };
}
const st = (season, me) => ({ now: S1, w: 7, open: true, start: PP.START, s1: PP.S1, season, ends: ppSeasonStart(season + 1), next: S1 + PP.WEEK, hand: P.ppHand(7),
  me: { s: 950, g: 3, gn: 'Bronze III', w: 4, l: 2, d: 0, st: 0, sh: 0, hi: 950, tickets: 6, toNext: 50, pl: 2, top: 3, c1: 0, ...me }, def: { p: [0, 1], auto: true }, matches: [], unseen: 0, reg: true });
const crateRow = h => { const m = h.match(/<ol class="prc-row">([\s\S]*?)<\/ol>/); return m ? [...m[1].matchAll(/<li class="prc-cr prc-(shut|ready|open)">/g)].map(x => x[1]) : null; };

test('the page: seven crates, shut before Season I, ready once reached, open once opened, closed for good after it', () => {
  let p = page(st(0, { c1: 0 }));
  let h = p.m.view();
  assert.deepEqual(crateRow(h), Array(7).fill('shut'));
  assert.match(h, /every group you reach in Season I opens a crate of Colosseum pieces/); assert.ok(!/still being made/.test(h));
  p = page(st(1, { c1: 3 }), { ppc: 1 });
  h = p.m.view();
  assert.deepEqual(crateRow(h), ['open', 'ready', 'ready', 'shut', 'shut', 'shut', 'shut']); assert.match(h, /aria-label="The Sea Battle, the Lapis crate: Reach Lapis"/);
  assert.match(h, /aria-label="The Gladiators, the Bronze crate: Ready to open"/);
  assert.match(h, /<button type="button" class="prc-box" data-prp="crate" data-g="4" disabled aria-label="The Arena, the Marble crate: Reach Marble"/);
  p = page(st(2, { c1: 2 }), { ppc: 1 });
  h = p.m.view();
  assert.deepEqual(crateRow(h), ['open', 'ready', 'shut', 'shut', 'shut', 'shut', 'shut'], 'earned and not opened: still to open after the season');
  assert.match(h, /Season I is over and its crates are closed/); assert.match(h, /Not reached/);
  /* no crates in a match, in the studio or the tutorial; none without the game's part */
  p = page(st(1, { c1: 3 })); p.PRP.studio = true; assert.equal(crateRow(p.m.view()), null);
  p = page(st(1, { c1: 3 }), { noPpc: true }); assert.equal(crateRow(p.m.view()), null);
});

test('opening a crate: its bit kept, the dialog with every piece; a shut one opens nothing; Escape and Close put it away', () => {
  const p = page(st(1, { c1: 3 }), { ppc: 1 });
  p.click('crate', { g: '4' }); assert.deepEqual(p.opened, [], 'not reached: nothing');
  p.click('crate', { g: '3' });
  assert.deepEqual(p.opened, [3]); assert.equal(p.nation.ppc, 5);
  const d = doc.getElementById('prc-dlg'); assert.ok(d, 'the dialog');
  assert.match(d.innerHTML, /role="dialog" aria-modal="true" aria-labelledby="prc-h"/);
  assert.match(d.innerHTML, /<h2 class="h2" id="prc-h">The Gladiators<\/h2>/);
  assert.match(d.innerHTML, /Aland reached Bronze in Season I, and the crate is yours: 5 pieces of the Colosseum for Customise\./);
  for (const id of PP_CRATES[2].ids) assert.ok(d.innerHTML.includes(`data-fig="${id}"`), id);
  assert.ok(d.innerHTML.includes('the thraex’s small shield, for your arms') && d.innerHTML.includes('your border as the marble wall of the arena'), 'each with what it is');
  assert.match(d.innerHTML, /class="prc-big open"/, 'still, under Reduce motion');
  assert.ok(!/And the Victor’s own/.test(d.innerHTML));
  /* Escape */
  doc.listeners.keydown.forEach(f => f({ key: 'Escape' })); assert.equal(doc.getElementById('prc-dlg'), null);
  /* an opened crate shows its pieces again, and opens nothing more */
  p.click('crate', { g: '1' }); assert.deepEqual(p.opened, [3]);
  assert.match(doc.getElementById('prc-dlg').innerHTML, /Yours for reaching Parchment in Season I: 4 pieces/);
  p.click('crate-go'); assert.equal(doc.getElementById('prc-dlg'), null); assert.deepEqual(p.went, ['customise']);
});

test('the Victor’s crate: the Victor’s cards, the laurel and the obsidian achievement; and the Card Studio’s Victor’s pieces', () => {
  const p = page(st(1, { c1: 7, top: 7, s: 2110, g: 7, gn: 'Porphyry', lv: PP_VICTOR }), { ppc: 47 });
  p.click('crate', { g: '7' });
  const h = doc.getElementById('prc-dlg').innerHTML;
  assert.match(h, /And the Victor’s own/); assert.match(h, /Victor of the First Games<\/b><small>Obsidian achievement · 500 prestige/);
  assert.match(h, /beside your name in every match and in the Par Pari chat/); assert.match(h, /data-prp="crate-studio"/);
  p.click('crate-studio'); assert.equal(p.PRP.studio, true);
  const s = p.m.view();
  assert.ok(!/class="prp-opt[^"]* lock" data-prp="cd" data-k="b" data-v="arena"/.test(s), 'the Colosseum back is the Victor’s to keep');
  const q = page(st(1, { c1: 6, top: 7, s: 2110 }), { ppc: 47 }); q.PRP.studio = true;
  const s2 = q.m.view();
  assert.match(s2, /class="prp-opt lock" data-prp="cd" data-k="b" data-v="arena"[^>]*title="The Colosseum · Season I Victor"/, 'locked for a nation that reached Porphyry another way');
  assert.match(s2, /in Season I: the Victor’s 4 pieces/);
});

test('after a match: a crate waiting is said, with a button to it; and the laurel beside a Victor’s name', () => {
  const p = page(st(1, { c1: 3 }), { ppc: 1 });
  const hand = P.ppHand(7), c = hand.map((id, i) => ({ c: id, by: i < 2 ? 'a' : i === 4 ? 'lot' : 'b', va: 60, vb: 40, w: 'a' }));
  p.PRP.match = { id: 'm1', w: 7, t: S1, pl: ['u1', 'u2'], c, sa: 5, sb: 0, win: 'a', A: { u: 'u1', nm: 'Aland', rg: 'meridian', s: 895, d: 24, g: 3, gn: 'Bronze III', up: 1 },
    B: { u: 'u2', nm: 'Bland', rg: 'meridian', s: 900, d: -9, g: 3, gn: 'Bronze III', v: 1 } };
  p.PRP.mine = 'a'; p.PRP.show = 99;
  const h = p.m.view();
  assert.match(h, /<p class="prc-wait">2 Season I crates are waiting for you\. <button type="button" class="btn small" data-prp="crate" data-g="2">Open the first<\/button><\/p>/);
  assert.match(h, /Bland<span class="prc-laurel" role="img" aria-label="Victor of the First Games"/, 'the laurel beside the Victor');
  assert.ok(!/Aland<span class="prc-laurel"/.test(h));
});
