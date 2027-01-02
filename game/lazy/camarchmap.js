/* ───────── Citadel Ares: marches and divisions on the map (#836; docs/ca-marches.md › On the map; a lazy page) ─────────
   What the World map draws of the nation's own army, and says of it in the map's panel and on a hover:
   - an arrow for every march, from the hex it set out from to its target, along the very hexes it takes, with the time it
     arrives; the way behind it is faded and a marker stands where the division is. One going home points home, dashed;
   - a marker at each base with the divisions that are there, and on each hex a division stands on or holds in the field.
   Everything comes from what the page has of its own nation (CMR, CDV and CAB: only that nation may read them), and is
   drawn on the main World map alone: never on another nation's page, a poster or a picture that can be shared.
   The part that asks for this file, and when, is game/parts/js/2026-12-23-ca-march-map.js. Where a division is comes from
   the march rules the server runs (camarchcore), and its name from the division rules (cadivcore).
   Nothing here moves by itself: the map is drawn once a minute by the game's clock, and the markers step on with it. */
(window.EdictumLazy || (window.EdictumLazy = {})).camarchmap = function (G) {
  'use strict';
  const { S, caPzClock, CMR, CDV, CAB, MAP, HEX_W, MAP_FONT, clamp, esc, list, lzMod, mapTW, fmtDur, peaceWhen, placePhrase, taken, flag, bold, big, nameOf } = G;
  const fin = x => typeof x === 'number' && Number.isFinite(x);
  const X = () => lzMod('camarchcore'), K = () => lzMod('cadivcore');
  const cellOk = c => Number.isInteger(c) && c >= 0 && c < MAP.N;
  const at = c => [MAP.cx[c], MAP.cy[c]], mid = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];

  /* ── what there is to draw, worked out when a march, the army or the bases change ── */
  /* a march under way as the map draws it: pts, its way in map units, from where it set out (or turned back) to where it
     arrives; legs, the pairs of hexes it passes between; end, when it is there; u(now), how far along pts it is */
  function wayOf(m, bases) {
    const C = X(), h = m.h, t = m.at, n = Array.isArray(h) ? h.length : 0;
    if (n < 2 || !h.every(cellOk) || !Array.isArray(t) || t.length !== n || !t.every(fin)) return null;
    /* how many legs of the way out were behind it at T */
    const gone = T => C.marchShare(m, T) * (n - 1);
    /* a pause of the region's wars holds it where it is until it is over (#846) */
    const at0 = now => caPzClock(m.pu, now);
    if (m.st === 'go') return { m, k: m.k === 'at' ? 'at' : 'mv', from: h[0], to: h[n - 1], end: m.end, pts: h.map(at), legs: h.slice(1).map((c, i) => [h[i], c]), u: T => gone(at0(T)) };
    if (m.st !== 'back' || !fin(m.hm)) return null;
    /* going home: back over the hexes it came by, from where it turned (k0 legs out). The time left says where it is, as
       the way back takes the time of the way there. One that had marched on from the field has the way from its first hex
       to its base still before it (hb): that march is over and no longer read, so a straight line stands for it */
    /* one that clears land it was let over (#927) goes back no further than hex sb of its way, and stays there */
    const sb = Number.isInteger(m.sb) && m.sb >= 0 && m.sb < n ? m.sb : -1, z = Math.max(0, sb);
    const base = bases.find(b => b.id === m.b), hb = sb < 0 && fin(m.hb) && m.hb > 0 ? m.hb : 0, out = now => Math.max(z, gone(t[z] + m.hm - now - hb));
    const k0 = out(fin(m.bk) ? m.bk : Date.now()), i0 = Math.max(0, Math.ceil(k0 - 1e-9) - 1), pts = [], legs = [];
    if (k0 > 0) { pts.push(mid(at(h[i0]), at(h[i0 + 1]), k0 - i0)); legs.push([h[i0 + 1], h[i0]]); }
    for (let i = i0; i >= z; i--) { pts.push(at(h[i])); if (i > z) legs.push([h[i], h[i - 1]]); }
    const far = hb && base && base.c !== h[0], last = pts.length - 1;
    if (far) pts.push(at(base.c));
    if (pts.length < 2) return null;
    const u = t => {
      const now = at0(t);
      if (far && m.hm - now < hb) return last + clamp(1 - (m.hm - now) / hb, 0, 1);
      const k = Math.min(k0, out(now));
      return k0 <= 0 ? 0 : k > i0 ? (k0 - k) / (k0 - i0) : 1 + i0 - k;
    };
    return { m, k: 'hm', from: k0 > 0 ? h[Math.ceil(k0 - 1e-9)] : h[0], to: far ? base.c : h[z], end: m.hm, pts, legs, u, clr: sb >= 0 };
  }
  /* marches that share a stretch are drawn side by side, whichever way each goes: a lane is a place beside the line, counted
     from the way it goes, and no two marches have the same place on the same stretch */
  const LANES = [0, 1, -1, 2, -2, 3, -3, 4, -4];
  function lanes(ways) {
    const used = new Map(), key = (a, b) => (a < b ? a + '|' + b : b + '|' + a), side = (a, b, o) => (a < b ? o : -o) || 0;
    for (const w of ways) {
      w.lane = LANES.find(o => !w.legs.some(([a, b]) => { const s = used.get(key(a, b)); return s && s.has(side(a, b, o)); })) || 0;
      for (const [a, b] of w.legs) { const q = key(a, b); if (!used.has(q)) used.set(q, new Set()); used.get(q).add(side(a, b, w.lane)); }
    }
  }
  let memo = null;
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  function state() {
    const C = X(); if (!C) return null;
    const all = CMR.all ? [...CMR.all.values()] : [], bases = Array.isArray(CAB.mine) ? CAB.mine : [], army = CDV.army;
    if (memo && memo.army === army && memo.mine === CAB.mine && same(memo.all, all)) return memo.v;
    const ways = [], stand = new Map(), home = new Map(), put = (M, c, x) => { if (M.has(c)) M.get(c).push(x); else M.set(c, [x]); };
    for (const m of all) {
      const c = C.marchAt(m);
      if (cellOk(c)) put(stand, c, { id: m.div, hold: m.hd === true, sg: m.hd === true && !!m.sg });
      else { const w = wayOf(m, bases); if (w) ways.push(w); }
    }
    ways.sort((a, b) => (a.m.dep || 0) - (b.m.dep || 0) || (a.m.id < b.m.id ? -1 : 1)); lanes(ways);
    ways.sort((a, b) => a.end - b.end);
    const where = new Map(bases.filter(b => cellOk(b.c)).map(b => [b.id, b.c]));
    for (const [id, d] of Object.entries(army && army.div && typeof army.div === 'object' ? army.div : {})) if (d && !d.mr && where.has(d.b)) put(home, where.get(d.b), { id });
    memo = { army, mine: CAB.mine, all, v: { ways, stand, home } };
    return memo.v;
  }

  /* ── lines on the canvas, in CSS pixels ── */
  /* a line moved d pixels to its right */
  function beside(q, d) {
    if (!d) return q;
    const nor = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; };
    return q.map((p, i) => {
      const a = i ? nor(q[i - 1], p) : null, b = i < q.length - 1 ? nor(p, q[i + 1]) : null, x = (a ? a[0] : 0) + (b ? b[0] : 0), y = (a ? a[1] : 0) + (b ? b[1] : 0), l = Math.hypot(x, y) || 1;
      const k = a && b ? Math.min(1.5, 2 / l) : 1;
      return [p[0] + x / l * d * k, p[1] + y / l * d * k];
    });
  }
  const lens = q => { const out = [0]; for (let i = 1; i < q.length; i++) out.push(out[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); return out; };
  /* the point d pixels along it, and the piece of it from d0 to d1 */
  function along(q, L, d) {
    let i = 1; while (i < q.length - 1 && L[i] < d) i++;
    const l = L[i] - L[i - 1]; return mid(q[i - 1], q[i], l > 0 ? clamp((d - L[i - 1]) / l, 0, 1) : 0);
  }
  function piece(q, L, d0, d1) { const out = [along(q, L, d0)]; for (let i = 0; i < q.length; i++) if (L[i] > d0 && L[i] < d1) out.push(q[i]); out.push(along(q, L, d1)); return out; }
  function stroke(g, q) { g.beginPath(); q.forEach(([x, y], i) => { if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); }
  /* the sizes of this picture: hw a hex's width on the screen, lw the line's, head the arrow's head's, cw and ch a marker's */
  function sizes(M) {
    const hw = HEX_W * M.s, b = bold(), t = big(), ch = (hw >= 15 ? clamp(hw * 0.55, 12, 16) : 8) * t;
    return { hw, lw: clamp(hw * 0.15, 2, 4) * (b > 1 ? 1.4 : 1), head: clamp(hw * 0.42, 7, 13) * (b > 1 ? 1.2 : 1), gap: clamp(hw * 0.2, 0, 7), ch, fs: hw >= 15 ? Math.round(ch * 0.8) : 0, base: clamp(hw * 0.8, 13, 30), t };
  }
  /* a march's line on this picture: q its points, L the pixels to each, tip where the arrow's point is, d where its division is */
  function lineOf(M, w, Z, now) {
    const q = beside(w.pts.map(([x, y]) => [x * M.s + M.ox, y * M.s + M.oy]), w.lane * (Z.lw + 2.6)), L = lens(q), all = L[L.length - 1];
    const u = clamp(w.u(now), 0, q.length - 1), i = Math.min(q.length - 2, Math.floor(u));
    return { q, L, all, tip: Math.max(all * 0.6, all - Z.gap), d: L[i] + (L[i + 1] - L[i]) * (u - i) };
  }
  const seen = (M, w) => w.pts.some(([x]) => x >= M.x0 - 40) && w.pts.some(([x]) => x <= M.x1 + 40) && w.pts.some(([, y]) => y >= M.y0 - 40) && w.pts.some(([, y]) => y <= M.y1 + 40);
  /* what the last full picture drew, for the tests: the globe shows a second turn at the map's edge, drawn after the first */
  let last = { arrows: [], marks: [], times: [] };

  /* the arrows, under the names, cities and bases */
  function lines(M) {
    if (M.first && !M.draft) last = { arrows: [], marks: [], times: [] };
    const st = state(); if (!st || !st.ways.length) return;
    const { g, col } = M, Z = sizes(M), now = Date.now(), c = col.accent;
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (const w of st.ways) {
      if (!seen(M, w)) continue;
      const { q, L, all, tip, d } = lineOf(M, w, Z, now), neck = Math.max(0, tip - Z.head * 0.75), a = along(q, L, neck), b = along(q, L, tip);
      /* a light edge under it, so it reads on land, sea and forest, by day and by night */
      g.globalAlpha = 0.85; g.strokeStyle = col.sheet; g.lineWidth = Z.lw + 2.8; g.setLineDash([]); stroke(g, piece(q, L, 0, neck));
      g.strokeStyle = c; g.lineWidth = Z.lw;
      if (w.k === 'hm') g.setLineDash([Z.lw * 2.2, Z.lw * 2]);
      if (d > 0.5) { g.globalAlpha = 0.4; stroke(g, piece(q, L, 0, Math.min(d, neck))); }
      if (d < neck) { g.globalAlpha = 1; stroke(g, piece(q, L, d, neck)); }
      g.setLineDash([]); g.globalAlpha = 1;
      /* its head: solid for an attack, open for a move and for the way home */
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[0] - a[0]) / l, y = (b[1] - a[1]) / l, H = Z.head, W = H * 0.62, bk = [b[0] - x * H, b[1] - y * H];
      g.beginPath(); g.moveTo(bk[0] - y * W, bk[1] + x * W); g.lineTo(b[0], b[1]); g.lineTo(bk[0] + y * W, bk[1] - x * W);
      if (w.k === 'at') { g.closePath(); g.lineWidth = 3; g.strokeStyle = col.sheet; g.stroke(); g.fillStyle = c; g.fill(); }
      else { g.lineWidth = Z.lw + 2.8; g.strokeStyle = col.sheet; g.stroke(); g.lineWidth = Z.lw; g.strokeStyle = c; g.stroke(); }
      if (!M.draft) last.arrows.push({ id: w.m.id, k: w.k, from: w.from, to: w.to, lane: w.lane, a: q[0], b, at: along(q, L, d), px: all });
    }
  }

  const hits = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  /* the first of the places given (as centres) where a box w by h meets none of the boxes, or null */
  const free = (places, w, h, boxes) => { for (const [x, y] of places) { const r = { x: x - w / 2, y: y - h / 2, w, h }; if (!boxes.some(b => hits(r, b))) return r; } return null; };
  function box(g, r, rad) { g.beginPath(); if (g.roundRect) g.roundRect(r.x, r.y, r.w, r.h, rad); else g.rect(r.x, r.y, r.w, r.h); }
  /* a marker: a small plate with a band of the nation's colour and the division's number (1st), or how many (×3), on a
     second plate behind it. Too small to write on, zoomed out, it is the plate alone */
  function mark(g, r, Z, t, many, col, fl) {
    g.lineWidth = 1.3; g.strokeStyle = col.ink; g.fillStyle = col.sheet;
    if (many) { box(g, { ...r, x: r.x + 2, y: r.y - 2 }, 2); g.fill(); g.stroke(); }
    box(g, r, 2); g.fill();
    const band = Math.max(2.5, Z.ch * 0.26); g.save(); g.clip(); g.fillStyle = fl || col.accent; g.fillRect(r.x, r.y, band, r.h); g.restore(); g.stroke();
    if (Z.fs) { g.font = '700 ' + Z.fs + 'px ' + MAP_FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col.ink; g.fillText(t, r.x + band + (r.w - band) / 2, r.y + r.h / 2 + 0.5); }
  }
  const divOf = id => (CDV.army && CDV.army.div && CDV.army.div[id]) || null;
  const short = ids => { const C = K(), d = ids.length === 1 ? divOf(ids[0]) : null; return ids.length > 1 ? '×' + ids.length : C && d ? C.ordinal(d.n) : ''; };
  /* when it is there: "14:32", "14:32 tomorrow" */
  const when = (t, now) => (t > now ? peaceWhen(t, now) : 'any moment');
  const WORD = { at: 'Attacks', mv: 'Arrives', hm: 'Home' };

  /* the markers and the times, over the names */
  function marks(M) {
    const st = state(); if (!st) return;
    const { g, col, T } = M, Z = sizes(M), now = Date.now(), fl = flag(T), boxes = M.boxes || [];
    /* mine: what of the nation's own a marker keeps clear of, its bases' drawings first (cabGlyph: 14 sixteenths of W wide,
       from 11 above the hex's middle to 7 below) */
    const u = Z.base / 16, mine = (Array.isArray(CAB.mine) ? CAB.mine : []).filter(b => cellOk(b.c)).map(b => { const [x, y] = M.scr(b.c); return { x: x - 7 * u, y: y - 11 * u, w: 14 * u, h: 18 * u }; });
    /* aside: beside the drawing of a city or a base on its hex, not over it */
    const add = (c, x0, y, ids, kind, aside) => {
      const t = short(ids), w = Z.fs ? (g.font = '700 ' + Z.fs + 'px ' + MAP_FONT, mapTW(g, t || '1st')) + Z.ch * 0.8 : Z.ch * 1.35, h = Z.ch, up = h + 4, x = x0 + (aside ? 7 * u + w / 2 + 3 : 0);
      /* in its place or right beside it, clear of the names too where that can be; else clear of the nation's own */
      const at = [[0, 0], [0, -up], [0, up], [w + 5, 0], [-w - 5, 0], [0, -2 * up], [0, 2 * up], [0, -3 * up], [0, 3 * up]].map(([a, b]) => [x + a, y + b]);
      const r = free(at.slice(0, 5), w, h, [...boxes, ...mine]) || free(at, w, h, mine) || { x: x - w / 2, y: y - h / 2, w, h };
      mark(g, r, Z, t, ids.length > 1, col, fl); mine.push(r); boxes.push(r); if (!M.draft) last.marks.push({ c, kind, n: ids.length, t, r });
    };
    for (const [c, l] of st.home) { const [x, y] = M.scr(c); if (!M.off(x, y)) add(c, x, y, l.map(d => d.id), 'home', true); }
    for (const [c, l] of st.stand) { const [x, y] = M.scr(c); if (!M.off(x, y)) add(c, x, y, l.map(d => d.id), 'field', taken(T, c)); }
    const ends = [];
    for (const w of st.ways) {
      if (!seen(M, w)) continue;
      const A = lineOf(M, w, Z, now), lo = Z.base * 0.55 + Z.ch * 0.8, hi = A.tip - Z.head - Z.ch * 0.8;
      /* on its line, clear of the base it left and of the arrow's head; on a line too short for that, above it */
      const p = along(A.q, A.L, lo < hi ? clamp(A.d, lo, hi) : A.all / 2);
      if (!M.off(p[0], p[1])) add(-1, p[0], p[1] - (lo < hi ? 0 : Z.ch / 2 + Z.lw + 2), [w.m.div], 'way', false);
      ends.push([w, A]);
    }
    /* the times, soonest first: at the arrow's end, beyond it where there is room. Zoomed out, the time alone, and none
       on an arrow too short to tell what it belongs to, or where there is no room */
    const near = Z.hw >= 13, fs = Math.round(11 * Z.t);
    for (const [w, A] of ends) {
      const e = A.q[A.q.length - 1]; if (M.off(e[0], e[1]) || (!near && A.all < 22)) continue;
      const v = when(w.end, now), t = near ? `${WORD[w.k]} ${v}${w.end > now ? ' · ' + fmtDur(w.end - now) : ''}` : v;
      g.font = '600 ' + fs + 'px ' + MAP_FONT;
      const wd = mapTW(g, t) + 16, h = fs + 7, R = (w.k === 'hm' ? Z.base * 0.7 : Math.max(Z.hw * 0.5, 9)) + 2, f = along(A.q, A.L, A.all - 1), dn = e[1] >= f[1] && w.k !== 'hm' ? 1 : -1, P = [];
      for (let k = 0; k < 4; k++) { const y = R + h / 2 + k * (h + 2), x = R + wd / 2 + k * 8; P.push([0, dn * y], [0, -dn * y], [e[0] >= f[0] ? x : -x, 0], [e[0] >= f[0] ? -x : x, 0]); }
      const at = P.map(([x, y]) => [e[0] + x, e[1] + y]), fits = at.filter(([x, y]) => x - wd / 2 >= 2 && x + wd / 2 <= M.w - 2 && y - h / 2 >= 2 && y + h / 2 <= M.h - 2);
      const r = free(fits.length ? fits : at, wd, h, boxes) || (near ? free(fits.length ? fits : at, wd, h, mine) : null);
      if (!r) continue;
      box(g, r, r.h / 2); g.fillStyle = col.sheet; g.fill(); g.lineWidth = 1.5; g.strokeStyle = col.accent; g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col.ink; g.fillText(t, r.x + r.w / 2, r.y + r.h / 2 + 0.5);
      mine.push(r); boxes.push(r); if (!M.draft) last.times.push({ id: w.m.id, t, r });
    }
  }

  /* ── in words: a hover, and the map's panel (the way to it for a phone and a screen reader) ── */
  const name = id => { const C = K(), d = divOf(id); return C && d ? C.divName(d) : 'division'; };
  const names = ids => list(ids.map(name));
  function tip(c) {
    const st = state(); if (!st) return '';
    const now = Date.now(), out = [], verb = (n, a, b) => (n === 1 ? a : b), home = st.home.get(c), on = st.stand.get(c);
    if (home) out.push(home.length > 3 ? `${home.length} of your divisions are here` : `Your ${names(home.map(d => d.id))} ${verb(home.length, 'is', 'are')} here`);
    if (on) out.push(`Your ${names(on.map(d => d.id))} ${on.some(d => d.sg) ? verb(on.length, 'besieges the base here', 'besiege the base here') : on.some(d => d.hold) ? verb(on.length, 'holds this hex', 'hold this hex') : verb(on.length, 'stands here', 'stand here')}`);
    for (const w of st.ways.filter(w => w.to === c).slice(0, 3)) out.push(`Your ${name(w.m.div)} ${w.k === 'at' ? 'attacks here' : w.k === 'mv' || w.clr ? 'arrives here' : 'is home'} ${w.end > now ? 'at ' + when(w.end, now) : 'any moment now'}`);
    return out.join(' · ');
  }
  const baseAt = c => { const b = (Array.isArray(CAB.mine) ? CAB.mine : []).find(b => b.c === c); return b ? b.nm || 'its base' : ''; };
  function wayText(w, now) {
    const by = w.end > now ? 'at ' + when(w.end, now) : 'any moment now', sea = w.k !== 'hm' && typeof w.m.g === 'string' && w.m.g.includes('s') ? ' Part of its way is over the sea.' : '', fr = w.k !== 'hm' && Array.isArray(w.m.fr) ? w.m.fr : [];
    /* gr: that nation is no friend, and let it over its land (#927) */
    const via = [[false, 'as a friend'], [true, 'as you were let']].map(([gr, how]) => [[...new Set(fr.filter(r => !!r.gr === gr).map(r => nameOf(r.u)))], how]).filter(([l]) => l.length).map(([l, how]) => ` It passes through the land of ${list(l)}, ${how}.`).join('');
    if (w.clr) return `is leaving the land it was let over, for a hex ${placePhrase(w.to)}: there ${by}.`;
    if (w.k === 'hm') return `is on its way home${baseAt(w.to) ? ' to ' + baseAt(w.to) : ''}: there ${by}.`;
    return `${w.k === 'at' ? 'is on its way to attack a hex' : 'is on its way to a hex'} ${placePhrase(w.to)}: there ${by}.${sea}${via}`;
  }
  /* the hex chosen on the map: what stands on it, set out from it or is on its way to it. None chosen, and no nation
     either: every march, and every division in the field */
  const MOST = 8;
  function panel(ctx) {
    const st = state(), c = ctx && ctx.cell != null ? ctx.cell : null; if (!st || (c === null && ctx && ctx.sel != null)) return '';
    const now = Date.now(), rows = [], row = (ids, t, to) => rows.push(`<li><span><b>${esc(names(ids))}</b> ${esc(t)}</span>${to === c ? '' : ` <button type="button" class="linkish small" data-act="cmm-show" data-c="${to}" aria-label="${esc(`Show the ${names(ids)} on the map`)}">Show</button>`}</li>`);
    if (c !== null && st.home.has(c)) { const l = st.home.get(c).map(d => d.id); row(l, `${l.length === 1 ? 'is' : 'are'} at ${baseAt(c)}.`, c); }
    for (const w of st.ways) if (c === null || w.to === c || w.from === c) row([w.m.div], wayText(w, now), w.to);
    for (const [k, l] of st.stand) if (c === null || k === c) for (const d of l) row([d.id], `${d.sg ? 'besieges the base on' : d.hold ? 'holds' : 'stands on'} ${c === null ? 'a hex ' + placePhrase(k) : 'this hex'}.`, k);
    if (!rows.length) return '';
    const more = rows.length - MOST;
    return `<section class="cmm-panel" data-ca="ca1" aria-label="Your divisions"><h3 class="lbl-h">${c === null ? 'Your divisions in the field' : 'Your divisions here'}</h3><ul class="cmm-list">${rows.slice(0, MOST).join('')}</ul>`
      + (more > 0 ? `<p class="hint">And ${more} more.</p>` : '') + `<p class="hint">Their orders are on the <button type="button" class="linkish" data-act="go" data-v="cities">Cities page</button>.</p></section>`;
  }
  return { lines, marks, tip, panel, state, wayOf, drawn: () => last };
};
