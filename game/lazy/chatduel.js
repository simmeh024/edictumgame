/* ───────── the chat's duels and its pinned line, drawn (19 December 2026; a lazy page) ─────────
   A duel is Edict, Army, Gold, best of three, called on a line of the region chat, the World chat or the French chat
   (functions/regionchat.js, rcDuel; docs/region-chat.md › A pinned line and duels). An Edict commands an Army, an Army
   seizes Gold and Gold buys an Edict; the same pick is played again. This file draws a duel's card under its line (card):
   who duels whom, the score, the rounds played, what to do now and how long is left; and the bar of a chat's pinned line
   (pin). It acts on the card's buttons (take up the duel, choose, withdraw, yield) and, after each drawing of the chat
   (after), asks the server to settle a duel of the player's own whose time ran out, and keeps the clocks running.
   The game fetches it the first time a duel or a pin is drawn (rgdMod, 2026-12-19-chat-duel-pin.js); G is what it lends
   (LZ_API.chatduel). CSS prefixes rgd- and rgp- (game/parts/css/2026-12-19-chat-duel-pin.css). */
(window.EdictumLazy || (window.EdictumLazy = {})).chatduel = function (G) {
  'use strict';
  const { S, RGC, RGD, RGD_SVG, esc, myId, toast, alErrText, rgcCivic, rgcPaint, rgcRegOf, rgcCh, rgdCan, rgpMay } = G;
  /* the three picks, the one each beats and how; the server's RC_DUEL_* agree */
  const PICK = { e: ['📜', 'Edict'], a: ['🗡️', 'Army'], g: ['💰', 'Gold'] }, BEATS = { e: 'a', a: 'g', g: 'e' }, VERB = { e: 'commands', a: 'seizes', g: 'buys' };
  const RULE = 'An Edict commands an Army · an Army seizes Gold · Gold buys an Edict', MAX = 7, STATES = ['open', 'on', 'done', 'off'];
  const PIN_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M9 3.5h6l-1 5 3.5 3.5h-11L10 8.5ZM12 12v8.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  const X_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';
  /* a duel as a line keeps it (the server's rcDuelOf), read back with care: null for anything else */
  function of(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v) || !STATES.includes(v.s)) return null;
    const id = x => typeof x === 'string' && /^[\w-]{1,128}$/.test(x) ? x : '', nm = x => typeof x === 'string' ? x.slice(0, 80) : '';
    const r = Array.isArray(v.r) ? v.r.filter(x => typeof x === 'string' && /^[eag]{2}$/.test(x)).slice(0, MAX) : [];
    const sc = [0, 1].map(i => Math.max(0, Math.min(MAX, Math.floor(Number(Array.isArray(v.sc) ? v.sc[i] : 0)) || 0)));
    return { s: v.s, to: id(v.to), tn: nm(v.tn), b: id(v.b), bn: nm(v.bn), r, sc, pk: typeof v.pk === 'string' && /^(a|b|ab|ba)?$/.test(v.pk) ? v.pk : '',
      dl: Number.isFinite(Number(v.dl)) ? Number(v.dl) : 0, w: v.s === 'done' && ['a', 'b', ''].includes(v.w) ? v.w : null, why: typeof v.why === 'string' ? v.why.slice(0, 8) : '' };
  }
  const beat = (pa, pb) => pa === pb ? '' : BEATS[pa] === pb ? 'a' : 'b';
  const live = u => u.s === 'open' || u.s === 'on';
  const left = dl => { const s = Math.max(0, Math.ceil((dl - Date.now()) / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const clock = dl => `<span class="rgd-clk" data-rgd-dl="${dl}" role="timer" aria-label="time left">${left(dl)}</span>`;
  const ic = k => PICK[k] ? `<span class="rgd-pk" aria-hidden="true">${PICK[k][0]}</span>` : '';
  /* a round in words: "Valoria's Edict commands Dravenhal's Army" */
  function roundWords(x, an, bn) {
    const [pa, pb] = x, w = beat(pa, pb);
    if (!w) return `Both chose ${PICK[pa][1]}: played again`;
    const [p, q, pn, qn] = w === 'a' ? [pa, pb, an, bn] : [pb, pa, bn, an];
    return `${pn}’s ${PICK[p][1]} ${VERB[p]} ${qn}’s ${PICK[q][1]}`;
  }
  /* the card under a duel's line */
  function card(m, nm) {
    const u = of(m.du);
    if (!u) return '';
    const me = myId(), side = m.a === me ? 'a' : u.b && u.b === me ? 'b' : '', id = esc(m.id), now = Date.now(), late = live(u) && u.dl > 0 && now > u.dl;
    const an = String(nm || 'A nation'), bn = u.b ? u.bn || 'A nation' : '', busy = RGD.busy === m.id ? ' disabled' : '';
    const btn = (a, label, cls, extra) => `<button type="button" class="${cls || 'btn small'}" data-rgd="${a}" data-id="${id}"${extra || ''}${busy}>${label}</button>`;
    let st = '', bs = '';
    if (u.s === 'open') {
      if (late) st = 'Nobody took up the duel in time.';
      else if (side === 'a') { st = `${u.to ? `Waiting for ${esc(u.tn || 'the nation challenged')} to take it up` : 'Waiting for a nation to take it up'} · ${clock(u.dl)}`; bs = btn('drop', 'Withdraw', 'linkish small'); }
      else if (u.to && u.to !== me) st = `A challenge to ${esc(u.tn || 'another nation')} alone · ${clock(u.dl)}`;
      else { st = `${u.to ? 'You are challenged' : 'Open to any nation'} · ${clock(u.dl)}`; if (rgdCan()) bs = btn('join', u.to ? 'Accept the duel' : 'Take up the duel'); }
    } else if (u.s === 'on') {
      const n = u.r.length + 1, other = side === 'a' ? bn : an, mk = RGD.mine[m.id];
      if (late) st = side ? 'Time is up. The duel is being settled…' : 'Time ran out in this round.';
      else if (side && !u.pk.includes(side)) {
        st = `Round ${n}: choose · ${clock(u.dl)}`;
        bs = ['e', 'a', 'g'].map(k => btn('pick', `<span aria-hidden="true">${PICK[k][0]}</span>${PICK[k][1]}`, 'btn small rgd-b', ` data-k="${k}"`)).join('') + btn('drop', 'Yield', 'linkish small');
      } else if (side) {
        st = `You chose ${mk && mk.n === u.r.length && PICK[mk.k] ? `<b>${PICK[mk.k][1]}</b>` : 'your move'}. Waiting for ${esc(other)} · ${clock(u.dl)}`;
        bs = btn('drop', 'Yield', 'linkish small');
      } else st = `Round ${n} · ${esc(an)} ${u.pk.includes('a') ? 'has chosen' : 'is choosing'}, ${esc(bn)} ${u.pk.includes('b') ? 'has chosen' : 'is choosing'} · ${clock(u.dl)}`;
    } else if (u.s === 'done') {
      const wn = u.w === 'a' ? an : u.w === 'b' ? bn : '', ln = u.w === 'a' ? bn : an;
      st = !wn ? `A draw, ${u.sc[0]}–${u.sc[1]} after ${u.r.length} rounds.`
        : `<span aria-hidden="true">🏆</span> <b>${esc(wn)}</b> wins${u.why === 'time' ? `: ${esc(ln)} did not choose in time` : u.why === 'yield' ? `: ${esc(ln)} yielded` : ` ${Math.max(...u.sc)}–${Math.min(...u.sc)}`}.`;
    } else st = u.why === 'gone' ? 'Withdrawn.' : u.why === 'late' ? 'Nobody took up the duel.' : u.why === 'left' ? 'Neither duellist chose in time. No winner.' : 'This duel was stopped.';
    const vs = `<p class="rgd-vs"><span class="rgd-n${u.w === 'a' ? ' win' : ''}">${esc(an)}</span><b class="rgd-sc" aria-label="score ${u.sc[0]} to ${u.sc[1]}">${u.sc[0]}<span aria-hidden="true">–</span>${u.sc[1]}</b><span class="rgd-n${u.w === 'b' ? ' win' : ''}${u.b ? '' : ' none'}">${esc(bn || (u.to ? u.tn : '') || '?')}</span></p>`;
    const rs = u.r.length ? `<ol class="rgd-rs">${u.r.map((x, i) => { const w = beat(x[0], x[1]), t = `Round ${i + 1}: ${roundWords(x, an, bn || 'A nation')}`;
      return `<li class="${w ? 'w' + w : 'tie'}" title="${esc(t)}"><span class="sr">${esc(t)}</span>${ic(x[0])}<span class="rgd-vv" aria-hidden="true">${w === 'a' ? '›' : w === 'b' ? '‹' : '='}</span>${ic(x[1])}</li>`; }).join('')}</ol>` : '';
    return `<div class="rgd rgd-${u.s}"><p class="rgd-t">${RGD_SVG}<b>Duel</b><span>Edict, Army, Gold · best of three</span></p>${vs}${rs}<p class="rgd-st">${st}</p>${bs ? `<div class="rgd-bs">${bs}</div>` : ''}${live(u) && !late ? `<p class="rgd-rule">${RULE}</p>` : ''}</div>`;
  }
  /* the bar above the lines: the pinned line, who pinned it, a way to it and (for those who may) Unpin */
  function pin(p) {
    const by = p.st ? 'Pinned by the Edictum team' : `Pinned by the Delegate${p.bynm ? ', ' + esc(p.bynm) : ''}`;
    const what = p.x ? esc(p.x) : p.du ? 'A duel: Edict, Army, Gold' : p.gf ? 'A GIF' : p.im ? 'A picture' : p.cd ? 'A card' : '';
    const id = esc(p.id);
    return `<span class="rgp-ic">${PIN_SVG}</span><button type="button" class="rgp-go" data-rgc="pin-go" data-id="${id}" title="Go to the line"><span class="rgp-by">${by}</span><span class="rgp-x"><b>${esc(p.tm ? 'Edictum team' : p.nm || 'A nation')}:</b> ${what}</span></button>${rgpMay({ id: p.id }) ? `<button type="button" class="rgc-hb rgp-off" data-rgc="unpin" data-id="${id}" aria-label="Unpin the line" title="Unpin">${X_SVG}</button>` : ''}`;
  }
  /* the card's buttons */
  async function act(id, a, k) {
    const C = rgcCh(), m = C.list.find(x => x.id === id);
    if (!m || RGD.busy) return;
    const u = of(m.du);
    if (!u) return;
    RGD.busy = id; rgcPaint();
    try {
      const r = await rgcCivic({ op: 'rcDuel', reg: rgcRegOf(m), id, act: a, ...(k ? { k } : {}) });
      if (a === 'pick') RGD.mine[id] = { n: u.r.length, k };
      /* drawn at once; the chat's listener brings the same a moment later */
      if (r && r.du && typeof r.du === 'object') m.du = r.du;
    } catch (e) { toast(alErrText(e)); }
    finally { RGD.busy = ''; rgcPaint(); }
  }
  document.addEventListener('click', e => {
    const el = e.target && e.target.closest && e.target.closest('#rgc-dock [data-rgd]');
    if (!el || el.disabled) return;
    act(el.dataset.id || '', el.dataset.rgd, el.dataset.k || '');
  });
  /* the clocks, once a second while the drawer shows a duel in play; a time run out draws the chat again */
  let iv = 0;
  function tick() {
    const els = RGC.open && RGC.dock ? RGC.dock.querySelectorAll('[data-rgd-dl]') : [];
    if (!els.length) { clearInterval(iv); iv = 0; return; }
    let due = false;
    for (const el of els) { const dl = Number(el.dataset.rgdDl) || 0; const t = left(dl); if (el.textContent !== t) el.textContent = t; if (Date.now() > dl) due = true; }
    if (due) rgcPaint();
  }
  /* after each drawing of the chat: a duel of the player's own whose time ran out is settled (each deadline asked about
     once), and the clocks run while one is in play */
  function after() {
    const me = myId(), now = Date.now();
    if (!me || !S.db) return;
    for (const m of rgcCh().list) {
      const u = of(m.du);
      if (!u || !live(u) || !(u.dl > 0) || now <= u.dl) continue;
      if ((m.a === me || u.b === me) && RGD.tk[m.id] !== u.dl) { RGD.tk[m.id] = u.dl; rgcCivic({ op: 'rcDuel', reg: rgcRegOf(m), id: m.id, act: 'tick' }).catch(() => {}); }
    }
    if (!iv && RGC.dock && RGC.dock.querySelector('[data-rgd-dl]')) iv = setInterval(tick, 1000);
  }
  return { card, pin, after, of, beat };
};
