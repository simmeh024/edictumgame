// A spy's border survey marks the surveyed nation's weakest hex on the map for six hours (a masterstroke marks it too).
// The mark was drawn for all six hours whoever held the hex, so once the spy's own army took it, and kept it when that
// nation's capital fell, the crosshair stood on the spy's own land as if it were a target (VIT-3WAHJ: "I can actually
// attack my own territory"). The mark now stands only while the nation surveyed holds the hex, the same rule by which
// the survey's 25% counts in a battle (intelEffects). Checked here with the game's own two functions cut from its source.
// Run with: npm run test:fx
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const SEC = cut('function intelEffects(tid,cell){', '/* the foreign office page */');
const H = 3600000, NOW = Date.UTC(2026, 11, 16, 12);

/* a strip of six hexes: 0 and 1 are the spy's, 2 to 5 the neighbour's, unless a case says otherwise */
const terr = (owner, ids = ['me', 'npc-vellmark', 'npc-ostra']) => ({ byId: Object.fromEntries(ids.map((id, i) => [id, i])), owner: Int32Array.from(owner) });
const survey = (c, o = {}) => ({ t: NOW - H, tg: 'npc-vellmark', tn: 'Vellmark', r: 11, m: 0, k: 'survey', c, u: NOW + 5 * H, ...o });

function load(intel, T) {
  const ctx = { Date: { now: () => NOW }, S: { nation: { intel } }, territory: () => T, fmtTime: t => String(t) };
  vm.createContext(ctx);
  vm.runInContext(SEC, ctx);
  return ctx;
}

test('the mark stands on the surveyed hex while the nation surveyed holds it, and counts in the battle', () => {
  const T = terr([0, 0, 1, 1, 1, 1]), G = load([survey(3)], T);
  assert.deepEqual(G.activeSurveys(T).map(r => r.c), [3]);
  assert.deepEqual(G.activeSurveys().map(r => r.c), [3], 'the game’s own territory when the map passes none');
  assert.equal(G.intelEffects('npc-vellmark', 3).att, 1.25);
});

test('a surveyed hex the spy’s army took is no target: no mark on the spy’s own land', () => {
  const T = terr([0, 0, 1, 0, 1, 1]), G = load([survey(3)], T);
  assert.deepEqual(G.activeSurveys(T), []);
});

test('once the nation surveyed has fallen, its hexes carry no mark, whoever holds them now', () => {
  /* the spoils: the hex the spy took stays the spy's; the rest of the fallen nation's land is free (-1) */
  const T = terr([0, 0, -1, 0, -1, -1], ['me', 'npc-ostra']), G = load([survey(3), survey(4, { t: NOW - 2 * H })], T);
  assert.deepEqual(G.activeSurveys(T), []);
});

test('a hex a third nation took is not the surveyed nation’s weak point either', () => {
  const T = terr([0, 0, 1, 2, 1, 1]), G = load([survey(3)], T);
  assert.deepEqual(G.activeSurveys(T), []);
  assert.equal(G.intelEffects('npc-ostra', 3).att, 1, 'and the 25% does not follow the hex to its new holder');
});

test('a masterstroke marks its hex by the same rule; other reports and old surveys mark nothing', () => {
  const T = terr([0, 0, 1, 1, 1, 1]);
  const intel = [survey(2, { k: 'master', u: NOW + 2 * H }), survey(3, { k: 'master', tg: 'npc-ostra' }), survey(4, { u: NOW - 1 }), survey(5, { k: 'sabotage' }), survey(-1)];
  assert.deepEqual(load(intel, T).activeSurveys(T).map(r => r.c), [2]);
  assert.deepEqual(load([], T).activeSurveys(T), []);
});

test('the map draws the marks from the territory it is drawing', () => {
  assert.ok(src.includes("if(kind!=='found'&&kind!=='atlas')for(const r of activeSurveys(T)){"));
});
