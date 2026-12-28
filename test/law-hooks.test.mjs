// The hooks of laws (docs/server-pages.md, Hooks: keep, keepMd), in the game and on the server (functions/step-picks.js).   node --test test/law-hooks.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../functions/server-steps-core.js';
import { lawPick } from '../functions/step-picks.js';
import { gameSource } from '../game/source.mjs';
import { STEPS } from './lib-server-pages.mjs';

const src = gameSource(), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const part = readFileSync(new URL('../game/parts/js/2026-12-27-law-hooks.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n'), D = 864e5, T0 = Date.UTC(2029, 4, 1), same = (a, b, m) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b, m);

/* ── the server ── */
const RULES = { ...STEPS, steps: { ...STEPS.steps, a1: { ...STEPS.steps.a1, fx: { keep: 0.5, keepMd: 0.1 }, use: { every: 365 * D, kind: 'law', as: 'keep', not: ['lowMorale'] } } } };
test('the server keeps one of the nation’s own laws, and waits before another', () => {
  assert.equal(C.stRulesErr(RULES), ''); const bad = u => C.stRulesErr({ ...RULES, steps: { ...RULES.steps, a1: { ...RULES.steps.a1, use: u } } });
  for (const u of [{ kind: 'law', as: 'keep', not: 'x' }, { kind: 'law', as: 'keep', not: [5] }, { kind: 'flag', as: 'keep', not: ['hats'] }]) assert.match(bad(u), /no law/, JSON.stringify(u));
  const st = { ...C.stClean(null, 1), f: 1, d: { a1: 5 } }, n = { policies: { hats: true, lowMorale: true, farmSubsidies: true, gone: false } }, pick = c => lawPick(RULES, st, 'a1', c, n);
  assert.deepEqual(pick('hats'), { p: 'hats' }); for (const c of [null, 5, '', 'a b', '__proto__', 'lowMorale', { k: 'hats' }]) assert.equal(pick(c).why, 'choice', JSON.stringify(c));
  for (const c of ['monarchy', 'gone', 'constructor', 'toString']) assert.equal(pick(c).why, 'law', c); assert.equal(lawPick(RULES, st, 'a1', 'hats', null).why, 'law');
  assert.equal(C.stUse(RULES, st, 'a1', 'hats', T0), ''); assert.equal(pick('hats').why, 'choice', 'the same again is no change'); assert.equal(C.stUse(RULES, st, 'a1', 'farmSubsidies', T0 + 364 * D), 'wait'); assert.equal(C.stUse(RULES, st, 'a1', 'farmSubsidies', T0 + 365 * D), '');
  assert.deepEqual(C.stMark(RULES, st, {}).c, { keep: 'farmSubsidies' });
});

/* ── the game ── */
function game() {
  const ctx = { Math, Object, Array, Number, JSON, String, Set, Map, isFinite, console, Date };
  vm.createContext(ctx);
  vm.runInContext(`
    var clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;'),REG={id:'meridian'},S={nation:null},BUDGET=[],STATS={},drawn=0,render=()=>{drawn++;};
    var sxN=(n,h)=>n&&n.sx&&n.sx.f&&n.sx.f[h]||0,sxC=(n,h)=>n&&n.sx&&n.sx.c?n.sx.c[h]:undefined,sxW=(n,h)=>n&&n.sx&&n.sx.w&&n.sx.w[h]||{};
    var POLICIES={farmSubsidies:['Farm Subsidies','Food +15%.'],organicFarming:['Organic Farming','x'],researchTenure:['Research Tenure Act','Research Credits +5%.'],scienceAusterity:['Science Austerity Act','x'],enhancedSport:['Enhanced Sport','x'],sportsAcademy:['National Sports Academy','x'],hats:['Hats','Everyone wears one.'],noHats:['No Hats','x'],monarchy:['Monarchy','x'],directDemocracy:['Direct Democracy','x'],tax:['Wealth Tax','x']};
    var RES_POL={farmSubsidies:{food:1.15},organicFarming:{food:0.85}},POLICY_CONFLICTS=[['hats','noHats'],['farmSubsidies','organicFarming'],['monarchy','directDemocracy'],['noHats','tax']];
    var conflictsOf=pk=>{const out=[];for(const [a,b] of POLICY_CONFLICTS){if(a===pk)out.push(b);else if(b===pk)out.push(a);}return out;};
    var MONARCH_PRE=['Kingdom'],REPUBLIC_PRE=['Republic'],crowned=[],setMonarchy=(n,on)=>{crowned.push(on);},gcAdvance=()=>{},pdBoost=()=>{},normBudget=()=>{},blkApply=()=>{},cabEffect=()=>{},succeed=()=>{},wbOf=()=>0,pdAdd=()=>{},PD_OVER=1;
    var ASM_CATS={hatlaw:{p:'hats'},farm:{p:'farmSubsidies'}},COMMIT_HOOKS=[()=>['later']],RL=[['noHats',1,'d'],['tax',2,'e']],govRate=2,mdRate=()=>govRate,repealed=[],repealCtl=k=>'<button>'+k+'</button>',repealPolicy=k=>{repealed.push(k);},gvRecent=()=>RL.slice(),gmbOdds=()=>'',window={};
    var gvPolCard=(n,k)=>'<div class="pol" id="pol-'+k+'"><b>'+POLICIES[k][0]+'</b><span>'+POLICIES[k][1]+'</span><span class="gv-src">since</span>'+repealCtl(k)+'</div>',resName=r=>r[0].toUpperCase()+r.slice(1),NB_BOOST={},WAR_POLICIES=[];
    ${cut('function lawX(n,k)', 'function pickIssue(n)')}
    ${cut('function gvPolFx(k,n)', 'function gvPolCard(n,k)')}
    ${cut('function lawsEnded(n,e)', '/* the law enacted alongside')}
    ${part.replace(/^const /gm, 'var ')}`, ctx);
  return ctx;
}
const G = game(), nation = (keep, policies, o = {}) => ({ name: 'Ourland', s: {}, budget: {}, pretitle: 'Republic', policies: Object.fromEntries(policies.map(k => [k, true])), ...(keep ? { sx: { f: { keep: 0.5, keepMd: 0.1 }, c: { keep }, w: { keep: { n: 'Kept in clay', o: '{LAW} is kept in clay.' } } } } : {}), ...o });
const held = n => Object.keys(n.policies).sort().join();

test('what an answer would do to it is left out, and the rest goes ahead', () => {
  let n = nation('hats', ['hats', 'tax']); G.applyEffects(n, { p: { hats: 0, farmSubsidies: 1 } }); assert.equal(held(n), 'farmSubsidies,hats,tax');
  n = nation('hats', ['hats', 'tax']); G.applyEffects(n, { p: { noHats: 1, monarchy: 1 } }); assert.equal(held(n), 'hats,monarchy,tax', 'a law that cannot stand beside it does not come, nor end what it would have ended');
  n = nation('', ['hats', 'tax']); G.applyEffects(n, { p: { noHats: 1 } }); assert.equal(held(n), 'noHats', 'for everybody else it is as it was');
  n = nation('directDemocracy', ['directDemocracy']); G.crowned.length = 0; G.applyEffects(n, { pre: 'Kingdom' }); assert.equal(held(n), 'directDemocracy'); assert.equal(G.crowned.length, 0, 'nor a crown');
  const e = { p: { hats: 0 }, x: 1 }; n = nation('hats', ['hats']); G.applyEffects(n, e); assert.deepEqual(e, { p: { hats: 0 }, x: 1 }, 'the edict itself is left as it is');
  assert.equal(G.lwHold(n, undefined), undefined); const f = { p: { tax: 1 } }; assert.equal(G.lwHold(n, f), f, 'an answer that has nothing to do with it');
});
test('the desk says so, and no longer that the law would end', () => {
  const n = nation('hats', ['hats', 'tax']); same(G.lawsEnded(n, { p: { hats: 0 } }), []); same(G.lawsEnded(n, { p: { noHats: 1 } }), []); same(G.lawsEnded(n, { p: { tax: 0 } }), [{ k: 'tax', by: '' }]);
  same(G.lawsEnded(nation('', ['hats']), { p: { noHats: 1 } }), [{ k: 'hats', by: 'noHats' }]);
  assert.match(G.gmbOdds({ e: { p: { hats: 0 } } }, n), /Hats is kept in clay\./); assert.equal(G.gmbOdds({ e: { p: { tax: 0 } } }, n), ''); assert.equal(G.gmbOdds({ e: { p: { hats: 0 } } }, nation('', ['hats'])), '');
});
test('nor a decree, nor one brought back; and a record that lost it has it again', () => {
  const n = nation('hats', ['hats', 'tax']); G.S.nation = n; assert.equal(G.repealCtl('hats'), ''); assert.match(G.repealCtl('tax'), /tax/); G.repealPolicy('hats'); G.repealPolicy('tax'); same(G.repealed, ['tax']);
  same(G.gvRecent(n, 5).map(r => r[0]), ['tax'], 'its rival cannot be brought back'); same(G.gvRecent(nation('', []), 5).map(r => r[0]), ['noHats', 'tax']);
  const m = nation('hats', ['noHats', 'tax']); G.COMMIT_HOOKS[0](m, null); assert.equal(held(m), 'hats,tax'); const k = nation('', ['noHats']); G.COMMIT_HOOKS[0](k, null); assert.equal(held(k), 'noHats');
  same(G.COMMIT_HOOKS[1](), ['later'], 'it comes before the hooks that look at which laws went'); G.S.nation = null;
});
test('the figures of LW_UP, and the mandate for the others', () => {
  const n = nation('farmSubsidies', ['farmSubsidies', 'organicFarming', 'hats']); assert.deepEqual([G.lawRes(n, 'farmSubsidies', 'food'), G.lawRes(n, 'organicFarming', 'food'), G.lawRes(null, 'farmSubsidies', 'food')], [1.225, 0.85, 1.15]);
  assert.equal(G.gvPolFx('farmSubsidies', n), 'Changes output: Food +22.5%.'); assert.equal(G.gvPolFx('farmSubsidies'), 'Changes output: Food +15%.'); assert.equal(G.mdRate(n), 2);
  assert.equal(G.mdRate(nation('hats', ['hats'])), 2.2); assert.equal(G.mdRate(nation('hats', [])), 2, 'only while it stands'); assert.equal(G.mdRate(nation('', ['hats'])), 2);
  assert.equal(G.gvPolFx('researchTenure', nation('researchTenure', ['researchTenure'])), 'Research Credits +7.5%.'); assert.equal(G.gvPolFx('enhancedSport', nation('enhancedSport', ['enhancedSport'])), 'Scores at the Meridian Games +15%.'); assert.match(G.gvPolFx('sportsAcademy', nation('sportsAcademy', ['sportsAcademy'])), /^12 more/);
  assert.equal(G.LW_UP.size, 10); const P = cut('const POLICIES = {', '\n};'); for (const k of G.LW_UP) assert.ok(P.includes(k + ':'), k + ' is a law of the game');
});
test('its card on the Government page, with no button to repeal it', () => {
  const n = nation('hats', ['hats', 'tax']); G.S.nation = n; const h = G.gvPolCard(n, 'hats'); assert.match(h, /class="pol lw-pol" id="pol-hats"/); assert.match(h, /Kept in clay/); assert.match(h, /mandate refills 10% faster/); assert.doesNotMatch(h, /<button/);
  assert.doesNotMatch(G.gvPolCard(n, 'tax'), /lw-/); G.S.nation = null;
});
test('which laws a page may offer, and which the Assembly made', () => {
  const f = (cat, o) => ({ k: 'x', r: 'meridian', cat, g: 1, ...o }), n = nation('hats', ['hats', 'farmSubsidies', 'tax'], { asm: { f: [f('farm', { pn: 'law' })] } });
  same(G.lwList(n).map(x => [x.k, x.up, x.asm, x.kept]), [['farmSubsidies', 1, true, false], ['hats', 0, false, true], ['tax', 0, false, false]]);
  assert.equal(G.lwAsm(nation('', ['hats'], { asm: { f: [f('hatlaw', { pn: 'had' })] } }), 'hats'), false, 'the nation had it before'); assert.equal(G.lwAsm(nation('', ['hats'], { asm: { f: [f('hatlaw')] } }), 'hats'), true, 'an old entry, and nothing else says where it came from');
  assert.equal(G.lwAsm(nation('', ['hats'], { pso: { hats: [1, 'some-edict'] }, asm: { f: [f('hatlaw')] } }), 'hats'), false); assert.equal(G.lwAsm(nation('', ['hats'], { asm: { f: [f('hatlaw', { pn: 'law', r: 'frostmarch' })] } }), 'hats'), false); assert.equal(G.lwAsm(nation('', ['hats']), 'hats'), false);
});
test('every place that works out a law’s figure asks how strongly it works', () => {
  const uses = [...src.matchAll(/RES_POL\[[a-z]\]\[[a-z]+\]/g)].map(m => src.slice(src.lastIndexOf('\n', m.index) + 1, src.indexOf('\n', m.index)));
  for (const l of new Set(uses)) assert.ok(/lawRes\(/.test(l), l.trim().slice(0, 160)); assert.doesNotMatch(src, /RES_POL\[k\]\.food;/);
  assert.match(src, /v\+=8\*lawX\(n,'sportsAcademy'\)/); assert.match(src, /v\*=1\+\.1\*lawX\(n,'enhancedSport'\)/); assert.match(src, /L\.c\*lawX\(n,k\)/);
});
