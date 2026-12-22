/* ───────── Citadel Ares: soldiers, manpower and crews on the Cities page (#803; docs/ca-manpower.md; a lazy page) ─────────
   A nation's own base card says how many soldiers the base houses ("Fort Ardent · 46,000 soldiers") and how many its
   Barracks blocks have room for; the Soldiers and manpower section, under the divisions, counts the whole army and warns
   when it has passed the manpower pool. orderWarn says the same of an order before it is placed (#819 asks it through
   cmpOrderWarn). Soldiers are counted with the rules of the lazy page cacrewcore (written from functions/ca-crew-core.js)
   from the layout the divisions page holds (cadivs, held to the army ledger), so every unit is counted once, at the base
   that holds it. Nothing here writes or sends anything, and nothing moves: the soldiers keep counting in their home
   cities, so the nation's population is the same with an army or without one.
   G is what the game lends this file (LZ_API.cacrews, game/parts/js/2026-12-20-ca-manpower.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).cacrews = function (G) {
  'use strict';
  const { S, CDV, esc, caCfg, cabMine, lzMod, popNow, pol, almanac, myId, ecCohorts, ecShape, fmtPop } = G;
  const C = () => lzMod('cacrewcore');
  /* the division rules and their page (the layout, held to the ledger), and the base buildings' rules (the room) */
  const DC = () => lzMod('cadivcore'), DU = () => lzMod('cadivs'), BC = () => lzMod('cabldcore');
  const n0 = v => Math.round(v).toLocaleString('en-GB');
  const plural = (n, one, many) => `${n0(n)} ${Math.round(n) === 1 ? one : many}`;
  const pc = x => `${Math.round(x * 1000) / 10}%`;
  /* the config's numbers the rules read (part ca1), as the server's cfg.vals */
  const vals = () => Object.fromEntries(C().CREW_KEYS.map(k => [k, caCfg(k)]));

  /* the army's soldiers ({soldiers, units, wounded, bases, loose}: functions/ca-crew-core.js armySoldiers), or null while
     the army record, the ledger, a page that reads them or a number is not in yet */
  function army() {
    const K = C(), D = DC(), U = DU();
    if (!K || !D || !U || CDV.army === null || CDV.head === null) return null;
    const V = vals();
    return K.crewReady(V) ? K.armySoldiers(V, D.CAT, U.layout(), Date.now()) : null;
  }
  /* the soldiers a base's Barracks blocks house (bb.room at their level; 0 without them), or null while the rules are not in */
  function roomOf(b) {
    const Q = BC();
    if (!Q || !b) return null;
    const lv = Q.bldLevel(b, 'barracks');
    return lv ? Q.bldFx({ 'bb.room': caCfg('bb.room') }, 'barracks', lv) || 0 : 0;
  }

  /* ── the manpower pool (ideas 4 and 479) ── */
  /* the census's age shares, as the Statistics page reads them (almanac), or its usual ones when they cannot be read */
  function census(x) {
    try { const A = almanac(x); if (A && A.kids >= 0 && A.work >= 0 && A.old >= 0) return { kids: A.kids, work: A.work, old: A.old }; } catch (e) { /* the usual shares */ }
    return { kids: 25, work: 60, old: 15 };
  }
  /* the pool now: {pool, people, fight, even, consc, dead, rate, rates, ages}, or null while a number is not set. dead: the
     soldiers killed in battle whose places are not filled yet (#830). fight is the
     share of the people of fighting age on the nation's own pyramid (its hollow classes in it), even the same on a
     pyramid no war ever touched. Kept for a minute */
  let memo = null;
  function pool() {
    const K = C(), n = S.nation;
    if (!K || !n) return null;
    const V = vals();
    if (!K.crewReady(V)) return null;
    const now = Date.now(), kd = CDV.army ? CDV.army.kd : null, key = Math.floor(now / 6e4) + '|' + JSON.stringify([V, kd || 0]);
    if (memo && memo.n === n && memo.key === key) return memo.v;
    const x = { id: myId(), n }, A = census(x);
    let cut = null;
    try { cut = ecShape(ecCohorts(x, now), A); } catch (e) { cut = null; }
    const flat = ecShape(null, A), people = Math.round(Math.max(0, popNow(n, now)) * 1e6), consc = !!pol(n).conscription;
    const dead = Math.round(K.deadAt(kd, now)), fight = K.fightShare(V, (cut || flat).act), even = K.fightShare(V, flat.act);
    const v = fight === null ? null : { people, fight, even, consc, dead, ages: V[K.CREW_CFG.ages], rates: V[K.CREW_CFG.rate], rate: K.mpRate(V, consc), pool: K.poolOf(V, { people, fight, conscription: consc, dead }) };
    memo = { n, key, v };
    return v;
  }
  /* why the pool is as large as it is, in words: the rate, the fighting age, a hollow class, Conscription */
  function poolWhy(P) {
    const [lo, hi] = P.ages, hollow = P.even > 0 && P.fight < P.even - 1e-6 ? Math.round((1 - P.fight / P.even) * 100) : 0;
    return `${pc(P.rate)} of your ${fmtPop(P.people * P.fight / 1e6)} people of fighting age (${lo} to ${hi})`
      + (hollow ? `, fewer by ${hollow}% where a war thinned the births of their years` : '')
      + (P.dead ? `, less ${n0(P.dead)} killed in battle` : '')
      + (P.consc ? ', with Conscription' : `. Conscription would make it ${pc(P.rates[1])}`);
  }

  /* ── a nation's own base card: its soldiers, as a city's card says its people, and its room ── */
  /* → [the words beside the base's name, the line under it], or null while they cannot be counted */
  function baseLine(id) {
    const A = army(), f = A && A.bases[id];
    if (!f) return null;
    const b = cabMine().find(x => x.id === id), room = roomOf(b);
    const beside = ` <span class="cab-men">· ${esc(plural(f.soldiers, 'soldier', 'soldiers'))}</span>`;
    let under = '';
    if (room !== null) under = !room ? (f.soldiers ? 'No Barracks blocks to house them yet' : 'No Barracks blocks yet')
      : f.soldiers > room ? `${n0(f.soldiers - room)} more than its Barracks blocks house (${n0(room)})` : `Room for ${n0(room)} in its Barracks blocks`;
    if (f.wounded) under += `${under ? '; ' : ''}${plural(f.wounded, 'wounded soldier', 'wounded soldiers')}${BC() && b && BC().bldLevel(b, 'hospital') ? ' at its Field Hospital' : ' recovering'}`;
    return [beside, under ? `<p class="hint cab-room">${esc(under)}.</p>` : ''];
  }

  /* ── the section: the army's soldiers, the crews, and the warning ── */
  function crewWords(V) {
    const K = C(), at = (b, t) => K.crewOf(V, { branch: b, tier: t });
    return `a small-arms unit stands for ${n0(at('infantry', 1))} soldiers at tier I, a tank for ${n0(at('tanks', 1))} and a gun for ${n0(at('artillery', 1))}, fewer at higher tiers`;
  }
  function section() {
    const K = C(), V = vals(), n = S.nation;
    let h = `<section class="section cmp-sec" id="cmp-sec" data-ca="ca1" aria-labelledby="cmp-h"><h2 class="h2" id="cmp-h">Soldiers and manpower</h2>`;
    if (!K.crewReady(V)) return h + '<p class="muted">Soldiers are not counted yet.</p></section>';
    h += `<p class="hint">Every unit has a crew: ${esc(crewWords(V))}. Your soldiers live at their bases and still count among the people of their home cities, so ${esc(n.name)}’s population is the same with an army or without one.</p>`;
    const A = army();
    if (!A) return h + '<p class="muted">Counting your soldiers…</p></section>';
    h += `<p class="cmp-all"><b>${esc(plural(A.soldiers, 'soldier', 'soldiers'))}</b> in ${esc(plural(A.units, 'unit', 'units'))}${A.wounded ? ` <span class="hint">and ${esc(plural(A.wounded, 'wounded soldier', 'wounded soldiers'))}, who count towards the manpower pool again</span>` : ''}</p>`;
    if (A.loose.units) h += `<p class="hint">${esc(plural(A.loose.soldiers, 'soldier waits', 'soldiers wait'))} for a base.</p>`;
    const P = pool();
    if (P && P.dead) h += `<p class="hint cmp-dead">${esc(plural(P.dead, 'soldier killed in battle is', 'soldiers killed in battle are'))} missing from your manpower pool. Their places fill again as the young come of age.</p>`;
    const M = P && P.pool !== null ? K.mpCheck(P.pool, A.soldiers, 0) : null;
    if (M && M.was) h += `<p class="cmp-warn" role="note"><b>Your army has passed your manpower pool.</b> ${esc(`It has ${n0(M.used)} soldiers; the pool holds ${n0(M.pool)}: ${poolWhy(P)}.`)} It is only a warning: nothing is refused for it.</p>`;
    return h + `</section>`;
  }

  /* ── an order's warning (#819 asks it before an order is placed) ── */
  /* units {model: count}, and those on order already (the same) → the warning, in words, if the order would take the army
     past the manpower pool with them; else '' */
  function orderWarn(units, onOrder) {
    const K = C(), D = DC(), A = army(), P = pool();
    if (!K || !D || !A || !P || P.pool === null) return '';
    const add = K.orderSoldiers(vals(), D.CAT, units), wait = K.orderSoldiers(vals(), D.CAT, onOrder), M = K.mpCheck(P.pool, A.soldiers + wait, add);
    if (!M || !M.add || !M.over) return '';
    return `This order needs ${n0(M.add)} soldiers, and your manpower pool holds ${n0(M.pool)}: ${poolWhy(P)}. `
      + (M.was ? `Your army has ${n0(M.used)} soldiers already${wait ? ', with those on order' : ''}, past the pool.` : `Your army has ${n0(M.used)}${wait ? ' with those on order' : ''}, so the order would take it ${n0(M.after - M.pool)} past the pool.`)
      + ' It is only a warning: the order can still go.';
  }

  return { baseLine, section, orderWarn, army, pool, roomOf };
};
