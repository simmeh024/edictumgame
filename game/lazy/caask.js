/* ───────── Citadel Ares: the private room of a passage (#927; docs/ca-passage.md; a lazy page) ─────────
   room: the window of this nation and one other. It holds the request with its offer, the answer, the passage while it lasts, and
   what came of it; the host tells its allies and calls the passage off there too. office: the War Room's list of them, with what
   allies told this nation. area: their hexes on the World map. again: the window drawn again after news. on, edit: its buttons and fields.
   The window, its keys and its closing are the casus belli's (game/lazy/cacasus.js dialog, key).
   G is what the game lends this file (LZ_API.caask, game/parts/js/2027-01-15-ca-ask.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).caask = function (G) {
  'use strict';
  const { S, CAK, MAP, HEX_R, HEX_W, hexFill, edgeList, esc, list, hexWord, peaceWhen, casName, casLeft, casUI, casGone, regMs, lzMod, corCost, cabHave, enemies, findNation, allies, may, act, pay, look, go } = G;
  const K = () => lzMod('caaskcore'), HOUR = 3600000, el = id => document.getElementById(id);
  const when = t => esc(peaceWhen(t, Date.now())), left = t => `<b data-cas-t="${t}">${esc(casLeft(t))}</b>`, hours = n => (n === 1 ? 'one hour' : n + ' hours'), cap = s => s[0].toUpperCase() + s.slice(1);
  const waits = (c, t) => !!c && c.st === 'ask' && t < c.x, lets = (c, t) => !!c && c.st === 'yes' && t < c.x;
  const copy = () => (CAK.f ? CAK.all.get(CAK.f.id) || null : null), nm = () => esc(casName(CAK.f.id, (copy() || {}).on));
  const btn = (k, label, cls = 'btn', more = '') => `<button type="button" class="${cls}" data-cak="${k}"${more}>${label}</button>`;
  const shut = (t = 'Close') => `<button type="button" class="btn ghost" id="cas-close" data-cas="close">${t}</button>`;
  const foot = b => `<p class="war-msg" id="cak-err" role="alert"${CAK.f.err ? '' : ' hidden'}>${esc(CAK.f.err)}</p><div class="row cas-foot">${b}</div>`;
  const land = (key, hx) => ` <button type="button" class="linkish small" data-cak="map" data-k="${esc(key)}" data-c="${hx[Math.floor(hx.length / 2)]}">Show on the map</button>`;

  /* ── a request in words ── */
  /* what is asked for, for both: the hexes, the hours, against whom, the offer and the promise */
  function terms(c) {
    const mine = c.s === 'u', r = c.r || {}, some = Object.keys(r).length > 0, net = some ? K().askNet(r) : {};
    const pays = !some ? '' : mine ? `<li>You offer ${esc(corCost(r))}. It is set aside. ${nm()} gets ${esc(corCost(net))} once the passage has run its time.</li>`
      : `<li>${nm()} offers ${esc(corCost(r))}, which is set aside. You get ${esc(corCost(net))} once the passage has run its time${Object.keys(r).some(k => k !== 'gold') ? ': a tenth of the materials goes in stamp duty' : ''}.</li>`;
    return `<ul class="cas-then cak-terms"><li>${cap(hexWord(c.hx.length))} of ${mine ? 'their' : 'your'} land, for ${hours(c.n)}.${land(c.o, c.hx)}</li>${c.tg ? `<li>Against ${esc(casName(c.tg.u, c.tg.n))}.</li>` : mine ? '' : '<li>It does not say against whom.</li>'}${pays}${c.vow && K().ASK_VOWS[c.vow] ? `<li>${mine ? 'You promise' : 'It promises'}: “${esc(K().ASK_VOWS[c.vow])}.” The game does not hold anyone to it.</li>` : ''}${some || c.vow ? '' : `<li>${mine ? 'You offer' : 'It offers'} nothing for it.</li>`}</ul>`;
  }
  /* what became of one that is over */
  function past(c) {
    const me = c.s === 'u', him = esc(casName(c.o, c.on)), some = !!c.r, paid = some && c.st === 'end' && (c.w === 'time' || (Array.isArray(c.py) && c.py.some(p => p.w === 'in')));
    const back = some ? (me ? ' What you offered is back in your stock.' : '') : '';
    if (c.st === 'off') return `${me ? 'You took your request back' : `${him} took its request back`}, ${when(c.ed)}.${back}`;
    if (c.st === 'late') return `${me ? `${him} did not answer your request in time` : `You did not answer the request of ${him} in time`}.${back}`;
    if (c.st === 'no') return `${me ? `${him} refused` : `You refused ${him}`}, ${when(c.ed)}.${back}`;
    const why = c.w === 'war' ? ', as the two of you went to war' : c.w === 'rv' ? (me ? `: ${him} called it off` : ': you called it off') : '';
    return `${me ? `Your passage through the land of ${him}` : `The passage of ${him} through your land`} was over ${when(c.ed || c.x)}${why}.${paid ? (me ? ` ${him} has been paid.` : ' What it offered is in your stock.') : c.st === 'end' ? back : ''}`;
  }
  const told = c => { const l = Object.keys(c.tl || {}).map(id => esc(casName(id, 'an ally'))); return l.length ? `<p class="hint">You told ${list(l)}. ${nm()} does not know that.</p>` : ''; };

  /* ── the room ── */
  function roomBody(c, t) {
    const f = CAK.f, him = nm(), m = may(f.id, t);
    if (waits(c, t) && c.s === 'u') return `<p>You asked ${him} to let your armies over its land. It can answer for another ${left(c.x)}, until ${when(c.x)}.</p>${terms(c)}<p class="hint">Only the two of you see this. Whatever ${him} answers, it may tell its allies.</p>${foot(btn('back', 'Take the request back', 'btn ghost') + shut())}`;
    if (waits(c, t)) return `<p><b>${him} asks to let its armies over your land.</b> You can answer for another ${left(c.x)}, until ${when(c.x)}.</p>${terms(c)}
      <ul class="cas-then"><li>They may use those hexes and no others. They fight nobody there, take nothing and do not stop.</li><li>You take no side in their war by it, and nothing public says so.</li><li>You can call it off with ${hours(K().ASK_RULES.notice)}’ notice. You are then not paid.</li></ul>${told(c)}
      ${foot(btn('yes', 'Let them through') + btn('no', 'Refuse', 'btn ghost') + btn('tell', 'Tell your allies…', 'btn ghost') + shut('Later'))}`;
    if (c && c.st === 'yes') {
      const me = c.s === 'u', soon = !(c.x > t + regMs(K().ASK_RULES.notice * HOUR)), note = c.rv ? `<p class="cas-sum">${me ? `${him} called it off` : 'You called it off'}: the land closes ${when(c.x)}.</p>` : '';
      if (!lets(c, t)) return `<p>Its time is up. What is still on ${me ? 'their' : 'your'} land is being moved off it now.</p>${foot(shut())}`;
      return me ? `<p><b>${him} lets your armies through</b> for another ${left(c.x)}, until ${when(c.x)}.</p>${note}${terms(c)}<ul class="cas-then"><li>Choose a hex on the map and send a division: the way there may cross those hexes.</li><li>A division has to be off that land in time, or it cannot set out.</li><li>One that is still there at the end goes to the nearest hex it may stand on. It fights nobody on the way.</li></ul>${foot(shut())}`
        : `<p><b>You let the armies of ${him} through</b> for another ${left(c.x)}, until ${when(c.x)}.</p>${note}${terms(c)}${told(c)}${foot((soon ? '' : btn('end', 'Call it off…', 'btn ghost')) + btn('tell', 'Tell your allies…', 'btn ghost') + shut())}`;
    }
    const was = c ? `<p>${past(c)}</p>` : '', tell = c && c.s === 'h' && c.tt > t ? btn('tell', 'Tell your allies…', 'btn ghost') : '';
    const next = m.k === 'no' ? `<p>You can ask ${him} again ${when(m.t)}.</p>` : m.k === 'day' ? `<p>You have asked for passage ${K().ASK_RULES.day} times in a day. You can ask again ${when(m.t)}.</p>`
      : m.k === 'ask' ? `<p>To ask for passage, choose on the map where a division has to go. Where the way there crosses the land of ${him}, you can ask from there. Nobody else hears of it.</p>` : '<p>There is no asking this nation for passage now.</p>';
    return `${was}${c ? told(c) : ''}${next}${foot((m.k === 'ask' ? btn('go', 'Go to the map') : '') + tell + shut())}`;
  }

  /* ── the request ── */
  const SPANS = [1, 2, 3, 6, 12, 24, 36, 48, 60, 72];
  const offer = f => Object.fromEntries(Object.entries(f.r).filter(([, v]) => v > 0));
  /* what stops it, or '' */
  function stop(f) {
    const Q = K().ASK_RULES, r = offer(f), have = cabHave(Date.now());
    for (const [k, v] of Object.entries(f.r)) if (!Number.isInteger(v) || v < 0 || v > (k === 'gold' ? Q.gold : Q.max)) return k === 'gold' ? `You can offer up to ${Q.gold} gold bars, in whole bars.` : `You can offer up to ${Q.max.toLocaleString('en-US')} of each material, in whole numbers.`;
    const no = Object.entries(r).filter(([k, v]) => !((have[k] || 0) + 1e-6 >= v)).map(([k, v]) => corCost({ [k]: v }));
    return no.length ? `You do not have ${list(no)}.` : f.hx.length > Q.hexes ? `One request can be for ${Q.hexes} hexes at the most, and this way crosses ${f.hx.length}.` : '';
  }
  function sum(f) {
    const r = offer(f), no = stop(f), him = nm(); if (no) return esc(no);
    const net = Object.keys(r).length ? corCost(K().askNet(r)) : '';
    return `${him} can answer until ${when(Date.now() + regMs(K().ASK_RULES.wait * HOUR))}. ${net ? `Your offer is set aside now. ${him} gets ${esc(net)} once the passage has run its time. You have it back if it refuses, does not answer or calls it off.` : `You offer nothing for it${f.vow ? ' but your promise' : ''}.`}`;
  }
  const NAMES = { food: 'Food', timber: 'Timber', iron: 'Iron', goods: 'Goods', gold: 'Gold bars' };
  function formBody() {
    const f = CAK.f, him = nm(), Q = K(), foes = enemies().filter(x => x.id !== f.id);
    const pick = (id, label, val, opts, wide = '') => `<label class="cas-pick${wide}" for="${id}"><span class="lbl">${label}</span><select class="input" id="${id}">${opts.map(([v, n]) => `<option value="${esc(v)}"${String(v) === String(val) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
    return `<p>Only ${him} sees this request. It lets your armies through, or refuses. Whatever it answers, it may tell its allies.</p>
      <p>Your way crosses <b>${hexWord(f.hx.length)}</b> of its land.${f.need ? ` The soonest of your divisions needs about ${esc(casLeft(f.need, 0))} for the whole way.` : ''}</p>
      ${pick('cak-n', 'For how long, from the moment it agrees', f.n, SPANS.map(n => [n, n === 1 ? 'One hour' : n + ' hours']))}
      ${foes.length ? pick('cak-tg', 'Against whom', f.tg, [['', 'Do not say'], ...foes.map(x => [x.id, x.n.name])]) : ''}
      ${pick('cak-vow', 'You promise', f.vow, [['', 'Nothing'], ...Object.entries(Q.ASK_VOWS)], ' cak-w')}
      <fieldset class="cas-f"><legend class="lbl">You offer</legend><div class="cak-r">${Q.ASK_PAYS.map(k => `<label for="cak-r-${k}"><span>${NAMES[k] || k}</span><input class="input" type="number" inputmode="numeric" min="0" max="${k === 'gold' ? Q.ASK_RULES.gold : Q.ASK_RULES.max}" step="1" id="cak-r-${k}" data-r="${k}" value="${f.r[k] || ''}" placeholder="0"></label>`).join('')}</div></fieldset>
      <p class="cas-sum${stop(f) ? ' cak-no' : ''}" id="cak-sum" aria-live="polite">${sum(f)}</p>${foot(btn('send', 'Send the request', 'btn', ` id="cak-go"${stop(f) ? ' disabled' : ''}`) + shut('Cancel'))}`;
  }

  /* ── telling allies, and calling it off ── */
  function tellBody(c) {
    const f = CAK.f, L = allies().filter(a => a.id !== f.id), fresh = L.filter(a => !(c.tl && c.tl[a.id]));
    if (!L.length) return `<p>You share an alliance with no other player’s nation, so there is nobody to tell.</p>${foot(btn('room0', 'Back', 'btn ghost') + shut())}`;
    return `<p>The allies you choose learn that ${nm()} asked, ${c.tg ? `for which hexes, and against ${esc(casName(c.tg.u, c.tg.n))}` : 'and for which hexes'}. They do not learn what you answer, and ${nm()} does not learn that you told them.</p>
      <ul class="cas-ds">${fresh.length > 1 ? `<li><label class="cas-d"><input type="checkbox" id="cak-all"${fresh.every(a => f.to.has(a.id)) ? ' checked' : ''}><span><b>All of them</b></span></label></li>` : ''}${L.map(a => { const had = !!(c.tl && c.tl[a.id]); return `<li><label class="cas-d"><input type="checkbox" data-to="${esc(a.id)}"${had || f.to.has(a.id) ? ' checked' : ''}${had ? ' disabled' : ''}><span><b>${esc(a.n)}</b>${had ? '<small>Knows it already</small>' : ''}</span></label></li>`; }).join('')}</ul>
      ${foot(btn('tellNow', 'Tell them', 'btn', ` id="cak-go"${f.to.size ? '' : ' disabled'}`) + btn('room0', 'Back', 'btn ghost'))}`;
  }
  const endBody = c => `<p>Your land closes to the armies of ${nm()} ${when(Date.now() + regMs(K().ASK_RULES.notice * HOUR))}, instead of ${when(c.x)}. It is told at once.</p><p>${c.r ? 'What it offered goes back to it: you are not paid. ' : ''}A division of its that is still on your land then goes to the nearest hex it may stand on, and fights nobody. You cannot take this back.</p>${foot(btn('endNow', 'Call it off', 'btn danger solid') + btn('room0', 'Keep the passage', 'btn ghost'))}`;

  /* ── the window ── */
  const sig = c => JSON.stringify(c ? [c.i, c.st, c.x, c.rv, c.tl, waits(c, Date.now()), lets(c, Date.now())] : 0);
  function body() {
    const f = CAK.f, c = copy(), t = Date.now(), live = waits(c, t) || (c && c.st === 'yes');
    if (f.page === 'form' && live) f.page = 'room';
    if ((f.page === 'tell' && !(c && c.s === 'h' && c.tt > t)) || (f.page === 'end' && !(lets(c, t) && c.s === 'h'))) f.page = 'room';
    f.sig = sig(c);
    return `<div class="cak">${f.page === 'form' ? formBody() : f.page === 'tell' ? tellBody(c) : f.page === 'end' ? endBody(c) : roomBody(c, t)}</div>`;
  }
  const open = () => !!CAK.f && !!document.querySelector('#cas-dlg .cak');
  function draw(focus) {
    const b = el('cas-body'); if (!b || !open()) return; const at = document.activeElement, key = at && b.contains(at) ? at.id || (at.dataset.cak ? `[data-cak="${at.dataset.cak}"]` : '') : '';
    b.innerHTML = body(); const n = focus ? el('cas-h') : key ? (key[0] === '[' ? b.querySelector(key) : el(key)) : null; if (n) n.focus({ preventScroll: true }); else if (key || focus) el('cas-h').focus({ preventScroll: true });
  }
  function again() { if (!open()) { if (CAK.f && !el('cas-dlg')) CAK.f = null; return; } if (!CAK.busy && CAK.f.sig !== sig(copy())) draw(); }
  function room(id, o) {
    const x = findNation(id), c = CAK.all.get(id), t = Date.now(); if (!x && !c) return;
    const hx = o && Array.isArray(o.hx) ? o.hx : [], live = waits(c, t) || (c && c.st === 'yes'), need = (o && o.ms) || 0, n = SPANS.find(h => regMs(h * HOUR) >= need * 1.25) || SPANS[SPANS.length - 1];
    const tg = o && o.tg && o.tg !== id && enemies().some(e => e.id === o.tg) ? o.tg : '';
    CAK.f = { id, page: !live && hx.length && may(id, t).k === 'ask' ? 'form' : 'room', hx, need, n: need ? n : 24, r: {}, vow: '', tg, to: new Set(), err: '' };
    casUI().dialog('cak-room', 'Private room', `Passage: you and ${nm()}`, body());
  }
  async function press(a, k) {
    const f = CAK.f, c = copy(), b = k || el('cak-go'), was = b ? b.textContent : ''; if (!f || CAK.busy) return; f.err = ''; if (b) { b.disabled = true; b.textContent = 'Sending…'; }
    const why = a === 'send' ? await pay(f.id, { hx: f.hx, n: f.n, r: offer(f), vow: f.vow, tg: f.tg }) : await act(f.id, { a, i: c && c.i, ...(a === 'tell' ? { to: [...f.to] } : {}) });
    if (CAK.f !== f || !open()) return;
    if (!why) { f.page = 'room'; f.to = new Set(); draw(true); return; }
    f.err = why; if (b && b.isConnected) { b.disabled = false; b.textContent = was; const e = el('cak-err'); if (e) { e.textContent = why; e.hidden = false; } } else draw();
  }
  function on(b) {
    const a = b.dataset.cak, f = CAK.f;
    if (a === 'map') { look(b.dataset.k, Number(b.dataset.c)); return; }
    if (!f || !open() || CAK.busy) return;
    if (a === 'go') { casGone(); CAK.f = null; if (S.view !== 'map') go('map'); return; }
    if (a === 'tell' || a === 'end' || a === 'room0') { f.page = a === 'room0' ? 'room' : a; f.err = ''; draw(true); return; }
    if (a === 'send') { if (!stop(f)) press('send', b); return; }
    press(a === 'tellNow' ? 'tell' : a === 'endNow' ? 'end' : a, b);
  }
  function edit(t) {
    const f = CAK.f; if (!f || CAK.busy) return;
    if (t.id === 'cak-n') f.n = Number(t.value); else if (t.id === 'cak-tg') f.tg = t.value; else if (t.id === 'cak-vow') f.vow = t.value;
    else if (t.dataset.r) { const v = t.value.trim(); f.r[t.dataset.r] = v === '' && !(t.validity && t.validity.badInput) ? 0 : v === '' ? NaN : Number(v); }
    else if (t.id === 'cak-all' || t.dataset.to) {
      const c = copy(), L = allies().filter(x => x.id !== f.id && !(c && c.tl && c.tl[x.id])).map(x => x.id);
      if (t.id === 'cak-all') f.to = new Set(t.checked ? L : []); else if (t.checked) f.to.add(t.dataset.to); else f.to.delete(t.dataset.to);
      for (const x of document.querySelectorAll('.cak [data-to]:not(:disabled)')) x.checked = f.to.has(x.dataset.to); const all = el('cak-all'); if (all) all.checked = L.every(x => f.to.has(x));
      el('cak-go').disabled = !f.to.size; return;
    } else return;
    const s = el('cak-sum'), go = el('cak-go'); if (s) { s.innerHTML = sum(f); s.classList.toggle('cak-no', !!stop(f)); } if (go) go.disabled = !!stop(f);
  }

  /* ── the War Room's list ── */
  const chip = (c, t) => (waits(c, t) ? (c.s === 'h' ? '<span class="chip war">Waits for your answer</span>' : '<span class="chip">Waits for an answer</span>') : lets(c, t) ? '<span class="chip ok">Open</span>' : '<span class="chip">Over</span>');
  function office() {
    const t = Date.now(), L = [...CAK.all.values()].sort((a, b) => (waits(b, t) || lets(b, t)) - (waits(a, t) || lets(a, t)) || b.at - a.at), tips = [...CAK.tips.values()].sort((a, b) => b.at - a.at); if (!L.length && !tips.length) return '';
    const line = c => { const him = esc(casName(c.o, c.on)), me = c.s === 'u', w = hexWord(c.hx.length);
      return waits(c, t) ? (me ? `You asked to cross ${w} of its land. It can answer until ${when(c.x)}.` : `It asks to cross ${w} of your land. You can answer until ${when(c.x)}.`) : lets(c, t) ? `${me ? `Your armies may cross ${w} of its land` : `Its armies may cross ${w} of your land`} until ${when(c.x)}${c.rv ? ', as it was called off' : ''}.` : c.st === 'yes' ? 'Its time is up.' : past(c); };
    return `<section class="section cak-o" id="cak-sec" data-ca="ca1" aria-labelledby="cak-h"><h2 class="h2" id="cak-h">Passage</h2><p class="hint">Between you and each of these nations. Nobody else sees it.</p>
      ${L.length ? `<ul class="cak-l">${L.map(c => `<li data-id="${esc(c.o)}"><p><b>${esc(casName(c.o, c.on))}</b> ${chip(c, t)}</p><p>${line(c)}</p><p>${btn('room', waits(c, t) && c.s === 'h' ? 'Answer it' : 'Open the room', 'btn ghost small', ` data-id="${esc(c.o)}"`)}</p></li>`).join('')}</ul>` : ''}
      ${tips.length ? `<h3 class="h3">Told in confidence</h3><ul class="cak-l">${tips.map(c => `<li data-tip="${esc(c.id)}"><p><b>${esc(casName(c.h, c.hn))}</b> told you, ${when(c.at)}</p><p>${esc(casName(c.o, c.on))} asked to march over ${hexWord(c.hx.length)} of its land, for ${hours(c.n)}${c.tg ? `, against ${esc(casName(c.tg.u, c.tg.n))}` : ''}.${land(c.id, c.hx)}</p></li>`).join('')}</ul>` : ''}</section>`;
  }

  /* ── on the World map ── */
  function area(M, l) {
    const { g, s } = M;
    for (const c of l) {
      const cells = new Set(c.hx), seen = c.hx.filter(i => i >= 0 && i < MAP.N && MAP.cx[i] >= M.x0 - HEX_W && MAP.cx[i] <= M.x1 + HEX_W && MAP.cy[i] >= M.y0 - HEX_W && MAP.cy[i] <= M.y1 + HEX_W); if (!seen.length) continue;
      g.save(); g.setLineDash([]); g.lineJoin = 'round'; g.beginPath(); for (const i of seen) hexFill(g, i, HEX_R + 0.1);
      g.globalAlpha = 0.16; g.fillStyle = M.col.accent; g.fill(); g.globalAlpha = 1; g.beginPath(); edgeList(g, seen, (i, j) => !cells.has(j)); g.strokeStyle = M.col.sheet; g.lineWidth = 5 / s; g.stroke();
      g.setLineDash(lets(c, Date.now()) ? [] : [3 / s, 5 / s]); g.strokeStyle = M.col.accent; g.lineWidth = 2.6 / s; g.stroke(); g.restore();
    }
  }
  return { room, on, edit, again, office, area, past };
};
