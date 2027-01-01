/* ───────── Citadel Ares: orders for units on the Cities page (#819, #820; docs/ca-orders.md; a lazy page) ─────────
   Under the base buildings: the form (the base, the model, how many, where they go) with the price and the time as they
   would be charged and kept now, the discount of a large order in it, and each factory's lines and orders: how many are
   built, when the next batch and the last are done, and Call off with what comes back. The rules are the server's own (lazy page caordercore, written from
   functions/ca-order-core.js), so the page refuses with the server's words before it asks. The price is set aside and
   saved first, under the order's own id (corPay, game/parts/js/2026-12-22-ca-orders.js). Barracks room and the manpower
   pool are warnings only: nothing is refused for them.
   G is what the game lends this file (LZ_API.caorders). */
(window.EdictumLazy || (window.EdictumLazy = {})).caorders = function (G) {
  'use strict';
  const { S, COR, CAB, CAB_LV, esc, list, render, toast, fmtWait, caCfg, caHere, regMs, cabMine, cabActs, corCost, cabSaved, stockNow, rareNow, num0, lzMod, corEsc, corPay, corTake, corDue, cmpOrderWarn } = G;
  const K = () => lzMod('caordercore');
  /* the base buildings' rules (factories and their names), the divisions' and their page (the layout), the crews' */
  const BC = () => lzMod('cabldcore'), DC = () => lzMod('cadivcore'), DU = () => lzMod('cadivs'), WC = () => lzMod('cacrewcore'), WU = () => lzMod('cacrews');
  const own = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
  const n0 = v => Math.round(v).toLocaleString('en-GB');
  const FAC_SAYS = { motor: 'Motor Pool', armoury: 'Armoury' }, FAC_MAKES = { motor: 'Tanks', armoury: 'Small arms' };
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  const ms = x => regMs(x);

  /* the config's numbers the rules read (part ca1), as the server's cfg.vals */
  const vals = () => { const C = K(), out = {}; for (const ws of Object.keys(C.ORD_FAC)) for (const k of C.ordKeys(ws)) out[k] = caCfg(k); return out; };
  /* the nation's design of a model: {mark, nm}, or null while it does not hold the model */
  function designOf(m) {
    const M = K().ORD_MODELS[m], D = COR.des && COR.des[m];
    if (!M) return null;
    if (D && Number.isInteger(D.mark) && D.mark > 0) return { mark: D.mark, nm: typeof D.nm === 'string' && D.nm ? D.nm : M.name };
    return M.bp ? { mark: 1, nm: M.name } : null;
  }
  const nameOf = m => { const D = designOf(m), M = K().ORD_MODELS[m]; return D ? D.nm : M ? M.name : m; };
  const orders = () => (COR.all ? [...COR.all.values()] : []);
  const factories = b => Object.values(K().ORD_FAC).filter(f => b.bb && own(b.bb, f) && b.bb[f] && b.bb[f].lv > 0);
  const baseName = b => b.nm || 'A military base';
  /* the models a base can build now: held, and its factory stands there */
  function modelsAt(b) {
    const C = K(), has = factories(b);
    return Object.entries(C.ORD_MODELS).filter(([m, M]) => has.includes(C.ORD_FAC[M.ws]) && designOf(m)).map(([m, M]) => ({ m, ...M, ...designOf(m) }));
  }
  const layout = () => { try { return DC() && DU() ? DU().layout() : null; } catch (e) { return null; } };
  const divsAt = b => { const L = layout(); return L ? DC().divsAt(L, b) : []; };
  const divSay = (id, b) => { const d = divsAt(b).find(x => x.id === id); return d ? 'the ' + DC().divName(d) : 'the reserve'; };

  /* ── the form: what it holds now, each choice put right when what it named is gone ── */
  function form() {
    const f = COR.f, bs = cabMine().filter(b => factories(b).length), b = bs.find(x => x.id === f.b) || bs[0] || null;
    if (!b) return { bs, b: null };
    const ml = modelsAt(b), M = ml.find(x => x.m === f.m) || ml.find(x => x.ws === 'tanks') || ml[0] || null;
    const divs = divsAt(b.id), to = divs.some(d => d.id === f.to) ? f.to : '';
    return { bs, b, ml, M, divs, to, c: /^\d{1,6}$/.test(String(f.c).trim()) ? parseInt(f.c, 10) : NaN };
  }
  /* the order as the server would place it now: {F (the form), why, P (ordPlan), line} */
  function quote(now) {
    const C = K(), F = form();
    if (!F.b || !F.M) return { F, why: F.b ? 'ca_ord_model' : 'ca_ord_base', P: null, line: [] };
    const V = vals(), line = C.ordLine(orders(), F.b.id, C.ORD_FAC[F.M.ws], now);
    const why = C.ordWhy(V, { b: F.b, ws: F.M.ws, mark: F.M.mark, c: F.c, line });
    return { F, why, line, V, P: C.ordCountOk(F.c) ? C.ordPlan(V, { ws: F.M.ws, tier: F.M.tier, c: F.c, b: F.b }, line, now, ms) : null };
  }
  /* what the nation has towards an order: its stock and gold bars, and what it set aside for one that did not go through */
  function have(now) {
    const st = stockNow(S.nation, now), e = left(), out = {};
    for (const r of K().ORD_RES) out[r] = Math.max(0, r === 'gold' ? rareNow(S.nation, 'gold', now) : num0(st[r])) + (e && e.r[r] > 0 ? e.r[r] : 0);
    return out;
  }
  const lackOf = (p, h) => K().ORD_RES.filter(r => (p[r] || 0) > h[r] + 1e-6).map(r => { const x = Math.ceil(p[r] - h[r] - 1e-6); return r === 'gold' ? `${n0(x)} gold bar${x === 1 ? '' : 's'}` : `${n0(x)} ${r}`; });
  /* the most of a model ({ws, tier}) its stock pays for. Counted down from the top: with a discount, 25 can cost less
     than 24 */
  function most(V, { ws, tier }, h) {
    const C = K();
    for (let c = C.ORD_MAX; c > 0; c--) { const P = C.ordPrice(V, { ws, tier, c }); if (P && !lackOf(P.p, h).length) return c; }
    return 0;
  }
  /* a share as a percentage: 5%, 7.5% */
  const pct = x => Math.round(x * 1000) / 10 + '%';
  const linesSay = n => (n === 1 ? '1 line' : n + ' lines');

  /* ── the warnings: none of them refuses anything ── */
  /* the division's room, as the units would go in now */
  function roomSay(F) {
    const L = F.to ? layout() : null;
    if (!L || !L.divs[F.to]) return '';
    const name = DC().divName(L.divs[F.to]);
    if (L.divs[F.to].mr) return `The ${name} is away: units built before it is home go to the reserve.`;
    const x = DC().divDeliver(L, { b: F.b.id, d: F.to, m: F.M.m, mk: F.M.mark, c: F.c }, DU().limits());
    return x.div >= F.c ? '' : x.div ? `The ${name} has room for ${n0(x.div)} of them; the others go to the reserve.` : `The ${name} has no room for them; they go to the reserve.`;
  }
  /* the units ordered and not yet in, at every base: {model: count} */
  const onOrder = () => { const out = {}; for (const o of orders()) if (o.st === 'on' && o.c > o.n) out[o.m] = (out[o.m] || 0) + o.c - o.n; return out; };
  /* the Barracks blocks' room, with the base's orders under way */
  function barracksSay(F) {
    const W = WC(), U = WU(), A = U ? U.army() : null, at = A && A.bases[F.b.id];
    if (!W || !at) return '';
    const room = U.roomOf(F.b), V = Object.fromEntries(W.CREW_KEYS.map(k => [k, caCfg(k)])), men = (m, c) => W.orderSoldiers(V, DC().CAT, { [m]: c });
    const all = at.soldiers + orders().filter(o => o.b === F.b.id && o.st === 'on').reduce((t, o) => t + men(o.m, o.c - o.n), 0) + men(F.M.m, F.c);
    if (room === null || !(all > room)) return '';
    return `${baseName(F.b)} would have ${n0(all)} soldiers, and its Barracks blocks ${room ? 'house ' + n0(room) : 'are not built yet'}. It is only a warning: the order can still go.`;
  }

  const when = (t, now) => (t - now > 1000 ? 'in ' + fmtWait(t - now) : 'at once');
  /* the price and the time of the order as the form stands, what is missing, and the warnings */
  function quoteHTML(Q, now) {
    const C = K(), { F, why, P, line } = Q;
    if (!F.M) return '';
    if (why === 'ca_ord_count' || !C.ordCountOk(F.c)) return `<p class="hint dn">${esc(C.ORD_WHY.ca_ord_count)}</p>`;
    if (!P) return `<p class="hint">${esc(C.ORD_WHY.ca_ord_unset)}</p>`;
    const o = { ...P, st: 'on' }, one = C.ordNext(o, 0), first = C.ordDue(o, one), free = !Object.keys(P.p).length;
    let h = `<p class="cor-q"><b>${free ? 'Free' : esc(corCost(P.p))}</b> <span class="cor-t">${P.dc && !free ? `· ${pct(P.dc)} off ` : ''}· all ${P.c === 1 ? 'done' : n0(P.c) + ' built'} ${esc(when(C.ordEnd(o), now))}</span></p>`;
    const says = [];
    if (P.s > now) says.push(`It starts ${when(P.s, now)}, after the ${line.length === 1 ? 'order' : line.length + ' orders'} ahead.`);
    /* every line free at once: a batch of each every time; else as each comes free */
    if (P.c > first) says.push(`The first ${first} are ready ${when(one, now)}, then ${P.l.every(t => t === P.s) ? `${Math.min(P.c - first, P.l.length * P.bt)} more every ${P.bm < 6e4 ? 'few seconds' : fmtWait(P.bm)}` : 'the others, as each line of the factory comes free'}.`);
    if (says.length) h += `<p class="hint">${esc(says.join(' '))}</p>`;
    if (why) return h + `<p class="hint dn">${esc(C.ORD_WHY[why])}</p>`;
    const H = have(now), miss = lackOf(P.p, H);
    if (miss.length) { const x = most(Q.V, F.M, H); h += `<p class="hint dn">You need ${esc(list(miss))} more.${x ? ` You can pay for ${n0(x)}${x > F.c ? ', which cost less' : ''}.` : ''}</p>`; }
    for (const w of [roomSay(F), barracksSay(F), cmpOrderWarn({ [F.M.m]: F.c }, onOrder())]) if (w) h += `<p class="cmp-warn" role="note">${esc(w)}</p>`;
    return h;
  }
  /* whether the order can be asked for as the form stands */
  const ready = (Q, now) => !!Q.P && !Q.why && !lackOf(Q.P.p, have(now)).length && !COR.busy && COR.all !== null;
  const goText = Q => (COR.busy && COR.ui.go ? 'Ordering…' : Q.F.M && K().ordCountOk(Q.F.c) ? `Order ${n0(Q.F.c)} × ${Q.F.M.nm}` : 'Order');

  function formHTML(now) {
    const C = K(), Q = quote(now), F = Q.F;
    if (!F.b) return `<p class="hint">Units are built in a factory, and none of your bases has one yet. Build a Motor Pool for tanks or an Armoury for small arms, above: a base’s first factory is free.</p>`;
    const opt = (v, t, on) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${esc(t)}</option>`, f = C.ORD_FAC[F.M.ws], ln = C.ordLines(Q.V, F.b, f) || 1;
    const groups = Object.entries(C.ORD_FAC).map(([ws, k]) => { const l = F.ml.filter(x => x.ws === ws); return l.length ? `<optgroup label="${esc(FAC_MAKES[k])}">${l.map(x => opt(x.m, `${x.nm} · Mk ${x.mark}`, x.m === F.M.m)).join('')}</optgroup>` : ''; }).join('');
    const none = Object.values(C.ORD_FAC).filter(k => !factories(F.b).includes(k));
    return `<div class="cor-form" role="group" aria-label="Order units"><div class="cor-fields">`
      + (F.bs.length > 1 ? `<label class="cor-f"><span class="lbl">Base</span><select class="input" id="cor-b" data-cor="b">${F.bs.map(b => opt(b.id, baseName(b), b === F.b)).join('')}</select></label>` : '')
      + `<label class="cor-f"><span class="lbl">Model</span><select class="input" id="cor-m" data-cor="m">${groups}</select></label>`
      + `<label class="cor-f cor-n"><span class="lbl">How many</span><input class="input" id="cor-n" data-cor="n" type="number" inputmode="numeric" min="1" max="${C.ORD_MAX}" step="1" value="${esc(String(COR.f.c))}"></label>`
      + `<label class="cor-f"><span class="lbl">Send them to</span><select class="input" id="cor-to" data-cor="to">${opt('', 'The base’s reserve', !F.to)}${F.divs.map(d => opt(d.id, DC().divName(d) + (d.mr ? ' (away)' : ''), d.id === F.to)).join('')}</select></label></div>`
      + `<div class="cor-quick" id="cor-quick" role="group" aria-label="How many">${[10, 50, 100, C.ORD_MAX].map(c => `<button type="button" class="btn ghost small" data-cor="c" data-n="${c}" aria-pressed="${F.c === c}">${c}</button>`).join('')}</div>`
      + `<p class="hint">${F.bs.length > 1 ? (ln > 1 ? `Its ${esc(FAC_SAYS[f])} has ${linesSay(ln)}. ` : '') : `Built at ${esc(baseName(F.b))}’s ${esc(FAC_SAYS[f])}${ln > 1 ? `, on ${linesSay(ln)}` : ''}. `}Tier ${ROMAN[F.M.tier]}, ${esc(corCost(unitSay(Q)) || 'free')} each.${none.length ? ` ${esc(none.map(k => `${baseName(F.b)} has no ${FAC_SAYS[k]}, so it builds no ${FAC_MAKES[k].toLowerCase()}`).join('. '))}.` : ''}</p>`
      + `<div id="cor-quote" aria-live="polite">${quoteHTML(Q, now)}</div>`
      + `<button type="button" class="btn" id="cor-go" data-cor="go"${ready(Q, now) ? '' : ' disabled'}>${esc(goText(Q))}</button></div>`;
  }
  /* one unit's own price, fractions and all */
  const unitSay = Q => Q.V && Q.F.M ? K().ordUnit(Q.V, Q.F.M.ws, Q.F.M.tier) || {} : {};
  /* as the number is typed: only the price, the time and the buttons, so the field keeps its caret */
  function requote() {
    const now = Date.now(), Q = quote(now), q = document.getElementById('cor-quote'), b = document.getElementById('cor-go');
    if (q) q.innerHTML = quoteHTML(Q, now);
    if (b) { b.disabled = !ready(Q, now); b.textContent = goText(Q); }
    const k = document.getElementById('cor-quick');
    if (k) for (const x of k.children) x.setAttribute('aria-pressed', String(Number(x.dataset.n) === Q.F.c));
  }

  /* ── the orders of a factory, in the order it builds them ── */
  function orderHTML(o, now) {
    const C = K(), on = o.s <= now, built = C.ordDue(o, now), next = C.ordNext(o, built), to = o.to ? divSay(o.to, o.b) : 'the reserve', acts = cabActs();
    const time = !on ? `starts ${when(o.s, now)}, all built ${when(C.ordEnd(o), now)}`
      : (next !== null && next < C.ordEnd(o) ? `the next ${C.ordDue(o, next) - built} ${when(next, now)}, ` : '') + `all built ${when(C.ordEnd(o), now)}`;
    let h = `<li class="cor-o" data-id="${esc(o.id)}"><span class="cor-nm"><b>${n0(o.c)} × ${esc(nameOf(o.m))}</b> <span class="chip">${on ? 'Being built' : 'Waiting'}</span></span>`
      + ` <span class="cor-say">${on ? `${n0(built)} of ${n0(o.c)} built · ` : ''}${esc(time)} · to ${esc(to)}</span>`
      /* what was built while nobody played the nation waits at the factory (functions/ca-order.js QUIT_LOOK, #851) */
      + (o.wt > now && built > o.n ? ` <span class="cor-say cor-wt">${n0(built - o.n)} built while nobody commanded your army: ${built - o.n === 1 ? 'it comes' : 'they come'} in ${esc(when(o.wt, now))}</span>` : '');
    if (COR.ui.off !== o.id) return h + (acts ? ` <button type="button" class="linkish small cor-x" data-cor="off" data-id="${esc(o.id)}" aria-label="Call off ${n0(o.c)} × ${esc(nameOf(o.m))}">Call off</button>` : '') + '</li>';
    const R = C.ordOff(o, now), back = R && Object.keys(R.rf).length ? corCost(R.rf) : '';
    h += `<div class="cor-ask" role="group" aria-label="Call off this order"><p>${R ? `${R.cut ? `The ${n0(R.cut)} built are yours${R.less ? `, at the price of an order for ${n0(R.cut)}: the full discount was for all ${n0(o.c)}` : ''}. ` : ''}${n0(R.left)} will not be built${back ? `, and ${esc(back)} ${Object.keys(R.rf).length === 1 && !(R.rf.gold > 1) ? 'comes' : 'come'} back to your stock` : Object.keys(o.p || {}).length ? ', and nothing comes back' : ''}.${R.cut || !on ? '' : ' What is being built now is not kept.'}` : esc(C.ORD_WHY.ca_ord_done)}</p>`
      + `<div class="row">${R ? `<button type="button" class="btn small" data-cor="off-go" data-id="${esc(o.id)}"${COR.busy ? ' disabled' : ''}>Call it off</button> ` : ''}<button type="button" class="btn ghost small" data-cor="keep">${R ? 'Keep it' : 'Close'}</button></div></div>`;
    return h + '</li>';
  }
  function queuesHTML(now) {
    const C = K(), V = vals(), max = V[C.ORD_CFG.queue];
    let h = '';
    for (const b of cabMine()) for (const f of factories(b)) {
      const l = C.ordLine(orders(), b.id, f, now);
      if (l.length) h += `<div class="cor-line" data-b="${esc(b.id)}" data-f="${f}"><h3 class="h3">${esc(baseName(b))}, ${FAC_SAYS[f]} <span class="hint">${linesSay(C.ordLines(V, b, f) || 1)} · ${l.length} of ${esc(String(max))} orders</span></h3><ol class="cor-list">${l.map(o => orderHTML(o, now)).join('')}</ol></div>`;
    }
    return h;
  }
  /* the discounts of large orders, in words: "Orders of 25 units or more cost 5% less, and 100 or more 10% less." */
  function bulkSay(V) {
    const C = K(), from = V[C.ORD_CFG.from], steps = Array.isArray(from) ? [...new Set(from)].map(c => ({ c, x: C.ordShare(V, c) })).filter((s, i, l) => s.x !== null && s.x < (i ? l[i - 1].x : 1)) : [];
    return steps.length ? ` Orders of ${steps.map((s, i) => `${n0(s.c)}${i ? '' : ' units'} or more${i ? '' : ' cost'} ${pct(1 - s.x)} less`).join(', and ')}.` : '';
  }
  function section() {
    if (!caHere('ca1') || !cabMine().length) return '';
    const C = K(), V = vals(), now = Date.now(), bt = V[C.ORD_CFG.batch];
    let h = `<section class="section cor-sec" id="cor-sec" data-ca="ca1" aria-labelledby="cor-h"><h2 class="h2" id="cor-h">Unit orders</h2>`
      + `<p class="hint">Order any model your nation holds, up to ${C.ORD_MAX} at a time. Each production line of a factory builds ${esc(String(bt || 10))} at a time, one order after another, and a higher level brings more lines.${esc(bulkSay(V))} New units come in as each batch is done, Green, at the mark your design has then.</p>`;
    if (COR.err) h += `<p class="err">${esc(COR.err)}</p>`;
    if (COR.all === null || COR.des === null) return h + (COR.err ? '' : '<p class="muted">Reading your orders…</p>') + '</section>';
    if (cabActs()) {
      h += formHTML(now);
      const e = left();
      if (e && e.id === COR.kept && !COR.busy) h += `<p class="hint cor-left">${esc(corCost(e.r))} ${Object.keys(e.r).length === 1 ? 'is' : 'are'} set aside for an order that did not go through. It goes to the next one, or <button type="button" class="linkish" data-cor="back">give it back</button>.</p>`;
      if (COR.msg) h += `<p class="war-msg" role="alert">${esc(COR.msg)}</p>`;
    }
    const q = queuesHTML(now);
    return h + (q || (form().b ? '<p class="muted">No units are being built.</p>' : '')) + '</section>';
  }

  /* ── a payment left from before ── */
  /* set aside, and no order read has its id */
  const left = () => { const e = corEsc(S.nation); return e && !(COR.all && COR.all.has(e.id)) ? e : null; };
  let asking = '';
  /* one that paid for an order is let go. An order that is finished or closed is not among those followed, so one with no
     order there is asked for once by its id: if there is none, it is kept for the next order, or given back when the
     player says so (COR.kept) */
  async function settle() {
    const e = corEsc(S.nation);
    if (!e || COR.busy || COR.all === null || !cabActs() || COR.kept === e.id || asking === e.id) return;
    if (COR.all.has(e.id)) { corPay('drop', e.id); return; }
    asking = e.id;
    try {
      const s = await S.db.doc('caForces/' + S.uid + '/ord/' + e.id).get(), now = corEsc(S.nation);
      if (now && now.id === e.id && !COR.busy) { if (s.exists) corPay('drop', e.id); else COR.kept = e.id; render(); }
    } catch (err) { /* asked again with the next orders read */ }
    asking = '';
  }

  /* ── placing and calling off ── */
  function newId() {
    const a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', r = new Uint32Array(10);
    crypto.getRandomValues(r);
    let s = 'co';
    for (const x of r) s += a[x % a.length];
    return s;
  }
  const same = (a, b) => K().ORD_RES.every(r => (a[r] || 0) === (b[r] || 0));
  const say = m => { COR.msg = m; render(); };
  /* a payment given back (rel) or let go (drop), when it is the one set aside */
  const end = (k, id) => { const e = corEsc(S.nation); if (e && e.id === id) corPay(k, id); };
  async function place() {
    if (COR.busy || !S.nation || !cabActs() || !caHere('ca1')) return;
    const C = K(), now = Date.now(), Q = quote(now), F = Q.F;
    if (COR.all === null) return say('Your orders are still being read. Try again in a moment.');
    if (Q.why) return say(C.ORD_WHY[Q.why]);
    if (!Q.P) return say(C.ORD_WHY.ca_ord_unset);
    const miss = lackOf(Q.P.p, have(now));
    if (miss.length) return say('You need ' + list(miss) + ' more.');
    let e = corEsc(S.nation);
    if (e && COR.kept !== e.id) { settle(); return say('Your last order is still being looked up. Try again in a moment.'); }
    COR.busy = true; COR.ui = { go: true }; say('');
    const done = m => { COR.busy = false; COR.ui = {}; say(m); };
    const price = Q.P.p, free = !Object.keys(price).length, fail = 'The order could not be placed just now. Try again in a moment.';
    /* a payment left from before goes to an order of the very same price; else it goes back first */
    if (e && (free || !same(e.r, price))) { corPay('rel', e.id); e = null; }
    const id = e ? e.id : newId();
    if (!free) {
      let held = false;
      try { if (!e) corPay('pk', { id, r: price }); const x = corEsc(S.nation); held = !!x && x.id === id && await cabSaved(); } catch (err) { held = false; }
      if (!held) { end('rel', id); return done('The price could not be set aside just now. Try again in a moment.'); }
    }
    let r = null;
    try { const api = await window.claude.use('civic'); r = await api.request({ op: 'caOrder', id, b: F.b.id, m: F.M.m, c: F.c, to: F.to }); }
    catch (err) {
      /* refused: the price goes back. No answer: it may have been placed, so the payment waits until the order is looked up */
      if (err && err.details && err.details.code) end('rel', id); else COR.kept = '';
      done((err && err.message) || fail); settle(); return;
    }
    if (!r || !r.ok || !r.order) { COR.kept = ''; done(fail); settle(); return; }
    end('drop', id);
    if (COR.all && r.order.open) COR.all.set(id, r.order);
    done(''); corDue();
    toast(r.dup ? `That order was placed already: ${n0(r.order.c)} × ${nameOf(r.order.m)}.` : `${n0(r.order.c)} × ${nameOf(r.order.m)} ordered at ${baseName(F.b)}: all built ${when(C.ordEnd(r.order), Date.now())}.`);
  }
  async function callOff(id) {
    const o = COR.all && COR.all.get(id);
    if (COR.busy || !o || !cabActs()) return;
    COR.busy = true; COR.msg = ''; render();
    let r = null, why = '';
    try { const api = await window.claude.use('civic'); r = await api.request({ op: 'caOrderOff', id }); }
    catch (err) { why = (err && err.message) || ''; }
    COR.busy = false; COR.ui = {};
    if (!r || !r.ok || !r.order) return say(why || 'The order could not be called off just now. Try again in a moment.');
    if (COR.all) COR.all.set(id, r.order);
    corTake(); render();
  }
  async function giveBack() {
    const e = corEsc(S.nation);
    if (!e || COR.busy || COR.kept !== e.id) return;
    corPay('rel', e.id); COR.kept = ''; render();
    toast(`Back in your stock: ${corCost(e.r)}.`);
  }

  function on(e, el) {
    const a = el.dataset.cor;
    if (e.type === 'input') { if (a === 'n') { COR.f.c = el.value; requote(); } return; }
    if (e.type === 'change') {
      if (a === 'b') { COR.f.b = el.value; COR.f.to = ''; } else if (a === 'm') COR.f.m = el.value; else if (a === 'to') COR.f.to = el.value; else if (a === 'n') COR.f.c = el.value; else return;
      COR.msg = ''; render(); return;
    }
    if (e.type !== 'click' || /^(INPUT|SELECT|OPTION)$/.test(el.tagName)) return;
    e.preventDefault();
    if (a === 'c') { COR.f.c = el.dataset.n; COR.msg = ''; render(); }
    else if (a === 'go') place();
    else if (a === 'off') { COR.ui = { off: el.dataset.id }; COR.msg = ''; render(); }
    else if (a === 'keep') { COR.ui = {}; render(); }
    else if (a === 'off-go') callOff(el.dataset.id || '');
    else if (a === 'back') giveBack();
  }
  return Object.freeze({ section, on, settle, quote, place, callOff, giveBack, most });
};
