/* ───────── Citadel Ares: the base's own buildings on the Cities page (#799; docs/ca-base-buildings.md; a lazy page) ─────────
   Under the military bases, each base's buildings: the slots its level has and those taken, the build under way with the
   time left, each building that stands with its level and what it does, and a button to build the next level (or a new
   building while a slot is free), with its price and hours. The rules are the server's own (lazy page cabldcore, written
   from functions/ca-bld-core.js), so the page refuses with the server's words before it asks. A price is set aside first
   and saved (cabPaid, game/parts/js/2026-12-18-ca-bases.js), as a base's upgrade's is; a base's first factory is free
   and asks no payment.
   G is what the game lends this file (LZ_API.cablds, game/parts/js/2026-12-19-ca-base-buildings.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).cablds = function (G) {
  'use strict';
  const { S, CAB, CBB, CAB_LV, esc, list, render, toast, fmtWait, caCfg, caHere, cabMine, cabActs, cabPaid, cabSettle, cabDue, cabCost, cabHrs, cabLack, lzMod } = G;
  const K = () => lzMod('cabldcore');
  /* the config's numbers the rules read (part ca1), as the server's cfg.vals */
  function vals() {
    const k = K(), out = {};
    for (const key of [...Object.values(k.BLD_CFG.cost), k.BLD_CFG.gold, k.BLD_CFG.hours, k.BLD_CFG.slots, ...Object.values(k.BLD_FX)]) out[key] = caCfg(key);
    return out;
  }
  const pc = v => String(Math.round(v * 1000) / 10);
  /* what building k does at a value of its effect */
  function fxText(k, v) {
    if (!(v > 0)) return '';
    switch (k) {
      case 'barracks': return `Houses ${Number(v).toLocaleString('en-US')} soldiers.`;
      case 'motor': return `${v} production line${v === 1 ? '' : 's'} for tanks; replaces lost tanks.`;
      case 'armoury': return `${v} production line${v === 1 ? '' : 's'} for small arms.`;
      case 'depot': return `Stores ${v} loads of fuel and ${v} of ammunition for war.`;
      case 'range': return `Divisions can drill here, and gain ${pc(v)}% more experience from it. At a Fort, it opens readiness grade IV.`;
      case 'hospital': return `${pc(v)}% fewer dead in battle.`;
      case 'drill': return `Divisions can drill here. Readiness comes back ${pc(v)}% sooner, and it opens readiness grade III.`;
      case 'staff': return `Army strength +${pc(v)}%, and it opens readiness grade V. It counts as your General Staff, and from level IV as High Command. One per nation.`;
    }
    return '';
  }
  /* why a build cannot start, in a player's words */
  function whyText(code, b, k) {
    const C = K();
    if (code === 'ca_bld_level') { const to = C.bldLevel(b, k) + 1; return `Level ${C.BLD_ROMAN[to]} needs a ${CAB_LV[to] || 'higher base'}: raise the base first.`; }
    return C.BLD_WHY[code] || 'That cannot be built just now.';
  }
  const others = id => cabMine().filter(x => x.id !== id);
  const busyHere = id => CAB.busy && CBB.mc === id;

  /* one building's row: what stands (or would), and its next level's button */
  function row(b, k, V, now) {
    const C = K(), B = C.BLD[k], lv = C.bldLevel(b, k), nx = lv < C.BLD_TOP ? C.bldNext(V, b, k) : null;
    const why = C.bldWhy(V, b, k, others(b.id));
    const fx = fxText(k, C.bldFx(V, k, lv || 1));
    let act = '';
    if (nx && why !== 'ca_bld_busy' && why !== 'ca_bld_top' && why !== 'ca_bld_slots') {
      const miss = nx.free || why ? [] : cabLack(nx.p, now);
      const label = lv ? `Upgrade to ${C.BLD_ROMAN[nx.lv]}` : `Build ${B.n}`;
      const cost = nx.free ? `Free, the base’s first factory; ${cabHrs(nx.h)}` : `${cabCost(nx.p)}; ${cabHrs(nx.h)}`;
      act = `<span class="cbb-act"><button type="button" class="btn sm" data-cbb="go" data-id="${esc(b.id)}" data-k="${esc(k)}"${why || miss.length || CAB.busy ? ' disabled' : ''}>${busyHere(b.id) && CBB.k === k ? 'Building…' : esc(label)}</button> <span class="hint">${esc(cost)}</span>`
        + (why ? ` <span class="hint">${esc(whyText(why, b, k))}</span>` : miss.length ? ` <span class="hint">You need ${esc(list(miss))} more.</span>` : '') + `</span>`;
    }
    const mu = lv && b.bb[k].mu === true ? ' <span class="hint">From your cities: takes no slot</span>' : '';
    return `<li class="cbb-row${lv ? ' cbb-on' : ''}" data-k="${esc(k)}"><span class="cbb-nm"><b>${esc(B.n)}</b>${lv ? ` <span class="chip">${C.BLD_ROMAN[lv]}</span>` : ''}${mu}</span>`
      + (fx ? ` <span class="cbb-fx">${lv ? '' : 'At level I: '}${esc(fx)}</span>` : '') + act + `</li>`;
  }
  /* one base's buildings */
  function baseHTML(b, V, now) {
    const C = K(), used = C.bldUsed(b), slots = C.bldSlots(V, b), u = b.bu;
    let h = `<div class="cbb-base" data-id="${esc(b.id)}"><h3 class="h3">${esc(b.nm || 'A military base')} <span class="chip">${esc(CAB_LV[b.lv || 1] || '')}</span> <span class="hint">${used} of ${slots} building slots taken</span></h3>`;
    if (u && C.BLD[u.k]) { const left = u.end - now; h += `<p class="hint cbb-up">Building ${esc(C.BLD[u.k].n)} ${C.BLD_ROMAN[u.lv] || ''}: ${left > 0 ? 'ready in ' + esc(fmtWait(left)) : 'finishing…'}</p>`; }
    const stands = C.BLD_KEYS.filter(k => C.bldLevel(b, k)), rest = C.BLD_KEYS.filter(k => !C.bldLevel(b, k) && !(u && u.k === k));
    if (stands.length) h += `<ul class="cbb-list">${stands.map(k => row(b, k, V, now)).join('')}</ul>`;
    if (!u && used >= slots) h += `<p class="hint">Every slot is taken${(b.lv || 1) < 5 ? `: raising the base to a ${esc(CAB_LV[(b.lv || 1) + 1])} adds one` : ''}.</p>`;
    else if (rest.length && !u) h += `<p class="cbb-new">Build in a free slot:</p><ul class="cbb-list">${rest.map(k => row(b, k, V, now)).join('')}</ul>`;
    if (CBB.msg && CBB.mc === b.id) h += `<p class="war-msg" role="alert">${esc(CBB.msg)}</p>`;
    return h + `</div>`;
  }
  function section() {
    if (!caHere('ca1') || !cabActs()) return '';
    const C = K(), V = vals(), now = Date.now(), mine = cabMine();
    if (!mine.length || !C.bldPrice(V, 1)) return '';
    return `<section class="section cbb-sec" id="cbb-sec" data-ca="ca1" aria-labelledby="cbb-h"><h2 class="h2" id="cbb-h">Base buildings</h2>`
      + `<p class="hint">Each base has its level’s building slots, one building in each. A building goes no higher than its base: level I at an Outpost, up to V at a Command Base. One build at a time at a base. A base’s first Motor Pool or Armoury is free. What a building does starts with the part of Citadel Ares that uses it.</p>`
      + mine.map(b => baseHTML(b, V, now)).join('')
      + `<p class="hint">The ${esc(list(C.BLD_LATER.slice()))} come later.</p></section>`;
  }

  /* a build: the price set aside and saved (none for a base's first factory), then the server starts it (op caBld) and
   the region's resolver finishes it when its hours are up */
  async function go(id, k) {
    if (CAB.busy || !caHere('ca1') || !S.nation || !cabActs()) return;
    const C = K();
    CBB.mc = id; CBB.k = k;
    const say = m => { CBB.msg = m; render(); };
    if (CAB.mine === null) return say('Your bases are still being read. Try again in a moment.');
    cabSettle();
    const b = cabMine().find(x => x.id === id), V = vals();
    if (!b || !C.BLD[k]) return say('No such base of yours.');
    const why = C.bldWhy(V, b, k, others(id));
    if (why) return say(whyText(why, b, k));
    const nx = C.bldNext(V, b, k);
    if (!nx) return say('Base buildings are not ready yet.');
    if (!nx.free) { const miss = cabLack(nx.p, Date.now()); if (miss.length) return say('You need ' + list(miss) + ' more.'); }
    const fail = `The ${C.BLD[k].n} could not be built just now.`;
    CAB.busy = true; say('');
    let r = null;
    if (nx.free) {
      try { const api = await window.claude.use('civic'); r = await api.request({ op: 'caBld', id, k }); }
      catch (e) { CAB.busy = false; return say((e && e.message) || fail); }
      CAB.busy = false;
      if (!r || !r.ok || !r.base) return say(fail);
    } else {
      r = await cabPaid(nx.p, op => op({ op: 'caBld', id, k }), say, fail);
      if (!r) return;
    }
    if (Array.isArray(CAB.mine)) { CAB.mine = CAB.mine.map(x => x.id === id ? Object.assign({}, x, { bu: r.base.bu }) : x); CAB.ver++; }
    CBB.msg = ''; CBB.mc = ''; CBB.k = '';
    cabDue(); render();
    toast(`${C.BLD[k].n} ${C.BLD_ROMAN[nx.lv]} is being built at ${b.nm || 'your base'}.`);
  }
  function on(e, el) {
    if (e.type !== 'click' || el.dataset.cbb !== 'go') return;
    e.preventDefault();
    go(el.dataset.id || '', el.dataset.k || '');
  }
  return Object.freeze({ section, on, go, fxText, whyText, vals });
};
