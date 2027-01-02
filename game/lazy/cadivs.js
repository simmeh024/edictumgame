/* ───────── Citadel Ares: the divisions on the Cities page (#800; docs/ca-divisions.md; a lazy page) ─────────
   Under the military bases, each base's divisions and reserve: every division's type, its battalions (model, units of
   the battalion's most, experience band and rank, marks) and its strengths and weaknesses; the battalions waiting in the
   reserve; and the three changes: form a division from reserve battalions, move units between a battalion and another
   at the same base, and disband a division. Each division's commander (#801): name, rank and merit, and Promote. Where a
   division in the field is, its supply, and Order home (#831); a battalion's wounded, how far it is to its next band, and
   what a division's last battle cost it (#830). The Armed Forces page (#806, game/lazy/caarmy.js) draws the same cards and
   reserves, with what it adds to them (more). The refits, their buttons and the marks a battalion is behind (#821) are
   game/lazy/carefits.js's. The drill (#805): its food, its time and what it teaches. The rules are the server's own (lazy page cadivcore, written from
   functions/ca-div-core.js), so the page refuses with the server's words before it asks, and draws what the server
   will hold: every count held to the army ledger.
   G is what the game lends this file (LZ_API.cadivs, game/parts/js/2026-12-19-ca-divisions.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).cadivs = function (G) {
  'use strict';
  const { S, CDV, caPzOn, CAB, CAB_LV, esc, render, toast, caCfg, cabMine, cabActs, cabPaid, cabLack, cabCost, fmtWait, pol, maxReady, READY_BASE, RESERVE_READY, rsFxN, regMs, lzMod, CMR, CRP, MAP, placePhrase, nameOf, cmrDue } = G;
  const K = () => lzMod('cadivcore');
  /* the readiness rules (#802; game/lazy/careadycore.js, written from functions/ca-ready-core.js) */
  const R = () => lzMod('careadycore');
  /* the commander rules (#801; game/lazy/cacmdcore.js, written from functions/ca-cmd-core.js) */
  const Q = () => lzMod('cacmdcore');
  /* the ledger's counters, and how each moves a count (functions/ca-ledger.js LEDGER_COUNTERS) */
  const COUNTERS = { b: 1, y: 1, g: 1, ri: 1, l: -1, e: -1, s: -1, a: -1, d: -1, ro: -1 };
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
  /* how far a battalion between two bands is to the next (#830: battles teach it) */
  const toNext = x => { const C = K(), i = Math.floor(x + 1e-9), p = Math.floor((x - i) * 100 + 1e-6); return fin(x) && i < C.EXP_BANDS.length - 1 && p > 0 ? `, ${p}% of the way to ${C.EXP_BANDS[i + 1]}` : ''; };
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  /* a battalion's wounded soldiers who still lie (#830; the crew rules, game/lazy/cacrewcore.js, once they are in) */
  const wounded = sl => { const W = lzMod('cacrewcore'); return W ? W.woundedAt(sl, Date.now()) : 0; };
  const soldiers = n => `${n.toLocaleString('en-GB')} ${n === 1 ? 'soldier' : 'soldiers'}`;
  /* the refits (#821; docs/ca-refits.md), once their pages are in */
  const RX = () => lzMod('carefits');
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

  /* ── the drill (#805; docs/ca-drills.md) ── */
  /* the drill's rules, the server's own (game/lazy/cadrillcore.js, written from functions/ca-drill-core.js), and the crew
     rules, which count the soldiers it feeds */
  const DR = () => lzMod('cadrillcore'), CW = () => lzMod('cacrewcore');
  const drVals = () => Object.fromEntries([...DR().DR_KEYS, ...CW().CREW_KEYS].map(k => [k, caCfg(k)]));
  const drPriceOf = (V, d) => DR().drPrice(V, DR().drTakes(d).reduce((t, sl) => t + CW().slotSoldiers(V, K().CAT, sl), 0));
  const drRest = V => regMs(DR().drRestMs(V));
  const share = x => Math.round(x * 1000) / 10 + '%';
  /* a division's drill: under way, and until when; or the button with its price, its time and what it teaches, or why not */
  function drHTML(d) {
    const X = DR();
    if (!X || !CW() || !d.s.length) return '';
    const V = drVals(), now = Date.now(), run = X.drOn(d);
    if (run) return `<p class="cdv-rd cdv-dr"><b>Drill</b> <span class="chip">${run.end > now ? 'Under way' : 'Finishing…'}</span> <span class="hint">${run.end > now ? `Done in ${esc(fmtWait(run.end - now))}. ` : ''}Every battalion below Veteran gains ${share(run.xp)} of the way to its next rank. Until then the division cannot march or change its battalions. It defends as usual.</span></p>`;
    if (!cabActs() || d.mr) return '';
    const base = baseOf(d), why = X.drWhy(V, d, base, now, drRest(V)), head = t => `<p class="cdv-rd cdv-dr"><b>Drill</b> <span class="hint">${t}</span></p>`;
    if (why === 'ca_dr_cfg' || why === 'ca_dr_base' || why === 'ca_dr_empty') return '';
    if (why === 'ca_dr_top') return head(esc(X.DR_WHY[why]));
    const price = drPriceOf(V, d), miss = why ? [] : cabLack(price, now), more = X.drMore(V, base), aside = d.s.length - X.drTakes(d).length;
    return head(`Training takes ${esc(fmtWait(regMs(X.drMs(V))))}. Every battalion below Veteran gains ${share(X.drGain(V, base))} of the way to its next rank${more ? `, the Training Range’s ${share(more)} extra included` : ''}.${aside ? ` ${plural(aside, 'battalion stands', 'battalions stand')} aside: only battles teach ${aside === 1 ? 'it' : 'them'} more.` : ''}`)
      + `<p class="cdv-rd-up"><button type="button" class="btn small" data-cdv="drill" data-id="${esc(d.id)}"${why || miss.length || CDV.busy || CAB.busy ? ' disabled' : ''}>Start a drill</button> <span class="hint">${esc(cabCost(price))}</span>`
      + (why === 'ca_dr_rest' ? ` <span class="hint">It has drilled already. The next drill can start in ${esc(fmtWait(X.drNext(d, drRest(V)) - now))}.</span>` : why ? ` <span class="hint">${esc(X.DR_WHY[why])}</span>` : miss.length ? ` <span class="hint">You need ${esc(andList(miss))} more.</span>` : '') + `</p>`;
  }
  /* a drill begun: the food set aside and saved first (cabPaid, as a readiness raise's price), then the server starts it (op
     caDrill). The region's resolver ends it, asked by the page when its time is up (crfDue, 2026-12-23-ca-refits.js) */
  async function drill(id) {
    const X = DR();
    if (!X || !CW() || CDV.busy || CAB.busy || !cabActs() || !S.nation) return;
    const say = msg => { CDV.msg = msg; render(); }, d = layout().divs[id], V = drVals(), why = X.drWhy(V, d, d ? baseOf(d) : null, Date.now(), drRest(V));
    if (why) return say(X.DR_WHY[why]);
    const price = drPriceOf(V, d), miss = cabLack(price, Date.now()), name = K().divName(d), fail = `The ${name} could not begin its drill just now.`;
    if (miss.length) return say('You need ' + andList(miss) + ' more.');
    CDV.busy = true; CAB.busy = true; CDV.msg = ''; render();
    const r = await cabPaid(price, op => op({ op: 'caDrill', rv: rv(), d: id }), say, fail);
    CDV.busy = false; CAB.busy = false;
    if (!r || !r.ok || !r.dl) { if (r) CDV.msg = fail; render(); return; }
    const A = CDV.army || {}, div = { ...(A.div || {}) };
    if (div[id]) div[id] = { ...div[id], dl: r.dl };
    CDV.army = { ...A, div, rv: r.rv }; CDV.ui = {};
    render();
    toast(`The ${name} is in a drill: done in ${fmtWait(Math.max(0, r.dl.end - Date.now()))}.`);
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

  /* ── in the field (#831; docs/ca-marches.md › Holding the hex) ── */
  /* the march rules, the server's own (game/lazy/camarchcore.js, written from functions/ca-march-core.js) */
  const F = () => lzMod('camarchcore');
  const marchOf = d => (d.mr && CMR && CMR.all && CMR.all.get(d.mr)) || null;
  const hexes = n => plural(n, 'hex', 'hexes');
  /* where a division away from its base is, as a sentence */
  function whereText(d, m, now) {
    if (!m) return CMR && CMR.err ? CMR.err : 'Away on a march.';
    const at = F().marchAt(m), to = m.h[m.h.length - 1], left = t => (t > now ? 'in ' + fmtWait(t - now) : 'any moment now'), halt = caPzOn() ? ' The pause of the wars holds it where it is.' : '';
    /* it fell back, by its base's standing order (#860) */
    if (m.fl && (m.st === 'go' || m.st === 'in')) return `Fell back from ${m.fl.nm || 'its base'} to ${m.fl.to || 'another base'} as troops of ${nameOf(m.fl.f)} were coming: ${m.st === 'go' ? `there ${left(m.end)}` : 'it stands there, defends that hex, and waits for your order'}.`;
    /* the passage it went by is over (#927): it clears that land, to the nearest hex it may stand on */
    if (m.cb === 'pass' && (m.st === 'go' || Number.isInteger(m.sb))) { const go = m.st === 'go'; if (go || m.st === 'back') return `Its passage is over, so it leaves that land for a hex ${placePhrase(go ? to : m.h[m.sb])}: there ${left(go ? m.end : m.hm)}. It fights nobody on the way.${halt}`; }
    if (m.st === 'go') return `${m.k === 'at' ? 'On its way to attack a hex' : 'On its way to a hex'} ${placePhrase(to)}: there ${left(m.end)}.${halt}`;
    if (m.st === 'back') return `${m.cb === 'cease' ? 'Called back by a ceasefire. ' : m.cb === 'peace' ? 'Called back by the peace. ' : m.cb === 'gone' ? 'Called back: the nation it was sent against is gone, and the war is over. ' : m.cb === 'pass' ? 'Called back: the passage it was to go by is over. ' : ''}On its way home: there ${left(m.hm)}.${halt}`;
    /* one whose base fell stays where it is until it has one again (#832) */
    const on = baseOf(d) ? 'can march on from there' : 'cannot march on while it has no base';
    /* a siege of the base on the hex (#832; game/parts/js/2026-12-26-ca-sieges.js) */
    if (m.hd && m.sg) return `Besieges ${m.sg.nm}, ${placePhrase(at)}: the final storm comes ${left(m.sg.end)}.${m.sg.cp && m.sg.cp.x > now ? ' A ceasefire holds it up.' : halt ? ' The pause of the wars holds it up.' : ''} It defends the hex until then.`;
    if (m.hd) return `Holds a hex ${placePhrase(at)}${m.ls && m.ls !== 'own' ? ', which stays its owner’s land' : ''}. It defends it, and ${on}.`;
    /* the land it was to take is of a nation that had lost all a day may cost it (#849) */
    if (m.st === 'stop' && m.fu) return `Stopped on a hex ${placePhrase(at)}: ${nameOf(m.fo)} had lost as much land as it can in 21 hours${m.fu > now ? `, and can lose more in ${fmtWait(m.fu - now)}` : ''}. The attack cost no readiness. It ${on}.`;
    return `${m.st === 'stop' ? 'Stopped on a hex' : 'Stands on a hex'} ${placePhrase(at)}. It ${on}.`;
  }
  /* a division's supply (idea 468): where it stands, or where it is going; none on its way home, or with no unit */
  function supplyHTML(d, m) {
    const X = F(), base = baseOf(d), units = X.marchUnits(d.s, X.CAT).filter(u => u.count > 0);
    if (!base || !units.length || (d.mr && !m) || (m && m.st === 'back')) return '';
    const cfg = X.marchCfg(k => caCfg(k)), hex = m ? (m.st === 'go' ? m.h[m.h.length - 1] : X.marchAt(m)) : base.c, s = X.marchSupply(base.c, hex, units, MAP.COLS, cfg);
    const r = Math.floor(s.r + 1e-9), cut = caCfg('battle.supply'), less = fin(cut) && cut > 0 ? `${Math.round(cut * 100)}% less strength` : 'less strength';
    const line = !m ? `reaches and defends hexes up to ${r} from its base` : `${m.st === 'go' ? 'its target is ' : ''}${hexes(s.d)} from its base; it reaches ${r}`;
    return `<p class="cdv-sup"><b>Supply</b> <span class="chip${s.ok ? '' : ' cdv-out'}">${s.ok ? 'In supply' : 'Out of supply'}</span> <span class="hint">${esc(line)}${s.ok ? '' : `, and fights with ${esc(less)} beyond that`}</span></p>`;
  }
  /* what the battle of a division still in the field cost it, and taught it (#830) */
  function battleText(m) {
    const n = m.lu || 0, w = m.lw || 0, k = m.lk || 0, x = fin(m.xg) ? Math.round(m.xg * 100) : 0;
    const men = [w ? `${soldiers(w)} wounded` : '', k ? `${soldiers(k)} killed` : ''].filter(Boolean);
    const p = Math.round((m.p || 0) * 100);
    return `${m.w ? 'Won' : 'Lost'}, at ${/^(8|11$|18$)/.test(p) ? 'an' : 'a'} ${p}% chance. ${fin(m.su) && m.su > 0 ? `Nobody saw it coming: ${Math.round(m.su * 100)}% more strength. ` : ''}${n ? `It lost ${plural(n, 'unit', 'units')}${men.length ? `: ${andList(men)}` : ''}.` : 'It lost no units.'}`
      + (x > 0 ? ` Its battalions gained ${x}% of a band of experience.` : '');
  }
  function fieldHTML(d) {
    if (!CMR || !F()) return '';
    const m = marchOf(d), now = Date.now();
    let h = supplyHTML(d, m);
    if (d.mr) {
      h = `<p class="cdv-where"><b>In the field</b> <span>${esc(whereText(d, m, now))}</span></p>`
        + (m && m.bt && Number.isInteger(m.lu) ? `<p class="cdv-cost"><b>Last battle</b> <span>${esc(battleText(m))}</span>${CRP && (CRP.all || []).some(r => r.id === m.bt) ? ` <button type="button" class="linkish small" data-crp="see" data-id="${esc(m.bt)}">See the battle</button>` : ''}</p>` : '') + h;
      h += homeHTML(d, m, now);
    }
    return h;
  }
  /* Order home, and the question it asks first (the War Room's too, #861) */
  function homeHTML(d, m, now) {
    if (!m || m.st === 'back' || (m.st === 'go' && m.end <= now) || !cabActs()) return '';
    return CDV.ui.home === d.id
      ? `<p class="cdv-ask">${m.hd ? `It gives up ${m.sg ? 'its part in the siege' : 'the hex it holds'} and goes` : 'It goes'} the whole way back to ${baseOf(d) ? 'its base' : 'the capital'}. <button type="button" class="btn small" data-cdv="home-go" data-id="${esc(d.id)}"${CDV.busy ? ' disabled' : ''}>Order the ${esc(K().divName(d))} home</button> <button type="button" class="btn ghost small" data-cdv="cancel">Leave it there</button></p>`
      : `<p class="cdv-home"><button type="button" class="btn small" data-cdv="home" data-id="${esc(d.id)}"${CDV.busy ? ' disabled' : ''}>Order home</button></p>`;
  }
  /* ordered home (op caMarchBack): from the hex it holds, or turned back on its way */
  async function orderHome(id) {
    if (CDV.busy || !cabActs()) return;
    const d = layout().divs[id], m = d && marchOf(d);
    if (!m) return;
    const name = K().divName(d);
    CDV.busy = true; CDV.msg = ''; render();
    try {
      const api = await window.claude.use('civic'), r = await api.request({ op: 'caMarchBack', m: m.id });
      if (!r || !r.ok) throw new Error(`The ${name} could not be ordered home just now.`);
      if (CMR.all && CMR.all.has(m.id)) CMR.all.set(m.id, { ...CMR.all.get(m.id), st: 'back', hm: r.hm, hd: false });
      if (Number.isInteger(r.rv)) CDV.army = { ...(CDV.army || {}), rv: r.rv };
      CDV.ui = {}; cmrDue();
      toast(`The ${name} is on its way home: there in ${fmtWait(Math.max(0, r.hm - Date.now()))}.${r.gv > 0 ? ` ${plural(r.gv, 'readiness point', 'readiness points')} came back.` : ''}`);
    } catch (e) { CDV.msg = (e && e.message) || `The ${name} could not be ordered home just now.`; }
    CDV.busy = false; render();
  }

  /* ── a battalion's line ── */
  /* away: in the field, or with no base; still: in a drill (ca_div_drill), so no unit is moved, though it may be refitted */
  /* more: what the Armed Forces page adds to a line, or to a card (#806): {bat(battalion), tags(traits, division)} */
  function batHTML(L, sl, pos, cap, away, still, more) {
    const C = K(), n = C.slotCount(sl), M = model(sl.m), here = CDV.ui.mv && same(CDV.ui.mv, pos), hurt = wounded(sl);
    const size = cap ? `${n} of ${cap} ${word(sl.m, cap)}` : `${n} ${word(sl.m, n)}`;
    const over = cap && n > cap ? ' <span class="chip">mustered over the limit</span>' : '';
    /* in refit, it stays as it is (ca_div_refit) */
    const X = RX(), btn = cabActs() && !CDV.busy && !away && !still && !sl.rf ? ` <button type="button" class="linkish small" data-cdv="mv" data-pos="${esc(JSON.stringify(pos))}"${here ? ' aria-expanded="true"' : ''}>Move…</button>` : '';
    return `<li class="cdv-bat"><span class="cdv-m"><b>${esc(M.name)}</b> <span class="hint">tier ${M.tier || 1}</span></span> <span>${esc(size)}</span>${over} <span class="hint">${esc(band(sl.x) + toNext(sl.x))} · ${esc(marks(sl))}${hurt ? ` · ${esc(soldiers(hurt))} wounded` : ''}</span>${sl.bt > 0 ? ` <span class="chip crf-old">${sl.bt} battered</span>` : ''}${X ? X.bat(L, sl, pos, away) : ''}${btn}${more ? more.bat(sl) : ''}${here ? moveHTML(pos) : ''}</li>`;
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  /* where units of a battalion may go: [{to, t, room}], room the most that fit (Infinity for the reserve) */
  function targets(L, lim, pos) {
    const C = K(), from = pos.d !== undefined ? L.divs[pos.d] : null, b = from ? from.b : pos.b, src = from ? from.s[pos.i] : (L.rs[pos.b] || [])[pos.i];
    if (!src) return [];
    const out = [], cap = C.capOf(lim, src.m);
    if (from) out.push({ to: { b }, t: 'Back to the reserve', room: Infinity });
    for (const d of C.divsAt(L, b)) {
      if (d.mr || C.inDrill(d)) continue;   /* away or in a drill: it changes nothing until it is home (#827), or done (#805) */
      d.s.forEach((t, i) => {
        if (t.m !== src.m || t.rf || (pos.d === d.id && pos.i === i)) return;
        const room = cap - C.slotCount(t);
        if (room > 0) out.push({ to: { d: d.id, i }, t: `Join the ${C.divName(d)}’s ${model(t.m).name} battalion (${C.slotCount(t)} of ${cap})`, room });
      });
      if (cap && d.s.length < C.divSlots(lim, d)) out.push({ to: { d: d.id }, t: `Into the ${C.divName(d)}, as a new battalion`, room: cap });
    }
    return out;
  }
  /* what a division's readiness becomes once n units join it, in words: they bring the points of the division they leave, and none
     from the reserve (#804; functions/ca-ready-core.js rdShare); '' when it stays as it is */
  function joinNote(L, pos, to, n) {
    const Q = R(), D = to && to.d !== undefined && to.d !== pos.d ? L.divs[to.d] : null;
    if (!Q || !D) return '';
    const V = rdVals(), m = rdModsNow(), v = d => Q.rdView(V, d, m, Q.rdFast(V, baseOf(d)), ms => regMs(ms), Date.now()), a = v(D);
    if (a.max === null) return '';
    const p = Q.rdShare(a.p, D.s.reduce((t, s) => t + K().slotCount(s), 0), pos.d !== undefined ? v(L.divs[pos.d]).p : 0, n);
    return p < a.p ? `${pos.d === undefined ? 'Units from the reserve have no readiness' : 'These units are less ready'}: the ${K().divName(D)} goes from ${plural(a.p, 'point', 'points')} to ${p}, and gains them back in time.` : '';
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
      <p class="hint" id="cdv-join" role="status">${esc(joinNote(L, pos, T[pick].to, val))}</p>
      <div class="row"><button type="button" class="btn small" data-cdv="mv-go">Move</button> <button type="button" class="btn ghost small" data-cdv="cancel">Cancel</button></div></div>`;
  }

  /* ── a division's card ── */
  function divHTML(L, lim, d, more) {
    const C = K(), X = RX(), type = C.divType(d.s, C.CAT, { tierBase: caCfg('battle.tier.base') }), tr = C.divTraits(d.s, C.CAT, tables(), { marks: X ? X.marks() : {} });
    const slots = C.divSlots(lim, d), ask = CDV.ui.dis === d.id;
    const words = l => l.map(x => esc(x.t)).join(', ');
    /* away, in a drill, or with a battalion in refit, the server keeps it as it is until it is home and done; so it does with no base (#832) */
    const based = !!baseOf(d), still = C.inDrill(d), dis = !cabActs() || d.mr || still || !based || d.s.some(sl => sl.rf) ? '' : ask
      ? `<span class="cdv-ask">Its battalions go back to the reserve, with no readiness. <button type="button" class="btn small danger" data-cdv="dis-go" data-id="${esc(d.id)}"${CDV.busy ? ' disabled' : ''}>Disband the ${esc(C.divName(d))}</button> <button type="button" class="btn ghost small" data-cdv="cancel">Keep it</button></span>`
      : `<button type="button" class="linkish small" data-cdv="dis" data-id="${esc(d.id)}">Disband…</button>`;
    return `<article class="cdv-div" data-id="${esc(d.id)}"><header class="cdv-hd">${more ? '' : `<b>${esc(C.divName(d))}</b> <span class="chip">${esc(C.DIV_TYPES[type])}</span> `}<span class="hint">${d.s.length} of ${slots} battalion slots</span> ${dis}</header>`
      + (d.s.length ? `<ul class="cdv-bats">${d.s.map((sl, i) => batHTML(L, sl, { d: d.id, i }, C.capOf(lim, sl.m), !!d.mr || !based, still, more)).join('')}</ul>` : '<p class="hint">No battalions yet: move some in from the reserve.</p>')
      + (more ? more.tags(tr, d) : (tr.strong.length ? `<p class="cdv-tr"><b>Strong:</b> ${words(tr.strong)}</p>` : '') + (tr.weak.length ? `<p class="cdv-tr"><b>Weak:</b> ${words(tr.weak)}</p>` : ''))
      + (X && based ? X.division(L, d) : '') + fieldHTML(d) + cmdHTML(L, lim, d) + rdHTML(d) + drHTML(d) + `</article>`;
  }
  /* the form for a new division: each reserve battalion with how many of it to take (at most a battalion's limit) */
  function formHTML(L, lim, b) {
    const C = K(), r = L.rs[b] || [], pick = CDV.ui.take || {}, slots = C.divSlots(lim, null);
    return `<div class="cdv-form" role="group" aria-label="Form a division"><p class="hint">Choose up to ${plural(slots, 'battalion', 'battalions')} from the reserve. Each becomes one battalion of the new division.</p>
      <ul class="cdv-take">${r.map((sl, i) => { const n = C.slotCount(sl), cap = C.capOf(lim, sl.m), most = Math.min(n, cap || n), on = has(pick, i), v = on ? pick[i] : most;
        if (sl.rf) return `<li class="hint">${esc(model(sl.m).name)}, ${esc(band(sl.x))}: in refit</li>`;
        return `<li><label><input type="checkbox" data-cdv="take" data-i="${i}"${on ? ' checked' : ''}> ${esc(model(sl.m).name)}, ${esc(band(sl.x))}</label> <input class="input cdv-num" type="number" inputmode="numeric" min="1" max="${most}" step="1" value="${v}" data-cdv="take-n" data-i="${i}" aria-label="${esc(model(sl.m).name + ': how many')}"> <span class="hint">of ${n}${cap && n > cap ? `, at most ${cap} a battalion` : ''}</span></li>`; }).join('')}</ul>
      <div class="row"><button type="button" class="btn small" data-cdv="form-go" data-b="${esc(b)}"${CDV.busy || !Object.keys(pick).length ? ' disabled' : ''}>Form the division</button> <button type="button" class="btn ghost small" data-cdv="cancel">Cancel</button></div></div>`;
  }
  function baseHTML(L, lim, b) {
    const C = K(), divs = C.divsAt(L, b.id), room = lim.divs[b.id] || 0;
    let h = `<div class="cdv-base" data-b="${esc(b.id)}"><h3 class="h3">${esc(b.nm)} <span class="chip">${esc(CAB_LV[b.lv] || CAB_LV[1])}</span> <span class="hint">${divs.length} of ${plural(room, 'division', 'divisions')}</span></h3>`;
    h += divs.length ? divs.map(d => divHTML(L, lim, d)).join('') : '<p class="muted">No division at this base yet.</p>';
    return h + reserveHTML(L, lim, b) + `</div>`;
  }
  /* a base's reserve, the battalions that wait for a slot there, and the form for a new division */
  function reserveHTML(L, lim, b, more) {
    const C = K(), r = L.rs[b.id] || [], room = lim.divs[b.id] || 0, n = C.divsAt(L, b.id).length, acts = cabActs();
    const part = r.length && fin(caCfg('upkeep.reserve')) ? `<span class="hint">${esc(share(caCfg('upkeep.reserve')))} of the upkeep, no readiness</span>` : '';
    let h = (more ? part && `<p>${part}</p>` : `<h4 class="lbl-h">Reserve${part && ' ' + part}</h4>`) + (r.length ? `<ul class="cdv-bats cdv-rs">${r.map((sl, i) => batHTML(L, sl, { b: b.id, i }, 0, false, false, more)).join('')}</ul>` : '<p class="hint">No battalions in the reserve.</p>');
    /* the battalions the slot rule sent here (#801): more than their division's commander's rank allows */
    const fit = (L.fit || []).filter(f => f.b === b.id);
    if (fit.length) h += `<p class="hint cdv-fit">Waiting for a slot: ${esc(andList(fit.map(f => `${plural(f.c, word(f.m, 1), word(f.m, 2))} (${model(f.m).name}) of the ${L.divs[f.d] ? C.divName(L.divs[f.d]) : 'a division'}`)))}, beyond what ${fit.length === 1 ? 'its' : 'their'} division’s commander may command.</p>`;
    if (acts && CDV.ui.form === b.id) h += formHTML(L, lim, b.id);
    else if (acts && r.length) h += n < room ? `<p><button type="button" class="btn small" data-cdv="form" data-b="${esc(b.id)}"${CDV.busy ? ' disabled' : ''}>Form a division</button></p>`
      : `<p class="hint">${esc(b.nm)} holds as many divisions as a${/^[AEIOU]/.test(CAB_LV[b.lv] || '') ? 'n' : ''} ${esc(CAB_LV[b.lv] || 'base')} may. Raise the base a level for more.</p>`;
    return h;
  }

  /* the divisions whose base fell while no other had room (#832): at the capital, or still in the field, with no base */
  function capHTML(L, lim) {
    /* while the bases are not here, nobody can say which division has none */
    if (CAB && CAB.mine === null) return '';
    const lost = Object.entries(L.divs).filter(([, d]) => !baseOf(d)).map(([id, d]) => ({ ...d, id })).sort((a, b) => a.n - b.n);
    if (!lost.length) return '';
    return `<div class="cdv-base cdv-cap"><h3 class="h3">At the capital <span class="hint">${plural(lost.length, 'division', 'divisions')} with no base</span></h3>`
      + `<p class="hint">Their base fell, and no other had room. They keep their battalions, but cannot march or defend. They move into the next base with room: found one, raise one a level or rebuild a ruin.</p>`
      + lost.map(d => divHTML(L, lim, d)).join('') + `</div>`;
  }

  /* ── the section, under the military bases ── */
  function section() {
    let h = `<section class="section cdv-sec" id="cdv-sec" data-ca="ca1" aria-labelledby="cdv-h"><h2 class="h2" id="cdv-h">Divisions</h2>`;
    const slots = caCfg('div.slots');
    h += `<p class="hint">A division is a set of battalions at a military base${slots ? `, up to ${esc(String(slots))}` : ''}: each battalion is one model, with its experience. Its type follows what is inside. Battalions in no division wait in their base’s reserve; units move between a division and the reserve of the same base. Its commander’s rank caps its battalions too: a Colonel commands four, a General eight.</p><p class="cdv-all"><button type="button" class="linkish small" data-act="go" data-v="army">See your whole army on the Armed Forces page</button></p>`;
    if (CDV.army === null || CDV.head === null) return h + '<p class="muted">Looking for your divisions…</p></section>';
    const L = layout(), lim = limits(), list = bases();
    if (CDV.err) h += `<p class="err">${esc(CDV.err)}</p>`;
    if (!list.length) {
      const n = Object.values(L.loose).reduce((t, a) => t + Object.values(a).reduce((x, c) => x + c, 0), 0);
      return h + `<p class="muted">Divisions live at military bases: found one first.${n ? ` ${esc(plural(n, 'unit waits', 'units wait'))} for it.` : ''}</p>${capHTML(L, lim)}</section>`;
    }
    h += list.map(b => baseHTML(L, lim, b)).join('') + capHTML(L, lim);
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
      if (a === 'n') { CDV.ui.n = parseInt(el.value, 10) || 1; const j = document.getElementById('cdv-join'), L = layout(), T = j && CDV.ui.mv ? targets(L, limits(), CDV.ui.mv) : [], t = T[Math.min(T.length - 1, Math.max(0, CDV.ui.to | 0))]; if (t) j.textContent = joinNote(L, CDV.ui.mv, t.to, Math.max(1, CDV.ui.n)); }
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
    if (a === 'drill') { drill(el.dataset.id || ''); return; }
    if (a === 'cmd-up') { promote(el.dataset.id || ''); return; }
    if (a === 'home') { CDV.ui = { home: el.dataset.id }; CDV.msg = ''; render(); return; }
    if (a === 'home-go') { orderHome(el.dataset.id || ''); return; }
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

  return { section, on, joinNote, counts, layout, limits, tables, targets, baseOf, rdVals, rdHTML, rdModsNow, raise, drHTML, drill, cmdHTML, promote, fieldHTML, orderHome, whereText, marchOf, homeHTML, card: divHTML, reserve: reserveHTML };
};
