/* ───────── Citadel Ares: refits on the Cities page (#821; docs/ca-refits.md; a lazy page) ─────────
   Inside a division's card (game/lazy/cadivs.js): what it costs to bring every battalion that is behind to the current
   mark and when it would be done, and Refit all; Keep current; and what is in refit, with Call off and what comes back.
   On each battalion's line, in a division or the reserve: how many marks it is behind, its own refit's price and time, or
   where its refit stands. The rules are the server's own (lazy page carefitcore, written from
   functions/ca-refit-core.js), so the page shows what the server charges, and refuses with its words before it asks. The
   price is set aside and saved first (crfPay, game/parts/js/2026-12-23-ca-refits.js).
   Its changes and the divisions' share one lock, one open form and one revision (CDV.busy, CDV.ui, CDV.army.rv).
   G is what the game lends this file (LZ_API.carefits). */
(window.EdictumLazy || (window.EdictumLazy = {})).carefits = function (G) {
  'use strict';
  const { S, CRF, CDV, COR, CAB, esc, list, render, toast, fmtWait, caCfg, caHere, regMs, cabMine, cabActs, corCost, cabSaved, stockNow, rareNow, num0, lzMod, crfEsc, crfPay, crfTake, crfDue } = G;
  const K = () => lzMod('carefitcore'), O = () => lzMod('caordercore'), DC = () => lzMod('cadivcore'), DU = () => lzMod('cadivs');
  const own = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
  const n0 = v => Math.round(v).toLocaleString('en-GB');
  const FAC_SAYS = { motor: 'Motor Pool', armoury: 'Armoury' };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const plural = (n, one, many) => `${n0(n)} ${n === 1 ? one : many}`;

  /* ── what the rules read ── */
  /* the designs: followed with the orders while the Cities page is open, and with Keep current on every page */
  const designs = () => COR.des || CRF.des;
  /* the mark a model's units are built at now; 0 while the nation does not hold it */
  function markOf(m) {
    const M = O().ORD_MODELS[m], D = designs(), d = D && own(D, m) ? D[m] : null;
    return d && Number.isInteger(d.mark) && d.mark > 0 ? d.mark : M && M.bp ? 1 : 0;
  }
  const vals = () => { const C = K(), o = O(), out = {}; for (const k of [...Object.values(C.RF_CFG), ...Object.keys(C.RF_FAC).flatMap(ws => o.ordKeys(ws))]) out[k] = caCfg(k); return out; };
  const ready = () => !!(K() && O() && DC() && DU() && designs());
  /* X of the rules (rfPlan), for layout L */
  function facts(L) {
    const V = vals(), o = O(), seen = {};
    const of = m => { const M = o.ORD_MODELS[m]; return M ? { ws: M.ws, to: markOf(m), u: own(K().RF_FAC, M.ws) ? o.ordUnit(V, M.ws, M.tier) : null } : null; };
    return { vals: V, L, bases: Object.fromEntries(cabMine().map(b => [b.id, b])), lines: (b, f) => o.ordLines(V, b, f), ms: x => regMs(x), of: m => (own(seen, m) ? seen[m] : (seen[m] = of(m))) };
  }
  /* the current mark of every model, for a division's warnings (cadivcore divTraits: 5 marks or more behind) */
  function marks() { const out = {}; if (ready()) for (const m of Object.keys(O().ORD_MODELS)) { const k = markOf(m); if (k) out[m] = k; } return out; }
  /* what the nation has towards a refit: its stock and gold bars, and what it set aside for one that did not go through */
  const left = () => { const e = crfEsc(S.nation); return e && !paid(e.id) ? e : null; };
  const paid = id => Array.isArray(CDV.army && CDV.army.rfp) && CDV.army.rfp.includes(id);
  function have(now) {
    const st = stockNow(S.nation, now), e = left(), out = {};
    for (const r of O().ORD_RES) out[r] = Math.max(0, r === 'gold' ? rareNow(S.nation, 'gold', now) : num0(st[r])) + (e && e.r[r] > 0 ? e.r[r] : 0);
    return out;
  }
  const lackOf = (p, h) => O().ORD_RES.filter(r => (p[r] || 0) > h[r] + 1e-6).map(r => { const x = Math.ceil(p[r] - h[r] - 1e-6); return r === 'gold' ? plural(x, 'gold bar', 'gold bars') : `${n0(x)} ${r}`; });
  const costSay = p => (Object.keys(p).length ? corCost(p) : 'free');
  const when = (t, now) => (t - now > 1000 ? 'in ' + fmtWait(t - now) : 'any moment now');
  const nameOf = m => (O().ORD_MODELS[m] || DC().CAT[m] || { name: m }).name;
  const divSay = (L, d) => (L.divs[d] ? DC().divName(L.divs[d]) : 'division');
  const attr = at => esc(JSON.stringify(at));
  const btn = (a, at, text, off, cls) => `<button type="button" class="${cls || 'btn small'}" data-crf="${a}" data-at="${attr(at)}"${off ? ' disabled' : ''}>${esc(text)}</button>`;
  /* the message of the place it is about */
  const said = at => (CRF.msg && CRF.at === JSON.stringify(at) ? `<p class="war-msg" role="alert">${esc(CRF.msg)}</p>` : '');
  /* a refit's price and time, and what is missing for it */
  function priceHTML(P, now) {
    const miss = lackOf(P.p, have(now)), wait = P.list.filter(x => x.s > now).length;
    return `<b>${esc(costSay(P.p))}</b> <span class="crf-t">· ${P.list.length > 1 ? 'all ' : ''}done ${esc(when(P.end, now))}</span>`
      + (wait && P.list.length > 1 ? ` <span class="hint">${wait === P.list.length ? 'They wait' : plural(wait, 'battalion waits', 'battalions wait')} for a free refit bay first.</span>` : wait ? ` <span class="hint">It starts ${esc(when(P.list[0].s, now))}, when a refit bay is free.</span>` : '')
      + (miss.length ? ` <span class="hint dn">You need ${esc(list(miss))} more.</span>` : '');
  }
  /* what a refit holds back meanwhile */
  function hold(at) {
    const w = vals()[K().RF_CFG.weak];
    return at.d === undefined ? 'Its units cannot be moved until it is done.' : `Until it is done, the division cannot march or disband${w > 0 ? `, and a battalion in a refit bay defends at ${Math.round(w * 100)}% less` : ''}.`;
  }

  /* ── a battalion's line ── */
  function bat(L, sl, at, away) {
    if (!ready()) return '';
    const C = K(), now = Date.now(), acts = cabActs(), here = CDV.ui.rf && same(CDV.ui.rf, at);
    if (sl.rf) {
      const st = C.rfState(sl.rf, now), end = C.rfEnd(sl.rf), off = CDV.ui.rfoff && same(CDV.ui.rfoff, at);
      let h = ` <span class="crf-on"><span class="chip">${st === 'wait' ? 'Waiting for a refit bay' : `In refit to Mk ${sl.rf.to}`}</span> <span class="hint">${st === 'wait' ? `starts ${esc(when(sl.rf.s, now))}, Mk ${sl.rf.to} ${esc(when(end, now))}` : `done ${esc(when(end, now))}`}</span></span>`;
      if (!acts || st === 'done') return h;
      return h + (off ? offHTML(L, at, now) : ` <button type="button" class="linkish small" data-crf="off" data-at="${attr(at)}">Call off…</button>`);
    }
    const to = markOf(sl.m), n = C.rfBehind(sl, to);
    if (!n && !C.rfBat(sl)) return '';
    const h = n ? ` <span class="${n >= C.RF_WARN ? 'chip crf-old' : 'hint'}">${plural(n, 'mark', 'marks')} behind</span>` : '';
    if (!acts || away) return h;
    const link = `<button type="button" class="linkish small" data-crf="one" data-at="${attr(at)}"${here ? ' aria-expanded="true"' : ''}>Refit…</button>`;
    if (!here) return h + ' ' + link;
    const P = C.rfPlan(facts(L), at, now), x = P.list[0];
    return h + ` ${link}<div class="cdv-form crf-form" role="group" aria-label="Refit this battalion">`
      + (x ? `<p>${x.c ? `${plural(x.c, 'unit', 'units')} of ${esc(nameOf(sl.m))} to Mk ${x.to}${x.bt ? `, and ${plural(x.bt, 'battered unit', 'battered units')} made whole` : ''}` : `${plural(x.bt, 'battered unit', 'battered units')} of ${esc(nameOf(sl.m))} made whole`}: ${priceHTML(P, now)}</p><p class="hint">${hold(at)}</p>` : `<p class="hint">${esc(C.RF_WHY[P.why])}</p>`) + said(at)
      + `<div class="row">${x ? btn('go', at, 'Refit', CDV.busy || lackOf(P.p, have(now)).length) + ' ' : ''}<button type="button" class="btn ghost small" data-crf="cancel">${x ? 'Cancel' : 'Close'}</button></div></div>`;
  }
  /* calling off: what comes back */
  function offHTML(L, at, now) {
    const C = K(), R = C.rfOff(vals(), L, at, now), whole = at.i === undefined && at.d !== undefined, kc = at.d !== undefined && L.divs[at.d] && L.divs[at.d].kc;
    const back = !Object.keys(R.p).length ? '' : ` ${corCost(R.p)} ${Object.keys(R.p).length === 1 && !(R.p.gold > 1) ? 'comes' : 'come'} back to your stock.`, gone = R.lost ? ` What was paid for ${plural(R.lost, 'unit', 'units')} lost in battle does not come back.` : '';
    return `<div class="cdv-form crf-form" role="group" aria-label="Call off the refit"><p>${R.why ? esc(C.RF_WHY[R.why]) : `${whole && R.list.length > 1 ? `All ${R.list.length} refits stop` : 'The refit stops'}, and the units keep the mark they have.${esc(back)}${esc(gone)}${kc ? ' Keep current goes off for this division.' : ''}`}</p>` + (at.d === undefined ? said(at) : '')
      + `<div class="row">${R.why ? '' : btn('off-go', at, 'Call it off', CDV.busy) + ' '}<button type="button" class="btn ghost small" data-crf="cancel">${R.why ? 'Close' : 'Keep going'}</button></div></div>`;
  }

  /* ── a division's card ── */
  function division(L, d) {
    if (!ready() || !d.s.length) return '';
    const C = K(), now = Date.now(), at = { d: d.id }, acts = cabActs(), P = C.rfPlan(facts(L), at, now), going = d.s.filter(sl => sl.rf && C.rfState(sl.rf, now) !== 'done');
    let h = '';
    if (P.list.length) {
      const why = [...new Set(P.left.filter(x => /_(motor|armoury)$/.test(x.why)).map(x => x.why))];
      h += `<p class="crf-all"><b>Refit</b> ${plural(P.list.length, 'battalion', 'battalions')} ${P.list.some(x => x.c) ? `to the current mark${P.list.some(x => x.bt) ? ', battered units made whole' : ''}` : 'to make battered units whole'}: ${priceHTML(P, now)}</p>`
        + why.map(w => `<p class="hint">${esc(C.RF_WHY[w])}</p>`).join('');
      if (acts) h += `<p>${btn('go', at, CDV.busy && CDV.ui.rfgo === d.id ? 'Refitting…' : 'Refit all', CDV.busy || lackOf(P.p, have(now)).length)} <span class="hint">${hold(at)}</span></p>`;
    } else if (going.length) {
      const end = Math.max(...going.map(sl => C.rfEnd(sl.rf)));
      h += `<p class="crf-all"><b>In refit</b> ${plural(going.length, 'battalion', 'battalions')}, ${going.length > 1 ? 'all ' : ''}done ${esc(when(end, now))}. <span class="hint">Until then the division cannot march or disband.</span></p>`;
    } else if (d.s.some(sl => C.rfBehind(sl, markOf(sl.m)) || C.rfBat(sl))) h += `<p class="hint">${esc(C.RF_WHY[P.why] || '')}</p>`;
    else h += '<p class="hint">Every unit has the current mark.</p>';
    const bt = d.s.reduce((t, sl) => t + C.rfBat(sl), 0), weak = caCfg('caps.weak');
    if (bt) h += `<p class="hint" data-bat>${plural(bt, 'unit is', 'units are')} battered${weak > 0 ? `: ${bt === 1 ? 'it fights' : 'they fight'} ${Math.round(weak * 100)}% less well until a refit makes ${bt === 1 ? 'it' : 'them'} whole` : ''}.</p>`;
    /* more than one: called off together. One alone has its own link on its line */
    if (acts && going.length > 1) h += CDV.ui.rfoff && same(CDV.ui.rfoff, at) ? offHTML(L, at, now) : `<p><button type="button" class="linkish small" data-crf="off" data-at="${attr(at)}">Call off all ${going.length} refits…</button></p>`;
    h += said(at) + leftHTML();
    if (acts || d.kc) h += `<p class="crf-keep"><label><input type="checkbox" data-crf="keep" data-d="${esc(d.id)}"${d.kc ? ' checked' : ''}${!acts || CDV.busy ? ' disabled' : ''}> Keep current</label> <span class="hint">Refits a battalion that is behind or has battered units as soon as a refit bay is free and your stock pays for it. Your game has to be open.</span></p>`;
    return `<div class="crf-sec" data-ca="ca1">${h}</div>`;
  }
  /* the same in one line, with the same button, for a list of divisions (the Armed Forces page, #806). → {k, html}: k 'due' where there
     is something to refit, 'busy' while all of it is in refit, 'no' where it cannot be done, 'new' with nothing to do; null while
     the designs are not in, or with no battalion */
  function brief(L, d) {
    if (!ready() || !d.s.length) return null;
    const C = K(), now = Date.now(), at = { d: d.id }, P = C.rfPlan(facts(L), at, now), going = d.s.filter(sl => sl.rf && C.rfState(sl.rf, now) !== 'done');
    if (P.list.length) return { k: 'due', html: (cabActs() ? `<button type="button" class="btn small" id="crf-b-${esc(d.id)}" data-crf="go" data-at="${attr(at)}" aria-label="Refit the ${esc(DC().divName(d))}"${CDV.busy || lackOf(P.p, have(now)).length ? ' disabled' : ''}>${CDV.busy && CDV.ui.rfgo === d.id ? 'Refitting…' : 'Refit'}</button> ` : '')
      + `<span class="crf-br">${plural(P.list.length, 'battalion', 'battalions')}: ${priceHTML(P, now)}</span>${said(at)}` };
    if (going.length) return { k: 'busy', html: `<span>In refit, ${going.length > 1 ? 'all ' : ''}done ${esc(when(Math.max(...going.map(sl => C.rfEnd(sl.rf))), now))}</span>` };
    const old = d.s.some(sl => C.rfBehind(sl, markOf(sl.m)) || C.rfBat(sl));
    return old ? { k: 'no', html: `<span class="hint">${esc(C.RF_WHY[P.why] || '')}</span>` } : { k: 'new', html: '<span class="hint">Up to date</span>' };
  }
  const leftHTML = () => { const e = left(); return e && e.id === CRF.kept && !CDV.busy ? `<p class="hint crf-left">${esc(corCost(e.r))} ${Object.keys(e.r).length === 1 ? 'is' : 'are'} set aside for a refit that did not go through. It goes to the next one, or <button type="button" class="linkish" data-crf="back">give it back</button>.</p>` : ''; };

  /* ── a payment left from before ── */
  /* one the army record lists has paid for its refit, and is let go. One it does not list is looked up once: if it is not
     there either, it is kept for the next refit, or given back when the player says so (CRF.kept) */
  let asking = '';
  async function settle() {
    const e = crfEsc(S.nation);
    if (!e || CDV.busy || !CDV.army || !cabActs() || CRF.kept === e.id || asking === e.id) return;
    if (paid(e.id)) { crfPay('drop', e.id); return; }
    asking = e.id;
    try {
      const s = await S.db.doc('caForces/' + S.uid).get(), now = crfEsc(S.nation), l = s.exists && (s.data() || {}).rfp;
      if (now && now.id === e.id && !CDV.busy) { if (Array.isArray(l) && l.includes(e.id)) crfPay('drop', e.id); else CRF.kept = e.id; render(); }
    } catch (err) { /* looked up again with the next army record */ }
    asking = '';
  }

  /* ── placing, calling off, Keep current ── */
  function newId() {
    const a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', r = new Uint32Array(10);
    crypto.getRandomValues(r);
    let s = 'cf';
    for (const x of r) s += a[x % a.length];
    return s;
  }
  const equal = (a, b) => O().ORD_RES.every(r => (a[r] || 0) === (b[r] || 0));
  const end = (k, id) => { const e = crfEsc(S.nation); if (e && e.id === id) crfPay(k, id); };
  const rv = () => (CDV.army && Number.isInteger(CDV.army.rv) ? CDV.army.rv : 0);
  const took = r => { CDV.army = { ...(CDV.army || {}), ...r.army, rv: r.rv }; };
  const FAIL = 'The refit could not be started just now. Try again in a moment.';
  /* a refit asked for: the price set aside and saved, then sent. auto: Keep current's, which says nothing when it does not
     go through. → whether it did */
  async function place(at, auto) {
    if (CDV.busy || CAB.busy || COR.busy || !S.nation || !cabActs() || !caHere('ca1') || !ready() || !CDV.army || !CDV.head) return false;
    const C = K(), now = Date.now(), L = DU().layout(), P = C.rfPlan(facts(L), at, now);
    const say = m => { if (!auto) { CRF.msg = m; CRF.at = JSON.stringify(at); } render(); return false; };
    if (P.why) return say(C.RF_WHY[P.why]);
    const miss = lackOf(P.p, have(now));
    if (miss.length) return say('You need ' + list(miss) + ' more.');
    let e = crfEsc(S.nation);
    if (e && CRF.kept !== e.id) { settle(); return say('Your last refit is still being looked up. Try again in a moment.'); }
    CDV.busy = true;
    if (!auto) CDV.ui = at.i === undefined ? { rfgo: at.d } : CDV.ui;
    say('');
    const done = m => { CDV.busy = false; if (CDV.ui.rfgo) CDV.ui = {}; return say(m); };
    const price = P.p, free = !Object.keys(price).length;
    /* a payment left from before goes to a refit of the very same price; else it goes back first */
    if (e && (free || !equal(e.r, price))) { crfPay('rel', e.id); e = null; }
    const id = e ? e.id : newId();
    if (!free) {
      let held = false;
      try { if (!e) crfPay('pk', { id, r: price }); const x = crfEsc(S.nation); held = !!x && x.id === id && await cabSaved(); } catch (err) { held = false; }
      if (!held) { end('rel', id); return done('The price could not be set aside just now. Try again in a moment.'); }
    }
    let r = null;
    try { const api = await window.claude.use('civic'); r = await api.request({ op: 'caRefit', id, rv: rv(), at }); }
    catch (err) {
      /* refused: the price goes back. No answer: it may have been placed, so the payment waits until the record is looked up */
      if (err && err.details && err.details.code) end('rel', id); else CRF.kept = '';
      done((err && err.message) || FAIL); settle(); return false;
    }
    if (!r || !r.ok || !r.army) { CRF.kept = ''; done(FAIL); settle(); return false; }
    took(r); end('drop', id); CDV.ui = auto ? CDV.ui : {}; done(''); crfDue();
    const what = at.d !== undefined ? `the ${divSay(L, at.d)}` : 'the reserve', one = P.list[0];
    toast(r.dup ? 'That refit was started already.' : `${auto ? 'Keep current: ' : ''}${P.list.length > 1 ? `${P.list.length} battalions` : `${n0(one.c || one.bt)} × ${nameOf(one.m)}`} of ${what} in for refit, for ${costSay(price)}: ${P.list.length > 1 ? 'all ' : ''}done ${when(P.end, Date.now())}.`);
    return true;
  }
  /* refits called off, or Keep current set: the record's revision goes with it */
  async function send(req, at, fail, then) {
    if (CDV.busy || !cabActs() || !CDV.army) return;
    CDV.busy = true; CRF.msg = ''; CDV.msg = ''; render();
    try {
      const api = await window.claude.use('civic'), r = await api.request({ ...req, rv: rv() });
      if (!r || !r.ok || !r.army) throw new Error(fail);
      took(r); if (Array.isArray(r.rfo)) CDV.army.rfo = r.rfo;
      CDV.ui = {}; CDV.busy = false; then(r);
    } catch (e) { CRF.msg = (e && e.message) || fail; CRF.at = JSON.stringify(at); }
    CDV.busy = false; render();
  }
  const callOff = at => send({ op: 'caRefitOff', at }, at.d !== undefined ? { d: at.d } : at, 'The refit could not be called off just now. Try again in a moment.', () => { crfTake(); crfDue(); });
  const setKeep = (d, on) => send({ op: 'caRefitKeep', d, on }, { d }, 'Keep current could not be changed just now. Try again in a moment.', () => { CRF.wait = 0; CRF.auto = 0; toast(on ? `The ${divSay(DU().layout(), d)} keeps current now.` : `The ${divSay(DU().layout(), d)} no longer keeps current.`); });
  /* the army record and the ledger's head come in apart: for a moment one is newer, and a battalion whose mark just changed is
     not there, so the ones behind it have another place. Whether the two agree on every division */
  const units = s => s.reduce((t, sl) => t + Object.values((sl && sl.u) || {}).reduce((a, c) => a + c, 0), 0);
  const settled = L => Object.entries(CDV.army.div || {}).every(([d, D]) => { const a = Array.isArray(D && D.s) ? D.s : [], b = L.divs[d] ? L.divs[d].s : []; return a.length === b.length && units(a) === units(b); });
  /* Keep current's turn (crfKeep): the next battalion behind, when its bay is free now and the stock pays. After one that did
     not go through it waits five minutes */
  async function keep() {
    if (!ready() || !CDV.army || !CDV.head || CDV.busy || CAB.busy || COR.busy) return false;
    const now = Date.now(), L = DU().layout();
    if (!settled(L)) return false;
    const h = have(now), at = K().rfKeep(facts(L), now, p => !lackOf(p, h).length);
    if (!at) return false;
    const e = crfEsc(S.nation);
    if (e && CRF.kept !== e.id) { settle(); return false; }
    const ok = await place(at, true);
    if (!ok) CRF.wait = Date.now() + 5 * 60000;
    return ok;
  }
  function giveBack() {
    const e = crfEsc(S.nation);
    if (!e || CDV.busy || CRF.kept !== e.id) return;
    crfPay('rel', e.id); CRF.kept = ''; render();
    toast(`Back in your stock: ${corCost(e.r)}.`);
  }

  function on(e, el) {
    const a = el.dataset.crf;
    if (e.type === 'change') { if (a === 'keep') setKeep(el.dataset.d || '', !!el.checked); return; }
    if (e.type !== 'click' || el.tagName === 'INPUT') return;
    e.preventDefault();
    let at = null;
    try { at = JSON.parse(el.dataset.at || 'null'); } catch (err) { at = null; }
    const open = ui => { CDV.ui = ui; CDV.msg = ''; CRF.msg = ''; render(); };
    if (a === 'cancel') open({});
    else if (a === 'back') giveBack();
    else if (!at) return;
    else if (a === 'one') open(CDV.ui.rf && same(CDV.ui.rf, at) ? {} : { rf: at });
    else if (a === 'off') open({ rfoff: at });
    else if (a === 'go') place(at);
    else if (a === 'off-go') callOff(at);
  }
  return Object.freeze({ bat, division, brief, left: leftHTML, marks, on, settle, keep, place, callOff, setKeep, giveBack, facts });
};
