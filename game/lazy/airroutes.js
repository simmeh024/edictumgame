/* ───────── the Air routes page (28 December 2026; docs/air-routes.md; a lazy page) ─────────
   The page the owner asked for beside the Airport's tiers: every air route of the nation in one place.
     - the board: the departures (the nation's own routes, its joint air routes) and the arrivals (passenger routes others
       fly to it), each with its partner, distance, what it earns, the oil it burns and whether it flies;
     - the air map: the nation's Airports with a ring as far as each reaches, the routes as arcs with a plane on each, and
       every other Airport of the region: lit while one could be flown to, faint while it is out of reach. A tap on one,
       or on its name in the list beside the map, chooses it, and what can be flown there is offered under it;
     - the nation's Airports, with their gates and what the next upgrade brings within reach, and since 30 December 2026
       the two orders for it: the next upgrade, or all that are left at once (portUps).
   Since 29 December 2026 (part 3) also: a shared airline put together from the Airports chosen, long-haul flights to
   other regions, the nation's own airline (designed in the Airline Studio, airstudio.js), and the storms that delay a flight.
   Which routes fly and what they give is the game's (2026-12-28-air-routes.js); this file draws it, opens and closes
   routes, and proposes joint air routes and shared airlines through the Ventures code. The planes stand still for a player who prefers less
   motion, and while the page is hidden.
   G is what the game lends this file (LZ_API.airroutes, 2026-12-28-air-words.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).airroutes = function (G) {
  'use strict';
  const { S, AIRP, AIR_RULES, economy, airCargo, airTourOf, airTick, stockLimit, BTIER, CX_UG, CX_UG_MAX, TIER_ROMAN, MAP, REG, HEX_W, HEX_R, MAP_PW, RES, GW_MAX, JV, JV_RULES, OBS,
    airPorts, airList, airJoint, airIncoming, airPax, airOil, airRange, airDeals, airByDeal, airReach, airNewIn, airSay, airIs, airVentures, airToMap, wrapDx, hexPath, hexDist, clamp, hash, num0,
    esc, list, cap1, fmtAmt, fmt0, fmtDur, fmtPopShort, render, clone, commit, saveSoon, toast, myId, territory, findNation, nameOf, nationLink, flagSVG, resName, stockNow, roundStock,
    lacking, costText, atWar, sxEmb, cxBldExtras, cityList, cityLabel, popNow, bldUnlockAt, jvList, jvLive, jvWaiting, jvState, jvName, jvGives, jvGivesV,
    jvStatusLine, jvOther, jvSite, jvWhyNot, jvPropose, jvCostHTML, jvHeld, obsWord,
    REGIONS, REG_BY_ID, scrPlate, airStorm, airLate, airFar, airFarD, airFarOpen, airLineSite, airlineOf, airLogo, airNameOk, flightNo, airPlaneAt, regnOf, wxAbout, airClears, wxPhrase, jvLineWhyNot, jvIsLine, jvNowLine, jvcOpen,
    TY_RULES, airPrice, airSkies, airShutTo, airShutPair, airRound, airDest, airWeekNo, airWeekAt, airToDest, airToll, airCrowd, airPaxOf, airCityMakes, airShare, airOilDays, airLowSay, airRank, cityState, tyList, tyLive, tyA,
    cxHeld, bqUpPlan, bqUpQueue, bqWaiting, elBusy, BUILDINGS, cxUgBar, cxCostIco, xu3GoldTag, c3When } = G;
  const pct = v => Math.round(v * 100), hexes = d => `${fmt0(d)} ${d === 1 ? 'hex' : 'hexes'}`;
  const NAMES = { own: 'Your own route', pax: 'Passengers', deal: 'Trade by air', air: 'Joint air route', far: 'Long haul', fleet: 'Shared airline' };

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
.arp-seg{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.arp-seg .linkish{margin-left:8px}.arp-seg .btn{background:var(--sheet);color:var(--ink);border-color:var(--rule-2)}.arp-seg .btn[aria-pressed="true"]{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.arp-two .lbl{margin:0 0 8px}
.arp-half{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px}
.arp-key{display:flex;flex-wrap:wrap;gap:4px 16px;margin:9px 0 0;padding:0;list-style:none;color:var(--ink-2);font-size:12.5px}.arp-key li{display:flex;align-items:center;gap:7px}.arp-key i{flex:none;width:20px;border-top:2.5px solid}.arp-key i.d{border-top-style:dashed}
.arp-lh{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;justify-content:space-between;min-height:32px;margin:0 0 8px}.arp-two .arp-lh .lbl{margin:0}.arp-lh .input{width:auto;min-height:0;padding:4px 8px;font-size:13px}
.arp-list{margin:0;padding:0;list-style:none;max-height:396px;overflow:auto;border:1px solid var(--rule);border-radius:6px;background:var(--sheet)}
.arp-list li+li{border-top:1px solid var(--rule)}.arp-list span{flex:1;min-width:0}.arp-list b,.arp-list small{display:block}.arp-list em{flex:none;padding:2px 7px;border-radius:3px;background:var(--accent-soft);color:var(--ink);font:500 11.5px/1.3 var(--f-body,inherit)}.arp-list button[aria-pressed="true"] em{background:var(--sheet)}
.arp-list button{display:flex;gap:10px;align-items:center;width:100%;padding:9px 12px;border:0;background:none;color:var(--ink);font:inherit;font-size:14px;text-align:left;cursor:pointer}
.arp-list button[aria-pressed="true"]{background:var(--accent-soft)}.arp-list button:hover{background:var(--sheet-2)}
.arp-list .mflag{flex:none;width:26px}.arp-list b{font-weight:600}.arp-list small{color:var(--ink-2);font-size:12px;white-space:nowrap}
.arp-pick{margin-top:18px;scroll-margin:16px 0 84px;padding:16px 18px;border:1px solid var(--accent);border-radius:6px;background:var(--sheet)}
.arp-pick h3{margin:0 0 4px}.arp-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:12px;margin:14px 0 0;padding:0;list-style:none}
.arp-opts li{display:flex;flex-direction:column;gap:8px;padding:13px 14px;border:1px solid var(--rule);border-radius:4px}
.arp-opts p{margin:0;font-size:14px}.arp-opts .btn{align-self:flex-start;margin-top:auto}.arp-opts .hint{font-size:12.5px}
.arp-ports{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px;margin:0;padding:0;list-style:none}
.arp-ports li{padding:14px 16px;border:1px solid var(--rule);border-radius:4px;background:var(--sheet)}.arp-ports h3{margin:0 0 6px;font-size:17px}.arp-ports p{margin:0 0 6px;font-size:14px}
.arp-ports li{display:flex;flex-direction:column;align-items:flex-start}.arp-ports li>.btn{margin-top:auto}.arp-ports .ugb{margin:0 0 8px}
.arp-up{align-self:stretch;margin:4px 0 12px}.arp-up>div{display:flex;flex-wrap:wrap;gap:5px 10px;align-items:center;margin:0 0 11px}.arp-up .cx-cost{flex:1 0 100%}.arp-up small{font-size:12.5px;color:var(--ink-2)}.arp-up .ugb-dot{margin:0;box-shadow:0 0 0 1.5px var(--sheet)}.arp-up p{margin:0}
.arp-form{display:flex;flex-wrap:wrap;gap:12px 16px;align-items:flex-end;margin:12px 0}.arp-form label{display:block;font-size:13px;color:var(--ink-2)}.arp-form .input{display:block;box-sizing:border-box;height:44px;margin-top:4px;min-width:200px;max-width:100%}
.arp-st{margin:12px 0;padding:0;list-style:none;border-top:1px solid var(--rule)}.arp-st li{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--rule);font-size:14px}.arp-st b{flex:1;min-width:140px}.arp-st .mflag{flex:none;width:26px}
.arp-go{margin-top:14px}#arp-fleet-why{margin:14px 0 0}
.arp-more{padding:10px 12px 12px;border-top:1px solid #223032}.arp-board table+h2,.arp-more+h2{border-top:1px solid #2a3638}.arp-board th:first-child{width:86px}
.arp-brand{display:flex;flex-wrap:wrap;gap:16px 24px;align-items:center;padding:18px;border:1px solid var(--rule);border-radius:6px;background:var(--sheet)}.arp-brand>svg{flex:none}
.arp-brand h3{margin:0 0 6px;font-size:24px;line-height:1.2;overflow-wrap:anywhere}.arp-brand .hint{margin:0 0 12px}.arp-brand>div:nth-child(2){flex:1 1 260px;min-width:0}
.arp-sky{flex:1 1 320px;max-width:480px;border-radius:6px;overflow:hidden;line-height:0}.arp-sky svg{width:100%;height:auto}
.arp-board h2 .alg,.arp-board h2 .air-craft{vertical-align:-9px;margin-right:10px}.arp-board .arp-by{display:flex;align-items:center;gap:6px;margin-top:3px}.arp-board .arp-by svg{flex:none}.arp-wait{color:#f5c451}
.arp-gates{display:inline-flex;gap:4px;margin-left:6px;vertical-align:-1px}.arp-gates i{width:14px;height:9px;border:1px solid var(--accent);border-radius:2px}.arp-gates i.on{background:var(--accent)}
.arp-best{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr));gap:12px;margin:12px 0 0;padding:0;list-style:none}
.arp-best li,.arp-first,.arp-wk,.arp-fee{border:1px solid var(--rule);border-radius:6px;background:var(--sheet)}
.arp-best li{display:flex;flex-direction:column;gap:8px;padding:14px 16px}.arp-best .arp-kind,.arp-wk .lbl{margin:0;color:var(--ink-2);font:600 11.5px/1.3 var(--f-mono);letter-spacing:.08em;text-transform:uppercase}
.arp-dest{display:flex;gap:10px;align-items:flex-start}.arp-dest .mflag{flex:none;width:34px;margin-top:2px}.arp-dest b{display:block;font-size:17px;line-height:1.25;overflow-wrap:anywhere}.arp-dest small{color:var(--ink-2);font-size:12.5px}
.arp-nums{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;margin:0;font-size:14px}.arp-nums dt{color:var(--ink-2)}.arp-nums dd{margin:0;text-align:right;font-variant-numeric:tabular-nums}
.arp-best .btn{align-self:flex-start;margin-top:auto}.arp-note{margin:0;font-size:12.5px;color:var(--ink-2)}
.arp-first{position:relative;margin:0 0 22px;padding:18px 20px;border-color:var(--accent)}.arp-first h2{margin:0 0 4px;padding-right:70px;font-size:20px}.arp-first p{margin:0 0 12px}.arp-first ol{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px;margin:0;padding:0;list-style:none;counter-reset:s}
.arp-first li{counter-increment:s;display:grid;grid-template-columns:28px 1fr;gap:4px 10px;align-content:start;font-size:14px}.arp-first li::before{content:counter(s);grid-row:span 3;display:grid;place-items:center;width:26px;height:26px;border:1.5px solid var(--accent);border-radius:50%;font:600 13px/1 var(--f-mono)}.arp-first li.done::before{content:'✓';background:var(--accent);color:var(--sheet)}.arp-first li b{align-self:center}.arp-first li .btn{justify-self:start;margin-top:4px}.arp-first .arp-x{position:absolute;top:16px;right:18px}
.arp-wk{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));margin:14px 0 0;overflow:hidden}.arp-wk>div{display:flex;flex-direction:column;gap:8px;padding:14px 16px}.arp-wk>div+div{border-left:1px solid var(--rule);background:var(--sheet-2)}.arp-wk .btn{align-self:flex-start}.arp-wk p{margin:0;font-size:14px}
.arp-sky2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:14px}.arp-fee{padding:16px 18px}.arp-fee h3{margin:0 0 4px;font-size:17px}.arp-fee p{margin:0 0 12px;font-size:14px}.arp-fee .hint:last-child,.arp-fee .arp-form:last-child{margin-bottom:0}#arp-toll{grid-column:1/-1}#arp-toll h3+p{max-width:68ch}
.arp-tolls{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin:0 0 12px}.arp-tolls button{display:flex;flex-direction:column;gap:2px;align-items:center;min-height:52px;padding:8px 4px;border:1px solid var(--rule-2);border-radius:4px;background:var(--sheet);color:var(--ink);font:600 15px/1.2 var(--f-mono);cursor:pointer}.arp-tolls button[aria-pressed="true"]{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent);background:var(--accent-soft)}.arp-tolls button:disabled{cursor:default}.arp-tolls button:disabled:not([aria-pressed="true"]){opacity:.55}.arp-tolls small{color:var(--ink-2);font:500 11.5px/1.2 var(--f-body,inherit)}
.arp-fee .arp-form{margin:0 0 10px}.arp-fee .arp-st{margin:0 0 12px}
.arp-ranks{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:14px}.arp-ranks section{border:1px solid var(--rule);border-radius:6px;background:var(--sheet);overflow:hidden}.arp-ranks h3{margin:0;padding:12px 14px 10px;font-size:15px;border-bottom:1px solid var(--rule)}.arp-ranks h3 small{display:block;color:var(--ink-2);font-weight:400;font-size:12.5px}.arp-ranks ol{margin:0;padding:0;list-style:none}
.arp-ranks li{display:grid;grid-template-columns:24px 34px minmax(0,1fr) auto;gap:8px;align-items:center;padding:8px 14px;font-size:14px}.arp-ranks li+li{border-top:1px solid var(--rule)}.arp-ranks li.me{background:var(--accent-soft)}.arp-ranks li i{font:600 13px/1 var(--f-mono);color:var(--ink-2)}.arp-ranks li b,.arp-ranks li small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.arp-ranks li small{color:var(--ink-2);font-size:12px}.arp-ranks li strong{font:600 14px/1 var(--f-mono)}.arp-ranks .arp-none{color:var(--ink-2)}
.arp-list em+em{margin-left:4px}.arp-list em.no{background:none;border:1px solid var(--rule-2);color:var(--ink-2)}
@media(max-width:900px){.arp-two{grid-template-columns:minmax(0,1fr)}.arp-list{max-height:260px}}
@media(max-width:640px){.arp-map canvas{height:330px}.arp-wk>div+div{border-left:0;border-top:1px solid var(--rule)}.arp-board thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.arp-board table,.arp-board tbody,.arp-board tr,.arp-board td{display:block}
.arp-board tbody tr{display:flex;flex-wrap:wrap;gap:3px 12px;padding:12px 16px;border-top:1px solid #223032}.arp-board td{padding:0;border:0}
/* a flight in four lines: number and status, where to, what it earns, and the rest */
.arp-board td:nth-child(1){flex:1}.arp-board td:nth-child(2){order:2;flex:1 0 100%}.arp-out td:nth-child(5){order:3;flex:1 0 100%}.arp-out td:is(:nth-child(3),:nth-child(4),:nth-child(6)){order:4;font-size:12px;color:#9fb1ad}.arp-out td:nth-child(8){order:5;margin-left:auto}.arp-in td:nth-child(3){order:1}.arp-in td:nth-child(4){order:3;flex:1 0 100%}.arp-out td:nth-child(6)::before{content:attr(data-l) ' '}}
</style>`);

  /* ── what there is to show ── */
  const flag = x => x && x.n && x.n.flag ? `<span class="mflag">${flagSVG(x.n.flag, '')}</span>` : '';
  const mineAt = T => T.byId[myId()];
  const WHY = {
    port: () => 'Grounded: your Airport there is gone.', gone: () => 'Grounded: that nation has left the region.', other: q => `Grounded: ${q.r.k === 'own' ? 'your city there has no working Airport' : nameOf(q.r.to) + ' has no Airport there any more'}.`,
    gate: () => 'Grounded: the Airport it starts from has no gate for it.', far: q => `Grounded: ${hexes(q.d - airReach(q.A, q.B))} out of reach.`, war: () => 'Grounded: you are at war.', emb: () => 'Grounded by an embargo.', sky: q => airShutTo(q.r.to, myId()) ? `Grounded: ${nameOf(q.r.to)} has closed its airspace to you.` : `Grounded: your airspace is closed to ${nameOf(q.r.to)}.`,
    wait: () => 'Waits for their answer to your offer', deal: () => 'Grounded: the trade deal has ended.', stop: () => 'Grounded: the trade deal is stopped.',
    low: () => 'Grounded: long-haul flights need an Airport of tier III.', shut: () => 'Grounded: that region is closed for now.', lane: () => 'Grounded: the Council of Regions has closed the lane to that region for now.' };
  /* the storm that delays a route now, in words, or '' */
  function delay(r, now) {
    const o = airStorm(r, now); if (!o) return ''; const ms = airClears(o.c, now);
    return `Delayed by ${wxPhrase(o.s)}${isFinite(ms) ? ', clears' : ''} ${wxAbout(ms)}`;
  }
  /* what the weather of the past day took from a passenger route's goods, or '' */
  const lost = (r, now) => { const v = pct(airLate(r, now)); return v ? `, ${v}% less for the day’s weather` : ''; };
  /* a computer nation of another region, in brief ({n} as others have it), or null while the list is on its way */
  const farNation = (rg, id) => { const L = REG_BY_ID[rg] ? regnOf(REG_BY_ID[rg]) : null, x = L && L.find(x => x.id === id); return x ? { id, n: x } : null; };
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
    if (!own) { if (atWar(me, x.id)) return `You are at war with ${x.n.name}.`; if (sxEmb(me, x.id) || sxEmb(x.id, me)) return 'An embargo stands between you.'; if (airShutTo(x.id, me)) return `${x.n.name} has closed its airspace to you.`; if (airShutTo(me, x.id)) return `Your airspace is closed to ${x.n.name}. Open it under Airspace and landing fees.`; }
    if (L.length >= AIR_RULES.max) return `You keep ${AIR_RULES.max} routes, the most a nation may. Close one first.`;
    if (W.free <= 0) return `Every gate of the Airport in ${W.A.nm} is taken. Close a route, or ${W.A.t < 4 ? 'retool the Airport for another gate' : 'build another Airport'}.`;
    const miss = lacking(airPrice(own ? '' : x.id), stockNow(n, now)); if (miss.length) return `You need ${list(miss)} more.`;
    return '';
  }

  /* a deal still on offer, as the board words it, and the oil a flying deal's cargo burns a day */
  const offered = id => { const x = (S.nation.deals || []).find(x => x.id === id); return x ? { a: myId(), b: x.w, ag: x.g, bg: x.r } : null; };
  const cargo = id => { const D = economy().active.find(d => d.id === id); return D && D.air ? D.air.cargo : 0; };
  /* what passengers bring besides goods, from Airport A; own: from this nation's side alone (long haul) */
  const tourWords = (A, own) => { const R = AIR_RULES.tour; return `Tourism +${airIs(A, 'passenger') ? R.top : R.out}${own ? '' : ` for you and +${R.in} for them`} while it flies`; };

  /* ── the board ── */
  function rows(T, now) {
    const hi = mineAt(T), me = myId(), out = [];
    if (hi === undefined) return out;
    for (const q of airList(T, hi, now)) {
      const wait = q.st ? '' : delay(q.r, now);
      if (q.r.k === 'far') {
        const y = farNation(q.r.rg, q.r.to), rg = (REG_BY_ID[q.r.rg] || { name: 'another region' }).name;
        out.push({ id: q.r.id, no: flightNo(S.nation, q.r.id), k: 'far', x: null, y, fr: q.A ? q.A.nm : placeOf(q.r.a), to: y ? `${y.n.name}, ${rg}` : cap1(rg), d: q.d, earn: q.st ? 'Goods a day' : `+${fmtAmt(airFar(T, q, hi, now))} goods a day${lost(q.r, now)}`, oil: q.st ? 0 : q.oil, st: q.st ? WHY[q.st](q) : wait || 'On time', off: !!q.st, wait: !!wait, own: 1 });
        continue;
      }
      const k = q.r.k, x = k === 'own' ? null : findNation(q.r.to), D = k === 'deal' ? airDeals(airPorts(T, now)).get(q.r.d) || offered(q.r.d) : null, load = k === 'deal' && !q.st ? cargo(q.r.d) : 0, held = q.st === 'wait', by = !q.st && q.rd ? `Goes ${hexes(q.rd.n)} out of its way round the closed airspace of ${list(q.rd.by.map(i => T.list[i].n.name))}` : '';
      const earn = k === 'own' ? `+${pct(AIR_RULES.own)}% output in both cities` : k === 'pax' ? (q.st ? 'Goods a day' : `+${fmtAmt(airPax(T, q, hi, true, now))} goods a day${airToDest(T, q, now) ? ', destination of the week' : ''}${lost(q.r, now)}`) : D ? `${dealWords(D, me)} a day` : 'The deal';
      out.push({ id: q.r.id, no: flightNo(S.nation, q.r.id), k, x, fr: q.A ? q.A.nm : placeOf(q.r.a), to: q.B ? q.B.nm : placeOf(q.r.b), d: q.d, earn, oil: q.st ? 0 : q.oil + load, st: q.st ? WHY[q.st](q) : wait || 'On time', off: !!q.st && !held, wait: !!wait || held, held, own: 1, by });
    }
    const P = airPorts(T, now).at;
    for (const V of jvList(me)) {
      if (V.k !== 'air' || !(jvLive(V, now) || jvWaiting(V, now))) continue;
      if (jvIsLine(V)) {
        const L = jvNowLine(V, now), H = P.get(L.c[0]), st = jvState(V, T, now), far = L.c.slice(1).map(c => hexDist(L.c[0], c)), hub = findNation(L.m[0]), w = st === 'open' ? L.c.slice(1).map(c => delay({ a: L.c[0], b: c }, now)).find(Boolean) || '' : '';
        out.push({ id: V.id, no: flightNo(hub && hub.n, V.id), k: 'fleet', x: null, y: hub, fr: H ? H.nm : placeOf(L.c[0]), to: jvName(V, now), more: `, with ${list(L.m.filter(x => x !== me).map(nameOf))}`, d: Math.max(...far), earn: jvGivesV(V, now), oil: st === 'open' && H ? far.reduce((a, d) => a + airOil(d, H), 0) / L.m.length : 0,
          st: st === 'open' ? (V.st === 'ending' ? 'Closing' : w || 'On time') : st === 'offered' ? (V.a === me ? 'Waiting for their answers' : (V.ok || []).includes(me) ? 'Waiting for the others' : 'Proposed to you') : jvStatusLine(V, T, now) || 'Closed', off: st !== 'open', wait: !!w });
        continue;
      }
      const mine = V.a === me, a = mine ? V.ca : V.cb, b = mine ? V.cb : V.ca, A = P.get(a), B = P.get(b), st = jvState(V, T, now), d = hexDist(a, b), wait = st === 'open' ? delay({ a, b }, now) : '';
      out.push({ id: V.id, no: flightNo(findNation(V.a) && findNation(V.a).n, V.id), k: 'air', x: findNation(jvOther(V, me)), fr: A ? A.nm : placeOf(a), to: B ? B.nm : placeOf(b), d, earn: jvGivesV(V, now), oil: st === 'open' && A ? airOil(d, A) / 2 : 0,
        st: st === 'open' ? (V.st === 'ending' ? 'Closing' : wait || 'On time') : st === 'offered' ? (mine ? 'Waiting for their answer' : 'Proposed to you') : jvStatusLine(V, T, now) || 'Closed', off: st !== 'open', wait: !!wait });
    }
    return out;
  }
  /* the flights the board shows of each kind until it is asked for all (one more is shown rather than left out alone) */
  const SHOWN = 6;
  const placeOf = c => { const T = territory(), o = T.owner[c]; return o >= 0 ? T.list[o].n.name : 'a lost city'; };
  function boardHTML(T, now) {
    /* those that stand still first, so that none is among the ones left out */
    const all = rows(T, now).map((r, i) => ({ r, i, w: r.off ? 0 : r.wait ? 1 : 2 })).sort((p, q) => p.w - q.w || p.i - q.i).map(o => o.r), hi = mineAt(T), inAll = hi === undefined ? [] : airIncoming(T, hi, now);
    const cut = L => AIRP.full || L.length <= SHOWN + 1 ? L : L.slice(0, SHOWN), L = cut(all), inn = cut(inAll), left = all.length - L.length + inAll.length - inn.length;
    const row = r => `<tr class="${r.off ? 'off' : ''}"><td class="arp-no">${esc(r.no)}</td><td><span class="arp-to">${flag(r.x || r.y || { n: S.nation })}<span>${esc(r.to)}<small>${r.x ? `${nationLink(r.x.id, r.x.n.name, false)}, ` : ''}${r.k === 'fleet' ? 'hub in' : 'from'} ${esc(r.fr)}${r.x ? '' : esc(r.more || '')}</small>${r.by ? `<small>${esc(r.by)}</small>` : ''}</span></span></td><td>${esc(NAMES[r.k])}</td><td data-l="Distance">${r.k === 'fleet' ? 'up to ' : ''}${esc(hexes(r.d))}</td><td>${esc(cap1(r.earn))}</td><td data-l="Oil a day">${r.oil ? esc(fmtAmt(r.oil)) : '0'}</td><td><span class="${r.off ? 'arp-bad' : r.wait ? 'arp-wait' : 'arp-ok'}">${esc(r.st)}</span></td><td>${acts(r)}</td></tr>`;
    const me = airlineOf(S.nation), acts = r => G.OPP() ? '' : r.k === 'air' || r.k === 'fleet' ? '<button type="button" class="linkish small" data-air="ventures">Ventures</button>'
      : AIRP.end === r.id ? `<button type="button" class="linkish small" data-air="close" data-id="${esc(r.id)}">Close it${r.k === 'pax' ? ` (−${AIR_RULES.gw} goodwill)` : ''}</button> <button type="button" class="linkish small" data-air="keep">Keep it</button>` : `<button type="button" class="linkish small" data-air="ask" data-id="${esc(r.id)}" aria-label="Close flight ${esc(r.no)}">Close…</button>`;
    const head = '<thead><tr><th scope="col">Flight</th><th scope="col">To</th><th scope="col">Route</th><th scope="col">Distance</th><th scope="col">Earns</th><th scope="col">Oil a day</th><th scope="col">Status</th><th scope="col"><span class="sr">Change</span></th></tr></thead>';
    const arr = inn.length ? `<h2>Arrivals</h2><table class="arp-in"><thead><tr><th scope="col">Flight</th><th scope="col">From</th><th scope="col">Distance</th><th scope="col">Earns you</th></tr></thead><tbody>${inn.map(o => { const x = T.list[o.i]; return `<tr><td class="arp-no">${esc(flightNo(x.n, o.q.r.id))}</td><td><span class="arp-to">${flag(x)}<span>${esc(o.q.A.nm)}<small>${nationLink(x.id, x.n.name, false)}, to ${esc(o.q.B.nm)}</small><small class="arp-by">${airLogo(x.n, 18, 'in' + o.i)}${esc(airlineOf(x.n).n)}</small></span></span></td><td data-l="Distance">${esc(hexes(o.q.d))}</td><td>${(w => w ? `<span class="arp-wait">${esc(w)}</span><br>` : '')(delay(o.q.r, now))}<span class="arp-ok">+${esc(fmtAmt(o.g))} goods a day</span>${(t => t > 0.05 ? `<small class="arp-by">${esc(fmtAmt(t))} of it your landing fee</small>` : '')(airPaxOf(T, o.q, o.i, now).toll)}</td></tr>`; }).join('')}</tbody></table>` : '';
    return `<section class="arp-board" aria-label="Departures and arrivals"><h2>${airLogo(S.nation, 30, 'bd')}Departures · ${esc(me.n)}</h2>${L.length ? `<table class="arp-out">${head}<tbody>${L.map(row).join('')}</tbody></table>` : '<p class="arp-none">No flights yet. Choose an Airport on the map below to open your first route.</p>'}${arr}${left || AIRP.full && all.length + inAll.length > SHOWN + 1 ? `<div class="arp-more"><button type="button" class="linkish" data-air="full" aria-expanded="${!!AIRP.full}">${left ? `Show ${left} more ${left === 1 ? 'flight' : 'flights'}` : 'Show fewer'}</button></div>` : ''}</section>`;
  }

  /* ── the chosen Airport: what can be flown there ── */
  function pickHTML(T, now) {
    const P = airPorts(T, now), B = AIRP.to == null ? null : P.at.get(AIRP.to), hi = mineAt(T); if (!B) return '';
    const own = B.hi === hi, x = T.list[B.hi], W = from(T, B), n = S.nation, fee = costText(airPrice(own ? '' : x.id)), rd = W && !own ? airRound(T, hi, W.A.c, B.c) : { n: 0, by: [] }, oilD = W ? airOil(W.d + rd.n, W.A) : 0, toll = own || hi === undefined ? 0 : airToll(T, hi, B.hi);
    const opt = (t, d, k, why, btn, extra) => `<li><b>${esc(t)}</b><p>${d}</p>${why ? `<p class="hint">${esc(why)}</p>` : ''}<button type="button" class="btn small-btn" data-air="${k === 'air' ? 'joint' : 'open'}" data-k="${k}"${extra || ''}${why || JV.busy ? ' disabled' : ''}>${esc(btn)}</button></li>`;
    const L = [];
    if (own) L.push(opt('A route of your own', `Both cities make ${pct(AIR_RULES.own)}% more${W ? `, for ${fmtAmt(airOil(W.d, W.A))} oil a day` : ''}. Linked by air to the capital, a city is happier.`, 'own', whyNot(T, 'own', W, B, null, now), `Open for ${fee}`));
    else {
      const q = W && { A: W.A, B, j: B.hi, r: { k: 'pax' } };
      L.push(opt('Passenger route', `${q ? `You earn ${esc(fmtAmt(airPax(T, q, hi, true)))} goods a day by their Tourism and they earn ${esc(fmtAmt(airPax(T, q, hi, false)))} ${toll ? `by yours and by their landing fee of ${pct(toll)}%, already off your part` : 'by yours'}, for ${esc(fmtAmt(oilD))} oil a day. ${tourWords(W.A)}.${airToDest(T, q, now) ? ` ${B.nm} is the destination of the week: twice the visitors until Monday, already counted.` : ''}` : 'Both of you earn goods and Tourism from the visitors.'} +${AIR_RULES.gw} goodwill with them.`, 'pax', whyNot(T, 'pax', W, B, null, now), `Open for ${fee}`));
      const deals = [...airDeals(P).values()].filter(D => D.a === myId() && D.b === x.id || D.b === myId() && D.a === x.id).sort((p, q) => (q.id === AIRP.d) - (p.id === AIRP.d));
      for (const D of deals) L.push(opt('Trade by air', `Your deal, ${esc(dealWords(D, myId()))} a day, flies past any blockade${W && airIs(W.A, 'freight') ? ` and delivers ${pct(W.A.ln === 'hub' ? AIR_RULES.hub : AIR_RULES.cargo)}% more` : ''}${W ? `, for ${esc(fmtAmt(oilD + airCargo(D.ag[1] + D.bg[1], W.A)))} oil a day: ${esc(fmtAmt(oilD))} for the distance and ${esc(fmtAmt(airCargo(D.ag[1] + D.bg[1], W.A)))} for the cargo` : ''}.`, 'deal', whyNot(T, 'deal', W, B, D, now), `Open for ${fee}`, ` data-id="${esc(D.id)}"`));
      const no = atWar(myId(), x.id) || sxEmb(myId(), x.id) || sxEmb(x.id, myId()) || airShutPair(myId(), x.id) || G.OPP();
      L.push(`<li><b>${deals.length ? 'Another order' : 'An order'} by air</b><p>Up to ${fmt0(AIR_RULES.order)} a day of each side, where land and sea carry ${AIR_RULES.land}. You pay 1 oil a day for every ${W ? fmt0(1 / airCargo(1, W.A)) : AIR_RULES.unit} units on board. The flight opens with your offer.</p><button type="button" class="btn ghost small-btn" data-air="order" data-id="${esc(x.id)}"${no || !W || !W.in ? ' disabled' : ''}>Write the order</button></li>`);
      JV.air = W ? { a: W.A.c, b: B.c } : null; const site = W ? jvSite(T, 'air', hi, B.hi) : { why: 'You need a finished Airport first.' };
      L.push(opt('Joint air route', `A joint venture: ${esc(jvGives('air'))}. It takes no gate, and you share its oil. You have ${jvHeld(myId(), now, 'air')} of ${JV_RULES.airMax}.</p><p class="arp-half">Each side pays <span class="jv-cost">${jvCostHTML('air')}</span>`, 'air', jvWhyNot(x.id, 'air', T, now, site), JV.busy ? 'On its way…' : 'Propose and pay my half'));
      const al = AIRP.al, on = al.st.includes(B.c), full = al.st.length >= JV_RULES.line.max - 1, why = !W ? 'You need a finished Airport first.' : B.fi !== B.hi ? 'Its Airport stands in a city it took: it cannot be a station.' : !on && full ? `An airline has at most ${JV_RULES.line.max} members.` : '';
      L.push(`<li><b>Shared airline</b><p>${JV_RULES.line.min} to ${JV_RULES.line.max} nations, one name and one hub at an Airport of yours: ${esc(jvGives('air', 1, 4))} (with four members).</p>${why ? `<p class="hint">${esc(why)}</p>` : ''}<button type="button" class="btn small-btn${on ? ' ghost' : ''}" data-air="${on ? 'st-del' : 'st-add'}" data-c="${B.c}"${why || G.OPP() ? ' disabled' : ''}>${on ? 'Take it off the airline' : 'Add as a station'}</button></li>`);
    }
    return `<section class="arp-pick" id="arp-pick" aria-live="polite"><h3>${esc(own ? B.nm : `${B.nm}, ${x.n.name}`)}</h3><p class="hint">${W ? `${esc(hexes(W.d))} from your Airport in ${esc(W.A.nm)}${W.in ? '' : `, which is ${esc(hexes(W.d - airReach(W.A, B)))} short`}.${rd.n ? ` The flight goes round the closed airspace of ${esc(list(rd.by.map(i => T.list[i].n.name)))} and burns oil for ${esc(hexes(rd.n))} more.` : ''}${!own && airSkies(myId(), x.id) ? ' Your open skies treaty halves the price of a route.' : ''}` : 'You have no other finished Airport.'}</p><ul class="arp-opts">${L.join('')}</ul></section>`;
  }

  /* ── a shared airline being put together: its name, its hub and its stations ── */
  function fleetHTML(T, now) {
    const al = AIRP.al, mine = (airPorts(T, now).of.get(mineAt(T)) || []).filter(A => A.fi === A.hi), P = airPorts(T, now).at; if (!al.st.length || !mine.length) return '';
    if (!mine.some(A => A.c === al.hub)) al.hub = mine.slice().sort((p, q) => q.range - p.range || p.c - q.c)[0].c;
    JV.al = al; const site = airLineSite(T, al.hub, al.st), why = jvLineWhyNot(site.m || [myId(), ...al.st.map(String)], 'air', T, now, site), n = al.st.length + 1, H = P.get(al.hub);
    const li = c => { const B = P.get(c), x = B && T.list[B.hi], d = B ? hexDist(al.hub, c) : 0, out = B ? d - airReach(H, B) : 0; return `<li>${x ? flag(x) : ''}<b>${esc(B ? `${B.nm}, ${x.n.name}` : 'An Airport that is gone')}</b><small class="hint">${B ? esc(out > 0 ? `${hexes(out)} out of reach of the hub` : hexes(d)) : ''}</small><button type="button" class="linkish small" data-air="st-del" data-c="${c}" aria-label="Take ${esc(B ? x.n.name : 'it')} off the airline">Remove</button></li>`; };
    const no = al.why && al.why.n === al.nm.trim() ? al.why.t : '';
    return `<section class="arp-pick" id="arp-fleet"><h3>A shared airline</h3><p class="hint">Choose more Airports on the map or in the list, up to ${JV_RULES.line.max} nations with yours.</p>
      <div class="arp-form"><label>Its name<input class="input" id="arp-fleet-nm" data-airf="fleet" maxlength="${JV_RULES.line.nm[1]}" autocomplete="off" value="${esc(al.nm)}" placeholder="Three Seas Airways"${no ? ' aria-invalid="true" aria-describedby="arp-fleet-no"' : ''}></label><label>Its hub, your Airport in<select class="input" id="arp-fleet-hub" data-airf="hub">${mine.map(A => `<option value="${A.c}"${A.c === al.hub ? ' selected' : ''}>${esc(A.nm)}</option>`).join('')}</select></label></div>
      ${no ? `<p class="err" id="arp-fleet-no" role="alert">${esc(no)}</p>` : ''}<ul class="arp-st"><li>${flag({ n: S.nation })}<b>${esc(H.nm)}, ${esc(S.nation.name)}</b><small class="hint">The hub</small></li>${al.st.map(li).join('')}</ul>
      <p>${n >= JV_RULES.line.min ? `Gives every member: ${esc(jvGives('air', 1, n))}.${site.oil ? ` Every member burns ${esc(fmtAmt(site.oil))} oil a day.` : ''} ` : ''}Every member has ${JV_RULES.answerWide / 864e5} days to accept; your part comes back if one declines.</p><p class="arp-half">Every member pays <span class="jv-cost">${jvCostHTML('air')}</span></p>
      ${why ? `<p class="hint" id="arp-fleet-why">${esc(why)}</p>` : ''}<div class="row arp-go"><button type="button" class="btn" data-air="fleet-go"${why && !/a name of/.test(why) || JV.busy || AIRP.busy ? ' disabled' : ''}>${JV.busy || AIRP.busy ? 'On its way…' : 'Propose and pay my part'}</button><button type="button" class="btn ghost" data-air="fleet-no">Clear</button></div></section>`;
  }

  /* ── long-haul flights, to a computer nation of another region ── */
  const farFrom = T => { const L = (airPorts(T).of.get(mineAt(T)) || []).filter(A => A.t >= 3).map(A => ({ A, free: A.gates - gatesUsed(A.c) })); return L.sort((p, q) => (q.free > 0) - (p.free > 0) || (q.A.ln === 'grand') - (p.A.ln === 'grand') || p.A.c - q.A.c)[0] || null; };
  const farRegions = () => REGIONS.filter(R => R.id !== REG.id && airFarOpen(R.id));
  function farWhyNot(T, now) {
    const L = S.nation.air || [], F = AIR_RULES.far, W = farFrom(T), { rg, to } = AIRP.far;
    if (OBS) return obsWord() + ': nothing can be changed.';
    if (G.OPP()) return 'Nothing can be opened from this tab.';
    if (!W) return 'Long-haul flights start at an Airport of tier III or IV.';
    if (L.filter(r => r.k === 'far').length >= F.max) return `You keep ${F.max} long-haul routes, the most a nation may. Close one first.`;
    if (!rg || !airFarOpen(rg)) return 'Choose a region.';
    if (L.some(r => r.k === 'far' && r.rg === rg)) return `You already fly to ${REG_BY_ID[rg].name}.`;
    if (!to) return 'Choose a nation to fly to.';
    if (L.length >= AIR_RULES.max) return `You keep ${AIR_RULES.max} routes, the most a nation may. Close one first.`;
    if (W.free <= 0) return 'Every gate of your Airports of tier III and IV is taken. Close a route first.';
    const miss = lacking(F.fee, stockNow(S.nation, now)); if (miss.length) return `You need ${list(miss)} more.`;
    return '';
  }
  function farHTML(T, now) {
    const W = farFrom(T), F = AIR_RULES.far, fee = costText(F.fee), Q = AIRP.far, RL = farRegions(); if (!(airPorts(T, now).of.get(mineAt(T)) || []).length || !RL.length) return '';
    const head = `<section class="section" id="arp-far"><h2 class="h2">Flights to other regions</h2><p>From an Intercontinental Airport you can fly to a nation of another region. Its visitors come for your own Tourism, so a long-haul route earns ${F.x === 2 ? 'twice' : F.x + ' times'} what a passenger route does. You may keep ${F.max}, each to another region. Trade and joint ventures stay within your region.</p>`;
    if (!W) return `${head}<p class="hint">You have no Airport of tier III yet. An International Airport at gold II can be retooled to one on the Cities page.</p></section>`;
    if (Q.rg && !RL.some(R => R.id === Q.rg)) Q.rg = Q.to = '';
    const R = Q.rg && REG_BY_ID[Q.rg], N = R ? regnOf(R) : null; if (N && Q.to && !N.some(x => x.id === Q.to)) Q.to = '';
    const why = farWhyNot(T, now), q = R ? { A: W.A, r: { a: W.A.c } } : null, d = R ? airFarD(R.id) : 0;
    return `${head}<div class="arp-form"><label>Region<select class="input" id="arp-far-rg" data-airf="rg"><option value="">Choose a region…</option>${RL.map(R => `<option value="${esc(R.id)}"${R.id === Q.rg ? ' selected' : ''}>${esc(cap1(R.name))}</option>`).join('')}</select></label>
      <label>Nation<select class="input" id="arp-far-to" data-airf="to"${N ? '' : ' disabled'}><option value="">${R && !N ? 'The list is on its way…' : 'Choose a nation…'}</option>${(N || []).slice().sort((a, b) => a.name.localeCompare(b.name)).map(x => `<option value="${esc(x.id)}"${x.id === Q.to ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
      <button type="button" class="btn" data-air="far-go"${why ? ' disabled' : ''}>Open for ${esc(fee)}</button></div>
      ${q ? `<p>${esc(cap1(R.name))} is ${esc(hexes(d))} from ${esc(W.A.nm)}. The route would earn ${esc(fmtAmt(airFar(T, q, mineAt(T), now)))} goods a day by your Tourism, for ${esc(fmtAmt(airOil(d, W.A)))} oil a day. ${tourWords(W.A, 1)}.</p>` : ''}${why ? `<p class="hint">${esc(why)}</p>` : ''}</section>`;
  }

  /* ── the nation's airline: its logo and an aircraft, and the way to the Studio where they are designed ── */
  function brandHTML(T, now) {
    if (!(airPorts(T, now).of.get(mineAt(T)) || []).length && !(S.nation.air || []).length) return '';
    const n = S.nation, L = airlineOf(n), A = G.art(), F = G.field();
    return `<section class="section" id="arp-brand"><h2 class="h2">Your airline</h2><div class="arp-brand">${airLogo(n, 116, 'ab', A ? A.say(L, n) : `An aircraft of ${L.n}`)}<div><h3>${A ? A.word(L, n, 27) : esc(L.n)}</h3>${scrPlate(n, L.n, 'air')}<p class="hint">${n.aln ? 'Its logo and aircraft are' : 'It flies in the colours of your flag. Its logo and aircraft are'} on your board, on the boards of the nations you fly to, on your nation page and on the World map’s Air routes layer.</p>${G.OPP() ? '' : `<button type="button" class="btn small-btn" data-als="open">${n.aln ? 'Open the Airline Studio' : 'Design it in the Airline Studio'}</button>`}</div>${F ? `<div class="arp-sky">${F.scene(L, n, 480, 'as', `An aircraft of ${L.n} at its gate`)}</div>` : ''}</div></section>`;
  }

  /* ── the list beside the map ── */
  function others(T, now) {
    const P = airPorts(T, now), hi = mineAt(T), out = [];
    for (const B of P.at.values()) { const W = from(T, B); if (B.hi === hi && !W) continue; out.push({ B, W, own: B.hi === hi, x: T.list[B.hi], in: !!(W && W.in), gap: W ? W.d - airReach(W.A, B) : 1e9 }); }
    return out.sort((p, q) => (q.in - p.in) || (p.in ? p.W.d - q.W.d : p.gap - q.gap));
  }
  function listHTML(L, T, now) {
    const hi = mineAt(T), fly = new Set(), dest = (airDest(T, undefined, now) || {}).c; if (hi !== undefined) { for (const q of airList(T, hi, now)) { fly.add(q.r.b); if (q.r.k === 'own') fly.add(q.r.a); } for (const o of airJoint(T, myId(), now)) fly.add(o.A.hi === hi ? o.B.c : o.A.c); }
    const pays = o => o.own || !o.W ? 0 : airPax(T, { A: o.W.A, B: o.B, j: o.B.hi, r: { k: 'pax' } }, hi, true);
    const li = o => `<li><button type="button" data-air="pick" data-c="${o.B.c}" aria-pressed="${AIRP.to === o.B.c}">${flag(o.x)}<span><b>${esc(o.own ? o.B.nm : o.x.n.name)}</b><small>${o.in ? `${esc(hexes(o.W.d))}${o.own ? ', your own city' : `, ${esc(fmtAmt(o.g))} goods a day`}` : o.W ? `${esc(hexes(o.gap))} too far` : 'You have no Airport'}</small></span>${fly.has(o.B.c) ? '<em>You fly here</em>' : ''}${dest === o.B.c ? '<em>This week</em>' : ''}${!o.own && airShutPair(myId(), o.x.id) ? '<em class="no">Closed</em>' : ''}</button></li>`;
    const near = L.filter(o => o.in).map(o => ({ ...o, g: pays(o) })), far = L.filter(o => !o.in).slice(0, 8); if (AIRP.sort === 'pays') near.sort((p, q) => q.g - p.g || p.W.d - q.W.d);
    const ord = near.length > 5 ? `<label><span class="sr">Order of the list</span><select class="input" data-airf="sort"><option value="near">Nearest first</option><option value="pays"${AIRP.sort === 'pays' ? ' selected' : ''}>Most goods first</option></select></label>` : '';
    return `<div><div class="arp-lh"><p class="lbl">${near.length} ${near.length === 1 ? 'Airport' : 'Airports'} within reach</p>${ord}</div><ul class="arp-list" aria-label="Airports you can fly to">${near.map(li).join('')}${far.map(li).join('') || (near.length ? '' : '<li><p class="hint" style="padding:12px">No other Airport in the region yet.</p></li>')}</ul></div>`;
  }

  /* what the map's lines and rings are: only those drawn on it now */
  function keyHTML(T, now) {
    const hi = mineAt(T); if (hi === undefined) return ''; const L = airList(T, hi, now), inn = airIncoming(T, hi, now), J = airJoint(T, myId(), now), has = k => L.some(q => q.r.k === k), out = [];
    if (has('pax') || inn.length || has('far')) out.push(['stamp', has('far') ? 'Passengers and long haul' : 'Passengers']); if (has('deal')) out.push(['ink', 'Trade by air']); if (has('own')) out.push(['accent', 'Your own route']); if (J.length) out.push(['down', 'Joint routes and shared airlines']);
    if (L.some(q => q.st || airStorm(q.r, now)) || J.some(o => airStorm({ a: o.A.c, b: o.B.c }, now))) out.push(['ink-2', 'Delayed or grounded', 1]);
    if ((airPorts(T, now).of.get(hi) || []).some(A => A.range !== Infinity)) out.push(['accent', 'How far your Airports reach', 1]);
    return out.length ? `<ul class="arp-key" aria-label="What the map shows">${out.map(([c, t, d]) => `<li><i style="border-color:var(--${c})"${d ? ' class="d"' : ''}></i>${esc(t)}</li>`).join('')}</ul>` : '';
  }

  /* ── the nation's Airports ── */
  /* what an Airport's crew can be given from its card, by the rules of the construction queue (0720): one, the next upgrade;
     all, every one left up to gold; and max, as many of those as the materials and the queue's room allow (two or more). An
     upgrade that takes gold bars (tier III) never waits, so it is ordered alone. held: the stockpile and the works waiting,
     worked out once for all the cards. Null when there is nothing to order: a retool under way, or all five ordered. */
  function portUps(rec, now, held) {
    const n = S.nation, ct = rec && !G.OPP() ? cxHeld(rec.id) : null, plan = k => bqUpPlan(n, ct, ct.rec, 'airport', now, k, held), one = ct && ct.rec ? plan(1) : null; if (!one || !one.blocks.length) return null;
    const left = CX_UG_MAX - one.top, raise = one.blocks[0].s <= now ? elBusy(ct.rec, now) : null; if (raise) one.why = `The builders are raising the ${BUILDINGS[raise.k].n} first.`;
    const all = left > 1 && !(one.gold > 0) ? plan(left) : null; let max = null; if (all && !one.why) for (let k = left; k > 1 && !max; k--) { const P = k === left ? all : plan(k); if (!P.why) max = P; }
    return { id: rec.id, one, left, all, max };
  }
  const heldNow = now => ({ st: stockNow(S.nation, now), w: bqWaiting(S.nation, now).length });
  function upsHTML(U, c, held) {
    const dot = u => `<i class="ugb-dot ugb-${CX_UG[u - 1].c}" aria-hidden="true"></i>`, price = P => `<small>${fmtDur(P.blocks.reduce((a, x) => a + x.d - x.s, 0))}</small>${P.gold > 0 ? xu3GoldTag(P.gold) : ''}${cxCostIco(P.cost, held.st)}`;
    const x = U.one.blocks[0], M = U.max || U.all, part = U.max && U.max.blocks.length < U.left, rest = U.one.why ? '' : part || U.all && !U.max ? U.all.why : '', why = (U.one.why || rest).split('. ')[0].replace(/\.$/, '');
    const btn = (k, P, off, t) => `<div><button type="button" class="btn small-btn${k === 'up' ? '' : ' ghost'}" id="arp-${k}-${c}" data-air="${k}" data-id="${esc(U.id)}" data-n="${P.blocks.length}"${off ? ' disabled' : ''}>${t}</button>${price(P)}</div>`;
    return `<div class="arp-up">${btn('up', U.one, U.one.why, `${dot(x.u)}${U.one.wait ? 'Queue' : 'Upgrade to'} ${CX_UG[x.u - 1].c}`)}${M ? btn('max', M, !U.max, part ? `Upgrade ${U.max.blocks.length} of ${U.left}` : `Upgrade to max (${U.left})`) : ''}${why ? `<p class="hint">${esc(`${rest ? 'Not all the way to max yet: ' + why.charAt(0).toLowerCase() + why.slice(1) : why}.`)}</p>` : ''}</div>`;
  }
  /* the order itself is the construction queue's own (bqUpQueue): it pays, plans and tells. What can no longer be done is
     said in a word here, as the page's message stands far above the cards */
  function upgrade(id, max, count) {
    const now = Date.now(), rec = cityList(S.nation).find(c => c.id === id), U = portUps(rec, now, heldNow(now)), P = U && (max ? U.max : U.one);
    if (!P || P.why) { render(); toast(U ? (U.one.why || U.all && U.all.why || 'Nothing could be ordered.') : 'There is no upgrade to order here now.'); return; }
    /* never more than the button said: the stockpile grows while the page stands open */
    bqUpQueue(id, 'airport', Math.min(P.blocks.length, count || 1));
  }
  function portsHTML(T, now) {
    const n = S.nation, hi = mineAt(T), mine = airPorts(T, now).of.get(hi) || [], held = heldNow(now), names = L => list(L.length > 4 ? L.slice(0, 4).concat(`${L.length - 4} more`) : L);
    const cards = mine.map(A => {
      const rec = cityList(n).find(c => c.c === A.c), b = rec && (rec.b || []).find(b => b.k === 'airport'), e = b ? cxBldExtras(b) : {}, used = gatesUsed(A.c), line = A.t >= 2 ? BTIER.airport[Math.min(4, A.t)].lines[A.ln].n : 'Airport';
      let next = '';
      if (e.tu && e.tu.d > now) next = `It is being retooled, ready in ${fmtDur(e.tu.d - now)}: ${airSay(e.tu.l, e.tu.ln, 0)}.`;
      const wip = !next && e.uu && e.uu.d > now ? e.uu : null, uq = next ? [] : (e.uq || []).filter(q => q.s > now), more = uq.length;
      if (wip) next = `Its ${CX_UG[wip.u - 1].c} upgrade is ready in ${fmtDur(wip.d - now)}${more ? `, and ${more} more ${more === 1 ? 'waits' : 'wait'} in the construction queue` : ''}.`;
      else if (more) next = `Its ${CX_UG[uq[0].u - 1].c} upgrade ${more > 1 ? `and ${more - 1} more wait` : 'waits'} in the construction queue: work starts ${c3When(uq[0].s)}.`;
      if (!(e.tu && e.tu.d > now) && A.t < 3) {
        const up = A.u < CX_UG_MAX, r1 = up ? airRange(A.t, A.ln, A.u + 1) : airRange(A.t + 1, '', 0), L = airNewIn(T, hi, A.c, A.range, r1), what = up ? wip ? more ? `The ${CX_UG[wip.u - 1].c} one` : 'It' : 'The next upgrade' : `A retool to tier ${TIER_ROMAN[A.t + 1]}`;
        next += `${next ? ' ' : ''}${what} brings ${r1 === Infinity ? 'every nation of the region' : `${hexes(r1 - A.range)} more`}${L.length ? `: ${names(L)} ${L.length === 1 ? 'comes' : 'come'} within reach` : r1 === Infinity ? ' within reach' : ', but no new nation within reach yet'}.`;
      }
      const wait = delay({ a: A.c }, now); if (wait) next = `${wait.replace('Delayed by', 'Nothing can fly here now:')}.${next ? ' ' + next : ''}`;
      const own = rec && !G.OPP() && A.fi === A.hi, U = own ? portUps(rec, now, held) : null;
      return `<li><h3>${esc(A.nm)}</h3><p><b>${esc(line)}</b>, tier ${TIER_ROMAN[A.t]}${A.u ? `, ${A.u} of ${CX_UG_MAX} upgrades` : ''}</p>${cxUgBar(A.u, wip ? wip.u : 0)}<p>Reaches ${A.range === Infinity ? 'the whole region' : esc(hexes(A.range))}. ${used} of ${A.gates} ${A.gates === 1 ? 'gate' : 'gates'} taken <span class="arp-gates" aria-hidden="true">${Array.from({ length: A.gates }, (_, i) => `<i${i < used ? ' class="on"' : ''}></i>`).join('')}</span></p>${next ? `<p class="hint">${esc(next)}</p>` : ''}${U ? upsHTML(U, A.c, held) : ''}${own ? `<button type="button" class="btn ghost small-btn" data-act="tier-city" data-id="${esc(rec.id)}" data-k="airport">Open in Cities</button>` : ''}</li>`;
    });
    for (const c of cityList(n)) for (const b of c.b || []) if (b && b.k === 'airport' && b.d > now) cards.push(`<li><h3>${esc(cityLabel(n, c))}</h3><p>An Airport is being built here, ready in ${esc(fmtDur(b.d - now))}. It will reach ${esc(hexes(AIR_RULES.range[1]))}.</p></li>`);
    return cards.length ? `<section class="section"><h2 class="h2">Your Airports</h2><ul class="arp-ports">${cards.join('')}</ul></section>` : '';
  }

  function view(now) {
    const n = S.nation, T = territory(), hi = mineAt(T), mine = hi === undefined ? [] : airPorts(T, now).of.get(hi) || [], L = others(T, now), R = rows(T, now);
    const fly = R.filter(r => !r.off), oil = fly.reduce((a, r) => a + r.oil, 0), goods = hi === undefined ? 0 : airList(T, hi, now).filter(q => !q.st).reduce((a, q) => a + (q.r.k === 'pax' ? airPax(T, q, hi, true, now) : q.r.k === 'far' ? airFar(T, q, hi, now) : 0), 0);
    const got = goods + (hi === undefined ? 0 : airIncoming(T, hi, now).reduce((a, o) => a + o.g, 0)), at = bldUnlockAt('airport'), tour = hi === undefined ? 0 : airTourOf(T, hi, now);
    if (AIRP.to != null && !airPorts(T, now).at.has(AIRP.to)) AIRP.to = null;
    const head = `<header class="vh"><p class="eyebrow">Abroad</p><h1>Air routes</h1><p>${mine.length ? 'Every flight of your nation, and everywhere your Airports could fly next.' : `You have no Airport yet. ${popNow(n) >= at ? 'Build one on the Cities page: it needs a Railway Station and a Highways Office.' : `Airports open at ${fmtPopShort(at)} people.`} Its flights reach ${AIR_RULES.range[1]} hexes, further with every upgrade.`}</p></header>`;
    const figs = mine.length ? `<ul class="arp-figs"><li><b>${fly.length}</b><span>${fly.length === 1 ? 'route' : 'routes'} flying</span></li><li><b>${mine.reduce((a, A) => a + Math.min(A.gates, gatesUsed(A.c)), 0)} / ${mine.reduce((a, A) => a + A.gates, 0)}</b><span>gates taken</span></li><li><b>${got ? '+' : ''}${fmtAmt(got)}</b><span>goods a day from passengers</span></li><li><b>${tour ? '+' : ''}${fmtAmt(tour)}</b><span>Tourism from passengers${tour >= AIR_RULES.tour.max ? ', the most' : ''}</span></li><li><b>${fmtAmt(oil)}</b><span>oil a day</span></li></ul>` : '';
    const ask = jvList(myId()).filter(V => V.k === 'air' && jvWaiting(V, now) && V.a !== myId());
    const msg = `${AIRP.m ? `<p class="war-msg" role="status">${esc(AIRP.m)}</p>` : ''}${JV.msg && JV.k !== 'road' ? `<p class="war-msg" role="status">${esc(JV.msg)}</p>` : ''}${ask.map(V => `<p class="war-msg">${esc(`${nameOf(V.a)} proposes ${jvName(V, now)}.`)} <button type="button" class="linkish" data-air="ventures">Answer on the Ventures tab</button></p>`).join('')}`;
    const seg = `<div class="arp-seg" role="group" aria-label="What the map shows">${[['reach', 'My range'], ['all', 'Whole region']].map(([k, t]) => `<button type="button" class="btn small-btn" data-air="see" data-v="${k}" aria-pressed="${AIRP.v === k}">${t}</button>`).join('')}<button type="button" class="linkish small" data-air="world">All flights on the World map</button></div>`;
    const map = `<section class="section"><div class="arp-top"><h2 class="h2">Where you can fly</h2>${seg}</div><div class="arp-two"><div><div class="arp-map"><canvas id="arp-cv" data-air="map" role="img" aria-label="Air map of ${esc(REG.name)}: your Airports, their range and your routes. The list beside it names every Airport."></canvas></div>${keyHTML(T, now)}</div>${listHTML(L, T, now)}</div>${pickHTML(T, now)}${fleetHTML(T, now)}</section>`;
    const low = n.airlo ? airOilDays(n, now) : null, warn = low ? `<p class="war-msg" role="status" id="arp-low">${esc(airLowSay(low))} <button type="button" class="linkish" data-air="trade">Buy oil on the Trade page</button></p>` : '';
    draw();
    const first = firstHTML(T, now, mine);
    return `<div class="arp">${head}${msg}${warn}${first}${figs}${mine.length || R.length ? boardHTML(T, now) : ''}${mine.length ? bestHTML(T, now, !!first) : ''}${map}${portsHTML(T, now)}${farHTML(T, now)}${skyHTML(T, now)}${rankHTML(T, now)}${brandHTML(T, now)}</div>`;
  }

  /* ── the best routes, the first flight and the destination of the week (part 4, 30 December 2026) ── */
  /* the routes not flown yet that would pay the most, best first: {k, id (a deal's), B, W, x, get (words), oil, tour, net what
     a day brings above its oil, now that the week's visitors are left out of it}. One of a kind for every destination, the
     best of them */
  function best(T, now) {
    const hi = mineAt(T), me = myId(), P = airPorts(T, now), out = []; if (hi === undefined || !(P.of.get(hi) || []).length) return out;
    const L = S.nation.air || [], own = new Set(L.filter(r => r.k === 'own').map(r => [r.a, r.b].sort((p, q) => p - q).join())), pax = new Set(L.filter(r => r.k === 'pax').map(r => r.to)), sent = airByDeal(T, now), C = cityState(T), deals = new Map();
    for (const D of economy().active) { if (D.a !== me && D.b !== me || sent.has(D.id)) continue; const o = D.a === me ? D.b : D.a; if (!deals.has(o)) deals.set(o, []); deals.get(o).push(D); }
    for (const B of P.at.values()) {
      const W = from(T, B), x = T.list[B.hi]; if (!W || !W.in) continue;
      if (B.hi === hi) {
        if (B.c < W.A.c && (P.of.get(hi) || []).length > 1 && from(T, W.A) && from(T, W.A).A.c === B.c) continue; // the same pair, the other way round
        if (own.has([W.A.c, B.c].sort((p, q) => p - q).join())) continue; const add = {};
        for (const c of [W.A.c, B.c]) { const ct = C.byCell.get(c); if (!ct || ct.airK) continue; const v = airCityMakes(T.list[hi], ct); for (const r in v) add[r] = (add[r] || 0) + v[r] * AIR_RULES.own; }
        const sum = Object.values(add).reduce((a, v) => a + v, 0), oil = airOil(W.d, W.A), top = Object.entries(add).filter(([, v]) => v >= 0.05).sort((p, q) => q[1] - p[1]);
        if (sum > oil) out.push({ k: 'own', id: '', B, W, x: null, get: top.length ? list(top.slice(0, 2).map(([r, v]) => `+${fmtAmt(v)} ${resName(r)}`)) + (top.length > 2 ? ' and more' : '') : '', oil, tour: 0, net: sum - oil });
        continue;
      }
      if (atWar(me, x.id) || sxEmb(me, x.id) || sxEmb(x.id, me) || airShutPair(me, x.id)) continue;
      const d = W.d + airRound(T, hi, W.A.c, B.c).n, oil = airOil(d, W.A), opt = [];
      if (!pax.has(x.id)) { const q = { A: W.A, B, j: B.hi, r: { k: 'pax', a: W.A.c, b: B.c } }, g = airPaxOf(T, q, hi, now), wk = airToDest(T, q, now), R = AIR_RULES.tour; opt.push({ k: 'pax', id: '', get: `+${fmtAmt(g.fly)} goods`, oil, tour: (airIs(W.A, 'passenger') ? R.top : R.out) + (wk ? AIR_RULES.week.tour : 0), wk, net: g.fly / (wk ? AIR_RULES.week.x : 1) - oil }); }
      for (const D of deals.get(x.id) || []) { const r = D.a === me ? D.bg : D.ag, sh = airShare(D, T) * (D.blk && D.bk < 1 ? D.bk : 1), k = airIs(W.A, 'freight') ? (W.A.ln === 'hub' ? AIR_RULES.hub : AIR_RULES.cargo) : 0, more = r[1] * (1 + k - sh), burn = oil + airCargo(D.ag[1] + D.bg[1], W.A); if (more > burn) opt.push({ k: 'deal', id: D.id, get: `+${fmtAmt(more)} ${resName(r[0])}`, oil: burn, tour: 0, net: more - burn }); }
      const o = opt.sort((p, q) => q.net - p.net)[0]; if (o) out.push({ ...o, B, W, x });
    }
    return out.sort((p, q) => q.net - p.net || p.W.d - q.W.d || p.B.c - q.B.c);
  }
  /* one destination for a nation: ten of its Airports would fill the list */
  const three = L => { const seen = new Set(), out = []; for (const o of L) { const key = o.x ? o.x.id : 'c' + o.B.c; if (seen.has(key)) continue; seen.add(key); out.push(o); if (out.length === 3) break; } return out; };
  const flagOf = o => flag(o || { n: S.nation }), KINDS = { own: 'Between your cities', pax: 'Passenger route', deal: 'Your deal, by air' };
  /* first: the card of a first flight stands above, which names the best route itself */
  function bestHTML(T, now, first) {
    const L = three(best(T, now)), W = weekHTML(T, now), fly = (S.nation.air || []).length; if (!L.length && !W) return '';
    if (first && !fly && L.length < 2) return W ? `<section class="section" id="arp-best"><h2 class="h2">Where to fly next</h2>${W}</section>` : '';
    const whyOf = o => whyNot(T, o.k, o.W, o.B, o.k === 'deal' ? airDeals(airPorts(T, now)).get(o.id) : null, now), why = L.map(whyOf), same = why.length && why[0] && why.every(w => w === why[0]) ? why[0] : '';
    const li = (o, i) => `<li><p class="arp-kind">${KINDS[o.k]}</p><span class="arp-dest">${flagOf(o.x)}<span><b>${esc(o.B.nm)}</b><small>${esc(o.x ? o.x.n.name : 'Your own city')}, ${esc(hexes(o.W.d))} from ${esc(o.W.A.nm)}</small></span></span><dl class="arp-nums"><dt>Brings a day</dt><dd>${esc(o.get)}</dd>${o.tour ? `<dt>Tourism</dt><dd>+${o.tour}</dd>` : ''}<dt>Burns a day</dt><dd>${esc(fmtAmt(o.oil))} oil</dd></dl>${o.wk ? '<p class="arp-note">Destination of the week: twice the visitors until Monday.</p>' : ''}${why[i] && !same ? `<p class="arp-note">${esc(why[i])}</p>` : ''}<button type="button" class="btn small-btn" data-air="best" data-k="${o.k}" data-c="${o.B.c}" data-id="${esc(o.id)}" aria-label="Open the route to ${esc(o.B.nm)} for ${esc(costText(airPrice(o.x ? o.x.id : '')))}"${why[i] ? ' disabled' : ''}>Open for ${esc(costText(airPrice(o.x ? o.x.id : '')))}</button></li>`;
    return `<section class="section" id="arp-best"><h2 class="h2">${L.length > 1 ? 'The best routes for you' : L.length ? 'The best route for you' : 'Where to fly next'}</h2>${L.length ? `<p>${L.length > 1 ? 'The routes within your reach that bring the most above the oil they burn.' : 'The one route within your reach that brings more than the oil it burns.'}</p>${same ? `<p class="hint">${esc(same)}</p>` : ''}<ul class="arp-best">${L.map(li).join('')}</ul>` : `<p class="hint">${fly ? 'You fly every route within your reach that pays for its oil.' : 'No route within your reach pays for its oil yet.'} A longer range brings new ones.</p>`}${W}</section>`;
  }
  /* a time to come, in days once it is two or more */
  const away = ms => ms >= 2 * 864e5 ? `${Math.floor(ms / 864e5)} days` : fmtDur(ms);
  /* the destination of the week, and the next */
  function weekHTML(T, now) {
    const w = airWeekNo(now), hi = mineAt(T), p = airDest(T, w, now), q = airDest(T, w + 1, now); if (!p) return '';
    const who = B => `<span class="arp-dest">${flag(T.list[B.hi])}<span><b>${esc(B.nm)}</b><small>${B.hi === hi ? 'Your own Airport' : esc(T.list[B.hi].n.name)}</small></span></span>`, W = from(T, p), mine = p.hi === hi, fly = (S.nation.air || []).some(r => r.k === 'pax' && r.b === p.c);
    const say = mine ? 'Passenger routes to you carry twice the visitors.' : fly ? 'You fly there: twice the visitors, and one more point of Tourism.' : W && W.in ? `A passenger route there carries twice the visitors and brings Tourism +${AIR_RULES.week.tour} more.` : W ? `${hexes(W.d - airReach(W.A, p))} out of your reach.` : 'You need a finished Airport to fly there.';
    return `<div class="arp-wk" id="arp-wk"><div><p class="lbl">Destination of the week</p>${who(p)}<p>${esc(say)} It lasts until Monday, ${esc(away(airWeekAt(w + 1) - now))} from now.</p>${!mine && !fly && W && W.in ? `<button type="button" class="btn ghost small-btn" data-air="pick" data-c="${p.c}">See the route</button>` : ''}</div>${q ? `<div><p class="lbl">Next week</p>${who(q)}</div>` : ''}</div>`;
  }
  /* the card of a nation with an Airport that never flew: where to go, the route, the airline. It stays through the first
     flight until the airline has its own look, or until it is hidden */
  function firstHTML(T, now, mine) {
    const n = S.nation, L = n.air || []; if (!mine.length || G.OPP() || AIRP.firstOff || (L.length ? !AIRP.first || n.aln : num0((n.tly || {})['air:open']))) return '';
    const o = L.length ? null : three(best(T, now))[0], done = L.length > 0, fee = o ? costText(airPrice(o.x ? o.x.id : '')) : '', why = o ? whyNot(T, o.k, o.W, o.B, o.k === 'deal' ? airDeals(airPorts(T, now)).get(o.id) : null, now) : '';
    return `<section class="arp-first" id="arp-first" aria-label="Your first flight"><h2>${done ? 'Your first flight is in the air' : `${esc(mine[0].nm)} is ready for its first flight`}</h2><p>${done ? 'One thing is left: how your aircraft look.' : 'A route brings goods, visitors or output every day, for a little oil.'}</p><button type="button" class="linkish small arp-x" data-air="first-no">Hide</button><ol>
      <li${done ? ' class="done"' : ''}><b>Choose where to fly</b><span>${done ? 'Done.' : o ? `${esc(o.B.nm)}${o.x ? `, ${esc(o.x.n.name)},` : ''} would bring you the most: ${esc(o.get)} a day.` : 'Choose an Airport on the map below.'}</span></li>
      <li${done ? ' class="done"' : ''}><b>Open the route</b><span>${done ? 'Done.' : `It costs ${esc(fee || costText(AIR_RULES.fee))} once and takes one gate.`}${why ? ` ${esc(why)}` : ''}</span>${o ? `<button type="button" class="btn small-btn" data-air="best" data-k="${o.k}" data-c="${o.B.c}" data-id="${esc(o.id)}"${why ? ' disabled' : ''}>Fly to ${esc(o.B.nm)}</button>` : ''}</li>
      <li><b>Design your airline</b><span>A name, a logo and colours that others see on their boards.</span><button type="button" class="btn ghost small-btn" data-als="open">Open the Airline Studio</button></li></ol></section>`;
  }

  /* ── airspace and landing fees ── */
  const shutList = () => Object.entries(S.nation.airsh || {});
  /* a joint air route or shared airline the two run together */
  const sharedAir = (id, now) => jvList(myId()).some(V => V.k === 'air' && jvLive(V, now) && (jvIsLine(V) ? jvNowLine(V, now).m : [V.a, V.b]).includes(id));
  function shutWhy(id, now) {
    if (OBS) return obsWord() + ': nothing can be changed.'; if (G.OPP()) return 'Nothing can be changed from this tab.';
    if (shutList().length >= AIR_RULES.shut.max) return `Your airspace is closed to ${AIR_RULES.shut.max} nations, the most there may be. Open it to one first.`;
    if (!id) return ''; if (airSkies(myId(), id)) return `Your open skies treaty with ${nameOf(id)} keeps it open. End the treaty first.`;
    if (sharedAir(id, now)) return `You run a joint air route with ${nameOf(id)}. End it first.`; return '';
  }
  const change = f => { const n = clone(S.nation); f(n); AIRP.m = ''; commit(n); saveSoon(); tourMove(); render(); };
  function setShut(id, on) {
    const now = Date.now(), x = findNation(id); if (on && (!x || x.npc) || G.OPP()) return; const e = (S.nation.airsh || {})[id];
    if (on) { const why = e ? 'It is closed already.' : shutWhy(id, now); if (why) { toast(why); return; } change(n => { n.airsh = { ...(n.airsh || {}), [id]: { t: now } }; n.gw = { ...(n.gw || {}), [id]: clamp(num0((n.gw || {})[id]) - AIR_RULES.shut.gw, -GW_MAX, GW_MAX) }; }); AIRP.shut = ''; render(); toast(`Your airspace is closed to ${x.n.name}.`); return; }
    if (!e || now - e.t < AIR_RULES.shut.min) return; change(n => { const o = { ...n.airsh }; delete o[id]; if (Object.keys(o).length) n.airsh = o; else delete n.airsh; }); toast(`Your airspace is open to ${nameOf(id)} again.`);
  }
  const tollWait = now => { const f = S.nation.airtl; return f ? Math.max(0, f.t + AIR_RULES.toll.wait - now) : 0; }, tollNow = () => (S.nation.airtl && S.nation.airtl.p) || 0;
  function setToll(p) {
    const now = Date.now(); if (!AIR_RULES.toll.p.includes(p) || G.OPP() || OBS || p === tollNow() || tollWait(now)) return;
    change(n => { n.airtl = { p, t: now }; }); toast(p ? `Your landing fee is ${p}% now.` : 'You ask no landing fee any more.');
  }
  function skyHTML(T, now) {
    const hi = mineAt(T), mine = hi === undefined ? [] : airPorts(T, now).of.get(hi) || []; if (hi === undefined || !mine.length && !shutList().length) return '';
    const inn = airIncoming(T, hi, now), at = tollNow(), wait = tollWait(now), off = G.OPP();
    /* what every fee would bring, with the airlines that fly here now */
    const bring = p => inn.reduce((a, o) => a + airPaxOf(T, o.q, o.i, now, airSkies(myId(), T.list[o.i].id) ? 0 : p / 100).host, 0);
    const tolls = `<div class="arp-tolls" role="group" aria-label="Landing fee">${AIR_RULES.toll.p.map(p => `<button type="button" data-air="toll" data-p="${p}" aria-pressed="${p === at}"${off || wait && p !== at ? ' disabled' : ''}>${p ? p + '%' : 'None'}<small>${inn.length ? `+${esc(fmtAmt(bring(p)))} goods` : p ? `−${pct(1 - airCrowd(p / 100))}% visitors` : 'all visitors'}</small></button>`).join('')}</div>`;
    const fee = `<div class="arp-fee" id="arp-toll"><h3>Landing fee</h3><p>Part of what others’ passenger routes to you earn, paid to you. A high fee scares visitors away${inn.length ? `: this is what each would bring a day, with the ${inn.length === 1 ? 'route' : `${inn.length} routes`} that ${inn.length === 1 ? 'flies' : 'fly'} here now` : ', and nobody flies here yet'}.</p>${tolls}<p class="hint">${wait ? `You can change it again in ${esc(fmtDur(wait))}. ` : 'It can be changed once a day. '}Nations you have an open skies treaty with pay none.</p></div>`;
    const S0 = shutList(), partners = tyList(myId()).filter(t => t.k === 'skies' && tyLive(t, now)).map(t => t.p.find(p => p !== myId())), shut = new Set(S0.map(([id]) => id));
    const pick = T.list.filter((x, i) => i !== hi && !x.npc && !shut.has(x.id) && !partners.includes(x.id)) /* a computer nation flies nowhere */.sort((a, b) => a.n.name.localeCompare(b.n.name)); if (AIRP.shut && !pick.some(x => x.id === AIRP.shut)) AIRP.shut = '';
    const own = (S.nation.air || []).filter(r => r.k !== 'far' && r.to === AIRP.shut).length, why = shutWhy(AIRP.shut, now), li = ([id, e]) => { const w = e.t + AIR_RULES.shut.min - now, x = findNation(id), live = airShutTo(myId(), id); return `<li>${flag(x)}<b>${esc(nameOf(id))}</b><small class="hint">${live ? `Closed for ${esc(away(Math.max(6e4, now - e.t)))}` : 'Held open by your treaty'}</small>${off ? '' : `<button type="button" class="linkish small" data-air="reopen" data-id="${esc(id)}" aria-label="Open your airspace to ${esc(nameOf(id))}"${w > 0 ? ' disabled' : ''}>${w > 0 ? `Open again in ${esc(fmtDur(w))}` : 'Open again'}</button>`}</li>`; };
    const closed = `<div class="arp-fee" id="arp-shut"><h3>Closed airspace</h3><p>No flight goes between you and a nation you shut out, and its flights to others go round your land and burn more oil. It costs ${AIR_RULES.shut.gw} goodwill and lasts a day at least.</p>${S0.length ? `<ul class="arp-st">${S0.map(li).join('')}</ul>` : ''}${off ? '' : !pick.length ? `<p class="hint">${S0.length || partners.length ? 'There is no other player’s nation to close it to.' : 'No other player’s nation is in the region yet.'}</p>` : `<div class="arp-form"><label>Close it to<select class="input" id="arp-shut-to" data-airf="shut"><option value="">Choose a nation…</option>${pick.map(x => `<option value="${esc(x.id)}"${x.id === AIRP.shut ? ' selected' : ''}>${esc(x.n.name)}</option>`).join('')}</select></label><button type="button" class="btn ghost" data-air="shut"${!AIRP.shut || why ? ' disabled' : ''}>Close${AIRP.shut && !why ? ` (−${AIR_RULES.shut.gw} goodwill)` : ''}</button></div>${why ? `<p class="hint">${esc(why)}</p>` : AIRP.shut && own ? `<p class="hint">Your own ${own === 1 ? 'route' : 'routes'} there ${own === 1 ? 'stands' : 'stand'} still while it is closed.</p>` : ''}`}</div>`;
    const open = `<div class="arp-fee" id="arp-open"><h3>Open skies</h3><p>${cap1(tyA('skies'))} halves the price of every route between two nations. Neither asks a landing fee, and neither can close its airspace to the other.</p>${partners.length ? `<ul class="arp-st">${partners.map(id => `<li>${flag(findNation(id))}<b>${esc(nameOf(id))}</b><small class="hint">In force</small></li>`).join('')}</ul>` : ''}<p class="hint">You have ${partners.length} of ${TY_RULES.max.skies}. ${off ? '' : '<button type="button" class="linkish" data-air="treaty">Offer a treaty on the Diplomacy page</button>'}</p></div>`;
    return `<section class="section" id="arp-sky"><h2 class="h2">Airspace and landing fees</h2><div class="arp-sky2">${mine.length ? fee : ''}${open}${closed}</div></section>`;
  }

  /* ── the airlines of the region, by what they do ── */
  function rankHTML(T, now) {
    const L = airRank(T, now), hi = mineAt(T); if (!L.length) return '';
    const col = (k, t, d, say) => { const A = L.filter(o => o[k] > 0).sort((p, q) => q[k] - p[k] || p.i - q.i), at = A.findIndex(o => o.i === hi), top = A.slice(0, 5); if (at >= 5) top.push(A[at]);
      return `<section aria-label="${t}"><h3>${t}<small>${d}</small></h3>${top.length ? `<ol>${top.map(o => { const x = T.list[o.i], a = airlineOf(x.n); return `<li${o.i === hi ? ' class="me"' : ''}><i>${A.findIndex(p => p[k] === o[k]) + 1}</i>${airLogo(x.n, 32, `rk${k}${o.i}`)}<span><b>${esc(a.n)}</b><small>${o.i === hi ? 'Your airline' : nationLink(x.id, x.n.name, false)}</small></span><strong>${fmt0(o[k])}</strong></li>`; }).join('')}</ol>` : `<p class="arp-none">${say}</p>`}</section>`; };
    return `<section class="section" id="arp-rank"><h2 class="h2">Airlines of ${esc(REG.name)}</h2><div class="arp-ranks">${col('d', 'Destinations', 'Cities and regions an airline flies to', '')}${col('c', 'Cargo', 'Units a day on orders by air', 'No order flies in this region yet.')}${col('p', 'Passengers', 'Visitors a day on its own routes', 'No passenger route flies in this region yet.')}</div></section>`;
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
    for (const q of hi === undefined ? [] : airList(T, hi, now)) if (q.r.b !== undefined) add(q.r.b, 6 * HEX_W); if (AIRP.to != null) add(AIRP.to, 6 * HEX_W);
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
    const T = territory(), clock = Date.now(); if (sc && clock - sc.t < 1000 && sc.T === T && sc.n === S.nation && sc.k === [AIRP.v, AIRP.to, AIRP.al.hub, AIRP.al.st, w, h].join()) return sc;
    const hi = mineAt(T), P = airPorts(T, clock), mine = P.of.get(hi) || [], col = cssCol(), K = camera(T, w, h, clock), R = [];
    const own = airlineOf(S.nation), up = r => !airStorm(r, clock);
    for (const q of hi === undefined ? [] : airList(T, hi, clock)) R.push({ a: q.r.a, b: q.r.b, d: q.d, fly: !q.st && up(q.r), L: own, c: q.r.k === 'own' ? col.accent : q.r.k === 'deal' ? col.ink : col.stamp, id: q.r.id });
    if (hi !== undefined) { for (const o of airIncoming(T, hi, clock)) R.push({ a: o.q.r.a, b: o.q.r.b, d: o.q.d, fly: up(o.q.r), L: airlineOf(T.list[o.i].n), c: col.stamp, id: o.q.r.id, thin: 1 }); for (const o of airJoint(T, myId(), clock)) R.push({ a: o.A.c, b: o.B.c, d: o.d, fly: up({ a: o.A.c, b: o.B.c }), L: airlineOf((findNation(o.V.a) || {}).n), c: col.down, id: o.V.id + o.B.c }); }
    const chosen = AIRP.to != null && P.at.get(AIRP.to), W = chosen && from(T, chosen); if (W) R.push({ a: W.A.c, b: chosen.c, d: W.d, fly: false, c: W.in ? col.accent : col.down, id: '' });
    /* the shared airline being put together, from its hub */
    const HB = P.at.get(AIRP.al.hub); if (HB) for (const c of AIRP.al.st) { const B = P.at.get(c); if (B) R.push({ a: HB.c, b: c, d: hexDist(HB.c, c), fly: false, c: hexDist(HB.c, c) <= airReach(HB, B) ? col.accent : col.down, id: '' }); }
    /* a long-haul flight leaves the map by a short arc of its own */
    for (const r of R) { const s = hash(String(r.id)) & 1 ? 1 : -1; r.dx = r.b === undefined ? s * 26 * HEX_W : wrapDx(MAP.cx[r.b] - MAP.cx[r.a]); r.dy = r.b === undefined ? -13 * HEX_W : MAP.cy[r.b] - MAP.cy[r.a]; if (r.b === undefined) r.d = 40; }
    const ports = [...P.at.values()].map(B => { const own = B.hi === hi, W = own ? null : from(T, B); return { c: B.c, own, on: own || !!(W && W.in), t: own ? B.nm : T.list[B.hi].n.name }; });
    return sc = { t: clock, T, n: S.nation, k: [AIRP.v, AIRP.to, AIRP.al.hub, AIRP.al.st, w, h].join(), mine, col, K, R, ports };
  }
  function paint(g, w, h, dpr, now) {
    const { T, mine, col, K, R, ports } = scene(w, h);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(ground(T, w, h, dpr, K, col), 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const at = c => [w / 2 + wrapDx(MAP.cx[c] - K.cx) * K.s, h / 2 + (MAP.cy[c] - K.cy) * K.s];
    /* how far each Airport of the nation reaches */
    for (const A of mine) { if (A.range === Infinity) continue; const [x, y] = at(A.c), r = A.range * HEX_W * K.s; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = col.accent; g.globalAlpha = 0.07; g.fill(); g.globalAlpha = 0.8; g.setLineDash([6, 5]); g.lineWidth = 1.4; g.strokeStyle = col.accent; g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
    /* the routes: an arc each, and a plane that flies there and back */
    for (const r of R) {
      const [x0, y0] = at(r.a), x1 = x0 + r.dx * K.s, y1 = y0 + r.dy * K.s, len = Math.hypot(x1 - x0, y1 - y0) || 1, up = Math.min(70, len * 0.22), mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - up;
      for (const dx of [0, -MAP_PW * K.s, MAP_PW * K.s]) {
        if (Math.max(x0, x1) + dx < 0 || Math.min(x0, x1) + dx > w) continue;
        g.beginPath(); g.moveTo(x0 + dx, y0); g.quadraticCurveTo(mx + dx, my, x1 + dx, y1); g.lineWidth = r.thin ? 1.2 : 2; g.strokeStyle = r.c; g.globalAlpha = r.fly ? 0.95 : 0.55; if (!r.fly) g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        if (!r.fly) continue;
        const T2 = 5000 + r.d * 90, f = ((now + hash(String(r.id)) % 20000) % (T2 * 2)) / T2, back = f > 1, u = back ? 2 - f : f, v = 1 - u, px = v * v * x0 + 2 * v * u * mx + u * u * x1 + dx, py = v * v * y0 + 2 * v * u * my + u * u * y1;
        const tx = 2 * v * (mx - x0) + 2 * u * (x1 - mx), ty = 2 * v * (my - y0) + 2 * u * (y1 - my);
        g.save(); g.translate(px, py); g.rotate(Math.atan2(ty, tx) + (back ? Math.PI : 0)); g.scale(0.95, 0.95); airPlaneAt(g, r.L); g.restore();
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

  /* ── opening and closing ── */
  /* the Tourism a route brought or took as it opened or closed, for the message */
  const tourMove = () => { const v = airTick(true); return v ? ` Tourism ${v > 0 ? '+' : '−'}${fmtAmt(Math.abs(v))}.` : ''; };
  function open(k, dealId) {
    const now = Date.now(), T = territory(), B = airPorts(T, now).at.get(AIRP.to); if (!B) return;
    const W = from(T, B), D = k === 'deal' ? airDeals(airPorts(T, now)).get(dealId) : null, why = whyNot(T, k, W, B, D, now); if (why) { AIRP.m = why; render(); return; }
    const n = clone(S.nation), st = stockNow(n, now), x = T.list[B.hi], fee = airPrice(k === 'own' ? '' : x.id), first = !(n.air || []).length;
    for (const r of RES) st[r] -= fee[r] || 0; n.stock = roundStock(st); n.stockAt = now; n._stockSet = true;
    n.air = (n.air || []).concat({ id: 'air-' + now.toString(36) + Math.random().toString(36).slice(2, 6), k, a: W.A.c, b: B.c, t: now, reg: REG.id, ...(k === 'own' ? {} : { to: x.id }), ...(k === 'deal' ? { d: D.id } : {}) });
    if (k === 'pax') n.gw = { ...(n.gw || {}), [x.id]: clamp(num0((n.gw || {})[x.id]) + AIR_RULES.gw, -GW_MAX, GW_MAX) };
    AIRP.m = ''; AIRP.d = ''; if (first) AIRP.first = 1; commit(n); saveSoon(); const tr = tourMove(); render();
    toast(k === 'own' ? `Flights between ${W.A.nm} and ${B.nm} have begun.` : k === 'pax' ? `The first passengers have left ${W.A.nm} for ${B.nm}, ${x.n.name}.${tr}` : `Your deal with ${x.n.name} flies from ${W.A.nm} now.`);
  }
  function openFar() {
    const now = Date.now(), T = territory(), why = farWhyNot(T, now); if (why) { AIRP.m = why; render(); return; }
    const W = farFrom(T), { rg, to } = AIRP.far, y = farNation(rg, to), n = clone(S.nation), st = stockNow(n, now), fee = AIR_RULES.far.fee;
    for (const r of RES) st[r] -= fee[r] || 0; n.stock = roundStock(st); n.stockAt = now; n._stockSet = true;
    n.air = (n.air || []).concat({ id: 'air-' + now.toString(36) + Math.random().toString(36).slice(2, 6), k: 'far', a: W.A.c, t: now, reg: REG.id, rg, to });
    AIRP.m = ''; AIRP.far = { rg: '', to: '' }; commit(n); saveSoon(); const tr = tourMove(); render(); toast(`The first long-haul flight has left ${W.A.nm} for ${y ? y.n.name + ', ' : ''}${REG_BY_ID[rg].name}.${tr}`);
  }
  /* the name of a shared airline, once the server's chat filter has read it, or '' */
  async function named(nm) { AIRP.busy = S.mode === 'world'; if (AIRP.busy) render(); try { return await airNameOk(nm); } finally { AIRP.busy = false; render(); } }
  async function proposeFleet() {
    const al = AIRP.al, now = Date.now(); if (JV.busy || AIRP.busy) return;
    if (al.nm.trim().length < JV_RULES.line.nm[0]) { const el = document.getElementById('arp-fleet-nm'); toast('Give the airline a name first.'); if (el) el.focus(); return; }
    /* a name refused: the reason stands under the field until the name is another one */
    al.why = null; const r = await named(al.nm); if (!r.nm) { al.why = { n: al.nm.trim(), t: r.why }; render(); const el = document.getElementById('arp-fleet-nm'); if (el) el.focus(); return; } al.nm = r.nm;
    const T = territory(), C = G.myCall(); JV.k = 'lair'; JV.al = al; JV.call = !!C && jvcOpen(C, now) && C.k === 'lair' && C.ans.some(a => al.st.some(c => { const B = airPorts(T).at.get(c); return B && T.list[B.hi].id === a.u; }));
    await jvPropose(); if (!JV.msg) { AIRP.al = { hub: null, st: [], nm: '' }; AIRP.to = null; } render();
  }
  function field(el, ev) {
    const f = el.dataset.airf, v = el.value;
    if (f === 'fleet') { AIRP.al.nm = v; const no = document.getElementById('arp-fleet-no'); if (no) { no.remove(); el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); } const w = document.getElementById('arp-fleet-why'); if (w && /a name of/.test(w.textContent) && v.trim().length >= JV_RULES.line.nm[0]) w.textContent = ''; return; }
    if (ev !== 'change') return;
    if (f === 'sort') AIRP.sort = v === 'pays' ? 'pays' : 'near'; else if (f === 'hub') AIRP.al.hub = Number(v); else if (f === 'rg') AIRP.far = { rg: v, to: '' }; else if (f === 'to') AIRP.far.to = v; else if (f === 'shut') AIRP.shut = v; else return;
    AIRP.m = ''; render();
  }
  function close(id) {
    const r = (S.nation.air || []).find(r => r.id === id); AIRP.end = ''; if (!r || G.OPP()) { render(); return; }
    const n = clone(S.nation), T0 = territory(), q0 = mineAt(T0) === undefined ? null : airList(T0, mineAt(T0), Date.now()).find(q => q.r.id === id); n.air = n.air.filter(q => q.id !== id); if (!n.air.length) delete n.air;
    /* a flight that flies is cancelled: the days without one start again (2026-12-30-air-achievements.js) */
    if (q0 && !q0.st) n.airs0 = Date.now();
    if (r.k === 'pax') n.gw = { ...(n.gw || {}), [r.to]: clamp(num0((n.gw || {})[r.to]) - AIR_RULES.gw, -GW_MAX, GW_MAX) };
    const D = r.k === 'deal' ? (n.deals || []).find(x => x.id === r.d) : null, big = !!D && Math.max(D.g[1], D.r[1]) > AIR_RULES.land;
    /* a flight whose offer was never answered has not flown: its price comes back */
    if (r.w) { const now = Date.now(), st = stockNow(n, now); for (const k in AIR_RULES.fee) st[k] = stockLimit(n, k, st[k] + AIR_RULES.fee[k] * (r.h ? TY_RULES.fx.skies : 1), st[k]); n.stock = roundStock(st); n.stockAt = now; n._stockSet = true; }
    commit(n); saveSoon(); const tr = tourMove(); render(); toast(r.k !== 'deal' ? `The route is closed, and its gate is free.${tr}` : `The deal travels by land and sea ${r.w ? 'once it is signed' : 'again'}${big ? `, at most ${AIR_RULES.land} a day` : ''}.`);
  }
  /* what can be flown there stands under the map: brought on screen where it opened below it */
  function choose(c) {
    /* the page is drawn again: the button of the list keeps the focus it had */
    const ae = document.activeElement, kept = ae && ae.dataset && ae.dataset.air === 'pick';
    AIRP.to = AIRP.to === c ? null : c; AIRP.m = ''; JV.msg = ''; render();
    if (kept) { const b = document.querySelector(`[data-air="pick"][data-c="${c}"]`); if (b) b.focus({ preventScroll: true }); }
    if (AIRP.to == null) return;
    requestAnimationFrame(() => { const p = document.getElementById('arp-pick'); if (p && p.getBoundingClientRect().top > window.innerHeight - 140) p.scrollIntoView({ block: 'nearest', behavior: G.still() ? 'auto' : 'smooth' }); });
  }
  function on(e, el) {
    const a = el.dataset.air;
    if (a === 'see') { AIRP.v = el.dataset.v === 'all' ? 'all' : 'reach'; render(); return; }
    if (a === 'pick') { const c = Number(el.dataset.c); if (Number.isInteger(c)) choose(c); return; }
    if (a === 'map') { const b = el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let hit = null, bd = 18; for (const s of spots) { const d = Math.hypot(s.x - x, s.y - y) + (s.on ? 0 : 4); if (d < bd) { bd = d; hit = s; } } if (hit) choose(hit.c); return; }
    if (a === 'open') { open(el.dataset.k, el.dataset.id || ''); return; }
    if (a === 'up' || a === 'max') { upgrade(el.dataset.id, a === 'max', Number(el.dataset.n)); return; }
    if (a === 'joint') { const T = territory(), B = airPorts(T).at.get(AIRP.to); if (!B || JV.busy) return; const W = from(T, B); if (!W) return; JV.k = 'air'; JV.to = T.list[B.hi].id; JV.air = { a: W.A.c, b: B.c }; const C = G.myCall(); JV.call = !!C && jvcOpen(C, Date.now()) && C.k === 'air' && C.ans.some(a => a.u === JV.to); jvPropose(); return; }
    if (a === 'ask') { AIRP.end = el.dataset.id; render(); return; }
    if (a === 'keep') { AIRP.end = ''; render(); return; }
    if (a === 'close') { close(el.dataset.id); return; }
    if (a === 'ventures') { airVentures(); return; }
    if (a === 'world') { airToMap(); return; }
    if (a === 'full') { AIRP.full = !AIRP.full; render(); return; }
    if (a === 'st-add' || a === 'st-del') {
      const al = AIRP.al, c = Number(el.dataset.c), T = territory(), B = airPorts(T).at.get(c); if (!Number.isInteger(c)) return;
      /* one Airport of each nation: another of the same takes its place */
      al.st = al.st.filter(x => x !== c && (a === 'st-del' || !B || (airPorts(T).at.get(x) || {}).hi !== B.hi)); if (a === 'st-add' && al.st.length < JV_RULES.line.max - 1) al.st = al.st.concat(c);
      AIRP.m = ''; JV.msg = ''; render(); return;
    }
    if (a === 'fleet-go') { proposeFleet(); return; }
    if (a === 'fleet-no') { AIRP.al = { hub: null, st: [], nm: '' }; JV.msg = ''; render(); return; }
    if (a === 'far-go') { openFar(); return; }
    if (a === 'best') { const o = best(territory(), Date.now()).find(o => o.k === el.dataset.k && String(o.B.c) === el.dataset.c && o.id === (el.dataset.id || '')); if (o) { AIRP.to = o.B.c; open(o.k, o.id); if (!AIRP.m) AIRP.to = null; render(); } return; }
    if (a === 'first-no') { AIRP.first = 0; AIRP.firstOff = 1; render(); return; }
    if (a === 'toll') { setToll(Number(el.dataset.p)); return; }
    if (a === 'shut') { setShut(AIRP.shut, true); return; }
    if (a === 'reopen') { setShut(el.dataset.id, false); return; }
    if (a === 'treaty') { G.toTreaty(); return; }
    if (a === 'trade') { G.toTrade(); return; }
  }
  if (typeof window !== 'undefined' && window.addEventListener) { window.addEventListener('resize', draw); document.addEventListener('visibilitychange', draw); }
  return { view, on, field, portUps, upgrade, rows, others, from, whyNot, best, three, setShut, setToll, shutWhy, open, openFar, farWhyNot, close, flightNo, spots: () => spots };
};
