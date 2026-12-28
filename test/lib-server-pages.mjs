// A stand-in pack of pages kept on the server (docs/server-pages.md), with invented words, for the tests here. The real
// one is not in this repository. standIn({...}) is the pack's text, as the portal sends it.
import { randomUUID } from 'node:crypto';
import { RS_N, rsBits, rsHas } from '../functions/research-rules.js';

const H = 3600000;
/* its steps: two tracks, one of each kind of step (functions/server-steps-core.js) */
export const STEPS = { ahead: 2, tracks: { a: ['a1', 'a2', 'a3', 'a4'], b: ['b1', 'b2', 'b3'] }, steps: {
  a1: { rc: 100, m: [50, 20, 10], ms: H, fx: { testOne: 5 } }, a2: { rc: 200, m: [60, 30, 30], ms: H, fx: { testOne: 1, testTwo: 0.1 } }, a3: { rc: 300, ms: 2 * H, use: { every: 24 * H } },
  a4: { rc: 40, m: [5, 5, 5], ms: H / 2, parts: 3, last: 1, fx: { testTwo: 0.2 } },
  b1: { rc: 70, ms: H, first: 1 }, b2: { rc: 80, ms: H, fx: { testUp: 0.2 }, use: { every: 48 * H, kind: 'track', as: 'testUp' } }, b3: { rc: 90, add: 15, again: 1, ms: H, last: 1 } } };
/* the same with two that stand on the map (docs/region-marks.md): one goes where its nation goes, one stays and is built in parts */
export const MARKS = { ...STEPS, steps: { ...STEPS.steps, a3: { rc: 300, ms: 2 * H, mark: 1, fx: { testMark: 1 }, use: { kind: 'hex', as: 'testMark' } },
  a4: { ...STEPS.steps.a4, mark: 'stay', use: { kind: 'hex', as: 'testStay', early: 1 } } } };
export const MARK_NEAR = { testMark: { m: { n: 'The Test Mark', e: 'A mark of {NATION}', t: 'It stands here since {DATE}.', a: { k: 1, d: [['M-40 40h80v-80h-80Z', { f: ['#336', '#99c'], s: '#000' }]] } } },
  testStay: { m: { n: '{NAME}', e: 'Part {N}', no: 'Nothing else is built here.', a: { d: [['M0 0h1', {}], ['M0 1h1', {}, 2], ['M0 2h1', {}, 3], ['M0 3h1', {}, 0, 2]], by: { ring: [['M9 9h9', {}]], star: [['M8 8h8', {}]] } } } } };
/* and with what a mark and a step may do besides: others add to one, one asks a look and a name first, and one sets a time for the
   whole region */
export const TIMES = { ...MARKS, steps: { ...MARKS.steps, a3: { ...MARKS.steps.a3, use: { kind: 'hex', as: 'testMark', every: 90 * 24 * H }, adds: { to: 'cheer', at: [[2, 1], [3, 2]], days: 7 } },
  a4: { ...MARKS.steps.a4, fx: { cheer2: 3 }, use: { kind: 'hex', as: 'testStay', early: 1, must: 1, sh: ['ring', 'star'], nm: [3, 20] } },
  b2: { rc: 80, ms: H, fx: { testSky: 2 }, use: { every: 30 * 24 * H, kind: 'span', as: 'testSky', over: 24 * H } } } };
export const TIME_NEAR = { ...MARK_NEAR, testStay: { m: { ...MARK_NEAR.testStay.m, l: { h: 'What stands', of: 3 } } }, testSky: { m: { n: 'A good day', h: '{NATION} gives a day', c: [['#336699', '#99ccff']] } } };
const page = (k, body) => `(window.EdictumLazy||(window.EdictumLazy={}))['sp-${k}']=function(G){'use strict';${body}};\n`;
export function standInPack({ ready = true, label = 'Stand-in', mark = randomUUID(), pics = 0, core = '', rules = {}, near = { a1: { n: 'Step A1' } } } = {}) {
  return { fmt: 1, ready, label, rules: { ...STEPS, ...rules }, near,
    parts: { core: page('core', core || `return {mark:'${mark}'};`), page: page('page', `return {view:o=>'<p id="sp-stand">Step A1, '+(o.look?'looked at':'opened')+' ${mark}</p>'};`), pics: page('pics', `return {a:'${'x'.repeat(pics)}'};`) } };
}
export const standIn = o => JSON.stringify(standInPack(o));
/* every technology, as the record keeps them, less the ones named */
export function wholeBits(...less) {
  const b = Buffer.alloc(RS_N / 8, 255);
  for (const i of less) b[i >> 3] &= ~(rsBit(i));
  return { k: b.subarray(0, 45).toString('base64url'), k2: b.subarray(45).toString('base64url') };
}
/* the bit of technology i in its byte, found from the server's own reader rather than written down twice */
function rsBit(i) {
  for (let m = 1; m < 256; m <<= 1) { const b = Buffer.alloc(RS_N / 8); b[i >> 3] = m; if (rsHas(rsBits(b.subarray(0, 45).toString('base64url'), b.subarray(45).toString('base64url')), i)) return m; }
  throw new Error('no bit for technology ' + i);
}
export const wholeNation = (o = {}, ...less) => ({ reg: 'meridian', name: 'Wholeland', pop: 10, nrp: { a: 1, i: 1000, st: 5, l: 8, re: 300000, rs: 299900, c: 5, ...wholeBits(...less) }, ...o });
