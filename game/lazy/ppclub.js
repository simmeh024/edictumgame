/* ───────── The Club's rewards for Par Pari: the room they stand in (24 December 2026; a lazy page; docs/par-pari.md › Club rewards at every rank-up) ─────────
   Built as the owner saw it drawn ("Build it as shown"). 2026-12-30-par-pari-club.js lends what this needs (LZ_API.ppclub) and
   game/lazy/pcart.js the drawings; this page only starts once those are here. Four places:
   - the switch on the Rank-up rewards of the Par Pari page, "For everyone" or "Chancery Club" (sw), and the room behind it (room);
   - the Club's half of the rank-up pop-up (half);
   - "See <nation> in gold", the Club's page in the Shop for a nation that is no member (page), and a member's way in (line);
   - what a visitor to a nation's page sees of its rooms (visit).
   A rank is open (yours for good), won (reached, waiting for the Club), next, not reached yet, or shut: a season that is over
   opens no more. The server decides all of it; here it is only shown. Nothing here is sold but looks, every gold button has
   the price beside it, and a player who does not want the Club in the pop-up can put it away there. */
(window.EdictumLazy || (window.EdictumLazy = {})).ppclub = function (G) {
  'use strict';
  const { S, PRP, SHOP, esc, RUNGS } = G;
  const F = G.fit, M = () => G.art(), K = M().kit, { Z, P, C, RC, T, TF, at, star, flame, LN, q } = K, GO = K.G;
  /* the last rank; the rewards of a season (N) and those of its ranks up to r (upTo) */
  const TOP = RUNGS[0].length, upTo = (k, r) => RUNGS[k].slice(0, r).filter(a => a.length).length, N = upTo(0, TOP), DIV = 100, SN = ['Preseason', 'Season I', 'Season II'], SAY = ['the preseason', 'Season I', 'Season II'], FROM = ['', '28 January', '28 February'];
  const NUM = 'none one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one'.split(' '), wd = n => NUM[n] || String(n), cap = s => s[0].toUpperCase() + s.slice(1);
  const less = () => { try { return document.documentElement.getAttribute('data-motion') === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const nm = () => String(S.nation && S.nation.name || 'your nation'), short = s => String(s).length > 16 ? 'Your nation' : String(s);

  /* ── what this device remembers: which ranks it has shown open, and whether the pop-up leaves the Club out ── */
  const KEY = 'edictum.pcl', mem0 = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
  const keepIt = o => { try { localStorage.setItem(KEY, JSON.stringify({ ...mem0(), ...o })); } catch (e) { /* a private window: only for this visit */ } };
  const me = () => String(S.nation && S.nation.seed || S.nation && S.nation.name || ''), seenOf = () => { const s = mem0().seen; return s && s.w === me() && Array.isArray(s.v) ? s.g ? s.v : s.v.map(x => x > 14 ? x + 3 : x) : null; }; /* g: kept since Lapis came, which put three ranks under Gold's */

  /* ── where the nation stands ── */
  const runs = () => { const d = SHOP.doc; return d && Array.isArray(d.cr) ? d.cr : null; };
  /* a member whose rewards open: not one whose free days only show the Club. While the account was not looked at since the
     rewards came (no cr yet) a member counts as one, and keep() asks */
  const real = () => { const r = runs(), t = G.now(); return G.member() && (!r || r.some(x => x && x.s <= t && t < x.e)); };
  const sells = () => !SHOP.cfg || SHOP.cfg.on && G.sells('vip');
  /* the Season Pass (2026-12-31-season-pass.js) opens a season's rewards as a membership does; wants: it can be bought, and would add something */
  const pass = G.pass || { on: () => false, wants: () => false, holds: () => false, since: () => 0, price: () => '' };
  const passBtn = (k, label, cls) => `<button type="button" class="${cls || 'crm-link'}" data-act="ssp-open" data-k="${k}">${label}</button>`;
  const seals = () => { const m = PRP.after || PRP.st && PRP.st.me; return Math.max(0, Math.floor(+(m && m.s) || 0)); };
  function at0(k) {
    const now = G.season(), rc = PRP.st && PRP.st.me && Array.isArray(PRP.st.me.rc) ? PRP.st.me.rc : [], open = Math.max(G.open()[k] || 0, G.ranksOf(rc)[k] || 0), have = Math.max(G.ranks()[k] || 0, open), n = upTo(k, open);
    return { k, open, have, n, won: upTo(k, have), more: upTo(k, have) - n, over: k < now, soon: k > now, on: k === now, club: real() || pass.holds(k), pass: !real() && pass.holds(k), trial: G.member() && !real() && !pass.holds(k) };
  }
  const st = (r, c) => r <= c.open ? 'got' : r <= c.have ? c.over ? 'shut' : c.club ? 'turn' : 'wait' : c.on && upTo(c.k, r) === c.won + 1 ? 'next' : c.over ? 'miss' : 'not';
  const toGo = r => { const n = r * DIV - seals(); return n > 0 ? `${n} Seals to go` : 'With your next match'; };

  /* ── the pieces of a season in one row, Porphyry's four at the end (i, 1 to 21; r is the rank), each with its picture for a nation ── */
  const ix = () => M().index(RUNGS.map(a => ({ at: a })));
  const rows = [];
  const all = k => rows[k] || (rows[k] = RUNGS[k].flatMap((ids, i) => (!ids.length ? [] : i < TOP - 1 ? [ids[0]] : [...ids, 'mark' + k]).map((id, j) => { const x = ix().get(id); return { id, i: upTo(k, i + 1) + j, r: i + 1, name: x.name, kind: x.kind, line: x.line || '', draw: x.draw }; })));
  const PIC = new Map();
  const whoKey = n => JSON.stringify([n.name, n.flag, n.rpt && n.rpt.l || 0, n.seed, G.full(n)]);
  /* the drawings are heavy and the page is drawn often: a nation's are kept until its name, flag or leader changes (full: every part of the leader's portrait is here) */
  function kept(n, key, make) { const w = whoKey(n); let m = PIC.get(w); if (!m) { if (PIC.size > 2) PIC.clear(); PIC.set(w, m = new Map()); } if (!m.has(key)) m.set(key, make()); return m.get(key); }
  const picOf = (x, n, on) => kept(n || S.nation, x.id + (on ? '!' + on : ''), () => M().show(x, G.who(n || S.nation))); /* on: the one in the light, a copy with names of its own in the drawing */

  /* ── the room's furniture ── */
  const KN = Z.key(6, 16, 62, 13);
  const lockD = `<path d="M14,22V14a10,10 0 0 1 20,0V22" fill="none" stroke="${LN}" stroke-width="8"/><path d="M14,22V14a10,10 0 0 1 20,0V22" fill="none" stroke="#cfd7e0" stroke-width="5"/><rect x="6" y="20" width="36" height="28" rx="6" fill="#e3b550" stroke="${LN}" stroke-width="2"/><path d="M9,23H39" stroke="#fff0b4" stroke-width="2" stroke-linecap="round"/><path d="M24,28a4,4 0 0 1 2.2,7.4L27.6,42H20.4L21.8,35.4A4,4 0 0 1 24,28Z" fill="${LN}"/>`;
  const LOCK = `<svg class="crm-lock" viewBox="0 0 48 52" aria-hidden="true">${lockD}</svg>`;
  const GLASS = `<svg class="crm-case" viewBox="0 0 400 300" aria-hidden="true">${K.own(`<path d="M14,292V60Q14,12 62,12H338Q386,12 386,60V292Z" fill="#cfe6ff" fill-opacity=".09" stroke="${GO}" stroke-width="6"/><path d="M40,280L150,20H212L92,280ZM240,280L330,66V130L268,280Z" fill="#fff" fill-opacity=".1"/><path d="M26,280V62Q26,24 64,24H200" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/><path d="M8,292H392" stroke="${GO}" stroke-width="12" stroke-linecap="round"/>`)}<g transform="translate(163,226) scale(1.55)">${lockD}</g></svg>`;
  const lamp = lit => `<svg class="crm-lamp${lit ? ' lit' : ''}" viewBox="0 0 40 46" aria-hidden="true">${lit ? K.own('<circle cx="20" cy="22" r="19" fill="url(#cRg)"/>') : ''}<path d="M20,0V14" stroke="#c8922c" stroke-width="1.4"/><path d="M8,30Q20,20 32,30Q30,40 20,41Q10,40 8,30Z" fill="${lit ? '#e3b550' : '#5b4320'}" stroke="${LN}" stroke-width="1"/><path d="M20,14L10,29M20,14L30,29" stroke="#c8922c" stroke-width="1"/>${lit ? flame(20, 30, 1, 1) : '<path d="M20,29q-3,-5 0,-9t0,-7" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1.3"/>'}</svg>`;
  const LAMPS = [lamp(false), lamp(true)], VEL = M().SETS.map(s => s.velvet), HALL = {}, PED = [];
  const LX = [87, 221, 355, 489, 623, 757], BOWL = x => `M${x - 37},112Q${x - 19},98 ${x - 1},112Q${x - 4},126 ${x - 19},127Q${x - 34},126 ${x - 37},112Z`;
  /* the hall behind the stage, 800 by 380: helmets and shields, purple columns under gold stars, or white columns and the small temples */
  function hall(k, lit) {
    const key = k + (lit ? '+' : '-'); if (HALL[key]) return HALL[key];
    const [v0, v1, v2] = VEL[k], gold = '#c8922c'; let w = RC(0, 0, 800, 300, 0, v1) + '<rect width="800" height="300" fill="url(#cRf)"/>';
    for (let i = 0; i < 6; i++) {
      const x = 20 + i * 134; w += P(`M${x},300V128a48,48 0 0 1 96,0V300Z`, v2, gold, 1.6, 'stroke-opacity=".55"') + P(`M${x + 8},300V130a40,40 0 0 1 80,0V300Z`, 'none', gold, .7, 'stroke-opacity=".35"');
      if (k === 0) w += `<g opacity="${lit ? 1 : .42}">${i % 2 ? at(x + 48, 210, 1, C(0, 0, 25, GO, LN, 1.4) + C(0, 0, 18, 'none', LN, 1) + C(0, 0, 6, 'url(#gRu)', LN, 1)) : at(x + 14, 176, .66, K.helmet(GO, LN))}</g>`;
      if (k === 1) w += RC(x + 101, 84, 27, 216, 0, '#5a2356', gold, 1) + RC(x + 97, 76, 35, 12, 1, GO, LN, .8) + RC(x + 97, 288, 35, 12, 1, GO, LN, .8) + P(`M${x + 108},92V286M${x + 114},92V286M${x + 121},92V286`, 'none', '#ffffff26', 1.4);
      if (k === 2) w += RC(x + 101, 84, 27, 216, 0, 'url(#cIv)', '#7a6a4a', 1) + RC(x + 97, 76, 35, 12, 1, GO, LN, .8) + P(`M${x + 108},92V298M${x + 114},92V298M${x + 121},92V298`, 'none', '#0003', 1.4) + `<g opacity="${lit ? .95 : .4}">${at(x + 24, 200, .5, Z.temple('#f1e6c6', '#17357f', '#c8922c', '#17357f'))}</g>`;
    }
    w += RC(0, 0, 800, 58, 0, v2) + P(KN, 'none', gold, 2, 'stroke-opacity=".9"') + P('M0,58H800M0,6H800', 'none', GO, 3);
    if (k === 1) w += Array.from({ length: 13 }, (_, i) => star(30 + i * 62, 70, 7, i, '#ffe08a')).join('');
    w += LX.map((x, i) => lit ? `<circle cx="${x - 19}" cy="112" r="92" fill="url(#cRg)"/>${P(`M${x - 19},58V92`, 'none', gold, 2)}${P(BOWL(x), GO, LN, 1)}${flame(x - 19, 110, 1.5, i)}` : P(`M${x - 19},58V92`, 'none', '#6b5020', 2) + P(BOWL(x), '#4a3718', LN, 1)).join('');
    w += RC(0, 300, 800, 80, 0, v2) + P('M0,300H800', 'none', gold, 2.4) + P('M0,300H800V380H0Z', `${v0}66`) + P('M-40,380L180,300M160,380L290,300M640,380L510,300M840,380L620,300M400,380V300', 'none', gold, 1, 'stroke-opacity=".3"');
    if (!lit) w += '<rect width="800" height="380" fill="#050203" fill-opacity=".38"/>';
    return HALL[key] = `<svg class="crm-hall" viewBox="0 0 800 380" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${K.own(w)}</svg>`;
  }
  const ped = k => PED[k] || (PED[k] = `<svg class="crm-ped" viewBox="0 0 300 96" aria-hidden="true">${K.own(`<ellipse cx="150" cy="86" rx="140" ry="9" fill="#000" fill-opacity=".5"/><path d="M50,20H250L240,84H60Z" fill="${VEL[k][0]}" stroke="${LN}" stroke-width="2"/><path d="M60,28H240L238,40H62ZM60,72H240L241,86H59Z" fill="${GO}" stroke="${LN}" stroke-width="1.2"/><ellipse cx="150" cy="18" rx="112" ry="13" fill="${GO}" stroke="${LN}" stroke-width="2"/><ellipse cx="150" cy="15" rx="100" ry="9.6" fill="${VEL[k][0]}" stroke="${LN}" stroke-width="1"/><path d="M64,50H236M65,58H235" stroke="#ffe08a" stroke-opacity=".5" stroke-width="1.2"/>`)}</svg>`);
  const BEAM = `<svg class="crm-beam" viewBox="0 0 300 300" preserveAspectRatio="none" aria-hidden="true">${K.own('<path d="M118,0H182L290,300H10Z" fill="url(#cRb)"/>')}</svg>`;
  /* the Club's own seal */
  const SEAL = `<svg class="crm-seal" viewBox="0 0 24 24" aria-hidden="true">${K.own(`<g fill="url(#cSm)">${Array.from({ length: 16 }, (_, i) => `<circle cx="${q(12 + 9.4 * Math.cos(i * Math.PI / 8))}" cy="${q(12 + 9.4 * Math.sin(i * Math.PI / 8))}" r="2.3"/>`).join('')}<circle cx="12" cy="12" r="9.4"/></g>`)}<circle cx="12" cy="12" r="7.2" fill="none" stroke="#ffe3dc" stroke-opacity=".5" stroke-width=".7"/><path d="M9.6,17C10.2,13.2 12,9.8 15.6,6.8C15.2,10.2 13.4,13.4 10.4,16Z" fill="#ffe3dc" fill-opacity=".88"/><path d="M9.6,17L13.4,10.4" stroke="#d4566c" stroke-width=".5"/></svg>`;

  /* ── buttons: on the Par Pari page they go through its own (data-prp, on() below), elsewhere through the game's (pcl-…) ── */
  const B = (cls, a, v, label, x) => `<button type="button" class="${cls}" data-prp="club" data-k="${a}"${v === '' ? '' : ` data-v="${esc(v)}"`}${x || ''}>${label}</button>`;
  const toClub = (label, cls) => `<button type="button" class="${cls || 'crm-gold'}" data-act="pcl-club">${label}</button>`;
  const price = () => { const p = G.price('vip'); return p ? `${esc(p)} a month` : ''; };
  const itThem = n => n === 1 ? 'it' : 'them', nWon = n => n === 1 ? 'one' : wd(n);

  /* one piece in the light, behind glass while it waits for the Club */
  const stage = (k, pic, o) => `<div class="crm-stage">${hall(k, o.lit)}${BEAM}<div class="crm-show${o.locked ? ' locked' : ''}">${ped(k)}<div class="crm-piece${o.own ? ' own' : ''}">${pic}</div>${o.locked ? GLASS : ''}</div>${o.text || ''}</div>`;
  const CHIP = { got: () => '✓ Yours for good', turn: () => 'Unlocking now', wait: () => `${LOCK} Won, not unlocked yet`, next: x => `Next: ${toGo(x.r)}`, shut: () => 'Not unlocked in time', miss: () => 'Not reached', not: x => `At ${esc(G.rank(x.r))}` };
  function about(x, s) {
    const mark = x.id.startsWith('mark'), own = PRP.co === x.id;
    const btn = mark ? '' : s === 'got' ? B('crm-ghost', 'wear', x.id, `Put it on ${esc(nm())}`) : s === 'shut' || s === 'miss' ? '' : B('crm-ghost', 'see', x.id, own ? 'Back to the pedestal' : `See it on ${esc(nm())}`);
    return `<p class="crm-chip ${s}">${CHIP[s](x)}</p><h3>${esc(x.name)}</h3><p>${x.r >= TOP ? 'Porphyry, the top rank. ' : ''}${esc(x.line || cap(x.kind) + '.')}</p>${btn}`;
  }
  const SMALL = { got: () => '✓ yours', turn: () => 'Unlocking', wait: () => 'Locked', next: x => toGo(x.r), shut: () => 'Not unlocked', miss: () => '', not: () => '' };
  const niche = (x, c, sel, from) => { const s = st(x.r, c), sm = SMALL[s](x);
    return `<li class="crm-n ${s}${sel ? ' sel' : ''}${s === 'got' && from >= 0 && x.r > from ? ' new' : ''}" style="--i:${Math.max(0, x.i - upTo(c.k, Math.max(0, from)))}">${B('crm-nb', 'pick', x.i, `<span class="crm-arch">${picOf(x)}${s === 'wait' ? `<i class="crm-w">${LOCK}</i>` : ''}</span><span class="crm-plate">${esc(G.rank(x.r))}</span><b>${esc(x.name)}</b><small>${esc(cap(x.kind))}</small><em>${esc(sm)}</em>`, ` aria-pressed="${sel}" aria-label="${esc(`${G.rank(x.r)}: ${x.name}, ${x.kind}${sm ? '. ' + sm.replace('✓ y', 'Y') : ''}`)}"`)}</li>`; };
  const GPS = Array.from({ length: TOP / 3 }, (_, i) => G.rank(i * 3).split(' ')[0]);
  function shelves(c, sel, from) {
    const L = all(c.k), bay = (g, i) => { const on = i * 3 <= c.open && c.open > 0; return `<section class="crm-bay${on ? ' lit' : ''}">${LAMPS[+on]}<h4>${g}</h4>${LAMPS[+on]}<ul>${i ? '' : `<li class="crm-start"><b>${esc(G.rank(0))}</b><span>Where every nation starts</span></li>`}${L.filter(x => x.r < TOP && Math.floor(x.r / 3) === i).map(x => niche(x, c, sel === x.i, from)).join('')}</ul></section>`; };
    return `<div class="crm-bays">${GPS.map(bay).join('')}</div><section class="crm-bay crm-apse${c.open >= TOP ? ' lit' : ''}"><h4>Porphyry</h4><p>The top rank opens the end of the hall: four rewards at once.</p><ul>${L.filter(x => x.r === TOP).map(x => niche(x, c, sel === x.i, from)).join('')}</ul></section>`;
  }

  /* ── the switch ── */
  function sw(k, club, mine, of) {
    const c = at0(k), y = c.n ? `${c.n} of ${N} yours` : '', w = c.more && !c.over && !c.club ? `<strong>${c.more} to unlock</strong>` : c.club && c.more && !c.over ? 'Unlocking now' : y || (c.over ? 'Season over' : `${N} more rewards`);
    return `<div class="crm crm-sw" role="group" aria-label="Which rewards to show">${B(club ? '' : 'on', 'side', 0, `<span><b>For everyone</b><small>${mine} of ${of} yours</small></span>`, ` aria-pressed="${!club}"`)}${B('c' + (club ? ' on' : ''), 'side', 1, `${SEAL}<span><b>Chancery Club</b><small>${w}</small></span>`, ` aria-pressed="${!!club}"`)}</div>`;
  }

  /* ── the room ── */
  /* what this device has not shown open yet is lit now, lamp by lamp; and a nation that has just joined is welcomed */
  function news(c) {
    const now = Date.now(); if (PRP.pf && PRP.pf.w === me() && PRP.pf.k === c.k && now < PRP.pf.t && PRP.pf.o === c.open) return PRP.pf;
    const s = seenOf(), was = s ? Math.floor(+s[c.k] || 0) : 0; if (c.open <= was) return null;
    const r = runs(), t = G.now(), joined = !!r && r.some(x => x && x.s <= t && t < x.e && t - x.s < 3 * 864e5) || c.pass && t - pass.since(c.k) < 3 * 864e5;
    const v = [0, 1, 2].map(i => i === c.k ? c.open : s ? Math.floor(+s[i] || 0) : 0); keepIt({ seen: { w: me(), v, g: 1 } });
    return PRP.pf = { w: me(), k: c.k, o: c.open, from: s || joined ? was : c.open, joined: joined && c.open > was, t: now + 6e5, a: now };
  }
  function box(c, f) {
    const W = c.more, p = price(), sale = sells(), y = c.n ? `${c.n === 1 ? 'The one' : `The ${wd(c.n)}`} you unlocked ${c.n === 1 ? 'is' : 'are'} yours for good.` : '';
    if (c.club && !c.over) {
      const dress = c.n ? `Dress ${esc(nm())} in ${c.n === 1 ? 'it' : `all ${wd(c.n)}`}` : '';
      if (f && f.joined) return `<div class="crm-hello"><h3>${c.pass ? 'Your Season Pass is in.' : 'Welcome to the Club.'} ${c.n === 1 ? 'Your first is' : `All ${wd(c.n)} are`} unlocked.</h3><p>${c.n === 1 ? 'It is' : 'They are'} yours for good, and every rank-up from now on brings one more${c.pass ? ` until the season ends` : ''}.</p>${B('crm-gold', 'dress', c.k, dress)}</div>`;
      return `<div class="crm-hello"><p>${W ? `<b>Your ${W === 1 ? 'reward is' : `${wd(W)} rewards are`} unlocking.</b> It takes a moment.` : c.open ? `<b>${c.n} of ${N} yours.</b> Your room is open to everyone who visits ${esc(nm())}.` : `<b>Your room is ready.</b> ${c.soon ? `From ${FROM[c.k]}, every` : 'Every'} rank-up brings a second reward here.`}</p>${dress ? `<p>${B('crm-link', 'dress', c.k, dress)}</p>` : ''}</div>`;
    }
    if (c.over) return `<div class="crm-call"><h3>${cap(SAY[c.k])} is over</h3><p>${y || 'Its Club rewards'}${y ? ' The others' : ''} can no longer be unlocked.</p>${G.season() < RUNGS.length ? B('crm-ghost', 'season', G.season(), `See ${esc(M().SETS[G.season()].name)}`) : ''}</div>`;
    const buy = (label, big) => sale ? `${toClub(label)}<small>${big && p ? `With the Club, ${p}. ` : p ? `${cap(p)}. ` : ''}Cancel any time.</small>` : '<small>The Club is not on sale at the moment.</small>';
    const only = pass.wants(c.k) ? `<p class="crm-or">Only here for Par Pari? ${passBtn(c.k, W ? `Unlock ${W === 1 ? 'it' : `all ${wd(W)}`} with the Season Pass` : 'See the Season Pass')} <small>${esc(pass.price())} once, for ${SAY[c.k]} alone.</small></p>` : '';
    if (c.trial) return `<div class="crm-call"><h3>${W ? `You have won ${nWon(W)}${c.open ? ' more' : ''}` : 'A second reward at every rank-up'}</h3><p>The free days you have now show the Club, and do not unlock these. With a membership ${W ? `${W === 1 ? 'it unlocks' : `all ${wd(W)} unlock`} at once, and stay${W === 1 ? 's' : ''} yours when you leave` : 'you win all of these as well, and keep them when you leave'}.</p>${buy('See the Club')}${only}</div>`;
    return W ? `<div class="crm-call"><div class="crm-lamps" aria-hidden="true">${LAMPS[0].repeat(Math.min(9, W))}</div><h3>You have won ${nWon(W)}${c.open ? ' more' : ''}. The Club unlocks ${itThem(W)}.</h3><p>Join the Chancery Club and the lamps go on: every reward of the ranks you already reached unlocks at once, and stays yours when you leave.</p>${buy(W === 1 ? 'Unlock it' : `Unlock all ${wd(W)}`, 1)}${only}</div>`
      : `<div class="crm-call"><h3>A second reward at every rank-up</h3><p>${y ? y + ' ' : ''}Members of the Chancery Club win all of these as well${c.soon ? ` from ${FROM[c.k]}` : ''}, and keep them when they leave.</p>${buy('See the Club')}${only}</div>`;
  }
  /* k: the season; n: how many seasons have a tab; mine of of: the free rewards, for the switch */
  function room(k, n, mine, of) {
    const c = at0(k), L = all(k), f = news(c), sel = L.some(x => x.i === PRP.cr) ? PRP.cr : c.won || 3, x = L[sel - 1], s = st(x.r, c), lit = c.open > 0 || c.club && !c.over;
    const own = PRP.co === x.id && s !== 'got' ? G.own(x.id) : '', play = f && f.from >= 0 && f.from < c.open && !less() && Date.now() - f.a < 9000;
    const tabs = n > 1 ? `<div class="crm-tabs" role="group" aria-label="Season">${Array.from({ length: n }, (_, i) => B('', 'season', i, SN[i], ` aria-pressed="${i === k}"`)).join('')}</div>` : '';
    return `<div class="crm crm-k${k}${lit ? ' lit' : ''}${play ? ' fresh' : ''}"${play ? ` style="--p:${((Date.now() - f.a) / 1000).toFixed(1)}s"` : ''}>${stage(k, own || picOf(x, null, 1), { lit, locked: s === 'wait' && !own, own: !!own, text: `<div class="crm-hd"><p>Chancery Club, ${SN[k]}</p><h2>${esc(M().SETS[k].name)}</h2></div>${tabs}<div class="crm-ab" aria-live="polite">${about(x, s)}</div><div class="crm-arrows">${B('', 'step', -1, '‹', ' aria-label="Previous reward"')}${B('', 'step', 1, '›', ' aria-label="Next reward"')}</div>` })}${sw(k, true, mine, of)}${box(c, f)}${c.on && FROM[k + 1] && pass.wants(k + 1) ? `<p class="crm-or crm-next">${cap(SAY[k + 1])} starts on ${FROM[k + 1]}. ${passBtn(k + 1, 'See its Season Pass')}</p>` : ''}${shelves(c, sel, play ? f.from : -1)}
      <p class="crm-ft">Looks only. Club rewards give no Seals, no better cards and no extra matches.${mem0().hide && !c.club ? ` They are hidden from your rank-ups. ${B('crm-link', 'unhide', '', 'Show them there again')}` : ''}</p></div>`;
  }

  /* ── the pop-up's half. list: the ranks it tells of; free: how many free rewards stand beside it. '' for a season that is
     over, or for a player who put it away. cz: this reward and the free one are both in Customise ── */
  const has = (k, r) => !!(RUNGS[k] && RUNGS[k][r - 1] && RUNGS[k][r - 1].length); // does this rank have a Club reward?
  function half(k, r, o) {
    if (!has(k, r)) return null;
    const c = at0(k);
    const s = st(r, c); if (s === 'shut' || s === 'miss' || !c.club && s !== 'got' && (mem0().hide || !sells() && !pass.wants(k))) return null;
    const L = all(k), x = L[upTo(k, r) - 1], got = s === 'got' || s === 'turn', won = r <= c.have, p = price(), many = (o && o.n || 1) > 1, before = Math.max(0, c.more - (many ? o.n : 1));
    const kind = x.id.split('-')[0], cz = got && !['pb', 'px', 'po', 'cm', 'cf', 'cn', 'rp', 'pa'].includes(kind);
    const four = r >= TOP ? ` With it ${got ? 'come' : 'would come'} ${L.slice(N).map(y => esc(y.name)).join(', ').replace(/, ([^,]*)$/, ' and $1')}.` : '';
    const chip = got ? `<p class="crm-chip got">${SEAL} ${many ? `${cap(wd(o.n))} Club rewards` : 'Your Club reward'}</p>` : `<p class="crm-chip wait">${won ? LOCK : SEAL} ${won ? many ? `${cap(wd(o.n))} Club rewards, not unlocked` : 'Club reward, not unlocked' : `Club reward at ${esc(G.rank(r))}`}</p>`;
    const act = got ? s === 'got' ? B('crm-gold', 'wear', x.id, `Put it on ${esc(nm())}`) : '' : won ? `${toClub(many ? `Unlock all ${wd(o.n)} with the Club` : 'Unlock it with the Club')}<small>${c.trial ? 'Your free days show the Club and do not unlock it. ' : before && o && o.fresh ? `Your ${before === 1 ? 'earlier Club reward unlocks' : `${wd(before)} earlier Club rewards unlock`} with it. ` : ''}${p ? `${cap(p)}, cancel any time.` : 'Cancel any time.'}</small>${pass.wants(k) ? passBtn(k, `Or with the Season Pass, ${esc(pass.price())} once`, 'crm-link crm-orb') : ''}`
      : `<button type="button" class="crm-ghost" data-act="pcl-room" data-id="${esc(x.id)}">See the Club’s room</button>`;
    return { got, cz, html: `<div class="crm crm-un crm-k${k}${got ? ' lit' : ''}">${chip}${stage(k, picOf(x, null, 2), { lit: got, locked: won && !got })}<div class="crm-ut"><h3>${esc(x.name)}</h3><p>${esc(cap(x.kind))}.${x.line ? ' ' + esc(x.line) : ''}${four}${many ? ` The other ${o.n === 2 ? 'one stands' : `${wd(o.n - 1)} stand`} in the Club’s room.` : ''}</p>${act}</div></div>${got ? '' : B('crm-link crm-hide', 'hide', '', 'Leave Club rewards out of my rank-ups')}` };
  }

  /* ── the nation today and with the Club: three pictures of 400 by 380, each in two versions ── */
  const inner = s => s.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''), cut = (s, n) => { let d = '', t = inner(s).replace(/^<defs>[^]*?<\/defs>/, m => (d = m, '')); for (let i = 0; i < n; i++) t = t.replace(/^<(path|ellipse)[^>]*\/>/, ''); return d + t; };
  const put = (h, x, y, w) => `<svg x="${x}" y="${y}" width="${w}" height="${w * .75}" viewBox="0 0 120 90" style="overflow:visible">${h}</svg>`;
  const EP = [['MASTER OF', 'THE ARMOURY'], ['OF THE', 'GOLDEN HOUSE'], ['KEEPER OF', 'THE TREASURES']], SANS = 'font-family="Public Sans Variable,Public Sans,sans-serif"';
  function scenes(k, n) {
    const L = all(k), of = r => L[r - 1].draw(), [v0, v1, v2] = VEL[k], gold = '#e3b550', name = String(n.name || ''), who = G.who(n), rank = esc(G.rank(Math.max(at0(k).have, 0))), ep = String(G.epithet(n) || '');
    const say = (x, y, s, t, f, w, o) => `<text x="${x}" y="${y}" ${SANS} font-size="${q(Math.min(s, w / Math.max(1, t.length * .56)))}" fill="${f}"${o || ''}>${esc(t)}</text>`, mid = ' text-anchor="middle"';
    return M().as(who, () => {
      const NAME = who.name, fr = (on, art) => `<svg viewBox="0 0 400 380" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${K.own(RC(0, 0, 400, 380, 0, on ? v1 : '#13211f') + (on ? `<rect width="400" height="380" fill="${v0}" fill-opacity=".55"/><circle cx="200" cy="150" r="290" fill="url(#cRg)" opacity=".55"/>` : '') + art)}</svg>`;
      /* a rank's picture on another: the land (13) under its border (19), with the marker (18) on it */
      const piece = (r, n0) => cut(of(r), n0), wash = K.LANDS.map(([x, y]) => P(K.hexD(x, y, 15.6), '#33664f', '#ffffff1c', .7)).join('');
      const map0 = put(P(K.OUTD, '#2d5a49', '#8fb3a4', 1.6) + wash + P('M52,52V38L60,32L68,38V52Z', '#e9e2cd', '#22312c', 1.2) + P('M50,39L60,31L70,39', 'none', '#7c4a30', 2.4) + P('M57,52V45H63V52Z', '#22312c'), 20, 46, 360);
      const map1 = put(inner(of(13)), 20, 46, 360) + put(piece(19, 2), 20, 46, 360) + '<ellipse cx="200" cy="229" rx="52" ry="11" fill="#000" fill-opacity=".5"/>' + put(piece(18, 2), 92, 88, 216) + [[60, 70], [342, 96], [330, 306], [66, 300]].map(([x, y], i) => star(x, y, 13, i)).join('');
      const card0 = RC(12, 14, 376, 352, 12, '#1b2d2a', '#36514b', 2) + K.medal(-1, 'none', '#14211f', 25, 28, 170) + `<svg x="214" y="40" width="156" height="104" viewBox="0 0 90 60">${K.flagIn(0, 0, 90, 60)}</svg>` + TF(200, 232, 34, NAME, '#dfe9e5', 350) + say(200, 264, 17, `${rank} in Par Pari`, '#9db4ad', 350, mid) + RC(40, 290, 320, 54, 8, '#142220', '#2c443f', 1.4) + say(200, 323, 17, ep || 'No epithet yet', '#9db4ad', 300, mid);
      const card1 = RC(12, 14, 376, 352, 12, v2, GO, 5) + RC(20, 22, 360, 336, 8, 'none', gold, 1) + '<circle cx="110" cy="114" r="100" fill="url(#cRg)"/>' + K.medal(k, v0, '#140a08', 25, 28, 170) + put(inner(of(9)), 206, 22, 176) + TF(k === 0 ? 216 : 200, 232, 34, NAME, '#ffe7ae', k === 0 ? 300 : 340) + (k === 0 ? at(34, 200, .4, `<g transform="rotate(38 50 50)">${K.sword(GO, LN)}</g>`) : '') + say(200, 264, 17, `${rank} in Par Pari`, '#e9cfa4', 340, mid) + RC(40, 280, 320, 68, 10, 'url(#cB)', LN, 2) + RC(46, 286, 308, 56, 7, 'none', LN, 1, 'stroke-opacity=".6"') + T(200, 307, 15, EP[k][0], '#2a1206') + T(200, 332, 22, EP[k][1], '#2a1206') + star(372, 30, 12, 1);
      const back0 = (x, y, r) => `<g transform="translate(${x},${y}) rotate(${r})">${RC(-52, -74, 104, 148, 9, '#1d4f45', '#cfe0d8', 3)}${RC(-43, -65, 86, 130, 6, 'none', '#cfe0d8', 1.2, 'stroke-opacity=".6"')}${T(0, 12, 34, esc(name.trim().slice(0, 2).toUpperCase() || 'PP'), '#cfe0d8')}</g>`;
      const chat = on => RC(20, 262, 360, 100, 12, on ? '#120607' : '#0f1a18', on ? gold : '#2c443f', on ? 2 : 1.4) + `<svg x="38" y="284" width="42" height="28" viewBox="0 0 90 60">${K.flagIn(0, 0, 90, 60)}</svg>` + say(38, 343, 18, 'Well played. Again tomorrow?', on ? '#f3e2c4' : '#b7c8c2', 340);
      const one = (x, y, r) => `<g transform="translate(${x},${y}) rotate(${r}) scale(1.95)">${cut(of(6), 0).replace(/<g transform="rotate\(9 60 80\)">[^]*?<\/g>(?=<g transform="rotate\(-3)/, '').replace('rotate(-3 60 80)', 'translate(-60,-43.5)')}</g>`;
      const plate = ['url(#cB)', '#efe9ff', 'url(#cIv)'][k];
      const tab0 = back0(120, 134, -9) + back0(200, 124, 0) + back0(280, 134, 9) + chat(false) + say(94, 305, 21, name, '#dfe9e5', 270, ' font-weight="700"');
      const tab1 = one(112, 132, -9) + one(288, 132, 9) + one(200, 120, 0) + chat(true) + RC(92, 280, 172, 36, 9, plate, GO, 3) + TF(178, 305.5, 19, NAME, '#2a1206', 154) + K.sheen('M92,280H264V316H92Z', 5) + star(360, 40, 12, 2) + star(40, 220, 9, 4);
      return [[fr(false, map0), fr(true, map1)], [fr(false, card0), fr(true, card1)], [fr(false, tab0), fr(true, tab1)]];
    });
  }
  function compare(k) {
    const n = S.nation, s = kept(n, `sc${k}.${at0(k).have}.${G.epithet(n) || ''}`, () => scenes(k, n)), v = Number.isFinite(PRP.cx) ? PRP.cx : 46, a = short(n.name), today = a === 'Your nation' ? 'Your nation today' : `${esc(a)} today`;
    return `<div class="crm-cmp" style="--x:${v}%"><div class="crm-lay">${s.map(x => `<div>${x[1]}</div>`).join('')}</div><div class="crm-lay crm-bef">${s.map(x => `<div>${x[0]}</div>`).join('')}</div><span class="crm-l1">${today}</span><span class="crm-l2">With the Club</span><i class="crm-bar" aria-hidden="true"><b>‹ ›</b></i><input type="range" id="crm-x" min="0" max="100" value="${v}" aria-label="${esc(`Compare ${a} today with ${a} in the Club`)}"></div>`;
  }
  document.addEventListener('input', e => { const i = e.target; if (!i || i.id !== 'crm-x') return; const v = Math.max(0, Math.min(100, Math.round(+i.value) || 0)), b = i.closest('.crm-cmp'); PRP.cx = v; if (b) b.setAttribute('style', `--x:${v}%`); i.setAttribute('value', v); });

  /* ── the Club's page in the Shop ── */
  const mini = (xs, n) => `<ul class="crm-mini" style="--n:${xs.length > 9 ? Math.ceil(xs.length / 2) : xs.length};--m:${Math.min(3, xs.length)}">${xs.map(x => `<li><span>${picOf(x, n)}</span><b>${esc(x.name)}</b></li>`).join('')}</ul>`;
  const EVERY = { month: ['a month', 'month', ''], quarter: ['every three months', 'three months', ''], year: ['a year', 'year', ', two months free'] };
  function page() {
    const k = G.season(); if (k >= RUNGS.length) return '';
    const c = at0(k), L = all(k), W = c.more, p0 = G.plan(), PL = G.PLAN[p0], old = SHOP.doc && SHOP.doc.vip, left = N - c.won;
    const plans = [['month', 'Monthly'], ['quarter', 'Every three months'], ['year', 'Yearly']].filter(([i]) => i === 'month' || G.sells(G.PLAN[i].p));
    const label = W ? `${old ? 'Join again' : 'Join'} and unlock ${W === 1 ? 'it' : `all ${wd(W)}`}` : old ? 'Join the Club again' : 'Join the Club';
    const won = W ? `<h3>You have won ${nWon(W)} ${c.open ? 'more' : 'already'}</h3><p>Join, and ${itThem(W) === 'it' ? 'it unlocks' : 'they unlock'} the same moment.${left ? ` The other ${left === 1 ? 'one unlocks' : `${wd(left)} unlock`} as you reach ${left === 1 ? 'its rank' : 'their ranks'}.` : ''}</p>${mini(L.filter(x => x.r > c.open && x.r <= c.have))}`
      : `<h3>One at every rank-up in Par Pari</h3><p>${c.n ? `The ${c.n === 1 ? 'one' : wd(c.n)} you unlocked ${c.n === 1 ? 'is' : 'are'} yours for good. ` : ''}The ranks you reach before you join count too: joining unlocks them all.</p>${mini([3, 6, 8, 9, 10, 12, 13, 20, 21].map(i => L[i - 1]))}`;
    const pay = G.price(PL.p), cta = G.cta(PL.p, label).replace('class="btn shop-buy"', 'class="crm-gold shop-buy"').replace('class="btn" disabled', 'class="crm-gold" disabled');
    return `<div class="crm crm-page crm-k${k}"><div class="crm-ph">${SEAL}<h2 id="shop-v-h">See ${esc(nm())} in gold</h2><p>Drag the line. This is your own nation, wearing this season’s full Club set.</p></div>${compare(k)}<div class="crm-pw">${won}</div>
      <div class="crm-buy"><div class="crm-plans n${plans.length}" role="group" aria-label="How to pay">${plans.map(([i, l]) => `<button type="button" data-act="shop-plan" data-v="${i}" aria-pressed="${i === p0}"><b>${l}</b><span${i === p0 ? ' id="shop-vip-price"' : ''}><strong>${esc(G.price(G.PLAN[i].p))}</strong> <small>${EVERY[i][0]}${EVERY[i][2]}</small></span></button>`).join('')}</div>${G.worth()}${cta}<small>${pay ? `${esc(pay)} today, then every ${EVERY[p0][1]} until you cancel. ` : ''}Cancel or pause it any time, here in the Shop. Paddle shows the exact amount before you pay.</small>
      ${pass.wants(k) ? `<p class="crm-or">Only want these rewards? ${passBtn(k, 'See the Season Pass')} <small>${esc(pass.price())} once, for ${SAY[k]} alone.</small></p>` : ''}
      <ul class="crm-sure"><li><b>Yours for good</b>What you win stays, also when you leave.</li><li><b>${N} a season</b>A new room of rewards every season.</li><li><b>Looks only</b>No Seals, no better cards, no advantage.</li></ul></div></div>`;
  }
  /* ── the Season Pass's page in the Shop: the season's hall, every reward to look at, and what the pass is ── o: the seasons with
     one, the reward in the light (pc), a payment on its way (wait) */
  function passPage(k, o) {
    const c = at0(k), L = all(k), x = L.find(y => y.i === o.pc) || L[8], s = st(x.r, c), W = c.more, own = pass.holds(k), cov = !own && pass.covered(k), p = esc(pass.price()), when = `${pass.from(k)} to ${pass.to(k)}`;
    const tabs = o.seasons.length > 1 ? `<div class="crm-tabs" role="group" aria-label="Season">${o.seasons.map(i => `<button type="button" data-act="ssp-season" data-k="${i}" aria-pressed="${i === k}">${SN[i]}</button>`).join('')}</div>` : '';
    const say = s === 'got' ? '✓ Yours for good' : `At ${esc(G.rank(x.r))}`;
    const ab = `<div class="crm-ab" aria-live="polite"><p class="crm-chip${s === 'got' ? ' got' : ''}">${say}</p><h3>${esc(x.name)}</h3><p>${x.r >= TOP ? 'Porphyry, the top rank. ' : ''}${esc(x.line || cap(x.kind) + '.')}</p></div>`;
    const cta = own || cov ? '' : G.pass.cta(W ? `Unlock ${W === 1 ? 'it' : `all ${wd(W)}`} now` : `Get the pass for ${SN[k]}`).replace('class="btn shop-buy"', 'class="crm-gold shop-buy"').replace('class="btn" disabled', 'class="crm-gold" disabled');
    const box = own ? `<h3>${c.n ? `${c.n} of ${N} unlocked` : 'Your pass is ready'}</h3><p>${c.soon ? `${SN[k]} runs from ${when}. Every rank you reach in it brings one of these.` : `Every rank you reach until ${esc(pass.to(k))} brings one more, and what you unlock stays yours.`}</p><button type="button" class="crm-ghost" data-act="ssp-room" data-k="${k}">See your room</button>`
      : cov ? `<h3>You have this already</h3><p>Your Chancery Club membership opens every one of these rewards as you reach its rank.</p><button type="button" class="crm-ghost" data-act="ssp-room" data-k="${k}">See your room</button>`
        : `${W ? `<h3>You have won ${nWon(W)} already</h3><p>${W === 1 ? 'It unlocks' : 'They unlock'} the moment the pass is yours. The others follow as you reach their ranks.</p>` : `<h3>A second reward at every rank-up</h3><p>${c.soon ? `${SN[k]} runs from ${when}. ` : `${SN[k]} runs until ${esc(pass.to(k))}, and the ranks you have reached in it count. `}The pass opens the Club’s reward of every rank you reach.</p>`}<p class="crm-pp" id="shop-pppass-price"><b>${p}</b> once, for ${SN[k]}</p>${o.wait ? '<p class="shop-state">Awaiting confirmation…</p>' : cta}`;
    return `<div class="crm crm-page crm-pass crm-k${k} lit">${stage(k, picOf(x, null, 1), { lit: true, locked: false, text: `<div class="crm-hd"><p>Par Pari Season Pass</p><h2 id="shp-h">${SN[k]}: ${esc(M().SETS[k].name)}</h2>${tabs}</div>${ab}` })}<div class="crm-buy">${box}</div>
      <div class="crm-pw"><h3>All ${N + 3} of them</h3><ul class="crm-pg">${L.map(y => `<li><button type="button" class="crm-pb${y.i === x.i ? ' on' : ''}" data-act="ssp-pc" data-v="${y.i}" aria-pressed="${y.i === x.i}"><span class="crm-arch">${picOf(y)}</span><b>${esc(y.name)}</b><small>${esc(G.rank(y.r))}${st(y.r, c) === 'got' ? ' ✓' : ''}</small></button></li>`).join('')}</ul></div>
      <ul class="crm-sure"><li><b>Yours for good</b>What you unlock stays after the season.</li><li><b>One season, one payment</b>Nothing renews. The next season has a pass of its own.</li><li><b>Looks only</b>No match tickets, no Seals, no better cards.</li></ul>
      ${own || cov || !sells() ? '' : `<p class="crm-ft">The Chancery Club opens these too, and with it a longer desk, a piece of its collection every month and more. ${toClub('See the Club', 'crm-link')}</p>`}</div>`;
  }
  /* three of a season's rewards for its card, or the first alone for a row */
  function thumb(k, one) { const L = all(k), g = r => L.find(x => x.r === r) || L[0]; return `<span class="ssp-pics${one ? ' one' : ''}">${(one ? [12] : [12, 7, 18]).map(r => `<span>${picOf(g(r))}</span>`).join('')}</span>`; }
  /* a member's, under the membership */
  function line() {
    const k = Math.min(G.season(), RUNGS.length - 1), c = at0(k); if (c.over) return '';
    const L = all(k), x = L[(c.n || 3) - 1];
    return `<div class="crm crm-line crm-k${k} lit"><span class="crm-arch">${picOf(x)}</span><div><h3>${esc(M().SETS[k].name)}</h3><p>${c.trial ? `Members win a second reward at every rank-up in Par Pari. Your free days show the room; a membership unlocks what stands in it.` : c.open ? `<b>${c.n} of ${N}</b> Club rewards for your ranks in Par Pari are yours, for good.` : 'Every rank-up in Par Pari brings you a second reward, yours for good.'}</p><button type="button" class="crm-ghost" data-act="pcl-room">See your room</button></div></div>`;
  }
  /* a visitor's: the rooms with something in them, the newest first */
  function visit(n, o) {
    const ks = [0, 1, 2].filter(k => o[k]).reverse(), body = k => { const L = all(k).filter(x => x.r <= o[k]); return `<p><b>${upTo(k, o[k])} of ${N}</b> Club rewards, won in ${SAY[k]} of Par Pari.</p>${mini(L, n)}`; };
    return `<section class="crm crm-page crm-visit crm-k${ks[0]} lit" aria-label="Its Club rewards"><div class="crm-pw"><h3>${esc(M().SETS[ks[0]].name)}</h3>${body(ks[0])}</div>${ks.slice(1).map(k => `<details class="crm-k${k}"><summary>${esc(M().SETS[k].name)}, ${upTo(k, o[k])} of ${N}</summary>${body(k)}</details>`).join('')}</section>`;
  }

  /* ── wearing them ── */
  let UNDO = null;
  const FIELDS = ['cz', 'pp', 'cur', 'currency', 'rpt'], snap = n => JSON.stringify(FIELDS.map(f => n[f] === undefined ? null : n[f]));
  /* every piece of the season's open ranks, in its place, saved as one change with an Undo. The flag keeps its own design */
  async function dress(k) {
    const n0 = S.nation, c = at0(k); if (!n0 || !c.open) return;
    const ids = all(k).filter(x => x.r <= c.open && !x.id.startsWith('mark') && !F.locked(x.id)).map(x => x.id);
    if (!ids.length) { G.toast('Your rewards are on their way: try again in a moment.'); return; }
    const n = F.clone(n0), z = { ...(n.cz || {}) }, cd = {}, on = []; let arms = null, cur = null;
    const A = () => arms || (arms = { ...(z.a || F.arms(n0)), on: 1 }), CU = () => cur || (cur = F.clone(F.cuOf(n0)));
    for (const id of ids) {
      const [t, v] = [id.split('-')[0], id.slice(3)], word = Object.keys(F.lock.pat).find(x => F.lock.pat[x] === id);
      if (t === 'sh') A().s = v; else if (t === 'c') A().c = id;
      else if (t === 'px' || t === 'po') { n.pp = { ...(n.pp || {}), c: { ...(n.pp && n.pp.c || {}), [t === 'px' ? 'tex' : 'orn']: id } }; }
      else if (t === 'cm') { CU().coin.met = v; } else if (t === 'cf') { CU().coin.emb = v; } else if (t === 'cn' && word) { CU().note.pat = word; }
      else if (t === 'rp') { const l = F.look({ ...(n.rpt && n.rpt.l || {}), w: +F.hat(id).slice(1) }); if (l) n.rpt = { ...(n.rpt || {}), l }; }
      else if (t === 'pb') cd.w = v; else if (t === 'pa') cd.a = v;
      else { const f = F.field({ np: 'plate', lp: 'paper', ls: 'seal', s: 'stamp', f: 'frame', p: 'pattern', cd: 'card', te: 'territory', pn: 'pin', tb: 'boundary', mo: 'dome', lm: 'postmark', t: 'title' }[t]); if (!f) continue; z[f] = id; }
      on.push(id);
    }
    if (arms) z.a = arms; n.cz = z;
    if (cur) { const cl = F.cuClean(cur); if (cl) n.cur = cl; }
    const was = snap(n0), before = FIELDS.map(f => n0[f] === undefined ? undefined : F.clone(n0[f])), cd0 = PRP.st && PRP.st.me && PRP.st.me.cd || null;
    F.commit(n); F.bump(); G.render();
    UNDO = was === snap(S.nation) && !Object.keys(cd).length ? null : { was: before, now: snap(S.nation), cd: null };
    G.toast({ m: `${nm()} wears ${on.length === 1 ? 'your Club reward' : `${wd(on.length)} of your Club rewards`}. Your flag keeps its own design.`, p: 1, act: { a: 'pcl-undo', l: 'Undo' } });
    /* the card back and the win's scene are kept by the server: they follow, and only a failure is told */
    if (!Object.keys(cd).length) return;
    if (UNDO) UNDO.cd = cd0 || {}; PRP.cdd = null; await design({ ...(cd0 || {}), ...cd }, 'Your card back could not be saved just now: choose it in the Card Studio.');
  }
  /* one after the other, so an Undo pressed at once is the last word */
  let CARDS = Promise.resolve();
  const design = (cd, say) => CARDS = CARDS.then(() => G.call({ op: 'ppDesign', cd })).then(r => { if (r && r.cd && PRP.st && PRP.st.me) { PRP.st.me.cd = r.cd; G.render(); } }, () => { G.toast(say); });
  async function undo() {
    const U = UNDO, n0 = S.nation; UNDO = null;
    if (!U || !n0 || snap(n0) !== U.now) { G.toast('That change was followed by another. Change it in Customise.'); return; }
    const n = F.clone(n0); FIELDS.forEach((f, i) => { if (U.was[i] === undefined) delete n[f]; else n[f] = U.was[i]; });
    F.commit(n); F.bump(); G.render(); G.toast({ m: `Undone: ${nm()} looks as it did.`, p: 1 });
    if (U.cd) await design(U.cd, 'Your card back could not be put back just now: change it in the Card Studio.');
  }

  /* ── the page's buttons ── */
  function on(el, H) {
    const a = el.dataset.k, v = el.dataset.v, focus = () => { try { const b = document.querySelector(`.crm [data-prp="club"][data-k="${a}"]${v == null ? '' : `[data-v="${CSS.escape(v)}"]`}`); if (b) b.focus({ preventScroll: true }); } catch (e) { /* gone with the redraw */ } };
    const k = () => { const n = Math.min(RUNGS.length, G.season() + 2); return Number.isInteger(PRP.rs) && PRP.rs >= 0 && PRP.rs < n ? PRP.rs : Math.min(G.season(), n - 1); };
    const show = () => { const s = document.querySelector('.crm-road .crm-stage'); if (s && s.getBoundingClientRect().bottom < 160) s.scrollIntoView({ block: 'start', behavior: less() ? 'auto' : 'smooth' }); };
    if (a === 'side') { PRP.cv = +v ? 1 : 0; PRP.co = ''; G.render(); focus(); return; }
    if (a === 'season') { PRP.rs = Math.max(0, Math.min(RUNGS.length - 1, +v || 0)); PRP.cr = 0; PRP.co = ''; G.render(); focus(); show(); return; }
    if (a === 'pick' || a === 'step') {
      const L = all(k()), c = at0(k()), cur = L.some(x => x.i === PRP.cr) ? PRP.cr : c.won || 3;
      PRP.cr = a === 'pick' ? +v : (cur - 1 + (+v < 0 ? -1 : 1) + L.length) % L.length + 1; PRP.co = ''; G.render(); focus(); if (a === 'pick') show(); return;
    }
    if (a === 'see') {
      if (PRP.co === v) { PRP.co = ''; G.render(); focus(); return; }
      const t = v.split('-')[0]; if (t === 'pb' || t === 'pa') { PRP.cdd = { ...(PRP.cdd || {}), [t === 'pb' ? 'w' : 'a']: v.slice(3) }; H.studio(); return; }
      const f = G.tryK(v); if (f) { G.tryOn(v, f); return; }
      PRP.co = v; G.render(); focus(); return;
    }
    if (a === 'wear') { H.close(); const t = v.split('-')[0]; if (t === 'pb' || t === 'pa') { PRP.cdd = { ...(PRP.cdd || {}), [t === 'pb' ? 'w' : 'a']: v.slice(3) }; H.studio(); return; } G.show(v); return; }
    if (a === 'dress') { dress(+v || 0); return; }
    if (a === 'hide') { keepIt({ hide: 1 }); for (const e of document.querySelectorAll('#prc-dlg .crm-half')) e.remove(); const D = document.querySelector('#prc-dlg .prc-dlg'); if (D) { D.classList.remove('crm-two'); const b = D.querySelector('.prc-foot .btn'); if (b) b.focus(); } G.toast('Club rewards stay out of your rank-ups from now on. The Club’s room can bring them back.'); return; }
    if (a === 'unhide') { keepIt({ hide: 0 }); G.render(); G.toast({ m: 'Your rank-ups show the Club’s rewards again.', p: 1 }); }
  }
  /* a member whose reached ranks are not open yet (it joined, or was one, before the server looked): the server is asked,
     now and then, and the Shop's record, which the game listens to, brings the answer. Without a price yet, the same */
  let asked = 0;
  function keep() {
    const k = G.season(), c = k < RUNGS.length ? at0(k) : null, need = c && (G.member() || c.pass) && (!runs() || c.club && c.more > 0);
    if (!need && SHOP.cfg || Date.now() - asked < (need ? 60000 : 30000)) return;
    asked = Date.now(); const p = G.status(!!need); if (p && p.then) p.then(() => G.render(), () => {});
  }

  if (typeof document !== 'undefined' && document.head) { const s = document.createElement('style'); s.textContent = CSS_(); document.head.appendChild(s); }
  return { sw, room, has, half, page, line, visit, on, undo, keep, at: at0, pass: passPage, thumb, of: N };

  function CSS_() { return `
.crm{--v0:#6a2420;--v1:#330f0e;--v2:#170606;--gd:#c8922c;position:relative;box-sizing:border-box;color:#f3e2c4;background:linear-gradient(180deg,var(--v1),var(--v2) 40%);color-scheme:dark}.crm *{box-sizing:border-box}.crm-k1{--v0:#6b2a66;--v1:#33112f;--v2:#170716}.crm-k2{--v0:#274a86;--v1:#10224a;--v2:#070e22}
.crm :is(h2,h3,h4,p,ul){margin:0;padding:0}.crm ul{list-style:none}.crm button{font:inherit;cursor:pointer}.crm :is(h2,h4),.crm :is(.crm-call,.crm-hello,.crm-pw,.crm-ut,.crm-line) h3,.crm-line h3{font-family:Cinzel,Georgia,serif;font-weight:700;color:#ffe7ae;letter-spacing:.02em;overflow-wrap:anywhere;text-transform:none}
.crm :is(button,input):focus-visible,.crm-cmp:has(input:focus-visible){outline:3px solid #fff;outline-offset:2px}.crm-nb:focus-visible{outline:0!important}.crm-nb:focus-visible .crm-arch{outline:3px solid #fff;outline-offset:3px}.crm-seal{width:22px;height:22px;flex:0 0 auto}
.crm-road{overflow:hidden;padding:0!important;border:1px solid #c8922c;border-radius:14px}.crm-stage{position:relative;height:392px;overflow:hidden;border-bottom:3px solid var(--gd)}.crm-hall{position:absolute;inset:0;width:100%;height:100%}.crm-stage::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(8,2,3,.94),rgba(8,2,3,.72) 38%,transparent 60%);z-index:1}
.crm-beam{position:absolute;right:20px;top:0;width:420px;height:348px;z-index:1;mix-blend-mode:screen}.crm-show{position:absolute;right:34px;bottom:14px;width:392px;z-index:2}.crm-ped{display:block;width:240px;margin:0 auto}.crm-piece{position:absolute;left:0;right:0;bottom:66px;width:330px;margin:0 auto;filter:drop-shadow(0 12px 12px rgba(0,0,0,.55))}
.crm-piece.own{display:grid;place-items:center;height:236px;width:300px}.crm-piece.own svg{display:block;width:auto;height:auto;max-width:300px;max-height:236px;min-height:200px}
.crm :is(.crm-hd,.crm-tabs,.crm-ab){position:absolute;left:24px;z-index:3;width:300px}.crm .crm-hd{top:20px;width:min(420px,calc(100% - 150px))}.crm-hd p{font-size:14px;font-weight:600;color:#f0c45e}.crm-hd h2{margin-top:3px;font-size:28px;line-height:1.15}
.crm .crm-tabs{top:92px;display:flex;width:auto}.crm-tabs button{min-height:40px;padding:0 14px;border:1px solid var(--gd);border-left-width:0;border-radius:0;background:rgba(0,0,0,.4);color:#f3e2c4;font-size:14px;font-weight:600}.crm-tabs button:first-child{border-radius:7px 0 0 7px;border-left-width:1px}.crm-tabs button:last-child{border-radius:0 7px 7px 0}.crm-tabs button[aria-pressed="true"]{background:#f0c45e;color:#2b1a04}
.crm .crm-ab{bottom:22px}.crm-ab h3{margin-top:9px;font-size:25px;line-height:1.15;color:#fff;font-weight:700}.crm-ab p:not(.crm-chip){margin-top:6px;font-size:15px;line-height:1.45}
.crm .crm-chip{display:inline-flex;align-items:center;gap:7px;min-height:30px;padding:3px 12px;border-radius:99px;background:rgba(0,0,0,.55);border:1px solid var(--gd);font-size:13.5px;font-weight:700;color:#ffd76a}.crm .crm-chip.got{color:#c7e59b;border-color:#7fa552}.crm .crm-chip:is(.next,.turn){color:#8fe0c8;border-color:#4d9c88}.crm .crm-chip:is(.shut,.miss){color:#d9c39a}
.crm .crm-ghost{min-height:44px;margin-top:12px;padding:6px 18px;border:1px solid #ffe7ae;border-radius:8px;background:rgba(0,0,0,.35);color:#ffe7ae;font-size:15px;font-weight:700}.crm .crm-ghost:hover{background:rgba(255,231,174,.14)}.crm-arrows{position:absolute;right:16px;top:18px;z-index:4;display:flex;gap:8px}.crm .crm-arrows button{width:44px;height:44px;padding:0 0 4px;border:1px solid var(--gd);border-radius:50%;background:rgba(0,0,0,.5);color:#ffe7ae;font-size:26px;line-height:1}
.crm-link{min-height:32px;padding:4px 6px;border:0;background:none;color:#ffe08a;font:inherit;font-weight:600;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.crm-sw{display:grid;grid-template-columns:1fr 1fr;background:none}.crm-sw button{display:flex;align-items:center;gap:12px;min-width:0;min-height:66px;padding:10px 18px;border:0;border-top:4px solid transparent;border-radius:0;background:#101c1b;color:#a3b8b1;text-align:left}.crm-sw b{display:block;font-size:16.5px;color:#c6d6d0}.crm-sw small{display:block;margin-top:1px;font-size:13.5px}.crm-sw strong{color:#ffd76a}.crm-sw .crm-seal{width:38px;height:38px}
.crm-sw .on{border-top-color:#5ec2a9;background:#172927}.crm-sw .on b{color:#fff}.crm-sw .c.on{border-top-color:#f0c45e;background:var(--v1);color:#e9cfa4}.crm-sw .c.on b{color:#fff0c8}.crm-sw .c:not(.on):hover b{color:#ffe7ae}
.crm-call{margin:18px 18px 4px;padding:18px 22px 20px;border:1px solid var(--gd);border-radius:14px;background:radial-gradient(80% 140% at 50% 0,var(--v0),transparent 75%),rgba(0,0,0,.25);text-align:center}.crm .crm-call h3{font-size:24px;line-height:1.2}.crm .crm-call p{max-width:58ch;margin:8px auto 14px;font-size:15.5px;line-height:1.5}.crm :is(.crm-call,.crm-buy)>small{display:block;margin-top:9px;font-size:13.5px;color:#e9cfa4}
.crm-lamps{display:flex;justify-content:center;gap:16px;margin:-18px 0 8px}.crm-lamp{width:34px;height:40px;flex:0 0 auto;overflow:visible}
.crm .crm-gold{min-height:52px;padding:8px 30px;border:1px solid #fff0b8;border-radius:10px;background:linear-gradient(180deg,#fdeaa8,#e0ad43 55%,#b8862a);color:#2b1a04;font-size:18px;font-weight:800;line-height:1.25;box-shadow:0 0 0 4px rgba(240,196,94,.16),0 6px 22px rgba(240,180,60,.28)}.crm .crm-gold:hover{filter:brightness(1.07)}.crm .crm-gold:disabled{filter:saturate(.4) brightness(.8);cursor:default}
.crm-hello{margin:18px 18px 4px;padding:16px 20px;text-align:center}.crm .crm-hello h3{font-size:25px}.crm .crm-hello p{margin:6px 0 0;font-size:16px;line-height:1.5}.crm .crm-hello .crm-gold{margin-top:14px}
.crm-bays{display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:16px 18px 0}.crm-bay{position:relative;display:grid;align-content:start;grid-template-columns:34px 1fr 34px;align-items:center;padding:0 12px 14px;border:1px solid rgba(200,146,44,.5);border-top:5px solid var(--gd);border-radius:4px 4px 10px 10px;background:linear-gradient(180deg,rgba(0,0,0,.5),rgba(0,0,0,.18))}.crm .crm-bay h4{text-align:center;font-size:18px;color:#d9bd86}.crm .crm-bay>ul{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-top:8px}
.crm-bay.lit{border-color:#e3b550;background:radial-gradient(60% 46% at 12% 0,rgba(255,190,80,.4),transparent),radial-gradient(60% 46% at 88% 0,rgba(255,190,80,.4),transparent),linear-gradient(180deg,var(--v1),var(--v2))}.crm .crm-bay.lit h4{color:#ffe7ae}
.crm .crm-nb{display:flex;flex-direction:column;align-items:center;width:100%;height:100%;padding:0 0 6px;border:0;border-radius:10px;background:none;color:#f3e2c4;text-align:center}.crm-arch{position:relative;display:flex;align-items:center;width:100%;aspect-ratio:1/1.06;padding:16% 5% 3%;border:2px solid #7a5a22;border-bottom:7px solid var(--gd);border-radius:48% 48% 3px 3px/36% 36% 2px 2px;background:linear-gradient(180deg,rgba(0,0,0,.7),var(--v2));box-shadow:inset 0 12px 20px rgba(0,0,0,.7)}
.crm-n.wait .crm-arch{border-color:#e3b550;background:radial-gradient(75% 60% at 50% 60%,var(--v0),var(--v2))}.crm-n.wait .crm-arch>:first-child{filter:brightness(.8) saturate(.9)}.crm-n:is(.not,.next,.miss,.shut,.turn) .crm-arch>:first-child{filter:brightness(.72) saturate(.8)}
:is(.crm-n.got,.crm-line.lit) .crm-arch{border-color:#ffdf8e;background:radial-gradient(90% 62% at 50% 6%,rgba(255,206,110,.75),transparent),radial-gradient(90% 70% at 50% 70%,var(--v0),var(--v1));box-shadow:0 0 16px rgba(255,190,80,.28)}
.crm-w{position:absolute;left:50%;bottom:-6px;width:28px;height:30px;margin-left:-14px}.crm-w svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 2px 3px #000)}.crm-lock{width:18px;height:20px;flex:0 0 auto}.crm-case{position:absolute;left:0;right:0;bottom:62px;width:356px;margin:0 auto;overflow:visible}.crm-show.locked .crm-piece{width:290px;bottom:74px;filter:brightness(.82) drop-shadow(0 12px 12px rgba(0,0,0,.55))}.crm-plate{position:relative;margin-top:-1px;padding:2px 9px;border:1px solid #6d4a12;border-radius:3px;background:linear-gradient(180deg,#efcf83,#b8862a);color:#2b1a04;font-size:12px;font-weight:800;line-height:1.35;white-space:nowrap}
.crm-n b{margin-top:7px;font-size:14px;line-height:1.22;color:#fff3d8}.crm-n small{margin-top:2px;font-size:12.5px;line-height:1.3;color:#d9c39a}.crm-n em{margin-top:auto;padding-top:4px;font-size:12.5px;font-style:normal;font-weight:700;color:#ffd76a}.crm-n.got em{color:#c7e59b}.crm-n:is(.next,.turn) em{color:#8fe0c8}.crm-n.shut em{color:#d9c39a}.crm-n.next .crm-arch{border-color:#5ec2a9}.crm-n.sel .crm-arch{outline:3px solid #fff3d0;outline-offset:3px}
.crm-bays>.crm-bay:last-child:nth-child(odd){grid-column:1/-1}.crm-bays>.crm-bay:last-child:nth-child(odd)>ul{width:100%;max-width:560px;margin-left:auto;margin-right:auto}
.crm-start{display:flex;flex-direction:column;justify-content:center;gap:4px;align-self:start;aspect-ratio:1/1.06;padding:6px;border:1px dashed #8a6420;border-radius:8px;text-align:center;font-size:12.5px;line-height:1.35;color:#d9c39a}.crm-start b{color:#ffe7ae}
.crm .crm-apse{display:block;margin:14px 18px 0;padding:14px 18px 18px;border-color:#e3b550;background:radial-gradient(60% 100% at 50% 0,var(--v0),transparent 90%),var(--v2)}.crm .crm-apse h4{font-size:23px;color:#ffe7ae}.crm-apse>p{text-align:center;font-size:14.5px}.crm .crm-apse>ul{grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;margin-top:14px}.crm-apse .crm-arch>:first-child{filter:none!important}
.crm .crm-ft{padding:16px 18px 20px;text-align:center;font-size:14px;color:#d9c39a}
/* on the shelves only the piece looked at moves: twenty that move at once are too much for a phone */
:is(.crm-n:not(.sel),.crm-mini) .crm-arch [class^="cl-"],.crm-mini [class^="cl-"],.crm-line [class^="cl-"]{animation:none!important}.crm-n:not(.sel) .crm-arch .cl-sh,.crm-mini .cl-sh,.crm-line .cl-sh{display:none}
.crm-cmp{position:relative;overflow:hidden;border-block:3px solid var(--gd);touch-action:pan-y}.crm-lay{display:grid;grid-template-columns:repeat(3,1fr)}.crm-lay>div{min-width:0}.crm-lay svg{display:block;width:100%}.crm-lay>div>svg{height:auto}.crm-bef{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--x)) 0 0)}.crm-bef>div>svg{height:100%}
.crm-bar{position:absolute;top:0;bottom:0;left:var(--x);width:4px;margin-left:-2px;background:#fff3c4;box-shadow:0 0 14px #ffce6a}.crm-bar b{position:absolute;top:50%;left:50%;display:grid;place-items:center;width:52px;height:52px;margin:-26px;border:2px solid #fff3c4;border-radius:50%;background:linear-gradient(180deg,#fdeaa8,#c8922c);color:#2b1a04;font:800 20px/1 system-ui,sans-serif;white-space:nowrap}.crm-cmp input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ew-resize}
.crm-l1,.crm-l2{position:absolute;top:10px;max-width:46%;padding:5px 12px;border-radius:16px;font-size:14px;font-weight:700;pointer-events:none}.crm-l1{left:10px;background:rgba(9,20,18,.88);color:#dfe9e5}.crm-l2{right:10px;background:#f0c45e;color:#2b1a04}
.crm-page{border:1px solid var(--gd);border-radius:14px;overflow:hidden}.crm-ph{padding:22px 24px 18px;text-align:center}.crm-ph .crm-seal{width:58px;height:58px}.crm .crm-ph h2{margin-top:6px;font-size:36px;line-height:1.1}.crm .crm-ph p{margin-top:8px;font-size:17px;line-height:1.45}.crm-pw{padding:22px 24px 4px;text-align:center}.crm .crm-pw h3{font-size:25px}.crm .crm-pw p{margin:6px 0 16px;font-size:16px;line-height:1.45}
.crm-mini{display:grid;grid-template-columns:repeat(var(--n),minmax(0,104px));justify-content:center;gap:12px 8px}.crm-mini li{text-align:center}.crm-mini span{display:flex;align-items:center;aspect-ratio:1;padding:4px;border:1px solid #e3b550;border-radius:10px;background:radial-gradient(90% 90% at 50% 20%,var(--v0),var(--v2))}.crm-mini b{display:block;margin-top:5px;font-size:12.5px;line-height:1.25;color:#fff3d8}
.crm-buy{padding:18px 24px 24px;text-align:center}.crm-plans{display:grid;grid-template-columns:1fr 1fr;gap:12px;max-width:560px;margin:0 auto 16px}.crm-plans.n3{grid-template-columns:repeat(3,1fr);max-width:760px}.crm-plans.n1{grid-template-columns:minmax(0,280px);justify-content:center}.crm .crm-plans button{padding:13px 14px;border:2px solid rgba(200,146,44,.5);border-radius:12px;background:rgba(0,0,0,.3);color:#f3e2c4;text-align:center}.crm .crm-plans button[aria-pressed="true"]{border-color:#ffd76a;background:rgba(227,181,80,.16)}.crm-plans b{display:block;font-size:15px}.crm-plans strong{display:block;font-size:30px;line-height:1.15;color:#fff3d8}.crm-plans small{font-size:14px;color:#e9cfa4}.crm .crm-buy .crm-gold{min-width:min(100%,420px);min-height:58px;font-size:20px}
.crm .crm-sure{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:20px;padding-top:18px;border-top:1px solid rgba(200,146,44,.45);font-size:14.5px;line-height:1.4}.crm-sure b{display:block;margin-bottom:3px;font-size:16.5px;color:#ffe7ae}
.crm-line{display:flex;align-items:center;gap:18px;margin:14px 0;padding:14px 18px;border:1px solid var(--gd);border-radius:14px}.crm-line .crm-arch{width:112px;flex:0 0 auto}.crm-line h3{font-size:19px;line-height:1.2}.crm-line p{margin-top:4px!important;font-size:15px;line-height:1.45}
.crm-visit{margin:0 0 18px}.crm-visit .crm-pw{padding-bottom:20px}.crm-visit details{padding:0 24px 16px;text-align:center;border-top:1px solid rgba(200,146,44,.4)}.crm-visit summary{padding:12px 0;font-weight:700;color:#ffe7ae;cursor:pointer}.crm-visit details p{margin-bottom:12px;font-size:15px}
.crm-un{overflow:hidden;border:1px solid var(--gd);border-radius:14px;text-align:center}.crm-un .crm-stage{height:326px}.crm-un .crm-stage::after{background:none}.crm-un>.crm-chip{position:absolute;top:12px;left:50%;transform:translateX(-50%);z-index:3;white-space:nowrap;background:rgba(0,0,0,.78)}.crm-un .crm-beam{left:50%;right:auto;margin-left:-210px;height:276px}.crm-un .crm-show{left:50%;right:auto;margin-left:-196px;bottom:4px}.crm-un .crm-ped{width:210px}.crm-un .crm-piece{width:250px;bottom:54px}.crm-un .crm-case{width:280px;bottom:50px}.crm-un .crm-show.locked .crm-piece{width:226px;bottom:60px}.crm-ut{padding:16px 22px 20px}.crm .crm-ut h3{font-size:26px;line-height:1.15}.crm .crm-ut p{margin:5px auto 14px;max-width:52ch;font-size:15.5px;line-height:1.45}.crm-ut small{display:block;margin-top:9px;font-size:13.5px;color:#e9cfa4}
.crm-half{min-width:0}.crm-half .crm-hide{display:block;margin:6px auto 0;color:var(--ink-2);font-size:13.5px;font-weight:500}div.crm-half{max-width:460px;margin:14px auto 0}.crm-ytag{display:block;padding:12px 8px 2px;font-size:15px;font-weight:700;color:#38741f;text-align:center}@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .crm-ytag{color:#a9dc82}}:root[data-theme="dark"] .crm-ytag{color:#a9dc82}
.pcl-win{display:block;width:96px}.pcl-gm svg{width:1.35em;height:1.35em;vertical-align:-.3em}
.prs-dlg.crm-two .prc-got{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:14px;align-items:stretch;margin-top:12px}.prs-dlg.crm-two .prc-got>li{width:auto;max-width:none;display:flex;flex-direction:column}.prs-dlg.crm-two .prc-got>li.crm-half{display:block;padding:0;border:0;background:none;box-shadow:none;overflow:visible}.prs-dlg.crm-two .prc-got li:not(.crm-half)>.prc-pic{zoom:2.1;box-sizing:border-box;height:auto;min-height:94px;flex:1 1 94px}.prs-dlg.crm-two .prc-got>li>span:last-child b{font-size:17px}.prs-dlg.crm-two .prc-got>li>span:last-child small{font-size:14px}
.crm.fresh .crm-n.new .crm-arch{animation:crm-in .7s both;animation-delay:calc(.35s + var(--i)*.16s - var(--p,0s))}@keyframes crm-in{from{filter:brightness(.25);transform:scale(.94)}60%{filter:brightness(1.6);transform:scale(1.05)}}
/* what plays over a match that was won (pcart.js WIN) */
.pcw{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:60}.pcw i{position:absolute;display:block}.pcw svg{display:block}.pcw-f{top:-34px;left:var(--x);opacity:0;animation:pcw-f var(--t) cubic-bezier(.35,.1,.75,1) var(--d) 2 both}@keyframes pcw-f{0%{opacity:0;transform:none}8%{opacity:1}85%{opacity:1}100%{opacity:0;transform:translate(var(--w),100vh) rotate(calc(var(--r) + 540deg))}}
.pcw-tp{top:16vh;animation:pcw-tl 3.6s ease-out both}.pcw-tp.l{left:0}.pcw-tp.r{right:0;animation-name:pcw-tr}@keyframes pcw-tl{0%{transform:translateX(-110%)}16%,78%{transform:none}100%{transform:translateX(-110%)}}@keyframes pcw-tr{0%{transform:translateX(110%) scaleX(-1)}16%,78%{transform:scaleX(-1)}100%{transform:translateX(110%) scaleX(-1)}}
.pcw-pn{top:0;width:50%}.pcw-pn svg{width:100%;height:min(20vh,160px)}.pcw-pn.l{left:0;animation:pcw-pl 3.8s ease-in-out both}.pcw-pn.r{right:0;animation:pcw-pr 3.8s ease-in-out both}@keyframes pcw-pl{0%{opacity:0;transform:none}10%,26%{opacity:1;transform:none}80%{opacity:1}100%{opacity:0;transform:translateX(-88%)}}@keyframes pcw-pr{0%{opacity:0;transform:none}10%,26%{opacity:1;transform:none}80%{opacity:1}100%{opacity:0;transform:translateX(88%)}}
.pcw-vc{left:50%;top:12vh;width:min(480px,92%);transform:translateX(-50%);animation:pcw-vc 3.6s ease-out both}.pcw-vc svg{width:100%;height:auto;filter:drop-shadow(0 0 22px rgba(255,214,110,.7))}@keyframes pcw-vc{0%{opacity:0;transform:translateX(-50%) translateY(50px) scale(.6)}26%,70%{opacity:1;transform:translateX(-50%)}100%{opacity:0;transform:translateX(-50%) translateY(-46px) scale(1.12)}}
.crm .crm-or{margin:14px auto 0;font-size:14.5px;line-height:1.5}.crm .crm-or small{display:block;font-size:13.5px}.crm .crm-orb{display:block;margin:8px 0 0;padding:4px 0;text-align:left}
.crm .crm-next{margin:0 0 18px;text-align:center}.crm-pass{min-height:100%}.crm-pass .crm-hall{border-radius:0}.crm.crm-pass .crm-tabs{position:static;display:inline-flex;margin-top:12px}.crm-pass .crm-buy{padding-bottom:18px}@media (min-width:861px){.crm-pass .crm-stage{height:360px}}.crm-pass .crm-buy{text-align:center}.crm-pass .crm-buy h3{font-size:25px;line-height:1.2}.crm-pass .crm-buy>p{max-width:60ch;margin:8px auto 14px;font-size:16px;line-height:1.5}.crm .crm-pp{font-size:16px}.crm-pp b{font:700 30px/1 Cinzel,Georgia,serif;color:#ffe7ae}
.crm .crm-pg{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:12px 10px;margin-top:12px}.crm .crm-pb{display:flex;flex-direction:column;align-items:center;width:100%;height:100%;padding:0;border:0;background:none;color:#f3e2c4;text-align:center}.crm-pb .crm-arch{border-color:#c8922c;background:radial-gradient(90% 62% at 50% 6%,rgba(255,206,110,.5),transparent),radial-gradient(90% 70% at 50% 70%,var(--v0),var(--v1))}
.crm-pb.on .crm-arch{outline:3px solid #fff3d0;outline-offset:3px}.crm-pb b{margin-top:7px;font-size:13.5px;line-height:1.22;color:#fff3d8}.crm-pb small{font-size:12.5px;color:#d9c39a}.crm-pb:not(.on) [class^="cl-"]{animation:none!important}.crm-pb:not(.on) .cl-sh{display:none}
@media (max-width:640px){.crm-stage{height:560px}.crm-stage::after{background:linear-gradient(180deg,rgba(8,2,3,.8),transparent 34%,transparent 52%,rgba(8,2,3,.92) 74%)}.crm .crm-hd{left:14px;top:14px;width:auto;right:14px}.crm-hd h2{font-size:23px}.crm .crm-tabs{left:14px;top:72px}.crm-arrows{top:auto;bottom:16px;right:12px}.crm-show{left:50%;right:auto;margin-left:-160px;width:320px;bottom:196px}.crm-ped{width:190px}.crm-piece{width:224px;bottom:50px}.crm-piece.own{width:240px;height:190px}.crm-piece.own svg{max-width:240px;max-height:190px;min-height:0}.crm-case{width:262px;bottom:48px}.crm-show.locked .crm-piece{width:212px;bottom:58px}.crm-beam{left:50%;right:auto;margin-left:-160px;width:320px;height:360px}.crm .crm-ab{left:14px;right:14px;width:auto;bottom:16px}.crm-ab h3{padding-right:0;font-size:22px}
.crm-sw button{gap:8px;padding:8px 10px}.crm-sw .crm-seal{width:28px;height:28px}.crm-sw b{font-size:14.5px}.crm-sw small{font-size:12.5px}:is(.crm-call,.crm-hello){margin:14px 10px 2px;padding:14px 14px 16px}.crm-lamps{gap:2px;margin-top:-14px}.crm :is(.crm-call,.crm-hello) h3{font-size:21px}.crm .crm-gold{width:100%;padding:8px 12px}
.crm-bays{grid-template-columns:minmax(0,1fr);gap:12px;padding:12px 10px 0}.crm .crm-apse{margin:12px 10px 0;padding:12px}.crm .crm-apse>ul{grid-template-columns:1fr 1fr}
.crm-lay{grid-template-columns:1fr 1fr}.crm-lay>div:first-child{grid-column:1/-1}.crm-ph{padding:18px 14px 14px}.crm .crm-ph h2{font-size:28px}.crm-pw,.crm-buy{padding-left:12px;padding-right:12px}.crm-mini{grid-template-columns:repeat(var(--m),minmax(0,120px))}.crm-mini b{font-size:13px}.crm .crm-sure{grid-template-columns:1fr}.crm-plans{gap:8px}.crm-plans.n3{grid-template-columns:1fr}.crm-plans strong{font-size:25px}.crm-un .crm-stage{height:310px}.crm-un .crm-show{margin-left:-160px;bottom:4px}.crm-un .crm-beam{margin-left:-160px;height:286px}.crm-line{align-items:flex-start;gap:12px;padding:12px}.crm-line .crm-arch{width:84px}
.prs-dlg.crm-two .prc-got{grid-template-columns:minmax(0,1fr)}.prs-dlg.crm-two .prc-got li:not(.crm-half)>.prc-pic{zoom:1.7;min-height:68px;flex:0 0 auto}.pcw-tp svg{width:112px;height:56px}}
@media (prefers-reduced-motion:reduce){.crm-n.new .crm-arch{animation:none!important}.pcw{display:none}}:root[data-motion="reduce"] .crm-n.new .crm-arch{animation:none!important}:root[data-motion="reduce"] .pcw{display:none}
`; }
};
