/* ───────── Citadel Ares: warnings, and the Home Guard layer (#856; docs/ca-warnings.md; a lazy page) ─────────
   What the World map shows of the warnings the nation was given, and which of its hexes only its Home Guard defends. The part
   that asks for this file, and when, is game/parts/js/2026-12-27-ca-warnings.js; G is what it lends this file. */
(window.EdictumLazy || (window.EdictumLazy = {})).cawarn = function (G) {
  'use strict';
  const { CWN, CDV, CMR, CAB, MAP, HEX_W, HEX_R, hexPath, hexFill, edgeList, esc, lzMod, caCfg, fmtDur, peaceWhen, placePhrase, nameOf, warWith, territory, myId, guard } = G;
  const n0 = v => v.toLocaleString('en-US');
  const inView = M => c => MAP.cx[c] >= M.x0 - HEX_W && MAP.cx[c] <= M.x1 + HEX_W && MAP.cy[c] >= M.y0 - HEX_W && MAP.cy[c] <= M.y1 + HEX_W;
  /* what the last full picture drew, for the tests */
  let last = { rings: [], hatch: 0 };

  /* ── the warnings ── */
  /* those that still count, the soonest first: none of a nation this one has made peace with since, and none the server should
     have seen to long ago */
  const LATE = 1800000;
  const all = () => { const now = Date.now(); return [...CWN.all].map(([id, w]) => ({ ...w, id })).filter(w => w.end > now - LATE && !(warWith(w.f).truceUntil > now)).sort((a, b) => a.end - b.end || (a.id < b.id ? -1 : 1)); };
  const when = (w, now) => (w.end > now ? 'at ' + peaceWhen(w.end, now) : 'any moment now');
  /* a red ring round each hex troops are coming to, on a light one so it reads on any land. on: the map's War switch */
  function rings(M, on) {
    const { g, s } = M, seen = inView(M), cells = on ? [...new Set(all().map(w => w.c))].filter(seen) : [];
    if (!M.draft) { if (M.first) last.rings = []; last.rings.push(...cells); }
    if (!cells.length) return;
    g.save(); g.setLineDash([]); g.lineJoin = 'round'; g.beginPath(); for (const c of cells) hexPath(g, c, HEX_R - 0.6);
    g.globalAlpha = 0.16; g.fillStyle = M.col.down; g.fill(); g.globalAlpha = 1;
    g.strokeStyle = M.col.sheet; g.lineWidth = 5.5 / s; g.stroke(); g.strokeStyle = M.col.down; g.lineWidth = 3 / s; g.stroke(); g.restore();
  }
  function tip(c) {
    const now = Date.now(), l = all().filter(w => w.c === c);
    return l.slice(0, 3).map(w => `Troops of ${nameOf(w.f)} are coming here: there ${when(w, now)}`).join(' · ');
  }
  /* the card above the panel's tabs, whatever is chosen: every warning, the soonest first. What border patrols do not know it
     says too */
  const MOST = 6;
  function panel() {
    const now = Date.now(), l = all(); if (!l.length) return '';
    const row = w => `<li><span><b>${esc(nameOf(w.f))}</b> is coming to your hex ${esc(placePhrase(w.c))}: there ${esc(when(w, now))}${w.end > now ? `, in ${esc(fmtDur(w.end - now))}` : ''}.</span> <button type="button" class="linkish small" data-act="cwn-show" data-c="${w.c}" aria-label="${esc(`Show the hex ${placePhrase(w.c)} on the map`)}">Show</button></li>`;
    return `<section class="mpr-alert cwn" data-ca="ca1" aria-labelledby="cwn-h"><h3 class="lbl-h" id="cwn-h">Troops are coming</h3><ul class="cwn-list">${l.slice(0, MOST).map(row).join('')}</ul>${l.length > MOST ? `<p class="hint">And ${l.length - MOST} more.</p>` : ''}<p class="hint">Your border patrols have seen them. They cannot tell what is coming, or how much of it.</p></section>`;
  }

  /* ── the Home Guard layer ── */
  /* which of the nation's own hexes no division of its defends, as the battle picks who does (functions/ca-fight.js
     defendersOf): one at home whose base has the hex in its supply range; or one that holds the hex in the field, or moved
     there. → {open: the hexes with the Home Guard alone, own: how many hexes the nation has} */
  let memo = null;
  function cover(T) {
    const mi = T.byId[myId()], key = [T, mi, CDV.army, CDV.head, CAB.mine, CMR.all];
    if (memo && memo.key.every((v, i) => v === key[i])) return memo.v;
    const C = lzMod('camarchcore'), U = lzMod('cadivs'), cfg = C.marchCfg(k => caCfg(k)), from = new Map(), held = new Set(), open = new Set();
    for (const d of Object.values(U.layout().divs)) {
      const units = C.marchUnits(d.s, C.CAT); if (!units.some(u => u.count > 0)) continue;
      if (d.mr) { const m = CMR.all.get(d.mr), c = m ? C.marchAt(m) : -1; if (c >= 0 && (C.marchHolds(m, c) || (m.k === 'mv' && m.st === 'in'))) held.add(c); continue; }
      const b = U.baseOf(d); if (b) from.set(b.c, Math.max(from.has(b.c) ? from.get(b.c) : -1, C.marchRange(units, cfg)));
    }
    let own = 0;
    if (mi !== undefined) for (let c = 0; c < MAP.N; c++) if (T.owner[c] === mi) { own++; if (!held.has(c) && ![...from].some(([b, r]) => C.marchDist(b, c, MAP.COLS) <= r)) open.add(c); }
    memo = { key, v: { open, own } };
    return memo.v;
  }
  /* the hatching, fixed to the map, and a line round it */
  function hatch(M) {
    const { g, s } = M, { open } = cover(M.T), seen = inView(M), cells = [...open].filter(seen);
    if (!M.draft) { if (M.first) last.hatch = 0; last.hatch += cells.length; }
    if (!cells.length) return;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const c of cells) { x0 = Math.min(x0, MAP.cx[c]); x1 = Math.max(x1, MAP.cx[c]); y0 = Math.min(y0, MAP.cy[c]); y1 = Math.max(y1, MAP.cy[c]); }
    x0 -= HEX_W; x1 += HEX_W; y0 -= HEX_W; y1 += HEX_W;
    const step = 7 / s, h = y1 - y0;
    g.save(); g.setLineDash([]); g.lineCap = 'butt';
    g.save(); g.beginPath(); for (const c of cells) hexFill(g, c, HEX_R + 0.1); g.clip();
    g.beginPath(); for (let k = Math.floor((x0 + y0) / step); k * step <= x1 + y1; k++) { const a = k * step; g.moveTo(a - y0, y0); g.lineTo(a - y0 - h, y1); }
    g.globalAlpha = 0.55; g.strokeStyle = M.col.sheet; g.lineWidth = 2.6 / s; g.stroke(); g.globalAlpha = 0.8; g.strokeStyle = M.col.ink; g.lineWidth = 1 / s; g.stroke();
    g.restore();
    g.beginPath(); edgeList(g, cells, (i, j) => !open.has(j)); g.lineJoin = 'round'; g.strokeStyle = M.col.sheet; g.lineWidth = 3.6 / s; g.stroke(); g.strokeStyle = M.col.ink; g.lineWidth = 1.8 / s; g.stroke();
    g.restore();
  }
  const mine = c => { const T = territory(); return T.owner[c] === T.byId[myId()] && T.byId[myId()] !== undefined; };
  function guardTip(c) { return !mine(c) ? '' : cover(territory()).open.has(c) ? 'Only your Home Guard defends this hex' : 'A division of yours can defend this hex'; }
  /* in the panel, while the layer is on: of the hex chosen where that is the nation's own, else of the whole nation; and nothing
     beside another nation */
  function guardPanel(ctx) {
    if (!guard()) return '';
    const c = ctx && ctx.cell != null && mine(ctx.cell) ? ctx.cell : null, V = cover(territory());
    if (c === null && ctx && ctx.sel != null) return '';
    const say = c !== null ? (V.open.has(c) ? 'Only your Home Guard defends this hex: no division of yours is at home with it in supply range.' : 'A division of yours can defend this hex.')
      : !V.own ? '' : !V.open.size ? 'Your divisions can defend every hex of yours.' : V.open.size === V.own ? 'No division of yours can defend any hex of yours: your Home Guard does, alone.'
        : `Your divisions can defend ${n0(V.own - V.open.size)} of your ${n0(V.own)} hexes. On the ${V.open.size === 1 ? 'other one' : `other ${n0(V.open.size)}`}, hatched on the map, your Home Guard is alone.`;
    return say ? `<section class="cwn-guard" data-ca="ca1" aria-label="Home Guard"><h3 class="lbl-h">Who can defend it</h3><p class="hint">${say}</p></section>` : '';
  }
  return { rings, tip, panel, cover, hatch, guardTip, guardPanel, drawn: () => last };
};
