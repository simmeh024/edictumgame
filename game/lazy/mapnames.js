/* ───────── the World map's names, cities and sites, kept and moved (29 December 2026; docs/map-webgl.md; a lazy page) ─────────
   For the World map whose land is drawn by WebGL (game/lazy/mapgl.js), with the same switch. Two things:
   1. A tape. Where each name and city goes takes far longer to work out than to paint, and it was worked out again for
      every picture and every plate. Here the game's own mapNames draws once onto a recorder (Rec), which keeps every stroke,
      fill and picture as it was asked for. A picture of a place on the tape is played from it, stroke for stroke the same,
      and the marks that come after find the room taken (boxes) as they would have. In an idle moment a tape is made that
      reaches more than a view beyond this one (ahead), so that a swipe finds its names there.
      A tape is used only where nothing but the view has changed: by the picture a movement ends with, and by plates.
   2. While the map moves, the plate is made without names, and the tape's are painted on the map's own canvas, which is
      empty then: each name, city or mark is a small picture (group), ready on one sheet, put at its place on the map in
      each frame. Names keep their size and stay sharp while the map zooms in, cities grow with it, and both go on where
      the plate ends. At rest the names are painted stroke by stroke, as ever, under the map's marks.
      A WebGL canvas of their own over the map was tried first: one more canvas the size of the screen to lay over the
      others cost more in every frame than this does (docs/map-webgl.md).
   The part that asks for this file is game/parts/js/2026-12-28-map-webgl.js. */
(window.EdictumLazy || (window.EdictumLazy = {})).mapnames = function (G) {
  'use strict';
  const { MAP, MAP_PW, HEX_W, mapTurns, mapNames, mfxDpr } = G;

  /* ── the recorder: as much of a 2D canvas as mapNames uses. What it does not know (a clip, a transform set outright) is
     no function here, so the drawing stops with an error and the names are drawn as before ── */
  const NAMES = ['fillStyle', 'strokeStyle', 'lineWidth', 'font', 'textAlign', 'textBaseline', 'globalAlpha', 'lineJoin', 'lineCap', 'miterLimit', 'shadowColor', 'shadowBlur', 'shadowOffsetX', 'shadowOffsetY', 'letterSpacing', 'globalCompositeOperation', 'imageSmoothingEnabled'];
  /* the pen as the map's canvas has it when the names' turn comes; a tape made in an idle moment starts with the last one */
  const penOf = g => { const o = {}; for (const k of NAMES) o[k] = g[k]; return o; }; let pen0 = null; const pen = g => { pen0 = penOf(g); }, drop = () => { tape = null; };
  let ruler = null; const measure = () => ruler || (ruler = document.createElement('canvas').getContext('2d'));
  class Rec {
    constructor(dpr, pen, kind) { Object.assign(this, pen); this.canvas = { dataset: { map: kind || 'main' } }; this.paints = []; this.dpr = dpr; this.m = null; this.dash = null; this.path = []; this.used = false; this.stack = []; this.st = null; }
    save() { const o = { m: this.m, dash: this.dash }; for (const k of NAMES) o[k] = this[k]; this.stack.push(o); }
    restore() { const o = this.stack.pop(); if (!o) return; for (const k of NAMES) this[k] = o[k]; this.m = o.m; this.dash = o.dash; }
    mul(a, b, c, d, e, f) { const m = this.m || [1, 0, 0, 1, 0, 0]; this.m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; }
    translate(x, y) { this.mul(1, 0, 0, 1, x, y); }
    scale(x, y) { this.mul(x, 0, 0, y, 0, 0); }
    rotate(a) { const c = Math.cos(a), s = Math.sin(a); this.mul(c, s, -s, c, 0, 0); }
    getTransform() { const m = this.m || [1, 0, 0, 1, 0, 0], d = this.dpr; return { a: m[0] * d, b: m[1] * d, c: m[2] * d, d: m[3] * d, e: m[4] * d, f: m[5] * d }; }
    setLineDash(a) { this.dash = a && a.length ? [...a] : null; }
    getLineDash() { return this.dash ? [...this.dash] : []; }
    measureText(t) { const g = measure(); g.font = this.font; if ('letterSpacing' in g) g.letterSpacing = this.letterSpacing; g.textAlign = this.textAlign; g.textBaseline = this.textBaseline; return g.measureText(t); }
    beginPath() { this.path = []; this.used = false; }
    step(...a) { if (this.used) { this.path = [...this.path]; this.used = false; } this.path.push(this.m ? { n: a, m: this.m } : { n: a }); }
    /* how it is painted: shared with the last one while nothing was set in between */
    look() { const l = this.st; if (l && l.dash === this.dash && NAMES.every(k => l[k] === this[k])) return l; const o = { dash: this.dash }; for (const k of NAMES) o[k] = this[k]; return this.st = o; }
    paint(op, a) { const p = { op, a, st: this.look() }; if (this.m) p.m = this.m; this.paints.push(p); }
    shape(op, a) { if (a[0] && typeof a[0] === 'object') { this.paint(op, a); return; }
      if (this.path.some(q => q.m !== (this.m || undefined))) throw new Error('a path begun under another transform'); this.used = true; this.paint(op, a); this.paints[this.paints.length - 1].path = this.path; }
    fill(...a) { this.shape('fill', a); }
    stroke(...a) { this.shape('stroke', a); }
    fillRect(...a) { this.paint('fillRect', a); }
    strokeRect(...a) { this.paint('strokeRect', a); }
    fillText(...a) { this.paint('fillText', a); }
    strokeText(...a) { this.paint('strokeText', a); }
    drawImage(...a) { this.paint('drawImage', a); }
  }
  for (const k of ['moveTo', 'lineTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'quadraticCurveTo', 'bezierCurveTo', 'closePath']) Rec.prototype[k] = function (...a) { this.step(k, ...a); };

  /* paints played on a real canvas, moved by (dx, dy); its state is as it was afterwards */
  function play(g, list, dx, dy) {
    g.save(); if (dx || dy) g.translate(dx, dy); let last = null, path = null;
    for (const p of list) {
      const st = p.st; if (st !== last) { for (const k of NAMES) if (!last || last[k] !== st[k]) g[k] = st[k]; if (!last || last.dash !== st.dash) g.setLineDash(st.dash || []); last = st; }
      if (p.m) { g.save(); g.transform(...p.m); } if (p.path && p.path !== path) { path = p.path; g.beginPath(); for (const q of path) g[q.n[0]](...q.n.slice(1)); } g[p.op](...p.a); if (p.m) g.restore();
    }
    g.restore();
  }

  /* ── the tape ── */
  const OLD = 5 * 60e3; let tape = null;
  /* q: {T, kind, s, ox, oy, w, h, dpr, col}: a picture of w by h CSS pixels with the map's corner at (ox, oy), at scale s */
  function record(q) {
    const boxes = [], paints = [], dc = { s: q.s, lit: [], smoke: [], launch: [], glow: [], items: [] }, lines = []; let now = pen0;
    for (const ox of mapTurns(q.ox, q.s, q.w, HEX_W * q.s)) {
      const kind = q.kind || 'main', g = new Rec(q.dpr, now, kind), scr = i => [MAP.cx[i] * q.s + ox, MAP.cy[i] * q.s + q.oy], off = (x, y) => x < -30 || y < -30 || x > q.w + 30 || y > q.h + 30;
      mapNames(g, q.T, kind, q.s, q.w, q.h, scr, off, q.col, boxes, false);
      for (const p of g.paints) paints.push(p); now = penOf(g); const d = g.canvas._dc; if (d) for (const k of ['lit', 'smoke', 'launch', 'glow', 'items']) dc[k].push(...(d[k] || [])); if (g.canvas._cp) lines.push(...g.canvas._cp.lines);
    }
    return tape = { T: q.T, kind: q.kind, s: q.s, ox: q.ox, oy: q.oy, w: q.w, h: q.h, dpr: q.dpr, ck: Object.values(q.col).join(), at: Date.now(), boxes, paints, dc, lines, pen: now };
  }
  /* how much of the view on q (q.view: its corner and size) lies in a part of it, 0 to 1; above and below the region there is
     nothing to hold */
  function held(q, x0, y0, W, H) {
    const [x, y, w, h] = q.view, a = Math.max(y, q.oy - 40), b = Math.min(y + h, q.oy + MAP.H * q.s + 40), on = (a, b, c, d) => (b > a ? Math.max(0, Math.min(b, d) - Math.max(a, c)) / (b - a) : 1); return on(x, x + w, x0, x0 + W) * on(a, b, y0, y0 + H);
  }
  /* how far the tape t is moved for the picture q, or null when it does not hold it: the turn of the globe nearest its
     middle; above and below the region there is nothing to hold. Whole pixels of the screen, so its pictures stay sharp.
     part: it is enough when it holds that much of the view on q (q.view: its corner and size), 0 to 1 */
  function shift(t, q, part) {
    if (!t || t.T !== q.T || t.kind !== q.kind || Math.abs(t.s - q.s) > 1e-9 || t.dpr !== q.dpr || t.ck !== Object.values(q.col).join() || Date.now() - t.at > OLD) return null;
    const P = MAP_PW * t.s, mid = (q.w - t.w) / 2; let dx = q.ox - t.ox; dx += Math.round((mid - dx) / P) * P; const dy = q.oy - t.oy, e = 0.5, top = q.oy - 40, end = q.oy + MAP.H * q.s + 40;
    if (part) { if (held(q, dx, dy, t.w, t.h) < part) return null; }
    else if (dx > e || dx + t.w < q.w - e || Math.max(0, top) < dy - e || Math.min(q.h, end) > dy + t.h + e) return null;
    return [Math.round(dx * q.dpr) / q.dpr, Math.round(dy * q.dpr) / q.dpr];
  }
  /* the names of the picture q, from the tape when it holds them (part: see shift); if not, null, or (make) from a tape of
     it made now */
  function layout(q, make, part) {
    let t = tape, d = shift(t, q, part); if (d) stat.kept++; else { if (!make || !pen0) return null; t = record(q); d = [0, 0]; stat.made++; }
    const [dx, dy] = d, near = (x, y, w, h) => x + w > -60 && y + h > -60 && x < q.w + 60 && y < q.h + 60;
    return { tape: t, boxes: t.boxes.filter(b => near(b.x + dx, b.y + dy, b.w, b.h)).map(b => ({ x: b.x + dx, y: b.y + dy, w: b.w, h: b.h })), play: g => play(g, seen(t, -dx, -dy, q.w - dx, q.h - dy), dx, dy),
      /* the pen as the names leave it: the marks after them are drawn with what is left of it */
      after: g => { for (const k of NAMES) if (g[k] !== t.pen[k]) g[k] = t.pen[k]; },
      /* what the overlay lights at night, the smoke and the launches, and the lines the tests read */
      dc: { s: q.s, items: t.dc.items, lit: t.dc.lit.map(o => ({ ...o, x: o.x + dx, y: o.y + dy })).filter(o => near(o.x - 60, o.y - 60, 120, 120)), launch: t.dc.launch.map(o => ({ ...o, x: o.x + dx, y: o.y + dy })).filter(o => near(o.x - 300, o.y, 600, 900)),
        smoke: t.dc.smoke.map(o => [o[0] + dx, o[1] + dy, ...o.slice(2)]).filter(o => near(o[0], o[1], 0, 0)), glow: t.dc.glow.map(o => [o[0] + dx, o[1] + dy, ...o.slice(2)]).filter(o => near(o[0] - o[2], o[1] - o[2], 2 * o[2], 2 * o[2])) },
      lines: t.lines.map(l => ({ ...l, x: l.x + dx, y: l.y + dy })) };
  }
  /* the plate q of a movement at another scale, for which there is no tape yet: the names that are being moved stay for a
     frame or two more (move puts them in place at any scale), and the room they take there will do for the marks. Null when
     they hold less than part of the view. The plate's own names follow, a step a frame: late(q), and then load */
  function room(q, part) {
    const t = set; if (!t || t.T !== q.T || t.kind !== q.kind || t.dpr !== q.dpr || Date.now() - t.at > OLD) return null;
    const k = q.s / t.s, f = Math.min(k, 1), P = MAP_PW * q.s, dy = q.oy - t.oy * k; let dx = q.ox - t.ox * k; dx += Math.round((q.view[0] + q.view[2] / 2 - dx - t.w * k / 2) / P) * P; if (held(q, dx, dy, t.w * k, t.h * k) < part) return null;
    stat.room++; return { boxes: t.boxes.map(b => ({ x: (b.x + b.w / 2) * k + dx - b.w * f / 2, y: (b.y + b.h / 2) * k + dy - b.h * f / 2, w: b.w * f, h: b.h * f })), play() {}, after: g => { for (const n of NAMES) if (g[n] !== t.pen[n]) g[n] = t.pen[n]; } };
  }
  /* the paints of a tape in a part of it; each has its box worked out the first time */
  function seen(t, x0, y0, x1, y1) { groups(t); return t.paints.filter(p => { const b = p.b; return b[2] >= x0 && b[0] <= x1 && b[3] >= y0 && b[1] <= y1; }); }
  /* a tape of the view q and AHEAD times its size on every side (at most once round the globe, at least the plate's
     margin m), about as far as one swipe goes; then its pictures on the sheet, the next time it is asked for. True when it
     did one of the two and is to be asked again (never for a tape that would not hold its own view) */
  const AHEAD = 0.85;
  function ahead(q, m) {
    const ex = Math.ceil(Math.max(m, Math.min(AHEAD * q.w, (MAP_PW * q.s - q.w) / 2))), ey = Math.ceil(Math.max(m, AHEAD * q.h)), W = { ...q, ox: q.ox + ex, oy: q.oy + ey, w: q.w + 2 * ex, h: q.h + 2 * ey };
    const P = { ...q, ox: q.ox + m, oy: q.oy + m, w: q.w + 2 * m, h: q.h + 2 * m }; if (!shift(tape, P)) { if (!pen0) return false; record(W); stat.ahead++; return !!shift(tape, P); }
    if (set === tape) return false; load(tape); return true;
  }

  /* ── the groups: paints that lie together, drawn once on the sheet ── */
  let ids = new WeakMap(), idn = 0; const id = o => { let v = ids.get(o); if (!v) ids.set(o, v = ++idn); return v; };
  const r2 = v => Math.round(v * 100) / 100;
  /* how a paint looks: only what counts for it, so that the same city is on the sheet once, whatever was painted before it */
  const ANY = ['globalAlpha', 'shadowColor', 'shadowBlur', 'shadowOffsetX', 'shadowOffsetY', 'globalCompositeOperation'], LINE = ['strokeStyle', 'lineWidth', 'lineJoin', 'lineCap', 'miterLimit'], TEXT = ['font', 'textAlign', 'textBaseline', 'letterSpacing'];
  const LOOK = { drawImage: ['imageSmoothingEnabled'], fill: ['fillStyle'], fillRect: ['fillStyle'], stroke: LINE, strokeRect: LINE, fillText: ['fillStyle', ...TEXT], strokeText: [...LINE, ...TEXT] };
  const lookKey = p => { const st = p.st, m = st.k || (st.k = {}); return m[p.op] || (m[p.op] = p.op + [...ANY, ...LOOK[p.op]].map(k => st[k]).join('~') + (LOOK[p.op][0] === 'strokeStyle' && st.dash || '')); };
  /* the box of a path, or of an icon's outline (a Path2D, always one of 24 by 24), with its line and shadow */
  function boxOf(p) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const m = p.m, add = (x, y) => { if (m) [x, y] = [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; };
    if (p.path) for (const { n } of p.path) { const [k, ...a] = n; if (k === 'arc') { add(a[0] - a[2], a[1] - a[2]); add(a[0] + a[2], a[1] + a[2]); } else if (k === 'ellipse') { const r = Math.max(a[2], a[3]); add(a[0] - r, a[1] - r); add(a[0] + r, a[1] + r); } else if (k === 'rect' || k === 'roundRect') { add(a[0], a[1]); add(a[0] + a[2], a[1] + a[3]); } else for (let i = 0; i + 1 < a.length && i < (k === 'arcTo' ? 4 : 6); i += 2) add(a[i], a[i + 1]); }
    else if (/Rect$/.test(p.op)) { add(p.a[0], p.a[1]); add(p.a[0] + p.a[2], p.a[1] + p.a[3]); } else { add(0, 0); add(24, 24); }
    const st = p.st, e = (/^stroke/.test(p.op) ? st.lineWidth : 0) + 2 * st.shadowBlur + Math.abs(st.shadowOffsetX) + Math.abs(st.shadowOffsetY) + 1; return [x0 - e, y0 - e, x1 + e, y1 + e];
  }
  /* the paints of a tape in groups, each paint told the box of its group; worked out once */
  function groups(t) {
    if (t.G) return t.G; const out = t.G = []; let last = null;
    for (const p of t.paints) {
      const a = p.a;
      if (/Text$/.test(p.op) && !p.m) { if (last && last.kind === 't' && last.t === a[0] && last.x === a[1] && last.y === a[2]) { last.p.push(p); continue; } { const f = +(/([\d.]+)px/.exec(p.st.font) || [0, 16])[1], r = a[0].length * f + 12; out.push(last = { kind: 't', t: a[0], x: a[1], y: a[2], p: [p], grow: 0, b: [a[1] - r, a[2] - 2 * f, a[1] + r, a[2] + f] }); } continue; }
      if (p.op === 'drawImage' && !p.m) { const [x, y, w, h] = a.length > 5 ? a.slice(5) : a.slice(1); out.push(last = { kind: 'i', x, y, p: [p], grow: 1, b: [x, y, x + (w || a[0].width), y + (h || a[0].height)] }); continue; }
      const b = /Text$/.test(p.op) ? null : boxOf(p); if (!b) throw new Error('turned text');
      if (last && last.kind === 'p' && b[0] < last.b[2] && last.b[0] < b[2] && b[1] < last.b[3] && last.b[1] < b[3] && Math.max(b[2], last.b[2]) - Math.min(b[0], last.b[0]) < 80) { last.p.push(p); last.b = [Math.min(b[0], last.b[0]), Math.min(b[1], last.b[1]), Math.max(b[2], last.b[2]), Math.max(b[3], last.b[3])]; continue; }
      out.push(last = { kind: 'p', x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, p: [p], grow: 0, b });
    }
    for (const q of out) for (const p of q.p) p.b = q.b; return out;
  }
  /* two groups with the same key look the same, wherever they are */
  const keyOf = q => q.key || (q.key = q.kind + q.p.map(p => lookKey(p) + (q.kind === 't' ? p.a[0] : q.kind === 'i' ? id(p.a[0]) + '~' + p.a.slice(1).map((v, i) => r2(i === (p.a.length > 5 ? 4 : 0) ? v - q.x : i === (p.a.length > 5 ? 5 : 1) ? v - q.y : v)).join() :
      (p.path ? p.path.map(({ n }) => n[0] + n.slice(1).map((v, i) => r2(n[0] === 'closePath' ? 0 : rel(n[0], i) && !p.m ? v - (i & 1 ? q.y : q.x) : +v)).join()).join('/') : p.op === 'fillRect' || p.op === 'strokeRect' ? [p.a[0] - q.x, p.a[1] - q.y, p.a[2], p.a[3]].map(r2).join() : id(p.a[0])) + (p.m ? p.m.map((v, i) => r2(i === 4 ? v - q.x : i === 5 ? v - q.y : v)).join() : ''))).join('|'));
  /* which numbers of a path's step are places */
  const rel = (k, i) => (/^(arc|ellipse|rect|roundRect)$/.test(k) ? i < 2 : k === 'arcTo' ? i < 4 : true);

  /* ── the sheet ── */
  const AW = 2048, PAD = 1, TOP = 4096; let at = null, set = null; const stat = { made: 0, kept: 0, room: 0, ahead: 0, loads: 0, drawn: 0, frames: 0, short: 0 };
  function sheet(h, d) { const c = document.createElement('canvas'); c.width = AW; c.height = h; at = { c, g: c.getContext('2d'), h, d, y: 0, m: new Map() }; }
  /* the size of a group's picture: from its point to its corner (l, t) and across (w, h), in whole pixels of the screen */
  function size(q, d) {
    if (q.kind === 't') { const g = measure(); let l = 0, r = 0, up = 0, dn = 0; for (const p of q.p) { const st = p.st; g.font = st.font; if ('letterSpacing' in g) g.letterSpacing = st.letterSpacing; g.textAlign = st.textAlign; g.textBaseline = st.textBaseline; const m = g.measureText(q.t), e = (p.op === 'strokeText' ? st.lineWidth / 2 : 0) + 1.5; l = Math.max(l, m.actualBoundingBoxLeft + e); r = Math.max(r, m.actualBoundingBoxRight + e); up = Math.max(up, m.actualBoundingBoxAscent + e); dn = Math.max(dn, m.actualBoundingBoxDescent + e); } q.b = [q.x - l, q.y - up, q.x + r, q.y + dn]; }
    const l = Math.ceil((q.x - q.b[0]) * d), t = Math.ceil((q.y - q.b[1]) * d); return { l, t, w: l + Math.ceil((q.b[2] - q.x) * d), h: t + Math.ceil((q.b[3] - q.y) * d) };
  }
  /* the groups not on the sheet yet, in rows below what is there: false when they do not fit */
  function lay(L, d) {
    const add = []; for (const q of L) if (!at.m.has(q.key)) { const z = size(q, d); if (z.w > AW - 2 || !(z.w > 0 && z.h > 0)) { at.m.set(q.key, null); continue; } at.m.set(q.key, z); add.push([q, z]); } if (!add.length) return true;
    add.sort((a, b) => b[1].h - a[1].h); let x = 0, y = at.y, row = 0; for (const [, z] of add) { if (x + z.w + 2 * PAD > AW) { x = 0; y += row; row = 0; } z.x = x + PAD; z.y = y + PAD; x += z.w + 2 * PAD; row = Math.max(row, z.h + 2 * PAD); } y += row;
    if (y > at.h) { for (const [q] of add) at.m.delete(q.key); return false; }
    for (const [q, z] of add) { at.g.setTransform(d, 0, 0, d, z.x + z.l - q.x * d, z.y + z.t - q.y * d); play(at.g, q.p, 0, 0); } at.y = y; return true;
  }
  /* the tape's pictures laid on the sheet, and the list of where each goes: from the tape's middle, in pixels of the screen */
  function load(t) {
    const L = groups(t), d = t.dpr; L.forEach(keyOf); t.mx = Math.round(t.w / 2 * d) / d; t.my = Math.round(t.h / 2 * d) / d; if (!at || at.d !== d) sheet(1024, d);
    /* what does not fit: a new sheet for this tape alone, twice as high each time, and then without what lies furthest out */
    let use = L; while (!lay(use, d)) { const h = at.h; if (at.y) sheet(h, d); else if (h < TOP) sheet(h * 2, d); else { if (use === L) { use = [...L].sort((a, b) => Math.max(Math.abs(a.x - t.mx) / t.w, Math.abs(a.y - t.my) / t.h) - Math.max(Math.abs(b.x - t.mx) / t.w, Math.abs(b.y - t.my) / t.h)); stat.short++; } use = use.slice(0, Math.floor(use.length * 0.8)); } }
    t.L = []; for (const q of L) { const z = at.m.get(q.key); if (z && z.y !== undefined) t.L.push({ x: Math.round((q.x - t.mx) * d), y: Math.round((q.y - t.my) * d), grow: q.grow, z }); } set = t; stat.loads++; stat.drawn = t.L.length;
  }
  /* a typeface that comes in later: what was measured and laid on the sheet with the one that stood in for it is let go */
  try { document.fonts.addEventListener('loadingdone', () => { tape = at = set = null; }); } catch (e) {}

  /* a frame of a movement: the tape's names over the view v at scale s, on the map's canvas (g), which is empty then */
  function move(cv, g, v, s) {
    if (!set || set.dpr !== mfxDpr(cv)) return false; const d = set.dpr, k = s / set.s, W = cv.width, H = cv.height;
    /* the tape's middle on the map, in the turn of the globe nearest the view's */
    let x = (set.mx - set.ox) / set.s - v.cx; const y = (set.my - set.oy) / set.s - v.cy; x -= Math.round(x / MAP_PW) * MAP_PW;
    /* what keeps its size goes from one whole pixel to the next, as sharp as at rest */
    const X = Math.round((cv.clientWidth / 2 + x * s) * d), Y = Math.round((cv.clientHeight / 2 + y * s) * d); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.shadowColor = 'rgba(0, 0, 0, 0)'; g.imageSmoothingEnabled = true;
    for (const q of set.L) { const z = q.z, f = q.grow ? k : Math.min(k, 1); let a = X + q.x * k - z.l * f, b = Y + q.y * k - z.t * f; if (a > W || b > H || a + z.w * f < 0 || b + z.h * f < 0) continue; if (f === 1) { a = Math.round(a); b = Math.round(b); } g.drawImage(at.c, z.x, z.y, z.w, z.h, a, b, z.w * f, z.h * f); }
    g.restore(); stat.frames++; return true;
  }
  /* the map is off the page: the sheet and what is kept are let go */
  function hide() { if (at) at.c.width = at.c.height = 1; tape = at = set = null; }
  return { layout, room, late: q => { if (!pen0) return null; stat.made++; return record(q); }, ahead, pen, drop, load: t => { if (set !== t) load(t); }, move, hide, info: () => ({ stat, tape, set, sheet: at }), Rec, play, groups, keyOf, shift };
};
