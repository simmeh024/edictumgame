/* ───────── the Passport Studio (31 December 2026; docs/customise.md; a lazy page) ─────────
   Where a nation designs its passport: the cover, the pages and the entry stamp other nations collect. One kind is shown at a
   time (on a phone a row per kind, scrolled sideways), what the nation holds comes first, the locked pieces are folded behind
   the four closest, and the charges go by kind with a search, as in the Airline Studio. A locked piece can be tried on, but not
   saved. Work not saved is kept on the device, as in the other Studios.
   The piece being designed fills the stage. What is pressed on it is what the tools show; the pieces of a cover and of a stamp
   are moved, sized and turned there (game/parts/js/2026-12-31-passport-layers.js draws and checks them). The pages can have a
   print of the nation's own, all of it colours of its own once they are earned, and versions are kept, compared and opened again.
   G is what the game lends this file (LZ_API.ppstudio, 2026-12-31-passport-studio.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).ppstudio = function (G) {
  'use strict';
  const { S, PPS, UNLOCKS, DAY, esc, clone, toast, render, stuSwitch, sdrBase, sdrKeep, sdrDrop, sdrValid, ppDesign, ppSave, ppCoverSVG, ppPageSVG, ppBioSVG, ppStampSVG, ppHolder, ppUvTile, ppTexture, ppFoil, ppOrnament, ppEmblem, ppIconSVG,
    ppPagePattern, ppWmBld, PP_LAYS, PP_WM, PP_NUM, PP_WORDS, PP_T2, PP_TINT, PP_INK, NPC_NATIONS, czLocked, czCharge, czText, czProgMap, czUndoPush, unlockHow, uxUnlockInfo, fmtDate, CZ_LOCK,
    PPL, pplFix, pplRead, pplText, pplFrom, pplBody, pplCover, pplStampO, pplAt, pplDate, ppMakes, ppEntry, ppFont, ppFlagCols, ppRgb, ppTintOf, ppInkIs, ppCol, ppFoilTone, ppClear, cuContrast, PPG_IS, PPG_IN, ppGp, ppVersions, PPV_MAX } = G;

  if (typeof document !== 'undefined' && document.head && !document.getElementById('pps-css')) document.head.insertAdjacentHTML('beforeend', `<style id="pps-css">
.pps-main{display:grid;grid-template-columns:minmax(0,1fr) minmax(400px,470px);gap:8px;min-height:0}.pps-main.full{grid-template-columns:minmax(0,1fr)}.pps-main.full .pps-tools{display:none}
.pps-stage,.pps-tools{position:relative;min-height:0;border:1px solid var(--rule);border-radius:10px;background:var(--sheet)}.pps-tools{overflow:auto}
.pps-stage{display:grid;grid-template-rows:auto minmax(0,1fr) auto;overflow:hidden;background:var(--sheet-2)}
.pps-top{display:flex;align-items:center;gap:8px;padding:7px 10px;border-bottom:1px solid var(--rule);background:var(--sheet)}.pps-figs{display:flex;align-items:flex-end;gap:4px;min-width:0;flex:1}
.pps-fig{display:grid;gap:3px;justify-items:center;margin:0;padding:4px 7px;border:0;border-radius:8px;background:none;color:var(--ink-2);font:inherit;font-size:12px;line-height:1.2;cursor:pointer}.pps-fig>span:first-child{position:relative;display:block;height:56px;line-height:0;border-radius:3px;overflow:hidden}.pps-fig svg{height:56px;width:auto}.pps-fig.s>span:first-child{padding:4px 7px;height:48px;background:#f6f0df}.pps-fig.s svg{height:40px}.pps-fig:hover{background:var(--accent-soft)}.pps-fig.on{color:var(--ink);font-weight:600;background:var(--accent-soft)}.pps-fig.on>span:first-child{outline:2px solid var(--accent);outline-offset:1px}
.pps-zoom{display:flex;align-items:center;gap:2px}.pps-zoom .cst-b{min-width:34px;min-height:34px;padding:4px 7px}.pps-zoom b{min-width:46px;text-align:center;font-size:12.5px;font-weight:600;font-variant-numeric:tabular-nums}
.pps-view{container-type:size;display:flex;min-width:0;min-height:0;overflow:auto;outline:0}.pps-view:focus-visible{box-shadow:inset 0 0 0 2px var(--accent)}
.pps-canvas{flex:none;margin:auto;padding:18px}.pps-art{position:relative;width:calc(min(100cqw - 36px,(100cqh - 36px)*.7143)*var(--z,1));aspect-ratio:300/420;line-height:0;border-radius:8px;overflow:hidden;box-shadow:0 6px 22px rgba(0,0,0,.28)}.pps-art.s{box-sizing:border-box;width:calc(min(100cqw - 36px,(100cqh - 36px)*1.7,760px)*var(--z,1));aspect-ratio:auto;padding:5% 6%;background:#f6f0df}.pps-in{position:relative}.pps-art svg{display:block;width:100%;height:auto}.pps-art .pps-hit{position:absolute;inset:0;height:100%;overflow:visible}
.pps-hit [data-pps]{fill:transparent;cursor:pointer}.pps-hit [data-pps]:hover{stroke:#2f80ed;stroke-width:1.5px;vector-effect:non-scaling-stroke;stroke-dasharray:5 4}.pps-bx{fill:transparent;cursor:move;touch-action:none}.pps-hit g[data-l]:hover>.pps-bx{stroke:#2f80ed;stroke-width:1.5px;vector-effect:non-scaling-stroke;stroke-dasharray:5 4}.pps-hit g.sel>.pps-bx{stroke:#2f80ed;stroke-width:2px;vector-effect:non-scaling-stroke;stroke-dasharray:none}.pps-hd{fill:#fff;stroke:#2f80ed;stroke-width:2px;vector-effect:non-scaling-stroke;pointer-events:none}.pps-hg{fill:transparent;touch-action:none}.pps-hg[data-h="s"]{cursor:nwse-resize}.pps-hg[data-h="r"]{cursor:grab}.pps-hl{stroke:#2f80ed;stroke-width:1.5px;vector-effect:non-scaling-stroke}.pps-guide{stroke:#e0457b;stroke-width:1.2px;vector-effect:non-scaling-stroke;pointer-events:none;stroke-dasharray:5 4}
.pps-foot{display:flex;flex-wrap:wrap;align-items:center;gap:4px;min-height:40px;box-sizing:border-box;padding:4px 10px;border-top:1px solid var(--rule);background:var(--sheet);font-size:12.5px;color:var(--ink-2)}.pps-foot b{color:var(--ink);margin-right:6px}.pps-foot .cst-b{min-width:36px;min-height:32px;border-color:var(--rule);color:var(--ink)}
.pps-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px;align-content:safe center;padding:22px;overflow:auto;min-height:0}.pps-pr{display:grid;gap:12px;align-content:start;margin:0;min-width:0}.pps-pr figcaption{font-size:14px;font-weight:650;text-align:center;overflow-wrap:anywhere}.pps-pr>div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;max-width:430px;width:100%;margin:0 auto;line-height:0}.pps-pr>div>span{position:relative;display:block;border-radius:6px;overflow:hidden}.pps-pr>div>span.s{grid-column:1/-1;width:min(100%,250px);box-sizing:border-box;margin:0 auto;padding:10px 14px;background:#f6f0df}.pps-pr svg{width:100%;height:auto}
.pps-tabs{position:sticky;top:0;z-index:3;display:flex;background:var(--sheet);border-bottom:1px solid var(--rule)}.pps-tabs button{flex:1;min-height:46px;padding:8px 6px;border:0;border-bottom:3px solid transparent;background:none;color:var(--ink-2);font:inherit;font-size:14px;cursor:pointer}.pps-tabs button[aria-selected="true"]{color:var(--ink);font-weight:650;border-bottom-color:var(--accent)}
.pps-ks{display:flex;flex-wrap:wrap;gap:5px;padding:12px 14px 0}.pps-ks .as-kd,.pps-kds .as-kd{font-size:12.5px;padding:4px 11px}
.pps-say{margin:0;padding:9px 14px;border-bottom:1px solid var(--rule);background:var(--stamp-soft);font-size:13px;line-height:1.45}
.pps-body{display:grid;grid-template-columns:minmax(0,1fr);gap:18px;padding:14px}.pps-k>h3{margin:0 0 9px;font-size:14px;font-weight:650}.pps-k .hint{margin:8px 0 0;font-size:12.5px}.pps-k .pp-tiles{grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}.pps-k h4{margin:16px 0 7px;font-size:12.5px;font-weight:600;color:var(--ink-2)}
.pps-k .pp-tile{position:relative}.pps-k .pp-mini.wide{background:#f6f0df}.pps-k .pp-tile.locked{opacity:1;border-style:dashed;background:var(--sheet-2)}.pps-k .pp-tile.locked>:first-child{opacity:.55;filter:none}.pps-k .pp-tile:focus-visible,.pps-fig:focus-visible,.pps-tabs button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.pps-find{display:grid;gap:8px;margin:0 0 10px}.pps-find .input,.pps-k .input{width:100%;box-sizing:border-box}.pps-kds{display:flex;flex-wrap:wrap;gap:5px}.pps-k label{display:block;margin:12px 0 4px;font-size:13px;color:var(--ink-2)}.pps-k .pp-opts{margin:0}.pps-k .pp-opts+.pp-opts{margin-top:8px}
.pps-lays{list-style:none;margin:0;padding:0;border:1px solid var(--rule);border-radius:8px;overflow:hidden}.pps-lays li{display:flex;align-items:center;gap:2px;padding:2px 4px 2px 0;border-bottom:1px solid var(--rule)}.pps-lays li:last-child{border:0}.pps-lays li.on{background:var(--accent-soft)}.pps-lays .nm{flex:1;min-width:0;min-height:36px;padding:4px 10px;border:0;background:none;color:var(--ink);font:inherit;font-size:13.5px;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer}.pps-lays li.on .nm{font-weight:650}.pps-lays .ic{width:32px;height:32px;padding:0;border:0;border-radius:6px;background:none;color:var(--ink-2);font:inherit;cursor:pointer}.pps-lays .ic:hover:not(:disabled){background:var(--sheet);color:var(--ink)}.pps-lays .ic:disabled{opacity:.3;cursor:default}.pps-lays button:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.pps-insp{margin-top:14px;padding:2px 12px 12px;border:1px solid var(--rule);border-radius:8px;background:var(--sheet-2)}.pps-insp h4:first-child{margin-top:10px;color:var(--ink);font-size:13.5px}.pps-rs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 16px}.pps-rs label{display:flex;justify-content:space-between;margin:8px 0 2px}.pps-rs label b{color:var(--ink);font-variant-numeric:tabular-nums}.pps-rs input{width:100%;margin:0;accent-color:var(--accent)}
.pps-fo{display:flex;flex-wrap:wrap;gap:6px}.pps-fo button{display:flex;align-items:center;gap:6px;min-height:34px;padding:3px 10px 3px 4px;border:1px solid var(--rule-2);border-radius:17px;background:var(--sheet);color:var(--ink);font:inherit;font-size:12.5px;cursor:pointer}.pps-fo button.on{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent);font-weight:600}.pps-fo svg,.pps-fo i{flex:none;width:24px;height:24px;border-radius:50%}
.pps-mix{margin-top:16px;padding-top:2px;border-top:1px solid var(--rule)}.pps-mix h4{margin-top:12px}.pps-sws{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.pps-sws input[type=color]{width:56px;height:38px;padding:2px;border:1px solid var(--rule-2);border-radius:8px;background:var(--sheet);cursor:pointer}.pps-sws .sw{width:32px;height:32px;padding:0;border:1px solid var(--rule-2);border-radius:50%;cursor:pointer}.pps-sws .cst-mono{font-size:13px}.pps-ok{margin:10px 0 0;padding:8px 10px;border-radius:8px;background:var(--sheet-2);font-size:13px;line-height:1.45}.pps-ok.bad{background:var(--stamp-soft)}
.pps-vers{list-style:none;display:grid;gap:8px;margin:0;padding:0}.pps-ver{display:grid;grid-template-columns:52px minmax(0,1fr);gap:12px;align-items:center;padding:8px;border:1px solid var(--rule);border-radius:8px}.pps-ver.on{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}.pps-ver>span{position:relative;display:block;line-height:0;border-radius:3px;overflow:hidden}.pps-ver>span svg{width:100%;height:auto}.pps-ver .input{min-height:34px;font-weight:600}.pps-ver p{margin:0 0 4px;font-weight:600;font-size:13.5px}.pps-ver .row{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;margin:6px 0 0}.pps-ver .hint{margin:0}
/* one column: what is being designed stays in sight over the tools, and each kind is one row scrolled sideways */
@media(max-width:1000px){.pps-main{grid-template-columns:minmax(0,1fr);min-height:auto}.pps-tools{overflow:visible;border:0;background:none}
.pps-stage{position:sticky;top:calc(-8px - env(safe-area-inset-top,0px));z-index:4;height:236px;grid-template-rows:minmax(0,1fr) auto;box-shadow:0 0 0 8px var(--paper)}.pps-top{position:absolute;top:5px;right:5px;z-index:2;padding:0;border:0;background:none}.pps-figs{display:none}.pps-zoom{flex-direction:column;border:1px solid var(--rule);border-radius:8px;background:var(--sheet)}.pps-zoom b{display:none}.pps-zoom .cst-b{min-width:40px;min-height:40px}.pps-canvas{padding:9px}.pps-art{width:calc(min(100cqw - 18px,(100cqh - 18px)*.7143)*var(--z,1))}.pps-art.s{width:calc(min(100cqw - 110px,(100cqh - 18px)*1.6)*var(--z,1))}.pps-stage .pps-foot{min-height:0}.pps-foot:not(.has){display:none}
.pps-pair{gap:8px;padding:8px}.pps-pr{gap:6px}.pps-pr figcaption{font-size:12px}.pps-pr>div{gap:6px;width:min(100%,220px)}.pps-pr>div>span.s{display:none}
.pps-main.full .pps-stage{height:calc(100dvh - 128px);grid-template-rows:auto minmax(0,1fr) auto}.pps-main.full .pps-top{position:static;padding:5px 6px;border-bottom:1px solid var(--rule);background:var(--sheet)}.pps-main.full .pps-figs{display:flex;overflow-x:auto}.pps-main.full .pps-fig{font-size:11px;padding:4px}.pps-main.full .pps-zoom{flex-direction:row;border:0}
.pps-tabs{top:calc(236px - env(safe-area-inset-top,0px));margin:0 -2px}.pps-ks{display:none}.pps-body{padding:14px 2px 24px}.pps-say{position:sticky;top:calc(283px - env(safe-area-inset-top,0px));z-index:3}
.pps-k .pp-tiles{display:flex;overflow-x:auto;gap:8px;padding:2px 2px 8px;scroll-snap-type:x proximity;overscroll-behavior-x:contain}.pps-k .pp-tiles>*{flex:0 0 92px;scroll-snap-align:start}.pps-kds{flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px}.pps-kds .as-kd{flex:none;min-height:36px}.pps-lays .ic{width:38px;height:40px}.pps-lays .nm{min-height:42px}.pps-rs input{min-height:32px}}
@media(max-width:600px){.ppst .cst-h{flex:1 1 auto}.ppst .cst-bar{gap:4px 6px}.ppst .cst-bar>:not(.cst-h){order:3}.ppst .cst-bar>.als-end{order:1}.ppst .cst-sp,.ppst .cst-g::after{display:none}.ppst .als-w{display:none}}
</style>`);

  const key = d => JSON.stringify([d.c, d.g, d.s, d.hs]), J = d => JSON.stringify(d), cut = (v, a, b) => Math.min(b, Math.max(a, v)), slim = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v != null));
  const saved = n => { const d = ppDesign(n); return clone({ c: d.c, g: d.g, s: d.s, hs: n.pp && n.pp.hs || 0 }); };
  const dirty = () => !!PPS.d && key(PPS.d) !== PPS.src;
  const one = () => { try { return matchMedia('(max-width:1000px)').matches; } catch (e) { return false; } };
  /* the design as the stage shows it: the draft, wearing the locked piece that is being tried on */
  const shown = () => { const d = clone(PPS.d), t = PPS.tr; if (t) { d[t.p][t.f] = t.id; if (OWN[t.f]) d[t.p][OWN[t.f]] = ''; if (t.f === 'pat') d.g.gp = ''; } return d; };
  const who = d => { const n = S.nation; return d.hs ? { ...n, pp: { ...(n.pp || {}), hs: d.hs } } : n; };
  let seq = 0;

  /* ── opened and shut ── */
  function open(el, at) {
    const n = S.nation, dr = sdrValid('passport'), was = saved(n); Object.assign(PPS, { on: true, d: was, src: key(was), hist: [], fut: [], tr: null, at: '', q: '', kd: '', all: new Set(), l: -1, z: 1, big: false, v: { c: 'c', g: 'g', s: 's' }[PPS.tab] || 'c', cmp: 'saved' });
    if (dr && dr.d && ['c', 'g', 's'].every(k => dr.d[k] && typeof dr.d[k] === 'object')) { PPS.d = { c: { ...was.c, ...dr.d.c }, g: { ...was.g, ...dr.d.g }, s: { ...was.s, ...dr.d.s }, hs: dr.d.hs || 0 }; if (dirty()) toast('Your unsaved passport is back where you left it.'); }
    hands(el); goto(at); paint(el); const b = el.querySelector('[data-pps="close"]'); if (b) b.focus({ preventScroll: true }); pulse(el);
  }
  /* these two stop the browser's own scroll and zoom, so they listen on the Studio only: on the whole page they would slow every
     scroll of the game. A finger on a piece drags it (Chrome takes a drag away for scrolling once the piece is drawn again) */
  function hands(el) {
    if (el.dataset.hands) return; el.dataset.hands = '1';
    el.addEventListener('touchstart', e => { if (e.touches.length === 1 && e.target.closest('#pps-art g[data-l]')) e.preventDefault(); }, { passive: false });
    el.addEventListener('wheel', e => { if (!PPS.on || !PPS.d || !e.ctrlKey || !e.target.closest('#pps-view')) return; e.preventDefault(); const z = cut(PPS.z * (e.deltaY < 0 ? 1.15 : 1 / 1.15), 1, 5); if (z !== PPS.z) zoom(z); }, { passive: false });
  }
  /* at: {tab, id} of a link to one piece, or only a tab */
  function goto(at) {
    if (!at) return; if (KINDS[at.tab] && at.tab !== PPS.tab) toTab(at.tab);
    const u = at.id && UNLOCKS[at.id], k = u && KINDS[PPS.tab].find(x => x.k === u.k || x.f === 'col' && u.k === 'ppmix' || x.charges && (u.k === 'charge' || u.k === 'ppicon' || u.k === 'ppemb')); if (k) { PPS.g = k.f; PPS.at = at.id; }
  }
  const toTab = t => Object.assign(PPS, { tab: t, v: { c: 'c', g: 'g', s: 's' }[t] || PPS.v, g: '', kd: '', q: '', l: -1, z: 1 });
  function pulse(el) { const b = PPS.at && el.querySelector(`.pp-tile[data-v="${CSS.escape(PPS.at)}"]`) || PPS.at === 'pp-mix' && el.querySelector('.pps-mix'); if (!b) return; b.scrollIntoView({ block: 'center', inline: 'center' }); if (b.focus && b.tagName === 'BUTTON') b.focus({ preventScroll: true }); b.classList.add('cz-pulse'); setTimeout(() => b.classList.remove('cz-pulse'), 2600); }
  function close(kept) {
    const el = document.getElementById('pp-stu'), lost = !kept && dirty(); keep(); PPS.on = false; PPS.d = PPS.tr = DR = null; if (el) { el.hidden = true; el.innerHTML = ''; }
    document.documentElement.classList.remove('cst-on'); render(); if (lost) toast('Closed. Your unsaved passport is kept on this device: open the Passport Studio to go on.');
    const o = PPS.opener && PPS.opener.isConnected ? PPS.opener : [...document.querySelectorAll('[data-pps="open"]')].find(b => b.offsetParent); if (o) o.focus({ preventScroll: true });
  }
  const keep = () => { if (PPS.d) { if (dirty()) sdrKeep('passport', PPS.d, sdrBase.passport(S.nation)); else sdrDrop('passport'); } };
  /* a change is one step of Undo; words typed and a slider moved are one step for as long as they go on */
  function step(f, join) {
    const h = PPS.hist[PPS.hist.length - 1], was = J(PPS.d); if (!(join && h && h.j === join)) { PPS.hist.push({ d: was, j: join || '' }); if (PPS.hist.length > 60) PPS.hist.shift(); }
    PPS.fut = []; PPS.tr = null; f(PPS.d); if (J(PPS.d) === was && !join) PPS.hist.pop(); keep();
  }
  function back(from, to) { const h = from.pop(); if (!h) return; to.push({ d: J(PPS.d), j: '' }); PPS.d = JSON.parse(h.d); PPS.tr = null; if (PPS.l >= list().length) PPS.l = -1; keep(); paint(); }

  /* ── what there is to choose ──
     f: the field, k: its kind of piece, t: its name; charges: also takes the charges of the arms and the devices */
  const KINDS = {
    c: [{ f: 'col', k: 'ppcol', t: 'Colour' }, { f: 'L', t: 'Layout' }, { f: 'tex', k: 'pptex', t: 'Material' }, { f: 'foil', k: 'ppfoil', t: 'Foil' }, { f: 'orn', k: 'pporn', t: 'Ornament' }, { f: 'emb', k: 'ppemb', t: 'Emblem', charges: 1 }, { f: 'word', t: 'Wording' }, { f: 'fn', k: 'ppfont', t: 'Lettering' }],
    g: [{ f: 'tint', k: 'pptint', t: 'Tint' }, { f: 'pat', k: 'pppat', t: 'Security print' }, { f: 'wm', k: 'ppwm', t: 'Watermark' }, { f: 'uv', k: 'ppuv', t: 'Under the UV lamp' }, { f: 'hs', t: 'Holder' }, { f: 'num', t: 'Page numbers' }],
    s: [{ f: 'sh', k: 'ppshape', t: 'Shape' }, { f: 'L', t: 'Stamp maker' }, { f: 'bd', k: 'ppbord', t: 'Border' }, { f: 'ink', k: 'ppink', t: 'Ink' }, { f: 'ic', t: 'Device', charges: 1 }, { f: 'fn', k: 'ppfont', t: 'Lettering' }, { f: 't1', t: 'Wording' }],
    v: [{ f: 'ver', t: 'Versions' }]
  };
  /* the field a colour of the nation's own is in, beside the ready one */
  const OWN = { col: 'cc', foil: 'fc', tint: 'tc', ink: 'kc' };
  const TABS = [['c', 'Cover'], ['g', 'Pages'], ['s', 'Entry stamp'], ['v', 'Versions']], idsOf = k => Object.keys(UNLOCKS).filter(id => UNLOCKS[id].k === k);
  const SIDES = { c: ['c', 'Cover'], g: ['g', 'Page'], b: ['g', 'Identity page'], s: ['s', 'Entry stamp'] };

  /* ── the pieces of the cover and the stamp ── */
  const stampOf = d => ({ ...d.s, nm: S.nation.name });
  /* those the draft has, or the ones its ready layout is made of; none for a stamp drawn as a picture */
  function list(p, d) { p = p || PPS.tab; d = d || PPS.d; if (p !== 'c' && p !== 's' || p === 's' && !ppMakes(d.s.sh)) return []; return d[p].L ? pplRead(d[p].L, p) : pplFrom(p, S.nation, p === 's' ? stampOf(d) : d.c); }
  const setL = (f, join) => step(d => { const p = PPS.tab, a = list(p, d); f(a); d[p].L = pplText(a.map(l => pplFix(l, p)).filter(Boolean)); }, join);
  const sel = () => { const a = list(); return a[PPS.l] ? a[PPS.l] : null; };
  const pieceNm = l => ({ n: PPS.tab === 's' ? 'Top line' : 'Name of the nation', p: 'Title', w: PPS.tab === 's' ? 'Bottom line' : 'Word', d: 'Date', t: `“${l.v}”`, c: 'Chip mark', l: 'Line', o: 'Ring', b: 'Box' }[l.k] || (UNLOCKS[l.v || PPS.d[PPS.tab][PPS.tab === 's' ? 'ic' : 'emb']] || { n: 'Emblem' }).n);
  const drawO = (d, sil) => PPS.tab === 's' ? pplStampO(stampOf(d), Date.now(), 'ppx' + (++seq), ppFont(d.s.fn, 'pfn-plex'), '#000', '#000') : pplCover(who(d), d.c, { sil, id: 'ppx' + (++seq), ink: () => '#000' });
  /* which field the emblems are for: the piece that is chosen, or the emblem the design has */
  const emblem = p => { const l = sel(); return l && l.k === 'e' && l.v ? l : null; };
  const mini = (svg, cls) => `<span class="pp-mini${cls ? ' ' + cls : ''}">${svg}</span>`, sq = (bg, body) => mini(`<svg viewBox="0 0 100 100"><rect width="100" height="100" rx="8" fill="${bg}"/>${body}</svg>`);
  /* one piece as its tile shows it, on the design as it is */
  function pic(p, f, id, d) {
    const n = S.nation, u = UNLOCKS[id] || {}, col = ppCol(d.c), [bg, ink] = d.g.tc ? ppTintOf(d.g.tc) : PP_TINT[d.g.tint] || PP_TINT['pt-cream'], sid = 'pss' + (++seq), page = b => mini(`<svg viewBox="0 0 300 420"><rect width="300" height="420" fill="${bg}"/>${b}</svg>`, 'tall');
    if (f === 'col') return `<span class="pp-sw" style="background:${u.v}"></span>`; if (f === 'tint') return `<span class="pp-sw sq" style="background:${PP_TINT[id][0]};border-color:${PP_TINT[id][1]}"></span>`; if (f === 'ink' || f === 'i2') return `<span class="pp-sw" style="background:${PP_INK[id]}"></span>`;
    if (f === 'tex') { const [td, tx] = ppTexture(id, sid); return mini(`<svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice"><defs>${td}</defs><rect width="300" height="420" fill="${col}"/>${tx}</svg>`); }
    if (f === 'foil') { const [fd, pt] = ppFoil(id, sid); return mini(`<svg viewBox="0 0 60 60"><defs>${fd}</defs><rect width="60" height="60" rx="6" fill="${col}"/><text x="30" y="41" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="30" fill="${pt}">P</text></svg>`); }
    if (f === 'orn') return mini(`<svg viewBox="0 0 300 420"><rect width="300" height="420" rx="10" fill="${col}"/>${ppOrnament(id, '#e8c766')}</svg>`, 'tall');
    if (f === 'pat') return page(`<g opacity=".8">${ppPagePattern(id, ink)}</g>`); if (f === 'wm') return page(ppWmBld(id, n, ink).replace(/opacity="\.1[03]?"/, 'opacity=".45"')); if (f === 'uv') return mini(ppUvTile(n, id), 'tall');
    if (f === 'fn') { const t = String(n.name).slice(0, 12); return `<span class="pp-font" style="font-family:${u.f.replace(/"/g, '')};${u.ls ? '' : 'letter-spacing:0;'}font-size:${(17 * (u.sz || 1)).toFixed(1)}px">${esc(u.uc ? t.toUpperCase() : t)}</span>`; }
    if (f === 'sh' || f === 'bd') return mini(ppStampSVG({ ...d.s, nm: n.name, [f]: id, ...(f === 'sh' ? { L: '' } : {}) }, Date.now()), 'wide');
    const gold = p === 'c', c = gold ? '#e8c766' : ppInkIs(d.s.kc || d.s.ink, false), paper = gold ? col : '#f6f0df', inner = u.k === 'charge' ? czCharge(id.slice(2), c, gold ? 'rgba(0,0,0,.28)' : 'none', true) : ppIconSVG(id, c);
    if (id === 'none') return sq(paper, '<path d="M32,32L68,68M68,32L32,68" stroke="#6d685a" stroke-width="5"/>');
    return u.k === 'ppemb' ? mini(`<svg viewBox="0 0 120 120"><rect width="120" height="120" rx="8" fill="${col}"/>${ppEmblem(id, n, '#e8c766', 60, 60, 96)}</svg>`) : sq(paper, `<g transform="translate(14,14) scale(.72)">${inner}</g>`);
  }
  /* what is on now in this field: a colour or a print of the nation's own stands in for the ready one */
  function isOn(p, f, id) { const D = PPS.d[p], e = (f === 'emb' || f === 'ic') && emblem(p); return e ? e.v === id : D[f] === id && !(OWN[f] && D[OWN[f]]) && !(f === 'pat' && D.gp); }
  function tile(p, f, id, d, name) {
    const u = UNLOCKS[id], lk = !!u && czLocked(id), on = isOn(p, f, id), tr = PPS.tr && PPS.tr.p === p && PPS.tr.f === f && PPS.tr.id === id, nm = name || (u ? u.n : id);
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
  const slide = (k, l, v, a, z, st, u) => `<div><label for="pps-r-${k}">${l} <b id="pps-v-${k}">${v}${u || ''}</b></label><input type="range" id="pps-r-${k}" data-pps-r="${k}" data-u="${u || ''}" min="${a}" max="${z}" step="${st}" value="${v}"></div>`;
  const act = (k, l, v, on, off) => `<button type="button" class="pp-opt${on ? ' on' : ''}" data-pps="${k}" data-v="${esc(v)}"${on === undefined ? '' : ` aria-pressed="${!!on}"`}${off ? ' disabled' : ''}>${esc(l)}</button>`;

  /* ── colours of the nation's own: earned, but tried on by anyone ── */
  function mixer(p, f, t) {
    const lk = czLocked('pp-mix'), T = PPS.tr && PPS.tr.f === f ? PPS.tr.id : '', v = T || ppRgb(PPS.d[p][f]), d = shown(), base = v || (f === 'cc' ? ppCol(d.c) : f === 'fc' ? ppFoilTone(d.c.foil) || '#c99a2e' : f === 'tc' ? (PP_TINT[d.g.tint] || PP_TINT['pt-cream'])[0] : ppInkIs(d.s.ink, false)), i = lk && uxUnlockInfo('pp-mix');
    const sw = [...new Set(ppFlagCols(S.nation).concat((S.nation.flag && S.nation.flag.c || []).slice(0, 3)).map(ppRgb).filter(Boolean))].slice(0, 4);
    return `<div class="pps-mix"><h4>Or a colour of your own</h4><div class="pps-sws"><input type="color" id="pps-c-${f}" data-pps-c="${p}.${f}" value="${esc(ppRgb(base) || '#888888')}" aria-label="${t}">${v ? `<span class="cst-mono">${v.toUpperCase()}</span>` : ''}${sw.map(h => `<button type="button" class="sw" style="background:${h}" data-pps="own" data-f="${p}.${f}" data-v="${h}" aria-label="${h.toUpperCase()}, from your flag" title="From your flag"></button>`).join('')}${v && !T ? `<button type="button" class="linkish small" data-pps="own" data-f="${p}.${f}" data-v="">Back to the ready ones</button>` : ''}</div>
      ${lk ? `<p class="hint">${CZ_LOCK}You can try colours here now. To keep them: ${esc(unlockHow('pp-mix').replace(/^[A-Z]/, c => c.toLowerCase()))} <button type="button" class="linkish small" data-pps="how" data-v="pp-mix">${esc(i.label)}</button></p>` : ''}<div id="pps-ok-${f}">${check(f)}</div></div>`;
  }
  /* whether what is printed can still be read, and what the printer does about it by itself */
  function check(f) {
    const d = shown(), say = (t, bad, fix) => `<p class="pps-ok${bad ? ' bad' : ''}" role="status">${t}${fix ? ` <button type="button" class="linkish small" data-pps="clear">Make it readable</button>` : ''}</p>`;
    if (f === 'cc' || f === 'fc') { if (!d.c.cc && !d.c.fc) return ''; const t = ppFoilTone(d.c.fc || d.c.foil); if (!t) return say('A blind press has no foil: it shows by light and shadow only.'); const r = cuContrast(t, ppCol(d.c)), q = r.toFixed(1).replace(/\.0$/, ''); return r >= 3 ? say(`The foil reads well on this cover (${q} to 1).`) : say(`${r < 2 ? 'The foil can hardly be read on this cover' : 'The foil is faint on this cover'} (${q} to 1; 3 or more reads well).`, 1, !PPS.tr); }
    if (f === 'tc') { const h = ppRgb(d.g.tc); return !h ? '' : ppTintOf(h)[0] === h ? say('What is written on these pages reads well.') : say('Paper this dark would hide what is written on it, so it is printed lighter.'); }
    const h = ppRgb(d.s[f]); if (!h) return ''; const L = ppInkIs(h, false) !== h, D = ppInkIs(h, true) !== h; return say(L ? 'On light pages this ink is stamped darker, so that it can be read.' : D ? 'It reads well on light pages. On night pages it is stamped lighter.' : 'It reads well on light pages and on night pages.');
  }
  /* the foil or the cover, moved apart until the words can be read */
  function clearUp() { step(d => { const tone = ppFoilTone(d.c.fc || d.c.foil), far = h => cuContrast(h, '#000000') > cuContrast(h, '#ffffff') ? '#000000' : '#ffffff'; if (d.c.fc) d.c.fc = ppClear(d.c.fc, ppCol(d.c), 3.2, far(ppCol(d.c))); else if (tone) d.c.cc = ppClear(d.c.cc, tone, 3.2, far(tone)); }); }

  /* ── the layout: the pieces, one under the other as they lie, and what can be done with the one that is chosen ── */
  function layers(p) {
    const D = PPS.d, P = PPL[p], cover = p === 'c', a = list(p), l = sel(), n = S.nation, made = !!D[p].L;
    if (!cover && !ppMakes(D.s.sh)) return `<p class="hint" style="margin:0">The ${esc(UNLOCKS[D.s.sh].n)} is a drawing with words in places of their own. Choose a plainer shape, such as Round, Oval or Rectangle, to lay a stamp out yourself.</p><p class="row"><button type="button" class="btn ghost small" data-pps="g" data-v="sh">Choose a shape</button></p>`;
    const has = k => a.filter(x => x.k === k).length, full = a.length >= P.max, A = [...(cover ? [['n', 'Name'], ...(n.pretitle ? [['p', 'Title']] : []), ['w', 'Word']] : [['n', 'Top line'], ['w', 'Bottom line'], ['d', 'Date']]), ['t', 'Words'], ['e', cover ? 'Emblem' : 'Device'], ['l', 'Line'], ['o', 'Ring'], ['b', 'Box'], ...(cover ? [['c', 'Chip mark']] : [])];
    return `<div class="pp-opts" role="group" aria-label="Start from">${cover ? Object.entries(PP_LAYS).map(([k, t]) => act('lay', t, k, !made && D.c.lay === k)).join('') : act('lay', 'As the shape has it', '', !made)}${made ? '<span class="hint" style="margin:0;align-self:center">Yours now. Press one to start over.</span>' : ''}</div>
      <p class="hint" style="margin-bottom:10px">${cover ? 'A ready layout is a place to start.' : 'Your stamp, piece by piece.'} Drag a piece on the ${cover ? 'cover' : 'stamp'}, pull its corner to size it and the knob above it to turn it, or use the arrow keys.</p>
      <ul class="pps-lays" aria-label="Pieces, the top one first">${a.map((x, i) => [x, i]).reverse().map(([x, i]) => `<li class="${i === PPS.l ? 'on' : ''}"><button type="button" class="nm" data-pps="pick" data-v="${i}" aria-pressed="${i === PPS.l}">${esc(pieceNm(x))}</button>${[['up', '↑', 'Bring forward', i === a.length - 1], ['down', '↓', 'Send back', i === 0], ['dup', '⧉', 'Copy', full || 'npwdc'.includes(x.k) || has(x.k) >= (P.cap[x.k] || P.max)], ['del', '✕', 'Remove', a.length < 2]].map(([k, g, t, off]) => `<button type="button" class="ic" data-pps="${k}" data-v="${i}" aria-label="${t}: ${esc(pieceNm(x))}" title="${t}"${off ? ' disabled' : ''}>${g}</button>`).join('')}</li>`).join('')}</ul>
      <h4>Add a piece <span class="hint">${a.length} of ${P.max}</span></h4><div class="pp-opts">${A.map(([k, t]) => act('add', t, k, undefined, full || has(k) >= ('npwdc'.includes(k) ? 1 : P.cap[k] || P.max))).join('')}</div>
      ${l ? inspect(p, l) : ''}`;
  }
  function inspect(p, l) {
    const P = PPL[p], cover = p === 'c', word = 'npwtd'.includes(l.k), st = cover ? 1 : .5, [a, z] = word ? P.ts : 'ec'.includes(l.k) ? P.es : P.ls, D = PPS.d;
    const R = [slide('x', 'Across', l.x, 0, P.w, st), slide('y', 'Down', l.y, 0, P.h, st), slide('s', 'lob'.includes(l.k) ? 'Width' : 'Size', l.s, a, z, st), slide('r', 'Turn', l.r, -180, 180, 1, '°')];
    if (word) R.push(slide('b', 'Bend', l.b, -100, 100, 1)); if (l.k === 'l') R.push(slide('b', 'Thickness', l.b, 2, 120, 1)); if ('ob'.includes(l.k)) R.push(slide('b', 'Height', l.b, 8, 400, 1, '%'), slide('v', 'Thickness', +l.v, 2, 120, 1));
    let more = ''; if (l.k === 't') more = `<label for="pps-lt">Its words (up to 24 letters)</label><input class="input" id="pps-lt" data-pps-t="lt" maxlength="24" value="${esc(l.v === '…' ? '' : l.v)}" autocomplete="off">`;
    if (l.k === 'd') more = `<h4>Written as</h4><div class="pp-opts">${['', '1', '2'].map(v => act('ld', pplDate(Date.now(), v), v, l.v === v)).join('')}</div>`;
    if (l.k === 'e') more = `<p class="row" style="margin:10px 0 0"><button type="button" class="btn ghost small" data-pps="g" data-v="${cover ? 'emb' : 'ic'}">Choose another ${cover ? 'emblem' : 'device'}</button></p>`; if (l.k === 'w' || l.k === 'n' && !cover) more = `<p class="row" style="margin:10px 0 0"><button type="button" class="btn ghost small" data-pps="g" data-v="${cover ? 'word' : 't1'}">Change what it says</button></p>`;
    const dot = (f, t, h) => `<button type="button" class="${l.f === f ? 'on' : ''}" data-pps="lf" data-v="${f}" aria-pressed="${l.f === f}">${h}${esc(t)}</button>`, foil = f => { const id = 'psf' + (++seq), [fd, pt] = ppFoil(f, id); return `<svg viewBox="0 0 24 24" aria-hidden="true"><defs>${fd}</defs><rect width="24" height="24" fill="${ppCol(D.c)}"/><circle cx="12" cy="12" r="8" fill="${pt}"/></svg>`; };
    const ink = cover ? `<h4>Its foil</h4><div class="pps-fo">${dot('', 'As the cover', foil(D.c.fc || D.c.foil))}${idsOf('ppfoil').filter(id => !czLocked(id)).map(id => dot(id, UNLOCKS[id].n, foil(id))).join('')}</div>`
      : `<h4>Its ink</h4><div class="pps-fo">${dot('', 'First ink', `<i style="background:${ppInkIs(D.s.kc || D.s.ink, false)}"></i>`)}${D.s.i2 ? dot('2', 'Second ink', `<i style="background:${ppInkIs(D.s.i2, false)}"></i>`) : '<button type="button" data-pps="g" data-v="ink" style="padding-left:12px">Choose a second ink</button>'}</div>`;
    return `<div class="pps-insp" id="pps-insp"><h4>${esc(pieceNm(l))}</h4>${more}<div class="pps-rs">${R.join('')}</div><div class="pp-opts" style="margin-top:10px">${act('mid', 'Centre it across', 'x')}${act('mid', 'Set it straight', 'r', undefined, !l.r && !(word && l.b))}</div>${ink}</div>`;
  }

  /* ── versions: kept by hand, and the designs that were issued before ── */
  const kept = k => { const pp = S.nation.pp || {}; return Array.isArray(pp[k]) ? pp[k] : []; };
  /* a version as it can be used today: what the nation no longer holds gives way */
  function asHeld(x) { const n = S.nation, d = ppDesign({ ...n, pp: { ...(n.pp || {}), c: x.c, g: x.g, s: x.s } }); return clone({ c: d.c, g: d.g, s: d.s, hs: x.hs || 0 }); }
  function verOf(id) { if (id === 'saved') return { nm: 'As it is issued now', d: saved(S.nation) }; const x = kept(id[0] === 'v' ? 'dv' : 'dh')[+id.slice(1)]; return x ? { nm: x.nm || `Issued until ${fmtDate(x.t)}`, d: asHeld(x) } : null; }
  function versions() {
    const V = kept('dv'), H = kept('dh'), row = (id, x) => { const d = asHeld(x), v = id[0] === 'v', i = id.slice(1); return `<li class="pps-ver${PPS.cmp === id ? ' on' : ''}"><span aria-hidden="true">${ppCoverSVG(S.nation, d.c)}</span><div>${v ? `<input class="input" id="pps-n-${i}" data-pps-n="${i}" maxlength="30" value="${esc(x.nm)}" aria-label="Name of this version" autocomplete="off">` : `<p>Issued until ${esc(fmtDate(x.t))}</p>`}
      <div class="row">${v ? `<span class="hint">${esc(fmtDate(x.t))}</span>` : ''}<button type="button" class="linkish small" data-pps="cmp" data-v="${id}" aria-pressed="${PPS.cmp === id}">Compare</button><button type="button" class="linkish small" data-pps="load" data-v="${id}">Go back to it</button>${v ? `<button type="button" class="linkish small" data-pps="vdel" data-v="${i}">Delete</button>` : ''}</div></div></li>`; };
    return `<p style="margin:0 0 12px;font-size:13.5px;line-height:1.5">Keep a design before you change it. Only you see your versions.</p><p class="row" style="margin:0 0 6px"><button type="button" class="btn small" data-pps="vsave"${V.length >= PPV_MAX ? ' disabled' : ''}>Keep this design as a version</button> <span class="hint" style="margin:0">${V.length} of ${PPV_MAX}</span></p>${V.length >= PPV_MAX ? '<p class="hint">Delete one to keep another.</p>' : ''}
      ${V.length ? `<h4>Your versions</h4><ul class="pps-vers">${V.map((x, i) => row('v' + i, x)).reverse().join('')}</ul>` : ''}${H.length ? `<h4>Issued before</h4><ul class="pps-vers">${H.map((x, i) => row('h' + i, x)).reverse().join('')}</ul>` : '<p class="hint">Every design you replace is listed here by itself, the last six.</p>'}`;
  }
  function kind(p, x, d) {
    const n = S.nation, D = PPS.d, f = x.f; let b = '';
    if (x.charges) {
      const by = { pp: p === 'c' ? idsOf('ppemb') : [], de: idsOf('ppicon') }; for (const id of idsOf('charge')) (by[G.kindOf(id)] ||= []).push(id);
      const K = [['', 'All'], ['pp', 'Passport'], ['de', 'Devices'], ...Object.entries(G.kinds)].filter(([k]) => !k || by[k] && by[k].length), W = G.norm(PPS.q).split(/\s+/).filter(Boolean), kd = by[PPS.kd] ? PPS.kd : '', e = emblem(p);
      const ids = K.flatMap(([k]) => k && (!kd || k === kd) ? by[k].filter(id => { const t = G.norm(`${UNLOCKS[id].n} ${id.startsWith('c-') ? G.words(id.slice(2)) : ''} ${G.kinds[k] || ''}`); return W.every(w => t.includes(w)); }) : []);
      b = `${e ? `<p style="margin:0 0 10px;font-size:13.5px">For the piece you chose on the ${p === 'c' ? 'cover' : 'stamp'}, the <b>${esc(pieceNm(e))}</b>. <button type="button" class="linkish small" data-pps="pick" data-v="-1">Choose the ${p === 'c' ? 'main emblem' : 'main device'} instead</button></p>` : ''}<div class="pps-find"><input type="search" class="input" id="pps-q" value="${esc(PPS.q)}" placeholder="Find one: swallow, crown, ship" aria-label="Find an emblem" autocomplete="off"><div class="pps-kds" role="group" aria-label="Kinds of emblem">${K.map(([k, l]) => `<button type="button" class="as-kd${k === kd ? ' on' : ''}" data-pps="kd" data-v="${k}" aria-pressed="${k === kd}">${l}</button>`).join('')}</div></div>${tiles(p, x, d, ids, p === 's' && !e && !kd && !W.length ? 1 : 2)}`;
    } else if (f === 'L') b = layers(p); else if (f === 'ver') b = versions();
    else if (f === 'word') b = `<div class="pp-opts">${PP_WORDS.map(w => opt(p, f, w, D.c.word, w)).join('')}</div>${own(p, f, PP_WORDS.includes(D.c.word) ? '' : D.c.word, 20, 'Or your own (up to 20 letters)', 'For example: DOCUMENTO DI VIAGGIO')}`;
    else if (f === 't1') b = `${own(p, 't1', D.s.t1, 24, 'Top line (empty: your nation’s name)', String(n.name).toUpperCase())}<h4>Bottom line</h4><div class="pp-opts">${PP_T2.map(w => opt(p, 't2', w, D.s.t2, w)).join('')}</div>${own(p, 't2', PP_T2.includes(D.s.t2) ? '' : D.s.t2, 20, 'Or your own (up to 20 letters)')}`;
    else if (f === 'num') b = `<div class="pp-opts">${Object.entries(PP_NUM).map(([k, l]) => opt(p, f, k, D.g.num, l + (k === 'roman' ? ' (I, II, III)' : ' (1, 2, 3)'))).join('')}</div>`;
    else if (f === 'hs') { const h = ppHolder(who(D)); b = `<p style="margin:0 0 10px">Issued to <b>${esc(h.given + ' ' + h.sur)}</b>, born ${esc(fmtDate(h.dob))}${h.place ? ' in ' + esc(h.place) : ''}, a citizen chosen at random.</p><div class="pp-opts"><button type="button" class="pp-opt" data-pps="holder">Issue it to another citizen</button></div>`; }
    else b = `${f === 'wm' ? `<div class="pp-opts" style="margin-bottom:10px">${Object.entries(PP_WM).map(([k, l]) => opt(p, f, k, D.g.wm, l)).join('')}</div>` : ''}${f === 'pat' ? print() : ''}${tiles(p, x, d, idsOf(x.k))}${f === 'uv' ? '<p class="hint">What a border guard’s lamp shows on every page.</p>' : ''}${OWN[f] ? mixer(p, OWN[f], { col: 'Colour of the cover', foil: 'Colour of the foil', tint: 'Colour of the pages', ink: 'Colour of the ink' }[f]) : ''}${f === 'ink' ? inks(p, d) : ''}`;
    return `<section class="pps-k" data-g="${f}"><h3>${x.t}</h3>${b}</section>`;
  }
  /* the pages' own print, on sliders as the Note Studio's guilloché is */
  function print() {
    const g = ppGp(PPS.d.g.gp); return `<div class="pp-opts" style="margin-bottom:10px">${act('print', 'A ready print', '', !g)}${act('print', 'Draw your own', '1', !!g)}</div>${g ? `<div class="pps-insp" style="margin:0 0 14px"><div class="pps-rs">${slide('g0', 'Petals', g[0], PPG_IN[0][0], PPG_IN[0][1], 1)}${slide('g1', 'Depth', g[1], PPG_IN[1][0], PPG_IN[1][1], .05)}${slide('g2', 'Lines', g[2], PPG_IN[2][0], PPG_IN[2][1], 1)}${slide('g3', 'Weight', g[3], PPG_IN[3][0], PPG_IN[3][1], .1)}</div><h4>Where</h4><div class="pp-opts">${['In the middle', 'Middle and corners', 'All over'].map((t, i) => act('gat', t, i, g[4] === i)).join('')}<button type="button" class="pp-opt" data-pps="gmix">Shuffle</button></div></div>` : ''}`;
  }
  function inks(p, d) {
    const D = PPS.d.s, held = idsOf('ppink').filter(id => !czLocked(id)); return `${ppMakes(D.sh) ? `<h4>Second ink</h4><p class="hint" style="margin:0 0 8px">For the pieces you give it in the Stamp maker.</p><div class="pp-opts" style="margin-bottom:8px">${opt(p, 'i2', '', D.i2, 'None')}</div><div class="pp-tiles pp-tiles-sw">${held.map(id => tile(p, 'i2', id, d)).join('')}</div>${D.i2 ? mixer(p, 'i2', 'Colour of the second ink') : ''}` : ''}
      <h4>Wear</h4><div class="pp-opts">${[['0', 'Crisp'], ['', 'Everyday'], ['2', 'Worn'], ['3', 'Faded']].map(([v, l]) => opt(p, 'wr', v, D.wr, l)).join('')}</div>`;
  }

  /* ── the stage ── */
  const side = (v, d, n) => {
    if (v === 'c') return ppCoverSVG(n, d.c); if (v === 'b') return ppBioSVG(n, d, {}); if (v === 's') return ppStampSVG(stampOf(d), Date.now());
    if (PPS.tab === 'g' && PPS.g === 'uv' && !one()) return ppUvTile(n, d.g.uv); const V = {}, p = [];
    NPC_NATIONS.slice(0, 6).forEach((o, i) => { V[o.id] = ppEntry(o.name, G.reg().id, Date.now() - i * DAY * 3, ppDesign(o).s); p.push(o.id); }); return ppPageSVG(n, d, 0, p, V, {});
  };
  const figs = () => { const d = shown(), n = who(d); return Object.entries(SIDES).map(([k, [, l]]) => `<button type="button" class="pps-fig ${k}${PPS.v === k ? ' on' : ''}" data-pps="view" data-v="${k}" aria-pressed="${PPS.v === k}"><span aria-hidden="true">${side(k, d, n)}</span>${l}</button>`).join(''); };
  /* what can be pressed on each side, apart from its pieces: [the kind it opens, its outline, its name] */
  const PARTS = {
    c: [['c.col', 'M0,0H300V420H0Z', 'Colour'], ['c.orn', 'M0,0H300V420H0ZM40,44V376H260V44Z', 'Ornament']],
    g: [['g.pat', 'M0,0H300V420H0Z', 'Security print'], ['g.tint', 'M0,0H300V46H0Z', 'Tint'], ['g.wm', 'M150,130a80,85 0 1,0 .1,0Z', 'Watermark'], ['g.num', 'M110,398H190V420H110Z', 'Page numbers']],
    b: [['g.tint', 'M0,0H300V420H0Z', 'Tint'], ['g.hs', 'M18,62H102V170H18Z', 'Holder'], ['s.sh', 'M168,246H286V316H168Z', 'Entry stamp']],
    s: [['s.sh', 'M-6,-4H128V70H-6Z', 'Shape']]
  };
  function art() {
    const d = shown(), n = who(d), v = PPS.v, [w, h] = v === 's' ? [122, 66] : [300, 420], uv = v === 'g' && PPS.g === 'uv' && !one(), L = v === PPS.tab ? list(v, d) : [], o = L.length ? drawO(d, 1) : null;
    return `${side(v, d, n)}<svg class="pps-hit" viewBox="0 0 ${w} ${h}" aria-hidden="true">${uv ? '' : PARTS[v].filter(([k]) => k !== 'c.orn' || d.c.orn !== 'po-none').map(([k, p, t]) => `<path data-pps="part" data-v="${k}" d="${p}" fill-rule="evenodd"><title>${t}</title></path>`).join('')}${L.map((l, i) => `<g data-l="${i}" transform="${pplAt(l)}"><g opacity="0" pointer-events="none">${pplBody(l, i, o)}</g><rect class="pps-bx"/></g>`).join('')}<g class="pps-gd"></g></svg>`;
  }
  /* the frame round each piece is measured once it is on the page; the chosen one has a corner to size it and a knob to turn it */
  function marks(guide) {
    const svg = document.querySelector('#pps-art .pps-hit'); if (!svg) return; const px = svg.viewBox.baseVal.width / (svg.clientWidth || 300), pad = 5 * px, big = one() ? 20 : 13;
    for (const g of svg.querySelectorAll('g[data-l]')) {
      let b; try { b = g.firstElementChild.getBBox(); } catch (e) { continue; } const min = 26 * px, w = Math.max(b.width + 2 * pad, min), h = Math.max(b.height + 2 * pad, min), x = b.x + b.width / 2 - w / 2, y = b.y + b.height / 2 - h / 2, r = g.querySelector('.pps-bx'), on = +g.dataset.l === PPS.l;
      for (const [k, v] of Object.entries({ x, y, width: w, height: h })) r.setAttribute(k, v.toFixed(2)); g.classList.toggle('sel', on); for (const o of g.querySelectorAll('.pps-hl,.pps-hd,.pps-hg')) o.remove();
      if (on) g.insertAdjacentHTML('beforeend', `<path class="pps-hl" d="M${x + w / 2},${y}v${-22 * px}"/>${[['s', x + w, y + h], ['r', x + w / 2, y - 22 * px]].map(([k, a, c]) => `<circle class="pps-hd" cx="${a}" cy="${c}" r="${6 * px}"/><circle class="pps-hg" data-h="${k}" cx="${a}" cy="${c}" r="${big * px}"/>`).join('')}`);
    }
    const top = svg.querySelector('g[data-l].sel'), gd = svg.querySelector('.pps-gd'); if (top) svg.insertBefore(top, gd); gd.innerHTML = guide ? `<path class="pps-guide" d="${guide}"/>` : '';
  }
  function foot() {
    const l = sel(), b = (k, g, t) => `<button type="button" class="cst-b" data-pps="nud" data-v="${k}" aria-label="${t}" title="${t}">${g}</button>`; if (PPS.tab === 'v') return '';
    if (l) return `<b>${esc(pieceNm(l))}</b>${b('s-', '−', 'Smaller')}${b('s+', '+', 'Larger')}${b('r-', '⟲', 'Turn left')}${b('r+', '⟳', 'Turn right')}${b('mid', '⇔', 'Centre it across')}<button type="button" class="cst-b" data-pps="pick" data-v="-1">Done</button>`;
    return PPS.v === 's' && !list('s').length ? 'Press the stamp to choose another shape.' : PPS.v === 'c' || PPS.v === 's' ? 'Press a piece to move it, size it or turn it. Press anywhere else to change what is there.' : 'Press what you want to change.';
  }
  function stage() {
    if (PPS.tab === 'v') { const now = shown(), v = verOf(PPS.cmp) || verOf('saved'), one = (nm, d) => { const n = who(d); return `<figure class="pps-pr"><figcaption>${esc(nm)}</figcaption><div aria-hidden="true"><span>${ppCoverSVG(n, d.c)}</span><span>${side('g', d, n)}</span><span class="s">${ppStampSVG(stampOf(d), Date.now())}</span></div></figure>`; }; return `<div class="pps-pair" style="grid-row:1/-1">${one('What you are designing', now)}${one(v.nm, v.d)}</div>`; }
    const z = PPS.z, b = (k, g, t, off) => `<button type="button" class="cst-b" data-pps="${k}" aria-label="${t}" title="${t}"${off ? ' disabled' : ''}>${g}</button>`;
    return `<div class="pps-top"><div class="pps-figs" role="group" aria-label="Which side to look at">${figs()}</div><div class="pps-zoom">${b('zout', '−', 'Zoom out', z <= 1)}<b>${Math.round(z * 100)}%</b>${b('zin', '+', 'Zoom in', z >= 5)}<button type="button" class="cst-b${PPS.big ? ' on' : ''}" data-pps="big" aria-pressed="${PPS.big}" aria-label="Full stage" title="${PPS.big ? 'Show the tools' : 'Full stage: without the tools'}">⤢</button></div></div>
      <div class="pps-view" id="pps-view" tabindex="0" role="group" aria-label="${SIDES[PPS.v][1]}. Choose a piece, then move it with the arrow keys."><div class="pps-canvas"><div class="pps-art ${PPS.v}" style="--z:${z}"><div class="pps-in" id="pps-art">${art()}</div></div></div></div><div class="pps-foot${sel() ? ' has' : ''}">${foot()}</div>`;
  }
  function say() {
    const t = PPS.tr, id = t && (t.u || t.id), u = id && UNLOCKS[id]; if (!u) return ''; const i = uxUnlockInfo(id);
    return `<p class="pps-say" role="status">Trying on <b>${esc(t.u ? t.id.toUpperCase() : u.n)}</b>, which is not saved. ${esc(unlockHow(id))} <button type="button" class="linkish small" data-pps="how" data-v="${esc(id)}">${esc(i.label)}</button> <button type="button" class="linkish small" data-pps="untry">Take it off</button></p>`;
  }
  function bar() {
    const b = (k, l, off, t) => `<button type="button" class="cst-b" data-pps="${k}"${t ? ` title="${esc(t)}" aria-label="${esc(t)}"` : ''}${off ? ' disabled' : ''}>${l}</button>`;
    return `<div class="cst-bar"><h2 class="cst-h">Passport Studio</h2>${stuSwitch('passport')}<div class="cst-g">${b('undo', '↶ <span class="als-w">Undo</span>', !PPS.hist.length, 'Undo (Ctrl+Z)')}${b('redo', '↷ <span class="als-w">Redo</span>', !PPS.fut.length, 'Redo (Ctrl+Y)')}</div><div class="cst-g">${b('mix', 'Surprise me', false, 'Surprise me: another passport from what you hold')}</div><span class="cst-sp"></span><div class="cst-g als-end">${b('discard', 'Discard', !dirty(), 'Discard: back to the passport as it is saved')}<button type="button" class="cst-b cst-pri" data-pps="save"${dirty() ? '' : ' disabled'}>Save</button><button type="button" class="cst-b" data-pps="close" aria-label="Close the Passport Studio">✕</button></div></div>`;
  }
  /* drawn again in place: what was scrolled stays where it was, and the button in use keeps the focus */
  function paint(el) {
    el = el || document.getElementById('pp-stu'); if (!el || !PPS.on || !PPS.d) return; const K = KINDS[PPS.tab]; if (!K.some(x => x.f === PPS.g)) PPS.g = K[0].f; const g = PPS.g, d = shown(), ae = el.contains(document.activeElement) ? document.activeElement : null, narrow = one();
    const T = el.querySelector('.pps-tools'), y = T && T.dataset.t === PPS.tab + g ? T.scrollTop : 0, y2 = el.scrollTop, fresh = narrow && (!T || T.dataset.t[0] !== PPS.tab), xs = {}, W = el.querySelector('.pps-view'), wz = W && { v: W.dataset.v, x: (W.scrollLeft + W.clientWidth / 2) / W.scrollWidth, y: (W.scrollTop + W.clientHeight / 2) / W.scrollHeight }; for (const r of el.querySelectorAll('.pps-k')) for (const [i, w] of [...r.querySelectorAll('.pp-tiles,.pps-kds')].entries()) if (w.scrollLeft) xs[r.dataset.g + i] = w.scrollLeft;
    const sl = !ae ? '' : ae.id ? '#' + ae.id : ae.dataset.pps ? `[data-pps="${/^(set|try)$/.test(ae.dataset.pps) ? 'set' : ae.dataset.pps}"]${ae.dataset.f ? `[data-f="${ae.dataset.f}"]` : ''}${ae.dataset.v !== undefined ? `[data-v="${CSS.escape(ae.dataset.v)}"]` : ''}` : '', at = ae && ae.tagName === 'INPUT' && /^(text|search)$/.test(ae.type) ? ae.selectionStart : null;
    el.innerHTML = `${bar()}<div class="pps-main${PPS.big && PPS.tab !== 'v' ? ' full' : ''}"><section class="pps-stage" id="pps-stage" aria-label="How your passport looks">${stage()}</section><section class="pps-tools" data-t="${PPS.tab + g}" aria-label="Tools"><div class="pps-tabs" role="tablist" aria-label="What to design">${TABS.map(([k, l]) => `<button type="button" role="tab" id="pps-t-${k}" data-pps="tab" data-v="${k}" aria-selected="${PPS.tab === k}" aria-controls="pps-body" tabindex="${PPS.tab === k ? 0 : -1}">${l}</button>`).join('')}</div>${say()}
      ${K.length > 1 ? `<div class="pps-ks" role="group" aria-label="Part">${K.map(x => `<button type="button" class="as-kd${x.f === g ? ' on' : ''}" data-pps="g" data-v="${x.f}" aria-pressed="${x.f === g}">${x.t}</button>`).join('')}</div>` : ''}<div class="pps-body" id="pps-body" role="tabpanel" aria-labelledby="pps-t-${PPS.tab}">${K.filter(x => narrow || x.f === g).map(x => kind(PPS.tab, x, d)).join('')}</div></section></div>`;
    el.querySelector('.pps-tools').scrollTop = y; el.scrollTop = y2; for (const r of el.querySelectorAll('.pps-k')) for (const [i, w] of [...r.querySelectorAll('.pp-tiles,.pps-kds')].entries()) if (xs[r.dataset.g + i]) w.scrollLeft = xs[r.dataset.g + i]; else if (fresh) { const o = w.querySelector('.on'); if (o) w.scrollLeft = o.offsetLeft - w.offsetLeft - 60; }/* a row begins where what is on now can be seen */
    /* zoomed in, the same spot stays in the middle */
    const V = el.querySelector('.pps-view'); if (V) { V.dataset.v = PPS.v; if (wz && wz.v === PPS.v) { V.scrollLeft = wz.x * V.scrollWidth - V.clientWidth / 2; V.scrollTop = wz.y * V.scrollHeight - V.clientHeight / 2; } marks(); }
    if (sl) { const b = el.querySelector(sl) || el.querySelector(sl.replace('"set"', '"try"')); if (b && !b.disabled) { b.focus({ preventScroll: true }); if (at !== null) try { b.setSelectionRange(at, at); } catch (e) {} } else { const t = el.querySelector('[role="tab"][aria-selected="true"]'); if (t && t.offsetParent) t.focus({ preventScroll: true }); else if (V) V.focus({ preventScroll: true }); } }
  }
  /* only what shows the change, while words are typed, a slider moves or a piece is dragged; the small ones follow a moment later */
  let lt = 0, rf = 0, lg = '';
  function live(guide) {
    lg = guide || ''; if (!rf) rf = requestAnimationFrame(() => { rf = 0; const a = document.getElementById('pps-art'); if (a && PPS.d) { a.innerHTML = art(); marks(lg); } });
    clearTimeout(lt); lt = setTimeout(() => { if (!PPS.on || !PPS.d) return; const f = document.querySelector('#pp-stu .pps-figs'), b = document.querySelector('#pp-stu .cst-bar'); if (f && f.offsetParent) f.innerHTML = figs(); if (b && !b.contains(document.activeElement)) b.outerHTML = bar(); }, 140);
  }

  /* ── what is done ── */
  function mix() {
    const R = L => L[Math.floor(Math.random() * L.length)], H = k => R(idsOf(k).filter(id => !czLocked(id))), ch = idsOf('charge').concat(idsOf('ppicon')).filter(id => !czLocked(id)); PPS.l = -1;
    step(d => { Object.assign(d.c, { col: H('ppcol'), tex: H('pptex'), foil: H('ppfoil'), orn: H('pporn'), emb: Math.random() < .5 ? H('ppemb') : R(ch), fn: H('ppfont'), lay: R(Object.keys(PP_LAYS)), cc: '', fc: '', L: '' }); Object.assign(d.g, { tint: H('pptint'), pat: H('pppat'), uv: H('ppuv'), tc: '', gp: '' }); Object.assign(d.s, { sh: H('ppshape'), bd: H('ppbord'), ink: H('ppink'), ic: R(ch), kc: '', i2: '', L: '' }); });
  }
  const asVer = d => ({ c: slim(d.c), g: slim(d.g), s: slim(d.s), ...(d.hs ? { hs: d.hs } : {}) });
  function save() {
    if (!dirty() || !S.nation) return; const D = clone(PPS.d), was = saved(S.nation), part = (J(D.c) !== J(was.c) ? 1 : 0) | (J(D.g) !== J(was.g) || D.hs !== was.hs ? 2 : 0) | (J(D.s) !== J(was.s) ? 4 : 0);
    try { czUndoPush({ pp: S.nation.pp ? clone(S.nation.pp) : null }, 'the passport'); } catch (e) {}
    PPS.tr = null; ppSave(pp => { const v = asVer(D); pp.c = v.c; pp.g = v.g; pp.s = v.s; if (D.hs) pp.hs = D.hs; pp.dh = (pp.dh || []).concat({ t: Date.now(), ...asVer(was) }).slice(-6); }, part); sdrDrop('passport'); PPS.d = saved(S.nation); PPS.src = key(PPS.d); close(true); toast('Your passport is issued in its new design.');
  }
  const zoom = z => { PPS.z = cut(z, 1, 5); paint(); };
  /* where a new piece has the most room: on the middle line, as far as can be from what is there (a ring or a box goes round it) */
  function room(k, s, a, P) {
    if ('ob'.includes(k)) return P.h / 2; const half = (k, s) => k === 'l' ? P.h * .01 : s / 2, B = a.filter(l => !'ob'.includes(l.k)), top = P.h * (P.w > 200 ? .1 : .2); let y = P.h / 2, best = -1e9;
    for (let i = 0; i <= 40; i++) { const at = top + (P.h - 2 * top) * i / 40, gap = Math.min(P.h, ...B.map(l => Math.abs(l.y - at) - half(l.k, l.s) - half(k, s))) - Math.abs(at - P.h / 2) * .02; if (gap > best) { best = gap; y = at; } }
    return Math.round(y);
  }
  /* a new piece, chosen */
  function add(k) {
    const p = PPS.tab, P = PPL[p], c = p === 'c', a = list(p), held = idsOf('charge').concat(idsOf('ppicon')).filter(id => !czLocked(id)), used = a.filter(l => l.k === 'e').map(l => l.v), at = { n: [c ? 24 : 7, 0, ''], p: [12, 0, ''], w: [c ? 15 : 6, 0, ''], d: [7.2, 0, ''], t: [c ? 14 : 6, 0, 'WORDS'], e: [c ? 60 : 16, 0, held.find(id => !used.includes(id)) || held[0] || ''], c: [28, 0, ''], l: [c ? 160 : 60, c ? 14 : 8, ''], o: [c ? 160 : 44, 100, String(P.th)], b: [c ? 200 : 70, c ? 60 : 40, String(P.th)] }[k];
    setL(L => { L.push({ k, x: P.w / 2, y: room(k, at[0], a, P), s: at[0], r: 0, b: at[1], f: '', v: at[2] }); }); PPS.l = list(p).length - 1; PPS.g = 'L';
  }
  const change = (f, join) => setL(a => { const l = a[PPS.l]; if (l) f(l); }, join);
  function nudge(k, big) {
    const s = PPL[PPS.tab].w > 200 ? 1 : .5, m = big ? 10 : 1; change(l => { if (k === 'ArrowLeft') l.x -= s * m; else if (k === 'ArrowRight') l.x += s * m; else if (k === 'ArrowUp') l.y -= s * m; else if (k === 'ArrowDown') l.y += s * m; else if (k === 's-') l.s /= 1.08; else if (k === 's+') l.s = Math.max(l.s * 1.08, l.s + .2); else if (k === 'r-') l.r = turn(l.r - 5); else if (k === 'r+') l.r = turn(l.r + 5); else if (k === 'mid') l.x = PPL[PPS.tab].w / 2; }, 'nud' + k + PPS.l);
  }
  const turn = r => { r = Math.round(r) % 360; return r > 180 ? r - 360 : r <= -180 ? r + 360 : r; };
  function on(el) {
    const a = el.dataset.pps, v = el.dataset.v; if (a === 'close') return close(); if (a === 'save') return save(); if (a === 'undo') return back(PPS.hist, PPS.fut); if (a === 'redo') return back(PPS.fut, PPS.hist);
    PPS.at = ''; const p = PPS.tab;
    if (a === 'tab') { const moved = v !== p; if (moved) toTab(v); paint(); if (moved && one()) { const st = document.getElementById('pp-stu'), up = document.getElementById('pps-body').getBoundingClientRect().top - st.querySelector('.pps-tabs').getBoundingClientRect().bottom; if (up < 0) st.scrollTop += up; } return; }
    if (a === 'view') { const t = SIDES[v][0]; if (t !== p) toTab(t); PPS.v = v; PPS.z = 1; PPS.l = -1; paint(); return; }
    if (a === 'part') { const [t, f] = v.split('.'); PPS.l = -1; if (t !== p) { toTab(t); PPS.v = t; } if (f !== PPS.g) Object.assign(PPS, { g: f, kd: '', q: '', tr: null }); paint(); shew(f); return; }
    if (a === 'zin') return zoom(PPS.z + .5); if (a === 'zout') return zoom(PPS.z - .5); if (a === 'big') { PPS.big = !PPS.big; paint(); return; }
    if (a === 'how') { const i = uxUnlockInfo(v); close(); G.uxOpen(i.view, i.setup, i.target); return; }
    if (a === 'g') { Object.assign(PPS, { g: v, kd: '', q: '', tr: null }); paint(); if (one()) shew(v); return; }
    if (a === 'kd') PPS.kd = v; else if (a === 'all') PPS.all.add(v); else if (a === 'untry') PPS.tr = null;
    else if (a === 'mix') mix(); else if (a === 'discard') { const w = saved(S.nation); PPS.l = -1; step(d => Object.assign(d, w)); } else if (a === 'holder') step(d => { d.hs = 1 + Math.floor(Math.random() * 2147483646); });
    else if (a === 'set' || a === 'try') {
      const [q, f] = el.dataset.f.split('.'), e = (f === 'emb' || f === 'ic') && emblem(q); if (a === 'try') PPS.tr = PPS.tr && PPS.tr.id === v && PPS.tr.f === f ? null : { p: q, f, id: v };
      else if (e) change(l => { l.v = v; }); else step(d => { d[q][f] = v; if (OWN[f]) d[q][OWN[f]] = ''; if (f === 'pat') d.g.gp = ''; if (f === 'i2' && !v && d.s.L) d.s.L = pplText(pplRead(d.s.L, 's').map(l => ({ ...l, f: '' }))); });
    } else if (a === 'own') { const [q, f] = el.dataset.f.split('.'); mixTo(q, f, v); } else if (a === 'clear') clearUp();
    else if (a === 'print') step(d => { d.g.gp = v ? PPG_IS.join() : ''; }); else if (a === 'gat') gp(4, +v); else if (a === 'gmix') { const r = i => PPG_IN[i][0] + Math.random() * (PPG_IN[i][1] - PPG_IN[i][0]), g = ppGp(PPS.d.g.gp) || PPG_IS; step(d => { d.g.gp = ppGp([Math.round(r(0)), r(1).toFixed(2), Math.round(r(2)), (.3 + Math.random() * .6).toFixed(1), g[4]].join()).join(); }); }
    else if (a === 'lay') { PPS.l = -1; step(d => { d[p].L = ''; if (v) d.c.lay = v; }); } else if (a === 'add') add(v); else if (a === 'pick') PPS.l = +v;
    else if (a === 'up' || a === 'down') { const i = +v, j = i + (a === 'up' ? 1 : -1); setL(L => { [L[i], L[j]] = [L[j], L[i]]; }); PPS.l = j; } else if (a === 'dup') { setL(L => { const l = L[+v]; L.push({ ...l, x: l.x + PPL[p].w * .05, y: l.y + PPL[p].h * .05 }); }); PPS.l = list(p).length - 1; } else if (a === 'del') drop(+v);
    else if (a === 'lf') change(l => { l.f = v; }); else if (a === 'ld') change(l => { l.v = v; }); else if (a === 'mid') change(l => { if (v === 'x') l.x = PPL[p].w / 2; else { l.r = 0; if ('npwtd'.includes(l.k)) l.b = 0; } }); else if (a === 'nud') nudge(v);
    else if (a === 'vsave') { const V = kept('dv'), nm = 'Version ' + (Math.max(0, ...V.map(x => +(/^Version (\d+)$/.exec(x.nm) || [0, 0])[1])) + 1); ppVersions(L => L.concat({ nm, t: Date.now(), ...asVer(PPS.d) })); PPS.cmp = 'v' + (kept('dv').length - 1); toast(`Kept as “${nm}”.`); }
    else if (a === 'vdel') { const x = kept('dv')[+v]; if (x) { ppVersions(L => L.filter((y, i) => i !== +v)); PPS.cmp = 'saved'; toast(`“${x.nm}” is deleted.`); } } else if (a === 'cmp') PPS.cmp = PPS.cmp === v ? 'saved' : v;
    else if (a === 'load') { const x = verOf(v); if (x) { PPS.l = -1; step(d => Object.assign(d, x.d)); toast('This design is back on the stage. Save it to issue it again.'); } }
    else return; paint();
  }
  /* on a phone every kind is on the page: the one pressed on the stage comes under it */
  function shew(f) { if (!one()) return; const st = document.getElementById('pp-stu'), k = st.querySelector(`.pps-k[data-g="${f}"]`); if (k) st.scrollTop += k.getBoundingClientRect().top - st.querySelector('.pps-tabs').getBoundingClientRect().bottom - 10; }
  function drop(i) { if (list().length < 2) return; setL(L => { L.splice(i, 1); }); PPS.l = -1; }
  const gp = (i, v, join) => step(d => { const g = ppGp(d.g.gp) || PPG_IS.slice(); g[i] = v; d.g.gp = ppGp(g.join()).join(); }, join);
  /* a colour of the nation's own: put on, or tried on while it is not earned */
  function mixTo(p, f, v, join) {
    v = ppRgb(v); if (v && czLocked('pp-mix')) { PPS.tr = { p, f, id: v, u: 'pp-mix' }; return; } if (!v && f === 'i2') v = PPS.d.s.ink;
    step(d => { d[p][f] = v; if (f === 'tc' && v && d.g.tint === 'pt-night') d.g.tint = 'pt-cream'; }, join);
  }

  /* ── a piece taken by the hand ── */
  let DR = null;
  function spot(e) { const s = document.querySelector('#pps-art .pps-hit'), m = s && s.getScreenCTM(); if (!m) return null; const q = m.inverse(); return { x: e.clientX * q.a + e.clientY * q.c + q.e, y: e.clientX * q.b + e.clientY * q.d + q.f }; }
  function down(e) {
    const g = PPS.on && PPS.d && !e.button && e.target.closest && e.target.closest('#pps-art g[data-l]'); if (!g || DR) return; const i = +g.dataset.l, l = list()[i], at = spot(e); if (!l || !at) return;
    e.preventDefault(); DR = { i, l, at, h: e.target.dataset.h || 'm', id: e.pointerId, was: J(PPS.d), sx: e.clientX, sy: e.clientY, moved: false }; if (PPS.l !== i) { PPS.l = i; marks(); } const V = document.getElementById('pps-view'); V.focus({ preventScroll: true }); try { V.setPointerCapture(e.pointerId); } catch (x) {}
  }
  function drag(e) {
    if (!DR || e.pointerId !== DR.id || !PPS.d) return; if (!DR.moved && Math.hypot(e.clientX - DR.sx, e.clientY - DR.sy) < 4) return; const q = spot(e); if (!q) return; DR.moved = true; e.preventDefault();
    const p = PPS.tab, P = PPL[p], l = { ...DR.l }, a = DR.at, u = P.w / (document.getElementById('pps-art').clientWidth || 300), near = 6 * u; let guide = '';
    if (DR.h === 'm') {
      l.x += q.x - a.x; l.y += q.y - a.y; if (e.shiftKey) { if (Math.abs(q.x - a.x) > Math.abs(q.y - a.y)) l.y = DR.l.y; else l.x = DR.l.x; }
      const X = [P.w / 2, ...DR.o || (DR.o = list().filter((x, i) => i !== DR.i).map(x => x.x))].find(x => Math.abs(x - l.x) < near); if (X !== undefined && !e.altKey) { l.x = X; guide = `M${X},0V${P.h}`; } if (p === 's' && Math.abs(l.y - P.h / 2) < near && !e.altKey) { l.y = P.h / 2; guide += `M0,${P.h / 2}H${P.w}`; }
    } else if (DR.h === 's') l.s = DR.l.s * Math.hypot(q.x - l.x, q.y - l.y) / Math.max(1, Math.hypot(a.x - l.x, a.y - l.y));
    else { const r = turn(DR.l.r + (Math.atan2(q.y - l.y, q.x - l.x) - Math.atan2(a.y - l.y, a.x - l.x)) * 180 / Math.PI), s = Math.round(r / 15) * 15; l.r = turn(e.shiftKey || Math.abs(r - s) < 3 ? s : r); }
    const L = list(p); L[DR.i] = pplFix(l, p) || DR.l; PPS.d[p].L = pplText(L); DR.g = guide; live(guide);
  }
  function up(e) {
    if (!DR || e.pointerId !== DR.id) return; const D = DR; DR = null; lg = ''; if (!PPS.d) return;
    if (D.moved) { const now = PPS.d; PPS.d = JSON.parse(D.was); if (e.type === 'pointercancel') { paint(); return; } step(d => Object.assign(d, now)); }
    /* pressed, not moved: its tools */
    if (PPS.g !== 'L') Object.assign(PPS, { g: 'L', kd: '', q: '', tr: null }); paint(); if (!D.moved) { const b = document.getElementById('pps-insp'); if (b && !one() && !PPS.big) b.scrollIntoView({ block: 'nearest' }); }
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('pointerdown', down); document.addEventListener('pointermove', drag, { passive: false }); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    document.addEventListener('click', e => { const el = PPS.on && PPS.d && e.target.closest && e.target.closest('#pp-stu [data-pps]'); if (el) on(el); });
    document.addEventListener('input', e => {
      if (!PPS.on || !PPS.d) return; if (e.target.id === 'pps-q') { PPS.q = e.target.value.slice(0, 40); paint(); return; } const s = e.target.dataset || {}, el = e.target;
      if (s.ppsC) { const [p, f] = s.ppsC.split('.'); mixTo(p, f, el.value, 'c' + f); const k = document.getElementById('pps-ok-' + f); if (k) k.innerHTML = check(f); live(); return; }
      if (s.ppsR) { const k = s.ppsR, v = +el.value, b = document.getElementById('pps-v-' + k); if (k[0] === 'g') gp(+k[1], v, k); else change(l => { l[k] = k === 'v' ? String(v) : v; }, 'r' + k + PPS.l); if (b) b.textContent = v + (s.u || ''); live(); return; }
      const t = s.ppsT; if (!t) return; if (t === 'lt') { change(l => { l.v = czText(el.value, 24).toUpperCase() || '…'; }, 'lt' + PPS.l); live(); return; }
      const [p, f] = t.split('.'), v = czText(el.value, f === 't1' ? 24 : 20).toUpperCase(); step(d => { d[p][f] = v || (f === 't2' ? 'ADMITTED' : f === 'word' ? 'PASSPORT' : ''); }, f); live();
    });
    /* a slider or a colour let go of: the tools say what is on now */
    document.addEventListener('change', e => { const s = PPS.on && PPS.d && e.target.dataset; if (!s) return; if (s.ppsC || s.ppsR) paint(); else if (s.ppsN !== undefined) { const nm = czText(e.target.value, 30).replace(/[<>]/g, ''), i = +s.ppsN; if (nm) ppVersions(L => L.map((x, j) => j === i ? { ...x, nm } : x)); paint(); } });
    document.addEventListener('keydown', e => {
      const el = PPS.on && PPS.d && document.getElementById('pp-stu'); if (!el) return;
      /* a window that came up over the Studio (a rank-up, a battle) has the keys */
      const w = e.target.closest && e.target.closest('[aria-modal="true"]'); if (w && w !== el) return; const c = (e.ctrlKey || e.metaKey) && !e.altKey ? e.key.toLowerCase() : '', stg = e.target.id === 'pps-view';
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (e.target.id === 'pps-q' && e.target.value) { PPS.q = ''; paint(); } else if (PPS.tr) { PPS.tr = null; paint(); } else if (stg && PPS.l >= 0) { PPS.l = -1; paint(); } else if (PPS.big) { PPS.big = false; paint(); } else close(); return; }
      if ((c === 'z' || c === 'y') && !(e.target.tagName === 'INPUT' && e.target.id === 'pps-q')) { e.preventDefault(); if (c === 'y' || e.shiftKey) back(PPS.fut, PPS.hist); else back(PPS.hist, PPS.fut); return; }
      if (stg && !c && sel()) { if (/^Arrow/.test(e.key)) { e.preventDefault(); nudge(e.key, e.shiftKey); live(); return; } if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); drop(PPS.l); paint(); return; } }
      if (stg && !c && (e.key === '+' || e.key === '=' || e.key === '-')) { e.preventDefault(); zoom(PPS.z + (e.key === '-' ? -.5 : .5)); return; }
      if (e.target.getAttribute && e.target.getAttribute('role') === 'tab' && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) { e.preventDefault(); const i = TABS.findIndex(t => t[0] === PPS.tab), N = TABS.length; toTab(TABS[e.key === 'Home' ? 0 : e.key === 'End' ? N - 1 : (i + (e.key === 'ArrowRight' ? 1 : N - 1)) % N][0]); PPS.at = ''; paint(); document.getElementById('pps-t-' + PPS.tab).focus(); return; }
      if (e.key === 'Tab') { const L = [...el.querySelectorAll('button:not(:disabled),select,input,[tabindex="0"]')].filter(b => b.tabIndex >= 0 && b.offsetParent), a = L[0], z = L[L.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    }, true);
    let was = one(); window.addEventListener('resize', () => { const w = one(); if (w !== was) { was = w; paint(); } else if (PPS.on && PPS.d) marks(); });
  }
  return { open, close, paint, on, dirty, saved, KINDS, list };
};
