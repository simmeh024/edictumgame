/* ───────── the Air routes page (28 December 2026; docs/air-routes.md; a lazy page) ─────────
   The page the owner asked for beside the Airport's tiers: every air route of the nation in one place.
     - the board: the departures (the nation's own routes, its joint air routes) and the arrivals (passenger routes others
       fly to it), each with its partner, distance, what it brings, the oil it burns, what is left, and whether it flies;
     - the air map: the nation's Airports with a ring as far as each reaches, the routes as arcs with a plane on each, and
       every other Airport of the region: lit while one could be flown to, faint while it is out of reach. A tap on one,
       or on its name in the list beside the map, chooses it. Since 31 December 2026 a route is made in the bar above the
       map: the first city of one's own that is tapped is where it starts, and stays so (AIRP.fr); the next Airport is
       where it flies (AIRP.to). Without a start the page takes the one that leaves the most after oil, and says so. The
       map can be dragged and zoomed, and shows each gate of the nation's Airports as a part of the ring round it;
     - the nation's Airports, with their gates and what the next upgrade brings within reach, and since 30 December 2026
       the two orders for it: the next upgrade, or all that are left at once (portUps).
   Since 1 January 2027 it is in four tabs (AIRP.pg): Flights with what needs the player, the figures and the board; New route
   with the bar, the map, the best routes and long haul; Airports; and Airline with its airspace and its rank.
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
    mpNets, cxHeld, bqUpPlan, bqUpQueue, bqWaiting, elBusy, BUILDINGS, cxUgBar, cxCostIco, xu3GoldTag, c3When } = G;
  const pct = v => Math.round(v * 100), hexes = d => `${fmt0(d)} ${d === 1 ? 'hex' : 'hexes'}`;
  const NAMES = { own: 'Your own route', pax: 'Passengers', deal: 'Trade by air', air: 'Joint air route', far: 'Long haul', fleet: 'Shared airline' };

  /* the page's own styles, once: a lazy page keeps them out of app.css */
  if (typeof document !== 'undefined' && document.head && !document.getElementById('arp-css')) document.head.insertAdjacentHTML('beforeend', `<style id="arp-css">
.arp-figs{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 22px;padding:0;list-style:none}
.arp-figs li{flex:1 1 120px;padding:12px 14px;border:1px solid var(--rule);border-radius:4px;background:var(--sheet)}.arp-figs li.sum{border-color:var(--accent)}.arp-figs li.bad{border-color:var(--down)}.arp-figs li.bad b{color:var(--down)}
.arp-pg{margin:-6px 0 20px}
.arp-need{display:flex;flex-direction:column;margin:0 0 18px;padding:0;list-style:none;border:1px solid var(--rule);border-left:4px solid var(--stamp);border-radius:4px;background:var(--sheet)}.arp-need li{display:flex;flex-wrap:wrap;gap:2px 14px;align-items:center;justify-content:space-between;min-height:44px;padding:6px 14px;font-size:14.5px}.arp-need li+li{border-top:1px solid var(--rule)}.arp-need .linkish{flex:none}
.arp-figs b{display:block;font:600 22px/1.1 var(--f-mono);font-variant-numeric:tabular-nums}
.arp-figs span{color:var(--ink-2);font-size:12.5px}
.arp-board{overflow:clip;scroll-margin-top:calc(var(--top-h,0px) + 12px);border-radius:6px;background:#0f1617;color:#e9efe9;border:1px solid #2a3638}
.arp-board h2{flex:1 1 200px;margin:0;font:600 13px/1.2 var(--f-mono);letter-spacing:.14em;text-transform:uppercase;color:#f5c451}
.arp-bh{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;padding:10px 16px;border-bottom:1px solid #2a3638}
.arp-side{display:flex;border:1px solid #3a4b4e;border-radius:5px;overflow:hidden}.arp-side button{min-height:40px;padding:0 14px;border:0;background:none;color:#b9c6c2;font:500 13.5px/1 var(--f-mono);cursor:pointer}.arp-side button+button{border-left:1px solid #3a4b4e}.arp-side button[aria-pressed="true"]{background:#23363a;color:#fff}.arp-side i{font-style:normal;color:#9fb1ad}.arp-side button:focus-visible,.arp-board button:focus-visible{outline:2px solid #f5c451;outline-offset:-2px}
.arp-say{margin:0;padding:12px 16px 4px;color:#b9c6c2;font-size:14px}
.arp-tools{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;padding:10px 16px;border-bottom:1px solid #223032}.arp-tools label:first-child{flex:1 1 210px}.arp-tools .input{box-sizing:border-box;width:100%;height:40px;min-height:0;padding:0 10px;border-color:#3a4b4e;background:#172224;color:#e9efe9;font-size:14px;color-scheme:dark}.arp-tools .input::placeholder{color:#9fb1ad;opacity:1}.arp-tools>span{display:flex;flex-wrap:wrap;gap:4px 14px;margin-left:auto}
.arp-tools .linkish,.arp-board td .linkish.small,.arp-picked .linkish,.arp-dg .linkish{min-height:28px}
.arp-board tr.arp-fl{cursor:pointer}.arp-board tr.arp-fl:hover td{background:#16201f}.arp-board tr.arp-fl.on td,.arp-board tr.arp-fl.in td{background:#1a2829}.arp-board td small{display:block;color:#9fb1ad;font-size:12px}.arp-nob{padding:0;border:0;background:none;color:#f5c451;font:inherit;text-decoration:underline;text-underline-offset:3px;text-decoration-color:#7d6a35;cursor:pointer}.arp-net{white-space:nowrap}
.arp-board .arp-grp th{padding:0;border-top:1px solid #2a3638;text-transform:none;letter-spacing:0}.arp-grp button{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;width:100%;min-height:46px;padding:6px 12px;border:0;background:#131c1e;color:#e9efe9;font:500 13.5px/1.3 var(--f-mono);text-align:left;cursor:pointer}.arp-grp button:hover{background:#1a2829}.arp-grp b{font-weight:600;font-size:14.5px}.arp-grp span:not(.arp-gates){color:#9fb1ad;font-size:12.5px}.arp-grp span.arp-bad{color:#ff9d8f}.arp-grp em{margin-left:auto;font-style:normal;font-variant-numeric:tabular-nums}.arp-ch{flex:none;width:7px;height:7px;margin:0 3px 0 2px;border:solid #9fb1ad;border-width:0 2px 2px 0;transform:rotate(-45deg);transition:transform .15s}[aria-expanded="true"]>.arp-ch{transform:rotate(45deg)}@media(prefers-reduced-motion:reduce){.arp-ch{transition:none}}
.arp-board .arp-gates{margin:0}.arp-board .arp-gates i{border-color:#7fd6a0}.arp-board .arp-gates i.on{background:#7fd6a0}
.arp-board .arp-det td{padding:0 12px 14px;border-top:0;background:#1a2829;cursor:default}.arp-d{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:14px 20px;align-items:start}.arp-d .arp-map{border-color:#3a4b4e}.arp-d .arp-map canvas{height:260px}.arp-dt h3{margin:4px 0 8px;font:600 15px/1.3 var(--f-body,inherit);color:#e9efe9}.arp-dt p{margin:0 0 8px;color:#c6d1ce;font:400 14px/1.45 var(--f-body,inherit)}.arp-dg{display:flex;flex-wrap:wrap;gap:4px 16px}.arp-d>.arp-dt:only-child{grid-column:1/-1}
.arp-ck{display:grid;place-items:center;width:40px;height:32px;margin:-4px 0 -4px auto;cursor:pointer}.arp-ck input{width:19px;height:19px;margin:0;accent-color:#7fd6a0}
.arp-picked{position:sticky;bottom:0;z-index:2;display:flex;flex-wrap:wrap;gap:8px 20px;align-items:center;justify-content:space-between;padding:12px 16px;border-top:1px solid #3a4b4e;background:#1d2c2e}.arp-picked p{flex:1 1 320px;margin:0;font-size:14px}.arp-picked>div{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center}
.arp-dock{display:none}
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
.arp-map canvas{display:block;width:100%;height:430px;cursor:pointer;touch-action:pan-y}.arp-map.is-near canvas{touch-action:none}
.arp-zoom{position:absolute;right:10px;top:10px;display:flex;flex-direction:column;border:1px solid var(--rule-2);border-radius:5px;overflow:hidden;background:var(--sheet)}
.arp-zoom button{width:40px;height:40px;padding:0;border:0;background:none;color:var(--ink);font:600 19px/1 var(--f-body,inherit);cursor:pointer}.arp-zoom button+button{border-top:1px solid var(--rule)}.arp-zoom button:hover{background:var(--sheet-2)}.arp-zoom [data-k="fit"]{display:none;font-size:13px}.is-near .arp-zoom [data-k="fit"]{display:block}
.arp-bar{margin:0 0 16px;padding:16px 18px;scroll-margin:calc(var(--top-h,0px) + 12px) 0 84px;border:1px solid var(--accent);border-radius:6px;background:var(--sheet)}
.arp-ends{display:grid;grid-template-columns:minmax(0,1fr) 44px minmax(0,1fr);gap:0 10px;align-items:end}.arp-f{min-width:0}.arp-l{display:block;margin:0 0 5px;color:var(--ink-2);font-size:13px}
.arp-f .input{display:block;box-sizing:border-box;width:100%;height:44px;min-height:0;font-size:15px}
.arp-end{display:flex;gap:9px;align-items:center;box-sizing:border-box;height:44px;padding:0 0 0 12px;border:1px solid var(--rule-2);border-radius:4px}.arp-end .mflag{flex:none;width:26px}.arp-end span:not(.mflag){min-width:0}.arp-end b,.arp-end small{display:block;overflow:hidden;line-height:1.25;text-overflow:ellipsis;white-space:nowrap}.arp-end b{font-size:15px;font-weight:600}.arp-end small{color:var(--ink-2);font-size:12px}
.arp-open{border-style:dashed;color:var(--ink-2);font-size:14px;line-height:1.25}.arp-end .arp-x{flex:none;position:static;width:42px;height:42px;margin-left:auto;padding:0;border:0;background:none;color:var(--ink-2);font:400 20px/1 var(--f-body,inherit);cursor:pointer}
.arp-swap{display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;background:none;color:var(--ink-2);font:400 20px/1 var(--f-body,inherit)}button.arp-swap{border:1px solid var(--rule-2);border-radius:4px;background:var(--sheet);color:var(--ink);cursor:pointer}button.arp-swap:hover,.arp-end .arp-x:hover{background:var(--sheet-2)}
.arp-sum{display:flex;flex-wrap:wrap;gap:8px 30px;margin:14px 0 0}.arp-sum dt{color:var(--ink-2);font-size:12.5px}.arp-sum dd{margin:2px 0 0;font-size:16px;font-weight:600;font-variant-numeric:tabular-nums}
.arp-bar .arp-note{max-width:112ch;margin:12px 0 0;font-size:13.5px}.arp-bar .arp-why{max-width:112ch;margin:12px 0 0;padding:9px 12px;border-left:3px solid var(--stamp);background:var(--sheet-2);font-size:14px}
.arp-bar .arp-go{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;margin:14px 0 0}
.arp-tabs{display:grid;grid-template-columns:1fr 1fr;margin:0 0 10px;border:1px solid var(--rule-2);border-radius:5px;overflow:hidden}.arp-tabs button{min-height:40px;padding:6px;border:0;background:var(--sheet);color:var(--ink-2);font:inherit;font-size:14px;cursor:pointer}.arp-tabs button+button{border-left:1px solid var(--rule-2)}.arp-tabs button[aria-pressed="true"]{background:var(--accent-soft);color:var(--ink);font-weight:600}.arp-tabs i{font-style:normal;font-variant-numeric:tabular-nums;opacity:.8}
.arp-list .arp-own{white-space:normal}.arp-list .arp-free{color:var(--ink);font-weight:600}.arp-list .arp-gates{flex:none;margin:0}.arp-do{display:flex;flex-wrap:wrap;gap:8px;margin-top:auto}
.arp-top{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between;margin:0 0 14px}.arp-top .h2{margin:0}
.arp-seg{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.arp-seg .linkish{margin-left:8px}.arp-seg .btn{background:var(--sheet);color:var(--ink);border-color:var(--rule-2)}.arp-seg .btn[aria-pressed="true"]{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.arp-two .lbl{margin:0 0 8px}
.arp-half{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px}
.arp-key{display:flex;flex-wrap:wrap;gap:4px 16px;margin:9px 0 0;padding:0;list-style:none;color:var(--ink-2);font-size:12.5px}.arp-key li{display:flex;align-items:center;gap:7px}.arp-key li>i{flex:none;width:20px;border-top:2.5px solid}.arp-key li>i.d{border-top-style:dashed}.arp-key .arp-gates{margin:0}@media(hover:none){.arp-key .arp-how{display:none}}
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
.arp-more{display:flex;gap:18px;padding:10px 12px 12px;border-top:1px solid #223032}.arp-board thead th:first-child{width:78px}.arp-out.shut thead th{height:1px;padding:0;border:0;font-size:0}@media(min-width:1280px){.arp-out{table-layout:fixed}.arp-out thead th:nth-child(1){width:80px}.arp-out thead th:nth-child(2){width:20%}.arp-out thead th:nth-child(3){width:12%}.arp-out thead th:nth-child(5),.arp-out thead th:nth-child(6){width:72px}.arp-out thead th:nth-child(7){width:96px}.arp-out thead th:nth-child(8){width:86px}.arp-out td:nth-child(8) .linkish{margin-top:-4px}}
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
@media(max-width:900px){.arp-two{grid-template-columns:minmax(0,1fr)}.arp-list{max-height:310px}}
@media(max-width:640px){.arp-map canvas{height:330px}.arp-bar{padding:14px}.arp-ends{grid-template-columns:minmax(0,1fr);gap:10px}.arp-ends.two{grid-template-columns:minmax(0,1fr) 44px}.arp-ends.two .arp-f{grid-column:1}.arp-ends.two .arp-swap{grid-column:2;grid-row:1/3;align-self:center;margin-top:18px}span.arp-swap{display:none}.arp-sum{display:grid;grid-template-columns:1fr 1fr;gap:10px 16px}.arp-bar .arp-go .btn{flex:1 1 100%}.arp-wk>div+div{border-left:0;border-top:1px solid var(--rule)}.arp-list small{white-space:normal}}
@media(max-width:760px){.arp-board thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.arp-board table,.arp-board tbody,.arp-board tr,.arp-board td{display:block}
.arp-board tbody tr{display:flex;flex-wrap:wrap;gap:3px 12px;padding:12px 16px;border-top:1px solid #223032}.arp-board td{padding:0;border:0}
/* a flight in four lines: number and status, where to, what it earns, and the rest */
.arp-board .arp-fl td:nth-child(1){flex:1}.arp-board .arp-fl td:nth-child(2){order:2;flex:1 0 100%}.arp-out .arp-fl td:nth-child(4){order:3;flex:1 0 100%}.arp-out .arp-fl td:is(:nth-child(3),:nth-child(5),:nth-child(6)){order:4;font-size:12px;color:#9fb1ad}.arp-out .arp-fl td:nth-child(3) small{display:inline}.arp-out .arp-fl td:nth-child(3) small::before{content:', '}.arp-out .arp-fl td:nth-child(8){order:5;margin-left:auto}.arp-in .arp-fl td:nth-child(3){order:1}.arp-in .arp-fl td:nth-child(4){order:3;flex:1 0 100%}.arp-out .arp-fl td:is(:nth-child(5),:nth-child(6))::before{content:attr(data-l) ' '}
.arp-board tbody tr.arp-grp{padding:0}.arp-grp th{display:block;flex:1}.arp-grp em{flex:1 0 100%;margin-left:15px;color:#b9c6c2;font-size:12.5px}.arp-board tbody tr.arp-det{padding:0 16px 14px;border:0;background:#1a2829}.arp-board tr.arp-det td{flex:1;padding:0}.arp-d{grid-template-columns:minmax(0,1fr)}.arp-d .arp-map canvas{height:220px}.arp-board tr.arp-fl.on,.arp-board tr.arp-fl.in{background:#1a2829}.arp-board tr.arp-fl:hover td{background:none}
.arp-side{flex:1 1 100%}.arp-side button{flex:1}.arp-tools label{flex:1 1 130px}.arp-tools label:first-child{flex:1 1 100%}.arp-tools>span{margin-left:0}.arp-ck{margin:-8px -8px -8px auto}.arp-picked{bottom:calc(var(--u-tab,0px) + env(safe-area-inset-bottom,0px))}}
/* a short copy of the bar, above the phone's menu, while the bar itself is off the screen */
@media(max-width:640px){.arp-dock{position:sticky;z-index:5;bottom:calc(var(--u-tab,0px) + env(safe-area-inset-bottom,0px) + 8px);display:flex;gap:12px;align-items:center;justify-content:space-between;margin:14px 0 0;padding:9px 12px;border:1px solid var(--accent);border-radius:6px;background:var(--sheet);box-shadow:0 4px 18px rgba(0,0,0,.2);visibility:hidden;opacity:0;transition:opacity .15s}.arp-dock.up{visibility:visible;opacity:1}.arp-dock>div{min-width:0}.arp-dock b,.arp-dock small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.arp-dock b{font-size:14.5px}.arp-dock small{color:var(--ink-2);font-size:12.5px}.arp-dock .btn{flex:none}}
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
  /* ── where a route starts ── */
  const minePorts = T => airPorts(T).of.get(mineAt(T)) || [];
  /* the routes that hold a gate of the Airport on each hex, and the starts found for a destination: worked out once for a
     map, a record and a deal, as the list, the map and the best routes all ask */
  let mem = null;
  function memo(T) {
    const P = airPorts(T); if (mem && mem.P === P && mem.n === S.nation && Date.now() - mem.t < 20000) return mem;
    const used = new Map(); for (const r of S.nation.air || []) used.set(r.a, (used.get(r.a) || 0) + 1);
    return mem = { P, n: S.nation, t: Date.now(), used, auto: new Map(), C: null };
  }
  const freeOf = (T, A) => A.gates - (memo(T).used.get(A.c) || 0);
  /* the gates of an Airport, in words and as little squares: a full one is a gate that is taken */
  const gatesSay = (T, A) => { const f = Math.max(0, freeOf(T, A)); return f ? `${f} of ${A.gates} ${A.gates === 1 ? 'gate' : 'gates'} free` : 'No gate free'; };
  const gatesPic = (T, A) => { const u = A.gates - Math.max(0, freeOf(T, A)); return `<span class="arp-gates" aria-hidden="true">${Array.from({ length: A.gates }, (_, i) => `<i${i < u ? ' class="on"' : ''}></i>`).join('')}</span>`; };
  /* Airport A of the nation as the start of a flight to B: {A, d, free (gates left), in (within reach)} */
  const startOf = (T, A, B) => { const d = hexDist(A.c, B.c); return { A, d, free: freeOf(T, A), in: d <= airReach(A, B) }; };
  /* the nation's own route between two of its cities */
  const flown = (a, b) => (S.nation.air || []).some(r => r.k === 'own' && (r.a === a && r.b === b || r.a === b && r.b === a));
  /* what a route between cities a and b adds a day, of what those make that no route of one's own helps yet: {add, sum} */
  function ownAdds(T, a, b) {
    const M = memo(T), C = M.C || (M.C = cityState(T)), add = {}; let sum = 0;
    for (const c of [a, b]) { const ct = C.byCell.get(c); if (!ct || ct.airK) continue; const v = airCityMakes(T.list[mineAt(T)], ct); for (const r in v) { add[r] = (add[r] || 0) + v[r] * AIR_RULES.own; sum += v[r] * AIR_RULES.own; } }
    return { add, sum };
  }
  /* what every own route that flies brings, by its id: {add, sum (units a day), got (the cities that owe their 5% to it), link
     (a city it alone joins to the capital, or '')}. A city counts once however many routes meet in it (airCityFx), so its part
     is put down to the first of them; a link likewise to the first that makes it (airLinked). So a route with neither adds
     nothing, and with all of those closed a nation makes as much as before */
  function ownGains(T, now) {
    const M = memo(T); if (M.own) return M.own; const hi = mineAt(T), C = M.C || (M.C = cityState(T)), m = M.own = new Map(), seen = new Set(), L = hi === undefined ? [] : airList(T, hi, now).filter(q => q.r.k === 'own' && !q.st);
    for (const q of L) {
      const add = {}, got = []; let sum = 0;
      for (const [c, A] of [[q.r.a, q.A], [q.r.b, q.B]]) { const ct = C.byCell.get(c); if (!ct || !ct.airK || seen.has(c)) continue; seen.add(c); got.push(A.nm); const v = airCityMakes(T.list[hi], ct); for (const r in v) { add[r] = (add[r] || 0) + v[r] * AIR_RULES.own; sum += v[r] * AIR_RULES.own; } }
      m.set(q.r.id, { add, sum, got, link: '' });
    }
    if (L.length) {
      const N = mpNets(T, hi, now), id = c => { const r = N.netOf(c); return r === null ? 'c' + c : 'n' + r; }, near = new Set([id(T.list[hi].cap)]);
      /* one at a time, each time the first that reaches a new one: the routes that bring output before those that do not, so
         that no route is kept for a link another one makes as well */
      const O = L.map(q => ({ q, g: m.get(q.r.id), a: id(q.r.a), b: id(q.r.b) })).sort((p, q) => (q.g.got.length > 0) - (p.g.got.length > 0)), next = () => O.find(o => near.has(o.a) !== near.has(o.b));
      for (let o = next(); o; o = next()) { const a = near.has(o.a); near.add(a ? o.b : o.a); o.g.link = (a ? o.q.B : o.q.A).nm; }
    }
    return m;
  }
  /* what closing the flights C (rows) takes away. A city of one's own keeps its 5% while another route still meets in it, and
     Tourism above the most a nation gets was never had */
  function closeCosts(T, now, all, C) {
    const gone = new Set(C.map(r => r.id)), M = (ownGains(T, now), memo(T)), hi = mineAt(T), stay = new Set(), cells = new Set(); let units = C.reduce((a, r) => a + (r.k === 'own' ? 0 : r.gain || 0), 0);
    if (hi !== undefined) for (const q of airList(T, hi, now)) if (q.r.k === 'own' && !q.st) for (const c of [q.r.a, q.r.b]) (gone.has(q.r.id) ? cells : stay).add(c);
    for (const c of cells) { const ct = !stay.has(c) && M.C && M.C.byCell.get(c); if (ct && ct.airK) units += Object.values(airCityMakes(T.list[hi], ct)).reduce((a, v) => a + v, 0) * AIR_RULES.own; }
    const inn = hi === undefined ? 0 : airIncoming(T, hi, now).length * AIR_RULES.tour.in, sum = L => Math.min(AIR_RULES.tour.max, inn + L.reduce((a, r) => a + (r.tour || 0), 0));
    return { units, tour: sum(all) - sum(all.filter(r => !gone.has(r.id))) };
  }
  /* amounts by resource in words, the largest two */
  const addWords = add => { const L = Object.entries(add).filter(([, v]) => v >= 0.05).sort((p, q) => q[1] - p[1]); return L.length ? list(L.slice(0, 2).map(([r, v]) => `+${fmtAmt(v)} ${resName(r)}`)) + (L.length > 2 ? ' and more' : '') : ''; };
  /* an own route on the board: what it brings, and for which cities */
  function ownWords(g, q) {
    const both = `${pct(AIR_RULES.own)}%`, other = g.got.length === 1 ? (q.A.nm === g.got[0] ? q.B : q.A).nm : '', link = g.link ? ` Links ${g.link} to the capital.` : '';
    return { earn: addWords(g.add) ? `${addWords(g.add)} a day` : g.got.length ? 'Too little to count' : g.link ? 'No output' : 'Adds nothing',
      note: (g.got.length === 2 ? `${both} more output in both cities.` : g.got.length ? `${both} more output in ${g.got[0]}. ${other} has its ${both} already.` : `Both cities have their ${both} already.`) + link };
  }
  /* what a deal sent by air from W.A brings a day above what comes by land and sea, and the oil its cargo burns */
  function dealAdds(T, D, W) {
    const r = D.a === myId() ? D.bg : D.ag, sh = airShare(D, T) * (D.blk && D.bk < 1 ? D.bk : 1), k = airIs(W.A, 'freight') ? (W.A.ln === 'hub' ? AIR_RULES.hub : AIR_RULES.cargo) : 0;
    return { r: r[0], more: r[1] * (1 + k - sh), burn: airCargo(D.ag[1] + D.bg[1], W.A) };
  }
  /* what a route from W.A to B leaves a day above its oil: of deal D, between one's own cities, or with passengers. The
     weather of the day is left out: a start is chosen for longer than a storm */
  function leaves(T, W, B, D) {
    const hi = mineAt(T); if (B.hi === hi) return ownAdds(T, W.A.c, B.c).sum - airOil(W.d, W.A);
    const oil = airOil(W.d + airRound(T, hi, W.A.c, B.c).n, W.A); if (D) { const o = dealAdds(T, D, W); return o.more - o.burn - oil; }
    return airPaxOf(T, { A: W.A, B, j: B.hi, r: { k: 'pax' } }, hi).fly - oil;
  }
  /* the start the page takes by itself for a flight to B (or for deal D): an Airport within reach, with a gate free, that
     does not fly there yet; of those the one that leaves the most after oil, then the nearest. None in reach: the one that
     is the least short. Null without another Airport */
  function auto(T, B, D) {
    const M = memo(T), key = B.c + '|' + (D ? D.id : ''); if (M.auto.has(key)) return M.auto.get(key);
    const own = B.hi === mineAt(T), top = W => W.in ? 4 + (W.free > 0 ? 2 : 0) + (own && flown(W.A.c, B.c) ? 0 : 1) : 0; let L = minePorts(T).filter(A => A.c !== B.c).map(A => startOf(T, A, B)), out = null;
    if (L.length) {
      const t = Math.max(...L.map(top)); L = L.filter(W => top(W) === t); const v = new Map(L.map(W => [W, !t ? airReach(W.A, B) - W.d : L.length > 1 ? leaves(T, W, B, D) : 0]));
      out = L.sort((p, q) => v.get(q) - v.get(p) || airIs(q.A, 'passenger') - airIs(p.A, 'passenger') || p.d - q.d || p.A.c - q.A.c)[0];
    }
    M.auto.set(key, out); return out;
  }
  /* where a flight to B starts: the city the player chose, or the page's own choice */
  function from(T, B, D) { const A = AIRP.fr == null || AIRP.fr === B.c ? null : minePorts(T).find(A => A.c === AIRP.fr); return A ? startOf(T, A, B) : auto(T, B, D); }
  /* why a route of kind k cannot be opened from A to B now, or '' */
  function whyNot(T, k, W, B, D, now, free) {
    const n = S.nation, me = myId(), x = T.list[B.hi], own = B.hi === mineAt(T), L = n.air || [];
    if (OBS) return obsWord() + ': nothing can be changed.';
    if (G.OPP()) return 'Nothing can be opened from this tab.';
    if (!W) return own ? 'A route of your own needs an Airport in a second city.' : 'You need a finished Airport first.';
    if (!W.in) return `Out of reach: ${hexes(W.d - airReach(W.A, B))} too far.`;
    if (k === 'own' && L.some(r => r.k === 'own' && (r.a === W.A.c && r.b === B.c || r.a === B.c && r.b === W.A.c))) return 'You already fly between these two cities.';
    if (k === 'pax' && L.some(r => r.k === 'pax' && r.to === x.id)) return `You already have a passenger route to ${x.n.name}.`;
    if (k === 'deal') { if (!D) return 'That deal has ended.'; if (L.some(r => r.k === 'deal' && r.d === D.id)) return 'You already send this deal by air.'; const e = airByDeal(T, now).get(D.id); if (e) return `${nameOf(e.by)} already flies this deal.`; }
    if (!own) { if (atWar(me, x.id)) return `You are at war with ${x.n.name}.`; if (sxEmb(me, x.id) || sxEmb(x.id, me)) return 'An embargo stands between you.'; if (airShutTo(x.id, me)) return `${x.n.name} has closed its airspace to you.`; if (airShutTo(me, x.id)) return `Your airspace is closed to ${x.n.name}. Open it on the Airline tab.`; }
    if (L.length >= AIR_RULES.max) return `You keep ${AIR_RULES.max} routes, the most a nation may. Close one first.`;
    if (W.free <= 0) return `Every gate of the Airport in ${W.A.nm} is taken. Close a route, or ${W.A.t < 4 ? 'retool the Airport for another gate' : 'build another Airport'}.`;
    /* free: whether the route could be opened with the goods for it */
    if (free) return '';
    const miss = lacking(airPrice(own ? '' : x.id), stockNow(n, now)); if (miss.length) return `You need ${list(miss)} more.`;
    return '';
  }

  /* a deal still on offer, as the board words it, and the oil a flying deal's cargo burns a day */
  const offered = id => { const x = (S.nation.deals || []).find(x => x.id === id); return x ? { a: myId(), b: x.w, ag: x.g, bg: x.r } : null; };
  const cargo = id => { const D = economy().active.find(d => d.id === id); return D && D.air ? D.air.cargo : 0; };
  /* what passengers bring besides goods, from Airport A; own: from this nation's side alone (long haul) */
  const tourOf = A => airIs(A, 'passenger') ? AIR_RULES.tour.top : AIR_RULES.tour.out;
  const tourWords = (A, own) => { const R = AIR_RULES.tour; return `Tourism +${airIs(A, 'passenger') ? R.top : R.out}${own ? '' : ` for you and +${R.in} for them`} while it flies`; };

  /* ── the board ── */
  /* every flight of the nation. c: the hex it starts from (none for a joint one); gain: units a day it brings, goods, food and
     all the others one for one; net: the same less the oil it burns, as the best routes reckon it, null for what a figure
     cannot tell (a deal is worth what its two sides make of it; a joint route has more than output); loss: it burns more than it brings */
  const net = (gain, oil) => ({ gain, net: gain - oil, loss: gain - oil <= -0.05 });
  function rows(T, now) {
    const hi = mineAt(T), me = myId(), out = [];
    if (hi === undefined) return out;
    for (const q of airList(T, hi, now)) {
      const wait = q.st ? '' : delay(q.r, now);
      if (q.r.k === 'far') {
        const y = farNation(q.r.rg, q.r.to), rg = (REG_BY_ID[q.r.rg] || { name: 'another region' }).name;
        out.push({ id: q.r.id, no: flightNo(S.nation, q.r.id), k: 'far', x: null, y, fr: q.A ? q.A.nm : placeOf(q.r.a), to: y ? `${y.n.name}, ${rg}` : cap1(rg), d: q.d, c: q.r.a, t: q.r.t, tour: q.st ? 0 : tourOf(q.A), ...(q.st ? {} : net(airFar(T, q, hi, now), q.oil)), earn: q.st ? 'Goods a day' : `+${fmtAmt(airFar(T, q, hi, now))} goods a day${lost(q.r, now)}`, oil: q.st ? 0 : q.oil, st: q.st ? WHY[q.st](q) : wait || 'On time', off: !!q.st, wait: !!wait, own: 1 });
        continue;
      }
      const k = q.r.k, x = k === 'own' ? null : findNation(q.r.to), D = k === 'deal' ? airDeals(airPorts(T, now)).get(q.r.d) || offered(q.r.d) : null, load = k === 'deal' && !q.st ? cargo(q.r.d) : 0, held = q.st === 'wait', by = !q.st && q.rd ? `Goes ${hexes(q.rd.n)} out of its way round the closed airspace of ${list(q.rd.by.map(i => T.list[i].n.name))}` : '';
      const g = k === 'own' && !q.st ? ownGains(T, now).get(q.r.id) : null, o = g ? ownWords(g, q) : null, pays = k === 'pax' && !q.st ? airPax(T, q, hi, true, now) : 0;
      const earn = k === 'own' ? (o ? o.earn : `${pct(AIR_RULES.own)}% more output`) : k === 'pax' ? (q.st ? 'Goods a day' : `+${fmtAmt(pays)} goods a day${airToDest(T, q, now) ? ', destination of the week' : ''}${lost(q.r, now)}`) : D ? `${dealWords(D, me)} a day` : 'The deal';
      out.push({ id: q.r.id, no: flightNo(S.nation, q.r.id), k, x, fr: q.A ? q.A.nm : placeOf(q.r.a), to: q.B ? q.B.nm : placeOf(q.r.b), d: q.d, c: q.r.a, t: q.r.t, tour: k === 'pax' && !q.st ? tourOf(q.A) + (airToDest(T, q, now) ? AIR_RULES.week.tour : 0) : 0, ...(o ? net(g.sum, q.oil) : k === 'pax' && !q.st ? net(pays, q.oil) : {}), ...(g && g.link ? { loss: false, link: g.link } : {}), note: o ? o.note : '', earn, oil: q.st ? 0 : q.oil + load, st: q.st ? WHY[q.st](q) : wait || 'On time', off: !!q.st && !held, wait: !!wait || held, held, own: 1, by });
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
  const placeOf = c => { const T = territory(), o = T.owner[c]; return o >= 0 ? T.list[o].n.name : 'a lost city'; };
  /* ── the flights, as the board shows them (1 January 2027) ──
     AIRP.side: departures or arrivals. A board of more than FEW flights has a bar to find, sort and close them with, and
     puts them together by the city they start from, folded once they are more than twice as many; a nation's own flights
     only. AIRP.q and .kind: what is looked for; .by the order; .og the cities opened or folded by hand; .more how often more
     was asked for; .on the flight shown on the map; .pick the flights chosen to be closed together ({id: 1}), or null */
  const FEW = 7, FIRST = 12, MORE = 30;
  const KINDS_OF = [['', 'All flights'], ['pax', 'Passengers'], ['deal', 'Trade by air'], ['own', 'Your own routes'], ['far', 'Long haul'], ['joint', 'Joint and shared'], ['off', 'Grounded'], ['loss', 'Burn more than they bring']];
  const isKind = (r, k) => !k || (k === 'off' ? r.off : k === 'loss' ? !!r.loss : k === 'joint' ? r.k === 'air' || r.k === 'fleet' : r.k === k);
  const ORDERS = [['city', 'By starting city'], ['loss', 'Least left after oil'], ['gain', 'Most left after oil'], ['far', 'Longest first']];
  /* a flight that can be closed here: one of the nation's own record */
  const mayClose = r => !!r.own && !G.OPP();
  const signed = v => Math.abs(v) < 0.05 ? '0' : (v > 0 ? '+' : '−') + fmtAmt(Math.abs(v));
  const netHTML = r => r.net === undefined ? '<span aria-hidden="true">–</span><span class="sr">Not counted</span>' : `<span class="${r.loss ? 'arp-bad' : 'arp-net'}">${esc(signed(r.net))}</span>`;
  /* the flights looked for, those that stand still first, then the delayed ones */
  function sought(all) {
    const q = String(AIRP.q || '').trim().toLowerCase(), has = r => !q || [r.no, r.to, r.fr, r.x && r.x.n.name, r.y && r.y.n.name, NAMES[r.k]].some(t => t && String(t).toLowerCase().includes(q)), w = r => r.off ? 0 : r.wait ? 1 : 2;
    return all.filter(r => isKind(r, AIRP.kind) && has(r)).map((r, i) => ({ r, i })).sort((p, q) => w(p.r) - w(q.r) || p.i - q.i).map(o => o.r);
  }
  const room = (L, by) => { const n = FIRST + MORE * (AIRP.more || 0); return L.length <= n + 1 ? L : L.slice(0, n); };
  const moreHTML = (all, shown, what) => all.length > shown.length || AIRP.more ? `<div class="arp-more">${all.length > shown.length ? `<button type="button" class="linkish" data-air="more">Show ${Math.min(MORE, all.length - shown.length)} more ${what}</button>` : ''}${AIRP.more ? '<button type="button" class="linkish" data-air="fewer">Show fewer</button>' : ''}</div>` : '';
  /* one flight: its row, and under it the map and the rest about it once it is tapped */
  function flightHTML(T, r, now, here) {
    const on = AIRP.on === r.id, P = AIRP.pick, can = mayClose(r), id = esc(r.id);
    const acts = G.OPP() ? '' : P ? (can ? `<label class="arp-ck"><input type="checkbox" id="arp-ck-${id}" data-airf="pick" data-id="${id}"${P[r.id] ? ' checked' : ''}><span class="sr">Choose flight ${esc(r.no)} to ${esc(r.to)}</span></label>` : '') : r.k === 'air' || r.k === 'fleet' ? '<button type="button" class="linkish small" data-air="ventures">Ventures</button>'
      : AIRP.end === r.id ? `<button type="button" class="linkish small" data-air="close" data-id="${id}">Close it${r.k === 'pax' ? ` (−${AIR_RULES.gw} goodwill)` : ''}</button> <button type="button" class="linkish small" data-air="keep">Keep it</button>` : `<button type="button" class="linkish small" data-air="ask" data-id="${id}" aria-label="Close flight ${esc(r.no)}">Close…</button>`;
    const row = `<tr class="arp-fl${r.off ? ' off' : ''}${on ? ' on' : ''}${P && P[r.id] ? ' in' : ''}" data-air="show" data-id="${id}"><td class="arp-no"><button type="button" class="arp-nob" id="arp-f-${id}" data-air="show" data-id="${id}" aria-expanded="${on}" aria-label="Flight ${esc(r.no)}: ${on ? 'put its map away' : 'show it on a map'}">${esc(r.no)}</button></td><td><span class="arp-to">${flag(r.x || r.y || { n: S.nation })}<span>${esc(r.to)}${here && r.c !== undefined ? (r.x ? `<small>${nationLink(r.x.id, r.x.n.name, false)}</small>` : '') : `<small>${r.x ? `${nationLink(r.x.id, r.x.n.name, false)}, ` : ''}${r.k === 'fleet' ? 'hub in' : 'from'} ${esc(r.fr)}${r.x ? '' : esc(r.more || '')}</small>`}${r.by ? `<small>${esc(r.by)}</small>` : ''}</span></span></td><td>${esc(NAMES[r.k])}<small>${r.k === 'fleet' ? 'up to ' : ''}${esc(hexes(r.d))}</small></td><td>${esc(cap1(r.earn))}${r.note ? `<small>${esc(r.note)}</small>` : ''}</td><td data-l="Oil">${r.oil ? esc(fmtAmt(r.oil)) : '0'}</td><td data-l="After oil">${netHTML(r)}</td><td><span class="${r.off ? 'arp-bad' : r.wait ? 'arp-wait' : 'arp-ok'}">${esc(r.st)}</span></td><td>${acts}</td></tr>`;
    return row + (on ? `<tr class="arp-det"><td colspan="8">${detHTML(T, r, now)}</td></tr>` : '');
  }
  /* the flight tapped: the map with this one lit, and what the row has no room for */
  function detHTML(T, r, now) {
    const B = r.in ? r.in.q : hiList(T, now).find(q => q.r.id === r.id), A = B && B.A, who = r.x ? r.x.n.name : '', joint = r.k === 'air' || r.k === 'fleet', map = !(joint && r.off), L = [];
    if (r.in) L.push(`${who} flies it and pays the oil. It brings you ${fmtAmt(r.in.g)} goods a day and Tourism +${AIR_RULES.tour.in}.`);
    else if (r.off && joint) L.push('It does not fly now. What it waits for stands on the Ventures tab.');
    else if (r.held) L.push('The order it carries has not been answered yet. It flies once they accept; until then it keeps its gate and burns nothing.');
    else if (r.off) L.push('While it stands still it burns nothing and brings nothing, and it keeps its gate. It flies again by itself once it can.');
    else if (r.k === 'pax') L.push(`The Tourism of ${who} brings you ${fmtAmt(r.gain)} goods a day, and the visitors add Tourism +${r.tour}. They earn ${fmtAmt(airPax(T, B, mineAt(T), false, now))} by yours.`);
    else if (r.k === 'far') L.push(`Its visitors come for your own Tourism: ${fmtAmt(r.gain)} goods a day, and Tourism +${r.tour}.`);
    else if (r.k === 'deal') L.push('It flies past any blockade. What the deal is worth stands on the Trade page; here only the oil is counted.');
    else if (joint) L.push(`You share its oil and it takes no gate. It is raised or ended on the Ventures tab.`);
    else if (r.k === 'own') L.push(`A city makes ${pct(AIR_RULES.own)}% more while a route of your own flies there, once, however many do. The board puts it down to the first of them.`);
    if (r.link) L.push(`It links ${r.link} to the capital, and a city with a link is happier.`);
    if (r.loss) L.push(r.gain < 0.05 ? `It burns ${fmtAmt(r.oil)} oil a day and adds nothing. Close it, and your cities make as much as before.` : `It burns ${fmtAmt(-r.net)} more oil than the ${r.k === 'own' ? 'units' : 'goods'} it brings${r.tour ? `. Its Tourism +${r.tour} may still be worth that to you` : ''}.`);
    if (A && !r.in) L.push(`Opened ${away(Math.max(6e4, now - r.t))} ago. ${A.nm} has ${gatesSay(T, A).toLowerCase()}.`);
    return `<div class="arp-d">${map ? `<div class="arp-map${AIRP.cam ? ' is-near' : ''}"><canvas id="arp-cv" role="img" aria-label="Map of flight ${esc(r.no)}, from ${esc(r.fr)} to ${esc(r.to)}"></canvas>${zoomHTML()}</div>` : ''}<div class="arp-dt"><h3>${esc(r.fr)} to ${esc(r.to)}</h3>${L.map(t => `<p>${esc(t)}</p>`).join('')}<div class="arp-dg">${A && !r.in && !G.OPP() && freeOf(T, A) > 0 ? `<button type="button" class="linkish small" data-air="start" data-c="${A.c}">New route from ${esc(A.nm)}</button>` : ''}<button type="button" class="linkish small" data-air="world">All flights on the World map</button></div></div></div>`;
  }
  const hiList = (T, now) => mineAt(T) === undefined ? [] : airList(T, mineAt(T), now);
  const zoomHTML = () => `<div class="arp-zoom" role="group" aria-label="Zoom the map">${[['in', '+', 'Zoom in'], ['out', '−', 'Zoom out'], ['fit', 'Fit', 'Show all of it again']].map(([k, t, l]) => `<button type="button" data-air="zoom" data-k="${k}" aria-label="${l}">${t}</button>`).join('')}</div>`;
  const HEAD = '<thead><tr><th scope="col">Flight</th><th scope="col">To</th><th scope="col">Route</th><th scope="col">Brings</th><th scope="col">Oil a day</th><th scope="col">After oil</th><th scope="col">Status</th><th scope="col"><span class="sr">Change</span></th></tr></thead>';
  /* the flights of a city together: its gates, how many, and what they leave; those with a flight that stands still first */
  function groupsHTML(T, L, many, now) {
    const P = airPorts(T, now).at, m = new Map(), find = !!(AIRP.q || AIRP.kind); for (const r of L) { const k = r.c === undefined ? 'j' : r.c; if (!m.has(k)) m.set(k, []); m.get(k).push(r); }
    const all = [...m].map(([k, R]) => ({ k, R, nm: k === 'j' ? 'Joint routes and shared airlines' : R[0].fr, A: k === 'j' ? null : P.get(k), off: R.filter(r => r.off).length, loss: R.filter(r => r.loss).length })).sort((p, q) => (p.k === 'j') - (q.k === 'j') || (q.off > 0) - (p.off > 0) || p.nm.localeCompare(q.nm)), shown = room(all);
    const one = g => { const open = AIRP.og && AIRP.og[g.k] !== undefined ? AIRP.og[g.k] : find || !many || g.R.some(r => r.id === AIRP.on), N = g.R.filter(r => r.net !== undefined), v = N.reduce((a, r) => a + r.net, 0);
      return `<tbody><tr class="arp-grp"><th colspan="8" scope="rowgroup"><button type="button" id="arp-g-${g.k}" data-air="grp" data-k="${g.k}" aria-expanded="${open}"><i class="arp-ch" aria-hidden="true"></i><b>${esc(g.nm)}</b>${g.A && g.A.hi === mineAt(T) ? gatesPic(T, g.A) : ''}<span>${g.R.length} ${g.R.length === 1 ? 'flight' : 'flights'}</span>${g.off ? `<span class="arp-bad">${g.off} grounded</span>` : ''}${g.loss ? `<span class="arp-bad">${g.loss} ${g.loss === 1 ? 'burns' : 'burn'} more than ${g.loss === 1 ? 'it brings' : 'they bring'}</span>` : ''}${N.length ? `<em>${esc(signed(v))} a day after oil</em>` : ''}</button></th></tr>${open ? g.R.map(r => flightHTML(T, r, now, true)).join('') : ''}</tbody>`; };
    const html = shown.map(one).join(''); return { html, all, shown, open: html.includes('arp-fl') };
  }
  const grouped = (all, by) => (by || 'city') === 'city' && all.length > FEW && new Set(all.map(r => r.c)).size > 1;
  /* to find, sort and close: once there are more than a few */
  function toolsHTML(all) {
    if (all.length <= FEW && !AIRP.pick) return ''; const by = AIRP.by || 'city', grp = grouped(all, by), opts = (L, v) => L.map(([k, t]) => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(t)}</option>`).join('');
    const kinds = KINDS_OF.filter(([k]) => !k || k === AIRP.kind || all.some(r => isKind(r, k))).map(([k, t]) => [k, k ? `${t} (${all.filter(r => isKind(r, k)).length})` : t]);
    return `<div class="arp-tools"><label><span class="sr">Find a flight</span><input class="input" type="search" id="arp-q" data-airf="q" value="${esc(AIRP.q || '')}" placeholder="Find a city, a nation or a flight" autocomplete="off"></label><label><span class="sr">Which flights</span><select class="input" id="arp-kind" data-airf="kind">${opts(kinds, AIRP.kind || '')}</select></label><label><span class="sr">Their order</span><select class="input" id="arp-by" data-airf="by">${opts(ORDERS, by)}</select></label><span>${grp ? '<button type="button" class="linkish small" data-air="unfold">Open all</button><button type="button" class="linkish small" data-air="fold">Fold all</button>' : ''}${!AIRP.pick && all.filter(mayClose).length > 1 ? '<button type="button" class="linkish small" data-air="several">Close several…</button>' : ''}</span></div>`;
  }
  /* the flights chosen to be closed together: what that does, asked once more before it is done */
  function pickedHTML(T, all, L, now) {
    const P = AIRP.pick; if (!P) return ''; const C = all.filter(r => P[r.id] && mayClose(r)), n = C.length, can = L.filter(mayClose), bad = can.filter(r => r.loss), gw = C.filter(r => r.k === 'pax').length * AIR_RULES.gw, cost = closeCosts(T, now, all, C), oil = C.reduce((a, r) => a + (r.oil || 0), 0), fl = n === 1 ? 'flight' : 'flights';
    const what = n ? `${n} ${fl} chosen. Closing ${n === 1 ? 'it' : 'them'} frees ${n === 1 ? 'a gate' : `${n} gates`} and saves ${fmtAmt(oil)} oil a day. You lose ${list([cost.units >= 0.05 ? `${fmtAmt(cost.units)} units a day` : '', cost.tour >= 0.05 ? `${fmtAmt(cost.tour)} Tourism` : '', gw ? `${gw} goodwill` : ''].filter(Boolean)) || 'nothing'}${C.some(r => r.k === 'deal') ? ', and deals go by land and sea again' : ''}.` : 'Choose the flights to close.';
    return `<div class="arp-picked" id="arp-picked"><p role="status">${esc(what)}</p><div>${AIRP.sure && n ? `<button type="button" class="btn small-btn" id="arp-sure" data-air="close-many">Yes, close ${n} ${fl}</button><button type="button" class="linkish small" data-air="unsure">Keep them</button>` : `<button type="button" class="btn small-btn" id="arp-sure" data-air="sure"${n ? '' : ' disabled'}>Close ${n || ''} ${n ? fl : 'flights'}…</button>${bad.length && bad.some(r => !P[r.id]) ? `<button type="button" class="linkish small" data-air="pick-bad">Choose the ${bad.length} that ${bad.length === 1 ? 'burns' : 'burn'} more than ${bad.length === 1 ? 'it brings' : 'they bring'}</button>` : ''}${can.some(r => !P[r.id]) ? `<button type="button" class="linkish small" data-air="pick-all">Choose all ${can.length}${can.length < all.filter(mayClose).length ? ' found' : ''}</button>` : ''}<button type="button" class="linkish small" data-air="several-no">Stop choosing</button>`}</div></div>`;
  }
  /* the passenger routes others fly here, as rows of the board */
  const inRows = (T, now) => { const hi = mineAt(T); return hi === undefined ? [] : airIncoming(T, hi, now).map(o => { const x = T.list[o.i]; return { id: o.q.r.id, in: o, no: flightNo(x.n, o.q.r.id), x, k: 'pax', fr: o.q.A.nm, to: o.q.B.nm, d: o.q.d, t: o.q.r.t }; }); };
  function arriveHTML(T, r, now) {
    const o = r.in, on = AIRP.on === r.id, id = esc(r.id), w = delay(o.q.r, now), t = airPaxOf(T, o.q, o.i, now).toll;
    return `<tr class="arp-fl${on ? ' on' : ''}" data-air="show" data-id="${id}"><td class="arp-no"><button type="button" class="arp-nob" id="arp-f-${id}" data-air="show" data-id="${id}" aria-expanded="${on}" aria-label="Flight ${esc(r.no)}: ${on ? 'put its map away' : 'show it on a map'}">${esc(r.no)}</button></td><td><span class="arp-to">${flag(r.x)}<span>${esc(r.fr)}<small>${nationLink(r.x.id, r.x.n.name, false)}, to ${esc(r.to)}</small><small class="arp-by">${airLogo(r.x.n, 18, 'in' + o.i)}${esc(airlineOf(r.x.n).n)}</small></span></span></td><td data-l="Distance">${esc(hexes(r.d))}</td><td>${w ? `<span class="arp-wait">${esc(w)}</span><br>` : ''}<span class="arp-ok">+${esc(fmtAmt(o.g))} goods a day</span>${t > 0.05 ? `<small class="arp-by">${esc(fmtAmt(t))} of it your landing fee</small>` : ''}</td></tr>${on ? `<tr class="arp-det"><td colspan="4">${detHTML(T, r, now)}</td></tr>` : ''}`;
  }
  function boardHTML(T, R, now) {
    const inn = inRows(T, now), me = airlineOf(S.nation), side = AIRP.side === 'in' ? 'in' : 'out';
    const head = `<div class="arp-bh"><h2>${airLogo(S.nation, 30, 'bd')}${esc(me.n)}</h2><div class="arp-side" role="group" aria-label="Which flights the board shows">${[['out', 'Departures', R.length], ['in', 'Arrivals', inn.length]].map(([k, t, n]) => `<button type="button" data-air="side" data-k="${k}" aria-pressed="${side === k}">${t} <i>${fmt0(n)}</i></button>`).join('')}</div></div>`;
    let body = '';
    if (side === 'in') {
      const L = room(inn); body = inn.length ? `<p class="arp-say">They bring you ${esc(fmtAmt(inn.reduce((a, r) => a + r.in.g, 0)))} goods a day, and cost you nothing${inn.length >= AIR_RULES.guests ? `. Only the best ${AIR_RULES.guests} count, and only those stand here` : ''}.</p><table class="arp-in"><thead><tr><th scope="col">Flight</th><th scope="col">From</th><th scope="col">Distance</th><th scope="col">Brings you</th></tr></thead><tbody>${L.map(r => arriveHTML(T, r, now)).join('')}</tbody></table>${moreHTML(inn, L, 'flights')}` : '<p class="arp-none">Nobody flies here yet. The passenger routes of other nations to your Airports will stand here; your Tourism draws them.</p>';
    } else if (!R.length) body = `<p class="arp-none">No flights yet. <button type="button" class="linkish" data-air="pg" data-k="new">Choose where to fly</button></p>`;
    else {
      const few = R.length <= FEW && !AIRP.pick; if (few) { AIRP.q = ''; AIRP.kind = ''; } const L = sought(R), by = AIRP.by || 'city', v = r => r.net === undefined ? null : r.net, last = (p, q) => (v(p) === null) - (v(q) === null);
      if (by === 'loss') L.sort((p, q) => last(p, q) || v(p) - v(q)); else if (by === 'gain') L.sort((p, q) => last(p, q) || v(q) - v(p)); else if (by === 'far') L.sort((p, q) => q.d - p.d);
      const grp = grouped(R, by), g = grp ? groupsHTML(T, L, R.length > FEW * 2, now) : null, F = grp ? null : room(L);
      body = `${toolsHTML(R)}${L.length ? `<table class="arp-out${grp && !g.open ? ' shut' : ''}">${HEAD}${grp ? g.html : `<tbody>${F.map(r => flightHTML(T, r, now)).join('')}</tbody>`}</table>${grp ? moreHTML(g.all, g.shown, 'cities') : moreHTML(L, F, 'flights')}` : '<p class="arp-none">No flight is like that. <button type="button" class="linkish" data-air="unfind">Show all flights</button></p>'}${pickedHTML(T, R, L, now)}`;
    }
    return `<section class="arp-board" aria-label="Departures and arrivals">${head}${body}</section>`;
  }
  /* ── what needs the player, above everything else: each with the way to it ── */
  function needHTML(T, R, mine, now, first) {
    if (G.OPP() || !mine.length) return ''; const off = R.filter(r => r.off && r.own).length, bad = R.filter(r => r.loss).length, free = mine.reduce((a, A) => a + Math.max(0, freeOf(T, A)), 0), L = [];
    if (off) L.push([`${off} ${off === 1 ? 'flight is' : 'flights are'} grounded`, 'Show', 'data-air="need" data-k="off"']);
    if (bad) L.push([`${bad} ${bad === 1 ? 'flight burns more than it brings' : 'flights burn more than they bring'}`, 'Show', 'data-air="need" data-k="loss"']);
    /* a gate free is only worth a word when a route stands ready that pays for its oil */
    const o = free && !first ? best(T, now).find(o => !whyNot(T, o.k, o.W, o.B, o.k === 'deal' ? airDeals(airPorts(T, now)).get(o.id) : null, now, true)) : null;
    if (o) L.push([`${free} ${free === 1 ? 'gate is' : 'gates are'} free. ${o.B.nm} would bring the most: ${o.get} a day`, 'See the route', `data-air="tip" data-a="${o.W.A.c}" data-b="${o.B.c}" data-id="${esc(o.id)}"`]);
    return L.length ? `<ul class="arp-need" id="arp-need" aria-label="What needs you">${L.map(([t, b, d]) => `<li><span>${esc(t)}</span><button type="button" class="linkish" ${d}>${b}</button></li>`).join('')}</ul>` : '';
  }

  /* ── the bar above the map: from, to, what it comes to, and the button ── */
  /* the route the bar is about: {B, own, x, D (the deal it would carry), k, W (its start)}, or null. To another nation that is
     the deal the page was opened for, else passengers, else a deal that nobody flies yet */
  function route(T, now) {
    const P = airPorts(T, now), B = AIRP.to == null ? null : P.at.get(AIRP.to); if (!B) return null;
    const own = B.hi === mineAt(T), x = T.list[B.hi], L = S.nation.air || []; let D = null;
    const deals = own ? [] : [...airDeals(P).values()].filter(D => D.a === myId() && D.b === x.id || D.b === myId() && D.a === x.id), sent = deals.length ? airByDeal(T, now) : null;
    if (!own) { D = deals.find(D => D.id === AIRP.d) || null; if (!D && L.some(r => r.k === 'pax' && r.to === x.id)) D = deals.find(D => !sent.has(D.id)) || null; }
    return { B, own, x, deals, D, k: own ? 'own' : D ? 'deal' : 'pax', W: from(T, B, D) };
  }
  /* one way to fly route Q: {t its name, d what it does, note the same without what the bar's figures say, sum [[label, words]],
     why it cannot be opened, btn} */
  function wayOf(T, Q, k, D, now) {
    const { B, W, own, x } = Q, hi = mineAt(T), fee = costText(airPrice(own ? '' : x.id)), rd = W && !own ? airRound(T, hi, W.A.c, B.c).n : 0, oil = W ? airOil(W.d + rd, W.A) : 0, toll = own || hi === undefined ? 0 : airToll(T, hi, B.hi), why = whyNot(T, k, W, B, D, now), btn = `Open for ${fee}`;
    if (k === 'own') {
      const o = W ? ownAdds(T, W.A.c, B.c) : { add: {} }, top = Object.entries(o.add).filter(([, v]) => v >= 0.05).sort((p, q) => q[1] - p[1]), have = W ? [W.A, B].filter(A => { const c = memo(T).C.byCell.get(A.c); return c && c.airK; }).map(A => A.nm) : [];
      return { t: 'A route of your own', note: `${have.length > 1 ? `Both cities already make ${pct(AIR_RULES.own)}% more by air.` : have.length ? `The other city makes ${pct(AIR_RULES.own)}% more; ${have[0]} already does.` : `Both cities make ${pct(AIR_RULES.own)}% more.`} Linked by air to the capital, a city is happier.`, sum: [['Brings a day', top.length ? list(top.slice(0, 2).map(([r, v]) => `+${fmtAmt(v)} ${resName(r)}`)) + (top.length > 2 ? ' and more' : '') : 'No more output'], ['Burns a day', `${fmtAmt(oil)} oil`]], why, btn };
    }
    if (k === 'deal') {
      const c = W ? airCargo(D.ag[1] + D.bg[1], W.A) : 0, w = `Your deal, ${dealWords(D, myId())} a day, flies past any blockade${W && airIs(W.A, 'freight') ? ` and delivers ${pct(W.A.ln === 'hub' ? AIR_RULES.hub : AIR_RULES.cargo)}% more` : ''}`, by = `${fmtAmt(oil)} for the distance and ${fmtAmt(c)} for the cargo`;
      return { t: 'Trade by air', d: `${w}${W ? `, for ${fmtAmt(oil + c)} oil a day: ${by}` : ''}.`, note: `${w}. The oil is ${by}.`, sum: [['Carries a day', dealWords(D, myId())], ['Burns a day', `${fmtAmt(oil + c)} oil`]], why, btn };
    }
    const q = W && { A: W.A, B, j: B.hi, r: { k: 'pax' } }, me = q ? fmtAmt(airPax(T, q, hi, true)) : '', they = q ? `they earn ${fmtAmt(airPax(T, q, hi, false))} ${toll ? `by yours and by their landing fee of ${pct(toll)}%, already off your part` : 'by yours'}` : '', more = `+${AIR_RULES.gw} goodwill with them.`;
    const rest = q ? `${tourWords(W.A)}.${airToDest(T, q, now) ? ` ${B.nm} is the destination of the week: twice the visitors until Monday, already counted.` : ''}` : '';
    return { t: 'Passenger route', d: `${q ? `You earn ${me} goods a day by their Tourism and ${they}, for ${fmtAmt(oil)} oil a day. ${rest}` : 'Both of you earn goods and Tourism from the visitors.'} ${more}`, note: q ? `You earn by their Tourism, and ${they}. ${rest} ${more}` : '', sum: [['Brings a day', `+${me} goods`], ['Burns a day', `${fmtAmt(oil)} oil`]], why, btn };
  }
  /* a start that could fly this route now, where the one it has cannot, for want of a gate or of reach: the same route from
     its other end, or another city of the nation. {fr, to, t (words), b (the button)}, or null. It is only offered: the
     start changes when the player says so */
  function otherStart(T, Q, now) {
    const { B, W, own, k, D } = Q; if (!W || W.in && W.free > 0 || G.OPP()) return null;
    const can = (V, C) => V && V.in && V.free > 0 && !whyNot(T, k, V, C, D, now, true);
    if (own && W.in) { const V = startOf(T, B, W.A); if (can(V, W.A)) return { fr: B.c, to: W.A.c, t: `${B.nm} has ${gatesSay(T, B)}, so the same route can start there.`, b: `Start in ${B.nm}` }; }
    const V = auto(T, B, D); return V && V.A.c !== W.A.c && can(V, B) ? { fr: V.A.c, to: B.c, t: `${V.A.nm} can fly there: ${hexes(V.d)}, ${gatesSay(T, V.A)}.`, b: `Start in ${V.A.nm}` } : null;
  }
  function barHTML(T, now) {
    const mine = minePorts(T); if (!mine.length) return '';
    const Q = route(T, now), one = mine.length === 1 ? mine[0] : null, A = one || mine.find(A => A.c === AIRP.fr) || null, W = Q && Q.W, sorted = mine.slice().sort((p, q) => (freeOf(T, q) > 0) - (freeOf(T, p) > 0) || p.nm.localeCompare(q.nm));
    const opts = sorted.filter(P => !Q || P.c !== Q.B.c).map(P => `<option value="${P.c}"${A && P.c === A.c ? ' selected' : ''}>${esc(`${P.nm}: ${gatesSay(T, P).toLowerCase()}`)}</option>`).join('');
    const start = one && !(Q && Q.own) ? `<div class="arp-end"><span><b>${esc(one.nm)}</b><small>${esc(gatesSay(T, one))}</small></span></div>` : `<select class="input" id="arp-from" data-airf="from" aria-labelledby="arp-from-l"><option value="">${esc(A ? 'Choose the start for me' : W ? `${W.A.nm}, chosen for you` : 'Choose a city')}</option>${opts}</select>`;
    const to = Q ? `<div class="arp-end">${flag(Q.x)}<span><b>${esc(Q.B.nm)}</b>${Q.own ? '' : `<small>${esc(Q.x.n.name)}</small>`}</span><button type="button" class="arp-x" data-air="to-no" aria-label="Choose another place to fly to">×</button></div>` : `<div class="arp-end arp-open">${A ? 'Choose it on the map or in the list' : 'Any Airport on the map or in the list'}</div>`;
    let body = '';
    if (Q) {
      const w = wayOf(T, Q, Q.k, Q.D, now), o = otherStart(T, Q, now), rd = W && !Q.own ? airRound(T, mineAt(T), W.A.c, Q.B.c) : { n: 0 }, more = Q.own ? 0 : 1;
      const say = !W ? '' : !A && W.in ? `${W.A.nm} leaves you the most after oil. ` : '';
      body = `${W ? `<dl class="arp-sum"><div><dt>Distance</dt><dd>${esc(hexes(W.d))}</dd></div>${w.sum.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}<div><dt>Gates in ${esc(W.A.nm)}</dt><dd>${esc(gatesSay(T, W.A).replace('No gate free', 'None free').replace(/ gates? free$/, ' free'))} ${gatesPic(T, W.A)}</dd></div></dl>` : ''}
      <p class="arp-note">${esc(say + w.note)}${rd.n ? ` ${esc(`The flight goes round the closed airspace of ${list(rd.by.map(i => T.list[i].n.name))} and burns oil for ${hexes(rd.n)} more.`)}` : ''}${!Q.own && airSkies(myId(), Q.x.id) ? ' Your open skies treaty halves the price of a route.' : ''}</p>
      ${w.why ? `<p class="arp-why">${esc(w.why)}${o ? ` ${esc(o.t)}` : ''}</p>` : ''}
      <div class="arp-go"><button type="button" class="btn" data-air="open" data-k="${Q.k}"${Q.D ? ` data-id="${esc(Q.D.id)}"` : ''}${w.why || JV.busy ? ' disabled' : ''}>${esc(w.btn.replace('Open', { own: 'Open this route', deal: 'Send this deal by air', pax: 'Open the passenger route' }[Q.k]))}</button>${o ? `<button type="button" class="btn ghost" data-air="swap" data-a="${o.fr}" data-b="${o.to}">${esc(o.b)}</button>` : ''}${more ? '<button type="button" class="linkish" data-air="ways">Other ways to fly there</button>' : ''}</div>`;
    } else {
      const f = A ? freeOf(T, A) : mine.reduce((a, P) => a + Math.max(0, freeOf(T, P)), 0);
      body = `<p class="arp-note">${esc(A && f <= 0 ? `Every gate in ${A.nm} is taken. Close one of its routes, or start in a city with a gate free. Joint air routes need no gate.` : A ? `The route starts in ${A.nm} and takes one of its gates. Landing takes none.` : 'First the city your route starts from, then where it flies. It takes a gate where it starts; landing takes none.')}</p>`;
    }
    const swap = Q && Q.own && W ? `<button type="button" class="arp-swap" data-air="swap" data-a="${Q.B.c}" data-b="${W.A.c}" aria-label="Turn the route round: start in ${esc(Q.B.nm)}">⇄</button>` : '<span class="arp-swap" aria-hidden="true">→</span>';
    return `<section class="arp-bar" id="arp-bar" aria-label="A new route"><div class="arp-ends${Q && Q.own ? ' two' : ''}"><div class="arp-f"><span class="arp-l" id="arp-from-l">From</span>${start}</div>${swap}<div class="arp-f"><span class="arp-l">To</span>${to}</div></div>${body}</section>`;
  }

  /* ── the other ways to fly to the nation chosen, under the map ── */
  function pickHTML(T, now) {
    const Q = route(T, now), hi = mineAt(T), mine = minePorts(T); if (!Q || Q.own) return '';
    const { B, W, x, deals } = Q;
    const opt = (t, d, k, why, btn, extra) => `<li><b>${esc(t)}</b><p>${d}</p>${why ? `<p class="hint">${esc(why)}</p>` : ''}<button type="button" class="btn small-btn" data-air="${k === 'air' ? 'joint' : 'open'}" data-k="${k}"${extra || ''}${why || JV.busy ? ' disabled' : ''}>${esc(btn)}</button></li>`;
    const way = (k, D) => { const w = wayOf(T, Q, k, D, now); return opt(w.t, esc(w.d || w.note), k, w.why, w.btn, D ? ` data-id="${esc(D.id)}"` : ''); };
    const L = [];
    /* what the bar above offers is not said again, but where there is no bar: a nation without an Airport */
    if (Q.k !== 'pax' || !mine.length) L.push(way('pax', null));
    for (const D of deals.slice().sort((p, q) => (q.id === AIRP.d) - (p.id === AIRP.d))) if (!Q.D || D.id !== Q.D.id || !mine.length) L.push(way('deal', D));
    const no = atWar(myId(), x.id) || sxEmb(myId(), x.id) || sxEmb(x.id, myId()) || airShutPair(myId(), x.id) || G.OPP();
    L.push(`<li><b>${deals.length ? 'Another order' : 'An order'} by air</b><p>Up to ${fmt0(AIR_RULES.order)} a day of each side, where land and sea carry ${AIR_RULES.land}. You pay 1 oil a day for every ${W ? fmt0(1 / airCargo(1, W.A)) : AIR_RULES.unit} units on board. The flight opens with your offer.</p><button type="button" class="btn ghost small-btn" data-air="order" data-id="${esc(x.id)}"${no || !W || !W.in ? ' disabled' : ''}>Write the order</button></li>`);
    JV.air = W ? { a: W.A.c, b: B.c } : null; const site = W ? jvSite(T, 'air', hi, B.hi) : { why: 'You need a finished Airport first.' };
    L.push(opt('Joint air route', `A joint venture: ${esc(jvGives('air'))}. It takes no gate, and you share its oil. You have ${jvHeld(myId(), now, 'air')} of ${JV_RULES.airMax}.</p><p class="arp-half">Each side pays <span class="jv-cost">${jvCostHTML('air')}</span>`, 'air', jvWhyNot(x.id, 'air', T, now, site), JV.busy ? 'On its way…' : 'Propose and pay my half'));
    const al = AIRP.al, on = al.st.includes(B.c), full = al.st.length >= JV_RULES.line.max - 1, why = !W ? 'You need a finished Airport first.' : B.fi !== B.hi ? 'Its Airport stands in a city it took: it cannot be a station.' : !on && full ? `An airline has at most ${JV_RULES.line.max} members.` : '';
    L.push(`<li><b>Shared airline</b><p>${JV_RULES.line.min} to ${JV_RULES.line.max} nations, one name and one hub at an Airport of yours: ${esc(jvGives('air', 1, 4))} (with four members).</p>${why ? `<p class="hint">${esc(why)}</p>` : ''}<button type="button" class="btn small-btn${on ? ' ghost' : ''}" data-air="${on ? 'st-del' : 'st-add'}" data-c="${B.c}"${why || G.OPP() ? ' disabled' : ''}>${on ? 'Take it off the airline' : 'Add as a station'}</button></li>`);
    return `<section class="arp-pick" id="arp-pick"><h3 tabindex="-1">${esc(mine.length ? `Other ways to fly to ${B.nm}` : `${B.nm}, ${x.n.name}`)}</h3><p class="hint">${W ? `${esc(x.n.name)}, ${esc(hexes(W.d))} from your Airport in ${esc(W.A.nm)}.` : 'You have no finished Airport.'}</p><ul class="arp-opts">${L.join('')}</ul></section>`;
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
  const farFrom = T => { const L = (airPorts(T).of.get(mineAt(T)) || []).filter(A => A.t >= 3).map(A => ({ A, free: freeOf(T, A) })); return L.sort((p, q) => (q.A.c === AIRP.fr) - (p.A.c === AIRP.fr) || (q.free > 0) - (p.free > 0) || (q.A.ln === 'grand') - (p.A.ln === 'grand') || p.A.c - q.A.c)[0] || null; };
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
    if (W.free <= 0) return W.A.c === AIRP.fr ? `Every gate of the Airport in ${W.A.nm} is taken. Close one of its routes, or choose another start above.` : 'Every gate of your Airports of tier III and IV is taken. Close a route first.';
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

  /* ── the list beside the map, and what the map shows with it ── */
  /* which Airports the list names: one's own cities, to choose a start from, until there is one; then the other nations' */
  const tabOf = T => minePorts(T).length < 2 ? 'out' : AIRP.tab || (AIRP.fr == null && AIRP.to == null ? 'own' : 'out');
  /* the map goes with the list: close to one's own cities, so that their gates can be read, or as far as they fly; or the
     whole region, for as long as that is asked for */
  const viewOf = T => AIRP.v === 'all' ? 'all' : tabOf(T) === 'own' ? 'mine' : 'reach';
  /* every Airport a flight could go to: the chosen start itself stands among them, as the list names it too */
  function others(T, now) {
    const P = airPorts(T, now), hi = mineAt(T), out = [];
    for (const B of P.at.values()) { const W = from(T, B); if (B.hi === hi && !W) continue; out.push({ B, W, own: B.hi === hi, x: T.list[B.hi], in: !!(W && W.in), gap: W ? W.d - airReach(W.A, B) : 1e9 }); }
    return out.sort((p, q) => (q.in - p.in) || (p.in ? p.W.d - q.W.d : p.gap - q.gap));
  }
  /* beside the map: the nation's own cities with their gates, those with one free first, and the other nations' Airports.
     It opens on the cities, to choose a start from, and goes on to where that could fly; the two buttons change it */
  function listHTML(all, T, now) {
    const hi = mineAt(T), mine = minePorts(T), fly = new Set(), dest = (airDest(T, undefined, now) || {}).c, fr = AIRP.fr, A = fr == null ? null : mine.find(A => A.c === fr); if (hi !== undefined) { for (const q of airList(T, hi, now)) if (q.r.k !== 'own') fly.add(q.r.b); for (const o of airJoint(T, myId(), now)) fly.add(o.A.hi === hi ? o.B.c : o.A.c); }
    const two = mine.length > 1, tab = tabOf(T), L = all.filter(o => o.own === (tab === 'own'));
    const tabs = two ? `<div class="arp-tabs" role="group" aria-label="Which Airports the list names">${[['own', 'Your cities', mine.length], ['out', 'Other nations', all.filter(o => !o.own && o.in).length]].map(([k, t, n]) => `<button type="button" data-air="tab" data-k="${k}" aria-pressed="${tab === k}">${t} <i>${fmt0(n)}</i></button>`).join('')}</div>` : '';
    const row = (o, on, small, end) => `<li><button type="button" data-air="pick" data-c="${o.B.c}" aria-pressed="${on}">${flag(o.x)}<span><b>${esc(o.own ? o.B.nm : o.x.n.name)}</b><small${o.own ? ' class="arp-own"' : ''}>${small}</small></span>${end}</button></li>`;
    if (tab === 'own') {
      const own = L.sort((p, q) => (freeOf(T, q.B) > 0) - (freeOf(T, p.B) > 0) || p.B.nm.localeCompare(q.B.nm));
      return `<div>${tabs}<div class="arp-lh"><p class="lbl">${A ? `From ${esc(A.nm)}, or to` : 'Choose where to start'}</p></div><ul class="arp-list" aria-label="Your Airports and their gates">${own.map(o => { const is = o.B.c === fr, free = freeOf(T, o.B) > 0; return row(o, is || AIRP.to === o.B.c, `<span class="${free ? 'arp-free' : 'arp-full'}">${gatesSay(T, o.B)}</span>${is || !A ? '' : o.in ? `, ${esc(hexes(o.W.d))}` : `, ${esc(hexes(o.gap))} too far`}`, `${is ? '<em>Start</em>' : A && flown(fr, o.B.c) ? '<em>You fly here</em>' : ''}${gatesPic(T, o.B)}`); }).join('')}</ul></div>`;
    }
    const pays = o => o.W ? airPax(T, { A: o.W.A, B: o.B, j: o.B.hi, r: { k: 'pax' } }, hi, true) : 0;
    const li = o => row(o, AIRP.to === o.B.c, o.in ? `${esc(hexes(o.W.d))}, ${esc(fmtAmt(o.g))} goods a day` : o.W ? `${esc(hexes(o.gap))} too far` : 'You have no Airport', `${fly.has(o.B.c) ? '<em>You fly here</em>' : ''}${dest === o.B.c ? '<em>This week</em>' : ''}${airShutPair(myId(), o.x.id) ? '<em class="no">Closed</em>' : ''}`);
    const near = L.filter(o => o.in).map(o => ({ ...o, g: pays(o) })), far = L.filter(o => !o.in).slice(0, 8); if (AIRP.sort === 'pays') near.sort((p, q) => q.g - p.g || p.W.d - q.W.d);
    const ord = near.length > 5 ? `<label><span class="sr">Order of the list</span><select class="input" data-airf="sort"><option value="near">Nearest first</option><option value="pays"${AIRP.sort === 'pays' ? ' selected' : ''}>Most goods first</option></select></label>` : '';
    return `<div>${tabs}<div class="arp-lh"><p class="lbl">${near.length} within reach${A ? ` of ${esc(A.nm)}` : ''}</p>${ord}</div><ul class="arp-list" aria-label="Airports you can fly to">${near.map(li).join('')}${far.map(li).join('') || (near.length ? '' : '<li><p class="hint" style="padding:12px">No other Airport in the region yet.</p></li>')}</ul></div>`;
  }

  /* what the map's lines and rings are: only those drawn on it now */
  function keyHTML(T, now) {
    const hi = mineAt(T); if (hi === undefined) return ''; const L = airList(T, hi, now), inn = airIncoming(T, hi, now), J = airJoint(T, myId(), now), has = k => L.some(q => q.r.k === k), out = [];
    if (has('pax') || inn.length || has('far')) out.push(['stamp', has('far') ? 'Passengers and long haul' : 'Passengers']); if (has('deal')) out.push(['ink', 'Trade by air']); if (has('own')) out.push(['accent', 'Your own route']); if (J.length) out.push(['down', 'Joint routes and shared airlines']);
    if (L.some(q => q.st || airStorm(q.r, now)) || J.some(o => airStorm({ a: o.A.c, b: o.B.c }, now))) out.push(['ink-2', 'Delayed or grounded', 1]);
    const mine = minePorts(T), A = mine.find(A => A.c === AIRP.fr); if (viewOf(T) !== 'mine' && (A ? A.range !== Infinity : mine.some(A => A.range !== Infinity))) out.push(['accent', A ? `How far ${A.nm} reaches` : 'How far your Airports reach', 1]);
    const gates = mine.length ? '<li><b class="arp-gates" aria-hidden="true"><i></i></b>Gate free</li><li><b class="arp-gates" aria-hidden="true"><i class="on"></i></b>Gate taken</li>' : '';
    return out.length || gates ? `<ul class="arp-key" aria-label="What the map shows">${out.map(([c, t, d]) => `<li><i style="border-color:var(--${c})"${d ? ' class="d"' : ''}></i>${esc(t)}</li>`).join('')}${gates}<li class="arp-how">Drag to move, Ctrl and scroll to zoom</li></ul>` : '';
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
      const rec = cityList(n).find(c => c.c === A.c), b = rec && (rec.b || []).find(b => b.k === 'airport'), e = b ? cxBldExtras(b) : {}, line = A.t >= 2 ? BTIER.airport[Math.min(4, A.t)].lines[A.ln].n : 'Airport';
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
      return `<li><h3>${esc(A.nm)}</h3><p><b>${esc(line)}</b>, tier ${TIER_ROMAN[A.t]}${A.u ? `, ${A.u} of ${CX_UG_MAX} upgrades` : ''}</p>${cxUgBar(A.u, wip ? wip.u : 0)}<p>Reaches ${A.range === Infinity ? 'the whole region' : esc(hexes(A.range))}. ${gatesSay(T, A)} ${gatesPic(T, A)}</p>${next ? `<p class="hint">${esc(next)}</p>` : ''}${U ? upsHTML(U, A.c, held) : ''}<div class="arp-do">${G.OPP() ? '' : `<button type="button" class="btn ghost small-btn" data-air="start" data-c="${A.c}" aria-label="New route from ${esc(A.nm)}"${freeOf(T, A) > 0 ? '' : ' disabled'}>New route</button>`}${own ? `<button type="button" class="btn ghost small-btn" data-act="tier-city" data-id="${esc(rec.id)}" data-k="airport">Open in Cities</button>` : ''}</div></li>`;
    });
    for (const c of cityList(n)) for (const b of c.b || []) if (b && b.k === 'airport' && b.d > now) cards.push(`<li><h3>${esc(cityLabel(n, c))}</h3><p>An Airport is being built here, ready in ${esc(fmtDur(b.d - now))}. It will reach ${esc(hexes(AIR_RULES.range[1]))}.</p></li>`);
    return cards.length ? `<section class="section"><h2 class="h2">Your Airports</h2><ul class="arp-ports">${cards.join('')}</ul></section>` : '';
  }

  /* ── the page in tabs (1 January 2027) ── */
  /* the tab shown (AIRP.pg): the flights, a new route, the Airports, or the airline with its airspace and rank. Without an
     Airport or a flight there are none: the page is the map, and how to get an Airport. '' then */
  const PAGES = [['fly', 'Flights'], ['new', 'New route'], ['ports', 'Airports'], ['line', 'Airline']];
  const pgOf = T => !minePorts(T).length && !(S.nation.air || []).length && !jvHeld(myId(), Date.now(), 'air') ? '' : PAGES.some(([k]) => k === AIRP.pg) ? AIRP.pg : 'fly';
  const tabsHTML = (pg, flights, ports) => `<div class="gv-tabs arp-pg" role="tablist" aria-label="Air routes">${PAGES.map(([k, l]) => `<button type="button" role="tab" id="arp-t-${k}" class="gv-tab${k === pg ? ' on' : ''}" data-air="pg" data-k="${k}" aria-selected="${k === pg}"${k === pg ? ' aria-controls="arp-p"' : ''} tabindex="${k === pg ? 0 : -1}">${l}${k === 'fly' || k === 'ports' ? `<span class="gv-tab-n">${fmt0(k === 'fly' ? flights : ports)}</span>` : ''}</button>`).join('')}</div>`;
  function toPage(k, keep) { AIRP.pg = k; AIRP.end = ''; AIRP.pick = null; AIRP.sure = 0; AIRP.cam = null; if (!keep) { AIRP.m = ''; JV.msg = ''; } }
  /* on a phone the map and the list stand under the bar, which is off the screen by then: a short copy of it stays above the
     menu (dockSee hides it while the bar itself is in sight) */
  function dockHTML(T, now) {
    const Q = route(T, now), mine = minePorts(T), A = mine.length === 1 ? mine[0] : mine.find(A => A.c === AIRP.fr); if (!mine.length || !Q && !A) return '';
    const w = Q ? wayOf(T, Q, Q.k, Q.D, now) : null, from = Q ? Q.W ? Q.W.A.nm : '' : A.nm;
    return `<div class="arp-dock" id="arp-dock"><div><b>${esc(from)}${Q ? ` → ${esc(Q.B.nm)}` : ''}</b><small>${esc(w ? w.why || w.sum.map(([, v]) => v).join(', ') : 'Choose where to fly')}</small></div>${Q && !w.why ? `<button type="button" class="btn small-btn" data-air="open" data-k="${Q.k}"${Q.D ? ` data-id="${esc(Q.D.id)}"` : ''}${JV.busy ? ' disabled' : ''}>Open</button>` : `<button type="button" class="btn ghost small-btn" data-air="to-bar">${Q ? 'See why' : 'Change'}</button>`}</div>`;
  }
  function dockSee() { const d = document.getElementById('arp-dock'), b = document.getElementById('arp-bar'); if (d && b) d.classList.toggle('up', b.getBoundingClientRect().bottom < 90); }

  function view(now) {
    const n = S.nation, T = territory(), hi = mineAt(T), mine = hi === undefined ? [] : airPorts(T, now).of.get(hi) || [], R = rows(T, now), pg = pgOf(T);
    const fly = R.filter(r => !r.off), at = bldUnlockAt('airport'), tour = hi === undefined ? 0 : airTourOf(T, hi, now);
    if (AIRP.to != null && !airPorts(T, now).at.has(AIRP.to)) AIRP.to = null;
    if (AIRP.fr != null && !mine.some(A => A.c === AIRP.fr)) AIRP.fr = null; if (AIRP.fr != null && AIRP.fr === AIRP.to) AIRP.to = null;
    const head = `<header class="vh"><p class="eyebrow">Abroad</p><h1>Air routes</h1><p>${mine.length ? 'Every flight of your nation, and everywhere your Airports could fly next.' : `You have no Airport yet. ${popNow(n) >= at ? 'Build one on the Cities page: it needs a Railway Station and a Highways Office.' : `Airports open at ${fmtPopShort(at)} people.`} Its flights reach ${AIR_RULES.range[1]} hexes, further with every upgrade.`}</p></header>`;
    /* what the flights bring and burn: trade by air and joint routes burn oil too, and are worth what no figure here tells */
    const sum = (L, k) => L.reduce((a, r) => a + (r[k] || 0), 0), told = fly.filter(r => r.net !== undefined), rest = sum(fly, 'oil') - sum(told, 'oil'), inn = hi === undefined ? 0 : airIncoming(T, hi, now).reduce((a, o) => a + o.g, 0), brings = sum(told, 'gain') + inn, left = brings - sum(told, 'oil');
    const figs = mine.length || R.length ? `<ul class="arp-figs"><li><b>${fly.length}</b><span>${fly.length === 1 ? 'route' : 'routes'} flying</span></li><li><b>${mine.reduce((a, A) => a + Math.max(0, freeOf(T, A)), 0)} / ${mine.reduce((a, A) => a + A.gates, 0)}</b><span>gates free</span></li><li><b>${esc(signed(brings))}</b><span>units a day from ${inn > 0.05 ? 'flights and visitors' : 'flights'}</span></li><li><b>${esc(fmtAmt(sum(told, 'oil')))}</b><span>oil a day burned${rest >= 0.05 ? `, and ${esc(fmtAmt(rest))} for trade and joint routes` : ''}</span></li><li class="${left <= -0.05 ? 'bad' : 'sum'}"><b>${esc(signed(left))}</b><span>units a day left after oil</span></li><li><b>${tour ? '+' : ''}${fmtAmt(tour)}</b><span>Tourism from passengers${tour >= AIR_RULES.tour.max ? ', the most' : ''}</span></li></ul>` : '';
    const ask = jvList(myId()).filter(V => V.k === 'air' && jvWaiting(V, now) && V.a !== myId());
    const msg = `${AIRP.m ? `<p class="war-msg" role="status">${esc(AIRP.m)}</p>` : ''}${JV.msg && JV.k !== 'road' ? `<p class="war-msg" role="status">${esc(JV.msg)}</p>` : ''}${ask.map(V => `<p class="war-msg">${esc(`${nameOf(V.a)} proposes ${jvName(V, now)}.`)} <button type="button" class="linkish" data-air="ventures">Answer on the Ventures tab</button></p>`).join('')}`;
    const seg = `<div class="arp-seg" role="group" aria-label="What the map shows">${[...(mine.length > 1 ? [['mine', 'My cities']] : []), ['reach', 'My range'], ['all', 'Whole region']].map(([k, t]) => `<button type="button" class="btn small-btn" data-air="see" data-v="${k}" aria-pressed="${viewOf(T) === k}">${t}</button>`).join('')}<button type="button" class="linkish small" data-air="world">All flights on the World map</button></div>`;
    const map = `<section class="section"><div class="arp-top"><h2 class="h2">Where you can fly</h2>${seg}</div>${barHTML(T, now)}<div class="arp-two"><div><div class="arp-map${AIRP.cam ? ' is-near' : ''}"><canvas id="arp-cv" data-air="map" role="img" aria-label="Air map of ${esc(REG.name)}: your Airports with their gates, their range and your routes. The list beside it names every Airport."></canvas>${zoomHTML()}</div>${keyHTML(T, now)}</div>${listHTML(others(T, now), T, now)}</div>${pickHTML(T, now)}${fleetHTML(T, now)}${dockHTML(T, now)}</section>`;
    const low = n.airlo ? airOilDays(n, now) : null, warn = low ? `<p class="war-msg" role="status" id="arp-low">${esc(airLowSay(low))} <button type="button" class="linkish" data-air="trade">Buy oil on the Trade page</button></p>` : '';
    draw();
    if (!pg) return `<div class="arp">${head}${msg}${warn}${map}${portsHTML(T, now)}${skyHTML(T, now)}${brandHTML(T, now)}</div>`;
    const first = pg === 'fly' ? firstHTML(T, now, mine) : '', body = pg === 'new' ? `${map}${bestHTML(T, now)}${farHTML(T, now)}` : pg === 'ports' ? portsHTML(T, now) || '<p class="hint">You have no Airport now.</p>' : pg === 'line' ? `${brandHTML(T, now)}${skyHTML(T, now)}${rankHTML(T, now)}`
      : `${needHTML(T, R, mine, now, !!first)}${first}${figs}${boardHTML(T, R, now)}`;
    return `<div class="arp">${head}${tabsHTML(pg, R.length, mine.length)}${msg}${warn}<div role="tabpanel" id="arp-p" aria-labelledby="arp-t-${pg}">${body}</div></div>`;
  }

  /* ── the best routes, the first flight and the destination of the week (part 4, 30 December 2026) ── */
  /* the routes not flown yet that would pay the most, best first: {k, id (a deal's), B, W, x, get (words), oil, tour, net what
     a day brings above its oil, now that the week's visitors are left out of it}. One of a kind for every destination, the
     best of them */
  function best(T, now) {
    const hi = mineAt(T), me = myId(), P = airPorts(T, now), out = []; if (hi === undefined || !(P.of.get(hi) || []).length) return out;
    const L = S.nation.air || [], pax = new Set(L.filter(r => r.k === 'pax').map(r => r.to)), sent = airByDeal(T, now), deals = new Map();
    for (const D of economy().active) { if (D.a !== me && D.b !== me || sent.has(D.id)) continue; const o = D.a === me ? D.b : D.a; if (!deals.has(o)) deals.set(o, []); deals.get(o).push(D); }
    for (const B of P.at.values()) {
      const W = auto(T, B), x = T.list[B.hi]; if (!W || !W.in) continue;
      if (B.hi === hi) {
        const V = auto(T, W.A); if (B.c < W.A.c && V && V.A.c === B.c && V.free > 0) continue; // the same pair, the other way round
        if (flown(W.A.c, B.c)) continue; const { add, sum } = ownAdds(T, W.A.c, B.c), oil = airOil(W.d, W.A), top = Object.entries(add).filter(([, v]) => v >= 0.05).sort((p, q) => q[1] - p[1]);
        if (sum > oil) out.push({ k: 'own', id: '', B, W, x: null, get: top.length ? list(top.slice(0, 2).map(([r, v]) => `+${fmtAmt(v)} ${resName(r)}`)) + (top.length > 2 ? ' and more' : '') : '', oil, tour: 0, net: sum - oil });
        continue;
      }
      if (atWar(me, x.id) || sxEmb(me, x.id) || sxEmb(x.id, me) || airShutPair(me, x.id)) continue;
      const oilOf = W => airOil(W.d + airRound(T, hi, W.A.c, B.c).n, W.A), opt = [];
      if (!pax.has(x.id)) { const oil = oilOf(W), q = { A: W.A, B, j: B.hi, r: { k: 'pax', a: W.A.c, b: B.c } }, g = airPaxOf(T, q, hi, now), wk = airToDest(T, q, now), R = AIR_RULES.tour; opt.push({ k: 'pax', id: '', W, get: `+${fmtAmt(g.fly)} goods`, oil, tour: (airIs(W.A, 'passenger') ? R.top : R.out) + (wk ? AIR_RULES.week.tour : 0), wk, net: g.fly / (wk ? AIR_RULES.week.x : 1) - oil }); }
      for (const D of deals.get(x.id) || []) { const W = auto(T, B, D), o = dealAdds(T, D, W), oil = oilOf(W) + o.burn; if (o.more > oil) opt.push({ k: 'deal', id: D.id, W, get: `+${fmtAmt(o.more)} ${resName(o.r)}`, oil, tour: 0, net: o.more - oil }); }
      const o = opt.sort((p, q) => q.net - p.net)[0]; if (o) out.push({ ...o, B, x });
    }
    return out.sort((p, q) => q.net - p.net || p.W.d - q.W.d || p.B.c - q.B.c);
  }
  /* one destination for a nation: ten of its Airports would fill the list */
  const three = L => { const seen = new Set(), out = []; for (const o of L) { const key = o.x ? o.x.id : 'c' + o.B.c; if (seen.has(key)) continue; seen.add(key); out.push(o); if (out.length === 3) break; } return out; };
  const flagOf = o => flag(o || { n: S.nation }), KINDS = { own: 'Between your cities', pax: 'Passenger route', deal: 'Your deal, by air' };
  function bestHTML(T, now) {
    const L = three(best(T, now)), W = weekHTML(T, now), fly = (S.nation.air || []).length; if (!L.length && !W) return '';
    const whyOf = o => whyNot(T, o.k, o.W, o.B, o.k === 'deal' ? airDeals(airPorts(T, now)).get(o.id) : null, now), why = L.map(whyOf), same = why.length && why[0] && why.every(w => w === why[0]) ? why[0] : '';
    const li = (o, i) => `<li><p class="arp-kind">${KINDS[o.k]}</p><span class="arp-dest">${flagOf(o.x)}<span><b>${esc(o.B.nm)}</b><small>${esc(o.x ? o.x.n.name : 'Your own city')}, ${esc(hexes(o.W.d))} from ${esc(o.W.A.nm)}</small></span></span><dl class="arp-nums"><dt>Brings a day</dt><dd>${esc(o.get)}</dd>${o.tour ? `<dt>Tourism</dt><dd>+${o.tour}</dd>` : ''}<dt>Burns a day</dt><dd>${esc(fmtAmt(o.oil))} oil</dd></dl>${o.wk ? '<p class="arp-note">Destination of the week: twice the visitors until Monday.</p>' : ''}${why[i] && !same ? `<p class="arp-note">${esc(why[i])}</p>` : ''}<button type="button" class="btn small-btn" data-air="best" data-k="${o.k}" data-c="${o.B.c}" data-id="${esc(o.id)}" aria-label="Open the route to ${esc(o.B.nm)} for ${esc(costText(airPrice(o.x ? o.x.id : '')))}"${why[i] ? ' disabled' : ''}>Open for ${esc(costText(airPrice(o.x ? o.x.id : '')))}</button></li>`;
    return `<section class="section" id="arp-best"><h2 class="h2">${L.length > 1 ? 'The best routes for you' : L.length ? 'The best route for you' : 'Where to fly next'}</h2>${L.length ? `<p>${L.length > 1 ? 'The routes within your reach that bring the most above the oil they burn.' : 'The one route within your reach that brings more than the oil it burns.'}</p>${same ? `<p class="hint">${esc(same)}</p>` : ''}<ul class="arp-best">${L.map(li).join('')}</ul>` : `<p class="hint">${fly ? 'You fly every route within your reach that pays for its oil.' : 'No route within your reach pays for its oil yet.'} A longer range brings new ones.</p>`}${W}</section>`;
  }
  /* a time to come, in days once it is two or more */
  const away = ms => ms >= 2 * 864e5 ? `${Math.floor(ms / 864e5)} days` : fmtDur(ms);
  /* the destination of the week, and the next */
  function weekHTML(T, now) {
    const w = airWeekNo(now), hi = mineAt(T), p = airDest(T, w, now), q = airDest(T, w + 1, now); if (!p) return '';
    const who = B => `<span class="arp-dest">${flag(T.list[B.hi])}<span><b>${esc(B.nm)}</b><small>${B.hi === hi ? 'Your own Airport' : esc(T.list[B.hi].n.name)}</small></span></span>`, W = auto(T, p), mine = p.hi === hi, fly = (S.nation.air || []).some(r => r.k === 'pax' && r.b === p.c);
    const say = mine ? 'Passenger routes to you carry twice the visitors.' : fly ? 'You fly there: twice the visitors, and one more point of Tourism.' : W && W.in ? `A passenger route there carries twice the visitors and brings Tourism +${AIR_RULES.week.tour} more.` : W ? `${hexes(W.d - airReach(W.A, p))} out of your reach.` : 'You need a finished Airport to fly there.';
    return `<div class="arp-wk" id="arp-wk"><div><p class="lbl">Destination of the week</p>${who(p)}<p>${esc(say)} It lasts until Monday, ${esc(away(airWeekAt(w + 1) - now))} from now.</p>${!mine && !fly && W && W.in ? `<button type="button" class="btn ghost small-btn" data-air="week" data-c="${p.c}">See the route</button>` : ''}</div>${q ? `<div><p class="lbl">Next week</p>${who(q)}</div>` : ''}</div>`;
  }
  /* the card of a nation with an Airport that never flew: where to go, the route, the airline. It stays through the first
     flight until the airline has its own look, or until it is hidden */
  function firstHTML(T, now, mine) {
    const n = S.nation, L = n.air || []; if (!mine.length || G.OPP() || AIRP.firstOff || (L.length ? !AIRP.first || n.aln : num0((n.tly || {})['air:open']))) return '';
    const o = L.length ? null : three(best(T, now))[0], done = L.length > 0, fee = o ? costText(airPrice(o.x ? o.x.id : '')) : '', why = o ? whyNot(T, o.k, o.W, o.B, o.k === 'deal' ? airDeals(airPorts(T, now)).get(o.id) : null, now) : '';
    return `<section class="arp-first" id="arp-first" aria-label="Your first flight"><h2>${done ? 'Your first flight is in the air' : `${esc(mine[0].nm)} is ready for its first flight`}</h2><p>${done ? 'One thing is left: how your aircraft look.' : 'A route brings goods, visitors or output every day, for a little oil.'}</p><button type="button" class="linkish small arp-x" data-air="first-no">Hide</button><ol>
      <li${done ? ' class="done"' : ''}><b>Choose where to fly</b><span>${done ? 'Done.' : o ? `${esc(o.B.nm)}${o.x ? `, ${esc(o.x.n.name)},` : ''} would bring you the most: ${esc(o.get)} a day.` : 'Choose an Airport under New route.'}</span></li>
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
  let now1 = false; const again = () => { now1 = true; draw(); };
  function draw() { if (!raf && typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(frame); }
  function frame(t) {
    raf = 0; dockSee(); const cv = document.getElementById('arp-cv'); if (!cv || S.view !== 'airroutes') { base = sc = null; return; }
    const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1); if (!w || !h) { setTimeout(draw, 250); return; }
    const still = G.still(), W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (!cv._az) bind(cv); if (still || now1 || t - last >= 32 || cv.width !== W) { last = t; now1 = false; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } try { paint(cv.getContext('2d'), w, h, dpr, still ? 0.35 * 9000 : Date.now()); } catch (e) { return; } }
    if (!still && cam && cam.moving) raf = requestAnimationFrame(frame);
  }
  const cssCol = () => { const cs = getComputedStyle(document.documentElement), C = k => cs.getPropertyValue(k).trim(); return { sea: C('--sea'), land: C('--land'), coast: C('--coast'), ink: C('--ink'), ink2: C('--ink-2'), sheet: C('--sheet'), accent: C('--accent'), stamp: C('--stamp'), down: C('--down'), rule: C('--rule-2') }; };
  /* the part of the map to show: round the nation's own cities; round its Airports, or the start chosen, as far as they
     reach (and their routes go); or round every Airport of the region: a region's nations may fill only a corner of its map */
  function camera(T, w, h, now) {
    const hi = mineAt(T), P = airPorts(T, now), mine = P.of.get(hi) || [], every = [...P.at.keys()], V = viewOf(T), all = V === 'all' && every.length, home = V === 'mine', full = Math.max(w / MAP_PW, h / MAP.H);
    if (!mine.length && hi === undefined && !every.length) return { s: full, cx: MAP.W / 2, cy: MAP.H / 2 };
    const A0 = !home && !all && mine.find(A => A.c === AIRP.fr), c0 = A0 ? A0.c : mine.length ? mine[0].c : hi !== undefined ? T.list[hi].cap : every[0], x0 = MAP.cx[c0], y0 = MAP.cy[c0]; let ax = 0, bx = 0, ay = 0, by = 0;
    const add = (c, r) => { const x = wrapDx(MAP.cx[c] - x0), y = MAP.cy[c] - y0; ax = Math.min(ax, x - r); bx = Math.max(bx, x + r); ay = Math.min(ay, y - r); by = Math.max(by, y + r); };
    if (all) for (const c of every) add(c, 14 * HEX_W); else if (!mine.length) add(c0, 45 * HEX_W);
    for (const A of all ? [] : A0 ? [A0] : mine) add(A.c, (home ? 2.5 : A.range === Infinity ? 60 : A.range + 4) * HEX_W);
    for (const q of hi === undefined || home || A0 ? [] : airList(T, hi, now)) if (q.r.b !== undefined) add(q.r.b, 6 * HEX_W); if (AIRP.to != null && (!home || mine.some(A => A.c === AIRP.to))) add(AIRP.to, (home ? 2.5 : 6) * HEX_W);
    const s = Math.max(Math.min(w / (bx - ax), h / (by - ay), home ? 40 / HEX_W : 1e9), Math.min(full, w / MAP_PW));
    return { s, cx: x0 + (ax + bx) / 2, cy: clamp(y0 + (ay + by) / 2, Math.min(MAP.H / 2, h / 2 / s), Math.max(MAP.H / 2, MAP.H - h / 2 / s)) };
  }
  /* round a flight alone: both its ends, or its start when it leaves the region */
  function cameraOn(hot, w, h) {
    const c0 = hot[0].a, x0 = MAP.cx[c0], y0 = MAP.cy[c0]; let ax = 0, bx = 0, ay = 0, by = 0; const add = (x, y) => { ax = Math.min(ax, x); bx = Math.max(bx, x); ay = Math.min(ay, y); by = Math.max(by, y); };
    for (const r of hot) { const x = wrapDx(MAP.cx[r.a] - x0), y = MAP.cy[r.a] - y0; add(x, y); add(x + r.dx, y + r.dy); add(x + r.dx / 2, y + r.dy / 2 - Math.hypot(r.dx, r.dy) * 0.16); }
    const s = clamp(Math.min((w - 150) / Math.max(1, bx - ax), (h - 64) / Math.max(1, by - ay)), farOut(w, h), 26 / HEX_W); return { s, cx: x0 + (ax + bx) / 2, cy: mid(y0 + (ay + by) / 2, s, h) };
  }
  /* ── the map moved and zoomed by hand ── */
  /* AIRP.cam is where the player put it, {s, cx, cy} as camera() gives it; null while it shows the range by itself */
  const farOut = (w, h) => Math.max(w / MAP_PW, h / MAP.H), CLOSE = 44 / HEX_W;
  let handAt = 0, handT = 0, shown = null;
  const mid = (cy, s, h) => clamp(cy, Math.min(MAP.H / 2, h / 2 / s), Math.max(MAP.H / 2, MAP.H - h / 2 / s));
  /* whether the Airport on hex c stands inside the part of the map that was shown last */
  const inSight = c => { const K = AIRP.cam || shown, cv = document.getElementById('arp-cv'); return !K || !cv || Math.abs(wrapDx(MAP.cx[c] - K.cx)) * K.s < cv.clientWidth / 2 - 12 && Math.abs(MAP.cy[c] - K.cy) * K.s < cv.clientHeight / 2 - 12; };
  const near = cv => { const m = cv.parentElement; if (m) m.classList.toggle('is-near', !!AIRP.cam); };
  /* the land is drawn afresh once the hand rests (ground); until then the picture there is, is moved and stretched */
  function moved(cv, K) { AIRP.cam = K; handAt = performance.now(); clearTimeout(handT); handT = setTimeout(again, 150); near(cv); again(); }
  function zoomAt(cv, x, y, f) {
    const K = AIRP.cam || shown, w = cv.clientWidth, h = cv.clientHeight; if (!K || !w) return; const s = clamp(K.s * f, farOut(w, h), CLOSE), dx = x - w / 2, dy = y - h / 2;
    moved(cv, { s, cx: K.cx + dx / K.s - dx / s, cy: mid(K.cy + dy / K.s - dy / s, s, h) });
  }
  /* the buttons: the first step in goes to the start, or to the middle of the nation's Airports; every other keeps the middle */
  function zoomBtn(cv, f) {
    const w = cv.clientWidth, h = cv.clientHeight, L = sc ? sc.mine.filter(A => sc.start == null || A.c === sc.start) : []; if (AIRP.cam || !shown || f < 1 || !L.length) { zoomAt(cv, w / 2, h / 2, f); return; }
    const s = clamp(shown.s * f, farOut(w, h), CLOSE), x0 = MAP.cx[L[0].c]; moved(cv, { s, cx: x0 + L.reduce((a, A) => a + wrapDx(MAP.cx[A.c] - x0), 0) / L.length, cy: mid(L.reduce((a, A) => a + MAP.cy[A.c], 0) / L.length, s, h) });
  }
  /* a mouse drags the map at any time, one finger once it is zoomed in (until then it scrolls the page), two fingers zoom */
  function bind(cv) {
    cv._az = 1; const pts = new Map(), at = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }; let gap = 0;
    cv.addEventListener('pointerdown', e => { if (e.button) return; pts.set(e.pointerId, at(e)); if (pts.size === 1) cv._mv = 0; else { const [a, b] = [...pts.values()]; gap = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    cv.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return; const q = at(e), dx = q[0] - p[0], dy = q[1] - p[1]; pts.set(e.pointerId, q);
      if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); cv._mv = 99; if (gap > 0 && g > 0) zoomAt(cv, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, g / gap); gap = g; return; }
      if (pts.size !== 1 || e.pointerType !== 'mouse' && !AIRP.cam) return;
      cv._mv += Math.abs(dx) + Math.abs(dy); if (cv._mv <= 6) return;
      /* held only once it is a drag, so that a tap stays a tap */
      try { if (!cv.hasPointerCapture(e.pointerId)) cv.setPointerCapture(e.pointerId); } catch (_) {}
      const K = AIRP.cam || shown; if (K) moved(cv, { s: K.s, cx: K.cx - dx / K.s, cy: mid(K.cy - dy / K.s, K.s, cv.clientHeight) });
    });
    const end = e => { pts.delete(e.pointerId); gap = 0; }; for (const t of ['pointerup', 'pointercancel', 'pointerleave']) cv.addEventListener(t, end);
    cv.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1); zoomAt(cv, ...at(e), Math.exp(-clamp(dy, -240, 240) * 0.005)); }, { passive: false });
  }
  /* the land, drawn once for a view, a size and a theme. While a hand moves the map, the one there is does */
  function ground(T, w, h, dpr, K, col) {
    const key = [w, h, dpr, K.s, K.cx, K.cy, col.sea, col.land, col.accent, mineAt(T)].join('|'); if (base && base.key === key && base.T === T || base && base.T === T && base.w === w && base.h === h && performance.now() - handAt < 140) return base;
    const cv = document.createElement('canvas'); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); const g = cv.getContext('2d'), hi = mineAt(T);
    g.scale(dpr, dpr); g.fillStyle = col.sea; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.scale(K.s, K.s); g.translate(-K.cx, -K.cy);
    const L = [[], [], []], hw = w / 2 / K.s + HEX_W, hh = h / 2 / K.s + HEX_W, turns = Math.ceil((hw + MAP_PW / 2) / MAP_PW);
    for (let c = 0; c < MAP.N; c++) { if (MAP.T[c] < 2 || Math.abs(MAP.cy[c] - K.cy) > hh) continue; const dx = wrapDx(MAP.cx[c] - K.cx), o = T.owner[c], q = o === hi ? 2 : o >= 0 ? 1 : 0;
      for (let k = -turns; k <= turns; k++) if (Math.abs(dx + k * MAP_PW) <= hw) L[q].push(c, K.cx + dx + k * MAP_PW - MAP.cx[c]); }
    const big = K.s * HEX_W > 5;
    L.forEach((A, q) => { g.beginPath(); for (let i = 0; i < A.length; i += 2) { const c = A[i], dx = A[i + 1]; if (big) { g.save(); g.translate(dx, 0); hexPath(g, c, HEX_R + 0.4); g.restore(); } else g.rect(MAP.cx[c] + dx - HEX_W / 2, MAP.cy[c] - HEX_R * 0.8, HEX_W * 1.04, HEX_R * 1.6); }
      g.globalAlpha = 1; g.fillStyle = col.land; g.fill(); if (q) { g.globalAlpha = q === 2 ? 0.5 : 0.16; g.fillStyle = q === 2 ? col.accent : col.ink; g.fill(); } g.globalAlpha = 1; });
    return base = { key, T, cv, w, h, K };
  }
  let spots = [], sc = null;
  /* what the picture shows: worked out once a second, or when a choice, a record or the canvas changes, not for each of
     the thirty pictures a second */
  const keyOf = (T, w, h) => [viewOf(T), pgOf(T), AIRP.on, AIRP.fr, AIRP.to, AIRP.d, AIRP.al.hub, AIRP.al.st, w, h].join();
  function scene(w, h) {
    const T = territory(), clock = Date.now(); if (sc && clock - sc.t < 1000 && sc.T === T && sc.n === S.nation && sc.k === keyOf(T, w, h)) return sc;
    const hi = mineAt(T), P = airPorts(T, clock), mine = P.of.get(hi) || [], col = cssCol(), one = pgOf(T) === 'fly', R = [];
    const own = airlineOf(S.nation), up = r => !airStorm(r, clock);
    for (const q of hi === undefined ? [] : airList(T, hi, clock)) R.push({ a: q.r.a, b: q.r.b, d: q.d, fly: !q.st && up(q.r), L: own, c: q.r.k === 'own' ? col.accent : q.r.k === 'deal' ? col.ink : col.stamp, id: q.r.id });
    if (hi !== undefined) { for (const o of airIncoming(T, hi, clock)) R.push({ a: o.q.r.a, b: o.q.r.b, d: o.q.d, fly: up(o.q.r), L: airlineOf(T.list[o.i].n), c: col.stamp, id: o.q.r.id, thin: 1 }); for (const o of airJoint(T, myId(), clock)) R.push({ a: o.A.c, b: o.B.c, d: o.d, fly: up({ a: o.A.c, b: o.B.c }), L: airlineOf((findNation(o.V.a) || {}).n), c: col.down, id: o.V.id + o.B.c, v: o.V.id }); }
    const turn = r => { const s = hash(String(r.id)) & 1 ? 1 : -1; r.dx = r.b === undefined ? s * 26 * HEX_W : wrapDx(MAP.cx[r.b] - MAP.cx[r.a]); r.dy = r.b === undefined ? -13 * HEX_W : MAP.cy[r.b] - MAP.cy[r.a]; if (r.b === undefined) r.d = 40; };
    /* under a flight of the board: that one lit, all the others faint, and no more names than its two ends */
    if (one) {
      R.forEach(turn); const hot = R.filter(r => r.id === AIRP.on || r.v === AIRP.on), ends = hot.flatMap(r => r.b === undefined ? [r.a] : [r.a, r.b]); for (const r of R) r.dim = !hot.includes(r);
      const ports = [...P.at.values()].map(B => ({ c: B.c, own: B.hi === hi, on: ends.includes(B.c), t: B.nm, g: 0, u: 0 })).sort((p, q) => p.on - q.on);
      return sc = { t: clock, T, n: S.nation, k: keyOf(T, w, h), mine: [], start: null, sel: ends, col, K: hot.length ? cameraOn(hot, w, h) : camera(T, w, h, clock), R: R.sort((p, q) => q.dim - p.dim), ports, one };
    }
    const K = camera(T, w, h, clock), Q = route(T, clock), W = Q && Q.W, start = W ? W.A.c : AIRP.fr; if (W) R.push({ a: W.A.c, b: Q.B.c, d: W.d, fly: false, c: W.in ? col.accent : col.down, id: '' });
    /* the shared airline being put together, from its hub */
    const HB = P.at.get(AIRP.al.hub); if (HB) for (const c of AIRP.al.st) { const B = P.at.get(c); if (B) R.push({ a: HB.c, b: c, d: hexDist(HB.c, c), fly: false, c: hexDist(HB.c, c) <= airReach(HB, B) ? col.accent : col.down, id: '' }); }
    /* a long-haul flight leaves the map by a short arc of its own */
    R.forEach(turn);
    const ports = [...P.at.values()].map(B => { const own = B.hi === hi, W = B.c === start ? null : from(T, B); return { c: B.c, own, on: B.c === start || !!(W && W.in) || own && AIRP.fr == null, t: own ? B.nm : T.list[B.hi].n.name, g: own ? B.gates : 0, u: own ? B.gates - Math.max(0, freeOf(T, B)) : 0 }; });
    /* drawn in this order: the start on top, under it the cities with a gate free, and what is out of reach lowest */
    const lay = p => p.c === start ? 4 : p.own ? p.u < p.g ? 3 : 2 : p.on ? 1 : 0; ports.sort((p, q) => lay(p) - lay(q));
    return sc = { t: clock, T, n: S.nation, k: keyOf(T, w, h), mine, start, sel: [AIRP.to], col, K, R, ports };
  }
  function paint(g, w, h, dpr, now) {
    const { T, mine, col, R, ports, start, sel: picked, one, K: K0 } = scene(w, h), K = AIRP.cam || K0; shown = K;
    const L = ground(T, w, h, dpr, K, col), f = K.s / L.K.s; g.setTransform(1, 0, 0, 1, 0, 0); if (L.K !== K) { g.fillStyle = col.sea; g.fillRect(0, 0, w * dpr, h * dpr); }
    g.drawImage(L.cv, (w / 2 * (1 - f) + wrapDx(L.K.cx - K.cx) * K.s) * dpr, (h / 2 * (1 - f) + (L.K.cy - K.cy) * K.s) * dpr, L.cv.width * f, L.cv.height * f); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const at = c => [w / 2 + wrapDx(MAP.cx[c] - K.cx) * K.s, h / 2 + (MAP.cy[c] - K.cy) * K.s];
    /* how far the start reaches, once one is chosen, or else each Airport of the nation: not close to one's own cities, all of
       which would stand inside it */
    const home = viewOf(T) === 'mine' && !AIRP.cam;
    for (const A of home ? [] : mine) { if (A.range === Infinity || AIRP.fr != null && A.c !== AIRP.fr) continue; const [x, y] = at(A.c), r = A.range * HEX_W * K.s; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = col.accent; g.globalAlpha = 0.07; g.fill(); g.globalAlpha = 0.8; g.setLineDash([6, 5]); g.lineWidth = 1.4; g.strokeStyle = col.accent; g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
    /* the routes: an arc each, and a plane that flies there and back */
    for (const r of R) {
      const [x0, y0] = at(r.a), x1 = x0 + r.dx * K.s, y1 = y0 + r.dy * K.s, len = Math.hypot(x1 - x0, y1 - y0) || 1, up = Math.min(70, len * 0.22), mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - up;
      for (const dx of [0, -MAP_PW * K.s, MAP_PW * K.s]) {
        if (Math.max(x0, x1) + dx < 0 || Math.min(x0, x1) + dx > w) continue;
        g.beginPath(); g.moveTo(x0 + dx, y0); g.quadraticCurveTo(mx + dx, my, x1 + dx, y1); g.lineWidth = r.dim || r.thin && !one ? 1.2 : one ? 3 : 2; g.strokeStyle = r.c; g.globalAlpha = r.dim ? 0.22 : r.fly ? 0.95 : 0.55; if (!r.fly) g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        if (!r.fly || r.dim) continue;
        const T2 = 5000 + r.d * 90, f = ((now + hash(String(r.id)) % 20000) % (T2 * 2)) / T2, back = f > 1, u = back ? 2 - f : f, v = 1 - u, px = v * v * x0 + 2 * v * u * mx + u * u * x1 + dx, py = v * v * y0 + 2 * v * u * my + u * u * y1;
        const tx = 2 * v * (mx - x0) + 2 * u * (x1 - mx), ty = 2 * v * (my - y0) + 2 * u * (y1 - my);
        g.save(); g.translate(px, py); g.rotate(Math.atan2(ty, tx) + (back ? Math.PI : 0)); g.scale(0.95, 0.95); airPlaneAt(g, r.L); g.restore();
      }
    }
    /* the Airports: the nation's own, those it could fly to (lit), and the rest */
    spots = []; const named = [], pos = ports.map(p => at(p.c)), mineXY = pos.filter((_, i) => ports[i].own);
    ports.forEach(({ c, own, on, t, g: gates, u }, i) => {
      const [x, y] = pos[i]; if (x < -20 || x > w + 20 || y < -20 || y > h + 20) return; const sel = picked.includes(c), from1 = own && c === start; spots.push({ c, x, y, on });
      /* the gates of a city of one's own: a ring in as many parts, a part filled when its gate is taken. Cities that stand
         too close for rings are dots until the map is zoomed in; a city without a gate free is grey */
      const free = gates - u, room = own ? Math.min(...mineXY.map(p => p[0] === x && p[1] === y ? 99 : Math.hypot(p[0] - x, p[1] - y))) : 0, ring = own && gates && room >= 19, ink = free > 0 ? col.accent : col.ink2; let r = own ? 6 : on ? 5 : 3;
      g.globalAlpha = own && !on ? 0.55 : 1;
      if (ring) {
        r = 4.5; g.beginPath(); g.arc(x, y, 12.5, 0, Math.PI * 2); g.fillStyle = col.sheet; g.fill();
        const part = Math.PI * 2 / gates, slit = gates > 1 ? 0.2 : 0;
        for (let j = 0; j < gates; j++) { const a = -Math.PI / 2 + j * part + slit, b = a + part - slit * 2; g.beginPath(); g.arc(x, y, 9.4, a, b); g.lineWidth = 4.6; g.strokeStyle = ink; g.stroke(); if (j >= u) { g.beginPath(); g.arc(x, y, 9.4, a + 0.12, b - 0.12); g.lineWidth = 2; g.strokeStyle = col.sheet; g.stroke(); } }
      }
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = own ? ink : on ? col.sheet : col.rule; g.fill(); g.lineWidth = on ? 2 : 1; g.strokeStyle = own ? col.sheet : on ? col.accent : col.coast; if (!ring) g.stroke(); g.globalAlpha = 1;
      if (sel || from1) { g.beginPath(); g.arc(x, y, ring ? 15.5 : 11, 0, Math.PI * 2); g.lineWidth = 2.4; g.strokeStyle = sel ? col.stamp : col.ink; g.stroke(); }
      named.push({ x, y, t, r: ring ? 18 : 10, w: sel || from1 ? 3 : one ? 0 : own ? 2 : on ? 1 : 0 });
    });
    /* names where there is room, the chosen one and the nation's own first; those out of reach go without */
    g.font = '600 12px "Public Sans",system-ui,sans-serif'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const box = [[w - 58, 0, w, AIRP.cam ? 138 : 98]], hit = (b, q) => box.some(o => o.q !== q && o[0] < b[2] && o[2] > b[0] && o[1] < b[3] && o[3] > b[1]);
    for (const q of named) if (q.r > 10 || q.w === 3) { const b = [q.x - q.r + 4, q.y - q.r + 4, q.x + q.r - 4, q.y + q.r - 4]; b.q = q; box.push(b); }
    for (const q of named.filter(q => q.w).sort((a, b) => b.w - a.w)) {
      const tw = g.measureText(q.t).width, at = [[q.x + q.r, q.y], [q.x - q.r - tw, q.y]].find(([x, y]) => x > 2 && x + tw < w - 2 && y > 8 && y < h - 8 && !hit([x - 2, y - 8, x + tw + 2, y + 8], q)); if (!at) continue; const [x, y] = at; box.push([x - 2, y - 8, x + tw + 2, y + 8]);
      g.lineWidth = 3.5; g.strokeStyle = col.sheet; g.strokeText(q.t, x, y); g.fillStyle = col.ink; g.fillText(q.t, x, y);
    }
    cam = { moving: R.some(r => r.fly && !r.dim) };
  }

  /* ── opening and closing ── */
  /* the Tourism a route brought or took as it opened or closed, for the message */
  const tourMove = () => { const v = airTick(true); return v ? ` Tourism ${v > 0 ? '+' : '−'}${fmtAmt(Math.abs(v))}.` : ''; };
  /* o: one of the best routes, {B, W}; without it the route in the bar, which starts where the bar says. Once it is open the
     chosen start stays, for the next one from there */
  function open(k, dealId, o) {
    const now = Date.now(), T = territory(), Q = o || route(T, now); if (!Q) return;
    const { B, W } = Q, D = k === 'deal' ? airDeals(airPorts(T, now)).get(dealId) : null, why = whyNot(T, k, W, B, D, now); if (why) { AIRP.m = why; render(); return; }
    const n = clone(S.nation), st = stockNow(n, now), x = T.list[B.hi], fee = airPrice(k === 'own' ? '' : x.id), first = !(n.air || []).length;
    for (const r of RES) st[r] -= fee[r] || 0; n.stock = roundStock(st); n.stockAt = now; n._stockSet = true;
    n.air = (n.air || []).concat({ id: 'air-' + now.toString(36) + Math.random().toString(36).slice(2, 6), k, a: W.A.c, b: B.c, t: now, reg: REG.id, ...(k === 'own' ? {} : { to: x.id }), ...(k === 'deal' ? { d: D.id } : {}) });
    if (k === 'pax') n.gw = { ...(n.gw || {}), [x.id]: clamp(num0((n.gw || {})[x.id]) + AIR_RULES.gw, -GW_MAX, GW_MAX) };
    AIRP.m = ''; AIRP.d = ''; AIRP.to = null; if (first) AIRP.first = 1; commit(n); saveSoon(); const tr = tourMove(); render();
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
  let findT = 0;
  function field(el, ev) {
    const f = el.dataset.airf, v = el.value;
    if (f === 'fleet') { AIRP.al.nm = v; const no = document.getElementById('arp-fleet-no'); if (no) { no.remove(); el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); } const w = document.getElementById('arp-fleet-why'); if (w && /a name of/.test(w.textContent) && v.trim().length >= JV_RULES.line.nm[0]) w.textContent = ''; return; }
    /* the search: once the typing rests, as the whole page is drawn again */
    if (f === 'q') { if (ev === 'input') { AIRP.q = v; AIRP.og = {}; AIRP.more = 0; clearTimeout(findT); findT = setTimeout(render, 160); } return; }
    if (ev !== 'change') return;
    if (f === 'pick') { picked(el.dataset.id, el.checked); return; }
    if (f === 'kind' || f === 'by') { AIRP[f] = v; AIRP.og = {}; AIRP.more = 0; render(); return; }
    if (f === 'sort') AIRP.sort = v === 'pays' ? 'pays' : 'near'; else if (f === 'from') { AIRP.fr = v === '' ? null : Number(v); if (AIRP.fr != null) AIRP.tab = AIRP.to == null ? 'out' : AIRP.tab; if (AIRP.fr != null && AIRP.cam && !inSight(AIRP.fr)) AIRP.cam = null; } else if (f === 'hub') AIRP.al.hub = Number(v); else if (f === 'rg') AIRP.far = { rg: v, to: '' }; else if (f === 'to') AIRP.far.to = v; else if (f === 'shut') AIRP.shut = v; else return;
    AIRP.m = ''; render();
  }
  function close(ids) {
    const all = new Set([].concat(ids)), L = (S.nation.air || []).filter(r => all.has(r.id)), now = Date.now(); AIRP.end = ''; AIRP.sure = 0; if (!L.length || G.OPP()) { render(); return; }
    const n = clone(S.nation), T0 = territory(), flew = mineAt(T0) !== undefined && airList(T0, mineAt(T0), now).some(q => all.has(q.r.id) && !q.st); n.air = n.air.filter(q => !all.has(q.id)); if (!n.air.length) delete n.air;
    /* a flight that flies is cancelled: the days without one start again (2026-12-30-air-achievements.js) */
    if (flew) n.airs0 = now;
    const gw = L.filter(r => r.k === 'pax'); if (gw.length) n.gw = { ...(n.gw || {}) }; for (const r of gw) n.gw[r.to] = clamp(num0(n.gw[r.to]) - AIR_RULES.gw, -GW_MAX, GW_MAX);
    /* a flight whose offer was never answered has not flown: its price comes back */
    const W = L.filter(r => r.w); if (W.length) { const st = stockNow(n, now); for (const r of W) for (const k in AIR_RULES.fee) st[k] = stockLimit(n, k, st[k] + AIR_RULES.fee[k] * (r.h ? TY_RULES.fx.skies : 1), st[k]); n.stock = roundStock(st); n.stockAt = now; n._stockSet = true; }
    const D = L.filter(r => r.k === 'deal'), big = D.some(r => { const x = (n.deals || []).find(x => x.id === r.d); return !!x && Math.max(x.g[1], x.r[1]) > AIR_RULES.land; }), most = big ? `, at most ${AIR_RULES.land} a day` : '';
    AIRP.pick = null; commit(n); saveSoon(); const tr = tourMove(); render();
    toast(L.length > 1 ? `${L.length} routes are closed, and their gates are free.${tr}${D.length ? ` ${D.length === 1 ? 'A deal travels' : `${D.length} deals travel`} by land and sea${most} from now on.` : ''}` : D.length ? `The deal travels by land and sea ${L[0].w ? 'once it is signed' : 'again'}${most}.` : `The route is closed, and its gate is free.${tr}`);
  }
  /* the bar brought on screen, where a choice was made below it */
  const toBar = () => requestAnimationFrame(() => { const p = document.getElementById('arp-bar') || document.getElementById('arp-pick'); if (!p) return; const r = p.getBoundingClientRect(); if (r.top < 0 || r.bottom > window.innerHeight - 70) p.scrollIntoView({ block: r.top < 0 ? 'start' : 'nearest', behavior: G.still() ? 'auto' : 'smooth' }); });
  /* an Airport tapped, on the map or in the list: the first city of the nation's own is where the route starts, and stays
     so; anything after that is where it flies. onMap: it was in sight there */
  function choose(c, onMap) {
    /* the page is drawn again: the button of the list keeps the focus it had */
    const ae = document.activeElement, kept = ae && ae.dataset && ae.dataset.air === 'pick', T = territory(), mine = minePorts(T);
    AIRP.m = ''; JV.msg = '';
    /* the start tapped again stays the start, as after a double click; a nation's only Airport is the start as it is */
    if (c === AIRP.fr || mine.length === 1 && mine[0].c === c) { render(); return; }
    if (AIRP.to === c) AIRP.to = null; else if (AIRP.fr == null && mine.some(A => A.c === c)) { AIRP.fr = c; AIRP.tab = 'out'; } else AIRP.to = c;
    if (!onMap && AIRP.cam && !inSight(c)) AIRP.cam = null;
    render();
    if (kept) { const b = document.querySelector(`[data-air="pick"][data-c="${c}"]`) || document.querySelector('.arp-tabs [aria-pressed="true"]'); if (b) b.focus({ preventScroll: true }); }
    if (AIRP.to != null) toBar();
  }
  /* a start and an end given together: a card's New route, the bar's way round, another start it offers */
  function setRoute(a, b) { toPage('new'); AIRP.fr = a; AIRP.to = b; AIRP.tab = a == null ? '' : 'out'; AIRP.m = ''; JV.msg = ''; if (AIRP.cam && [a, b].some(c => c != null && !inSight(c))) AIRP.cam = null; render(); toBar(); }
  const picked = (id, yes) => { const P = { ...(AIRP.pick || {}) }; if (yes) P[id] = 1; else delete P[id]; AIRP.pick = P; AIRP.sure = 0; render(); };
  function on(e, el) {
    const a = el.dataset.air;
    if (a === 'pg') { const k = el.dataset.k; if (!PAGES.some(p => p[0] === k)) return; toPage(k); render(); return; }
    if (a === 'need') { AIRP.side = 'out'; AIRP.q = ''; AIRP.kind = el.dataset.k; AIRP.og = {}; AIRP.more = 0; render(); const b = document.querySelector('.arp-board'); if (b) b.scrollIntoView({ block: 'start', behavior: G.still() ? 'auto' : 'smooth' }); return; }
    if (a === 'tip') { setRoute(Number(el.dataset.a), Number(el.dataset.b)); AIRP.d = el.dataset.id || ''; render(); return; }
    if (a === 'to-bar') { const b = document.getElementById('arp-bar'); if (b) b.scrollIntoView({ block: 'start', behavior: G.still() ? 'auto' : 'smooth' }); return; }
    if (a === 'side') { AIRP.side = el.dataset.k === 'in' ? 'in' : 'out'; AIRP.on = ''; AIRP.more = 0; AIRP.pick = null; AIRP.sure = 0; render(); return; }
    /* the row of a flight: the links and buttons in it do their own work. While flights are being chosen a tap chooses */
    if (a === 'show') {
      const i = e.target.closest('a,button,input,label,select'), id = el.dataset.id; if (i && i !== el) return;
      if (AIRP.pick && !i) { if ((S.nation.air || []).some(r => r.id === id)) picked(id, !AIRP.pick[id]); return; }
      AIRP.on = AIRP.on === id ? '' : id; AIRP.cam = null; render(); return;
    }
    if (a === 'grp') { const k = el.dataset.k; AIRP.og = { ...(AIRP.og || {}), [k]: el.getAttribute('aria-expanded') !== 'true' }; render(); return; }
    if (a === 'unfold' || a === 'fold') { AIRP.og = Object.fromEntries([...(S.nation.air || []).map(r => r.a), 'j'].map(k => [k, a === 'unfold'])); if (a === 'fold') AIRP.on = ''; render(); return; }
    if (a === 'more') { AIRP.more = (AIRP.more || 0) + 1; render(); return; }
    if (a === 'fewer') { AIRP.more = 0; render(); return; }
    if (a === 'unfind') { AIRP.q = ''; AIRP.kind = ''; AIRP.og = {}; AIRP.more = 0; render(); return; }
    if (a === 'several' || a === 'several-no') { AIRP.pick = a === 'several' ? {} : null; AIRP.sure = 0; AIRP.end = ''; AIRP.on = ''; if (a === 'several') AIRP.og = Object.fromEntries((S.nation.air || []).map(r => [r.a, true])); render(); return; }
    if (a === 'pick-all' || a === 'pick-bad') { const T = territory(); AIRP.pick = { ...(AIRP.pick || {}) }; for (const r of sought(rows(T, Date.now()))) if (mayClose(r) && (a === 'pick-all' || r.loss)) AIRP.pick[r.id] = 1; AIRP.sure = 0; render(); return; }
    if (a === 'sure' || a === 'unsure') { AIRP.sure = a === 'sure' ? 1 : 0; render(); return; }
    if (a === 'close-many') { if (AIRP.sure && AIRP.pick) close(Object.keys(AIRP.pick)); return; }
    if (a === 'see') { const v = el.dataset.v; AIRP.v = v === 'all' ? 'all' : 'reach'; if (v !== 'all') AIRP.tab = v === 'mine' ? 'own' : 'out'; AIRP.cam = null; render(); return; }
    if (a === 'tab') { AIRP.tab = el.dataset.k === 'own' ? 'own' : 'out'; AIRP.cam = null; render(); return; }
    if (a === 'zoom') { const cv = document.getElementById('arp-cv'); if (!cv) return; if (el.dataset.k === 'fit') { AIRP.cam = null; near(cv); again(); } else zoomBtn(cv, el.dataset.k === 'in' ? 1.6 : 1 / 1.6); return; }
    if (a === 'start') { const c = Number(el.dataset.c); if (Number.isInteger(c)) setRoute(c, null); return; }
    if (a === 'swap') { setRoute(Number(el.dataset.a), Number(el.dataset.b)); const b = document.querySelector('.arp-swap[data-air]') || document.getElementById('arp-from'); if (b) b.focus({ preventScroll: true }); return; }
    if (a === 'to-no') { AIRP.to = null; AIRP.m = ''; render(); const b = document.getElementById('arp-from') || document.querySelector('.arp-list button'); if (b) b.focus({ preventScroll: true }); return; }
    if (a === 'week') { const c = Number(el.dataset.c); if (Number.isInteger(c)) setRoute(null, c); return; }
    if (a === 'ways') { const p = document.querySelector('#arp-pick h3'); if (p) { p.focus({ preventScroll: true }); p.parentElement.scrollIntoView({ block: 'start', behavior: G.still() ? 'auto' : 'smooth' }); } return; }
    if (a === 'pick') { const c = Number(el.dataset.c); if (Number.isInteger(c)) choose(c); return; }
    if (a === 'map') { if (el._mv > 6) { el._mv = 0; return; } const b = el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let hit = null, bd = 18; for (const s of spots) { const d = Math.hypot(s.x - x, s.y - y) + (s.on ? 0 : 4); if (d < bd) { bd = d; hit = s; } } if (hit) choose(hit.c, true); return; }
    if (a === 'open') { open(el.dataset.k, el.dataset.id || ''); return; }
    if (a === 'up' || a === 'max') { upgrade(el.dataset.id, a === 'max', Number(el.dataset.n)); return; }
    if (a === 'joint') { const T = territory(), Q = route(T, Date.now()); if (!Q || JV.busy) return; const { B, W } = Q; if (!W) return; JV.k = 'air'; JV.to = T.list[B.hi].id; JV.air = { a: W.A.c, b: B.c }; const C = G.myCall(); JV.call = !!C && jvcOpen(C, Date.now()) && C.k === 'air' && C.ans.some(a => a.u === JV.to); jvPropose(); return; }
    if (a === 'ask') { AIRP.end = el.dataset.id; render(); return; }
    if (a === 'keep') { AIRP.end = ''; render(); return; }
    if (a === 'close') { close(el.dataset.id); return; }
    if (a === 'ventures') { airVentures(); return; }
    if (a === 'world') { airToMap(); return; }
    if (a === 'st-add' || a === 'st-del') {
      const al = AIRP.al, c = Number(el.dataset.c), T = territory(), B = airPorts(T).at.get(c); if (!Number.isInteger(c)) return;
      /* one Airport of each nation: another of the same takes its place */
      al.st = al.st.filter(x => x !== c && (a === 'st-del' || !B || (airPorts(T).at.get(x) || {}).hi !== B.hi)); if (a === 'st-add' && al.st.length < JV_RULES.line.max - 1) al.st = al.st.concat(c);
      AIRP.m = ''; JV.msg = ''; render(); return;
    }
    if (a === 'fleet-go') { proposeFleet(); return; }
    if (a === 'fleet-no') { AIRP.al = { hub: null, st: [], nm: '' }; JV.msg = ''; render(); return; }
    if (a === 'far-go') { openFar(); return; }
    if (a === 'best') { const o = best(territory(), Date.now()).find(o => o.k === el.dataset.k && String(o.B.c) === el.dataset.c && o.id === (el.dataset.id || '')); if (o) { open(o.k, o.id, o); if (AIRP.m) { AIRP.pg = 'new'; AIRP.fr = o.W.A.c; AIRP.to = o.B.c; render(); } } return; }
    if (a === 'first-no') { AIRP.first = 0; AIRP.firstOff = 1; render(); return; }
    if (a === 'toll') { setToll(Number(el.dataset.p)); return; }
    if (a === 'shut') { setShut(AIRP.shut, true); return; }
    if (a === 'reopen') { setShut(el.dataset.id, false); return; }
    if (a === 'treaty') { G.toTreaty(); return; }
    if (a === 'trade') { G.toTrade(); return; }
  }
  /* the tabs by the arrow keys, as the game's other tabs */
  const onKey = e => { const t = e.target; if (!t || !t.closest || !t.closest('.arp-pg')) return; const i = PAGES.findIndex(([k]) => 'arp-t-' + k === t.id), to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: PAGES.length - 1 }[e.key]; if (to === undefined || i < 0) return; e.preventDefault(); const k = PAGES[(to + PAGES.length) % PAGES.length][0]; toPage(k); render(); const b = document.getElementById('arp-t-' + k); if (b) b.focus({ preventScroll: true }); };
  if (typeof window !== 'undefined' && window.addEventListener) { window.addEventListener('resize', draw); window.addEventListener('scroll', dockSee, { passive: true }); document.addEventListener('keydown', onKey); document.addEventListener('visibilitychange', draw); }
  return { view, on, field, portUps, upgrade, rows, ownGains, closeCosts, others, from, auto, route, otherStart, whyNot, best, three, setShut, setToll, shutWhy, open, openFar, farWhyNot, close, flightNo, spots: () => spots };
};
