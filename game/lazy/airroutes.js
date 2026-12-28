/* ───────── the Air routes page (28 December 2026; docs/air-routes.md; a lazy page) ─────────
   The page the owner asked for beside the Airport's tiers: every air route of the nation in one place.
     - the board: the departures (the nation's own routes, its joint air routes) and the arrivals (passenger routes others
       fly to it), each with its partner, distance, what it earns, the oil it burns and whether it flies;
     - the air map: the nation's Airports with a ring as far as each reaches, the routes as arcs with a plane on each, and
       every other Airport of the region: lit while one could be flown to, faint while it is out of reach. A tap on one,
       or on its name in the list beside the map, chooses it, and what can be flown there is offered under it;
     - the nation's Airports, with their gates and what the next upgrade brings within reach.
   Which routes fly and what they give is the game's (2026-12-28-air-routes.js); this file draws it, opens and closes
   routes, and proposes joint air routes through the Ventures code. The planes stand still for a player who prefers less
   motion, and while the page is hidden.
   G is what the game lends this file (LZ_API.airroutes, 2026-12-28-air-words.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).airroutes = function (G) {
  'use strict';
  const { S, AIRP, AIR_RULES, BTIER, CX_UG, CX_UG_MAX, TIER_ROMAN, MAP, REG, HEX_W, HEX_R, MAP_PW, RES, GW_MAX, JV, JV_RULES, OBS,
    airPorts, airList, airJoint, airIncoming, airPax, airOil, airRange, airDeals, airByDeal, airReach, airNewIn, airSay, airIs, airVentures, wrapDx, hexPath, hexDist, clamp, hash, num0,
    esc, list, cap1, fmtAmt, fmt0, fmtDur, fmtPopShort, render, clone, commit, saveSoon, toast, myId, territory, findNation, nameOf, nationLink, flagSVG, resName, stockNow, roundStock,
    lacking, costText, atWar, sxEmb, cxBldExtras, cityList, cityLabel, popNow, bldUnlockAt, jvList, jvLive, jvWaiting, jvState, jvName, jvGives, jvGivesV,
    jvStatusLine, jvOther, jvSite, jvWhyNot, jvPropose, jvCostHTML, jvHeld, obsWord } = G;
  const pct = v => Math.round(v * 100), hexes = d => `${fmt0(d)} ${d === 1 ? 'hex' : 'hexes'}`;
  const NAMES = { own: 'Your own route', pax: 'Passengers', deal: 'Trade by air', air: 'Joint air route' };

  /* the page's own styles, once: a lazy page keeps them out of app.css */
  if (typeof document !== 'undefined' && document.head && !document.getElementById('arp-css')) document.head.insertAdjacentHTML('beforeend', `<style id="arp-css">
.arp-figs{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 22px;padding:0;list-style:none}
.arp-figs li{flex:1 1 120px;padding:12px 14px;border:1px solid var(--rule);border-radius:4px;background:var(--sheet)}
.arp-figs b{display:block;font:600 22px/1.1 var(--f-mono);font-variant-numeric:tabular-nums}
.arp-figs span{color:var(--ink-2);font-size:12.5px}
.arp-board{overflow:hidden;border-radius:6px;background:#0f1617;color:#e9efe9;border:1px solid #2a3638}
.arp-board h2{margin:0;padding:12px 16px;font:600 13px/1.2 var(--f-mono);letter-spacing:.14em;text-transform:uppercase;color:#f5c451;border-bottom:1px solid #2a3638}
.arp-board table{width:100%;border-collapse:collapse;font:500 13.5px/1.35 var(--f-mono)}
.arp-board th{padding:8px 12px;text-align:left;font-weight:500;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#9fb1ad}
.arp-board td{padding:10px 12px;border-top:1px solid #223032;vertical-align:top}
.arp-board tr.off td{color:#aab8b4}
.arp-board .linkish{color:#f0d79a}
.arp-to{display:flex;gap:10px;align-items:flex-start}.arp-to .mflag{flex:none;width:30px}.arp-to small{display:block;color:#9fb1ad;font-size:12px}
.arp-no{color:#f5c451;white-space:nowrap}.arp-ok{color:#7fd6a0;white-space:nowrap}.arp-board td[data-l],.arp-board td .linkish.small{white-space:nowrap}.arp-bad{color:#ff9d8f}
.arp-none{margin:0;padding:18px 16px;color:#b9c6c2;font-size:14px}
.arp-two{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:18px;align-items:start}
.arp-map{position:relative;border:1px solid var(--rule);border-radius:6px;overflow:hidden;background:var(--sea)}
.arp-map canvas{display:block;width:100%;height:430px;cursor:pointer;touch-action:pan-y}
.arp-top{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between;margin:0 0 14px}.arp-top .h2{margin:0}
.arp-seg{display:flex;gap:6px}.arp-seg .btn{background:var(--sheet);color:var(--ink);border-color:var(--rule-2)}.arp-seg .btn[aria-pressed="true"]{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.arp-two .lbl{margin:0 0 8px}
.arp-half .jv-cost{margin-top:6px}
.arp-list{margin:0;padding:0;list-style:none;max-height:396px;overflow:auto;border:1px solid var(--rule);border-radius:6px;background:var(--sheet)}
.arp-list li+li{border-top:1px solid var(--rule)}
.arp-list button{display:flex;gap:10px;align-items:center;width:100%;padding:9px 12px;border:0;background:none;color:var(--ink);font:inherit;font-size:14px;text-align:left;cursor:pointer}
.arp-list button[aria-pressed="true"]{background:var(--accent-soft)}.arp-list button:hover{background:var(--sheet-2)}
.arp-list .mflag{flex:none;width:26px}.arp-list b{flex:1;min-width:0;font-weight:600}.arp-list small{color:var(--ink-2);font-size:12px;white-space:nowrap}
.arp-pick{margin-top:18px;padding:16px 18px;border:1px solid var(--accent);border-radius:6px;background:var(--sheet)}
.arp-pick h3{margin:0 0 4px}.arp-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;margin:14px 0 0;padding:0;list-style:none}
.arp-opts li{display:flex;flex-direction:column;gap:8px;padding:13px 14px;border:1px solid var(--rule);border-radius:4px}
.arp-opts p{margin:0;font-size:14px}.arp-opts .btn{align-self:flex-start;margin-top:auto}.arp-opts .hint{font-size:12.5px}
.arp-ports{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px;margin:0;padding:0;list-style:none}
.arp-ports li{padding:14px 16px;border:1px solid var(--rule);border-radius:4px;background:var(--sheet)}.arp-ports h3{margin:0 0 6px;font-size:17px}.arp-ports p{margin:0 0 6px;font-size:14px}
.arp-gates{display:inline-flex;gap:4px;margin-left:6px;vertical-align:-1px}.arp-gates i{width:14px;height:9px;border:1px solid var(--accent);border-radius:2px}.arp-gates i.on{background:var(--accent)}
@media(max-width:900px){.arp-two{grid-template-columns:minmax(0,1fr)}.arp-list{max-height:260px}}
@media(max-width:640px){.arp-map canvas{height:330px}.arp-board thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.arp-board table,.arp-board tbody,.arp-board tr,.arp-board td{display:block}
.arp-board tr{padding:12px 16px;border-top:1px solid #223032}.arp-board td{padding:2px 0;border:0}.arp-board td[data-l]::before{content:attr(data-l) ' ';color:#9fb1ad}}
</style>`);

  /* ── what there is to show ── */
  const flag = x => x && x.n && x.n.flag ? `<span class="mflag">${flagSVG(x.n.flag, '')}</span>` : '';
  const mineAt = T => T.byId[myId()];
  /* a flight number, the same for everyone who sees the route */
  const flightNo = (n, id) => { const w = String(n && n.name || 'Edictum').normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase(); return `${(w[0] || 'E')}${w[2] || w[1] || 'D'} ${100 + hash(String(id)) % 900}`; };
  const WHY = {
    port: () => 'Grounded: your Airport there is gone.', gone: () => 'Grounded: that nation has left the region.', other: q => `Grounded: ${q.r.k === 'own' ? 'your city there has no working Airport' : nameOf(q.r.to) + ' has no Airport there any more'}.`,
    gate: () => 'Grounded: the Airport it starts from has no gate for it.', far: q => `Grounded: ${hexes(q.d - airReach(q.A, q.B))} out of reach.`, war: () => 'Grounded: you are at war.', emb: () => 'Grounded by an embargo.',
    deal: () => 'Grounded: the trade deal has ended.', stop: () => 'Grounded: the trade deal is stopped.' };
  const dealWords = (D, me) => { const g = D.a === me ? D.ag : D.bg, r = D.a === me ? D.bg : D.ag; return `${fmtAmt(g[1])} ${resName(g[0])} for ${fmtAmt(r[1])} ${resName(r[0])}`; };
  /* the best of this nation's Airports to fly to Airport B from: {A, d, free (gates left), in (within reach)}, those in
     reach first, then those with a gate free, then the nearest */
  function from(T, B) {
    const L = (airPorts(T).of.get(mineAt(T)) || []).filter(A => A.c !== B.c).map(A => { const d = hexDist(A.c, B.c); return { A, d, free: A.gates - gatesUsed(A.c), in: d <= airReach(A, B) }; });
    return L.sort((p, q) => (q.in - p.in) || ((q.free > 0) - (p.free > 0)) || (p.d - airReach(p.A, B)) - (q.d - airReach(q.A, B)) || p.d - q.d)[0] || null;
  }
  const gatesUsed = c => (S.nation.air || []).filter(r => r.a === c).length;
  /* why a route of kind k cannot be opened from A to B now, or '' */
  function whyNot(T, k, W, B, D, now) {
    const n = S.nation, me = myId(), x = T.list[B.hi], own = B.hi === mineAt(T), L = n.air || [];
    if (OBS) return obsWord() + ': nothing can be changed.';
    if (G.OPP()) return 'Nothing can be opened from this tab.';
    if (!W) return own ? 'A route of your own needs an Airport in a second city.' : 'You need a finished Airport first.';
    if (!W.in) return `Out of reach: ${hexes(W.d - airReach(W.A, B))} too far.`;
    if (k === 'own' && L.some(r => r.k === 'own' && (r.a === W.A.c && r.b === B.c || r.a === B.c && r.b === W.A.c))) return 'You already fly between these two cities.';
    if (k === 'pax' && L.some(r => r.k === 'pax' && r.to === x.id)) return `You already have a passenger route to ${x.n.name}.`;
    if (k === 'deal') { if (!D) return 'That deal has ended.'; if (L.some(r => r.k === 'deal' && r.d === D.id)) return 'You already send this deal by air.'; const e = airByDeal(T, now).get(D.id); if (e) return `${nameOf(e.by)} already flies this deal.`; }
    if (!own) { if (atWar(me, x.id)) return `You are at war with ${x.n.name}.`; if (sxEmb(me, x.id) || sxEmb(x.id, me)) return 'An embargo stands between you.'; }
    if (L.length >= AIR_RULES.max) return `You keep ${AIR_RULES.max} routes, the most a nation may. Close one first.`;
    if (W.free <= 0) return `Every gate of the Airport in ${W.A.nm} is taken. Close a route, or ${W.A.t < 3 ? 'retool the Airport for another gate' : 'build another Airport'}.`;
    const miss = lacking(AIR_RULES.fee, stockNow(n, now)); if (miss.length) return `You need ${list(miss)} more.`;
    return '';
  }

  /* ── the board ── */
  function rows(T, now) {
    const hi = mineAt(T), me = myId(), out = [];
    if (hi === undefined) return out;
    for (const q of airList(T, hi, now)) {
      const k = q.r.k, x = k === 'own' ? null : findNation(q.r.to), D = k === 'deal' ? airDeals(airPorts(T, now)).get(q.r.d) : null;
      const earn = k === 'own' ? `+${pct(AIR_RULES.own)}% output in both cities` : k === 'pax' ? (q.st ? 'Goods a day' : `+${fmtAmt(airPax(T, q, hi, true))} goods a day`) : D ? `${dealWords(D, me)} a day` : 'The deal';
      out.push({ id: q.r.id, no: flightNo(S.nation, q.r.id), k, x, fr: q.A ? q.A.nm : placeOf(q.r.a), to: q.B ? q.B.nm : placeOf(q.r.b), d: q.d, earn, oil: q.st ? 0 : q.oil, st: q.st ? WHY[q.st](q) : 'On time', off: !!q.st, own: 1 });
    }
    const P = airPorts(T, now).at;
    for (const V of jvList(me)) {
      if (V.k !== 'air' || !(jvLive(V, now) || jvWaiting(V, now))) continue;
      const mine = V.a === me, a = mine ? V.ca : V.cb, b = mine ? V.cb : V.ca, A = P.get(a), B = P.get(b), st = jvState(V, T, now), d = hexDist(a, b);
      out.push({ id: V.id, no: flightNo(findNation(V.a) && findNation(V.a).n, V.id), k: 'air', x: findNation(jvOther(V, me)), fr: A ? A.nm : placeOf(a), to: B ? B.nm : placeOf(b), d, earn: jvGivesV(V, now), oil: st === 'open' && A ? airOil(d, A) / 2 : 0,
        st: st === 'open' ? (V.st === 'ending' ? 'Closing' : 'On time') : st === 'offered' ? (mine ? 'Waiting for their answer' : 'Proposed to you') : jvStatusLine(V, T, now) || 'Closed', off: st !== 'open' });
    }
    return out;
  }
  const placeOf = c => { const T = territory(), o = T.owner[c]; return o >= 0 ? T.list[o].n.name : 'a lost city'; };
  function boardHTML(T, now) {
    const L = rows(T, now), hi = mineAt(T), inn = hi === undefined ? [] : airIncoming(T, hi, now);
    const row = r => `<tr class="${r.off ? 'off' : ''}"><td class="arp-no">${esc(r.no)}</td><td><span class="arp-to">${flag(r.x || { n: S.nation })}<span>${esc(r.to)}<small>from ${esc(r.fr)}${r.x ? ` · ${nationLink(r.x.id, r.x.n.name, false)}` : ''}</small></span></span></td><td>${esc(NAMES[r.k])}</td><td data-l="Distance">${esc(hexes(r.d))}</td><td>${esc(cap1(r.earn))}</td><td data-l="Oil a day">${r.oil ? esc(fmtAmt(r.oil)) : '0'}</td><td><span class="${r.off ? 'arp-bad' : 'arp-ok'}">${esc(r.st)}</span></td><td>${acts(r)}</td></tr>`;
    const acts = r => G.OPP() ? '' : r.k === 'air' ? '<button type="button" class="linkish small" data-air="ventures">Ventures</button>'
      : AIRP.end === r.id ? `<button type="button" class="linkish small" data-air="close" data-id="${esc(r.id)}">Close it${r.k === 'pax' ? ` (−${AIR_RULES.gw} goodwill)` : ''}</button> <button type="button" class="linkish small" data-air="keep">Keep it</button>` : `<button type="button" class="linkish small" data-air="ask" data-id="${esc(r.id)}" aria-label="Close flight ${esc(r.no)}">Close…</button>`;
    const head = '<thead><tr><th scope="col">Flight</th><th scope="col">To</th><th scope="col">Route</th><th scope="col">Distance</th><th scope="col">Earns</th><th scope="col">Oil a day</th><th scope="col">Status</th><th scope="col"><span class="sr">Change</span></th></tr></thead>';
    const arr = inn.length ? `<h2>Arrivals</h2><table><thead><tr><th scope="col">Flight</th><th scope="col">From</th><th scope="col">Distance</th><th scope="col">Earns you</th></tr></thead><tbody>${inn.map(o => { const x = T.list[o.i]; return `<tr><td class="arp-no">${esc(flightNo(x.n, o.q.r.id))}</td><td><span class="arp-to">${flag(x)}<span>${esc(o.q.A.nm)}<small>${nationLink(x.id, x.n.name, false)}, to ${esc(o.q.B.nm)}</small></span></span></td><td data-l="Distance">${esc(hexes(o.q.d))}</td><td><span class="arp-ok">+${esc(fmtAmt(o.g))} goods a day</span></td></tr>`; }).join('')}</tbody></table>` : '';
    return `<section class="arp-board" aria-label="Departures and arrivals"><h2>Departures</h2>${L.length ? `<table>${head}<tbody>${L.map(row).join('')}</tbody></table>` : '<p class="arp-none">No flights yet. Choose an Airport on the map below to open your first route.</p>'}${arr}</section>`;
  }

  /* ── the chosen Airport: what can be flown there ── */
  function pickHTML(T, now) {
    const P = airPorts(T, now), B = AIRP.to == null ? null : P.at.get(AIRP.to), hi = mineAt(T); if (!B) return '';
    const own = B.hi === hi, x = T.list[B.hi], W = from(T, B), n = S.nation, fee = costText(AIR_RULES.fee);
    const opt = (t, d, k, why, btn, extra) => `<li><b>${esc(t)}</b><p>${d}</p>${why ? `<p class="hint">${esc(why)}</p>` : ''}<button type="button" class="btn small-btn" data-air="${k === 'air' ? 'joint' : 'open'}" data-k="${k}"${extra || ''}${why || JV.busy ? ' disabled' : ''}>${esc(btn)}</button></li>`;
    const L = [];
    if (own) L.push(opt('A route of your own', `Both cities make ${pct(AIR_RULES.own)}% more${W ? `, for ${fmtAmt(airOil(W.d, W.A))} oil a day` : ''}. Linked by air to the capital, a city is happier.`, 'own', whyNot(T, 'own', W, B, null, now), `Open for ${fee}`));
    else {
      const q = W && { A: W.A, B, j: B.hi, r: { k: 'pax' } };
      L.push(opt('Passenger route', `${q ? `You earn ${esc(fmtAmt(airPax(T, q, hi, true)))} goods a day by their Tourism and they earn ${esc(fmtAmt(airPax(T, q, hi, false)))} by yours, for ${esc(fmtAmt(airOil(W.d, W.A)))} oil a day.` : 'Both of you earn goods from the other’s Tourism.'} +${AIR_RULES.gw} goodwill with them.`, 'pax', whyNot(T, 'pax', W, B, null, now), `Open for ${fee}`));
      const deals = [...airDeals(P).values()].filter(D => D.a === myId() && D.b === x.id || D.b === myId() && D.a === x.id).sort((p, q) => (q.id === AIRP.d) - (p.id === AIRP.d));
      for (const D of deals) L.push(opt('Trade by air', `Your deal, ${esc(dealWords(D, myId()))} a day, flies past any blockade${W && airIs(W.A, 'freight') ? ` and delivers ${pct(AIR_RULES.cargo)}% more` : ''}${W ? `, for ${esc(fmtAmt(airOil(W.d, W.A)))} oil a day` : ''}.`, 'deal', whyNot(T, 'deal', W, B, D, now), `Open for ${fee}`, ` data-id="${esc(D.id)}"`));
      if (!deals.length) L.push(`<li><b>Trade by air</b><p>You have no trade deal with ${esc(x.n.name)}. Sign one, and it can fly.</p><button type="button" class="btn ghost small-btn" data-act="go" data-v="trade">Open Trade</button></li>`);
      JV.air = W ? { a: W.A.c, b: B.c } : null; const site = W ? jvSite(T, 'air', hi, B.hi) : { why: 'You need a finished Airport first.' };
      L.push(opt('Joint air route', `A joint venture: ${esc(jvGives('air'))}. It takes no gate, and you share its oil. You have ${jvHeld(myId(), now, 'air')} of ${JV_RULES.airMax}.</p><p class="arp-half">Each side pays <span class="jv-cost">${jvCostHTML('air')}</span>`, 'air', jvWhyNot(x.id, 'air', T, now, site), JV.busy ? 'On its way…' : 'Propose and pay my half'));
    }
    return `<section class="arp-pick" id="arp-pick" aria-live="polite"><h3>${esc(own ? B.nm : `${B.nm}, ${x.n.name}`)}</h3><p class="hint">${W ? `${esc(hexes(W.d))} from your Airport in ${esc(W.A.nm)}${W.in ? '' : `, which is ${esc(hexes(W.d - airReach(W.A, B)))} short`}.` : 'You have no other finished Airport.'}</p><ul class="arp-opts">${L.join('')}</ul></section>`;
  }

  /* ── the list beside the map ── */
  function others(T, now) {
    const P = airPorts(T, now), hi = mineAt(T), out = [];
    for (const B of P.at.values()) { const W = from(T, B); if (B.hi === hi && !W) continue; out.push({ B, W, own: B.hi === hi, x: T.list[B.hi], in: !!(W && W.in), gap: W ? W.d - airReach(W.A, B) : 1e9 }); }
    return out.sort((p, q) => (q.in - p.in) || (p.in ? p.W.d - q.W.d : p.gap - q.gap));
  }
  function listHTML(L) {
    const li = o => `<li><button type="button" data-air="pick" data-c="${o.B.c}" aria-pressed="${AIRP.to === o.B.c}">${flag(o.x)}<b>${esc(o.own ? o.B.nm : o.x.n.name)}</b><small>${o.in ? esc(hexes(o.W.d)) : o.W ? `${esc(fmt0(o.gap))} too far` : 'No Airport'}</small></button></li>`;
    const near = L.filter(o => o.in), far = L.filter(o => !o.in).slice(0, 8);
    return `<div><p class="lbl">${near.length} ${near.length === 1 ? 'Airport' : 'Airports'} within reach</p><ul class="arp-list" aria-label="Airports you can fly to">${near.map(li).join('')}${far.map(li).join('') || (near.length ? '' : '<li><p class="hint" style="padding:12px">No other Airport in the region yet.</p></li>')}</ul></div>`;
  }

  /* ── the nation's Airports ── */
  function portsHTML(T, now) {
    const n = S.nation, hi = mineAt(T), mine = airPorts(T, now).of.get(hi) || [], names = L => list(L.length > 4 ? L.slice(0, 4).concat(`${L.length - 4} more`) : L);
    const cards = mine.map(A => {
      const rec = cityList(n).find(c => c.c === A.c), b = rec && (rec.b || []).find(b => b.k === 'airport'), e = b ? cxBldExtras(b) : {}, used = gatesUsed(A.c), line = A.t >= 2 ? BTIER.airport[A.t].lines[A.t === 2 ? A.ln : 'world'].n : 'Airport';
      let next = '';
      if (e.tu && e.tu.d > now) next = `It is being retooled, ready in ${fmtDur(e.tu.d - now)}: ${airSay(e.tu.l, e.tu.ln, 0)}.`;
      else if (e.uu && e.uu.d > now && A.t < 3) next = `Its ${CX_UG[e.uu.u - 1].c} upgrade is ready in ${fmtDur(e.uu.d - now)}.`;
      if (!(e.tu && e.tu.d > now) && A.t < 3) {
        const up = A.u < CX_UG_MAX, r1 = up ? airRange(A.t, A.ln, A.u + 1) : airRange(A.t + 1, '', 0), L = airNewIn(T, hi, A.c, A.range, r1), what = up ? 'The next upgrade' : `A retool to tier ${TIER_ROMAN[A.t + 1]}`;
        next += `${next ? ' ' : ''}${what} brings ${r1 === Infinity ? 'every nation of the region' : `${hexes(r1 - A.range)} more`}${L.length ? `: ${names(L)} ${L.length === 1 ? 'comes' : 'come'} within reach` : r1 === Infinity ? ' within reach' : ', but no new nation within reach yet'}.`;
      }
      return `<li><h3>${esc(A.nm)}</h3><p><b>${esc(line)}</b>, tier ${TIER_ROMAN[A.t]}${A.u ? `, ${A.u} of ${CX_UG_MAX} upgrades` : ''}</p><p>Reaches ${A.range === Infinity ? 'the whole region' : esc(hexes(A.range))}. ${used} of ${A.gates} ${A.gates === 1 ? 'gate' : 'gates'} taken <span class="arp-gates" aria-hidden="true">${Array.from({ length: A.gates }, (_, i) => `<i${i < used ? ' class="on"' : ''}></i>`).join('')}</span></p>${next ? `<p class="hint">${esc(next)}</p>` : ''}${rec && !G.OPP() && A.fi === A.hi ? `<button type="button" class="btn ghost small-btn" data-act="tier-city" data-id="${esc(rec.id)}" data-k="airport">Open in Cities</button>` : ''}</li>`;
    });
    for (const c of cityList(n)) for (const b of c.b || []) if (b && b.k === 'airport' && b.d > now) cards.push(`<li><h3>${esc(cityLabel(n, c))}</h3><p>An Airport is being built here, ready in ${esc(fmtDur(b.d - now))}. It will reach ${esc(hexes(AIR_RULES.range[1]))}.</p></li>`);
    return cards.length ? `<section class="section"><h2 class="h2">Your Airports</h2><ul class="arp-ports">${cards.join('')}</ul></section>` : '';
  }

  function view(now) {
    const n = S.nation, T = territory(), hi = mineAt(T), mine = hi === undefined ? [] : airPorts(T, now).of.get(hi) || [], L = others(T, now), R = rows(T, now);
    const fly = R.filter(r => !r.off), oil = fly.reduce((a, r) => a + r.oil, 0), goods = hi === undefined ? 0 : fly.filter(r => r.k === 'pax').length ? airList(T, hi, now).filter(q => q.r.k === 'pax' && !q.st).reduce((a, q) => a + airPax(T, q, hi, true), 0) : 0;
    const got = goods + (hi === undefined ? 0 : airIncoming(T, hi, now).reduce((a, o) => a + o.g, 0)), at = bldUnlockAt('airport');
    if (AIRP.to != null && !airPorts(T, now).at.has(AIRP.to)) AIRP.to = null;
    const head = `<header class="vh"><p class="eyebrow">Abroad</p><h1>Air routes</h1><p>${mine.length ? 'Every flight of your nation, and everywhere your Airports could fly next.' : `You have no Airport yet. ${popNow(n) >= at ? 'Build one on the Cities page: it needs a Railway Station and a Highways Office.' : `Airports open at ${fmtPopShort(at)} people.`} Its flights reach ${AIR_RULES.range[1]} hexes, further with every upgrade.`}</p></header>`;
    const figs = mine.length ? `<ul class="arp-figs"><li><b>${fly.length}</b><span>${fly.length === 1 ? 'route' : 'routes'} flying</span></li><li><b>${(n.air || []).length} / ${AIR_RULES.max}</b><span>routes kept</span></li><li><b>${got ? '+' : ''}${fmtAmt(got)}</b><span>goods a day from passengers</span></li><li><b>${fmtAmt(oil)}</b><span>oil a day</span></li></ul>` : '';
    const ask = jvList(myId()).filter(V => V.k === 'air' && jvWaiting(V, now) && V.a !== myId());
    const msg = `${AIRP.m ? `<p class="war-msg" role="status">${esc(AIRP.m)}</p>` : ''}${JV.msg && JV.k !== 'road' ? `<p class="war-msg" role="status">${esc(JV.msg)}</p>` : ''}${ask.map(V => `<p class="war-msg">${esc(`${nameOf(V.a)} proposes ${jvName(V, now)}.`)} <button type="button" class="linkish" data-air="ventures">Answer on the Ventures tab</button></p>`).join('')}`;
    const seg = `<div class="arp-seg" role="group" aria-label="What the map shows">${[['reach', 'My range'], ['all', 'Whole region']].map(([k, t]) => `<button type="button" class="btn small-btn" data-air="see" data-v="${k}" aria-pressed="${AIRP.v === k}">${t}</button>`).join('')}</div>`;
    const map = `<section class="section"><div class="arp-top"><h2 class="h2">Where you can fly</h2>${seg}</div><div class="arp-two"><div class="arp-map"><canvas id="arp-cv" data-air="map" role="img" aria-label="Air map of ${esc(REG.name)}: your Airports, their range and your routes. The list beside it names every Airport."></canvas></div>${listHTML(L)}</div>${pickHTML(T, now)}</section>`;
    draw();
    return `<div class="arp">${head}${msg}${figs}${mine.length || R.length ? boardHTML(T, now) : ''}${map}${portsHTML(T, now)}</div>`;
  }

  /* ── the air map ── */
  let raf = 0, base = null, last = 0, cam = null;
  /* asked for whenever the page is drawn: one loop at a time, thirty pictures a second while planes fly, and one picture
     when nothing moves */
  function draw() { if (!raf && typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(frame); }
  function frame(t) {
    raf = 0; const cv = document.getElementById('arp-cv'); if (!cv || S.view !== 'airroutes') { base = sc = null; return; }
    const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1); if (!w || !h) { setTimeout(draw, 250); return; }
    const still = G.still(), W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (still || t - last >= 32 || cv.width !== W) { last = t; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } try { paint(cv.getContext('2d'), w, h, dpr, still ? 0.35 * 9000 : Date.now()); } catch (e) { return; } }
    if (!still && cam && cam.moving) raf = requestAnimationFrame(frame);
  }
  const cssCol = () => { const cs = getComputedStyle(document.documentElement), C = k => cs.getPropertyValue(k).trim(); return { sea: C('--sea'), land: C('--land'), coast: C('--coast'), ink: C('--ink'), sheet: C('--sheet'), accent: C('--accent'), stamp: C('--stamp'), down: C('--down'), rule: C('--rule-2') }; };
  /* the part of the map to show: round the nation's Airports as far as they reach (and their routes go), or round every
     Airport of the region: a region's nations may fill only a corner of its map */
  function camera(T, w, h, now) {
    const hi = mineAt(T), P = airPorts(T, now), mine = P.of.get(hi) || [], every = [...P.at.keys()], all = AIRP.v === 'all' && every.length, full = Math.max(w / MAP_PW, h / MAP.H);
    if (!mine.length && hi === undefined && !every.length) return { s: full, cx: MAP.W / 2, cy: MAP.H / 2 };
    const c0 = mine.length ? mine[0].c : hi !== undefined ? T.list[hi].cap : every[0], x0 = MAP.cx[c0], y0 = MAP.cy[c0]; let ax = 0, bx = 0, ay = 0, by = 0;
    const add = (c, r) => { const x = wrapDx(MAP.cx[c] - x0), y = MAP.cy[c] - y0; ax = Math.min(ax, x - r); bx = Math.max(bx, x + r); ay = Math.min(ay, y - r); by = Math.max(by, y + r); };
    if (all) for (const c of every) add(c, 14 * HEX_W); else if (!mine.length) add(c0, 45 * HEX_W);
    for (const A of all ? [] : mine) add(A.c, (A.range === Infinity ? 60 : A.range + 4) * HEX_W);
    for (const q of hi === undefined ? [] : airList(T, hi, now)) add(q.r.b, 6 * HEX_W); if (AIRP.to != null) add(AIRP.to, 6 * HEX_W);
    const s = Math.max(Math.min(w / (bx - ax), h / (by - ay)), Math.min(full, w / MAP_PW));
    return { s, cx: x0 + (ax + bx) / 2, cy: clamp(y0 + (ay + by) / 2, Math.min(MAP.H / 2, h / 2 / s), Math.max(MAP.H / 2, MAP.H - h / 2 / s)) };
  }
  /* the land, drawn once for a view, a size and a theme */
  function ground(T, w, h, dpr, K, col) {
    const key = [w, h, dpr, K.s, K.cx, K.cy, col.sea, col.land, col.accent, mineAt(T)].join('|'); if (base && base.key === key && base.T === T) return base.cv;
    const cv = document.createElement('canvas'); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); const g = cv.getContext('2d'), hi = mineAt(T);
    g.scale(dpr, dpr); g.fillStyle = col.sea; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.scale(K.s, K.s); g.translate(-K.cx, -K.cy);
    const L = [[], [], []], hw = w / 2 / K.s + HEX_W, hh = h / 2 / K.s + HEX_W, turns = Math.ceil((hw + MAP_PW / 2) / MAP_PW);
    for (let c = 0; c < MAP.N; c++) { if (MAP.T[c] < 2 || Math.abs(MAP.cy[c] - K.cy) > hh) continue; const dx = wrapDx(MAP.cx[c] - K.cx), o = T.owner[c], q = o === hi ? 2 : o >= 0 ? 1 : 0;
      for (let k = -turns; k <= turns; k++) if (Math.abs(dx + k * MAP_PW) <= hw) L[q].push(c, K.cx + dx + k * MAP_PW - MAP.cx[c]); }
    const big = K.s * HEX_W > 5;
    L.forEach((A, q) => { g.beginPath(); for (let i = 0; i < A.length; i += 2) { const c = A[i], dx = A[i + 1]; if (big) { g.save(); g.translate(dx, 0); hexPath(g, c, HEX_R + 0.4); g.restore(); } else g.rect(MAP.cx[c] + dx - HEX_W / 2, MAP.cy[c] - HEX_R * 0.8, HEX_W * 1.04, HEX_R * 1.6); }
      g.globalAlpha = 1; g.fillStyle = col.land; g.fill(); if (q) { g.globalAlpha = q === 2 ? 0.5 : 0.16; g.fillStyle = q === 2 ? col.accent : col.ink; g.fill(); } g.globalAlpha = 1; });
    base = { key, T, cv }; return cv;
  }
  let spots = [], sc = null;
  /* what the picture shows: worked out once a second, or when a choice, a record or the canvas changes, not for each of
     the thirty pictures a second */
  function scene(w, h) {
    const T = territory(), clock = Date.now(); if (sc && clock - sc.t < 1000 && sc.T === T && sc.n === S.nation && sc.k === [AIRP.v, AIRP.to, w, h].join()) return sc;
    const hi = mineAt(T), P = airPorts(T, clock), mine = P.of.get(hi) || [], col = cssCol(), K = camera(T, w, h, clock), R = [];
    for (const q of hi === undefined ? [] : airList(T, hi, clock)) R.push({ a: q.r.a, b: q.r.b, d: q.d, fly: !q.st, c: q.r.k === 'own' ? col.accent : q.r.k === 'deal' ? col.ink : col.stamp, id: q.r.id });
    if (hi !== undefined) { for (const o of airIncoming(T, hi, clock)) R.push({ a: o.q.r.a, b: o.q.r.b, d: o.q.d, fly: true, c: col.stamp, id: o.q.r.id, thin: 1 }); for (const o of airJoint(T, myId(), clock)) R.push({ a: o.A.c, b: o.B.c, d: o.d, fly: true, c: col.down, id: o.V.id }); }
    const chosen = AIRP.to != null && P.at.get(AIRP.to), W = chosen && from(T, chosen); if (W) R.push({ a: W.A.c, b: chosen.c, d: W.d, fly: false, c: W.in ? col.accent : col.down, id: '' });
    const ports = [...P.at.values()].map(B => { const own = B.hi === hi, W = own ? null : from(T, B); return { c: B.c, own, on: own || !!(W && W.in), t: own ? B.nm : T.list[B.hi].n.name }; });
    return sc = { t: clock, T, n: S.nation, k: [AIRP.v, AIRP.to, w, h].join(), mine, col, K, R, ports };
  }
  function paint(g, w, h, dpr, now) {
    const { T, mine, col, K, R, ports } = scene(w, h);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(ground(T, w, h, dpr, K, col), 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const at = c => [w / 2 + wrapDx(MAP.cx[c] - K.cx) * K.s, h / 2 + (MAP.cy[c] - K.cy) * K.s];
    /* how far each Airport of the nation reaches */
    for (const A of mine) { if (A.range === Infinity) continue; const [x, y] = at(A.c), r = A.range * HEX_W * K.s; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = col.accent; g.globalAlpha = 0.07; g.fill(); g.globalAlpha = 0.8; g.setLineDash([6, 5]); g.lineWidth = 1.4; g.strokeStyle = col.accent; g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
    /* the routes: an arc each, and a plane that flies there and back */
    for (const r of R) {
      const [x0, y0] = at(r.a), x1 = x0 + wrapDx(MAP.cx[r.b] - MAP.cx[r.a]) * K.s, y1 = y0 + (MAP.cy[r.b] - MAP.cy[r.a]) * K.s, len = Math.hypot(x1 - x0, y1 - y0) || 1, up = Math.min(70, len * 0.22), mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - up;
      for (const dx of [0, -MAP_PW * K.s, MAP_PW * K.s]) {
        if (Math.max(x0, x1) + dx < 0 || Math.min(x0, x1) + dx > w) continue;
        g.beginPath(); g.moveTo(x0 + dx, y0); g.quadraticCurveTo(mx + dx, my, x1 + dx, y1); g.lineWidth = r.thin ? 1.2 : 2; g.strokeStyle = r.c; g.globalAlpha = r.fly ? 0.95 : 0.55; if (!r.fly) g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        if (!r.fly) continue;
        const T2 = 5000 + r.d * 90, f = ((now + hash(String(r.id)) % 20000) % (T2 * 2)) / T2, back = f > 1, u = back ? 2 - f : f, v = 1 - u, px = v * v * x0 + 2 * v * u * mx + u * u * x1 + dx, py = v * v * y0 + 2 * v * u * my + u * u * y1;
        const tx = 2 * v * (mx - x0) + 2 * u * (x1 - mx), ty = 2 * v * (my - y0) + 2 * u * (y1 - my);
        g.save(); g.translate(px, py); g.rotate(Math.atan2(ty, tx) + (back ? Math.PI : 0)); plane(g, r.c, col.sheet); g.restore();
      }
    }
    /* the Airports: the nation's own, those it could fly to (lit), and the rest */
    spots = []; const named = [];
    for (const { c, own, on, t } of ports) {
      const [x, y] = at(c); if (x < -20 || x > w + 20 || y < -20 || y > h + 20) continue; const sel = AIRP.to === c; spots.push({ c, x, y, on });
      g.beginPath(); g.arc(x, y, own ? 6 : on ? 5 : 3, 0, Math.PI * 2); g.fillStyle = own ? col.accent : on ? col.sheet : col.rule; g.fill(); g.lineWidth = on ? 2 : 1; g.strokeStyle = own ? col.sheet : on ? col.accent : col.coast; g.stroke();
      if (sel) { g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.lineWidth = 2; g.strokeStyle = col.stamp; g.stroke(); }
      named.push({ x, y, t, w: sel ? 3 : own ? 2 : on ? 1 : 0 });
    }
    /* names where there is room, the chosen one and the nation's own first; those out of reach go without */
    g.font = '600 12px "Public Sans",system-ui,sans-serif'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const box = [];
    for (const q of named.filter(q => q.w).sort((a, b) => b.w - a.w)) { const tw = g.measureText(q.t).width, x = q.x + 10 + tw > w ? q.x - 10 - tw : q.x + 10, b = [x - 2, q.y - 8, x + tw + 2, q.y + 8]; if (box.some(o => o[0] < b[2] && o[2] > b[0] && o[1] < b[3] && o[3] > b[1])) continue; box.push(b); g.lineWidth = 3.5; g.strokeStyle = col.sheet; g.strokeText(q.t, x, q.y); g.fillStyle = col.ink; g.fillText(q.t, x, q.y); }
    cam = { moving: R.some(r => r.fly) };
  }
  function plane(g, c, rim) { g.beginPath(); g.moveTo(9, 0); g.lineTo(3, 1.8); g.lineTo(-2, 8); g.lineTo(-4, 8); g.lineTo(-1.5, 1.8); g.lineTo(-6, 1.4); g.lineTo(-8, 3.8); g.lineTo(-9, 3.8); g.lineTo(-8, 0); g.lineTo(-9, -3.8); g.lineTo(-8, -3.8); g.lineTo(-6, -1.4); g.lineTo(-1.5, -1.8); g.lineTo(-4, -8); g.lineTo(-2, -8); g.lineTo(3, -1.8); g.closePath(); g.lineWidth = 2.4; g.lineJoin = 'round'; g.strokeStyle = rim; g.stroke(); g.fillStyle = c; g.fill(); }

  /* ── opening and closing ── */
  function open(k, dealId) {
    const now = Date.now(), T = territory(), B = airPorts(T, now).at.get(AIRP.to); if (!B) return;
    const W = from(T, B), D = k === 'deal' ? airDeals(airPorts(T, now)).get(dealId) : null, why = whyNot(T, k, W, B, D, now); if (why) { AIRP.m = why; render(); return; }
    const n = clone(S.nation), st = stockNow(n, now), x = T.list[B.hi], fee = AIR_RULES.fee;
    for (const r of RES) st[r] -= fee[r] || 0; n.stock = roundStock(st); n.stockAt = now; n._stockSet = true;
    n.air = (n.air || []).concat({ id: 'air-' + now.toString(36) + Math.random().toString(36).slice(2, 6), k, a: W.A.c, b: B.c, t: now, reg: REG.id, ...(k === 'own' ? {} : { to: x.id }), ...(k === 'deal' ? { d: D.id } : {}) });
    if (k === 'pax') n.gw = { ...(n.gw || {}), [x.id]: clamp(num0((n.gw || {})[x.id]) + AIR_RULES.gw, -GW_MAX, GW_MAX) };
    AIRP.m = ''; AIRP.d = ''; commit(n); saveSoon(); render();
    toast(k === 'own' ? `Flights between ${W.A.nm} and ${B.nm} have begun.` : k === 'pax' ? `The first passengers have left ${W.A.nm} for ${B.nm}, ${x.n.name}.` : `Your deal with ${x.n.name} flies from ${W.A.nm} now.`);
  }
  function close(id) {
    const r = (S.nation.air || []).find(r => r.id === id); AIRP.end = ''; if (!r || G.OPP()) { render(); return; }
    const n = clone(S.nation); n.air = n.air.filter(q => q.id !== id); if (!n.air.length) delete n.air;
    if (r.k === 'pax') n.gw = { ...(n.gw || {}), [r.to]: clamp(num0((n.gw || {})[r.to]) - AIR_RULES.gw, -GW_MAX, GW_MAX) };
    commit(n); saveSoon(); render(); toast(r.k === 'deal' ? 'The deal travels by land and sea again.' : 'The route is closed, and its gate is free.');
  }
  function choose(c) { AIRP.to = AIRP.to === c ? null : c; AIRP.m = ''; JV.msg = ''; render(); }
  function on(e, el) {
    const a = el.dataset.air;
    if (a === 'see') { AIRP.v = el.dataset.v === 'all' ? 'all' : 'reach'; render(); return; }
    if (a === 'pick') { const c = Number(el.dataset.c); if (Number.isInteger(c)) choose(c); return; }
    if (a === 'map') { const b = el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let hit = null, bd = 18; for (const s of spots) { const d = Math.hypot(s.x - x, s.y - y) + (s.on ? 0 : 4); if (d < bd) { bd = d; hit = s; } } if (hit) choose(hit.c); return; }
    if (a === 'open') { open(el.dataset.k, el.dataset.id || ''); return; }
    if (a === 'joint') { const T = territory(), B = airPorts(T).at.get(AIRP.to); if (!B || JV.busy) return; const W = from(T, B); if (!W) return; JV.k = 'air'; JV.to = T.list[B.hi].id; JV.air = { a: W.A.c, b: B.c }; JV.call = false; jvPropose(); return; }
    if (a === 'ask') { AIRP.end = el.dataset.id; render(); return; }
    if (a === 'keep') { AIRP.end = ''; render(); return; }
    if (a === 'close') { close(el.dataset.id); return; }
    if (a === 'ventures') airVentures();
  }
  if (typeof window !== 'undefined' && window.addEventListener) { window.addEventListener('resize', draw); document.addEventListener('visibilitychange', draw); }
  return { view, on, rows, others, from, whyNot, open, close, flightNo, spots: () => spots };
};
