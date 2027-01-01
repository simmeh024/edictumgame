/* ───────── Citadel Ares: the Defence Plan (#860; docs/ca-plan.md; a lazy page) ─────────
   On the Cities page, under the divisions: each base's standing order, Hold or Fall back, with where its divisions would go and
   how long that takes; and the plan the game recommends, which the player only has to confirm. In the card of a warning on the
   World map: the alert, its price and what it does; and the hexes on alert, drawn round and named on their hover.
   The rules are the server's own (caplancore, written from functions/ca-plan-core.js; camarchcore), so the page shows the way the
   server would take. The orders and the alert are the server's to give (civic ops caPlan and caAlert, functions/ca-plan.js).
   The part that asks for this file is game/parts/js/2027-01-04-ca-plan.js; G is what it lends this file. */
(window.EdictumLazy || (window.EdictumLazy = {})).caplan = function (G) {
  'use strict';
  const { S, CDP, CDV, CMR, CAB, CWN, CAB_LV, CPW_TITLES, MAP, MAP_T0, HEX_W, HEX_R, hexFill, edgeList, esc, list, render, toast, caCfg, lzMod, pol, regMs, fmtWait, peaceWhen, placePhrase, nameOf, enemies, territory, myId, cpwTitle, cabMine, cabActs, cabPaid, cabLack, cabCost, cabSettle, tunnels, draw, look } = G;
  const P = () => lzMod('caplancore'), X = () => lzMod('camarchcore'), U = () => lzMod('cadivs');
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const pct = x => Math.round(x * 100) + '%';
  let last = { area: [] };

  /* ── where a base's divisions would go ── */
  const nm = b => b.nm || 'Your base', lv = b => b.lv || 1;
  const cfg = () => X().marchCfg(k => caCfg(k)), rapid = () => !!pol(S.nation || {}).rapidMobilisation;
  /* land as it was made and the nation's own since, shallow sea and its sea tunnels: the server's planGround */
  function ground() {
    const T = territory(), mi = T.byId[myId()], N = MAP.N, land = new Uint8Array(N), shallow = new Uint8Array(N), made = new Set();
    for (let c = 0; c < N; c++) { if (MAP_T0[c] >= 2) land[c] = 1; else { if (MAP_T0[c] === 1) shallow[c] = 1; if (MAP.T[c] >= 2 && mi !== undefined && T.owner[c] === mi) made.add(c); } }
    return P().planGround({ land, shallow, made, tunnels: tunnels(Date.now()) });
  }
  let memo = null;
  /* for every base: {b, divs: its own with units, here: those at home, w: the way (planWay's) or null, ms: until the last is there} */
  function rows() {
    const bases = cabMine(), key = [CAB.mine, CDV.army, CDV.head, CMR.all, territory(), rapid(), Math.floor(Date.now() / 60000)];
    if (memo && memo.key.every((v, i) => v === key[i])) return memo.v;
    const C = X(), V = cfg(), g = bases.length > 1 ? ground() : null, L = U().layout(), all = Object.entries(L.divs).map(([id, d]) => ({ ...d, id }));
    const v = bases.map(b => {
      const divs = all.filter(d => d.b === b.id && C.marchUnits(d.s, C.CAT).some(u => u.count > 0)), here = divs.filter(d => !d.mr);
      /* with no division yet, the way of the slowest there is, so that an order can be given before they come */
      const paces = here.map(d => C.marchPace(d.s, C.CAT, V, rapid())), p = paces[0] || C.marchPace([{ m: 'boltRifle', u: { 1: 1 } }], C.CAT, V, rapid());
      const w = g ? P().planWay({ b, bases, cols: MAP.COLS, rows: MAP.N / MAP.COLS, ground: g, p, cfg: V, scale: ms => regMs(ms), K: C }) : null;
      const ms = w && paces.length ? Math.max(...paces.map(q => { const t = C.marchTimes(w.g, q, 0, x => regMs(x)); return t[t.length - 1]; })) : 0;
      return { b, divs, here, w, ms };
    });
    memo = { key, v };
    return v;
  }
  const rowOf = id => rows().find(r => r.b.id === id) || null;
  const refit = d => (d.s || []).some(sl => sl && sl.rf), drill = d => lzMod('cadivcore').inDrill(d);
  /* division d of base b leaves when troops come (the server's planLeave, for any hex it would defend) */
  function leaves(b, d) { const r = rowOf(b.id); return P().planOf(b) === 'f' && !b.sg && !!(r && r.w) && !refit(d) && !drill(d); }

  /* ── the plan the game recommends ── */
  const rank = id => Object.keys(CPW_TITLES).indexOf(cpwTitle(id));
  const strong = () => { const me = rank(myId()); return enemies().filter(x => rank(x.id) > me); };
  function advice() {
    const R = rows();
    return P().planAdvice({ bases: R.map(r => r.b), shelter: b => { const r = R.find(x => x.b.id === b.id); return r && r.w ? r.w.b : null; }, mine: rank(myId()), foes: enemies().map(x => rank(x.id)) });
  }
  function adviceHTML() {
    const R = rows(), A = advice(), O = P().planOf, same = R.every(r => A[r.b.id] === O(r.b)), back = R.filter(r => A[r.b.id] === 'f'), S0 = strong();
    const who = S0.slice(0, 3).map(x => `${nameOf(x.id)} (${CPW_TITLES[cpwTitle(x.id)]})`);
    const say = !back.length ? (R.length === 1 ? 'Your base holds.' : 'Every base holds.')
      : `${back.map(r => `${nm(r.b)} falls back to ${nm(r.w.b)}`).join(', and ')}.${back.length < R.length ? ` ${R.length - back.length === 1 ? 'The other one holds' : 'The others hold'}.` : ''}`;
    const why = !back.length ? (S0.length ? `You are at war with ${list(who)}, which ${S0.length === 1 ? 'is' : 'are'} stronger than you, but no base of yours is near a larger one that could take its divisions in.` : enemies().length ? 'None of the nations you are at war with has a higher military title than yours.' : 'You are at peace.')
      : `You are at war with ${list(who)}, stronger than you (${CPW_TITLES[cpwTitle(myId())]}). A smaller base saves its divisions for a larger one.`;
    return `<div class="cdp-rec"><p><b>Recommended plan</b> ${esc(say)}</p><p class="hint">${esc(why)}</p>${same ? '<p class="cdp-same">Your plan is the recommended one.</p>'
      : cabActs() ? `<p><button type="button" class="btn small" data-cdp="use"${CDP.busy ? ' disabled' : ''}>Use the recommended plan</button></p>` : ''}</div>`;
  }

  /* ── the section on the Cities page ── */
  function sayOf(r) {
    const { b, divs, here, w, ms } = r, f = P().planOf(b) === 'f', n = divs.length, all = n === 1 ? 'Its division' : `Its ${n} divisions`, s = n === 1 ? 's' : '';
    if (b.sg) return f ? 'It is besieged. Its divisions stay for the last stand, whatever the order.' : 'It is besieged. Its divisions make the last stand.';
    if (!f) return n ? `${all} defend${s} every hex in supply range, and the base to the last.` : 'No division is based here yet. Your Home Guard defends.';
    if (!w) return 'No other base of yours can be reached by a march now, so its divisions hold.';
    const stay = here.filter(refit).length, dr = here.filter(d => !refit(d) && drill(d)).length;
    return `${n ? `${all} leave${s}` : 'Its divisions leave'} for ${nm(w.b)}${ms ? `, there in ${fmtWait(ms)}` : ''}. Your Home Guard defends, with the bases that hold.${stay ? ` ${stay === 1 ? 'One is in refit and stays' : `${stay} are in refit and stay`} until that is done.` : ''}${dr ? ` ${dr === 1 ? 'One is in a drill and stays' : `${dr} are in a drill and stay`} until that is over.` : ''}`;
  }
  /* the divisions of this base that fell back and stand away */
  const awayOf = b => (CMR.all ? [...CMR.all.values()] : []).filter(m => m.b === b.id && m.fl && (m.st === 'go' || m.st === 'in'));
  function baseHTML(r) {
    const { b } = r, o = P().planOf(b), one = rows().length < 2, act = cabActs(), id = 'cdp-' + b.id, gone = awayOf(b);
    const btn = (k, dis) => `<button type="button" class="seg-b${o === k ? ' on' : ''}" data-cdp="set" data-id="${esc(b.id)}" data-o="${k}" aria-pressed="${o === k}"${dis || CDP.busy ? ' disabled' : ''}>${P().PLAN_ORDERS[k]}</button>`;
    return `<li class="cdp-base" data-base="${esc(b.id)}"><div class="cdp-hd"><b id="${esc(id)}">${esc(nm(b))}</b> <span class="hint">${esc(CAB_LV[lv(b)] || '')}</span>`
      + (act ? ` <span class="seg cdp-seg" role="group" aria-labelledby="${esc(id)}">${btn('h')}${btn('f', one)}</span>` : ` <span class="chip">${P().PLAN_ORDERS[o]}</span>`)
      + `</div><p class="hint">${esc(sayOf(r))}</p>`
      + (gone.length ? `<p class="cdp-away">${esc(gone.length === 1 ? 'A division' : gone.length + ' divisions')} of it fell back to ${esc(gone[0].fl.to || 'another base')}. ${gone.length === 1 ? 'It stays' : 'They stay'} there until you order ${gone.length === 1 ? 'it' : 'them'} home, under Divisions.</p>` : '') + `</li>`;
  }
  function section() {
    let h = `<section class="section cdp-sec" id="cdp-sec" data-ca="ca1" aria-labelledby="cdp-h"><h2 class="h2" id="cdp-h">Defence plan</h2>`
      + `<p class="hint">What the divisions of a base do when your border patrols see an attack coming in a war, also while you are away. <b>Hold:</b> they stay and defend. <b>Fall back:</b> they leave for your nearest other base before the attack is there, and your Home Guard defends the hex. Only you see your plan.</p>`;
    if (CDV.army === null || CDV.head === null || !CMR.all) return h + '<p class="muted">Looking for your divisions…</p></section>';
    const R = rows();
    h += adviceHTML() + `<ul class="cdp-list">${R.map(baseHTML).join('')}</ul>`;
    if (R.length < 2) h += '<p class="hint">With one military base there is nowhere to fall back to. A second base makes it possible.</p>';
    if (cabActs() && [...CWN.all.values()].some(w => w.end > Date.now())) h += '<p class="hint cdp-now">Troops are coming now. A base put on Fall back lets the divisions that would meet them leave at once.</p>';
    if (CDP.msg && CDP.at === 'plan') h += `<p class="war-msg" role="alert">${esc(CDP.msg)}</p>`;
    return h + '</section>';
  }

  /* ── the orders given (op caPlan) ── */
  async function give(o, done) {
    if (CDP.busy || !cabActs() || !S.nation) return;
    Object.assign(CDP, { busy: 'plan', msg: '', at: 'plan' }); render();
    try {
      const api = await window.claude.use('civic'), r = await api.request({ op: 'caPlan', o });
      if (!r || !r.ok || !r.so) throw new Error('');
      if (Array.isArray(CAB.mine)) { CAB.mine = CAB.mine.map(b => (r.so[b.id] ? { ...b, so: r.so[b.id] } : b)); CAB.ver++; }
      toast(done + (r.away ? ` ${plural(r.away, 'division is', 'divisions are')} leaving now.` : ''));
    } catch (e) { CDP.msg = (e && e.message) || 'That did not go through. Try again in a moment.'; }
    CDP.busy = ''; render();
  }

  /* ── the alert (op caAlert) ── */
  const alCfg = () => P().alertCfg(k => caCfg(k));
  const on = c => P().alertsOver(CDV.army, c, Date.now(), MAP.COLS, X()).sort((a, b) => b.b - a.b || b.end - a.end)[0] || null;
  /* what an alert is worth, in a sentence */
  const worth = (b, r) => `whoever defends for you within ${plural(r, 'hex', 'hexes')} of it is ${pct(b)} stronger`;
  /* beside a warning: the button with its price, or until when the hex is on alert. Of two attacks on one hex only the first asks */
  function row(w) {
    if (!CDV.army || !(w.end > Date.now())) return '';
    const a = on(w.c), now = Date.now(), said = CDP.msg && CDP.at === w.id ? `<p class="war-msg" role="alert">${esc(CDP.msg)}</p>` : '';
    if (a) return `<p class="cdp-on">On alert until ${esc(peaceWhen(a.end, now))}: your defence here is ${pct(a.b)} stronger.</p>`;
    const first = [...CWN.all].map(([id, x]) => ({ ...x, id })).filter(x => x.c === w.c && x.end > now).sort((p, q) => p.end - q.end || (p.id < q.id ? -1 : 1))[0];
    const C = alCfg(); if (!C || !cabActs() || (first && first.id !== w.id)) return said;
    const miss = cabLack(C.price, now), cost = cabCost(C.price);
    return `<p class="cdp-raise"><button type="button" class="btn small" data-cdp="alert" data-m="${esc(w.id)}"${miss.length || CDP.busy || CAB.busy ? ' disabled' : ''}>Raise the alert</button> <span class="hint">${esc(cost ? cost + '. ' : '')}For ${esc(fmtWait(regMs(C.ms)))}, ${esc(worth(C.bonus, C.reach))}.${miss.length ? ` You need ${esc(list(miss))} more.` : ''}</span></p>${said}`;
  }
  /* raised: the price set aside and saved first (cabPaid, as a base's upgrade's), then the server raises it */
  async function raise(m) {
    if (CDP.busy || CAB.busy || !cabActs() || !S.nation) return;
    const w = CWN.all.get(m), C = alCfg(), say = msg => { Object.assign(CDP, { msg, at: m }); draw(); };
    if (!w || !(w.end > Date.now())) return say(P().PLAN_WHY.ca_al_none);
    if (!C) return say(P().PLAN_WHY.ca_al_off);
    if (on(w.c)) return say(P().PLAN_WHY.ca_al_on);
    if (CAB.mine === null) return say('Your bases are still being read. Try again in a moment.');
    cabSettle();
    const miss = cabLack(C.price, Date.now()); if (miss.length) return say('You need ' + list(miss) + ' more.');
    CDP.busy = 'alert'; CAB.busy = true; say('');
    let r = null;
    try { r = await cabPaid(C.price, op => op({ op: 'caAlert', m }), say, 'The alert could not be raised just now.'); } finally { CDP.busy = ''; CAB.busy = false; }
    if (r && r.al) {
      const A = CDV.army || {}, l = Array.isArray(A.al) ? A.al : [];
      if (!l.some(a => a.c === r.al.c && a.t === r.al.t)) CDV.army = { ...A, al: [...l, r.al] };
      toast(`You are on alert until ${peaceWhen(r.al.end)}.`);
    }
    draw();
  }

  /* ── the hexes on alert, on the World map ── */
  /* the nation's own hexes an alert covers, and the hexes its divisions hold there: {cells, a} for each alert */
  function areas() {
    const T = territory(), mi = T.byId[myId()], C = X(), held = new Set(), out = [];
    for (const m of CMR.all ? CMR.all.values() : []) { const c = C.marchAt(m); if (c >= 0 && C.marchHolds(m, c)) held.add(c); }
    for (const a of P().alertsAt(CDV.army, Date.now())) {
      const cells = new Set(); let ring = [a.c]; const been = new Set(ring);
      for (let k = 0; k <= a.r; k++) { const next = []; for (const c of ring) { if ((mi !== undefined && T.owner[c] === mi) || held.has(c)) cells.add(c); for (let d = 0; d < 6; d++) { const x = MAP.nbr[c * 6 + d]; if (x >= 0 && !been.has(x)) { been.add(x); next.push(x); } } } ring = next; }
      out.push({ a, cells });
    }
    return out;
  }
  function area(M) {
    const { g, s } = M, cells = new Set(areas().flatMap(x => [...x.cells])); if (!M.draft && M.first) last.area = [...cells];
    const seen = [...cells].filter(c => MAP.cx[c] >= M.x0 - HEX_W && MAP.cx[c] <= M.x1 + HEX_W && MAP.cy[c] >= M.y0 - HEX_W && MAP.cy[c] <= M.y1 + HEX_W);
    if (!seen.length) return;
    g.save(); g.setLineDash([]); g.lineJoin = 'round'; g.beginPath(); for (const c of seen) hexFill(g, c, HEX_R + 0.1);
    g.globalAlpha = 0.14; g.fillStyle = M.col.accent; g.fill(); g.globalAlpha = 1;
    g.beginPath(); edgeList(g, seen, (i, j) => !cells.has(j)); g.strokeStyle = M.col.sheet; g.lineWidth = 5 / s; g.stroke();
    g.setLineDash([7 / s, 4 / s]); g.strokeStyle = M.col.accent; g.lineWidth = 2.6 / s; g.stroke(); g.restore();
  }
  function tip(c) {
    const T = territory(), a = areas().filter(x => x.cells.has(c)).map(x => x.a).sort((p, q) => q.b - p.b || q.end - p.end)[0];
    return a ? `${T.owner[c] === T.byId[myId()] ? 'Yours, on' : 'On'} alert until ${peaceWhen(a.end, Date.now())}: ${pct(a.b)} stronger in defence` : '';
  }
  /* the card above the map panel's tabs: it stands when the warning is over too, for as long as the alert does */
  function card() {
    const now = Date.now(), l = P().alertsAt(CDV.army, now).sort((a, b) => a.end - b.end); if (!l.length) return '';
    return `<section class="mpr-alert cdp" data-ca="ca1" aria-labelledby="cdp-ah"><h3 class="lbl-h" id="cdp-ah">On alert</h3><ul class="cwn-list">${l.map(a => `<li>Your hex ${esc(placePhrase(a.c))}, until ${esc(peaceWhen(a.end, now))}: ${esc(worth(a.b, a.r))}. <button type="button" class="linkish small" data-cdp="show" data-c="${a.c}" aria-label="${esc(`Show the hex ${placePhrase(a.c)} on the map`)}">Show</button></li>`).join('')}</ul></section>`;
  }

  function onClick(el) {
    const k = el.dataset.cdp, O = P().PLAN_ORDERS;
    if (k === 'set') { const r = rowOf(el.dataset.id), o = el.dataset.o; if (!r || !Object.prototype.hasOwnProperty.call(O, o) || P().planOf(r.b) === o) return; give({ [r.b.id]: o }, o === 'f' ? `${nm(r.b)} falls back when troops come.` : `${nm(r.b)} holds.`); }
    else if (k === 'use') give(advice(), 'Your defence plan is the recommended one.');
    else if (k === 'alert') raise(el.dataset.m);
    else if (k === 'show') { const c = +el.dataset.c; if (Number.isSafeInteger(c) && c >= 0 && c < MAP.N) look(c); }
  }
  return { section, row, card, tip, area, leaves, rows, advice, on: onClick, drawn: () => last };
};
