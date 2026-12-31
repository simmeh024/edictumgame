/* ───────── the Passport Studio (31 December 2026; docs/customise.md; a lazy page) ─────────
   Where a nation designs its passport: the cover, the pages and the entry stamp other nations collect. Until now this was
   three tabs of tiles in Customise and on the Passport page, 16 screens on a laptop and 19 on a phone, each choice saved as
   it was made. Here one kind is shown at a time (on a phone a row per kind, scrolled sideways), what the nation holds comes
   first, the locked pieces are folded behind the four closest, and the charges go by kind with a search, as in the Airline
   Studio. The whole passport is on the stage beside it. A locked piece can be tried on, but not saved. Work not saved is
   kept on the device, as in the other Studios.
   G is what the game lends this file (LZ_API.ppstudio, 2026-12-31-passport-studio.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).ppstudio = function (G) {
  'use strict';
  const { S, PPS, UNLOCKS, DAY, esc, clone, toast, render, stuSwitch, sdrBase, sdrKeep, sdrDrop, sdrValid, ppDesign, ppSave, ppCoverSVG, ppPageSVG, ppBioSVG, ppStampSVG, ppHolder, ppUvTile, ppTexture, ppFoil, ppOrnament, ppEmblem, ppIconSVG,
    ppPagePattern, ppWmBld, PP_LAYS, PP_WM, PP_NUM, PP_WORDS, PP_T2, PP_TINT, PP_INK, NPC_NATIONS, czLocked, czCharge, czText, czProgMap, czUndoPush, unlockHow, uxUnlockInfo, fmtDate, CZ_LOCK } = G;

  if (typeof document !== 'undefined' && document.head && !document.getElementById('pps-css')) document.head.insertAdjacentHTML('beforeend', `<style id="pps-css">
.pps-main{display:grid;grid-template-columns:minmax(0,1fr) minmax(400px,470px);gap:8px;min-height:0}
.pps-stage,.pps-tools{position:relative;min-height:0;overflow:auto;border:1px solid var(--rule);border-radius:10px;background:var(--sheet)}
.pps-stage{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-content:center;justify-items:center;gap:22px 20px;padding:22px;background:var(--sheet-2)}
.pps-fig{display:grid;gap:8px;justify-items:center;width:min(100%,280px);margin:0;padding:0;border:0;background:none;color:var(--ink-2);font:inherit;font-size:13px;cursor:pointer}.pps-fig>span:first-child{display:block;width:100%;line-height:0;border-radius:6px;overflow:hidden}.pps-fig svg{width:100%;height:auto}.pps-fig.s{grid-column:1/-1;width:min(100%,330px)}.pps-fig.s>span:first-child{padding:16px 18px;box-sizing:border-box;background:#f6f0df}.pps-fig.on{color:var(--ink);font-weight:600}.pps-fig.on>span:first-child{outline:3px solid var(--accent);outline-offset:3px}
.pps-tabs{position:sticky;top:0;z-index:3;display:flex;background:var(--sheet);border-bottom:1px solid var(--rule)}.pps-tabs button{flex:1;min-height:46px;padding:8px 6px;border:0;border-bottom:3px solid transparent;background:none;color:var(--ink-2);font:inherit;font-size:14px;cursor:pointer}.pps-tabs button[aria-selected="true"]{color:var(--ink);font-weight:650;border-bottom-color:var(--accent)}
.pps-ks{display:flex;flex-wrap:wrap;gap:5px;padding:12px 14px 0}.pps-ks .as-kd,.pps-kds .as-kd{font-size:12.5px;padding:4px 11px}
.pps-say{margin:0;padding:9px 14px;border-bottom:1px solid var(--rule);background:var(--stamp-soft);font-size:13px;line-height:1.45}
.pps-body{display:grid;grid-template-columns:minmax(0,1fr);gap:18px;padding:14px}.pps-k>h3{margin:0 0 9px;font-size:14px;font-weight:650}.pps-k .hint{margin:8px 0 0;font-size:12.5px}.pps-k .pp-tiles{grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}.pps-k h4{margin:14px 0 7px;font-size:12.5px;font-weight:600;color:var(--ink-2)}
.pps-k .pp-tile{position:relative}.pps-k .pp-mini.wide{background:#f6f0df}.pps-k .pp-tile.locked{opacity:1;border-style:dashed;background:var(--sheet-2)}.pps-k .pp-tile.locked>:first-child{opacity:.55;filter:none}.pps-k .pp-tile:focus-visible,.pps-fig:focus-visible,.pps-tabs button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.pps-find{display:grid;gap:8px;margin:0 0 10px}.pps-find .input,.pps-k .input{width:100%;box-sizing:border-box}.pps-kds{display:flex;flex-wrap:wrap;gap:5px}.pps-k label{display:block;margin:12px 0 4px;font-size:13px;color:var(--ink-2)}.pps-k .pp-opts{margin:0}.pps-k .pp-opts+.pp-opts{margin-top:8px}
/* one column: what is being designed stays in sight over the tools, and each kind is one row scrolled sideways */
@media(max-width:1000px){.pps-main{grid-template-columns:minmax(0,1fr);min-height:auto}.pps-tools{overflow:visible;border:0;background:none}
.pps-stage{position:sticky;top:calc(-8px - env(safe-area-inset-top,0px));z-index:4;display:flex;justify-content:center;gap:14px;height:172px;padding:9px;box-shadow:0 0 0 8px var(--paper);overflow:hidden}.pps-fig{display:none;width:auto}.pps-fig.on{display:block;font-size:0}.pps-fig.on>span:first-child{outline:0;height:154px;width:auto}.pps-fig svg{height:154px;width:auto}.pps-fig.s.on>span:first-child{height:auto;margin-top:12px}.pps-fig.s svg{height:96px}
.pps-tabs{top:calc(172px - env(safe-area-inset-top,0px));margin:0 -2px}.pps-ks{display:none}.pps-body{padding:14px 2px 24px}.pps-say{position:sticky;top:calc(219px - env(safe-area-inset-top,0px));z-index:3}
.pps-k .pp-tiles{display:flex;overflow-x:auto;gap:8px;padding:2px 2px 8px;scroll-snap-type:x proximity;overscroll-behavior-x:contain}.pps-k .pp-tiles>*{flex:0 0 92px;scroll-snap-align:start}.pps-kds{flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px}.pps-kds .as-kd{flex:none;min-height:36px}}
@media(max-width:600px){.ppst .cst-h{flex:1 1 auto}.ppst .cst-bar{gap:4px 6px}.ppst .cst-bar>:not(.cst-h){order:3}.ppst .cst-bar>.als-end{order:1}.ppst .cst-sp,.ppst .cst-g::after{display:none}.ppst .als-w{display:none}}
</style>`);

  const key = d => JSON.stringify([d.c, d.g, d.s, d.hs]), J = d => JSON.stringify(d);
  const saved = n => { const d = ppDesign(n); return clone({ c: d.c, g: d.g, s: d.s, hs: n.pp && n.pp.hs || 0 }); };
  const dirty = () => !!PPS.d && key(PPS.d) !== PPS.src;
  const one = () => { try { return matchMedia('(max-width:1000px)').matches; } catch (e) { return false; } };
  /* the design as the stage shows it: the draft, wearing the locked piece that is being tried on */
  const shown = () => { const d = clone(PPS.d), t = PPS.tr; if (t) d[t.p][t.f] = t.id; return d; };
  const who = d => { const n = S.nation; return d.hs ? { ...n, pp: { ...(n.pp || {}), hs: d.hs } } : n; };
  let seq = 0;

  /* ── opened and shut ── */
  function open(el, at) {
    const n = S.nation, dr = sdrValid('passport'), was = saved(n); Object.assign(PPS, { on: true, d: was, src: key(was), hist: [], fut: [], tr: null, at: '', q: '', kd: '', all: new Set() });
    if (dr && dr.d && ['c', 'g', 's'].every(k => dr.d[k] && typeof dr.d[k] === 'object')) { PPS.d = { c: { ...was.c, ...dr.d.c }, g: { ...was.g, ...dr.d.g }, s: { ...was.s, ...dr.d.s }, hs: dr.d.hs || 0 }; if (dirty()) toast('Your unsaved passport is back where you left it.'); }
    goto(at); paint(el); const b = el.querySelector('[data-pps="close"]'); if (b) b.focus({ preventScroll: true }); pulse(el);
  }
  /* at: {tab, id} of a link to one piece, or only a tab */
  function goto(at) {
    if (!at) return; if (KINDS[at.tab] && at.tab !== PPS.tab) { PPS.tab = at.tab; PPS.g = ''; }
    const u = at.id && UNLOCKS[at.id], k = u && KINDS[PPS.tab].find(x => x.k === u.k || x.charges && (u.k === 'charge' || u.k === 'ppicon' || u.k === 'ppemb')); if (k) { PPS.g = k.f; PPS.at = at.id; }
  }
  function pulse(el) { const b = PPS.at && el.querySelector(`.pp-tile[data-v="${CSS.escape(PPS.at)}"]`); if (!b) return; b.scrollIntoView({ block: 'center', inline: 'center' }); b.focus({ preventScroll: true }); b.classList.add('cz-pulse'); setTimeout(() => b.classList.remove('cz-pulse'), 2600); }
  function close(kept) {
    const el = document.getElementById('pp-stu'), lost = !kept && dirty(); keep(); PPS.on = false; PPS.d = PPS.tr = null; if (el) { el.hidden = true; el.innerHTML = ''; }
    document.documentElement.classList.remove('cst-on'); render(); if (lost) toast('Closed. Your unsaved passport is kept on this device: open the Passport Studio to go on.');
    const o = PPS.opener && PPS.opener.isConnected ? PPS.opener : [...document.querySelectorAll('[data-pps="open"]')].find(b => b.offsetParent); if (o) o.focus({ preventScroll: true });
  }
  const keep = () => { if (PPS.d) { if (dirty()) sdrKeep('passport', PPS.d, sdrBase.passport(S.nation)); else sdrDrop('passport'); } };
  /* a change is one step of Undo; words typed are one step for as long as they are typed */
  function step(f, join) {
    const h = PPS.hist[PPS.hist.length - 1], was = J(PPS.d); if (!(join && h && h.j === join)) { PPS.hist.push({ d: was, j: join || '' }); if (PPS.hist.length > 60) PPS.hist.shift(); }
    PPS.fut = []; PPS.tr = null; f(PPS.d); if (J(PPS.d) === was && !join) PPS.hist.pop(); keep();
  }
  function back(from, to) { const h = from.pop(); if (!h) return; to.push({ d: J(PPS.d), j: '' }); PPS.d = JSON.parse(h.d); PPS.tr = null; keep(); paint(); }

  /* ── what there is to choose ──
     f: the field, k: its kind of piece, t: its name; charges: also takes the charges of the arms and the devices */
  const KINDS = {
    c: [{ f: 'col', k: 'ppcol', t: 'Colour' }, { f: 'tex', k: 'pptex', t: 'Material' }, { f: 'foil', k: 'ppfoil', t: 'Foil' }, { f: 'orn', k: 'pporn', t: 'Ornament' }, { f: 'emb', k: 'ppemb', t: 'Emblem', charges: 1 }, { f: 'word', t: 'Wording' }, { f: 'fn', k: 'ppfont', t: 'Lettering' }, { f: 'lay', t: 'Layout' }],
    g: [{ f: 'tint', k: 'pptint', t: 'Tint' }, { f: 'pat', k: 'pppat', t: 'Security print' }, { f: 'wm', k: 'ppwm', t: 'Watermark' }, { f: 'uv', k: 'ppuv', t: 'Under the UV lamp' }, { f: 'hs', t: 'Holder' }, { f: 'num', t: 'Page numbers' }],
    s: [{ f: 'sh', k: 'ppshape', t: 'Shape' }, { f: 'bd', k: 'ppbord', t: 'Border' }, { f: 'ink', k: 'ppink', t: 'Ink' }, { f: 'ic', t: 'Device', charges: 1 }, { f: 'fn', k: 'ppfont', t: 'Lettering' }, { f: 't1', t: 'Wording' }]
  };
  const TABS = [['c', 'Cover'], ['g', 'Pages'], ['s', 'Entry stamp']], idsOf = k => Object.keys(UNLOCKS).filter(id => UNLOCKS[id].k === k);
  const mini = (svg, cls) => `<span class="pp-mini${cls ? ' ' + cls : ''}">${svg}</span>`, sq = (bg, body) => mini(`<svg viewBox="0 0 100 100"><rect width="100" height="100" rx="8" fill="${bg}"/>${body}</svg>`);
  /* one piece as its tile shows it, on the design as it is */
  function pic(p, f, id, d) {
    const n = S.nation, u = UNLOCKS[id] || {}, col = (UNLOCKS[d.c.col] || {}).v || '#6b1d2a', [bg, ink] = PP_TINT[d.g.tint] || PP_TINT['pt-cream'], sid = 'pss' + (++seq), page = b => mini(`<svg viewBox="0 0 300 420"><rect width="300" height="420" fill="${bg}"/>${b}</svg>`, 'tall');
    if (f === 'col') return `<span class="pp-sw" style="background:${u.v}"></span>`; if (f === 'tint') return `<span class="pp-sw sq" style="background:${PP_TINT[id][0]};border-color:${PP_TINT[id][1]}"></span>`; if (f === 'ink') return `<span class="pp-sw" style="background:${PP_INK[id]}"></span>`;
    if (f === 'tex') { const [td, tx] = ppTexture(id, sid); return mini(`<svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice"><defs>${td}</defs><rect width="300" height="420" fill="${col}"/>${tx}</svg>`); }
    if (f === 'foil') { const [fd, pt] = ppFoil(id, sid); return mini(`<svg viewBox="0 0 60 60"><defs>${fd}</defs><rect width="60" height="60" rx="6" fill="${col}"/><text x="30" y="41" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="30" fill="${pt}">P</text></svg>`); }
    if (f === 'orn') return mini(`<svg viewBox="0 0 300 420"><rect width="300" height="420" rx="10" fill="${col}"/>${ppOrnament(id, '#e8c766')}</svg>`, 'tall');
    if (f === 'pat') return page(`<g opacity=".8">${ppPagePattern(id, ink)}</g>`); if (f === 'wm') return page(ppWmBld(id, n, ink).replace(/opacity="\.1[03]?"/, 'opacity=".45"')); if (f === 'uv') return mini(ppUvTile(n, id), 'tall');
    if (f === 'fn') { const t = String(n.name).slice(0, 12); return `<span class="pp-font" style="font-family:${u.f.replace(/"/g, '')};${u.ls ? '' : 'letter-spacing:0;'}font-size:${(17 * (u.sz || 1)).toFixed(1)}px">${esc(u.uc ? t.toUpperCase() : t)}</span>`; }
    if (f === 'sh' || f === 'bd') return mini(ppStampSVG({ ...d.s, nm: n.name, [f]: id }, Date.now()), 'wide');
    const gold = p === 'c', c = gold ? '#e8c766' : PP_INK[d.s.ink], paper = gold ? col : '#f6f0df', inner = u.k === 'charge' ? czCharge(id.slice(2), c, gold ? 'rgba(0,0,0,.28)' : 'none', true) : ppIconSVG(id, c);
    if (id === 'none') return sq(paper, '<path d="M32,32L68,68M68,32L32,68" stroke="#6d685a" stroke-width="5"/>');
    return u.k === 'ppemb' ? mini(`<svg viewBox="0 0 120 120"><rect width="120" height="120" rx="8" fill="${col}"/>${ppEmblem(id, n, '#e8c766', 60, 60, 96)}</svg>`) : sq(paper, `<g transform="translate(14,14) scale(.72)">${inner}</g>`);
  }
  function tile(p, f, id, d, name) {
    const u = UNLOCKS[id], lk = !!u && czLocked(id), on = PPS.d[p][f] === id, tr = PPS.tr && PPS.tr.p === p && PPS.tr.f === f && PPS.tr.id === id, nm = name || (u ? u.n : id);
    return `<button type="button" class="pp-tile${lk ? ' locked' : ''}${on || tr ? ' on' : ''}" data-pps="${lk ? 'try' : 'set'}" data-f="${p}.${f}" data-v="${esc(id)}" aria-pressed="${on || !!tr}" title="${esc(lk ? unlockHow(id) : nm)}">${pic(p, f, id, d)}<span class="pp-tile-n">${lk ? CZ_LOCK + '<span class="cz-sr">Locked: </span>' : ''}${esc(nm)}</span></button>`;
  }
  /* what is held, then the four locked closest to being earned, the others behind one button */
  function tiles(p, x, d, ids, first) {
    const P = czProgMap(S.nation), pf = id => (P.get(id) || { f: 0 }).f, own = ids.filter(id => !czLocked(id)), lk = ids.filter(id => czLocked(id)).sort((a, b) => pf(b) - pf(a)), k = p + x.f, open = PPS.all.has(k) || !!first && !!(PPS.kd || PPS.q), show = open ? lk : lk.slice(0, 4);
    if (!open && ids.includes(PPS.at) && lk.includes(PPS.at) && !show.includes(PPS.at)) show.unshift(PPS.at);
    const L = own.concat(show); return `<div class="pp-tiles${x.k && /col|foil|tint|ink/.test(x.f) ? ' pp-tiles-sw' : ''}${x.f === 'fn' ? ' pp-tiles-font' : ''}">${first === 1 ? tile(p, x.f, 'none', d, 'None') : ''}${L.map(id => tile(p, x.f, id, d)).join('')}</div>${lk.length > show.length ? `<p class="hint"><button type="button" class="linkish small" data-pps="all" data-v="${k}">Show ${lk.length - show.length} more to unlock</button></p>` : ''}${!L.length ? '<p class="hint" role="status">Nothing matches. Try another word or kind.</p>' : ''}`;
  }
  const opt = (p, f, v, cur, l) => `<button type="button" class="pp-opt${cur === v ? ' on' : ''}" data-pps="set" data-f="${p}.${f}" data-v="${esc(v)}" aria-pressed="${cur === v}">${esc(l)}</button>`;
  const own = (p, f, v, max, l, ph) => `<label for="pps-${f}">${l}</label><input class="input" id="pps-${f}" data-pps-t="${p}.${f}" maxlength="${max}" value="${esc(v)}" placeholder="${esc(ph || '')}" autocomplete="off">`;
  function kind(p, x, d) {
    const n = S.nation, D = PPS.d, f = x.f; let b = '';
    if (x.charges) {
      const by = { pp: p === 'c' ? idsOf('ppemb') : [], de: idsOf('ppicon') }; for (const id of idsOf('charge')) (by[G.kindOf(id)] ||= []).push(id);
      const K = [['', 'All'], ['pp', 'Passport'], ['de', 'Devices'], ...Object.entries(G.kinds)].filter(([k]) => !k || by[k] && by[k].length), W = G.norm(PPS.q).split(/\s+/).filter(Boolean), kd = by[PPS.kd] ? PPS.kd : '';
      const ids = K.flatMap(([k]) => k && (!kd || k === kd) ? by[k].filter(id => { const t = G.norm(`${UNLOCKS[id].n} ${id.startsWith('c-') ? G.words(id.slice(2)) : ''} ${G.kinds[k] || ''}`); return W.every(w => t.includes(w)); }) : []);
      b = `<div class="pps-find"><input type="search" class="input" id="pps-q" value="${esc(PPS.q)}" placeholder="Find one: swallow, crown, ship" aria-label="Find an emblem" autocomplete="off"><div class="pps-kds" role="group" aria-label="Kinds of emblem">${K.map(([k, l]) => `<button type="button" class="as-kd${k === kd ? ' on' : ''}" data-pps="kd" data-v="${k}" aria-pressed="${k === kd}">${l}</button>`).join('')}</div></div>${tiles(p, x, d, ids, p === 's' && !kd && !W.length ? 1 : 2)}`;
    } else if (f === 'word') b = `<div class="pp-opts">${PP_WORDS.map(w => opt(p, f, w, D.c.word, w)).join('')}</div>${own(p, f, PP_WORDS.includes(D.c.word) ? '' : D.c.word, 20, 'Or your own (up to 20 letters)', 'For example: DOCUMENTO DI VIAGGIO')}`;
    else if (f === 't1') b = `${own(p, 't1', D.s.t1, 24, 'Top line (empty: your nation’s name)', String(n.name).toUpperCase())}<h4>Bottom line</h4><div class="pp-opts">${PP_T2.map(w => opt(p, 't2', w, D.s.t2, w)).join('')}</div>${own(p, 't2', PP_T2.includes(D.s.t2) ? '' : D.s.t2, 20, 'Or your own (up to 20 letters)')}`;
    else if (f === 'lay') b = `<div class="pp-opts">${Object.entries(PP_LAYS).map(([k, l]) => opt(p, f, k, D.c.lay, l)).join('')}</div><div class="pp-opts">${opt(p, 'chip', 1, D.c.chip, 'Chip mark')}${opt(p, 'chip', 0, D.c.chip, 'No chip mark')}</div>`;
    else if (f === 'num') b = `<div class="pp-opts">${Object.entries(PP_NUM).map(([k, l]) => opt(p, f, k, D.g.num, l + (k === 'roman' ? ' (I, II, III)' : ' (1, 2, 3)'))).join('')}</div>`;
    else if (f === 'hs') { const h = ppHolder(who(D)); b = `<p style="margin:0 0 10px">Issued to <b>${esc(h.given + ' ' + h.sur)}</b>, born ${esc(fmtDate(h.dob))}${h.place ? ' in ' + esc(h.place) : ''}, a citizen chosen at random.</p><div class="pp-opts"><button type="button" class="pp-opt" data-pps="holder">Issue it to another citizen</button></div>`; }
    else b = `${f === 'wm' ? `<div class="pp-opts" style="margin-bottom:10px">${Object.entries(PP_WM).map(([k, l]) => opt(p, f, k, D.g.wm, l)).join('')}</div>` : ''}${tiles(p, x, d, idsOf(x.k))}${f === 'uv' ? '<p class="hint">What a border guard’s lamp shows on every page.</p>' : ''}`;
    return `<section class="pps-k" data-g="${f}"><h3>${x.t}</h3>${b}</section>`;
  }

  /* ── what is shown ── */
  function stage() {
    const d = shown(), n = who(d), v = {}, p = [], fig = (t, l, svg, cls) => `<button type="button" class="pps-fig${cls || ''}${PPS.tab === t ? ' on' : ''}" data-pps="tab" data-v="${t}" aria-label="${l}"><span aria-hidden="true">${svg}</span><span aria-hidden="true">${l}</span></button>`;
    NPC_NATIONS.slice(0, 6).forEach((o, i) => { const s = ppDesign(o).s; v[o.id] = [o.name, G.reg().id, Date.now() - i * DAY * 3, s.sh, s.bd, s.ink, s.ic, s.t1, s.t2, s.fn]; p.push(o.id); });
    return fig('c', 'Cover', ppCoverSVG(n, d.c)) + fig('g', 'Page', PPS.tab === 'g' && PPS.g === 'uv' && !one() ? ppUvTile(n, d.g.uv) : ppPageSVG(n, d, 0, p, v, {})) + fig('g', 'Identity page', ppBioSVG(n, d, {})) + fig('s', 'Entry stamp, as others collect it', ppStampSVG({ ...d.s, nm: n.name }, Date.now()), ' s');
  }
  function say() {
    const t = PPS.tr, u = t && UNLOCKS[t.id]; if (!u) return ''; const i = uxUnlockInfo(t.id);
    return `<p class="pps-say" role="status">Trying on <b>${esc(u.n)}</b>, which is not saved. ${esc(unlockHow(t.id))} <button type="button" class="linkish small" data-pps="how" data-v="${esc(t.id)}">${esc(i.label)}</button> <button type="button" class="linkish small" data-pps="untry">Take it off</button></p>`;
  }
  function bar() {
    const b = (k, l, off, t) => `<button type="button" class="cst-b" data-pps="${k}"${t ? ` title="${esc(t)}" aria-label="${esc(t)}"` : ''}${off ? ' disabled' : ''}>${l}</button>`;
    return `<div class="cst-bar"><h2 class="cst-h">Passport Studio</h2>${stuSwitch('passport')}<div class="cst-g">${b('undo', '↶ <span class="als-w">Undo</span>', !PPS.hist.length, 'Undo (Ctrl+Z)')}${b('redo', '↷ <span class="als-w">Redo</span>', !PPS.fut.length, 'Redo (Ctrl+Y)')}</div><div class="cst-g">${b('mix', 'Surprise me', false, 'Surprise me: another passport from what you hold')}</div><span class="cst-sp"></span><div class="cst-g als-end">${b('discard', 'Discard', !dirty(), 'Discard: back to the passport as it is saved')}<button type="button" class="cst-b cst-pri" data-pps="save"${dirty() ? '' : ' disabled'}>Save</button><button type="button" class="cst-b" data-pps="close" aria-label="Close the Passport Studio">✕</button></div></div>`;
  }
  /* drawn again in place: what was scrolled stays where it was, and the button in use keeps the focus */
  function paint(el) {
    el = el || document.getElementById('pp-stu'); if (!el || !PPS.on || !PPS.d) return; const K = KINDS[PPS.tab]; if (!K.some(x => x.f === PPS.g)) PPS.g = K[0].f; const g = PPS.g, d = shown(), ae = el.contains(document.activeElement) ? document.activeElement : null, narrow = one();
    const T = el.querySelector('.pps-tools'), y = T && T.dataset.t === PPS.tab + g ? T.scrollTop : 0, y2 = el.scrollTop, fresh = narrow && (!T || T.dataset.t[0] !== PPS.tab), xs = {}; for (const r of el.querySelectorAll('.pps-k')) for (const [i, w] of [...r.querySelectorAll('.pp-tiles,.pps-kds')].entries()) if (w.scrollLeft) xs[r.dataset.g + i] = w.scrollLeft;
    const sel = !ae ? '' : ae.id ? '#' + ae.id : ae.dataset.pps ? `[data-pps="${/^(set|try)$/.test(ae.dataset.pps) ? 'set' : ae.dataset.pps}"]${ae.dataset.f ? `[data-f="${ae.dataset.f}"]` : ''}${ae.dataset.v !== undefined ? `[data-v="${CSS.escape(ae.dataset.v)}"]` : ''}` : '', at = ae && ae.tagName === 'INPUT' ? ae.selectionStart : null;
    el.innerHTML = `${bar()}<div class="pps-main"><section class="pps-stage" id="pps-stage" aria-label="How your passport looks">${stage()}</section><section class="pps-tools" data-t="${PPS.tab + g}" aria-label="Tools"><div class="pps-tabs" role="tablist" aria-label="What to design">${TABS.map(([k, l]) => `<button type="button" role="tab" id="pps-t-${k}" data-pps="tab" data-v="${k}" aria-selected="${PPS.tab === k}" aria-controls="pps-body" tabindex="${PPS.tab === k ? 0 : -1}">${l}</button>`).join('')}</div>${say()}
      <div class="pps-ks" role="group" aria-label="Part">${K.map(x => `<button type="button" class="as-kd${x.f === g ? ' on' : ''}" data-pps="g" data-v="${x.f}" aria-pressed="${x.f === g}">${x.t}</button>`).join('')}</div><div class="pps-body" id="pps-body" role="tabpanel" aria-labelledby="pps-t-${PPS.tab}">${K.filter(x => narrow || x.f === g).map(x => kind(PPS.tab, x, d)).join('')}</div></section></div>`;
    el.querySelector('.pps-tools').scrollTop = y; el.scrollTop = y2; for (const r of el.querySelectorAll('.pps-k')) for (const [i, w] of [...r.querySelectorAll('.pp-tiles,.pps-kds')].entries()) if (xs[r.dataset.g + i]) w.scrollLeft = xs[r.dataset.g + i]; else if (fresh) { const o = w.querySelector('.on'); if (o) w.scrollLeft = o.offsetLeft - w.offsetLeft - 60; }/* a row begins where what is on now can be seen */
    if (sel) { const b = el.querySelector(sel) || el.querySelector(sel.replace('"set"', '"try"')); if (b && !b.disabled) { b.focus({ preventScroll: true }); if (at !== null) try { b.setSelectionRange(at, at); } catch (e) {} } else { const t = el.querySelector('[role="tab"][aria-selected="true"]'); if (t) t.focus({ preventScroll: true }); } }
  }
  /* only what shows the words, while they are typed */
  function live() { const s = document.getElementById('pps-stage'), b = document.querySelector('#pp-stu .cst-bar'); if (s) s.innerHTML = stage(); if (b) b.outerHTML = bar(); }

  /* ── what is done ── */
  function mix() {
    const R = L => L[Math.floor(Math.random() * L.length)], H = k => R(idsOf(k).filter(id => !czLocked(id))), ch = idsOf('charge').concat(idsOf('ppicon')).filter(id => !czLocked(id));
    step(d => { Object.assign(d.c, { col: H('ppcol'), tex: H('pptex'), foil: H('ppfoil'), orn: H('pporn'), emb: Math.random() < .5 ? H('ppemb') : R(ch), fn: H('ppfont'), lay: R(Object.keys(PP_LAYS)) }); Object.assign(d.g, { tint: H('pptint'), pat: H('pppat'), uv: H('ppuv') }); Object.assign(d.s, { sh: H('ppshape'), bd: H('ppbord'), ink: H('ppink'), ic: R(ch) }); });
  }
  function save() {
    if (!dirty() || !S.nation) return; const D = clone(PPS.d), was = saved(S.nation), part = (J(D.c) !== J(was.c) ? 1 : 0) | (J(D.g) !== J(was.g) || D.hs !== was.hs ? 2 : 0) | (J(D.s) !== J(was.s) ? 4 : 0);
    try { czUndoPush({ pp: S.nation.pp ? clone(S.nation.pp) : null }, 'the passport'); } catch (e) {}
    PPS.tr = null; ppSave(pp => { pp.c = D.c; pp.g = D.g; pp.s = D.s; if (D.hs) pp.hs = D.hs; }, part); sdrDrop('passport'); PPS.d = saved(S.nation); PPS.src = key(PPS.d); close(true); toast('Your passport is issued in its new design.');
  }
  function on(el) {
    const a = el.dataset.pps, v = el.dataset.v; if (a === 'close') return close(); if (a === 'save') return save(); if (a === 'undo') return back(PPS.hist, PPS.fut); if (a === 'redo') return back(PPS.fut, PPS.hist);
    PPS.at = '';
    if (a === 'tab') { const moved = v !== PPS.tab; if (moved) Object.assign(PPS, { tab: v, g: '', kd: '', q: '' }); paint(); if (moved && one()) { const st = document.getElementById('pp-stu'), up = document.getElementById('pps-body').getBoundingClientRect().top - st.querySelector('.pps-tabs').getBoundingClientRect().bottom; if (up < 0) st.scrollTop += up; } return; }
    if (a === 'how') { const i = uxUnlockInfo(v); close(); G.uxOpen(i.view, i.setup, i.target); return; }
    if (a === 'g') Object.assign(PPS, { g: v, kd: '', q: '', tr: null }); else if (a === 'kd') PPS.kd = v; else if (a === 'all') PPS.all.add(v); else if (a === 'untry') PPS.tr = null;
    else if (a === 'mix') mix(); else if (a === 'discard') { const w = saved(S.nation); step(d => Object.assign(d, w)); } else if (a === 'holder') step(d => { d.hs = 1 + Math.floor(Math.random() * 2147483646); });
    else if (a === 'set' || a === 'try') { const [p, f] = el.dataset.f.split('.'); if (a === 'try') PPS.tr = PPS.tr && PPS.tr.id === v && PPS.tr.f === f ? null : { p, f, id: v }; else step(d => { d[p][f] = f === 'chip' ? +v : v; }); }
    else return; paint();
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('click', e => { const el = PPS.on && PPS.d && e.target.closest && e.target.closest('#pp-stu [data-pps]'); if (el) on(el); });
    document.addEventListener('input', e => {
      if (!PPS.on || !PPS.d) return; if (e.target.id === 'pps-q') { PPS.q = e.target.value.slice(0, 40); paint(); return; } const t = e.target.dataset && e.target.dataset.ppsT; if (!t) return;
      const [p, f] = t.split('.'), v = czText(e.target.value, f === 't1' ? 24 : 20).toUpperCase(); step(d => { d[p][f] = v || (f === 't2' ? 'ADMITTED' : f === 'word' ? 'PASSPORT' : ''); }, f); live();
    });
    document.addEventListener('keydown', e => {
      const el = PPS.on && PPS.d && document.getElementById('pp-stu'); if (!el) return;
      /* a window that came up over the Studio (a rank-up, a battle) has the keys */
      const w = e.target.closest && e.target.closest('[aria-modal="true"]'); if (w && w !== el) return; const c = (e.ctrlKey || e.metaKey) && !e.altKey ? e.key.toLowerCase() : '';
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (e.target.id === 'pps-q' && e.target.value) { PPS.q = ''; paint(); } else if (PPS.tr) { PPS.tr = null; paint(); } else close(); return; }
      if ((c === 'z' || c === 'y') && !(e.target.tagName === 'INPUT' && e.target.id === 'pps-q')) { e.preventDefault(); if (c === 'y' || e.shiftKey) back(PPS.fut, PPS.hist); else back(PPS.hist, PPS.fut); return; }
      if (e.target.getAttribute && e.target.getAttribute('role') === 'tab' && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) { e.preventDefault(); const i = TABS.findIndex(t => t[0] === PPS.tab), N = TABS.length; Object.assign(PPS, { tab: TABS[e.key === 'Home' ? 0 : e.key === 'End' ? N - 1 : (i + (e.key === 'ArrowRight' ? 1 : N - 1)) % N][0], g: '', kd: '', q: '', at: '' }); paint(); document.getElementById('pps-t-' + PPS.tab).focus(); return; }
      if (e.key === 'Tab') { const L = [...el.querySelectorAll('button:not(:disabled),select,input')].filter(b => b.tabIndex >= 0 && b.offsetParent), a = L[0], z = L[L.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    }, true);
    let was = one(); window.addEventListener('resize', () => { const w = one(); if (w !== was) { was = w; paint(); } });
  }
  return { open, close, paint, on, dirty, saved, KINDS };
};
