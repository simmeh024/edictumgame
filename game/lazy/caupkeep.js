/* ───────── Citadel Ares: upkeep and base morale, on the Cities page (#804; docs/ca-upkeep.md; a lazy page) ─────────
   bill() is what the nation's army uses a day of its region's own time, worked out with the server's rules (caupkeepcore) from
   the layout the divisions page holds (cadivs, held to the army ledger) and the crews (cacrewcore): the nation's save holds it
   (game/parts/js/2027-01-07-ca-upkeep.js) and its stock pays it. section() says it in words. baseLine(id) is a base's morale, on
   the nation's own base card: as the server worked it out on the last day (the army record's bm and mo), with what makes it up.
   Amounts are said a real day, as the stockpile says them. Nothing here writes or sends anything.
   G is what the game lends this file (LZ_API.caupkeep). */
(window.EdictumLazy || (window.EdictumLazy = {})).caupkeep = function (G) {
  'use strict';
  const { S, CDV, CAB, esc, caCfg, cabMine, lzMod, regMs, fmtAmt, fmtWait, fmtDate, cupRate, cupClock, onLeave } = G;
  const K = () => lzMod('caupkeepcore'), W = () => lzMod('cacrewcore'), DC = () => lzMod('cadivcore'), DU = () => lzMod('cadivs'), CR = () => lzMod('cacrews');
  const NAMES = { food: 'food', oil: 'oil', iron: 'iron' };
  const n0 = v => Math.round(v).toLocaleString('en-GB');
  const plural = (n, one, many) => `${n0(n)} ${Math.round(n) === 1 ? one : many}`;
  const pc = x => `${Math.round(x * 1000) / 10}%`;
  const andList = l => (l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0] || '');
  const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
  /* the config's numbers the rules read (part ca1), as the server's cfg.vals */
  const vals = () => Object.fromEntries([...K().UP_KEYS, ...K().MO_KEYS, ...W().CREW_KEYS].map(k => [k, caCfg(k)]));
  /* every page the bill needs is in */
  const ready = () => { const l = [K(), W(), DC(), DU()]; return l.every(Boolean); };

  /* the army's bill a day of the region's own time ({food, oil, iron, units, rest, size, k}), null while a number is not set, or
     undefined while a page or the army is not in yet. all: as if the whole army were in reserve, as while on leave (#852) */
  function bill(all = onLeave()) {
    if (!ready() || !CDV.army || !CDV.head || CAB.mine === null) return undefined;
    const V = vals();
    return K().upBill(V, DC().CAT, M => W().crewOf(V, M), DU().layout(), all);
  }
  const amounts = (B, k) => andList(K().UP_RES.filter(r => B[r] * k >= 0.05).map(r => `${fmtAmt(B[r] * k)} ${NAMES[r]}`)) || 'next to nothing';

  /* ── the section Upkeep ── */
  function section() {
    let h = `<section class="section cup-sec" id="cup-sec" data-ca="ca1" aria-labelledby="cup-h"><h2 class="h2" id="cup-h">Upkeep</h2>`;
    const B = bill();
    if (B === undefined) return h + '<p class="muted">Counting what your army uses…</p></section>';
    if (!B) return h + '<p class="muted">Upkeep is not charged yet.</p></section>';
    const V = vals(), k = cupClock(), C = K().UP_CFG;
    h += `<p class="hint">Soldiers eat, tanks burn oil and everything wears out a little iron. It comes off what your stock gains each day, and never out of the stock itself. A unit in reserve, in no division, costs ${esc(pc(V[C.reserve]))} of it and has no readiness.</p>`;
    if (!B.units) return h + '<p class="muted">You have no units, so nothing to keep up.</p></section>';
    if (onLeave()) h += `<p class="hint">You are on leave, so your whole army costs what units in reserve cost.</p>`;
    h += `<p class="cup-bill"><b>${esc(amounts(B, k))} a day</b> for ${esc(plural(B.units, 'unit', 'units'))}${B.rest ? `, ${esc(B.rest === B.units ? (B.units === 1 ? 'in reserve' : 'all in reserve') : n0(B.rest) + ' of them in reserve')}` : ''}.</p>`;
    if (B.k > 1.0005) h += `<p class="hint cup-large">An army of more than ${esc(n0(V[C.large]))} units costs more a unit: yours costs ${esc(pc(B.k - 1))} more. Units in reserve count for ${esc(pc(V[C.reserve]))} of a unit here too.</p>`;
    const R = cupRate(S.nation), short = K().UP_RES.filter(r => B[r] * k >= 0.05 && R[r] < B[r] * k - 0.05);
    if (short.length) h += `<p class="cmp-warn cup-short" role="note"><b>Your stock gains too little ${esc(andList(short.map(r => NAMES[r])))} for your army.</b> ${short.includes('food') ? `Your soldiers get ${esc(pc(Math.max(0, R.food) / (B.food * k)))} of the food they need, and that costs their bases morale. ` : ''}Make or buy more of it, or put units in reserve.</p>`;
    return h + '</section>';
  }

  /* ── a base's morale ── */
  const signed = v => `${v < 0 ? '−' : '+'}${fmtAmt(Math.abs(v))}`;
  /* what each part of it says, from what is true of the base now */
  function why(V, id, part, v, b) {
    const C = K().MO_CFG, B = S.nation && S.nation.budget, m = CR() ? CR().army() : null, at = m && m.bases[id], room = CR() ? CR().roomOf(b) : null;
    if (part === 'food') return v >= V[C.food][1] ? 'fully fed' : 'your soldiers do not get all the food they need';
    if (part === 'pay') return `defence has ${pc(K().payShare(B) / 100)} of the budget; ${pc(V[C.paid] / 100)} pays your soldiers in full`;
    if (part === 'room') return at && room !== null ? `${room ? `Barracks blocks for ${n0(room)}` : 'no Barracks blocks'}, and ${plural(at.soldiers, 'soldier', 'soldiers')} here` : 'the room in its Barracks blocks';
    if (part === 'furlough') return v > 0 ? 'soldiers go home in turns while you are at peace' : 'none while you are at war';
    return v < 0 ? 'the nation is tired of war' : 'none';
  }
  function baseLine(id) {
    const A = CDV.army, b = cabMine().find(x => x.id === id);
    if (!K() || !W() || !plain(A) || !b) return '';
    const V = vals();
    if (!K().moReady(V)) return '';
    const now = Date.now(), m = K().moNow(V, A.bm, id), mo = plain(A.mo) ? A.mo : null, D = mo && plain(mo.b) && plain(mo.b[id]) ? mo.b[id] : null, C = K().MO_CFG;
    const s = caCfg('strength.morale'), f = Array.isArray(s) && s.length === 2 ? s[0] + (s[1] - s[0]) * m / 100 - 1 : null;
    const fight = f === null || Math.abs(f) < 0.0005 ? '' : ` · its divisions fight ${pc(Math.abs(f))} ${f > 0 ? 'better' : 'worse'}`;
    /* nobody plays the nation, or did until its last day (functions/ca-quit-core.js, #851): q {s, t, c, b?} */
    const Q = mo && plain(mo.q) && Number.isFinite(mo.q.t) ? mo.q : null, alone = !!Q && !(Q.b > 0), away = !!Q && now - (alone ? now : Q.b) < regMs(3 * 864e5);
    let h = `<p class="cup-mo"><b>Morale</b> ${esc(fmtAmt(m))} of 100<span class="hint">${esc(fight)}${D ? esc(D.g === Math.round(m) ? ' · steady' : ` · ${D.g > m ? 'rising' : 'falling'} towards ${D.g}`) : ''}</span></p>`;
    const gone = mo && plain(mo.d) && plain(mo.d.c) && mo.d.c[id] > 0 && now - mo.d.t < regMs(3 * 864e5) ? mo.d.c[id] : 0;
    if (gone) h += `<p class="cmp-warn cup-gone" role="note"><b>${esc(plural(gone, 'unit has', 'units have'))} deserted this base.</b> ${Q && LEFT.includes(Q.s) && !(Q.b < mo.d.t) ? 'Soldiers leave an army that nobody has commanded for weeks.' : `Soldiers leave while its morale is under ${esc(String(V[C.desert]))}.`}</p>`;
    else if (m < V[C.desert]) h += `<p class="cmp-warn cup-low" role="note"><b>Morale is very low.</b> Under ${esc(String(V[C.desert]))}, ${esc(pc(V[C.loss]))} of a base’s units desert it a day.</p>`;
    if (alone) return h + `<p class="cmp-warn cup-quit" role="note"><b>Nobody has commanded your army since ${esc(fmtDate(Q.t))}.</b> ${esc(QUIT_SAYS[Q.s] || QUIT_SAYS.quiet)} That ends on the first day after you are back${mo.nx > now ? `, in ${esc(fmtWait(mo.nx - now))}` : ''}.</p>`;
    if (away) h += `<p class="hint cup-back">It fell while nobody commanded your army${Q.c > 0 ? `, and ${esc(plural(Q.c, 'unit', 'units'))} deserted` : ''}. Now it goes by the life at your bases again.</p>`;
    if (D && plain(D.p)) h += `<details class="cup-why"><summary>What makes its morale</summary><ul><li>It starts from ${esc(String(V[C.start]))}</li>${K().MO_PARTS.map(p => { const v = Number.isFinite(D.p[p]) ? D.p[p] : 0; return `<li><b>${esc(MO_NAMES[p])} ${esc(signed(v))}</b> <span class="hint">${esc(why(V, id, p, v, b))}</span></li>`; }).join('')}</ul>`
      + `<p class="hint">It moves by ${esc(fmtAmt(V[C.step]))} a day at most${mo.nx > now ? `, next in ${esc(fmtWait(mo.nx - now))}` : ''}. A battle won adds ${esc(fmtAmt(V[C.battle][1]))} at once, and one lost takes ${esc(fmtAmt(-V[C.battle][0]))}.</p></details>`;
    else h += `<p class="hint cup-new">${mo ? `It is worked out for the first time in ${esc(fmtWait(Math.max(60000, mo.nx - now)))}.` : 'It starts to move with the next change to your divisions.'}</p>`;
    return h;
  }
  const LEFT = ['neglect', 'unrest'];
  const QUIT_SAYS = { quiet: 'Its morale falls day by day, and units you order wait at the factory.', neglect: 'Its morale falls day by day, units desert it, and units you order wait at the factory.', unrest: 'Its morale falls day by day, units desert it, and only your Home Guard defends your land.', dormant: 'It is leaving.' };
  const MO_NAMES = { food: 'Food', pay: 'Pay', room: 'Room', furlough: 'Furlough', weary: 'War weariness' };

  return { bill, ready, section, baseLine };
};
