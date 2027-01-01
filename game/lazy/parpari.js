/* ───────── Par Pari, the page (20 December 2026; a lazy page; docs/par-pari.md) ─────────
   The five cards of the theme chosen, each opening like a card as they are dealt, with the player's own number and
   their place in their region on it; two picked and sent to the server to Play (ppPlay) or kept as the defence in that
   theme (ppDefend); a match drawn card by card (the player's picks, theirs, a Face-off, the Lot, sudden death), the numbers
   racing up and a wax seal stamped on the winner's side; the player's group, Seals and day; and every match played
   by or against the nation, newest first (ppState), marked seen once shown (ppSeen); and the Card Studio, where the
   nation designs its cards from the pieces its groups have unlocked (ppDesign; open to look at for everyone, to keep a
   design from Vellum); the tutorial, three practice games against Ludus Magnus played here alone (ppTutor); and the
   Season I crates of Colosseum pieces, one for each group reached in Season I (G.ppc, lent by 2026-12-21-colosseum.js,
   which keeps the pieces; the crate opened is the nation's record, n.ppc, which the save holds to the ladder's c1);
   the boards (the world, the groups, the region, the alliance, the theme of the day, the themes, the Regional Cup and the Hall of
   Champions: records ppBoard/… and ppHall/… the server rebuilds, read here as they are opened), the places the server
   counts (ppState with pos), the record page (all seasons: attacks, defences, every card, the nemesis), what the
   defence hand did while the player was away, and why a match ended as it did; and the themes (docs/par-pari.md ›
   Themes): four offered before each match (the theme of the day, the region's home ground, the Lot's, the middle way's), turned over at
   Find a match, the hand of the one chosen with each card's name in it, the defence chosen for each theme, the theme
   of the day's board and each theme's, and each theme's results and laurels on the record page; and the ladders
   (docs/par-pari.md › Ladders): each group's whole ranking this season, read a page at a time (ppRank), opened at the
   player's own row, with a Challenge on every nation of its own ladder that may be met, which sends that nation to
   ppPlay (foe) once a theme and two cards are chosen; and the draw (docs/par-pari.md › Who you meet): Find a match
   draws five nations of the player's group, face down (ppFind), and the Lot turns one over, the nation of the next
   match, its card shown before the theme is chosen; one free swap turns another one over in its place (ppSwap).
   The game fetches it when the page is first drawn (VIEWS_EXT.parpari, 2026-12-20-par-pari.js), with the rules
   (ppcore, generated from functions/parpari-core.js). G is what the game lends (LZ_API.parpari); PRP is the page's
   state, kept in the game. The page's clicks come through on(e, el) (data-prp). CSS prefix prp-
   (game/parts/css/2026-12-20-par-pari.css), prt- for the themes (2026-12-22-par-pari-themes.css), prl- for the ladders (2026-12-23-par-pari-ladders.css),
   prd- for the draw (2026-12-24-par-pari-draw.css), prp-pot for the Pot (2026-12-28-par-pari-pot.css), prm- for the
   middle way (docs/par-pari.md › The middle; 2026-12-30-par-pari-middle.css). */
(window.EdictumLazy || (window.EdictumLazy = {})).parpari = function (G) {
  'use strict';
  const { S, PRP, REG, UI_D, lang, esc, ordinal, regName, rel, fmtDate, render, toast, cbCall, alErrText, lzMod, nations, findNation, obs, flagOf, flagOfKey, prest } = G;
  const core = () => lzMod('ppcore');
  /* ── the themes (docs/par-pari.md › Themes): each one's emblem, drawn in lines of currentColor ── */
  const TH_ICON = {
    treasury: '<ellipse cx="9" cy="6.8" rx="6" ry="2.2"/><path d="M3 6.8v4c0 1.2 2.7 2.2 6 2.2s6-1 6-2.2v-4"/><path d="M3 10.8v4c0 1.2 2.7 2.2 6 2.2"/><ellipse cx="15.5" cy="14.8" rx="5.5" ry="2"/><path d="M10 14.8v3.6c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2v-3.6"/>',
    forum: '<path d="M5 11h14l-1.5 9h-11z"/><path d="M3.8 11h16.4"/><path d="M9.6 3.2l5 1-1.1 5.6-5-1z"/><path d="M9 15.5h6"/>',
    legion: '<path d="M12 6.2v15.6"/><path d="M12 5.2c-2.5-2-6-2.4-9-1.2 2 1 3.4 2.6 4.2 4.7h9.6c.8-2.1 2.2-3.7 4.2-4.7-3-1.2-6.5-.8-9 1.2z"/><rect x="8" y="11" width="8" height="5" rx=".6"/>',
    academy: '<path d="M5 4.6h10v15.6H5z"/><path d="M3.4 4.6h3.2M3.4 20.2h3.2M13.4 4.6h3.2M13.4 20.2h3.2"/><path d="M7.6 9h4.8M7.6 12h4.8M7.6 15h3"/><path d="M14.4 21.2l7-11"/>',
    tour: '<path d="M2.5 15.5h19l-3 4.6h-13z"/><path d="M12 3v12.5"/><path d="M6 5.5c4-1 8-1 12 0-1 3-1 5 0 8-4-1-8-1-12 0 1-3 1-5 0-8z"/>',
    temple: '<path d="M2.5 9L12 3.5 21.5 9z"/><path d="M3 9.6h18M5 10.2v8M9.7 10.2v8M14.3 10.2v8M19 10.2v8M2.6 18.6h18.8M2 21.2h20"/>',
    games: '<path d="M2.5 9.6c3-2 16-2 19 0v10.8h-19z"/><path d="M2.5 14.6h19"/><path d="M5 20.4V18a1 1 0 0 1 2 0v2.4M9 20.4V18a1 1 0 0 1 2 0v2.4M13 20.4V18a1 1 0 0 1 2 0v2.4M17 20.4V18a1 1 0 0 1 2 0v2.4M5 14.6v-2a1 1 0 0 1 2 0v2M9 14.6v-2a1 1 0 0 1 2 0v2M13 14.6v-2a1 1 0 0 1 2 0v2M17 14.6v-2a1 1 0 0 1 2 0v2"/>',
    green: '<path d="M4 20.4C9 15 14 9 20.2 3.8"/><path d="M8 16.2c-2.5-.5-4-2-4.5-4 2.5.3 4 1.8 4.5 4zM11 12.8c-.5-2.4.2-4.4 1.8-5.8.6 2.4-.1 4.4-1.8 5.8zM12.6 13.6c2.4-.6 4.5 0 5.9 1.6-2.4.7-4.5.1-5.9-1.6zM15.6 9.6c-.4-2.2.3-4 1.8-5.2.4 2.2-.3 4-1.8 5.2z"/>',
    law: '<path d="M9 5.2v15.6M12 4.2v16.6M15 5.2v15.6"/><path d="M7.5 8.5h9M7.5 17.5h9"/><path d="M15.6 6.5h2.4c1-2.4 3-3.4 4.5-3-1 1.6-1 3.4 0 5-1.5.4-3.5-.6-4.5-2"/>',
    plague: '<path d="M12 2.6v18.8"/><path d="M15 5.6c2 1.6.5 3.4-3 4s-4.5 2.6-1 3.4 4 2.8.6 3.6-2.6 2.4.4 3"/><circle cx="15.6" cy="4.8" r="1.2"/>',
    court: '<path d="M3.5 18L2.5 7.5l5 4 4.5-6.5 4.5 6.5 5-4-1 10.5z"/><path d="M3.5 20.6h17"/><circle cx="12" cy="14.2" r="1.3"/>',
    market: '<path d="M9 3.4h6M10 3.4V6c-4 1.5-5.5 5-5 8.5.5 3.5 3.5 6 7 6s6.5-2.5 7-6c.5-3.5-1-7-5-8.5V3.4"/><path d="M8.6 7c-3 0-3.5 3-1.5 4.5M15.4 7c3 0 3.5 3 1.5 4.5"/><path d="M6.6 13h10.8"/>',
    saturnalia: '<path d="M5 18c0-7 3-13 7-13s7 6 7 13z"/><path d="M3.4 18.6h17.2"/><path d="M8 11c2 .8 6 .8 8 0"/><circle cx="12" cy="3.6" r="1.1"/>',
    golden: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    dark: '<circle cx="12" cy="12" r="6.4" fill="currentColor"/><circle cx="12" cy="12" r="9.4" stroke-dasharray="1.4 2.2"/>',
    mean: '<path d="M12 5.4v14.4M7.6 20.4h8.8M4 7.6h16"/><circle cx="12" cy="3.9" r="1.5"/><path d="M4 7.6l-2.3 6h4.6zM20 7.6l-2.3 6h4.6z"/><path d="M1.7 13.6a2.3 2.3 0 0 0 4.6 0M17.7 13.6a2.3 2.3 0 0 0 4.6 0"/>',
    fence: '<path d="M3 20.6V9.4l2-2.6 2 2.6v11.2zM10 20.6V9.4l2-2.6 2 2.6v11.2zM17 20.6V9.4l2-2.6 2 2.6v11.2z"/><path d="M1.4 12.4H3M7 12.4h3M14 12.4h3M21 12.4h1.6M1.4 17H3M7 17h3M14 17h3M21 17h1.6"/>',
    subura: '<path d="M3 20.8V9.4h7.6v11.4M10.6 20.8V4.2h10.2v16.6M1.8 20.8h20.4"/><path d="M2 9.4l4.8-3 3.8 2.4M9.6 4.2h12.2"/><path d="M5.4 12.4h2.6M13.4 7.6h1.6M17 7.6h1.6M13.4 11.4h1.6M17 11.4h1.6M14.2 20.8v-5h3v5M5.6 20.8v-4h2.4v4"/>'
  };
  const thOf = (P, k) => P && P.PP_THEME && typeof k === 'string' ? P.PP_THEME[k] || null : null;
  const thStyle = (T, more) => T ? ` style="--prt-a:${T.tone[0]};--prt-b:${T.tone[1]}${more ? ';' + more : ''}"` : '';
  const thIcon = k => `<svg class="prt-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${TH_ICON[k] || ''}</g></svg>`;
  const WHY = { day: 'Theme of the day', home: 'Your home ground', lot: 'Drawn by the Lot', mid: 'The middle way' };
  /* which number takes a card, in a sign and in words: the higher, the lower, or on a Middle card (docs/par-pari.md › The
     middle) the one nearest the middle */
  const ruleOf = (P, c) => c.mid ? { a: '◆', t: 'Middle wins', f: `Nearest to ${P.PP.MIDDLE} takes it`, s: `◆ nearest to ${P.PP.MIDDLE}`, l: `the number nearest to ${P.PP.MIDDLE} wins` }
    : c.up ? { a: '▲', t: 'Higher wins', s: '▲ higher wins', l: 'the higher number wins' } : { a: '▼', t: 'Lower wins', s: '▼ lower wins', l: 'the lower number wins' };
  /* a Middle card's target line: 0 to 100 with the middle marked, and on it each number (at: [{v, cls}]); a number on the
     middle is a bullseye, a gold target in place of its mark */
  const BULL = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="9" fill="#d4a017" stroke="#5f4300" stroke-width="1.2"/><circle cx="10" cy="10" r="5.9" fill="#fff7d6" stroke="#5f4300" stroke-width=".9"/><circle cx="10" cy="10" r="2.7" fill="#b3261e" stroke="#5f4300" stroke-width=".9"/></svg>';
  const isBull = (P, v) => P.ppOff(v) === 0;
  const target = (P, at) => `<span class="prm-line" aria-hidden="true"><span class="prm-mid"></span>${at.map(x => `<span class="prm-at${x.cls ? ' ' + x.cls : ''}${isBull(P, x.v) ? ' bull' : ''}" style="left:${Math.max(0, Math.min(100, num(x.v)))}%">${isBull(P, x.v) ? BULL : ''}</span>`).join('')}</span>`;
  /* how far a number is from the middle, in words */
  const offTxt = (P, v) => isBull(P, v) ? 'Bullseye' : `${num(P.ppOff(v))} from ${P.PP.MIDDLE}`;
  /* the theme of the hand on show: the defence being chosen, the theme chosen, or before Par Pari opens the first day's */
  const handTh = st => PRP.defTh || PRP.th || (st && !st.open ? st.day || '' : '');
  const handOf = (P, k) => (P && P.ppThemeCards(k)) || [];
  /* a hand with a Middle card is taller: the target line needs the room */
  const midCls = (P, k) => handOf(P, k).some(id => P.ppCard(id).mid) ? ' prm-hand' : '';
  /* a theme's defence: the two cards chosen for it, or the two strongest (auto) */
  function defOf(P, st, k) {
    const f = st && st.def && st.def.f && typeof st.def.f === 'object' ? st.def.f[k] : null;
    /* old: a defence chosen before the theme's cards changed, set aside by the server (functions/parpari.js favOf) */
    const old = !!(st && st.def && Array.isArray(st.def.old) && st.def.old.includes(k));
    return Array.isArray(f) && f.length === 2 ? { p: f, auto: false } : { p: P.ppAuto(handOf(P, k), myNums(P)), auto: true, old };
  }
  /* the laurel a theme's wins have earned (1 bronze, 2 silver, 3 gold) */
  const LAU_N = ['', 'bronze', 'silver', 'gold'];
  const laurel = m => m ? `<span class="prt-lau prt-l${m}" role="img" aria-label="${esc(LAU_N[m][0].toUpperCase() + LAU_N[m].slice(1))} laurel" title="${esc(LAU_N[m][0].toUpperCase() + LAU_N[m].slice(1))} laurel"><svg viewBox="0 0 24 24">${WREATH}</svg></span>` : '';
  const STALE = 60000, STEP_MS = 1150, RACE_MS = 650, POS_MS = 10 * 60000, BD_MS = 2 * 60000;
  if (!PRP.bd) PRP.bd = {};
  if (!PRP.lad) PRP.lad = {};
  const LAD_MS = 60000;
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const utcDay = t => { const d = new Date(t); return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
  const roman = k => { let n = Math.max(0, Math.floor(k) || 0), out = ''; for (const [v, r] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { out += r; n -= v; } return out; };
  const num = v => (Math.round((+v || 0) * 10) / 10).toFixed(1);
  /* a card's number with its unit: a figure's % (docs/par-pari.md › The figures); the stats have none */
  const unitOf = (P, st) => (P && P.PP_UNIT && P.PP_UNIT[st]) || '';
  const numU = (P, st, v) => num(v) + unitOf(P, st);
  /* the player's own numbers on the whole deck: the stats, and the figures as the server reads them (st.fig), or as
     worked out here until it has said */
  function myNums(P) {
    const st = PRP.st, base = P.ppNums ? P.ppNums(S.nation, null, Date.now()) : S.nation.s;
    return st && st.fig && typeof st.fig === 'object' ? { ...base, ...st.fig } : base;
  }
  const signed = d => (d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(d);
  const reduced = () => { try { const d = document.documentElement; return (!!d && !!d.dataset && d.dataset.motion === 'reduce') || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
  const SEAL0 = '<span class="prp-seal" aria-hidden="true"><svg viewBox="0 0 40 40" width="30" height="30"><path d="M20 2.5l3.2 3 4.3-.9 1.6 4.1 4.2 1.4-.4 4.4 3.3 2.9-2.2 3.8 1.6 4.1-3.7 2.4-.3 4.4-4.4.3-2.4 3.7-4.1-1.6L20 37.5l-3-3.3-4.3.9-1.6-4.1-4.2-1.4.4-4.4L4 22.3l2.2-3.8-1.6-4.1 3.7-2.4.3-4.4 4.4-.3 2.4-3.7 4.1 1.6z" fill="#9b1c1c"/><circle cx="20" cy="20" r="10.5" fill="none" stroke="#f4d9c6" stroke-width="1.3" opacity=".75"/><text x="20" y="24.3" text-anchor="middle" font-family="Georgia,serif" font-size="11.5" font-weight="700" fill="#f8e7da">PP</text></svg></span>';
  const BACK0 = G.back0 || '';

  /* a nation's design (the Card Studio): its seal, its card back with the sheen of its finish, its face's classes */
  const sealOf = (P, cd) => P ? `<span class="prp-seal" aria-hidden="true">${P.ppSealSvg(P.ppCd(cd, P.PP_CD_ALL).s, 30)}</span>` : SEAL0;
  const backOf = (P, cd, nm) => P ? P.ppBackSvg(P.ppCd(cd, P.PP_CD_ALL), nm) + '<span class="prp-sheen"></span>' : BACK0;
  const faceCls = (P, cd) => { const c = P ? P.ppCd(cd, P.PP_CD_ALL) : { f: 'plain', x: 'matte' }; return ` prp-fr-${c.f} prp-fx-${c.x}`; };
  const myCd = (P, st) => P && st && st.me ? P.ppCd(st.me.cd, P.ppStudioLv(st.me)) : null;
  const miniOf = (P, cd, nm) => P ? `<span class="prp-mini prp-fx-${P.ppCd(cd, P.PP_CD_ALL).x}">${backOf(P, cd, nm)}</span>` : '';
  /* the Victor's laurel (a side with v: it reached Porphyry in Season I, the server's word), beside its name */
  const q1 = v => Math.round(v * 10) / 10;
  /* the laurel: the Par Pari chat's own (PP_CHAT_LAUREL), two stems and three leaves a side, in currentColor */
  const WREATH = '<path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" d="M12 21c-4.5-1.5-7.5-5.5-7.5-11M12 21c4.5-1.5 7.5-5.5 7.5-11"/>'
    + '<path fill="currentColor" d="M5 7.5c1.6.2 2.6 1.3 2.6 2.9C6 10.2 5 9.1 5 7.5zM4.5 12c1.6.1 2.7 1.1 2.8 2.7-1.6-.1-2.7-1.1-2.8-2.7zM6.4 16.2c1.6-.2 2.8.6 3.2 2.1-1.6.2-2.8-.6-3.2-2.1zM19 7.5c-1.6.2-2.6 1.3-2.6 2.9 1.6-.2 2.6-1.3 2.6-2.9zM19.5 12c-1.6.1-2.7 1.1-2.8 2.7 1.6-.1 2.7-1.1 2.8-2.7zM17.6 16.2c-1.6-.2-2.8.6-3.2 2.1 1.6.2 2.8-.6 3.2-2.1z"/>';
  const LAUREL = `<span class="prc-laurel" role="img" aria-label="Victor of the First Games" title="Victor of the First Games"><svg viewBox="0 0 24 24">${WREATH}</svg></span>`;
  /* the wooden sword (a side with pf: it reached Porphyry in the preseason), the Par Pari chat's own (PP_CHAT_SWORD); and
     every mark beside a name, for whoever has them. The olive wreath (oc: it reached Porphyry in Season II) is the game's
     own drawing, lent with the ranks' rewards (PRO_OLIVE) */
  const SWORD_D = 'M13.1,3.2C14.9,3.5 16.6,5 17,6.6L10.3,15.5L6.9,12.9ZM5.1,11.9L12.3,17.3L11.1,18.9L3.9,13.5ZM6.8,16.1L9.2,17.9L6.4,21.6A1.7,1.7 0 0 1 4,19.8Z';
  const SWORD = `<span class="pru-sw" role="img" aria-label="First through the Gate: Porphyry in the preseason" title="First through the Gate: Porphyry in the preseason"><svg viewBox="0 0 24 24"><path fill="currentColor" d="${SWORD_D}"/></svg></span>`;
  const OLIVE = () => `<span class="pro-ol" role="img" aria-label="The olive wreath: Porphyry in Season II" title="The olive wreath: Porphyry in Season II">${(G.rungs && G.rungs.olive) || ''}</span>`;
  /* the same three in gold, for who has the season's last Club reward (cg, the server's word: 1 the sword, 2 the laurel, 4 the olive) */
  const gilt = (h, bit, x, k) => { const g = x && +x.cg & bit && typeof G.gold === 'function' ? G.gold(k) : ''; return g ? h.replace('class="', 'class="pcl-gm ').replace(/<svg[^]*<\/svg>/, g) : h; };
  const marks = x => (x && x.v ? gilt(LAUREL, 2, x, 'laurel') : '') + (x && x.pf ? gilt(SWORD, 1, x, 'sword') : '') + (x && x.oc ? gilt(OLIVE(), 4, x, 'olive') : '');

  /* ── the page's words in French and Spanish, added to the game's dictionary (UI_D) when the page arrives ── */
  let worded = false;
  function words(P) {
    if (worded || !UI_D) return; worded = true;
    const l = lang(); if (l !== 'fr' && l !== 'es') return;
    const fr = l === 'fr', D = {};
    const MOST = fr
      ? { civil: 'Les plus libéraux', econ: 'Les plus libre-échangistes', pol: 'Les plus démocratiques', wealth: 'Les citoyens les plus riches', equal: 'Les revenus les plus égaux', health: 'Les citoyens en meilleure santé', edu: 'Les citoyens les plus instruits', safety: 'Les rues les plus sûres', crime: 'La criminalité la plus forte', env: 'Les nations les plus vertes', relig: 'Les plus pieux', cons: 'Les plus conservateurs', happy: 'Les citoyens les plus joyeux', mil: 'Les plus militaristes', corrupt: 'Les gouvernements les plus corrompus', tax: 'Les impôts les plus élevés', culture: 'Les plus cultivés', tour: 'Les destinations les plus touristiques', sci: 'Les plus avancés', weird: 'Les plus étranges' }
      : { civil: 'Los más liberales', econ: 'Los más librecambistas', pol: 'Los más democráticos', wealth: 'Los ciudadanos más ricos', equal: 'Los ingresos más igualitarios', health: 'Los ciudadanos más sanos', edu: 'Los ciudadanos más instruidos', safety: 'Las calles más seguras', crime: 'La delincuencia más alta', env: 'Las naciones más verdes', relig: 'Los más devotos', cons: 'Los más conservadores', happy: 'Los ciudadanos más alegres', mil: 'Los más militaristas', corrupt: 'Los gobiernos más corruptos', tax: 'Los impuestos más altos', culture: 'Los más cultos', tour: 'Los destinos más turísticos', sci: 'Los más avanzados', weird: 'Los más raros' };
    const LEAST = fr
      ? { civil: 'Le moins de libertés civiles', econ: 'Les plus étatisés', pol: 'Les moins démocratiques', wealth: 'Les citoyens les plus pauvres', equal: 'Les revenus les plus inégaux', health: 'Les citoyens les plus malades', edu: 'Les moins instruits', safety: 'Les rues les plus dangereuses', crime: 'La criminalité la plus faible', env: 'Les plus pollueurs', relig: 'Les plus laïques', cons: 'Les plus progressistes', happy: 'Les citoyens les plus moroses', mil: 'Les plus pacifistes', corrupt: 'Les gouvernements les plus intègres', tax: 'Les impôts les plus bas', culture: 'Les moins cultivés', tour: 'Le moins de touristes', sci: 'Les moins avancés', weird: 'Les plus ordinaires' }
      : { civil: 'Menos derechos civiles', econ: 'Los más estatistas', pol: 'Los menos democráticos', wealth: 'Los ciudadanos más pobres', equal: 'Los ingresos más desiguales', health: 'Los ciudadanos más enfermos', edu: 'Los menos instruidos', safety: 'Las calles más peligrosas', crime: 'La delincuencia más baja', env: 'Los más contaminantes', relig: 'Los más laicos', cons: 'Los más progresistas', happy: 'Los ciudadanos más tristes', mil: 'Los más pacifistas', corrupt: 'Los gobiernos más limpios', tax: 'Los impuestos más bajos', culture: 'Los menos cultos', tour: 'Los menos turísticos', sci: 'Los menos avanzados', weird: 'Los más corrientes' };
    /* the Middle face (docs/par-pari.md › The middle) */
    const MIDL = fr
      ? { civil: 'Ni libres ni enchaînés', econ: 'Les économies les plus mixtes', pol: 'À moitié démocratiques', wealth: 'Ni riches ni pauvres', equal: 'Des revenus dans la moyenne', health: 'Une santé moyenne', edu: 'Des notes moyennes', safety: 'Des rues plutôt sûres', crime: 'Une criminalité moyenne', env: 'À moitié verts', relig: 'Modérément pieux', cons: 'Au milieu du chemin', happy: 'Ni gais ni tristes', mil: 'Modérément armés', corrupt: 'Une corruption moyenne', tax: 'Des impôts moyens', culture: 'Une culture moyenne', tour: 'Quelques touristes', sci: 'Ni en avance ni en retard', weird: 'Moyennement étranges' }
      : { civil: 'Ni libres ni encadenados', econ: 'Las economías más mixtas', pol: 'Medio democráticos', wealth: 'Ni ricos ni pobres', equal: 'Ingresos del montón', health: 'Una salud regular', edu: 'Notas del montón', safety: 'Calles bastante seguras', crime: 'Una delincuencia media', env: 'Medio verdes', relig: 'Moderadamente devotos', cons: 'En mitad del camino', happy: 'Ni alegres ni tristes', mil: 'Moderadamente armados', corrupt: 'Una corrupción media', tax: 'Impuestos medios', culture: 'Una cultura media', tour: 'Unos cuantos turistas', sci: 'Ni adelantados ni atrasados', weird: 'Medianamente raros' };
    for (const s of P.PP_STATS) { D[P.PP_MOST[s]] = MOST[s]; D[P.PP_LEAST[s]] = LEAST[s]; D[P.PP_MID[s]] = MIDL[s]; }
    Object.assign(D, fr
      ? { 'The Golden Mean': 'Le Juste Milieu', 'Nothing in excess.': 'Rien de trop.', 'Comfortably Off': 'De quoi vivre à l’aise', 'Temple on Feast Days': 'Le temple aux jours de fête', 'Old Ways, New Sandals': 'Vieilles coutumes, sandales neuves', 'A Fair Share': 'Une juste part', 'Cannot Complain': 'On ne se plaint pas',
        'The Fence': 'Entre deux chaises', 'On the one hand…': 'D’un côté…', 'Half State, Half Market': 'Moitié État, moitié marché', 'A Foot in Both Camps': 'Un pied dans chaque camp', 'One Spear Between Two': 'Une lance pour deux', 'A Vote Now and Then': 'Un vote de temps en temps', 'Neither High nor Low': 'Ni hauts ni bas',
        'The Subura': 'Subure', 'An ordinary street in Rome.': 'Une rue ordinaire de Rome.', 'Rent Paid, Just': 'Le loyer payé, tout juste', 'Taxes Grumbled At': 'On râle contre les impôts', 'Nothing to See Here': 'Rien à voir ici', 'Merriest Taverns': 'Les tavernes les plus gaies', 'Lightest Fingers': 'Les doigts les plus agiles',
        'The middle way': 'La voie du milieu', 'Middle wins': 'Le milieu gagne', 'Nearest to 50 takes it': 'Le plus proche de 50 l’emporte', 'Bullseye': 'En plein dans le mille', 'Most average': 'Les plus moyennes', 'The Most Average Nation in the World': 'La nation la plus moyenne du monde', '% average': ' % moyenne' }
      : { 'The Golden Mean': 'El Justo Medio', 'Nothing in excess.': 'Nada en exceso.', 'Comfortably Off': 'Con lo justo y algo más', 'Temple on Feast Days': 'Al templo en días de fiesta', 'Old Ways, New Sandals': 'Costumbres viejas, sandalias nuevas', 'A Fair Share': 'Una parte justa', 'Cannot Complain': 'No nos quejamos',
        'The Fence': 'Entre dos aguas', 'On the one hand…': 'Por un lado…', 'Half State, Half Market': 'Mitad Estado, mitad mercado', 'A Foot in Both Camps': 'Un pie en cada bando', 'One Spear Between Two': 'Una lanza para dos', 'A Vote Now and Then': 'Un voto de vez en cuando', 'Neither High nor Low': 'Ni altos ni bajos',
        'The Subura': 'La Subura', 'An ordinary street in Rome.': 'Una calle cualquiera de Roma.', 'Rent Paid, Just': 'El alquiler pagado, por poco', 'Taxes Grumbled At': 'Quejas por los impuestos', 'Nothing to See Here': 'Nada que ver aquí', 'Merriest Taverns': 'Las tabernas más alegres', 'Lightest Fingers': 'Los dedos más ligeros',
        'The middle way': 'La vía del medio', 'Middle wins': 'Gana el medio', 'Nearest to 50 takes it': 'Se la lleva el más cercano a 50', 'Bullseye': 'En el blanco', 'Most average': 'Las más normales', 'The Most Average Nation in the World': 'La nación más normal del mundo', '% average': '% normal' });
    /* the figures' cards (docs/par-pari.md › The figures): their names, faces and names in the themes */
    Object.assign(D, fr
      ? { 'Government Approval': 'Popularité du gouvernement', 'Public Debt': 'Dette publique', 'Inflation': 'Inflation', 'Unemployment': 'Chômage', 'Rule of Law': 'État de droit', 'Currency Prestige': 'Prestige de la monnaie',
        'Most Popular Governments': 'Les gouvernements les plus populaires', 'Least Popular Governments': 'Les gouvernements les moins populaires', 'Deepest in Debt': 'Les plus endettés', 'Least Indebted': 'Les moins endettés',
        'Highest Inflation': 'L’inflation la plus forte', 'Most Stable Prices': 'Les prix les plus stables', 'Most Jobless': 'Le plus de chômeurs', 'Fullest Employment': 'Le plein emploi',
        'Strongest Rule of Law': 'L’État de droit le plus solide', 'Most Lawless': 'Les plus anarchiques', 'Strongest Currencies': 'Les monnaies les plus fortes', 'Weakest Currencies': 'Les monnaies les plus faibles',
        'Soundest Coin': 'La monnaie la plus sûre', 'Most Popular Consuls': 'Les consuls les plus populaires', 'Games on Credit': 'Des jeux à crédit', 'Fairest Courts': 'Les tribunaux les plus justes',
        'Shuttered Workshops': 'Des ateliers fermés', 'Dearest Prices': 'Les prix les plus chers', 'Cards changed: choose again': 'Cartes changées : à choisir de nouveau',
        'The cards of this theme have changed: your defence plays its two strongest until you choose it again.': 'Les cartes de ce thème ont changé : votre défense joue ses deux plus fortes jusqu’à ce que vous la choisissiez de nouveau.' }
      : { 'Government Approval': 'Aprobación del gobierno', 'Public Debt': 'Deuda pública', 'Inflation': 'Inflación', 'Unemployment': 'Desempleo', 'Rule of Law': 'Estado de derecho', 'Currency Prestige': 'Prestigio de la moneda',
        'Most Popular Governments': 'Los gobiernos más populares', 'Least Popular Governments': 'Los gobiernos menos populares', 'Deepest in Debt': 'Los más endeudados', 'Least Indebted': 'Los menos endeudados',
        'Highest Inflation': 'La inflación más alta', 'Most Stable Prices': 'Los precios más estables', 'Most Jobless': 'Más desempleados', 'Fullest Employment': 'El pleno empleo',
        'Strongest Rule of Law': 'El Estado de derecho más sólido', 'Most Lawless': 'Los más sin ley', 'Strongest Currencies': 'Las monedas más fuertes', 'Weakest Currencies': 'Las monedas más débiles',
        'Soundest Coin': 'La moneda más sólida', 'Most Popular Consuls': 'Los cónsules más populares', 'Games on Credit': 'Juegos a crédito', 'Fairest Courts': 'Los tribunales más justos',
        'Shuttered Workshops': 'Talleres cerrados', 'Dearest Prices': 'Los precios más caros', 'Cards changed: choose again': 'Cartas cambiadas: elige de nuevo',
        'The cards of this theme have changed: your defence plays its two strongest until you choose it again.': 'Las cartas de este tema han cambiado: tu defensa juega sus dos más fuertes hasta que la elijas de nuevo.' });
    const GR = fr ? ['Papier', 'Parchemin', 'Vélin', 'Bronze', 'Marbre', 'Lapis', 'Or', 'Porphyre'] : ['Papel', 'Pergamino', 'Vitela', 'Bronce', 'Mármol', 'Lapislázuli', 'Oro', 'Pórfido'];
    P.PP_GROUPS.forEach((k, i) => { D[P.PP_GROUP_NAME[k]] = GR[i]; });
    const UI = fr
      ? { 'Tutorial': 'Tutoriel', 'Start the tutorial': 'Commencer le tutoriel', 'Go on with the tutorial': 'Reprendre le tutoriel', 'Not now': 'Pas maintenant', 'New to Par Pari?': 'Nouveau à Par Pari ?', 'Leave the tutorial': 'Quitter le tutoriel', 'Play the practice match': 'Jouer le match d’entraînement', 'Play it again': 'Rejouer', 'Next practice game': 'Entraînement suivant', 'Finish the tutorial': 'Terminer le tutoriel', 'Play a ranked match': 'Jouer un match classé', 'Practice again': 'S’entraîner encore', 'Lay your strengths': 'Jouez vos forces', 'Their defence hand': 'Leur main de défense', 'On your own': 'Seul', 'You know the ropes': 'Vous connaissez les ficelles', 'The Magister': 'Le Magister', 'A training school': 'Une école d’entraînement', 'Marked by the Magister': 'Marquée par le Magister', 'Ludus Magnus lays this': 'Ludus Magnus la joue', 'Pick two cards.': 'Choisissez deux cartes.', 'Card Studio': 'Atelier des cartes', 'Back': 'Dos', 'Colours': 'Couleurs', 'Emblem': 'Emblème', 'Frame': 'Cadre', 'Seal': 'Sceau', 'Finish': 'Finition', 'Save my cards': 'Enregistrer mes cartes', 'Back to Par Pari': 'Retour à Par Pari', 'Classic look': 'Aspect classique', 'Unlocks by group': 'Déblocages par groupe', 'Preseason': 'Présaison', 'Play': 'Jouer', 'Defend with these': 'Défendre avec celles-ci', 'Skip': 'Passer', 'Your pick': 'Votre carte', 'Their pick': 'Leur carte', 'Face-off': 'Face-à-face', 'The Lot': 'Le Sort', 'Sudden death': 'Mort subite', 'Yours': 'À vous', 'Theirs': 'À eux', 'Level: nobody': 'Égalité : personne', 'How it works': 'Comment ça marche', 'Your matches': 'Vos parties', 'See the cards': 'Voir les cartes', 'Back to Par Pari': 'Retour à Par Pari', 'Won': 'Gagnées', 'Lost': 'Perdues', 'Drawn': 'Nulles', 'Run': 'Série', 'Shield': 'Bouclier', 'Today': 'Aujourd’hui', 'Seals': 'Sceaux', 'This week’s hand': 'La main de la semaine', 'Your defence': 'Votre défense', 'Higher wins': 'Le plus haut gagne', 'Lower wins': 'Le plus bas gagne', 'New': 'Nouveau', 'A draw': 'Match nul', 'Every region together': 'Toutes les régions ensemble', 'Dealing the cards…': 'Distribution des cartes…', 'Finding a nation…': 'Recherche d’une nation…', 'Saving…': 'Enregistrement…', 'You': 'Vous', 'Them': 'Eux', 'Try again': 'Réessayer', 'Show the first hand': 'Voir la première main', 'Play again with these': 'Rejouer avec celles-ci' }
      : { 'Tutorial': 'Tutorial', 'Start the tutorial': 'Empezar el tutorial', 'Go on with the tutorial': 'Seguir con el tutorial', 'Not now': 'Ahora no', 'New to Par Pari?': '¿Nuevo en Par Pari?', 'Leave the tutorial': 'Salir del tutorial', 'Play the practice match': 'Jugar la partida de práctica', 'Play it again': 'Jugarla otra vez', 'Next practice game': 'Siguiente práctica', 'Finish the tutorial': 'Terminar el tutorial', 'Play a ranked match': 'Jugar una partida clasificatoria', 'Practice again': 'Practicar de nuevo', 'Lay your strengths': 'Juega tus fortalezas', 'Their defence hand': 'Su mano de defensa', 'On your own': 'Por tu cuenta', 'You know the ropes': 'Ya sabes cómo va', 'The Magister': 'El Magister', 'A training school': 'Una escuela de entrenamiento', 'Marked by the Magister': 'Marcada por el Magister', 'Ludus Magnus lays this': 'Ludus Magnus la juega', 'Pick two cards.': 'Elige dos cartas.', 'Card Studio': 'Taller de cartas', 'Back': 'Reverso', 'Colours': 'Colores', 'Emblem': 'Emblema', 'Frame': 'Marco', 'Seal': 'Sello', 'Finish': 'Acabado', 'Save my cards': 'Guardar mis cartas', 'Back to Par Pari': 'Volver a Par Pari', 'Classic look': 'Aspecto clásico', 'Unlocks by group': 'Desbloqueos por grupo', 'Preseason': 'Pretemporada', 'Play': 'Jugar', 'Defend with these': 'Defender con estas', 'Skip': 'Saltar', 'Your pick': 'Tu carta', 'Their pick': 'Su carta', 'Face-off': 'Cara a cara', 'The Lot': 'La Suerte', 'Sudden death': 'Muerte súbita', 'Yours': 'Tuya', 'Theirs': 'Suya', 'Level: nobody': 'Empate: nadie', 'How it works': 'Cómo funciona', 'Your matches': 'Tus partidas', 'See the cards': 'Ver las cartas', 'Back to Par Pari': 'Volver a Par Pari', 'Won': 'Ganadas', 'Lost': 'Perdidas', 'Drawn': 'Empatadas', 'Run': 'Racha', 'Shield': 'Escudo', 'Today': 'Hoy', 'Seals': 'Sellos', 'This week’s hand': 'La mano de esta semana', 'Your defence': 'Tu defensa', 'Higher wins': 'Gana el más alto', 'Lower wins': 'Gana el más bajo', 'New': 'Nueva', 'A draw': 'Empate', 'Every region together': 'Todas las regiones juntas', 'Dealing the cards…': 'Repartiendo las cartas…', 'Finding a nation…': 'Buscando una nación…', 'Saving…': 'Guardando…', 'You': 'Tú', 'Them': 'Ellos', 'Try again': 'Intentar de nuevo', 'Show the first hand': 'Ver la primera mano', 'Play again with these': 'Jugar otra vez con estas' };
    Object.assign(D, UI);
    Object.assign(D, fr
      ? { 'Boards': 'Classements', 'Your record': 'Votre bilan', 'Your ladder': 'Votre échelle', 'Ladders': 'Échelles', 'Challenge': 'Défier', 'Challenging…': 'Défi en cours…', 'Show the nations above': 'Voir les nations au-dessus', 'Show more': 'Voir plus', 'Your place': 'Votre place', 'Cancel the challenge': 'Annuler le défi', 'Back to the ladder': 'Retour à l’échelle', 'Reading the ladder…': 'Lecture de l’échelle…', 'Your challenge': 'Votre défi', 'Your ally': 'Votre allié', 'Met today': 'Déjà rencontrée aujourd’hui', 'Away': 'Absente', 'Defended enough today': 'Assez défendu aujourd’hui', 'Not on the ladder': 'Hors de l’échelle', 'Another ladder': 'Une autre échelle', 'The world': 'Le monde', 'Your alliance': 'Votre alliance', 'The week’s cards': 'Les cartes de la semaine', 'Regional Cup': 'Coupe régionale', 'Hall of Champions': 'Panthéon des champions', 'While you were away': 'Pendant votre absence', 'First win': 'Première victoire', 'Nemesis': 'Némésis', 'Best card': 'Meilleure carte', 'Worst card': 'Pire carte', 'Longest run': 'Plus longue série', 'Attacks': 'Attaques', 'Defences': 'Défenses', 'Played': 'Jouées', 'Win rate': 'Taux de victoire', 'Every card you have played': 'Toutes les cartes jouées', 'The nations you met most': 'Les nations les plus rencontrées', 'All seasons': 'Toutes les saisons', 'This season': 'Cette saison', 'Card': 'Carte', 'Taken': 'Prises', 'Level': 'Égalité', 'Your picks': 'Vos choix', 'Region': 'Région', 'Won': 'Gagnées', 'Share': 'Part', 'Last week': 'La semaine dernière', 'Champions of each region': 'Champions de chaque région', 'Weekly Cup winners': 'Vainqueurs de la Coupe', 'Reading the board…': 'Lecture du classement…', 'Achievements': 'Succès', 'Closest to earning': 'Les plus proches' }
      : { 'Boards': 'Clasificaciones', 'Your record': 'Tu historial', 'Your ladder': 'Tu escalafón', 'Ladders': 'Escalafones', 'Challenge': 'Desafiar', 'Challenging…': 'Desafiando…', 'Show the nations above': 'Ver las naciones de arriba', 'Show more': 'Ver más', 'Your place': 'Tu puesto', 'Cancel the challenge': 'Cancelar el desafío', 'Back to the ladder': 'Volver al escalafón', 'Reading the ladder…': 'Leyendo el escalafón…', 'Your challenge': 'Tu desafío', 'Your ally': 'Tu aliado', 'Met today': 'Ya enfrentada hoy', 'Away': 'Ausente', 'Defended enough today': 'Ya defendió bastante hoy', 'Not on the ladder': 'Fuera del escalafón', 'Another ladder': 'Otro escalafón', 'The world': 'El mundo', 'Your alliance': 'Tu alianza', 'The week’s cards': 'Las cartas de la semana', 'Regional Cup': 'Copa regional', 'Hall of Champions': 'Salón de los campeones', 'While you were away': 'Mientras no estabas', 'First win': 'Primera victoria', 'Nemesis': 'Némesis', 'Best card': 'Mejor carta', 'Worst card': 'Peor carta', 'Longest run': 'Racha más larga', 'Attacks': 'Ataques', 'Defences': 'Defensas', 'Played': 'Jugadas', 'Win rate': 'Porcentaje de victorias', 'Every card you have played': 'Todas las cartas jugadas', 'The nations you met most': 'Las naciones más enfrentadas', 'All seasons': 'Todas las temporadas', 'This season': 'Esta temporada', 'Card': 'Carta', 'Taken': 'Ganadas', 'Level': 'Empate', 'Your picks': 'Tus elecciones', 'Region': 'Región', 'Won': 'Ganadas', 'Share': 'Porcentaje', 'Last week': 'La semana pasada', 'Champions of each region': 'Campeones de cada región', 'Weekly Cup winners': 'Ganadores de la Copa', 'Reading the board…': 'Leyendo la clasificación…', 'Achievements': 'Logros', 'Closest to earning': 'Los más cercanos' });
    Object.assign(D, fr ? { 'The Porphyry awards': 'Les récompenses de Porphyre', 'A free pack from the Shop': 'Un pack gratuit de la Boutique', 'Your award is waiting.': 'Votre récompense vous attend.', 'Choose my free pack': 'Choisir mon pack gratuit' }
      : { 'The Porphyry awards': 'Los premios de Pórfido', 'A free pack from the Shop': 'Un paquete gratis de la Tienda', 'Your award is waiting.': 'Tu premio te espera.', 'Choose my free pack': 'Elegir mi paquete gratis' });
    /* friendly matches and the revenge (docs/par-pari.md › Friendly matches, › Revenge) */
    Object.assign(D, fr
      ? { 'Friendly': 'Amical', 'Friendly match': 'Match amical', 'A friendly match': 'Un match amical', 'Recent friendly': 'Match amical récent', 'Another friendly': 'Encore un match amical', 'Play the friendly': 'Jouer le match amical', 'Cancel the friendly': 'Annuler le match amical', 'no Seals': 'sans Sceaux',
        'Choose a theme': 'Choisissez un thème', 'A friendly match may be played in any of the twelve themes: you lay two of its five cards.': 'Un match amical se joue dans l’un des douze thèmes : vous posez deux de ses cinq cartes.',
        'A friendly match: no Seals, and neither nation’s record changes': 'Match amical : aucun Sceau, et le bilan des deux nations ne change pas',
        'Revenge': 'Revanche', 'Take revenge': 'Prendre sa revanche', 'Your revenge': 'Votre revanche', 'Older losses': 'Défaites plus anciennes', 'Show older losses': 'Voir les défaites plus anciennes', 'Looking…': 'Recherche…', 'Cancel the revenge': 'Annuler la revanche', 'Choose the theme of your revenge: you lay two of its five cards.': 'Choisissez le thème de votre revanche : vous posez deux de ses cinq cartes.' }
      : { 'Friendly': 'Amistoso', 'Friendly match': 'Partido amistoso', 'A friendly match': 'Un partido amistoso', 'Recent friendly': 'Amistoso reciente', 'Another friendly': 'Otro amistoso', 'Play the friendly': 'Jugar el amistoso', 'Cancel the friendly': 'Cancelar el amistoso', 'no Seals': 'sin Sellos',
        'Choose a theme': 'Elige un tema', 'A friendly match may be played in any of the twelve themes: you lay two of its five cards.': 'Un amistoso se juega en cualquiera de los doce temas: pones dos de sus cinco cartas.',
        'A friendly match: no Seals, and neither nation’s record changes': 'Partido amistoso: sin Sellos, y el historial de ninguna de las dos naciones cambia',
        'Revenge': 'Revancha', 'Take revenge': 'Tomarse la revancha', 'Your revenge': 'Tu revancha', 'Older losses': 'Derrotas anteriores', 'Show older losses': 'Ver derrotas anteriores', 'Looking…': 'Buscando…', 'Cancel the revenge': 'Cancelar la revancha', 'Choose the theme of your revenge: you lay two of its five cards.': 'Elige el tema de tu revancha: pones dos de sus cinco cartas.' });
    /* the draw (docs/par-pari.md › Who you meet) */
    Object.assign(D, fr
      ? { 'Who you meet': 'Qui vous affrontez', 'Swap': 'Échanger', 'Swapped': 'Échangée', 'Swapping…': 'Échange…', 'Their cards': 'Leurs cartes', 'Against': 'Contre',
        'Drawing the nations…': 'Tirage des nations…', 'Playing…': 'Partie en cours…', 'Win': 'Victoire', 'Loss': 'Défaite',
        'Turned over by the Lot · your opponent': 'Retournée par le Sort · votre adversaire', 'Swapped in · your opponent': 'Venue par l’échange · votre adversaire',
        'Your free swap is used: this is the nation you meet.': 'Votre échange gratuit est utilisé : voici la nation que vous affrontez.' }
      : { 'Who you meet': 'A quién te enfrentas', 'Swap': 'Cambiar', 'Swapped': 'Cambiada', 'Swapping…': 'Cambiando…', 'Their cards': 'Sus cartas', 'Against': 'Contra',
        'Drawing the nations…': 'Sorteando las naciones…', 'Playing…': 'Jugando…', 'Win': 'Victoria', 'Loss': 'Derrota',
        'Turned over by the Lot · your opponent': 'Destapada por la Suerte · tu rival', 'Swapped in · your opponent': 'Entró por el cambio · tu rival',
        'Your free swap is used: this is the nation you meet.': 'Has usado tu cambio gratis: esta es la nación a la que te enfrentas.' });
    /* the themes (docs/par-pari.md › Themes): their names, opening lines and cards, and the page's words for them */
    Object.assign(D, fr
      ? { 'The Treasury': 'Le Trésor', 'Count your coin.': 'Comptez vos pièces.', 'The Forum': 'Le Forum', 'Speak, and be counted.': 'Parlez, et soyez comptés.', 'The Legion': 'La Légion', 'Shields up.': 'Levez les boucliers.', 'The Academy': 'L’Académie', 'Mind your sums.': 'Attention à vos calculs.', 'The Grand Tour': 'Le Grand Tour', 'Pack light.': 'Voyagez léger.', 'The Temple': 'Le Temple', 'Light the incense.': 'Allumez l’encens.', 'Bread and Games': 'Du pain et des jeux', 'The crowd is watching.': 'La foule regarde.', 'The Green Earth': 'La Terre verte', 'Mind the olive groves.': 'Prenez soin des oliveraies.', 'Law and Order': 'La Loi et l’Ordre', 'All rise.': 'Levez-vous.', 'The Plague Year': 'L’Année de la peste', 'Wash your hands.': 'Lavez-vous les mains.', 'The Emperor’s Court': 'La Cour de l’empereur', 'Bow low.': 'Inclinez-vous bien bas.', 'The Market': 'Le Marché', 'Everything has a price.': 'Tout a un prix.', 'Saturnalia': 'Saturnales', 'Io Saturnalia! The world is upside down.': 'Io Saturnalia ! Le monde est à l’envers.', 'A Golden Age': 'Un âge d’or', 'Everything shines.': 'Tout brille.', 'A Dark Age': 'Un âge sombre', 'Win the worst of it.': 'Gagnez le pire.', 'Fullest Coffers': 'Les coffres les plus pleins', 'Freest Markets': 'Les marchés les plus libres', 'Lightest Taxes': 'Les impôts les plus légers', 'Widest Gap': 'Le plus grand écart', 'Deepest Pockets': 'Les poches les plus profondes', 'Freest Speech': 'La parole la plus libre', 'Boldest Reformers': 'Les réformateurs les plus audacieux', 'Honest Senators': 'Des sénateurs honnêtes', 'Secular Senate': 'Un Sénat laïque', 'Fewest Votes': 'Le moins de votes', 'Largest Legions': 'Les plus grandes légions', 'Best Siege Engines': 'Les meilleures machines de siège', 'Fullest War Chest': 'Le trésor de guerre le plus plein', 'Fittest Recruits': 'Les recrues les plus robustes', 'Bandits on the Roads': 'Des brigands sur les routes', 'Best Engineers': 'Les meilleurs ingénieurs', 'Finest Poets': 'Les plus grands poètes', 'Strangest Philosophers': 'Les philosophes les plus étranges', 'Freest Thinkers': 'Les esprits les plus libres', 'The Dunce’s Bench': 'Le banc des cancres', 'Most Visited': 'Les plus visités', 'Grandest Monuments': 'Les plus grands monuments', 'Safest Roads': 'Les routes les plus sûres', 'Oddest Customs': 'Les coutumes les plus curieuses', 'Smokiest Cities': 'Les villes les plus enfumées', 'Most Devout': 'Les plus dévots', 'Oldest Ways': 'Les usages les plus anciens', 'Merriest Feasts': 'Les fêtes les plus joyeuses', 'Finest Temples': 'Les plus beaux temples', 'Fewest Freedoms': 'Le moins de libertés', 'Loudest Crowds': 'Les foules les plus bruyantes', 'Biggest Games': 'Les plus grands jeux', 'Cheapest Bread': 'Le pain le moins cher', 'Rowdiest Streets': 'Les rues les plus agitées', 'Caesar’s Word Is Law': 'La parole de César fait loi', 'Greenest Land': 'La terre la plus verte', 'Healthiest People': 'Le peuple le plus sain', 'Cleverest Inventions': 'Les inventions les plus ingénieuses', 'Common Lands': 'Les terres communes', 'Simplest Living': 'La vie la plus simple', 'Fewest Thieves': 'Le moins de voleurs', 'Safest Streets': 'Les rues les plus sûres', 'Honest Magistrates': 'Des magistrats honnêtes', 'Strongest Watch': 'La garde la plus forte', 'Iron Rule': 'Une main de fer', 'Best Physicians': 'Les meilleurs médecins', 'Wisest Scholars': 'Les savants les plus sages', 'Most Prayers': 'Le plus de prières', 'Sickest Citizens': 'Les citoyens les plus malades', 'Gloomiest Streets': 'Les rues les plus mornes', 'Richest Court': 'La cour la plus riche', 'Grandest Army': 'La plus grande armée', 'Oldest Traditions': 'Les plus vieilles traditions', 'No Elections': 'Pas d’élections', 'Most Bribes': 'Le plus de pots-de-vin', 'Busiest Ports': 'Les ports les plus animés', 'Freest Trade': 'Le commerce le plus libre', 'Richest Merchants': 'Les marchands les plus riches', 'Strangest Wares': 'Les marchandises les plus étranges', 'Smugglers’ Coves': 'Les criques des contrebandiers', 'Everyone Votes': 'Tout le monde vote', 'Honest Courtiers': 'Des courtisans honnêtes', 'Swords Laid Down': 'Les épées déposées', 'Newest Customs': 'Les coutumes les plus neuves', 'Masters Serve at Table': 'Les maîtres servent à table', 'Fullest Granaries': 'Les greniers les plus pleins', 'Longest Lives': 'Les vies les plus longues', 'Greatest Minds': 'Les plus grands esprits', 'Finest Arts': 'Les plus beaux arts', 'Happiest Days': 'Les jours les plus heureux', 'Lawless Roads': 'Des routes sans loi', 'Rotten Rulers': 'Des dirigeants pourris', 'Plague in the Streets': 'La peste dans les rues', 'Lost Learning': 'Le savoir perdu', 'Burning Forests': 'Les forêts en feu', 'Find a match': 'Trouver un match', 'Your next match': 'Votre prochain match', 'Theme of the day': 'Thème du jour', 'Your home ground': 'Votre terrain', 'Drawn by the Lot': 'Tiré par le Sort', 'Other themes': 'Autres thèmes', 'Next match': 'Match suivant', 'Your defence in every theme': 'Votre défense dans chaque thème', 'Choose': 'Choisir', 'Back to your strongest': 'Revenir aux plus fortes', 'Done': 'Terminé', 'Your two strongest': 'Vos deux plus fortes', 'Chosen': 'Choisies', 'Today’s theme': 'Le thème du jour', 'Themes': 'Thèmes', 'Best theme': 'Meilleur thème', 'Worst theme': 'Pire thème', 'Theme': 'Thème', 'Your laurels': 'Vos lauriers', 'Cup theme · counts twice': 'Thème de la Coupe · compte double', 'A rare draw': 'Un tirage rare', 'Polymath of the Arena': 'Polymathe de l’Arène', 'The first theme of the day': 'Le premier thème du jour', 'Your defence': 'Votre défense' }
      : { 'The Treasury': 'El Tesoro', 'Count your coin.': 'Cuenta tus monedas.', 'The Forum': 'El Foro', 'Speak, and be counted.': 'Habla, y que te cuenten.', 'The Legion': 'La Legión', 'Shields up.': 'Arriba los escudos.', 'The Academy': 'La Academia', 'Mind your sums.': 'Cuidado con las cuentas.', 'The Grand Tour': 'El Gran Viaje', 'Pack light.': 'Viaja ligero.', 'The Temple': 'El Templo', 'Light the incense.': 'Enciende el incienso.', 'Bread and Games': 'Pan y circo', 'The crowd is watching.': 'La multitud mira.', 'The Green Earth': 'La Tierra Verde', 'Mind the olive groves.': 'Cuida los olivares.', 'Law and Order': 'Ley y Orden', 'All rise.': 'En pie.', 'The Plague Year': 'El Año de la Peste', 'Wash your hands.': 'Lávate las manos.', 'The Emperor’s Court': 'La Corte del Emperador', 'Bow low.': 'Inclínate bien.', 'The Market': 'El Mercado', 'Everything has a price.': 'Todo tiene un precio.', 'Saturnalia': 'Saturnales', 'Io Saturnalia! The world is upside down.': '¡Io Saturnalia! El mundo está del revés.', 'A Golden Age': 'Una Edad de Oro', 'Everything shines.': 'Todo brilla.', 'A Dark Age': 'Una Edad Oscura', 'Win the worst of it.': 'Gana lo peor.', 'Fullest Coffers': 'Las arcas más llenas', 'Freest Markets': 'Los mercados más libres', 'Lightest Taxes': 'Los impuestos más ligeros', 'Widest Gap': 'La mayor brecha', 'Deepest Pockets': 'Los bolsillos más hondos', 'Freest Speech': 'La palabra más libre', 'Boldest Reformers': 'Los reformistas más audaces', 'Honest Senators': 'Senadores honrados', 'Secular Senate': 'Un Senado laico', 'Fewest Votes': 'Los menos votos', 'Largest Legions': 'Las legiones más grandes', 'Best Siege Engines': 'Las mejores máquinas de asedio', 'Fullest War Chest': 'El cofre de guerra más lleno', 'Fittest Recruits': 'Los reclutas más en forma', 'Bandits on the Roads': 'Bandidos en los caminos', 'Best Engineers': 'Los mejores ingenieros', 'Finest Poets': 'Los mejores poetas', 'Strangest Philosophers': 'Los filósofos más raros', 'Freest Thinkers': 'Los pensadores más libres', 'The Dunce’s Bench': 'El banco de los burros', 'Most Visited': 'Los más visitados', 'Grandest Monuments': 'Los monumentos más grandiosos', 'Safest Roads': 'Los caminos más seguros', 'Oddest Customs': 'Las costumbres más curiosas', 'Smokiest Cities': 'Las ciudades más humeantes', 'Most Devout': 'Los más devotos', 'Oldest Ways': 'Los usos más antiguos', 'Merriest Feasts': 'Las fiestas más alegres', 'Finest Temples': 'Los templos más bellos', 'Fewest Freedoms': 'Las menores libertades', 'Loudest Crowds': 'Las multitudes más ruidosas', 'Biggest Games': 'Los juegos más grandes', 'Cheapest Bread': 'El pan más barato', 'Rowdiest Streets': 'Las calles más alborotadas', 'Caesar’s Word Is Law': 'La palabra del César es ley', 'Greenest Land': 'La tierra más verde', 'Healthiest People': 'El pueblo más sano', 'Cleverest Inventions': 'Los inventos más ingeniosos', 'Common Lands': 'Las tierras comunales', 'Simplest Living': 'La vida más sencilla', 'Fewest Thieves': 'Los menos ladrones', 'Safest Streets': 'Las calles más seguras', 'Honest Magistrates': 'Magistrados honrados', 'Strongest Watch': 'La guardia más fuerte', 'Iron Rule': 'Mano de hierro', 'Best Physicians': 'Los mejores médicos', 'Wisest Scholars': 'Los eruditos más sabios', 'Most Prayers': 'Más oraciones', 'Sickest Citizens': 'Los ciudadanos más enfermos', 'Gloomiest Streets': 'Las calles más sombrías', 'Richest Court': 'La corte más rica', 'Grandest Army': 'El ejército más grandioso', 'Oldest Traditions': 'Las tradiciones más antiguas', 'No Elections': 'Sin elecciones', 'Most Bribes': 'Más sobornos', 'Busiest Ports': 'Los puertos más concurridos', 'Freest Trade': 'El comercio más libre', 'Richest Merchants': 'Los mercaderes más ricos', 'Strangest Wares': 'Las mercancías más raras', 'Smugglers’ Coves': 'Las calas de contrabandistas', 'Everyone Votes': 'Todos votan', 'Honest Courtiers': 'Cortesanos honrados', 'Swords Laid Down': 'Espadas envainadas', 'Newest Customs': 'Las costumbres más nuevas', 'Masters Serve at Table': 'Los amos sirven la mesa', 'Fullest Granaries': 'Los graneros más llenos', 'Longest Lives': 'Las vidas más largas', 'Greatest Minds': 'Las mentes más grandes', 'Finest Arts': 'Las artes más bellas', 'Happiest Days': 'Los días más felices', 'Lawless Roads': 'Caminos sin ley', 'Rotten Rulers': 'Gobernantes podridos', 'Plague in the Streets': 'La peste en las calles', 'Lost Learning': 'El saber perdido', 'Burning Forests': 'Bosques en llamas', 'Find a match': 'Buscar partida', 'Your next match': 'Tu próxima partida', 'Theme of the day': 'Tema del día', 'Your home ground': 'Tu terreno', 'Drawn by the Lot': 'Sacado por la Suerte', 'Other themes': 'Otros temas', 'Next match': 'Siguiente partida', 'Your defence in every theme': 'Tu defensa en cada tema', 'Choose': 'Elegir', 'Back to your strongest': 'Volver a las más fuertes', 'Done': 'Hecho', 'Your two strongest': 'Tus dos más fuertes', 'Chosen': 'Elegidas', 'Today’s theme': 'El tema de hoy', 'Themes': 'Temas', 'Best theme': 'Mejor tema', 'Worst theme': 'Peor tema', 'Theme': 'Tema', 'Your laurels': 'Tus laureles', 'Cup theme · counts twice': 'Tema de la Copa · cuenta doble', 'A rare draw': 'Una tirada rara', 'Polymath of the Arena': 'Erudito de la Arena', 'The first theme of the day': 'El primer tema del día', 'Your defence': 'Tu defensa' });
    /* the records (docs/par-pari.md › Records) */
    Object.assign(D, fr
      ? { 'Records': 'Les records', 'Longest run of wins': 'Plus longue série de victoires', 'Most wins in a day': 'Le plus de victoires en un jour', 'Biggest upset': 'Plus grande surprise',
        'Best day': 'Meilleure journée', 'Nobody has set this record yet.': 'Personne n’a encore établi ce record.', 'in a row': 'd’affilée', 'Seals above': 'Sceaux au-dessus' }
      : { 'Records': 'Récords', 'Longest run of wins': 'Racha de victorias más larga', 'Most wins in a day': 'Más victorias en un día', 'Biggest upset': 'Mayor sorpresa',
        'Best day': 'Mejor día', 'Nobody has set this record yet.': 'Nadie ha marcado aún este récord.', 'in a row': 'seguidas', 'Seals above': 'Sellos por encima' });
    /* the Pot and the comeback (docs/par-pari.md › The Pot) */
    Object.assign(D, fr
      ? { 'The Pot': 'La Cagnotte', 'Empty': 'Vide', 'Cashing in…': 'Encaissement…', 'Comeback': 'Retour en force', 'From Gold up the Pot takes no more. Cash in, or a loss empties it.': 'À partir de l’Or, la Cagnotte n’augmente plus. Encaissez-la, sinon une défaite la vide.',
        'The season ends within a day, and the Pot with it: cash in before then.': 'La saison se termine dans moins d’un jour, et la Cagnotte avec elle : encaissez-la avant.' }
      : { 'The Pot': 'El Bote', 'Empty': 'Vacío', 'Cashing in…': 'Cobrando…', 'Comeback': 'Remontada', 'From Gold up the Pot takes no more. Cash in, or a loss empties it.': 'A partir de Oro, el Bote ya no crece. Cóbralo, o una derrota lo vacía.',
        'The season ends within a day, and the Pot with it: cash in before then.': 'La temporada termina en menos de un día, y el Bote con ella: cóbralo antes.' });
    for (const k of Object.keys(D)) if (D[k] && !(k in UI_D)) UI_D[k] = D[k];
  }

  /* ── the server ── */
  function errText(e) {
    const d = e && e.details && typeof e.details === 'object' ? e.details : {}, c = typeof d.code === 'string' ? d.code : '';
    if (c === 'pp_tickets') { const P = core(); return `You have no ranked matches left just now.${P ? ` ${P.ppMoreText(0, Date.now())}.` : ''}`; }
    if (c === 'pp_swap') return 'You have used the free swap of this match.';
    if (c === 'pp_draw') return 'Find a match first: the swap turns over another of the nations drawn.';
    if (c === 'pp_closed') { const P = core(); return P ? `Par Pari opens on ${utcDay(P.PP.START)} at 00:00 UTC.` : 'Par Pari is not open yet.'; }
    if (c === 'pp_picks') return 'Pick two cards of the theme.';
    if (c === 'pp_theme') return 'That theme is no longer offered. Choose one of the themes offered for your next match.';
    if (c === 'pp_locked') { const P = core(), g = Math.floor(+d.need || 0); return P && g >= P.PP_STUDIO_AT && P.PP_GROUPS[g] ? `That piece is unlocked by reaching ${P.PP_GROUP_NAME[P.PP_GROUPS[g]]}.` : 'That piece is not unlocked yet.'; }
    if (c === 'pp_design') return 'That is not a piece of the Card Studio.';
    if (c === 'pp_revenge') { const P = core(), w = P && P.PP_REVENGE_WHY && P.PP_REVENGE_WHY[d.why]; return w || 'That match cannot be avenged.'; }
    if (c === 'pp_friendly') { const P = core(); return `You have played ${P ? `your ${P.PP.FRIENDLY}` : 'all your'} friendly matches of today. More come at 00:00 UTC.`; }
    if (c === 'pp_foe') { const P = core(), w = P && P.PP_MEET_WHY && P.PP_MEET_WHY[d.why]; return w ? w[1] : 'That nation cannot be challenged just now. Choose another one on the ladder.'; }
    if (c === 'nation_too_young') { const at = Number(d.readyAt) || 0; return 'A nation plays Par Pari once it is a day old' + (at > Date.now() ? `: from ${fmtDate(at)}, ${new Date(at).toISOString().slice(11, 16)} UTC.` : '.'); }
    return alErrText(e);
  }
  /* the places (the world, the group, the region, the week's cards in the group, the alliance) are counted by the
     server only when asked (pos), at most every POS_MS, and after each match */
  const posStale = () => {
    if (!PRP.pos || !PRP.posAt || Date.now() - PRP.posAt > POS_MS || (!!PRP.st && PRP.posW !== PRP.st.w)) return true;
    /* the places are counted for the cards of the themes offered: a theme offered since needs them counted again */
    const P = core(), cards = PRP.pos.cards && typeof PRP.pos.cards === 'object' ? PRP.pos.cards : {};
    return !!P && !!PRP.st && Array.isArray(PRP.st.offer) && PRP.st.offer.some(o => handOf(P, o && o.k).some(id => !(id in cards)));
  };
  async function load(force) {
    if (!S.nation || S.nation.npc || obs() || PRP.loading) return;
    const now = Date.now(), P0 = core();
    /* more matches came at 12:00 or 00:00 UTC since the state was read (ppMoreAt): read it again */
    const more = !!PRP.st && !!P0 && P0.ppMoreAt(0, PRP.at).at <= now;
    if (!force && PRP.st && now - PRP.at < STALE && !more && !(PRP.boards && posStale() && now - PRP.at > 15000)) return;
    if (!force && !PRP.st && PRP.err && now - PRP.at < 15000) return;
    PRP.loading = true;
    try {
      const dn = PRP.drn | 0, pos = posStale(), r = await cbCall(pos ? { op: 'ppState', pos: true } : { op: 'ppState' });
      if (r && typeof r === 'object') {
        if (!PRP.st || PRP.st.w !== r.w) { PRP.pick = []; PRP.dealt = -1; }
        /* a theme chosen that is no longer offered (a match played elsewhere, the day turned) is put back */
        if (PRP.th && !isFr() && !(Array.isArray(r.offer) && r.offer.some(o => o && o.k === PRP.th))) { PRP.th = ''; if (!PRP.defTh) PRP.pick = []; }
        meIn(r.me); lostKeep(r); PRP.st = r; cdSeen(r.me); PRP.err = ''; PRP.seen = false;
        /* the draw of the next match, kept by the server once Find a match has drawn it. A draw, a swap or a match since this
           was asked (drn) is newer than the answer, and stands */
        if (dn === (PRP.drn | 0)) {
          drawSet(r.draw);
          if (PRP.dr && !PRP.ch) PRP.found = true;
          else if (!PRP.dr && !PRP.ch && PRP.found && PRP.drawn) { PRP.found = false; PRP.drawn = false; }
        }
        try { if (r.me && r.me.tr && typeof G.themes === 'function') G.themes(r.me.tr); } catch (e) {}
        /* the figures the achievements read (docs/par-pari.md › Achievements): the nation keeps what is higher */
        try { if (r.me && r.me.ho && typeof G.honours === 'function') G.honours(r.me.ho); } catch (e) {}
        /* the awards of the Porphyry ladder (docs/par-pari.md › The Porphyry awards): the nation adds what is new */
        try { if (r.me && r.me.aw && typeof G.awards === 'function') G.awards(r.me.aw); } catch (e) {}
        /* the ranks reached (docs/par-pari.md › A reward at every rank-up): the nation keeps what they give, told in a pop-up */
        ranksUp(r.me);
        if (r.pos && typeof r.pos === 'object') { PRP.pos = r.pos; PRP.posAt = Date.now(); PRP.posW = r.w; }
      }
      PRP.at = Date.now();
    } catch (e) { PRP.at = Date.now(); PRP.err = errText(e); }
    PRP.loading = false;
    if (S.view === 'parpari' && !PRP.tick) render();
  }
  /* the defence for the theme on show: the two cards picked, or (auto) back to the two strongest */
  async function defend(auto) {
    const P = core(), th = PRP.defTh || PRP.th;
    if (PRP.busy || !P || !PRP.st || !thOf(P, th) || (!auto && PRP.pick.length !== P.PP.PICKS)) return;
    PRP.busy = 'defend'; PRP.msg = ''; render();
    try {
      const picks = PRP.pick.slice().sort((a, b) => a - b), r = await cbCall({ op: 'ppDefend', th, p: auto ? null : picks });
      if (r && r.def && PRP.st) PRP.st.def = r.def;
      const h = handOf(P, th);
      toast(auto ? `Your defence ${P.ppThemeIn(th)}: your two strongest cards play for you.` : `Your defence ${P.ppThemeIn(th)}: ${picks.map(i => P.ppThemeCard(th, h[i])).join(' and ')}. They play for you while you are away.`);
      if (PRP.defTh) { PRP.defTh = ''; PRP.pick = []; }
    } catch (e) { PRP.msg = errText(e); }
    PRP.busy = ''; render();
  }
  /* the nation the player picked itself (PRP.ch): a challenge from the ladder, a friendly match (k 'fr') or a revenge
     (k 'rv', id: the match lost). chSet puts it over the themes, turned over; chOff lets it go, back to the draw */
  const isFr = () => !!PRP.ch && PRP.ch.k === 'fr', isRv = () => !!PRP.ch && PRP.ch.k === 'rv';
  function chOff() { PRP.ch = null; PRP.th = ''; PRP.pick = []; PRP.found = !!PRP.dr; PRP.flip = 0; }
  function chSet(c) {
    if (PRP.tick) clearTimeout(PRP.tick);
    PRP.tick = 0; PRP.match = null; PRP.past = ''; PRP.newTop = 0;
    PRP.ch = c; PRP.boards = false; PRP.rec = false; PRP.studio = false; PRP.tu = null; PRP.th = ''; PRP.defTh = ''; PRP.pick = []; PRP.found = true; PRP.flip = Date.now(); PRP.msg = '';
  }
  function chShow() {
    render(); setTimeout(() => { if (S.view === 'parpari' && !PRP.match) render(); }, 1900);
    try { const el2 = document.querySelector('.prp-week'); if (el2 && el2.scrollIntoView) el2.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' }); } catch (e2) {}
  }
  /* the friendly matches left today; null from a server that has none yet */
  const frLeft = () => PRP.st && PRP.st.open && Number.isFinite(+PRP.st.fr) && PRP.st.fr != null ? Math.max(0, +PRP.st.fr) : null;
  /* a friendly match against t {u, nm, rg, fk}: over the themes, or in a line why not */
  function friendly(t) {
    const P = core(), n = frLeft(), cur = drCur();
    if (!P || !t || !t.u || t.u === S.uid || PRP.busy || n == null) return false;
    if (!n || cur && cur.u === t.u) { PRP.msg = errText({ details: n ? { code: 'pp_foe', why: 'next' } : { code: 'pp_friendly' } }); return false; }
    chSet({ k: 'fr', u: t.u, nm: t.nm || 'A nation', rg: t.rg || '', ...(t.fk ? { fk: t.fk } : {}) });
    return true;
  }
  /* its button beside a nation on a ladder or a board */
  const frBtn = r => frLeft() == null || !r || !r.u || r.me || r.u === S.uid || r.npc || r.no === 'gone' ? '' : `<button type="button" class="linkish small prf-lk" data-prp="fr" data-u="${esc(r.u)}" data-nm="${esc(r.nm || '')}" data-rg="${esc(r.rg || '')}" data-fk="${esc(r.fk || '')}" aria-label="${esc(`Friendly match against ${r.nm || 'this nation'}`)}"${frLeft() && !PRP.busy ? '' : ' disabled'}>Friendly</button>`;
  /* a match lost that may still be avenged today */
  const canRv = m => !!m && !!m.av && !!m.them && !!m.them.u && !!PRP.st && !!PRP.st.me && +PRP.st.me.rv === 1;
  const rvBtn = (m, cls) => canRv(m) ? `<button type="button" class="btn small prf-rv${cls || ''}" data-prp="rv" data-id="${esc(m.id)}" aria-label="${esc(`Take revenge on ${m.them.nm || 'this nation'}`)}"${+PRP.st.me.tickets > 0 && !PRP.busy ? '' : ' disabled'}>Revenge</button>` : '';
  /* the matches lost before those of the list that may still be avenged (ppLost): PRP.lost {rows, next: where the next
     ones are read from, 0 at the end of the week}, null until asked for */
  const lossOf = id => [PRP.st && PRP.st.matches, PRP.lost && PRP.lost.rows].flatMap(a => Array.isArray(a) ? a : []).find(x => x && x.id === id) || null;
  async function lostMore() {
    const st = PRP.st, L = PRP.lost;
    if (PRP.busy || !st || !(L ? L.next : +st.older > 0)) return;
    PRP.busy = 'lost'; PRP.msg = ''; render();
    try {
      const r = await cbCall({ op: 'ppLost', t: L ? L.next : +st.older }), has = new Set((L ? L.rows : []).map(m => m.id));
      PRP.lost = { rows: [...(L ? L.rows : []), ...(r && Array.isArray(r.rows) ? r.rows : []).filter(m => m && m.id && !has.has(m.id))], next: +(r && r.next) || 0 };
    } catch (e) { PRP.msg = errText(e); }
    PRP.busy = ''; render();
  }
  /* the list read again (r): a loss that has moved out of its twenty joins the older ones. When all twenty are new there
     may be matches in between, so the older ones are asked for again */
  function lostKeep(r) {
    const L = PRP.lost, was = PRP.st && Array.isArray(PRP.st.matches) ? PRP.st.matches : [], ms = r && Array.isArray(r.matches) ? r.matches : [];
    if (!L) return;
    const now = new Set(ms.map(m => m.id)), has = new Set(L.rows.map(m => m.id));
    PRP.lost = was.some(m => now.has(m.id)) ? { ...L, rows: [...was.filter(m => m.av && !has.has(m.id)), ...L.rows].filter(m => !now.has(m.id)) } : null;
  }
  async function play() {
    const P = core();
    if (PRP.busy || !P || !PRP.st || !thOf(P, PRP.th) || PRP.pick.length !== P.PP.PICKS) return;
    PRP.busy = 'play'; PRP.msg = ''; render();
    const ch = PRP.ch, fr = isFr(), cur = ch ? null : drCur();
    PRP.drFoe = cur ? { u: cur.u, nm: cur.nm } : null;
    try {
      const r = await cbCall({ op: fr ? 'ppFriendly' : 'ppPlay', th: PRP.th, p: PRP.pick.slice().sort((a, b) => a - b), ...(ch ? { foe: ch.u } : {}), ...(isRv() ? { rv: ch.id } : {}) });
      PRP.busy = ''; PRP.ch = null; PRP.lad = {};
      if (!r || !r.match || !Array.isArray(r.match.c)) throw new Error('The match could not be read. Look for it in your matches.');
      /* a friendly match moves nothing: the draw of the next ranked one, its themes and the standing stay as they were */
      if (fr) {
        PRP.after = null; PRP.newTop = 0; PRP.past = ''; chOff();
        if (PRP.st && Number.isFinite(+r.fr)) PRP.st.fr = +r.fr;
        start(r.match, 'a');
        return;
      }
      /* the next match is offered three new themes: the one played is put back */
      PRP.after = meIn(r.me) || null; PRP.posAt = 0; PRP.th = ''; PRP.pick = []; PRP.flip = 0;
      if (ch && ch.k === 'rv') PRP.lost = null;
      /* the draw lapses with the match: the next one is drawn at Find a match (Next match) */
      PRP.dr = null; PRP.found = false; PRP.drawn = false; PRP.drn = (PRP.drn | 0) + 1;
      if (Array.isArray(r.offer) && PRP.st) PRP.st.offer = r.offer;
      const was = PRP.st && PRP.st.me ? Math.floor(+PRP.st.me.top || 0) : 0, now = r.me ? Math.floor(+r.me.top || 0) : 0;
      PRP.newTop = now > was && P.ppUnlocksAt(now).length ? now : 0;
      start(r.match, 'a');
      return;
    } catch (e) {
      PRP.msg = errText(e);
      if (e && e.details && e.details.code === 'pp_tickets' && PRP.st && PRP.st.me) PRP.st.me.tickets = 0;
      if (e && e.details && e.details.code === 'pp_theme') { PRP.th = ''; PRP.pick = []; PRP.busy = ''; load(true); }
      /* the nation picked can no longer be met: back to the four themes, and the ladder read again */
      const c = e && e.details && e.details.code;
      if (c === 'pp_foe' || c === 'pp_revenge' || c === 'pp_friendly') {
        chOff(); PRP.lad = {};
        if (c === 'pp_friendly' && PRP.st) PRP.st.fr = 0;
        if (c === 'pp_revenge') { PRP.lost = null; load(true); }
      }
    }
    PRP.busy = ''; render();
  }
  /* the Pot cashed in (ppCash; docs/par-pari.md › The Pot). A promotion by it leaves the draw of the old group behind */
  async function cash() {
    const P = core(), me = PRP.st && PRP.st.me;
    if (PRP.busy || PRP.tick || !P || !me || !(+me.pt > 0)) return;
    PRP.busy = 'cash'; PRP.msg = ''; render();
    try {
      const r = await cbCall({ op: 'ppCash' });
      if (!r || !r.me) throw new Error('The Pot could not be read. Try again in a moment.');
      const m = PRP.match;
      PRP.st.me = meIn(r.me); PRP.posAt = 0; PRP.lad = {};
      PRP.cashed = m && PRP.mine === 'a' && !PRP.past && !m.tu ? { id: m.id, d: +r.d || 0 } : null;
      if (r.up) { PRP.dr = null; PRP.found = false; PRP.th = ''; PRP.pick = []; PRP.ch = null; }
      toast(`Cashed in: ${+r.d || 0} Seals from the Pot.`);
      ranksUp(r.me, 300);
      load(true);
    } catch (e) {
      PRP.msg = errText(e);
      if (e && e.details && e.details.code === 'pp_pot') me.pt = me.pn = 0;
      /* the message stands above the match: beside its result the button is far below it, out of sight */
      if (PRP.match) toast(PRP.msg);
    }
    PRP.busy = ''; render();
  }
  /* ── the draw (docs/par-pari.md › Who you meet) ── */
  /* the nation turned over last: the one the next match is played against */
  function drCur() { const d = PRP.dr; return d && Array.isArray(d.cards) && d.cards.length ? d.cards[d.cards.length - 1] : null; }
  function drawSet(d) {
    PRP.dr = d && typeof d === 'object' && Array.isArray(d.cards) && d.cards.length && d.cards.every(c => c && typeof c.u === 'string') ? d : null;
    if (PRP.dr) PRP.drawn = true;
  }
  /* Find a match: the server draws five nations of the group and turns one over (ppFind); the four themes turn with it.
     A draw already kept (the page reloaded) comes back as it was. */
  async function find() {
    const P = core();
    if (PRP.busy || !P || !PRP.st || PRP.match) return;
    PRP.busy = 'find'; PRP.msg = ''; render();
    try {
      const r = await cbCall({ op: 'ppFind' });
      drawSet(r && r.draw); PRP.drn = (PRP.drn | 0) + 1;
    } catch (e) {
      const c = e && e.details && e.details.code;
      PRP.msg = errText(e); PRP.busy = '';
      if (c === 'pp_tickets' && PRP.st && PRP.st.me) PRP.st.me.tickets = 0;
      /* the themes turn over all the same: the server then finds the nation when the match is played */
      if (c !== 'pp_tickets' && c !== 'pp_closed') { PRP.found = true; PRP.flip = Date.now(); }
      render(); return;
    }
    PRP.busy = ''; PRP.found = true; PRP.flip = Date.now(); PRP.drAt = Date.now(); PRP.drHow = 'find';
    render(); setTimeout(() => { if (S.view === 'parpari' && !PRP.match) render(); }, 2600);
  }
  /* the free swap: another of the nations drawn turned over in its place (ppSwap) */
  async function swap() {
    const d = PRP.dr;
    if (PRP.busy || !d || !(+d.sw > 0) || PRP.match) return;
    PRP.busy = 'swap'; PRP.msg = ''; render();
    try {
      const r = await cbCall({ op: 'ppSwap' });
      drawSet(r && r.draw); PRP.drn = (PRP.drn | 0) + 1; PRP.drAt = Date.now(); PRP.drHow = 'swap';
      const c = drCur(); if (c) toast(`Swapped: your next match is against ${c.nm || 'another nation'}.`);
    } catch (e) {
      const c = e && e.details && e.details.code;
      PRP.msg = errText(e);
      if (c === 'pp_swap' && PRP.dr) PRP.dr = { ...PRP.dr, sw: 0 };
      if (c === 'pp_draw') { PRP.dr = null; PRP.found = false; }
    }
    PRP.busy = ''; render(); setTimeout(() => { if (S.view === 'parpari' && !PRP.match) render(); }, 2000);
  }
  /* a past match, from its record (ppMatch/{id}, readable by every signed-in player), seen from the player's side */
  async function see(id, role) {
    if (!/^[A-Za-z0-9]{1,40}$/.test(id) || PRP.busy || !S.db) return;
    PRP.busy = 'see'; PRP.msg = ''; render();
    try {
      const s = await S.db.doc('ppMatch/' + id).get();
      if (!s || !s.exists) throw new Error('That match is no longer kept.');
      PRP.busy = '';
      start({ ...(s.data() || {}), id }, role === 'b' ? 'b' : 'a');
      return;
    } catch (e) { PRP.msg = e && e.code ? errText(e) : String(e && e.message || 'That match could not be read.'); }
    PRP.busy = ''; render();
  }

  /* ── a match turning: one card every STEP_MS, then the result ── */
  function start(m, mine) {
    if (PRP.tick) clearTimeout(PRP.tick);
    PRP.tick = 0; PRP.match = m; PRP.mine = mine; PRP.show = 0;
    if (reduced() || !m.c.length) { PRP.show = m.c.length; done(); render(); top(); return; }
    render(); top(); step();
  }
  function step() {
    const m = PRP.match; PRP.tick = 0;
    if (!m) return;
    if (PRP.show < m.c.length) { PRP.show++; PRP.tick = setTimeout(step, PRP.show < m.c.length ? STEP_MS : STEP_MS * .8); paint(); race(); return; }
    done(); paint();
  }
  function done() {
    if (PRP.tick) clearTimeout(PRP.tick);
    PRP.tick = 0;
    if (PRP.after && PRP.st) { const me = PRP.after; PRP.st.me = me; PRP.after = null; ranksUp(me, 1100); setTimeout(() => load(true), 400); }
    else if (PRP.match && PRP.match.fr && !PRP.past) setTimeout(() => load(true), 400);
  }
  function skip() { const m = PRP.match; if (!m) return; PRP.show = m.c.length; done(); render(); }
  function paint() {
    let el = null;
    try { el = document.getElementById('prp-match'); } catch (e) { el = null; }
    if (!el) { render(); return; }
    el.innerHTML = matchInner();
    if (!PRP.tick) { try { render(); } catch (e) {} }
  }
  function top() { try { const el = document.getElementById('prp-match'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' }); } catch (e) {} }
  /* the newest card's two numbers race up from nothing: the text changed in place, as a new text node at every frame is a
     change to the page's structure, for which the browser goes over every :has() rule and the page's watchers are called */
  const setNum = (el, v) => { const t = el.firstChild; if (t && t.nodeType === 3 && !t.nextSibling) t.nodeValue = v; else el.textContent = v; };
  function race() {
    let els = [];
    try { els = [...document.querySelectorAll('#prp-match .prp-pc.new .prp-num')]; } catch (e) { return; }
    if (!els.length || typeof requestAnimationFrame !== 'function') return;
    const t0 = performance.now();
    const f = t => { const k = Math.min(1, (t - t0) / RACE_MS), e = 1 - Math.pow(1 - k, 3);
      for (const el of els) setNum(el, num((+el.dataset.to || 0) * e));
      if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }

  /* ── drawing ── */
  /* the season the player's Seals are of (0 the preseason): a ladder's size goes by it (ppDiv). rowK: a board row's own, for a
     nation not yet carried into this one; matchK: the one a match was played in */
  const seasonK = () => { const st = PRP.st || {}, me = st.me || {}; return Math.max(0, +(me.ss == null ? st.season : me.ss) || 0); };
  const rowK = r => r && r.ss != null ? +r.ss || 0 : seasonK();
  const matchK = (P, m) => m && +m.t > 0 ? P.ppSeason(+m.t) : seasonK();
  /* nameOver: the name to show instead of the Seals' own rank; the badge takes its look from it */
  const groupBadge = (P, seals, small, nameOver, season = seasonK()) => {
    const g = P.ppGroup(seals, season), parts = String(nameOver || g.name).split(' '), k = P.PP_GROUPS.find(x => P.PP_GROUP_NAME[x] === parts[0]) || g.k;
    return `<span class="prp-badge prp-g-${k}${small ? ' sm' : ''}"><span class="prp-gem" aria-hidden="true"></span><b>${esc(parts[0])}</b>${parts[1] ? ` <span>${esc(parts[1])}</span>` : ''}</span>`;
  };
  const sideFlag = x => {
    if (!x) return '';
    if (x.tu) { const P = core(); return P ? `<span class="prp-tu-fl">${P.ppSealSvg(P.PP_TUTOR.CD.s, 44)}</span>` : ''; }
    if (x.u && S.uid && x.u === S.uid && S.nation) return flagOf(S.nation.flag, S.nation.name);
    try { const f = x.u ? findNation(x.u) : null; if (f && f.n && f.n.flag) return flagOf(f.n.flag, f.n.name || x.nm); } catch (e) {}
    /* a computer nation of another region: its flag from the game's own list */
    if ((x.npc || /^npc-/.test(x.u || '')) && typeof G.npcFlag === 'function') { try { const fl = G.npcFlag(x.u); if (fl) return fl; } catch (e) {} }
    return x.fk ? flagOfKey(x.fk, x.nm) : '';
  };
  /* when more ranked matches come (ppMoreAt): "+25 at 12:00 UTC", nothing when none would */
  function moreHtml(P, tickets) {
    const m = P.ppMoreAt(tickets, Date.now());
    return m.n > 0 ? ` <small class="prp-more">+${m.n} at ${new Date(m.at).toISOString().slice(11, 16)} UTC</small>` : '';
  }
  /* the page open at 12:00 or 00:00 UTC: the state read again then, so the matches that came show (load) */
  function moreTimer(P) {
    const at = P.ppMoreAt(0, Date.now()).at;
    if (PRP.moreAt === at) return;
    if (PRP.moreT) clearTimeout(PRP.moreT);
    PRP.moreAt = at;
    PRP.moreT = setTimeout(() => { PRP.moreT = 0; if (S.view === 'parpari') load(false); }, Math.max(1000, at - Date.now() + 1500));
    if (PRP.moreT && typeof PRP.moreT.unref === 'function') PRP.moreT.unref();
  }
  /* ── the Pot (docs/par-pari.md › The Pot): the Seals the wins in a row have put in it, what the next win puts in, and Cash in ── */
  const cashBtn = (me, cls) => `<button type="button" class="btn${cls || ''}" data-prp="cash"${PRP.busy ? ' disabled' : ''}>${PRP.busy === 'cash' ? 'Cashing in…' : `Cash in ${+me.pt} Seals`}</button>`;
  /* the Pot's picture: an urn of porphyry and gold, one for every win in a row, from empty (0) to overflowing (7). POT_AT the
     Seals each stands for, POT_LV how high they lie in the mouth (1: at the rim) and are heaped, POT_SP those over the
     edge and on the ground: [x, y, turn, tilt %, red] */
  const POT_AT = [0, 2, 6, 12, 20, 30, 42, 50], POT_LV = [[0, 0], [0, 0], [.08, 2], [.28, 5], [.5, 8], [.8, 13], [1, 27], [1, 52]], POT_MANY = 66,
    POT_SP = [[199, 76, 50, 62, 0], [211, 96, 95, 74, 1], [44, 78, 10, 60, 0], [30, 101, 215, 74, 0], [14, 207, 10, 46, 0], [34, 213, 150, 50, 1], [54, 216, 60, 44, 0], [188, 215, 20, 46, 0], [208, 211, 160, 52, 0], [226, 206, 100, 44, 1]];
  const potStep = pt => { let i = 0; while (i < 7 && pt >= POT_AT[i + 1]) i++; return pt > 0 ? Math.max(1, i) : 0; };
  const potMade = {};
  function potSvg(step, at) {
    const key = at + step; if (potMade[key]) return potMade[key];
    const u = k => 'prp-pot-' + at + k, url = k => 'url(#' + u(k) + ')', r1 = v => +v.toFixed(1), full = step === 7;
    const lin = (k, st, v) => `<linearGradient id="${u(k)}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}">${st.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`;
    const mono = (c, w) => `<path d="M-10 10V-10h5.5c8 0 8 11 0 11h-3M2 10V-10h5.5c8 0 8 11 0 11H4.5" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const blob = 'M0-11C3.6-11.6 5.4-9.6 7.8-8.2 10.4-6.6 11.6-3.6 11-.4 11.6 3 10 6 7.6 8 5.4 10.4 2.6 11 .2 10.8-3 11.6-6 10.2-8 7.8-10.6 5.8-11.4 2.6-10.8-.2-11.4-3.6-9.8-6.4-7.6-8.2-5.4-10.4-2.8-11 0-11z';
    const coin = (k, hi, mid, lo, ink) => `<radialGradient id="${u(k + 'f')}" cx=".35" cy=".3" r=".85"><stop stop-color="${hi}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></radialGradient><g id="${u(k)}"><path d="${blob}" fill="${url(k + 'f')}" stroke="${ink}" stroke-width=".6"/><circle r="7.6" fill="none" stroke="${ink}" opacity=".75"/><circle r="6.8" fill="${lo}" opacity=".28"/><g transform="scale(.4)">${mono(hi, 3.7)}</g><path d="M-7.5-5.5A9.4 9.4 0 0 1 1-9.3" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".6"/></g><path id="${u(k + 'e')}" d="${blob}" fill="${lo}" stroke="${ink}" stroke-width=".6"/>`;
    const seal = ([x, y, a, q, red]) => { const k = red ? 'r' : 'g', t = q / 100; return `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${a % 44 - 22})"><use href="#${u(k + 'e')}" transform="translate(0 ${r1(1.4 + 3.4 * (1 - t))}) scale(1 ${t})"/><use href="#${u(k)}" transform="scale(1 ${t}) rotate(${a})"/></g>`; };
    const star = (x, y, z) => { const p = r1(z * .14), q = r1(z * .86); return `<path d="M${x} ${y - z}q${p} ${q} ${z} ${z}q-${q} ${p}-${z} ${z}q-${p}-${q}-${z}-${z}q${q}-${p} ${z}-${z}z"/>`; };
    /* the heap: a sunflower's spiral, the front ones drawn last */
    const n = full ? POT_MANY : POT_AT[step], [L, h] = POT_LV[step], heap = [];
    for (let i = 0; i < n; i++) { const r = Math.sqrt((i + .5) / n), t = i * 2.39996 + (n === 2 ? 3.4 : 2.7), v = r * Math.sin(t); heap.push([120 + r * Math.cos(t) * 74 * (.42 + .5 * L), 81 - 7 * L + v * 24 * (.4 + .5 * L) - h * (1 - r ** 1.7), i * 67 % 360, 62 + i * 29 % 30, (i * 7919 + 13) % 101 < 19 ? 1 : 0, v]); }
    heap.sort((a, b) => a[1] + a[5] * h * .9 - b[1] - b[5] * h * .9);
    const stars = full ? [[48, 26, 10], [196, 22, 12], [226, 60, 7], [14, 66, 7], [158, 0, 7], [84, 2, 6]] : step === 6 ? [[196, 40, 7], [46, 44, 6]] : step === 5 ? [[188, 52, 5]] : [];
    const swan = 'M58 136C84 136 98 118 90 102C84 90 88 78 98 76C104 75 108 79 107 84', bead = 'M52 98C62 126 98 136 120 116C142 136 178 126 188 98', lip = 'M46 74A74 24 0 0 0 194 74', body = 'M46 76C48 104 50 128 70 146C86 160 106 164 111 170V182C100 186 90 190 86 198H154C150 190 140 186 129 182V170C134 164 154 160 170 146C190 128 192 104 194 76Z';
    const line = (d, c, w, x) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${x || ''}/>`;
    let dots = '', flutes = '';
    for (let i = 0; i < 46; i++) dots += `<circle cx="${50 + i * 61 % 140}" cy="${86 + i * 37 % 78}" r="${r1(.6 + i % 3 * .45)}" fill="${i % 3 ? '#f0c6e6' : '#2a0a28'}"/>`;
    for (let i = 0; i < 11; i++) { const a = Math.asin(((i + .5) / 11 * 2 - 1) * .985), x = 120 + Math.sin(a) * 52, k = Math.max(.25, Math.cos(a)) * 4.6, y = 152 + 5 * Math.cos(a) ** 2; flutes += `M${r1(x - k)} ${r1(y - 9)}Q${r1(x)} ${r1(y - 17)} ${r1(x + k)} ${r1(y - 9)}L${r1(120 + (x - 120) * .3)} 170`; }
    return potMade[key] = `<svg class="prp-pot-i" viewBox="${full ? '0 -14 240 240' : '0 28 240 192'}" aria-hidden="true" data-step="${step}"><defs>${coin('g', '#fff0b0', '#e6b02e', '#9a6508', '#7c5106')}${coin('r', '#f39a86', '#b3261e', '#6e110d', '#5c0d0a')}
      ${lin('b', [[0, '#2c0c27'], [.2, '#6b2a5e'], [.42, '#b065a0'], [.62, '#74306a'], [1, '#270a22']])}${lin('l', [[0, '#7a5608'], [.35, '#ffe9a6'], [.6, '#d9a52e'], [1, '#6e4c06']])}${lin('y', [[0, '#ffd75a', 0], [1, '#ffd75a', .8]], 1)}
      <radialGradient id="${u('w')}"><stop stop-color="#ffd75a" stop-opacity=".9"/><stop offset=".6" stop-color="#ffc93c" stop-opacity=".3"/><stop offset="1" stop-color="#ffc93c" stop-opacity="0"/></radialGradient><radialGradient id="${u('i')}" cx=".5" cy=".9" r=".9"><stop stop-color="#1d0719"/><stop offset="1" stop-color="#5a2050"/></radialGradient>
      <clipPath id="${u('c')}"><path d="${body}"/></clipPath><clipPath id="${u('m')}"><path d="${lip}V-90H46z"/></clipPath></defs>
      ${full ? `<g fill="${url('y')}">${[-66, -42, -20, 2, 24, 46, 68].map((a, i) => `<path d="M116 60L${i % 2 ? '108-38h24' : '104-38h32'}L124 60z" transform="rotate(${a} 120 60)"/>`).join('')}</g><ellipse cx="120" cy="54" rx="118" ry="84" fill="${url('w')}"/>` : step > 2 ? `<ellipse cx="120" cy="66" rx="100" ry="46" fill="${url('w')}" opacity="${r1(step * .11)}"/>` : ''}
      <ellipse cx="120" cy="208" rx="92" ry="9" opacity=".22"/>
      ${[1, -1].map(m => `<g transform="translate(120 0) scale(${m} 1)">${line(swan, '#6e4c06', 9.5)}${line(swan, '#e8b93f', 6)}<path d="M107 82l7 6-9 1z" fill="#8f5a06"/><circle cx="102" cy="78" r="1.2" fill="#3a2600"/></g>`).join('')}
      <path d="${body}" fill="${url('b')}"/><g clip-path="${url('c')}"><g opacity=".55">${dots}</g>${line(bead, '#6e4c06', 7.5)}${line(bead, '#f0c14b', 4.5, ' stroke-dasharray="1 5.5"')}<path d="${flutes}" fill="none" stroke="#f0c14b" stroke-width="1.4" opacity=".85"/>${line('M60 92C62 116 70 132 82 142', '#fff', 4, ' opacity=".28"')}</g>
      <g transform="translate(120 120)"><circle r="14.5" fill="${url('l')}" stroke="#6e4c06" stroke-width="1.5"/><g transform="scale(.66)">${mono('#5a1f50', 4)}</g></g>
      <path d="${body}" fill="none" stroke="#240820" stroke-width="2.2" stroke-linejoin="round"/><g fill="${url('l')}" stroke="#6e4c06" stroke-width="1.4"><rect x="108" y="170" width="24" height="7" rx="3"/><path d="M80 198h80v9H80z"/></g>
      <ellipse cx="120" cy="74" rx="74" ry="24" fill="${url('i')}" stroke="#6e4c06" stroke-width="11"/><ellipse cx="120" cy="74" rx="74" ry="24" fill="none" stroke="#f0c14b" stroke-width="8"/>
      ${step ? '' : '<path d="M58 68C74 70 86 66 98 54M58 68C70 78 84 80 100 76M58 68C70 72 88 72 104 64M76 68c3 3 3 6 1 9M88 62c4 5 4 10 1 16" fill="none" stroke="#e9e4d8" opacity=".8"/><g transform="translate(140 80)"><circle r="3.2" fill="#0c0a09"/><path d="M-7-3l5 2M-7 3l5-2M7-3L2-1M7 3L2 1" stroke="#0c0a09" stroke-width="1.1"/></g>'}
      <g clip-path="${url('m')}"><g class="prp-pot-hp">${heap.map(seal).join('')}</g>${step && step < 5 ? '<path d="M46 74A74 24 0 0 1 194 74A74 17 0 0 0 46 74z" opacity=".35"/>' : ''}</g>
      ${line(lip, '#6e4c06', 11)}${line(lip, '#f0c14b', 8)}${line('M54 84C66 92 84 96 106 97.5', '#fff3c4', 2.6)}
      ${full ? `<g class="prp-pot-sp">${POT_SP.map(seal).join('')}</g>` : ''}${stars.length ? `<g class="prp-pot-st" fill="#ffd84d" stroke="#b27c07" stroke-width=".8">${stars.map(a => star(...a)).join('')}</g>` : ''}</svg>`;
  }
  function potHtml(P, st) {
    const me = st.me || {}; if (me.pt == null) return '';
    const s = +me.s || 0, pt = +me.pt || 0, pn = +me.pn || 0, open = P.ppPotOpen(s, seasonK()), max = P.PP.POT_MAX, step = P.PP.POT_STEP;
    if (!open && !pt) return '';
    const add = P.ppPotAdd({ s, ss: seasonK(), pt, pn }), left = (+st.ends || 0) - Date.now();
    const line = !pt ? `Win in a row to fill it: +${step} for the first win, +${step * 2} for the second, +${step * 3} for the third and so on. Cash in when you like; a loss empties it.`
      : !open ? 'From Gold up the Pot takes no more. Cash in, or a loss empties it.'
      : pt + add >= max ? `Your next win fills it, and all <b>${max}</b> Seals are paid at once. A loss empties it.`
      : `Your next win puts <b>+${add}</b> in. A loss empties it.`;
    return `<div class="prp-pot${pt ? ' on' : ''}" role="group" aria-label="The Pot">${potSvg(potStep(pt), 'me')}
      <div class="prp-pot-t"><p class="prp-pot-h"><span>The Pot</span> ${pt ? `<b class="num">${pt}</b> <span class="prp-pot-of">of ${max} Seals</span>` : '<span class="prp-pot-of">Empty</span>'}</p>
        <p class="hint">${line}</p>${pt && left > 0 && left < P.PP.DAY ? '<p class="prp-pot-w">The season ends within a day, and the Pot with it: cash in before then.</p>' : ''}</div>
      ${pt ? cashBtn(me, ' small') : ''}</div>`;
  }
  function mePanel(P, st) {
    const me = st.me || {}, s = +me.s || 0, k = seasonK(), div = P.ppDiv(k), g = P.ppGroup(s, k), toNext = Math.max(0, +me.toNext || 0);
    const pct = g.g === P.PP_TOP ? 100 : Math.max(0, Math.min(100, Math.round((div - toNext) / div * 100)));
    const next = g.g === P.PP_TOP ? '' : P.ppGroup(s + toNext, k).name, tickets = Math.max(0, +me.tickets || 0);
    const kv = (k, v, cls) => `<div${cls ? ` class="${cls}"` : ''}><dt>${k}</dt><dd>${v}</dd></div>`;
    return `<section class="prp-me" aria-label="Your standing">
      ${groupBadge(P, s, false, me.gn)}
      <div class="prp-seals"><p><b class="num">${s}</b> <span>Seals</span></p>
        <div class="prp-bar" role="progressbar" aria-label="${esc(next ? 'Seals to ' + next : 'The top group')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div>
        <p class="hint">${next ? `${toNext} to ${esc(next)}` : 'Porphyry: the top group. When the season ends, its ten best nations win awards'}</p>${placesLine(P, st)}</div>
      <div class="prp-mebtns"><button type="button" class="btn ghost small prp-stb" data-prp="studio" aria-pressed="${!!PRP.studio}">${miniOf(P, myCd(P, st), S.nation.name)}<span>Card Studio${(+me.top || 0) < P.PP_STUDIO_AT ? ` <small>opens at ${esc(P.PP_GROUP_NAME[P.PP_GROUPS[P.PP_STUDIO_AT]])}</small>` : ''}</span></button>
      ${(() => { const R = tuRead(), N = P.PP_TUTOR.N; return `<button type="button" class="btn ghost small prp-tub" data-prp="tu" data-k="${R.n >= N ? 0 : R.n}" aria-pressed="${!!PRP.tu}"><span>Tutorial <small>${R.n >= N ? 'done' : `${R.n} of ${N}`}</small></span></button>`; })()}
      <button type="button" class="btn ghost small prb-btn" data-prp="ladder" aria-pressed="${!!(PRP.boards && PRP.bv === 'group')}">${ICON_LADDER}<span>Your ladder</span></button>
      <button type="button" class="btn ghost small prb-btn" data-prp="boards" aria-pressed="${!!(PRP.boards && PRP.bv !== 'group')}">${ICON_BOARD}<span>Boards</span></button>
      <button type="button" class="btn ghost small prb-btn" data-prp="rec" aria-pressed="${!!PRP.rec}">${ICON_REC}<span>Your record</span></button></div>
      <dl class="prp-kpis">${kv('Won', +me.w || 0)}${kv('Lost', +me.l || 0)}${kv('Drawn', +me.d || 0)}${kv('Run', me.st ? `${me.st} won in a row` : '—')}${me.sh ? kv('Shield', `${me.sh} match${me.sh === 1 ? '' : 'es'}`) : ''}${kv('Today', `${tickets} of ${P.PP.TICKETS} left${moreHtml(P, tickets)}`, tickets ? '' : 'out')}${kv('First win', me.fw ? '✓ won today' : `+${P.PP.FIRST_WIN} Seals waiting`, me.fw ? 'prb-fw done' : 'prb-fw')}${+me.lr >= P.PP.COME_FROM ? kv('Comeback', `+${P.PP.COME_BONUS} Seals waiting`, 'prb-fw') : ''}</dl>
      ${potHtml(P, st)}</section>`;
  }
  /* the season: the preseason until Season I, then a month each; where the player would start the next one, and how
     the last one they played ended */
  const seasonName = k => k > 0 ? `Season ${roman(k)}` : 'the preseason';
  function placeRule(P) {
    const by = {};
    for (const k of P.PP_GROUPS) (by[P.PP_PLACE[k]] = by[P.PP_PLACE[k]] || []).push(P.PP_GROUP_NAME[k]);
    const and = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0];
    return Object.keys(by).map(k => `${and(by[k])} start in <b>${esc(P.PP_GROUP_NAME[k])}</b>`).join('; ');
  }
  function seasonHtml(P, st) {
    const k = Math.max(0, +st.season || 0), me = st.me || {}, ends = +st.ends || P.ppSeasonEnd(k);
    const place = P.PP_GROUP_NAME[P.PP_GROUPS[Math.max(0, Math.min(P.PP_TOP, +me.pl || 0))]] || P.PP_GROUP_NAME.paper;
    const ls = me.ls && typeof me.ls === 'object' ? me.ls : null, lg = ls ? P.PP_GROUP_NAME[P.PP_GROUPS[Math.max(0, Math.min(P.PP_TOP, +ls.g || 0))]] : '';
    const last = ls ? `<p class="prp-last">Your last season, ${esc(seasonName(+ls.k || 0))}: ended in <b>${esc(lg)}</b> with ${+ls.s || 0} Seals, ${+ls.w || 0} won, ${+ls.l || 0} lost${+ls.d ? `, ${+ls.d} drawn` : ''}.</p>` : '';
    const top = k
      ? `<h2>Season ${roman(k)}</h2><p>Season ${roman(k)} ends on <b>${esc(utcDay(ends))}</b> at 00:00 UTC, and Season ${roman(k + 1)} starts then. A season lasts a month.</p>`
      : `<h2>Preseason</h2><p>Play, rank up and get to know the cards: every match and every Seal counts. <b>Season I starts on ${esc(utcDay(+st.s1 || P.PP.S1))}</b> at 00:00 UTC, and from then on a season lasts a month.</p>
        <p>From Season I the climb is longer: every group from Paper to Gold takes <b>${P.ppGroupSeals(1)}</b> Seals, ${P.ppDiv(1)} a rank. In the preseason it is ${P.ppGroupSeals(0)}, ${P.ppDiv(0)} a rank.</p>`;
    return `<section class="prp-season${k ? '' : ' prp-pre'}" aria-label="${esc(k ? 'Season ' + roman(k) : 'Preseason')}">${top}
      <p>When a season starts, every nation is placed again by the group it ended the last one in: ${placeRule(P)}. A strong nation skips the groups below.</p>
      <p class="prp-place">If ${k ? 'the season' : 'the preseason'} ended now, you would start Season ${roman(k + 1)} in <b>${esc(place)}</b>.</p>${last}</section>`;
  }
  /* ── the Card Studio: a preview of the design, a row of pieces of each kind, the unlocks by group ── */
  function studioHtml(P, st) {
    const me = st.me || {}, top = Math.floor(+me.top || 0), lv = P.ppStudioLv(me), open = top >= P.PP_STUDIO_AT, nm = S.nation.name;
    const saved = P.ppCd(me.cd, lv), draft = { ...saved, ...(PRP.cdd || {}) }, gName = g => P.PP_WON_BY[g] ? P.PP_WON_BY[g].lb : g >= P.PP_VICTOR ? 'Season I Victor' : P.PP_GROUP_NAME[P.PP_GROUPS[g]];
    const packs = G.packBacks(), wins = G.packWins(), own = ownFin(), check = P.ppCdCheck(P.ppCdClean(draft) || {}, lv, own), changed = JSON.stringify(P.ppCd(draft, P.PP_CD_ALL)) !== JSON.stringify(saved);
    const hand = handOf(P, st.day), c = P.ppCard(hand[0]) || P.ppCard('wealth+'), v = P.ppVal(myNums(P), c.s);
    const face = `<div class="prp-card prp-k-${c.kind}${faceCls(P, draft)} prp-st-face" aria-hidden="true"><span class="prp-in"><span class="prp-face"><span class="prp-orn"></span>${artSvg(c, ruleOf(P, c).t)}<span class="prp-t">${esc(c.t)}</span><span class="prp-n">${esc(c.n)}</span><span class="prp-v num">${numU(P, c.s, v)}</span><span class="prp-sheen"></span></span></span></div>`;
    const thumb = (k, id) => {
      const d = { ...draft, w: '', [k]: id };
      if (k === 's') return P.ppSealSvg(id, 26);
      if (k === 'f') return `<span class="prp-card prp-k-good prp-fr-${id} prp-fx-matte prp-st-fr" aria-hidden="true"><span class="prp-in"><span class="prp-face"><span class="prp-orn"></span></span></span></span>`;
      if (k === 't') { const [B, L, G] = P.PP_TONES[id] || []; return `<span class="prp-sw" aria-hidden="true"><i style="background:${B}"></i><i style="background:${L}"></i><i style="background:${G}"></i></span>`; }
      return miniOf(P, k === 'e' ? { ...d, b: 'classic' } : d, nm);
    };
    /* every option has an id: the page is drawn afresh as the Studio opens and when the server answers, and a new drawing
       gives the focus back only to what has one (render). A link to a back (unlockShow) lost it otherwise */
    const rows = P.PP_STUDIO_KINDS.map(([k, label]) => `<fieldset class="prp-st-k"><legend>${label}</legend><div class="prp-st-row">${P.PP_STUDIO[k].map(p => {
      const on = draft[k] === p.id && !(draft.w && 'bte'.includes(k)), lock = !P.ppHas(p, lv);
      return `<button type="button" class="prp-opt${on ? ' on' : ''}${lock ? ' lock' : ''}" data-prp="cd" data-k="${k}" data-v="${p.id}" aria-pressed="${on}" id="prpo-${k}-${p.id}" title="${esc(p.n + (p.g ? ' · ' + gName(p.g) : ''))}">${thumb(k, p.id)}<span class="prp-opt-n">${esc(p.n)}</span>${lock ? `<span class="prp-opt-g prp-g-${P.PP_GROUPS[P.PP_WON_BY[p.g] ? P.PP_WON_BY[p.g].g : Math.min(p.g, P.PP_TOP)]}">${esc(gName(p.g))}</span>` : ''}</button>`;
    }).join('')}</div></fieldset>`).join('');
    /* the backs that come with the Shop's packs (docs/par-pari.md › Backs from the Shop): theirs to use at any group; any
       one can be tried here, and one of a pack not owned says which pack it is */
    const winRow = wins.length ? `<fieldset class="prp-st-k prp-st-shop"><legend>When you win</legend><p class="hint">What plays over a match you won, on your own screen. A Club reward for Porphyry; it changes nothing in the match.</p><div class="prp-st-row"><button type="button" class="prp-opt${draft.a ? '' : ' on'}" data-prp="cd" data-k="a" data-v="" aria-pressed="${!draft.a}" id="prpo-a-"><span class="prp-sw" aria-hidden="true"></span><span class="prp-opt-n">Nothing</span></button>${wins.map(b =>
      `<button type="button" class="prp-opt${draft.a === b.a ? ' on' : ''}${b.own ? '' : ' lock'}" data-prp="cd" data-k="a" data-v="${esc(b.a)}" aria-pressed="${draft.a === b.a}" id="prpo-a-${esc(b.a)}" title="${esc(b.n)}"><span class="pcl-win" aria-hidden="true">${G.rungs ? G.rungs.fig(b.id) : ''}</span><span class="prp-opt-n">${esc(b.n)}</span>${b.own ? '' : '<span class="prp-opt-g">the Club</span>'}</button>`).join('')}</div></fieldset>` : '';
    const back = packs.find(b => b.w === draft.w), shopRow = packs.length ? `<fieldset class="prp-st-k prp-st-shop"><legend>Whole backs</legend><p class="hint">A whole back that comes with a pack from the Shop, the Club or a deed, usable in every group. It covers the pattern, the colours and the emblem; those stay as they are under it.</p><div class="prp-st-row">${packs.map(b =>
      `<button type="button" class="prp-opt${draft.w === b.w ? ' on' : ''}${b.own ? '' : ' lock'}" data-prp="cd" data-k="w" data-v="${esc(b.w)}" aria-pressed="${draft.w === b.w}" id="prpo-w-${esc(b.w)}" title="${esc(P.ppBackName(b.w) + ' · ' + b.pack)}">${miniOf(P, { ...draft, w: b.w }, nm)}<span class="prp-opt-n">${esc(P.ppBackName(b.w))}</span>${b.own ? '' : `<span class="prp-opt-g">${esc(b.pack)}</span>`}</button>`).join('')}</div></fieldset>` : '';
    const more = { marble: ', gloss', lapis: ', flecks of gold', gold: ', a moving gold foil', porphyry: ', holographic' };
    const ladder = P.PP_GROUPS.map((_, g) => g).filter(g => P.ppUnlocksAt(g).length).map(g => { const n = P.ppUnlocksAt(g).length, got = top >= g;
      return `<li class="${got ? 'got' : ''}">${groupBadge(P, 0, true, gName(g))} <span>${g === P.PP_STUDIO_AT ? 'opens the studio: ' : ''}${n} pieces${more[P.PP_GROUPS[g]] || ''}</span>${got ? ' <b class="prp-got">✓ yours</b>' : ''}</li>`; }).join('')
      + `<li class="prc-lad${(lv & P.PP_LV_G) >= P.PP_VICTOR ? ' got' : ''}">${groupBadge(P, 0, true, 'Porphyry')} <span>in Season I: the Victor’s ${P.ppUnlocksAt(P.PP_VICTOR).length} pieces, the Colosseum and the palm among them${LAUREL}</span>${(lv & P.PP_LV_G) >= P.PP_VICTOR ? ' <b class="prp-got">✓ yours</b>' : ''}</li>`
      + `<li class="prc-lad${lv & P.PP_OLIVE ? ' got' : ''}">${groupBadge(P, 0, true, 'Porphyry')} <span>in Season II: the Olive Crown’s ${P.ppUnlocksAt(P.PP_OLIVE).length} pieces, the temple and the olive among them${OLIVE()}</span>${lv & P.PP_OLIVE ? ' <b class="prp-got">✓ yours</b>' : ''}</li>`;
    const toVellum = Math.max(0, P.PP_STUDIO_AT * P.ppGroupSeals(seasonK()) - (+me.s || 0));
    const note = open
      ? `<p>Your design shows on your cards, and to every nation you meet: beside your name in a match and in the Par Pari chat, with your seal on the cards you win. Pieces stay yours for good: a new season never takes them back.</p>`
      : `<p class="prp-st-lock">The Card Studio opens when your nation reaches <b>${esc(gName(P.PP_STUDIO_AT))}</b>${toVellum ? `: ${toVellum} Seals to go` : ''}. Try any piece here now; you can keep a design once you have reached the group that unlocks its pieces.</p>`;
    const why = check.code === 'pp_locked' ? (P.PP_WON_BY[check.need] ? esc(P.ppWonBy(check.need)) : check.need >= P.PP_VICTOR ? 'Only a Season I Victor keeps the Victor’s pieces.' : `Reach ${esc(gName(check.need))} to keep this design.`)
      : check.code === 'pp_club' ? `${esc(clubWhat(P, check))} is a Club reward for your rank in Par Pari. <button type="button" class="linkish" data-act="pcl-room" data-id="${esc(check.a ? 'pa-' + check.a : 'pb-' + check.w)}">See the Club’s room</button>`
      : check.code === 'pp_deed' ? `${esc(P.ppBackName(check.w))} is for ${esc(P.ppDeedWho(check.w))}. <button type="button" class="linkish" data-act="go" data-v="wonder">See the wonders</button>`
      : check.code === 'pp_pack' ? `${esc(P.ppBackName(check.w))} comes with ${esc(back ? back.pack : 'a pack from the Shop')}. <button type="button" class="linkish" data-act="shop-open" data-p="${esc(back ? back.p : '')}">See the pack</button>` : '';
    return `<section class="prp-studio" aria-label="Card Studio"><div class="prp-st-head"><h2>Card Studio</h2><button type="button" class="btn ghost small" data-prp="studio">Back to Par Pari</button></div>${note}
      <div class="prp-st-grid"><div class="prp-st-pv" aria-label="Your cards with this design" role="img"><div class="prp-st-back prp-fx-${draft.x}">${backOf(P, draft, nm)}</div>${face}<span class="prp-st-seal">${P.ppSealSvg(draft.s, 40)}</span></div>
      <div class="prp-st-opts">${rows}${shopRow}${winRow}</div></div>
      <div class="prp-st-acts"><button type="button" class="btn" data-prp="cd-save"${PRP.busy ? ' aria-busy="true"' : ''}>Save my cards</button><button type="button" class="btn ghost" data-prp="cd-reset">Classic look</button>
        <p class="hint" aria-live="polite">${why || (changed ? 'Not saved yet.' : 'This is your design.')}</p></div>
      <h3 class="lbl-h">Unlocks by group</h3><ul class="prp-st-lad">${ladder}</ul></section>`;
  }
  /* the card backs and the win's scenes the nation holds, as the pieces' ids */
  const ownFin = () => [...G.packBacks().filter(b => b.own).map(b => 'pb-' + b.w), ...G.packWins().filter(b => b.own).map(b => b.id)];
  const clubWhat = (P, c) => c.a ? P.PP_WINS[c.a] : P.ppBackName(c.w);
  /* the design as the server has it, for the Card Studio's card in Customise (2026-12-31-card-studio.js): null when classic */
  const cdOwn = me => { const P = core(); return P && me ? P.ppCdClean(me.cd) : null; };
  function cdSeen(me) { try { if (me && core() && typeof G.cdKept === 'function') G.cdKept(cdOwn(me)); } catch (e) {} }
  async function saveCd() {
    const P = core(), st = PRP.st;
    if (!P || !st || !st.me || PRP.busy) return;
    const lv = P.ppStudioLv(st.me), draft = { ...P.ppCd(st.me.cd, lv), ...(PRP.cdd || {}) }, chk = P.ppCdCheck(P.ppCdClean(draft) || {}, lv, ownFin());
    if (chk.code === 'pp_club') { PRP.msg = `${clubWhat(P, chk)} is a Club reward for your rank in Par Pari: members of The Chancery Club unlock it.`; render(); return; }
    if (chk.code === 'pp_deed') { PRP.msg = `${P.ppBackName(chk.w)} is for ${P.ppDeedWho(chk.w)}.`; render(); return; }
    if (chk.code === 'pp_pack') { const b = G.packBacks().find(x => x.w === chk.w); PRP.msg = `${P.ppBackName(chk.w)} comes with ${b ? b.pack : 'a pack from the Shop'}.`; render(); return; }
    if (chk.code === 'pp_locked') { PRP.msg = P.PP_WON_BY[chk.need] ? P.ppWonBy(chk.need) : chk.need >= P.PP_VICTOR ? 'The Victor’s pieces are kept by the nations that reached Porphyry in Season I.' : `Reach ${P.PP_GROUP_NAME[P.PP_GROUPS[chk.need]]} to keep this design: the pieces marked with a group unlock there.`; render(); return; }
    PRP.busy = 'design'; PRP.msg = ''; render();
    try {
      const r = await cbCall({ op: 'ppDesign', cd: P.ppCdClean(draft) || {} });
      const was = cdOwn(PRP.st && PRP.st.me);
      if (r && r.cd && PRP.st && PRP.st.me) PRP.st.me.cd = r.cd;
      try { if (r && r.cd && typeof G.cdSaved === 'function') G.cdSaved(cdOwn(r), was); } catch (e) {}
      PRP.cdd = null;
      toast('Your cards are saved. Every nation you meet sees them.');
    } catch (e) { PRP.msg = errText(e); }
    PRP.busy = ''; render();
  }

  /* ── the tutorial: three practice games against Ludus Magnus (PP_TUTOR, ppTutor), played here alone with the same
     rules: no Seals, none of the day's matches, nothing sent to the server or the chat. How far the player got, and a
     "Not now" to the invitation, are kept in this browser (edictum.prp.tu.<uid>). ── */
  const TU_H = ['Lay your strengths', 'Their defence hand', 'On your own'];
  const tuKey = () => 'edictum.prp.tu.' + (S.uid || 'x');
  function tuRead() {
    try { const o = JSON.parse(window.localStorage.getItem(tuKey()) || '{}') || {}; return { n: Math.max(0, Math.min(3, Math.floor(+o.n || 0))), off: o.off === 1 }; }
    catch (e) { return { n: 0, off: false }; }
  }
  function tuWrite(o) { try { window.localStorage.setItem(tuKey(), JSON.stringify({ n: o.n, ...(o.off ? { off: 1 } : {}) })); } catch (e) {} }
  /* a lesson's seed: the same for a player all week (n: the times it was played again) */
  const tuSeed = (st, k, n) => { let h = 0; for (const ch of String(S.uid || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return (h ^ ((+st.w + 1) * 1000003 + k * 7919 + n * 104729)) >>> 0; };
  const tuTh = (P, k) => P.PP_TUTOR.TH[Math.max(0, Math.min(P.PP_TUTOR.TH.length - 1, k))];
  const tuHand = (P, k) => handOf(P, tuTh(P, k));
  const tuLesson = (P, st) => P.ppTutor(PRP.tu.k, tuHand(P, PRP.tu.k), myNums(P), tuSeed(st, PRP.tu.k, PRP.tu.n));
  function tuStart(k) { PRP.tu = { k: Math.max(0, Math.min(2, k)), n: 0, fin: false }; PRP.pick = []; PRP.match = null; PRP.studio = false; PRP.msg = ''; }
  function tuPlay() {
    const P = core(), st = PRP.st, T = PRP.tu;
    if (!P || !st || !T || T.fin || PRP.match || PRP.pick.length !== P.PP.PICKS) return;
    const hand = tuHand(P, T.k), L = tuLesson(P, st), me = st.me || {}, s = Math.max(0, Math.floor(+me.s || 0)), G = P.ppGroup(s, seasonK());
    const r = P.ppResolve({ hand, pa: PRP.pick.slice().sort((a, b) => a - b), pb: L.pb, sa: myNums(P), sb: L.sb, rnd: P.ppRng(((tuSeed(st, T.k, T.n) ^ 0x5bd1e995) >>> 0) || 1) });
    PRP.past = ''; PRP.newTop = 0; PRP.after = null;
    start({ id: '', tu: T.k + 1, w: st.w, t: Date.now(), th: tuTh(P, T.k), c: r.c, sa: r.sa, sb: r.sb, win: r.win, npc: 1,
      A: { u: S.uid, nm: S.nation.name, rg: S.nation.reg || '', s, d: 0, g: G.g, gn: G.name, cd: P.ppCdClean(myCd(P, st)) },
      B: { u: '', nm: P.PP_TUTOR.NAME, rg: '', s, d: 0, npc: 1, tu: 1, cd: P.PP_TUTOR.CD } }, 'a');
  }
  const magister = (P, html) => `<div class="prp-tu-say"><span class="prp-tu-who">${miniOf(P, P.PP_TUTOR.CD, P.PP_TUTOR.NAME)}<span><b>The Magister</b><span>Ludus Magnus</span></span></span><div class="prp-tu-words">${html}</div></div>`;
  function tuIntro(P, st, L) {
    const k = PRP.tu.k, th = tuTh(P, k), hand = handOf(P, th), t = i => `<b>${esc(P.ppThemeCard(th, hand[i]))}</b>`, inT = esc(P.ppThemeIn(th));
    if (k === 0) return `<p>Welcome to Ludus Magnus. I am the Magister, and these three practice games cost you nothing: no Seals, none of your ${P.PP.TICKETS} matches of the day.</p>
      <p>Every match is played in a theme, and its five cards belong to it: this one is played <b>${inT}</b>. Before a ranked match you choose one of four themes.</p>
      <p>Each card is one of your nation’s stats under the theme’s own name, with the stat in small print, your number and your place in your region. ▲ means the higher number wins; ▼, the lower. A <span class="prp-ink prp-k-good">gold</span> edge means a good thing to lead in.</p>
      <p>I have marked your two strongest cards, ${t(L.hint[0])} and ${t(L.hint[1])}. Pick them and press Play.</p>`;
    if (k === 1) return `<p>This one is played <b>${inT}</b>. In a ranked match the nation you meet is often away. Its <b>defence</b> plays for it: the two cards it chose for the theme, or else its two strongest.</p>
      <p>Today you may see mine before you choose, which you never can in a ranked match: I lay ${t(L.pb[0])} and ${t(L.pb[1])}. Lay your strengths, or take one of mine on: a card we both lay is a Face-off, played once.</p>
      <p>When the score is level, the Lot draws a card nobody laid; still level, and <b>sudden death</b> turns more cards until one of us leads.</p>`;
    return `<p>A <span class="prp-ink prp-k-bad">red</span> edge is a thing nobody wants to lead in, such as the sickest citizens: winning it means your nation has the worst of it, so a weakness can take a card. A <span class="prp-ink prp-k-stance">purple</span> edge is a stance, neither good nor bad.</p>
      <p>This one is played <b>${inT}</b>. This time I play as any nation would, with my two strongest cards, and nothing is marked. Choose alone.</p>`;
  }
  /* the Magister's word after a practice match */
  function tuAfter(P, m) {
    const k = Math.max(1, Math.min(3, +m.tu || 1)) - 1, res = m.win === 'a' ? 'w' : m.win === 'b' ? 'l' : 'd', st = PRP.st || {}, th = tuTh(P, k), hand = handOf(P, th);
    const t = id => `<b>${esc(P.ppThemeCard(th, id))}</b>`, lot = (m.c || []).find(c => c.by === 'lot'), sd = (m.c || []).some(c => c.by === 'sd');
    if (k === 0) {
      if (res === 'w') return `<p>That is the heart of it. Your two strongest cards took their points, I took mine, and the Lot drew ${lot ? t(lot.c) : 'a card'}, which was yours too. Lay your strengths.</p>`;
      const L = PRP.tu && PRP.tu.k === 0 ? tuLesson(P, st) : null;
      return `<p>Not this time.${L ? ` The marked cards were your two strongest, ${t(hand[L.hint[0]])} and ${t(hand[L.hint[1]])}.` : ''} Laying your strengths is the surest way, though the Lot can always surprise you. Play it again, or go on.</p>`;
    }
    if (k === 1) return `${sd ? `<p>Level after the Lot, so sudden death turned more cards until ${res === 'w' ? 'you led' : res === 'l' ? 'I led' : 'the cards ran out'}.</p>` : ''}
      <p>In a ranked match you never see the other hand. Choose your own defence for a theme with <b>Defend with these</b>: it plays for you while you are away, and a defence lost costs only half the Seals.</p>`;
    return res === 'w'
      ? `<p>Well played, and on your own. Against a nation level with you, that win would have earned ${P.PP.WIN} Seals in a ranked match; a loss costs ${P.PP.LOSS}. Wins in a row fill your Pot with more Seals, and a promotion shields you for three matches.</p>`
      : `<p>${res === 'l' ? 'I took this one.' : 'A draw.'} Against a nation level with you, a loss costs ${P.PP.LOSS} Seals in a ranked match and a win earns ${P.PP.WIN}. Every nation loses some: the Seals come back.</p>`;
  }
  function tuDoneHtml(P) {
    return `<section class="prp-tu" aria-label="Tutorial"><div class="prp-tu-head"><div><p class="eyebrow">Tutorial · done</p><h2>You know the ropes</h2></div></div>
      ${magister(P, `<p>That is all there is to it. Now the real thing:</p><ul>
        <li>A ranked match: Find a match draws ${P.PP.DRAW} nations of your group and the Lot turns one over (${P.PP.SWAPS} free swap), with four themes; choose one, and lay two of its cards. The other nation lays two, the Lot one more. ${P.PP.TICKETS} a day from 00:00 UTC, and ${P.PP.TOPUP} more at 12:00 UTC (never more than ${P.PP.TICKETS} at once).</li>
        <li>A win earns Seals, a loss costs some. Everyone starts in Paper III and climbs to Porphyry.</li>
        <li>Wins in a row fill your Pot. Cash in, or play on for more: a loss empties it.</li>
        <li>Your defence plays for you while you are away: your two strongest cards in each theme, or the two you choose.</li>
        <li>Win 10, 25 and 50 matches in a theme for its bronze, silver and gold laurel; the gold one makes you its Master. Win in all twelve themes for the Polymath of the Arena.</li>
        <li>From ${esc(P.PP_GROUP_NAME[P.PP_GROUPS[P.PP_STUDIO_AT]])}, design your own cards in the Card Studio.</li></ul>`)}
      <div class="prp-btns"><button type="button" class="btn" data-prp="tu-end">Play a ranked match</button><button type="button" class="btn ghost" data-prp="tu" data-k="0">Practice again</button></div></section>`;
  }
  function tuHtml(P, st) {
    const T = PRP.tu;
    if (T.fin) return tuDoneHtml(P);
    const L = tuLesson(P, st), th = tuTh(P, T.k), hand = handOf(P, th), got = tuRead().n, n = PRP.pick.length, t = i => esc(P.ppThemeCard(th, hand[i]));
    const steps = [0, 1, 2].map(i => `<li class="${i < got ? 'done' : ''}${i === T.k ? ' on' : ''}"${i === T.k ? ' aria-current="step"' : ''}><span class="num">${i + 1}</span> <span>${TU_H[i]}</span></li>`).join('');
    const say = n === P.PP.PICKS ? `Play with <b>${t(PRP.pick[0])}</b> and <b>${t(PRP.pick[1])}</b>?` : n === 1 ? `<b>${t(PRP.pick[0])}</b> and one more card.` : 'Pick two cards.';
    const cards = hand.map((id, i) => cardHtml(P, id, i, { th, def: [], hint: L.hint, their: L.show ? L.pb : [], dis: false })).join('');
    return `<section class="prp-tu" aria-label="Tutorial"><div class="prp-tu-head"><div><p class="eyebrow">Practice ${T.k + 1} of ${P.PP_TUTOR.N} · nothing counts</p><h2>${TU_H[T.k]}</h2></div>
        <button type="button" class="btn ghost small" data-prp="tu-end">Leave the tutorial</button></div>
      <ol class="prp-tu-steps" aria-label="The tutorial’s three games">${steps}</ol>
      ${magister(P, tuIntro(P, st, L))}${bandHtml(P, th, '')}
      <div class="prp-hand${midCls(P, th)}"${thStyle(thOf(P, th))} role="group" aria-label="${esc(thOf(P, th).n)}: the practice hand">${cards}</div>
      <div class="prp-acts"><p class="prp-say" aria-live="polite">${say}</p><div class="prp-btns"><button type="button" class="btn" id="prp-tu-play" data-prp="tu-play"${n === P.PP.PICKS ? '' : ' disabled'}>Play the practice match</button></div></div></section>`;
  }
  /* for a nation that has never played: the way in */
  function tuInvite(P, st) {
    const me = st.me || {}, R = tuRead();
    if (PRP.tu || R.n >= P.PP_TUTOR.N || R.off || (+me.w || 0) + (+me.l || 0) + (+me.d || 0) > 0) return '';
    return `<section class="prp-tu-inv" aria-label="Tutorial">${miniOf(P, P.PP_TUTOR.CD, P.PP_TUTOR.NAME)}<div><h2>New to Par Pari?</h2>
      <p>Learn the ropes in three practice games against Ludus Magnus, a training school. Nothing counts: no Seals, none of your ${P.PP.TICKETS} matches of the day.</p>
      <div class="prp-btns"><button type="button" class="btn" data-prp="tu" data-k="${R.n}">${R.n ? 'Go on with the tutorial' : 'Start the tutorial'}</button><button type="button" class="btn ghost" data-prp="tu-off">Not now</button></div></div></section>`;
  }

  /* the player's place in their own region on a card: 1st is the best number (the lowest on a Least card, the nearest the
     middle on a Middle one) */
  function placeOf(P, c, mine) {
    let all = [];
    try { all = nations() || []; } catch (e) { all = []; }
    if (!all.length) return '';
    let better = 0;
    const fig = P.PP_FIGS && P.PP_FIGS.includes(c.s), now = Date.now();
    for (const x of all) { if (x.me) continue; const v = P.ppVal(fig ? P.ppNums(x.n, prest ? prest(x.id) : null, now) : x.n && x.n.s, c.s); if (c.mid ? P.ppOff(v) < P.ppOff(mine) : c.up ? v > mine : v < mine) better++; }
    return `${ordinal(better + 1)} of ${all.length} in ${regName(REG && REG.id || S.nation.reg)}`;
  }
  /* ── the card art: a vignette on every face, one motif for each face of the twenty stats, drawn as a gilded relief
     (metal, a shadow, a highlight) on a small landscape lit by the card's kind: gold, a dawn with rays; red, a smoky
     dusk; purple, a starry twilight; blue, the level light of noon, for a Middle card, which has its stat's first motif. Fixed shapes only: nothing of a player's goes into it. A stat whose two faces
     mean opposite things has two motifs (the masks of comedy and tragedy, a helmet and a dove...). ── */
  const ART_TONE = {
    good: { sky: ['#fffaef', '#f7dfa6'], glow: '#fff3c4', hill: ['#e9d39d', '#cfae66'], tree: '#6e7a3a', m: ['#fff7cf', '#e2b94c', '#865d12'], k: '#4a3205', l: '#fffbea' },
    bad: { sky: ['#fbf0eb', '#eab7a6'], glow: '#ffd9c8', hill: ['#dba89a', '#a75f50'], tree: '#56261f', m: ['#ffe3d6', '#c9664c', '#6b2316'], k: '#3c0e07', l: '#fff3ed' },
    stance: { sky: ['#f7f3ff', '#d6c8f3'], glow: '#f1e9ff', hill: ['#cbbcea', '#9581c7'], tree: '#38295c', m: ['#f8f2ff', '#aa8cda', '#4b3088'], k: '#241549', l: '#fcfaff' },
    mid: { sky: ['#f3fafc', '#b9d7e2'], glow: '#e6f5fa', hill: ['#a8cad6', '#6b99aa'], tree: '#23424f', m: ['#f0faff', '#7db0c6', '#235063'], k: '#0f2f3c', l: '#f7fdff' }
  };
  const ART_OF = { civil: ['chain', 'shackles'], econ: ['ship', 'fasces'], pol: ['urn'], wealth: ['horn'], equal: ['scales'], health: ['rod'], edu: ['scroll'], safety: ['walls'],
    crime: ['dagger', 'key'], env: ['olive'], relig: ['temple', 'owl'], cons: ['column', 'torch'], happy: ['comedy', 'tragedy'], mil: ['helmet', 'dove'],
    corrupt: ['purse', 'lamp'], tax: ['coins', 'feather'], culture: ['lyre'], tour: ['arena'], sci: ['sphere'], weird: ['eye', 'pot'],
    /* the figures' cards (docs/par-pari.md › The figures): the civic wreath, a wax tablet of debts, an amphora whose price
       rises, an idle anvil, the Twelve Tables and a gold coin with the eagle */
    appr: ['wreath'], debt: ['tablet'], infl: ['amphora'], unemp: ['anvil'], law: ['tables'], prest: ['aureus'] };
  const artName = c => { const a = ART_OF[c.s] || ['scroll']; return c.up || c.mid ? a[0] : a[a.length - 1]; };
  const r1 = v => Math.round(v * 10) / 10;
  /* a stroke drawn as metal: the ink around it, the metal inside */
  const metalLine = (d, K, M, w) => `<path d="${d}" fill="none" stroke="${K}" stroke-width="${w + 1.6}"/><path d="${d}" fill="none" stroke="${M}" stroke-width="${w}"/>`;
  const ell = (cx, cy, rx, ry, rot, a0 = 0, a1 = 360) => {
    const t = rot * Math.PI / 180, n = Math.max(6, Math.round(Math.abs(a1 - a0) / 15)), P = [];
    for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180, x = rx * Math.cos(a), y = ry * Math.sin(a); P.push(r1(cx + x * Math.cos(t) - y * Math.sin(t)) + ' ' + r1(cy + x * Math.sin(t) + y * Math.cos(t))); }
    return 'M' + P.join('L') + (a1 - a0 >= 360 ? 'Z' : '');
  };
  const MASK = '<path d="M8 8C16 4 32 4 40 8C41.5 22 37 36 24 44.5C11 36 6.5 22 8 8Z"/>';
  const MASK_TIES = '<path d="M8 10C3.5 14 2.5 21 5.5 26M40 10c4.5 4 5.5 11 2.5 16" fill="none" stroke-width="1.6"/>';
  /* each motif in a 48 × 48 box: K the ink, L the light, M the metal */
  const ART = {
    chain: (K, L, M) => `${metalLine(ell(9, 39, 6.4, 3.4, -45), K, M, 2.6)}<rect x="9.4" y="31.7" width="11.6" height="2.8" rx="1.4" transform="rotate(-45 15.2 33.1)"/>${metalLine(ell(21.2, 26.8, 6.4, 3.4, -45, 40, 320), K, M, 2.6)}${metalLine(ell(27.2, 20.8, 6.4, 3.4, -45, 220, 500), K, M, 2.6)}<rect x="27" y="13.7" width="11.6" height="2.8" rx="1.4" transform="rotate(-45 32.8 15.1)"/>${metalLine(ell(39, 9, 6.4, 3.4, -45), K, M, 2.6)}<path d="M24.2 23.8l-5.4-7.6M24.2 23.8l7.6 5.4M24.2 23.8l-2.6-9.6M24.2 23.8l9.6 2.6M24.2 23.8l-6.8-3.4M24.2 23.8l3.4 6.8" fill="none" stroke="${L}" stroke-width="1.1" opacity=".95"/><circle cx="24.2" cy="23.8" r="1.6" fill="${L}"/>`,
    ship: (K, L) => `<rect x="23" y="5" width="2.2" height="26" rx="1"/><path d="M24.1 4.5l8 2.4-8 2.4z"/><path d="M11.5 9.5Q24 6.5 36.5 9.5Q34.5 17.5 36.5 26Q24 23 11.5 26Q13.5 17.5 11.5 9.5Z"/><path d="M17.5 8.6Q16.6 17 17.5 25M30.7 8.6Q31.6 17 30.7 25" fill="none" stroke="${L}" stroke-width="1" opacity=".8"/><path d="M2.5 29.5Q24 34 45.5 29.5L40.5 38.5Q24 41.5 7.5 38.5Z"/><path d="M2.5 29.5Q.5 25 3.5 23M45.5 29.5Q47.5 25 44.5 22.5" fill="none" stroke-width="2"/><path d="M11 39.5l-2.5 5.5M17 40.3l-1.5 5.7M24 40.7v5.8M31 40.3l1.5 5.7M37 39.5l2.5 5.5" fill="none" stroke-width="1.3"/><path d="M8 33.5h32" fill="none" stroke="${L}" stroke-width="1" opacity=".7"/><path d="M1 47.5q3.5-2.5 7 0t7 0t7 0t7 0t7 0t7 0" fill="none" stroke-width="1.2"/>`,
    shackles: (K, L, M) => `${metalLine('M18 23.5C19 18 22 16 24 16C26 16 29 18 30 23.5', K, M, 2)}<path d="M16.4 20.5l3.4 1.2-.9 3-3.4-1.2zM31.6 20.5l-3.4 1.2.9 3 3.4-1.2z"/>${metalLine(ell(13, 32.5, 8, 8, 0), K, M, 3.6)}${metalLine(ell(35, 32.5, 8, 8, 0), K, M, 3.6)}<rect x="10.2" y="21.6" width="5.6" height="4" rx="1.2"/><rect x="32.2" y="21.6" width="5.6" height="4" rx="1.2"/><path d="M9.2 27.6a6 6 0 0 1 3.4-2.6M31.2 27.6a6 6 0 0 1 3.4-2.6" fill="none" stroke="${L}" stroke-width="1.1" opacity=".9"/><circle cx="13" cy="40.5" r="1.2" fill="${K}"/><circle cx="35" cy="40.5" r="1.2" fill="${K}"/>`,
    fasces: (K, L) => `<path d="M30.5 12.2h3.4c1.8-4.6 6.8-6.9 11-5.3c-1.9 3.4-1.9 7.4 0 10.8c-4.2 1.6-9.2-.7-11-5.3"/><path d="M36.8 8.8c1.8-.9 3.8-1.2 5.6-.8" fill="none" stroke="${L}" stroke-width="1" opacity=".85"/><rect x="22.9" y="1.5" width="2.2" height="6" rx="1"/><circle cx="24" cy="1.8" r="1.7"/>${[[16.6, 6.4], [19.6, 5], [22.6, 4.2], [25.6, 4.2], [28.6, 5], [31.6, 6.4]].map(([x, y]) => `<rect x="${x - 1.4}" y="${y}" width="3" height="${45 - y}" rx="1.4"/>`).join('')}<path d="M16 15.5l16.8 6.2M16 21.7l16.8-6.2M16 28l16.8 6.2M16 34.2l16.8-6.2" fill="none" stroke-width="1.6"/><rect x="14.2" y="11" width="20.6" height="3.4" rx="1.2"/><rect x="14.2" y="38.6" width="20.6" height="3.4" rx="1.2"/><path d="M16.2 8v34" fill="none" stroke="${L}" stroke-width=".9" opacity=".8"/>`,
    urn: (K, L) => `<g transform="rotate(14 25 11)"><rect x="19.5" y="2" width="11" height="15" rx="1.6"/><path d="M22 6.2l3 6.5 3-6.5" fill="none" stroke-width="1.3"/></g><rect x="8" y="18.5" width="32" height="4.5" rx="1.8"/><path d="M10 23H38L35 44.5H13Z"/><path d="M11 30.5h26M12 38h24" fill="none" stroke-width="1.1"/><path d="M14 25.5l1.5 17" fill="none" stroke="${L}" stroke-width="1.1" opacity=".8"/><rect x="19" y="19.6" width="10" height="2.2" rx="1" fill="${K}"/>`,
    horn: (K, L) => `<path d="M6.5 6C3 13 6.5 24 15 31.5C21 36.5 29 39.5 35.5 38.5L41 27C34 27.5 27.5 24.5 22 19.5C15 13.5 11 8.5 6.5 6Z"/><ellipse cx="38.2" cy="32.8" rx="3.6" ry="6.6" transform="rotate(24 38.2 32.8)"/><path d="M10.5 12.5l4-2.6M14.6 18.4l5-2.8M19.6 24l5.2-2.6M25.8 28.8l4.6-3.4M31.6 32.4l3.2-4" fill="none" stroke-width="1"/><path d="M8.5 10C9.5 17 13.5 24 20 29" fill="none" stroke="${L}" stroke-width="1.2" opacity=".8"/><path d="M36 21.5c-2-3-1-6.5 2-8" fill="none" stroke-width="1.2"/><circle cx="41" cy="20.5" r="3.6"/><circle cx="41" cy="20.5" r="2" fill="none" stroke-width=".8"/><circle cx="45" cy="28.5" r="2.6"/><circle cx="44" cy="40" r="3.2"/><circle cx="44" cy="40" r="1.7" fill="none" stroke-width=".8"/><circle cx="37.5" cy="44.5" r="2.8"/>`,
    scales: (K, L) => `<circle cx="24" cy="6.5" r="2.8"/><rect x="5" y="9.5" width="38" height="2.6" rx="1.3"/><rect x="22.6" y="10" width="2.8" height="30" rx="1"/><path d="M14.5 45.5h19l-3.5-5h-12z"/><path d="M8 12L3 27M8 12L13 27M40 12L35 27M40 12L45 27" fill="none" stroke-width=".9"/><path d="M1 27h14a7 4.6 0 0 1-14 0z"/><path d="M33 27h14a7 4.6 0 0 1-14 0z"/><path d="M23.6 13v26" fill="none" stroke="${L}" stroke-width=".9" opacity=".8"/>`,
    rod: (K, L, M) => `<rect x="22.4" y="5" width="3.2" height="40" rx="1.4"/><circle cx="24" cy="5" r="2.8"/>${metalLine('M29.5 9.5C33.5 13 30 16.5 24 17.5C16.5 18.8 16 23.8 24 25.5C32 27.2 32 32.5 24 33.8C17 35 17 40 23 42', K, M, 3.2)}<ellipse cx="30" cy="8.4" rx="3.4" ry="2.4" transform="rotate(-20 30 8.4)"/><circle cx="30.8" cy="7.6" r=".7" fill="${K}"/><path d="M33.2 7.2l2.6-1.2M33.4 8l2.8.6" fill="none" stroke-width=".8"/>`,
    scroll: (K, L) => `<path d="M7 11.5h34v26H7z"/><path d="M12.5 17.5h23M12.5 22h21M12.5 26.5h23M12.5 31h15" fill="none" stroke-width=".9" opacity=".75"/><rect x="3" y="8.5" width="6.5" height="32" rx="3.2"/><rect x="38.5" y="8.5" width="6.5" height="32" rx="3.2"/><path d="M5 11v27M40.5 11v27" fill="none" stroke="${L}" stroke-width="1" opacity=".85"/><path d="M29 46L45 33.5l1.5 1.7L31 47.3Z"/><path d="M45 33.5l2.4-1.6-.9 3.3z" fill="${K}"/>`,
    walls: (K, L) => `<path d="M3 46V12h2.4V9h2.6v3h2.4V9h2.6v3h2V46ZM33 46V12h2V9h2.6v3h2.4V9h2.6v3h2.4V46Z"/><path d="M15 46V22h2.2v-3h2.6v3h2.6v-3h2.6v3h2.6v-3h2.6v3h2.6V46Z"/><path d="M19 46V36.5a5 5 0 0 1 10 0V46Z" fill="${K}"/><rect x="7.2" y="18" width="3.6" height="6" rx="1.8" fill="${K}"/><rect x="37.2" y="18" width="3.6" height="6" rx="1.8" fill="${K}"/><path d="M3 30h12M33 30h12M15 29.5h18M3 38h12M33 38h12" fill="none" stroke-width=".8" opacity=".7"/><path d="M4.6 13v31M34.6 13v31" fill="none" stroke="${L}" stroke-width="1" opacity=".8"/>`,
    dagger: (K, L, M) => `${metalLine('M28.6 27.6V20.6a6 6 0 0 1 12 0v-1.8', K, M, 2.6)}<rect x="23.4" y="27" width="23" height="17.6" rx="2.6"/><circle cx="34.9" cy="33.6" r="2.1" fill="${K}"/><rect x="34.1" y="34.6" width="1.6" height="4.6" rx=".6" fill="${K}"/><path d="M25.6 29.6v12.6" fill="none" stroke="${L}" stroke-width="1" opacity=".8"/><path d="M27 31.4h-3.5M46.4 37.4h-3" fill="none" stroke-width="1"/><path d="M37.5 3.5L24.5 26.5L19.5 21.5Z"/><path d="M36 6.5L22.6 24" fill="none" stroke="${L}" stroke-width=".9" opacity=".85"/><rect x="13" y="24" width="16" height="3.4" rx="1.5" transform="rotate(45 21 25.7)"/><path d="M19.2 28.2L11 36.4l2.6 2.6 8.2-8.2Z"/><circle cx="10.4" cy="39.6" r="3"/>`,
    key: (K, L) => `<path d="M14 4a10 10 0 1 1 0 20a10 10 0 1 1 0-20zM14 9.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9z" fill-rule="evenodd"/><path d="M20.5 19.5L43.5 42.5L40.5 45.5L17.5 22.5Z"/><path d="M36.5 35.5l-5 5 3 3 5-5zM30.5 29.5l-4 4 3 3 4-4z"/><path d="M7.2 9.5a8 8 0 0 1 6-3.4M22 22l19 19" fill="none" stroke="${L}" stroke-width="1" opacity=".85"/>`,
    olive: (K, L) => `<path d="M21.5 46C22.6 40 20.6 35 22.6 29.5C20.6 26.5 17.6 25.5 15 23.5L16.6 22C19.6 23.8 22 25 23.5 27C24.6 23.6 27.6 20.6 31 19.2L32 21C29 22.6 26.4 25.6 26.4 29.8C27.4 35 25.4 40 27.6 46Z"/><path d="M24 3.5c5 0 9 2.6 10.4 6.2c4.2.6 7.6 4 7.6 8.2c0 4.6-4 8.2-8.8 8.2c-1.6 2.6-4.8 4.2-9.2 4.2s-7.6-1.6-9.2-4.2C10 26.1 6 22.5 6 17.9c0-4.2 3.4-7.6 7.6-8.2C15 6.1 19 3.5 24 3.5Z"/><path d="M11 17c3-4 7-5 10-4M27 10c4 0 7 2 8 5M17 25c3 1 6 1 9-1M30 22c2 0 5-1 6-3" fill="none" stroke-width=".9" opacity=".7"/><path d="M12 13c2-3 5-5 9-5.5" fill="none" stroke="${L}" stroke-width="1.2" opacity=".85"/><g fill="${K}" stroke="none"><ellipse cx="17" cy="20" rx="1.3" ry="1.7"/><ellipse cx="29" cy="15" rx="1.3" ry="1.7"/><ellipse cx="33.5" cy="22" rx="1.3" ry="1.7"/><ellipse cx="22.5" cy="11.5" rx="1.3" ry="1.7"/></g><path d="M8 46h32" fill="none" stroke-width="1.4"/>`,
    temple: (K, L) => `<path d="M3.5 15.5L24 4L44.5 15.5Z"/><path d="M10 14L24 6.6L38 14Z" fill="none" stroke-width=".8" opacity=".8"/><circle cx="24" cy="11.2" r="1.6" fill="${K}"/><rect x="4" y="15.5" width="40" height="4.4" rx=".8"/>${[7, 13.2, 19.4, 25.6, 31.8, 38].map(x => `<rect x="${x}" y="20" width="3.2" height="18" rx=".6"/>`).join('')}<rect x="3" y="38" width="42" height="3.2" rx=".6"/><rect x="1" y="41.2" width="46" height="3.6" rx=".6"/><path d="M5 17.6h38M8 21v16" fill="none" stroke="${L}" stroke-width=".9" opacity=".8"/>`,
    owl: (K, L) => `<path d="M7 44h34" fill="none" stroke-width="2.2"/><path d="M12.5 16C12 8.5 18 5.5 24 8.6C30 5.5 36 8.5 35.5 16C38 24.5 36 34.5 30 41H18C12 34.5 10 24.5 12.5 16Z"/><path d="M13.6 11L11.6 3.8L18.4 8ZM34.4 11L36.4 3.8L29.6 8Z"/><circle cx="18.8" cy="17" r="5.2" fill="${L}"/><circle cx="29.2" cy="17" r="5.2" fill="${L}"/><circle cx="18.8" cy="17.4" r="2.4" fill="${K}"/><circle cx="29.2" cy="17.4" r="2.4" fill="${K}"/><path d="M24 21l-2.2 3.4h4.4z" fill="${K}"/><path d="M18 28.5q2 2 4 0q2 2 4 0q2 2 4 0M20 33q2 2 4 0q2 2 4 0" fill="none" stroke-width=".9"/><path d="M13.5 24c0 7 2 12 6 16M34.5 24c0 7-2 12-6 16" fill="none" stroke-width=".9" opacity=".8"/><path d="M19 41l-1.5 3.5M22 41v3.5M26 41v3.5M29 41l1.5 3.5" fill="none" stroke-width="1.2"/>`,
    column: (K, L) => `<rect x="9" y="7" width="30" height="4.4" rx="1"/><circle cx="10.5" cy="13" r="4.4"/><circle cx="37.5" cy="13" r="4.4"/><circle cx="10.5" cy="13" r="1.6" fill="${K}"/><circle cx="37.5" cy="13" r="1.6" fill="${K}"/><rect x="13" y="11.4" width="22" height="3.6" rx="1.4"/><rect x="15" y="15" width="18" height="25"/><path d="M18.6 16v23M22.2 16v23M25.8 16v23M29.4 16v23" fill="none" stroke-width=".9" opacity=".8"/><path d="M16.6 16v23" fill="none" stroke="${L}" stroke-width="1.1" opacity=".85"/><rect x="12.5" y="40" width="23" height="3" rx="1"/><rect x="10" y="43" width="28" height="3.2" rx=".6"/>`,
    torch: (K, L) => `<path d="M21 27h6l-1.6 18.5h-2.8z"/><path d="M15.5 20.5h17l-3.2 7h-10.6z"/><path d="M16.5 23h15" fill="none" stroke-width=".9" opacity=".8"/><path d="M24 1.5c3 5 9 7.5 7.2 13.2C30.2 18 27.4 20 24 20c-4 0-7.6-2.2-7.6-6.2c0-4 3.8-5.2 3.6-9.2c2.2 2 3.2 4 4 6.4c1.2-3 .8-6 0-9.5Z"/><path d="M24 9.5c1.6 2.6 3.6 4 2.8 6.8c-.5 1.6-1.6 2.4-2.8 2.4s-2.6-.9-2.6-2.6c0-1.8 1.6-2.6 1.6-4.4c.6.8 1 1.4 1 2.2Z" fill="${L}"/>`,
    comedy: (K, L) => `${MASK}<path d="M12.5 19.5q5.5-7.5 11 0q-5.5-3.4-11 0zM24.5 19.5q5.5-7.5 11 0q-5.5-3.4-11 0z" fill="${K}"/><path d="M14 27.5q10 12 20 0q-10 5-20 0z" fill="${K}"/><path d="M12.5 14q5-4 9-2M26.5 12q4-2 9 2" fill="none" stroke-width="1.1"/><path d="M11 10.5c-.5 10 2 19 8 26" fill="none" stroke="${L}" stroke-width="1.2" opacity=".85"/>${MASK_TIES}`,
    tragedy: (K, L) => `${MASK}<path d="M13 17.2q5.5 4.6 10.5 1q-5.5-.6-10.5-1zM25 18.2q5 3.6 10.5-1q-5 .4-10.5 1z" fill="${K}"/><path d="M12.5 15q5-1 9.5 1.2M26 16.2q4.5-2.2 9.5-1.2" fill="none" stroke-width="1.1"/><path d="M16 35.5q8-9.5 16 0q-8-3.6-16 0z" fill="${K}"/><path d="M18 21.5c-.4 2-.4 3.6.4 5" fill="none" stroke="${L}" stroke-width="1"/><path d="M11 10.5c-.5 10 2 19 8 26" fill="none" stroke="${L}" stroke-width="1.2" opacity=".85"/>${MASK_TIES}`,
    helmet: (K, L, M) => `${metalLine('M5 46L41 6', K, M, 1.8)}${metalLine('M43 46L7 6', K, M, 1.8)}<path d="M41 6l4.2-3.6-1.2 5.4zM7 6L2.8 2.4 4 7.8z"/><path d="M12.5 13.5Q24-1.5 35.5 13.5Q30 9.5 24 9.5Q18 9.5 12.5 13.5Z"/><path d="M14 12.5l2.4 2M18 10.4l1.4 2.4M22 9.4l.6 2.6M26 9.4l-.6 2.6M30 10.4l-1.4 2.4M34 12.5l-2.4 2" fill="none" stroke-width=".8"/><path d="M10.5 28C10.5 17 16.5 11 24 11C31.5 11 37.5 17 37.5 28Z"/><path d="M8.5 27.5h31l-2.6 4.4H11.1Z"/><path d="M13.4 31.6C13.2 37 14.8 41.6 19.8 44.2C20.8 39.6 20.8 35.4 19.6 31.6ZM34.6 31.6C34.8 37 33.2 41.6 28.2 44.2C27.2 39.6 27.2 35.4 28.4 31.6Z"/><path d="M15.4 33.6c0 3 .8 5.6 2.6 7.6" fill="none" stroke="${L}" stroke-width=".9" opacity=".8"/><path d="M14.5 25c0-6 4-10.5 9.5-11.5" fill="none" stroke="${L}" stroke-width="1.2" opacity=".85"/>`,
    dove: (K, L) => `<path d="M19.5 27C15.5 20 13 12 12.5 4.5C17 7.5 21.5 12 24 17C25.5 20.5 26 23.5 25.5 26Z"/><path d="M16 9C18 15 21 20 23.5 24" fill="none" stroke-width=".8" opacity=".8"/><path d="M13.6 29.2L3 26.5L2 30.5L3.4 34.5L13.6 32.8Z"/><path d="M4 28.5L13 30.4M3.6 32.6L13 31.6" fill="none" stroke-width=".8"/><path d="M13 29C18 25.5 25 24.5 31 24.5C33 21 37 19 40.5 19.5C43 20 44.2 22 43.6 23.6C43 28 38.5 33.5 29 35C22 36 16 34.5 13 32.5Z"/><path d="M16 32.2c5 1.6 11 1.6 16-.6" fill="none" stroke="${L}" stroke-width="1.1" opacity=".85"/><path d="M24.5 27.5C25 18.5 27.5 10.5 32 3C34 8 35.6 13.5 35 19C34.6 22.5 33 25.5 30.5 27.8C28.5 29 26.2 29 24.5 27.5Z"/><path d="M27 25.5C27.6 19 29.4 13 32 7.5M30 26C31 21 32.6 16.5 34.2 12.6" fill="none" stroke-width=".8" opacity=".8"/><path d="M27.4 21.5C28 15.5 29.6 10.5 31.6 6.5" fill="none" stroke="${L}" stroke-width="1" opacity=".8"/><circle cx="40.4" cy="22.3" r=".9" fill="${K}"/><path d="M43.2 22.6L47 24.2L43.1 25.4Z" fill="${K}"/><path d="M45 24.8C46.4 28 46.8 31 46 35" fill="none" stroke-width="1.1"/><ellipse cx="47.2" cy="28.6" rx="2.2" ry="1" transform="rotate(50 47.2 28.6)"/><ellipse cx="44.2" cy="31.2" rx="2.2" ry="1" transform="rotate(-40 44.2 31.2)"/><ellipse cx="46.9" cy="33.6" rx="2" ry=".9" transform="rotate(40 46.9 33.6)"/>`,
    purse: (K, L) => `<path d="M15 19C8.5 25 6.5 37 12.5 42.5C18.5 46.5 29.5 46.5 35.5 42.5C41.5 37 39.5 25 33 19Z"/><path d="M14 19.5C13 13 19 10.5 21.5 14.5ZM34 19.5C35 13 29 10.5 26.5 14.5Z"/><rect x="14" y="16.5" width="20" height="3.6" rx="1.6"/><path d="M13.5 28c-1 6 .5 11 4 13.5" fill="none" stroke="${L}" stroke-width="1.2" opacity=".85"/><circle cx="24" cy="33.4" r="4.4" fill="none" stroke-width="1.1"/><path d="M24 30.4l.9 1.9 2.1.3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.4 2.1-.3z" fill="${K}"/><circle cx="40" cy="9" r="3.4"/><circle cx="40" cy="9" r="1.8" fill="none" stroke-width=".8"/><circle cx="44" cy="17" r="2.8"/><circle cx="7" cy="12" r="2.6"/>`,
    lamp: (K, L) => `<path d="M4 33C4 27 12 25 20 25H30C36 25 40 28.5 42 32C38 36.5 32 38.5 20 38.5C12 38.5 4 38 4 33Z"/><path d="M38.5 29.5l6.2-3.2v5.4z"/><path d="M43 25.5C40.5 21.5 42 15 45 10.5C46.3 15 47.5 19.5 44.5 24Z"/><path d="M43.6 23.4c-.8-2.4 0-5 1.4-7c.6 2.4.8 4.6-.4 6.8Z" fill="${L}"/><ellipse cx="21.5" cy="28.5" rx="5" ry="1.8" fill="${K}"/><path d="M4 32C0 31.5-.5 24.5 5 25.5" fill="none" stroke-width="2.2"/><rect x="13.5" y="38" width="16" height="3.2" rx="1"/><path d="M7.5 35c6 1.6 16 1.6 26 0" fill="none" stroke="${L}" stroke-width="1" opacity=".8"/>`,
    coins: (K, L) => `${[[4, 24], [18.5, 12], [33, 30]].map(([x, y]) => `<path d="M${x} ${y}v${44 - y}a5.5 2 0 0 0 11 0V${y}Z"/><ellipse cx="${x + 5.5}" cy="${y}" rx="5.5" ry="2"/>${Array.from({ length: Math.floor((44 - y) / 3.2) }, (_, i) => `<path d="M${x} ${r1(y + 3.2 * (i + 1))}a5.5 2 0 0 0 11 0" fill="none" stroke-width=".7"/>`).join('')}<path d="M${x + 1.4} ${y + 2}v${42 - y - 2}" fill="none" stroke="${L}" stroke-width="1" opacity=".8"/>`).join('')}`,
    feather: (K, L) => `<path d="M9 45C13 31 21.5 16.5 39 3.5C41.5 12 37 23 28.5 31C22.5 36.5 16 40.5 9 45Z"/><path d="M9 45Q25.5 25 39 3.5" fill="none" stroke-width="1.2"/><path d="M17 34l-4-3M21 29l-4.5-4M25.5 23.5l-4-5M30 17.5l-3.5-5.5M34 11.5l-2.5-5M20 33l5 .5M24.5 28.5h6M29 23l5.5-1M33 17l4.5-2" fill="none" stroke-width=".8" opacity=".75"/><path d="M11 41c6-11 13-22 24-32" fill="none" stroke="${L}" stroke-width="1" opacity=".7"/><path d="M30 44q4-2.5 8 0t8 0" fill="none" stroke-width="1.1"/>`,
    lyre: (K, L) => `<path d="M16.8 31.2C10.2 27 6.6 20 8 13.2C9 8.6 12 5.6 15.6 6C14.6 8 14.4 10 15.3 11.6C12.8 16 14.2 23 19.8 29.4ZM31.2 31.2C37.8 27 41.4 20 40 13.2C39 8.6 36 5.6 32.4 6C33.4 8 33.6 10 32.7 11.6C35.2 16 33.8 23 28.2 29.4Z"/><path d="M10.4 15c-.4 4 .6 8 3 11.4" fill="none" stroke="${L}" stroke-width="1" opacity=".85"/><rect x="9.6" y="9.6" width="28.8" height="3" rx="1.5"/><circle cx="9.6" cy="11.1" r="2"/><circle cx="38.4" cy="11.1" r="2"/><path d="M19.5 12.6V38.6M22.5 12.6V38.6M25.5 12.6V38.6M28.5 12.6V38.6" fill="none" stroke-width=".7"/><path d="M13 37C13 31 18 28.6 24 28.6S35 31 35 37S30 45.6 24 45.6S13 43 13 37Z"/><circle cx="24" cy="36.4" r="3.4" fill="${K}" opacity=".8"/><path d="M19.5 38.6h9" fill="none" stroke-width="1.6"/><rect x="18.6" y="41.2" width="10.8" height="2.2" rx="1"/><path d="M15.4 34.4c.6-2.4 2.6-4 5.2-4.6" fill="none" stroke="${L}" stroke-width="1" opacity=".85"/><path d="M19.5 12.6V28.8M22.5 12.6V28.8M25.5 12.6V28.8M28.5 12.6V28.8" fill="none" stroke="${L}" stroke-width=".35" opacity=".9"/>`,
    arena: (K, L) => `<path d="M2.5 16C10 12 38 12 45.5 16V45H2.5Z"/><path d="M2.5 23.5h43M2.5 33.5h43" fill="none" stroke-width="1"/><g fill="${K}" stroke="none">${Array.from({ length: 8 }, (_, i) => { const x = r1(4.2 + i * 5.3); return `<path d="M${x} 45v-6.2a1.7 1.7 0 0 1 3.4 0V45z"/><path d="M${x} 33v-5.4a1.7 1.7 0 0 1 3.4 0V33z"/><rect x="${r1(x + .7)}" y="17.6" width="2" height="3.4" rx=".6"/>`; }).join('')}</g><path d="M4 17.5c8-3 32-3 40 0" fill="none" stroke="${L}" stroke-width="1" opacity=".85"/>`,
    sphere: (K, L, M) => `<path d="M24 37v5.5" fill="none" stroke-width="2.4"/><path d="M15 46.5h18l-3-4.4h-12z"/>${metalLine('M8 21a16 16 0 1 0 32 0a16 16 0 1 0-32 0', K, M, 2)}<g transform="rotate(-22 24 21)">${metalLine('M8 21a16 5.6 0 1 0 32 0a16 5.6 0 1 0-32 0', K, M, 2)}</g><g transform="rotate(18 24 21)">${metalLine('M18.4 21a5.6 16 0 1 0 11.2 0a5.6 16 0 1 0-11.2 0', K, M, 2)}</g><path d="M17.5 3.5l13 35" fill="none" stroke-width="1.4"/><circle cx="24" cy="21" r="4.4"/><path d="M21.5 19.5a3 3 0 0 1 3-1.6" fill="none" stroke="${L}" stroke-width="1"/>`,
    eye: (K, L) => `<path d="${Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, b = i % 2 ? 19.5 : 23; return `M${r1(24 + 14.5 * Math.cos(a))} ${r1(24 + 14.5 * Math.sin(a))}L${r1(24 + b * Math.cos(a))} ${r1(24 + b * Math.sin(a))}`; }).join('')}" fill="none" stroke-width="1.5"/><path d="M5 24C11 13 37 13 43 24C37 35 11 35 5 24Z"/><circle cx="24" cy="24" r="7.4" fill="${L}"/><circle cx="24" cy="24" r="5.6"/><path d="M24 22.8a1.2 1.2 0 1 1-1.2 1.2a2.4 2.4 0 0 1 2.4-2.4a3.6 3.6 0 0 1 3.6 3.6" fill="none" stroke-width=".8"/><circle cx="24" cy="24" r="2" fill="${K}"/><circle cx="26" cy="22" r="1" fill="${L}" stroke="none"/><circle cx="41.5" cy="5.5" r="2.4"/><path d="M39.6 7.4l-6 6M41 8.6l-4.4 4.4M38.4 6.2l-4.4 4.4" fill="none" stroke-width=".9"/>`,
    pot: (K, L) => `<rect x="14" y="7" width="20" height="4.4" rx="1.6"/><path d="M16 11h16v2.6c6.4 3 10.4 9 10.4 16C42.4 38.5 35 45 24 45S5.6 38.5 5.6 29.6c0-7 4-13 10.4-16Z"/><path d="M8.6 24.5h30.8M7.4 32h33.2" fill="none" stroke-width=".9"/><path d="M10.5 28.3q3.4-2.6 6.8 0t6.8 0t6.8 0t6.8 0" fill="none" stroke-width=".9" opacity=".8"/><path d="M10 20c-2.5 4-3 9-1.6 13" fill="none" stroke="${L}" stroke-width="1.2" opacity=".85"/>`,
    /* the figures' motifs */
    wreath: (K, L) => {
      const leaf = (a, i, side) => { const t = a * Math.PI / 180, r = 15.5 + (i % 2 ? 2 : -2), x = 24 + r * Math.cos(t), y = 25 + r * Math.sin(t); return `<path d="${ell(x, y, 4.4, 1.9, a + 90 + side * 30)}Z"/>`; };
      let lv = '';
      for (let i = 0; i < 7; i++) lv += leaf(116 + i * 21, i, -1) + leaf(64 - i * 21, i, 1);
      return `<path d="${ell(24, 25, 15.5, 15.5, 0, 112, 252)}" fill="none" stroke-width="1.7"/><path d="${ell(24, 25, 15.5, 15.5, 0, -72, 68)}" fill="none" stroke-width="1.7"/>${lv}`
        + `<path d="M24 39.5l-6 7.5 3.2-.6 1.2 2.6 1.6-6.2 1.6 6.2 1.2-2.6 3.2.6z"/><circle cx="24" cy="39.5" r="2.6"/><path d="M11.5 19c-1.4 3.4-1.6 7-.6 10.5" fill="none" stroke="${L}" stroke-width="1" opacity=".85"/>`;
    },
    tablet: (K, L) => `<g transform="rotate(-7 14 25)"><rect x="4" y="8" width="19" height="31" rx="1.6"/><rect x="7" y="11" width="13" height="25" rx=".8" fill="${K}" opacity=".35"/><path d="M9 16h9M9 20.5h7M9 25h9M9 29.5h6" fill="none" stroke="${L}" stroke-width=".9" opacity=".9"/></g>`
      + `<g transform="rotate(7 34 25)"><rect x="25" y="8" width="19" height="31" rx="1.6"/><rect x="28" y="11" width="13" height="25" rx=".8" fill="${K}" opacity=".35"/><path d="M30 16h9M30 20.5h8M30 25h5" fill="none" stroke="${L}" stroke-width=".9" opacity=".9"/></g>`
      + `<path d="M22.2 14c1.2.9 2.4.9 3.6 0M22.2 33c1.2.9 2.4.9 3.6 0" fill="none" stroke-width="1.5"/><path d="M31.5 47.5L45.5 30.5l1.6 1.3L33.2 48.6Z"/><path d="M45.5 30.5l1.9-2.1-.3 3.4z" fill="${K}"/>`,
    amphora: (K, L, M) => `<rect x="15.5" y="3" width="11" height="3.2" rx="1"/><path d="M17.6 6h6.8v5.6c6.6 2.2 10.4 8 10.4 15.4c0 7-4.6 12.4-8.8 15.4l-1 4.6h-7l-1-4.6C12.8 39.4 8 34 8 27c0-7.4 3.8-13.2 9.6-15.4Z"/>`
      + `<path d="M17.4 9.4C11.6 9.4 10.2 14 12.6 17.4M24.6 9.4c5.8 0 7.2 4.6 4.8 8" fill="none" stroke-width="2.4"/><path d="M10.6 25h20.8M11 30.6h20" fill="none" stroke-width=".9" opacity=".75"/>`
      + `<path d="M12.6 22c-1 5 0 10 3.4 13.4" fill="none" stroke="${L}" stroke-width="1.2" opacity=".85"/>${metalLine('M40.5 25V9.6M35.8 14.2L40.5 8.8l4.7 5.4', K, M, 2.4)}`,
    anvil: (K, L) => `<path d="M3 15.5h31c4.6 0 9.2 1.6 11.2 4.2c-3.6 1.4-7.6 2.3-11.2 2.6c-2 .2-3 1.4-3 3.2V29c0 2.4 1.6 4 4 4.5V37H13v-3.5c2.4-.5 4-2.1 4-4.5v-3.5c0-1.8-1-3-3-3.2C9.4 23.9 5.4 20.4 3 18Z"/>`
      + `<rect x="9" y="37" width="28" height="4" rx="1"/><rect x="6" y="41" width="34" height="4.4" rx="1"/><path d="M5 17.2h28" fill="none" stroke="${L}" stroke-width="1.1" opacity=".85"/>`
      + `<g transform="rotate(-24 30 8)"><rect x="15" y="6.6" width="22" height="2.8" rx="1.2"/><rect x="33.5" y="2" width="7.5" height="12" rx="1.2"/><path d="M35 3.6v8.8" fill="none" stroke="${L}" stroke-width=".9" opacity=".8"/></g>`,
    tables: (K, L) => [[4.5, -4], [24.5, 4]].map(([x, r]) => `<g transform="rotate(${r} ${x + 9.5} 28)"><path d="M${x} 46V14.5a9.5 9.5 0 0 1 19 0V46Z"/>`
      + `<path d="M${x + 4} 20h11M${x + 4} 25h11M${x + 4} 30h11M${x + 4} 35h11M${x + 4} 40h7" fill="none" stroke-width=".9" opacity=".75"/><path d="M${x + 2} 15.5v28.5" fill="none" stroke="${L}" stroke-width="1" opacity=".85"/></g>`).join(''),
    aureus: (K, L) => `<circle cx="24" cy="24" r="20.5"/><circle cx="24" cy="24" r="16.6" fill="none" stroke-width="1.1"/>`
      + Array.from({ length: 24 }, (_, i) => { const a = i * 15 * Math.PI / 180; return `<circle cx="${r1(24 + 18.6 * Math.cos(a))}" cy="${r1(24 + 18.6 * Math.sin(a))}" r=".75" fill="${K}"/>`; }).join('')
      + `<path d="M24 13.6c1.7 0 2.8 1.3 2.8 2.8l-1 .9 1.4 1.8c3.6-2.6 8-3.4 12-2.2c-2.2 1.5-3.6 3.1-4.4 5.3c-2.3.2-4.1 1-5.5 2.4l1.6 6.6l-3-2.3l-1.9 4.5l-1.9-4.5l-3 2.3l1.6-6.6c-1.4-1.4-3.2-2.2-5.5-2.4c-.8-2.2-2.2-3.8-4.4-5.3c4-1.2 8.4-.4 12 2.2l1.4-1.8l-1-.9c0-1.5 1.1-2.8 2.8-2.8Z" fill="${K}"/>`
      + `<path d="M9.6 16.5a16.8 16.8 0 0 1 8.8-8.4" fill="none" stroke="${L}" stroke-width="1.2" opacity=".85"/>`
  };
  const STARS = [[12, 30, 1], [24, 10, .8], [33, 24, .7], [46, 6, 1.1], [78, 8, .8], [88, 22, 1], [99, 12, .7], [108, 28, .9], [70, 4, .6], [52, 18, .6], [114, 8, .8], [6, 14, .7]];
  /* a face's drawing keeps its number for the visit, the first of that face on the page one and the second another (artUse,
     begun anew by view): numbered afresh at each drawing, a hand on the page was never the same page twice, so the clock's
     and the saves' redraws, which leave an unchanged page alone, drew it all again */
  let artN = 0, artUse = {}; const artNo = {}, artId = (w, c) => { const k = w + c.s + c.up, i = k + (artUse[k] = (artUse[k] || 0) + 1); return 'prpA' + (artNo[i] || (artNo[i] = ++artN)); };
  /* the window of a card (c: ppCard's; dir: the words on its foot; tags: pills for its top corner) */
  function artSvg(c, dir, tags) {
    if (!c) return '';
    const T = ART_TONE[c.kind] || ART_TONE.stance, id = artId('w', c), M = `url(#${id}m)`, draw = ART[artName(c)] || ART.scroll, motif = draw(T.k, T.l, M);
    let air = '';
    if (c.kind === 'good') {
      const rays = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 2 * Math.PI, b = a + Math.PI / 36; return `M60 34L${r1(60 + 90 * Math.cos(a))} ${r1(34 + 90 * Math.sin(a))}L${r1(60 + 90 * Math.cos(b))} ${r1(34 + 90 * Math.sin(b))}Z`; }).join('');
      air = `<path d="${rays}" fill="#fff" opacity=".38"/><circle cx="60" cy="34" r="19" fill="#fff" opacity=".4"/><path d="M17 15q2.4-2 4.8 0q2.4-2 4.8 0M93 11q2-1.6 4 0q2-1.6 4 0M101 18q1.6-1.3 3.2 0q1.6-1.3 3.2 0" fill="none" stroke="${T.k}" stroke-width=".8" opacity=".45"/>`;
    } else if (c.kind === 'bad') {
      air = `<circle cx="92" cy="46" r="10" fill="#f39a78" opacity=".55"/><g fill="none" stroke="${T.k}" stroke-linecap="round" opacity=".13"><path d="M12 56C6 46 18 40 12 30C8 24 14 17 21 15" stroke-width="6"/><path d="M106 56C112 47 101 41 107 31C110 25 105 19 99 17" stroke-width="5"/><path d="M30 58C27 52 33 48 30 43" stroke-width="4"/></g><g fill="#ff7a45" opacity=".75"><circle cx="20" cy="40" r=".9"/><circle cx="27" cy="31" r=".7"/><circle cx="96" cy="34" r=".8"/><circle cx="103" cy="24" r=".6"/><circle cx="88" cy="28" r=".6"/></g>`;
    } else {
      air = `<g fill="#fff">${STARS.map(([x, y, s]) => `<path d="M${x} ${r1(y - 2.4 * s)}l${r1(.6 * s)} ${r1(1.8 * s)} ${r1(1.8 * s)} ${r1(.6 * s)}-${r1(1.8 * s)} ${r1(.6 * s)}-${r1(.6 * s)} ${r1(1.8 * s)}-${r1(.6 * s)}-${r1(1.8 * s)}-${r1(1.8 * s)}-${r1(.6 * s)} ${r1(1.8 * s)}-${r1(.6 * s)}z"/>`).join('')}</g><path d="M104 5a7.5 7.5 0 1 0 7 10.4a6 6 0 1 1-7-10.4z" fill="#fff" opacity=".9"/>`;
    }
    const tree = (x, y, h) => `<path d="M${x} ${y}C${r1(x - 2.6)} ${r1(y - h * .45)} ${r1(x - 1.4)} ${r1(y - h * .8)} ${x} ${y - h}C${r1(x + 1.4)} ${r1(y - h * .8)} ${r1(x + 2.6)} ${r1(y - h * .45)} ${x} ${y}Z"/>`;
    /* two layers: the landscape fills the window whatever its shape (slice); the motif is always whole (meet) */
    return `<span class="prp-art" aria-hidden="true"><svg class="prp-art-bg" viewBox="0 0 120 72" preserveAspectRatio="xMidYMid slice" focusable="false"><defs>`
      + `<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T.sky[0]}"/><stop offset="1" stop-color="${T.sky[1]}"/></linearGradient>`
      + `<radialGradient id="${id}g" cx=".5" cy=".47" r=".5"><stop offset="0" stop-color="${T.glow}"/><stop offset="1" stop-color="${T.glow}" stop-opacity="0"/></radialGradient></defs>`
      + `<rect width="120" height="72" fill="url(#${id}s)"/><ellipse cx="60" cy="34" rx="58" ry="40" fill="url(#${id}g)"/>${air}`
      + `<path d="M0 55Q22 45 46 51T92 48T120 50V72H0Z" fill="${T.hill[0]}"/><path d="M86 49.6h11l-5.5-3zM87 50.4h9v.9h-9zM87.6 51.3h.9v3.2h-.9zM90 51.3h.9v3.2h-.9zM92.4 51.3h.9v3.2h-.9zM94.8 51.3h.9v3.2h-.9z" fill="${T.hill[1]}" opacity=".7"/>`
      + `<path d="M0 63Q30 54 62 60T120 58V72H0Z" fill="${T.hill[1]}"/><g fill="${T.tree}">${tree(13, 60, 21)}${tree(19.5, 61.5, 15)}${tree(106, 59, 20)}${tree(100, 60.5, 13)}</g></svg>`
      + `<svg class="prp-art-m" viewBox="-6 -4 60 58" preserveAspectRatio="xMidYMid meet" focusable="false"><defs>`
      + `<linearGradient id="${id}m" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${T.m[0]}"/><stop offset=".5" stop-color="${T.m[1]}"/><stop offset="1" stop-color="${T.m[2]}"/></linearGradient></defs>`
      + `<ellipse cx="24" cy="49.5" rx="20" ry="3" fill="${T.k}" opacity=".26"/>`
      + `<g stroke="${T.k}" stroke-width="1.05" stroke-linejoin="round" stroke-linecap="round">`
      + `<g transform="translate(.9 1.3)" fill="${T.k}" opacity=".3">${motif}</g><g fill="${M}">${motif}</g></g></svg>${dir ? `<span class="prp-dir">${dir}</span>` : ''}${tags ? `<span class="prp-tags">${tags}</span>` : ''}</span>`;
  }

  /* the medallion of a match row: the motif alone, on a disc of its kind's sky */
  function artMedal(c) {
    if (!c) return '';
    const T = ART_TONE[c.kind] || ART_TONE.stance, id = artId('m', c), M = `url(#${id}m)`, motif = (ART[artName(c)] || ART.scroll)(T.k, T.l, M);
    return `<svg class="prp-md" viewBox="-10 -9 68 68" aria-hidden="true" focusable="false"><defs><radialGradient id="${id}r" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="${T.glow}"/><stop offset="1" stop-color="${T.sky[1]}"/></radialGradient>`
      + `<linearGradient id="${id}m" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${T.m[0]}"/><stop offset=".5" stop-color="${T.m[1]}"/><stop offset="1" stop-color="${T.m[2]}"/></linearGradient></defs>`
      + `<circle cx="24" cy="25" r="33" fill="url(#${id}r)" stroke="${T.m[1]}" stroke-width="2.4"/><g stroke="${T.k}" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round">`
      + `<g transform="translate(.9 1.3)" fill="${T.k}" opacity=".3">${motif}</g><g fill="${M}">${motif}</g></g></svg>`;
  }
  function cardHtml(P, id, i, o) {
    const c = P.ppCard(id); if (!c) return '';
    const T = thOf(P, o.th), nm = T ? P.ppThemeCard(o.th, id) : c.t, rule = ruleOf(P, c);
    const v = P.ppVal(myNums(P), c.s), on = PRP.pick.includes(i), def = o.def.includes(i), hint = (o.hint || []).includes(i), their = (o.their || []).includes(i);
    const pl = o.down ? '' : placeOf(P, c, v), gp = o.down || o.tu ? '' : cardPlace(P, id);
    const cd = myCd(P, PRP.st);
    const tags = `${def && !o.down ? '<span class="prp-tag">Your defence</span>' : ''}${hint ? '<span class="prp-tag prp-tag-hint">Marked by the Magister</span>' : ''}${their ? '<span class="prp-tag prp-tag-their">Ludus Magnus lays this</span>' : ''}`;
    /* themed: the theme's name for the card, big; the stat it stands for and which number wins, small */
    const small = T ? `<span class="prp-n prt-st">${esc(c.t)} <span class="prt-ar" aria-hidden="true">${rule.a}</span></span>` : `<span class="prp-n">${esc(c.n)}</span>`;
    const face = `<span class="prp-face${T ? ' prt-face' : ''}"${thStyle(T)}><span class="prp-orn"></span>${T ? `<span class="prt-cb" aria-hidden="true">${thIcon(o.th)}</span>` : ''}${artSvg(c, rule.t, tags)}<span class="prp-t">${esc(nm)}</span>${small}<span class="prp-v num">${numU(P, c.s, v)}</span>${c.mid ? `${target(P, [{ v, cls: 'me' }])}<span class="prm-off${isBull(P, v) ? ' bull' : ''}">${offTxt(P, v)}</span>` : ''}${gp ? `<span class="prp-pl prb-gpl">${esc(gp)}</span>` : ''}${pl ? `<span class="prp-pl">${esc(pl)}</span>` : ''}<span class="prp-sheen"></span></span>`;
    const label = o.down ? 'A card, face down' : `${nm}${T ? ' (' + c.t + ')' : ''}: ${rule.l}. ${S.nation.name}: ${numU(P, c.s, v)}${c.mid ? ', ' + offTxt(P, v) : ''}${gp ? ', ' + gp : ''}${pl ? ', ' + pl : ''}${def ? '. In your defence' : ''}${hint ? '. Marked by the Magister' : ''}${their ? '. Ludus Magnus lays this' : ''}`;
    return `<button type="button" class="prp-card prp-k-${c.kind}${faceCls(P, cd)}${on ? ' on' : ''}${def && !o.down ? ' def' : ''}${hint ? ' hint' : ''}${their ? ' their' : ''}" data-prp="pick" data-i="${i}" aria-pressed="${on}" aria-label="${esc(label)}" style="--prp-d:${i}"${o.dis ? ' disabled' : ''}><span class="prp-in">${face}<span class="prp-back">${backOf(P, cd, S.nation.name)}</span></span></button>`;
  }
  /* the theme's five cards: dealt again each time another theme is chosen */
  function handHtml(P, st, open, th) {
    const hand = handOf(P, th), def = st.open ? defOf(P, st, th).p : [];
    const down = !open && !PRP.peek, now = Date.now();
    if (open && PRP.dealt !== th) { PRP.dealt = th; PRP.dealtAt = now; }
    const dealing = open && now - PRP.dealtAt < 2200 && !PRP.pick.length && !reduced(); /* dealt once: a pick does not deal again */
    const cards = hand.map((id, i) => cardHtml(P, id, i, { th, def, down, dis: !open || !!PRP.busy })).join('');
    const cls = `prp-hand${midCls(P, th)}${down ? ' prp-down' : ''}${dealing || (!open && PRP.peek && now - PRP.peekAt < 2200) ? ' prp-deal' : ''}`;
    const T = thOf(P, th);
    return `<div class="${cls}"${thStyle(T)} role="group" aria-label="${esc(T ? T.n + ': its five cards' : 'The cards')}">${cards}</div>`;
  }
  /* the theme's band over its hand: its emblem, its name, its opening line (why: why it was offered) */
  function bandHtml(P, k, why, btn) {
    const T = thOf(P, k); if (!T) return '';
    return `<div class="prt-band${T.ev ? ' prt-ev-' + T.ev : ''}"${thStyle(T)}><span class="prt-bi">${thIcon(k)}</span><div class="prt-bt">${why ? `<p class="prt-why">${esc(why)}</p>` : ''}<h2 class="prt-n">${esc(T.n)}</h2><p class="prt-line"><i>${esc(T.line)}</i></p></div>${btn || ''}</div>`;
  }
  function actsHtml(P, st, th) {
    const hand = handOf(P, th), n = PRP.pick.length, me = st.me || {}, tickets = Math.max(0, +me.tickets || 0), inT = esc(P.ppThemeIn(th));
    const t = i => esc(P.ppThemeCard(th, hand[i]));
    const d = defOf(P, st, th), ok = n === P.PP.PICKS && !PRP.busy;
    const autoBtn = d.auto ? '' : `<button type="button" class="btn ghost small" data-prp="def-auto"${PRP.busy ? ' disabled' : ''}>Back to your strongest</button>`;
    const defNote = `<p class="hint prp-defnote">Your defence ${inT}: <b>${t(d.p[0])}</b> and <b>${t(d.p[1])}</b>${d.auto ? ', your two strongest cards in it, chosen for you. Pick two and press Defend with these to choose your own.' : '. They play for you while you are away.'}</p>${d.old ? '<p class="hint prp-defnote prp-defold">The cards of this theme have changed: your defence plays its two strongest until you choose it again.</p>' : ''}`;
    if (PRP.defTh) {
      const say = n === P.PP.PICKS ? `Defend ${inT} with <b>${t(PRP.pick[0])}</b> and <b>${t(PRP.pick[1])}</b>?` : n === 1 ? `<b>${t(PRP.pick[0])}</b> and one more card.` : `Pick the two cards that defend for you ${inT}.`;
      return `<div class="prp-acts"><p class="prp-say" aria-live="polite">${say}</p>
        <div class="prp-btns"><button type="button" class="btn" id="prp-defend" data-prp="defend"${ok ? '' : ' disabled'}>${PRP.busy === 'defend' ? 'Saving…' : 'Defend with these'}</button>${autoBtn}<button type="button" class="btn ghost" data-prp="def-x">Done</button></div>${defNote}</div>`;
    }
    const ch = PRP.ch, cur = ch ? null : drCur(), chNm = ch ? `<b data-no-tr="">${esc(ch.nm)}</b>` : '', drNm = cur ? `<b data-no-tr="">${esc(cur.nm || 'A nation')}</b>` : '';
    const fr = isFr(), rv = isRv();
    const say = n === P.PP.PICKS ? `${fr ? `Play ${chNm} a friendly` : rv ? `Take revenge on ${chNm}` : ch ? `Challenge ${chNm}` : 'Play'} ${inT}${cur ? ` against ${drNm}` : ''} with <b>${t(PRP.pick[0])}</b> and <b>${t(PRP.pick[1])}</b>?` : n === 1 ? `<b>${t(PRP.pick[0])}</b> and one more card.` : ch ? `Pick the two cards you think ${esc(S.nation.name)} beats ${chNm} with.` : cur ? `Pick the two cards you think ${esc(S.nation.name)} beats ${drNm} with.` : `Pick the two cards you think ${esc(S.nation.name)} wins with.`;
    return `<div class="prp-acts"><p class="prp-say" aria-live="polite">${say}</p>
      <div class="prp-btns"><button type="button" class="btn" id="prp-play" data-prp="play"${ok && (tickets || fr) ? '' : ' disabled'}>${PRP.busy === 'play' ? (fr || rv ? 'Playing…' : ch ? 'Challenging…' : cur ? 'Playing…' : 'Finding a nation…') : fr ? 'Play the friendly' : rv ? 'Take revenge' : ch ? 'Challenge' : 'Play'}</button>
      <button type="button" class="btn ghost" id="prp-defend" data-prp="defend"${ok ? '' : ' disabled'}>${PRP.busy === 'defend' ? 'Saving…' : 'Defend with these'}</button>${autoBtn}</div>
      ${tickets || fr ? '' : `<p class="hint prp-out-of">You have no ranked matches left just now. ${P.ppMoreText(0, Date.now())}; your defence still plays.</p>`}
      ${defNote}</div>`;
  }
  /* ── the draw (docs/par-pari.md › Who you meet): five nations of the group, face down in a fan; the Lot's turned over
     and lifted out of it, a swapped one left face up and greyed; and the nation's card: its flag, name, region, group,
     Seals and season, its own card back, and what a win and a loss would do ── */
  const DRAW_BACK = '<svg viewBox="0 0 60 84" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><pattern id="prd-pt" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 5h10" stroke="#6b2a5e" stroke-width="3"/></pattern></defs><rect width="60" height="84" fill="#4a1d45"/><rect width="60" height="84" fill="url(#prd-pt)"/><rect x="4" y="4" width="52" height="76" rx="5" fill="none" stroke="#d9b75f" stroke-width="1.4"/><circle cx="30" cy="42" r="12.5" fill="#4a1d45" stroke="#d9b75f" stroke-width="1.4"/><text x="30" y="47" text-anchor="middle" font-family="Georgia,serif" font-size="14" font-weight="700" fill="#d9b75f">PP</text></svg>';
  const stakeOf = v => { const d = Math.round(+v || 0); return `<b class="num">${d ? signed(d) : '0'}</b>`; };
  function drFan(P, d, fresh) {
    const cur = drCur(), n = Math.max(P.PP.DRAW, d ? +d.n || 0 : 0, ...(d ? d.cards.map(c => (+c.at || 0) + 1) : [0]));
    const byAt = new Map((d ? d.cards : []).map(c => [+c.at, c]));
    const fan = Array.from({ length: n }, (_, i) => {
      const c = byAt.get(i), on = !!c && c === cur, out = !!c && !on;
      const turn = on && fresh, lbl = !c ? 'A nation, face down' : on ? `${c.nm}, turned over by the Lot` : `${c.nm}, swapped`;
      return `<span class="prd-f${on ? ' on' : ''}${out ? ' out' : ''}${c ? '' : ' prp-down'}${turn ? ' prd-turn' : ''}" style="--prd-i:${(i - (n - 1) / 2).toFixed(1)};--prp-d:${i}" role="img" aria-label="${esc(lbl)}">
        <span class="prp-in"><span class="prd-ff">${c ? `<span class="prd-ffl">${sideFlag(c) || '<span class="prp-fl0"></span>'}</span><span class="prd-fn">${esc(c.nm || '')}</span>` : ''}${out ? '<span class="prd-sw">Swapped</span>' : ''}</span><span class="prp-back">${DRAW_BACK}</span></span></span>`;
    }).join('');
    const me = PRP.st && PRP.st.me ? P.ppGroup(+PRP.st.me.s || 0, seasonK()) : null, of = me ? ` of ${esc(me.n)}` : '';
    const cap = !d ? '' : d.cards.length > 1 ? `${n} drawn${of} · the Lot turned another over · swap used` : `${n} drawn${of} · the Lot turned one over`;
    return `<div class="prd-fanw"><div class="prd-fan${d && fresh && PRP.drHow === 'find' ? ' prd-deal' : ''}" aria-label="${esc(d ? `The ${n} nations drawn` : `${n} nations are drawn when you press Find a match`)}">${fan}</div>${cap ? `<p class="prd-cap">${cap}</p>` : ''}</div>`;
  }
  function drCard(P, st, c, fresh) {
    const me = st.me || {}, npc = !!c.npc, s = +c.s || 0, rec = `${+c.w || 0} won · ${+c.l || 0} lost${+c.d ? ` · ${+c.d} drawn` : ''}`;
    const d = PRP.dr, sw = d ? Math.max(0, +d.sw || 0) : 0, used = d && d.cards.length > 1;
    const swapBtn = sw > 0
      ? `<button type="button" class="btn ghost prd-swb" data-prp="swap"${PRP.busy ? ' disabled' : ''}><svg class="prd-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${PRP.busy === 'swap' ? 'Swapping…' : 'Swap'} <small>${sw} free</small></span></button>`
      : `<p class="prd-used">${used ? 'Your free swap is used: this is the nation you meet.' : 'No swap left for this match.'}</p>`;
    const fw = c.fw && +c.win > 0 ? `<p class="prd-fw">Your first win of the day: <b>+${P.PP.FIRST_WIN}</b> in that</p>` : '';
    const come = c.bk && +c.win > 0 ? `<p class="prd-fw">Your comeback: <b>+${P.PP.COME_BONUS}</b> in that</p>` : '', run = (+me.st || 0) + 1, pot = c.pot && (+c.pot.a > 0 || +c.pot.p > 0) ? c.pot : null;
    const potLn = pot ? `<p class="prd-fw prd-pot">${run > 1 ? `Win this for ${run} in a row: ` : 'A win: '}${pot.p ? `the Pot is full, and its <b>${+pot.p}</b> Seals are in that` : `<b>+${+pot.a}</b> in the Pot, ${+pot.t} Seals in all`}${+me.pt > 0 ? '. A loss empties it' : ''}</p>` : '';
    const who = npc ? `A computer nation of ${esc(regName(c.rg))}: half the Seals, won or lost` : esc(regName(c.rg));
    const fresh2 = fresh ? (PRP.drHow === 'swap' ? ' prd-in prd-in-sw' : ' prd-in') : '';
    return `<article class="prd-card${npc ? ' prd-npc' : ''}${fresh2}" aria-label="${esc(`Your opponent: ${c.nm || 'A nation'}`)}" aria-live="polite">
      <div class="prd-ban" aria-hidden="true">${sideFlag(c) || '<span class="prp-fl0"></span>'}<span class="prd-shade"></span></div>
      <div class="prd-body">
        <p class="prd-eye">${used ? 'Your opponent · swapped in' : 'Your opponent'}</p>
        <h3 class="prd-nm" data-no-tr="">${esc(c.nm || 'A nation')}${marks(c)}</h3>
        <p class="prd-rg">${who}</p>
        ${npc ? '' : `<div class="prd-row">${groupBadge(P, s, true, c.gn)}<span class="prd-s"><b class="num">${big(s)}</b> Seals</span><span class="prd-rec">${rec}</span></div>`}
        <div class="prd-stk" aria-label="${esc(`A win ${signed(Math.round(+c.win || 0))} Seals, a loss ${signed(Math.round(+c.loss || 0))}`)}"><span class="prd-w">Win ${stakeOf(c.win)}</span><span class="prd-l">Loss ${stakeOf(c.loss)}</span>${npc ? '' : `<span class="prd-gap">${(() => { const gap = s - (+me.s || 0); return gap > 0 ? `${big(gap)} above you` : gap < 0 ? `${big(-gap)} below you` : 'level with you'; })()}</span>`}</div>
        ${fw}${come}${potLn}
      </div>
      <div class="prd-side">${npc ? '' : `<span class="prd-their" title="Their cards">${miniOf(P, c.cd, c.nm || '')}<small>Their cards</small></span>`}${swapBtn}</div>
    </article>`;
  }
  function drawHtml(P, st) {
    if (PRP.ch) return '';
    const d = PRP.dr, cur = drCur(), fresh = !!d && Date.now() - (PRP.drAt || 0) < 2600 && !reduced();
    const n = P.PP.DRAW;
    if (!d || !cur) return PRP.found ? '' : `<div class="prd prd-wait">${drFan(P, null, false)}<div class="prd-tx"><p class="prd-h">Who you meet</p><p class="hint">Find a match draws ${n} nations of your group from every region, face down, and the Lot turns one over: the nation you play. You see it before you choose the theme, and you have <b>${P.PP.SWAPS} free swap</b> a match for another of the ${n}.</p></div></div>`;
    /* how far the dealing has gone (--prd-el): a page drawn again meanwhile carries the animations on from there instead
       of starting them again */
    const el = fresh ? Math.max(0, (Date.now() - (PRP.drAt || 0)) / 1000) : 0;
    return `<div class="prd"${fresh ? ` style="--prd-el:${el.toFixed(2)}s"` : ''}>${drFan(P, d, fresh)}${drCard(P, st, cur, fresh)}</div>`;
  }
  /* the nation of the draw over the hand, once a theme is chosen */
  function drStrip(P, st) {
    if (PRP.ch || PRP.defTh) return '';
    const c = drCur(), d = PRP.dr; if (!c) return '';
    const sw = d ? Math.max(0, +d.sw || 0) : 0;
    return `<div class="prd-strip" role="note"><span class="prd-sfl">${sideFlag(c) || '<span class="prp-fl0" aria-hidden="true"></span>'}</span>
      <p><span class="prd-eye">Against</span> <b data-no-tr="">${esc(c.nm || 'A nation')}</b>${marks(c)} <span class="prd-sm">${c.npc ? 'a computer nation, ' : c.gn ? esc(c.gn) + ' · ' : ''}${esc(regName(c.rg))}</span>
        <span class="prd-stk sm"><span class="prd-w">Win ${stakeOf(c.win)}</span><span class="prd-l">Loss ${stakeOf(c.loss)}</span></span></p>
      ${sw > 0 ? `<button type="button" class="btn ghost small" data-prp="swap"${PRP.busy ? ' disabled' : ''}>${PRP.busy === 'swap' ? 'Swapping…' : `Swap · ${sw} free`}</button>` : ''}</div>`;
  }
  /* ── the next match (docs/par-pari.md › Themes): Find a match turns over the four themes offered; choosing one deals
     its five cards ── */
  const allMid = (P, k) => handOf(P, k).length > 0 && handOf(P, k).every(id => P.ppCard(id).mid);
  /* a friendly match may be played in any of the twelve themes */
  function frThemes(P) {
    return `<h2 class="lbl-h">Choose a theme</h2><p class="prt-how">A friendly match may be played in any of the twelve themes: you lay two of its five cards.</p>
      <div class="prf-ths" role="group" aria-label="The twelve themes">${P.PP_STD.map(k => { const T = thOf(P, k);
        return `<button type="button" class="prf-th" data-prp="th" data-k="${esc(k)}"${thStyle(T)}${PRP.busy ? ' disabled' : ''}><span class="prf-ti">${thIcon(k)}</span><span><b>${esc(T.n)}</b><small>${T.cn.map(esc).join(' · ')}</small></span></button>`; }).join('')}</div>`;
  }
  function offerHtml(P, st) {
    if (isFr()) return frThemes(P);
    const offer = (Array.isArray(st.offer) ? st.offer : []).filter(o => o && thOf(P, o.k)), now = Date.now(), cd = myCd(P, st);
    const up = PRP.found, turning = up && now - PRP.flip < 1800 && !reduced(), D = thOf(P, st.day), C = thOf(P, st.cup);
    const cards = offer.map((o, i) => {
      const T = thOf(P, o.k), cup = o.k === st.cup;
      const label = `${T.n}. ${WHY[o.why] || ''}. ${T.line} Its cards: ${T.cn.join(', ')}${cup ? '. The Cup’s theme this week' : ''}`;
      return `<button type="button" class="prt-tc${T.ev ? ' prt-ev-' + T.ev : ''}" data-prp="th" data-k="${esc(o.k)}"${thStyle(T, '--prp-d:' + i)} aria-label="${esc(up ? label : 'A theme, face down')}"${up && !PRP.busy ? '' : ' disabled'}>
        <span class="prp-in"><span class="prt-tf"><span class="prt-hd"><span class="prt-why">${esc(WHY[o.why] || '')}</span><span class="prt-bi">${thIcon(o.k)}</span><b class="prt-n">${esc(T.n)}</b><i class="prt-line">${esc(T.line)}</i></span>
          <span class="prt-cn">${T.cn.map((x, j) => { const c = P.ppCard(T.c[j]); return `<span>${c && c.mid ? '<i class="prm-dia" aria-hidden="true">◆</i>' : ''}${esc(x)}</span>`; }).join('')}</span>${cup ? '<span class="prt-flag prt-cupf">Cup theme · counts twice</span>' : T.ev === 'age' ? '<span class="prt-flag">A rare draw</span>' : allMid(P, o.k) ? `<span class="prt-flag">${ruleOf(P, P.ppCard(T.c[0])).f}</span>` : ''}</span>
        <span class="prp-back">${backOf(P, cd, S.nation.name)}</span></span></button>`;
    }).join('');
    const day = D ? `<p class="prt-day"><span class="prt-dot"${thStyle(D)}>${thIcon(st.day)}</span><span class="prt-dt">Theme of the day: <b>${esc(D.n)}</b>${C ? ` · The Cup’s theme this week: <b>${esc(C.n)}</b>, where a match against a nation of another region counts twice for your region. On Sundays it is the theme of the day.` : ''}${st.day === P.PP_MIDS[0] ? ` It is the <b>Ides</b>, the middle of the month: the day of ${esc(D.n.replace(/^The /, 'the '))}.` : ''}</span></p>` : '';
    return `<h2 class="lbl-h">Your next match</h2>${drawHtml(P, st)}${day}
      <p class="prt-how">${up ? (isRv() ? 'Choose the theme of your revenge: you lay two of its five cards.' : PRP.ch ? 'Choose the theme of your challenge: you lay two of its five cards.' : 'Choose the theme of your next match: you lay two of its five cards.') : 'Four themes are drawn for every match: the theme of the day, your region’s home ground, one the Lot draws and one of the middle way, for the nations that are average in everything. Never the theme of your last match.'}</p>
      <div class="prt-offer${up ? '' : ' prt-down'}${turning ? ' prt-turn' : ''}" role="group" aria-label="The four themes">${cards}</div>
      ${up ? '' : `<div class="prp-btns"><button type="button" class="btn" id="prp-find" data-prp="find"${PRP.busy ? ' disabled' : ''}>${PRP.busy === 'find' ? 'Drawing the nations…' : 'Find a match'}</button></div>`}`;
  }
  /* your defence in every theme: the two cards chosen for it, or the two strongest */
  function defsHtml(P, st) {
    const rows = P.PP_THEMES.map(T => {
      const d = defOf(P, st, T.k), nm = d.p.map(i => esc(P.ppThemeCard(T.k, T.c[i]))).join(' and ');
      return `<li${thStyle(T)}><span class="prt-dot">${thIcon(T.k)}</span><span class="prt-dn"><b>${esc(T.n)}</b><span>${nm}</span></span><span class="prt-dk">${d.old ? 'Cards changed: choose again' : d.auto ? 'Your two strongest' : 'Chosen'}</span><button type="button" class="btn ghost small" data-prp="def-th" data-k="${T.k}">Choose</button></li>`;
    }).join('');
    return `<details class="prt-defs"${PRP.defs ? ' open' : ''}><summary data-prp="defs">Your defence in every theme</summary>
      <p class="hint">A nation that meets you chooses the theme. In each one your two strongest cards defend for you, unless you choose two.</p><ul class="prt-dl">${rows}</ul></details>`;
  }
  function playHtml(P, st) {
    const k = PRP.defTh || PRP.th, T = thOf(P, k);
    if (!T) return `<section class="prp-week" aria-label="${isFr() ? 'A friendly match' : isRv() ? 'Your revenge' : PRP.ch ? 'Your challenge' : 'Your next match'}">${chHtml(P, st)}${offerHtml(P, st)}</section>` + defsHtml(P, st);
    const o = (st.offer || []).find(x => x && x.k === k), why = PRP.defTh ? 'Your defence' : isFr() ? 'Friendly match' : o ? WHY[o.why] || '' : '';
    const btn = PRP.defTh ? '' : '<button type="button" class="btn ghost small" data-prp="th-back">Other themes</button>';
    return `<section class="prp-week prt-on" aria-label="${esc(T.n)}">${PRP.defTh ? '' : chHtml(P, st) + drStrip(P, st)}${bandHtml(P, k, why, btn)}${handHtml(P, st, true, k)}${actsHtml(P, st, k)}</section>` + (PRP.defTh ? '' : defsHtml(P, st));
  }
  /* the player's own attack: the comeback, how many it has won in a row, and what the match did to the Pot */
  function runHtml(P, m, Me) {
    const p = Me.pot && typeof Me.pot === 'object' ? Me.pot : null, rn = +Me.rn || 0, got = PRP.cashed && PRP.cashed.id === m.id && !PRP.past ? PRP.cashed.d : 0, row = rn > 1 ? `${rn} in a row` : '';
    const come = Me.bk && m.cx == null ? `<p class="prb-fwon">Comeback: <b>+${P.PP.COME_BONUS}</b> Seals in that, for a win after ${P.PP.COME_FROM} losses or more in a row</p>` : '';
    /* a full one runs over once, as the match ends; a page drawn again shows it as it stands */
    if (p && +p.p > 0 && (!PRP.potAt || PRP.potAt.id !== m.id)) PRP.potAt = { id: m.id, t: Date.now() };
    const pic = (step, cls) => `<div class="prp-pot-p${cls || ''}">${potSvg(step, 'res')}</div>`;
    const pot = p && +p.x > 0 ? `${pic(0)}<p class="prp-pot-r lost">The Pot is lost: ${+p.x} Seals were in it</p>`
      : p && +p.p > 0 ? `${pic(7, ' full' + (Date.now() - PRP.potAt.t < 1300 && !PRP.past && !reduced() ? ' in' : ''))}<p class="prp-pot-r">${row ? row + ': t' : 'T'}he Pot is full, and its <b>${+p.p}</b> Seals are in that</p>`
      : p && +p.a > 0 ? `${pic(got ? 0 : potStep(+p.t))}<p class="prp-pot-r">${row ? row + ': ' : ''}<b>+${+p.a}</b> in the Pot, ${got ? `cashed in for <b>${got}</b> Seals` : `<b>${+p.t}</b> Seals wait there`}</p>`
      : row ? `<p class="prp-pot-r">${row}</p>` : '';
    return come + pot;
  }
  function matchInner() {
    const P = core(), m = PRP.match; if (!P || !m) return '';
    const mine = PRP.mine === 'b' ? 'b' : 'a', them = mine === 'a' ? 'b' : 'a';
    const Me = m[mine.toUpperCase()] || {}, Th = m[them.toUpperCase()] || {}, cards = Array.isArray(m.c) ? m.c : [];
    const MT = thOf(P, m.th), cnm = (id, c) => MT ? P.ppThemeCard(m.th, id) : c.t, inT = MT ? ' ' + esc(P.ppThemeIn(m.th)) : '';
    const shown = cards.slice(0, PRP.show), fin = PRP.show >= cards.length && !PRP.tick;
    let a = 0, b = 0; for (const c of shown) { if (c.w === mine) a++; else if (c.w === them) b++; }
    const res = m.win === mine ? 'w' : m.win === them ? 'l' : 'd', mk = matchK(P, m);
    const side = (x, isMe, won) => {
      const s = +x.s || 0, after = s + (+x.d || 0);
      return `<div class="prp-side${isMe ? ' me' : ''}${fin && won ? ' win' : ''}${fin && !won && res !== 'd' ? ' lose' : ''}">${miniOf(P, x.cd, x.nm || '')}
        <span class="prp-fl">${sideFlag(x) || '<span class="prp-fl0" aria-hidden="true"></span>'}</span>
        <b class="prp-nm">${esc(x.nm || 'A nation')}${marks(x)}</b>
        <span class="prp-rg">${x.tu ? 'A training school' : `${x.npc ? 'A computer nation, ' : ''}${esc(regName(x.rg))}`}</span>
        ${x.tu ? '' : groupBadge(P, fin ? after : s, true, fin ? x.gn : '', mk)}
        ${fin && won ? sealOf(P, x.cd) : ''}</div>`;
    };
    const byLabel = by => by === 'ab' ? 'Face-off' : by === 'lot' ? 'The Lot' : by === 'sd' ? 'Sudden death' : by === mine ? 'Your pick' : 'Their pick';
    const rows = shown.map((x, i) => {
      const c = P.ppCard(x.c) || { t: x.c, n: '', up: true, kind: 'stance' }, isNew = !!PRP.tick && i === shown.length - 1;
      const vm = mine === 'a' ? x.va : x.vb, vt = mine === 'a' ? x.vb : x.va;
      const u = unitOf(P, c.s), val = (v, won, cd) => `<span class="prp-val${won ? ' won' : ''}"><span class="prp-num num" data-to="${num(v)}">${isNew ? '0.0' : num(v)}</span>${u ? `<span class="prp-u">${esc(u)}</span>` : ''}${c.mid && !isNew ? `<span class="prm-off${isBull(P, v) ? ' bull' : ''}">${isBull(P, v) ? offTxt(P, v) : num(P.ppOff(v)) + ' off'}</span>` : ''}${won ? sealOf(P, cd) : ''}</span>`;
      const line = c.mid ? target(P, [{ v: vt, cls: 'them' + (x.w === them ? ' won' : '') }, { v: vm, cls: 'me' + (x.w === mine ? ' won' : '') }]) : '';
      return `<li class="prp-pc prp-k-${c.kind}${isNew ? ' new' : ''}${c.mid ? ' prm-pc' : ''}"><span class="prp-by">${byLabel(x.by)}</span>
        <span class="prp-ct">${artMedal(P.ppCard(x.c))}<span class="prp-t">${esc(cnm(x.c, c))}</span><span class="prp-n">${MT ? esc(c.t) : esc(c.n)} · ${ruleOf(P, c).s}</span>${line}</span>
        <span class="prp-vals">${val(vm, x.w === mine, Me.cd)}${val(vt, x.w === them, Th.cd)}</span>
        <span class="prp-cw">${x.w === mine ? 'Yours' : x.w === them ? 'Theirs' : 'Level: nobody'}</span></li>`;
    }).join('');
    const d = +Me.d || 0, gn = Me.gn || P.ppGroup((+Me.s || 0) + d, mk).name;
    const scene = fin && res === 'w' && !m.tu && Me.cd && Me.cd.a && !reduced() && typeof G.winArt === 'function' ? G.winArt(Me.cd.a) : '';
    const out = fin ? `${scene ? `<div class="pcw pcw-${esc(Me.cd.a)}" aria-hidden="true">${scene}</div>` : ''}<div class="prp-res prp-${res}" role="status">
        <p class="prp-res-h">${res === 'w' ? `${esc(Me.nm || S.nation.name)} wins${inT}` : res === 'l' ? `${esc(Th.nm || 'They')} win${Th.nm ? 's' : ''}${inT}` : `A draw${inT}`}</p>
        ${m.tu ? '<p class="prp-prac">Practice: no Seals, none of your matches</p>' : m.fr ? '<p class="prp-prac">A friendly match: no Seals, and neither nation’s record changes</p>' : `<p><b class="num">${signed(d)}</b> Seals · ${esc(gn)}</p>`}
        ${Me.fw && !m.tu && m.cx == null ? `<p class="prb-fwon">First win of the day: <b>+${P.PP.FIRST_WIN}</b> Seals in that</p>` : ''}
        ${m.ch && mine === 'a' && res === 'w' && !m.tu ? (m.cb ? `<p class="prb-fwon prl-cb">Challenge bonus: <b>+${+m.cb}</b> Seals in that, for a nation above you</p>`
          : m.cx != null ? `<p class="prl-cx">A challenge below you: ${+m.cx > 0 ? `the win paid ${Math.round(+m.cx * 100)}%` : 'the win paid nothing'}${Me.fw ? ', the first win of the day with it' : ''}${Me.bk ? ', the comeback with it' : ''}</p>` : '') : ''}
        ${m.tu || m.fr || mine !== 'a' ? '' : runHtml(P, m, Me)}
        ${whyHtml(P, m, mine)}
        ${PRP.drFoe && mine === 'a' && !PRP.past && !m.tu && !m.ch && Th.u && Th.u !== PRP.drFoe.u ? `<p class="prd-stood">${esc(PRP.drFoe.nm || 'The nation drawn')} could no longer be met (it had defended enough today, or left the matching): ${esc(Th.nm || 'another nation')} stood in.</p>` : ''}
        ${Me.up ? `<p class="prp-up">Promoted to ${esc(gn)}</p>` : rankOf(P, (+Me.s || 0) + d, mk) > rankOf(P, Me.s, mk) && !m.tu ? `<p class="prp-up">Rank up: ${esc(gn)}</p>` : ''}
        ${PRP.newTop && mine === 'a' && !PRP.past ? `<p class="prp-unl">New in the Card Studio: <b>${P.ppUnlocksAt(PRP.newTop).length} pieces</b> for reaching ${esc(P.PP_GROUP_NAME[P.PP_GROUPS[PRP.newTop]])}. <button type="button" class="btn small" data-prp="studio">Open the Card Studio</button></p>` : ''}
        ${!m.tu && !m.fr && !PRP.past ? crateWait() : ''}
        <p class="prp-motto2"><i lang="la">Par pari refertur</i></p>${m.tu ? magister(P, tuAfter(P, m)) : ''}</div>` : '';
    const tickets = PRP.st && PRP.st.me ? +PRP.st.me.tickets || 0 : 0;
    /* a friendly match again, or against the nation of a past match; and the revenge a match just lost allows, once the
       list has come with it */
    const frAgain = fin && !m.tu && !Th.npc && Th.u && Th.u !== S.uid && (m.fr || PRP.past) && frLeft() != null
      ? `<button type="button" class="btn${m.fr ? '' : ' ghost'}" data-prp="fr" data-u="${esc(Th.u)}" data-nm="${esc(Th.nm || '')}" data-rg="${esc(Th.rg || '')}" data-fk="${esc(Th.fk || '')}"${frLeft() && !PRP.busy ? '' : ' disabled'}>${m.fr ? 'Another friendly' : 'Friendly match'}</button>` : '';
    const lost = fin && !m.tu && res === 'l' ? lossOf(m.id) : null;
    const btns = fin && m.tu
      ? `<button type="button" class="btn ghost" data-prp="tu-again">Play it again</button><button type="button" class="btn" data-prp="tu-next">${m.tu < P.PP_TUTOR.N ? 'Next practice game' : 'Finish the tutorial'}</button>`
      : fin
      ? `<button type="button" class="btn ghost" data-prp="close">Back to Par Pari</button>${m.ch && mine === 'a' && !PRP.past ? '<button type="button" class="btn ghost" data-prp="ladder">Back to the ladder</button>' : ''}${frAgain}${rvBtn(lost, ' prf-rvb')}${mine === 'a' && !m.fr && !PRP.past && PRP.st && PRP.st.me && +PRP.st.me.pt > 0 ? cashBtn(PRP.st.me, ' ghost prp-cash') : ''}${mine === 'a' && !m.fr && tickets && !PRP.past ? '<button type="button" class="btn" data-prp="next">Next match</button>' : ''}`
      : '<button type="button" class="btn ghost small" data-prp="skip">Skip</button>';
    const band = MT ? `<p class="prt-mband${MT.ev ? ' prt-ev-' + MT.ev : ''}"${thStyle(MT)}><span class="prt-bi">${thIcon(m.th)}</span><b>${esc(MT.n)}</b><i>${esc(MT.line)}</i></p>` : '';
    const tag = m.fr ? 'A friendly match' : m.rv ? (mine === 'a' ? 'Your revenge' : `${esc(Th.nm || 'A nation')} sought revenge on you`) : m.ch ? (mine === 'a' ? 'Your challenge' : `${esc(Th.nm || 'A nation')} challenged you`) : '';
    const chTag = tag ? `<p class="prl-mch">${m.ch ? ICON_LADDER : ''}${tag}</p>` : '';
    /* a pip for every card turned: gold yours, red theirs, hollow level */
    const pips = shown.map(x => `<span class="prd-pip ${x.w === mine ? 'me' : x.w === them ? 'th' : 'lv'}"></span>`).join('');
    return `${band}${chTag}<div class="prp-vs${fin ? ' prd-fin' : ''}">${side(Me, true, res === 'w')}<span class="prp-x" aria-hidden="true"><span>vs</span></span>${side(Th, false, res === 'l')}</div>
      <p class="prp-score" aria-label="${a} to ${b}"><span class="num">${a}</span><span class="prp-dash">–</span><span class="num">${b}</span></p>
      ${pips ? `<p class="prd-pips" aria-hidden="true">${pips}</p>` : ''}
      <div class="prp-cols" aria-hidden="true"><span>You</span><span>Them</span></div>
      <ol class="prp-play">${rows}</ol>${out}<div class="prp-btns">${btns}</div>`;
  }
  function listHtml(P, st) {
    const ms = Array.isArray(st.matches) ? st.matches : [];
    if (!ms.length) return `<section class="prp-list" aria-label="Your matches"><h2 class="lbl-h">Your matches</h2><p class="hint">No matches yet. Every match you play, and every one played against your defence, is listed here.</p></section>`;
    const row = m => {
      const th = m.them || {}, nm = `<b>${esc(th.nm || 'A nation')}</b>`, sc = Array.isArray(m.sc) ? m.sc : [0, 0], d = +m.d || 0;
      const what = m.fr
        ? `${m.role === 'b' ? `${nm} played you a friendly` : `Friendly against ${nm}`}: ${m.res === 'w' ? 'won' : m.res === 'l' ? 'lost' : 'a draw'}`
        : m.role === 'b'
        ? `${m.rv ? `${nm} sought revenge on you` : m.ch ? `${nm} challenged you` : `Defended against ${nm}`}: ${m.res === 'w' ? 'held' : m.res === 'l' ? 'lost' : 'a draw'}`
        : m.ch || m.rv ? `${m.rv ? `Your revenge on ${nm}` : `You challenged ${nm}`}: ${m.res === 'w' ? 'won' : m.res === 'l' ? 'lost' : 'a draw'}`
        : m.res === 'w' ? `You beat ${nm}` : m.res === 'l' ? `${nm} beat you` : `You drew with ${nm}`;
      return `<li class="prp-m prp-${m.res === 'w' ? 'w' : m.res === 'l' ? 'l' : 'd'}${m.seen === false ? ' new' : ''}">
        ${m.seen === false ? '<span class="prp-newtag">New</span>' : ''}
        <span class="prp-mw">${what} <span class="prp-mr">${th.npc ? 'a computer nation, ' : ''}${esc(regName(th.rg))}</span>${thOf(P, m.th) ? ` <span class="prt-mth"${thStyle(thOf(P, m.th))}>${thIcon(m.th)}${esc(thOf(P, m.th).n)}</span>` : ''}</span>
        <span class="prp-msc num">${+sc[0] || 0}–${+sc[1] || 0}</span>
        ${m.fr ? '<span class="prp-md prf-no">no Seals</span>' : `<span class="prp-md num${d > 0 ? ' up' : d < 0 ? ' down' : ''}">${signed(d)}${m.up ? ' ▲' : ''}</span>`}
        <span class="prp-mt">${esc(rel(+m.t || Date.now()))}</span>
        ${rvBtn(m)}<button type="button" class="btn ghost small" data-prp="see" data-id="${esc(m.id || '')}" data-r="${m.role === 'b' ? 'b' : 'a'}">See the cards</button></li>`;
    };
    /* today's revenge, for a match lost earlier in its seven days than the list goes back */
    const L = PRP.lost, days = P.PP.REVENGE_FOR / P.PP.DAY, old = +(st.me || {}).rv === 1 && (L || +st.older > 0)
      ? `<div class="prf-old"><h3 class="lbl-h">Older losses</h3>${L && L.rows.length ? `<ol class="prp-ms">${L.rows.map(row).join('')}</ol>` : `<p class="hint">${L && !L.next ? `No older loss left to avenge in the last ${days} days.` : `Your revenge is good for any match you lost in the last ${days} days, also one from before this list.`}</p>`}
        ${!L || L.next ? `<button type="button" class="btn ghost small" id="prp-lost" data-prp="lost"${PRP.busy ? ' disabled' : ''}>${PRP.busy === 'lost' ? 'Looking…' : L ? 'Show more' : 'Show older losses'}</button>` : ''}</div>` : '';
    /* shown: the server is told once a visit, and the marks stay until the page is next loaded */
    if (st.unseen > 0 && !PRP.seen) { PRP.seen = true; cbCall({ op: 'ppSeen' }).then(() => { if (PRP.st) PRP.st.unseen = 0; try { if (typeof G.awayClear === 'function') G.awayClear(); } catch (e) {} }, () => { PRP.seen = false; }); }
    return `<section class="prp-list" aria-label="Your matches"><h2 class="lbl-h">Your matches</h2>${ms.some(canRv) ? `<p class="hint prf-note">You have a revenge today: one ranked match against a nation that beat you in the last ${P.PP.REVENGE_FOR / P.PP.DAY} days, even one you met today.</p>` : ''}<ol class="prp-ms">${ms.map(row).join('')}</ol>${old}</section>`;
  }
  function howHtml(P) {
    return `<details class="prp-how"${PRP.how ? ' open' : ''}><summary data-prp="how">How it works</summary>
      <ol>
        <li>Every match is played in a <b>theme</b>: the Treasury, the Forum, the Legion and nine more, the three of the middle way, Saturnalia in its week of December, and now and then a Golden or a Dark Age. A theme has five cards, the same for every nation in every region. Each card is one of your stats under the theme’s own name, with the stat in small print: ▲ the higher number wins, ▼ the lower. A gold edge is a good thing to win, a red edge a bad thing, a purple edge a stance.</li>
        <li>A <b>blue</b> edge is a Middle card: ◆ the number nearest to ${P.PP.MIDDLE} wins, whichever side of it. It is for the nations that are average in everything. A number of exactly ${P.PP.MIDDLE} is a <b>bullseye</b>. ${P.PP_MIDS.map(k => esc(P.PP_THEME[k].n.replace(/^The /, 'the '))).join(', ').replace(/, ([^,]*)$/, ' and $1').replace(/^the /, 'The ')} have them, and one of the three is offered before every match. On the <b>Ides</b>, the middle of the month (the 13th; the 15th in March, May, July and October), ${esc(P.PP_THEME[P.PP_MIDS[0]].n.replace(/^The /, 'the '))} is the theme of the day.</li>
        <li>Press <b>Find a match</b>: ${P.PP.DRAW} nations of your own group from any region are drawn face down, and the Lot turns one over. That is the nation you meet: never one of your own alliance, and never the same one twice in a day. Don’t fancy it? You have <b>${P.PP.SWAPS} free swap</b> a match, and the Lot turns over another of the ${P.PP.DRAW}.</li>
        <li>Four themes turn over with it: the theme of the day, your region’s home ground, one the Lot draws and one of the middle way, never the theme of your last match. Choose one, pick the two cards you think your nation beats theirs with, and press Play.</li>
        <li>Their two cards are their defence in that theme. The Lot draws one more card from the rest. Each card is a point for the better number; level after that, the Lot turns more cards until one nation leads.</li>
        <li>A win earns Seals (more against a nation above you), a loss costs some. Everyone starts in Paper III and climbs through ${P.PP_GROUPS.slice(1, -1).map(k => P.PP_GROUP_NAME[k]).join(', ')} to Porphyry. For three matches after you move up, a loss cannot take you back down. Your first win of the day pays ${P.PP.FIRST_WIN} Seals more, and so does a <b>comeback</b>: your next win after ${P.PP.COME_FROM} losses in a row pays ${P.PP.COME_BONUS} more.</li>
        <li>Matches you win in a row fill your <b>Pot</b>: ${P.PP.POT_STEP} Seals for the first, ${P.PP.POT_STEP * 2} for the second, ${P.PP.POT_STEP * 3} for the third and so on, below Gold. Press <b>Cash in</b> and they are yours, or play on for more: a loss empties it. At ${P.PP.POT_MAX} it is full and pays itself out. A draw or a lost defence leaves it alone; a new season starts with an empty one.</li>
        <li>Par Pari opened with a preseason, and Season I starts on ${esc(utcDay(P.PP.S1))}. From then on a season lasts a month, and when one starts every nation is placed again by the group it ended the last one in: ${placeRule(P)}. A group takes ${P.ppGroupSeals(0)} Seals to climb through in the preseason, and ${P.ppGroupSeals(1)} from Season I.</li>
        <li>When a season ends, the preseason too, the ten best nations of the <b>Porphyry</b> ladder win awards. First place: ${esc(awText(P.ppAward(1)))}. Second: ${esc(awText(P.ppAward(2)))}. Press Your ladder and then Porphyry to see them all.</li>
        <li>While you are away your defence plays for you: in each theme your two strongest cards, or the two you chose. A defence lost costs only half, and your nation defends at most ${P.PP.ATTACKS} ranked matches a day. You can play ${P.PP.TICKETS} ranked matches a day (UTC), and ${P.PP.TOPUP} more come at 12:00 UTC, never more than ${P.PP.TICKETS} waiting at once. Every result is shown in the Par Pari chat. The bell tells you what your defence did.</li>
        <li>A nation beat you? Once a day you may take <b>revenge</b>: a ranked match against a nation that beat you in the last ${P.PP.REVENGE_FOR / P.PP.DAY} days, even one you met today. Press Revenge beside the match you lost; <b>Show older losses</b> under your matches goes back the whole week.</li>
        <li>A <b>friendly match</b> is open to every nation, your allies too: press Friendly on a ladder or on your alliance’s board, or Par Pari friendly on a nation’s page. Any of the twelve themes, no Seals, nothing on either record, ${P.PP.FRIENDLY} a day. You cannot meet that nation in a ranked match for the rest of the day or the day after.</li>
        <li><b>Boards</b> show the best of the world, every group, your region and your alliance, of each card of the theme of the day, the most wins in each theme this week and the most average nations in the world; the <b>Records</b> keep the longest runs, the best days and the biggest upsets for good. Every week the regions play for the <b>Regional Cup</b>: each match against a nation of another region counts for yours, twice in the Cup’s theme of the week. Each season’s champions go into the <b>Hall of Champions</b>. <b>Your record</b> keeps every season: your best and worst cards and themes, your longest run and your nemesis.</li>
        <li>Win 10, 25 and 50 matches in a theme, attacking or defending, for its bronze, silver and gold <b>laurel</b>. The gold one gives you a title for Customise: the Master of that theme. Win in all twelve themes for the <b>Polymath of the Arena</b>.</li>
        <li>Every rank-up gives your nation a <b>reward</b> for Customise, Paper II to Porphyry, each season its own. Reach the Seals for a rank and it is yours for good: dropping back never takes it away, and a rank you skip gives its reward too. Members of The Chancery Club unlock a second one at each of them; it is looks as well, and gives no advantage.</li>
        <li>New to it? The <b>Tutorial</b> is three practice games against Ludus Magnus, a training school. Nothing counts in them: no Seals, none of your matches.</li>
        <li>From ${esc(P.PP_GROUP_NAME[P.PP_GROUPS[P.PP_STUDIO_AT]])} on, design your own cards in the <b>Card Studio</b>: the back, its colours and emblem, the frame, your seal and a finish. Every group you reach unlocks more and better pieces, and they stay yours: a new season never takes them back. Every nation you meet sees your design.</li>
      </ol></details>`;
  }
  /* ── where the nation stands (docs/par-pari.md › Places): the server's counts (PRP.pos), [place, of how many] ── */
  const gName = (P, g) => P.PP_GROUP_NAME[P.PP_GROUPS[Math.max(0, Math.min(P.PP_TOP, Math.floor(+g || 0)))]];
  const posOk = () => !!PRP.pos && !!PRP.st && PRP.posW === PRP.st.w;
  const big = v => (+v || 0).toLocaleString('en-GB');
  const placeTxt = (x, where) => Array.isArray(x) && x[1] >= 2 ? `${ordinal(x[0]).replace(/^\d+/, big(x[0]))} of ${x[1].toLocaleString('en-GB')} ${where}` : '';
  function placesLine(P, st) {
    if (!posOk()) return '';
    const g = P.ppGroup(+(st.me || {}).s || 0, seasonK()), bits = [placeTxt(PRP.pos.gp, 'in ' + g.n), placeTxt(PRP.pos.wd, 'in the world'), placeTxt(PRP.pos.rg, 'in ' + regName(REG && REG.id || S.nation.reg))].filter(Boolean);
    const top = g.g === P.PP_TOP && Array.isArray(PRP.pos.gp) && P.ppAward(+PRP.pos.gp[0]);
    return bits.length ? `<p class="prb-pos">${top ? awStrip(P, +PRP.pos.gp[0], `When ${seasonName(seasonK())} ends, `) + ' ' : ''}${bits.map(esc).join(' · ')}</p>` : '';
  }
  /* the nation's place in its group on a card, among the group's nations this season */
  function cardPlace(P, id) {
    const C = posOk() && PRP.pos.cards && typeof PRP.pos.cards === 'object' && !Array.isArray(PRP.pos.cards) ? PRP.pos.cards : null;
    return C ? placeTxt(C[id], 'in ' + P.ppGroup(+(PRP.st.me || {}).s || 0, seasonK()).n) : '';
  }

  /* ── while you were away: the defences since the player last looked (st.me.ay) ── */
  function awayHtml(P, st) {
    const a = st.me && st.me.ay;
    if (!a || !(+a.n > 0)) return '';
    const parts = [a.w ? `held <b>${+a.w}</b>` : '', a.l ? `lost <b>${+a.l}</b>` : '', a.d ? `drew <b>${+a.d}</b>` : ''].filter(Boolean).join(', ');
    const sl = +a.s > 0 ? `+${+a.s} Seals` : +a.s < 0 ? `−${-a.s} Seals` : 'No Seals won or lost';
    return `<section class="prb-away" aria-label="While you were away"><h2>While you were away</h2>
      <p>Your defence played <b>${+a.n === 1 ? 'a match' : `${+a.n} matches`}</b>: ${parts}. <b class="num">${esc(sl)}</b>.</p>
      <p class="hint">They are marked New in your matches below.${+a.l > 0 && (st.matches || []).some(m => m && m.role === 'b' && canRv(m)) ? ' You have a revenge today: press Revenge beside one you lost.' : ''}</p></section>`;
  }

  /* ── why a match ended as it did: the card that won it (ppWhy), and for a loss the nearest card lost (ppNearest) ── */
  function whyHtml(P, m, mine) {
    const cards = Array.isArray(m.c) ? m.c : [], win = m.win === 'a' || m.win === 'b' ? m.win : '';
    if (!cards.length) return '';
    const vals = x => { const a = +(mine === 'a' ? x.va : x.vb) || 0, b = +(mine === 'a' ? x.vb : x.va) || 0; return [num(a), num(b), num(P.ppGap(x.c, a, b)), offTxt(P, a), offTxt(P, b)]; };
    const i = P.ppWhy(cards, win);
    if (i < 0) return `<p class="prb-why">Level after all ${cards.length} cards: nobody took the match.</p>`;
    const tn = id => thOf(P, m.th) ? P.ppThemeCard(m.th, id) : (P.ppCard(id) || { t: id }).t;
    const x = cards[i], u = unitOf(P, (P.ppCard(x.c) || {}).s), c = { t: tn(x.c) }, [a, b, gap, oa, ob] = vals(x).map((v, j) => j < 2 ? v + u : v), won = win === mine, isMid = !!(P.ppCard(x.c) || {}).mid;
    const low = t => t === 'Bullseye' ? 'a bullseye' : t;
    const how = x.by === 'sd' ? 'Sudden death decided it' : x.by === 'lot' ? 'The Lot decided it' : x.by === 'ab' ? 'The Face-off decided it'
      : x.by === win ? (won ? 'Your own pick won it' : 'Their own pick won it') : (won ? 'You won it on their pick' : 'They won it on your pick');
    let out = `<p class="prb-why"><b>${how}:</b> ${esc(c.t)}, ${isMid ? `${a} (${low(oa)}) against ${b} (${low(ob)})` : `${a} against ${b}, ${gap} apart`}.</p>`;
    if (!won) {
      const j = P.ppNearest(cards, mine);
      if (j >= 0 && j !== i) { const y = cards[j], cy = { t: tn(y.c) }, [ya, yb, yg] = vals(y); if (+yg <= 5) out += `<p class="prb-why prb-near">So close: ${esc(cy.t)}, ${ya} against ${yb}, only ${yg} in it.</p>`; }
    }
    return out;
  }

  /* ── the boards (docs/par-pari.md › Boards): records the server rebuilds every five or fifteen minutes, each read once
     it is shown and kept BD_MS; undefined while it is read, null when there is none ── */
  const ICON_BOARD = '<svg class="prb-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V11h4v9zm6 0V5h4v15zm6 0v-6h4v6z" fill="currentColor"/></svg>';
  const ICON_REC = '<svg class="prb-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l4 4v14H6zm8 1.5V8h3.5M8.5 12h7M8.5 15h7M8.5 18h4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  function bdGet(path) {
    const c = PRP.bd[path], now = Date.now();
    if (c && (c.busy || now - c.t < BD_MS)) return c.v;
    if (!S.db) return c ? c.v : null;
    PRP.bd[path] = { t: now, v: c ? c.v : undefined, busy: true };
    const redraw = () => { if (S.view === 'parpari' && !PRP.tick) render(); };
    S.db.doc(path).get().then(x => { PRP.bd[path] = { t: Date.now(), v: x && x.exists ? (x.data() || {}) : null }; redraw(); },
      () => { PRP.bd[path] = { t: Date.now(), v: c && c.v !== undefined ? c.v : null }; redraw(); });
    return c ? c.v : undefined;
  }
  const wl = r => `${+r.w || 0}–${+r.l || 0}${+r.d ? `–${+r.d}` : ''}`;
  function boardRows(P, rows, o = {}) {
    if (rows === undefined) return '<p class="hint" role="status">Reading the board…</p>';
    if (!rows || !rows.length) return `<p class="hint">${o.empty || 'Nobody on this board yet.'}</p>`;
    /* equal numbers share a place: 1, 1, 3 */
    const key = o.key || (x => +x.s || 0);
    let rk = 0, prev = null;
    return `<ol class="prb-rows">${rows.map((r, i) => {
      const me = !!r.u && r.u === S.uid, kv = key(r);
      if (i === 0 || kv !== prev) rk = i + 1;
      prev = kv;
      return `<li class="prb-r${me ? ' me' : ''}"><span class="prb-n num">${o.rank ? o.rank(r, i) : rk}</span>${o.award ? o.award(r) : ''}<span class="prb-fl">${sideFlag({ u: r.u, fk: r.fk, nm: r.nm }) || '<span class="prp-fl0" aria-hidden="true"></span>'}</span>
        <span class="prb-who"><b data-no-tr="">${esc(r.nm || 'A nation')}</b>${marks(r)}${me ? ' <span class="prb-you">you</span>' : ''}<span class="prb-rg">${esc(regName(r.rg))}</span></span>
        ${o.val ? o.val(r) : `${groupBadge(P, +r.s || 0, true, '', rowK(r))}<span class="prb-s"><b class="num">${(+r.s || 0).toLocaleString('en-GB')}</b> <span>Seals</span></span>`}${o.wl === false ? '' : `<span class="prb-wl num" title="Won–lost${+r.d ? '–drawn' : ''}">${wl(r)}</span>`}${o.act ? `<span class="prl-act">${o.act(r)}</span>` : ''}</li>`;
    }).join('')}</ol>`;
  }
  /* ── the ladders (docs/par-pari.md › Ladders): each group's ranking this season, a page at a time from the server
     (ppRank): opened at the player's own place on its own ladder (its row in the middle of the screen), at the top of
     another. The nations of its own ladder can be challenged from there, each row saying what a win and a loss would
     do. A ladder is kept LAD_MS, and read again after a match. ── */
  const ICON_LADDER = '<svg class="prb-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2.5v19M17 2.5v19M7 6.5h10M7 11.5h10M7 16.5h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  async function ladLoad(g, how) {
    const L0 = PRP.lad[g];
    if (L0 && L0.busy) return;
    const L = PRP.lad[g] = { rows: [], ...(L0 || {}), busy: how || 'open', err: '' };
    if (how !== 'up' && how !== 'down') L.t = Date.now();
    try {
      const first = L.rows[0], last = L.rows[L.rows.length - 1];
      const at = how === 'up' && first ? { before: [first.s, first.u] } : how === 'down' && last ? { after: [last.s, last.u] } : { at: 'me' };
      const r = await cbCall({ op: 'ppRank', g, ...at }) || {};
      const rows = (Array.isArray(r.rows) ? r.rows : []).filter(x => x && typeof x.u === 'string');
      if (how === 'up' || how === 'down') {
        const had = new Set(L.rows.map(x => x.u)), fresh = rows.filter(x => !had.has(x.u));
        if (how === 'up') { L.rows = [...fresh, ...L.rows]; L.up = !!r.up && fresh.length > 0; } else { L.rows = [...L.rows, ...fresh]; L.down = !!r.down && fresh.length > 0; }
        L.moved = true;
      } else {
        Object.assign(L, { rows, up: !!r.up, down: !!r.down, n: Number.isFinite(+r.n) && r.n != null ? +r.n : null, own: !!r.own, at: r.at || '', moved: false });
        if (r.at === 'me') PRP.ladTo = g + 1;
      }
    } catch (e) { L.err = errText(e); }
    L.busy = '';
    if (S.view !== 'parpari' || PRP.tick || !PRP.boards) return;
    /* the rows put above keep the ones on the screen where they were */
    const h0 = how === 'up' ? document.documentElement.scrollHeight : 0;
    render();
    if (h0) { try { const dh = document.documentElement.scrollHeight - h0; if (dh > 0) window.scrollBy(0, dh); } catch (e) {} }
  }
  function ladRow(P, r, own, out, aw) {
    const me = !!r.me;
    let act = '';
    if (me) act = own || frLeft() != null ? '<span class="prl-act"></span>' : '';
    else if (!own) { const b = frBtn(r); act = b ? `<span class="prl-act">${b}</span>` : ''; }
    else if (r.no) { const b = frBtn(r), why = esc((P.PP_MEET_WHY[r.no] || P.PP_MEET_WHY.gone)[0]); act = b ? `<span class="prl-act"><span class="prl-no">${why}</span>${b}</span>` : `<span class="prl-act prl-no">${why}</span>`; }
    else {
      const win = +r.win || 0, loss = +r.loss || 0;
      const tag = r.b ? `<span class="prl-tag up">+${+r.b} challenge bonus</span>` : r.x != null ? `<span class="prl-tag down">${+r.x > 0 ? `a win pays ${Math.round(+r.x * 100)}%` : 'a win pays nothing'}</span>` : '';
      act = `<span class="prl-act"><button type="button" class="btn small${win > 0 ? '' : ' ghost'}" data-prp="ch" data-u="${esc(r.u)}" aria-label="${esc(`Challenge ${r.nm || 'this nation'}: a win ${win > 0 ? `gains ${win} Seals` : 'gains nothing'}, ${loss ? `a loss costs ${Math.abs(loss)}` : 'a loss costs nothing'}`)}"${out || PRP.busy ? ' disabled' : ''}>Challenge</button>
        <span class="prl-pay" aria-hidden="true"><span class="num${win > 0 ? ' up' : ''}">${signed(win)}</span> <span class="prl-or">or</span> <span class="num down">${signed(loss)}</span></span>${tag}${frBtn(r)}</span>`;
    }
    return `<li class="prb-r prl-r${me ? ' me' : ''}${own && r.no && !me ? ' prl-off' : ''}"><span class="prb-n num">${r.p != null ? big(r.p) : '·'}</span>${aw ? awStrip(P, r.p, aw) : ''}<span class="prb-fl">${sideFlag({ u: r.u, fk: r.fk, nm: r.nm }) || '<span class="prp-fl0" aria-hidden="true"></span>'}</span>
      <span class="prb-who"><b data-no-tr="">${esc(r.nm || 'A nation')}</b>${marks(r)}${me ? ' <span class="prb-you">you</span>' : ''}<span class="prb-rg">${esc(regName(r.rg))}</span></span>
      ${groupBadge(P, +r.s || 0, true, '', rowK(r))}<span class="prb-s"><b class="num">${big(r.s)}</b> <span>Seals</span></span><span class="prb-wl num" title="Won–lost${+r.d ? '–drawn' : ''}">${wl(r)}</span>${act}</li>`;
  }
  function ladderHtml(P, st, bg, myG) {
    let L = PRP.lad[bg];
    if (!L || (!L.busy && !L.err && Date.now() - (+L.t || 0) > LAD_MS)) { ladLoad(bg, 'open'); L = PRP.lad[bg]; }
    const gn = gName(P, bg), own = bg === myG, tickets = Math.max(0, +(st.me || {}).tickets || 0), C = P.PP;
    const intro = own
      ? `<p class="hint prl-how">Every nation in ${esc(gn)} this season, the most Seals first. Challenge one: a win against a nation above you pays a bonus, a Seal for every ${C.CH_STEP} Seals it stands above you, up to +${C.CH_MAX}. Against a nation below you a win pays a tenth less for every ${C.CH_STEP} Seals, and nothing from ${C.CH_STEP * 10} below. A loss costs what it always does.</p>`
      : `<p class="hint prl-how">Every nation in ${esc(gn)} this season, the most Seals first. You can look at every ladder, and challenge the nations of your own, ${esc(gName(P, myG))}.${frLeft() == null ? '' : ' A friendly match is open to any of them.'}</p>`;
    if (!L.rows.length) {
      if (L.busy) return intro + '<p class="hint" role="status">Reading the ladder…</p>';
      if (L.err) return intro + `<div class="info" role="alert">${esc(L.err)} <button type="button" class="btn ghost small" data-prp="lad-retry">Try again</button></div>`;
      return intro + `<p class="hint">Nobody is in ${esc(gn)} yet this season.${own ? ' Your first match puts you on it.' : ''}</p>`;
    }
    const meIn = L.rows.some(r => r.me);
    const head = `<div class="prl-head"><p class="prl-n">${L.n != null ? `<b class="num">${big(L.n)}</b> ${L.n === 1 ? 'nation' : 'nations'} in ${esc(gn)}` : esc(gn)}${own && !meIn && L.at === 'me' ? ' · You are not on it yet: your first match puts you there.' : ''}</p>${own && L.moved ? `<button type="button" class="btn ghost small" data-prp="lad-me">Your place</button>` : ''}</div>`;
    const more = (k, txt) => `<button type="button" class="btn ghost small prl-more" data-prp="lad-${k}"${L.busy ? ' disabled' : ''}>${L.busy === k ? 'Reading…' : txt}</button>`;
    if (PRP.ladTo === bg + 1 && meIn) {
      PRP.ladTo = 0;
      setTimeout(() => { try { const el = document.querySelector('.prl-r.me'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'auto' }); } catch (e) {} }, 30);
    }
    return intro + head + (own && !tickets ? `<p class="hint prl-out">You have no ranked matches left just now: challenge again from ${new Date(P.ppMoreAt(0, Date.now()).at).toISOString().slice(11, 16)} UTC.</p>` : '')
      + (L.up ? more('up', 'Show the nations above') : '') + `<ol class="prb-rows prl-rows">${L.rows.map(r => ladRow(P, r, own, !tickets, bg === P.PP_TOP ? `When ${seasonName(+st.season || 0)} ends, ` : '')).join('')}</ol>`
      + (L.down ? more('down', 'Show more') : '') + (L.err ? `<p class="hint" role="alert">${esc(L.err)}</p>` : '');
  }
  /* the awards of the Porphyry ladder (docs/par-pari.md › The Porphyry awards): tiny icons beside a place, with the words in
     the game's hover box (data-tip; a tap or the keyboard's focus opens it too), and a line over the ladder that opens the
     whole list, with where the nation stands for them now and the award it won last season */
  const AW_IC = { pack: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 12h16v8H4zM3 8h18v4H3zM12 8v12"/><path d="M12 8C10.5 4 6 3.5 6 6s3 2 6 2Zm0 0c1.5-4 6-4.5 6-2s-3 2-6 2Z"/></svg>',
    club: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 16 15.5 7.5c.6 3.6-1.4 6.3-5 6.7"/></svg>' };
  const awIcon = k => AW_IC[k] ? `<span class="r-ic ppa-i-${k}" aria-hidden="true">${AW_IC[k]}</span>` : typeof G.resIco === 'function' ? G.resIco(k) : '';
  function awStrip(P, p, when) {
    const a = P.ppAward(p); if (!a) return '<span class="ppa-aw" aria-hidden="true"></span>';
    const tip = esc(`${when}${ordinal(p)} place in Porphyry: ${awText(a)}.`);
    return `<span class="ppa-aw" tabindex="0" role="img" aria-label="${tip}" data-tip="${tip}">${['goods', 'iron', 'timber', 'pack', 'club'].filter(k => a[k]).map(awIcon).join('')}</span>`;
  }
  const awText = a => [a.goods ? `${a.goods} goods` : '', `${a.iron} iron`, `${a.timber} timber`, a.club ? `${a.club} days of The Chancery Club` : '', a.pack ? 'a free pack from the Shop' : ''].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1');
  function awardsHtml(P, st, own) {
    const A = P.PP_AWARD, k = Math.max(0, +st.season || 0), all = Array.from({ length: A.TOP }, (_, i) => P.ppAward(i + 1)), five = A.GOODS.length;
    const at = own && posOk() && Array.isArray(PRP.pos.gp) ? +PRP.pos.gp[0] || 0 : 0, mine = P.ppAward(at), was = (P.ppAwardsOf((st.me || {}).aw) || {})[k - 1];
    const card = (a, i) => `<li class="ppa-c ppa-${i + 1}${at === i + 1 ? ' me' : ''}"><span class="ppa-p">${ordinal(i + 1)} place</span><b>${a.goods} goods</b><span>${a.iron} iron, ${a.timber} timber</span>${a.pack ? '<span class="ppa-x">A free pack from the Shop</span>' : a.club ? `<span class="ppa-x">${a.club} days of The Chancery Club</span>` : ''}</li>`;
    const rest = all.slice(five).map(a => a.iron), words = rest.slice(0, -1).join(', ') + ' and ' + rest[rest.length - 1];
    return `<details class="ppa"${PRP.awo ? ' open' : ''}><summary data-prp="awards"><b>The Porphyry awards</b> <span>for the first ten when ${esc(seasonName(k))} ends${+st.ends > 0 ? `, on ${esc(utcDay(+st.ends))}` : ''}</span></summary>
      <p class="hint">Equal Seals share a place and its award. The season ends at 00:00 UTC.</p>
      <ol class="ppa-g">${all.slice(0, five).map(card).join('')}</ol>
      <p class="ppa-rest">${ordinal(five + 1)} to ${ordinal(A.TOP)} place: ${words} iron, and as much timber.</p>
      ${at ? `<p class="ppa-you">${mine ? `You are ${ordinal(at)} now: that wins ${esc(awText(mine))}.` : `You are ${ordinal(at).replace(/^\d+/, big(at))} now: the first ten win.`}</p>` : ''}
      ${was ? `<p class="ppa-rest">Your award for ${esc(seasonName(k - 1))}: ${ordinal(was)} place, ${esc(awText(P.ppAward(was)))}.</p>` : ''}</details>`;
  }
  /* a free pack won and not yet chosen: said on the page until it is */
  const freePackHtml = () => typeof G.freePack === 'function' && G.freePack() ? `<div class="notice ppa-due" role="note"><p><b>Your award is waiting.</b> Your nation finished first on the Porphyry ladder: choose one pack from the Shop, free.</p><button type="button" class="btn small" data-act="ppa-shop">Choose my free pack</button></div>` : '';
  /* the challenge on its way: who, where on the ladder, and what a win and a loss would do */
  function chHtml(P, st) {
    const c = PRP.ch; if (!c) return '';
    if (c.k) {
      const fr = c.k === 'fr', L = c.lost || null, T = L && thOf(P, L.th), n = frLeft() || 0;
      const tx = fr ? `No Seals, and neither nation’s record changes. You cannot meet it in a ranked match today or tomorrow. You have <b>${n}</b> friendly ${n === 1 ? 'match' : 'matches'} left today.`
        : `${L ? `It beat you <b>${+L.sc[1] || 0}–${+L.sc[0] || 0}</b>${T ? ' ' + esc(P.ppThemeIn(L.th)) : ''}. ` : ''}Your one revenge of today is a ranked match: a win and a loss move Seals as they always do, and it takes one of your matches.`;
      return `<div class="prl-chb prf-b" role="note"><span class="prb-fl">${sideFlag(c) || '<span class="prp-fl0" aria-hidden="true"></span>'}</span>
      <div class="prl-cht"><p class="prl-chh">${fr ? 'Friendly match' : 'Your revenge'}: <b data-no-tr="">${esc(c.nm || 'A nation')}</b> <span class="prb-rg">${esc(regName(c.rg))}</span></p><p>${tx}</p></div>
      <button type="button" class="btn ghost small" data-prp="ch-x">${fr ? 'Cancel the friendly' : 'Cancel the revenge'}</button></div>`;
    }
    const me = +(st.me || {}).s || 0, gap = (+c.s || 0) - me, gn = P.ppGroup(me, seasonK()).n;
    const potIn = (st.me || {}).pt == null ? 0 : P.ppPotAdd({ s: me, ss: seasonK(), pt: +st.me.pt || 0, pn: +st.me.pn || 0 }, c.x == null ? 1 : +c.x);
    const where = gap > 0 ? `${big(gap)} Seals above you` : gap < 0 ? `${big(-gap)} Seals below you` : 'level with you on Seals';
    const pay = +c.win > 0 ? `A win gains <b>${signed(+c.win)}</b> Seals${c.b ? `, a challenge bonus of +${+c.b} with it` : c.x != null ? `, ${Math.round(+c.x * 100)}% of a win, the nation being below you` : ''}${potIn ? `, and puts <b>+${potIn}</b> in the Pot` : ''}` : 'A win gains <b>nothing</b>: the nation stands too far below you';
    return `<div class="prl-chb" role="note"><span class="prb-fl">${sideFlag({ u: c.u, fk: c.fk, nm: c.nm }) || '<span class="prp-fl0" aria-hidden="true"></span>'}</span>
      <div class="prl-cht"><p class="prl-chh">${ICON_LADDER}Your challenge: <b data-no-tr="">${esc(c.nm || 'A nation')}</b>${marks(c)} <span class="prb-rg">${esc(regName(c.rg))}</span></p>
        <p>${c.p ? `${esc(ordinal(c.p).replace(/^\d+/, big(c.p)))} in ${esc(gn)}, ` : ''}${where}. ${pay}; ${+c.loss ? `a loss costs <b>${Math.abs(+c.loss)}</b>` : 'a loss costs nothing'}.</p></div>
      <button type="button" class="btn ghost small" data-prp="ch-x">Cancel the challenge</button></div>`;
  }
  const BV = ['world', 'group', 'region', 'alliance', 'cards', 'themes', 'avg', 'cup', 'hall', 'records'];
  /* ── the records (docs/par-pari.md › Records): kept for good, rebuilt by the server every quarter of an hour
     (ppBoard/records): the longest runs of wins, the most attacks won in a UTC day, the biggest upsets ── */
  function recordsHtml(P, st) {
    const d = bdGet('ppBoard/records'), me = st.me || {}, M = P.PP.REC_MIN, day = dy => dy ? utcDay(dy * P.PP.DAY) : '';
    const list = k => d === undefined ? undefined : d && Array.isArray(d[k]) ? d[k] : [];
    const onIt = k => Array.isArray(list(k)) && list(k).some(r => r.u === S.uid);
    const when = r => r.dy ? `<span class="prr-x">${esc(day(+r.dy))}</span>` : '';
    const sec = (k, h, about, val, mine) => `<section class="prr-sec" aria-label="${esc(h)}"><h3>${esc(h)}</h3><p class="hint">${about}</p>
      ${boardRows(P, list(k), { empty: 'Nobody has set this record yet.', key: r => +r.r || 0, val, wl: false })}${mine && !onIt(k) ? `<p class="prb-mine">You: <b>${mine}</b></p>` : ''}</section>`;
    return `<p class="hint">Par Pari’s records are kept for good: no season takes them back. A nation holds each record once, with its best.${d && d.t ? ` Counted ${esc(rel(+d.t))}.` : ''}</p>`
      + sec('run', 'Longest run of wins', `The most attacks won in a row. A record counts from ${M.run}.`,
        r => `<span class="prb-s"><b class="num">${big(r.r)}</b> <span>in a row</span></span>${when(r)}`,
        +me.bs ? `${big(me.bs)} in a row${me.bsd ? `, ${esc(day(+me.bsd))}` : ''}` : '')
      + sec('day', 'Most wins in a day', `The most attacks won in one UTC day, of the ${P.PP.TICKETS + P.PP.TOPUP} a nation may play. A record counts from ${M.day}.`,
        r => `<span class="prb-s"><b class="num">${big(r.r)}</b> <span>won</span></span>${when(r)}`,
        +me.bd ? `${big(me.bd)} won${me.bdd ? `, ${esc(day(+me.bdd))}` : ''}` : '')
      + sec('upset', 'Biggest upset', `The most Seals a nation stood above the nation that beat it, attacking or defending. Computer nations never count. A record counts from ${M.upset} Seals.`,
        r => `<span class="prb-s"><b class="num">${big(r.r)}</b> <span>Seals above</span></span><span class="prr-x">beat <b data-no-tr="">${esc(r.fo || 'A nation')}</b>${r.dy ? `, ${esc(day(+r.dy))}` : ''}</span>`,
        +me.bu ? `${big(me.bu)} Seals above${me.bux && me.bux.n ? `, against <span data-no-tr="">${esc(me.bux.n)}</span>` : ''}` : '');
  }
  /* the most average nations in the world (docs/par-pari.md › The most average nation): how near the middle a nation's
     twenty stats are, 100 with every one of them on it */
  function avgHtml(P, st) {
    const d = bdGet('ppBoard/avg'), rows = d === undefined ? undefined : d && d.k === st.season ? d.rows : [], mid = P.PP.MIDDLE;
    const top = Array.isArray(rows) && rows.length ? rows[0] : null, av = v => (Math.round((+v || 0) * 10) / 10).toFixed(1);
    const mine = P.ppAverage(S.nation.s), at = posOk() && PRP.pos.av ? placeTxt(PRP.pos.av.p, 'in the world') : '';
    return `<p class="hint">The ${P.PP.BOARD_A} nations of ${esc(seasonName(+st.season || 0))} whose twenty stats lie nearest the middle, ${mid}. 100% would be a nation with ${mid} in everything: nothing special, and proud of it.${d && d.t ? ` Counted ${esc(rel(+d.t))}.` : ''}</p>`
      + (top ? `<section class="prm-top" aria-label="The Most Average Nation in the World"><span class="prm-top-fl">${sideFlag({ u: top.u, fk: top.fk, nm: top.nm }) || '<span class="prp-fl0" aria-hidden="true"></span>'}</span><div><p class="prm-top-h">The Most Average Nation in the World</p><p class="prm-top-n"><b data-no-tr="">${esc(top.nm || 'A nation')}</b>${marks(top)} <span class="prb-rg">${esc(regName(top.rg))}</span></p></div><span class="prm-top-v"><b class="num">${av(top.av)}</b><span>% average</span></span></section>` : '')
      + boardRows(P, rows, { empty: 'Nobody has played this season yet.', key: r => +r.av || 0, wl: false, val: r => `<span class="prb-s"><b class="num">${av(r.av)}</b><span>% average</span></span>` })
      + `<p class="prb-mine">You: <b>${av(mine)}% average</b>${at ? `, ${esc(at)}` : ''}</p>`;
  }
  function boardsHtml(P, st) {
    const me = st.me || {}, myG = P.ppGroup(+me.s || 0, seasonK()).g, bg = PRP.bg >= 0 && PRP.bg <= P.PP_TOP ? PRP.bg : myG, v = BV.includes(PRP.bv) ? PRP.bv : 'world';
    const reg = REG && REG.id || S.nation.reg || '', label = { world: 'The world', group: 'Ladders', region: regName(reg), alliance: 'Your alliance', cards: 'Today’s theme', themes: 'Themes', avg: 'Most average', cup: 'Regional Cup', hall: 'Hall of Champions', records: 'Records' };
    const tabs = `<div class="prb-tabs" role="tablist" aria-label="Boards">${BV.map(k => `<button type="button" role="tab" class="prb-tab${k === v ? ' on' : ''}" data-prp="bv" data-v="${k}" aria-selected="${k === v}">${esc(label[k])}</button>`).join('')}</div>`;
    const groupsRow = `<div class="prb-gs" role="group" aria-label="Groups">${P.PP_GROUPS.map((k2, g) => `<button type="button" class="prb-gb${g === bg ? ' on' : ''}" data-prp="bg" data-g="${g}" aria-pressed="${g === bg}">${groupBadge(P, 0, true, P.PP_GROUP_NAME[k2])}</button>`).join('')}</div>`;
    const mine = placesLine(P, st);
    let panel = '';
    if (v === 'world') {
      const d = bdGet('ppBoard/world'), rows = d === undefined ? undefined : d && d.k === st.season ? d.rows : [];
      const inTop = Array.isArray(rows) && rows.some(r => r.u === S.uid);
      panel = `<p class="hint">The ${P.PP.BOARD} nations with the most Seals in ${esc(seasonName(+st.season || 0))}, from every region.${d && d.t ? ` Counted ${esc(rel(+d.t))}.` : ''}</p>${boardRows(P, rows, { empty: 'Nobody has played this season yet.' })}`
        + (!inTop && posOk() && placeTxt(PRP.pos.wd, '') ? `<p class="prb-mine">You: <b>${esc(placeTxt(PRP.pos.wd, 'in the world'))}</b></p>` : '');
    } else if (v === 'group') {
      panel = groupsRow + (bg === P.PP_TOP ? awardsHtml(P, st, bg === myG) : '') + ladderHtml(P, st, bg, myG);
    } else if (v === 'region') {
      const d = bdGet('ppBoard/r-' + reg), rows = d === undefined ? undefined : d && d.k === st.season ? d.rows : [];
      panel = `<p class="hint">${esc(regName(reg))}’s best ${P.PP.BOARD_R} in ${esc(seasonName(+st.season || 0))}.</p>${boardRows(P, rows, { empty: `Nobody of ${esc(regName(reg))} has played this season yet.` })}`
        + (posOk() && placeTxt(PRP.pos.rg, '') ? `<p class="prb-mine">You: <b>${esc(placeTxt(PRP.pos.rg, 'in ' + regName(reg)))}</b></p>` : '');
    } else if (v === 'alliance') {
      const al = posOk() ? PRP.pos.al : undefined, ally = typeof G.myAlly === 'function' ? G.myAlly() : false;
      panel = al === undefined && !posOk() ? '<p class="hint" role="status">Reading the board…</p>'
        : !al ? `<p class="hint">${ally ? 'Your alliance’s board shows its members once they have played Par Pari.' : 'Your nation is in no alliance. Join one, and its members’ standing shows here.'}</p>`
        : `<p class="hint">Your alliance’s members on the ladder this season. Allies never meet in a ranked match${frLeft() == null ? '' : ': play them in a friendly one, which moves no Seals'}.</p>${boardRows(P, al, frLeft() == null ? {} : { act: frBtn })}`;
    } else if (v === 'cards') {
      const d = bdGet('ppBoard/c-' + bg), th = st.day, D = thOf(P, th), hand = handOf(P, th);
      const ok = d && d.th === th && d.cards;
      panel = groupsRow + (D ? bandHtml(P, th, 'Theme of the day') : '') + `<p class="hint">The best of ${esc(gName(P, bg))} this season on each card of the theme of the day.</p>`
        + (d === undefined ? '<p class="hint" role="status">Reading the board…</p>' : !ok ? '<p class="hint">Today’s cards are still being counted. Look again in a few minutes.</p>'
        : `<div class="prb-cards">${hand.map((id, i) => {
          const c = P.ppCard(id); if (!c) return '';
          const pl = bg === myG ? cardPlace(P, id) : '', nm = P.ppThemeCard(th, id);
          const rows = d.cards[String(i)] || [];
          return `<section class="prb-card prp-k-${c.kind}" aria-label="${esc(nm)}"><h3><span class="prb-dot prp-k-${c.kind}" aria-hidden="true"></span>${esc(nm)} <small>${esc(c.t)} ${ruleOf(P, c).s}</small></h3>${pl ? `<p class="prb-mine">You: <b>${esc(pl)}</b>, with ${numU(P, c.s, P.ppVal(myNums(P), c.s))}</p>` : ''}
            ${boardRows(P, rows, { empty: 'Nobody yet.', key: r => c.mid ? P.ppOff(+r.h || 0) : +r.h || 0, val: r => `<span class="prb-s"><b class="num">${numU(P, c.s, +r.h || 0)}</b>${c.mid && isBull(P, +r.h || 0) ? ` <span class="prm-bi" role="img" aria-label="Bullseye" title="Bullseye">${BULL}</span>` : ''}</span>` })}</section>`;
        }).join('')}</div>`);
    } else if (v === 'themes') {
      const d = bdGet('ppBoard/themes'), bt = thOf(P, PRP.bt) ? PRP.bt : thOf(P, st.day) ? st.day : P.PP_STD[0], T = thOf(P, bt);
      const rows = d === undefined ? undefined : d && d.w === st.w && d.th ? d.th[bt] || [] : [];
      const q = st.me && st.me.tq && Array.isArray(st.me.tq[bt]) && st.me.tq[bt][0] === st.w ? st.me.tq[bt] : null;
      const pick = `<div class="prt-chips" role="group" aria-label="Themes">${P.PP_THEMES.map(x => `<button type="button" class="prt-chip${x.k === bt ? ' on' : ''}" data-prp="bt" data-k="${x.k}" aria-pressed="${x.k === bt}"${thStyle(x)}>${thIcon(x.k)}<span>${esc(x.n)}</span></button>`).join('')}</div>`;
      panel = pick + bandHtml(P, bt, '') + `<p class="hint">The ${P.PP.BOARD_T} nations with the most wins ${esc(P.ppThemeIn(bt))} this week, attacking or defending. The week ends on ${esc(utcDay(+st.next || 0))} at 00:00 UTC.</p>`
        + boardRows(P, rows, { empty: `Nobody has won ${esc(P.ppThemeIn(bt))} this week yet.`, key: r => Array.isArray(r.tw) ? +r.tw[0] || 0 : 0,
          val: r => `<span class="prb-s"><b class="num">${Array.isArray(r.tw) ? +r.tw[0] || 0 : 0}</b> <span>won</span></span>` })
        + (q && +q[1] > 0 ? `<p class="prb-mine">You: <b>${+q[1]} won</b> ${esc(P.ppThemeIn(bt))} this week${+q[2] ? `, ${+q[2]} lost` : ''}.</p>` : '');
      if (!T) panel = '';
    } else if (v === 'avg') {
      panel = avgHtml(P, st);
    } else if (v === 'cup') {
      const d = bdGet('ppBoard/cup'), rows = d === undefined ? undefined : d && d.w === st.w ? d.rows || [] : [];
      const tbl = list => `<ol class="prb-rows prb-cup">${list.map((r, i) => `<li class="prb-r${r.rg === reg ? ' me' : ''}${r.q ? '' : ' out'}"><span class="prb-n num">${r.q ? i + 1 : '–'}</span><span class="prb-who"><b>${esc(regName(r.rg))}</b><span class="prb-rg">${r.q ? `${r.w} won of ${r.p}` : `${r.p} of ${P.PP.CUP_MIN} matches needed`}</span></span><span class="prb-s"><b class="num">${r.p ? Math.round(r.w / r.p * 100) : 0}%</b></span></li>`).join('')}</ol>`;
      const last = d && d.last && Array.isArray(d.last.rows) && d.last.rows.length ? d.last : null, lw = last ? last.rows.find(r => r.q) : null;
      const CT = thOf(P, st.cup);
      panel = `<p class="hint">Every week, the regions’ nations play for their region: each ranked match against a nation of another region counts, and the region with the best share of wins takes the Cup. A region needs ${P.PP.CUP_MIN} such matches in the week to stand in it. The week ends on ${esc(utcDay(+st.next || 0))} at 00:00 UTC.</p>`
        + (CT ? `<p class="prt-day prt-cupth"><span class="prt-dot"${thStyle(CT)}>${thIcon(st.cup)}</span><span class="prt-dt">This week’s Cup theme: <b>${esc(CT.n)}</b>. A match in it counts ${P.PP.CUP_X} times, and on Sunday, Cup day, it is the theme of the day.</span></p>` : '')
        + (lw ? `<p class="prb-cupwin">${ICON_CUP}Last week’s Cup: <b>${esc(regName(lw.rg))}</b>, ${lw.w} of ${lw.p} won.</p>` : '')
        + (rows === undefined ? '<p class="hint" role="status">Reading the board…</p>' : rows.length ? tbl(rows) : '<p class="hint">No match between regions yet this week.</p>');
    } else if (v === 'records') {
      panel = recordsHtml(P, st);
    } else {
      const k = Math.max(0, +st.season || 0), seasons = [];
      for (let kk = k - 1; kk >= Math.max(0, k - 6); kk--) seasons.push([kk, bdGet('ppHall/s' + kk)]);
      const cups = bdGet('ppHall/cups'), clist = cups && Array.isArray(cups.list) ? cups.list.slice(0, 8) : [];
      const sec = ([kk, h]) => h === undefined ? '<p class="hint" role="status">Reading the Hall…</p>' : !h ? '' : `<section class="prb-hall"><h3>${esc(kk ? 'Season ' + roman(kk) : 'The preseason')}</h3>${boardRows(P, h.top || [], { rank: (r, i) => i === 0 ? ICON_CUP : i + 1, award: (h.top || []).some(r => r.aw) ? r => awStrip(P, r.aw, `${kk ? 'Season ' + roman(kk) : 'The preseason'}, `) : null })}
        ${h.rg && Object.keys(h.rg).length ? `<h4 class="lbl-h">Champions of each region</h4><ul class="prb-champs">${Object.entries(h.rg).sort((a, b) => regName(a[0]).localeCompare(regName(b[0]))).map(([rg, r]) => `<li${r.u === S.uid ? ' class="me"' : ''}><span>${esc(regName(rg))}</span> <b data-no-tr="">${esc(r.nm)}</b> <span class="num">${(+r.s || 0).toLocaleString('en-GB')}</span></li>`).join('')}</ul>` : ''}</section>`;
      panel = (seasons.length ? seasons.map(sec).join('') : `<p class="hint">The Hall’s first names go in when the preseason ends, on ${esc(utcDay(P.PP.S1))} at 00:00 UTC: the ten nations with the most Seals, and the best of every region. The ten best of Porphyry win its awards.</p>`)
        + (clist.length ? `<h3 class="lbl-h">Weekly Cup winners</h3><ul class="prb-champs">${clist.map(x => `<li${x.rg === reg ? ' class="me"' : ''}><span>Week of ${esc(utcDay(P.ppWeekStart(+x.w || 0)).replace(/^\w+ /, ''))}</span> <b>${esc(regName(x.rg))}</b> <span class="num">${+x.ww || 0} of ${+x.p || 0}</span></li>`).join('')}</ul>` : '');
    }
    return `<section class="prb-boards" aria-label="Boards"><div class="prp-st-head"><h2>Boards</h2><button type="button" class="btn ghost small" data-prp="boards">Back to Par Pari</button></div>
      ${mine}${tabs}<div class="prb-panel" role="tabpanel" aria-label="${esc(v === 'group' ? 'Ladder: ' + gName(P, bg) : label[v])}">${panel}</div></section>`;
  }
  const ICON_CUP = '<svg class="prb-cupic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v3h3v2.5c0 2.6-2 4.6-4.6 4.9A5 5 0 0 1 13 15.8V18h3v3H8v-3h3v-2.2a5 5 0 0 1-2.4-2.4C6 13.1 4 11.1 4 8.5V6h3zm0 4.5H5.6v1c0 1.4.9 2.6 1.9 3.1A6 6 0 0 1 7 9.5zm10 0v2c0 .7-.1 1.4-.5 2.1 1-.5 1.9-1.7 1.9-3.1v-1z" fill="currentColor"/></svg>';

  /* ── your record (docs/par-pari.md › Your record): all seasons, kept on the ladder record ── */
  /* the themes on the record: a laurel for each of the twelve and of the middle way's three (10, 25, 50 wins), the best and the worst, and each one's
     results */
  function recThemes(P, me) {
    const tr = me.tr && typeof me.tr === 'object' ? me.tr : {}, rates = P.ppThemeRates(tr), bw = P.ppBestWorstTheme(tr, 3);
    const M = P.PP.MASTER, title = T => 'Master of ' + T.n.replace(/^The /, 'the ');
    const won = k => Array.isArray(tr[k]) ? Math.floor(+tr[k][0] || 0) : 0, all = P.PP_STD.filter(k => won(k) > 0).length;
    const tname = k => { const T = thOf(P, k); return T ? `<span class="prt-dot"${thStyle(T)}>${thIcon(k)}</span>${esc(T.n)}` : esc(k); };
    const tile = (h, x) => x ? `<div class="prb-tile"><p class="prb-th">${h}</p><p class="prb-tc">${tname(x.k)}</p><p class="hint">${Math.round(x.r * 100)}% won: ${x.w} of ${x.w + x.l}</p></div>` : '';
    const lauOf = list => list.map(k => {
      const T = thOf(P, k), w = won(k), m = P.ppMastery(w), next = m < M.length ? M[m] : 0;
      return `<li class="prt-lc${m ? ' got' : ''}"${thStyle(T)}><span class="prt-dot">${thIcon(k)}</span><span class="prt-dn"><b>${esc(T.n)}</b><span>${m >= M.length ? esc(title(T)) : `${w} won · ${next - w} to ${LAU_N[m + 1]}`}</span></span>${laurel(m)}</li>`;
    }).join('');
    const lau = lauOf(P.PP_STD), mlau = lauOf(P.PP_MIDS);
    return `<h3 class="lbl-h">Themes</h3>
      <div class="prb-tiles">${tile('Best theme', bw.best)}${tile('Worst theme', bw.worst)}<div class="prb-tile prt-poly${all === P.PP_STD.length ? ' got' : ''}"><p class="prb-th">Polymath of the Arena</p><p class="prb-tc">${all} of ${P.PP_STD.length} themes won</p><p class="hint">${all === P.PP_STD.length ? 'A win in every theme: the Polymath of the Arena is yours.' : 'Win a match in every one of the twelve themes.'}</p></div></div>
      ${!bw.best ? '<p class="hint">Your best and worst themes show once a theme has been decided three times in your matches.</p>' : ''}
      <h4 class="lbl-h">Your laurels</h4><p class="hint">${M.join(', ').replace(/, (\d+)$/, ' and $1')} wins in a theme, attacking or defending: bronze, silver and gold. The gold laurel makes you the theme’s Master, a title for Customise.</p><ul class="prt-lau-l">${lau}</ul>
      <h4 class="lbl-h">The middle way</h4><ul class="prt-lau-l">${mlau}</ul>
      ${rates.length ? `<div class="tbl-wrap"><table class="tbl prb-tbl"><thead><tr><th scope="col">Theme</th><th scope="col">Played</th><th scope="col">Won</th><th scope="col">Lost</th><th scope="col">Drawn</th><th scope="col">Win rate</th></tr></thead>
        <tbody>${rates.map(x => `<tr><th scope="row">${tname(x.k)} ${laurel(x.m)}</th><td class="num">${x.n}</td><td class="num">${x.w}</td><td class="num">${x.l}</td><td class="num">${x.d}</td><td class="num">${x.r < 0 ? '—' : Math.round(x.r * 100) + '%'}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
  }
  /* the Par Pari achievements (docs/par-pari.md › Achievements): how many are earned, the three closest to earning, and
     all of them folded away; each opens in the achievements register */
  function recAch() {
    const rows = typeof G.achs === 'function' ? G.achs() : [];
    if (!rows.length) return '';
    const n = v => Number(v).toLocaleString('en-GB'), done = r => r.on || r.due, got = rows.filter(done).length;
    const item = r => {
      const ok = done(r), bar = !ok && !r.bool && !r.sec, pct = bar ? Math.round(r.v / r.g * 100) : 0;
      return `<li class="pra-i at-${esc(r.t)}${ok ? ' got' : ''}${r.sec ? ' sec' : ''}"><button type="button" class="pra-b" data-prp="ach" data-id="${esc(r.id)}">${r.medal}<span class="pra-t"><b>${esc(r.n)}</b><span class="pra-d">${esc(r.d)}</span>`
        + `<span class="pra-p">${esc(r.tn)} · ${ok ? 'earned' : bar ? `${n(r.v)} of ${n(r.g)}` : 'not yet'}</span>${bar ? `<span class="pra-bar" aria-hidden="true"><i style="width:${pct}%"></i></span>` : ''}</span></button></li>`;
    };
    const next = rows.filter(r => !done(r) && !r.sec && !r.bool && r.v > 0).sort((a, b) => b.v / b.g - a.v / a.g || a.g - b.g).slice(0, 3);
    return `<section class="pra" aria-label="Achievements"><div class="pra-head"><h3 class="lbl-h">Achievements</h3><p class="pra-n"><b class="num">${got}</b> of ${rows.length} earned</p>
      <button type="button" class="btn ghost small" data-prp="ach">Open in the register</button></div>
      <p class="hint">One for every group from Paper to Porphyry, for matches won, lost and drawn, defences held and runs of wins, and rare ones that are very hard to do. They count every season, attacking and defending.</p>
      ${next.length ? `<h4 class="lbl-h">Closest to earning</h4><ul class="pra-l">${next.map(item).join('')}</ul>` : ''}
      <details class="pra-all"><summary>All ${rows.length} Par Pari achievements</summary><ul class="pra-l">${rows.map(item).join('')}</ul></details></section>`;
  }
  function recHtml(P, st) {
    const me = st.me || {}, xa = Array.isArray(me.xa) ? me.xa : [0, 0, 0], xd = Array.isArray(me.xd) ? me.xd : [0, 0, 0];
    const W = xa[0] + xd[0], L = xa[1] + xd[1], D = xa[2] + xd[2], N = W + L + D, pct = (a, b) => a + b ? `${Math.round(a / (a + b) * 100)}%` : '—';
    const kv = (k, v2) => `<div><dt>${k}</dt><dd>${v2}</dd></div>`;
    const cs = me.cs && typeof me.cs === 'object' ? me.cs : {}, rates = P.ppCardRates(cs), bw = P.ppBestWorst(cs, 3), nem = P.ppNemesis(me.nb || {});
    const cardName = id => { const c = P.ppCard(id); return c ? `<span class="prb-dot prp-k-${c.kind}" aria-hidden="true"></span>${esc(c.t)}` : esc(id); };
    const tile = (h, x) => x ? `<div class="prb-tile"><p class="prb-th">${h}</p><p class="prb-tc">${cardName(x.c)}</p><p class="hint">${Math.round(x.r * 100)}% taken: ${x.t} of ${x.t + x.l}</p></div>` : '';
    if (!N) return `<section class="prb-rec" aria-label="Your record"><div class="prp-st-head"><h2>Your record</h2><button type="button" class="btn ghost small" data-prp="rec">Back to Par Pari</button></div>
      <p class="hint">Nothing yet. Every match you play, and every one your defence plays, goes into your record: your best and worst cards and themes, your laurels, your longest run, and the nation that beats you most.</p>${recAch()}</section>`;
    const foes = Object.keys(me.nb || {}).map(u => ({ u, ...me.nb[u] })).sort((a, b) => (b.w + b.l + b.d) - (a.w + a.l + a.d) || b.t - a.t).slice(0, 5);
    return `<section class="prb-rec" aria-label="Your record"><div class="prp-st-head"><h2>Your record</h2><button type="button" class="btn ghost small" data-prp="rec">Back to Par Pari</button></div>
      <h3 class="lbl-h">All seasons</h3>
      <dl class="prp-kpis prb-kp">${kv('Played', N)}${kv('Won', W)}${kv('Lost', L)}${kv('Drawn', D)}${kv('Win rate', pct(W, L))}${kv('Attacks', `${xa[0]} won of ${xa[0] + xa[1] + xa[2]}`)}${kv('Defences', `${xd[0]} held of ${xd[0] + xd[1] + xd[2]}`)}${kv('Longest run', `${+me.bs || 0} won in a row`)}${+me.bd ? kv('Best day', `${+me.bd} won${me.bdd ? `, ${esc(utcDay(+me.bdd * P.PP.DAY))}` : ''}`) : ''}${+me.bu ? kv('Biggest upset', `beat a nation ${big(me.bu)} Seals above${me.bux && me.bux.n ? `: <span data-no-tr="">${esc(me.bux.n)}</span>` : ''}`) : ''}</dl>
      <p class="hint">This season: ${+me.w || 0} won, ${+me.l || 0} lost${+me.d ? `, ${+me.d} drawn` : ''}.</p>
      ${recAch()}
      <div class="prb-tiles">${tile('Best card', bw.best)}${tile('Worst card', bw.worst)}
        <div class="prb-tile prb-nem"><p class="prb-th">Nemesis</p>${nem ? `<p class="prb-tc" data-no-tr="">${esc(nem.n || 'A nation')}</p><p class="hint">has beaten you ${nem.l === 1 ? 'once' : nem.l + ' times'}; you beat it ${!nem.w ? 'never' : nem.w === 1 ? 'once' : nem.w + ' times'}</p>` : '<p class="hint">None yet. A nemesis has beaten you at least twice, and more often than you beat it.</p>'}</div></div>
      ${!bw.best ? `<p class="hint">Your best and worst cards show once a card has been decided three times in your matches.</p>` : ''}
      ${recThemes(P, me)}
      ${foes.length ? `<h3 class="lbl-h">The nations you met most</h3><ul class="prb-champs">${foes.map(f => `<li><b data-no-tr="">${esc(f.n || 'A nation')}</b> <span class="num">${f.w}–${f.l}${f.d ? '–' + f.d : ''}</span></li>`).join('')}</ul>` : ''}
      <h3 class="lbl-h">Every card you have played</h3>
      <div class="tbl-wrap"><table class="tbl prb-tbl"><thead><tr><th scope="col">Card</th><th scope="col">Played</th><th scope="col">Taken</th><th scope="col">Lost</th><th scope="col">Level</th><th scope="col">Your picks</th><th scope="col">Win rate</th></tr></thead>
        <tbody>${rates.map(x => `<tr><th scope="row">${cardName(x.c)}</th><td class="num">${x.n}</td><td class="num">${x.t}</td><td class="num">${x.l}</td><td class="num">${x.e}</td><td class="num">${x.p}</td><td class="num">${x.r < 0 ? '—' : Math.round(x.r * 100) + '%'}</td></tr>`).join('')}</tbody></table></div></section>`;
  }

  /* the two parts full of drawings, kept out of the page's redraws while they stay the same (prpKeep, 2026-12-20-par-pari.js) */
  const far = (k, h) => h && typeof G.keep === 'function' ? G.keep(k, h) : h;
  function view() {
    artUse = {};
    const P = core();
    if (!P) return '';
    words(P);
    const st = PRP.st, open = !!(st && st.open);
    const eyebrow = st && open ? (+st.season > 0 ? `Season ${roman(st.season)}` : 'Preseason') + ' · every region together' : 'Every region together';
    const head = `<header class="vh prp-head"><p class="eyebrow">${esc(eyebrow)}</p><h1>Par Pari</h1><p class="prp-motto"><i lang="la">Par pari refertur</i> · like for like</p>
      <p>Choose a theme, and lay the two of its cards you think your nation wins with against a nation of your own group, from any region. The Lot draws one more card, and the better number takes each card.</p></header>`;
    if (!S.nation || S.nation.npc) return head + '<div class="empty"><p class="empty-h">Found a nation first</p><p>Par Pari is played by nations.</p></div>';
    if (obs()) return head + '<div class="empty"><p class="empty-h">Par Pari is played from home</p><p>Go back to your own region to play.</p></div>';
    if (!S.db) return head + '<div class="empty"><p class="empty-h">Par Pari needs a connection</p><p>Every match is decided on the server. Reconnect to play.</p></div>';
    load(false); moreTimer(P);
    if (!PRP.kp) PRP.kp = setTimeout(keep, 0);
    /* a rank-up still to be told (the player had left the page, or the cards were turning) */
    if (PRP.rk && PRP.rk.length && !PRP.tick) setTimeout(rankPop, Math.max(120, (PRP.rkAt || 0) - Date.now()));
    if (!st) return head + (PRP.err ? `<div class="info" role="alert">${esc(PRP.err)} <button type="button" class="btn ghost small" data-prp="reload">Try again</button></div>` : '<p class="hint prp-loading" role="status">Dealing the cards…</p>');
    /* a friendly match asked for on a nation's page (prpFriend, 2026-12-20-par-pari.js) */
    if (PRP.want && open) { const w = PRP.want; PRP.want = null; friendly(w); }
    const msg = PRP.msg ? `<div class="info prp-msg" role="alert">${esc(PRP.msg)}</div>` : '';
    if (!open) {
      const opens = `${utcDay(+st.start || P.PP.START)} at 00:00 UTC`;
      return head + `<section class="prp-soon"><div class="prp-soon-back prp-fx-${(myCd(P, st) || {}).x || 'matte'}" aria-hidden="true">${backOf(P, myCd(P, st), S.nation.name)}</div><div><h2>Par Pari opens on ${esc(opens)}</h2>
          <p>Every nation starts in Paper III. The first day’s theme, ${esc((thOf(P, st.day) || { n: '' }).n)}, is dealt below, face down: look now, and come back on the day to play it.</p>
          <button type="button" class="btn ghost small" data-prp="peek" aria-pressed="${!!PRP.peek}">${PRP.peek ? 'Turn them back' : 'Show the first hand'}</button></div></section>
        ${bandHtml(P, st.day, 'The first theme of the day')}${handHtml(P, st, false, st.day)}${howHtml(P)}`;
    }
    const body = PRP.studio && !PRP.match ? studioHtml(P, st) : PRP.match
      ? `<section class="prp-match${PRP.match.tu ? ' prp-tu-match' : ''}" id="prp-match" aria-label="${PRP.match.tu ? 'The practice match' : 'The match'}" aria-live="polite">${matchInner()}</section>`
      : PRP.boards ? boardsHtml(P, st)
      : PRP.rec ? recHtml(P, st)
      : PRP.tu ? tuHtml(P, st)
      : awayHtml(P, st) + tuInvite(P, st) + playHtml(P, st);
    const side = PRP.match || PRP.studio || PRP.tu || PRP.boards || PRP.rec;
    return head + seasonHtml(P, st) + freePackHtml() + mePanel(P, st) + msg + body + (side ? '' : far('road', roadHtml(P, st)) + far('crates', cratesHtml(P, st))) + listHtml(P, st) + howHtml(P);
  }

  /* ── the Season I crates (docs/par-pari.md › The Season I crates): seven crates of Colosseum pieces, one for each group
     from Parchment up, opened once the ladder record says the nation stood in that group in a match of Season I (c1,
     the crates below it with it). X (G.ppc) holds the crates and their pieces, draws each piece and keeps a crate opened
     in the nation's record. A crate is shut (not reached), ready (reached, not opened) or open. ── */
  const GEM = { paper: '#ece5d3', parchment: '#e6d7a8', vellum: '#f1e6c6', bronze: '#c88a57', marble: '#e4e6ea', lapis: '#2c56b4', gold: '#e2b53a', porphyry: '#7a2d6e' };
  /* what each piece is, for the pop-ups: the crates of Season I, then the preseason's and Season I's ranks, then Season II's.
     Words of this page alone, so they are not in the script that loads before play */
  const TXT = {
    't-spectator':'an epithet after your nation’s name','ps-tessera':'the entry stamp your visitors get in their passports, as the bone token shown at the gate',
    'lp-i-libellus':'letter paper whitewashed and painted like the notice of the games','a-sand':'an accent colour for the whole game',
    's-ludi':'stamped on every edict you sign','ls-s-laurel':'gold wax for your letters, pressed with a wreath','lm-lion':'postage for your letters: a lion of the morning hunts','lg-s-ave':'the salute of the arena under your letters',
    'sh-parmula':'the thraex’s small shield, for your arms','c-murmillo':'a charge for your arms: the plumed crest, the broad brim and the grille','e-murmillo':'the same helmet as a flag emblem','p-retiarius':'a banner pattern: the net man flings his net over the murmillo','tb-podium':'your border as the marble wall of the arena',
    'te-sand':'raked sand over all your land on the map','f-arcade':'the Colosseum’s outer wall round your flag, a statue in every arch','p-arcades':'a banner pattern of the Colosseum’s storeys','hx-travertine':'your territory in travertine on the world map','in-ludi':'“Bread and games” on the last page of your passport',
    'fp-velarium':'a flag pattern: the awning seen from the sand, the sky open in the middle','cd-colosseum':'a nation card in travertine: the Colosseum’s wall along its foot, a statue in every arch','cn-arcade':'a banknote engraving of the arcades','cm-aureus':'gold for your coin, as the emperors struck it','lp-i-marmor':'letter paper in white marble under a band of porphyry','t-favourite':'an epithet after your nation’s name',
    'sh-ram':'a round shield with a studded bronze rim, for your arms: while it carries no charge, a warship drives its ram through the waves','c-trident':'the sea god’s three-pointed spear, as a charge for your arms','e-trident':'the same trident as a flag emblem','p-warships':'a banner pattern: warships under sail and oar','tb-rollwater':'your border as the water let into the arena, waves rolling all the way round','t-admiral':'an epithet after your nation’s name',
    'p-dolphins':'a banner pattern: dolphins leaping out of the waves','px-bathtiles':'glazed tiles round your passport’s cover, a dolphin in every corner','te-bathfloor':'the mosaic floor of the baths over all your land on the map: waves and white dolphins','pi-lapis':'blue ink for the entry stamp you give your visitors','s-verdict':'the turned thumb, stamped on every edict you sign: nobody remembers which way meant mercy',
    'te-moonlit':'the sanctuary by night over all your land on the map: the moon in all her shapes, temples and olive sprigs','c-wrestlers':'two wrestlers with a hold of each other, as a charge for your arms','e-wrestlers':'the same two as a flag emblem','t-unbeaten':'an epithet after your nation’s name','po-moons':'the moon from first sliver to last, in foil round your passport’s cover','pw-gamesdial':'a dial of four years, each with its games, as the watermark of your passport',
    'pn-colosseum':'the Colosseum itself, beside your capital on the map, a porphyry pennant over it','c-vpalm':'the palm given to the winner, as a charge for your arms','e-vpalm':'the same palm as a flag emblem','a-laurel':'an accent colour for the whole game','hx-porphyry':'your territory in imperial porphyry on the world map','t-victor':'an epithet after your nation’s name',
    't-recruit':'an epithet after your nation’s name','lp-i-tabula':'letter paper of dark wax in a wooden frame, your words scratched pale into it','sh-wicker':'the woven shield of the first lessons, for your arms','pi-ochre':'ink for the entry stamp you give your visitors',
    's-practice':'stamped on every edict you sign','c-rudis':'the sword of the training yard, as a charge for your arms','e-rudis':'the same sword as a flag emblem','lg-s-training':'a modest line under your letters','ls-s-beeswax':'honey-coloured wax for your letters, a bee pressed into it','pn-palus':'the post every recruit struck at, dressed as a gladiator, beside your capital on the map',
    'm-graffiti':'your motto scratched on a painted wall, a gladiator beside it','p-stakes':'a banner pattern: a recruit at his post behind the ropes','f-timber':'a frame for your flag: logs lashed with rope, two wooden swords over it','hx-yard':'your territory in trodden earth on the world map','cn-ludus':'a banknote engraving: the school seen from above','cd-scaffold':'a nation card at first light, the Colosseum still going up along its foot',
    'cm-orichalcum':'the golden brass of Roman coins, for yours','tb-palisade':'your border as a row of logs','t-firstgate':'an epithet after your nation’s name','t-earlyriser':'an epithet for whoever came for the morning hunts','px-basalt':'the black paving of a Roman street, for your passport’s cover','m-numbered':'your motto carved over one of the numbered gates',
    'po-petals':'flowers thrown from the stands, round your passport’s cover','e-cornu':'the curved horn that opened every fight, as a flag emblem','c-sica':'the curved blade of the thraex, as a charge for your arms','s-missus':'an honourable draw, stamped on every edict you sign','cf-lion':'a roaring lion on the face of your coins','pw-hypogeum':'the tunnels under the sand, as the watermark of your passport',
    'te-flood':'your land under water, as the arena was for the sea fights','f-torchlit':'the Colosseum’s wall by night round your flag, the flames moving',
    't-pilgrim':'an epithet for whoever set out for the games on foot','ps-truce':'the entry stamp your visitors get in their passports, as the disc the truce was written on','lp-i-papyrus':'letter paper of pressed reeds, rolled at both ends','a-olivegrey':'an accent colour for the whole game','lg-s-runner':'a line under your letters, from whoever carried them',
    'ls-s-olive':'green wax for your letters, an olive sprig pressed into it','s-marks':'stamped on every edict you sign','tb-startline':'your border as the stone sill the runners started from','c-discus':'the thrower at the top of the swing, as a charge for your arms','e-discus':'the same thrower as a flag emblem','hx-kiln':'your territory in fired clay on the world map',
    'pi-terracotta':'ink for the entry stamp you give your visitors','fp-runwave':'a flag pattern: curling waves along the foot of your flag','sh-boeotian':'the shield with a bite out of either side, for your arms','p-runners':'a banner pattern: the foot race round a vase','t-swift':'an epithet after your nation’s name','m-stele':'your motto carved on a slab of white stone',
    'cf-runner':'a runner on the face of your coins','f-doric':'a painted temple round your flag','cn-temple':'a banknote engraving: temple over temple','in-olympia':'“Under the sacred truce” on the last page of your passport','px-fluted':'two fluted marble columns either side of your passport’s cover','te-groves':'olive trees in rows over all your land on the map',
    'cd-quadriga':'a nation card in black glaze, four horses at the gallop along its foot','cm-electrum':'the pale gold of the very first coins, for yours','t-charioteer':'an epithet after your nation’s name','tb-torch':'your border as a torch race: a flame runs along it','pn-zeus':'the god of the temple in ivory and gold, beside your capital on the map','t-olivecrown':'an epithet after your nation’s name'
  };
  let crN = 0;
  /* ── the crates (23 December 2026), drawn with the kit the game lends (G.rungs.pz, 2026-12-20-prize-art.js) ──
     Season I's seven are strongboxes, each of what its group is called after: a pine box bound in iron, red leather, embossed
     bronze, a marble chest with the wavy flutes of a sarcophagus, blue lapis with its flecks of gold, gold, porphyry; on the
     front of each a round relief of what is inside (the ticket, a horn player, a gladiator, a lion, a warship, the eagle, the
     winner), red wax over the lock.
     Season II's (look 1) are chests of painted clay, each with a scene as on a vase: the walkers on the road to the games,
     the foot race, the thrower and the javelin, the temple, two wrestlers under a full moon, the four-horse chariot, Victory
     crowning the winner; green wax.
     The parts that move: prc-lid, prc-wax, prc-rays (the light), and prc-in, the dark inside an open lid shows */
  const BOX = { parchment: { a: '#d3a76c', b: '#8f6233', ln: '#4a2f16', m: '#8f8a80', n: '#4b463d', f: '#5a4a34', c: '#e9dcc0', d: '#3a2c1c' }, vellum: { a: '#b4412f', b: '#6d1c16', ln: '#3a0d0a', m: '#e6bd62', n: '#8a6016', f: '#4e130f', c: '#f0cf83', d: '#4e130f' },
    bronze: { a: '#c98a4c', b: '#7a4a1e', ln: '#3c220c', m: '#e7ae6a', n: '#7c4a1c', f: '#3f6a5a', c: '#f0bd7c', d: '#2a4238' }, marble: { a: '#f8f4ea', b: '#cbc2b1', ln: '#857a66', m: '#e2b84f', n: '#8f6a16', f: '#a9472f', c: '#fbf5e6', d: '#6e2416' },
    lapis: { a: '#3a68c8', b: '#142a66', ln: '#0a1738', m: '#f5d572', n: '#9a6a12', f: '#0f2252', c: '#f7dc86', d: '#0a1738' },
    gold: { a: '#f7d978', b: '#b07c14', ln: '#6b4806', m: '#fff0b4', n: '#a8760f', f: '#5a1f4c', c: '#f8dc84', d: '#3c1032' }, porphyry: { a: '#8a3d6c', b: '#43122e', ln: '#260718', m: '#f5d572', n: '#9a6a12', f: '#2f0b20', c: '#f7dc86', d: '#2f0b20' } };
  const RED = '#d9834f', INKB = '#1c1310', CREAM = '#f3e6d2', WINE = '#8e2a1c';
  /* one figure of a scene: s its size, x and y where its box of 100 begins, m turned the other way */
  const put = (h, x, y, s, m) => `<g transform="translate(${q1(x)},${q1(y)}) scale(${m ? -s : s},${s})">${h}</g>`;
  const hornBack = c => `<path d="M62,20C80,4 98,22 92,44C88,60 70,66 58,58" fill="none" stroke="${c}" stroke-width="4.4" stroke-linecap="round"/><path d="M62,20L52,10L68,6Z" fill="${c}"/><path d="M74,10L84,58" stroke="${c}" stroke-width="2"/>`;
  function relief(Z, g, K) {
    const o = { c: K.c, d: K.d, x: K.d, sw: 1.3 };
    if (g === 1) return `<path d="M41,60H79A3.4,3.4 0 0 0 79,66.8V71A3.4,3.4 0 0 0 79,78H41A3.4,3.4 0 0 0 41,71V66.8A3.4,3.4 0 0 0 41,60Z" transform="translate(60 69) scale(.74) translate(-60 -69)" fill="${K.c}" stroke="${K.d}" stroke-width="1.2"/><text x="60" y="72.4" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="800" font-size="9.4" fill="#9c2f1c">XXIII</text>`;
    if (g === 2) return put(Z.man(Z.pose.win, { ...o, hd: 'youth', wear: 'belt', x: K.c, m: K.c, back: hornBack(K.c) }), 41.6, 50.8, .35);
    if (g === 3) return put(Z.man(Z.pose.fight, { ...o, hd: 'murmillo', wear: 'belt', x: K.c, m: K.c, back: '', hand: `<path d="M34,46L58,34L60,37L37,51Z" fill="${K.c}" stroke="${K.d}" stroke-width="1.3"/>`, far: `<path d="M66,24C76,22 84,26 85,32C86,44 86,52 84,60C78,64 70,63 66,60C68,48 68,36 66,24Z" fill="${K.c}" stroke="${K.d}" stroke-width="1.6"/><path d="M75,26V61M68,42H85" stroke="${K.d}" stroke-width="1.4"/>` }), 42.4, 51.4, .34);
    if (g === 4) return put(Z.lion(K.c, K.d, K.c, 1.4), 43.6, 57.6, .3);
    if (g === 5) return put(Z.eagle(K.c, K.d, 1.5), 44, 55.4, .32);
    if (g === 7) { let sh = '', oar = ''; for (let i = 0; i < 8; i++) { sh += `M${49 + i * 12.4},67a4.8,4.8 0 1 0 9.6,0a4.8,4.8 0 1 0 -9.6,0Z`; oar += `M${60 + i * 12.6},88L${46 + i * 12.6},118`; }
      return put(`<path d="M100,60V8" stroke="${K.c}" stroke-width="4"/><path d="M64,14C82,11 118,11 136,14C141,28 141,40 135,51C113,44 87,44 65,51C59,40 59,28 64,14Z" fill="${K.c}" stroke="${K.d}" stroke-width="2.4"/><path d="M82,12.4Q79,30 83,46M118,12.4Q121,30 117,46" fill="none" stroke="${K.d}" stroke-width="2"/><path d="${oar}" stroke="${K.c}" stroke-width="3.4" stroke-linecap="round"/><path d="M22,66C14,52 14,34 26,22C30,18 36,18 38,22C33,24 30,30 31,38C32,48 38,56 48,58L150,60C160,60 166,54 168,44C169,36 174,29 182,29C188,29 190,35 186,38C182,37 180,41 180,46C179,58 178,68 181,78L197,83L199,87L181,89.6L197,93L195,97L176,97C170,104 160,106 150,106L52,106C36,104 26,86 22,66Z" fill="${K.c}" stroke="${K.d}" stroke-width="2.4"/><path d="${sh}M27,79L180,81" fill="none" stroke="${K.d}" stroke-width="2.2"/><path d="M157,74Q166,67 175,74Q166,81 157,74Z" fill="${K.d}"/>`, 44.6, 58.4, .146) + `<path d="M46.4,77.4q2.3,-2.6 4.6,0t4.6,0t4.6,0t4.6,0t4.6,0t4.6,0M48.6,80.4q2.3,-2.6 4.6,0t4.6,0t4.6,0t4.6,0t4.6,0" fill="none" stroke="${K.c}" stroke-width="1" stroke-linecap="round"/>`; }
    let pl = ''; for (let i = 0; i < 8; i++) for (const m of [1, -1]) pl += Z.leaf(74 + i * 1.5, 34 - i * 4.6, -1.3 + m * .8, 11 - i * .8, 1.7);
    return put(Z.man(Z.pose.win, { ...o, hd: 'youth', wear: 'cloth', wr: K.d, far: `<path d="M72,40L87,-4" stroke="${K.c}" stroke-width="2"/><path d="${pl}" fill="${K.c}"/>` }), 42, 51.4, .345);
  }
  function scene(Z, g) {
    const bf = { c: INKB, d: RED, x: WINE, sw: 1.5 }, rf = { c: RED, d: INKB, x: CREAM, sw: 1.5 }, W = o => ({ wear: 'cloth', band: 1, ...o });
    if (g === 1) { const hat = c => `<path d="M39,13Q52,-1 65,11L70,14Q52,17 34,16Z" fill="${c}" stroke="${RED}" stroke-width="1.4"/>`, stick = '<path d="M75,16V94" stroke="#1c1310" stroke-width="2.6"/>';
      return put(Z.tree(INKB, RED), 27, 85.6, .72) + put(Z.man(Z.pose.walk, { ...bf, wear: 'cloth', hd: 'beard', far: stick, mid: '', hand: hat(INKB) }), 35, 55, .33) + put(Z.man(Z.pose.walk, { ...bf, wear: 'robe', hd: 'woman', x: CREAM }), 57, 55, .33) + put(Z.tree(INKB, RED), 92, 85.6, .62); }
    if (g === 2) return [0, 1, 2].map(i => put(Z.runner(INKB, RED, i === 1 ? CREAM : WINE, { sw: 1.5, hd: i === 1 ? 'youth' : 'beard' }), 15 + i * 26, 56, .345)).join('') + `<path d="M98.4,85.6V60H102.6V85.6ZM97,60L100.5,56L104,60Z" fill="${INKB}"/>`;
    if (g === 3) return put(Z.thrower(RED, INKB, CREAM, { sw: 1.5 }), 14, 54.6, .335) + put(Z.man(Z.pose.javelin, W({ ...rf, back: '<path d="M4,14L98,7" stroke="#d9834f" stroke-width="2.2"/><path d="M98,7L107,6.4L98,4Z" fill="#d9834f"/>' })), 44, 55.4, .335) + put(Z.man(Z.pose.win, { ...rf, wear: 'robe', hd: 'beard', x: CREAM, far: '<path d="M73,2V92M73,2L78,-6M73,2L68,-6" stroke="#d9834f" stroke-width="2.4"/>' }), 76, 55.4, .33);
    if (g === 4) return put(Z.tree('#5f7040', CREAM), 26, 86, .6) + put(Z.temple('#fffaf0', INKB, '#b4432b', '#2f5f8a'), 37, 54.6, .46) + put(Z.tree('#5f7040', CREAM), 94, 86, .6);
    if (g === 5) return put(Z.quadriga(RED, INKB, CREAM, 1.6), 9.6, 55.6, .325);
    if (g === 7) { const P7 = { n: [41, 28], l: [47, 33], r: [34, 31], h: [25, 57], le: [57, 35], lh: [68, 44], re: [46, 45], rh: [61, 50], lk: [42, 67], lf: [41, 88], lt: [50, 91], rk: [24, 75], rf: [9, 87], rt: [17, 92] }, m7 = (hd, x) => Z.man(P7, { ...rf, wear: 'belt', m: x, x, hd, ha: 14 });
      return `<circle cx="60" cy="69" r="14.6" fill="${CREAM}"/><path d="M54,61a2.6,2 0 1 0 .1,0M66,72a3.4,2.4 0 1 0 .1,0M57,76a1.8,1.3 0 1 0 .1,0" fill="#d8c3a0"/>` + put(Z.temple(RED, INKB, INKB, INKB), 15.4, 66.6, .24) + put(Z.tree(RED, INKB), 95, 85.8, .66) + put(Z.tree(RED, INKB), 84.6, 85.8, .5) + put(m7('beard', WINE), 77, 55.2, .335, 1) + put(m7('youth', CREAM), 43.4, 55.2, .335) + `<path d="M22,58.4h.01M34,56.4h.01M42,62h.01M78,57.6h.01M90,60h.01M100,56.4h.01" stroke="${CREAM}" stroke-width="1.3" stroke-linecap="round"/>`; }
    const wreath = `<path d="M84,10a8,8 0 1 0 .1,0" fill="none" stroke="#66752c" stroke-width="3.4" stroke-dasharray="4 1.4"/>`;
    return put(Z.man(Z.pose.walk, { ...bf, wear: 'robe', hd: 'woman', x: CREAM, back: `<g transform="translate(46,28)">${Z.wing(INKB, RED, 1.5)}</g>`, far: wreath }), 29, 54.8, .335) + put(Z.man(Z.pose.win, { ...bf, wear: 'cloth', wr: '#66752c', hd: 'youth' }), 86, 55.4, .335, 1) + put(Z.tree(INKB, RED), 95, 85.6, .5) + put(Z.tree(INKB, RED), 25, 85.6, .6);
  }
  const CRATE_PIC = { parchment: 1, vellum: 2, bronze: 3, marble: 4, lapis: 7, gold: 5, porphyry: 6 };
  function crateArt(gk, look) {
    const g = CRATE_PIC[gk] || 3;
    const id = 'ppcw' + (++crN), Z = G.rungs && G.rungs.pz, S2 = look === 1, K = BOX[gk] || BOX.bronze, u = s => `url(#${id}${s})`;
    const lg = (s, st, v) => `<linearGradient id="${id}${s}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}">${st.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`;
    const A = S2 ? '#e39a66' : K.a, B = S2 ? '#b25a2e' : K.b, LN = S2 ? '#2a150c' : K.ln, M1 = S2 ? GEM[gk] : K.m, M2 = S2 ? '#2a150c' : K.n;
    let rays = '', deco = '', lid = '', st = '';
    for (let i = 0; i < 13; i++) { const a = (-172 + i * 13.7) * Math.PI / 180, L = i % 2 ? 62 : 82, w = i % 2 ? .035 : .06; rays += `M60 46L${q1(60 + L * Math.cos(a - w))} ${q1(46 + L * Math.sin(a - w))}L${q1(60 + L * Math.cos(a + w))} ${q1(46 + L * Math.sin(a + w))}Z`; }
    if (S2) {
      let ray = ''; for (let x = 13; x < 107; x += 5.9) ray += `M${q1(x)},95L${q1(x + 2.95)},88.6L${q1(x + 5.9)},95Z`;
      const bg = g === 4 ? '#f3e6d2' : g % 2 && g > 1 ? INKB : RED;
      deco = `<path d="M11,50H109V95H11Z" fill="${INKB}"/><path d="${ray}" fill="${RED}"/><path d="M11,87.4H109" stroke="${RED}" stroke-width="1.1"/><rect x="14" y="52.6" width="92" height="33.4" rx="1" fill="${bg}"/>${Z ? scene(Z, g) : ''}<rect x="14" y="52.6" width="92" height="33.4" rx="1" fill="none" stroke="${g % 2 && g > 1 ? RED : INKB}" stroke-width="1.1"/>`;
      lid = `<path d="M9,37.6H111V48H9Z" fill="${INKB}"/><path d="${Z ? Z.key(12, 39.4, 13, 6) : ''}" fill="none" stroke="${RED}" stroke-width="1.15"/><path d="M14,33.6Q60,29 106,33.6" fill="none" stroke="${INKB}" stroke-width="1.6"/>`;
      let lf = ''; if (Z) for (let i = 0; i < 7; i++) for (const m of [1, -1]) { const x = 60 + m * (10 + i * 4.6); lf += Z.leaf(x, 28.6 + i * i * .06, m > 0 ? -.5 : Math.PI + .5, 5, 1.2) + Z.leaf(x, 28.6 + i * i * .06, m > 0 ? .5 : Math.PI - .5, 5, 1.2); }
      lid += `<path d="${lf}" fill="${INKB}"/><path d="M52,19C52,14 56,12 60,12C64,12 68,14 68,19L65,21.6H55Z" fill="${M1}" stroke="${LN}" stroke-width="1.1"/><ellipse cx="57.4" cy="15.6" rx="2.2" ry="1.3" fill="#fff" opacity=".6"/>`;
    } else {
      const wood = gk === 'parchment';
      if (wood) deco = `<path d="M10,60.6H110M10,72H110M10,83.4H110" stroke="${LN}" stroke-width="1" opacity=".6"/><path d="M12,55Q30,52.4 44,55.4T78,54.6T108,55.6M12,66.6Q26,64.6 40,66.8M80,66Q94,64.4 108,67M12,78Q28,75.6 42,78.4M78,77.4Q92,79.6 108,77M12,89Q34,86.6 60,89.2T108,88.4" fill="none" stroke="${LN}" stroke-width=".6" opacity=".4"/>`;
      if (gk === 'vellum') deco = `<path d="M14,53.4H106V91.6H14Z" fill="none" stroke="${K.m}" stroke-width="1" stroke-dasharray="2.6 1.8"/><path d="M29,58Q34,72.6 29,87M91,58Q86,72.6 91,87" fill="none" stroke="${K.m}" stroke-width="1" opacity=".8"/>`;
      if (gk === 'bronze') { for (const [x, y] of [[27, 53], [80, 53], [27, 74.6], [80, 74.6]]) deco += `<rect x="${x - 1}" y="${y}" width="15" height="17.4" rx="1.4" fill="${u('b')}" stroke="${LN}" stroke-width=".9"/><path d="M${x + 6.5},${y + 3}l3.6,5.7l-3.6,5.7l-3.6,-5.7Z" fill="#5f8f7c" stroke="${LN}" stroke-width=".7"/>`; }
      if (gk === 'marble') { for (let i = 0; i < 6; i++) for (const m of [0, 1]) { const x = 26 + i * 2.9, X = v => m ? 120 - v : v; deco += `<path d="M${q1(X(x))},54C${q1(X(x + 6))},64 ${q1(X(x - 5))},80 ${q1(X(x + 1))},91" fill="none" stroke="#a1937a" stroke-width="1.3" opacity=".75"/>`; } deco += '<path d="M12,58C30,62 34,76 58,80S92,88 108,84" fill="none" stroke="#8d8f9c" stroke-width=".8" opacity=".35"/>'; }
      if (gk === 'gold' || gk === 'porphyry' || gk === 'lapis') { let l = ''; if (Z) for (let i = 0; i < 7; i++) for (const m of [1, -1]) { const x = 60 + m * (20 + i * 4), y = 57 + i * 1.2; for (const y1 of [y, 146.6 - y - 2]) l += Z.leaf(x, y1, m > 0 ? -.55 : Math.PI + .55, 5, 1.4) + Z.leaf(x, y1, m > 0 ? .55 : Math.PI - .55, 5, 1.4); } let sp = ''; if (gk !== 'gold') for (let i = 0; i < 46; i++) sp += `M${q1(13 + (i * 37.7) % 94)},${q1(52 + (i * 23.3) % 41)}h.01`; deco = `<path d="${sp}" stroke="${gk === 'lapis' ? '#ffdf8a' : '#d99bbd'}" stroke-width="1.1" stroke-linecap="round" opacity="${gk === 'lapis' ? .75 : .5}"/><path d="${l}" fill="${gk === 'gold' ? '#8a5a0a' : K.m}" opacity="${gk === 'gold' ? .6 : .95}"/>`; }
      for (const x of [18.4, 101.6]) { deco += `<path d="M${x - 4.6},48H${x + 4.6}V95H${x - 4.6}Z" fill="${u('m')}" stroke="${LN}" stroke-width=".9"/>`; for (let y = 54; y < 94; y += 8.6) st += `<circle cx="${x}" cy="${q1(y)}" r="1.7" fill="${K.m}" stroke="${LN}" stroke-width=".6"/>`; }
      deco += `<circle cx="60" cy="71.6" r="19.6" fill="${u('m')}" stroke="${LN}" stroke-width="1"/><circle cx="60" cy="71.6" r="16.4" fill="${K.f}" stroke="${LN}" stroke-width=".8"/><circle cx="60" cy="71.6" r="18" fill="none" stroke="${LN}" stroke-width="1.1" stroke-dasharray=".1 2.72" stroke-linecap="round" opacity=".75"/><g transform="translate(0,2.6)">${Z ? relief(Z, g, K) : ''}</g>${st}`;
      lid = (wood ? `<path d="M12,24.4Q60,18.8 108,24.4M9,33.6Q60,29.6 111,33.6M9,42H111" fill="none" stroke="${LN}" stroke-width=".9" opacity=".55"/>` : gk === 'marble' ? '<path d="M14,22C40,28 62,18 106,30M10,38C40,32 66,44 110,36" fill="none" stroke="#8d8f9c" stroke-width=".8" opacity=".4"/>' : gk === 'vellum' ? `<path d="M29,17.6V44.6H91V17.6" fill="none" stroke="${K.m}" stroke-width="1" stroke-dasharray="2.6 1.8"/>` : '')
        + (Z && !wood && gk !== 'vellum' ? `<path d="${Z.key(28.6, 26, 7, 7.2)}" fill="none" stroke="${gk === 'marble' ? '#a9472f' : gk === 'gold' ? '#8a5a0a' : K.m}" stroke-width="1.1" opacity=".8"/>` : '');
      for (const x of [18.4, 101.6]) lid += `<path d="M${x - 4.6},48V${x < 60 ? 19.6 : 17}Q${x},${x < 60 ? 16.6 : 16.8} ${x + 4.6},${x < 60 ? 17 : 19.6}V48Z" fill="${u('m')}" stroke="${LN}" stroke-width=".9"/><circle cx="${x}" cy="26" r="1.7" fill="${K.m}" stroke="${LN}" stroke-width=".6"/><circle cx="${x}" cy="36" r="1.7" fill="${K.m}" stroke="${LN}" stroke-width=".6"/>`;
      lid += `<path d="M8,41.4H112V48H8Z" fill="${u('m')}" stroke="${LN}" stroke-width=".9"/>`;
    }
    const wax = S2 ? ['#93a34a', '#66752c', '#3e4818', '#f0ecc0'] : ['#c94040', '#8e1b22', '#5c1015', '#f6cfc6'];
    return `<svg class="prc-svg" viewBox="0 -24 120 126" aria-hidden="true"><defs>${lg('a', [[0, A], [1, B]], 1)}${lg('b', [[0, '#fff', .28], [.5, '#fff', 0], [1, '#000', .3]], 1)}${lg('m', [[0, M1], [.45, S2 ? M1 : '#fff8e2'], [.6, M1], [1, M2]], 1)}${lg('s', [[0, '#000', .34], [.14, '#000', 0], [.4, '#fff', .13], [.62, '#fff', 0], [.88, '#000', 0], [1, '#000', .42]])}`
      + `<radialGradient id="${id}g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fffbe0" stop-opacity="1"/><stop offset=".4" stop-color="#ffe27a" stop-opacity=".75"/><stop offset="1" stop-color="#f6c945" stop-opacity="0"/></radialGradient><radialGradient id="${id}w" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="${wax[0]}"/><stop offset=".6" stop-color="${wax[1]}"/><stop offset="1" stop-color="${wax[2]}"/></radialGradient></defs>`
      + `<ellipse cx="60" cy="98" rx="54" ry="4" fill="#000" opacity=".24"/><g class="prc-rays"><path d="${rays}" fill="#ffd95e" opacity=".55"/><circle cx="60" cy="42" r="42" fill="${u('g')}"/></g>`
      + `<g class="prc-in"><path d="M9,38H111V50H9Z" fill="#2a1a0c"/><path d="M14,44Q60,34 106,44V50H14Z" fill="#ffe27a" opacity=".85"/></g>`
      + `<g class="prc-body"><path d="M14,94h13l-1.6,5h-9.8ZM93,94h13l-1.6,5h-9.8Z" fill="${S2 ? INKB : K.n}" stroke="${LN}" stroke-width=".8"/><path d="M10,48H110V93Q110,95.4 107.6,95.4H12.4Q10,95.4 10,93Z" fill="${u('a')}" stroke="${LN}" stroke-width="1.3"/>${deco}<path d="M10,48H110V93Q110,95.4 107.6,95.4H12.4Q10,95.4 10,93Z" fill="${u('s')}"/><path d="M10,48H110V51.4H10Z" fill="#000" opacity=".28"/></g>`
      + `<g class="prc-lid"><path d="${S2 ? 'M8,48V38C12,28 34,20.6 60,20.6C86,20.6 108,28 112,38V48Z' : 'M8,48V26C8,20 13,17.4 20,16.8Q60,13.6 100,16.8C107,17.4 112,20 112,26V48Z'}" fill="${u('a')}" stroke="${LN}" stroke-width="1.3"/>${lid}<path d="${S2 ? 'M8,48V38C12,28 34,20.6 60,20.6C86,20.6 108,28 112,38V48Z' : 'M8,48V26C8,20 13,17.4 20,16.8Q60,13.6 100,16.8C107,17.4 112,20 112,26V48Z'}" fill="${u('s')}"/><path d="${S2 ? 'M18,33C32,26 46,23.6 60,23.4' : 'M22,19.6Q50,17.2 76,17.8'}" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" opacity=".45"/></g>`
      + `<g class="prc-wax"><path d="M60,38.4C63.4,37.4 66.4,39 67.4,41.6C69.6,43.6 69.6,47 67.8,49C67.2,52.2 64,53.8 60.8,53C57.6,54.4 54.2,52.8 53,50C50.6,48 50.6,44.4 52.6,42.2C53.6,39.4 56.8,37.6 60,38.4Z" fill="${u('w')}" stroke="${wax[2]}" stroke-width=".7"/><circle cx="60" cy="45.8" r="5.6" fill="none" stroke="${wax[2]}" stroke-width=".7" opacity=".7"/><g transform="translate(54.4 40) scale(.47)" color="${wax[3]}" opacity=".95">${WREATH}</g></g></svg>`;
  }
  /* ── the stage of a season (prs-): what the pop-ups play on and the road's heading stands before. The same by day and by
     night, whatever the page's own colours: the training yard at first light; the arena by torchlight, its stands full;
     the black glaze of a vase with red figures. bg is drawn from its top, 760 wide, its floor at 236, and the page shows
     the middle of it; the two people stand either side of what is shown and shrink on a phone ── */
  const TERRA = '#dd8a55';
  function stageBg(k) {
    const id = 'prsb' + (++crN), Z = G.rungs && G.rungs.pz, st = (o, c, a) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`, H = h => `<svg class="prs-bg" viewBox="0 0 760 340" aria-hidden="true">${h}</svg>`;
    if (k === 0) {
      let ar = '', sc = '', ro = '', sk = '';
      for (let i = 0; i < 5; i++) for (let r = 0; r < (i < 2 ? 3 : i < 4 ? 2 : 1); r++) { const x = 10 + i * 46, y = 200 - r * 40; ar += `M${x},${y - 40}h46v40h-46ZM${x + 11},${y}V${y - 18}a12,12 0 0 1 24,0V${y}Z`; }
      for (let i = 0; i < 6; i++) { const x = 520 + i * 44; sc += `M${x},200V${i % 2 ? 84 : 66}`; if (i < 5) sc += `M${x - 4},160h52M${x - 4},122h52M${x},160l44,-38M${x + 44},200l-44,-40`; }
      for (let i = 0; i < 9; i++) { const x = 20 + i * 90; sk += `M${x - 5},226V186l5,-9l5,9V226Z`; if (i < 8) ro += `M${x},192q45,17 90,0M${x},206q45,17 90,0`; }
      return H(`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${st(0, '#2b1420') + st(.24, '#6e2f2b') + st(.44, '#c96d38') + st(.58, '#f6bf62')}</linearGradient><radialGradient id="${id}s" cx=".5" cy=".5" r=".5">${st(0, '#fffbe2') + st(.2, '#ffe9a4', .95) + st(.5, '#ffcf6e', .4) + st(1, '#ffb347', 0)}</radialGradient><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1">${st(0, '#8a5c30') + st(.4, '#4a2e17') + st(1, '#2a190d')}</linearGradient></defs>
        <rect width="760" height="210" fill="url(#${id})"/><circle cx="380" cy="150" r="190" fill="url(#${id}s)"/><path d="${ar}" fill="#5c2a1f" fill-rule="evenodd" fill-opacity=".85"/><path d="${sc}M700,70L752,18M752,18V60M752,18L716,36" stroke="#5c2a1f" stroke-width="4" fill="none" stroke-opacity=".9"/><path d="M745,60h14v12h-14Z" fill="#5c2a1f"/>
        <path d="M0,198Q380,188 760,198V340H0Z" fill="url(#${id}g)"/><path d="${ro}" fill="none" stroke="#3a2010" stroke-width="5"/><path d="${ro}" fill="none" stroke="#d8b377" stroke-width="2.6" stroke-dasharray="4 3"/><path d="${sk}" fill="#a06c3a" stroke="#3a2010" stroke-width="1.4"/>
        <path d="M262,232h236v14H262Z" fill="#b5824a" stroke="#2f1c0c" stroke-width="1.6"/><path d="M254,246h252v9H254Z" fill="#7d5429" stroke="#2f1c0c" stroke-width="1.6"/><path d="M321,232v14M380,232v14M439,232v14M270,236h42M330,240h40M390,236h38M448,241h40" stroke="#2f1c0c" stroke-width="1"/>`);
    }
    if (k === 1) {
      const Y = (y, c) => x => y + c * ((x - 380) / 380) ** 2, wall = (a, b) => { let d = ''; for (let i = 0; i <= 19; i++) d += `${i ? 'L' : 'M'}${i * 40},${q1(a(i * 40))}`; for (let i = 19; i >= 0; i--) d += `L${i * 40},${q1(b(i * 40))}`; return d + 'Z'; };
      let cr = ['', '', ''], ar = '', star = '', mast = '', fl = '', fire = ''; for (let r = 0; r < 5; r++) for (let i = 0; i < 60; i++) { const x = 6 + i * 13 + (r % 2) * 6; cr[(i * 5 + r * 7) % 3] += `M${x},${q1(Y(66 + r * 11, -34 + r * 5)(x))}h.01`; }
      for (let i = 0; i < 19; i++) { const x = 20 + i * 40, y1 = Y(168, -6)(x), h = 38; ar += `M${x - 12},${q1(y1)}V${q1(y1 - h + 12)}a12,12 0 0 1 24,0V${q1(y1)}Z`; } for (let i = 0; i < 44; i++) star += `M${(i * 97.3) % 760},${q1((i * 13.7) % 40)}h.01`;
      for (let i = 0; i < 11; i++) { const x = 5 + i * 75; mast += `M${x},${q1(Y(60, -34)(x))}v-26`; if (i < 10) mast += `M${x},${q1(Y(60, -34)(x) - 26)}Q${x + 37},${q1(Y(60, -34)(x + 37) - 12)} ${x + 75},${q1(Y(60, -34)(x + 75) - 26)}`; }
      for (const [i, x] of [40, 160, 280, 480, 600, 720].entries()) { const y = Y(150, -6)(x); fl += `<g transform="translate(${x},${q1(y)}) scale(1.5)"><circle r="17" cy="-6" fill="#ff9d2e" fill-opacity=".2"/><circle r="9" cy="-6" fill="#ffc861" fill-opacity=".3"/><path d="M-1.6,0H1.6L.9,12H-.9Z" fill="#8a5a2e"/><path d="M-2.8,-1H2.8L2.2,1.6H-2.2Z" fill="#e0ae36"/></g>`;
        /* each flame a drawing of its own over the stage (prs-fire), so the browser's compositor moves it: inside the big drawing, all of that was painted again at every frame */
        fire += `<svg class="pru-fl" viewBox="-3.6 -13 7.2 12.2" style="left:${q1(x - 5.4)}px;top:${q1(y - 19.5)}px;--d:-${(i * .37).toFixed(2)}s"><path d="M0,-13C3.8,-8.8 4.2,-5 2.8,-.8H-2.8C-4.4,-4.4 -3,-7.2 -1.4,-8.8C-1.2,-7.6 -.7,-7 -.2,-6.8C.6,-8.8 .6,-10.6 0,-13Z" fill="#ff8a1f"/><path d="M.2,-8C2.2,-5.2 2,-2.8 1.2,-.8H-1.4C-2.2,-3 -1,-4.8 .2,-8Z" fill="#ffe89a"/></svg>`; }
      return H(`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${st(0, '#0d0918') + st(1, '#35203f')}</linearGradient><radialGradient id="${id}s" cx=".5" cy=".5" r=".5">${st(0, '#ffe9b0', .6) + st(.5, '#ffb75a', .22) + st(1, '#ffb347', 0)}</radialGradient><linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1">${st(0, '#c4541f') + st(1, '#ffc25a')}</linearGradient><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1">${st(0, '#c99a58') + st(.3, '#7a5227') + st(.55, '#3d2713') + st(1, '#24160b')}</linearGradient></defs>
        <rect width="760" height="120" fill="url(#${id})"/><path d="${star}" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-opacity=".7"/><path d="${mast}" fill="none" stroke="#7a3a42" stroke-width="1.8"/><path d="${wall(Y(58, -34), Y(126, -10))}" fill="#2a1a2e"/>${['#c98a5a', '#8a5a78', '#e0b98a'].map((c, i) => `<path d="${cr[i]}" stroke="${c}" stroke-width="8.4" stroke-linecap="round" stroke-opacity=".72"/>`).join('')}
        <path d="${wall(Y(122, -10), Y(172, -4))}" fill="#6b5670" stroke="#1d1526" stroke-width="1.4"/><path d="${ar}" fill="url(#${id}h)" stroke="#1d1526" stroke-width="1.6"/><path d="${wall(Y(119, -10), Y(125, -10))}${wall(Y(169, -4), Y(175, -4))}" fill="#9a8298"/><path d="${wall(Y(175, -4), Y(206, 14))}" fill="#7a2f2a" stroke="#1d1526" stroke-width="1.4"/><path d="${wall(Y(180, -3), Y(182.4, -2))}${wall(Y(198, 10), Y(200.4, 11))}" fill="#e3b264"/>
        <path d="M0,220Q380,192 760,220V340H0Z" fill="url(#${id}g)"/>${fl}<circle cx="380" cy="150" r="200" fill="url(#${id}s)"/><path d="M262,231h236v15H262Z" fill="#efe2c2" stroke="#3a2718" stroke-width="1.6"/><path d="M252,246h256v9H252Z" fill="#b99a66" stroke="#3a2718" stroke-width="1.6"/>${Z ? `<path d="${Z.key(270, 234.4, 25, 7.4)}" fill="none" stroke="#9c3b1b" stroke-width="1.2"/>` : ''}`) + `<div class="prs-bg prs-fire" aria-hidden="true">${fire}</div>`;
    }
    const col = x => `<path d="M${x - 15},236V74h30V236Z" fill="${TERRA}"/><path d="M${x - 24},60h48v8h-48ZM${x - 20},68h40l-5,8h-30ZM${x - 22},228h44v8h-44Z" fill="${TERRA}" stroke="${INKB}" stroke-width="1.6"/><path d="M${x - 9},80V226M${x - 3},80V226M${x + 3},80V226M${x + 9},80V226" stroke="${INKB}" stroke-width="1.8"/>`;
    return H(`<defs><radialGradient id="${id}" cx=".5" cy=".42" r=".6">${st(0, '#5a2c18') + st(.5, '#2c1a13') + st(1, '#17100d')}</radialGradient></defs><rect width="760" height="340" fill="url(#${id})"/><path d="M0,8H760M0,34H760" stroke="${TERRA}" stroke-width="2.4"/>${Z ? `<path d="${Z.key(3, 13, 39, 15.6)}" fill="none" stroke="${TERRA}" stroke-width="2.6"/>` : ''}
      ${col(38) + col(722)}${Z ? `<g transform="translate(118,236) scale(3)" opacity=".62">${Z.tree(TERRA, INKB)}</g><g transform="translate(642,236) scale(-3,3)" opacity=".62">${Z.tree(TERRA, INKB)}</g>` : ''}<path d="M0,237H760M0,241.6H760" stroke="${TERRA}" stroke-width="2"/>
      <path d="M262,231h236v15H262Z" fill="${TERRA}" stroke="${INKB}" stroke-width="1.6"/><path d="M252,246h256v9H252Z" fill="#a85a30" stroke="${INKB}" stroke-width="1.6"/>${Z ? `<path d="${Z.key(270, 234.4, 25, 7.4)}" fill="none" stroke="${INKB}" stroke-width="1.5"/>` : ''}`);
  }
  /* the two who stand there: a recruit at his first lesson and his teacher; the murmillo and the thraex; Victory with her
     wreath and the winner with a palm */
  function stageFig(k) {
    const Z = G.rungs && G.rungs.pz; if (!Z) return '';
    const F = (h, m) => `<svg class="prs-f prs-${m}" viewBox="-14 -12 124 108" aria-hidden="true">${m === 'r' ? `<g transform="translate(96,0) scale(-1,1)">${h}</g>` : h}</svg>`;
    if (k === 0) { const o = { c: '#3b1a10', d: '#ffc877', x: '#8a3a22', m: '#ffc877', sw: 1.1 }, sw = `<path d="M31,47.6L62,36.4Q66,36 66.4,38.4L34.4,51.6ZM33,43L38,54L35.4,55.2L30.6,44Z" fill="#d9a566" stroke="#3b1a10" stroke-width="1"/>`;
      return F(Z.man(Z.pose.fight, { ...o, hd: 'youth', wear: 'cloth', hand: sw, far: '<path d="M70,22C81,20 89,25 90,32C91,42 91,51 89,59C83,63 75,62 70,59C72,47 72,34 70,22Z" fill="#c98f4e" stroke="#3b1a10" stroke-width="1.6"/><path d="M71.4,30H89.6M72.4,37H90.4M72.4,44H90.4M71.6,51H89.6M76,23V60M83,23V60.6" stroke="#3b1a10" stroke-width="1"/>' }), 'l')
        + F(Z.man(Z.pose.walk, { ...o, hd: 'beard', wear: 'robe', x: '#e9d3a8', far: '<path d="M75,-4V95" stroke="#3b1a10" stroke-width="4.4"/><path d="M75,-4V95" stroke="#b5824a" stroke-width="2.6"/>' }), 'r'); }
    if (k === 1) { const o = { c: '#d59a62', d: '#2a1510', wear: 'belt', sw: 1.2, m: '#e3b264' }, sc = f => `<path d="M66,20C79,17 88,22 89,31C90.6,44 90.6,56 88,66C81,71 72,70 66,66C69,50 69,36 66,20Z" fill="${f}" stroke="#2a1510" stroke-width="1.6"/><path d="M69.6,24C79,21.6 85,25.6 85.6,32.4C87,44 87,54 85,63C80,66.6 74,66 69.6,63.6M78,22V68M69.6,44H88.6" fill="none" stroke="#f0cf83" stroke-width="1.4"/><circle cx="78" cy="44" r="4.6" fill="#e3b264" stroke="#2a1510" stroke-width="1.2"/>`;
      return F(Z.man(Z.pose.fight, { ...o, hd: 'murmillo', x: '#8e2a1c', far: sc('#a3271f'), hand: '<path d="M34,45L62,33L66,36L36,51Z" fill="#eef0f2" stroke="#2a1510" stroke-width="1.2"/>' }), 'l')
        + F(Z.man(Z.pose.fight, { ...o, hd: 'thraex', x: '#27506e', far: '<circle cx="78" cy="42" r="14.6" fill="#27506e" stroke="#2a1510" stroke-width="1.6"/><circle cx="78" cy="42" r="11" fill="none" stroke="#f0cf83" stroke-width="1.4"/><circle cx="78" cy="42" r="4" fill="#e3b264" stroke="#2a1510" stroke-width="1.2"/>', hand: '<path d="M34,45L47,38Q56,36 63,41Q52,41 47,44L37,51Z" fill="#eef0f2" stroke="#2a1510" stroke-width="1.2"/>' }), 'r'); }
    const o = { c: TERRA, d: INKB, x: CREAM, sw: 1.2 }; let pl = ''; for (let i = 0; i < 9; i++) for (const m of [1, -1]) pl += Z.leaf(74 + i * 1.4, 36 - i * 4.8, -1.3 + m * .8, 12 - i * .8, 1.8);
    return F(Z.man(Z.pose.walk, { ...o, wear: 'robe', hd: 'woman', back: `<g transform="translate(46,28)">${Z.wing(TERRA, INKB, 1.2)}</g>`, far: '<path d="M84,9a9,9 0 1 0 .1,0" fill="none" stroke="#aebb5a" stroke-width="4" stroke-dasharray="4.6 1.6"/>' }), 'l')
      + F(Z.man(Z.pose.win, { ...o, wear: 'cloth', hd: 'youth', wr: '#aebb5a', far: `<path d="M72,42L87,-8" stroke="#aebb5a" stroke-width="2"/><path d="${pl}" fill="#aebb5a"/>` }), 'r');
  }
  /* drawn once a visit, in the heading and in a pop-up apart, so a page drawn again is the same page */
  const stageArt = {}, rowArt = {};
  function stage(k, inner, cls) {
    const c = cls || '', at = k + c, h = stageArt[at] || stageBg(k) + stageFig(k); if (G.rungs && G.rungs.pz) stageArt[at] = h;
    return `<div class="prs prs-${k}${c ? ' ' + c : ''}">${h}${inner}</div>`;
  }
  /* the rank itself, as a medal in a wreath: its group's stone in the middle with the rank's numeral on it, light behind */
  function rankMedal(P, k, r) {
    const id = 'prsm' + (++crN), Z = G.rungs && G.rungs.pz, name = P.ppRungName(r), num = name.split(' ')[1] || '', gk = P.PP_GROUPS[Math.floor(r / P.PP.DIVS)], c = GEM[gk], w = ['#e0b878', '#edcf6e', '#b9c56a'][k] || '#edcf6e', dark = gk === 'porphyry' || gk === 'lapis';
    let lv = '', ray = '', be = ''; if (Z) for (let i = 0; i < 13; i++) { const t = (98 + i * 12.6) * Math.PI / 180; for (const m of [1, -1]) { const x = 100 + m * 64 * Math.cos(t), y = 84 + 64 * Math.sin(t), a = Math.atan2(-Math.cos(t), m * Math.sin(t)) + Math.PI; for (const [o, L] of [[-.55, 22], [.6, 20]]) lv += Z.leaf(x, y, a + o * m, L - i * .4, 5); } }
    for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, L = i % 2 ? 84 : 112, h = i % 2 ? .034 : .055; ray += `M100,84L${q1(100 + L * Math.cos(a - h))},${q1(84 + L * Math.sin(a - h))}L${q1(100 + L * Math.cos(a + h))},${q1(84 + L * Math.sin(a + h))}Z`; }
    for (let i = 0; i < 44; i++) { const a = i * Math.PI / 22; be += `M${q1(100 + 42 * Math.cos(a))},${q1(84 + 42 * Math.sin(a))}h.01`; }
    return `<svg class="prs-m" viewBox="-14 -30 228 214" aria-hidden="true"><defs><radialGradient id="${id}" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity="${dark ? .5 : .9}"/><stop offset=".45" stop-color="${c}" stop-opacity="${dark ? .2 : .3}"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></radialGradient><linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".45" stop-color="#d9a62e"/><stop offset="1" stop-color="#7a5410"/></linearGradient></defs>
      <path class="prs-ray" d="${ray}" fill="#ffe08a" fill-opacity=".34"/><path d="${lv}" fill="${w}" stroke="#2a1a0c" stroke-width="1.2" stroke-linejoin="round"/><path d="M86,150Q100,140 114,150M80,158L100,142L120,158" fill="none" stroke="#2a1a0c" stroke-width="5" stroke-linecap="round"/><path d="M86,150Q100,140 114,150M80,158L100,142L120,158" fill="none" stroke="#c0392b" stroke-width="3" stroke-linecap="round"/>
      <circle cx="100" cy="84" r="51" fill="url(#${id}r)" stroke="#2a1a0c" stroke-width="1.6"/><circle cx="100" cy="84" r="46" fill="${c}" stroke="#2a1a0c" stroke-width="1.2"/><circle cx="100" cy="84" r="46" fill="url(#${id})"/><path d="${be}" stroke="${dark ? '#f5d572' : '#4a3418'}" stroke-width="1.8" stroke-linecap="round" stroke-opacity=".6"/>
      ${num ? `<text x="100" y="98" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="800" font-size="40" fill="${dark ? '#f5d572' : '#3a2712'}">${num}</text>` : `<g transform="translate(74,58) scale(2.17)" color="#f5d572">${WREATH}</g>`}</svg>`;
  }
  const crOpen = (X, g) => !!((X.bits() >> (g - 1)) & 1);
  const crC1 = () => { const st = PRP.st, me = PRP.after || (st && st.me) || {}; return Math.floor(+me.c1 || 0); };
  function crateWait() {
    const X = G.ppc; if (!X || !PRP.st) return '';
    const c1 = crC1(), left = X.crates.filter(c => c[0] <= c1 && !crOpen(X, c[0]));
    if (!left.length) return '';
    return `<p class="prc-wait">${left.length > 1 ? `${left.length} Season I crates are waiting for you` : `A Season I crate is waiting for you: <b>${esc(left[0][2])}</b>`}. <button type="button" class="btn small" data-prp="crate" data-g="${left[0][0]}">Open ${left.length > 1 ? 'the first' : 'it'}</button></p>`;
  }
  function cratesHtml(P, st) {
    const X = G.ppc; if (!X) return '';
    const k = Math.max(0, +st.season || 0), c1 = crC1(), S1 = P.PP_CRATE_SEASON, before = k < S1, after = k > S1;
    const intro = before ? `<p>From <b>${esc(utcDay(+st.s1 || P.PP.S1))}</b>, every group you reach in Season I opens a crate of Colosseum pieces for Customise, the crates of the groups below it with it. Porphyry’s is the Victor’s. Only in Season I.</p>`
      : after ? '<p>Season I is over and its crates are closed: the ones you earned are yours to open, for good.</p>'
      : '<p>Every group you reach this season opens a crate of Colosseum pieces for Customise, the crates of the groups below it with it. Porphyry’s is the Victor’s. Only in Season I.</p>';
    const items = X.crates.map(([g, gk, name, ids]) => {
      const o = crOpen(X, g), ready = !o && c1 >= g && k >= S1, gn = X.gn[gk], state = o ? 'open' : ready ? 'ready' : 'shut';
      const say = o ? `${ids.length} pieces · yours` : ready ? 'Ready to open' : after ? 'Not reached' : `Reach ${gn}`;
      return `<li class="prc-cr prc-${state}"><button type="button" class="prc-box" data-prp="crate" data-g="${g}"${state === 'shut' ? ' disabled' : ''} aria-label="${esc(`${name}, the ${gn} crate: ${say}`)}">${rowArt[g] || (rowArt[g] = crateArt(gk))}</button>
        <p class="prc-cn">${esc(name)}</p>${groupBadge(P, 0, true, gn)}<p class="hint">${esc(say)}</p></li>`;
    }).join('');
    return `<section class="prc-crates${before ? ' prc-soon' : ''}" aria-label="Season I crates">${stage(1, `<h2>Season I crates <span>· the Colosseum</span></h2>${intro}`, 'prs-head')}<ol class="prc-row">${items}</ol></section>`;
  }
  function crateClose() {
    const o = document.getElementById('prc-dlg'); if (o) o.remove();
    const g = PRP.crFocus; PRP.crFocus = 0;
    if (PRP.rk && PRP.rk.length) setTimeout(rankPop, 250);
    const ru = PRP.ruFocus; PRP.ruFocus = '';
    if (ru) try { const b = document.querySelector(`[data-prp="rung"][data-k="${ru.split('.')[0]}"][data-r="${ru.split('.')[1]}"]`); if (b) b.focus(); } catch (e) {}
    if (g) try { const b = document.querySelector(`.prc-box[data-g="${g}"]`); if (b) b.focus(); } catch (e) {}
  }
  function crateBits(o, gk) {
    const box = o.querySelector('.prc-big'), fr = o.querySelector('.prc-dlg'); if (!box || !fr) return;
    const x = box.offsetLeft + box.offsetWidth / 2, y = box.offsetTop + box.offsetHeight * .45, pal = ['#5f8a32', '#86a845', '#c9a227', '#e3c27e', '#f6d365', GEM[gk] || '#c9a227'];
    for (let i = 0; i < 32; i++) { const c = document.createElement('i'); c.className = 'prc-cf' + (i % 3 ? ' leaf' : '');
      c.style.cssText = `left:${x}px;top:${y}px;--x:${Math.round(Math.random() * 320 - 160)}px;--y:${Math.round(-70 - Math.random() * 170)}px;--r:${Math.round(Math.random() * 560)}deg;background:${pal[i % pal.length]}`; fr.appendChild(c); }
  }
  function crateShow(P, g, fresh) {
    const X = G.ppc; if (!X) return;
    const C = X.crates.find(c => c[0] === g); if (!C) return;
    crateClose();
    const [, gk, name, ids] = C, gn = X.gn[gk], nm = S.nation.name, play = fresh && !reduced();
    let i = 0;
    const li = (pic, b, sm) => `<li style="--i:${i++}"><span class="prc-pic">${pic}</span><span><b>${esc(b)}</b><small>${esc(sm)}</small></span></li>`;
    const got = ids.map(id => li(X.fig(id), X.name(id), TXT[id] || '')).join('');
    let vic = '';
    if (g === P.PP_TOP) {
      const a = X.ach();
      vic = `<div class="prc-victor"><h3>And the Victor’s own</h3><ul class="prc-got">`
        + li(`<span class="prc-vback prp-fx-holo">${backOf(P, { b: 'arena', e: 'palm', t: 'porphyry', f: 'victor', s: 'victor', x: 'holo' }, nm)}</span>`, 'The Victor’s cards', 'the Colosseum, the Palm of victory, Victor’s laurel and Victor’s gold, in the Card Studio')
        + li(LAUREL, 'The laurel', 'beside your name in every match and in the Par Pari chat')
        + li(`<span class="prc-medal at-o" aria-hidden="true">${LAUREL}</span>`, 'Victor of the First Games', `${a.n || 'Obsidian'} achievement · ${a.p || 500} prestige`) + '</ul></div>';
    }
    const o = document.createElement('div'); o.id = 'prc-dlg'; o.className = 'prc-bg';
    o.innerHTML = `<div class="prc-dlg prs-dlg prc-g-${gk}${play ? ' fresh' : ''}" role="dialog" aria-modal="true" aria-labelledby="prc-h" aria-describedby="prc-d">${stage(1, `<div class="prs-top"><p class="eyebrow">Par Pari · Season I · ${esc(gn)}</p>
      <div class="prc-big ${play ? 'opening' : 'open'}">${crateArt(gk)}</div></div>
      <h2 class="h2" id="prc-h">${esc(name)}</h2>`)}<p id="prc-d">${fresh ? `${esc(nm)} reached ${esc(gn)} in Season I, and the crate is yours` : `Yours for reaching ${esc(gn)} in Season I`}: ${ids.length} pieces of the Colosseum for Customise${g === P.PP_TOP ? ', and the Victor’s own' : ''}.</p>
      <ul class="prc-got">${got}</ul>${vic}
      <div class="prc-foot"><button type="button" class="btn" data-prp="crate-go">Try them on in Customise</button>${g === P.PP_TOP ? '<button type="button" class="btn ghost" data-prp="crate-studio">Open the Card Studio</button>' : ''}<button type="button" class="btn ghost" data-prp="crate-x">Close</button></div></div>`;
    o.addEventListener('click', e => { if (e.target === o) crateClose(); });
    document.body.appendChild(o); PRP.crFocus = g;
    if (play) crateBits(o, gk);
    const b = o.querySelector('[data-prp="crate-go"]'); setTimeout(() => { try { if (b && b.isConnected) b.focus(); } catch (e) {} }, play ? 1500 : 0);
  }
  /* a crate pressed: an open one shows its pieces again; a ready one is opened, its bit kept in the nation's record */
  function crateOpen(P, g) {
    const X = G.ppc, st = PRP.st; if (!X || !st || !st.me || !(g >= 1 && g <= P.PP_TOP)) return;
    const was = crOpen(X, g);
    if (!was && (crC1() < g || Math.max(0, +st.season || 0) < P.PP_CRATE_SEASON)) return;
    if (!was && !X.open(g)) return;
    crateShow(P, g, !was); render();
  }
  if (typeof document.addEventListener === 'function') document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('prc-dlg')) crateClose(); });

  /* ── a reward at every rank-up (docs/par-pari.md › A reward at every rank-up). X (G.rungs) holds the seasons' lists and
     draws each piece; the core's PP_RUNGS says what a rank gives besides (a Card Studio piece, the sword beside the
     name). Every time the player's own record is read the nation keeps the ranks it has reached (X.sync), and what is
     new waits in PRP.rk for the pop-up, which never comes over a match whose cards are still turning. Nothing takes a
     reward back: a rank lost only moves the player, not the list. ── */
  /* the Club's second reward at every rank-up (game/lazy/ppclub.js; docs/par-pari.md › Club rewards at every rank-up), once it is here */
  const club = () => { try { return typeof G.club === 'function' ? G.club() : null; } catch (e) { return null; } };
  const rankOf = (P, s, k) => P.ppRung(s, k);
  const rungAt = (P, k, r) => (P.PP_RUNGS[k] ? P.PP_RUNGS[k].at.find(x => x.r === r) : null) || null;
  const rankSeason = k => k ? `Season ${roman(k)}` : 'the preseason';
  function ranksUp(me, wait) {
    const X = G.rungs; if (!X || !me || !Array.isArray(me.rr)) return;
    let up = [];
    try { up = X.sync(me.rr) || []; } catch (e) { up = []; }
    /* told once a visit, also when the nation is given it again */
    const told = PRP.told || {};
    up = up.filter(u => u.b > (told[u.k] || 0)).map(u => ({ k: u.k, a: Math.max(u.a, told[u.k] || 0), b: u.b }));
    if (!up.length) return;
    for (const u of up) { const o = (PRP.rk = PRP.rk || []).find(x => x.k === u.k); if (o) o.b = Math.max(o.b, u.b); else PRP.rk.push(u); }
    const ms = reduced() ? 0 : wait || 60; PRP.rkAt = Date.now() + ms; setTimeout(rankPop, ms);
  }
  /* the player's record as the server sends it: its ranks and Club ranks have new names since Lapis came (rk, ck:
     mineOf, functions/parpari.js), read here under the old ones */
  function meIn(me) { if (me) for (const [a, b] of [['rk', 'rr'], ['ck', 'rc']]) if (me[a]) me[b] = me[a]; return me; }
  /* What the ladder record has earned (themes, achievements' figures, ranks), offered to the nation again each time the
     page is drawn. The game takes none of it until it has read the nation's own save (S.ownIn: pruSync says why), and a
     newer save of another device, loaded over this page's copy, comes without what was new here. The page is drawn after
     either, and this puts it right. With nothing new, nothing is saved and nothing drawn again */
  function keep() {
    PRP.kp = 0;
    const me = PRP.st && PRP.st.me, n = S.nation;
    if (!me || !n || n.npc || obs() || S.view !== 'parpari') return;
    try { if (me.tr && typeof G.themes === 'function') G.themes(me.tr); } catch (e) {}
    try { if (me.ho && typeof G.honours === 'function') G.honours(me.ho); } catch (e) {}
    ranksUp(me);
    const C = club(); if (C) try { C.keep(); } catch (e) {}
    if (S.nation !== n && !PRP.tick) render();
  }
  function rankPop() {
    const P = core();
    if (!P || !PRP.rk || !PRP.rk.length || PRP.tick || S.view !== 'parpari' || document.getElementById('prc-dlg')) return;
    const up = PRP.rk; PRP.rk = null;
    PRP.told = PRP.told || {}; for (const u of up) PRP.told[u.k] = Math.max(PRP.told[u.k] || 0, u.b);
    rankShow(P, up.flatMap(u => { const o = []; for (let r = u.a + 1; r <= u.b; r++) o.push([u.k, r]); return o; }), true);
  }
  /* what a rank gives, as rows of a picture, a name and a line: its pieces, its Card Studio piece, the sword, or its crate */
  function rungRows(P, k, r) {
    const X = G.rungs, x = rungAt(P, k, r), nm = S.nation.name, out = [];
    const cr = x && x.cr ? { cr: x.cr } : null;
    if (x) for (const id of x.ids) out.push({ id, pic: X.fig(id), b: X.name(id), sm: TXT[id] || '', ...cr });
    if (x && x.cds) out.push({ cd: 1, pic: `<span class="prc-vback">${backOf(P, { t: 'porphyry', x: 'foil', ...Object.fromEntries(x.cds) }, nm)}</span>`, b: x.set, ...cr,
      sm: `${x.cds.length} pieces for the Card Studio: ${x.cds.map(([kd, id]) => P.PP_STUDIO[kd].find(q => q.id === id).n).join(', ')}` });
    if (x && x.cd) {
      const [kd, id] = x.cd, p = P.PP_STUDIO[kd].find(q => q.id === id), cd = { ...((myCd(P, PRP.st)) || {}), w: '', [kd]: id };
      out.push({ cd: 1, pic: `<span class="prc-vback">${backOf(P, id === 'gate' ? { ...cd, t: 'crimson' } : id === 'vase' ? { ...cd, t: 'copper' } : cd, nm)}</span>`, b: p.n, sm: id === 'gate' ? 'a card back for the Card Studio: the gate the living left the sand by' : id === 'vase' ? 'a card back for the Card Studio: a painted jar, two runners on it' : 'a set of colours for the backs of your cards, in the Card Studio' });
    }
    if (x && x.mark) out.push({ pic: x.mark === 2 ? OLIVE() : SWORD, b: x.mark === 2 ? 'An olive wreath' : 'A wooden sword', sm: 'beside your name in every match, on the boards and in the Par Pari chat', ...cr });
    /* the season's secret achievement: named only once it is won */
    if (x && r === P.PP_RUNG_TOP && X.medal && X.medal[k] && (X.ranks()[k] || 0) >= r) { const a = X.medal[k](); if (a) out.push({ pic: `<span class="prc-medal at-o" aria-hidden="true">${OLIVE()}</span>`, b: a.n, sm: a.d, ...cr }); }
    if (!x && k === P.PP_CRATE_SEASON && r % P.PP.DIVS === 0) {
      const g = r / P.PP.DIVS, C = G.ppc && G.ppc.crates.find(c => c[0] === g);
      if (C) out.push({ crate: g, pic: crateArt(C[1]), b: `${C[2]}, a crate`, sm: `${C[3].length} pieces of the Colosseum, to open below` });
    }
    return out;
  }
  /* the reward of the next rank up, for the pop-up's last line */
  function rungNext(P, k, me) {
    const r = rankOf(P, me.s, k) + 1, have = G.rungs.ranks()[k] || 0; if (r > P.PP_RUNG_TOP || r <= have) return '';
    const rows = rungRows(P, k, r);
    return `<p class="pru-next">Next: <b>${esc(P.ppRungName(r))}</b>, ${r * P.ppDiv(k) - Math.max(0, +me.s || 0)} Seals to go${rows.length ? `, for ${esc(rows[0].cr ? rows[0].cr + ', a crate' : rows[0].b)}` : ''}.</p>`;
  }
  /* the pop-up. list: the ranks it tells of, [[season, rank], …]; fresh: they were reached just now (else the player
     pressed one on the road, reached or not) */
  function rankShow(P, list, fresh) {
    const X = G.rungs; if (!X || !list.length) return;
    crateClose();
    const st = PRP.st || {}, me = st.me || {}, nm = S.nation.name, have = X.ranks(), play = fresh && !reduced();
    const [k, r] = list[list.length - 1], got = r <= (have[k] || 0), one = list.length === 1, name = P.ppRungName(r), over = Math.max(0, +st.season || 0) > k;
    const all = list.flatMap(([a, b]) => rungRows(P, a, b).map(x => ({ ...x, k: a, r: b }))), S0 = P.PP_RUNGS[k];
    let i = 0, tag = () => '';
    const row = x => `<li style="--i:${i++}"><span class="prc-pic${x.crate ? ' pru-crate' : ''}">${x.pic}</span>${tag(x)}<span>${one ? '' : `<span class="pru-rn">${esc(P.ppRungName(x.r))}${list.some(y => y[0] !== k) ? `, ${esc(rankSeason(x.k))}` : ''}</span>`}<b>${esc(x.b)}</b><small>${esc(x.sm)}</small></span></li>`;
    const h = one ? (fresh ? `Rank up: ${name}` : name) : `${all.length} rewards for your ranks`;
    /* a small crate of Season II opens here: it stands where the rank's badge does, its lid lifting as the pieces come out */
    const box = one && all.length && all[0].cr ? all[0].cr : '', gk = P.PP_GROUPS[Math.floor(r / P.PP.DIVS)];
    const say = !got ? (over ? `This reward was given in ${rankSeason(k)} for reaching ${name}. That season is over.` : `Reach ${name} in ${rankSeason(k)} to win this for ${nm}. Once won it stays yours, even if you drop a rank later.`)
      : box ? `${nm} ${fresh ? 'has reached' : 'reached'} ${name} in ${rankSeason(k)}, and the crate ${fresh ? 'opens' : 'is open'}: ${all.length} rewards, yours for good. Dropping a rank never takes them back.`
      : one ? `${nm} ${fresh ? 'has reached' : 'reached'} ${name} in ${rankSeason(k)}, and ${all.length === 1 ? 'this reward is' : 'these rewards are'} yours for good: dropping a rank never takes ${all.length === 1 ? 'it' : 'them'} back.`
      : `Every rank-up gives a reward, and ${nm} has reached ${name}: these are yours for good. Dropping a rank never takes them back.`;
    const first = all.find(x => x.id), cr = all.filter(x => x.crate && G.ppc && !crOpen(G.ppc, x.crate)), cd = all.some(x => x.cd);
    const main = both => !got ? '' : cr.length ? `<button type="button" class="btn" data-prp="crate" data-g="${cr[0].crate}">Open the crate</button>`
      : first ? `<button type="button" class="btn" data-prp="rung-go" data-id="${one && !both ? esc(first.id) : ''}">Try ${both ? 'both' : all.filter(x => x.id).length > 1 ? 'them' : 'it'} on in Customise</button>` : cd ? '<button type="button" class="btn" data-prp="crate-studio">Open the Card Studio</button>' : '';
    /* the Club's reward beside it: next to a single free one, under several */
    const C = club(); let H = null; try { const L = C ? list.filter(y => y[0] === k && C.has(k, y[1])) : []; H = L.length ? C.half(k, L[L.length - 1][1], { n: L.length, fresh }) : null; } catch (e) { H = null; }
    const two = H && all.length === 1, both = two && H.got && H.cz && first && !cr.length;
    if (two && got) tag = () => '<span class="crm-ytag">✓ Yours</span>';
    const o = document.createElement('div'); o.id = 'prc-dlg'; o.className = 'prc-bg pru-bg';
    o.innerHTML = `<div class="prc-dlg prs-dlg pru-dlg prc-g-${gk}${two ? ' crm-two' : ''}${play ? ' fresh' : ''}${got ? '' : ' pru-locked'}" role="dialog" aria-modal="true" aria-labelledby="prc-h" aria-describedby="prc-d">${stage(k, `<div class="prs-top"><p class="eyebrow">Par Pari · ${esc(k ? 'Season ' + roman(k) : 'Preseason')} · ${esc(S0.n)}</p>
      ${box ? `<div class="prc-big pro-box ${!got ? 'shut' : play ? 'opening' : 'open'}">${crateArt(gk, 1)}</div>` : `<div class="prc-big pru-badge${play ? ' in' : ''}">${rankMedal(P, k, r)}${groupBadge(P, 0, false, name)}</div>`}</div>
      <h2 class="h2" id="prc-h">${esc(h)}</h2>${box ? `<p class="pro-bn">${esc(box)}</p>` : ''}`)}<p id="prc-d">${esc(both && one ? `${nm} ${fresh ? 'has reached' : 'reached'} ${name}. Both rewards are yours for good: dropping a rank never takes them back.` : say)}</p>
      <ul class="prc-got pru-got${all.length === 1 ? ' pru-one' : ''}">${all.map(row).join('')}${two ? `<li class="crm-half" style="--i:${i++}">${H.html}</li>` : ''}</ul>${H && !two ? `<div class="crm-half">${H.html}</div>` : ''}${fresh && k === Math.max(0, +st.season || 0) ? rungNext(P, k, me) : ''}
      <div class="prc-foot">${main(both)}${got && first && cd ? '<button type="button" class="btn ghost" data-prp="crate-studio">Open the Card Studio</button>' : ''}<button type="button" class="btn ghost" data-prp="crate-x">${fresh ? 'Keep playing' : 'Close'}</button></div></div>`;
    o.addEventListener('click', e => { if (e.target === o) crateClose(); });
    document.body.appendChild(o);
    if (play) crateBits(o, P.PP_GROUPS[Math.floor(r / P.PP.DIVS)]);
    const b = o.querySelector('.prc-foot .btn'); setTimeout(() => { try { if (b && b.isConnected) b.focus({ preventScroll: true }); /* its top first, where it is taller than the screen */ } catch (e) {} }, play ? 900 : 0);
  }
  /* the road: the ranks of a season from Paper II to Porphyry, each with what it gives. The pictures are kept as long as
     the nation is the same, for the page is drawn often */
  const roadPics = new WeakMap();
  function roadPic(P, k, r) {
    let m = roadPics.get(S.nation); if (!m) roadPics.set(S.nation, m = {});
    const id = k + '.' + r, x = rungAt(P, k, r);
    if (!(id in m)) m[id] = x && x.cr ? [{ pic: crateArt(P.PP_GROUPS[r / P.PP.DIVS], 1), b: `${x.cr}, a crate of ${x.ids.length + (x.cds ? 1 : 0) + (x.mark ? 1 : 0)}`, crate: 1 }] : rungRows(P, k, r).map(x => ({ pic: x.pic, b: x.b, crate: x.crate || 0 }));
    return m[id];
  }
  /* the last rank shows everything it gives, not only its first piece */
  function roadLast(P, k) {
    let m = roadPics.get(S.nation); if (!m) roadPics.set(S.nation, m = {});
    return m['all' + k] || (m['all' + k] = (k === P.PP_CRATE_SEASON ? (G.ppc ? G.ppc.crates.find(c => c[0] === P.PP_TOP)[3].map(id => G.ppc.fig(id)) : []) : rungRows(P, k, P.PP_RUNG_TOP).slice(rungAt(P, k, P.PP_RUNG_TOP) && rungAt(P, k, P.PP_RUNG_TOP).cr ? 0 : 1).map(x => x.pic)).map(h => `<span class="prc-pic">${h}</span>`).join(''));
  }
  function roadHtml(P, st) {
    const X = G.rungs; if (!X || !Array.isArray(P.PP_RUNGS)) return '';
    /* a tab for every season so far and the one that comes next */
    const now = Math.max(0, +st.season || 0), n = Math.min(P.PP_RUNGS.length, now + 2), k = Number.isInteger(PRP.rs) && PRP.rs >= 0 && PRP.rs < n ? PRP.rs : Math.min(now, n - 1);
    const have = X.ranks()[k] || 0, me = st.me || {}, over = k < now, soon = k > now, S0 = P.PP_RUNGS[k];
    /* the Club's side of it: its room instead of the road */
    const C = club(), yours = P.PP_RUNGS[k].at.filter(x => x.r <= have).length, of = P.PP_RUNGS[k].at.length;
    if (C && PRP.cv === 1) try { return `<section class="pru-road crm-road" aria-label="Club rewards for every rank-up">${C.room(k, n, yours, of)}</section>`; } catch (e) { PRP.cv = 0; }
    const gps = P.PP_GROUPS.map(() => []);
    for (let r = 1; r <= P.PP_RUNG_TOP; r++) {
      const rows = roadPic(P, k, r);
      const got = r <= have, next = !got && !over && !soon && r === have + 1, name = P.ppRungName(r), names = rows.map(x => x.b).filter((b, i, a) => a.indexOf(b) === i).map((b, i) => i ? b.replace(/^A /, 'a ') : b), what = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
      const say = got ? '✓ yours' : next ? (+me.s || 0) < r * P.ppDiv(k) ? `${r * P.ppDiv(k) - Math.max(0, +me.s || 0)} Seals to go` : 'With your first match' : over ? 'Not reached' : '';
      gps[Math.min(P.PP_TOP, Math.floor(r / P.PP.DIVS))].push(`<li class="pru-r pru-${got ? 'got' : next ? 'next' : 'not'}"><button type="button" data-prp="rung" data-k="${k}" data-r="${r}" aria-label="${esc(`${name}: ${what}${say ? ', ' + say : ''}`)}"><span class="pru-rk">${esc(name)}</span><span class="prc-pic${rows[0].crate ? ' pru-crate' : ''}${rows[0].crate && got && S0.k > 1 ? ' prc-open' : ''}">${rows[0].pic}</span>${r === P.PP_RUNG_TOP ? roadLast(P, k) : ''}<span class="pru-w">${esc(what)}</span>${say ? `<span class="pru-s">${esc(say)}</span>` : ''}</button></li>`);
    }
    const mine = yours, all = of;
    const intro = soon ? `From <b>${esc(utcDay(k === 1 && +st.s1 ? +st.s1 : P.ppSeasonStart(k)))}</b>: a reward at every rank-up, the crates among them, only in ${esc(rankSeason(k))}.`
      : over ? `${esc(rankSeason(k)[0].toUpperCase() + rankSeason(k).slice(1))} is over: the rewards you won are yours for good.`
      : `Every rank-up gives your nation a reward, the ranks you skip too, and it stays yours: dropping a rank never takes one back. Only in ${esc(rankSeason(k))}.`;
    const tabs = `<div class="seg pru-tabs" role="group" aria-label="Season">${P.PP_RUNGS.slice(0, n).map((s, i) => `<button type="button" class="seg-b${i === k ? ' on' : ''}" data-prp="road" data-k="${i}" aria-pressed="${i === k}">${i ? 'Season ' + roman(i) : 'Preseason'}</button>`).join('')}</div>`;
    /* a panel for every group with its ranks in it, Porphyry's across the whole width; the bar over them runs from Paper III to there */
    const panels = gps.map((l, g) => { const gk = P.PP_GROUPS[g], nm = P.ppRungName(g * P.PP.DIVS).split(' ')[0]; return l.length ? `<section class="pru-gp pru-g-${gk}" style="--g:${GEM[gk]}"><h3><span class="pru-gem" aria-hidden="true"></span>${esc(nm)}</h3><ol class="pru-list">${g ? '' : `<li class="pru-st"><span class="pru-rk">${esc(P.ppRungName(0))}</span><span>Where every nation starts</span></li>`}${l.join('')}</ol></section>` : ''; }).join('');
    const pc = Math.round(have / P.PP_RUNG_TOP * 100);
    return `<section class="pru-road" aria-label="Rewards for every rank-up">${stage(k, `<div class="pru-rh"><h2>Rank-up rewards <span>· ${esc(S0.n.replace(/^The /, 'the '))}</span></h2>${tabs}</div><p>${intro} <b>${mine} of ${all}</b> yours.</p>`, 'prs-head')}${C ? C.sw(k, false, mine, all) : ''}<div class="pru-bar" aria-hidden="true"><i style="width:${pc}%"></i>${P.PP_GROUPS.map((gk, g) => `<b style="left:${q1(g / P.PP_TOP * 100)}%;--g:${GEM[gk]}"${have >= g * P.PP.DIVS ? ' class="on"' : ''}></b>`).join('')}</div><div class="pru-gps">${panels}</div></section>`;
  }

  /* ── the page's buttons (data-prp; 2026-12-20-par-pari.js sends them here) ── */
  function on(e, el) {
    if (e.type !== 'click') return;
    const P = core(), k = el.dataset.prp;
    if (k === 'awards') { if (e.preventDefault) e.preventDefault(); PRP.awo = !PRP.awo; render(); return; }
    if (k === 'how') { if (e.preventDefault) e.preventDefault(); PRP.how = !PRP.how; render(); return; }
    /* an achievement, or all of Par Pari's, in the achievements register */
    if (k === 'ach') { if (typeof G.achGo === 'function') G.achGo(el.dataset.id || ''); return; }
    if (!P) return;
    if (k === 'pick') {
      if (!PRP.st || !PRP.st.open || PRP.busy || PRP.match || !(PRP.tu || thOf(P, PRP.defTh || PRP.th))) return;
      const i = Number(el.dataset.i); if (!Number.isInteger(i) || i < 0 || i >= P.PP.HAND) return;
      const at = PRP.pick.indexOf(i);
      if (at >= 0) PRP.pick.splice(at, 1); else { PRP.pick.push(i); while (PRP.pick.length > P.PP.PICKS) PRP.pick.shift(); }
      PRP.msg = ''; render(); return;
    }
    if (k === 'play') { play(); return; }
    if (k === 'defend') { defend(false); return; }
    if (k === 'def-auto') { defend(true); return; }
    /* the next match: Find a match turns the four themes over; choosing one deals its cards */
    if (k === 'find') { find(); return; }
    if (k === 'swap') { swap(); return; }
    if (k === 'cash') { cash(); return; }
    if (k === 'th') {
      const t = el.dataset.k, st = PRP.st;
      if (!st || PRP.busy || !PRP.found || !thOf(P, t) || !(isFr() ? P.PP_STD.includes(t) : (st.offer || []).some(o => o && o.k === t))) return;
      PRP.th = t; PRP.defTh = ''; PRP.pick = []; PRP.msg = ''; render(); return;
    }
    if (k === 'th-back') { PRP.th = ''; PRP.defTh = ''; PRP.pick = []; PRP.found = true; PRP.flip = 0; PRP.msg = ''; render(); return; }
    if (k === 'next') { if (PRP.tick) clearTimeout(PRP.tick); PRP.tick = 0; PRP.match = null; PRP.past = ''; PRP.newTop = 0; PRP.th = ''; PRP.pick = []; PRP.found = false; PRP.dr = null; render(); find(); try { window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); } catch (e2) {} return; }
    if (k === 'defs') { if (e.preventDefault) e.preventDefault(); PRP.defs = !PRP.defs; render(); return; }
    if (k === 'def-th') {
      const t = el.dataset.k, st = PRP.st; if (!st || PRP.busy || !thOf(P, t)) return;
      const f = st.def && st.def.f ? st.def.f[t] : null;
      PRP.defTh = t; PRP.pick = Array.isArray(f) ? f.slice() : []; PRP.msg = ''; render();
      try { const el2 = document.querySelector('.prp-week'); if (el2 && el2.scrollIntoView) el2.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' }); } catch (e2) {}
      return;
    }
    if (k === 'def-x') { PRP.defTh = ''; PRP.pick = []; PRP.msg = ''; render(); return; }
    if (k === 'bt') { if (thOf(P, el.dataset.k)) { PRP.bt = el.dataset.k; render(); } return; }
    if (k === 'skip') { skip(); return; }
    if (k === 'close') { if (PRP.tick) clearTimeout(PRP.tick); PRP.tick = 0; PRP.match = null; PRP.past = ''; PRP.newTop = 0; render(); return; }
    if (k === 'studio') { PRP.boards = false; PRP.rec = false; if (PRP.match) { if (PRP.tick) clearTimeout(PRP.tick); PRP.tick = 0; PRP.match = null; PRP.past = ''; PRP.newTop = 0; PRP.studio = true; } else PRP.studio = !PRP.studio; PRP.msg = ''; render(); try { window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); } catch (e2) {} return; }
    if (k === 'cd') {
      const kind = el.dataset.k, id = el.dataset.v;
      /* a pack's back goes on and, chosen again, comes off; choosing a pattern, colours or an emblem takes it off */
      if (kind === 'w') { if (!P.ppPackBack(id)) return; const cur = { ...((PRP.st && PRP.st.me && PRP.st.me.cd) || {}), ...(PRP.cdd || {}) }.w; PRP.cdd = { ...(PRP.cdd || {}), w: cur === id ? '' : id }; PRP.msg = ''; render(); return; }
      if (kind === 'a') { if (id && !P.PP_WINS[id]) return; PRP.cdd = { ...(PRP.cdd || {}), a: id || '' }; PRP.msg = ''; render(); return; }
      if (!Object.prototype.hasOwnProperty.call(P.PP_STUDIO, kind) || !P.PP_STUDIO[kind].some(p => p.id === id)) return;
      PRP.cdd = { ...(PRP.cdd || {}), [kind]: id, ...('bte'.includes(kind) ? { w: '' } : {}) }; PRP.msg = ''; render(); return;
    }
    if (k === 'tu') { const n = Math.floor(+el.dataset.k || 0); PRP.boards = false; PRP.rec = false; tuStart(n >= P.PP_TUTOR.N ? 0 : n); render(); try { window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); } catch (e2) {} return; }
    if (k === 'tu-play') { tuPlay(); return; }
    if (k === 'tu-again' || k === 'tu-next' || k === 'tu-end') {
      if (PRP.tick) clearTimeout(PRP.tick);
      PRP.tick = 0; PRP.match = null; PRP.pick = [];
      const T = PRP.tu;
      if (k === 'tu-end' || !T) PRP.tu = null;
      else if (k === 'tu-again') T.n++;
      else { const R = tuRead(); R.n = Math.max(R.n, T.k + 1); tuWrite(R); if (T.k + 1 >= P.PP_TUTOR.N) T.fin = true; else { T.k++; T.n = 0; } }
      render(); return;
    }
    if (k === 'tu-off') { const R = tuRead(); R.off = true; tuWrite(R); render(); return; }
    if (k === 'club') { const C = club(); if (C) C.on(el, { close: crateClose, studio: () => { if (PRP.tick) clearTimeout(PRP.tick); PRP.tick = 0; PRP.match = null; PRP.past = ''; PRP.tu = null; PRP.boards = PRP.rec = false; PRP.studio = true; PRP.msg = ''; render(); try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch (e2) {} } }); return; }
    if (k === 'crate') { crateOpen(P, Math.floor(+el.dataset.g || 0)); return; }
    if (k === 'rung') { const sk = Math.floor(+el.dataset.k || 0), r = Math.floor(+el.dataset.r || 0); if (P.PP_RUNGS[sk] && r >= 1 && r <= P.PP_RUNG_TOP) { rankShow(P, [[sk, r]], false); PRP.crFocus = 0; PRP.ruFocus = sk + '.' + r; } return; }
    if (k === 'road') { const sk = Math.floor(+el.dataset.k || 0); if (P.PP_RUNGS[sk]) { PRP.rs = sk; render(); } return; }
    if (k === 'rung-go') { const id = el.dataset.id; crateClose(); if (!G.rungs) return; if (id) G.rungs.show(id); else G.rungs.customise(); return; }
    if (k === 'crate-x') { crateClose(); return; }
    if (k === 'crate-go') { crateClose(); if (G.ppc) G.ppc.customise(); return; }
    if (k === 'crate-studio') { crateClose(); if (PRP.tick) clearTimeout(PRP.tick); PRP.tick = 0; PRP.match = null; PRP.past = ''; PRP.tu = null; PRP.studio = true; render(); try { window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); } catch (e2) {} return; }
    if (k === 'boards' || k === 'rec') {
      if (PRP.tick) clearTimeout(PRP.tick);
      PRP.tick = 0; PRP.match = null; PRP.past = ''; PRP.newTop = 0; PRP.studio = false; PRP.msg = '';
      if (k === 'boards') { PRP.boards = !PRP.boards; PRP.rec = false; if (PRP.boards && posStale()) load(true); }
      else { PRP.rec = !PRP.rec; PRP.boards = false; }
      render(); try { window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); } catch (e2) {} return;
    }
    if (k === 'bv') { const v = el.dataset.v; if (BV.includes(v)) { PRP.bv = v; render(); } return; }
    /* the ladders: your own, opened at your place; more rows above or below; a challenge */
    const myG = () => PRP.st && PRP.st.me ? P.ppGroup(+PRP.st.me.s || 0, seasonK()).g : 0;
    const shownG = () => Number.isInteger(PRP.bg) && PRP.bg >= 0 && PRP.bg <= P.PP_TOP ? PRP.bg : myG();
    if (k === 'ladder') {
      if (PRP.tick) clearTimeout(PRP.tick);
      PRP.tick = 0; PRP.match = null; PRP.past = ''; PRP.newTop = 0; PRP.studio = false; PRP.rec = false; PRP.tu = null; PRP.msg = '';
      const g = myG(); PRP.boards = true; PRP.bv = 'group'; PRP.bg = g; delete PRP.lad[g];
      render(); try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch (e2) {} return;
    }
    if (k === 'lad-up' || k === 'lad-down') { ladLoad(shownG(), k === 'lad-up' ? 'up' : 'down'); render(); return; }
    if (k === 'lad-me' || k === 'lad-retry') { delete PRP.lad[shownG()]; render(); return; }
    if (k === 'ch') {
      const st = PRP.st, L = PRP.lad[myG()], r = L && L.rows.find(x => x.u === el.dataset.u);
      if (!st || PRP.busy || !r || r.no || r.me) return;
      chSet({ u: r.u, nm: r.nm, rg: r.rg, fk: r.fk, s: +r.s || 0, p: r.p, win: +r.win || 0, loss: +r.loss || 0, ...(r.b ? { b: +r.b } : {}), ...(r.x != null ? { x: +r.x } : {}), ...(r.v ? { v: 1 } : {}), ...(r.pf ? { pf: 1 } : {}), ...(r.oc ? { oc: 1 } : {}), ...(r.cg ? { cg: +r.cg } : {}) });
      chShow();
      return;
    }
    /* a friendly match against the nation of the row, the board or the match shown; the day's revenge for a match lost */
    if (k === 'fr') {
      const D = el.dataset;
      if (friendly({ u: D.u, nm: D.nm, rg: D.rg, fk: D.fk })) chShow(); else { render(); if (PRP.msg) toast(PRP.msg); }
      return;
    }
    if (k === 'rv') {
      const st = PRP.st, m = lossOf(el.dataset.id);
      if (PRP.busy || !canRv(m) || !(+st.me.tickets > 0)) return;
      chSet({ k: 'rv', id: m.id, u: m.them.u, nm: m.them.nm || 'A nation', rg: m.them.rg || '', ...(m.them.fk ? { fk: m.them.fk } : {}), lost: { sc: Array.isArray(m.sc) ? m.sc : [0, 0], th: m.th || '' } });
      chShow();
      return;
    }
    if (k === 'lost') { lostMore(); return; }
    if (k === 'ch-x') { chOff(); PRP.msg = ''; render(); return; }
    if (k === 'bg') { const g = Math.floor(+el.dataset.g); if (g >= 0 && g <= P.PP_TOP) { PRP.bg = g; render(); } return; }
    if (k === 'cd-reset') { PRP.cdd = { ...P.PP_CD0, w: '', a: '' }; PRP.msg = ''; render(); return; }
    if (k === 'cd-save') { saveCd(); return; }
    if (k === 'see') { PRP.past = el.dataset.id || ''; see(el.dataset.id || '', el.dataset.r); return; }
    if (k === 'reload') { PRP.err = ''; load(true); render(); return; }
    if (k === 'peek') { PRP.peek = !PRP.peek; PRP.peekAt = Date.now(); render(); }
  }

  return { view, on, load, start, skip, errText };
};
