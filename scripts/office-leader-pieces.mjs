#!/usr/bin/env node
/* The Office's leader from above (/office/leader-core.json, /office/leader-<ink>.json; ofcLeadBody in
   game/parts/js/1130-economic-sanctions.js): the portrait pieces the first drawings (4 December 2026) did not have.
   - the five headwear and the two details added since (paper crown, ushanka, Corinthian helmet, pilos cap,
     forget-me-not crown; knitted scarf, pinned cloak) and the ten of each row of 19 December 2026 (portraits: ten more
     of everything, game/parts/js/2026-12-19-portrait-ten.js): skin colours s9-18, hair h26-35 and facial hair e10-19
     in each of the three hair colours, headwear w26-49 (41: the Retro Pack's headphones, 42 and 43: the Medieval
     Pack's mail coif and oak-leaf crown, 44: the Floating World Pack's sedge hat, 45: the State Banquet Pack's chef's hat, 46 to
     48: the Club's for Porphyry in Par Pari, 49: the Stained Glass Pack's borrowed halo), details x19-36 (31: the Saga Pack's wolf-fur cloak, 32: the Retro
     Pack's wide sunglasses, 33: the Nation Identity Card Pack's lanyard and pass, 34: the
     Floating World Pack's fox mask, 35: the State Banquet Pack's napkin, 36: the
     Stained Glass Pack's rose-tinted spectacles) and dress d26-35 in every ink;
   - the sixty-four of portraits of state, round two (31 December 2026): hair h36-40, headwear w50-71, details x37-55 (37: the Signature Set's pen in the pocket) and dress
     d36-54, drawn in scripts/office-leader-pieces-two.mjs;
   - the Once Upon a Nation Pack's headwear w72 and w73 and detail x56 (9 January 2027);
   - the clothes of the ten new inks (vermilion ... silver): every clothes colour of the older ink files is a straight
     line of the ink's own colour (OFC_INKS) in each of red, green and blue, so the older dress of a new ink is the gold
     file's with each of its colours worked out from the ten older inks; the skin colours are worked out the same way
     from the nine older ones.
   Run it again after a change: each list is cut back to its first drawings' length before the new pieces go on.
     node scripts/office-leader-pieces.mjs            (writes src/office/leader-*.json)
     node scripts/office-leader-pieces.mjs --check    (fails if the files are not what it would write) */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import drawTwo, { TWO } from './office-leader-pieces-two.mjs';
const DIR = new URL('../src/office/', import.meta.url);
const CHECK = process.argv.includes('--check');
/* the ink's clothes colour: the older ten as in OFC_INKS, the new ten as their ink (--pti-*) */
const OLD_INKS = { gold: '#2b4a85', claret: '#8a2d3b', navy: '#24396b', forest: '#2f6b4a', violet: '#5b3f8e', slate: '#46505c', copper: '#9a4e22', jade: '#2e7d6b', tyrian: '#6e2350', holo: '#3c7fa8' };
const NEW_INKS = { vermilion: '#b0381f', rose: '#a63862', saffron: '#9f5f08', olive: '#5d681a', turquoise: '#0d708c', cobalt: '#2450b0', indigo: '#3a2f8c', sepia: '#6a4527', irongall: '#2d2834', silver: '#67717c' };
/* the portrait's skin colours (PT_SKIN), the office's own default first; and the ten of 19 December (PT10_SKIN) */
const OLD_SKIN = ['#dcb48e', '#f3dccb', '#eac4a4', '#deae88', '#d29b6a', '#bf9a6b', '#a77349', '#87532f', '#5c3722'];
const NEW_SKIN = ['#f7e6dc', '#f0c9bd', '#f2e2c6', '#f0c39b', '#dcc0a0', '#d9a35c', '#b98351', '#9a6a3c', '#6e3b26', '#452a1e'];
const BASE = { s: 9, h: 26, e: 10, w: 26, x: 19, d: 26 };

const read = f => readFileSync(new URL(f, DIR), 'utf8');
const RE = /#[0-9a-fA-F]{6}\b/g;
const rgb = h => [1, 3, 5].map(j => parseInt(h.slice(j, j + 2), 16));
const hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => v + (B[i] - v) * t)); };
const shade = (a, k) => hex(rgb(a).map(v => v * k));
const f1 = v => String(Math.round(v * 10) / 10);
/* a colour of a family worked out as a straight line of the family's own colour, from examples [[own, colour]] */
function line(ex) {
  const out = [0, 1, 2].map(ch => { const X = ex.map(e => rgb(e[0])[ch]), Y = ex.map(e => rgb(e[1])[ch]), mx = X.reduce((a, b) => a + b) / X.length, my = Y.reduce((a, b) => a + b) / Y.length;
    let sxy = 0, sxx = 0; X.forEach((x, q) => { sxy += (x - mx) * (Y[q] - my); sxx += (x - mx) ** 2; }); const a = sxx ? sxy / sxx : 0; return [a, my - a * mx]; });
  return own => hex(rgb(own).map((v, ch) => out[ch][0] * v + out[ch][1]));
}
/* a family's drawings (one per own colour, alike but for their colours) as one drawing for any own colour */
function family(strs, owns) {
  const norm = s => s.replace(RE, '#C').replace(/\bol\d+\b/g, 'ID');
  if (new Set(strs.map(norm)).size > 1) throw new Error('the drawings differ in more than their colours');
  const cols = strs.map(s => s.match(RE) || []), n = cols[0].length;
  const fns = []; for (let j = 0; j < n; j++) { const v = cols.map(c => c[j].toLowerCase()); fns.push(new Set(v).size === 1 ? () => v[0] : line(owns.map((o, q) => [o, v[q]]))); }
  return own => { let j = 0; return strs[0].replace(RE, () => fns[j++](own)); };
}

/* ── the pieces' helpers ── */
let gid = 0; const id = () => 'olp' + (++gid);
const rad = (stops, o) => { const k = id(); return [k, `<defs><radialGradient id="${k}" cx="${(o && o.cx) || 0.42}" cy="${(o && o.cy) || 0.38}" r="${(o && o.r) || 0.7}">${stops.map(([t, c]) => `<stop offset="${t}" stop-color="${c}"/>`).join('')}</radialGradient></defs>`]; };
const sh = s => `<g filter="url(#sh2)"><g transform="translate(0 0)">${s}</g></g>`;
const str = (d, c, w, o) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${o != null ? ` opacity="${o}"` : ''}/>`;
const P = (d, c, extra) => `<path d="${d}" fill="${c}"${extra || ''}/>`;
const C = (x, y, r, c, extra) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${c}"${extra || ''}/>`;
const E = (x, y, rx, ry, c, extra) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${rx}" ry="${ry}" fill="${c}"${extra || ''}/>`;
const rng = seed => { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909), s ^= s >>> 16) >>> 0) / 4294967296; };
const inE = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
const spiral = (x, y, r0, t) => { let d = ''; const N = Math.round(t * 12); for (let i = 0; i <= N; i++) { const u = i / N, a = u * t * 6.2832, r = r0 * (1 - u * .8); d += (i ? 'L' : 'M') + f1(x + r * Math.cos(a)) + ' ' + f1(y + r * Math.sin(a)); } return d; };

/* hair colours as the first drawings have them */
const HC = {
  dark: { m: '#30241a', lo: '#261c14', hi: '#5d544c', st: '#7e7771', ol: '#211912' },
  early: { m: '#706860', lo: '#59534c', hi: '#8f8982', st: '#a6a19c', ol: '#4e4843' },
  grey: { m: '#c2beb6', lo: '#9b9891', hi: '#cfccc6', st: '#d9d6d1', ol: '#87857f' },
};
const dome = (c, cx, cy, rx, ry) => { const [k, d] = rad([[0, c.hi], [0.7, c.m], [1, c.lo]]); return d + E(cx, cy, rx, ry, `url(#${k})`); };
const sheen = c => E(-3, -3, 5, 3, c.st, ' opacity=".35"');
const dots = (seed, n, test, r, c, o) => { const R = rng(seed); let s = ''; for (let i = 0; i < n; i++) { const x = -14 + R() * 28, y = -14 + R() * 28; if (test(x, y)) s += C(x, y, r, c, ` opacity="${o}"`); } return s; };

/* ── hair, h26-35, from above (the face toward +y) ── */
function hair(i, c) {
  if (i === 26) return E(0, 0.8, 10.9, 10.2, c.m, ' opacity=".78"') + dots(26, 260, (x, y) => inE(x, y, 0, 0.8, 10.4, 9.7), 0.32, c.lo, .55) + E(-2.6, -2.6, 4, 2.6, c.st, ' opacity=".18"');
  if (i === 27) return dome(c, 0, -0.2, 11.8, 10.8) + P('M-9.6 3.4Q-8.4 9.6 -4.2 10.8Q-5.4 7.6 -4.8 5.2Q-2.6 10.4 1.4 11.2Q0 8 0.4 5.6Q3 9.6 6.6 9.8Q4.6 7.4 4.6 4.6Q7 6.4 9.6 5.6Q8 3 8.6 1Z', c.m)
    + str('M-7 -6Q-6 1 -5.2 8.6', c.st, .7, .5) + str('M-1 -8Q-1 1 -0.6 9.4', c.st, .7, .5) + str('M5 -7Q5 1 5.4 8', c.st, .7, .5) + sheen(c);
  if (i === 28) { let s = E(0, 0.6, 11, 10.4, c.m) + str('M-11 0.4H11M0 -9.8V10.8M-8.6 -6.4L8.6 6.6M-8.6 6.6L8.6 -6.4', c.lo, .5, .7);
    for (const [x, y] of [[-5.4, -5], [0.4, -7.2], [6, -4.4], [-6.4, 2.4], [0, -0.4], [6.4, 2.6], [-2.6, 6.8], [3.6, 6.8]]) { const [k, d] = rad([[0, c.hi], [0.75, c.m], [1, c.lo]]); s += d + C(x, y, 2.6, `url(#${k})`, ` stroke="${c.ol}" stroke-width=".4"`) + str(spiral(x, y, 2, 1.6), c.st, .45, .6); }
    return s; }
  if (i === 29) { let s = ''; const coil = (x, y, r) => { const [k, d] = rad([[0, c.hi], [0.7, c.m], [1, c.lo]]); return d + C(x, y, r, `url(#${k})`, ` stroke="${c.ol}" stroke-width=".35"`) + str(spiral(x, y, r * .78, 1.5), c.st, .4, .6); };
    for (let a = 130; a <= 410; a += 20) { const t = a * Math.PI / 180; s += coil(14.4 * Math.cos(t), -2 + 13.6 * Math.sin(t) - 2.4, 2.4); }
    s += dome(c, 0, 0, 12.2, 11); for (let a = 150; a <= 390; a += 24) { const t = a * Math.PI / 180; s += coil(12 * Math.cos(t), 11 * Math.sin(t) - .4, 2.1); }
    return s + str('M-6 -7Q-3 -1 -4 6M2 -9Q1 -2 2 6', c.st, .7, .45) + sheen(c); }
  if (i === 30) { let s = dome(c, 0, -0.6, 11.6, 10.8); for (const x of [-8.4, -5.2, -2, 1.2, 4.4, 7.6]) s += str(`M${f1(x * .74)} 9.2Q${f1(x * 1.06)} 0 ${f1(x * .92)} -10.6`, c.st, .55, .55);
    return s + E(-2.2, -1.4, 2.4, 7.4, '#ffffff', ' opacity=".2"'); }
  if (i === 31) return E(0, 0.6, 11, 10.4, c.m, ' opacity=".5"') + dots(31, 220, (x, y) => inE(x, y, 0, 0.6, 10.6, 10) && !inE(x, y, 0, -0.8, 6.8, 10.4), .3, c.lo, .5)
    + dome(c, 0, -0.8, 6.6, 10.4) + P('M-6 6Q-2 12.4 3.6 11.4Q1.6 10 1.2 7.4Z', c.m) + str('M-3.6 -8Q-3.8 0 -3 8M0 -10Q0 0 0.4 9.6M3.6 -8Q3.8 0 3.4 7', c.st, .6, .5);
  if (i === 32) { const [k, d] = rad([[0, c.hi], [0.6, c.m], [1, c.lo]], { cx: 0.44, cy: 0.42, r: 0.68 }); return d + C(0, -1.6, 13, `url(#${k})`) + C(0, -1.6, 13, 'none', ` stroke="${c.ol}" stroke-width=".5"`) + str(spiral(0, -1.6, 11.2, 2.6), c.st, .6, .5) + E(-3.6, -5.2, 4.4, 2.8, '#ffffff', ' opacity=".16"'); }
  if (i === 33) { const [k, d] = rad([[0, c.hi], [0.7, c.m], [1, c.lo]]); return d + P('M-12.6 1C-12.6 -7.2 -7 -11.8 0 -11.8C7 -11.8 12.6 -7.2 12.6 1L12.2 10.6L9.8 10.6L9.4 8.2L-9.4 8.2L-9.8 10.6L-12.2 10.6Z', `url(#${k})`)
    + str('M-9.4 8.2L9.4 8.2', c.lo, .8, .8) + str('M-9 7.4Q-9.4 -2 -6 -9M-4.4 7.6Q-4.6 -3 -2.6 -10.6M0 7.6V-11.2M4.4 7.6Q4.6 -3 2.6 -10.6M9 7.4Q9.4 -2 6 -9', c.st, .6, .5) + sheen(c); }
  if (i === 34) { let s = dome(c, 0, -0.4, 11.8, 10.8); for (const y of [-7, -3, 1, 5]) s += str(`M-10 ${y}Q-5 ${y - 2.6} 0 ${y}T10 ${y}`, c.st, .8, .55) + str(`M-10 ${y + .9}Q-5 ${y - 1.7} 0 ${y + .9}T10 ${y + .9}`, c.lo, .6, .6); return s; }
  if (i === 35) { const [k, d] = rad([[0, c.hi], [0.7, c.m], [1, c.lo]], { cx: 0.5, cy: 0.2, r: 0.8 }); const [k2, d2] = rad([[0, c.hi], [0.6, c.m], [1, c.lo]], { cx: 0.35, cy: 0.5, r: 0.8 });
    return d + P('M-12 0.6A12 10.9 0 0 1 12 0.6L11.6 6.4Q10.4 3.8 8.8 2Q7.6 -6.4 0 -7.4Q-7.6 -6.4 -8.8 2Q-10.4 3.8 -11.6 6.4Z', `url(#${k})`) + str('M-9.6 1.6Q-8 -5.6 0 -6.6Q8 -5.6 9.6 1.6', c.st, .5, .45)
      + d2 + P('M-1.6 -11.6Q0 -12.6 1.6 -11.6L1.8 1.4Q0 3.4 -1.8 1.4Z', `url(#${k2})`, ` stroke="${c.ol}" stroke-width=".35"`) + P('M-1.9 -8.4H1.9V-6.8H-1.9Z', '#f4f1ea') + str('M0 -6.4V0.8', c.st, .45, .5); }
  return '';
}
/* ── facial hair, e10-19 ── */
function beard(i, c) {
  const sx = (d, o) => str(d, c.st, .6, o == null ? .55 : o);
  if (i === 10) return P('M-7.2 13.2Q0 10.8 7.2 13.2Q7.4 16.8 5.2 17.8Q2.4 16.2 0 16.6Q-2.4 16.2 -5.2 17.8Q-7.4 16.8 -7.2 13.2Z', c.m) + sx('M-4.6 13.2L-4.4 16.2M-2 12.8L-1.8 15.8M2 12.8L1.8 15.8M4.6 13.2L4.4 16.2');
  if (i === 11) return P('M-4.4 14.8Q0 13.6 4.4 14.8Q0 14.6 -4.4 14.8Z', c.m, ` stroke="${c.m}" stroke-width=".55" stroke-linejoin="round"`);
  if (i === 12) return P('M-4.8 14.2Q0 12.8 4.8 14.2L5.2 19.2Q4.6 19.7 4 19.2L3.6 15.4Q0 14.6 -3.6 15.4L-4 19.2Q-4.6 19.7 -5.2 19.2Z', c.m) + sx('M-4.4 15L-4.6 18.6M4.4 15L4.6 18.6');
  if (i === 13) return P('M-1.2 16.3Q0 15.9 1.2 16.3L0 18.8Z', c.m);
  if (i === 14) return P('M-10.2 6Q-11 15 -5 18Q0 19.8 5 18Q11 15 10.2 6Q9.2 7 8.8 8Q9 14.4 4.4 16.4Q0 17.6 -4.4 16.4Q-9 14.4 -8.8 8Q-9.2 7 -10.2 6Z', c.m) + sx('M-9.4 10Q-8.4 15.6 -3 17.6M9.4 10Q8.4 15.6 3 17.6', .45);
  if (i === 15) return P('M-9.6 7Q-12.2 18 -6.4 24Q-4.6 27 -3.4 31Q-1.6 26.4 0 25Q1.6 26.4 3.4 31Q4.6 27 6.4 24Q12.2 18 9.6 7Q6 12.8 0 13Q-6 12.8 -9.6 7Z', c.m)
    + sx('M-6 12Q-8 20 -4.2 27M-2.6 13.4Q-3.6 21 -3 29M2.6 13.4Q3.6 21 3 29M6 12Q8 20 4.2 27', .5) + P('M-5.4 15Q0 13.2 5.4 15Q2 16.6 0 15.8Q-2 16.6 -5.4 15Z', c.lo);
  if (i === 16) { let s = P('M-9.6 7Q-11.2 14 -8 18L-8 27.2Q0 28.8 8 27.2L8 18Q11.2 14 9.6 7Q6 12.8 0 13Q-6 12.8 -9.6 7Z', c.m);
    for (const y of [18.6, 21.4, 24.2]) for (let x = -6; x <= 6.1; x += 2.4) s += str(spiral(x + (y === 21.4 ? 1.2 : 0), y, .9, 1.3), c.st, .4, .6);
    return s + P('M-5.4 15Q0 13.2 5.4 15Q7.6 14.4 8.4 12.6Q8.8 15.8 6.4 16.4Q2.4 16.6 0 15.8Q-2.4 16.6 -6.4 16.4Q-8.8 15.8 -8.4 12.6Q-7.6 14.4 -5.4 15Z', c.lo); }
  if (i === 17) return P('M-10 6.4Q-10.6 13.6 -5.4 16.8Q0 18.6 5.4 16.8Q10.6 13.6 10 6.4Q6.6 11.8 0 12.4Q-6.6 11.8 -10 6.4Z', c.m) + sx('M-6.4 11.4Q-6 14.6 -3.6 16.4M0 13.4V17.4M6.4 11.4Q6 14.6 3.6 16.4', .4) + P('M-5.2 14.8Q0 13.2 5.2 14.8Q2 16.2 0 15.6Q-2 16.2 -5.2 14.8Z', c.lo);
  if (i === 18) { let s = P('M-10.2 6Q-11 15 -5 18Q0 20 5 18Q11 15 10.2 6Q7 12 0 12.6Q-7 12 -10.2 6Z', c.m) + sx('M-7 11Q-6 15 -3 17M7 11Q6 15 3 17');
    for (let k = 0; k < 5; k++) s += E(0, 19.4 + k * 1.9, 1.7, 1.2, c.m, ` stroke="${c.ol}" stroke-width=".35" transform="rotate(${k % 2 ? 28 : -28} 0 ${f1(19.4 + k * 1.9)})"`);
    return s + C(0, 28.8, 1.2, '#d9b13c', ' stroke="#8a6618" stroke-width=".35"') + P('M-1 29.8L0 32.6L1 29.8Z', c.m); }
  if (i === 19) return str('M-10 7Q-6 13 -1.6 15.6M10 7Q6 13 1.6 15.6', c.lo, .5, .7) + P('M-1.6 15.2L1.6 15.2L1.9 24.6Q0 25.8 -1.9 24.6Z', c.m, ` stroke="${c.ol}" stroke-width=".35"`) + str('M-1.6 17.4H1.6M-1.7 19.6H1.7M-1.8 21.8H1.8M-1.8 23.8H1.8', c.st, .45, .7);
  return '';
}
/* ── headwear, w26-40 ── */
function hat(i) {
  if (i === 26) { let pts = ''; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.2832, r = k % 2 ? 11.8 : 14.6; pts += (k ? 'L' : 'M') + f1(r * Math.cos(a)) + ' ' + f1(1 + r * Math.sin(a)); }
    return sh(`<path d="${pts}ZM0 -9.6A10.6 10.6 0 1 0 0 11.6A10.6 10.6 0 1 0 0 -9.6Z" fill="#e8c84a" fill-rule="evenodd" stroke="#b08a1e" stroke-width=".4"/>` + C(0, 1, 11.2, 'none', ' stroke="#c9a227" stroke-width=".5"')); }
  if (i === 27) { const [k, d] = rad([[0, '#8a7058'], [0.7, '#5a4634'], [1, '#3e3024']]); let fz = ''; for (let q = 0; q < 40; q++) { const a = q / 40 * 6.2832, r = 13.6 + (q % 2 ? .9 : 0); fz += (q ? 'L' : 'M') + f1(r * Math.cos(a)) + ' ' + f1(1 + r * Math.sin(a)); }
    const [k2, d2] = rad([[0, '#5a4636'], [1, '#2e2219']]);
    return sh(d + `<path d="${fz}Z" fill="url(#${k})"/>` + d2 + C(0, -0.6, 9.2, `url(#${k2})`) + str('M0 -9.6V8.4M-9 -1H9', '#1e1610', .5, .6) + E(-12.6, 4, 3, 5.4, '#6b5440') + E(12.6, 4, 3, 5.4, '#6b5440') + str('M-12 -1Q0 -6 12 -1', '#3e3024', .4, .5)); }
  if (i === 28) { const [k, d] = rad([[0, '#e0b469'], [0.65, '#b07a32'], [1, '#7a4e1c']]);
    return sh(d + C(0, 0.6, 12.4, `url(#${k})`) + E(-6.4, 10.8, 3.2, 3.6, '#9a6a2a') + E(6.4, 10.8, 3.2, 3.6, '#9a6a2a') + P('M-2.4 -16.4Q0 -17.6 2.4 -16.4L2.4 10Q0 11.2 -2.4 10Z', '#a8322a')
      + str('M-1.4 -15.6V9.4M0 -16.6V10.4M1.4 -15.6V9.4', '#6e1a14', .35, .7) + C(0, 0.6, 12.4, 'none', ' stroke="#6a4216" stroke-width=".7"')); }
  if (i === 29) { const [k, d] = rad([[0, '#d0a86c'], [0.6, '#a07a44'], [1, '#6e5028']], { cx: 0.5, cy: 0.48, r: 0.55 }); let ln = ''; for (let q = 0; q < 12; q++) { const a = q / 12 * 6.2832; ln += `M0 0.6L${f1(11 * Math.cos(a))} ${f1(0.6 + 11 * Math.sin(a))}`; }
    return sh(d + C(0, 0.6, 11.6, `url(#${k})`) + str(ln, '#5a4020', .3, .35) + C(0, 0.6, 1, '#e4c48a') + C(0, 0.6, 11.6, 'none', ' stroke="#5a4020" stroke-width=".6"')); }
  if (i === 30) { let s = ''; for (let q = 0; q < 14; q++) { const a = q / 14 * 6.2832, x = 11.8 * Math.cos(a), y = 1 + 11.8 * Math.sin(a), b = a + 3.1416 / 14; s += E(11.8 * Math.cos(b), 1 + 11.8 * Math.sin(b), 1.6, .7, '#4f8a3c', ` transform="rotate(${f1(b * 180 / Math.PI + 90)} ${f1(11.8 * Math.cos(b))} ${f1(1 + 11.8 * Math.sin(b))})"`);
      for (let p = 0; p < 5; p++) { const c = p / 5 * 6.2832 + a; s += C(x + 0.95 * Math.cos(c), y + 0.95 * Math.sin(c), .75, '#6d9ee0'); } s += C(x, y, .5, '#f2d23c'); }
    return sh(s); }
  if (i === 31) { const [k, d] = rad([[0, '#c8463c'], [0.7, '#a8322a'], [1, '#7a1e18']]);
    return sh(C(0, 0.4, 11.8, '#24396b') + d + C(0, 0.2, 10.4, `url(#${k})`) + str('M0 -7.6Q2.6 -4.6 0 -1.6Q-2.6 -4.6 0 -7.6ZM-3.4 0.6Q0 -2 3.4 0.6Q0 3.2 -3.4 0.6Z', '#e2b13c', .5, .9)
      + P('M-8.6 8.6Q0 18 8.6 8.6Q0 12 -8.6 8.6Z', '#111113') + str('M-6 10.6Q0 14.6 6 10.6', '#ffffff', .5, .25) + C(0, 0.4, 11.8, 'none', ' stroke="#162344" stroke-width=".5"')); }
  if (i === 32) { const [k, d] = rad([[0, '#4a4a4e'], [0.65, '#1c1c1f'], [1, '#101012']]);
    return sh(P('M-8.6 9Q0 17.2 8.6 9Q0 11.6 -8.6 9Z', '#141416') + P('M-6.4 -9Q0 -14.6 6.4 -9Q0 -11 -6.4 -9Z', '#141416') + d + C(0, 0.4, 12.2, `url(#${k})`)
      + E(0, 7.6, 3.2, 2.6, '#d9b13c', ' stroke="#8a6618" stroke-width=".4"') + P('M0 6.2L1.6 8.6L0 8L-1.6 8.6Z', '#8a6618') + str('M0 -2.6V3.4M-3 0.4H3', '#b8902a', 1, .9)
      + C(0, 0.4, 2.2, '#d9b13c', ' stroke="#8a6618" stroke-width=".4"') + C(0, 0.4, .9, '#f6e3a0') + str('M-4 -6Q0 -9 4 -7', '#ffffff', .8, .15)); }
  if (i === 33) { const [k, d] = rad([[0, '#f0dca0'], [1, '#c8a45c']], { cx: 0.45, cy: 0.42, r: 0.6 }); let rings = ''; for (const r of [12.6, 14, 15.4, 16.6]) rings += C(0, 1, r, 'none', ' stroke="#a8843e" stroke-width=".3" opacity=".5"');
    let hatch = ''; for (let x = -8; x <= 8; x += 2) hatch += `M${x} -8.6L${x + 2.4} 10.6`;
    return sh(d + C(0, 1, 17.4, `url(#${k})`) + rings + C(0, 1, 17.4, 'none', ' stroke="#9a7634" stroke-width=".6"') + C(0, 1, 10.2, '#ecd393') + `<clipPath id="olpc33"><circle cx="0" cy="1" r="10.2"/></clipPath><path d="${hatch}" fill="none" stroke="#b89448" stroke-width=".3" opacity=".6" clip-path="url(#olpc33)"/>`
      + C(0, 1, 10.9, 'none', ' stroke="#24396b" stroke-width="1.4"') + C(0, 1, 10.9, 'none', ' stroke="#b3302a" stroke-width=".4"')); }
  if (i === 34) { const [k, d] = rad([[0, '#b8687c'], [0.65, '#8a4458'], [1, '#5e2a3a']]);
    return sh(C(0, 1.6, 14.2, '#6e3446') + d + C(0, 0.8, 12.8, `url(#${k})`) + C(0, 0.8, 10.6, 'none', ' stroke="#3e1a26" stroke-width="1.3"') + E(10.4, -1.6, 2, 1.3, '#3e1a26', ' transform="rotate(-50 10.4 -1.6)"') + E(11.6, 0.6, 2, 1.3, '#3e1a26', ' transform="rotate(30 11.6 0.6)"') + C(10.8, -0.4, .8, '#5e2a3a') + E(-3.4, -3.6, 4.6, 2.8, '#ffffff', ' opacity=".12"')); }
  if (i === 35) { let zz = ''; for (let q = 0; q <= 32; q++) { const a = q / 32 * 6.2832, r = q % 2 ? 6 : 7.4; zz += (q ? 'L' : 'M') + f1(r * Math.cos(a)) + ' ' + f1(0.6 + r * Math.sin(a)); } let dt = ''; for (let q = 0; q < 12; q++) { const a = q / 12 * 6.2832; dt += C(9.6 * Math.cos(a), 0.6 + 9.6 * Math.sin(a), .5, '#b8862e'); }
    const [k, d] = rad([[0, '#fbf6ea'], [0.7, '#efe6d2'], [1, '#c9bea6']]);
    return sh(d + C(0, 0.6, 11.4, `url(#${k})`) + str(zz, '#b8862e', .5, .9) + C(0, 0.6, 3.6, 'none', ' stroke="#b8862e" stroke-width=".6"') + C(0, 0.6, 8.4, 'none', ' stroke="#b8862e" stroke-width=".4"') + dt + C(0, 0.6, 11.4, 'none', ' stroke="#a8986e" stroke-width=".5"')); }
  if (i === 36) { const [k, d] = rad([[0, '#d4d9dc'], [0.65, '#a7adb1'], [1, '#6f777b']]); let rv = ''; for (const [x, y] of [[0, -9], [0, -4.6], [0, 5.4], [0, 9.6], [-9.6, .6], [-4.8, .6], [4.8, .6], [9.6, .6]]) rv += C(x, y, .55, '#e4e8ea', ' stroke="#4a5156" stroke-width=".25"');
    return sh(d + C(0, 0.6, 12.6, `url(#${k})`) + P('M-1.2 -11.8H1.2V12.6H-1.2Z', '#7b8286') + P('M-12.4 -0.6H12.4V1.8H-12.4Z', '#7b8286') + rv + C(0, 0.6, 12.6, 'none', ' stroke="#5d666b" stroke-width="1.2"')
      + P('M-1.2 11.6H1.2L1 16Q0 16.6 -1 16Z', '#8b9295', ' stroke="#4a5156" stroke-width=".35"') + E(-4, -4, 4, 2.4, '#ffffff', ' opacity=".22"')); }
  if (i === 37) { const [k, d] = rad([[0, '#ecd496'], [0.6, '#d0b06a'], [1, '#a8843e']], { cx: 0.5, cy: 0.5, r: 0.5 }); let ln = ''; for (let q = 0; q < 28; q++) { const a = q / 28 * 6.2832; ln += `M${f1(1.2 * Math.cos(a))} ${f1(1 + 1.2 * Math.sin(a))}L${f1(20.4 * Math.cos(a))} ${f1(1 + 20.4 * Math.sin(a))}`; }
    let rings = ''; for (const r of [6.4, 12, 17]) rings += C(0, 1, r, 'none', ' stroke="#8a6a2e" stroke-width=".35" opacity=".45"');
    return sh(d + C(0, 1, 20.6, `url(#${k})`) + str(ln, '#8a6a2e', .3, .4) + rings + C(0, 1, 20.6, 'none', ' stroke="#7a5a24" stroke-width=".7"') + C(0, 1, 1.4, '#7a5a24')); }
  if (i === 38) { const [k, d] = rad([[0, '#45454a'], [0.6, '#1a1a1d'], [1, '#0c0c0e']]); let fz = ''; const R = rng(38); for (let q = 0; q < 64; q++) { const a = q / 64 * 6.2832, r = 14.6 + (q % 2 ? 1.4 : 0) + R() * .6; fz += (q ? 'L' : 'M') + f1(r * Math.cos(a)) + ' ' + f1(-0.6 + r * Math.sin(a)); }
    let st = ''; for (let q = 0; q < 70; q++) { const x = -12 + R() * 24, y = -13 + R() * 24; if (!inE(x, y, 0, -0.6, 13, 13)) continue; st += `M${f1(x)} ${f1(y)}l${f1((R() - .5) * 1.2)} ${f1(1 + R())}`; }
    return sh(str('M-10.6 5Q-8 13.8 0 15.2Q8 13.8 10.6 5', '#d9b13c', .9, .95) + d + `<path d="${fz}Z" fill="url(#${k})"/>` + str(st, '#5a5a60', .35, .55) + E(-4.4, -5.6, 4.6, 3, '#ffffff', ' opacity=".08"')); }
  if (i === 39) { const [k, d] = rad([[0, '#b07c4a'], [0.7, '#8a5a32'], [1, '#62401f']], { cx: 0.5, cy: 0.45, r: 0.6 }); const [k2, d2] = rad([[0, '#9a6a3c'], [0.7, '#7a4c28'], [1, '#56331a']]);
    return sh(d + E(0, 1, 19.6, 16, `url(#${k})`) + E(-16, 1, 3.6, 11.4, '#a87344', ' opacity=".9"') + E(16, 1, 3.6, 11.4, '#a87344', ' opacity=".9"') + E(0, 1, 19.6, 16, 'none', ' stroke="#4e3018" stroke-width=".6"')
      + d2 + E(0, 0.4, 9, 11, `url(#${k2})`) + E(0, 0.4, 9.5, 11.5, 'none', ' stroke="#2e1c10" stroke-width="1"') + str('M0 -9.6Q0.8 0 0 9.6', '#3e2414', .8, .75) + E(-3.2, 6.4, 1.4, 2.4, '#4e3018', ' opacity=".7"') + E(3.2, 6.4, 1.4, 2.4, '#4e3018', ' opacity=".7"')); }
  if (i === 40) { const [k, d] = rad([[0, '#9a8a6e'], [0.7, '#7a6a52'], [1, '#54483a']]); const R = rng(40); let tw = ''; for (let q = 0; q < 90; q++) { const x = -12 + R() * 24, y = -12 + R() * 22; if (!inE(x, y, 0, 0, 12, 12)) continue; tw += `M${f1(x)} ${f1(y)}l.6 .3`; }
    return sh(P('M-8 10.2Q0 17.6 8 10.2Q0 12.4 -8 10.2Z', '#5c4f3c') + d + P('M-12.6 2C-12.6 -7.6 -6.6 -12.6 0 -12.6C6.6 -12.6 12.6 -7.6 12.6 2C12.6 7 10 10 6 11.4L-6 11.4C-10 10 -12.6 7 -12.6 2Z', `url(#${k})`)
      + str(tw, '#c8b896', .35, .5) + str('M0 -1.6Q-6 4 -6 11.2M0 -1.6Q6 4 6 11.2M0 -1.6L0 11.4', '#463b2e', .4, .6) + C(0, -1.6, 1.1, '#5c4f3c', ' stroke="#3a3026" stroke-width=".3"')); }
  /* the Stained Glass Pack's (30 December 2026): a halo on its wire, which goes down the back of the collar */
  if (i === 49) { let r = ''; for (let q = 0; q < 16; q++) { const a = (q / 16) * 6.2832; r += `M${f1(12.3 * Math.cos(a))} ${f1(-1.4 + 12.3 * Math.sin(a))}L${f1(15.3 * Math.cos(a))} ${f1(-1.4 + 15.3 * Math.sin(a))}`; }
    return sh(str('M0 -15.6Q3.4 -18.4 1 -20.6', '#17131f', 1.9) + str('M0 -15.6Q3.4 -18.4 1 -20.6', '#c9ccd8', 1) + C(0, -1.4, 13.8, 'none', ' stroke="#17131f" stroke-width="4.4"') + C(0, -1.4, 13.8, 'none', ' stroke="#ffc94a" stroke-width="3.2"') + str(r, '#b5640c', .7, .85) + str('M-11.4 -8.8A13.6 13.6 0 0 1 -4.2 -14.3', '#fff4c8', 1.3, .95)); }
  /* the State Banquet Pack's (29 December 2026): a cook's tall hat from above, all pleats, gathered to a button */
  if (i === 45) { const g = gid, [k0, d0] = rad([[0, '#ffffff'], [0.6, '#f6f7fb'], [1, '#c3cad8']], { cx: 0.42, cy: 0.36, r: 0.72 }), k = 'olp945', d = d0.replace(k0, k); gid = g; let e = '', pl = '';
    for (let q = 0; q < 10; q++) { const a = (q / 10) * 6.2832 - .2, b = ((q + 1) / 10) * 6.2832 - .2; e += `${q ? '' : `M${f1(14.6 * Math.cos(a))} ${f1(.6 + 14.6 * Math.sin(a))}`}A5.2 5.2 0 0 1 ${f1(14.6 * Math.cos(b))} ${f1(.6 + 14.6 * Math.sin(b))}`; const m = a + .1; pl += `M${f1(4.4 * Math.cos(m))} ${f1(.6 + 4.4 * Math.sin(m))}Q${f1(9 * Math.cos(m + .2))} ${f1(.6 + 9 * Math.sin(m + .2))} ${f1(13.6 * Math.cos(a))} ${f1(.6 + 13.6 * Math.sin(a))}`; }
    return sh(d + P(e + 'Z', `url(#${k})`, ' stroke="#2b1733" stroke-width=".6" stroke-linejoin="round"') + str(pl, '#a3adc0', .7, .9) + str('M-11.4 -4.6A13 13 0 0 1 -4 -11.6', '#ffffff', 1.2, .9) + C(0, .6, 2.4, '#eef0f6', ' stroke="#a3adc0" stroke-width=".5"')); }
  /* the Club's for Porphyry in Par Pari (30 December 2026): the golden helmet with its red crest, the crown of the sun, the olive wreath of gold */
  if (i >= 46) { const g = gid, [k0, d0] = rad([[0, '#fff2bd'], [0.55, '#e3ad35'], [1, '#94641a']], { cx: 0.42, cy: 0.34, r: 0.78 }), k = 'olp9' + i, d = d0.replace(k0, k), gold = `url(#${k})`, line = ' stroke="#5a3a0c" stroke-width=".5" stroke-linejoin="round"'; gid = g; let m = '';
    if (i === 46) { for (let q = 0; q <= 13; q++) m += `M-2.6 ${f1(-16 + q * 2)}Q0 ${f1(-15 + q * 2)} 2.6 ${f1(-16 + q * 2)}`;
      return sh(d + E(0, 1.6, 17, 15.4, gold, line) + E(0, 1.6, 15.2, 13.4, 'none', ' stroke="#fff6cf" stroke-width=".5" opacity=".7"') + E(0, 0.4, 11.8, 12.8, gold, line) + str('M-10 -5Q-7.4 -10.8 -3.4 -12', '#fff8dc', 1, .7) + P('M-2.8 -17Q0 -18.6 2.8 -17L3 12Q0 14.2 -3 12Z', '#a3211f', ' stroke="#4a0c0b" stroke-width=".5"') + str(m, '#5e1110', .45, .75) + str('M-1 -16.4V11.6', '#e0605a', .5, .6)); }
    if (i === 47) { for (let q = 0; q < 16; q++) { const a = q / 16 * 6.2832, w = .13, r = q % 2 ? 15.6 : 19; m += `M${f1(12 * Math.cos(a - w))} ${f1(1 + 12 * Math.sin(a - w))}L${f1(r * Math.cos(a))} ${f1(1 + r * Math.sin(a))}L${f1(12 * Math.cos(a + w))} ${f1(1 + 12 * Math.sin(a + w))}Z`; }
      return sh(d + P(m, gold, line) + C(0, 1, 12.2, 'none', ' stroke="#5a3a0c" stroke-width="2.7"') + C(0, 1, 12.2, 'none', ' stroke="#e8b844" stroke-width="1.8"') + C(0, 1, 12.6, 'none', ' stroke="#fff3c0" stroke-width=".45" opacity=".8"') + C(0, 13.2, 1.5, '#8e2f86', line) + C(-0.4, 12.8, .4, '#f3c6ee')); }
    for (let q = 0; q < 22; q++) { const a = (112 + q / 21 * 316) * Math.PI / 180, r = q % 2 ? 13.4 : 11, x = r * Math.cos(a), y = 1 + r * Math.sin(a); m += E(x, y, 2.9, 1.15, gold, ` stroke="#5a3a0c" stroke-width=".35" transform="rotate(${f1(a * 180 / Math.PI + (q < 11 ? 70 : 110) + (q % 2 ? -16 : 16))} ${f1(x)} ${f1(y)})"`); if (q % 5 === 2) m += C(12.2 * Math.cos(a), 1 + 12.2 * Math.sin(a), .95, '#5f7a34', ' stroke="#2c3b14" stroke-width=".3"'); }
    return sh(d + C(0, 1, 12.1, 'none', ' stroke="#8a5d17" stroke-width=".9"') + m); }
  /* the Floating World Pack's (28 December 2026): a traveller's hat of sedge, round and wide, sewn in rings, a plaited knot on top */
  if (i === 44) { const g = gid, [k0, d0] = rad([[0, '#f6e4b0'], [0.55, '#e0bd72'], [1, '#b98a42']], { cx: 0.44, cy: 0.38, r: 0.66 }), k = 'olp944', d = d0.replace(k0, k); gid = g; let ri = '', ra = '';
    for (const r of [17.6, 15.4, 13.2, 11, 8.8, 6.6, 4.4]) ri += C(0, 1, r, 'none', ' stroke="#7a5626" stroke-width=".32" opacity=".7"');
    for (let q = 0; q < 48; q++) { const a = q * 7.5 * Math.PI / 180, r0 = q % 2 ? 9 : 3; ra += `M${f1(r0 * Math.cos(a))} ${f1(1 + r0 * Math.sin(a))}L${f1(19.2 * Math.cos(a))} ${f1(1 + 19.2 * Math.sin(a))}`; }
    return sh(d + C(0, 1, 19.6, `url(#${k})`, ' stroke="#4a3216" stroke-width=".6"') + str(ra, '#8a642e', .24, .6) + ri + C(0, 1, 18.7, 'none', ' stroke="#8f6a30" stroke-width=".9"') + str('M-13 -9.6A17 17 0 0 1 1 -15.6', '#fff6d8', 1.1, .55) + C(0, 1, 2.5, '#c9a052', ' stroke="#4a3216" stroke-width=".45"') + str('M-1.6 0L1.6 2M1.6 0L-1.6 2', '#6e4c1e', .4)); }
  /* the Medieval Pack's (25 December 2026): a hood of mail, its cape round the shoulders and row upon row of rings, open at the face */
  if (i === 42) { const g = gid, [k0, d0] = rad([[0, '#cdd4d9'], [0.55, '#8f989f'], [1, '#4c545b']], { cx: 0.42, cy: 0.34, r: 0.78 }), k = 'olp942', d = d0.replace(k0, k); gid = g; let cape = '', rows = '';
    for (let q = 0; q <= 60; q++) { const a = (112 + q / 60 * 316) * Math.PI / 180, r = 17.4 + (q % 2 ? 1 : 0); cape += (q ? 'L' : 'M') + f1(r * Math.cos(a)) + ' ' + f1(1.6 + r * Math.sin(a)); }
    for (const r of [15.8, 13.9, 12, 10.1, 8.2, 6.3, 4.4, 2.5]) { const n = Math.round(r * 2.9), full = r < 9; for (let q = 0; q < n; q++) { const a = (full ? 0 : 118 * Math.PI / 180) + q / n * (full ? 6.2832 : 304 * Math.PI / 180), b = a + .72 / r; rows += `M${f1(r * Math.cos(a))} ${f1(.6 + r * Math.sin(a))}Q${f1((r + 1.1) * Math.cos((a + b) / 2))} ${f1(.6 + (r + 1.1) * Math.sin((a + b) / 2))} ${f1(r * Math.cos(b + .5 / r))} ${f1(.6 + r * Math.sin(b + .5 / r))}`; } }
    return sh(d + P(cape + 'L6.2 13.6Q0 10.4 -6.2 13.6Z', '#5b646b', ' stroke="#22282d" stroke-width=".5" stroke-linejoin="round"') + P('M-9.4 10.6C-15.6 4.6 -14 -13 0 -13C14 -13 15.6 4.6 9.4 10.6Q0 5.6 -9.4 10.6Z', `url(#${k})`, ' stroke="#2b3238" stroke-width=".5" stroke-linejoin="round"') + str(rows, '#2f373d', .42, .8) + str('M-9 10.2Q0 5.4 9 10.2', '#e6ebee', .6, .8) + str('M-8.6 -5.6Q-5.4 -10.6 0 -11.2', '#fff', 1, .5)); }
  /* and its crown: a gold ring with eight oak leaves standing out from it, the hair in the middle of it */
  if (i === 43) { const g = gid, [k0, d0] = rad([[0, '#fff0b4'], [0.6, '#e3ad35'], [1, '#a5711a']], { cx: 0.4, cy: 0.34, r: 0.8 }), k = 'olp943', d = d0.replace(k0, k); gid = g; let lv = '', be = '';
    const leaf = 'M0 -9.6C-1.4 -10 -2.6 -10.2 -2.9 -11.2C-3.1 -12.1 -2.2 -12.3 -2.1 -12.9C-2.2 -13.6 -3.2 -13.7 -3 -14.7C-2.8 -15.6 -1.7 -15.3 -1.4 -15.9C-1.2 -16.9 -.7 -17.7 0 -17.9C.7 -17.7 1.2 -16.9 1.4 -15.9C1.7 -15.3 2.8 -15.6 3 -14.7C3.2 -13.7 2.2 -13.6 2.1 -12.9C2.2 -12.3 3.1 -12.1 2.9 -11.2C2.6 -10.2 1.4 -10 0 -9.6Z';
    for (let q = 0; q < 8; q++) { lv += `<g transform="translate(0 .6) rotate(${q * 45}) translate(0 .6)">` + P(leaf, `url(#${k})`, ' stroke="#6e430e" stroke-width=".45" stroke-linejoin="round"') + str('M0 -10V-16.4M0 -12L-1.6 -12.8M0 -12L1.6 -12.8', '#8a5a12', .3) + '</g>'; const a = (q * 45 + 22.5) * Math.PI / 180; be += C(10.3 * Math.cos(a), .6 + 10.3 * Math.sin(a), .95, q % 2 ? '#2f4fa3' : '#c9341b', ' stroke="#6e430e" stroke-width=".3"'); }
    return sh(d + lv + '<path d="M0 -11A11.6 11.6 0 1 0 0 12.2A11.6 11.6 0 1 0 0 -11ZM0 -8.4A9 9 0 1 1 0 9.6A9 9 0 1 1 0 -8.4Z" fill="#dfa62c" fill-rule="evenodd" stroke="#6e430e" stroke-width=".45"/>' + str('M-8 -6.4A10.9 10.9 0 0 1 3 -9.6', '#fff3c4', .7, .9) + be); }
  /* the Retro Pack's headphones (24 December 2026): the band over the crown from ear to ear, the two cups and the coiled cord */
  if (i === 41) { const g = gid, [k0, d0] = rad([[0, '#e2693a'], [0.6, '#c2481f'], [1, '#7e2810']], { cx: 0.42, cy: 0.34, r: 0.75 }), k = 'olp941', d = d0.replace(k0, k); gid = g; /* a name of its own, so no later piece's moves */ let co = '';
    for (let q = 0; q <= 90; q++) { const t = q / 90, a = t * 9 * 6.2832; co += (q ? 'L' : 'M') + f1(-14.2 - 6 * t + 1.1 * Math.cos(a)) + ' ' + f1(6 + 13 * t + 1.1 * Math.sin(a)); }
    return sh(d + str(co, '#2b1108', 1.1) + str(co, '#f08a3c', .55) + P('M-13.6 -1.4Q-7 -4.6 0 -4.8Q7 -4.6 13.6 -1.4L13.6 2.6Q7 -.2 0 -.4Q-7 -.2 -13.6 2.6Z', '#3a2118', ' stroke="#170a06" stroke-width=".5" stroke-linejoin="round"') + str('M-11.6 -.9Q-6 -3 0 -3.2Q6 -3 11.6 -.9', '#f3d9b0', .6, .8) + [-1, 1].map(s => E(s * 13.6, 1.4, 3.3, 5.6, '#2a1710', ' stroke="#170a06" stroke-width=".5"') + E(s * 15, 1.4, 2.5, 4.6, `url(#${k})`, ' stroke="#4a1608" stroke-width=".4"') + E(s * 15.4, 1.4, 1, 2, '#f3d9b0')).join('')); }
  return '';
}
/* ── details, x19-30 ── */
function detail(i) {
  if (i === 19) return sh(str('M-11.4 8Q-9.6 17.4 0 17.8Q9.6 17.4 11.4 8', '#b3302a', 3.2) + str('M-11.4 8Q-9.6 17.4 0 17.8Q9.6 17.4 11.4 8', '#f4f1ea', .5, .8) + P('M5.4 16.4L9.4 15.4L11.6 24.4L7.6 25.4Z', '#b3302a') + str('M6.4 19L10.2 18M7 21.6L10.8 20.6', '#f4f1ea', .6, .85) + str('M7.8 25.4L7.9 26.8M9 25.1L9.1 26.5M10.2 24.8L10.3 26.2M11.3 24.5L11.4 25.9', '#b3302a', .5));
  if (i === 20) { const [k, d] = rad([[0, '#8e3b4a'], [1, '#5a1e2a']]);
    return sh(d + P('M-13.2 -2Q-14 -12.6 -6 -15.4Q0 -17.2 6 -15.4Q14 -12.6 13.2 -2Q17 -1 22 2Q29.6 6 29.6 14Q24 18.6 19.6 12Q16.2 7 12.4 6.6Q12.6 3 11.8 0Q8.4 -11.6 0 -12Q-8.4 -11.6 -11.8 0Q-12.6 3 -12.4 6.6Q-16.2 7 -19.6 12Q-24 18.6 -29.6 14Q-29.6 6 -22 2Q-17 -1 -13.2 -2Z', `url(#${k})`)
      + str('M-22 2Q-26 7 -27.6 13M22 2Q26 7 27.6 13', '#3e1218', .4, .6) + C(12.8, 8.6, 2, '#d9b13c', ' stroke="#8a6618" stroke-width=".4"') + C(12.8, 8.6, .8, '#b3302a')); }
  if (i === 21) return C(-2.6, 12.8, 1.7, '#dbeef6', ' stroke="#2b2b2b" stroke-width=".6" opacity=".95"') + C(2.6, 12.8, 1.7, '#dbeef6', ' stroke="#2b2b2b" stroke-width=".6" opacity=".95"') + str('M-0.9 12.4Q0 11.6 0.9 12.4', '#2b2b2b', .5) + str('M4.3 12.8Q8 17.8 11 15Q12.4 13 12.4 10.4', '#d9b13c', .35);
  if (i === 22) return str('M-10.4 5L-5.8 12.2M10.4 5L5.8 12.2', '#1a1a1a', .8) + E(-3.5, 12.6, 2.6, 1.5, '#151515', ' stroke="#000" stroke-width=".6"') + E(3.5, 12.6, 2.6, 1.5, '#151515', ' stroke="#000" stroke-width=".6"') + `<line x1="-0.9" y1="12.4" x2="0.9" y2="12.4" stroke="#000" stroke-width=".7"/>` + str('M-4.6 12.2L-3.4 11.6M2.4 12.2L3.6 11.6', '#ffffff', .4, .5);
  if (i === 23) return sh(P('M0 16.6L-3.4 14.8L-3.4 18.4Z', '#8e1b28') + P('M0 16.6L3.4 14.8L3.4 18.4Z', '#8e1b28') + E(0, 16.6, 1, .9, '#6e1420') + str('M-2.6 15.6L-2.6 17.6M2.6 15.6L2.6 17.6', '#c8404e', .3, .6));
  if (i === 24) return C(-4.4, 11.3, .55, '#2a1a12', ' opacity=".9"');
  if (i === 25) { let co = ''; for (let k = 0; k <= 28; k++) { const t = k / 28, y = 6.4 + t * 8, x = 11.4 + t * 1.6 + .6 * Math.sin(t * 6.2832 * 5); co += (k ? 'L' : 'M') + f1(x) + ' ' + f1(y); } return str(co, '#d8d8d8', .35, .9) + C(10.8, 5.2, 1, '#1a1a1a') + C(10.6, 5, .35, '#5a5a5a'); }
  if (i === 26) return `<g transform="translate(-6.4 10.4)">` + P('M-2.4 -0.7H2.4Q2.9 0 2.4 0.7H-2.4Q-2.9 0 -2.4 -0.7Z', '#e8c29a', ' transform="rotate(35)" stroke="#b8926a" stroke-width=".2"') + P('M-2.4 -0.7H2.4Q2.9 0 2.4 0.7H-2.4Q-2.9 0 -2.4 -0.7Z', '#e8c29a', ' transform="rotate(-35)" stroke="#b8926a" stroke-width=".2"') + C(0, 0, .5, '#f2dcc0') + `</g>`;
  if (i === 27) { let st = ''; for (let k = 0; k < 10; k++) { const a = k / 10 * 6.2832 - 1.5708, r = k % 2 ? .5 : 1.2; st += (k ? 'L' : 'M') + f1(-13.4 + r * Math.cos(a)) + ' ' + f1(10.4 + r * Math.sin(a)); }
    return C(-13.4, 10.4, 2.5, '#f4f1ea', ' stroke="#2457a6" stroke-width=".7"') + C(-13.4, 10.4, 1.8, '#b3302a') + P(st + 'Z', '#f4f1ea'); }
  if (i === 28) return E(-6.2, 10.4, 2.2, 1.4, '#e0606c', ' opacity=".38"') + E(6.2, 10.4, 2.2, 1.4, '#e0606c', ' opacity=".38"');
  if (i === 29) return sh(P('M-20.6 -1L-22.2 -12L-20.2 -11.6L-19.2 -1Z', '#2457a6') + P('M-19.8 -1L-19.6 -10.6L-18.2 -10L-18.6 -1Z', '#c8302a') + E(-20, 2.4, 2.8, 4.4, '#c8302a')
    + E(-22.2, 1.4, 1.3, 3.4, '#2457a6', ' transform="rotate(10 -22.2 1.4)"') + E(-17.8, 1.4, 1.3, 3.4, '#2457a6', ' transform="rotate(-10 -17.8 1.4)"') + E(-22, 3.4, .9, 1.6, '#e8c23a') + E(-18, 3.4, .9, 1.6, '#e8c23a')
    + C(-20, 6.6, 2.1, '#c8302a') + P('M-21 8.2Q-20 10.6 -19 8.2Z', '#e8e0c8') + C(-21.2, 6.6, .55, '#f4f1ea') + C(-18.8, 6.6, .55, '#f4f1ea') + C(-21.2, 6.6, .25, '#111') + C(-18.8, 6.6, .25, '#111'));
  /* the Saga Pack's wolf-fur cloak (23 December 2026): a pelt over both shoulders and the back, its ring brooch at the right */
  if (i === 32) return sh(str('M-11.6 3L-8 11.4M11.6 3L8 11.4', '#5a2310', 1.3) + str('M-11.6 3L-8 11.4M11.6 3L8 11.4', '#b5561f', .6) + P('M-8.8 10.4Q-4.6 9.4 -.8 11.2Q0 11.7 .8 11.2Q4.6 9.4 8.8 10.4Q9.8 13.6 7 15.2Q3.4 16 1.2 13.4Q0 12.6 -1.2 13.4Q-3.4 16 -7 15.2Q-9.8 13.6 -8.8 10.4Z', '#6e2c12', ' stroke="#2b1108" stroke-width=".5" stroke-linejoin="round"') + E(-4.8, 12.7, 3, 1.7, '#e0872e') + E(4.8, 12.7, 3, 1.7, '#e0872e') + str('M-6.8 12.3L-4.8 11.7M2.8 12.3L4.8 11.7', '#ffe3a8', .6, .9)); /* the Retro Pack's wide sunglasses */
  /* the Nation Identity Card Pack's lanyard (25 December 2026): the woven cord round the neck, the clip and the pass on the chest */
  /* the Stained Glass Pack's (30 December 2026): spectacles with rose-tinted glasses, round, in lead */
  if (i === 36) return sh(str('M-11.4 2.6L-8.6 10.6M11.4 2.6L8.6 10.6', '#17131f', 1.3) + str('M-1.9 12Q0 10.7 1.9 12', '#17131f', 1.2) + [-5.3, 5.3].map(x => E(x, 12.3, 3.7, 2.7, '#f27d9c', ' fill-opacity=".82" stroke="#17131f" stroke-width="1"') + str(`M${f1(x - 2)} 11.8Q${f1(x - 1.2)} 10.7 ${f1(x + .4)} 10.6`, '#ffffff', .8, .9)).join(''));
  /* the State Banquet Pack's (29 December 2026): a checked napkin tucked in at the collar, a spot of jam on it */
  if (i === 35) { let ck = ''; for (let r = 0; r < 5; r++) for (let q = 0; q < 8; q++) if ((q + r) % 2) { const y0 = 12.6 + r * 2.2, u = t => { const w = 7.6 + (t - 12.6) * .3; return x => f1(-w + 2 * w * x / 8) + ' ' + f1(t + 2.4 * (1 - Math.pow((x - 4) / 4, 2))); }, a = u(y0), b = u(y0 + 2.2); ck += `M${a(q)}L${a(q + 1)}L${b(q + 1)}L${b(q)}Z`; }
    return sh(P('M-7.6 12.6Q0 17.4 7.6 12.6L10.9 23.6Q0 28.4 -10.9 23.6Z', '#fffdf6', ' stroke="#2b1733" stroke-width=".5" stroke-linejoin="round"') + P(ck, '#c4395f', ' opacity=".85"') + P('M-7.6 12.6Q0 17.4 7.6 12.6L10.9 23.6Q0 28.4 -10.9 23.6Z', 'none', ' stroke="#2b1733" stroke-width=".5" stroke-linejoin="round"') + P('M-7.6 12.6L-12.4 10.4L-10.6 14.4ZM7.6 12.6L12.4 10.4L10.6 14.4Z', '#fffdf6', ' stroke="#2b1733" stroke-width=".45" stroke-linejoin="round"') + E(3.4, 21.4, 1.5, 1.1, '#5a2d1c', ' opacity=".85"') + C(5.6, 19.8, .5, '#5a2d1c')); }
  /* the Floating World Pack's (28 December 2026): a fox mask pushed up on the side of the head, its cord across the hair */
  if (i === 34) return sh(str('M-12 3.4Q-4 -5.4 10.4 -4', '#7a1c12', 1.3) + str('M-12 3.4Q-4 -5.4 10.4 -4', '#d9533a', .7) + '<g transform="translate(12.4 -1.6) rotate(76)">' + P('M-7.6 .8L-8.4 -5L-3.6 -2.6Q0 -3.6 3.6 -2.6L8.4 -5L7.6 .8Q5.6 4.4 1.8 5.4Q0 7 -1.8 5.4Q-5.6 4.4 -7.6 .8Z', '#fbf7ea', ' stroke="#1a2030" stroke-width=".5" stroke-linejoin="round"')
    + P('M-7.6 -1.2L-7.7 -3.9L-5.2 -2.6ZM7.6 -1.2L7.7 -3.9L5.2 -2.6Z', '#c93f28') + str('M-4.8 .8Q-3.2 -.6 -1.6 1.2M4.8 .8Q3.2 -.6 1.6 1.2', '#1a2030', .6) + str('M-6 3L-3.2 3.2M6 3L3.2 3.2', '#c93f28', .5) + C(0, 5.2, .8, '#1a2030') + '</g>');
  if (i === 33) { const cord = 'M-9.6 7.6Q-5.4 13.4 -.4 14.6M9.6 7.6Q5.4 13.4 .4 14.6'; return sh(str(cord, '#2a0a14', 2.4) + str(cord, '#a3303a', 1.7) + str(cord, '#f0c9cd', .4, .9).replace('/>', ' stroke-dasharray=".8 1"/>') + '<g transform="rotate(-5 0 18)">' + P('M-1.3 13.6H1.3V15.6H-1.3Z', '#c9ced0', ' stroke="#3a4046" stroke-width=".4"')
    + P('M-4.6 15.2H4.6Q5.4 15.2 5.4 16V24.6Q5.4 25.4 4.6 25.4H-4.6Q-5.4 25.4 -5.4 24.6V16Q-5.4 15.2 -4.6 15.2Z', '#fdfbf4', ' stroke="#2b333c" stroke-width=".5"') + P('M-5.1 16Q-5.1 15.5 -4.6 15.5H4.6Q5.1 15.5 5.1 16V17.8H-5.1Z', '#6a1a2c') + E(-2.4, 20.8, 1.8, 2.2, '#dfe9e6') + str('M-3.4 20.6Q-2.4 19 -1.4 20.6M-3.5 21.6Q-2.4 20 -1.3 21.6M-3 22.4Q-2.4 21.2 -1.8 22.4', '#6a1a2c', .35) + str('M.6 19.8H4.2M.6 21H4.2M.6 22.2H3', '#566873', .5) + str('M-4 24.2H4.2', '#1a2233', .6).replace('/>', ' stroke-dasharray=".5 .35"/>') + '</g>'); }
  if (i === 31) { const g = gid, [k0, d0] = rad([[0, '#8d8478'], [0.6, '#665d51'], [1, '#3c352c']], { cx: 0.5, cy: 0.3, r: 0.75 }), k = 'olp931', d = d0.replace(k0, k), R = rng(31); gid = g; /* a name of its own, so no later piece's moves */ let e = '', h = '', w = ''; const N = 44;
    for (let q = 0; q < N; q++) { const a = Math.PI * (1.08 + q / (N - 1) * -1.16) + Math.PI, r = q % 2 ? 1 : .88, x = 28 * Math.cos(a) * r, y = 1 + 15.5 * Math.sin(a) * r; e += (q ? 'L' : 'M') + f1(x) + ' ' + f1(y); }
    const pelt = P(e + 'L21 13.6L16.6 11.4L12.6 6.6Q12.4 -11 0 -11.4Q-12.4 -11 -12.6 6.6L-16.6 11.4L-21 13.6Z', `url(#${k})`, ' stroke="#2c261f" stroke-width=".6" stroke-linejoin="round"');
    for (let q = 0; q < 150; q++) { const a = Math.PI * (1 + R()), t = .56 + R() * .4, x = 27 * Math.cos(a) * t, y = 2 + 14.5 * Math.sin(a) * t; if (inE(x, y, 0, 0, 12.8, 11.8)) continue; const m = Math.hypot(x, y) || 1, s = `M${f1(x)} ${f1(y)}l${f1(x / m * 2.4)} ${f1(y / m * 2.4)}`; if (q % 3) h += s; else w += s; }
    return sh(d + pelt + str(h, '#2f2820', .45, .75) + str(w, '#c9bfae', .45, .8) + C(15.4, 9.6, 2.7, 'none', ' stroke="#6e5a1e" stroke-width="1.5"') + C(15.4, 9.6, 2.7, 'none', ' stroke="#e6c25a" stroke-width=".9"') + str('M12.6 12.2L18.4 6.8', '#e6c25a', .8)); }
  if (i === 30) return str('M-9.2 9.4Q-7 18.6 0 18.6Q7 18.6 9.2 9.4', '#d9b13c', .45, .95) + `<path d="M-9.2 9.4Q-7 18.6 0 18.6Q7 18.6 9.2 9.4" fill="none" stroke="#8a6618" stroke-width=".45" stroke-dasharray=".5 .7"/>`
    + E(0, 20.2, 1.7, 2.1, '#d9b13c', ' stroke="#8a6618" stroke-width=".4"') + P('M0 21.2C-1 20.4 -1 19.4 -0.4 19.2C-0.1 19.1 0 19.4 0 19.6C0 19.4 0.1 19.1 0.4 19.2C1 19.4 1 20.4 0 21.2Z', '#8a6618');
  return '';
}
/* ── dress, d26-35, in an ink's clothes colours (the plain suit's, d0) ── */
function dressBase(p, o) {
  o = o || {}; const [k, d] = rad([[0, o.ahi || p.hi], [1, o.alo || p.lo]], { cx: 0.4, cy: 0.3, r: 0.8 }), [k2, d2] = rad([[0, o.thi || p.hi2], [0.65, o.tm || p.m], [1, o.tlo || p.ed]], { cx: 0.5, cy: 0.3, r: 0.7 });
  return d + E(-21, 7, 7.5, 10.5, `url(#${k})`) + E(21, 7, 7.5, 10.5, `url(#${k})`) + d2 + E(0, 0, 24, 13.5, `url(#${k2})`) + E(0, 0, 24, 13.5, 'none', ` stroke="${o.st || p.st}" stroke-width=".5"`);
}
const clip = (body, inner) => { const k = id(); return `<clipPath id="${k}">${body}</clipPath><g clip-path="url(#${k})">${inner}</g>`; };
const TORSO = '<ellipse cx="0" cy="0" rx="24" ry="13.5"/>', ARMS = '<ellipse cx="-21" cy="7" rx="7.5" ry="10.5"/><ellipse cx="21" cy="7" rx="7.5" ry="10.5"/>';
function dress(i, p) {
  if (i === 26) { const W = { ahi: '#fbfaf6', alo: '#cfccc2', thi: '#ffffff', tm: '#efece4', tlo: '#d2cec4', st: '#b4b0a6' };
    return sh(dressBase(p, W) + P('M-12.4 -14.6L12.4 -14.6L12.8 -4Q12 6 6.4 12.6L0 16.4L-6.4 12.6Q-12 6 -12.8 -4Z', p.m, ` stroke="${p.st}" stroke-width=".4"`)
      + str('M-11 -13.2L11 -13.2L11.4 -4Q10.6 5.4 5.6 11.4L0 14.8L-5.6 11.4Q-10.6 5.4 -11.4 -4Z', '#f4f1ea', .45) + str('M-10 -12.2L10 -12.2L10.4 -4Q9.6 4.8 5 10.6L0 13.8L-5 10.6Q-9.6 4.8 -10.4 -4Z', '#f4f1ea', .3, .8) + P('M-1.4 16.2L1.4 16.2L2.2 19.4L0 18.6L-2.2 19.4Z', p.lo)); }
  if (i === 27) { let s = dressBase(p); for (const sx of [-1, 1]) { for (let q = 0; q < 4; q++) s += str(`M${f1(sx * 15)} ${f1(-1 + q * 3.4)}Q${f1(sx * 21)} ${f1(-3 + q * 3.4)} ${f1(sx * 27.4)} ${f1(1 + q * 3.4)}`, p.hi, 1.4, .55); for (let q = 0; q < 3; q++) s += E(sx * (19 + q * 2.4), 2.6 + q * 3.6, 1.2, .5, '#f4f1ea', ` transform="rotate(${sx * 20} ${f1(sx * (19 + q * 2.4))} ${f1(2.6 + q * 3.6)})"`); }
    return sh(s + str('M-10.4 8Q0 17.6 10.4 8', p.lo, 1.6) + str('M-10.6 8.6Q0 18.6 10.6 8.6', '#d9b13c', .4, .9) + str('M-15 9.4L-10.6 3M15 9.4L10.6 3', '#d9b13c', .4, .7) + C(0, 14.2, .55, '#d9b13c') + C(-13, 10.4, .55, '#d9b13c') + C(13, 10.4, .55, '#d9b13c')); }
  if (i === 28) { const S = { ahi: '#b8bdc0', alo: '#5d666b', thi: '#c4c9cc', tm: '#8b9295', tlo: '#5d666b', st: '#4a5156' }; let rg = '';
    for (let y = -13.6, row = 0; y < 18; y += 1.25, row++) for (let x = -29 + (row % 2) * .7; x < 29; x += 1.4) if (inE(x, y, 0, 0, 23.6, 13.1) || inE(x, y, -21, 7, 7.2, 10.2) || inE(x, y, 21, 7, 7.2, 10.2)) rg += `M${f1(x - .5)} ${f1(y)}a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0`;
    return sh(dressBase(p, S) + str(rg, '#4a5156', .22, .7) + str('M-10.8 8.4Q0 17 10.8 8.4', p.m, 1.4) + str('M-10.8 8.4Q0 17 10.8 8.4', '#d9b13c', .3, .8)); }
  if (i === 29) { const W = { ahi: '#ffffff', alo: '#c8c8c4', thi: '#ffffff', tm: '#f0f0ec', tlo: '#cfcfca', st: '#a8a8a4' };
    return sh(dressBase(p, W) + P('M-6.6 9L0 15.4L6.6 9Z', p.m) + str('M-6.6 9L0 15.4L6.6 9M-10.8 5.4L-5.4 12.6M10.8 5.4L5.4 12.6', '#9a9a96', .5) + P('M-17.6 3.6H-12.2V8.6H-17.6Z', '#f6f6f2', ' stroke="#a8a8a4" stroke-width=".35"')
      + P('M-16.6 2.2H-15.8V5H-16.6Z', '#2457a6') + P('M-15 1.8H-14.2V5H-15Z', '#b3302a') + P('M-13.4 2.6H-12.8V5H-13.4Z', '#2b2b2b')); }
  if (i === 30) { const R = rng(30); let fl = ''; for (let q = 0; q < 64; q++) { const x = -29 + R() * 58, y = -14 + R() * 32; if (!(inE(x, y, 0, 0, 22.6, 12.2) || inE(x, y, -21, 7, 6.6, 9.6) || inE(x, y, 21, 7, 6.6, 9.6))) continue; const col = ['#f4f1ea', '#f2c94c', '#f29ab0'][q % 3]; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832 + R(); fl += C(x + 1 * Math.cos(a), y + 1 * Math.sin(a), .75, col); } fl += C(x, y, .45, '#d9822b'); }
    return sh(dressBase(p) + fl + P('M-5.2 9.4L0 14.8L5.2 9.4Z', p.lo) + P('M-9.6 6.6L-5 9.2L-6.8 12.6Z', p.hi2) + P('M9.6 6.6L5 9.2L6.8 12.6Z', p.hi2)); }
  if (i === 31) { const cols = ['#b3302a', '#e8b23a', '#2f6b4a', '#f4f1ea', p.m, '#1e1e1e', '#e8b23a', '#b3302a', '#2457a6', '#f4f1ea']; let st = ''; for (let x = -24, q = 0; x < 24; x += 2.4, q++) st += `<rect x="${f1(x)}" y="-14" width="2.4" height="28" fill="${cols[q % cols.length]}"/>`;
    let fr = ''; for (let y = -4; y <= 12; y += 1.4) fr += `M${f1(-23.2 + Math.abs(y - 2) * .3)} ${f1(y)}l-1.4 0M${f1(23.2 - Math.abs(y - 2) * .3)} ${f1(y)}l1.4 0`;
    return sh(dressBase(p) + clip(TORSO, st + E(0, 0, 24, 13.5, '#000', ' opacity=".12"')) + str(fr, '#e8b23a', .5, .85) + E(0, 0, 24, 13.5, 'none', ` stroke="${p.st}" stroke-width=".5"`)); }
  if (i === 32) { let zz = ''; for (let k = 0; k <= 22; k++) { const t = k / 22, x = -10.4 + t * 20.8, y = 8 + 9.2 * Math.sin(t * Math.PI) + (k % 2 ? .7 : -.7); zz += (k ? 'L' : 'M') + f1(x) + ' ' + f1(y); }
    return sh(dressBase(p) + str('M-11 7.4Q0 19 11 7.4', '#d9b13c', 2.6) + str(zz, '#1e1e1e', .35, .9) + str('M-11 7.4Q0 19 11 7.4', '#8a6618', .3, .7) + str('M-24.4 12.6Q-21 16.4 -16.6 13.6M24.4 12.6Q21 16.4 16.6 13.6', '#d9b13c', 1.2, .95)); }
  if (i === 33) { const band = 'M12.6 12.6Q-2 4 -14.4 -6L-20.4 -11.6L-15.2 -13.4Q-4 -4 14.8 8.8Z';
    return sh(dressBase(p, { ahi: p.hi2, alo: p.lo }) + P(band, p.m, ` stroke="${p.st}" stroke-width=".4"`) + str('M12.2 11.6Q-2 3 -14 -6.6L-19.4 -11.4', '#d9b13c', .6, .95) + str('M14.2 9.4Q-4 -3 -15.4 -12.6', '#d9b13c', .6, .95)
      + str('M6 7.4L5.8 7.6M0 3.2L-0.2 3.4M-6 -0.8L-6.2 -0.6M-11.6 -5L-11.8 -4.8', '#e8c23a', 1, .9) + str('M-10.6 8Q0 16.4 10.6 8', '#d9b13c', .5, .8)); }
  if (i === 34) { let cab = ''; for (const x of [-17, -9, 9, 17]) for (let y = -12; y < 12; y += 3) { if (!inE(x, y + 1.5, 0, 0, 23, 12.6)) continue; cab += `M${x - 1.2} ${y}C${x - 1.2} ${y + 1.5} ${x + 1.2} ${y + 1.5} ${x + 1.2} ${y + 3}M${x + 1.2} ${y}C${x + 1.2} ${y + 1} ${x} ${y + 1.4} ${x} ${y + 1.5}`; }
    let rib = ''; for (let k = 0; k <= 16; k++) { const t = k / 16, x = -10.4 + t * 20.8, y = 8 + 9 * Math.sin(t * Math.PI); rib += `M${f1(x)} ${f1(y - .8)}L${f1(x * 1.04)} ${f1(y + .9)}`; }
    return sh(dressBase(p) + str(cab, p.hi, .55, .8) + str('M-21 -3.4V14M21 -3.4V14', p.lo, .5, .5) + str('M-10.4 8Q0 17.6 10.4 8', p.lo, 1.8) + str(rib, p.hi, .3, .7) + str('M-26.6 11.6Q-21 15 -15.6 11.6M26.6 11.6Q21 15 15.6 11.6', p.hi, .5, .7)); }
  if (i === 35) { const G = { ahi: '#3a3a40', alo: '#0e0e10', thi: '#3a3a40', tm: '#18181b', tlo: '#0b0b0c', st: '#000000' };
    return sh(dressBase(p, G) + P('M-12.6 -6Q-10 -18.4 0 -19.4Q10 -18.4 12.6 -6Q6 -11.6 0 -12Q-6 -11.6 -12.6 -6Z', p.m, ` stroke="${p.hi}" stroke-width=".8"`) + P('M-6 -11.4Q0 -15.6 6 -11.4Q0 -12.4 -6 -11.4Z', p.lo)
      + str('M-12.8 3.6L-6.4 13.4M12.8 3.6L6.4 13.4', p.m, 2.4) + str('M-12.8 3.6L-6.4 13.4M12.8 3.6L6.4 13.4', p.hi, .3, .6) + str('M-25.4 10Q-21 13 -16.6 10M25.4 10Q21 13 16.6 10', '#2a2a2e', .6, .8)); }
  return '';
}

/* ── putting them in ── */
const core = JSON.parse(read('leader-core.json')), inks = {};
for (const k of Object.keys(OLD_INKS)) inks[k] = JSON.parse(read(`leader-${k}.json`));
core.s.length = BASE.s; for (const hc of Object.keys(HC)) { core.h[hc].length = BASE.h; core.e[hc].length = BASE.e; } core.w.length = BASE.w; core.x.length = BASE.x;
for (const k of Object.keys(OLD_INKS)) inks[k].d.length = BASE.d;
/* the skin colours: the nine older as one family of the skin's own colour */
const skin = family(core.s.slice(0, BASE.s), OLD_SKIN);
NEW_SKIN.forEach((c, q) => core.s.push(skin(c).replace(/\bol\d+\b/g, m => 'olq' + (BASE.s + q) + '_' + m.slice(2))));
for (const [hc, c] of Object.entries(HC)) { for (let i = 26; i < 36; i++) core.h[hc].push(hair(i, c)); for (let i = 10; i < 20; i++) core.e[hc].push(beard(i, c)); }
for (let i = 26; i < 50; i++) core.w.push(hat(i));
for (let i = 19; i < 37; i++) core.x.push(detail(i));
/* round two: the ids are numbered apart, so nothing drawn before them changes */
const two = drawTwo({ sh, str, P, C, E, f1, spiral, rng, inE, dots, clip, TORSO, dressBase }), upTo = ([a, b], f) => { const g = gid; gid = 5000; for (let i = a; i < b; i++) f(i); gid = g; };
for (const [hc, c] of Object.entries(HC)) upTo(TWO.h, i => core.h[hc].push(two.hair(i, c)));
upTo(TWO.w, i => core.w.push(two.hat(i))); { const g = gid; gid = 6000; for (let i = TWO.x[0]; i < TWO.x[1]; i++) core.x.push(two.detail(i)); gid = g; }
/* the Once Upon a Nation Pack's three (9 January 2027), after round two, flat as the pack is, each form with a lit and a shaded
   side: the grandmother's bonnet with a pair of ears through it (w72), the red hood with its ruffle (w73) and the nose that
   grows, with its twig and a bird (x56) */
const taleHat = i => { const k = '#2b2138', ink = (w = .9) => ` stroke="${k}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  if (i === 72) { let fr = '', pl = '', ga = ''; const at = (r, h, y, a) => `${f1(r * Math.cos(a))} ${f1(y + h * Math.sin(a))}`; for (let q = 0; q < 20; q++) { const a = q / 20 * 6.2832, b = (q + 1) / 20 * 6.2832; fr += `${q ? '' : `M${at(15.6, 15, .6, a)}`}A2.8 2.8 0 0 1 ${at(15.6, 15, .6, b)}`; pl += `M${at(15, 14.4, .6, a)}L${at(12.2, 11.6, -.2, a)}`; ga += `M${at(4.6, 4.6, -1, a + .15)}L${at(9.6 - (q % 2) * 1.6, 9.2 - (q % 2) * 1.5, -.6, a + .15)}`; }
    const ear = f => P(`M${f * 6.6} -4.4C${f * 8} -8.6 ${f * 12} -12.6 ${f * 16.4} -13.2C${f * 16.8} -8.6 ${f * 15.6} -3.6 ${f * 13} .6Z`, '#8f91a8', ink()) + P(`M${f * 16} -12.6C${f * 16.2} -8.4 ${f * 15} -3.6 ${f * 12.8} 0L${f * 11.6} -1C${f * 14.2} -4.6 ${f * 15.4} -8.6 ${f * 16} -12.6Z`, '#5c5e77') + P(`M${f * 9} -4.6C${f * 10.2} -7.8 ${f * 12.4} -10 ${f * 14.6} -11C${f * 14.4} -7.4 ${f * 13.2} -4 ${f * 11.6} -1.8Z`, '#f29bb0');
    const fl = [[-6.2, -5.6], [6.4, -5], [-7, 3.4], [7.2, 3], [0, -8.4], [.2, 6.6]].map(([x, y]) => C(x, y, 1, '#fff6ea') + C(x, y, .4, '#e4575a')).join('');
    return sh(P(fr + 'Z', '#fff6ea', ink()) + str(pl, '#c3a888', .7, .9) + ear(-1) + ear(1) + E(0, -.4, 11.9, 11.3, '#f4a7b9', ink()) + P('M7.6 -8.6C10.4 -6.4 11.5 -3.4 11.4 -.4C11.4 5.8 6.4 10.5 0 10.5C-3 10.5 -5.6 9.6 -7.6 8C-2 9 4.4 6.6 7 1.6C8.6 -1.6 8.8 -5.4 7.6 -8.6Z', '#d97a95') + P('M-3 -10.9C-7.8 -9.6 -11.2 -5.6 -11.3 -1C-11.3 .2 -11.2 1.2 -10.8 2.2C-10.4 -3.4 -7.6 -8 -3 -10.9Z', '#fcd0d9') + str(ga, '#c9607f', .6, .8) + fl + C(0, -1, 3.4, '#fbd6de', ` stroke="${k}" stroke-width=".7"`) + C(0, -1, 1.2, '#e4575a', ink(.6))
      + P('M-1 14.4L-3.8 19L-1.9 18.600L-.6 20L.6 15ZM1 14.4L3.8 19L1.9 18.6L.6 20L-.6 15Z', '#9c2231', ink(.8)) + P('M-.6 13.6C-3.6 10 -7 9.8 -7.4 11.6C-7.8 13.4 -7.4 15.6 -6.6 16.4C-5 17.4 -2.4 16 -.6 13.6ZM.6 13.6C3.6 10 7 9.8 7.4 11.6C7.8 13.4 7.4 15.6 6.6 16.4C5 17.4 2.4 16 .6 13.6Z', '#e4575a', ink()) + str('M-2 13.2L-5 12.4M-2 14L-5 14.8M2 13.2L5 12.4M2 14L5 14.8', '#8c2330', .6) + C(0, 13.6, 1.5, '#f0857a', ink())); }
  let tk = ''; for (let q = 0; q < 11; q++) { const t = q / 10, x = -12.6 + 25.2 * t, y = 9.6 - 5.4 * (1 - (2 * t - 1) ** 2); tk += `M${f1(x)} ${f1(y - .9)}l0 2.1`; }
  return sh(P('M-13.6 9.6C-17.6 -1 -13.4 -14 1.4 -20C2.4 -18 1.8 -17.4 2.8 -16.600C14.4 -12.4 17.4 -1 13.6 9.6C10.6 5.4 5.4 3.8 0 3.8C-5.4 3.8 -10.6 5.4 -13.6 9.6Z', '#d23b36', ink()) + P('M3.4 -16C13.6 -11.6 16.6 -1.2 13.2 8.4C11.8 6.8 10 5.6 8 4.8C10.6 -2.4 9.6 -10.4 3.4 -16Z', '#a3262f') + P('M-4 -16.4C-12.2 -11.2 -15.4 -2.6 -13.4 6.6C-12.8 6 -12.2 5.4 -11.4 5C-12.6 -3.2 -10 -10.8 -4 -16.4Z', '#f0857a') + str('M1 -18.4C-.8 -10 -.8 -3 0 3.4M-7.6 -9.6C-9.4 -4.4 -9 0 -7.8 4.200M7.4 -9.6C9.4 -4.4 9 0 7.6 4.2', '#7c1a27', .8, .8)
    + P('M-14 10.6C-14.2 8.8 -13.4 7.6 -12 6.8C-8.6 4.2 -4.2 3 0 3C4.2 3 8.6 4.2 12 6.8C13.4 7.6 14.2 8.8 14 10.6C10.4 7.6 5.2 6.4 0 6.4C-5.2 6.4 -10.4 7.6 -14 10.6Z', '#fff6ea', ink()) + str(tk, '#b99c6b', .7)); };
const taleDetail = () => { const k = '#2b2138', ink = (w = .8) => ` stroke="${k}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`; return sh(P('M-2.2 11.2H2.2C1.6 15 2 19 1.5 26.4C1.4 28.2 -1.4 28.2 -1.5 26.4C-2 19 -1.6 15 -2.2 11.2Z', '#e2ab72', ink()) + P('M1.8 11.6C1.2 15 1.6 19 1.1 26.3C1 27.2 .3 27.6 -.3 27.500C.6 22 .2 16 .4 11.600Z', '#b0743a') + str('M-1.7 14.8C-.6 15.4 .6 15.4 1.6 14.8M-1.5 22.4C-.6 22.9 .5 22.9 1.4 22.4M-1.3 26.2C-.5 25.4 .5 25.4 1.3 26.2', '#8a5426', .55) + E(-.3, 18.6, .8, 1.1, '#b0743a', ` stroke="#8a5426" stroke-width=".4"`)
  + str('M1 24.4Q4 23.8 5.2 21.2', k, 1.5) + str('M1 24.4Q4 23.8 5.2 21.2', '#4f9a4a', .7) + P('M5 21.8C3.8 18.6 6.2 16 10 15.8C10.4 19.4 8.6 22.4 5 21.8Z', '#7cc05f', ink()) + P('M5 21.8L10 15.8C10.4 19.4 8.6 22.4 5 21.8Z', '#4f9a4a') + str('M5.2 21.6L8.8 17.4', '#2c6b41', .5) + P('M4 23C5.6 21.8 8 22.6 8.6 24.8C6.6 26 4.4 25.2 4 23Z', '#7cc05f', ink(.7))
  + P('M-4.6 18.400L-5.6 23.2L-3.6 22.6L-2.4 23.8L-1.8 18.6Z', '#3a4488', ink(.7)) + E(-3.1, 17.4, 2.4, 3.1, '#5a6cc0', ink()) + P('M-1.6 15C-.6 16.4 -.6 18.6 -1.7 19.800C-2.4 18.4 -2.4 16.4 -1.6 15Z', '#3a4488') + P('M-5.3 16.4C-4.3 17.6 -4.2 19.4 -4.8 20.6C-5.9 19.4 -6.1 17.6 -5.3 16.4Z', '#8294dc', ink(.5)) + C(-3.1, 13.9, 1.7, '#5a6cc0', ink(.7)) + P('M-3.7 12.5L-3.1 10.9L-2.5 12.5Z', '#efb93f', ink(.5)) + C(-3.8, 13.5, .35, k) + C(-2.4, 13.5, .35, k)); };
core.w.push(taleHat(72), taleHat(73)); core.x.push(taleDetail());
/* the older dress in a new ink, dress by dress; the plain suit's colours (d0) for the new dress */
const owns = Object.values(OLD_INKS), oldD = [];
for (let i = 0; i < BASE.d; i++) oldD.push(family(Object.keys(OLD_INKS).map(k => inks[k].d[i]), owns));
const d0 = Object.keys(OLD_INKS).map(k => inks[k].d[0].match(RE)), slot = j => line(owns.map((o, q) => [o, d0[q][j]]));
const PAL = { hi: slot(0), lo: slot(1), hi2: slot(2), m: slot(3), ed: slot(4), st: slot(5), ln: slot(7) };
const pal = own => Object.fromEntries(Object.entries(PAL).map(([k, f]) => [k, f(own)]));
for (const [k, own] of Object.entries(NEW_INKS)) inks[k] = { d: oldD.map(f => f(own)) };
for (const [k, own] of Object.entries({ ...OLD_INKS, ...NEW_INKS })) { const p = pal(own); for (let i = 26; i < 36; i++) inks[k].d.push(dress(i, p)); { const g = gid; gid = 7000; for (let i = TWO.d[0]; i < TWO.d[1]; i++) inks[k].d.push(two.dress(i, p)); gid = g; } }

/* ── written as the first drawings were: one line of JSON ── */
let stale = 0;
const put = (f, j) => { const s = JSON.stringify(j), p = new URL(f, DIR), was = existsSync(p) ? readFileSync(p, 'utf8') : null; if (was === s) return; stale++; if (CHECK) console.error(`${f} is not what the script writes`); else writeFileSync(p, s); };
put('leader-core.json', core);
for (const k of Object.keys(inks)) put(`leader-${k}.json`, inks[k]);
if (CHECK && stale) process.exit(1);
console.log(CHECK ? 'the leader\'s pieces are up to date' : `the leader's pieces: ${stale} file(s) written; skin ${core.s.length}, hair ${core.h.dark.length}, facial hair ${core.e.dark.length}, headwear ${core.w.length}, details ${core.x.length}, dress ${inks.gold.d.length} in ${Object.keys(inks).length} inks`);
