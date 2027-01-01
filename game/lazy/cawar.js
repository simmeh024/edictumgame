/* ───────── Citadel Ares: a war's score, when it ends, and the card of its peace (#844; docs/ca-wars.md; a lazy page) ─────────
   box: the war box of a nation this one is at war with, with the score as a bar, the demanded land, when the war ends and by
   which rule, a ceasefire that holds or is offered (#845: ccfBox), and for the side the demands are made of a button to accept them; and, under a truce, how the war ended. pop:
   the sealed peace, once on each device. The frame of the pop-up, its keys and its answers are the casus belli's
   (game/lazy/cacasus.js). G is what the game lends this file (LZ_API.cawar, game/parts/js/2026-12-24-ca-wars.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).cawar = function (G) {
  'use strict';
  const { S, CWR_ENDS, CCB, esc, flagSVG, fmtDate, peaceWhen, findNation, casName, casLeft, casUI, lzMod, can, ccfBox, pceHexes, pceTerms } = G;
  const K = () => lzMod('cacasuscore');
  const when = t => esc(peaceWhen(t, Date.now()));
  const span = ms => { const h = Math.round(ms / 360000) / 10; return h === 1 ? 'an hour' : h < 72 ? h + ' hours' : Math.round(h / 2.4) / 10 + ' days'; };
  const battles = n => n === 1 ? 'one battle' : `${n} battles`;
  /* war W as this nation sees it: att: it is the one that demands; nm: the other */
  const side = W => { const att = W.a === S.uid; return { att, nm: esc(casName(att ? W.d : W.a, att ? W.dn : W.an)), sc: att ? W.sc : -W.sc, won: att ? W.wa : W.wd, lost: att ? W.wd : W.wa }; };

  /* the score as a bar from the middle: to the left for this nation, to the right for the other */
  function bar(W) {
    const { nm, sc } = side(W), n = Math.abs(sc), say = sc > 0 ? `${n} in your favour` : sc < 0 ? `${n} against you` : 'Even';
    return `<div class="cwr-score"><div class="cwr-h"><span>You</span><b>${say}</b><span>${nm}</span></div>
      <div class="cwr-bar" role="img" aria-label="War score: ${say.toLowerCase()}, out of 100"><i class="${sc >= 0 ? 'up' : 'down'}" style="width:${n / 2}%"></i></div></div>`;
  }
  /* the score and the end in one line, for a war that is folded (the War Room, #861) */
  function brief(W) {
    const { sc, att } = side(W), n = Math.abs(sc), of = W.hex.length;
    return `<span class="cwr-bar" aria-hidden="true"><i class="${sc >= 0 ? 'up' : 'down'}" style="width:${n / 2}%"></i></span><span>${sc ? `Score ${n} ${sc > 0 ? 'in your favour' : 'against you'}` : 'Score even'}${of ? ` · ${W.hn || 0} of ${of} demanded ${of === 1 ? 'hex' : 'hexes'} ${att ? 'yours' : 'theirs'}` : ''}${Date.now() < W.x ? ` · ends in ${esc(casLeft(W.x))}` : ' · over'}</span>`;
  }
  /* the demanded land and the battles, in one line each */
  function facts(W) {
    const { att, nm, won, lost } = side(W), of = W.hex.length, n = W.hn, L = [];
    if (!of) L.push(W.m.length ? (att ? `You demand that ${nm} ${esc(K().casList(W.m))}.` : `${nm} demands that you ${esc(K().casList(W.m, true))}.`) : W.al ? (att ? `You joined this war beside ${esc(casName(W.al, W.aln))}, and demand nothing.` : `${nm} joined this war beside ${esc(casName(W.al, W.aln))}, and demands nothing.`) : att ? 'You began this war without a casus belli, so you demand nothing.' : `${nm} began this war without a casus belli, and demands nothing.`);
    else if (of === 1) L.push(att ? `You ${n ? 'hold' : 'do not hold'} the hex you demand${n ? '' : ' yet'}.` : `${nm} ${n ? 'holds' : 'does not hold'} the hex it demands of you${n ? '' : ' yet'}.`);
    else L.push(att ? `You hold ${n || 'none'} of the ${of} hexes you demand.` : `${nm} holds ${n || 'none'} of the ${of} hexes it demands of you.`);
    L.push(!won && !lost ? 'No battle has been decided yet.' : `You have won ${won ? battles(won) : 'no battle'}, ${nm} ${lost ? battles(lost) : 'none'}.`);
    const c = of && W.hex.find(i => !(W.hx[i] && W.hx[i].u === W.a));
    return `<p>${L[0]}${of ? ` <button type="button" class="linkish small" data-cas="show" data-c="${c === undefined ? W.hex[0] : c}">Show ${of === 1 ? 'it' : 'them'} on the map</button>` : ''}</p><p>${L[1]}</p>`;
  }
  /* what its clocks leave out: its ceasefires, and the pauses of the region's wars (#846) */
  const still = W => { const l = Array.isArray(W.pa) ? W.pa : [], p = l.some(x => x && x.i), c = !!W.cf || l.some(x => x && !x.i); return c || p ? `, ${c ? 'its ceasefires' : ''}${c && p ? ' and ' : ''}${p ? 'the pauses of the region’s wars' : ''} not counted` : ''; };
  /* when it ends as things stand, and what would change that */
  function ends(W) {
    const { att, nm } = side(W), t = when(W.x), left = `<b>${esc(casLeft(W.x))}</b>`, last = W.xl || W.at + W.T.m;
    if (Date.now() >= W.x) return '<p class="cwr-end">The war is over. The peace is being sealed.</p>';
    const say = W.xw === 'held' ? (att ? `You hold all the land you demand. Hold it for another ${left}, until ${t}, and the war ends with your demands met.` : `${nm} holds all the land it demands. Take a hex of it back within ${left}, before ${t}, or the war ends and it keeps that land.`)
      : W.xw === 'idle' ? (att ? `Win a battle within ${left}, before ${t}, or the war ends with ${W.m.length ? 'your demands unmet' : 'nothing gained'}.` : `If ${nm} wins no battle against you within ${left}, before ${t}, the war ends${W.m.length ? ' and its demands fall' : ' with nothing gained'}.`)
        : `The war ends in ${left}, on ${t}: no war lasts longer than ${span(W.T.m)}${still(W)}. Each side then keeps the land it holds.`;
    const more = [W.xw !== 'held' && W.hex.length ? (att ? `Hold all the land you demand for ${span(W.T.h)}, and your demands are met.` : `Its demands are met once it has held all that land for ${span(W.T.h)}.`) : '', W.xw === 'max' ? '' : `At the latest it ends ${when(last)}.`].filter(Boolean).join(' ');
    return `<p class="cwr-end">${say}</p>${more ? `<p class="hint">${more}</p>` : ''}`;
  }
  /* the demands can still be met: for the side they are made of */
  function accept(W) {
    if (W.d !== S.uid || !can()) return ''; const c = CCB.in.get(W.c) || G.CWR.d.get(W.p) && casOfWar(W);
    return c && !K().casAnswerWhy(c, S.uid, 'give', Date.now(), W) ? `<div class="row"><button type="button" class="btn ghost" data-cas="give" data-id="${esc(W.c)}">Accept the demands…</button></div>` : '';
  }
  const casOfWar = W => ({ id: W.c, u: W.a, un: W.an, d: W.d, dn: W.dn, m: W.m, a: W.ca, st: 'war', brk: W.ba });
  /* why it ended, for this nation */
  function why(W) {
    const { att, nm } = side(W), k = W.pc.w;
    return k === 'held' ? (att ? `You held all the land you demanded for ${span(W.T.h)}. Your demands are met, and the land is yours.` : `${nm} held all the land it demanded for ${span(W.T.h)}. Its demands are met, and it keeps that land.`)
      : k === 'give' ? (att ? `${nm} accepts your demands.` : `You accepted the demands of ${nm}.`)
        : k === 'idle' ? (att ? `Your army won no battle against ${nm} for ${span(W.T.i)}. ${W.m.length ? 'Your demands fall, and each' : 'Each'} side keeps the land it holds.` : `${nm} won no battle against you for ${span(W.T.i)}. ${W.m.length ? 'Its demands fall, and each' : 'Each'} side keeps the land it holds.`)
          : k === 'max' ? `The war lasted ${span(W.T.m)}${still(W)}, the longest a war can. Each side keeps the land it holds.` : k === 'surr' ? 'The war ended with a surrender.' : W.pc.by ? agreed(W) : 'The two of you made peace.';
  }
  /* a peace that was offered by a card (#848): whose offer it was, and the land that goes with it */
  function agreed(W) {
    const { nm } = side(W), P = W.pc, own = P.by === S.uid, [give, get] = pceHexes(P), who = P.ok ? (own ? `${nm} took your offer of peace.` : `You took the peace ${nm} offered.`) : own ? `${nm} did not answer your offer of peace, so it took effect by itself.` : `You did not answer the peace ${nm} offered, so it took effect by itself.`;
    const land = !give && !get ? '' : W.brk ? ' The land of the peace was not handed over in time, so the truce is over.' : P.lk ? ' The land of the peace has been handed over.' : ' Your games hand it over by themselves, within three days.';
    return `${who} ${pceTerms(give, get, nm)}${land}`;
  }
  function box(h, W) {
    const cf = W.st === 'war' ? ccfBox(W) : null;
    if (cf) return h.replace(/(<div class="war-box[^"]*"><p class="war-k">[\s\S]*?<\/p>)/, m => `${m}<div class="cwr" data-ca="ca1">${cf.top}${bar(W)}${facts(W)}${ends(W)}${accept(W)}${cf.foot}</div>`);
    /* accepted: the box of the settlement above says so already (cacasus.js) */
    if (W.pc.w === 'give' && /<p class="war-k">Demands accepted</.test(h)) return h;
    return h.replace(/<p>A truce holds until /, m => `<p class="war-k">${CWR_ENDS[W.pc.w]}</p><p data-ca="ca1">${why(W)}</p>${m}`);
  }

  /* ── the sealed peace ── */
  const SEAL = '<svg class="cwr-seal" viewBox="0 0 64 64" aria-hidden="true"><path d="M20 38l-6 22 10-5 6 8 5-20zM44 38l6 22-10-5-6 8-5-20z"/><circle cx="32" cy="26" r="22"/><circle class="in" cx="32" cy="26" r="16"/><path class="leaf" d="M32 36V19M32 24c-5 0-8-3-8-7 5 0 8 3 8 7zM32 24c5 0 8-3 8-7-5 0-8 3-8 7zM32 32c-5 0-8-3-8-7 5 0 8 3 8 7zM32 32c5 0 8-3 8-7-5 0-8 3-8 7z"/></svg>';
  function pop(W) {
    const { att, nm, won, lost } = side(W), U = casUI(), of = W.hex.length, foe = findNation(att ? W.d : W.a), me = S.nation, k = W.pc.w, c = CCB.out.get(W.c) || CCB.in.get(W.c), one = (n, s) => `<span class="cwr-side">${n && n.flag ? `<span class="mflag">${flagSVG(n.flag, 'Flag of ' + s)}</span>` : ''}<b>${esc(s)}</b></span>`;
    const title = k === 'held' ? (att ? 'Your demands are met' : `The war with ${nm} is over`) : k === 'give' ? `${nm} accepts your demands` : k === 'idle' && !att ? `You held out against ${nm}` : `The war with ${nm} is over`;
    U.dialog('cas-pop cwr-card', 'Sealed peace', title, `${SEAL}<p class="cwr-pair">${one(me, me.name)}<span>and</span>${one(foe && foe.n, casName(att ? W.d : W.a, att ? W.dn : W.an))}</p>
      <p class="cwr-kind">${CWR_ENDS[k]}</p><p>${why(W)}</p>${k === 'give' && c && c.g ? U.effects(c, U.agreed(c), c.g.pay) : ''}
      <dl class="cwr-dl"><div><dt>Began</dt><dd>${esc(fmtDate(W.at))}</dd></div><div><dt>Ended</dt><dd>${esc(fmtDate(W.pc.t))}</dd></div><div><dt>Battles won</dt><dd>You ${won}, ${nm} ${lost}</dd></div>${of ? `<div><dt>Demanded land held</dt><dd>${W.hn} of ${of} ${of === 1 ? 'hex' : 'hexes'}</dd></div>` : ''}</dl>
      <p class="cas-sum">${W.tu > Date.now() ? `A truce holds until ${when(W.tu)}. Until then neither of you can send the other a casus belli or begin a war.` : 'The truce is over.'}</p>
      <p class="hint">The peace is sealed in the ledgers of both armies.</p>
      <div class="row cas-foot"><button type="button" class="btn" id="cas-close" data-cas="close">Close</button>${U.writeTo(att ? W.d : W.a)}</div>`);
    const d = document.getElementById('cas-dlg'); if (d) d.dataset.id = 'w:' + W.p + '@' + W.pc.t;
  }
  return { box, pop, bar, brief, why };
};
