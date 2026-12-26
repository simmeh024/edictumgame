/* ───────── Citadel Ares: the Design Bureau page (#812; docs/ca-bureau.md; ideas 63, 65, 67 and 494; a lazy page) ─────────
   One tab for each design office the page opens (CDB_TABS: the Tank Design Office and the Small Arms Design Office), each
   laid out like the Research Lab:
     - the head: one large drawing of the model chosen, with the progress of its design under it, and its name and mark;
     - the models of the office, by tier, each with what the nation holds of it;
     - its five design phases and the finale, done or still to come;
     - its six sections, five combat sections and self-defence, each at its level from as drawn to gold.
   What the nation holds is the server's: its design records (CDB.des, followed by the game while the page is open) and,
   for a tier I model it has no record of, the blueprint every nation holds (cabureaucore's BLUEPRINTS, the server's
   own).
   A model it does not hold is built in five design phases (#814; docs/ca-phases.md): its build (CDB.bld, followed
   beside the records) says how far it is (phaseOf), and the stage under the phases offers the next one, its price and
   its time, or the finale that names the model (phaseAct). A phase's price is set aside in the saved record first
   (n.cde), then the server starts it (op caPhase) and seals it at its end; the finale is op caPhaseFin. The rules are
   the server's own, in cabureaucore (functions/ca-phase-core.js). Every model builds side by side.
   A model it holds is upgraded section by section (#815; docs/ca-sections.md), at once: the price of the next level,
   the same whichever section takes it, stands above the sections (upgradeHTML), and each section has a button
   (sectionAct). The price is set aside the same way, under an id of its own kind (cu…), then the server upgrades the
   section and raises the mark (op caSection; the rules: functions/ca-section-core.js, in cabureaucore too).
   The models are drawn from their kits of parts (#817 tanks, #818 small arms; docs/ca-kits.md), a lazy page of its own,
   cakit: a blueprint while the model is designed, its parts drawn in as the phases are done, and painted once the
   nation holds it. What a phase or an upgrade changed slides into place (moved); for a player who prefers reduced
   motion it is there at once. Until the kits have arrived the sheet is empty, and the page works.
   G is what the game lends this file (LZ_API.cabureau, game/parts/js/2026-12-20-ca-bureau.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).cabureau = function (G) {
  'use strict';
  const { S, CDB, CDB_TABS, esc, render, lzMod, cdbShow, roman, caCfg, regMs, toast, list, lacking, cabCost, stockNow, rareNow, num0, cdbEsc, cdbPay, cabSaved } = G;
  const K = () => lzMod('cabureaucore');
  const cap = s => String(s).charAt(0).toUpperCase() + String(s).slice(1);
  const ROLE_WORDS = { offensive: 'Offensive', balanced: 'Balanced', defensive: 'Defensive' };
  /* the levels' names: as drawn, then grey to gold in the colours of a rarity ladder (idea 67) */
  const LEVEL_NAMES = ['As drawn', 'Grey', 'Green', 'Blue', 'Purple', 'Gold'];

  /* the page's own styles, once: a lazy page keeps them out of app.css */
  if (typeof document !== 'undefined' && document.head && !document.getElementById('cdb-css')) document.head.insertAdjacentHTML('beforeend', `<style id="cdb-css">
.cdb-fig svg{display:block;width:100%;height:auto;border-radius:6px}
.cdb .bar{display:block;margin:6px 0 0}
.cdb-prog{margin:12px 0 0}.cdb-prog .lbl{margin:0 0 4px}.cdb-prog .hint{margin:4px 0 0}
.cdb-mk{color:var(--ink-2);font-variant-numeric:tabular-nums}
.cdb-pill{display:inline-block;margin:0 0 8px;padding:2px 9px;border:1px solid var(--rule);border-radius:999px;background:var(--sheet-2);font-size:12.5px}
.cdb-pill.on{border-color:var(--accent)}
.cdb-tier+.cdb-tier{margin-top:14px}.cdb-tier .lbl{margin:0 0 6px}
.cdb-models{display:flex;flex-wrap:wrap;gap:8px}
.cdb-model{display:flex;flex-direction:column;align-items:flex-start;gap:3px;flex:1 1 170px;max-width:280px;min-height:44px;padding:10px 12px;border:1px solid var(--rule);border-radius:5px;background:var(--sheet-2);color:var(--ink);font:inherit;text-align:left;cursor:pointer}
.cdb-model:hover{border-color:var(--ink-3)}.cdb-model.on{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
.cdb-model.later{color:var(--ink-3)}.cdb-model .hint{margin:0}.cdb-mw{display:flex;flex-direction:column;align-items:flex-start;gap:3px;min-width:0}
.cdb-secs{list-style:none;margin:0;padding:0}
.cdb-sec{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;padding:10px 0;border-top:1px solid var(--rule)}
.cdb-sn{display:flex;flex-direction:column;gap:2px;flex:1 1 180px;min-width:0}
.cdb-pips{display:inline-flex;gap:4px}
.cdb-pip{width:18px;height:18px;border:1px solid var(--rule);border-radius:3px;background:transparent}
.cdb-pip.l1{background:#8d939b;border-color:#8d939b}.cdb-pip.l2{background:#3f9a5b;border-color:#3f9a5b}.cdb-pip.l3{background:#3a78c4;border-color:#3a78c4}
.cdb-pip.l4{background:#8b5cc4;border-color:#8b5cc4}.cdb-pip.l5{background:#c9a227;border-color:#c9a227}
.cdb-lv{min-width:104px;color:var(--ink-2);font-size:13.5px}
.btn.cdb-up{min-width:128px;min-height:44px}.cdb-full{width:128px}.cdb-next{margin:10px 0 12px}.cdb-next p{margin:0 0 4px}
.cdb-th{display:block;width:100%;height:auto;margin:0 0 5px;border-radius:4px;background:#173a63}.cdb-th.cak-pt{background:var(--k-sky)}
.cdb-tx{fill:#e8f1fb}.cak-pt .cdb-tx{fill:#fdf8e8;paint-order:stroke;stroke:rgb(10 22 22/.5);stroke-width:2.2px;stroke-linejoin:round}
.cdb-run{margin:8px 0 0;font-variant-numeric:tabular-nums}.cdb-act{margin:8px 0 0}.cdb-act .hint{margin:0 0 8px}
.cdb-fin{margin:10px 0 0}.cdb-fin .lbl{display:block;margin:0 0 4px}.cdb-finrow{display:flex;flex-wrap:wrap;gap:8px}
.cdb-finrow .input{flex:1 1 200px;min-width:0;min-height:44px}.cdb-finrow .btn,.cdb-act .btn{min-height:44px}.cdb-fin .hint{margin:6px 0 0}
.cdb-name{color:var(--ink-2);font-size:13.5px}
@media (max-width:760px){.cdb-model{max-width:none;flex-direction:row;align-items:center;gap:12px}.cdb-th{flex:none;width:118px;margin:0}.cdb-lv{min-width:0}.cdb-up{flex:1 1 100%}.cdb-full{display:none}}
</style>`);

  /* the nation's design of a model: its record, the blueprint when it has none (tier I), or null when it holds none */
  function designOf(id) {
    const k = K(), r = CDB.des && CDB.des[id];
    if (r && r.m === id && Array.isArray(r.sec) && r.sec.length === k.SECTIONS && Number.isInteger(r.mark)) return { rec: r, bp: false };
    return Object.prototype.hasOwnProperty.call(k.BLUEPRINTS, id) ? { rec: k.BLUEPRINTS[id], bp: true } : null;
  }
  const levelOf = x => Math.max(0, Math.min(K().LEVELS, x | 0));
  const bought = rec => rec.sec.reduce((a, b) => a + levelOf(b), 0);
  /* the models of an office: [{id, name, role, tier}], tier by tier */
  const modelsOf = w => K().OFFICES[w].tiers.flatMap((list, i) => list.map(M => ({ ...M, tier: i + 1 })));
  function chosen(w) {
    const L = modelsOf(w), id = CDB.sel[w];
    return L.find(M => M.id === id) || L[0];
  }

  /* the name a nation gave its model at the finale (#814), or the catalogue's */
  const nameOf = (M, D) => (D && !D.bp && typeof D.rec.nm === 'string' && D.rec.nm ? D.rec.nm : M.name);
  const lower = s => String(s).toLowerCase();

  /* ── the five design phases (#814; docs/ca-phases.md) ── */
  /* how far a model's design is: {done, now, end, all, named, b}. A model the nation holds has every phase done; any
     other is as far as its build (CDB.bld), or not started */
  function phaseOf(w, M, D) {
    const k = K();
    if (D) return { done: k.PHASES, now: -1, end: 0, all: true, named: true, b: null };
    const b = (CDB.bld && CDB.bld[M.id]) || null;
    return { ...k.phState(b), b };
  }
  /* the config's numbers a model's phases and upgrades read: each tier's minutes, the units' worth and the unit's price,
     and the upgrades' own (SEC_CFG) */
  function cfgVals(w) {
    const k = K(), V = {};
    for (const key of [...k.PH_CFG.minutes, k.PH_CFG.units, ...k.PH_RES.map(r => k.phUnitKey(w, r)), ...Object.values(k.SEC_CFG)]) V[key] = typeof caCfg === 'function' ? caCfg(key) : undefined;
    return V;
  }
  const real = ms => (typeof regMs === 'function' ? regMs(ms) : ms);
  /* a wait, as the player reads it */
  function wait(ms) {
    if (ms < 60000) return Math.max(1, Math.ceil(ms / 1000)) + ' s';
    const m = Math.ceil(ms / 60000);
    return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '');
  }
  /* the payments taken, by their kind (a phase's, cd…, is kept by the build it paid, an upgrade's, cu…, by the mark it
     made), and the one set aside that paid none yet (n.cde) */
  const isUp = id => K().SEC_PAY.test(id);
  const spent = id => isUp(id) ? !!CDB.des && K().secPays(CDB.des).includes(id) : !!CDB.bld && K().phPays(Object.values(CDB.bld)).includes(id);
  function left() { const e = cdbEsc && cdbEsc(S.nation); return e && (isUp(e.id) ? CDB.des : CDB.bld) && !spent(e.id) ? e : null; }
  /* a payment the builds or the designs show spent is let go (their snapshots call this) */
  function settle() { const e = cdbEsc && cdbEsc(S.nation); if (e && !CDB.busy && spent(e.id)) cdbPay('drop', e.id); }
  /* what the nation has towards a price: its stock, its gold bars and what it set aside already */
  function have(now) {
    const st = stockNow(S.nation, now), e = left();
    st.gold = rareNow(S.nation, 'gold', now);
    if (e) for (const [r, v] of Object.entries(e.r)) st[r] = num0(st[r]) + v;
    return st;
  }
  function lack(P, now) {
    const st = have(now), out = lacking(P, st);
    if (P.gold > 0 && num0(st.gold) + 1e-6 < P.gold) out.push(Math.ceil(P.gold - num0(st.gold)) + ' gold bars');
    return out;
  }
  /* the stage's action: the next phase with its price and time, the phase under way and its time left, or the finale
     that names the model */
  function phaseAct(w, M, D, P) {
    const k = K(), O = k.OFFICES[w];
    if (D) return '';
    const msg = CDB.msg && CDB.mm === M.id ? `<p class="hint dn" role="alert">${esc(CDB.msg)}</p>` : '';
    if (CDB.bld === null) return '<p class="hint">Reading your builds…</p>' + msg;
    if (P.now >= 0) {
      const t = P.end - Date.now();
      return `<p class="cdb-run" role="status"><b>${esc(O.phases[P.now])}</b> is under way: ${t > 0 ? 'ready in ' + wait(t) : 'the server is sealing it…'}</p>` + msg;
    }
    if (P.all) {
      const cur = typeof document !== 'undefined' && document.getElementById('cdb-nm'), v = cur && cur.dataset.m === M.id ? cur.value : M.name;
      return `<div class="cdb-fin"><label class="lbl" for="cdb-nm">Name your ${esc(lower(M.name))}</label><div class="cdb-finrow"><input id="cdb-nm" class="input" data-cdb="nm" data-w="${w}" data-m="${esc(M.id)}" maxlength="${k.PH_NAME_MAX}" autocomplete="off" spellcheck="false" value="${esc(v)}"><button type="button" class="btn" data-cdb="fin" data-w="${w}" data-m="${esc(M.id)}"${CDB.busy ? ' disabled' : ''}>${esc(O.finale)}</button></div>`
        + `<p class="hint">${k.PH_NAME_MIN} to ${k.PH_NAME_MAX} letters, digits and spaces. The name passes the chat filter, and it is the name your nation’s ${esc(lower(M.name))}s go by.</p></div>` + msg;
    }
    const nx = k.phNext(cfgVals(w), P.b, w, M.tier);
    if (!nx) return '<p class="hint">The design phases are not ready yet: their times and prices are still being set.</p>' + msg;
    const free = !Object.keys(nx.p).length, miss = free ? [] : lack(nx.p, Date.now()), nm = O.phases[nx.n - 1];
    return `<div class="cdb-act"><p class="hint">Phase ${nx.n}, ${esc(nm)}: ${free ? 'free' : esc(cabCost(nx.p))}; ${nx.min ? esc(wait(real(nx.min * 60000))) : 'done at once'}.${miss.length ? ' You need ' + esc(list(miss)) + ' more.' : ''}</p>`
      + `<button type="button" class="btn" data-cdb="phase" data-w="${w}" data-m="${esc(M.id)}"${miss.length || CDB.busy ? ' disabled' : ''}>Start phase ${nx.n}: ${esc(nm)}</button></div>` + msg;
  }
  /* a payment id of its kind: cd for a design phase (functions/ca-phase-core.js PH_PAY), cu for an upgrade
     (functions/ca-section-core.js SEC_PAY) */
  function payId(kind) {
    const a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', r = new Uint32Array(10);
    crypto.getRandomValues(r);
    let s = kind;
    for (const x of r) s += a[x % a.length];
    return s;
  }
  /* the price set aside and saved (n.cde), then the server asked; a refusal gives the materials back, unless the
     payment was spent already. One left over from before is used again when it is of the same kind and covers the price,
     an upgrade's only when it is that price exactly (each level's differs); else it is given back. → the answer, or null */
  async function paid(price, ask, say, fail, kind = 'cd') {
    const e0 = cdbEsc(S.nation);
    if (e0 && spent(e0.id)) cdbPay('drop', e0.id);
    let was = left();
    const fits = e => e.id.startsWith(kind) && Object.entries(price).every(([r, v]) => (kind === 'cu' ? (e.r[r] || 0) === v : (e.r[r] || 0) >= v))
      && (kind !== 'cu' || Object.keys(e.r).length === Object.keys(price).length);
    if (was && !fits(was)) { cdbPay('rel', was.id); was = null; }
    const pay = was ? was.id : payId(kind);
    let held = false;
    try {
      if (!was) cdbPay('pk', { id: pay, r: price });
      const e = cdbEsc(S.nation);
      held = !!e && e.id === pay && await cabSaved();
    } catch (err) { held = false; }
    if (!held) {
      const e = cdbEsc(S.nation);
      if (!was && e && e.id === pay) cdbPay('rel', pay);
      say('The price could not be set aside just now. Try again in a moment.');
      return null;
    }
    try {
      const api = await window.claude.use('civic');
      const r = await api.request({ ...ask, pay });
      if (!r || !r.ok) { say(fail); return null; }
      cdbPay('drop', pay);
      return r;
    } catch (err) {
      const code = err && err.details && err.details.code;
      if (code) cdbPay(code === 'ca_ph_spent' || code === 'ca_sec_spent' ? 'drop' : 'rel', pay);
      say((err && err.message) || fail);
      return null;
    }
  }
  /* a phase started: its price set aside first, unless it is free */
  async function start(w, id) {
    const k = K(), M = modelsOf(w).find(x => x.id === id);
    if (CDB.busy || !M) return;
    const say = m => { CDB.msg = m; CDB.mm = id; render(); };
    if (CDB.bld === null) return say('Your builds are still being read. Try again in a moment.');
    const D = designOf(id), P = phaseOf(w, M, D), why = k.phWhy(P.b, !!D);
    if (why) return say(k.PH_WHY[why]);
    const nx = k.phNext(cfgVals(w), P.b, w, M.tier);
    if (!nx) return say(k.PH_WHY.ca_ph_unset);
    const free = !Object.keys(nx.p).length, nm = k.OFFICES[w].phases[nx.n - 1], fail = `${nm} could not be started just now.`;
    if (!free) { const miss = lack(nx.p, Date.now()); if (miss.length) return say('You need ' + list(miss) + ' more.'); }
    CDB.busy = true; say('');
    let r = null;
    try {
      if (free) { const api = await window.claude.use('civic'); r = await api.request({ op: 'caPhase', m: id }); }
      else r = await paid(nx.p, { op: 'caPhase', m: id }, say, fail);
    } catch (err) { CDB.msg = (err && err.message) || fail; CDB.mm = id; r = null; }
    CDB.busy = false;
    if (!r || !r.ok) { render(); return; }
    if (CDB.bld) CDB.bld = { ...CDB.bld, [id]: r.build };
    CDB.msg = ''; render(); due();
    toast(r.sealed ? `${r.phase} is done.` : `${r.phase} has started: ready in ${wait(r.end - Date.now())}.`);
  }
  /* the finale: the model named, and held from then on */
  async function finale(w, id) {
    const k = K(), M = modelsOf(w).find(x => x.id === id);
    if (CDB.busy || !M) return;
    const say = m => { CDB.msg = m; CDB.mm = id; render(); };
    const el = typeof document !== 'undefined' && document.getElementById('cdb-nm'), nm = k.phName(el ? el.value : '');
    if (!nm) return say(k.PH_WHY.ca_ph_name);
    CDB.busy = true; say('');
    let r = null;
    try { const api = await window.claude.use('civic'); r = await api.request({ op: 'caPhaseFin', m: id, nm }); }
    catch (err) { CDB.busy = false; return say((err && err.message) || 'The model could not be named just now.'); }
    CDB.busy = false;
    if (!r || !r.ok) return say('The model could not be named just now.');
    if (CDB.des) CDB.des = { ...CDB.des, [id]: r.design };
    if (CDB.bld && CDB.bld[id]) CDB.bld = { ...CDB.bld, [id]: { ...CDB.bld[id], fin: { t: Date.now(), nm: r.nm } } };
    CDB.msg = ''; render();
    toast(`${r.finale}: the ${r.nm} is yours, Mk 1.`);
  }
  /* a phase whose time is up is the region's resolver's to seal: its tick finds it within minutes, and the page asks at
     once (op caResolve), for each model once every 30 seconds at most. While a phase is under way the page is drawn
     again every 30 seconds, for its time left */
  const asked = new Map();
  let dueT = 0;
  function due() {
    if (typeof setTimeout !== 'function') return;
    clearTimeout(dueT);
    if (!S || S.view !== 'designbureau' || !CDB.bld) return;
    const now = Date.now();
    let soon = Infinity, ask = false;
    for (const [id, b] of Object.entries(CDB.bld)) {
      const s = K().phState(b);
      if (s.now < 0 || !s.end) continue;
      if (s.end <= now) { const a = asked.get(id) || 0; if (a > now) soon = Math.min(soon, a); else { asked.set(id, now + 30000); ask = true; } }
      else soon = Math.min(soon, s.end);
    }
    if (ask && typeof window !== 'undefined' && window.claude) window.claude.use('referee').then(a => a && a.caResolve && a.caResolve()).catch(() => {});
    if (soon < Infinity || ask) dueT = setTimeout(() => { if (S.view === 'designbureau') { render(); } }, Math.max(1000, Math.min(30000, (soon < Infinity ? soon - now : 30000) + 1500)));
  }

  /* ── the section upgrades (#815; docs/ca-sections.md) ── */
  const share = x => (Math.round(x * 1000) / 10).toLocaleString('en-US') + '%';
  /* the next level of a design: its mark and price, the same whichever section takes it. {mark, p, miss} (miss: what the
     nation is short of), {gold: true} at Mk 31, or null while the numbers are being set */
  function nextOf(w, M, D) {
    const k = K(), i = D.rec.sec.findIndex(lv => levelOf(lv) < k.LEVELS);
    if (i < 0) return { gold: true };
    const n = k.secNext(cfgVals(w), D.rec, w, M.tier, i);
    return n && { mark: n.mark, p: n.p, miss: Object.keys(n.p).length ? lack(n.p, Date.now()) : [] };
  }
  /* what the design's sections do for a unit built now: the rating its combat sections add (kept with the mark), and
     what its self-defence spares it */
  function effects(w, D) {
    const k = K(), V = cfgVals(w), at = D.rec.mk && D.rec.mk[D.rec.mark], sb = at && typeof at.sb === 'number' ? at.sb : 0;
    const top = V[k.SEC_CFG.cap], sd = levelOf(D.rec.sec[k.SELF_DEFENCE]), loss = k.sdLosses(V, sd), weak = k.sdWeak(V, sd);
    return `Combat sections: +${share(sb)} rating now${typeof top === 'number' ? `, +${share(top)} with all five at gold` : ''}. Self-defence: `
      + (loss || weak ? [loss ? `${share(loss)} fewer losses` : '', weak ? `its weaknesses ${share(weak)} smaller` : ''].filter(Boolean).join(', ') : 'nothing yet') + '.';
  }
  /* above the sections: what the design is worth now, and what the next level costs and makes */
  function upgradeHTML(w, M, D, N) {
    if (!D) return '';
    const k = K(), msg = CDB.msg && CDB.mm === M.id ? `<p class="hint dn" role="alert">${esc(CDB.msg)}</p>` : '';
    const say = !N ? 'Upgrades are not ready yet: their prices are still being set.'
      : N.gold ? `Every section is gold: Mk ${k.MARK_MAX}, the last mark.`
      : `The next level, in whichever section, makes it Mk ${N.mark} at once: ${Object.keys(N.p).length ? esc(cabCost(N.p)) : 'free'}. The price climbs with the mark.${N.miss.length ? ' You need ' + esc(list(N.miss)) + ' more.' : ''}`;
    return `<div class="cdb-next"><p class="hint">${effects(w, D)}</p><p class="hint" id="cdb-price">${say}</p>${msg}</div>`;
  }
  /* the button that takes section i a level up. A gold section has its room only, so the rows line up; no buttons once
     every section is gold, or while there is no price */
  function sectionAct(w, M, D, i, s, N) {
    if (!D || !N || N.gold) return '';
    const lv = levelOf(D.rec.sec[i]) + 1;
    if (lv > K().LEVELS) return '<span class="cdb-full"></span>';
    return `<button type="button" class="btn sm cdb-up" id="cdb-up-${i}" data-cdb="sec" data-w="${w}" data-m="${esc(M.id)}" data-i="${i}" aria-label="Upgrade ${esc(lower(s.name))} to level ${roman(lv)}, ${LEVEL_NAMES[lv].toLowerCase()}" aria-describedby="cdb-price"${N.miss.length || CDB.busy ? ' disabled' : ''}>Upgrade to ${roman(lv)}</button>`;
  }
  /* a section taken a level up: its price set aside first, unless it is free. The mark the page expects goes with it, so
     a second press, or another tab's, never buys a level the player did not see */
  async function upgrade(w, id, i) {
    const k = K(), M = modelsOf(w).find(x => x.id === id);
    if (CDB.busy || !M) return;
    const say = m => { CDB.msg = m; CDB.mm = id; render(); };
    if (CDB.des === null) return say('Your designs are still being read. Try again in a moment.');
    const D = designOf(id), why = k.secWhy(D && D.rec, i);
    if (why) return say(k.SEC_WHY[why]);
    const nx = k.secNext(cfgVals(w), D.rec, w, M.tier, i);
    if (!nx) return say(k.SEC_WHY.ca_sec_unset);
    const free = !Object.keys(nx.p).length, s = i === k.SELF_DEFENCE ? k.SELF_DEFENCE_SECTION : k.OFFICES[w].sections[i], fail = `${s.name} could not be upgraded just now.`;
    if (!free) { const miss = lack(nx.p, Date.now()); if (miss.length) return say('You need ' + list(miss) + ' more.'); }
    const ask = { op: 'caSection', m: id, i, mk: nx.mark };
    CDB.busy = true; say('');
    let r = null;
    try {
      if (free) { const api = await window.claude.use('civic'); r = await api.request(ask); }
      else r = await paid(nx.p, ask, say, fail, 'cu');
    } catch (err) { CDB.msg = (err && err.message) || fail; CDB.mm = id; r = null; }
    CDB.busy = false;
    if (!r || !r.ok) { render(); return; }
    /* the listener may have brought a newer mark already */
    const cur = CDB.des && CDB.des[id];
    if (CDB.des && !(cur && cur.mark > r.mark)) CDB.des = { ...CDB.des, [id]: r.design };
    CDB.msg = ''; render();
    const b = typeof document !== 'undefined' && document.getElementById('cdb-up-' + i);
    if (b && !b.disabled && (!document.activeElement || document.activeElement === document.body)) b.focus({ preventScroll: true });
    toast(`${s.name}: level ${roman(r.lv)}, ${LEVEL_NAMES[r.lv].toLowerCase()}. The ${nameOf(M, designOf(id))} is now Mk ${r.mark}.`);
  }

  /* ── the drawings, from the kits of parts (#817, #818; docs/ca-kits.md; game/lazy/cakit.js) ── */
  const ZERO = [0, 0, 0, 0, 0, 0];
  const secOf = D => (D ? D.rec.sec.map(levelOf) : ZERO);
  /* what the large drawing showed last, and the change it is showing: while the change is fresh, the kit is told what was
     there before, and moves the parts that differ. Another model chosen, or the records arriving, is no change */
  const FIG = { seen: null, was: null, t: 0, n: 0 }, MOVE_MS = 1600;
  function moved(M, D, P) {
    if (CDB.des === null || (!D && !CDB.bld)) return null;
    const now = { id: M.id, held: !!D, done: P.done, sec: secOf(D) }, old = FIG.seen;
    if (!old || old.id !== now.id) FIG.was = null;
    else if (JSON.stringify(old) !== JSON.stringify(now)) { FIG.was = old; FIG.t = Date.now(); FIG.n++; }
    FIG.seen = now;
    return FIG.was && Date.now() - FIG.t < MOVE_MS ? FIG.was : null;
  }
  /* the large drawing: the blueprint's sheet until the nation holds the model, then the model painted, in its workshop.
     At the finale a tank rolls in, and a small arm fires its test shot */
  function drawing(w, M, D, P) {
    const k = K(), kit = lzMod('cakit'), O = k.OFFICES[w], mk = D ? 'MK ' + D.rec.mark : P.done ? `${P.done} OF ${k.PHASES} PHASES` : 'NOT YET DRAWN', nm = nameOf(M, D), paint = !!(kit && D);
    const label = `${nm}${D ? ', Mk ' + D.rec.mark : ''}: ${P.done} of ${k.PHASES} phases drawn`, was = moved(M, D, P), sec = secOf(D);
    let fig = kit ? kit.model(M.id, { sec, done: P.done, held: !!D, now: P.now, was, n: FIG.n }) : '';
    if (paint && was && !was.held) {
      const [x, y] = kit.muzzle(M.id, sec);
      fig = w === 'arms' ? `<g class="cak-kick">${fig}</g><g class="cak-flash"><path fill="#ff9d2e" d="M${x} ${y}l7-9-1 6 9-3-5 5 13 1-13 1 5 5-9-3 1 6Z"/><path fill="#fff6cf" d="M${x} ${y}l5-4 0 3 7 1-7 1 0 3Z"/></g>` : `<g class="cak-roll">${fig}</g>`;
    }
    if (paint && w === 'arms') fig = `<g class="cak-hang">${fig}</g>`;
    const sheet = paint ? kit.back(M.id) : '<defs><pattern id="cdb-grid" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0v16" fill="none" stroke="#ffffff" stroke-opacity=".09"/></pattern></defs><rect width="320" height="200" fill="#173a63"/><rect width="320" height="200" fill="url(#cdb-grid)"/><rect x="6" y="6" width="308" height="188" fill="none" stroke="#dce9f7" stroke-opacity=".45"/>' + (kit ? kit.paper(M.id) : '');
    return `<svg class="cak cak-${paint ? 'pt' : 'bp'}" viewBox="0 0 320 200" role="img" aria-label="${esc(label)}">${sheet}${fig}
<g class="cdb-tx" font-family="ui-monospace,monospace" font-size="9" letter-spacing=".08em"><text x="14" y="22">${esc(O.name.toUpperCase())}</text><text x="14" y="188">${esc(nm.toUpperCase())}</text><text x="306" y="188" text-anchor="end">${esc(mk)} · TIER ${roman(M.tier)}</text></g></svg>`;
  }
  /* the small one on a model's card: painted once held, else its blueprint as far as it is drawn */
  function small(M, D, P) {
    const kit = lzMod('cakit');
    return kit ? `<svg class="cak cak-${D ? 'pt' : 'bp'} cdb-th" viewBox="${kit.view(M.id)}" aria-hidden="true" focusable="false">${kit.small(M.id, { sec: secOf(D), done: P.done, held: !!D, now: P.now })}</svg>` : '';
  }

  const tabsHTML = () => CDB_TABS.map(w => {
    const on = CDB.tab === w;
    return `<button type="button" role="tab" class="gv-tab cdb-tab${on ? ' on' : ''}" id="cdb-tab-${w}" data-cdb="tab" data-v="${w}" aria-selected="${on}" aria-controls="cdb-p-${w}" tabindex="${on ? 0 : -1}">${esc(K().OFFICES[w].name)}</button>`;
  }).join('');

  function headHTML(w, M, D, P) {
    const k = K(), O = k.OFFICES[w], top = k.SECTIONS * k.LEVELS, n = D ? bought(D.rec) : 0, nm = nameOf(M, D);
    const where = `${esc(O.name)} · ${nm !== M.name ? esc(M.name) + ' · ' : ''}Tier ${roman(M.tier)} · ${ROLE_WORDS[M.role] || esc(cap(M.role))}`;
    let pill, say;
    if (!D && P.now >= 0) {
      pill = '<span class="cdb-pill on">Being designed</span>';
      say = `Your engineers are drawing the ${esc(M.name)}: phase ${P.now + 1} of ${k.PHASES}, ${esc(lower(O.phases[P.now]))}, is under way. Each phase is sealed by the server when its time is up.`;
    } else if (!D && P.all) {
      pill = `<span class="cdb-pill on">Ready for the ${esc(lower(O.finale))}</span>`;
      say = `All ${k.PHASES} phases of the ${esc(M.name)} are drawn. The ${esc(lower(O.finale))} names it, and then it is yours, Mk 1.`;
    } else if (!D) {
      pill = '<span class="cdb-pill">Not designed yet</span>';
      say = `Your engineers have not drawn the ${esc(M.name)} yet. It is built in ${k.PHASES} design phases, each paid in materials, and the ${esc(lower(O.finale))} names it. Every model can be built side by side.`;
    } else if (D.bp) {
      pill = '<span class="cdb-pill on">Blueprint</span>';
      say = `Every nation holds the ${esc(M.name)} as a blueprint from the start, as drawn: Mk 1. Divisions can be formed with it now, and every level bought for one of its sections raises its mark.`;
    } else {
      pill = '<span class="cdb-pill on">Your design</span>';
      say = `Your engineers have brought the ${esc(nm)} to Mk ${D.rec.mark}: ${n} of its ${top} levels bought. Units keep the mark they were built at.`;
    }
    const prog = D
      ? `<div class="cdb-prog"><p class="lbl">Upgrades</p><span class="bar"><i style="width:${(n / top * 100).toFixed(1)}%"></i></span><p class="hint">${n} of ${top} levels · Mk ${D.rec.mark} of ${k.MARK_MAX}</p></div>`
      : `<div class="cdb-prog"><p class="lbl">Design</p><span class="bar"><i style="width:${(P.done / k.PHASES * 100).toFixed(1)}%"></i></span><p class="hint">${P.done} of ${k.PHASES} phases drawn</p></div>`;
    return `<section class="section rs-box rs-labhead cdb-head" aria-label="${esc(nm)}"><div class="rs-labfig cdb-fig">${drawing(w, M, D, P)}${prog}</div>
<div><p class="eyebrow">${where}</p><h2 class="h2">${esc(nm)}${D ? ` <span class="cdb-mk">Mk ${D.rec.mark}</span>` : ''}</h2>${pill}<p>${say}</p>${CDB.err ? `<p class="hint dn" role="alert">${esc(CDB.err)}</p>` : CDB.des === null ? '<p class="hint">Reading your designs…</p>' : ''}</div></section>`;
  }

  function modelsHTML(w, cur) {
    const L = modelsOf(w), tiers = [...new Set(L.map(M => M.tier))];
    return `<section class="section rs-box"><h2 class="h2">Models</h2>${tiers.map(t => `<div class="cdb-tier"><p class="lbl">Tier ${roman(t)}</p><div class="cdb-models">${L.filter(M => M.tier === t).map(M => {
      const D = designOf(M.id), on = M.id === cur.id, P = phaseOf(w, M, D), nm = nameOf(M, D), k = K();
      const st = D ? (D.bp ? 'Blueprint · Mk 1' : 'Mk ' + D.rec.mark) : P.now >= 0 ? `Phase ${P.now + 1} of ${k.PHASES} under way`
        : P.all ? `Ready for the ${esc(lower(k.OFFICES[w].finale))}` : P.done ? `${P.done} of ${k.PHASES} phases drawn` : 'Not designed yet';
      return `<button type="button" class="cdb-model${on ? ' on' : ''}${D || P.done || P.now >= 0 ? '' : ' later'}" data-cdb="model" data-w="${w}" data-m="${esc(M.id)}" aria-pressed="${on}">${small(M, D, P)}<span class="cdb-mw"><b>${esc(nm)}</b>${nm !== M.name ? `<span class="cdb-name">${esc(M.name)}</span>` : ''}<span class="hint">${ROLE_WORDS[M.role] || esc(cap(M.role))} · ${st}</span></span></button>`;
    }).join('')}</div></div>`).join('')}</section>`;
  }

  function phasesHTML(w, M, D, P) {
    const k = K(), O = k.OFFICES[w], held = !!D, fin = held ? 'done' : P.all ? 'now' : 'later';
    const steps = O.phases.map((nm, j) => {
      const c = j < P.done ? 'done' : j === P.now ? 'now' : 'later';
      return `<li class="${c}"><span class="rs-sn num">${j < P.done ? '✓' : j + 1}</span><span><b>${esc(nm)}</b><span class="hint">Phase ${j + 1} of ${k.PHASES}${c === 'now' ? ' · under way' : ''}</span></span></li>`;
    }).join('') + `<li class="${fin}"><span class="rs-sn num">${held ? '✓' : '★'}</span><span><b>${esc(O.finale)}</b><span class="hint">The finale: the model is named, and ready to build</span></span></li>`;
    const stage = held
      ? `<div class="rs-stage"><p class="lbl">All ${k.PHASES} phases drawn</p><span class="bar"><i style="width:100%"></i></span><p class="hint">The ${esc(nameOf(M, D))} is ready to build.</p></div>`
      : `<div class="rs-stage"><p class="lbl">${P.all ? `All ${k.PHASES} phases drawn: the ${esc(lower(O.finale))} names it` : `${P.done} of ${k.PHASES} phases drawn`}</p><span class="bar"><i style="width:${(P.done / k.PHASES * 100).toFixed(1)}%"></i></span>${phaseAct(w, M, D, P)}</div>`;
    return `<section class="section rs-box"><h2 class="h2">Design phases</h2><ol class="rs-steps">${steps}</ol>${stage}</section>`;
  }

  function sectionsHTML(w, M, D) {
    const k = K(), O = k.OFFICES[w], all = O.sections.concat([k.SELF_DEFENCE_SECTION]), N = D && CDB.des !== null ? nextOf(w, M, D) : null;
    const rows = all.map((s, i) => {
      const lv = D ? levelOf(D.rec.sec[i]) : 0;
      const pips = Array.from({ length: k.LEVELS }, (_, j) => `<span class="cdb-pip${j < lv ? ' l' + (j + 1) : ''}"></span>`).join('');
      return `<li class="cdb-sec" data-sec="${i}"><span class="cdb-sn"><b>${esc(s.name)}</b><span class="hint">${esc(cap(s.aim))}${i === k.SELF_DEFENCE && lv && O.defence[lv - 1] ? ': ' + esc(lower(O.defence[lv - 1])) : ''}</span></span><span class="cdb-pips" role="img" aria-label="${esc(s.name)}: level ${lv} of ${k.LEVELS}, ${LEVEL_NAMES[lv].toLowerCase()}">${pips}</span><span class="cdb-lv">${lv ? 'Level ' + roman(lv) + ' · ' + LEVEL_NAMES[lv] : LEVEL_NAMES[0]}</span>${sectionAct(w, M, D, i, s, N)}</li>`;
    }).join('');
    return `<section class="section rs-box"><h2 class="h2">Sections</h2><p class="hint">Five combat sections and self-defence, each with five levels from grey to gold. Every level bought raises the mark by one, up to Mk ${k.MARK_MAX}; only units built after an upgrade carry the new mark.</p>${CDB.des === null ? '' : upgradeHTML(w, M, D, N)}<ol class="cdb-secs">${rows}</ol></section>`;
  }

  function view() {
    const k = K();
    if (!CDB_TABS.includes(CDB.tab) || !k.OFFICES[CDB.tab]) CDB.tab = CDB_TABS[0];
    const w = CDB.tab, M = chosen(w), D = designOf(M.id), P = phaseOf(w, M, D);
    due();
    return `<div class="cdb" id="cdb" data-ca="ca1" data-tab="${w}"><header class="vh"><p class="eyebrow">Armed forces</p><h1>Design Bureau</h1><p>Your engineers draw the army’s equipment here, in one design office for each branch. Every nation holds its first tank and its first rifle as blueprints from the start.</p></header>
<div class="gv-tabs cdb-tabs" role="tablist" aria-label="Design offices">${tabsHTML()}</div>
<div class="cdb-pane" id="cdb-p-${w}" role="tabpanel" aria-labelledby="cdb-tab-${w}" data-office="${w}" data-model="${esc(M.id)}">${headHTML(w, M, D, P)}${modelsHTML(w, M)}${phasesHTML(w, M, D, P)}${sectionsHTML(w, M, D)}</div></div>`;
  }

  /* the clicks the game passes on ([data-cdb]): an office's tab, a model, a phase to start, the finale, a section
     to upgrade */
  function on(e, el) {
    const a = el.dataset.cdb;
    if (a === 'tab') { cdbShow(el.dataset.v); return; }
    if (a === 'phase' || a === 'fin' || a === 'sec') {
      const w = el.dataset.w, id = el.dataset.m;
      if (!CDB_TABS.includes(w) || !modelsOf(w).some(M => M.id === id)) return;
      if (a === 'phase') start(w, id); else if (a === 'fin') finale(w, id); else upgrade(w, id, Number(el.dataset.i));
      return;
    }
    if (a === 'model') {
      const w = el.dataset.w, id = el.dataset.m;
      if (!CDB_TABS.includes(w) || !modelsOf(w).some(M => M.id === id)) return;
      CDB.sel[w] = id; render();
    }
  }
  /* the tabs by keyboard: arrows, Home and End; Enter in the name's field holds the finale */
  function key(e, t) {
    if (t.dataset.cdb === 'nm') {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (CDB_TABS.includes(t.dataset.w) && modelsOf(t.dataset.w).some(M => M.id === t.dataset.m)) finale(t.dataset.w, t.dataset.m);
      return;
    }
    if (t.dataset.cdb !== 'tab') return;
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    const L = CDB_TABS.length, i = CDB_TABS.indexOf(t.dataset.v), j = e.key === 'Home' ? 0 : e.key === 'End' ? L - 1 : (i + d + L) % L;
    cdbShow(CDB_TABS[j]);
    const b = typeof document !== 'undefined' && document.getElementById('cdb-tab-' + CDB_TABS[j]); if (b) b.focus();
  }

  return { view, on, key, designOf, phaseOf, modelsOf, drawing, settle, due, start, finale, upgrade };
};
