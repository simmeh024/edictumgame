/* ───────── Citadel Ares: the form, the pop-up and the boxes of a casus belli (#840; docs/ca-casus.md; a lazy page) ─────────
   open: the form for nation id: a reason, one to three demands of different kinds, and what follows. Its hexes are picked
   on a small map of the border, stretch by stretch. A press sends it (civic op caCasus) under the form's own id, so a
   request sent twice makes one. pop: the pop-up of one sent to this nation. box: the war box of another nation, where one
   is sent, counts down, and its war begins. office: this nation's own, on the War Room.
   giveIn: what giving in to one means, line by line, before the press that does it (#842). counter: the counter-offer: fewer
   of its hexes, less of the rest, or an apology. pop also shows a counter-offer to its sender, who takes it there, and
   a settlement to the side that waited for it. Each is one press of civic op caCasusAns; reparations are set aside from
   the stock before it, as in any land deal, and come back if the server refuses.
   The time to answer follows the player it is sent to (#841): the form and the boxes say how it runs, or that a nation
   nobody has played for 14 days has none and the war begins with the same press; the pop-up of one, and of the war it led
   to, has a button for everything its nation can do at once (ready).
   The rules and the words of a demand are the server's (lazy page cacasuscore, written from functions/ca-casus-core.js).
   G is what the game lends this file (LZ_API.cacasus, game/parts/js/2026-12-23-ca-casus.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).cacasus = function (G) {
  'use strict';
  const { S, CCB, MAP, HEX_R, HEX_W, esc, cap1, toast, fmtDate, MAP_NUM, stockNow, ldSetAside, ldGiveBack, ldEscOf, ldPayWords, ldNetPay, ldTotal, ldStep, can, peaceWhen, placePhrase, findNation, myId, territory, cityList, cityLabel, cityState, alliancesOf, hexDist, caCfg, regMs, lzMod, cpwVs, casName, reach, casOf, casHold, casSeen, casGone, casDraw, casTick, casLeft, warOf, warCas, casFade, casZone, casClock, CAS_READY, cptBeside, list, declareWar, cundBtn, go, centerMain, updateMapPanel, redrawMaps, NEAR_Z } = G;
  const K = () => lzMod('cacasuscore');
  const FRONT_R = 4, FRONTS = 6;
  const times = (now, who) => { const C = K(), v = {}; for (const k of Object.values(C.CAS_CFG)) v[k] = caCfg(k); return { T: C.casTimes(v, now, regMs, who), bl: C.casBlame(v, now, regMs) }; };
  /* how the time to answer of nation x runs (casWindow), and for how many days nobody has played it. test: a computer nation
     that counts as one nobody plays; lost: nobody may begin a war with it */
  function clockOf(x, test) {
    const C = K(), F = casFade(x), npc = !x || x.npc;
    return { who: npc ? (test ? 'gone' : '') : C.casWindow(F.st, false), days: npc ? 14 : F.d, lost: !npc && C.CAS_LOST.includes(F.st) };
  }
  /* a span of time, from now on: "2 h 30 min" */
  const span = ms => esc(casLeft(ms, 0));
  /* the other side's own clock, on one of this nation's: when it is night there, they will not open the game soon */
  function theirClock(c, nm) { const z = c.u === S.uid ? casZone(c) : null; return z === null ? '' : `<p class="hint cas-zone">It is about <b data-cas-z="${z}">${esc(casClock(z))}</b> in ${nm}.</p>`; }
  const count = t => `<b data-cas-t="${t}">${esc(casLeft(t))}</b>`;
  const when = t => esc(peaceWhen(t, Date.now()));

  /* ── the other nation's land, cities and alliances to choose from ── */
  /* the hexes within FRONT_R of hex c */
  function around(c) {
    const cells = [c], had = new Set(cells); let fr = [c];
    for (let d = 0; d < FRONT_R; d++) { const nx = []; for (const a of fr) for (let k = 0; k < 6; k++) { const v = MAP.nbr[a * 6 + k]; if (v >= 0 && !had.has(v)) { had.add(v); nx.push(v); cells.push(v); } } fr = nx; }
    return cells;
  }
  /* stretches of the border: the hexes of theirs nearest to ours, each stretch the ones around the next nearest */
  function fronts(id) {
    const T = territory(), mi = T.byId[myId()], ei = T.byId[id], out = [];
    if (mi === undefined || ei === undefined) return out;
    const towns = new Set(cityState(T).all.filter(c => c.fid === id).map(c => c.c).concat(T.list[ei].cap)), seen = new Uint8Array(MAP.N);
    let ring = [];
    for (let i = 0; i < MAP.N; i++) if (T.owner[i] === mi) { seen[i] = 1; ring.push(i); }
    while (ring.length && out.length < FRONTS) {
      const next = [];
      for (const c of ring) for (let k = 0; k < 6; k++) {
        const v = MAP.nbr[c * 6 + k]; if (v < 0 || seen[v]) continue; seen[v] = 1; next.push(v);
        if (T.owner[v] === ei && !towns.has(v) && out.length < FRONTS && out.every(o => hexDist(o, v) > FRONT_R * 2 - 1)) out.push(v);
      }
      ring = next;
    }
    return out.map(c => {
      return { c, cells: around(c).map(i => ({ i, t: T.owner[i] === ei ? (towns.has(i) ? 'town' : 'them') : T.owner[i] === mi ? 'me' : MAP.T[i] >= 2 ? 'land' : 'sea' })) };
    });
  }
  function options(id) {
    const x = findNation(id), T = territory(), i = T.byId[id], cap = i === undefined ? -1 : T.list[i].cap;
    return { fronts: fronts(id), cities: x.npc ? [] : cityList(x.n).filter(c => c.c !== cap).map(c => ({ c: c.c, nm: cityLabel(x.n, c) })),
      pacts: alliancesOf(id).filter(A => !A.npc && A.srv).map(A => ({ a: A.id, nm: A.name })) };
  }

  /* ── the form ── */
  const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const newId = () => 'cb' + Array.from(crypto.getRandomValues(new Uint8Array(10)), b => ABC[b % ABC.length]).join('');
  function open(id) {
    const x = findNation(id);
    if (!x || x.me || document.querySelector('[aria-modal="true"]')) return false;
    const o = options(id);
    CCB.f = { id: newId(), d: id, r: '', on: {}, hex: new Set(), at: 0, city: o.cities[0] ? o.cities[0].c : -1, leave: o.pacts[0] ? o.pacts[0].a : '', tribute: 14, pay: 25, o, err: '' };
    dialog('cas-form', 'War office', `A casus belli for ${esc(x.n.name)}`, formBody());
    return true;
  }
  /* the overlay both share: the title, and a body that is drawn again */
  function dialog(cls, eyebrow, title, body) {
    if (!CCB.opener) CCB.opener = document.activeElement;
    const o = document.createElement('div'); o.id = 'cas-dlg'; o.className = 'm50-bg cas-bg'; o.dataset.ca = 'ca1';
    o.innerHTML = `<div class="m50 cas ${cls}" role="dialog" aria-modal="true" aria-labelledby="cas-h"><p class="eyebrow">${eyebrow}</p><h2 class="h2" id="cas-h" tabindex="-1">${title}</h2><div id="cas-body">${body}</div></div>`;
    document.body.appendChild(o); document.getElementById('cas-h').focus({ preventScroll: true });
  }
  const demands = f => Object.keys(K().CAS_DEMANDS).filter(k => f.on[k]).map(k => k === 'hex' ? { k, c: [...f.hex] } : k === 'city' ? { k, c: f.city, nm: (f.o.cities.find(c => c.c === f.city) || {}).nm }
    : k === 'tribute' ? { k, n: f.tribute } : k === 'pay' ? { k, n: f.pay } : k === 'leave' ? { k, a: f.leave, nm: (f.o.pacts.find(p => p.a === f.leave) || {}).nm } : { k });
  /* the hexes of a counter-offer: those demanded that this nation still holds, each stretch of them on a map of its own */
  function stretches(cells) {
    const T = territory(), mi = T.byId[myId()], out = [];
    for (const c of cells) if (!out.some(F => F.cells.some(x => x.i === c))) out.push({ c, cells: around(c).map(i => ({ i, t: cells.includes(i) ? 'them' : T.owner[i] === mi ? 'me' : MAP.T[i] >= 2 ? 'land' : 'sea' })) });
    return out;
  }
  const pick = (id, label, val, opts) => `<label class="cas-pick" for="${id}"><span class="lbl">${label}</span><select class="input" id="${id}">${opts.map(([v, n]) => `<option value="${esc(v)}"${String(v) === String(val) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
  function hexMap(f) {
    const F = f.o.fronts[f.at], C = K(), W = MAP.COLS * HEX_W, x0 = MAP.cx[F.c], y0 = MAP.cy[F.c], max = f.max || C.CAS_HEX_MAX, full = f.hex.size >= max;
    const at = i => { let dx = MAP.cx[i] - x0; if (dx > W / 2) dx -= W; else if (dx < -W / 2) dx += W; return [dx, MAP.cy[i] - y0]; };
    const poly = (x, y) => Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 180 * (60 * k - 90); return `${(x + Math.cos(a) * HEX_R).toFixed(1)},${(y + Math.sin(a) * HEX_R).toFixed(1)}`; }).join(' ');
    const w = (FRONT_R * 2 + 1) * HEX_W + 4, h = (FRONT_R * 1.5 * 2 + 2) * HEX_R + 4;
    const cells = F.cells.map(({ i, t }) => { const [x, y] = at(i), on = f.hex.has(i);
      return t !== 'them' ? `<polygon class="cas-x cas-${t}" points="${poly(x, y)}"/>`
        : `<polygon class="cas-x cas-them${on ? ' on' : ''}" id="cas-hx-${i}" data-cas="hex" data-c="${i}" role="checkbox" tabindex="0" aria-checked="${on}"${full && !on ? ' aria-disabled="true"' : ''} aria-label="A hex ${esc(placePhrase(i))}" points="${poly(x, y)}"/>`; }).join('');
    return `<div class="cas-map"><svg viewBox="${(-w / 2).toFixed(1)} ${(-h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}" role="group" aria-label="${f.ans ? 'The hexes they demand' : 'Their land by your border'}">${cells}</svg>
      <p class="cas-key"><span><i class="cas-k-them"></i>${f.ans ? 'Demanded: press to offer' : 'Theirs: press to choose'}</span>${[['me', 'Yours'], ['town', 'A city']].filter(([t]) => F.cells.some(c => c.t === t)).map(([t, n]) => `<span><i class="cas-k-${t}"></i>${n}</span>`).join('')}</p>
      <p class="hint" aria-live="polite">${f.hex.size} of ${max} chosen.${f.o.fronts.length > 1 ? ` <button type="button" class="linkish" id="cas-front" data-cas="front">${f.ans ? 'The next stretch' : 'Another stretch of their land'}</button>` : ''}</p></div>`;
  }
  function formBody() {
    const f = CCB.f, C = K(), x = findNation(f.d), nm = esc(casName(f.d, '')), now = Date.now(), W = clockOf(x, f.nw), { T, bl } = times(now, W.who), n = Object.values(f.on).filter(Boolean).length;
    const none = { hex: f.o.fronts.length ? '' : 'They hold no land you can reach.', city: f.o.cities.length ? '' : 'They have no city beside their capital.', leave: f.o.pacts.length ? '' : 'They are in no alliance.' };
    const sub = { hex: () => hexMap(f), city: () => pick('cas-city', 'Which city', f.city, f.o.cities.map(c => [c.c, c.nm])), leave: () => pick('cas-leave', 'Which alliance', f.leave, f.o.pacts.map(p => [p.a, p.nm])),
      tribute: () => pick('cas-tribute', 'For how long', f.tribute, C.CAS_DAYS.map(d => [d, d + ' days'])), pay: () => pick('cas-pay', 'How much', f.pay, C.CAS_SHARES.map(s => [s, s + '% of their stockpile'])), sorry: () => '' };
    const rows = Object.entries(C.CAS_DEMANDS).map(([k, D]) => { const no = none[k] || '', off = !!no || (!f.on[k] && n >= C.CAS_DEM_MAX);
      return `<li class="${f.on[k] ? 'on' : ''}"><label class="cas-d"><input type="checkbox" id="cas-d-${k}" data-k="${k}"${f.on[k] ? ' checked' : ''}${off ? ' disabled' : ''}><span><b>${D.n}</b><small>${no || D.s}</small></span></label>${f.on[k] ? sub[k]() : ''}</li>`; }).join('');
    const m = demands(f), ok = C.casDemands(m), v = x && !x.npc ? cpwVs(f.d) : null, mine = [...CCB.out.values()].filter(c => c.st === 'on' && c.x >= now).length;
    f.now = W.who === 'gone';
    const stop = !T ? C.CAS_WHY.ca_cas_unset : W.lost ? C.CAS_WHY.ca_cas_fade : v && v.out && v.out.why ? v.out.say : mine >= C.CAS_LIVE_MAX ? C.CAS_WHY.ca_cas_many : '';
    const miss = !f.r ? 'Choose your reason.' : !n ? 'Choose at least one demand.' : !ok ? 'Choose the hexes you demand.' : '';
    return `<p>A war with a player begins with one: your reason, and what you demand. The whole region can read it.</p>
      <fieldset class="cas-f"><legend class="lbl-h">Your reason</legend><div class="cas-rs">${Object.entries(C.CAS_REASONS).map(([k, R]) => `<label class="cas-r"><input type="radio" name="cas-r" id="cas-r-${k}" value="${k}"${f.r === k ? ' checked' : ''}><span>${R.n}</span></label>`).join('')}</div></fieldset>
      <fieldset class="cas-f"><legend class="lbl-h">Your demands, one to three</legend><ul class="cas-ds">${rows}</ul></fieldset>
      ${ok ? `<p class="cas-sum">You demand that ${nm} ${esc(C.casList(m))}.</p>` : ''}
      ${x && x.npc && reach() ? `<label class="cas-d cas-test"><input type="checkbox" id="cas-nw"${f.nw ? ' checked' : ''}><span><b>As if nobody had played it for 14 days</b><small>For a test: no nation goes quiet in the Forbidden Reach.</small></span></label>` : ''}
      ${T && f.now && !W.lost ? `<p class="cas-now"><b>Nobody has played ${nm} for ${W.days} days: the war starts at once.</b> It gets your demands, and no time to answer them.</p>` : ''}
      ${T && !W.lost ? `<ul class="cas-then">${f.now ? `<li>The war begins the moment you send it.${cptBeside(f.d)}</li>` : W.who === 'away' ? `<li>${nm} has <b>${span(T.ws)}</b> to answer from when it next opens the game, and until ${when(T.w)} at the latest. Then either of you may begin the war, for ${span(T.x - T.w)}.</li>` : `<li>${nm} has until <b>${when(T.w)}</b> to answer. Then either of you may begin the war, until ${when(T.x)}.</li>`}<li>If it ends without a battle, it counts against your reputation until ${esc(fmtDate(bl))}.</li><li>You can send ${nm} no other before ${when(T.a)}. Once this one has run out, ${nm} may send you one.</li></ul>` : ''}
      ${stop || f.err ? `<p class="war-msg" role="alert">${esc(stop || f.err)}</p>` : ''}
      <div class="row cas-foot"><button type="button" class="btn danger solid" id="cas-send" data-cas="send"${stop || miss || CCB.busy ? ' disabled' : ''}${miss ? ' aria-describedby="cas-miss"' : ''}>${CCB.busy ? 'Sending…' : f.now ? 'Send it and begin the war' : 'Send it'}</button><button type="button" class="btn ghost" id="cas-close" data-cas="close">Cancel</button>${miss && !stop ? `<span class="hint" id="cas-miss">${miss}</span>` : ''}</div>`;
  }
  /* drawn again, the focus kept on what was pressed */
  function draw() {
    const b = document.getElementById('cas-body'); if (!b || !CCB.f) return;
    const a = document.activeElement && document.activeElement.id; b.innerHTML = CCB.f.ans === 'offer' ? offerBody() : CCB.f.ans ? giveBody() : formBody();
    const el = a && document.getElementById(a); if (el && !el.disabled) el.focus({ preventScroll: true });
  }
  async function send() {
    const f = CCB.f, C = K(); if (!f || CCB.busy) return;
    const q = C.casInput({ id: f.id, d: f.d, r: f.r, m: demands(f), nw: f.nw === true }), said = f.now === true; if (!q) { f.err = C.CAS_WHY.ca_cas_bad; draw(); return; }
    CCB.busy = true; f.err = ''; draw(); let r = null, why = '';
    try { const api = await window.claude.use('civic'); r = await api.request({ op: 'caCasus', ...q }); }
    catch (e) { const code = e && e.code; why = code === 'unavailable' || code === 'internal' || !(e && e.message) ? 'The server could not be reached. Check your connection and try again.' : e.message + (e.details && e.details.until ? ` You can send one ${peaceWhen(e.details.until, Date.now())}.` : ''); }
    CCB.busy = false;
    if (r && r.ok && r.casus) {
      const c = r.casus; CCB.out.set(c.id, c); CCB.live.set(c.id, c); if (CCB.f === f) casGone();
      const nm = casName(c.d, c.dn);
      toast(c.nw ? `Sent. Nobody has played ${nm} for 14 days, so the war may begin at once.` : c.aw ? `Sent. ${nm} has ${casLeft(c.ws, 0)} to answer from when it next opens the game, and until ${peaceWhen(c.w, Date.now())} at the latest.` : `Sent. ${nm} has until ${peaceWhen(c.w, Date.now())} to answer.`);
      casTick(); casDraw();
      /* the form said so, so the same press begins the war. When only the server knew, the war box offers it */
      if (c.nw && said) declareWar(c.d);
      return;
    }
    f.err = why || 'It could not be sent just now. Try again in a moment.'; draw();
  }

  /* ── the pop-up of one sent to this nation ── */
  const asks = (c, you) => `<ul class="cas-asks">${c.m.map(m => `<li>${esc(cap1(K().casSay(m, you)))}${m.k === 'hex' || m.k === 'city' ? ` <span class="hint">${esc(placePhrase(m.k === 'hex' ? m.c[0] : m.c))}</span> <button type="button" class="linkish small" data-cas="show" data-c="${m.k === 'hex' ? m.c[0] : m.c}">Show on the map</button>` : ''}</li>`).join('')}</ul>`;
  const writeTo = id => { const x = findNation(id); return x && !x.npc ? `<button type="button" class="btn ghost" data-cas="close" data-act="dm-open" data-id="${esc(id)}">Write to them</button>` : ''; };
  /* kind: '' for one sent to this nation, 'w' for the war it led to, 'o' for a counter-offer to one of its own, 'g' for one
     that was settled */
  function pop(c, kind) {
    if (kind === 'o') popOffer(c); else if (kind === 'g') popSettled(c); else if (kind === 'w') popWar(c); else popSent(c);
    const d = document.getElementById('cas-dlg'); if (d) d.dataset.id = c.id + (kind || '');
  }
  function popOffer(c) {
    const who = esc(casName(c.d, c.dn)), now = Date.now();
    dialog('cas-pop', 'A counter-offer', `${who} makes you a counter-offer`, `<p>You demanded that it ${esc(K().casList(c.m))}. It offers to:</p>${asks({ m: c.o.m }, false)}
      <p class="lbl-h">If you take it</p>${effects(c, c.o.m, c.o.pay)}<p class="cas-clock">You can take it until ${when(c.x)}${now < c.w ? `, or begin the war from ${when(c.w)}` : ', or begin the war'}.</p><p class="war-msg" id="cas-err" role="alert" hidden></p>
      <div class="row cas-foot"><button type="button" class="btn" id="cas-take" data-cas="take" data-id="${esc(c.id)}">Take it</button><button type="button" class="btn ghost" data-cas="no" data-id="${esc(c.id)}">Refuse it</button><button type="button" class="btn ghost" id="cas-close" data-cas="close">Not now</button>${writeTo(c.d)}</div>`);
  }
  function popSettled(c) {
    const mine = c.u === S.uid, who = esc(mine ? casName(c.d, c.dn) : casName(c.u, c.un));
    dialog('cas-pop', 'No war', c.g.o ? `${who} takes your counter-offer` : `${who} gives in to your casus belli`, `<p>There is no war. This is what you agreed:</p>${effects(c, c.g.m, c.g.pay)}${mine && c.hon ? '<p class="cas-won"><b>Won Without a Shot.</b> Your demands were met with no war, and the region will remember it.</p>' : ''}
      <div class="row cas-foot"><button type="button" class="btn" id="cas-close" data-cas="close">Close</button>${writeTo(mine ? c.d : c.u)}</div>`);
  }
  /* what may be answered to one sent to this nation: giving in until the war, one counter-offer in its time to answer */
  function answers(c) {
    const C = K(), now = Date.now(), may = a => !C.casAnswerWhy(c, S.uid, a, now), b = (a, t, cls) => `<button type="button" class="btn ${cls}" data-cas="${a}" data-id="${esc(c.id)}">${t}</button>`;
    return c.d === S.uid && can() ? (may('offer') ? b('counter', 'Make a counter-offer…', '') : '') + (may('give') ? b('give', 'Give in…', 'ghost') : '') + (may('no') && !c.no ? b('no', 'Refuse', 'ghost') : '') : '';
  }
  function popSent(c) {
    const now = Date.now(), who = esc(casName(c.u, c.un)), R = K().CAS_REASONS[c.r];
    dialog('cas-pop', 'An ultimatum', `${who} has sent you a casus belli`, `<p>${R ? esc(R.s) : ''} So says ${who}, and it demands that you:</p>${asks(c, true)}
      <p class="cas-clock">${c.nw ? `Nobody had played your nation for 14 days, so there was no time to answer. Either of you may begin the war until ${when(c.x)}.` : c.aw && now < c.w ? `You have ${span(c.ws)} to answer from the moment your game reaches the server, and until ${when(c.w)} at the latest. Then either of you may begin the war.` : now < c.w ? `You have ${count(c.w)}, until ${when(c.w)}. From then on either of you may begin the war.` : `Your time to answer has passed. Either of you may begin the war until ${when(c.x)}.`}</p>
      ${ready(c)}<p class="hint">You can answer later too, in the War Room. And tell your allies: each of them can join a war against you.</p>
      <div class="row cas-foot">${writeTo(c.u)}<button type="button" class="btn ghost" id="cas-close" data-cas="war">Open the War Room</button><button type="button" class="btn ghost" data-cas="close">Close</button></div>`);
  }

  /* what this nation can do now, each with its button: its answers while there is no war, an offer of peace once there is,
     and what the parts add (CAS_READY) */
  function ready(c) {
    if (!can()) return '';
    const C = K(), now = Date.now(), may = a => !C.casAnswerWhy(c, S.uid, a, now, warOf(c)), L = [], row = (b, t) => L.push(`<li>${b}<span>${t}</span></li>`), id = esc(c.id);
    if (may('offer')) row(`<button type="button" class="btn" data-cas="counter" data-id="${id}">Make a counter-offer…</button>`, 'Offer less than it demands, or an apology.');
    if (may('give')) row(`<button type="button" class="btn ghost" data-cas="give" data-id="${id}">${C.casAtWar(c, warOf(c), now) ? 'Accept the demands…' : 'Give in…'}</button>`, C.casAtWar(c, warOf(c), now) ? 'Do all that it demands, and the war is over at once.' : 'Do all that it demands, and there is no war.');
    if (may('no') && !c.no) row(`<button type="button" class="btn ghost" data-cas="no" data-id="${id}">Refuse</button>`, 'It is told so. The time to answer runs on, and until the war you can still give in.');
    if (c.st === 'war' && findNation(c.u)) row(`<button type="button" class="btn" data-cas="close" data-act="visit" data-id="${esc(c.u)}">Offer peace…</button>`, 'On its page: peace as things stand, or with your troops withdrawn.');
    for (const R of CAS_READY) if (R.on(c)) row(`<button type="button" class="btn ghost" data-cas="ready" data-k="${esc(R.k)}">${esc(R.n)}</button>`, esc(R.s));
    return L.length ? `<h3 class="lbl-h">What you can do now</h3><ul class="cas-ready">${L.join('')}</ul>` : '';
  }
  /* the war it led to, begun by the other side: what a nation that was away sees first when it comes back */
  function popWar(c) {
    const who = esc(casName(c.u, c.un)), R = K().CAS_REASONS[c.r], away = c.nw || c.aw;
    /* or one begun without a casus belli (#843): no reason, no demands, and its first attack still to come */
    if (c.nd) { dialog('cas-pop', 'War', `${who} is at war with you`, `<p>${who} declared war on ${esc(fmtDate(c.wt))} without a casus belli: it gave no reason, and no time to answer.</p>${Date.now() < c.w ? `<p class="cas-clock">Its first attack can set out in ${count(c.w)}, at ${when(c.w)}. You can attack it now.</p>` : ''}
      ${ready(c)}<div class="row cas-foot">${writeTo(c.u)}<button type="button" class="btn ghost" id="cas-close" data-cas="war">Open the War Room</button><button type="button" class="btn ghost" data-cas="close">Close</button></div>`); return; }
    /* or joined to stand by an ally of its that this nation attacked (#850) */
    if (c.al) { dialog('cas-pop', 'War', `${who} is at war with you`, `<p>${who} joined the war on ${esc(fmtDate(c.wt))} to stand by its ally ${esc(casName(c.al, c.aln))}. It can attack you now, and you can attack it. Your war with it has its own peace.</p>
      ${ready(c)}<div class="row cas-foot">${writeTo(c.u)}<button type="button" class="btn ghost" id="cas-close" data-cas="war">Open the War Room</button><button type="button" class="btn ghost" data-cas="close">Close</button></div>`); return; }
    dialog('cas-pop', 'War', `${who} is at war with you`, `<p>${away ? 'It came while you were away. ' : ''}${who} began the war on ${esc(fmtDate(c.wt))}${c.nw ? ', with no time to answer, as nobody had played your nation for 14 days' : ''}. ${R ? esc(R.s) + ' So it says, and it' : 'It'} demanded that you:</p>${asks(c, true)}
      ${ready(c)}<div class="row cas-foot">${writeTo(c.u)}<button type="button" class="btn ghost" id="cas-close" data-cas="war">Open the War Room</button><button type="button" class="btn ghost" data-cas="close">Close</button></div>`);
  }

  /* ── giving in, and a counter-offer (#842) ── */
  /* what carrying out m means, line by line, for the side of c that reads it. pay: the reparations as they are, or will be */
  function effects(c, m, pay, until) {
    const C = K(), give = c.d === S.uid, to = esc(casName(give ? c.u : c.d, give ? c.un : c.dn)), g = c.g || null, te = g ? g.te : 0, over = g && g.ok, L = [];
    for (const x of m) {
      if (x.k === 'hex') { const n = x.c.length, h = n === 1 ? 'hex' : 'hexes'; L.push(give ? `${n} ${h} ${esc(placePhrase(x.c[0]))} ${over ? 'went' : n === 1 ? 'goes' : 'go'} to ${to}.${over ? '' : ` Your game hands ${n === 1 ? 'it' : 'them'} over by itself, within three days.`}` : `${n} ${h} ${esc(placePhrase(x.c[0]))} ${over ? 'came' : n === 1 ? 'comes' : 'come'} to you.${over ? '' : ` ${to} has three days to hand ${n === 1 ? 'it' : 'them'} over.`}`); }
      else if (x.k === 'city') L.push(give ? `The city of ${esc(x.nm || 'yours')} ${over ? 'went' : 'goes'} to ${to}, which decides what becomes of it.` : `The city of ${esc(x.nm || 'theirs')} ${over ? 'came' : 'comes'} to you. Then you decide what becomes of it.`);
      else if (x.k === 'tribute') L.push(`${give ? `You pay ${to}` : `${to} pays you`} ${Math.round(C.CAS_TRIB * 100)}% of ${give ? 'your' : 'its'} spare materials every day, ${te ? `until ${when(te)}` : `for ${x.n} days`}.`);
      else if (x.k === 'pay') { const p = pay || {}; L.push(!ldTotal(p) ? (give ? 'Your stockpile is empty, so there are no reparations to pay.' : 'Its stockpile was empty: no reparations.') : give ? `You ${over ? 'paid' : 'pay'} ${esc(ldPayWords(p))} in reparations, ${x.n}% of your stockpile.` : `You ${over ? 'received' : 'receive'} ${esc(ldPayWords(ldNetPay(p)))} in reparations, after stamp duty.`); }
      else if (x.k === 'leave') L.push(give ? `You leave ${esc(x.nm || 'the alliance')}${over ? '' : ' at once'}, and may not join it again before ${when(until || c.a)}.` : `${to} leaves ${esc(x.nm || 'the alliance')}, and may not join it again before ${when(until || c.a)}.`);
      else L.push(give ? 'The region’s news carries your apology.' : `The region’s news carries the apology of ${to}.`);
    }
    /* in a war the truce says it (giveBody, and the box and the card of the peace) */
    if (!until && !(c.g && c.g.war)) L.push(`Neither of you can send the other a casus belli before ${when(c.a)}.`);
    return `<ul class="cas-then cas-does">${L.map(t => `<li>${t}</li>`).join('')}</ul>`;
  }
  /* the reparations of a share of the stock now, with what is set aside for either answer to it already (casAside) */
  const dealId = (c, a) => S.uid + '_' + K().casDeal(c.id, a);
  function payNow(c, m) {
    const p = K().casOfKind(m, 'pay'); if (!p) return {};
    const st = { ...stockNow(S.nation, Date.now()) }, all = K().casAside(S.uid, c.id);
    for (const e of ldEscOf(S.nation)) if (all.includes(e.id)) for (const k in e.r) st[k] = (st[k] || 0) + e.r[k];
    return K().casPay(st, p.n);
  }
  /* what is missing of it for answer a: a counter-offer's own stays set aside until the giving in is done, so the rest of the
     stock may be short of the share. → in words, or '' */
  function shortOf(c, a, pa) {
    const st = stockNow(S.nation, Date.now()), e = ldEscOf(S.nation).find(x => x.id === dealId(c, a)), o = {};
    for (const k in pa) { const v = Math.ceil(pa[k] - ((e && e.r[k]) || 0) - (st[k] || 0) - 1e-6); if (v > 0) o[k] = v; }
    return ldTotal(o) ? `The reparations your counter-offer set aside count too, and come back once you have given in. Until then you are ${ldPayWords(o)} short.` : '';
  }
  /* the hexes of list still this nation's to give */
  const ours = l => { const T = territory(), mi = T.byId[myId()]; return l.filter(i => mi !== undefined && T.owner[i] === mi && !T.isCap[i]); };
  /* one by its id; the war it led to knows it too, once its own days are over */
  const inOf = id => CCB.in.get(id) || CCB.out.get(id) || warCas(id);
  const atWar = c => K().casAtWar(c, warOf(c), Date.now());
  /* what is still asked for in the war: the hexes its enemy holds already are its enemy's */
  function leftOf(c, m) { const t = atWar(c) ? K().casTaken(m, warOf(c)) : []; return t.length ? m.map(x => x.k === 'hex' ? { ...x, c: x.c.filter(i => !t.includes(i)) } : x).filter(x => x.k === 'hex' ? x.c.length : x.k !== 'city' || !t.includes(x.c)) : m; }
  function answerOpen(c, ans) {
    if (!c || !can()) return;
    const o = document.getElementById('cas-dlg'), back = CCB.opener; if (o) { if (o.dataset.id) casSeen(o.dataset.id, true); o.remove(); }
    CCB.opener = back; const who = esc(casName(c.u, c.un)), hx = K().casOfKind(c.m, 'hex'), left = hx ? ours(hx.c) : [];
    CCB.f = { ans, c: c.id, on: {}, hex: new Set(), at: 0, max: left.length, left, o: { fronts: stretches(left) }, tribute: 0, pay: 0, err: '' };
    for (const x of c.m) if (x.n) CCB.f[x.k] = x.n;
    dialog('cas-form', 'War office', ans === 'offer' ? `A counter-offer to ${who}` : atWar(c) ? `Accept the demands of ${who}` : `Give in to ${who}`, ans === 'offer' ? offerBody() : giveBody());
  }
  const foot = (f, id, act, label, off, miss) => `${f.err ? `<p class="war-msg" role="alert">${esc(f.err)}</p>` : ''}<div class="row cas-foot"><button type="button" class="btn ${id === 'cas-give' ? 'danger solid' : ''}" id="${id}" data-cas="${act}"${off || miss || CCB.busy ? ' disabled' : ''}${miss ? ' aria-describedby="cas-miss"' : ''}>${CCB.busy ? 'Sending…' : label}</button>`;
  const gone = c => atWar(c) ? K().CAS_WHY.ca_cas_broke : c.st === 'war' ? 'The war has begun: it is too late to answer.' : c.st === 'gave' ? 'It is settled already.' : 'It has ended already.';
  /* why this nation cannot give in to c as it stands: a hex or a city gone, or its stock short; or '' */
  function giveStop(c) { const all = K().casHexes(leftOf(c, c.m)); return ours(all).length < all.length ? (atWar(c) ? 'You no longer hold everything they demand, so you cannot accept it now.' : K().CAS_WHY.ca_cas_lost) : shortOf(c, 'give', payNow(c, c.m)); }
  function giveBody() {
    const f = CCB.f, c = inOf(f.c), C = K(); if (!c || C.casAnswerWhy(c, S.uid, 'give', Date.now(), warOf(c))) return `<p>${c ? gone(c) : 'It has ended already.'}</p><div class="row cas-foot"><button type="button" class="btn" id="cas-close" data-cas="close">Close</button></div>`;
    const war = atWar(c), W = warOf(c), who = esc(casName(c.u, c.un)), left = leftOf(c, c.m), has = war ? C.casTaken(c.m, W).length : 0;
    const pa = payNow(c, c.m), stop = giveStop(c), may = !C.casAnswerWhy(c, S.uid, 'offer', Date.now()), until = war ? Math.max(c.a, Date.now() + W.T.r) : 0;
    return `<p>You do all that ${who} demands, and ${war ? 'the war is over at once' : 'there is no war'}:</p>${has ? `<p>${who} keeps the ${has === 1 ? 'hex' : has + ' hexes'} of them it has taken already.</p>` : ''}${effects(c, left, pa, until)}${war ? `<p class="cas-sum">A truce holds between you until ${when(until)}. Until then neither of you can send the other a casus belli or begin a war.</p>` : ''}${stop ? `<p class="war-msg" role="alert">${esc(stop)}</p>` : ''}
      ${foot(f, 'cas-give', 'giveNow', war ? 'Accept the demands' : 'Give in', stop)}${may ? `<button type="button" class="btn ghost" data-cas="counter" data-id="${esc(c.id)}">Make a counter-offer…</button>` : ''}<button type="button" class="btn ghost" id="cas-close" data-cas="close">Cancel</button></div>`;
  }
  const offered = (f, c) => Object.keys(K().CAS_DEMANDS).filter(k => f.on[k]).map(k => { const x = K().casOfKind(c.m, k) || { k }; return k === 'hex' ? { k, c: [...f.hex] } : x.n ? { k, n: f[k] } : { ...x }; });
  function offerBody() {
    const f = CCB.f, C = K(), c = inOf(f.c), why = c ? C.casAnswerWhy(c, S.uid, 'offer', Date.now()) : 'ca_cas_stale';
    if (why) return `<p>${esc(C.CAS_WHY[why])}</p><div class="row cas-foot"><button type="button" class="btn" id="cas-close" data-cas="close">Close</button></div>`;
    const nm = esc(casName(c.u, c.un)), n = Object.values(f.on).filter(Boolean).length, asked = k => C.casOfKind(c.m, k), city = asked('city');
    const no = { hex: asked('hex') && !f.left.length ? 'You hold none of them any more.' : '', city: city && !ours([city.c]).length ? 'You no longer hold it.' : '' };
    const words = { hex: x => `They demand ${x.c.length === 1 ? 'one hex' : x.c.length + ' hexes'}. Choose which to offer.`, city: x => cap1(C.casSay(x, true)) + '.', tribute: x => `They demand ${x.n} days.`, pay: x => `They demand ${x.n}% of your stockpile.`, leave: x => cap1(C.casSay(x, true)) + '.', sorry: x => x ? 'They demand one.' : 'Instead of what they demand. The region’s news carries it.' };
    const sub = { hex: () => hexMap(f), tribute: x => pick('cas-tribute', 'For how long', f.tribute, C.CAS_DAYS.filter(d => d <= x.n).map(d => [d, d + ' days'])), pay: x => pick('cas-pay', 'How much', f.pay, C.CAS_SHARES.filter(s => s <= x.n).map(s => [s, s + '% of your stockpile'])) };
    const rows = Object.entries(C.CAS_DEMANDS).filter(([k]) => k === 'sorry' || asked(k)).map(([k, D]) => { const off = !!no[k] || (!f.on[k] && n >= C.CAS_DEM_MAX);
      return `<li class="${f.on[k] ? 'on' : ''}"><label class="cas-d"><input type="checkbox" id="cas-d-${k}" data-k="${k}"${f.on[k] ? ' checked' : ''}${off ? ' disabled' : ''}><span><b>${D.n}</b><small>${esc(no[k] || words[k](asked(k)))}</small></span></label>${f.on[k] && sub[k] ? sub[k](asked(k)) : ''}</li>`; }).join('');
    const m = C.casDemands(offered(f, c)), less = m && C.casLess(c.m, m), miss = !n ? 'Choose what you offer.' : !m ? 'Choose the hexes you offer.' : !less ? 'That is all they demand. Offer less, or give in.' : '';
    return `<p>${nm} demands that you ${esc(C.casList(c.m, true))}. Offer less, or an apology instead. You can make one counter-offer.</p>
      <fieldset class="cas-f"><legend class="lbl-h">What you offer</legend><ul class="cas-ds">${rows}</ul></fieldset>
      ${less ? `<p class="cas-sum">You offer to ${esc(C.casList(less, true))}.</p><p class="lbl-h">If they take it</p>${effects(c, less, payNow(c, less))}` : ''}
      <ul class="cas-then"><li>${nm} can take it until ${when(c.x)}, or begin the war from ${when(c.w)}.</li>${less && C.casOfKind(less, 'pay') ? '<li>The reparations are set aside from your stockpile until then, and come back if it is not taken.</li>' : ''}<li>Until the war begins you can still give in to everything.</li></ul>
      ${foot(f, 'cas-offer', 'offerNow', 'Make this offer', '', miss)}<button type="button" class="btn ghost" id="cas-close" data-cas="close">Cancel</button>${miss ? `<span class="hint" id="cas-miss">${miss}</span>` : ''}</div>`;
  }
  /* its reparations set aside, and saved. The stock can grow in that very save (a reward, a day's income), and the share with
     it: what is then missing is set aside too, or the server would find it short */
  async function setAside(c, m, a) {
    const key = dealId(c, a); let pa = payNow(c, m);
    for (let i = 0; ldTotal(pa); i++) {
      if (!await ldSetAside(key, pa)) return false;
      const now = payNow(c, m); if (i === 2 || Object.keys(now).every(k => now[k] <= (pa[k] || 0))) return true;
      pa = now;
    }
    return true;
  }
  /* one answer sent: its reparations set aside first, and given back when the server says no. → '' or what went wrong */
  async function reply(c, a, m) {
    const key = dealId(c, a), away = 'The server could not be reached. Check your connection and try again.';
    if (a !== 'take' && a !== 'no' && !await setAside(c, m, a)) { ldGiveBack([key]); return 'The reparations could not be set aside just now. Try again in a moment.'; }
    let r = null; const war = a === 'give' && atWar(c);
    try { const api = await window.claude.use('civic'); r = await api.request({ op: 'caCasusAns', id: c.id, a, ...(a === 'offer' ? { m } : {}), cv: MAP_NUM }); }
    catch (e) { const code = e && e.code; if (code === 'unavailable' || code === 'internal' || code === 'deadline-exceeded' || !(e && e.message)) return away; ldGiveBack([key]); return e.message; }
    if (!r || !r.ok || !r.casus) return away;
    const n = r.casus; (n.u === S.uid ? CCB.out : CCB.in).set(n.id, n); CCB.live.set(n.id, n);
    /* taken in the same moment, by a computer nation: the line below says so, and no pop-up says it again */
    if (a === 'offer' && n.st === 'gave') casSeen(n.id + 'g', true);
    setTimeout(() => { try { ldStep(); } catch (e) { } }, 400);
    const mine = n.u === S.uid, who = casName(mine ? n.d : n.u, mine ? n.dn : n.un);
    toast(a === 'no' ? (mine ? `You refused the counter-offer of ${who}. It can still give in, until the war begins.` : `You refused the demands of ${who}. Until the war begins you can still give in.`) : war ? `You accepted the demands of ${who}. The war is over.` : a === 'give' ? `You gave in to ${who}. There is no war.` : a === 'take' ? `You took the counter-offer. There is no war with ${who}.` : n.st === 'gave' ? `${who} takes your counter-offer. There is no war.` : `Your counter-offer is with ${who}. It can take it until ${peaceWhen(n.x, Date.now())}.`);
    return '';
  }
  async function answer(a) {
    const f = CCB.f, c = f && inOf(f.c); if (!f || !f.ans || !c || CCB.busy) return;
    if (K().casAnswerWhy(c, S.uid, a, Date.now(), warOf(c)) || (a === 'give' && giveStop(c))) { draw(); return; }
    const m = a === 'offer' ? K().casLess(c.m, K().casDemands(offered(f, c))) : c.m; if (!m) return;
    CCB.busy = true; f.err = ''; draw(); const why = await reply(c, a, m); CCB.busy = false;
    if (why) { f.err = why; draw(); return; }
    if (CCB.f === f) casGone(); casTick(); casDraw();
  }
  async function take(el) {
    const c = CCB.out.get(el.dataset.id), d = document.getElementById('cas-dlg'), msg = document.getElementById('cas-err'); if (!c || !can() || CCB.busy) return;
    CCB.busy = true; el.disabled = true; const why = await reply(c, 'take'); CCB.busy = false; el.disabled = false;
    if (why) { if (msg && document.getElementById('cas-dlg') === d) { msg.textContent = why; msg.hidden = false; } else toast(why); return; }
    if (d && document.getElementById('cas-dlg') === d) { casSeen(c.id + 'o', true); casGone(); } casTick(); casDraw();
  }

  /* the demands refused, or a counter-offer: said at once, whatever window it is pressed in */
  async function refuse(el) {
    const c = inOf(el.dataset.id), d = document.getElementById('cas-dlg'); if (!c || !can() || CCB.busy || K().casAnswerWhy(c, S.uid, 'no', Date.now(), warOf(c))) return;
    CCB.busy = true; el.disabled = true; const why = await reply(c, 'no'); CCB.busy = false; el.disabled = false;
    if (why) { toast(why); return; }
    if (d && document.getElementById('cas-dlg') === d) { if (d.dataset.id) casSeen(d.dataset.id, true); casGone(); } casTick(); casDraw();
  }

  /* ── the war box ── */
  /* what a settlement still changed hands for: all of it but the hexes taken in the war (g.hd) */
  const agreed = c => { const t = c.g.hd || []; return !t.length ? c.g.m : c.g.m.map(x => x.k === 'hex' ? { ...x, c: x.c.filter(i => !t.includes(i)) } : x).filter(x => x.k === 'hex' ? x.c.length : x.k !== 'city' || !t.includes(x.c)); };
  /* where one stands, in words, seen by this nation */
  function status(c, x) {
    const C = K(), now = Date.now(), p = C.casPhase(c, now), mine = c.u === S.uid, nm = esc(x ? x.n.name : mine ? c.dn : c.un);
    if (p === 'gave') {
      const land = !c.g.ok, trib = c.g.te && c.g.te > now;
      if (!(c.a > now || trib)) return '';
      if (c.g.war) return `<div class="war-box calm cas-box" data-ca="ca1"><p class="war-k">Demands accepted</p><p>${mine ? `${nm} accepted your demands` : `You accepted the demands of ${nm}`}, and the war is over.${land ? ' The land is being handed over.' : ''}</p>${effects(c, agreed(c), c.g.pay)}</div>`;
      return `<div class="war-box calm cas-box" data-ca="ca1"><p class="war-k">Casus belli settled${c.g.o ? ' by a counter-offer' : ''}</p><p>${c.g.o ? `${mine ? `You took what ${nm} offered` : `${nm} took what you offered`}, and there is no war.` : mine ? `${nm} gave in to your demands, and there is no war.` : `You gave in to ${nm}, and there is no war.`}${land ? ' The land is being handed over.' : ''}</p>${effects(c, c.g.m, c.g.pay)}</div>`;
    }
    const brk = c.brk ? `<p>${mine ? `${nm} agreed to hand over land, and did not.` : `You agreed to hand over land, and it was not handed over.`} So this casus belli stands again.</p>` : '';
    const offer = !c.o ? '' : c.o.no ? `<p class="cas-off">${mine ? `You refused the counter-offer of ${nm}` : `${nm} refused your counter-offer`}: to ${esc(C.casList(c.o.m, !mine))}.</p>` : mine ? `<div class="cas-off"><p><b>${nm} makes you a counter-offer.</b> It offers to ${esc(C.casList(c.o.m))}.</p>${can() ? `<button type="button" class="btn" data-cas="offer" data-id="${esc(c.id)}">See the counter-offer…</button>` : ''}</div>` : `<p class="cas-off"><b>Your counter-offer:</b> to ${esc(C.casList(c.o.m, true))}. ${nm} can take it until ${when(c.x)}.</p>`;
    const act = mine ? '' : answers(c), row = `${c.no ? `<p class="cas-no">${mine ? `${nm} refused your demands.` : 'You refused its demands.'}</p>` : ''}${act ? `<div class="row">${act}</div>` : ''}`;
    if (p === 'wait' && c.aw && mine) return `<div class="war-box cas-box" data-ca="ca1"><p class="war-k">Casus belli: ${nm} has not seen it yet</p><p>It has <b>${span(c.ws)}</b> to answer from when it next opens the game, and until ${when(c.w)} at the latest. You demand that it:</p>${asks(c, false)}${theirClock(c, nm)}<p class="hint">After that either of you may begin the war, for ${span(c.x - c.w)}. At the latest in ${count(c.w)}.</p></div>`;
    if (p === 'wait') return `<div class="war-box cas-box" data-ca="ca1"><p class="war-k">Casus belli: ${count(c.w)} to answer</p><p>${mine ? `You gave ${nm} until ${when(c.w)}. You demand that it:` : `${nm} gives you until ${when(c.w)}${c.aw ? ' at the latest' : ''}. It demands that you:`}</p>${asks(c, !mine)}${offer}${theirClock(c, nm)}<p class="hint">From then on either of you may begin the war, until ${when(c.x)}.</p>${row}</div>`;
    if (p === 'ready') return `<div class="war-box cas-box" data-ca="ca1"><p class="war-k">Casus belli: the war may begin</p>${brk}<p>${c.nw && !c.brk ? `Nobody had played ${mine ? nm : 'your nation'} for 14 days, so there was no time to answer.` : mine ? `The time you gave ${nm} has passed.` : `The time ${nm} gave you has passed.`} Either of you may begin the war until ${when(c.x)}.</p>${mine ? '' : `<p>It demands that you:</p>${asks(c, true)}`}${offer}${row}</div>`;
    return '';
  }
  /* this nation's own has run out, or led to a war that is over: from when it can send the next */
  const held = (H, x) => `<div class="war-box calm cas-box" data-ca="ca1"><p>${H.c.nd ? `You began a war with ${esc(x.n.name)} without a casus belli on ${esc(fmtDate(H.c.at))}.` : H.c.al ? `You joined a war against ${esc(x.n.name)} on ${esc(fmtDate(H.c.at))}.` : `You sent ${esc(x.n.name)} a casus belli on ${esc(fmtDate(H.c.at))}.`} You can send the next one ${when(H.t)}.${x.npc ? '' : ` Until then only ${esc(x.n.name)} can send one.`}</p></div>`;
  const ASK = /<div class="row"[^>]*><button class="btn danger" data-act="war-ask"[^>]*>[^<]*<\/button><\/div>/;
  /* h: the box as it is; may: a war could be declared from it */
  function box(h, x, may) {
    const c = casOf(x.id), now = Date.now(), p = c ? K().casPhase(c, now) : '', nm = esc(x.n.name), H = casHold(x.id);
    if (!may) return p === 'wait' || p === 'ready' || p === 'gave' ? status(c, x) + h : h;
    if (p === 'gave') return x.npc ? status(c, x) + h : status(c, x);
    const sendB = `<button type="button" class="btn ${x.npc ? 'ghost' : 'danger'}" data-cas="open" data-id="${esc(x.id)}">Send a casus belli…</button>`;
    if (p === 'ready') return status(c, x) + h.replace('>Declare war…</button>', '>Begin the war…</button>');
    if (p === 'wait') return x.npc ? status(c, x) + h : status(c, x);
    if (x.npc) return H ? held(H, x) + h : reach() ? h + `<div class="row cas-npc" data-ca="ca1">${sendB}</div>` : h;
    if (H) return held(H, x);
    /* one it was sent has run out: this nation is free to send its own */
    const ran = c && c.d === S.uid && c.st !== 'war' ? `<p>The casus belli ${nm} sent you has run out, so you can send one now.</p>` : '';
    const W = clockOf(x), { T } = times(now, W.who), has = !T ? 'some time to answer' : W.who === 'away' ? `${span(T.ws)} to answer, from when it next opens the game` : `${span(T.w - now)} to answer`;
    if (W.lost) return `<div class="war-box calm cas-box" data-ca="ca1"><p>${esc(K().CAS_WHY.ca_cas_fade)}</p></div>`;
    const mine = `<div class="war-box calm cas-box" data-ca="ca1">${ran}<p>${W.who === 'gone' ? `<b>Nobody has played ${nm} for ${W.days} days: the war starts at once.</b> Send your casus belli, a reason and your demands, and it begins.` : `A war with ${nm} begins with a casus belli: your reason, and demands it has ${has}.`}</p><div class="row">${sendB}${W.who === 'gone' ? '' : cundBtn(x)}</div></div>`;
    return ASK.test(h) ? h.replace(ASK, mine) : mine;
  }
  function office() {
    const now = Date.now(), L = [...CCB.in.values(), ...CCB.out.values()].filter(c => c.st === 'on' ? now <= c.x : c.st === 'gave' && K().casOver(c) > now).sort((a, b) => (a.st === 'gave') - (b.st === 'gave') || a.w - b.w);
    return L.length ? `<section class="section cas-office" data-ca="ca1" aria-labelledby="cas-o-h"><h2 class="h2" id="cas-o-h">Casus belli</h2>${L.map(c => { const id = c.u === S.uid ? c.d : c.u, x = findNation(id);
      return status(c, x) + (x ? `<p><button type="button" class="linkish small" data-act="visit" data-id="${esc(id)}">Go to ${esc(x.n.name)}</button></p>` : ''); }).join('')}</section>` : '';
  }

  /* ── presses, changes and keys ── */
  function close() { if (CCB.busy) return; const o = document.getElementById('cas-dlg'); if (o && o.dataset.id) casSeen(o.dataset.id, true); casGone(); }
  function show(c) { close(); centerMain(c, NEAR_Z); const at = () => { S.mapSel = null; S.mapCell = c; S.mapTarget = null; S.mapClaim = null; S.mapSite = null; S.mapInspect = null; }; at(); if (S.view !== 'map') { go('map'); at(); } updateMapPanel(); redrawMaps(); }
  function hexAt(el) { const f = CCB.f, i = Number(el.dataset.c); if (!f || CCB.busy) return; if (f.hex.has(i)) f.hex.delete(i); else if (f.hex.size < (f.max || K().CAS_HEX_MAX)) f.hex.add(i); f.err = ''; draw(); const e2 = document.getElementById('cas-hx-' + i); if (e2) e2.focus({ preventScroll: true }); }
  function on(e, el) {
    const a = el.dataset.cas;
    if (a === 'send') send();
    else if (a === 'close') close();
    else if (a === 'war') { close(); go('war'); }
    else if (a === 'ready') { const R = CAS_READY.find(x => x.k === el.dataset.k); if (R && !CCB.busy) { close(); R.go(); } }
    else if (a === 'show') show(Number(el.dataset.c));
    else if (a === 'hex') hexAt(el);
    else if (a === 'give' || a === 'counter') { if (CCB.busy) return; if (!document.getElementById('cas-dlg')) CCB.opener = el; answerOpen(inOf(el.dataset.id), a === 'give' ? 'give' : 'offer'); }
    else if (a === 'giveNow') answer('give');
    else if (a === 'offerNow') answer('offer');
    else if (a === 'take') take(el);
    else if (a === 'no') refuse(el);
    else if (a === 'offer') { const c = CCB.out.get(el.dataset.id); if (c && c.o && !document.querySelector('[aria-modal="true"]')) { CCB.opener = el; pop(c, 'o'); } }
    else if (a === 'front' && CCB.f) { CCB.f.at = (CCB.f.at + 1) % CCB.f.o.fronts.length; draw(); }
  }
  function edit(e) {
    const f = CCB.f, t = e.target; if (!f || e.type !== 'change' || CCB.busy) return;
    if (t.name === 'cas-r') f.r = t.value;
    else if (t.id === 'cas-nw') f.nw = t.checked;
    else if (t.dataset.k) f.on[t.dataset.k] = t.checked;
    else if (t.id === 'cas-city') f.city = Number(t.value);
    else if (t.id === 'cas-leave') f.leave = t.value;
    else if (t.id === 'cas-tribute') f.tribute = Number(t.value);
    else if (t.id === 'cas-pay') f.pay = Number(t.value);
    else return;
    f.err = ''; draw();
  }
  function key(e, o) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    const x = e.target && e.target.closest && e.target.closest('[data-cas="hex"]');
    if (x && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); e.stopPropagation(); hexAt(x); return; }
    if (e.key !== 'Tab') return;
    const L = [...o.querySelectorAll('button,input,select,[tabindex="0"]')].filter(b => !b.disabled && b.getClientRects().length), i = L.indexOf(document.activeElement);
    if (!L.length) return;
    if (e.shiftKey && i <= 0) { e.preventDefault(); L[L.length - 1].focus(); } else if (!e.shiftKey && (i === L.length - 1 || !o.contains(document.activeElement))) { e.preventDefault(); L[0].focus(); }
  }
  return { open, pop, box, office, on, edit, key, fronts, demands, stretches, dialog, effects, agreed, writeTo, answerOpen };
};
