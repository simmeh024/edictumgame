/* ───────── picking many hexes at once (24 December 2026; docs/picking-hexes.md; a lazy page) ─────────
   The brush of the World map's Claim and Plan tools and of a land deal, and the holes in the nation's own land.
   - The brush takes 1, 7 or 19 hexes a click: the hex clicked and the ring or two rings round it. Clicking a hex already
     chosen takes the brush's hexes out again. Claim keeps its blocks until a size is chosen.
   - The order hexes are chosen in does not matter within a click: joined() puts them in an order in which each touches the
     nation's land, a harbour's shore or one before it, as a claim must (mpClaimSequence), and leaves out those that do not.
   - Holes: free land closed in by the nation's own land, whatever its size, and gaps of NOOK hexes at most closed in by its
     land and the sea. The smallest are filled first, so the credits there are close as many as they can. Lakes yield
     nothing and cost a credit a hex all the same, so they are filled only when asked for, with a button of their own.
   - Undo: a claim the player makes can be taken back from its own notice, for as long as that stands. The hexes are released
     as from "Release recent claims" (releaseClaims, whose rules hold); a plan is a draft again, a choice is chosen again.
   The part that asks for this file, and when, is game/parts/js/2026-12-24-pick-many.js, which also keeps what was chosen
   (P: z, the brush of each tool; sel, the hexes chosen in Claim; msg; last, the claim that can be undone). */
(window.EdictumLazy || (window.EdictumLazy = {})).pickmany = function (G) {
  'use strict';
  const { P, S, LD, MAP, HEX_R, HEX_W, PLAN_MAX, esc, list, tool, territory, myId, isLake, freeCell, landCredits, claimRoom, claimShortWhy,
    mpDraft, mpClaimSequence, mpHarbourFrontier, blockFacts, hexFill, hexPath, ldToggle, ldCityCells, ldSiteCells, dealMax,
    who, region, writeClaims, releaseClaims, placePhrase, toastClose, TOASTQ, updateMapPanel, redrawMaps } = G;
  const NOOK = 12, SIZES = [1, 7, 19], RINGS = { 1: 0, 7: 1, 19: 2 };
  const hexes = k => (k === 1 ? '1 hex' : k + ' hexes'), size = t => P.z[t] || 1;

  /* the hexes under a brush of `rings` rings, the one in the middle first */
  function disc(c, rings) {
    const out = [c], seen = new Set(out); let from = 0;
    for (let k = 0; k < rings; k++) {
      const to = out.length;
      for (let i = from; i < to; i++) for (let d = 0; d < 6; d++) { const v = MAP.nbr[out[i] * 6 + d]; if (v >= 0 && !seen.has(v)) { seen.add(v); out.push(v); } }
      from = to;
    }
    return out;
  }
  const under = c => disc(c, RINGS[size(tool())] || 0);

  /* want, in an order in which each hex joins the nation's land, a shore its harbours reach, a hex of `base` or one before
     it; left: those that join nothing */
  function joined(T, want, base) {
    const hi = T.byId[myId()], sea = mpHarbourFrontier(T), left = new Set(want), on = new Set(base), got = [];
    const joins = c => { if (sea.has(c)) return true; for (let d = 0; d < 6; d++) { const v = MAP.nbr[c * 6 + d]; if (v >= 0 && (T.owner[v] === hi || on.has(v))) return true; } return false; };
    const q = [...left].filter(joins);
    for (let i = 0; i < q.length; i++) {
      const c = q[i]; if (!left.delete(c)) continue; on.add(c); got.push(c);
      for (let d = 0; d < 6; d++) { const v = MAP.nbr[c * 6 + d]; if (v >= 0 && left.has(v)) q.push(v); }
    }
    return { got, left: [...left] };
  }

  /* what is chosen in Claim, without what is no longer free (claimed since, by the player or another nation) */
  let was = null;
  function sel(T) { if (was !== T) { was = T; const keep = P.sel.filter(c => freeCell(T, c)); if (keep.length !== P.sel.length) P.sel = joined(T, keep, []).got; } return P.sel; }
  const chosen = (T, t) => (t === 'plan' ? mpDraft() : sel(T));
  /* how many more the tool can take: Claim no more than can be claimed now, Plan as many as a plan holds */
  const most = t => (t === 'plan' ? PLAN_MAX : Math.min(landCredits(S.nation), claimRoom(S.nation)));
  function fullWhy(t, n) {
    if (t === 'plan') return `A plan can contain up to ${PLAN_MAX} hexes.`;
    const cr = landCredits(S.nation), room = claimRoom(S.nation);
    return room < cr ? claimShortWhy(n, cr, room) : cr === 1 ? 'You have 1 land credit to spend, so no more fit.' : `You have ${cr} land credits to spend, so no more fit.`;
  }
  const say = (t, m) => { if (t === 'plan') S.mpMsg = m; else if (t === 'ld') LD.msg = m; else { P.msg = m; S.mapMsg = ''; } };
  function put(t, D) { if (t === 'plan') S.mpDraft = D; else P.sel = D; }

  /* ── a click with the brush ── */
  function stamp(cell) {
    const t = tool(); if (t === 'ld') return deal(cell);
    const T = territory(), D = chosen(T, t), has = new Set(D), U = under(cell); say(t, '');
    if (has.has(cell)) {
      const off = new Set(U), rest = D.filter(c => !off.has(c));
      if (t === 'plan') { put(t, rest); return; }
      /* in Claim, what joined the land only through them goes too: all that stays chosen can be claimed as it is */
      const J = joined(T, rest, []); put(t, J.got);
      if (J.left.length) say(t, `${J.left.length === 1 ? 'One more hex went' : J.left.length + ' more hexes went'} with them: ${J.left.length === 1 ? 'it' : 'they'} joined your land only there.`);
      return;
    }
    const want = U.filter(c => !has.has(c) && freeCell(T, c));
    if (!want.length) { say(t, T.owner[cell] === T.byId[myId()] ? 'You already hold that land.' : T.owner[cell] >= 0 ? 'Another nation holds that land.' : 'There is nothing to claim there.'); return; }
    const J = joined(T, want, D);
    if (!J.got.length) { say(t, 'That land does not join yours, or a hex you have chosen. Start at your border and work outwards.'); return; }
    const room = most(t) - D.length, take = J.got.slice(0, Math.max(0, room)); put(t, D.concat(take));
    if (take.length < J.got.length) say(t, (take.length ? `Only ${hexes(take.length)} of ${J.got.length} fitted. ` : '') + fullWhy(t, D.length + J.got.length));
    else if (J.left.length) say(t, `${J.left.length === 1 ? 'One hex' : J.left.length + ' hexes'} under the brush did not join your land yet, and ${J.left.length === 1 ? 'was' : 'were'} left out.`);
  }

  /* ── the holes ── */
  let memo = { T: null, v: [] };
  /* the gaps closed in by the nation's land (or by it and the sea), the smallest first: [{cells}] */
  function holes(T) {
    if (memo.T === T) return memo.v;
    const hi = T.byId[myId()], seen = new Uint8Array(MAP.N), out = [], gap = c => T.owner[c] === -1 && (MAP.T[c] >= 2 || isLake(c));
    if (hi !== undefined) for (let s = 0; s < MAP.N; s++) {
      if (seen[s] || !gap(s)) continue;
      const comp = [s]; let mine = false, wet = false, open = false; seen[s] = 1;
      for (let i = 0; i < comp.length; i++) for (let d = 0; d < 6; d++) {
        const v = MAP.nbr[comp[i] * 6 + d];
        if (v < 0) { wet = true; continue; }
        if (T.owner[v] === hi) mine = true;
        else if (T.owner[v] >= 0) open = true;
        else if (gap(v)) { if (!seen[v]) { seen[v] = 1; comp.push(v); } }
        else wet = true;
      }
      if (mine && !open && (!wet || comp.length <= NOOK)) out.push({ cells: comp.filter(c => freeCell(T, c)) });
    }
    memo = { T, v: out.filter(h => h.cells.length).sort((a, b) => a.cells.length - b.cells.length) };
    return memo.v;
  }
  /* what filling them adds to D, hole by hole: land alone, or the lakes in them too */
  function fillable(T, D, lakes) {
    const on = new Set(D), out = [];
    for (const h of holes(T)) {
      const J = joined(T, h.cells.filter(c => !on.has(c) && (lakes || MAP.T[c] >= 2)), on);
      if (J.got.length) { out.push(J.got); for (const c of J.got) on.add(c); }
    }
    return out.sort((a, b) => a.length - b.length);
  }
  const total = L => L.reduce((s, a) => s + a.length, 0);
  function fill(lakes) {
    const t = tool(); if (t !== 'claim' && t !== 'plan') return;
    if (t === 'claim' && !P.z.claim) pick(t, 1);
    const T = territory(), D = chosen(T, t), L = fillable(T, D, lakes); say(t, ''); if (!L.length) return;
    let room = most(t) - D.length; const add = [];
    /* whole holes while they fit; when not even one does, as much of the smallest as there is room for */
    for (const a of L) { if (a.length > room) { if (!add.length) add.push(...a.slice(0, Math.max(0, room))); break; } add.push(...a); room -= a.length; }
    put(t, D.concat(add)); const more = total(L) - add.length;
    if (more) say(t, `${more === 1 ? 'One hex' : more + ' hexes'} of the holes ${more === 1 ? 'is' : 'are'} still open. ${fullWhy(t, D.length + total(L))}`);
  }

  /* ── a land deal: the brush takes the land of the nation whose hex was clicked, on its side of the deal ── */
  function deal(cell) {
    const E = LD.ed, T = territory(), o = T.owner[cell], mine = o === T.byId[myId()], x = T.list[o];
    /* land nobody holds, a nation that makes no deals, another nation than this deal's: the plain click says why */
    if (o < 0 || !x || (!mine && (x.npc || x.hid || E.k !== 'deal' || (E.to && E.to !== x.id)))) { ldToggle(E, cell); return; }
    const side = mine ? E.ga : E.gb, U = under(cell).filter(c => T.owner[c] === o); LD.msg = '';
    if (side.has(cell)) { for (const c of U) side.delete(c); if (mine) E.ds = ''; return; }
    const city = ldCityCells(x.n), site = ldSiteCells(), can = U.filter(c => !T.isCap[c] && !city.has(c) && !site.has(c)), want = can.filter(c => !side.has(c));
    if (!can.length) { LD.msg = 'A capital, a city or the site of a wonder cannot change hands.'; return; }
    let k = 0; for (const c of want) { if (side.size >= dealMax) break; ldToggle(E, c); k++; }
    if (mine && side.has(cell)) E.last = cell;
    LD.msg = k < want.length ? `At most ${dealMax} hexes a side: ${k ? `only ${k} of ${want.length} fitted` : 'this side is full'}.`
      : can.length < U.length ? `${U.length - can.length === 1 ? 'One hex was' : U.length - can.length + ' hexes were'} left out: a capital, a city or the site of a wonder cannot change hands.` : '';
  }

  /* ── the panel ── */
  function pick(t, z) { P.z[t] = z; P.msg = ''; if (t === 'claim') { S.mapClaim = S.mapCell = S.mapTarget = S.mapSel = S.mapInspect = S.mapSite = null; S.mapMsg = ''; } }
  const names = { 0: 'Block', 1: '1', 7: '7', 19: '19' };
  function controls(T) {
    const t = tool(); if (!t) return '';
    const cur = t === 'claim' ? P.z.claim : size(t), sizes = t === 'claim' ? [0, ...SIZES] : SIZES;
    let h = `<fieldset class="bd-brushes pkm-z"><legend class="cz-flab">Brush, in hexes</legend>${sizes.map(z => `<label class="bd-brush${z === cur ? ' on' : ''}"><input type="radio" name="pkm-z" id="pkm-z-${z}" value="${z}"${z === cur ? ' checked' : ''}><span>${names[z]}</span></label>`).join('')}</fieldset>`;
    if (t === 'ld') return h;
    const D = chosen(T, t), land = total(fillable(T, D, false)), lake = total(fillable(T, D, true)) - land;
    if (land || lake > 0) h += `<div class="row pkm-f">${land ? `<button type="button" class="btn ghost sm" data-act="pkm-fill">Fill the holes in your land (${land})</button>` : ''}${lake > 0 ? `<button type="button" class="btn ghost sm" data-act="pkm-fill" data-v="lakes">${land ? 'With their lakes' : 'Fill the lakes in your land'} (${land + lake})</button>` : ''}</div>`;
    return h;
  }
  /* Claim: the brush, and with a size chosen what it has picked */
  function panel() {
    const T = territory(), cr = landCredits(S.nation); if (T.byId[myId()] === undefined || cr < 1) return '';
    const D = sel(T), n = D.length, on = P.z.claim > 0, err = P.msg || (on && S.mapMsg) || '';
    let h = `<section class="mp-tools pkm">${controls(T)}`;
    if (on) {
      const f = n ? blockFacts(D) : null;
      /* the button first: on a phone it is the last thing the sheet shows without scrolling */
      h += (n ? `<div class="row"><button type="button" class="btn" data-act="pkm-claim">Claim ${hexes(n)}</button><button type="button" class="btn ghost" data-act="pkm-clear">Clear</button></div>` : '')
        + (err ? `<p class="err" role="alert">${esc(err)}</p>` : '')
        + (n ? `<dl class="mp-dl"><div><dt>Chosen</dt><dd><b>${hexes(n)}</b></dd></div><div><dt>Terrain</dt><dd>${esc(list(f.terr))}</dd></div><div><dt>Yields a day</dt><dd>${esc(list(f.y)) || 'Little'}</dd></div><div><dt>Cost</dt><dd>${n} of your ${cr} land ${cr === 1 ? 'credit' : 'credits'}</dd></div></dl>`
        : `<p class="hint">Click free land next to your borders. Click a chosen hex to take it out again. You have ${cr} land ${cr === 1 ? 'credit' : 'credits'}, one a hex.</p>`);
    }
    return h + '</section>';
  }
  /* what is chosen in Claim, on the map */
  function draw(M) {
    const D = sel(M.T || territory()).filter(c => MAP.cx[c] >= M.x0 - HEX_W && MAP.cx[c] <= M.x1 + HEX_W && MAP.cy[c] >= M.y0 - HEX_W && MAP.cy[c] <= M.y1 + HEX_W); if (!D.length) return;
    const g = M.g; g.globalAlpha = 0.42; g.fillStyle = M.col.accent; g.beginPath(); for (const c of D) hexFill(g, c, HEX_R - 0.4); g.fill();
    g.globalAlpha = 1; g.strokeStyle = M.col.accent; g.lineWidth = 2.2 / M.s; g.beginPath(); for (const c of D) hexPath(g, c, HEX_R - 1); g.stroke();
  }
  /* the hexes to claim, in an order that can be claimed; none when something changed on the map meanwhile, with a word why */
  function order() {
    const q = mpClaimSequence(territory(), sel(territory())); if (q.blocked.length) { P.msg = q.blocked[0].why; return []; }
    return q.cells;
  }

  /* ── undo ── what the notice of a claim offers; `was` is the nation's record before it. null when nothing was claimed.
     Only the last claim's notice offers it: those of earlier claims, on the page or waiting, go first, or the button of
     one would take back another (and a second claim in the same words would have no notice at all) */
  const ours = x => !!x && !!x.act && x.act.a === 'pkm-undo';
  function undoFor(was, plan) {
    TOASTQ.q = TOASTQ.q.filter(x => !ours(x)); if (ours(TOASTQ.cur)) toastClose();
    const n = S.nation; P.last = null; if (!n || !was || n === was) return null;
    const old = new Set((was.claims || []).map(e => e.c + '|' + e.t)), cells = (n.claims || []).filter(e => !old.has(e.c + '|' + e.t)).map(e => e.c); if (!cells.length) return null;
    P.last = { cells, plan: !!plan, who: who() }; return { act: { a: 'pkm-undo', l: 'Undo' }, p: 1 };
  }
  function undo() {
    const L = P.last, n0 = S.nation; P.last = null; toastClose(); if (!L || L.who !== who()) return;
    releaseClaims(L.cells); if (S.nation === n0) return;
    /* what stays the nation's (its own core grew over it) is not chosen again */
    const T = territory(), back = L.cells.filter(c => freeCell(T, c));
    if (L.plan) { S.mpDraft = back; S.mpDraftReg = region(); S.mpMsg = 'The plan is a draft again.'; }
    else if (tool() === 'claim' && P.z.claim) P.sel = back;
  }

  /* ── its controls ── */
  const redraw = () => { updateMapPanel(); redrawMaps(); };
  function press(a, v) {
    if (a === 'pkm-undo') undo();
    else if (!tool()) return;
    else if (a === 'pkm-fill') fill(v === 'lakes');
    else if (a === 'pkm-clear') { P.sel = []; P.msg = ''; }
    else if (a === 'pkm-claim') { const c = order(); if (c.length && writeClaims(c, `${S.nation.name} has claimed ${c.length === 1 ? 'a hex' : hexes(c.length)} ${placePhrase(c[0])}.`)) { P.sel = []; P.msg = ''; } }
    redraw();
  }
  document.addEventListener('change', e => { const el = e.target; if (el && el.name === 'pkm-z' && tool()) { pick(tool(), +el.value); redraw(); } });
  document.addEventListener('click', e => { const el = e.target.closest && e.target.closest('[data-act^="pkm-"]'); if (el && S.nation) press(el.dataset.act, el.dataset.v); });
  const help = () => `<p>On the World map, <b>Claim</b> takes the highlighted blocks. Choose a <b>Brush</b> of 1, 7 or 19 hexes there to choose land hex by hex or in patches: click to add, click a chosen hex to take it out, then claim them all together. <b>Plan</b> and the map of a <b>land deal</b> have the same brush.</p><p><b>Fill the holes in your land</b> chooses the free land closed in by yours, and small gaps between your land and the sea, the smallest first. Lakes yield nothing, so they have a button of their own.</p><p>After a claim, <b>Undo</b> in its notice gives the land back and returns the credits; new credits then wait for you to spend them. Later, and for 24 hours, use Release recent claims.</p>`;
  return { under, stamp, fill, pick, controls, panel, draw, order, holes, joined, sel, undoFor, undo, press, help, SIZES, NOOK };
};
