/* ───────── Citadel Ares: warnings, and the Home Guard layer (#856; docs/ca-warnings.md; a lazy page) ─────────
   What the World map shows of the warnings the nation was given, and which of its hexes only its Home Guard defends. The part
   that asks for this file, and when, is game/parts/js/2026-12-27-ca-warnings.js; G is what it lends this file. */
(window.EdictumLazy || (window.EdictumLazy = {})).cawarn = function (G) {
  'use strict';
  const { CWN, CDV, CMR, CAB, MAP, HEX_W, HEX_R, hexPath, hexFill, edgeList, esc, lzMod, caCfg, fmtDur, peaceWhen, placePhrase, nameOf, warWith, territory, myId, guard, MAP_FONT, mapTW, clamp, bold, big, PUSH, pushLook, reach, zone, ask, alert, falls, plan } = G;
  const n0 = v => v.toLocaleString('en-US');
  const inView = M => c => MAP.cx[c] >= M.x0 - HEX_W && MAP.cx[c] <= M.x1 + HEX_W && MAP.cy[c] >= M.y0 - HEX_W && MAP.cy[c] <= M.y1 + HEX_W;
  /* what the last full picture drew, for the tests */
  let last = { rings: [], hatch: 0, arrows: [], times: [] };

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
  /* ── the red arrow (#859): one for each attacker of a hex, with when the first of its marches is there ──
     Nobody told the nation where the troops come from, and the page does not know. So the arrow is short, and points from the
     side of the attacker's own land, which everyone can see: the nearest of its hexes to the target */
  function arrowsOf() {
    const by = new Map();
    for (const w of all()) { const k = w.f + '|' + w.c, x = by.get(k); if (x) x.n++; else by.set(k, { f: w.f, c: w.c, end: w.end, n: 1 }); }
    return [...by.values()];
  }
  let sides = { T: null, m: new Map() };
  function sideOf(T, f, c) {
    if (sides.T !== T) sides = { T, m: new Map() };
    const k = f + '|' + c; if (sides.m.has(k)) return sides.m.get(k);
    const i = T.byId[f]; let far = Infinity, a = -Math.PI / 2;
    if (i !== undefined) for (let x = 0; x < MAP.N; x++) if (T.owner[x] === i && x !== c) { const dx = MAP.cx[x] - MAP.cx[c], dy = MAP.cy[x] - MAP.cy[c], d = dx * dx + dy * dy; if (d < far - 1e-6) { far = d; a = Math.atan2(dy, dx); } }
    sides.m.set(k, a); return a;
  }
  /* those on this picture: e the arrow's point, s where it begins, in CSS pixels. Two attackers of one hex from the same side
     are drawn apart */
  function laid(M) {
    const hw = HEX_W * M.s, len = clamp(hw * 2.4, 30, 84), used = new Map(), out = [];
    for (const w of arrowsOf()) {
      const [x, y] = M.scr(w.c); let a = sideOf(M.T, w.f, w.c); const u = used.get(w.c) || [];
      while (u.length < 8 && u.some(b => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.6)) a += 0.7;
      u.push(a); used.set(w.c, u); if (M.off(x, y)) continue;
      const cx = Math.cos(a), cy = Math.sin(a), g = clamp(hw * 0.16, 0, 6); out.push({ ...w, cx, cy, e: [x + cx * g, y + cy * g], s: [x + cx * (g + len), y + cy * (g + len)] });
    }
    return out;
  }
  function arrows(M) {
    if (M.first && !M.draft) { last.arrows = []; last.times = []; }
    const l = laid(M); if (!l.length) return;
    const { g, col } = M, hw = HEX_W * M.s, k = bold() > 1 ? 1.25 : 1, lw = clamp(hw * 0.2, 3, 6) * k, H = clamp(hw * 0.6, 10, 18) * k, W = H * 0.62;
    g.save(); g.setLineDash([]); g.lineJoin = 'round'; g.lineCap = 'round';
    for (const { cx, cy, e, s, c, f, n } of l) {
      const b = [e[0] + cx * H, e[1] + cy * H], line = () => { g.beginPath(); g.moveTo(s[0], s[1]); g.lineTo(b[0], b[1]); g.stroke(); };
      /* a light edge under it, so it reads on land, sea and forest, by day and by night */
      g.strokeStyle = col.sheet; g.lineWidth = lw + 3; line(); g.strokeStyle = col.down; g.lineWidth = lw; line();
      g.beginPath(); g.moveTo(b[0] - cy * W, b[1] + cx * W); g.lineTo(e[0], e[1]); g.lineTo(b[0] + cy * W, b[1] - cx * W); g.closePath();
      g.lineWidth = 3; g.strokeStyle = col.sheet; g.stroke(); g.fillStyle = col.down; g.fill();
      if (!M.draft) last.arrows.push({ f, c, n, s, e });
    }
    g.restore();
  }
  const hits = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  /* its time, where the arrow begins, clear of the names where there is room: "Attack 14:32 · 12 min"; zoomed out, the time alone.
     The first there is never without its time */
  function times(M) {
    const l = laid(M); if (!l.length) return;
    const { g, col } = M, now = Date.now(), near = HEX_W * M.s >= 13, t = big(), fs = Math.round(11 * t), boxes = M.boxes || [], mine = [];
    for (const [i, { cx, cy, s, end, n, f, c }] of l.entries()) {
      const v = end > now ? peaceWhen(end, now) : 'any moment', text = (near ? `Attack ${v}${end > now ? ' · ' + fmtDur(end - now) : ''}` : v) + (n > 1 ? ` (×${n})` : '');
      g.save(); g.setLineDash([]); g.font = '700 ' + fs + 'px ' + MAP_FONT; const w = mapTW(g, text) + 16, h = fs + 8;
      const places = [0, 1, 2, 3].flatMap(k => { const d = k * (h + 2); return [[s[0] + cx * (w / 2 + 4 + d), s[1] + cy * (h / 2 + 4 + d)], [s[0], s[1] - h / 2 - 6 - d], [s[0], s[1] + h / 2 + 6 + d]]; })
        .map(([x, y]) => ({ x: clamp(x - w / 2, 2, Math.max(2, M.w - w - 2)), y: clamp(y - h / 2, 2, Math.max(2, M.h - h - 2)), w, h }));
      const r = places.find(r => ![...boxes, ...mine].some(b => hits(r, b))) || places.find(r => !mine.some(b => hits(r, b))) || (i ? null : places[0]);
      if (r) {
        g.beginPath(); if (g.roundRect) g.roundRect(r.x, r.y, w, h, h / 2); else g.rect(r.x, r.y, w, h);
        g.fillStyle = col.sheet; g.fill(); g.lineWidth = 2; g.strokeStyle = col.down; g.stroke();
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col.ink; g.fillText(text, r.x + w / 2, r.y + h / 2 + 0.5);
        mine.push(r); boxes.push(r); if (!M.draft) last.times.push({ f, c, t: text, r });
      }
      g.restore();
    }
  }
  /* ── the bell (#859): a pinned notice for each, the soonest first ── the words name the time of day and never how long it still
     takes, as a notice whose words change counts as a new one */
  const PINS = 5;
  function pins(now) {
    const l = all(), dl = w => ({ k: 'cwn', kl: 'War office', go: 'map', dl: 'hex:' + w.c });
    return l.slice(0, PINS).map((w, i) => ({ ...dl(w), txt: `Troops of ${nameOf(w.f)} are coming to your hex ${placePhrase(w.c)}: there at ${peaceWhen(w.end, Math.min(now, w.end - 1))}.`, ...(i ? {} : { cn: l.length }) }))
      .concat(l.length > PINS ? [{ ...dl(l[PINS]), txt: `${l.length - PINS} more ${l.length - PINS === 1 ? 'attack is' : 'attacks are'} on the way to your land.` }] : []);
  }
  /* ── Settings › Notifications (#859): how word of an attack is sent ── */
  const HOURS = Array.from({ length: 24 }, (_, h) => h), two = h => String(h).padStart(2, '0') + ':00';
  function card() {
    const me = CWN.me; if (!me && !CWN.busy && !CWN.say) ask({}); pushLook();
    const dis = CWN.busy ? ' disabled' : '', st = PUSH.st, pick = (k, v, not, l) => `<select class="input" data-cwn-me="${k}" aria-label="${l}"${dis}>${HOURS.filter(h => h !== not).map(h => `<option value="${h}"${h === v ? ' selected' : ''}>${two(h)}</option>`).join('')}</select>`;
    const here = !me || !me.on ? '' : st === 'on' ? '<p class="hint">Notifications are on for this device.</p>'
      : st === 'off' || st === 'err' ? `<p class="hint">This device does not show notifications yet. <button type="button" class="btn small" data-act="sl-push-on"${PUSH.busy ? ' disabled' : ''}>Turn on notifications</button> It turns on those for new letters too.</p>`
        : st === 'denied' ? '<p class="hint">This browser has blocked notifications from Edictum. Allow them in the browser’s site settings, then come back here.</p>'
          : st === 'unsupported' ? '<p class="hint">This browser cannot show notifications for websites. On an iPhone or iPad, add Edictum to the home screen first, then open it from there.</p>' : '';
    const z = (me && me.z) || zone();
    const body = me ? `<div class="cwn-me"><label class="tog"><input type="checkbox" data-cwn-me="on"${me.on ? ' checked' : ''}${dis}> Send a notification to my devices</label>${here}
      <label class="tog"><input type="checkbox" data-cwn-me="q"${me.q ? ' checked' : ''}${dis || me.on ? dis : ' disabled'}> Quiet hours</label>
      ${me.q && me.on ? `<div class="cwn-qh">from ${pick('a', me.q[0], me.q[1], 'Quiet hours begin')} to ${pick('b', me.q[1], me.q[0], 'Quiet hours end')}${z ? `<span class="hint">${esc(z.replace(/_/g, ' '))}</span>` : ''}</div>
      <p class="hint">In quiet hours a notification comes only for an attack less than an hour away, and at most one an hour for each attacker. The others wait until then, or until the quiet hours are over.</p>` : ''}</div>` : `<p class="hint">${CWN.say ? '' : 'Asking the War office…'}</p>`;
    return `<section class="sg-card" id="set-warn" data-ca="ca1"><h3 class="sg-ch">Attacks on their way <span class="sg-scope">Your nation</span></h3>
      <p class="hint fs-hint">When your border patrols see troops coming, the bell and the map tell you. This is how word reaches you when the game is closed.</p>
      ${body}${CWN.say ? `<p class="hint" role="alert">${esc(CWN.say)} <button type="button" class="linkish small" data-act="cwn-me">Try again</button></p>` : ''}
      <p class="hint">${reach() ? 'In the Forbidden Reach nothing is sent: no notifications and no letters by post. Your choice is kept, and the bell and the map work.' : 'Letters by post, below, can tell you by email too: the first warning at once, and at most one letter an hour.'}</p></section>`;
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
    const row = w => `<li><span><b>${esc(nameOf(w.f))}</b> is coming to your hex ${esc(placePhrase(w.c))}: there ${esc(when(w, now))}${w.end > now ? `, in ${esc(fmtDur(w.end - now))}` : ''}.</span> <button type="button" class="linkish small" data-act="cwn-show" data-c="${w.c}" aria-label="${esc(`Show the hex ${placePhrase(w.c)} on the map`)}">Show</button>${alert(w)}</li>`;
    return `<section class="mpr-alert cwn" data-ca="ca1" aria-labelledby="cwn-h"><h3 class="lbl-h" id="cwn-h">Troops are coming</h3><ul class="cwn-list">${l.slice(0, MOST).map(row).join('')}</ul>${l.length > MOST ? `<p class="hint">And ${l.length - MOST} more.</p>` : ''}<p class="hint">Your border patrols have seen them. They cannot tell what is coming, or how much of it.</p></section>`;
  }

  /* ── the Home Guard layer ── */
  /* which of the nation's own hexes no division of its defends, as the battle picks who does (functions/ca-fight.js
     defendersOf): one at home whose base has the hex in its supply range, and does not fall back when troops come (#860); or one
     that holds the hex in the field, or moved there. → {open: the hexes with the Home Guard alone, own: how many hexes the nation has} */
  let memo = null;
  function cover(T) {
    const mi = T.byId[myId()], key = [T, mi, CDV.army, CDV.head, CAB.mine, CMR.all, plan()];
    if (memo && memo.key.every((v, i) => v === key[i])) return memo.v;
    const C = lzMod('camarchcore'), U = lzMod('cadivs'), cfg = C.marchCfg(k => caCfg(k)), from = new Map(), held = new Set(), open = new Set();
    for (const d of Object.values(U.layout().divs)) {
      const units = C.marchUnits(d.s, C.CAT); if (!units.some(u => u.count > 0)) continue;
      if (d.mr) { const m = CMR.all.get(d.mr), c = m ? C.marchAt(m) : -1; if (c >= 0 && (C.marchHolds(m, c) || (m.k === 'mv' && m.st === 'in'))) held.add(c); continue; }
      const b = U.baseOf(d); if (b && !falls(b, d)) from.set(b.c, Math.max(from.has(b.c) ? from.get(b.c) : -1, C.marchRange(units, cfg)));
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
  return { all, when, rings, arrows, times, pins, card, tip, panel, cover, hatch, guardTip, guardPanel, drawn: () => last };
};
