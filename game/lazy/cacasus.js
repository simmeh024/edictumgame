/* ───────── Citadel Ares: the form, the pop-up and the boxes of a casus belli (#840; docs/ca-casus.md; a lazy page) ─────────
   open: the form for nation id: a reason, one to three demands of different kinds, and what follows. Its hexes are picked
   on a small map of the border, stretch by stretch. A press sends it (civic op caCasus) under the form's own id, so a
   request sent twice makes one. pop: the pop-up of one sent to this nation. box: the war box of another nation, where one
   is sent, counts down, and its war begins. office: this nation's own, on the war office's page.
   The rules and the words of a demand are the server's (lazy page cacasuscore, written from functions/ca-casus-core.js).
   G is what the game lends this file (LZ_API.cacasus, game/parts/js/2026-12-23-ca-casus.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).cacasus = function (G) {
  'use strict';
  const { S, CCB, MAP, HEX_R, HEX_W, esc, cap1, toast, fmtDate, peaceWhen, placePhrase, findNation, myId, territory, cityList, cityLabel, cityState, alliancesOf, hexDist, caCfg, regMs, lzMod, cpwVs, casName, reach, casOf, casHold, casSeen, casGone, casDraw, casTick, casLeft, go, centerMain, updateMapPanel, redrawMaps, NEAR_Z } = G;
  const K = () => lzMod('cacasuscore');
  const FRONT_R = 4, FRONTS = 6;
  const times = now => { const C = K(), v = {}; for (const k of Object.values(C.CAS_CFG)) v[k] = caCfg(k); return { T: C.casTimes(v, now, regMs), bl: C.casBlame(v, now, regMs) }; };
  const count = t => `<b data-cas-t="${t}">${esc(casLeft(t))}</b>`;
  const when = t => esc(peaceWhen(t, Date.now()));

  /* ── the other nation's land, cities and alliances to choose from ── */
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
      const cells = [c], had = new Set(cells); let fr = [c];
      for (let d = 0; d < FRONT_R; d++) { const nx = []; for (const a of fr) for (let k = 0; k < 6; k++) { const v = MAP.nbr[a * 6 + k]; if (v >= 0 && !had.has(v)) { had.add(v); nx.push(v); cells.push(v); } } fr = nx; }
      return { c, cells: cells.map(i => ({ i, t: T.owner[i] === ei ? (towns.has(i) ? 'town' : 'them') : T.owner[i] === mi ? 'me' : MAP.T[i] >= 2 ? 'land' : 'sea' })) };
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
  const pick = (id, label, val, opts) => `<label class="cas-pick" for="${id}"><span class="lbl">${label}</span><select class="input" id="${id}">${opts.map(([v, n]) => `<option value="${esc(v)}"${String(v) === String(val) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
  function hexMap(f) {
    const F = f.o.fronts[f.at], C = K(), W = MAP.COLS * HEX_W, x0 = MAP.cx[F.c], y0 = MAP.cy[F.c], full = f.hex.size >= C.CAS_HEX_MAX;
    const at = i => { let dx = MAP.cx[i] - x0; if (dx > W / 2) dx -= W; else if (dx < -W / 2) dx += W; return [dx, MAP.cy[i] - y0]; };
    const poly = (x, y) => Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 180 * (60 * k - 90); return `${(x + Math.cos(a) * HEX_R).toFixed(1)},${(y + Math.sin(a) * HEX_R).toFixed(1)}`; }).join(' ');
    const w = (FRONT_R * 2 + 1) * HEX_W + 4, h = (FRONT_R * 1.5 * 2 + 2) * HEX_R + 4;
    const cells = F.cells.map(({ i, t }) => { const [x, y] = at(i), on = f.hex.has(i);
      return t !== 'them' ? `<polygon class="cas-x cas-${t}" points="${poly(x, y)}"/>`
        : `<polygon class="cas-x cas-them${on ? ' on' : ''}" id="cas-hx-${i}" data-cas="hex" data-c="${i}" role="checkbox" tabindex="0" aria-checked="${on}"${full && !on ? ' aria-disabled="true"' : ''} aria-label="A hex ${esc(placePhrase(i))}" points="${poly(x, y)}"/>`; }).join('');
    return `<div class="cas-map"><svg viewBox="${(-w / 2).toFixed(1)} ${(-h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}" role="group" aria-label="Their land by your border">${cells}</svg>
      <p class="cas-key"><span><i class="cas-k-them"></i>Theirs: press to choose</span>${[['me', 'Yours'], ['town', 'A city']].filter(([t]) => F.cells.some(c => c.t === t)).map(([t, n]) => `<span><i class="cas-k-${t}"></i>${n}</span>`).join('')}</p>
      <p class="hint" aria-live="polite">${f.hex.size} of ${C.CAS_HEX_MAX} chosen.${f.o.fronts.length > 1 ? ` <button type="button" class="linkish" id="cas-front" data-cas="front">Another stretch of their land</button>` : ''}</p></div>`;
  }
  function formBody() {
    const f = CCB.f, C = K(), x = findNation(f.d), nm = esc(casName(f.d, '')), now = Date.now(), { T, bl } = times(now), n = Object.values(f.on).filter(Boolean).length;
    const none = { hex: f.o.fronts.length ? '' : 'They hold no land you can reach.', city: f.o.cities.length ? '' : 'They have no city beside their capital.', leave: f.o.pacts.length ? '' : 'They are in no alliance.' };
    const sub = { hex: () => hexMap(f), city: () => pick('cas-city', 'Which city', f.city, f.o.cities.map(c => [c.c, c.nm])), leave: () => pick('cas-leave', 'Which alliance', f.leave, f.o.pacts.map(p => [p.a, p.nm])),
      tribute: () => pick('cas-tribute', 'For how long', f.tribute, C.CAS_DAYS.map(d => [d, d + ' days'])), pay: () => pick('cas-pay', 'How much', f.pay, C.CAS_SHARES.map(s => [s, s + '% of their stockpile'])), sorry: () => '' };
    const rows = Object.entries(C.CAS_DEMANDS).map(([k, D]) => { const no = none[k] || '', off = !!no || (!f.on[k] && n >= C.CAS_DEM_MAX);
      return `<li class="${f.on[k] ? 'on' : ''}"><label class="cas-d"><input type="checkbox" id="cas-d-${k}" data-k="${k}"${f.on[k] ? ' checked' : ''}${off ? ' disabled' : ''}><span><b>${D.n}</b><small>${no || D.s}</small></span></label>${f.on[k] ? sub[k]() : ''}</li>`; }).join('');
    const m = demands(f), ok = C.casDemands(m), v = x && !x.npc ? cpwVs(f.d) : null, mine = [...CCB.out.values()].filter(c => c.st === 'on' && c.x >= now).length;
    const stop = !T ? C.CAS_WHY.ca_cas_unset : v && v.out && v.out.why ? v.out.say : mine >= C.CAS_LIVE_MAX ? C.CAS_WHY.ca_cas_many : '';
    const miss = !f.r ? 'Choose your reason.' : !n ? 'Choose at least one demand.' : !ok ? 'Choose the hexes you demand.' : '';
    return `<p>A war with a player begins with one: your reason, and what you demand. The whole region can read it.</p>
      <fieldset class="cas-f"><legend class="lbl-h">Your reason</legend><div class="cas-rs">${Object.entries(C.CAS_REASONS).map(([k, R]) => `<label class="cas-r"><input type="radio" name="cas-r" id="cas-r-${k}" value="${k}"${f.r === k ? ' checked' : ''}><span>${R.n}</span></label>`).join('')}</div></fieldset>
      <fieldset class="cas-f"><legend class="lbl-h">Your demands, one to three</legend><ul class="cas-ds">${rows}</ul></fieldset>
      ${ok ? `<p class="cas-sum">You demand that ${nm} ${esc(C.casList(m))}.</p>` : ''}
      ${T ? `<ul class="cas-then"><li>${nm} has until <b>${when(T.w)}</b> to answer. Then either of you may begin the war, until ${when(T.x)}.</li><li>If it ends without a battle, it counts against your reputation until ${esc(fmtDate(bl))}.</li><li>You can send ${nm} no other before ${when(T.a)}. Once this one has run out, ${nm} may send you one.</li></ul>` : ''}
      ${stop || f.err ? `<p class="war-msg" role="alert">${esc(stop || f.err)}</p>` : ''}
      <div class="row cas-foot"><button type="button" class="btn danger solid" id="cas-send" data-cas="send"${stop || miss || CCB.busy ? ' disabled' : ''}${miss ? ' aria-describedby="cas-miss"' : ''}>${CCB.busy ? 'Sending…' : 'Send it'}</button><button type="button" class="btn ghost" id="cas-close" data-cas="close">Cancel</button>${miss && !stop ? `<span class="hint" id="cas-miss">${miss}</span>` : ''}</div>`;
  }
  /* drawn again, the focus kept on what was pressed */
  function draw() {
    const b = document.getElementById('cas-body'); if (!b || !CCB.f) return;
    const a = document.activeElement && document.activeElement.id; b.innerHTML = formBody();
    const el = a && document.getElementById(a); if (el && !el.disabled) el.focus({ preventScroll: true });
  }
  async function send() {
    const f = CCB.f, C = K(); if (!f || CCB.busy) return;
    const q = C.casInput({ id: f.id, d: f.d, r: f.r, m: demands(f) }); if (!q) { f.err = C.CAS_WHY.ca_cas_bad; draw(); return; }
    CCB.busy = true; f.err = ''; draw(); let r = null, why = '';
    try { const api = await window.claude.use('civic'); r = await api.request({ op: 'caCasus', ...q }); }
    catch (e) { const code = e && e.code; why = code === 'unavailable' || code === 'internal' || !(e && e.message) ? 'The server could not be reached. Check your connection and try again.' : e.message + (e.details && e.details.until ? ` You can send one ${peaceWhen(e.details.until, Date.now())}.` : ''); }
    CCB.busy = false;
    if (r && r.ok && r.casus) {
      const c = r.casus; CCB.out.set(c.id, c); CCB.live.set(c.id, c); if (CCB.f === f) casGone();
      toast(`Sent. ${casName(c.d, c.dn)} has until ${peaceWhen(c.w, Date.now())} to answer.`); casTick(); casDraw(); return;
    }
    f.err = why || 'It could not be sent just now. Try again in a moment.'; draw();
  }

  /* ── the pop-up of one sent to this nation ── */
  const asks = (c, you) => `<ul class="cas-asks">${c.m.map(m => `<li>${esc(cap1(K().casSay(m, you)))}${m.k === 'hex' || m.k === 'city' ? ` <span class="hint">${esc(placePhrase(m.k === 'hex' ? m.c[0] : m.c))}</span> <button type="button" class="linkish small" data-cas="show" data-c="${m.k === 'hex' ? m.c[0] : m.c}">Show on the map</button>` : ''}</li>`).join('')}</ul>`;
  function pop(c) {
    const now = Date.now(), who = esc(casName(c.u, c.un)), R = K().CAS_REASONS[c.r], x = findNation(c.u);
    dialog('cas-pop', 'An ultimatum', `${who} has sent you a casus belli`, `<p>${R ? esc(R.s) : ''} So says ${who}, and it demands that you:</p>${asks(c, true)}
      <p class="cas-clock">${now < c.w ? `You have ${count(c.w)}, until ${when(c.w)}. From then on either of you may begin the war.` : `Your time to answer has passed. Either of you may begin the war until ${when(c.x)}.`}</p>
      <p class="hint">Ready your divisions, call on your allies, or talk it over.</p>
      <div class="row cas-foot"><button type="button" class="btn" id="cas-close" data-cas="war">Open the war office</button>${x && !x.npc ? `<button type="button" class="btn ghost" data-cas="close" data-act="dm-open" data-id="${esc(c.u)}">Write to them</button>` : ''}<button type="button" class="btn ghost" data-cas="close">Close</button></div>`);
    const d = document.getElementById('cas-dlg'); if (d) d.dataset.id = c.id;
  }

  /* ── the war box ── */
  /* where one stands, in words, seen by this nation */
  function status(c, x) {
    const C = K(), now = Date.now(), p = C.casPhase(c, now), mine = c.u === S.uid, nm = esc(x ? x.n.name : mine ? c.dn : c.un);
    if (p === 'wait') return `<div class="war-box cas-box" data-ca="ca1"><p class="war-k">Casus belli: ${count(c.w)} to answer</p><p>${mine ? `You gave ${nm} until ${when(c.w)}. You demand that it:` : `${nm} gives you until ${when(c.w)}. It demands that you:`}</p>${asks(c, !mine)}<p class="hint">From then on either of you may begin the war, until ${when(c.x)}.</p></div>`;
    if (p === 'ready') return `<div class="war-box cas-box" data-ca="ca1"><p class="war-k">Casus belli: the war may begin</p><p>${mine ? `The time you gave ${nm} has passed.` : `The time ${nm} gave you has passed.`} Either of you may begin the war until ${when(c.x)}.</p></div>`;
    return '';
  }
  /* this nation's own has run out, or led to a war that is over: from when it can send the next */
  const held = (H, x) => `<div class="war-box calm cas-box" data-ca="ca1"><p>You sent ${esc(x.n.name)} a casus belli on ${esc(fmtDate(H.c.at))}. You can send the next one ${when(H.t)}.${x.npc ? '' : ` Until then only ${esc(x.n.name)} can send one.`}</p></div>`;
  const ASK = /<div class="row"[^>]*><button class="btn danger" data-act="war-ask"[^>]*>[^<]*<\/button><\/div>/;
  /* h: the box as it is; may: a war could be declared from it */
  function box(h, x, may) {
    const c = casOf(x.id), now = Date.now(), p = c ? K().casPhase(c, now) : '', nm = esc(x.n.name), H = casHold(x.id);
    if (!may) return p === 'wait' || p === 'ready' ? status(c, x) + h : h;
    const sendB = `<button type="button" class="btn ${x.npc ? 'ghost' : 'danger'}" data-cas="open" data-id="${esc(x.id)}">Send a casus belli…</button>`;
    if (p === 'ready') return status(c, x) + h.replace('>Declare war…</button>', '>Begin the war…</button>');
    if (p === 'wait') return x.npc ? status(c, x) + h : status(c, x);
    if (x.npc) return H ? held(H, x) + h : reach() ? h + `<div class="row cas-npc" data-ca="ca1">${sendB}</div>` : h;
    if (H) return held(H, x);
    /* one it was sent has run out: this nation is free to send its own */
    const ran = c && c.d === S.uid && c.st !== 'war' ? `<p>The casus belli ${nm} sent you has run out, so you can send one now.</p>` : '';
    const { T } = times(now), mine = `<div class="war-box calm cas-box" data-ca="ca1">${ran}<p>A war with ${nm} begins with a casus belli: your reason, and demands it has ${T ? esc(casLeft(T.w, now)) : 'some time'} to answer.</p><div class="row">${sendB}</div></div>`;
    return ASK.test(h) ? h.replace(ASK, mine) : mine;
  }
  function office() {
    const now = Date.now(), L = [...CCB.in.values(), ...CCB.out.values()].filter(c => c.st === 'on' && now <= c.x).sort((a, b) => a.w - b.w);
    return L.length ? `<section class="section cas-office" data-ca="ca1" aria-labelledby="cas-o-h"><h2 class="h2" id="cas-o-h">Casus belli</h2>${L.map(c => { const id = c.u === S.uid ? c.d : c.u, x = findNation(id);
      return status(c, x) + (x ? `<p><button type="button" class="linkish small" data-act="visit" data-id="${esc(id)}">Go to ${esc(x.n.name)}</button></p>` : ''); }).join('')}</section>` : '';
  }

  /* ── presses, changes and keys ── */
  function close() { const o = document.getElementById('cas-dlg'); if (o && o.dataset.id) casSeen(o.dataset.id, true); if (CCB.busy) return; casGone(); }
  function show(c) { close(); centerMain(c, NEAR_Z); const at = () => { S.mapSel = null; S.mapCell = c; S.mapTarget = null; S.mapClaim = null; S.mapSite = null; S.mapInspect = null; }; at(); if (S.view !== 'map') { go('map'); at(); } updateMapPanel(); redrawMaps(); }
  function hexAt(el) { const f = CCB.f, i = Number(el.dataset.c); if (!f || CCB.busy) return; if (f.hex.has(i)) f.hex.delete(i); else if (f.hex.size < K().CAS_HEX_MAX) f.hex.add(i); f.err = ''; draw(); const e2 = document.getElementById('cas-hx-' + i); if (e2) e2.focus({ preventScroll: true }); }
  function on(e, el) {
    const a = el.dataset.cas;
    if (a === 'send') send();
    else if (a === 'close') close();
    else if (a === 'war') { close(); go('war'); }
    else if (a === 'show') show(Number(el.dataset.c));
    else if (a === 'hex') hexAt(el);
    else if (a === 'front' && CCB.f) { CCB.f.at = (CCB.f.at + 1) % CCB.f.o.fronts.length; draw(); }
  }
  function edit(e) {
    const f = CCB.f, t = e.target; if (!f || e.type !== 'change' || CCB.busy) return;
    if (t.name === 'cas-r') f.r = t.value;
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
  return { open, pop, box, office, on, edit, key, fronts, demands };
};
