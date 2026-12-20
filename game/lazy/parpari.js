/* ───────── Par Pari, the page (20 December 2026; a lazy page; docs/par-pari.md) ─────────
   The week's hand of five cards, each opening like a card as the page is dealt, with the player's own number and their
   place in their region on it; two picked and sent to the server to Play (ppPlay) or kept as the defence hand
   (ppDefend); a match drawn card by card (the player's picks, theirs, a Face-off, the Lot, sudden death), the numbers
   racing up and a wax seal stamped on the winner's side; the player's group, Seals and day; and every match played
   by or against the nation, newest first (ppState), marked seen once shown (ppSeen); and the Card Studio, where the
   nation designs its cards from the pieces its groups have unlocked (ppDesign; open to look at for everyone, to keep a
   design from Vellum).
   The game fetches it when the page is first drawn (VIEWS_EXT.parpari, 2026-12-20-par-pari.js), with the rules
   (ppcore, generated from functions/parpari-core.js). G is what the game lends (LZ_API.parpari); PRP is the page's
   state, kept in the game. The page's clicks come through on(e, el) (data-prp). CSS prefix prp-
   (game/parts/css/2026-12-20-par-pari.css). */
(window.EdictumLazy || (window.EdictumLazy = {})).parpari = function (G) {
  'use strict';
  const { S, PRP, REG, UI_D, lang, esc, ordinal, regName, rel, fmtDate, render, toast, cbCall, alErrText, lzMod, nations, findNation, obs, flagOf, flagOfKey } = G;
  const core = () => lzMod('ppcore');
  const STALE = 60000, STEP_MS = 1150, RACE_MS = 650;
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const utcDay = t => { const d = new Date(t); return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
  const roman = k => { let n = Math.max(0, Math.floor(k) || 0), out = ''; for (const [v, r] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { out += r; n -= v; } return out; };
  const num = v => (Math.round((+v || 0) * 10) / 10).toFixed(1);
  const signed = d => (d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(d);
  const reduced = () => { try { const d = document.documentElement; return (!!d && !!d.dataset && d.dataset.motion === 'reduce') || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
  const SEAL0 = '<span class="prp-seal" aria-hidden="true"><svg viewBox="0 0 40 40" width="30" height="30"><path d="M20 2.5l3.2 3 4.3-.9 1.6 4.1 4.2 1.4-.4 4.4 3.3 2.9-2.2 3.8 1.6 4.1-3.7 2.4-.3 4.4-4.4.3-2.4 3.7-4.1-1.6L20 37.5l-3-3.3-4.3.9-1.6-4.1-4.2-1.4.4-4.4L4 22.3l2.2-3.8-1.6-4.1 3.7-2.4.3-4.4 4.4-.3 2.4-3.7 4.1 1.6z" fill="#9b1c1c"/><circle cx="20" cy="20" r="10.5" fill="none" stroke="#f4d9c6" stroke-width="1.3" opacity=".75"/><text x="20" y="24.3" text-anchor="middle" font-family="Georgia,serif" font-size="11.5" font-weight="700" fill="#f8e7da">PP</text></svg></span>';
  const BACK0 = '<svg viewBox="0 0 60 84" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="60" height="84" fill="#4a1d45"/><path d="M0 0l60 84M60 0 0 84" stroke="#6b2a5e" stroke-width="7"/><rect x="5" y="5" width="50" height="74" rx="4" fill="none" stroke="#d9b75f" stroke-width="1.2"/><circle cx="30" cy="42" r="13" fill="#4a1d45" stroke="#d9b75f" stroke-width="1.4"/><text x="30" y="46.5" text-anchor="middle" font-family="Georgia,serif" font-size="12" font-weight="700" fill="#e9cf86">PP</text></svg>';

  /* a nation's design (the Card Studio): its seal, its card back with the sheen of its finish, its face's classes */
  const sealOf = (P, cd) => P ? `<span class="prp-seal" aria-hidden="true">${P.ppSealSvg(P.ppCd(cd, 6).s, 30)}</span>` : SEAL0;
  const backOf = (P, cd, nm) => P ? P.ppBackSvg(P.ppCd(cd, 6), nm) + '<span class="prp-sheen"></span>' : BACK0;
  const faceCls = (P, cd) => { const c = P ? P.ppCd(cd, 6) : { f: 'plain', x: 'matte' }; return ` prp-fr-${c.f} prp-fx-${c.x}`; };
  const myCd = (P, st) => P && st && st.me ? P.ppCd(st.me.cd, st.me.top) : null;
  const miniOf = (P, cd, nm) => P ? `<span class="prp-mini prp-fx-${P.ppCd(cd, 6).x}">${backOf(P, cd, nm)}</span>` : '';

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
    for (const s of P.PP_STATS) { D[P.PP_MOST[s]] = MOST[s]; D[P.PP_LEAST[s]] = LEAST[s]; }
    const GR = fr ? ['Papier', 'Parchemin', 'Vélin', 'Bronze', 'Marbre', 'Or', 'Porphyre'] : ['Papel', 'Pergamino', 'Vitela', 'Bronce', 'Mármol', 'Oro', 'Pórfido'];
    P.PP_GROUPS.forEach((k, i) => { D[P.PP_GROUP_NAME[k]] = GR[i]; });
    const UI = fr
      ? { 'Card Studio': 'Atelier des cartes', 'Back': 'Dos', 'Colours': 'Couleurs', 'Emblem': 'Emblème', 'Frame': 'Cadre', 'Seal': 'Sceau', 'Finish': 'Finition', 'Save my cards': 'Enregistrer mes cartes', 'Back to the hand': 'Retour à la main', 'Classic look': 'Aspect classique', 'Unlocks by group': 'Déblocages par groupe', 'Preseason': 'Présaison', 'Play': 'Jouer', 'Defend with these': 'Défendre avec celles-ci', 'Skip': 'Passer', 'Your pick': 'Votre carte', 'Their pick': 'Leur carte', 'Face-off': 'Face-à-face', 'The Lot': 'Le Sort', 'Sudden death': 'Mort subite', 'Yours': 'À vous', 'Theirs': 'À eux', 'Level: nobody': 'Égalité : personne', 'How it works': 'Comment ça marche', 'Your matches': 'Vos parties', 'See the cards': 'Voir les cartes', 'Back to the hand': 'Retour à la main', 'Won': 'Gagnées', 'Lost': 'Perdues', 'Drawn': 'Nulles', 'Run': 'Série', 'Shield': 'Bouclier', 'Today': 'Aujourd’hui', 'Seals': 'Sceaux', 'This week’s hand': 'La main de la semaine', 'Your defence': 'Votre défense', 'Higher wins': 'Le plus haut gagne', 'Lower wins': 'Le plus bas gagne', 'New': 'Nouveau', 'A draw': 'Match nul', 'Every region together': 'Toutes les régions ensemble', 'Dealing the cards…': 'Distribution des cartes…', 'Finding a nation…': 'Recherche d’une nation…', 'Saving…': 'Enregistrement…', 'You': 'Vous', 'Them': 'Eux', 'Try again': 'Réessayer', 'Show the first hand': 'Voir la première main', 'Play again with these': 'Rejouer avec celles-ci' }
      : { 'Card Studio': 'Taller de cartas', 'Back': 'Reverso', 'Colours': 'Colores', 'Emblem': 'Emblema', 'Frame': 'Marco', 'Seal': 'Sello', 'Finish': 'Acabado', 'Save my cards': 'Guardar mis cartas', 'Back to the hand': 'Volver a la mano', 'Classic look': 'Aspecto clásico', 'Unlocks by group': 'Desbloqueos por grupo', 'Preseason': 'Pretemporada', 'Play': 'Jugar', 'Defend with these': 'Defender con estas', 'Skip': 'Saltar', 'Your pick': 'Tu carta', 'Their pick': 'Su carta', 'Face-off': 'Cara a cara', 'The Lot': 'La Suerte', 'Sudden death': 'Muerte súbita', 'Yours': 'Tuya', 'Theirs': 'Suya', 'Level: nobody': 'Empate: nadie', 'How it works': 'Cómo funciona', 'Your matches': 'Tus partidas', 'See the cards': 'Ver las cartas', 'Back to the hand': 'Volver a la mano', 'Won': 'Ganadas', 'Lost': 'Perdidas', 'Drawn': 'Empatadas', 'Run': 'Racha', 'Shield': 'Escudo', 'Today': 'Hoy', 'Seals': 'Sellos', 'This week’s hand': 'La mano de esta semana', 'Your defence': 'Tu defensa', 'Higher wins': 'Gana el más alto', 'Lower wins': 'Gana el más bajo', 'New': 'Nueva', 'A draw': 'Empate', 'Every region together': 'Todas las regiones juntas', 'Dealing the cards…': 'Repartiendo las cartas…', 'Finding a nation…': 'Buscando una nación…', 'Saving…': 'Guardando…', 'You': 'Tú', 'Them': 'Ellos', 'Try again': 'Intentar de nuevo', 'Show the first hand': 'Ver la primera mano', 'Play again with these': 'Jugar otra vez con estas' };
    Object.assign(D, UI);
    for (const k of Object.keys(D)) if (D[k] && !(k in UI_D)) UI_D[k] = D[k];
  }

  /* ── the server ── */
  function errText(e) {
    const d = e && e.details && typeof e.details === 'object' ? e.details : {}, c = typeof d.code === 'string' ? d.code : '';
    if (c === 'pp_tickets') return 'You have played your ten ranked matches today. More at 00:00 UTC.';
    if (c === 'pp_closed') { const P = core(); return P ? `Par Pari opens on ${utcDay(P.PP.START)} at 00:00 UTC.` : 'Par Pari is not open yet.'; }
    if (c === 'pp_picks') return 'Pick two cards of this week’s hand.';
    if (c === 'pp_locked') { const P = core(), g = Math.floor(+d.need || 0); return P && g >= P.PP_STUDIO_AT && P.PP_GROUPS[g] ? `That piece is unlocked by reaching ${P.PP_GROUP_NAME[P.PP_GROUPS[g]]}.` : 'That piece is not unlocked yet.'; }
    if (c === 'pp_design') return 'That is not a piece of the Card Studio.';
    if (c === 'nation_too_young') { const at = Number(d.readyAt) || 0; return 'A nation plays Par Pari once it is a day old' + (at > Date.now() ? `: from ${fmtDate(at)}, ${new Date(at).toISOString().slice(11, 16)} UTC.` : '.'); }
    return alErrText(e);
  }
  async function load(force) {
    if (!S.nation || S.nation.npc || obs() || PRP.loading) return;
    const now = Date.now();
    if (!force && PRP.st && now - PRP.at < STALE) return;
    if (!force && !PRP.st && PRP.err && now - PRP.at < 15000) return;
    PRP.loading = true;
    try {
      const r = await cbCall({ op: 'ppState' });
      if (r && typeof r === 'object') {
        if (!PRP.st || PRP.st.w !== r.w) { PRP.pick = []; PRP.dealt = -1; }
        PRP.st = r; PRP.err = ''; PRP.seen = false;
      }
      PRP.at = Date.now();
    } catch (e) { PRP.at = Date.now(); PRP.err = errText(e); }
    PRP.loading = false;
    if (S.view === 'parpari' && !PRP.tick) render();
  }
  async function defend() {
    const P = core();
    if (PRP.busy || !P || !PRP.st || PRP.pick.length !== P.PP.PICKS) return;
    PRP.busy = 'defend'; PRP.msg = ''; render();
    try {
      const r = await cbCall({ op: 'ppDefend', p: PRP.pick.slice().sort((a, b) => a - b) });
      if (r && r.def && PRP.st) PRP.st.def = r.def;
      const h = PRP.st.hand || [];
      toast(`Your defence hand: ${PRP.pick.map(i => (P.ppCard(h[i]) || {}).t || '').join(' and ')}. It plays for you while you are away.`);
    } catch (e) { PRP.msg = errText(e); }
    PRP.busy = ''; render();
  }
  async function play() {
    const P = core();
    if (PRP.busy || !P || !PRP.st || PRP.pick.length !== P.PP.PICKS) return;
    PRP.busy = 'play'; PRP.msg = ''; render();
    try {
      const r = await cbCall({ op: 'ppPlay', p: PRP.pick.slice().sort((a, b) => a - b) });
      PRP.busy = '';
      if (!r || !r.match || !Array.isArray(r.match.c)) throw new Error('The match could not be read. Look for it in your matches.');
      PRP.after = r.me || null;
      const was = PRP.st && PRP.st.me ? Math.floor(+PRP.st.me.top || 0) : 0, now = r.me ? Math.floor(+r.me.top || 0) : 0;
      PRP.newTop = now > was && now >= P.PP_STUDIO_AT ? now : 0;
      start(r.match, 'a');
      return;
    } catch (e) { PRP.msg = errText(e); if (e && e.details && e.details.code === 'pp_tickets' && PRP.st && PRP.st.me) PRP.st.me.tickets = 0; }
    PRP.busy = ''; render();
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
    if (PRP.after && PRP.st) { PRP.st.me = PRP.after; PRP.after = null; setTimeout(() => load(true), 400); }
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
  /* the newest card's two numbers race up from nothing */
  function race() {
    let els = [];
    try { els = [...document.querySelectorAll('#prp-match .prp-pc.new .prp-num')]; } catch (e) { return; }
    if (!els.length || typeof requestAnimationFrame !== 'function') return;
    const t0 = performance.now();
    const f = t => { const k = Math.min(1, (t - t0) / RACE_MS), e = 1 - Math.pow(1 - k, 3);
      for (const el of els) el.textContent = num((+el.dataset.to || 0) * e);
      if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }

  /* ── drawing ── */
  const groupBadge = (P, seals, small, nameOver) => {
    const g = P.ppGroup(seals), parts = String(nameOver || g.name).split(' ');
    return `<span class="prp-badge prp-g-${g.k}${small ? ' sm' : ''}"><span class="prp-gem" aria-hidden="true"></span><b>${esc(parts[0])}</b>${parts[1] ? ` <span>${esc(parts[1])}</span>` : ''}</span>`;
  };
  const sideFlag = x => {
    if (!x) return '';
    if (x.u && S.uid && x.u === S.uid && S.nation) return flagOf(S.nation.flag, S.nation.name);
    try { const f = x.u ? findNation(x.u) : null; if (f && f.n && f.n.flag) return flagOf(f.n.flag, f.n.name || x.nm); } catch (e) {}
    return x.fk ? flagOfKey(x.fk, x.nm) : '';
  };
  function mePanel(P, st) {
    const me = st.me || {}, s = +me.s || 0, g = P.ppGroup(s), toNext = Math.max(0, +me.toNext || 0);
    const pct = g.g === P.PP_TOP ? 100 : Math.max(0, Math.min(100, Math.round((P.PP.DIV - toNext) / P.PP.DIV * 100)));
    const next = g.g === P.PP_TOP ? '' : P.ppGroup(s + toNext).name, tickets = Math.max(0, +me.tickets || 0);
    const kv = (k, v, cls) => `<div${cls ? ` class="${cls}"` : ''}><dt>${k}</dt><dd>${v}</dd></div>`;
    return `<section class="prp-me" aria-label="Your standing">
      ${groupBadge(P, s, false, me.gn)}
      <div class="prp-seals"><p><b class="num">${s}</b> <span>Seals</span></p>
        <div class="prp-bar" role="progressbar" aria-label="${esc(next ? 'Seals to ' + next : 'The top group')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div>
        <p class="hint">${next ? `${toNext} to ${esc(next)}` : 'Porphyry: the top group'}</p></div>
      <button type="button" class="btn ghost small prp-stb" data-prp="studio" aria-pressed="${!!PRP.studio}">${miniOf(P, myCd(P, st), S.nation.name)}<span>Card Studio${(+me.top || 0) < P.PP_STUDIO_AT ? ` <small>opens at ${esc(P.PP_GROUP_NAME[P.PP_GROUPS[P.PP_STUDIO_AT]])}</small>` : ''}</span></button>
      <dl class="prp-kpis">${kv('Won', +me.w || 0)}${kv('Lost', +me.l || 0)}${kv('Drawn', +me.d || 0)}${kv('Run', me.st ? `${me.st} won in a row` : '—')}${me.sh ? kv('Shield', `${me.sh} match${me.sh === 1 ? '' : 'es'}`) : ''}${kv('Today', `${tickets} of ${P.PP.TICKETS} left`, tickets ? '' : 'out')}</dl>
    </section>`;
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
      : `<h2>Preseason</h2><p>Play, rank up and get to know the cards: every match and every Seal counts. <b>Season I starts on ${esc(utcDay(+st.s1 || P.PP.S1))}</b> at 00:00 UTC, and from then on a season lasts a month.</p>`;
    return `<section class="prp-season${k ? '' : ' prp-pre'}" aria-label="${esc(k ? 'Season ' + roman(k) : 'Preseason')}">${top}
      <p>When a season starts, every nation is placed again by the group it ended the last one in: ${placeRule(P)}. A strong nation skips the groups below.</p>
      <p class="prp-place">If ${k ? 'the season' : 'the preseason'} ended now, you would start Season ${roman(k + 1)} in <b>${esc(place)}</b>.</p>${last}</section>`;
  }
  /* ── the Card Studio: a preview of the design, a row of pieces of each kind, the unlocks by group ── */
  function studioHtml(P, st) {
    const me = st.me || {}, top = Math.floor(+me.top || 0), open = top >= P.PP_STUDIO_AT, nm = S.nation.name;
    const saved = P.ppCd(me.cd, top), draft = { ...saved, ...(PRP.cdd || {}) }, gName = g => P.PP_GROUP_NAME[P.PP_GROUPS[g]];
    const check = P.ppCdCheck(P.ppCdClean(draft) || {}, top), changed = JSON.stringify(P.ppCd(draft, 6)) !== JSON.stringify(saved);
    const hand = Array.isArray(st.hand) ? st.hand : [], c = P.ppCard(hand[0]) || P.ppCard('wealth+'), v = P.ppVal(S.nation.s, c.s);
    const face = `<div class="prp-card prp-k-${c.kind}${faceCls(P, draft)} prp-st-face" aria-hidden="true"><span class="prp-in"><span class="prp-face"><span class="prp-orn"></span><span class="prp-dir">${c.up ? 'Higher wins' : 'Lower wins'}</span><span class="prp-t">${esc(c.t)}</span><span class="prp-n">${esc(c.n)}</span><span class="prp-v num">${num(v)}</span><span class="prp-sheen"></span></span></span></div>`;
    const thumb = (k, id) => {
      const d = { ...draft, [k]: id };
      if (k === 's') return P.ppSealSvg(id, 26);
      if (k === 'f') return `<span class="prp-card prp-k-good prp-fr-${id} prp-fx-matte prp-st-fr" aria-hidden="true"><span class="prp-in"><span class="prp-face"><span class="prp-orn"></span></span></span></span>`;
      if (k === 't') { const [B, L, G] = P.PP_TONES[id] || []; return `<span class="prp-sw" aria-hidden="true"><i style="background:${B}"></i><i style="background:${L}"></i><i style="background:${G}"></i></span>`; }
      return miniOf(P, k === 'e' ? { ...d, b: 'classic' } : d, nm);
    };
    const rows = P.PP_STUDIO_KINDS.map(([k, label]) => `<fieldset class="prp-st-k"><legend>${label}</legend><div class="prp-st-row">${P.PP_STUDIO[k].map(p => {
      const on = draft[k] === p.id, lock = p.g > top;
      return `<button type="button" class="prp-opt${on ? ' on' : ''}${lock ? ' lock' : ''}" data-prp="cd" data-k="${k}" data-v="${p.id}" aria-pressed="${on}" title="${esc(p.n + (p.g ? ' · ' + gName(p.g) : ''))}">${thumb(k, p.id)}<span class="prp-opt-n">${esc(p.n)}</span>${lock ? `<span class="prp-opt-g prp-g-${P.PP_GROUPS[p.g]}">${esc(gName(p.g))}</span>` : ''}</button>`;
    }).join('')}</div></fieldset>`).join('');
    const ladder = [2, 3, 4, 5, 6].map(g => { const n = P.ppUnlocksAt(g).length, got = top >= g;
      return `<li class="${got ? 'got' : ''}">${groupBadge(P, g * 300, true, gName(g))} <span>${g === P.PP_STUDIO_AT ? 'opens the studio: ' : ''}${n} pieces${g === 4 ? ', gloss' : g === 5 ? ', a moving gold foil' : g === 6 ? ', holographic' : ''}</span>${got ? ' <b class="prp-got">✓ yours</b>' : ''}</li>`; }).join('');
    const toVellum = Math.max(0, P.PP_STUDIO_AT * 300 - (+me.s || 0));
    const note = open
      ? `<p>Your design shows on your cards, and to every nation you meet: beside your name in a match and in the Par Pari chat, with your seal on the cards you win. Pieces stay yours for good: a new season never takes them back.</p>`
      : `<p class="prp-st-lock">The Card Studio opens when your nation reaches <b>${esc(gName(P.PP_STUDIO_AT))}</b>${toVellum ? `: ${toVellum} Seals to go` : ''}. Try any piece here now; you can keep a design once you have reached the group that unlocks its pieces.</p>`;
    const why = check.code === 'pp_locked' ? `Reach ${esc(gName(check.need))} to keep this design.` : '';
    return `<section class="prp-studio" aria-label="Card Studio"><div class="prp-st-head"><h2>Card Studio</h2><button type="button" class="btn ghost small" data-prp="studio">Back to the hand</button></div>${note}
      <div class="prp-st-grid"><div class="prp-st-pv" aria-label="Your cards with this design" role="img"><div class="prp-st-back prp-fx-${draft.x}">${backOf(P, draft, nm)}</div>${face}<span class="prp-st-seal">${P.ppSealSvg(draft.s, 40)}</span></div>
      <div class="prp-st-opts">${rows}</div></div>
      <div class="prp-st-acts"><button type="button" class="btn" data-prp="cd-save"${PRP.busy ? ' aria-busy="true"' : ''}>Save my cards</button><button type="button" class="btn ghost" data-prp="cd-reset">Classic look</button>
        <p class="hint" aria-live="polite">${why || (changed ? 'Not saved yet.' : 'This is your design.')}</p></div>
      <h3 class="lbl-h">Unlocks by group</h3><ul class="prp-st-lad">${ladder}</ul></section>`;
  }
  async function saveCd() {
    const P = core(), st = PRP.st;
    if (!P || !st || !st.me || PRP.busy) return;
    const top = Math.floor(+st.me.top || 0), draft = { ...P.ppCd(st.me.cd, top), ...(PRP.cdd || {}) }, chk = P.ppCdCheck(P.ppCdClean(draft) || {}, top);
    if (chk.code === 'pp_locked') { PRP.msg = `Reach ${P.PP_GROUP_NAME[P.PP_GROUPS[chk.need]]} to keep this design: the pieces marked with a group unlock there.`; render(); return; }
    PRP.busy = 'design'; PRP.msg = ''; render();
    try {
      const r = await cbCall({ op: 'ppDesign', cd: P.ppCdClean(draft) || {} });
      if (r && r.cd && PRP.st && PRP.st.me) PRP.st.me.cd = r.cd;
      PRP.cdd = null;
      toast('Your cards are saved. Every nation you meet sees them.');
    } catch (e) { PRP.msg = errText(e); }
    PRP.busy = ''; render();
  }

  /* the player's place in their own region on a card: 1st is the best number (the lowest on a Least card) */
  function placeOf(P, c, mine) {
    let all = [];
    try { all = nations() || []; } catch (e) { all = []; }
    if (!all.length) return '';
    let better = 0;
    for (const x of all) { if (x.me) continue; const v = P.ppVal(x.n && x.n.s, c.s); if (c.up ? v > mine : v < mine) better++; }
    return `${ordinal(better + 1)} of ${all.length} in ${regName(REG && REG.id || S.nation.reg)}`;
  }
  function cardHtml(P, id, i, o) {
    const c = P.ppCard(id); if (!c) return '';
    const v = P.ppVal(S.nation.s, c.s), on = PRP.pick.includes(i), def = o.def.includes(i);
    const pl = o.down ? '' : placeOf(P, c, v);
    const cd = myCd(P, PRP.st);
    const face = `<span class="prp-face"><span class="prp-orn"></span><span class="prp-dir">${c.up ? 'Higher wins' : 'Lower wins'}</span><span class="prp-t">${esc(c.t)}</span><span class="prp-n">${esc(c.n)}</span><span class="prp-v num">${num(v)}</span>${pl ? `<span class="prp-pl">${esc(pl)}</span>` : ''}${def && !o.down ? '<span class="prp-tag">Your defence</span>' : ''}<span class="prp-sheen"></span></span>`;
    const label = o.down ? 'A card, face down' : `${c.t}: ${c.up ? 'the higher number wins' : 'the lower number wins'}. ${S.nation.name}: ${num(v)}${pl ? ', ' + pl : ''}${def ? '. In your defence hand' : ''}`;
    return `<button type="button" class="prp-card prp-k-${c.kind}${faceCls(P, cd)}${on ? ' on' : ''}${def && !o.down ? ' def' : ''}" data-prp="pick" data-i="${i}" aria-pressed="${on}" aria-label="${esc(label)}" style="--prp-d:${i}"${o.dis ? ' disabled' : ''}><span class="prp-in">${face}<span class="prp-back">${backOf(P, cd, S.nation.name)}</span></span></button>`;
  }
  function handHtml(P, st, open) {
    const hand = Array.isArray(st.hand) ? st.hand : [], def = st.def && Array.isArray(st.def.p) ? st.def.p : [];
    const down = !open && !PRP.peek, now = Date.now();
    if (open && PRP.dealt !== st.w) { PRP.dealt = st.w; PRP.dealtAt = now; }
    const dealing = open && now - PRP.dealtAt < 2200 && !PRP.pick.length && !reduced(); /* dealt once: a pick does not deal again */
    const cards = hand.map((id, i) => cardHtml(P, id, i, { def, down, dis: !open || !!PRP.busy })).join('');
    const cls = `prp-hand${down ? ' prp-down' : ''}${dealing || (!open && PRP.peek && now - PRP.peekAt < 2200) ? ' prp-deal' : ''}`;
    return `<div class="${cls}" role="group" aria-label="This week’s hand">${cards}</div>`;
  }
  function actsHtml(P, st) {
    const hand = st.hand || [], n = PRP.pick.length, me = st.me || {}, tickets = Math.max(0, +me.tickets || 0);
    const t = i => esc((P.ppCard(hand[i]) || {}).t || '');
    const say = n === P.PP.PICKS ? `Play with <b>${t(PRP.pick[0])}</b> and <b>${t(PRP.pick[1])}</b>?` : n === 1 ? `<b>${t(PRP.pick[0])}</b> and one more card.` : `Pick the two cards you think ${esc(S.nation.name)} wins with.`;
    const def = st.def && Array.isArray(st.def.p) && st.def.p.length === 2 ? st.def : null;
    const ok = n === P.PP.PICKS && !PRP.busy;
    return `<div class="prp-acts"><p class="prp-say" aria-live="polite">${say}</p>
      <div class="prp-btns"><button type="button" class="btn" id="prp-play" data-prp="play"${ok && tickets ? '' : ' disabled'}>${PRP.busy === 'play' ? 'Finding a nation…' : 'Play'}</button>
      <button type="button" class="btn ghost" id="prp-defend" data-prp="defend"${ok ? '' : ' disabled'}>${PRP.busy === 'defend' ? 'Saving…' : 'Defend with these'}</button></div>
      ${tickets ? '' : '<p class="hint prp-out-of">You have played your ten ranked matches today. More at 00:00 UTC; your defence hand still plays.</p>'}
      ${def ? `<p class="hint prp-defnote">Your defence hand: <b>${t(def.p[0])}</b> and <b>${t(def.p[1])}</b>${def.auto ? ', chosen for you: your two strongest cards this week. Pick two and press Defend with these to choose your own.' : '. It plays for you while you are away.'}</p>` : ''}</div>`;
  }
  function matchInner() {
    const P = core(), m = PRP.match; if (!P || !m) return '';
    const mine = PRP.mine === 'b' ? 'b' : 'a', them = mine === 'a' ? 'b' : 'a';
    const Me = m[mine.toUpperCase()] || {}, Th = m[them.toUpperCase()] || {}, cards = Array.isArray(m.c) ? m.c : [];
    const shown = cards.slice(0, PRP.show), fin = PRP.show >= cards.length && !PRP.tick;
    let a = 0, b = 0; for (const c of shown) { if (c.w === mine) a++; else if (c.w === them) b++; }
    const res = m.win === mine ? 'w' : m.win === them ? 'l' : 'd';
    const side = (x, isMe, won) => {
      const s = +x.s || 0, after = s + (+x.d || 0);
      return `<div class="prp-side${isMe ? ' me' : ''}${fin && won ? ' win' : ''}">${miniOf(P, x.cd, x.nm || '')}
        <span class="prp-fl">${sideFlag(x) || '<span class="prp-fl0" aria-hidden="true"></span>'}</span>
        <b class="prp-nm">${esc(x.nm || 'A nation')}</b>
        <span class="prp-rg">${x.npc ? 'A computer nation, ' : ''}${esc(regName(x.rg))}</span>
        ${groupBadge(P, fin ? after : s, true, fin ? x.gn : '')}
        ${fin && won ? sealOf(P, x.cd) : ''}</div>`;
    };
    const byLabel = by => by === 'ab' ? 'Face-off' : by === 'lot' ? 'The Lot' : by === 'sd' ? 'Sudden death' : by === mine ? 'Your pick' : 'Their pick';
    const rows = shown.map((x, i) => {
      const c = P.ppCard(x.c) || { t: x.c, n: '', up: true, kind: 'stance' }, isNew = !!PRP.tick && i === shown.length - 1;
      const vm = mine === 'a' ? x.va : x.vb, vt = mine === 'a' ? x.vb : x.va;
      const val = (v, won, cd) => `<span class="prp-val${won ? ' won' : ''}"><span class="prp-num num" data-to="${num(v)}">${isNew ? '0.0' : num(v)}</span>${won ? sealOf(P, cd) : ''}</span>`;
      return `<li class="prp-pc prp-k-${c.kind}${isNew ? ' new' : ''}"><span class="prp-by">${byLabel(x.by)}</span>
        <span class="prp-ct"><span class="prp-t">${esc(c.t)}</span><span class="prp-n">${esc(c.n)} · ${c.up ? 'higher wins' : 'lower wins'}</span></span>
        <span class="prp-vals">${val(vm, x.w === mine, Me.cd)}${val(vt, x.w === them, Th.cd)}</span>
        <span class="prp-cw">${x.w === mine ? 'Yours' : x.w === them ? 'Theirs' : 'Level: nobody'}</span></li>`;
    }).join('');
    const d = +Me.d || 0, gn = Me.gn || P.ppGroup((+Me.s || 0) + d).name;
    const out = fin ? `<div class="prp-res prp-${res}" role="status">
        <p class="prp-res-h">${res === 'w' ? `${esc(Me.nm || S.nation.name)} wins` : res === 'l' ? `${esc(Th.nm || 'They')} win${Th.nm ? 's' : ''}` : 'A draw'}</p>
        <p><b class="num">${signed(d)}</b> Seals · ${esc(gn)}</p>
        ${Me.up ? `<p class="prp-up">Promoted to ${esc(gn)}</p>` : ''}
        ${PRP.newTop && mine === 'a' && !PRP.past ? `<p class="prp-unl">New in the Card Studio: <b>${P.ppUnlocksAt(PRP.newTop).length} pieces</b> for reaching ${esc(P.PP_GROUP_NAME[P.PP_GROUPS[PRP.newTop]])}. <button type="button" class="btn small" data-prp="studio">Open the Card Studio</button></p>` : ''}
        <p class="prp-motto2"><i lang="la">Par pari refertur</i></p></div>` : '';
    const tickets = PRP.st && PRP.st.me ? +PRP.st.me.tickets || 0 : 0;
    const btns = fin
      ? `<button type="button" class="btn ghost" data-prp="close">Back to the hand</button>${mine === 'a' && PRP.pick.length === 2 && tickets && !PRP.past ? '<button type="button" class="btn" data-prp="again">Play again with these</button>' : ''}`
      : '<button type="button" class="btn ghost small" data-prp="skip">Skip</button>';
    return `<div class="prp-vs">${side(Me, true, res === 'w')}<span class="prp-x" aria-hidden="true">vs</span>${side(Th, false, res === 'l')}</div>
      <p class="prp-score" aria-label="${a} to ${b}"><span class="num">${a}</span><span class="prp-dash">–</span><span class="num">${b}</span></p>
      <div class="prp-cols" aria-hidden="true"><span>You</span><span>Them</span></div>
      <ol class="prp-play">${rows}</ol>${out}<div class="prp-btns">${btns}</div>`;
  }
  function listHtml(st) {
    const ms = Array.isArray(st.matches) ? st.matches : [];
    if (!ms.length) return `<section class="prp-list" aria-label="Your matches"><h2 class="lbl-h">Your matches</h2><p class="hint">No matches yet. Every match you play, and every one played against your defence hand, is listed here.</p></section>`;
    const rows = ms.map(m => {
      const th = m.them || {}, nm = `<b>${esc(th.nm || 'A nation')}</b>`, sc = Array.isArray(m.sc) ? m.sc : [0, 0], d = +m.d || 0;
      const what = m.role === 'b'
        ? `Defended against ${nm}: ${m.res === 'w' ? 'held' : m.res === 'l' ? 'lost' : 'a draw'}`
        : m.res === 'w' ? `You beat ${nm}` : m.res === 'l' ? `${nm} beat you` : `You drew with ${nm}`;
      return `<li class="prp-m prp-${m.res === 'w' ? 'w' : m.res === 'l' ? 'l' : 'd'}${m.seen === false ? ' new' : ''}">
        ${m.seen === false ? '<span class="prp-newtag">New</span>' : ''}
        <span class="prp-mw">${what} <span class="prp-mr">${th.npc ? 'a computer nation, ' : ''}${esc(regName(th.rg))}</span></span>
        <span class="prp-msc num">${+sc[0] || 0}–${+sc[1] || 0}</span>
        <span class="prp-md num${d > 0 ? ' up' : d < 0 ? ' down' : ''}">${signed(d)}${m.up ? ' ▲' : ''}</span>
        <span class="prp-mt">${esc(rel(+m.t || Date.now()))}</span>
        <button type="button" class="btn ghost small" data-prp="see" data-id="${esc(m.id || '')}" data-r="${m.role === 'b' ? 'b' : 'a'}">See the cards</button></li>`;
    }).join('');
    /* shown: the server is told once a visit, and the marks stay until the page is next loaded */
    if (st.unseen > 0 && !PRP.seen) { PRP.seen = true; cbCall({ op: 'ppSeen' }).then(() => { if (PRP.st) PRP.st.unseen = 0; }, () => { PRP.seen = false; }); }
    return `<section class="prp-list" aria-label="Your matches"><h2 class="lbl-h">Your matches</h2><ol class="prp-ms">${rows}</ol></section>`;
  }
  function howHtml(P) {
    return `<details class="prp-how"${PRP.how ? ' open' : ''}><summary data-prp="how">How it works</summary>
      <ol>
        <li>Every week has one hand of five cards, the same for every nation in every region. Each card is one of your stats: on a <b>Most</b> card the higher number wins, on a <b>Least</b> card the lower. A gold edge is a good thing to win, a red edge a bad thing, a purple edge a stance.</li>
        <li>Pick the two cards you think your nation wins with, and press Play. You meet a nation of your own group from any region: never one of your own alliance, and never the same one twice in a day.</li>
        <li>Their two cards are their defence hand. The Lot draws one more card from the rest. Each card is a point for the better number; level after that, the Lot turns more cards until one nation leads.</li>
        <li>A win earns Seals (more against a nation above you), a loss costs some. Everyone starts in Paper III and climbs through ${P.PP_GROUPS.slice(1, -1).map(k => P.PP_GROUP_NAME[k]).join(', ')} to Porphyry. For three matches after you move up, a loss cannot take you back down.</li>
        <li>Par Pari opened with a preseason, and Season I starts on ${esc(utcDay(P.PP.S1))}. From then on a season lasts a month, and when one starts every nation is placed again by the group it ended the last one in: ${placeRule(P)}.</li>
        <li>While you are away your defence hand plays for you, and a defence lost costs only half. You can play ${P.PP.TICKETS} ranked matches a day (UTC), and every result is shown in the Par Pari chat.</li>
        <li>From ${esc(P.PP_GROUP_NAME[P.PP_GROUPS[P.PP_STUDIO_AT]])} on, design your own cards in the <b>Card Studio</b>: the back, its colours and emblem, the frame, your seal and a finish. Every group you reach unlocks more and better pieces, and they stay yours: a new season never takes them back. Every nation you meet sees your design.</li>
      </ol></details>`;
  }
  function view() {
    const P = core();
    if (!P) return '';
    words(P);
    const st = PRP.st, open = !!(st && st.open);
    const eyebrow = st && open ? (+st.season > 0 ? `Season ${roman(st.season)}` : 'Preseason') + ' · every region together' : 'Every region together';
    const head = `<header class="vh prp-head"><p class="eyebrow">${esc(eyebrow)}</p><h1>Par Pari</h1><p class="prp-motto"><i lang="la">Par pari refertur</i> · like for like</p>
      <p>Lay the two stats you think your nation wins with against a nation of your own group, from any region. The Lot draws one more card, and the better number takes each card.</p></header>`;
    if (!S.nation || S.nation.npc) return head + '<div class="empty"><p class="empty-h">Found a nation first</p><p>Par Pari is played by nations.</p></div>';
    if (obs()) return head + '<div class="empty"><p class="empty-h">Par Pari is played from home</p><p>Go back to your own region to play.</p></div>';
    if (!S.db) return head + '<div class="empty"><p class="empty-h">Par Pari needs a connection</p><p>Every match is decided on the server. Reconnect to play.</p></div>';
    load(false);
    if (!st) return head + (PRP.err ? `<div class="info" role="alert">${esc(PRP.err)} <button type="button" class="btn ghost small" data-prp="reload">Try again</button></div>` : '<p class="hint prp-loading" role="status">Dealing the cards…</p>');
    const msg = PRP.msg ? `<div class="info prp-msg" role="alert">${esc(PRP.msg)}</div>` : '';
    if (!open) {
      const opens = `${utcDay(+st.start || P.PP.START)} at 00:00 UTC`;
      return head + `<section class="prp-soon"><div class="prp-soon-back prp-fx-${(myCd(P, st) || {}).x || 'matte'}" aria-hidden="true">${backOf(P, myCd(P, st), S.nation.name)}</div><div><h2>Par Pari opens on ${esc(opens)}</h2>
          <p>Every nation starts in Paper III. The first week’s hand is dealt below, face down: look now, and come back on the day to play it.</p>
          <button type="button" class="btn ghost small" data-prp="peek" aria-pressed="${!!PRP.peek}">${PRP.peek ? 'Turn them back' : 'Show the first hand'}</button></div></section>
        ${handHtml(P, st, false)}${howHtml(P)}`;
    }
    const body = PRP.studio && !PRP.match ? studioHtml(P, st) : PRP.match
      ? `<section class="prp-match" id="prp-match" aria-label="The match" aria-live="polite">${matchInner()}</section>`
      : `<section class="prp-week" aria-label="This week’s hand"><h2 class="lbl-h">This week’s hand <span class="prp-wk">until ${esc(utcDay(+st.next || 0))}, 00:00 UTC</span></h2>${handHtml(P, st, true)}${actsHtml(P, st)}</section>`;
    return head + seasonHtml(P, st) + mePanel(P, st) + msg + body + listHtml(st) + howHtml(P);
  }

  /* ── the page's buttons (data-prp; 2026-12-20-par-pari.js sends them here) ── */
  function on(e, el) {
    if (e.type !== 'click') return;
    const P = core(), k = el.dataset.prp;
    if (k === 'how') { if (e.preventDefault) e.preventDefault(); PRP.how = !PRP.how; render(); return; }
    if (!P) return;
    if (k === 'pick') {
      if (!PRP.st || !PRP.st.open || PRP.busy || PRP.match) return;
      const i = Number(el.dataset.i); if (!Number.isInteger(i) || i < 0 || i >= P.PP.HAND) return;
      const at = PRP.pick.indexOf(i);
      if (at >= 0) PRP.pick.splice(at, 1); else { PRP.pick.push(i); while (PRP.pick.length > P.PP.PICKS) PRP.pick.shift(); }
      PRP.msg = ''; render(); return;
    }
    if (k === 'play' || k === 'again') { if (k === 'again') { PRP.match = null; PRP.past = ''; } play(); return; }
    if (k === 'defend') { defend(); return; }
    if (k === 'skip') { skip(); return; }
    if (k === 'close') { if (PRP.tick) clearTimeout(PRP.tick); PRP.tick = 0; PRP.match = null; PRP.past = ''; PRP.newTop = 0; render(); return; }
    if (k === 'studio') { if (PRP.match) { if (PRP.tick) clearTimeout(PRP.tick); PRP.tick = 0; PRP.match = null; PRP.past = ''; PRP.newTop = 0; PRP.studio = true; } else PRP.studio = !PRP.studio; PRP.msg = ''; render(); try { window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); } catch (e2) {} return; }
    if (k === 'cd') {
      const kind = el.dataset.k, id = el.dataset.v;
      if (!Object.prototype.hasOwnProperty.call(P.PP_STUDIO, kind) || !P.PP_STUDIO[kind].some(p => p.id === id)) return;
      PRP.cdd = { ...(PRP.cdd || {}), [kind]: id }; PRP.msg = ''; render(); return;
    }
    if (k === 'cd-reset') { PRP.cdd = { ...P.PP_CD0 }; PRP.msg = ''; render(); return; }
    if (k === 'cd-save') { saveCd(); return; }
    if (k === 'see') { PRP.past = el.dataset.id || ''; see(el.dataset.id || '', el.dataset.r); return; }
    if (k === 'reload') { PRP.err = ''; load(true); render(); return; }
    if (k === 'peek') { PRP.peek = !PRP.peek; PRP.peekAt = Date.now(); render(); }
  }

  return { view, on, load, start, skip, errText };
};
