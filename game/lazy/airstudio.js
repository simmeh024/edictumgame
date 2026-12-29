/* ───────── the Airline Studio (29 December 2026; docs/air-routes.md; a lazy page) ─────────
   Where a nation designs its airline: the emblem and how it stands on its badge, what is behind it, the colours, the name
   and its lettering, and the aircraft. Everything is a choice among what airlogo.js draws; a name is the only thing typed,
   and the server's chat filter reads it before it is saved. The stage shows the whole airline at once (the logo on light and
   on dark, an aircraft, a boarding pass, a departures board, and the aircraft as small as the maps draw it), so a choice is
   judged where others will see it. Work not saved is kept on the device, as in the other Studios.
   G is what the game lends this file (LZ_API.airstudio, 2026-12-29-airline-studio.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).airstudio = function (G) {
  'use strict';
  const { S, ALST, esc, clone, commit, saveSoon, toast, render, stuSwitch, sdrKeep, sdrDrop, sdrValid, airlineOf, airlineClean, airlineSVG, airNear, airNameOk, AIR_RULES, AIR_PAINT, AIR_LIV, AIR_LOGO } = G;
  const M = () => G.logo();

  if (typeof document !== 'undefined' && document.head && !document.getElementById('als-css')) document.head.insertAdjacentHTML('beforeend', `<style id="als-css">
.als-main{display:grid;grid-template-columns:minmax(0,1fr) minmax(380px,430px);gap:8px;min-height:0}
.als-stage,.als-tools{min-height:0;overflow:auto;border:1px solid var(--rule);border-radius:10px;background:var(--sheet)}
.als-stage{display:grid;align-content:start;gap:14px;padding:16px;background:var(--sheet-2)}
.als-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.als-lock{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;min-height:210px;padding:16px 10px;border-radius:8px;text-align:center}.als-lock.lt{background:#fff;color:#14181b;border:1px solid var(--rule)}.als-lock.dk{background:#0f1617;color:#f4f7f5;border:1px solid #2a3638}
.als-lock .alg{width:min(148px,60%);height:auto}.als-lock .alg-w{line-height:1.2;overflow-wrap:anywhere;max-width:100%}
.als-sky{position:relative;border-radius:8px;overflow:hidden;line-height:0}.als-sky>svg{width:100%;height:auto;max-height:42vh}.als-mini{display:none}
.als-row{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:14px}
.als-pass{display:flex;border-radius:10px;overflow:hidden;background:#fffdf6;color:#1b2426;border:1px solid var(--rule)}.als-pass>div{padding:12px 14px;min-width:0}.als-pass>div:first-child{flex:1}.als-pass>div:last-child{flex:none;border-left:2px dashed #b9b29c}
.als-pass header{display:flex;align-items:center;gap:9px;margin:0 0 10px;font-size:17px}.als-pass header .alg-w{min-width:0;overflow-wrap:anywhere;line-height:1.15}.als-pass dl{display:flex;flex-wrap:wrap;gap:6px 18px;margin:0}.als-pass dt{font:500 10.5px/1.3 var(--f-mono);letter-spacing:.08em;text-transform:uppercase;color:#5d6660}.als-pass dd{margin:0;font:600 14px/1.25 var(--f-mono);overflow-wrap:anywhere}
.als-bd{border-radius:8px;background:#0f1617;color:#e9efe9;border:1px solid #2a3638;font:500 12.5px/1.35 var(--f-mono);padding:11px 13px}.als-bd p{display:flex;align-items:center;gap:8px;margin:0 0 9px;color:#f5c451;letter-spacing:.06em}.als-bd p b{font-weight:600;min-width:0;overflow-wrap:anywhere}.als-bd ul{display:grid;gap:6px;margin:0;padding:0;list-style:none}.als-bd li{display:flex;gap:10px;align-items:center}.als-bd li span:first-child{color:#f5c451;white-space:nowrap}
.als-warn{margin:0;padding:8px 12px;border:1px solid #b7791f;border-radius:6px;background:var(--sheet);font-size:13px}
.als-tabs{position:sticky;top:0;z-index:2;display:flex;background:var(--sheet);border-bottom:1px solid var(--rule)}.als-tabs button{flex:1 1 auto;min-height:44px;padding:8px 6px;border:0;border-bottom:3px solid transparent;background:none;color:var(--ink-2);font:inherit;font-size:13.5px;cursor:pointer}.als-tabs button[aria-selected="true"]{color:var(--ink);font-weight:650;border-bottom-color:var(--accent)}
.als-body{display:grid;gap:18px;padding:14px 14px 22px}.als-body h3{margin:0 0 8px;font-size:13px;font-weight:600;color:var(--ink-2)}.als-body .hint{margin:6px 0 0;font-size:12.5px}
.als-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(62px,1fr));gap:7px}.als-body h3 i{font-style:normal;font-weight:400}.als-body [hidden]{display:none}.als-find{position:sticky;top:45px;z-index:1;display:grid;gap:8px;margin:-14px -14px -6px;padding:14px 14px 10px;background:var(--sheet)}.als-kds{display:flex;flex-wrap:wrap;gap:5px}.als-kds .as-kd{font-size:12px;padding:3px 10px}.als-g.w{grid-template-columns:repeat(auto-fill,minmax(104px,1fr))}.als-g.l{grid-template-columns:minmax(0,1fr)}
.als-c{display:grid;justify-items:center;align-content:center;gap:4px;min-width:0;min-height:44px;padding:5px;border:1px solid var(--rule-2);border-radius:7px;background:var(--sheet);color:var(--ink);font:inherit;font-size:12px;line-height:1.2;cursor:pointer}.als-c:hover{border-color:var(--ink-3)}.als-c[aria-pressed="true"]{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent)}.als-c:focus-visible,.als-tabs button:focus-visible,.als-sws button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.als-c svg{max-width:100%;height:auto}.als-g.l .als-c{justify-items:start;padding:8px 12px}.als-c .alg-w{overflow-wrap:anywhere;text-align:left}
.als-seg{display:flex;flex-wrap:wrap;gap:6px}.als-seg .als-c{padding:6px 12px;font-size:13px}
.als-sws{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:6px}.als-sws button{aspect-ratio:1;min-width:0;padding:0;border:1px solid var(--rule-2);border-radius:6px;cursor:pointer}.als-sws button[aria-pressed="true"]{outline:3px solid var(--accent);outline-offset:1px}
.als-pal{display:flex;gap:3px}.als-pal i{width:17px;height:17px;border-radius:50%;border:1px solid rgba(0,0,0,.25)}
.als-body .input{width:100%;box-sizing:border-box}
/* one column: the aircraft, with the logo beside it, stays in sight over the tabs while the tools are scrolled */
@media(max-width:1000px){.als-main{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;min-height:auto}.als-stage{display:contents}.als-tools{overflow:visible}.als-lock{min-height:128px;gap:8px;padding:10px 6px}.als-lock .alg{width:74px}.als-lock .alg-w{font-size:17px!important}.als-row{display:none}
.als-sky{position:sticky;top:calc(-8px - env(safe-area-inset-top,0px));z-index:3;height:132px;overflow:visible;box-shadow:0 0 0 8px var(--paper)}.als-sky>svg{height:100%;max-height:none;border-radius:8px}.als-mini{display:block;position:absolute;right:7px;top:7px;padding:4px;border-radius:7px;background:var(--sheet)}.als-tabs{top:calc(124px - env(safe-area-inset-top,0px))}.als-find{position:static}.als-kds{flex-wrap:nowrap;overflow-x:auto;margin:0 -14px;padding:2px 14px 6px}.als-kds .as-kd{flex:none;min-height:36px;padding:3px 13px}}
@media(max-width:600px){.als-sws{grid-template-columns:repeat(8,minmax(0,1fr))}.alst .cst-h{flex:1 1 auto}.alst .cst-bar{gap:4px 6px}.alst .cst-bar>:not(.cst-h){order:3}.alst .cst-bar>.als-end{order:1}.alst .cst-sp,.alst .cst-g::after{display:none}.als-w{display:none}}
</style>`);

  const clean = d => airlineClean({ n: d.n.trim().length >= AIR_RULES.nm[0] ? d.n : '', c: d.c, b: d.b, p: d.p, lg: d.lg }), key = d => JSON.stringify([d.n.trim(), d.c, d.b, d.p, d.lg]);
  /* the airline as the Studio works on it: what is saved, with everything the game would fill in for it written out */
  const saved = n => { const L = airlineOf(n); return { n: n.aln && n.aln.n || '', c: L.c, b: L.b, p: L.p, lg: { ...M().logoOf(L, n.name) } }; };
  const dirty = () => !!ALST.d && key(ALST.d) !== ALST.src;
  /* the airline as others would see it now */
  const shown = () => ({ n: ALST.d.n.trim() || `${S.nation.name} Airways`, c: ALST.d.c, b: ALST.d.b, p: ALST.d.p, lg: ALST.d.lg });

  function open(el) {
    const n = S.nation, dr = sdrValid('airline'), was = saved(n); Object.assign(ALST, { on: true, d: was, src: key(was), hist: [], fut: [], busy: false, why: null });
    if (dr && dr.d && typeof dr.d === 'object' && typeof dr.d.n === 'string' && clean(dr.d) && clean(dr.d).lg) { ALST.d = { ...was, ...dr.d, lg: { ...dr.d.lg } }; if (dirty()) toast('Your unsaved airline is back where you left it.'); }
    /* the region symbols, whose emblems an airline may use too */
    if (!G.syms()) G.symsLoad().then(() => { if (ALST.on && ALST.tab === 'emblem') paint(); }, () => {});
    paint(el); const b = el.querySelector('[data-als="close"]'); if (b) b.focus({ preventScroll: true });
  }
  function close(kept) {
    const el = document.getElementById('al-st'), lost = !kept && dirty(); keep(); ALST.on = false; ALST.d = null; if (el) { el.hidden = true; el.innerHTML = ''; }
    document.documentElement.classList.remove('cst-on'); render(); if (lost) toast('Closed. Your unsaved airline is kept on this device: open the Airline Studio to go on.');
    const o = ALST.opener && ALST.opener.isConnected ? ALST.opener : [...document.querySelectorAll('[data-als="open"]')].find(b => b.offsetParent); if (o) o.focus({ preventScroll: true });
  }
  const keep = () => { if (ALST.d) { if (dirty()) sdrKeep('airline', ALST.d, JSON.stringify(S.nation.aln || null)); else sdrDrop('airline'); } };
  /* a change is one step of Undo; a name typed is one step for as long as it is typed */
  function step(f, join) {
    const h = ALST.hist[ALST.hist.length - 1], was = JSON.stringify(ALST.d); if (!(join && h && h.j === join)) { ALST.hist.push({ d: was, j: join || '' }); if (ALST.hist.length > 60) ALST.hist.shift(); }
    ALST.fut = []; f(ALST.d, ALST.d.lg); if (JSON.stringify(ALST.d) === was && !join) ALST.hist.pop(); keep();
  }
  function back(from, to) { const h = from.pop(); if (!h) return; to.push({ d: JSON.stringify(ALST.d), j: '' }); ALST.d = JSON.parse(h.d); keep(); paint(); }

  /* ── what is shown ── */
  function stage() {
    const L = shown(), n = S.nation, A = M(), F = G.field(), g = L.lg, cap = n.capital || n.name, no = i => esc(G.flightNo(n, 'st' + i)), warn = g.m !== 'flag' && A.gap(g.a, g.f) < 1.6;
    return `${warn ? '<p class="als-warn" role="status">The emblem is hard to see on this badge. Choose colours further apart.</p>' : ''}<div class="als-two"><div class="als-lock lt">${A.logo(L, n, 148, 'st1', A.say(L, n))}${A.word(L, n, 25)}</div><div class="als-lock dk">${A.logo(L, n, 148, 'st2')}${A.word(L, n, 25)}</div></div>
      <div class="als-sky">${F.scene(L, n, 700, 'st3', `An aircraft of ${L.n} at its gate`, 'preserveAspectRatio="xMidYMax slice"')}<span class="als-mini" aria-hidden="true">${A.logo(L, n, 42, 'st6')}</span></div>
      <div class="als-row" aria-hidden="true"><div class="als-pass"><div><header>${A.logo(L, n, 34, 'st4')}${A.word(L, n, 17)}</header><dl><div><dt>Passenger</dt><dd>${esc(n.leader || 'You')}</dd></div><div><dt>From</dt><dd>${esc(cap)}</dd></div><div><dt>Flight</dt><dd>${no(1)}</dd></div></dl></div><div><dl style="display:grid"><div><dt>Gate</dt><dd>3</dd></div><div><dt>Seat</dt><dd>1A</dd></div></dl></div></div>
        <div class="als-bd"><p>${A.logo(L, n, 26, 'st5')}<b>${esc(L.n)}</b></p><ul>${[['On time', 1], ['Boarding', 2]].map(([t, i]) => `<li><span>${no(i)}</span><span>${t}</span></li>`).join('')}<li><span>On the maps</span>${airlineSVG(L, 26)}${airlineSVG(L, 20)}</li></ul></div></div>`;
  }
  const btn = (f, v, on, body, label) => `<button type="button" class="als-c" data-als="set" data-f="${f}" data-v="${esc(v)}" aria-pressed="${on}"${label ? ` aria-label="${esc(label)}" title="${esc(label)}"` : ''}>${body}</button>`;
  const sws = (f, on, t) => `<div><h3 id="als-h-${f}">${t}</h3><div class="als-sws" role="group" aria-labelledby="als-h-${f}">${AIR_PAINT.map((c, i) => `<button type="button" data-als="set" data-f="${f}" data-v="${i}" style="background:${c}" aria-pressed="${on === i}" aria-label="${M().COLS[i]}" title="${M().COLS[i]}"></button>`).join('')}</div></div>`;
  /* colours that go together: badge, emblem, second colour, aircraft, its second colour */
  const PALS = [['Night flight', 0, 19, 8, 20, 0], ['Red and white', 11, 20, 7, 20, 11], ['Open sky', 2, 0, 20, 20, 2], ['Rainforest', 5, 20, 6, 19, 5], ['Desert gold', 8, 17, 19, 18, 17], ['Lagoon', 3, 20, 10, 20, 3], ['Violet dusk', 15, 7, 13, 16, 15], ['Black and gold', 23, 8, 20, 23, 8], ['Coral coast', 10, 20, 0, 20, 10], ['Silver bird', 22, 21, 11, 21, 22]];
  /* the flag's own colours, as near as the paints come */
  function flagPal() { const C = (S.nation.flag && S.nation.flag.c || []).filter(c => typeof c === 'string'), A = M(), f = airNear(C[0] || '#1F3A5F'), a = [airNear(C[1] || '#FFFFFF'), airNear(C[2] || '#FFFFFF'), 20, 0].find(i => A.gap(i, f) >= 1.8), l = [airNear(C[2] || '#C79A1E'), airNear(C[1] || '#C79A1E'), 8, 2, 20].find(i => i !== f && i !== a); return [f, a, l, A.gap(f, 20) > 1.8 ? 20 : a, f]; }
  function tools() {
    const d = ALST.d, g = d.lg, L = shown(), n = S.nation, A = M(), t = ALST.tab, mk = (id, i) => btn('m', id, g.m === id, A.logo({ ...L, lg: { ...g, g: 4, k: 0, t: 0, x: 0, z: 0, m: id } }, n, 50, 'm' + i), A.markName(id));
    /* every emblem there is, kind by kind: the airline's own drawings, the region symbols and the charges the nation holds */
    if (t === 'emblem') {
      const by = { own: ['initials', 'flag'] }; for (const id of [...Object.keys(A.MARKS), ...Object.keys(G.syms() || {}), ...G.charges()]) (by[G.kindOf(id)] ||= []).push(id);
      const K = [['own', 'Your own'], ...Object.entries(G.kinds)].filter(([k]) => by[k]), one = (id, k, j) => mk(id, k + j).replace('<button ', `<button data-kd="${k}" data-q="${esc(G.norm([A.markName(id), id.startsWith('c-') ? G.words(id.slice(2)) : '', k === 'own' ? '' : G.kinds[k]].join(' ')))}" `);
      return `<div class="als-find"><input type="search" class="input" id="als-q" value="${esc(ALST.q || '')}" placeholder="Find an emblem: swallow, crown, ship" aria-label="Find an emblem" autocomplete="off"><div class="als-kds" role="group" aria-label="Kinds of emblem">${[['', 'All'], ...K].map(([k, l]) => `<button type="button" class="as-kd" data-als="kd" data-v="${k}">${l}</button>`).join('')}</div></div>
        ${K.map(([k, l]) => `<div class="als-k" data-k="${k}"><h3>${l} <i></i></h3><div class="als-g">${by[k].map((id, j) => one(id, k, j)).join('')}</div></div>`).join('')}<p class="hint als-none" role="status" hidden>No emblem matches. Try another word or kind.</p>${G.syms() ? '<p class="hint">Every charge you hold for your coat of arms is here too: those you earn or buy later join the list.</p>' : '<p class="hint">More emblems are on their way…</p>'}`;
    }
    if (t === 'badge') return `<div><h3>Its shape</h3><div class="als-g w">${A.BADGES.map((b, i) => btn('g', i, g.g === i, A.logo({ ...L, lg: { ...g, g: i } }, n, 74, 'b' + i) + b[0])).join('')}</div></div><div><h3>Behind the emblem</h3><div class="als-g w">${A.BACKS.map((b, i) => btn('k', i, g.k === i, A.logo({ ...L, lg: { ...g, k: i } }, n, 74, 'k' + i) + b)).join('')}</div>${g.m === 'flag' ? '<p class="hint">Your flag fills the whole badge, so nothing shows behind it.</p>' : ''}</div>
      <div><h3>How the emblem stands</h3><div class="als-seg" role="group" aria-label="How the emblem stands">${A.TURNS.map(([l], i) => btn('t', i, g.t === i, l)).join('')}${btn('x', g.x ? 0 : 1, !!g.x, 'Mirrored')}</div></div><div><h3>Its size</h3><div class="als-seg" role="group" aria-label="Size of the emblem">${[2, 0, 1].map(i => btn('z', i, g.z === i, A.SIZES[i][0])).join('')}</div></div>`;
    if (t === 'colours') return `<div><h3>Ready-made</h3><div class="als-g w"><button type="button" class="als-c" data-als="flagpal"><span class="als-pal">${flagPal().slice(0, 3).map(i => `<i style="background:${AIR_PAINT[i]}"></i>`).join('')}</span>From your flag</button>${PALS.map(([nm, ...c], i) => `<button type="button" class="als-c" data-als="pal" data-v="${i}"><span class="als-pal">${c.slice(0, 3).map(i => `<i style="background:${AIR_PAINT[i]}"></i>`).join('')}</span>${nm}</button>`).join('')}</div><p class="hint">Each colours the aircraft as well.</p></div>${sws('f', g.f, 'The badge')}${sws('a', g.a, 'The emblem')}${sws('l', g.l, 'The second colour')}<div><button type="button" class="als-c" data-als="swap" style="padding:6px 14px">Swap badge and emblem</button></div>`;
    if (t === 'name') { const w = ALST.why && ALST.why.n === d.n.trim() ? ALST.why.t : ''; return `<div><label for="als-nm"><h3>The airline’s name</h3></label><input class="input" id="als-nm" maxlength="${AIR_RULES.nm[1]}" autocomplete="off" value="${esc(d.n)}" placeholder="${esc(`${n.name} Airways`)}"${w ? ' aria-invalid="true" aria-describedby="als-nm-why"' : ''}>${w ? `<p class="err" id="als-nm-why" role="alert">${esc(w)}</p>` : ''}<p class="hint">${AIR_RULES.nm[0]} to ${AIR_RULES.nm[1]} characters. Leave it empty for ${esc(n.name)} Airways.</p></div><div><h3>Its lettering</h3><div class="als-g l">${A.LETTERS.map((l, i) => btn('w', i, g.w === i, A.word({ ...L, lg: { ...g, w: i } }, n, 22), `${l[0]} lettering`)).join('')}</div></div>`; }
    return `${sws('c', d.c, 'The aircraft')}${sws('b', d.b, 'Its second colour')}<div><h3>The pattern</h3><div class="als-g w">${AIR_LIV.map((l, i) => btn('p', i, d.p === i, G.field().plane({ ...L, p: i }, n, 112, 'l' + i) + l)).join('')}</div></div><div><h3>On the tail</h3><div class="als-seg" role="group" aria-label="On the tail">${A.TAILS.map((l, i) => btn('o', i, g.o === i, l)).join('')}</div></div>`;
  }
  /* the emblems shown: by kind and by what is typed, without drawing anything again */
  function find() {
    const el = document.getElementById('als-body'); if (!el || ALST.tab !== 'emblem') return; const W = G.norm(ALST.q).split(/\s+/).filter(Boolean), kd = el.querySelector(`.als-k[data-k="${ALST.kd || ''}"]`) ? ALST.kd : ''; let all = 0;
    for (const b of el.querySelectorAll('.as-kd')) { const on = b.dataset.v === kd; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
    for (const k of el.querySelectorAll('.als-k')) { let c = 0; for (const b of k.querySelectorAll('button')) { const hide = kd && b.dataset.kd !== kd || !W.every(w => b.dataset.q.includes(w)); b.hidden = !!hide; if (!hide) c++; } k.hidden = !c; k.querySelector('i').textContent = c; all += c; }
    el.querySelector('.als-none').hidden = !!all;
  }
  const TABS = [['emblem', 'Emblem'], ['badge', 'Badge'], ['colours', 'Colours'], ['name', 'Name'], ['aircraft', 'Aircraft']];
  function bar() {
    const b = (k, l, off, t) => `<button type="button" class="cst-b" data-als="${k}"${t ? ` title="${esc(t)}" aria-label="${esc(t)}"` : ''}${off ? ' disabled' : ''}>${l}</button>`;
    return `<div class="cst-bar"><h2 class="cst-h">Airline Studio</h2>${stuSwitch('airline')}<div class="cst-g">${b('undo', '↶ <span class="als-w">Undo</span>', !ALST.hist.length, 'Undo (Ctrl+Z)')}${b('redo', '↷ <span class="als-w">Redo</span>', !ALST.fut.length, 'Redo (Ctrl+Y)')}</div><div class="cst-g">${b('mix', 'Surprise me', false, 'Surprise me: another emblem, badge and colours')}</div><span class="cst-sp"></span><div class="cst-g als-end">${b('discard', 'Discard', !dirty(), 'Discard: back to the airline as it is saved')}<button type="button" class="cst-b cst-pri" data-als="save"${dirty() && !ALST.busy ? '' : ' disabled'}>${ALST.busy ? 'One moment…' : 'Save'}</button><button type="button" class="cst-b" data-als="close" aria-label="Close the Airline Studio">✕</button></div></div>`;
  }
  /* drawn again in place: the tools keep where they were scrolled to, and the button in use keeps the focus */
  function paint(el) {
    el = el || document.getElementById('al-st'); if (!el || !ALST.on || !ALST.d) return; const ae = el.contains(document.activeElement) ? document.activeElement : null, was = el.querySelector('.als-tools'), y = was && was.dataset.t === ALST.tab ? was.scrollTop : 0, y2 = el.scrollTop, sy = (el.querySelector('.als-stage') || {}).scrollTop || 0;
    const sel = !ae ? '' : ae.id ? '#' + ae.id : ae.dataset.als ? `[data-als="${ae.dataset.als}"]${ae.dataset.f ? `[data-f="${ae.dataset.f}"]` : ''}` + (ae.dataset.f === 'x' || ae.dataset.v === undefined ? '' : `[data-v="${CSS.escape(ae.dataset.v)}"]`) : '', at = ae && (ae.id === 'als-nm' || ae.id === 'als-q') ? ae.selectionStart : null;
    el.innerHTML = `${bar()}<div class="als-main"><section class="als-stage" id="als-stage" aria-label="How your airline looks">${stage()}</section><section class="als-tools" data-t="${ALST.tab}" aria-label="Tools"><div class="als-tabs" role="tablist" aria-label="What to change">${TABS.map(([k, l]) => `<button type="button" role="tab" id="als-t-${k}" data-als="tab" data-v="${k}" aria-selected="${ALST.tab === k}" aria-controls="als-body" tabindex="${ALST.tab === k ? 0 : -1}">${l}</button>`).join('')}</div><div class="als-body" id="als-body" role="tabpanel" aria-labelledby="als-t-${ALST.tab}">${tools()}</div></section></div>`;
    find(); el.querySelector('.als-tools').scrollTop = y; el.querySelector('.als-stage').scrollTop = sy; el.scrollTop = y2;
    if (sel) { const b = el.querySelector(sel); if (b && !b.disabled) { b.focus({ preventScroll: true }); if (at !== null) b.setSelectionRange(at, at); } else { const t = el.querySelector('[role="tab"][aria-selected="true"]'); if (t) t.focus({ preventScroll: true }); } }
  }
  /* only what shows the name, while it is typed */
  function live() { const s = document.getElementById('als-stage'), el = document.getElementById('al-st'); if (!s || !el) return; s.innerHTML = stage(); const b = el.querySelector('.cst-bar'); if (b) b.outerHTML = bar(); }

  /* ── what is done ── */
  function mix() {
    const A = M(), R = n => Math.floor(Math.random() * n), keys = Object.keys(A.MARKS).concat(Object.keys(G.syms() || {}), G.charges()), P = PALS[R(PALS.length)];
    step((d, g) => { Object.assign(g, { m: keys[R(keys.length)], g: R(AIR_LOGO.g), k: R(3) ? 0 : R(AIR_LOGO.k), t: R(3) ? 0 : R(AIR_LOGO.t), x: 0, z: R(4) ? 0 : 1, w: R(AIR_LOGO.w), o: R(AIR_LOGO.o), f: P[1], a: P[2], l: P[3] }); d.c = P[4]; d.b = P[5]; d.p = R(AIR_LIV.length); });
  }
  const paints = c => step((d, g) => { [g.f, g.a, g.l, d.c, d.b] = c; });
  async function save() {
    if (!dirty() || ALST.busy || !S.nation) return; let nm = ALST.d.n.trim();
    /* a name refused: the reason stands under the field until the name is another one */
    const no = t => { ALST.why = { n: ALST.d.n.trim(), t }; ALST.tab = 'name'; paint(); const i = document.getElementById('als-nm'); if (i) i.focus(); };
    if (nm && nm.length < AIR_RULES.nm[0]) { no(`An airline’s name has ${AIR_RULES.nm[0]} to ${AIR_RULES.nm[1]} characters.`); return; }
    if (nm && nm !== (S.nation.aln && S.nation.aln.n || '')) { ALST.busy = true; paint(); const r = await airNameOk(nm); ALST.busy = false; if (!ALST.on || !ALST.d) return; if (!r.nm) { no(r.why); return; } nm = r.nm; }
    const v = airlineClean({ ...ALST.d, n: nm }); if (!v || !v.lg) { paint(); toast('This airline could not be saved. Undo the last change and try again.'); return; }
    const n = clone(S.nation); n.aln = v; commit(n); saveSoon(); sdrDrop('airline'); ALST.d = saved(S.nation); ALST.src = key(ALST.d); close(true); toast(`${airlineOf(S.nation).n} flies in its new colours.`);
  }
  function on(e, el) {
    const a = el.dataset.als, f = el.dataset.f, v = el.dataset.v; if (!ALST.on || !ALST.d || ALST.busy) return;
    if (a === 'close') { close(); return; } if (a === 'save') { save(); return; } if (a === 'undo') { back(ALST.hist, ALST.fut); return; } if (a === 'redo') { back(ALST.fut, ALST.hist); return; }
    if (a === 'tab') { ALST.tab = v; paint(); /* on one column the tools start under the tabs again */ const st = document.getElementById('al-st'), up = document.getElementById('als-body').getBoundingClientRect().top - st.querySelector('.als-tabs').getBoundingClientRect().bottom; if (up < 0) st.scrollTop += up; return; }
    if (a === 'kd') { ALST.kd = v; find(); /* the kind chosen starts at its first emblem */ const t = el.closest('.als-tools'); if (t) t.scrollTop = 0; return; }
    if (a === 'mix') mix(); else if (a === 'discard') { const w = saved(S.nation); step((d, g) => { Object.assign(g, w.lg); d.n = w.n; d.c = w.c; d.b = w.b; d.p = w.p; }); }
    else if (a === 'pal') paints(PALS[+v].slice(1)); else if (a === 'flagpal') paints(flagPal()); else if (a === 'swap') step((d, g) => { [g.f, g.a] = [g.a, g.f]; });
    else if (a === 'set') step((d, g) => {
      if (f === 'm') g.m = v; else if (f === 'c' || f === 'b' || f === 'p') d[f] = +v;
      /* the badge and its emblem never have one colour: the other takes the one that is given up */
      else if (f === 'f' || f === 'a') { const o = f === 'f' ? 'a' : 'f'; if (g[o] === +v) g[o] = g[f]; g[f] = +v; } else if (f in AIR_LOGO) g[f] = +v;
    });
    else return; paint();
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('click', e => { const el = ALST.on && e.target.closest && e.target.closest('#al-st [data-als]'); if (el) on(e, el); });
    document.addEventListener('input', e => { if (ALST.on && e.target.id === 'als-q') { ALST.q = e.target.value.slice(0, 40); find(); return; } if (!ALST.on || !ALST.d || e.target.id !== 'als-nm') return; step(d => { d.n = e.target.value.slice(0, AIR_RULES.nm[1]); }, 'name'); const w = document.getElementById('als-nm-why'); if (w) { w.remove(); e.target.removeAttribute('aria-invalid'); e.target.removeAttribute('aria-describedby'); } live(); });
    document.addEventListener('keydown', e => {
      const el = ALST.on && ALST.d && document.getElementById('al-st'); if (!el) return; const typing = e.target.id === 'als-nm', c = (e.ctrlKey || e.metaKey) && !e.altKey ? e.key.toLowerCase() : '';
      if (e.key === 'Escape' && e.target.id === 'als-q' && e.target.value) { e.preventDefault(); e.stopPropagation(); e.target.value = ALST.q = ''; find(); return; }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (c === 'z' || c === 'y') { e.preventDefault(); if (c === 'y' || e.shiftKey) back(ALST.fut, ALST.hist); else back(ALST.hist, ALST.fut); return; }
      if (e.target.getAttribute && e.target.getAttribute('role') === 'tab' && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) { e.preventDefault(); const i = TABS.findIndex(t => t[0] === ALST.tab), N = TABS.length; ALST.tab = TABS[e.key === 'Home' ? 0 : e.key === 'End' ? N - 1 : (i + (e.key === 'ArrowRight' ? 1 : N - 1)) % N][0]; paint(); document.getElementById('als-t-' + ALST.tab).focus(); return; }
      if (e.key === 'Enter' && typing) { e.preventDefault(); save(); return; }
      if (e.key === 'Tab') { const L = [...el.querySelectorAll('button:not(:disabled),select,input')].filter(b => b.tabIndex >= 0 && b.offsetParent), a = L[0], z = L[L.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    }, true);
  }
  return { open, close, paint, on, dirty, stage, tools, saved, flagPal, PALS };
};
