/* ───────── Citadel Ares: the war channel as it is drawn (#847; docs/ca-channel.md; a lazy page) ─────────
   status: the line under the channel's name: the time to the first possible attack, or how the war stands. list: its lines in the
   chat drawer, below the nations on both sides. office: the War Room's part: the channels that are open, with their last lines,
   and the earlier ones. A deal that still stands is a card in the place of its line (card): what is offered, until when, and the
   buttons that answer it, or change it or take it back (#848, docs/ca-cards.md). They are those of the pages the deals are from
   (data-cas cacasus, data-ccf cacease, data-pce cacards); nothing is sent from here.
   Every line is one kind of CHAN_LINES (functions/ca-chan-core.js); a kind this page does not know is left out.
   G is what the game lends this file (LZ_API.cachan, game/parts/js/2026-12-31-ca-channel.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).cachan = function (G) {
  'use strict';
  const { S, PCE, CCF, NPC_SET, hexWord, ccfMay, pceOffer, pceAsks, pceEnds, pceStake, pceHexes, pceTerms, sxHas, muteBtn, WCH, CCB, CWN, MAP, CWR_ENDS, esc, list, fmtDate, fmtTime, peaceWhen, placePhrase, casName, casLeft, casAll, cwrOf, cwrCas, ccfOn, ccfOffer, findNation, flagSVG, lzMod, rgcDay, rgcDayWords, over, ended, unread } = G;
  const K = () => lzMod('cacasuscore');
  const when = t => esc(peaceWhen(t, Date.now())), left = t => `<b data-cas-t="${Number(t)}">${esc(casLeft(t))}</b>`;
  const name = s => `<b data-no-tr="">${esc(s)}</b>`;
  /* a nation of channel H, by its id: this player's is You at the start of a sentence, you in it */
  const was = (H, id) => (id === H.a ? H.an : id === H.d ? H.dn : H.j && H.j[id] && H.j[id].nm) || '';
  const who = (H, id) => (id === S.uid ? 'You' : name(casName(id, was(H, id)))), whom = (H, id) => (id === S.uid ? 'you' : who(H, id));
  const sideOf = (H, s) => (s === 'a' ? H.a : H.d), foeOf = (H, id) => (id === H.a ? H.d : H.a);
  const at = c => (Number.isInteger(c) && c >= 0 && c < MAP.N ? ' ' + esc(placePhrase(c)) : '');
  const show = c => (Number.isInteger(c) && c >= 0 && c < MAP.N ? ` <button type="button" class="linkish small" data-wch="map" data-c="${c}">Show it on the map</button>` : '');
  const days = n => (n === 1 ? 'one day' : `${Number(n) || 'a few'} days`);
  const base = l => (l.nm ? name(l.nm) : 'a base');

  /* ── how it stands ── */
  const ENDS = { ...CWR_ENDS, gave: 'Settled without a war', lapse: 'Run out without a war', void: 'Ended without a peace' };
  function status(H) {
    const now = Date.now();
    if (H.st === 'end') return `${esc(ENDS[H.ed && H.ed.w] || 'Over')} · ${esc(fmtDate(ended(H)))} · read only`;
    if (H.lf) return `You left this war · ${esc(fmtDate(H.lf))} · read only`;
    if (H.st === 'war') {
      if (H.nd && now < H.w) return `First attack possible in ${left(H.w)}`;
      const cf = ccfOn(cwrOf(H.a, H.d), now);
      return cf ? `Ceasefire for another ${left(cf.x)}` : `At war since ${esc(fmtDate(H.wt || H.at))}`;
    }
    /* the casus belli as it is now: its time to answer follows its player, and the copy keeps what was known as it was sent */
    const c = casAll().get(H.c), w = c ? c.w : H.w, aw = c ? c.aw === true : H.aw === true;
    if (!(c && c.nw) && now < w) return `First attack possible in ${aw ? 'at most ' : ''}${left(w)}`;
    return c && now > c.x ? 'The casus belli has run out' : `The war may begin now${c ? `, until ${when(c.x)}` : ''}`;
  }

  /* ── a line in words ── */
  const SAY = {
    open: (l, H) => (l.al ? `${who(H, l.by)} declared war on ${whom(H, foeOf(H, l.by))} to stand by ${name(l.al)}.` : l.nd ? `${who(H, l.by)} declared war on ${whom(H, foeOf(H, l.by))} without a casus belli.` : `${who(H, l.by)} sent ${whom(H, foeOf(H, l.by))} a casus belli.`),
    no: (l, H) => `${who(H, l.by)} refused the demands.`,
    offer: (l, H) => `${who(H, l.by)} made a counter-offer.`,
    ofr: (l, H) => `${who(H, l.by)} refused the counter-offer.`,
    broke: (l, H) => `${who(H, l.by)} did not hand over the land that was agreed on. The casus belli stands again.`,
    war: (l, H) => `${who(H, l.by)} began the war.`,
    battle: l => (l.fs ? `You ${l.w ? 'won' : 'lost'} the final storm of the siege${at(l.h)}.` : l.as === 'a' ? (l.w ? `You attacked the hex${at(l.h)} and won.` : `Your attack on the hex${at(l.h)} was beaten off.`) : l.w ? `You held the hex${at(l.h)} against an attack.` : `You lost the battle for the hex${at(l.h)}.`),
    hex: (l, H) => `${who(H, l.by)} took the hex${at(l.h)}.`,
    siege: (l, H) => `${who(H, l.by)} laid siege to ${base(l)}${at(l.h)}.`,
    lift: (l, H) => ({ fell: `${base(l)} fell to ${whom(H, l.by)}.`, held: `${base(l)} held out against the final storm. The siege is over.`, relief: `The siege of ${base(l)} was broken.`, left: `${who(H, l.by)} gave up the siege of ${base(l)}.` })[l.how] || `The siege of ${base(l)} is over.`,
    seen: (l, H) => { const w = CWN.all.get(l.m), now = Date.now(); return `Your border patrols saw troops${l.by ? ` of ${whom(H, l.by)}` : ''} on their way to ${l.h >= 0 ? `your hex${at(l.h)}` : 'your land'}.${w ? (w.end > now ? ` They arrive in ${left(w.end)}, at ${when(w.end)}.` : ' They arrive any moment now.') : ''}`; },
    cfo: (l, H) => `${who(H, l.by)} offered a ceasefire of ${days(l.n)}.`,
    cfr: (l, H) => `${who(H, l.by)} refused the ceasefire.`,
    cf: l => (l.x > Date.now() ? `A ceasefire began. It was agreed until ${when(l.x)}.` : 'A ceasefire began.'),
    cfe: (l, H) => `${who(H, l.by)} ended the ceasefire early.${l.x > Date.now() ? ` It still holds until ${when(l.x)}.` : ''}`,
    pco: (l, H) => `${who(H, l.by)} offered peace${l.g > 0 ? `, and to hand over ${hexWord(l.g)}` : ''}${l.q > 0 ? `, and asked for ${hexWord(l.q)} back` : ''}.`,
    pcr: (l, H) => `${who(H, l.by)} refused the peace.`,
    join: (l, H) => (l.who === S.uid ? `You joined this war on the side of ${whom(H, sideOf(H, l.s))}. From now on you read here what the region may see of it.` : `${name(casName(l.who, l.nm))} joined the war on ${sideOf(H, l.s) === S.uid ? 'your side' : `the side of ${whom(H, sideOf(H, l.s))}`}.`),
    left: l => (l.who === S.uid ? 'You left this war: your own war with the same enemy is over.' : `${name(casName(l.who, l.nm))} left the war: its own war with the same enemy is over.`),
    end: (l, H) => { const a = who(H, H.a), b = who(H, H.d); return ({ held: `${a} held all the demanded land long enough. The war is over.`, give: `${b} accepted the demands. The war is over.`, idle: `${a} won no battle for too long. The war is over, with nothing gained.`, max: 'The war lasted as long as a war can. It is over.', terms: 'The two sides made peace. The war is over.', surr: 'The war ended with a surrender.', gave: l.o ? `${a} took the counter-offer. There is no war.` : `${b} gave in to the demands. There is no war.`, lapse: 'The casus belli ran out. There is no war.' })[l.w] || 'The war is over, without a peace.'; },
  };
  /* the picture before a line: one path in a box of 16 */
  const ICON = {
    open: 'M4 2h6l2 2v10H4zM6 6h4M6 8.5h4M6 11h2.5', offer: 'M3 6h9l-2.5-2.5M13 10H4l2.5 2.5', broke: 'M9 1.5 5.5 8h4L7 14.5', war: 'M3 3l10 10M13 3 3 13M2.5 10.5l3 3M13.5 10.5l-3 3', battle: 'M3 3l10 10M13 3 3 13M2.5 10.5l3 3M13.5 10.5l-3 3', hex: 'M8 1.8 13.4 5v6L8 14.2 2.6 11V5z',
    siege: 'M3 14V4h2v2h2V4h2v2h2V4h2v10zM7 14v-3h2v3', lift: 'M3 14V8h2v2h2V8h2v2h2V8h2v6zM8 1.5v4M6 3.2 8 5.5l2-2.3', seen: 'M1.5 8S4 3.8 8 3.8 14.5 8 14.5 8 12 12.2 8 12.2 1.5 8 1.5 8zM8 6.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z', cfo: 'M5.5 3v10M10.5 3v10', cfr: 'M5.5 3v10M10.5 3v10M2 14 14 2', cf: 'M5.5 3v10M10.5 3v10', cfe: 'M5 3l8 5-8 5z',
    no: 'M4 2h6l2 2v10H4zM6 7l4 4M10 7l-4 4', ofr: 'M3 6h9l-2.5-2.5M13 10H4l2.5 2.5M3 14 13 2', pco: 'M8 14V6M8 9C5 9 3 7 3 4c3 0 5 2 5 5zM8 7c0-3 2-5 5-5 0 3-2 5-5 5z', pcr: 'M8 14V6M8 9C5 9 3 7 3 4c3 0 5 2 5 5zM8 7c0-3 2-5 5-5 0 3-2 5-5 5zM2 14 14 2',
    join: 'M8 3v10M3 8h10', left: 'M3 8h10', end: 'M4 14V2M4 3h8l-2 2.8L12 8.5H4',
  };
  /* its colour: for this nation (up), against it (down), or neither */
  function tone(l, H) {
    if (l.k === 'battle') return l.w ? 'up' : 'down';
    if (l.k === 'seen' || l.k === 'broke' || l.k === 'war') return 'down';
    if (l.k === 'end' || l.k === 'cf') return 'calm';
    if (l.k === 'hex' || l.k === 'siege') return l.by === S.uid || H.s === (l.by === H.a ? 'a' : l.by === H.d ? 'd' : '') ? 'up' : 'down';
    return '';
  }
  const icon = l => `<svg class="wch-ic" viewBox="0 0 16 16" aria-hidden="true"><path d="${ICON[l.k]}"/></svg>`;
  const time = l => `<time datetime="${new Date(l.at).toISOString()}" title="${esc(fmtDate(l.at))}, ${esc(fmtTime(l.at))}">${esc(fmtTime(l.at))}</time>`;
  const more = l => (l.k === 'battle' && l.b ? ` <button type="button" class="linkish small" data-crp="see" data-id="${esc(l.b)}">See the battle</button>` : l.k === 'hex' || l.k === 'seen' ? show(l.h) : '');

  /* ── a deal that stands ── */
  /* the deal line l is about, while it can still be answered: {t: what it is, x: what is offered, f: how long, to: who answers}; or null */
  function deal(l, H) {
    const now = Date.now(), W = cwrOf(H.a, H.d), may = ccfMay();
    if (l.k === 'cfo') { const co = ccfOffer(W, now), own = l.by === S.uid; return co && co.u === l.by && co.at === l.at ? { t: 'Ceasefire', x: `${who(H, l.by)} ${own ? 'offer' : 'offers'} a ceasefire of ${days(co.n)}.`, f: `It can be taken for another ${left(co.x)}, until ${when(co.x)}.`, to: foeOf(H, l.by),
      b: !may ? '' : own ? press('ccf', 'ask-offer', 'Change it…') + press('ccf', 'off', 'Take it back') : press('ccf', 'take', 'Accept', '') + press('ccf', 'off', 'Refuse') + press('ccf', 'ask-offer', 'Make another offer…'), p: W.p, m: CCF.msg && CCF.id === W.p ? CCF.msg : '' } : null; }
    if (l.k === 'pco') return peace(l, H, W, now, may);
    const C = K(), c = casAll().get(H.c) || (W && W.c === H.c ? cwrCas(H.c) : null), open = c && c.st === 'on' && now <= c.x && !c.nd, ans = a => may && !!c && !C.casAnswerWhy(c, S.uid, a, now, W), cas = (a, label, cls) => press('cas', a, label, cls, H.c);
    if (!C) return null;
    if (l.k === 'offer') return open && c.o && c.o.at === l.at && !c.o.no ? { t: 'Counter-offer', x: `${who(H, l.by)} ${l.by === S.uid ? 'offer' : 'offers'} to ${esc(C.casList(c.o.m))} instead.`, f: `It can be taken until ${when(c.x)}.`, to: H.a, b: ans('take') ? cas('offer', 'Accept…', '') + cas('no', 'Refuse') : '' } : null;
    if (l.k !== 'open' || l.nd || l.al) return null;
    const mine = H.a === S.uid, ask = m => (mine ? `You demand that ${whom(H, H.d)} ${esc(C.casList(m))}.` : `${who(H, H.a)} demands that ${whom(H, H.d)} ${esc(C.casList(m, H.d === S.uid))}.`);
    const b = !mine && H.d === S.uid ? (ans('give') ? cas('give', 'Accept…', '') : '') + (ans('no') && !c.no ? cas('no', 'Refuse') : '') + (ans('offer') ? cas('counter', 'Make a counter-offer…') : '') : '';
    if (open) return { t: 'Demands', x: ask(c.m), f: `${c.no ? `${who(H, H.d)} refused them. ` : ''}They can be met until the war begins. The casus belli runs out ${when(c.x)}.`, to: H.d, b };
    return W && W.c === H.c && W.st === 'war' && W.m && W.m.length ? { t: 'Demands', x: ask(W.m), f: 'They can still be met. That ends the war.', to: H.d, b } : null;
  }
  /* one button of a card, of one of the pages the deals are from, which is fetched as soon as there is one. A press on the way keeps
     them all shut */
  const press = (k, act, label, cls = ' ghost', id = '') => (lzMod('cacasus'), lzMod({ cas: 'cacasuscore', ccf: 'cacease', pce: 'cacards' }[k]), `<button type="button" class="btn small${cls}" data-${k}="${act}"${id ? ` data-id="${esc(id)}"` : ''}${CCB.busy || CCF.busy || PCE.busy ? ' disabled' : ''}>${(k === 'ccf' ? CCF : PCE).busy === act ? 'Sending…' : label}</button>`);
  /* an offer of peace: each of the two reads what it gives and gets itself */
  function peace(l, H, W, now, may) {
    const po = pceOffer(W, now); if (!po || po.u !== l.by || po.at !== l.at) return null;
    const own = l.by === S.uid, foe = foeOf(H, S.uid), nm = who(H, foe), asks = pceAsks(po), ends = pceEnds(W, po, now), L = may ? pceStake(foe) : { g: [], k: [] }, land = L.g.length + L.k.length > 0, b = (a, label, cls) => press('pce', a, label, cls, foe);
    return { t: 'Peace', x: `${who(H, l.by)} ${own ? 'offer' : 'offers'} peace. ${pceTerms(...pceHexes(po), nm)}`, to: foeOf(H, l.by),
      f: asks ? `It can be taken for another ${left(ends)}, until ${when(ends)}. Until then the war goes on.` : ends < Infinity ? `${own ? 'Your army holds its fire. ' : ''}Left unanswered, it takes effect by itself in ${left(ends)}, at ${when(ends)}.` : 'It stands until it is answered.',
      b: !may ? '' : own ? (land ? b('ask', 'Change it…') : '') + b('off', 'Take it back') : b('take', asks || sxHas(S.uid, foe) ? 'Accept…' : 'Accept', '') + b('off', 'Refuse') + (land ? b('ask', 'Make another offer…') : '') };
  }
  const card = (l, H, d) => `<li class="rgc-l rgc-sys wch-l wch-card" data-id="${esc(l.id)}" data-k="${l.k}">${icon(l)}<div class="wch-x"><p class="wch-ct">${d.t}</p><p class="rgc-x">${d.x}</p><p class="wch-cf">${d.f}</p>${d.m ? `<p class="war-msg" role="alert">${esc(d.m)}</p>` : ''}
    <div class="row wch-b"${d.p ? ` data-p="${esc(d.p)}"` : ''}>${d.b || `<button type="button" class="btn ghost small" data-wch="office">See it in the War Room</button>`}</div></div>${time(l)}</li>`;
  const row = (l, H) => `<li class="rgc-l rgc-sys wch-l${tone(l, H) ? ' wch-' + tone(l, H) : ''}" data-id="${esc(l.id)}" data-k="${l.k}">${icon(l)}<p class="rgc-x wch-x">${SAY[l.k](l, H)}${more(l)}</p>${time(l)}</li>`;
  /* in the order things happened; what one run of the server wrote for one moment, in the order it reads best */
  const RANK = ['open', 'no', 'offer', 'ofr', 'broke', 'war', 'seen', 'battle', 'lift', 'hex', 'siege', 'cfo', 'cfr', 'cf', 'cfe', 'pco', 'pcr', 'join', 'left', 'end'];
  const lines = H => [...((WCH.lines.get(H.c) || new Map()).values())].filter(l => SAY[l.k] && ICON[l.k]).sort((a, b) => a.at - b.at || RANK.indexOf(a.k) - RANK.indexOf(b.k) || (a.id < b.id ? -1 : 1));

  /* ── the channel ── */
  function sides(H) {
    const one = (id, s) => { const x = findNation(id), nm = casName(id, was(H, id)), j = Object.entries(H.j || {}).filter(([, q]) => q.s === s && !q.x).map(([u, q]) => name(casName(u, q.nm)));
      return `<div class="wch-s${id === S.uid ? ' me' : ''}"><span class="mflag sm">${x && x.n.flag ? flagSVG(x.n.flag, '') : ''}</span><p>${name(nm)}${id === S.uid ? ' <span class="wch-you">You</span>' : ''}${j.length ? `<small>with ${list(j)}</small>` : ''}</p></div>`; };
    return `<div class="wch-top">${one(H.a, 'a')}<span class="wch-vs" aria-hidden="true">⇄</span>${one(H.d, 'd')}</div>`;
  }
  const note = H => (H.a !== S.uid && H.d !== S.uid ? 'You read here what the region may see of this war: land that changes hands, ceasefires and its end.' : `You read here what your own nation knows.${/^npc-/.test(foeOf(H, S.uid)) ? '' : ` ${who(H, foeOf(H, S.uid))} reads its own lines, not yours.`}`);
  function body(H) {
    const L = lines(H); let day = '', h = '';
    for (const l of L) { const k = rgcDay(l.at); if (k !== day) { day = k; h += `<li class="rgc-day" role="separator"><span>${esc(rgcDayWords(l.at))}</span></li>`; } const d = over(H) ? null : deal(l, H); h += d ? card(l, H, d) : row(l, H); }
    if (WCH.bad.has(H.c)) h += `<li class="rgc-empty err">The channel could not be read just now. <button type="button" class="linkish" data-wch="again" data-id="${esc(H.c)}">Try again</button></li>`;
    else if (!L.length) h += '<li class="rgc-empty">Opening the channel…</li>';
    return h;
  }
  const listHTML = H => `<li class="rgc-intro wch-in" data-ca="ca1">${sides(H)}<p>${note(H)}</p></li>${body(H)}`;

  /* ── the War Room ── */
  const LAST = 3, EARLIER = 12;
  const pair = H => `<span data-no-tr="">${esc(casName(H.a, H.an))} ⇄ ${esc(casName(H.d, H.dn))}</span>`;
  const button = (H, label) => `<button type="button" class="btn ghost small" data-wch="open" data-id="${esc(H.c)}">${WCH.here === H.c ? 'Show less' : label}<span class="sr">: ${pair(H)}</span></button>`;
  function office() {
    const all = [...WCH.heads.values()].sort((a, b) => b.at - a.at), on = all.filter(H => !over(H)), done = all.filter(H => over(H)).sort((a, b) => ended(b) - ended(a)).slice(0, EARLIER);
    const one = H => { const L = lines(H), n = unread(H.c), full = WCH.here === H.c; return `<article class="st-card wch-o" data-id="${esc(H.c)}"><h3 class="h3">${pair(H)}${n ? ` <span class="wch-n">${n} new</span>` : ''}</h3><p class="wch-st">${status(H)}</p>
      ${full ? `<ol class="wch-list">${body(H)}</ol>` : L.length ? `<ol class="wch-list">${L.slice(-LAST).map(l => row(l, H)).join('')}</ol>` : ''}<div class="row">${button(H, 'Open the channel')}${muteBtn(H)}</div></article>`; };
    return `<section class="section wch-office" data-ca="ca1" aria-labelledby="wch-h"><h2 class="h2" id="wch-h">War channels</h2>${on.length ? `<div class="wch-g">${on.map(one).join('')}</div>` : '<p class="muted">No war channel of yours is open.</p>'}
      ${done.length ? `<h3 class="h3" id="wch-eh">Earlier channels</h3><ul class="wch-past" aria-labelledby="wch-eh">${done.map(H => `<li data-id="${esc(H.c)}"><div><p>${pair(H)}</p><p class="wch-st">${status(H)}</p></div>${button(H, 'Read it')}${WCH.here === H.c ? `<ol class="wch-list">${body(H)}</ol>` : ''}</li>`).join('')}</ul>` : ''}</section>`;
  }
  return { list: listHTML, status, office, lines, deal, kinds: () => Object.keys(SAY) };
};
