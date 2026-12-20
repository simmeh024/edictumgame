/* ───────── Citadel Ares: the divisions on the Cities page (#800; docs/ca-divisions.md; a lazy page) ─────────
   Under the military bases, each base's divisions and reserve: every division's type, its battalions (model, units of
   the battalion's most, experience band and rank, marks) and its strengths and weaknesses; the battalions waiting in the
   reserve; and the three changes: form a division from reserve battalions, move units between a battalion and another
   at the same base, and disband a division. Each division's commander (#801): name, rank and merit, and Promote. The rules are the server's own (lazy page cadivcore, written from
   functions/ca-div-core.js), so the page refuses with the server's words before it asks, and draws what the server
   will hold: every count held to the army ledger.
   G is what the game lends this file (LZ_API.cadivs, game/parts/js/2026-12-19-ca-divisions.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).cadivs = function (G) {
  'use strict';
  const { S, CDV, CAB, CAB_LV, esc, render, toast, caCfg, cabMine, cabActs, cabPaid, cabLack, cabCost, fmtWait, pol, maxReady, READY_BASE, RESERVE_READY, rsFxN, regMs, lzMod } = G;
  const K = () => lzMod('cadivcore');
  /* the readiness rules (#802; game/lazy/careadycore.js, written from functions/ca-ready-core.js) */
  const R = () => lzMod('careadycore');
  /* the commander rules (#801; game/lazy/cacmdcore.js, written from functions/ca-cmd-core.js) */
  const Q = () => lzMod('cacmdcore');
  /* the ledger's counters, and how each moves a count (functions/ca-ledger.js LEDGER_COUNTERS) */
  const COUNTERS = { b: 1, y: 1, g: 1, ri: 1, l: -1, s: -1, a: -1, d: -1, ro: -1 };
  const has = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
  const fin = x => typeof x === 'number' && Number.isFinite(x);

  /* the ledger head's counts, {m: {mk: count}} (functions/ca-ledger.js ledgerCounts) */
  function counts(head) {
    const out = {};
    for (const [m, a] of Object.entries(head && head.u && typeof head.u === 'object' ? head.u : {})) for (const [mk, s] of Object.entries(a || {})) {
      const c = Object.entries(COUNTERS).reduce((t, [k, w]) => t + w * (s && Number.isInteger(s[k]) ? s[k] : 0), 0);
      if (c > 0) (out[m] || (out[m] = {}))[mk] = c;
    }
    return out;
  }
  const bases = () => cabMine().map(b => ({ id: b.id, at: b.at, lv: b.lv || 1, nm: b.nm || 'A military base' }));
  /* the layout the server holds: the army record and the ledger, as functions/ca-div-core.js layoutOf reads them, and
     the slot rule (#801: divFit, battalions beyond a division's slots wait in its base's reserve) */
  const layout = () => K().divFit(K().layoutOf(counts(CDV.head), CDV.army || {}, bases()), limits());
  /* the limits, from the config's numbers (part ca1) and each base's level */
  function limits() {
    const C = K(), cap = caCfg('battalion.max'), per = caCfg('bases.level.divisions'), divs = {};
    for (const b of bases()) divs[b.id] = Array.isArray(per) && Number.isInteger(per[b.lv - 1]) ? per[b.lv - 1] : 0;
    return { cat: C.CAT, slots: caCfg('div.slots'), cap: Object.fromEntries(C.DIV_BRANCHES.map((br, i) => [br, Array.isArray(cap) ? cap[i] : 0])), divs };
  }
  /* the battle formula's tables the strengths and weaknesses are worked out from (part ca1, as the server keeps them) */
  function tables() {
    const out = { counter: {}, terrain: {}, tierBase: caCfg('battle.tier.base') };
    for (const b of ['infantry', 'tanks', 'artillery', 'ships', 'planes']) out.counter[b] = caCfg('battle.counter.' + b);
    for (const b of ['infantry', 'tanks', 'artillery', 'planes']) out.terrain[b] = caCfg('battle.terrain.' + b);
    return out;
  }
  const rv = () => (CDV.army && Number.isInteger(CDV.army.rv) ? CDV.army.rv : 0);
  const model = m => (K().CAT[m] || { name: m, branch: '' });
  const word = (m, n) => { const w = K().UNIT_WORDS[model(m).branch]; return w ? w[n === 1 ? 0 : 1] : (n === 1 ? 'unit' : 'units'); };
  const marks = sl => { const k = Object.keys(sl.u).map(Number).sort((a, b) => a - b); return k.length ? (k.length === 1 ? 'Mk ' + k[0] : `Mk ${k[0]}–${k[k.length - 1]}`) : ''; };
  const band = x => { const C = K(), i = Math.min(C.EXP_BANDS.length - 1, Math.floor(fin(x) ? x + 1e-9 : 0)); return `${C.EXP_BANDS[i]} (${C.EXP_RANKS[i]})`; };
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const andList = l => (l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0] || '');

  /* ── readiness (#802; docs/ca-readiness.md) ── */
  /* the config's numbers the readiness rules read (part ca1), as the server's cfg.vals */
  const rdVals = () => Object.fromEntries(R().RD_KEYS.map(k => [k, caCfg(k)]));
  /* what the nation gives every division, as the server reads it from the saved record (functions/ca-ready.js
     rdModsOf): the Army Reserve and Rapid Mobilisation, research that brings readiness back sooner, and the "+3 bonus"
     (any readiness today's pool holds beyond its base and the Army Reserve) */
  function rdModsNow() {
    const n = S.nation || {}, p = pol(n), base = READY_BASE + (p.reservists ? RESERVE_READY : 0);
    let extra = false, cut = 0;
    try { extra = maxReady(n) > base; } catch (e) { extra = false; }
    try { cut = (rsFxN(n) || {}).rcut || 0; } catch (e) { cut = 0; }
    return R().rdMods({ reserve: !!p.reservists, rapid: !!p.rapidMobilisation, extra, cut });
  }
  const baseOf = d => cabMine().find(b => b.id === d.b) || null;
  /* a division's readiness: its grade, its points and the next one's time, and the next grade's button with its price,
     what it holds and how fast, or why it cannot be raised yet */
  function rdHTML(d) {
    const Q = R();
    if (!Q) return '';
    const V = rdVals(), all = cabMine(), base = baseOf(d), m = rdModsNow(), now = Date.now();
    const v = Q.rdView(V, d, m, Q.rdFast(V, base), ms => regMs(ms), now);
    if (v.max === null) return '';
    let h = `<p class="cdv-rd"><b>Readiness</b> <span class="chip">Grade ${Q.RD_ROMAN[v.gr]}</span> ${v.p} of ${esc(plural(v.max, 'point', 'points'))}`
      + ` <span class="hint">${v.next ? `· the next in ${esc(fmtWait(v.next - now))}` : '· full'}</span></p>`;
    if (!cabActs() || v.gr >= Q.RD_TOP) return h;
    const to = v.gr + 1, why = Q.rdWhy(V, d, base, all), price = Q.rdPrice(V, to);
    if (why === 'ca_rd_cfg' || !price) return h;
    const miss = why ? [] : cabLack(price, now), st = Q.rdStep(V, to, m, Q.rdFast(V, base));
    return h + `<p class="cdv-rd-up"><button type="button" class="btn small" data-cdv="rd-up" data-id="${esc(d.id)}"${why || miss.length || CDV.busy || CAB.busy ? ' disabled' : ''}>Raise to grade ${Q.RD_ROMAN[to]}</button>`
      + ` <span class="hint">${esc(cabCost(price))}; ${esc(plural(Q.rdMax(V, to, m), 'point', 'points'))}, one back every ${esc(fmtWait(regMs(st)))}</span>`
      + (why ? ` <span class="hint">${esc(Q.RD_WHY[why])}</span>` : miss.length ? ` <span class="hint">You need ${esc(andList(miss))} more.</span>` : '') + `</p>`;
  }
  /* a raise: the price set aside and saved first (cabPaid, as a base's upgrade's), then the server raises it (op
     caReadyUp) with the record's revision */
  async function raise(id) {
    const Q = R();
    if (!Q || CDV.busy || CAB.busy || !cabActs() || !S.nation) return;
    const say = msg => { CDV.msg = msg; render(); };
    const L = layout(), d = L.divs[id];
    if (!d) return say(Q.RD_WHY.ca_rd_none);
    const V = rdVals(), all = cabMine(), why = Q.rdWhy(V, d, baseOf(d), all);
    if (why) return say(Q.RD_WHY[why]);
    const to = Q.rdOf(d).gr + 1, price = Q.rdPrice(V, to), miss = cabLack(price, Date.now());
    if (miss.length) return say('You need ' + andList(miss) + ' more.');
    const name = K().divName(d);
    CDV.busy = true; CAB.busy = true; CDV.msg = ''; render();
    const r = await cabPaid(price, op => op({ op: 'caReadyUp', rv: rv(), d: id }), say, `The ${name} could not be raised just now.`);
    CDV.busy = false; CAB.busy = false;
    if (!r || !r.ok || !r.rd) { if (r) CDV.msg = `The ${name} could not be raised just now.`; render(); return; }
    const A = CDV.army || {}, div = { ...(A.div || {}) };
    if (div[id]) div[id] = { ...div[id], rd: r.rd, ...(r.c ? { c: r.c } : {}) };
    CDV.army = { ...A, div, rv: r.rv }; CDV.ui = {};
    render();
    toast(`The ${name} is at readiness grade ${r.grade} now.`);
  }

  /* ── the commander (#801; docs/ca-commanders.md) ── */
  const cmdVals = () => Object.fromEntries(Q().CMD_KEYS.map(k => [k, caCfg(k)]));
  /* a day of service in real time: the region's own (a quarter of a day in the Forbidden Reach) */
  const cmdDay = () => regMs(Q().CMD_DAY);
  /* a division's commander: name, rank and the battalions it allows; its merit and what the next rank needs, when it is
     due by time alone; and Promote, or why not yet */
  function cmdHTML(L, lim, d) {
    const X = Q();
    if (!X) return '';
    const C = K(), now = Date.now(), v = X.cmdView(cmdVals(), d, d.id, now, cmdDay()), allow = C.RANK_SLOTS[v.c.r], own = Number.isInteger(lim.slots) ? lim.slots : 0;
    let h = `<p class="cdv-cmd"><b>Commander</b> <span class="cdv-cmd-nm">${esc(X.cmdTitle(v.c))}</span> <span class="chip">${esc(v.rank.code)}</span>`
      + ` <span class="hint">commands up to ${esc(plural(allow, 'battalion', 'battalions'))}${own && own < allow ? `; the division has ${own} slots` : ''}</span></p>`;
    if (!v.next) return h;
    if (v.need === null) return h;
    const due = v.why === 'ca_cmd_merit' && v.due ? ` · the next rank in ${esc(fmtWait(Math.max(0, v.due - now)))} of service` : '';
    h += `<p class="cdv-cmd-up"><span class="hint">Merit ${Math.min(v.merit, v.need)} of ${esc(plural(v.need, 'day', 'days'))} for ${esc(v.next.name)}${due}</span>`;
    if (cabActs()) h += ` <button type="button" class="btn small" data-cdv="cmd-up" data-id="${esc(d.id)}"${v.why || CDV.busy ? ' disabled' : ''}>Promote to ${esc(v.next.name)}</button>`;
    return h + `</p>`;
  }
  /* a promotion: checked by the same rules, then the server promotes (op caCmdUp) with the record's revision */
  async function promote(id) {
    const X = Q();
    if (!X || CDV.busy || !cabActs() || !S.nation) return;
    const L = layout(), d = L.divs[id];
    if (!d) { CDV.msg = X.CMD_WHY.ca_cmd_none; render(); return; }
    const why = X.cmdWhy(cmdVals(), X.cmdOf(d, id), Date.now(), cmdDay());
    if (why) { CDV.msg = X.CMD_WHY[why]; render(); return; }
    const name = K().divName(d);
    CDV.busy = true; CDV.msg = ''; render();
    try {
      const api = await window.claude.use('civic'), r = await api.request({ op: 'caCmdUp', rv: rv(), d: id });
      if (!r || !r.ok || !r.c) throw new Error(`The ${name}’s commander could not be promoted just now.`);
      const A = CDV.army || {}, div = { ...(A.div || {}) };
      if (div[id]) div[id] = { ...div[id], c: r.c };
      CDV.army = { ...A, div, rv: r.rv }; CDV.ui = {};
      toast(`${r.c.nm} is a ${r.rank} now, and commands up to ${plural(K().RANK_SLOTS[r.c.r], 'battalion', 'battalions')}.`);
    } catch (e) { CDV.msg = (e && e.message) || `The ${name}’s commander could not be promoted just now.`; }
    CDV.busy = false; render();
  }

  /* ── a battalion's line ── */
  function batHTML(sl, pos, cap) {
    const C = K(), n = C.slotCount(sl), M = model(sl.m), here = CDV.ui.mv && same(CDV.ui.mv, pos);
    const size = cap ? `${n} of ${cap} ${word(sl.m, cap)}` : `${n} ${word(sl.m, n)}`;
    const over = cap && n > cap ? ' <span class="chip">mustered over the limit</span>' : '';
    const btn = cabActs() && !CDV.busy ? ` <button type="button" class="linkish small" data-cdv="mv" data-pos="${esc(JSON.stringify(pos))}"${here ? ' aria-expanded="true"' : ''}>Move…</button>` : '';
    return `<li class="cdv-bat"><span class="cdv-m"><b>${esc(M.name)}</b> <span class="hint">tier ${M.tier || 1}</span></span> <span>${esc(size)}</span>${over} <span class="hint">${esc(band(sl.x))} · ${esc(marks(sl))}</span>${btn}${here ? moveHTML(pos) : ''}</li>`;
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  /* where units of a battalion may go: [{to, t, room}], room the most that fit (Infinity for the reserve) */
  function targets(L, lim, pos) {
    const C = K(), from = pos.d !== undefined ? L.divs[pos.d] : null, b = from ? from.b : pos.b, src = from ? from.s[pos.i] : (L.rs[pos.b] || [])[pos.i];
    if (!src) return [];
    const out = [], cap = C.capOf(lim, src.m);
    if (from) out.push({ to: { b }, t: 'Back to the reserve', room: Infinity });
    for (const d of C.divsAt(L, b)) {
      d.s.forEach((t, i) => {
        if (t.m !== src.m || (pos.d === d.id && pos.i === i)) return;
        const room = cap - C.slotCount(t);
        if (room > 0) out.push({ to: { d: d.id, i }, t: `Join the ${C.divName(d)}’s ${model(t.m).name} battalion (${C.slotCount(t)} of ${cap})`, room });
      });
      if (cap && d.s.length < C.divSlots(lim, d)) out.push({ to: { d: d.id }, t: `Into the ${C.divName(d)}, as a new battalion`, room: cap });
    }
    return out;
  }
  function moveHTML(pos) {
    const L = layout(), lim = limits(), T = targets(L, lim, pos), C = K();
    const src = pos.d !== undefined ? (L.divs[pos.d] || { s: [] }).s[pos.i] : (L.rs[pos.b] || [])[pos.i];
    if (!src) return '';
    if (!T.length) return `<div class="cdv-form"><p class="hint">These units have nowhere to go at this base: form a division, or free a battalion slot.</p><button type="button" class="btn ghost small" data-cdv="cancel">Close</button></div>`;
    const pick = Math.min(T.length - 1, Math.max(0, CDV.ui.to | 0)), n = C.slotCount(src), most = Math.min(n, T[pick].room);
    const val = CDV.ui.n === undefined ? most : Math.max(1, Math.min(most, CDV.ui.n | 0));
    return `<div class="cdv-form" role="group" aria-label="Move units">
      <label class="lbl" for="cdv-to">To</label><select class="input" id="cdv-to" data-cdv="to">${T.map((x, i) => `<option value="${i}"${i === pick ? ' selected' : ''}>${esc(x.t)}</option>`).join('')}</select>
      <label class="lbl" for="cdv-n">How many ${esc(word(src.m, 2))}</label><input class="input" type="number" inputmode="numeric" id="cdv-n" data-cdv="n" min="1" max="${most}" step="1" value="${val}">
      <span class="hint">at most ${most}</span>
      <div class="row"><button type="button" class="btn small" data-cdv="mv-go">Move</button> <button type="button" class="btn ghost small" data-cdv="cancel">Cancel</button></div></div>`;
  }

  /* ── a division's card ── */
  function divHTML(L, lim, d) {
    const C = K(), type = C.divType(d.s, C.CAT, { tierBase: caCfg('battle.tier.base') }), tr = C.divTraits(d.s, C.CAT, tables());
    const slots = C.divSlots(lim, d), ask = CDV.ui.dis === d.id;
    const words = l => l.map(x => esc(x.t)).join(', ');
    const dis = !cabActs() ? '' : ask
      ? `<span class="cdv-ask">Its battalions go back to the reserve. <button type="button" class="btn small danger" data-cdv="dis-go" data-id="${esc(d.id)}"${CDV.busy ? ' disabled' : ''}>Disband the ${esc(C.divName(d))}</button> <button type="button" class="btn ghost small" data-cdv="cancel">Keep it</button></span>`
      : `<button type="button" class="linkish small" data-cdv="dis" data-id="${esc(d.id)}">Disband…</button>`;
    return `<article class="cdv-div" data-id="${esc(d.id)}"><header class="cdv-hd"><b>${esc(C.divName(d))}</b> <span class="chip">${esc(C.DIV_TYPES[type])}</span> <span class="hint">${d.s.length} of ${slots} battalion slots</span> ${dis}</header>`
      + (d.s.length ? `<ul class="cdv-bats">${d.s.map((sl, i) => batHTML(sl, { d: d.id, i }, C.capOf(lim, sl.m))).join('')}</ul>` : '<p class="hint">No battalions yet: move some in from the reserve.</p>')
      + (tr.strong.length ? `<p class="cdv-tr"><b>Strong:</b> ${words(tr.strong)}</p>` : '') + (tr.weak.length ? `<p class="cdv-tr"><b>Weak:</b> ${words(tr.weak)}</p>` : '')
      + cmdHTML(L, lim, d) + rdHTML(d) + `</article>`;
  }
  /* the form for a new division: each reserve battalion with how many of it to take (at most a battalion's limit) */
  function formHTML(L, lim, b) {
    const C = K(), r = L.rs[b] || [], pick = CDV.ui.take || {}, slots = C.divSlots(lim, null);
    return `<div class="cdv-form" role="group" aria-label="Form a division"><p class="hint">Choose up to ${plural(slots, 'battalion', 'battalions')} from the reserve. Each becomes one battalion of the new division.</p>
      <ul class="cdv-take">${r.map((sl, i) => { const n = C.slotCount(sl), cap = C.capOf(lim, sl.m), most = Math.min(n, cap || n), on = has(pick, i), v = on ? pick[i] : most;
        return `<li><label><input type="checkbox" data-cdv="take" data-i="${i}"${on ? ' checked' : ''}> ${esc(model(sl.m).name)}, ${esc(band(sl.x))}</label> <input class="input cdv-num" type="number" inputmode="numeric" min="1" max="${most}" step="1" value="${v}" data-cdv="take-n" data-i="${i}" aria-label="${esc(model(sl.m).name + ': how many')}"> <span class="hint">of ${n}${cap && n > cap ? `, at most ${cap} a battalion` : ''}</span></li>`; }).join('')}</ul>
      <div class="row"><button type="button" class="btn small" data-cdv="form-go" data-b="${esc(b)}"${CDV.busy || !Object.keys(pick).length ? ' disabled' : ''}>Form the division</button> <button type="button" class="btn ghost small" data-cdv="cancel">Cancel</button></div></div>`;
  }
  function baseHTML(L, lim, b) {
    const C = K(), divs = C.divsAt(L, b.id), r = L.rs[b.id] || [], room = lim.divs[b.id] || 0, acts = cabActs();
    let h = `<div class="cdv-base" data-b="${esc(b.id)}"><h3 class="h3">${esc(b.nm)} <span class="chip">${esc(CAB_LV[b.lv] || CAB_LV[1])}</span> <span class="hint">${divs.length} of ${plural(room, 'division', 'divisions')}</span></h3>`;
    h += divs.length ? divs.map(d => divHTML(L, lim, d)).join('') : '<p class="muted">No division at this base yet.</p>';
    h += `<h4 class="lbl-h">Reserve</h4>` + (r.length ? `<ul class="cdv-bats cdv-rs">${r.map((sl, i) => batHTML(sl, { b: b.id, i }, 0)).join('')}</ul>` : '<p class="hint">No battalions in the reserve.</p>');
    /* the battalions the slot rule sent here (#801): more than their division's commander's rank allows */
    const fit = (L.fit || []).filter(f => f.b === b.id);
    if (fit.length) h += `<p class="hint cdv-fit">Waiting for a slot: ${esc(andList(fit.map(f => `${plural(f.c, word(f.m, 1), word(f.m, 2))} (${model(f.m).name}) of the ${L.divs[f.d] ? C.divName(L.divs[f.d]) : 'a division'}`)))}, beyond what ${fit.length === 1 ? 'its' : 'their'} division’s commander may command.</p>`;
    if (acts && CDV.ui.form === b.id) h += formHTML(L, lim, b.id);
    else if (acts && r.length) h += divs.length < room ? `<p><button type="button" class="btn small" data-cdv="form" data-b="${esc(b.id)}"${CDV.busy ? ' disabled' : ''}>Form a division</button></p>`
      : `<p class="hint">${esc(b.nm)} holds as many divisions as a${/^[AEIOU]/.test(CAB_LV[b.lv] || '') ? 'n' : ''} ${esc(CAB_LV[b.lv] || 'base')} may. Raise the base a level for more.</p>`;
    return h + `</div>`;
  }

  /* ── the section, under the military bases ── */
  function section() {
    let h = `<section class="section cdv-sec" id="cdv-sec" data-ca="ca1" aria-labelledby="cdv-h"><h2 class="h2" id="cdv-h">Divisions</h2>`;
    const slots = caCfg('div.slots');
    h += `<p class="hint">A division is a set of battalions at a military base${slots ? `, up to ${esc(String(slots))}` : ''}: each battalion is one model, with its experience. Its type follows what is inside. Battalions in no division wait in their base’s reserve; units move between a division and the reserve of the same base. Its commander’s rank caps its battalions too: a Colonel commands four, a General eight.</p>`;
    if (CDV.army === null || CDV.head === null) return h + '<p class="muted">Looking for your divisions…</p></section>';
    const L = layout(), lim = limits(), list = bases();
    if (CDV.err) h += `<p class="err">${esc(CDV.err)}</p>`;
    if (!list.length) {
      const n = Object.values(L.loose).reduce((t, a) => t + Object.values(a).reduce((x, c) => x + c, 0), 0);
      return h + `<p class="muted">Divisions live at military bases: found one first.${n ? ` ${esc(plural(n, 'unit waits', 'units wait'))} for it.` : ''}</p></section>`;
    }
    h += list.map(b => baseHTML(L, lim, b)).join('');
    if (CDV.msg) h += `<p class="war-msg" role="alert">${esc(CDV.msg)}</p>`;
    return h + `</section>`;
  }

  /* ── the changes: checked by the same rules first, then sent ── */
  async function send(op, d, done) {
    if (CDV.busy || !cabActs()) return;
    CDV.busy = true; CDV.msg = ''; render();
    try {
      const api = await window.claude.use('civic'), r = await api.request({ op, rv: rv(), ...d });
      if (!r || !r.ok) throw new Error('That did not go through. Try again in a moment.');
      CDV.army = { ...(CDV.army || {}), ...r.army, rv: r.rv }; CDV.ui = {};
      toast(done(r));
    } catch (e) { CDV.msg = (e && e.message) || 'That did not go through. Try again in a moment.'; }
    CDV.busy = false; render();
  }
  /* the rule refuses it here first, with the server's words */
  function check(f) { try { f(); return true; } catch (e) { CDV.msg = (e && e.code && K().DIV_WHY[e.code]) || (e && e.message) || 'That cannot be done.'; render(); return false; } }
  function pos(el) { try { const p = JSON.parse(el.dataset.pos || 'null'); return p && typeof p === 'object' ? p : null; } catch (e) { return null; } }
  function on(e, el) {
    const a = el.dataset.cdv;
    if (e.type === 'input' || e.type === 'change') {
      if (a === 'n') CDV.ui.n = parseInt(el.value, 10) || 1;
      else if (a === 'to' && e.type === 'change') { CDV.ui.to = parseInt(el.value, 10) || 0; CDV.ui.n = undefined; render(); }
      else if (a === 'take' && e.type === 'change') { const i = +el.dataset.i, t = CDV.ui.take || (CDV.ui.take = {}); if (el.checked) { const box = el.closest('li') && el.closest('li').querySelector('[data-cdv="take-n"]'); t[i] = Math.max(1, parseInt(box && box.value, 10) || 1); } else delete t[i]; render(); }
      else if (a === 'take-n') { const i = +el.dataset.i, t = CDV.ui.take; if (t && has(t, i)) t[i] = Math.max(1, parseInt(el.value, 10) || 1); }
      return;
    }
    if (e.type !== 'click' || el.tagName === 'INPUT' || el.tagName === 'SELECT') return;
    e.preventDefault();
    const C = K();
    if (a === 'cancel') { CDV.ui = {}; CDV.msg = ''; render(); return; }
    if (a === 'rd-up') { raise(el.dataset.id || ''); return; }
    if (a === 'cmd-up') { promote(el.dataset.id || ''); return; }
    if (a === 'mv') { const p = pos(el); CDV.ui = CDV.ui.mv && same(CDV.ui.mv, p) ? {} : { mv: p }; CDV.msg = ''; render(); return; }
    if (a === 'form') { CDV.ui = { form: el.dataset.b, take: {} }; CDV.msg = ''; render(); return; }
    if (a === 'dis') { CDV.ui = { dis: el.dataset.id }; CDV.msg = ''; render(); return; }
    if (a === 'mv-go') {
      const p = CDV.ui.mv, L = layout(), lim = limits(), T = p ? targets(L, lim, p) : [], t = T[Math.min(T.length - 1, Math.max(0, CDV.ui.to | 0))];
      if (!t) return;
      const src = p.d !== undefined ? L.divs[p.d].s[p.i] : L.rs[p.b][p.i], box = document.getElementById('cdv-n');
      const n = Math.max(1, Math.min(C.slotCount(src), t.room, parseInt(box && box.value, 10) || 0)), u = C.unitsTake(src, n), req = { from: p, to: t.to, u };
      if (!check(() => C.divMove(L, req, lim))) return;
      send('caDivMove', req, () => `${model(src.m).name}: ${plural(n, word(src.m, 1), word(src.m, 2))} moved.`);
      return;
    }
    if (a === 'form-go') {
      const b = el.dataset.b, L = layout(), lim = limits(), r = L.rs[b] || [], take = Object.entries(CDV.ui.take || {}).map(([i, n]) => ({ i: +i, u: r[+i] ? C.unitsTake(r[+i], n) : {} }));
      if (!check(() => C.divForm(L, { b, take, id: 'new', at: Date.now() }, lim))) return;
      send('caDivNew', { b, take }, x => { const d = x.army && x.army.div && x.army.div[x.id]; return d ? `The ${C.divName(d)} is formed.` : 'The division is formed.'; });
      return;
    }
    if (a === 'dis-go') {
      const id = el.dataset.id, L = layout(), d = L.divs[id];
      if (!check(() => C.divDisband(L, { d: id }))) return;
      send('caDivDisband', { d: id }, () => `The ${C.divName(d)} is disbanded: its battalions are in the reserve.`);
    }
  }

  return { section, on, counts, layout, limits, targets, rdHTML, rdModsNow, raise, cmdHTML, promote };
};
