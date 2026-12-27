// A stand-in pack of pages kept on the server (docs/server-pages.md), with invented words, for the tests here. The real
// one is not in this repository. standIn({...}) is the pack's text, as the portal sends it.
import { randomUUID } from 'node:crypto';
import { RS_N, rsBits, rsHas } from '../functions/research-rules.js';

const page = (k, body) => `(window.EdictumLazy||(window.EdictumLazy={}))['sp-${k}']=function(G){'use strict';${body}};\n`;
export function standInPack({ ready = true, label = 'Stand-in', mark = randomUUID(), pics = 0, rules = {}, near = { a1: { n: 'Step A1' } } } = {}) {
  return { fmt: 1, ready, label, rules: { note: 'stand-in', ...rules }, near,
    parts: { core: page('core', `return {mark:'${mark}'};`), page: page('page', `return {view:o=>'<p id="sp-stand">Step A1, '+(o.look?'looked at':'opened')+' ${mark}</p>'};`), pics: page('pics', `return {a:'${'x'.repeat(pics)}'};`) } };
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
