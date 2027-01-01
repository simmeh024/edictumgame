/* ───────── the Great Map (30 December 2026; docs/great-map.md; a lazy page) ─────────
   The owner asked for "one giant map that people can scroll through", with "fake islands that look real" in the blank
   spaces, every region on it, scattered and turned, and all of them equally bright. This is that map:
     - the regions' own land, from the map files every region already has (assets/maps-<region>), each at its place and
       angle in WORLD_AT (2026-12-28-air-routes.js), its edges bent a little, as no sea is square;
     - between them the uncharted islands, worked out from a fixed seed, so they are the same for everyone. Nobody can
       settle there, and the page says so;
     - names, computer nations' capitals, the player's own region with its nations, and the flights between regions.
   The picture is made of tiles of 256 pixels at seven scales. They are drawn by worldCore, which knows nothing of the
   page: it runs in two workers (its own text, from a blob), and on the page itself where a browser has none. A region's
   file is fetched when a tile first shows a part of it, so a look at one corner of the world costs a few of them.
   G is what the game lends this file (LZ_API.greatmap, 2027-01-02-great-map.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).greatmap = function (G) {
  'use strict';
  const { S, WMP, REG, REGIONS, REG_BY_ID, WORLD_AT, WORLD, regGrid, regnOf, regxLoad, regClimate, regDisabled, regLabel, regCount, regStatsSoon, obsRegionBtn, OBS, MAP, esc, fmt0, clamp, hash, flagSVG, natColor, territory, myId, render, go,
    flights, airPlaneAt, airlineOf, regDist, toRegion, dark, still, gwLine, laneShut, bridgeOn, fair } = G;

/* the world's terrain at any point, and its pictures. It stands alone: nothing outside this function is used in it, for its
   text is what a worker runs. The world is W by H hexes, wraps round from east to west, and is the same in every browser:
   the noise is made of whole-number hashes. */
function worldCore() {
  /* ── the world: its terrain at any point ── */
  const R3 = 0.8660254037844386, ROW0 = 0.5773502691896258;
  const lat2 = (x, y, o) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(o, 982451653)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const vn = (x, y, o) => { const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = lat2(ix, iy, o), b = lat2(ix + 1, iy, o), c = lat2(ix, iy + 1, o), d = lat2(ix + 1, iy + 1, o); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  /* noise of n octaves, 0 to 1 about a half */
  const fbm = (x, y, o, n) => { let v = 0, a = 1, t = 0; for (let k = 0; k < n; k++) { v += a * vn(x, y, o + k); t += a; a *= 0.5; x = x * 2.03 + 17.3; y = y * 2.03 + 9.1; } return v / t; };
  /* the same with sharp crests, for mountain chains */
  const ridge = (x, y, o, n) => { let v = 0, a = 1, t = 0; for (let k = 0; k < n; k++) { const q = 1 - Math.abs(2 * vn(x, y, o + k) - 1); v += a * q * q; t += a; a *= 0.5; x = x * 2.1 + 5.2; y = y * 2.1 + 1.3; } return v / t; };
  const cl01 = v => v < 0 ? 0 : v > 1 ? 1 : v, step = (a, b, v) => { v = cl01((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;

  function makeWorld(L) {
    const W = L.W, H = L.H, B = 128, BW = Math.ceil(W / B), BH = Math.ceil(H / B);
    const rects = Object.keys(L.at).map(id => { const [x, y, d] = L.at[id], a = d * Math.PI / 180, w = L.size[id][0], h = L.size[id][1]; return { id, x, y, w, h, d, c: Math.cos(a), s: Math.sin(a), rad: Math.sqrt(w * w + h * h) / 2, lat: L.lat[id], f: null }; });
    /* every chart is bent a little, as no sea is square: how far a point of the world is moved before it is looked up (bend) */
    const bd = [0, 0], bend = (x, y) => { bd[0] = (vn(x / 118, y / 118, 211) + 0.5 * vn(x / 52, y / 52, 213) - 0.75) * 46; bd[1] = (vn(x / 118 + 9, y / 118, 217) + 0.5 * vn(x / 52, y / 52 + 5, 219) - 0.75) * 46; return bd; };
    /* the regions near each bucket of the world */
    const near = Array.from({ length: BW * BH }, () => []);
    rects.forEach((r, i) => { const e = r.rad + 96; for (let by = Math.floor((r.y - e) / B); by <= Math.floor((r.y + e) / B); by++) for (let bx = Math.floor((r.x - e) / B); bx <= Math.floor((r.x + e) / B); bx++) if (by >= 0 && by < BH) near[by * BW + ((bx % BW) + BW) % BW].push(i); });
    const wx = x => ((x % W) + W) % W, buck = (x, y) => Math.min(BH - 1, Math.max(0, Math.floor(y / B))) * BW + Math.min(BW - 1, Math.floor(wx(x) / B));
    /* how far a point lies outside a region's chart (0 or less: inside it) */
    const lc = [0, 0], local = (r, x, y) => { let dx = wx(x - r.x); if (dx > W / 2) dx -= W; const dy = y - r.y; lc[0] = dx * r.c + dy * r.s + r.w / 2; lc[1] = dy * r.c - dx * r.s + r.h / 2; return lc; };
    const out = (r, x, y) => { local(r, x, y); const ax = Math.max(-lc[0], lc[0] - r.w), ay = Math.max(-lc[1], lc[1] - r.h); return ax > 0 && ay > 0 ? Math.sqrt(ax * ax + ay * ay) : Math.max(ax, ay); };
    const clear = (x0, y0) => { bend(x0, y0); const x = x0 + bd[0], y = y0 + bd[1]; let m = 90; for (const i of near[buck(x, y)]) { const d = out(rects[i], x, y); if (d < m) m = d; } return m; };
    /* latitude by height on the chart: the mean of the regions about it */
    const latAt = (() => { const n = 64, a = new Float32Array(n + 1); for (let k = 0; k <= n; k++) { const y = H * k / n; let s = 0, t = 0; for (const r of rects) { const l = (r.lat[0] + r.lat[1]) / 2, d = Math.max(0, Math.abs(y - r.y) - 120), g = 1 / (1 + d * d / 900) / (1 + Math.abs(r.lat[0] - r.lat[1]) / 30); s += l * g; t += g; } a[k] = s / t; }
      for (let q = 0; q < 6; q++) for (let k = 1; k < n; k++) a[k] = (a[k - 1] + 2 * a[k] + a[k + 1]) / 4; return y => { const f = cl01(y / H) * n, k = Math.min(n - 1, Math.floor(f)); return a[k] + (a[k + 1] - a[k]) * (f - k); }; })();

    /* ── the uncharted islands: cores {x, y, r, k}, laid out once from a fixed seed, the same for everyone ── */
    let s = 90210; const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const cores = [], isles = [], cb = Array.from({ length: BW * BH }, () => []);
    const gapTo = (x, y, r) => { let m = 1e9; for (const c of cores) { let dx = Math.abs(c.x - x); if (dx > W / 2) dx = W - dx; const dy = c.y - y, d = Math.sqrt(dx * dx + dy * dy) - c.r - r; if (d < m) m = d; } return m; };
    const add = (x, y, r, k, h) => { x = wx(x); const c = { x, y, r, k, h: h || 0.5 }; cores.push(c); const e = r * 1.7 + 26; for (let by = Math.floor((y - e) / B); by <= Math.floor((y + e) / B); by++) for (let bx = Math.floor((x - e) / B); bx <= Math.floor((x + e) / B); bx++) if (by >= 0 && by < BH) { const q = cb[by * BW + ((bx % BW) + BW) % BW]; if (!q.includes(c)) q.push(c); } return c; };
    const isle = (x, y, r, k) => isles.push({ x: wx(x), y, r, k });
    /* larger lands first, where there is room for them */
    for (const [want, r0, r1, tries] of [[13, 48, 98, 9000], [52, 24, 46, 14000], [150, 11, 22, 16000]]) for (let t = 0, n = 0; t < tries && n < want; t++) {
      const x = rnd() * W, y = 26 + rnd() * (H - 52), r = r0 + rnd() * (r1 - r0); if (clear(x, y) < Math.min(84, r * 0.72 + 6) || y < r || y > H - r || gapTo(x, y, r) < 9) continue; n++;
      /* a land is a few lobes, never a disc */
      const turn = rnd() * 6.283, lobes = r > 28 ? 3 + Math.floor(rnd() * 3) : 2, hh = 0.3 + 0.7 * rnd(); add(x, y, r * 0.72, 'land', hh);
      for (let q = 0; q < lobes; q++) { const a = turn + q * 6.283 / lobes + (rnd() - 0.5), d = r * (0.45 + 0.35 * rnd()); add(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9, r * (0.28 + 0.3 * rnd()), 'land', hh); }
      isle(x, y, r, 'land');
    }
    /* chains of volcanoes, bent like the seams they rose from */
    for (let t = 0, n = 0; t < 9000 && n < 64; t++) {
      let x = rnd() * W, y = 40 + rnd() * (H - 80), a = rnd() * 6.283; const bend = (rnd() - 0.5) * 0.35, len = 5 + Math.floor(rnd() * 8), pts = [];
      for (let q = 0; q < len; q++) { const r = (3.5 + 9 * rnd()) * (1 - Math.abs(q - len / 2) / len); if (clear(x, y) < r + 6 || y < 16 || y > H - 16 || gapTo(x, y, r) < 5) break; pts.push([x, y, r]); const d = 13 + 14 * rnd(); x += Math.cos(a) * d; y += Math.sin(a) * d; a += bend + (rnd() - 0.5) * 0.3; }
      if (pts.length < 4) continue; n++; for (const [px, py, r] of pts) add(px, py, r, 'fire', 0.9); const m = pts[pts.length >> 1]; isle(m[0], m[1], pts.length * 9, 'chain');
    }
    /* rings of coral in warm water, and skerries about everything else */
    for (let t = 0, n = 0; t < 9000 && n < 90; t++) { const x = rnd() * W, y = rnd() * H, r = 5 + 8 * rnd(); if (Math.abs(latAt(y)) > 27 || clear(x, y) < r + 7 || gapTo(x, y, r) < 6) continue; n++; add(x, y, r, 'ring'); if (r > 9) isle(x, y, r * 1.4, 'ring'); }
    for (let t = 0, n = 0; t < 20000 && n < 760; t++) { const x = rnd() * W, y = 12 + rnd() * (H - 24), r = 2 + 6 * rnd() * rnd(); if (clear(x, y) < r + 7 || gapTo(x, y, r) < 3) continue; n++; add(x, y, r, 'rock', 0.3); }

    /* the height of the uncharted world at a point: above 0 is land; -1 the deep. det: how much fine detail is wanted */
    const o1 = { h: 0, m: 0 };
    function isleAt(x, y, det) {
      const b = buck(x, y), L0 = cb[b]; o1.h = -1; o1.m = 0; if (!L0.length) return o1;
      let hit = false; for (const c of L0) { let dx = x - c.x; if (dx > W / 2) dx -= W; else if (dx < -W / 2) dx += W; const dy = y - c.y, e = c.r * 1.7 + 26; if (dx * dx + dy * dy < e * e) { hit = true; break; } } if (!hit) return o1;
      const px = x, u = fbm(px / 34, y / 34, 11, 3) - 0.5, v = fbm(px / 34 + 31, y / 34 + 7, 23, 3) - 0.5, n = fbm(px / 15, y / 15, 41, det ? 5 : 4) - 0.5;
      const m2 = fbm(x / 6.5, y / 6.5, 47, det ? 4 : 3) - 0.5; let best = -1, hh = 0;
      for (const c of L0) {
        const k = Math.min(1, c.r / 26), qx = x + u * 46 * k, qy = y + v * 46 * k; let dx = qx - c.x; if (dx > W / 2) dx -= W; else if (dx < -W / 2) dx += W; const dy = qy - c.y, d = Math.sqrt(dx * dx + dy * dy);
        let e; if (c.k === 'ring') { const q = Math.abs(d - c.r * 0.8); e = 0.16 - q / 4.2 + n * 0.9; if (d < c.r * 0.8 && e < -0.3) e = -0.3; } else { const q = d / c.r; e = (1 - q) * (c.r < 14 ? 0.42 + c.r * 0.02 : 0.7) + (c.r < 14 ? n * 0.5 + m2 * 0.85 : n * 1.05); if (e < 0 && c.r >= 14) e = -0.02 - Math.max(-e * 1.5, (d - c.r * 1.1) / 22); if (c.r < 14) e = Math.max(e, -0.2 - (d - c.r) / 14); }
        if (e > best) { best = e; hh = c.h; }
      }
      /* open sea between it and every region's chart, with a coast of its own rather than a straight edge */
      const q = clear(x, y); if (q < 20) best -= (1 - q / 20) * (1 - q / 20) * (1.5 + n * 1.2) + (q < 4 ? 1 : 0);
      o1.h = best < -1 ? -1 : best; o1.m = hh; return o1;
    }

    /* ── a region's land, from its hexes: heights (a byte each) and paint, smooth between them ── */
    function fill(id, c, r, T, Bm, geo) {
      const q = rects.find(a => a.id === id); if (!q) return; const N = c * r, h = new Int8Array(N), rgb = new Uint8Array(N * 3), nb = (i, k) => { const y = (i / c) | 0, x = i - y * c, o = y & 1; const [dx, dy] = k < 2 ? [k ? 1 : -1, 0] : [(k & 1 ? 0 : -1) + o, k < 4 ? -1 : 1]; const X = x + dx, Y = y + dy; return X < 0 || Y < 0 || X >= c || Y >= r ? -1 : Y * c + X; };
      /* how far each sea hex lies from land, up to 9 */
      const d = new Uint8Array(N).fill(9); let fr = []; for (let i = 0; i < N; i++) if (T[i] >= 2) { d[i] = 0; fr.push(i); }
      for (let st = 1; st < 9; st++) { const nx = []; for (const i of fr) for (let k = 0; k < 6; k++) { const j = nb(i, k); if (j >= 0 && d[j] > st) { d[j] = st; nx.push(j); } } fr = nx; }
      const base = [0, 0, 26, 58, 100];
      for (let i = 0; i < N; i++) { if (T[i] < 2) { h[i] = -(20 + d[i] * 12); continue; } let s0 = base[T[i]] * 2, w = 2; for (let k = 0; k < 6; k++) { const j = nb(i, k); if (j < 0) continue; s0 += T[j] < 2 ? 6 : base[T[j]]; w++; } h[i] = Math.max(14, s0 / w); }
      const p = [0, 0, 0];
      for (let i = 0; i < N; i++) { const y = (i / c) | 0, la = q.lat[0] + (q.lat[1] - q.lat[0]) * y / r; if (T[i] >= 2) paint(p, Bm[i] || 1, la, geo.wet || 0, h[i] / 127); else { p[0] = p[1] = p[2] = 0; } rgb[i * 3] = p[0]; rgb[i * 3 + 1] = p[1]; rgb[i * 3 + 2] = p[2]; }
      /* the shore hexes of the sea take their neighbours' paint, so a smooth coast has the land's colour to its edge */
      for (let i = 0; i < N; i++) if (T[i] < 2 && d[i] <= 2) { let a = 0, b = 0, e = 0, n = 0; for (let k = 0; k < 6; k++) { let j = nb(i, k); if (j >= 0 && T[j] < 2 && d[i] === 2) { let jj = -1; for (let m = 0; m < 6 && jj < 0; m++) { const z = nb(j, m); if (z >= 0 && T[z] >= 2) jj = z; } j = jj; } if (j >= 0 && T[j] >= 2) { a += rgb[j * 3]; b += rgb[j * 3 + 1]; e += rgb[j * 3 + 2]; n++; } } if (n) { rgb[i * 3] = a / n; rgb[i * 3 + 1] = b / n; rgb[i * 3 + 2] = e / n; } }
      q.f = { c, r, h, rgb };
    }
    /* what lies at a point of a region: o2.h its height, o2.r/g/b its paint; false outside every chart that is in */
    const o2 = { h: 0, r: 0, g: 0, b: 0, q: null };
    function regionAt(x0, y0) {
      bend(x0, y0); const x = x0 + bd[0], y = y0 + bd[1];
      for (const i of near[buck(x, y)]) {
        const q = rects[i]; local(q, x, y); const lx = lc[0], ly = lc[1]; if (lx < 0 || ly < 0 || lx > q.w || ly > q.h) continue;
        o2.q = q; if (!q.f) { o2.h = -1; return true; }
        const { c, r, h, rgb } = q.f; let v = (ly - ROW0) / R3; if (v < 0) v = 0; else if (v > r - 1.001) v = r - 1.001; const r0 = v | 0, fy = v - r0;
        let hs = 0, a = 0, b = 0, g = 0, w = 0;
        for (let k = 0; k < 2; k++) { const R = r0 + k; let u = lx - 0.5 - 0.5 * (R & 1); if (u < 0) u = 0; else if (u > c - 1.001) u = c - 1.001; const c0 = u | 0, fx = u - c0, i0 = R * c + c0, wy = k ? fy : 1 - fy, w0 = wy * (1 - fx), w1 = wy * fx;
          hs += h[i0] * w0 + h[i0 + 1] * w1; const j = i0 * 3; if (rgb[j] + rgb[j + 1]) { a += rgb[j] * w0; g += rgb[j + 1] * w0; b += rgb[j + 2] * w0; w += w0; } if (rgb[j + 3] + rgb[j + 4]) { a += rgb[j + 3] * w1; g += rgb[j + 4] * w1; b += rgb[j + 5] * w1; w += w1; } }
        o2.h = hs / 127; if (w > 0) { o2.r = a / w; o2.g = g / w; o2.b = b / w; } else { o2.r = 0; o2.g = 0; o2.b = 0; } return true;
      }
      return false;
    }

    function spot(id, cell) { const q = rects.find(a => a.id === id); if (!q) return null; const c = q.w - 1, R = Math.floor(cell / c), lx = cell % c + 0.5 * (R & 1) + 0.5 - q.w / 2, ly = R * R3 + ROW0 - q.h / 2, X = q.x + lx * q.c - ly * q.s, Y = q.y + lx * q.s + ly * q.c; let x = X, y = Y;
      for (let k = 0; k < 12; k++) { bend(x, y); x = X - bd[0]; y = Y - bd[1]; } return [wx(x), y]; }

    /* the colour of land: biome k (the game's: 1 fields, 2 forest, 3 marsh, 4 steppe, 5 hills, 6 mountains, 7 polder), latitude, how wet, height */
    const PAL = { 1: [[132, 146, 104], [139, 163, 92], [163, 166, 88]], 2: [[84, 112, 92], [78, 118, 70], [62, 108, 58]], 3: [[116, 136, 112], [104, 140, 104], [92, 134, 88]], 4: [[168, 164, 126], [196, 178, 120], [214, 187, 127]], 5: [[136, 134, 108], [148, 142, 96], [168, 148, 98]], 6: [[142, 138, 130], [138, 128, 112], [150, 126, 100]], 7: [[142, 160, 104], [152, 180, 98], [160, 180, 92]] };
    function paint(p, k, la, wet, h) {
      const a = Math.abs(la), P = PAL[k] || PAL[1], cold = step(38, 62, a), hot = 1 - step(16, 34, a), dry = cl01(-wet) * (k === 1 || k === 5 ? 0.55 : 0.2) * (1 - cold);
      for (let i = 0; i < 3; i++) { let v = mix(mix(P[1][i], P[2][i], hot), P[0][i], cold); v = mix(v, [208, 180, 124][i], dry); p[i] = v; }
      /* snow: the far north and south, and high ground on the way there */
      const snow = Math.max(step(66, 76, a), step(0.5, 0.86, h + (a - 48) / 60) * step(30, 58, a)); for (let i = 0; i < 3; i++) p[i] = mix(p[i], [238, 243, 246][i], snow * 0.92);
    }

    const SEA = { light: [[150, 201, 203], [92, 158, 182], [52, 112, 150], [38, 88, 126]], dark: [[74, 130, 142], [42, 92, 114], [24, 60, 84], [17, 44, 66]] };
    /* a picture of w × h pixels whose corner is at (x0, y0), z pixels to a hex: RGBA */
    function draw(x0, y0, z, w, h, theme) {
      const wob = z >= 5 ? 0 : z <= 1.5 ? 1 : (5 - z) / 3.5, pw = w + 2, ph = h + 2, Z = new Float32Array(pw * ph), C = new Float32Array(pw * ph * 3), px = new Uint8ClampedArray(w * h * 4), sea = SEA[theme] || SEA.light, dark = theme === 'dark', p = [0, 0, 0], det = z >= 1.5, dim = dark ? 0.8 : 1;
      for (let j = 0; j < ph; j++) { const y = y0 + (j - 0.5) / z, la = latAt(y), al = Math.abs(la);
        for (let i = 0; i < pw; i++) { const x = wx(x0 + (i - 0.5) / z), k = j * pw + i, inR = y >= 0 && y < H && (wob ? regionAt(wx(x + (fbm(x / 11, y / 11, 101, 3) - 0.5) * 13 * wob), Math.max(0, y + (fbm(x / 11 + 40, y / 11, 103, 3) - 0.5) * 13 * wob)) : regionAt(x, y)); let v = inR ? o2.h : -1, rr = 0, gg = 0, bb = 0;
          if (inR) { rr = o2.r; gg = o2.g; bb = o2.b; if (v > -0.45) { const n = fbm(x / 2.6, y / 2.6, 71, det ? 4 : 2) - 0.5; v += v > 0 ? n * (0.045 + v * 0.6) + (v > 0.4 ? (ridge(x / 5, y / 5, 5, 3) - 0.35) * 0.5 * (v - 0.3) : 0) : n * 0.24; } if (rr + gg === 0 && v > 0) v = -0.01; }
          const s1 = isleAt(x, y, det); if (s1.h > v) { v = s1.h; if (v > 0) { const m = s1.m, rg = ridge(x / 22, y / 22, 5, det ? 5 : 3), up = (v / (0.55 + v)) * 1.5 * (0.3 + m * 0.7) * (0.12 + rg * 1.5) * (0.72 + 0.56 * vn(x / 47, y / 47, 53)), wt = fbm(x / 24, y / 24, 61, 3) + (al < 10 ? 0.12 : al > 14 && al < 32 ? -0.12 : 0), wd = fbm(x / 9, y / 9, 67, 3);
              v = 0.04 + up; if (v > 0.8) v = 0.8 + (v - 0.8) * 0.35; const b = v > 0.58 ? 6 : v > 0.4 ? (wd > 0.52 ? 2 : 5) : wt < 0.42 ? 4 : wd > 0.5 ? 2 : wt > 0.62 && v < 0.12 ? 3 : 1; paint(p, b, la, (wt - 0.5) * 2, v); if (v < 0.07 && al < 40) { p[0] = mix(p[0], 224, 0.55); p[1] = mix(p[1], 208, 0.55); p[2] = mix(p[2], 160, 0.55); } rr = p[0]; gg = p[1]; bb = p[2]; } }
          Z[k] = v; if (v > 0) { C[k * 3] = rr; C[k * 3 + 1] = gg; C[k * 3 + 2] = bb; }
          else { /* the sea by its depth, over a floor with rises and trenches of its own */
            const fl = fbm(x / 150, y / 150, 83, 4) * 0.5 + ridge(x / 260, y / 260, 91, 3) * 0.32, q = cl01(-v * 1.25 - 0.06), a = q < 0.4 ? q / 0.4 : q < 0.8 ? (q - 0.4) / 0.4 : 1, c0 = q < 0.4 ? sea[0] : sea[1], c1 = q < 0.4 ? sea[1] : sea[2];
            const dp = q >= 0.8 ? cl01((fl - 0.28) * 1.9) * 0.85 : cl01((fl - 0.28) * 1.9) * 0.85 * (q / 0.8) * (q / 0.8); for (let t = 0; t < 3; t++) C[k * 3 + t] = mix(mix(c0[t], c1[t], a), sea[3][t], dp);
            if (al > 66) { const ice = step(0.5, 0.56, fbm(x / 13, y / 13, 97, det ? 5 : 4) + (al - 72) / 60) * 0.9; if (ice > 0) for (let t = 0; t < 3; t++) C[k * 3 + t] = mix(C[k * 3 + t], [226, 236, 241][t], ice); } }
        } }
      const kz = 2.1 * Math.min(1.6, Math.max(0.55, z * 0.8));
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j + 1) * pw + i + 1, o = (j * w + i) * 4, v = Z[k]; let l = 1;
        if (v > 0) { const gx = Math.max(0, Z[k + 1]) - Math.max(0, Z[k - 1]), gy = Math.max(0, Z[k + pw]) - Math.max(0, Z[k - pw]); l = 1 - (gx + gy) * kz; l = l < 0.52 ? 0.52 : l > 1.38 ? 1.38 : l; if (z >= 0.6 && (Z[k + 1] <= 0 || Z[k - 1] <= 0 || Z[k + pw] <= 0 || Z[k - pw] <= 0)) l *= 0.74; l *= dim; }
        px[o] = C[k * 3] * l; px[o + 1] = C[k * 3 + 1] * l; px[o + 2] = C[k * 3 + 2] * l; px[o + 3] = 255; }
      return px;
    }
    const chartAt = (x, y) => y >= 0 && y < H && regionAt(x, y) && o2.q ? o2.q.id : '';
    return { W, H, rects, isles, spot, chartAt, cores, clear, latAt, isleAt, regionAt, fill, draw, wx };
  }

  /* a region's land and biomes from its map file's entry: the game's own mapUnpack and mapBiomes (0020), said again here
     because a worker cannot reach them. An entry whose checksums do not come out is left blank (null), and
     test/great-map.test.mjs decodes every region with both */
  function decode(b) {
    const cols = b.c, rows = b.r, N = cols * rows, nbr = new Int32Array(N * 6).fill(-1), DE = [[1, 0], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1]], DO = [[1, 0], [1, 1], [0, 1], [-1, 0], [0, -1], [1, -1]];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const D = r & 1 ? DO : DE, i = (r * cols + c) * 6; for (let d = 0; d < 6; d++) { const x = c + D[d][0], y = r + D[d][1]; if (x >= 0 && x < cols && y >= 0 && y < rows) nbr[i + d] = y * cols + x; } }
    const sum = a => { let h = 2166136261; for (let i = 0; i < a.length; i++) h = Math.imul(h ^ a[i], 16777619); return h >>> 0; };
    const bits = (s, np) => { const raw = atob(s), P = new Uint16Array(np).fill(1024); let pos = 1, code = 0, range = 0xFFFFFFFF; const nx = () => pos < raw.length ? raw.charCodeAt(pos++) : (pos++, 0);
      for (let i = 0; i < 4; i++) code = (code * 256 + nx()) >>> 0;
      return k => { const p = P[k], bound = (range >>> 11) * p; let v = 0; if (code < bound) { range = bound; P[k] = p + ((2048 - p) >> 3); } else { code -= bound; range -= bound; P[k] = p - (p >> 3); v = 1; } while (range < 16777216) { range = range * 256 >>> 0; code = (code * 256 + nx()) >>> 0; } return v; }; };
    const L = new Uint8Array(N), T = new Uint8Array(N), B = new Uint8Array(N), q = new Int32Array(9), v = new Uint8Array(9), nb = (i, d) => i < 0 ? -1 : nbr[i * 6 + d]; let bit = bits(b.t, 4096);
    for (let i = 0; i < N; i++) {
      q[0] = nb(i, 3); q[1] = nb(i, 4); q[2] = nb(i, 5); q[3] = nb(q[0], 3); q[4] = nb(q[1], 3); q[5] = nb(q[1], 5); q[6] = nb(q[2], 0); q[7] = nb(q[1], 4); q[8] = nb(q[2], 5);
      let k = 0; for (let j = 0; j < 9; j++) { v[j] = q[j] < 0 ? 0 : L[q[j]]; k = k * 2 + (v[j] > 0 ? 1 : 0); } if (!bit(k)) continue;
      k = 0; for (let j = 0; j < 7; j++) k = k * 3 + Math.min(2, v[j]); if (!bit(512 + k)) { L[i] = 1; continue; }
      k = v[0] >= 2 ? 1 : 0; for (let j = 0; j < 7; j++) k = k * 2 + (v[j] >= 3 ? 1 : 0); L[i] = bit(2699 + k) ? 3 : 2;
    }
    const dw = new Int8Array(N).fill(-1); let fr = []; for (let i = 0; i < N; i++) { T[i] = L[i] ? L[i] + 1 : 0; if (T[i]) { dw[i] = 0; fr.push(i); } }
    for (let st = 1; st <= 2; st++) { const nx = []; for (const i of fr) for (let d = 0; d < 6; d++) { const j = nbr[i * 6 + d]; if (j >= 0 && dw[j] < 0) { dw[j] = st; T[j] = 1; nx.push(j); } } fr = nx; }
    for (let k = 0; k + 1 < b.x.length; k += 2) T[b.x[k]] = b.x[k + 1];
    if (sum(T) !== b.h) return null;
    /* how near the sea a land hex lies: 0 on it, 1 beside such a hex, 2 further in, which is all the biomes ask */
    const near = new Uint8Array(N).fill(2); for (let i = 0; i < N; i++) if (T[i] >= 2) for (let d = 0; d < 6; d++) { const j = nbr[i * 6 + d]; if (j < 0 || T[j] < 2) { near[i] = 0; break; } }
    for (let i = 0; i < N; i++) if (near[i] === 0 && T[i] >= 2) for (let d = 0; d < 6; d++) { const j = nbr[i * 6 + d]; if (j >= 0 && near[j] === 2) near[j] = 1; }
    bit = bits(b.b, 4116); const nk = (i, d) => { const j = nbr[i * 6 + d]; return j < 0 || T[j] < 2 ? 0 : T[j] === 4 ? 6 : j < i ? B[j] : 0; };
    for (let i = 0; i < N; i++) if (T[i] === 4) B[i] = 6;
    for (let i = 0; i < N; i++) { const t = T[i]; if (t < 2 || t > 3) continue; const k = ((nk(i, 3) * 7 + nk(i, 4)) * 7 + nk(i, 5)) * 3 + near[i]; B[i] = t === 3 ? bit(k) ? 2 : 5 : bit(1029 + k) ? 1 : bit(2058 + k) ? 2 : bit(3087 + k) ? 3 : 4; }
    return { T, B: sum(B) === b.bh ? B : B.map((x, i) => T[i] === 4 ? 6 : T[i] === 3 ? 5 : T[i] === 2 ? 1 : 0) };
  }
  return { makeWorld, decode };
}
/* what a worker does: takes the layout, then a region's map file or the order for a tile, one after the other */
function worldWorker(self, core) {
  let w = null; const C = core();
  self.onmessage = e => { const m = e.data;
    if (m.t === 'init') { w = C.makeWorld(m.L); return; }
    if (m.t === 'fill') { const v = C.decode(m.e); if (v) w.fill(m.id, m.e.c, m.e.r, v.T, v.B, m.geo); self.postMessage({ t: 'fill', id: m.id, ok: !!v }); return; }
    if (m.t === 'tile') { const px = w.draw(m.x, m.y, m.z, 256, 256, m.th); self.postMessage({ t: 'tile', k: m.k, px: px.buffer }, [px.buffer]); }
  };
}

  /* ── the layout, and the world on this page (for places and names; the workers have their own) ── */
  const LAYOUT = (() => { const at = {}, size = {}, lat = {}; for (const R of REGIONS) { const p = WORLD_AT[R.id]; if (!p) continue; const g = regGrid(R); at[R.id] = p; size[R.id] = [g.cols + 1, Math.round(g.rows * 0.8660254 + 1)]; lat[R.id] = R.id === 'meridian' ? [62, 20] : R.geo.lat; } return { W: WORLD.W, H: WORLD.H, at, size, lat }; })();
  const core = worldCore(), world = core.makeWorld(LAYOUT), W = WORLD.W, H = WORLD.H, RECT = Object.fromEntries(world.rects.map(r => [r.id, r]));
  const wrapD = d => ((d % W) + W * 1.5) % W - W / 2;

  /* ── names: invented ones, given out in a fixed order, so an island has the same name for everyone ── */
  const FIRST = 'Kettle Lantern Cormorant Teacup Magpie Postponed Umbrella Whistling Sevenbell Oldboot Saltbox Halfmoon Candlewick Ironmonger Biscuit Thimble Widowmaker Fogbound Mislaid Puffin Tumbledown Rumour Anchorless Gannet Quarrel Drizzle Foghorn Unlisted Pepperpot Lastlight Seventh Marmalade Pocketwatch Driftglass Hobnail Sandpiper Ropemaker Fishbone Nettle Wickerwork Barnacle Sleepwalker Tinderbox Clockmaker Overcoat Moth Bellwether Kelpie Cinder Undertow Parasol Turnstone Bittern Wintering Rusted Slipknot Oyster Forgetful Mapmaker Counterfeit Plover Tallow Curlew Bramble Hourglass Ledger Ambling Brine Cuttlefish Windfall Shearwater Doubtful Tidewrack Fennel Pilchard Buttonhole Spindle Errant Corkscrew Hushed Petrel Kingfisher Gravel Inkwell Samphire Vagrant Longshadow Whelk Mooring Tarpaulin Squall Limpet Halyard Thistledown Applecart Quill Sundial Murmuring Lapwing Crooked Bosun Firefly Eelgrass Penny Hollowtree Nightjar Sorrel Baker Unposted Dogwatch'.split(' '),
    KIND = { land: ['Island', 'Isle', 'Holm', 'Land'], chain: ['Islands', 'Skerries', 'Chain'], ring: ['Atoll', 'Reef', 'Cays'] },
    SEAS = ['Sea of Second Thoughts', 'The Long Swell', 'The Idle Fathoms', 'Sea of Small Hours', 'Gulf of Good Intentions', 'The Lantern Deep', 'Sea of Borrowed Time', 'The Patient Sea', 'Strait of Lost Gloves', 'The Herring Road', 'Sea of Old Charts', 'The Wandering Shelf', 'Sea of Faint Applause', 'The Overdue Waters', 'Sea of Loose Ends', 'The Blue Adjournment', 'Sea of Unread Letters', 'The Cold Kettle'];
  const ISLES = (() => { const used = new Set(); return world.isles.map((q, i) => { const K = KIND[q.k]; for (let t = 0; ; t++) { const nm = `${FIRST[(i * 37 + t * 11) % FIRST.length]} ${q.k === 'land' && q.r > 40 && t < 3 ? 'Land' : K[(i + t + ((i / FIRST.length) | 0)) % K.length]}`; if (!used.has(nm)) { used.add(nm); return { ...q, nm }; } } }); })();
  /* the seas stand where the most water is, well apart */
  const SEA_AT = (() => { const P = []; for (let y = 70; y < H - 60; y += 46) for (let x = 0; x < W; x += 46) { let d = 1e9; for (const r of world.rects) { const dx = Math.abs(wrapD(x - r.x)), dy = Math.abs(y - r.y); d = Math.min(d, Math.sqrt(dx * dx + dy * dy) - (r.w + r.h) / 4); } for (const q of world.cores) if (q.r > 16) { const dx = Math.abs(wrapD(x - q.x)), dy = Math.abs(y - q.y); d = Math.min(d, Math.sqrt(dx * dx + dy * dy) - q.r + 14); } P.push([d, x, y]); }
    P.sort((a, b) => b[0] - a[0] || a[1] - b[1]); const out = []; for (const [d, x, y] of P) { if (out.length >= SEAS.length || d < 18) break; if (out.every(o => Math.hypot(wrapD(o.x - x), o.y - y) > 430)) out.push({ x, y, nm: SEAS[out.length] }); } return out; })();

  /* ── the workers, and the tiles they draw ── */
  const Z0 = 1024 / W, LV = 7, lvZ = k => Z0 * 2 ** k, tiles = new Map(), KEEP = 180; let crew = null, seq = 0, tick = 0;
  /* a tile: {k, tx, ty, th, cv (its picture), miss (the regions that were not in yet), at (when it was drawn), out (asked for), use} */
  const STATE = Object.fromEntries(world.rects.map(r => [r.id, { s: '', t: 0 }]));
  function team() {
    if (crew) return crew; crew = [];
    const got = m => { if (m.t === 'tile') landed(m.k, new Uint8ClampedArray(m.px)); else if (!m.ok) STATE[m.id].s = 'bad'; };
    try { const url = URL.createObjectURL(new Blob([`(${worldWorker})(self,${worldCore});`], { type: 'text/javascript' })), n = (navigator.hardwareConcurrency || 2) > 3 ? 2 : 1;
      for (let i = 0; i < n; i++) { const w = new Worker(url), o = { w, busy: 0, send: (m, tr) => w.postMessage(m, tr || []) }; w.onmessage = e => { if (e.data.t === 'tile') o.busy--; got(e.data); draw(); }; w.onerror = () => { crew = [slow(got)]; for (const t of tiles.values()) t.out = 0; for (const id in STATE) if (STATE[id].s === 'in') STATE[id].s = ''; draw(); }; w.postMessage({ t: 'init', L: LAYOUT }); crew.push(o); }
    } catch (e) { crew = [slow(got)]; }
    return crew;
  }
  /* the same work on the page, a tile at a time, for a browser without workers */
  function slow(got) { const o = { busy: 0, slow: 1, send(m) { setTimeout(() => { let r = null; if (m.t === 'fill') { const v = core.decode(m.e); if (v) world.fill(m.id, m.e.c, m.e.r, v.T, v.B, m.geo); r = { t: 'fill', id: m.id, ok: !!v }; } else if (m.t === 'tile') { r = { t: 'tile', k: m.k, px: world.draw(m.x, m.y, m.z, 256, 256, m.th).buffer }; o.busy--; } if (r) got(r); draw(); }, 0); } }; return o; }
  function landed(key, px) {
    const t = tiles.get(key); if (!t) return; t.out = 0; t.at = Date.now(); t.stale = t.need.some(id => !t.with.includes(id) && STATE[id].s === 'in') ? 1 : 0; t.miss = t.need.filter(id => !t.with.includes(id));
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; cv.getContext('2d').putImageData(new ImageData(px, 256, 256), 0, 0); t.cv = cv;
    if (tiles.size > KEEP) { const L = [...tiles.entries()].filter(([, q]) => q.k > 0 && !q.out).sort((a, b) => a[1].use - b[1].use); for (const [kk] of L.slice(0, tiles.size - KEEP)) tiles.delete(kk); }
  }
  /* a region's map file, once a tile shows a part of it: at most six under way */
  const MAPS = () => { try { return window.__edictum.maps.r; } catch (e) { return null; } }, URLS = () => { try { return window.__edictum.mapUrls || {}; } catch (e) { return {}; } };
  let loading = 0;
  function want(id) {
    const q = STATE[id], now = Date.now(); if (q.s === 'in' || q.s === 'load' || q.s === 'bad' && now - q.t < 3e4) return;
    const take = () => { const M = MAPS(), e = M && M[id]; if (!e) return false; for (const o of team()) o.send({ t: 'fill', id, e: { c: e.c, r: e.r, t: e.t, x: e.x, h: e.h, b: e.b, bh: e.bh }, geo: { wet: (REG_BY_ID[id].geo || {}).wet || 0 } }); PLACE[id] = e.p || {}; if (id !== REG.id) delete M[id]; q.s = 'in'; q.t = Date.now(); for (const t of tiles.values()) if (t.need.includes(id) && !t.with.includes(id)) t.stale = 1; return true; };
    if (take()) return; const u = URLS()[id]; if (!u) { q.s = 'bad'; q.t = now; return; } if (loading >= 6) return;
    loading++; q.s = 'load'; q.t = now; const s = document.createElement('script'); s.src = u; s.async = true; s.onload = s.onerror = () => { loading--; s.remove(); q.s = ''; if (!take()) { q.s = 'bad'; q.t = Date.now(); } draw(); }; document.head.appendChild(s);
  }
  /* the computer nations' capitals of the regions that are in: {region: {nation: hex}} */
  const PLACE = {};
  /* the regions a box of the world may show */
  const inBox = (x, y, w, h) => world.rects.filter(r => { const dx = Math.max(0, Math.abs(wrapD(r.x - x - w / 2)) - w / 2), dy = Math.max(0, Math.abs(r.y - y - h / 2) - h / 2); return dx * dx + dy * dy < (r.rad + 44) * (r.rad + 44); }).map(r => r.id);
  function tile(k, tx, ty) {
    const n = 4 << k, X = ((tx % n) + n) % n, th = dark() ? 'dark' : 'light', key = `${th}|${k}|${X}|${ty}`; let t = tiles.get(key);
    if (!t) { const z = lvZ(k), s = 256 / z; t = { k, tx: X, ty, th, key, cv: null, need: inBox(X * s, ty * s, s, s), with: [], miss: [], at: 0, out: 0, stale: 0, use: 0 }; tiles.set(key, t); }
    t.use = ++seq; return t;
  }
  /* hands the workers the tiles that are wanted, nearest to the middle first; one that is only out of date waits until the
     regions it shows are in, or a second has gone by */
  function order(L) {
    const C = team(), now = Date.now(); for (const t of L) for (const id of t.need) want(id);
    for (const t of L) { if (t.out || t.cv && !t.stale) continue; if (t.cv && now - t.at < 1000 && t.need.some(id => STATE[id].s === 'load')) { clearTimeout(tick); tick = setTimeout(draw, 1000); continue; }
      const o = C.reduce((a, b) => b.busy < a.busy ? b : a); if (o.busy >= (o.slow ? 1 : 2)) break; o.busy++; t.out = 1; t.with = t.need.filter(id => STATE[id].s === 'in'); const z = lvZ(t.k); o.send({ t: 'tile', k: t.key, x: t.tx * 256 / z, y: t.ty * 256 / z, z, th: t.th }); }
  }

  /* ── the view ── */
  const V = () => WMP.v || (WMP.v = home()), Zmax = 15, fit = (w, h) => Math.max(h / H, w / W);
  function home() { const n = S.nation && !OBS ? myId() : '', T = n ? territory() : null, i = T ? T.byId[n] : undefined, c = i === undefined ? undefined : T.list[i].cap, p = c === undefined ? null : world.spot(REG.id, c), r = RECT[REG.id]; return { x: p ? p[0] : r.x, y: p ? p[1] : r.y, z: 1.9 }; }
  function hold(v, w, h) { v.z = clamp(v.z, fit(w, h), Zmax); v.x = ((v.x % W) + W) % W; const m = h / 2 / v.z; v.y = clamp(v.y, m, Math.max(m, H - m)); return v; }
  let raf = 0, done = false, fly = null, size = [0, 0], spots = [];
  function draw() { if (!raf && typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(frame); }
  /* moves the view there, in half a second (at once for a player who prefers less motion) */
  function goto(x, y, z) { const v = V(); if (still()) { WMP.v = { x, y, z }; draw(); return; } fly = { t: performance.now(), a: { ...v }, b: { x: v.x + wrapD(x - v.x), y, z } }; draw(); }
  function frame(t) {
    raf = 0; const cv = document.getElementById('wmp-cv'); if (!cv || S.view !== 'greatmap') { fly = null; return; }
    const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1); if (!w || !h) { setTimeout(draw, 250); return; }
    if (!cv.dataset.on) { cv.dataset.on = '1'; hands(cv); } size = [w, h];
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    /* another page asked for a region: straight there, not across half the world */
    if (WMP.want) { const r = RECT[WMP.want]; WMP.want = ''; if (r) { fly = null; WMP.v = { x: r.x, y: r.y, z: near(r) }; } }
    let v = V(); if (fly) { const q = clamp((t - fly.t) / 520, 0, 1), e = q < 0.5 ? 2 * q * q : 1 - (2 - 2 * q) * (2 - 2 * q) / 2, { a, b } = fly; v = WMP.v = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, z: a.z * (b.z / a.z) ** e }; if (q >= 1) fly = null; } hold(v, w, h);
    const moving = paint(cv.getContext('2d'), v, w, h, dpr);
    if (fly || moving && !still()) { if (fly) draw(); else { clearTimeout(frame.t); frame.t = setTimeout(draw, 40); } }
  }
  const zoomBy = (f, px, py) => { const v = V(), [w, h] = size; if (!w) return; const z = clamp(v.z * f, fit(w, h), Zmax), dx = px === undefined ? 0 : px - w / 2, dy = py === undefined ? 0 : py - h / 2; fly = null; WMP.v = hold({ x: v.x + dx / v.z - dx / z, y: v.y + dy / v.z - dy / z, z }, w, h); draw(); };

  /* ── the picture ── */
  const css = () => { const dk = dark(); return dk ? { ink: '#eef4ef', halo: 'rgba(6,18,24,.82)', dim: '#c3d3d2', sea: '#16303f', seaInk: 'rgba(196,221,228,.72)', gold: '#ffd66e' } : { ink: '#12292a', halo: 'rgba(250,252,248,.86)', dim: '#3d5653', sea: '#34718f', seaInk: 'rgba(238,248,250,.92)', gold: '#8a5b00' }; };
  function paint(g, v, w, h, dpr) {
    const K = css(), k = clamp(Math.ceil(Math.log2(v.z * Math.min(dpr, 1.5) / Z0) - 0.35), 0, LV - 1), now = Date.now();
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = K.sea; g.fillRect(0, 0, Math.round(w * dpr), Math.round(h * dpr)); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'medium';
    /* the tiles in view at one scale */
    const see = q => { const s = 256 / lvZ(q), x0 = v.x - w / 2 / v.z, y0 = v.y - h / 2 / v.z, out = []; for (let ty = Math.max(0, Math.floor(y0 / s)); ty * s < Math.min(H, y0 + h / v.z); ty++) for (let tx = Math.floor(x0 / s); tx * s < x0 + w / v.z; tx++) out.push([tx, ty, s, x0, y0]); return out; };
    const put = (t, [tx, ty, s, x0, y0]) => { const f = v.z * dpr, a = Math.round((tx * s - x0) * f), b = Math.round((ty * s - y0) * f); g.drawImage(t.cv, a, b, Math.round(((tx + 1) * s - x0) * f) - a, Math.round(((ty + 1) * s - y0) * f) - b); };
    const L = see(k).map(a => [tile(k, a[0], a[1]), a]), full = L.every(([t]) => t.cv); done = L.every(([t]) => t.cv && !t.stale && !t.out);
    /* until they are all in, the pictures of the other scales that are kept show beneath */
    if (!full) for (const q of [0, 1, 2, 3, 4, 5, 6].filter(q => q !== k).sort((a, b) => Math.abs(b - k) - Math.abs(a - k))) { if (q > k + 1) continue; const th = dark() ? 'dark' : 'light', n = 4 << q; for (const a of see(q)) { const t = tiles.get(`${th}|${q}|${((a[0] % n) + n) % n}|${a[1]}`); if (t && t.cv) put(t, a); } }
    for (const [t, a] of L) if (t.cv) put(t, a);
    const mid = ([, [tx, ty, s, x0, y0]]) => Math.hypot((tx + 0.5) * s - x0 - w / 2 / v.z, (ty + 0.5) * s - y0 - h / 2 / v.z), Q = L.slice().sort((a, b) => mid(a) - mid(b)).map(a => a[0]);
    /* the small map in the corner is made of the four by three tiles that hold the whole world */
    const small = mini(v, w, h), base = []; if (small && !(navigator.connection && navigator.connection.saveData)) for (let ty = 0; ty < 3; ty++) for (let tx = 0; tx < 4; tx++) base.push(tile(0, tx, ty));
    order(full && Q.every(t => !t.stale) ? Q.concat(base) : Q);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const X = x => wrapD(x - v.x) * v.z + w / 2, Y = y => (y - v.y) * v.z + h / 2, box = [], fam = 'px "Public Sans",system-ui,sans-serif', serif = 'px "Bodoni Moda",Didot,Georgia,serif'; spots = [];
    const free = (x, y, a, b) => { if (x - a < 2 || x + a > w - 2 || y - b < 2 || y + b > h - 2) return false; for (const q of box) if (Math.abs(q[0] - x) < q[2] + a && Math.abs(q[1] - y) < q[3] + b) return false; box.push([x, y, a, b]); return true; };
    const say = (s, x, y, font, col, o = {}) => { g.font = font; if (o.sp && 'letterSpacing' in g) g.letterSpacing = o.sp + 'px'; const a = g.measureText(s).width / 2 + 3, b = (o.h || 8); let ok = o.force || free(x, y, a, b); if (ok) { if (o.halo !== 0) { g.strokeStyle = o.haloC || K.halo; g.lineWidth = o.halo || 3; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); } if ('letterSpacing' in g) g.letterSpacing = '0px'; return ok ? a : 0; };
    if (small) box.push([w - 112, h - 72, 112, 72]); box.push([24, 80, 40, 90]);
    /* the flights */
    const move = lines(g, v, w, h, X, Y, now);
    const me = S.nation && !OBS ? myId() : '', own = near => { const T = territory(); T.list.forEach((x, i) => { if (x.cap === undefined || x.cap === null) return; const p = world.spot(REG.id, x.cap), a = X(p[0]), b = Y(p[1]); if (a < -40 || a > w + 40 || b < -20 || b > h + 20) return; near(x, a, b, x.id === me); }); };
    /* the player's own nation first, so that its name is always there */
    const nat = []; if (S.nation || OBS) own((x, a, b, mine) => nat.push([x, a, b, mine])); nat.sort((p, q) => q[3] - p[3]);
    for (const [x, a, b, mine] of nat) { if (!mine && v.z < 1.5) continue; const r = mine ? 6 : 4; spots.push({ x: a, y: b, r: 14, k: 'nat', id: x.id }); g.beginPath(); g.arc(a, b, r, 0, 7); g.fillStyle = mine ? K.gold : natColor(x.id, x.n) || '#c9d6d0'; g.fill(); g.lineWidth = 2; g.strokeStyle = mine ? '#1b1405' : K.halo; g.stroke();
      if (mine || v.z >= 2.1) say(x.n.name, a, b + r + 11, `${mine ? 700 : 600} ${mine ? 13.5 : 12}${fam}`, K.ink); }
    /* the regions */
    const sel = WMP.sel && WMP.sel.k === 'reg' ? WMP.sel.id : '', rs = clamp(11 + (v.z - 0.3) * 9, 11, 25), RL = world.rects.slice().sort((a, b) => (b.id === REG.id) - (a.id === REG.id) || (b.id === sel) - (a.id === sel) || regDisabled(a.id) - regDisabled(b.id) || a.y - b.y);
    for (const r of RL) { const a = X(r.x), b = Y(r.y), rr = r.rad * v.z; if (a < -rr || a > w + rr || b < -rr || b > h + rr) continue; const R = REG_BY_ID[r.id], off = regDisabled(r.id), here = r.id === REG.id;
      if (r.id === sel) { g.beginPath(); g.ellipse(a, b, r.w * 0.53 * v.z, r.h * 0.53 * v.z, r.d * Math.PI / 180, 0, 7); g.setLineDash([7, 6]); g.strokeStyle = K.gold; g.lineWidth = 2; g.stroke(); g.setLineDash([]); }
      if (v.z > 6) continue; const got = say(R.name, a, b, `600 ${rs}${serif}`, here ? K.gold : K.ink, { halo: 4, h: rs * 0.62, sp: v.z > 0.6 ? 1 : 0 }); if (got && off && v.z >= 0.42) say('Not open yet', a, b + rs * 0.62 + 8, `600 11${fam}`, K.dim); if (got) spots.push({ x: a, y: b, r: Math.max(20, got), k: 'reg', id: r.id }); }
    /* computer nations' capitals of the other regions */
    if (v.z >= 2.6) for (const id in PLACE) { if (id === REG.id) continue; const r = RECT[id], a0 = X(r.x), b0 = Y(r.y), rr = r.rad * v.z + 60; if (a0 < -rr || a0 > w + rr || b0 < -rr || b0 > h + rr) continue; const N = regnOf(REG_BY_ID[id]) || []; for (const q in PLACE[id]) { const x = N.find(o => o.id === q); if (!x) continue; const p = world.spot(id, PLACE[id][q]), a = X(p[0]), b = Y(p[1]); if (a < -20 || a > w + 20 || b < 0 || b > h) continue; g.beginPath(); g.arc(a, b, 3.4, 0, 7); g.fillStyle = K.ink; g.fill(); g.lineWidth = 2; g.strokeStyle = K.halo; g.stroke(); spots.push({ x: a, y: b, r: 13, k: 'npc', id: q, rg: id, nm: x.name }); say(x.name, a, b + 13, `600 12${fam}`, K.ink); } }
    if (WMP.names !== false) {
      if (v.z < 2.4) for (const q of SEA_AT) say(q.nm, X(q.x), Y(q.y), `italic 500 ${clamp(11 + v.z * 5, 11, 19)}${serif}`, K.seaInk, { halo: 0, h: 9, sp: 1 });
      if (v.z >= 0.9) for (const q of ISLES) { if (q.r * v.z < 20 || v.z > 9 && q.r > 40) continue; const a = X(q.x), b = Y(q.y); if (a < 0 || a > w || b < 0 || b > h) continue; if (say(q.nm, a, b, `italic 500 ${clamp(10 + v.z * 1.4, 11, 16)}${serif}`, K.ink, { halo: 2.5 })) spots.push({ x: a, y: b, r: 24, k: 'isle', id: q.nm }); } }
    if (small) corner(g, v, w, h, base, K); return move;
  }
  /* the whole world in the corner, with the part in view */
  /* not while the whole world is in view already */
  const mini = (v, w, h) => w > 560 && v.z > fit(w, h) * 1.25;
  const CW = 200, CH = Math.round(CW * H / W);
  function corner(g, v, w, h, base, K) {
    const x0 = w - CW - 12, y0 = h - CH - 12, s = CW / W; g.save(); g.beginPath(); g.rect(x0, y0, CW, CH); g.fillStyle = K.sea; g.fill(); g.clip(); g.globalAlpha = 0.96;
    for (const t of base) if (t.cv) g.drawImage(t.cv, x0 + t.tx * CW / 4, y0 + t.ty * CW / 4, CW / 4 + 0.5, CW / 4 + 0.5); g.globalAlpha = 1;
    const a = w / v.z * s, b = h / v.z * s, y = y0 + v.y * s - b / 2; g.strokeStyle = '#fff'; g.lineWidth = 1.6; for (const o of [-CW, 0, CW]) g.strokeRect(x0 + v.x * s - a / 2 + o, y, a, b); g.restore(); g.strokeStyle = K.halo; g.lineWidth = 2; g.strokeRect(x0, y0, CW, CH);
  }
  /* the flights between regions as arcs, each with its aircraft; true when one of them is in view, and moving */
  function lines(g, v, w, h, X, Y, now) {
    if (WMP.air === false) return false; let any = false; const L = flights(now);
    const end = q => { const r = RECT[q.rg]; return !r ? null : Number.isInteger(q.c) ? world.spot(q.rg, q.c) : [r.x, r.y]; };
    for (const f of L) { const a = end(f.a), b = end(f.b); if (!a || !b) continue; const x0 = X(a[0]), y0 = Y(a[1]), x1 = x0 + wrapD(b[0] - a[0]) * v.z, y1 = Y(b[1]), d = Math.hypot(x1 - x0, y1 - y0); if (d < 4) continue; const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - Math.min(90, d * 0.16);
      if (Math.max(x0, x1) < -10 || Math.min(x0, x1) > w + 10 || Math.max(y0, y1) < -10 || Math.min(y0, y1, my) > h + 10) continue; any = true;
      const p = new Path2D(); p.moveTo(x0, y0); p.quadraticCurveTo(mx, my, x1, y1); g.globalAlpha = f.mine ? 0.85 : 0.45; g.strokeStyle = '#f7faf6'; g.lineWidth = f.mine ? 4.6 : 3; g.stroke(p); g.globalAlpha = f.mine ? 1 : 0.75; g.strokeStyle = f.col || '#ffd66e'; g.lineWidth = f.mine ? 2.4 : 1.4; if (f.stop) g.setLineDash([5, 6]); g.stroke(p); g.setLineDash([]); g.globalAlpha = 1;
      if (!f.stop) { const T = 26000 + d * 12, u0 = ((still() ? 0.4 * T : now) / T + (hash(f.id) % 997) / 997) % 1, back = u0 > 0.5, u = back ? 2 - u0 * 2 : u0 * 2, q = 1 - u, x = q * q * x0 + 2 * q * u * mx + u * u * x1, y = q * q * y0 + 2 * q * u * my + u * u * y1, tx = 2 * q * (mx - x0) + 2 * u * (x1 - mx), ty = 2 * q * (my - y0) + 2 * u * (y1 - my); if (x > -20 && x < w + 20 && y > -20 && y < h + 20) { g.save(); g.translate(x, y); g.rotate(Math.atan2(ty, tx) + (back ? Math.PI : 0)); const z = f.mine ? 1.15 : 0.85; g.scale(z, z); airPlaneAt(g, f.L); g.restore(); spots.push({ x, y, r: 13, k: 'fly', id: f.id }); } }
    } return any;
  }

  /* ── hands: a pointer, two fingers, the wheel and the keys ── */
  function hands(cv) {
    const P = new Map(); let moved = 0, pinch = 0; const at = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const corner1 = ([x, y]) => mini(V(), ...size) && x > size[0] - CW - 12 && x < size[0] - 12 && y > size[1] - CH - 12 && y < size[1] - 12;
    const jump = ([x, y]) => { const v = V(); fly = null; WMP.v = hold({ x: (x - size[0] + CW + 12) * W / CW, y: (y - size[1] + CH + 12) * W / CW, z: v.z }, ...size); draw(); };
    cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (x) {} const p = at(e); P.set(e.pointerId, p); if (P.size === 1) { moved = corner1(p) ? -1 : 0; if (moved < 0) jump(p); } pinch = 0; });
    cv.addEventListener('pointermove', e => { const p = at(e), o = P.get(e.pointerId); if (!o) { const s = hit(p); cv.style.cursor = s ? 'pointer' : corner1(p) ? 'crosshair' : 'grab'; return; }
      if (moved < 0) { P.set(e.pointerId, p); jump(p); return; } const v = V();
      if (P.size === 1) { moved += Math.abs(p[0] - o[0]) + Math.abs(p[1] - o[1]); if (moved > 5) { fly = null; WMP.v = hold({ x: v.x - (p[0] - o[0]) / v.z, y: v.y - (p[1] - o[1]) / v.z, z: v.z }, ...size); draw(); cv.style.cursor = 'grabbing'; } P.set(e.pointerId, p); return; }
      P.set(e.pointerId, p); const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); moved = 99; if (pinch) zoomBy(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; });
    const up = e => { const p = P.get(e.pointerId); P.delete(e.pointerId); pinch = 0; cv.style.cursor = 'grab'; if (e.type === 'pointerup' && p && moved >= 0 && moved <= 5 && !P.size) pick(p); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); const d = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY; zoomBy(Math.exp(-clamp(d, -160, 160) * 0.0022), ...at(e)); }, { passive: false });
    cv.addEventListener('dblclick', e => zoomBy(1.9, ...at(e)));
    cv.addEventListener('keydown', e => { const v = V(), st = 90 / v.z, M = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key]; if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (M) { fly = null; WMP.v = hold({ x: v.x + M[0], y: v.y + M[1], z: v.z }, ...size); draw(); } else if (e.key === '+' || e.key === '=') zoomBy(1.4); else if (e.key === '-') zoomBy(1 / 1.4); else if (e.key === '0') whole(); else if (e.key === 'Enter' || e.key === ' ') pick([size[0] / 2, size[1] / 2]); else if (e.key === 'Escape' && WMP.full) { WMP.full = false; render(); } else return; e.preventDefault(); });
  }
  const whole = () => goto(W / 2, H / 2, fit(...size)), hit = p => { let b = null, bd = 1e9; for (const s of spots) { const d = Math.hypot(s.x - p[0], s.y - p[1]); if (d < Math.max(s.r, 12) && d < bd) { bd = d; b = s; } } return b; };
  function pick(p) {
    let s = hit(p); if (!s) { const v = V(), x = v.x + (p[0] - size[0] / 2) / v.z, y = v.y + (p[1] - size[1] / 2) / v.z, id = world.chartAt(world.wx(x), y); s = id ? { k: 'reg', id } : null; }
    WMP.sel = s ? { k: s.k, id: s.id, rg: s.rg, nm: s.nm } : null; if (s && s.k === 'reg') { regStatsSoon(3e5); const R = REG_BY_ID[s.id]; if (R.lz) { const f = () => { if (S.view === 'greatmap') render(); }; regxLoad(R).then(f, f); } } render();
  }

  /* ── the page ── */
  if (typeof document !== 'undefined' && document.head && !document.getElementById('wmp-css')) document.head.insertAdjacentHTML('beforeend', `<style id="wmp-css">
.wmp-bar{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin:0 0 12px}.wmp-bar .input{min-height:44px;width:auto;max-width:100%}.wmp-bar label.wmp-t{display:flex;gap:7px;align-items:center;min-height:44px}
.wmp-box{position:relative;border:1px solid var(--rule);border-radius:6px;overflow:hidden;background:#34718f}
.wmp-box canvas{display:block;width:100%;height:min(74vh,760px);min-height:380px;touch-action:none;cursor:grab}.wmp-box canvas:focus-visible{outline:3px solid var(--accent);outline-offset:-3px}
.wmp-box.full{position:fixed;inset:0;z-index:400;border:0;border-radius:0}.wmp-box.full canvas{height:100%;height:100dvh}
.wmp-z{position:absolute;left:12px;top:12px;display:flex;flex-direction:column;gap:6px}.wmp-z button{width:44px;height:44px;border:1px solid var(--rule-2);border-radius:5px;background:var(--sheet);color:var(--ink);font:600 20px/1 var(--f-body);cursor:pointer}.wmp-z button:hover{border-color:var(--accent)}
.wmp-card{position:absolute;right:12px;top:12px;width:min(330px,calc(100% - 82px));max-height:calc(100% - 170px);overflow:auto;padding:14px 16px;border:1px solid var(--rule-2);border-radius:6px;background:var(--sheet);box-shadow:0 8px 26px rgba(0,0,0,.22)}
.wmp-card h2{margin:0 34px 4px 0;font:600 21px/1.2 var(--f-display)}.wmp-card p{margin:0 0 9px;font-size:14px}.wmp-card .row{gap:8px;flex-wrap:wrap}.wmp-card .mflag{display:inline-block;width:44px;margin:0 0 6px}.wmp-x{position:absolute;right:6px;top:6px;width:40px;height:40px;border:0;background:none;color:var(--ink-2);font-size:22px;cursor:pointer}
.wmp-list{margin:18px 0 0}.wmp-list table{width:100%;border-collapse:collapse;font-size:14px}.wmp-list th,.wmp-list td{padding:9px 10px;border-top:1px solid var(--rule);text-align:left;vertical-align:top}.wmp-list th{font-weight:600;color:var(--ink-2);font-size:12.5px}.wmp-list .n{text-align:right;font-family:var(--f-mono);font-variant-numeric:tabular-nums}.wmp-sw{overflow-x:auto}
@media(max-width:640px){.wmp-box canvas{height:66vh;min-height:320px}.wmp-card{left:12px;right:12px;top:auto;bottom:12px;width:auto;max-height:46%}.wmp-list .wmp-cl{display:none}}
</style>`);
  const hexes = d => `${fmt0(d)} hexes`, players = id => { const n = regCount(id); return n === 1 ? '1 player' : `${fmt0(n)} players`; };
  const away = id => id === REG.id ? '' : `${hexes(regDist(id))} from ${esc(REG.name)}`;
  function card(now) {
    const s = WMP.sel; if (!s) return ''; let h = '';
    if (s.k === 'reg') { const R = REG_BY_ID[s.id]; if (!R) return ''; const off = regDisabled(R.id), br = !off && R.id !== REG.id && bridgeOn(REG.id, R.id), sh = !off && R.id !== REG.id && laneShut(REG.id, R.id, now);
      h = `<h2>${esc(R.name)}${R.rp ? ' <span class="chip">Roleplay</span>' : ''}</h2><p class="hint">${esc(regClimate(R))}${away(R.id) ? ' · ' + away(R.id) : ' · You are here'}</p><p>${esc(R.short)}</p><p>${off ? `<b>Not open yet.</b> ${regLabel(R.id) === 'Maintenance' ? 'It is closed for maintenance.' : 'Nobody lives there, apart from its computer nations.'}` : `<b>${players(R.id)}</b> live there.`}${fair(now) === R.id ? ' <b>The World Fair is held here this week.</b>' : ''}${br ? ' An air bridge joins it to your region: flights burn half the oil.' : ''}${sh ? ' The Council has closed the lane to it for now.' : ''}</p>
        <div class="row"><button type="button" class="btn small" data-wm="world" data-id="${esc(R.id)}">Region details</button>${off || R.id === REG.id || OBS || !S.nation ? '' : `<button type="button" class="btn ghost small" data-wm="fly" data-id="${esc(R.id)}">Fly there…</button>`}${off ? '' : obsRegionBtn(R.id)}</div>`; }
    else if (s.k === 'isle') { const q = ISLES.find(i => i.nm === s.id); if (!q) return ''; h = `<h2>${esc(q.nm)}</h2><p>${q.k === 'ring' ? 'A ring of coral round a warm lagoon' : q.k === 'chain' ? 'A string of old volcanoes' : q.r > 45 ? 'A large uncharted land' : 'An uncharted island'}, between the regions.</p><p class="hint">Aircraft fly over it. Nobody can settle here.</p>`; }
    else if (s.k === 'npc') { const x = (regnOf(REG_BY_ID[s.rg]) || []).find(o => o.id === s.id); if (!x) return ''; h = `<span class="mflag">${flagSVG(x.flag, 'Flag of ' + x.name)}</span><h2>${esc(x.name)}</h2><p>A computer nation of ${esc(REG_BY_ID[s.rg].the)}.</p><p class="hint">“${esc(x.motto)}”</p>`; }
    else if (s.k === 'nat') { const T = territory(), i = T.byId[s.id]; if (i === undefined) return ''; const x = T.list[i]; h = `<span class="mflag">${flagSVG(x.n.flag, 'Flag of ' + x.n.name)}</span><h2>${esc(x.n.name)}</h2><p>${x.id === myId() ? 'Your nation' : x.npc ? 'A computer nation' : 'A player’s nation'}, in ${esc(REG.the)}.</p><div class="row"><button type="button" class="btn small" data-wm="nat" data-id="${esc(x.id)}">${x.id === myId() ? 'Your nation page' : 'Open its page'}</button></div>`; }
    else if (s.k === 'fly') { h = gwLine(s.id, now); if (!h) return ''; }
    return `<div class="wmp-card" role="region" aria-label="What you chose on the map"><button type="button" class="wmp-x" data-wm="no" aria-label="Close">×</button>${h}</div>`;
  }
  function view(now) {
    if (WMP.want && RECT[WMP.want]) WMP.sel = { k: 'reg', id: WMP.want }; draw(); regStatsSoon(3e5); const L = REGIONS.filter(R => WORLD_AT[R.id]).slice().sort((a, b) => regDisabled(a.id) - regDisabled(b.id) || (a.name < b.name ? -1 : 1)), open = L.filter(R => !regDisabled(R.id)), shut = L.filter(R => regDisabled(R.id)), opt = R => `<option value="${esc(R.id)}">${esc(R.name)}</option>`;
    return `<header class="vh"><p class="eyebrow">Every region on one map</p><h1>The Great Map</h1><p>Drag to look round, and scroll or pinch to zoom. ${REGIONS.length} regions share this world${shut.length ? `; ${shut.length} of them are not open yet` : ''}. The islands between them are uncharted, and nobody can settle there.</p></header>
<div class="wmp-bar"><label><span class="u-sr">Go to a region</span><select class="input" id="wmp-go" data-wmf="go" aria-label="Go to a region"><option value="">Go to a region…</option><optgroup label="Open">${open.map(opt).join('')}</optgroup>${shut.length ? `<optgroup label="Not open yet">${shut.map(opt).join('')}</optgroup>` : ''}</select></label>
<button type="button" class="btn ghost small" data-wm="home">${S.nation && !OBS ? 'My nation' : esc(REG.name)}</button><button type="button" class="btn ghost small" data-wm="all">Whole world</button>
<label class="wmp-t"><input type="checkbox" data-wmf="air"${WMP.air === false ? '' : ' checked'}> Flights</label><label class="wmp-t"><input type="checkbox" data-wmf="names"${WMP.names === false ? '' : ' checked'}> Names of seas and islands</label></div>
<div class="wmp-box${WMP.full ? ' full' : ''}"><canvas id="wmp-cv" tabindex="0" role="img" aria-label="Map of the world with all ${REGIONS.length} regions. Arrow keys move it, plus and minus zoom, zero shows the whole world, Enter chooses what is in the middle. The regions are also listed in a table below."></canvas>
<div class="wmp-z"><button type="button" data-wm="in" aria-label="Zoom in">+</button><button type="button" data-wm="out" aria-label="Zoom out">−</button><button type="button" data-wm="full" aria-label="${WMP.full ? 'Close full screen' : 'Full screen'}">${WMP.full ? '×' : '⛶'}</button></div>${card(now)}</div>
<details class="wmp-list"${WMP.list ? ' open' : ''}><summary>The regions as a list</summary><div class="wmp-sw"><table><thead><tr><th scope="col">Region</th><th scope="col" class="wmp-cl">Climate</th><th scope="col">Players</th><th scope="col" class="n">From ${esc(REG.name)}</th></tr></thead><tbody>${L.map(R => `<tr><td><button type="button" class="linkish" data-wm="to" data-id="${esc(R.id)}">${esc(R.name)}</button></td><td class="wmp-cl">${esc(regClimate(R))}</td><td>${regDisabled(R.id) ? 'Not open yet' : players(R.id)}</td><td class="n">${R.id === REG.id ? 'You are here' : hexes(regDist(R.id))}</td></tr>`).join('')}</tbody></table></div></details>`;
  }
  const near = r => Math.max(fit(...size), Math.min(size[0] / r.w, size[1] / r.h) * 0.92);
  const show = id => { const r = RECT[id]; if (!r) return; goto(r.x, r.y, near(r)); WMP.sel = { k: 'reg', id }; render(); };
  function on(a, el) {
    if (a === 'in') zoomBy(1.6); else if (a === 'out') zoomBy(1 / 1.6); else if (a === 'all') { if (WMP.sel) { WMP.sel = null; render(); } whole(); } else if (a === 'home') { if (WMP.sel) { WMP.sel = null; render(); } const p = home(); goto(p.x, p.y, Math.max(p.z, fit(...size))); }
    else if (a === 'full') { WMP.full = !WMP.full; render(); } else if (a === 'no') { WMP.sel = null; render(); } else if (a === 'to') { show(el.dataset.id); const b = document.querySelector('.wmp-box'); if (b) b.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' }); }
    else if (a === 'world' || a === 'nat' || a === 'fly') { WMP.full = false; toRegion(a, el.dataset.id); }
  }
  function field(el) { const f = el.dataset.wmf; if (f === 'go') { if (el.value) show(el.value); el.value = ''; } else if (f === 'air' || f === 'names') { WMP[f] = el.checked; draw(); } }
  if (typeof window !== 'undefined' && window.addEventListener) { window.addEventListener('resize', draw); document.addEventListener('toggle', e => { if (e.target && e.target.classList && e.target.classList.contains('wmp-list')) WMP.list = e.target.open; }, true); document.addEventListener('visibilitychange', () => { if (!document.hidden) draw(); }); }
  return { view, on, field, core: worldCore, layout: LAYOUT, world, isles: ISLES, seas: SEA_AT, busy: () => ({ done, tiles: [...tiles.values()].map(t => ({ k: t.k, cv: !!t.cv, out: t.out, stale: t.stale })), crew: crew ? crew.map(o => o.slow ? 'page' : 'worker') : [], state: STATE }), show, spots: () => spots };
};
