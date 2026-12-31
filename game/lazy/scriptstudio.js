/* ───────── the Script Studio (a lazy page since 31 December 2026; docs/script-studio.md) ─────────
   The nation's script on one screen: the alphabet, the pen and its ink, single letters (another family's sign, one drawn
   again, one locked, one drawn by hand), alphabets kept to compare, and every place the script is seen. The drawing itself
   stays in the game (0430-nation-script.js), because every nation's script is on its page; only the designing is here.
   SCS is the game's: what is open, the draft (d), its history, the tab (tab) and what the stage shows (see). A draft not
   saved is kept on the device, as in the other Studios.
   G is what the game lends this file (LZ_API.scriptstudio, 2026-12-31-script-studio.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).scriptstudio = function (G) {
  'use strict';
  const { S, SCS, esc, hash, clone, commit, toast, render, cz, cuOf, cuNoteSVG, cuCoinSVG, cuNest, flagSVG, czDefaultArms, czArmsSVG, lpClass, lpGlyph, dmSignN, dmWaxN, annoOf, fmtDate, cstDown, idCard, myId, stuBar, sdrKeep, sdrDrop, sdrValid, sdrBase, CZ_TICK, still, airlineOf, scrPlate,
    SCR_FAM, SCR_TM, SCR_INK, SCR_ON, SCR_RD, SCR_CT, SCR_NM, SCR_CP, SCR_JN, SCR_FX, SCR_GP, SCR_HT, SCR_W, SCR_H, SCR_SL, SCR_ABC, SCR_DIR, SCR_MAX, SCR_BRUSH, SCR_BRF, SCR_NRD, SCR_VER, scrVerFit,
    scrClean, scrDef, scrOf, scrFamOf, scrSet, scrAlike, scrLay, scrPaths, scrInkP, scrSk, scrSVG, scrLine, scrRow, scrInk, scrFamLine, scrWith, scrSmooth, scrSample, scrSampleZ, scrEdParse, scrEdCode } = G;
  const own = (t, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(t, k), $ = id => document.getElementById(id), r2 = v => Math.round(v * 100) / 100;

  /* ── words ── */
  const SEE = { key: 'The key', title: 'Nation page', arms: 'Arms', note: 'Banknote', coin: 'Coin', letter: 'Letter', pass: 'Identity card', town: 'Map and towns', cmp: 'Side by side', charter: 'Charter card' };
  const SEE_ON = { title: 'title', arms: 'arms', note: 'note', val: 'note', coin: 'coin', sign: 'letter', pass: 'pass', map: 'town', city: 'town', air: 'town', edict: 'town' };
  const TABS = { style: 'Alphabet', pen: 'Pen and ink', one: 'One letter', kept: 'Kept' };
  const LAB = { f: 'Alphabet', w: 'Weight', tm: 'Ends', ink: 'Ink', mx: 'Blended in', dr: 'Direction', rd: 'Roundness', ct: 'Thick and thin', nm: 'Numerals', cp: 'First letters', jn: 'Joined', fx: 'Effect' };
  const NUMS = new Set(['w', 'rd', 'ct', 'cp']);
  const FAM_H = {ang:'Straight cuts on a stave, as if carved in wood or stone',brush:'Strokes of a brush, thick in the middle and fine at the ends',wedge:'Wedges pressed into wet clay',loop:'Rings, hooks and curls',dot:'Bars and dots hanging from a line',knot:'Bands that loop and cross, mirrored left and right',ink:'Brush strokes pressed and lifted inside a square, after the ink-brush calligraphy of East Asia. Every sign is invented: none is a real character',stamp:'Bold rings, diamonds, bars and dots, as if pressed onto cloth with a carved stamp, after the stamped and woven cloth of West Africa. Every sign is invented',mod:'One even line, right angles and rounded corners, as on a modern sign or logo',rom:'Capitals as if cut in stone, after the inscriptions of Rome: thick and thin from a chisel-edged brush, serifs, and a dot between the words. Most signs carry a mark of their own: they are signs of your script, not Latin letters',chan:'A flowing hand for decrees and letters: each sign runs into the next, written with a broad nib held at an angle, so the downstrokes swell and the joins are hairlines',mos:'Small square tiles, each laid a little askew, as in the lettering of a Roman mosaic floor',star:'Stars of three sizes joined by fine lines, as on a chart of the night sky: each sign is a small constellation of its own, its brightest star a four-pointed spark',blk:'A dense, upright book hand for charters and decrees, after the black letter of medieval Europe: narrow strokes from a broad nib, broken into diamonds at the head and the foot. Every sign carries a mark of its own: they are signs of your script, not Latin letters',stn:'Heavy strokes cut through a stencil, as on crates and road signs: wherever two strokes meet or a shape closes, a narrow bridge of bare paper holds the stencil together, or its middle would fall out',spr:'A fine stem with leaves, buds and tendrils, as in the margins of an old herbal. The stem is only a stalk: the leaves are what you read, by how many there are, which side they grow on and how high',cord:'Cords that hang from a twisted rope, with knots tied in them, as records were once kept: you read a sign by how many cords it has, how long they are, and where the knots sit',seal:'White lines cut out of a solid block, as on a carved seal pressed in ink: each word is a row of blocks',pict:'Small flat pictures (a fish, a key, a lighthouse), each standing for a letter. Every nation has its own thirty-six, in an order of its own'};
  const DIR_H = {ltr:'The line starts at the left, as this one does.',rtl:'The line starts at the right; the letters keep their shape.',ttb:'Each word stands in a column, read from the top, and the columns run from right to left. Your nation page and the Studio set your words in columns; the arms, banknotes, letters and the title under your name keep a line.',bou:'Every other word runs back the other way with its letters mirrored, as an ox turns the plough at the end of a furrow.'};
  const RNG = {
    sl: ['Slant', v => v ? Math.abs(v) + '° ' + (v > 0 ? 'forward' : 'back') : 'upright', -SCR_SL, SCR_SL, 1, 0],
    gp: ['Room between the letters', v => v ? (v > 0 ? '+' + v : '−' + -v) : 'as drawn', SCR_GP[0], SCR_GP[1], 1, 0],
    ht: ['Shape of the letters', v => v < 100 ? 'wider' : v > 100 ? 'taller' : 'as drawn', SCR_HT[0], SCR_HT[1], 5, 100],
    mp: ['Share of the blend', v => v + '%', 10, 90, 10, 30] };
  const GD = { coarse: [2.5, 2, 'Coarse'], fine: [1, 1, 'Fine'], finer: [.5, .5, 'Finest'] };
  const TF = { sans: "'Hiragino Sans','Yu Gothic','Noto Sans CJK JP','Noto Sans JP','Microsoft YaHei','Malgun Gothic',sans-serif", serif: "'Hiragino Mincho ProN','Yu Mincho','Noto Serif CJK JP','Noto Serif JP','SimSun','Batang',serif" };

  if (typeof document !== 'undefined' && document.head && !$('scs-css')) document.head.insertAdjacentHTML('beforeend', `<style id="scs-css">
.scs-cv{display:flex;flex-direction:column;align-items:center;overflow:auto;padding:12px;touch-action:auto}
.scs-cv>:first-child{margin-top:auto}.scs-cv>:last-child{margin-bottom:auto}
.scs-sheet{display:grid;gap:4px;justify-items:center;text-align:center;padding:22px 18px;background:var(--sheet);border:1px solid var(--rule);border-radius:10px;width:min(660px,94%);box-sizing:border-box}
.scs-sheet .scr-l{justify-content:center}.scs-sheet .scr-big svg.scr{height:3em}.scs-sheet .scr-l svg.scr{height:2em}.scs-sheet .scr-pl{margin-bottom:10px}
.scs-key{width:100%;grid-template-columns:repeat(auto-fill,minmax(48px,1fr))}.scs-key .scr-k svg.scr{height:32px}
.scs-hero .hero-pre{margin:0;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--ink-2)}.scs-hero .hero-name{font:700 30px Cinzel,Georgia,serif;margin:0}.scs-hero .hero-scr svg.scr{height:2em}.scs-hero .hero-motto{margin:0;font-style:italic}
.scs-on{padding:8px 10px;display:grid;gap:8px}.scs-ck{display:flex;gap:7px;align-items:flex-start;font-size:12.5px;cursor:pointer}.scs-ck input{accent-color:var(--accent);margin-top:2px}.scs-al .cz-tick{margin:0;flex:none}.scs-al{margin:0;font-size:12.5px;color:var(--ink-2);display:flex;gap:5px;align-items:center}
.scs-fams{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.scs-fam{display:grid;gap:5px;justify-items:center;padding:9px 4px 7px;border:1px solid var(--rule);border-radius:8px;background:var(--sheet);cursor:pointer;font:inherit;font-size:12px;color:var(--ink)}
.scs-fam svg.scr{height:30px;width:auto;max-width:100%}.scs-fam.on{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent-soft)}.scs-fam:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.scs-sw0{background:linear-gradient(135deg,var(--paper) 50%,var(--ink) 50%)}.scst .cst-sw.on{outline:2px solid var(--accent);outline-offset:1px}
.scs-fig{width:min(420px,90%)}.scs-fig svg{width:100%;height:auto;display:block}.scs-fig-w{width:min(560px,94%)}.scs-fig-c{width:min(340px,78%)}.scs-fig-c svg{box-shadow:0 4px 14px rgba(0,0,0,.2);border-radius:4px}
.scs-ch-acts{justify-content:center;gap:8px;margin-top:12px}
.scs-letter{width:min(460px,92%)}.scs-letter .bub{max-width:none;margin:0}
.scs-line{margin:0;padding:6px 10px;border-top:1px solid var(--rule);font-size:12.5px}
.scs-fi{font-size:22px;line-height:28px;height:28px}
.cst-card.scs-use svg.scr{width:auto!important;height:24px;max-width:96px}.scs-use{min-width:72px;align-content:end}
.scs-sheet .scr-l.scr-v svg.scr{height:auto;width:calc(2em * var(--k,1))}.scs-sheet .scr-big.scr-v svg.scr{width:calc(3em * var(--k,1))}
.scr-keys button.scr-k{font:inherit;color:inherit;cursor:pointer;position:relative}.scr-keys button.scr-k:hover{border-color:var(--ink-3)}
.scr-keys button.scr-k.on{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent-soft)}.scr-keys button.scr-k:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.scs-key .scr-k.own::after,.scs-key .scr-k.fam::after{content:'';position:absolute;top:3px;right:3px;width:6px;height:6px;border-radius:50%;background:var(--accent)}.scs-key .scr-k.fam::after{background:none;border:1.5px solid var(--accent);width:4px;height:4px}
.scs-lh{display:flex;align-items:center;justify-content:space-between;gap:8px}.scs-lh .cst-b{border-color:var(--rule)}.scs-lc{font:700 28px Cinzel,Georgia,serif;margin:0;text-align:center}
.scs-lfrom{margin:0}
.scs-lfs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
.scs-lf{display:grid;gap:3px;justify-items:center;padding:6px 2px 4px;border:1px solid var(--rule);border-radius:7px;background:var(--sheet);cursor:pointer;font:inherit;font-size:10.5px;line-height:1.2;color:var(--ink)}
.scs-lf svg.scr{height:30px;width:auto;max-width:100%}.scs-lf.on{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent-soft)}.scs-lf:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.scs-edit{display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:center;padding:8px}
.scs-grid{width:min(340px,78vw);height:auto;background:var(--sheet);border:1px solid var(--rule);border-radius:10px;touch-action:none;color:var(--ink);cursor:crosshair;user-select:none}
.scs-sk{fill:none;stroke:var(--ink-3);stroke-width:.09;stroke-dasharray:.25 .2;pointer-events:none}.scs-sk.on{stroke:var(--accent);stroke-width:.14;stroke-dasharray:none}
.scs-hd{fill:var(--sheet);stroke:var(--ink-3);stroke-width:.09;cursor:move}.scs-hd.first{stroke-width:.16}.scs-hd.on{stroke:var(--accent);stroke-width:.14}.scs-hd.sel{fill:var(--accent)}
.scs-tr{fill:var(--ink);opacity:.13;pointer-events:none}
.scs-grid.dots{cursor:cell}
.scs-stroke{display:grid;gap:8px;padding:8px;border:1px solid var(--rule);border-radius:8px;background:var(--sheet-2)}.scs-which{margin:0;font-weight:600;color:var(--ink)}
.scs-trrow{display:flex;gap:6px;align-items:center}.scs-trrow .input{width:4.2em;font-size:18px;text-align:center;padding:2px 4px}
.scs-grid:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.scs-box{fill:none;stroke:var(--rule-2);stroke-width:.06;stroke-dasharray:.3 .25}
.scs-nd{fill:var(--ink-3)}.scs-nd.on{fill:var(--accent)}
.scs-hit{fill:var(--accent);fill-opacity:0;cursor:crosshair}.scs-hit:hover{fill-opacity:.16}
.scs-ghost{opacity:.18}.scs-own{color:var(--ink);opacity:.9}
.scs-cur{fill:none;stroke:var(--accent);stroke-width:.55;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:.7 .35}
.scs-kc{fill:none;stroke:var(--accent);stroke-width:.14;opacity:0}.scs-grid:focus .scs-kc{opacity:1}
.scs-edit-side{display:grid;gap:4px;justify-items:center;text-align:center;flex:1 1 140px;min-width:0;max-width:260px}.scs-hold{visibility:hidden}.scs-big svg.scr{height:120px;width:auto}
.scs-h{margin:6px 0 0;padding-top:10px;border-top:1px solid var(--rule);font-size:13px;font-weight:600;color:var(--ink);display:flex;justify-content:space-between;gap:8px;align-items:baseline}.cst-tp>.scs-h:first-child{margin-top:0;padding-top:0;border-top:0}
.scs-ends{display:flex;justify-content:space-between;font-size:11px;color:var(--ink-2)}.scs-ends i{font-style:normal}.scst .cst-sws input.on{outline:2px solid var(--accent);outline-offset:1px}
.scs-key .scr-k{position:relative}.scs-lk{width:9px;height:11px;color:var(--accent)}.scs-key .scr-k .scs-lk{position:absolute;top:3px;left:4px}.scs-key .scr-k.twin{border-color:#b7791f}.scs-lacts .cst-b{display:inline-flex;gap:6px;align-items:center}.scs-lacts .cst-b.on{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent-soft)}
.scs-play{border-color:var(--rule);margin:2px 0 6px}
.scs-fig-n{width:min(300px,72%)}.scs-pass{width:100%;height:auto;display:block;border-radius:14px}.scs-pass.old{opacity:.55}
.scs-town{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;width:min(640px,96%)}.scs-town figure{margin:0;display:grid;gap:5px;align-content:start}.scs-town figure:first-child{grid-column:1/-1}.scs-town figcaption{font-size:12px;color:var(--ink-2)}
.scs-map{display:block;width:100%;height:auto;border-radius:8px}.scs-pl{display:grid;gap:4px;align-content:center;min-height:104px;padding:12px 14px;border:1px solid var(--rule);border-radius:8px;background:var(--sheet)}.scs-pl .eyebrow,.scs-pl h3{margin:0}
.scs-cmp{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px;width:100%}.scs-cc{display:grid;gap:9px;align-content:start;min-width:0;padding:12px 14px;border:1px solid var(--rule);border-radius:9px;background:var(--sheet)}.scs-cc.on{border-color:var(--accent)}.scs-cc h3{margin:0;font-size:13px;font-weight:600}.scs-cc .hint{margin:0}.scs-cc .scr-l svg.scr{height:1.7em}.scs-cc .scr-big svg.scr{height:2.4em}
.scs-knm .input{flex:1;width:auto;font-size:13px;text-align:left;padding:5px 8px}.scs-kf{margin:0;display:grid;gap:5px;padding:9px 10px;border:1px solid var(--rule);border-radius:8px}.scs-kf .scr-l svg.scr{height:1.8em}.scs-kf figcaption{font-size:12px;color:var(--ink-2)}
.scs-use .scs-fp{display:grid;place-items:center;width:84px;height:48px;overflow:hidden;border-radius:4px}.scs-fp svg:not(.scr){display:block;width:100%!important;height:100%!important;max-width:84px;max-height:48px}.scs-fp .scs-mini{width:336px;transform:scale(.25);transform-origin:0 0;margin:0 -252px -150px 0;text-align:left}.scs-fp .scs-letter{width:336px}.scs-fp .scs-mini .cst-chip{display:none}
.scs-strip{display:none}
.scw-s{stroke-dasharray:1 1;stroke-dashoffset:1;animation:scw-s var(--l) linear var(--d) forwards}.scw-r{opacity:0;animation:scw-r var(--l) linear var(--d) forwards}
@keyframes scw-s{to{stroke-dashoffset:0}}@keyframes scw-r{to{opacity:1}}
@media (max-width:1000px){
.scst{display:flex;flex-direction:column}.scst>*{flex:none}.scst .cst-main{display:flex;flex-direction:column;order:3}.scst #scs-stage{order:0}.scst #scs-right{order:1}.scst #scs-left{order:2}.scst #scs-film{order:2}
.scst .scs-strip{display:flex;order:1;position:sticky;top:-1px;z-index:4;align-items:center;justify-content:center;min-height:44px;margin:0 0 8px;padding:6px 12px;border:1px solid var(--rule);border-radius:10px;background:var(--sheet)}.scs-strip .scr-l svg.scr{height:1.7em}.scs-strip .scr-l{flex-wrap:nowrap;overflow:hidden}
.scst .cst-tabs{top:43px}.scst .cst-b,.scst .cst-tab{min-height:40px}.scst .cst-sw{width:34px;height:34px}.scs-ck{min-height:36px;align-items:center!important}.scst #scs-stage .cst-hist{display:none}
.scs-key{grid-template-columns:repeat(9,minmax(0,1fr));gap:4px}.scs-key .scr-k{padding:5px 1px 3px;min-height:44px}.scs-key .scr-k svg.scr{height:22px}.scs-sheet{width:100%;padding:16px 10px}.scst .cst-cv{padding:8px}
}
@media (max-height:640px) and (min-width:1001px){.scs-big svg.scr{height:64px}.scs-edit{gap:8px}}
@media (max-width:560px){.scs-town{grid-template-columns:minmax(0,1fr)}}
</style>`);

  /* ── the draft, its history and the way in and out ── */
  const N = () => S.nation, draft = n => JSON.parse(JSON.stringify(scrOf(n)));
  const same = (a, b) => JSON.stringify(scrClean(a)) === JSON.stringify(scrClean(b));
  function dirty() { const n = N(); return !!(SCS.d && n && !same(SCS.d, scrOf(n))); }
  /* the shell (the dialog, the page behind it) is the game's: scsOpen, scsClose */
  function open(see) {
    const n = N(); if (!n) return; Object.assign(SCS, { d: draft(n), hist: [], fut: [], see: own(SEE, see) ? see : 'key', ed: null }); if (!own(TABS, SCS.tab)) SCS.tab = 'style';
    const k = sdrValid('script'); if (k && k.d && typeof k.d === 'object') { SCS.d = Object.assign(scrDef(n), scrClean(k.d) || {}); toast('Your unsaved script is back where you left it.'); }
    paint(); requestAnimationFrame(() => { const b = $('scs-close'); if (b) b.focus({ preventScroll: true }); });
  }
  function act(label, f) { SCS.hist.push({ l: label, d: JSON.stringify(SCS.d) }); if (SCS.hist.length > 40) SCS.hist.shift(); SCS.fut = []; f(SCS.d); }
  function undo(quiet) { const h = SCS.hist.pop(); if (!h) return; SCS.fut.push({ l: h.l, d: JSON.stringify(SCS.d) }); SCS.d = JSON.parse(h.d); if (!quiet) paint(); }
  function redo() { const h = SCS.fut.pop(); if (!h) return; SCS.hist.push({ l: h.l, d: JSON.stringify(SCS.d) }); SCS.d = JSON.parse(h.d); paint(); }
  function save() {
    const n = N(), v = scrClean(SCS.d); if (!n || !v) return; if (!dirty() && n.scr) { toast('Your script is already saved as it is here.'); return; }
    const m = clone(n); m.scr = v; commit(m); if (!S.nation || JSON.stringify(S.nation.scr) !== JSON.stringify(v)) { toast('Your script could not be saved here.'); return; }
    SCS.hist = []; SCS.fut = []; toast('Your script is saved.'); paint();
  }

  /* ── alphabets kept beside the one in use (n.scrV) ── */
  const kept = n => Array.isArray(n && n.scrV) ? n.scrV : [];
  const kOf = c => Object.assign(scrDef(N()), scrClean(c) || {});
  function keep() {
    const n = N(), v = scrClean(SCS.d); if (!n || !v) return; const V = kept(n); if (V.length >= SCR_VER) { toast(`You can keep ${SCR_VER} alphabets. Delete one first.`); return; }
    const e = $('scs-knm'), nm = (e ? e.value : '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 30) || SCR_FAM[SCS.d.f], X = V.concat({ nm, t: Date.now(), c: v });
    if (!scrVerFit(X, n.scrH)) { toast('There is no room for another alphabet with this many letters drawn by hand. Delete one first.'); return; }
    const m = clone(n); m.scrV = X; commit(m); toast(`“${nm}” is kept. It does not change the script in use.`); SCS.see = 'cmp'; paint();
  }
  function drop(i) { const n = N(), V = kept(n); if (!V[i]) return; const m = clone(n), nm = V[i].nm; m.scrV = V.filter((x, j) => j !== i); if (!m.scrV.length) delete m.scrV; commit(m); toast(`“${nm}” is deleted.`); paint(); }
  function take(c, nm) { act(`Opened ${nm}`, d => { const on = d.on; for (const k of Object.keys(d)) delete d[k]; Object.assign(d, kOf(c), { on }); }); SCS.ed = null; paint(); }

  /* ── one letter: drawn again, locked ── */
  const pinOf = (d, c) => { const q = String((d.pn || {})[c] || '').split('.'); return q.length === 3 ? { s: q[0], f: q[1], k: +q[2] } : null; };
  const set1 = (d, k, c, v) => { d[k] = Object.assign({}, d[k]); if (v) d[k][c] = v; else delete d[k][c]; };
  function again(c) {
    const from = scrFamOf(SCS.d, c); if (!own(SCR_FAM, from)) return;
    act(`Redrew ${c}`, d => { const p = pinOf(d, c); if (p) set1(d, 'pn', c, `${p.s}.${p.f}.${(p.k + 1) % 1000}`); else set1(d, 'rr', c, ((d.rr || {})[c] || 0) % 999 + 1); });
  }
  function lock(c) {
    const from = scrFamOf(SCS.d, c), on = !!(SCS.d.pn || {})[c]; if (!on && !own(SCR_FAM, from)) return;
    act(on ? `Unlocked ${c}` : `Locked ${c}`, d => { set1(d, 'pn', c, on ? '' : `${(d.s >>> 0).toString(36)}.${from}.${(d.rr || {})[c] || 0}`); });
  }
  /* the letters a reader cannot tell apart: [letter, the one it looks like] */
  function twins(d) {
    const V = scrSet(d), o = []; for (let i = 0; i < V.length; i++) { if (scrFamOf(d, SCR_ABC[i]) === 'num') continue; for (let j = 0; j < i; j++) if (scrFamOf(d, SCR_ABC[j]) !== 'num' && scrAlike(V[j], V[i])) { o.push([SCR_ABC[i], SCR_ABC[j]]); break; } }
    return o;
  }

  /* ── the bar and the left side ── */
  function bar() {
    const b = (k, l, t, dis, id) => `<button type="button" class="cst-b"${id ? ` id="${id}"` : ''} data-scs="${k}"${t ? ` title="${esc(t)}"` : ''}${dis ? ' disabled' : ''}>${l}</button>`;
    return stuBar('script', `<div class="cst-bar"><h2 class="cst-h">Script Studio</h2>
  <div class="cst-g">${b('undo', '↶ Undo', 'Undo (Ctrl+Z)', !SCS.hist.length)}${b('redo', '↷ Redo', 'Redo (Ctrl+Y)', !SCS.fut.length)}</div>
  <div class="cst-g">${b('new', '🎲 New letters', 'Draw a new alphabet in the same family; locked letters stay')}</div><span class="cst-sp"></span>
  <div class="cst-g">${b('png', 'Charter card', 'Save the charter card as a picture')}</div>
  <div class="cst-g">${b('discard', 'Discard', '', !dirty())}<button type="button" class="cst-b cst-pri" id="scs-save" data-scs="save">Save script</button><button type="button" class="cst-b" id="scs-close" data-scs="close" aria-label="Close the Script Studio">✕</button></div></div>`);
  }
  function left(n, d) {
    return `<div class="cst-ph">Where it shows</div><div class="scs-on">
    <p class="scs-al">${CZ_TICK || '✓'} Your nation page, under the Overview: always</p>
    ${Object.entries(SCR_ON).map(([k, l]) => `<label class="scs-ck"><input type="checkbox" data-scs-on="${k}"${d.on.includes(k) ? ' checked' : ''}> ${esc(l)}</label>`).join('')}
    <div class="cst-seg"><button type="button" class="cst-b" data-scs="on-all"${d.on.length === Object.keys(SCR_ON).length ? ' disabled' : ''}>Everywhere</button><button type="button" class="cst-b" data-scs="on-none"${d.on.length ? '' : ' disabled'}>Nowhere else</button></div>
    <p class="hint">Letters and chat lines you write can also hold words in your script: choose them and press the script button beside the box (in the chat it may be in the + menu), or put them between [[ and ]].</p>
    <p class="hint">The Flag Studio can write the words on your flag in it: choose Your script as their typeface.</p></div>
    <div class="cst-ph">Try a line</div><div class="cst-insp"><input class="input" id="scs-try" data-scs-in="try" maxlength="60" value="${esc(SCS.try)}" placeholder="Type anything" autocomplete="off"><p class="hint">Cyrillic and Greek are written by their sound: Город becomes Gorod.</p></div>`;
  }

  /* ── the real things, drawn with the draft ── */
  const every = d => ({ ...d, on: Object.keys(SCR_ON) });
  function noteArt(n, d, cls) { try { const c = cuOf(n); return scrWith(n, every(d), () => cuNoteSVG(n, Object.assign({}, c, { mo: c.mo || n.motto || 'Our motto' }), { nocache: 1, cls: cls || 'scs-note' })); } catch (e) { return ''; } }
  function coinArt(n, d) { try { return scrWith(n, every(d), () => cuCoinSVG(n, cuOf(n), { cls: 'scs-coin' })); } catch (e) { return ''; } }
  function armsArt(n, d) { try { const a = Object.assign({}, cz(n).a || czDefaultArms(n, 1), { m: 1 }); return czArmsSVG(a, { full: 1, motto: a.mt || n.motto || 'Our motto', label: 'Coat of arms of ' + n.name, cls: 'scs-arms', scr: { ...d, on: ['arms'] } }); } catch (e) { return ''; } }
  function letterArt(n, d) {
    let P = { lp: '', ls: '', lg: '' }; try { const c = cz(n); P = { lp: c.lp && c.lp !== 'lp-plain' ? c.lp : '', ls: c.ls || '', lg: c.lg || '' }; } catch (e) {}
    const who = String(n.ruler || '').trim() || n.name, sig = scrLine(n, who, { sp: d, label: who });
    return `<div class="scs-letter"><div class="bub mine ${lpClass(P.lp)}"${lpGlyph(P.lp)}><p>To our neighbours, greetings. We write with news of the harvest, and one line in our own hand:</p><p>${scrLine(n, 'Long may our friendship last', { sp: d, cls: 'scr-seal-l' })}</p>${dmSignN(n, P.lg)}<span class="dm-scr-sig">${sig}</span>${dmWaxN(n, P.ls)}<span class="bub-t">just now</span></div></div>`;
  }
  /* a map label, a city's name plate, the airline and an edict, as the pages show them */
  function mapArt(n, d) {
    const nm = String(n.capital || n.name), hex = (x, y) => `M${[0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 3 * i + Math.PI / 6; return r2(x + 21 * Math.cos(a)) + ' ' + r2(y + 21 * Math.sin(a)); }).join('L')}Z`, H = [];
    for (let q = 0; q < 10; q++) for (let w = 0; w < 5; w++) H.push([q * 36.4 + (w % 2 ? 18.2 : 0), w * 31.5]);
    return `<svg class="scs-map" viewBox="18 12 316 108" role="img" aria-label="${esc(nm + ' on the map')}">${H.map(([x, y]) => `<path d="${hex(x, y)}" fill="${(x * 7 + y * 3) % 5 < 1 ? '#7fa36b' : (x + y * 2) % 7 < 2 ? '#b9c48a' : '#9db97d'}" stroke="#5f7a4c" stroke-opacity=".35"/>`).join('')}<path d="M164 62v-13h6v-7h5v7h3v-4h6v17Z" fill="#f4efe2" stroke="#33402c"/><g stroke-linejoin="round">${scrRow(d, nm, 176, 86, 15, 280, '#f7f4ea').replace(/^<g /, '<g stroke-opacity=".9" ')}</g>${scrRow(d, nm, 175.4, 85.4, 15, 280, scrInk(d) || '#1b2426')}</svg>`;
  }
  function townArt(n, d) {
    const city = n.capital || n.name; let air = 'National Airways'; try { air = airlineOf(n).n || air; } catch (e) {} const plate = (k, t, c) => scrPlate(n, t, k, { sp: { ...d, on: [k] }, cls: c });
    return `<div class="scs-town"><figure>${mapArt(n, d)}<figcaption>Your capital on the map, close up</figcaption></figure>
    <figure><div class="scs-pl"><p class="eyebrow">Capital</p><h3 class="city-n">${esc(city)}</h3>${plate('city', city)}</div><figcaption>A city’s name plate</figcaption></figure>
    <figure><div class="scs-pl"><p class="eyebrow">National airline</p><b>${esc(air)}</b>${plate('air', air)}</div><figcaption>Your airline</figcaption></figure>
    <figure><div class="scs-pl">${plate('edict', 'The Bread Question')}<h3 class="h1">The Bread Question</h3></div><figcaption>An edict on your desk</figcaption></figure></div>`;
  }
  /* the identity card is drawn on a canvas, which takes a moment: once the draft has rested */
  const PASS = { k: '', url: '', t: 0 };
  function passArt(n, d) {
    const k = JSON.stringify(scrClean(d)); if (PASS.k !== k) { clearTimeout(PASS.t); PASS.t = setTimeout(async () => { let u = ''; try { const m = clone(n); m.scr = scrClean(every(d)); u = await idCard(m, { id: myId(), n: m, me: true }); } catch (e) {} if (!u) return; PASS.k = k; PASS.url = u; if (SCS.on && SCS.see === 'pass') paint('stage'); }, 350); }
    return PASS.url ? `<div class="scs-fig scs-fig-w"><img class="scs-pass${PASS.k === k ? '' : ' old'}" src="${PASS.url}" alt="${esc('The identity card of ' + n.name)}"></div>` : '<p class="hint" role="status">Printing the card…</p>';
  }
  function cmpArt(n, d) {
    const V = kept(n), C = [['The draft', d, ''], ...(dirty() ? [['In use now', scrOf(n), 'use']] : []), ...V.map((v, i) => [v.nm, { ...kOf(v.c), on: [] }, i])];
    return `<div class="scs-cmp">${C.map(([nm, c, i]) => `<section class="scs-cc${i === '' ? ' on' : ''}"><h3>${esc(nm)}</h3>${scrLine(n, n.name, { sp: { ...c, dr: 'ltr' }, cls: 'scr-big' })}${scrLine(n, 'ABCDEFGHI JKLMNOPQR STUVWXYZ 0123456789', { sp: { ...c, dr: 'ltr', cp: 0 }, label: 'Its letters', notitle: 1 })}<p class="hint">${esc(scrFamLine(c))}</p>${i === '' ? '' : `<div class="cst-seg"><button type="button" class="cst-b" data-scs="take" data-i="${i}">Work on this one</button>${i === 'use' ? '' : `<button type="button" class="cst-b" data-scs="drop" data-i="${i}" aria-label="Delete ${esc(nm)}">Delete</button>`}</div>`}</section>`).join('')}</div>${V.length ? '' : '<p class="hint">Keep an alphabet in the Kept tab to see it here, beside the one you are drawing.</p>'}`;
  }

  /* ── the stage ── */
  const LOCK = '<svg class="scs-lk" viewBox="0 0 10 12" aria-hidden="true"><path d="M2.5 5V3.6a2.5 2.5 0 0 1 5 0V5" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="1.2" y="5" width="7.6" height="6" rx="1.2" fill="currentColor"/></svg>';
  function key(d) {
    const ink = scrInk(d), T = new Map(twins(d));
    return `<div class="scr-keys scs-key${ink ? ' scr-ink' : ''}"${ink ? ` style="--scr-ink:${ink}"` : ''}>${[...SCR_ABC].map(c => { const f = scrFamOf(d, c), pin = !!(d.pn || {})[c] && f !== 'own', mk = f === 'own' ? ' own' : f !== d.f && !pin ? ' fam' : '';
      return `<button type="button" class="scr-k${mk}${pin ? ' pin' : ''}${T.has(c) ? ' twin' : ''}${SCS.ed && SCS.ed.c === c ? ' on' : ''}" data-scs="ed" data-v="${c}" aria-label="${c}, ${f === 'own' ? 'drawn by hand' : f === 'num' ? SCR_NM[d.nm] : 'from ' + SCR_FAM[f]}${pin ? ', locked' : ''}: change it">${scrSVG(d, c, { label: '' })}<b>${c}</b>${pin ? LOCK : ''}</button>`; }).join('')}</div>${T.size ? `<p class="cst-chip w">${esc([...T].slice(0, 4).map(([a, b]) => `${a} and ${b}`).join(', '))} look alike: readers cannot tell them apart.</p>` : ''}`;
  }
  const play = () => still() ? '' : '<button type="button" class="cst-b scs-play" data-scs="play">▶ Watch it written</button>';
  function stage(n, d) {
    const see = SCS.see; let main = '';
    if (see === 'edit' && SCS.ed) main = grid(n, d);
    else if (see === 'title') main = `<div class="scs-sheet scs-hero"><p class="hero-pre">The ${esc(n.pretitle || 'Nation')} of</p><p class="hero-name">${esc(n.name)}</p><p class="hero-scr" data-scw="${esc(n.name)}">${scrLine(n, n.name, { sp: d })}</p>${n.motto ? `<p class="hero-motto">“${esc(n.motto)}”</p>` : ''}${play()}</div>`;
    else if (see === 'arms') main = `<div class="scs-fig">${armsArt(n, d)}</div>`;
    else if (see === 'note') main = `<div class="scs-fig scs-fig-w">${noteArt(n, d)}</div>`;
    else if (see === 'coin') main = `<div class="scs-fig scs-fig-n">${coinArt(n, d)}</div>`;
    else if (see === 'letter') main = letterArt(n, d);
    else if (see === 'pass') main = passArt(n, d);
    else if (see === 'town') main = townArt(n, d);
    else if (see === 'cmp') main = cmpArt(n, d);
    else if (see === 'charter') main = `<div class="scs-fig scs-fig-c">${charterSVG(n, d)}</div><div class="row scs-ch-acts"><button type="button" class="btn" data-scs="png">Save picture</button><button type="button" class="btn ghost" data-scs="share">Share…</button></div>`;
    else main = `<div class="scs-sheet"><div data-scw="${esc(n.name)}">${scrLine(n, n.name, { sp: d, cls: 'scr-big', v: 1 })}</div><span class="scr-pl">${esc(n.name)}</span>${n.motto ? `<div data-scw="${esc(n.motto)}">${scrLine(n, n.motto, { sp: d, v: 1 })}</div><span class="scr-pl">“${esc(n.motto)}”</span>` : ''}${SCS.try.trim() ? `<div data-scw="${esc(SCS.try)}">${scrLine(n, SCS.try, { sp: d, v: 1 })}</div><span class="scr-pl">${esc(SCS.try)}</span>` : ''}${play()}${key(d)}<p class="hint">Click a letter to change it.</p></div>`;
    return `<div class="cst-cv scs-cv" id="scs-cv" data-scs-see="${see}">${main}</div><p class="scs-line"><span class="hint">Script</span> ${esc(scrFamLine(d))}${dirty() ? ' · <i class="cst-ovr">not saved yet</i>' : ''}</p>
  <div class="cst-hist" aria-label="History"><span class="hint">History</span>${SCS.hist.length ? SCS.hist.map((h, i) => `<button type="button" class="cst-b" data-scs="jump" data-i="${i}">${esc(h.l)}</button>`).join('') : '<span class="hint">Your changes will be listed here; click one to go back to before it.</span>'}</div>`;
  }

  /* ── the name writing itself: each letter is shown through a mask that follows its strokes ── */
  let WN = 0; const WT = new Map();
  function writeInner(sp, L, t0, per) {
    const sk = scrSk(sp), att = `stroke="currentColor" fill="none" stroke-width="${SCR_W[sp.w || 2]}" stroke-linecap="${sp.tm === 'flat' ? 'butt' : 'round'}" stroke-linejoin="round"`; let t = t0, out = '', defs = '';
    const seq = L.v ? L.items : L.words.flat();
    for (const it of seq) {
      const g = it.g, ox = it.x, p = scrPaths(g, ox, sp), at = (g.S || []).filter(q => q.p.length > 1), id = 'scw' + (++WN), x0 = r2(ox + (g.x0 || 0) - 5), w = r2(g.w + 10), n = Math.max(1, at.length), sl = per * .85 / n;
      const sh = q => { const P = q.p.map(v => [v[0] + ox, v[1]]); return q.sm && P.length > 2 ? scrSmooth(P, q.z ? 1 : 0) : 'M' + P.map(v => r2(v[0]) + ' ' + r2(v[1])).join('L') + (q.z ? 'Z' : ''); };
      defs += `<mask id="${id}" maskUnits="userSpaceOnUse" x="${x0}" y="-6" width="${w}" height="27"><g fill="none" stroke="#fff" stroke-width="${g.br || at.some(q => q.br) ? 5 : 3.4}" stroke-linecap="round" stroke-linejoin="round">${at.map((q, i) => `<path class="scw-s" pathLength="1" d="${sh(q)}" style="--d:${r2(t + i * sl)}s;--l:${r2(sl)}s"/>`).join('')}</g><rect class="scw-r" x="${x0}" y="-6" width="${w}" height="27" fill="#fff" style="--d:${r2(t + per * (at.length ? .75 : 0))}s;--l:${r2(per * .5)}s"/></mask>`;
      const one = `<g mask="url(#${id})">${scrInkP(sp, p.st + (it.j || ''), p.fl)}</g>`; out += L.v ? `<g transform="translate(${sk} ${r2(it.y)})${sk ? ` skewX(${-sp.sl})` : ''}">${one}</g>` : one; t += per;
    }
    return { t, h: `<defs>${defs}</defs><g${!L.v && sk ? ` transform="translate(${sk} 0) skewX(${-sp.sl})"` : ''} ${att}>${out}</g>` };
  }
  /* boxes: elements with the plain words in data-scw and their line of the script inside. The drawings that were there are
     put back once the writing is done, or when it is started again */
  function write(boxes, sp) {
    if (still()) return 0; const J = [];
    for (const b of boxes) { const o = WT.get(b); if (o) o(); const l = b.querySelector('.scr-l'); if (!l) continue; const v = l.classList.contains('scr-v'), W = String(b.dataset.scw || '').split(/\s+/).filter(Boolean).map((w, i) => scrLay(sp, w, { v, wi: i })).filter(L => L.items.length), E = [...l.querySelectorAll('svg.scr:not(.scr-ip)')]; if (W.length === E.length) W.forEach((L, i) => J.push([b, E[i], L])); }
    const all = J.reduce((a, q) => a + q[2].items.length, 0); if (!all) return 0; const per = Math.max(.06, Math.min(.34, 7 / all)); let t = .05; const back = new Map();
    for (const [b, e, L] of J) { const w = writeInner(sp, L, t, per); (back.get(b) || back.set(b, []).get(b)).push([e, e.innerHTML]); e.innerHTML = w.h; t = w.t; }
    for (const [b, q] of back) { const end = () => { clearTimeout(h); WT.delete(b); for (const [e, was] of q) if (e.isConnected) e.innerHTML = was; }, h = setTimeout(end, t * 1000 + 500); WT.set(b, end); }
    return t;
  }

  /* ── the right side ── */
  const seg = (d, lab, f, opts, dis) => `<div class="cst-row"><span class="cst-lab">${lab}</span><div class="cst-seg">${opts.map(([v, l]) => `<button type="button" class="cst-b${String(d[f] || '') === String(v || '') ? ' on' : ''}" data-scs="set" data-f="${f}" data-v="${v}" aria-pressed="${String(d[f] || '') === String(v || '')}"${dis ? ' disabled' : ''}>${esc(l)}</button>`).join('')}</div></div>`;
  const range = (d, k, ends) => { const [lab, say, a, b, st, def] = RNG[k], v = d[k] == null ? def : d[k]; return `<div class="cst-row"><label class="cst-lab" for="scs-${k}">${lab} <b>${say(v)}</b></label><input type="range" id="scs-${k}" data-scs-in="${k}" min="${a}" max="${b}" step="${st}" value="${v}">${ends ? `<span class="scs-ends"><i>${ends[0]}</i><i>${ends[1]}</i></span>` : ''}</div>`; };
  function right(n, d) {
    const tab = SCS.tab, b = tab === 'one' ? one(n, d) : tab === 'pen' ? pen(d) : tab === 'kept' ? keptTab(n) : style(n, d);
    return `<div class="cst-tabs" role="tablist">${Object.entries(TABS).map(([k, l]) => `<button type="button" role="tab" class="cst-tab${k === tab ? ' on' : ''}" data-scs="tab" data-v="${k}" aria-selected="${k === tab}">${l}</button>`).join('')}</div><div class="cst-tp">${b}</div>`;
  }
  function style(n, d) {
    const sample = (String(n.name || '').replace(/[^A-Za-z]/g, '') + 'ABC').slice(0, 4), locked = Object.keys(d.pn || {}).length;
    return `<div class="scs-fams">${Object.keys(SCR_FAM).map(f => `<button type="button" class="scs-fam${d.f === f ? ' on' : ''}" data-scs="set" data-f="f" data-v="${f}" aria-pressed="${d.f === f}" title="${esc(FAM_H[f])}">${scrSVG({ ...d, f, pn: {}, cp: 0 }, sample, { label: '' })}<span>${esc(SCR_FAM[f])}</span></button>`).join('')}</div>
    <p class="hint">${esc(FAM_H[d.f])}. 🎲 New letters draws another alphabet in this family; your words stay the same, and so do the letters you locked or drew yourself.</p>
    ${locked ? `<div class="cst-seg"><span class="hint">${locked === 1 ? 'One letter is' : locked + ' letters are'} locked.</span><button type="button" class="cst-b" data-scs="unlock">Unlock all</button></div>` : ''}
    ${blend(d)}
    <div class="cst-row"><span class="cst-lab">Direction <b>${esc(SCR_DIR[d.dr || 'ltr'])}</b></span><div class="cst-seg">${Object.entries(SCR_DIR).map(([k, l]) => `<button type="button" class="cst-b${(d.dr || 'ltr') === k ? ' on' : ''}" data-scs="set" data-f="dr" data-v="${k}" aria-pressed="${(d.dr || 'ltr') === k}">${esc(l)}</button>`).join('')}</div></div>
    <p class="hint">${esc(DIR_H[d.dr || 'ltr'])}</p>`;
  }
  /* a second family for a share of the letters */
  function blend(d) {
    const mx = d.mx && d.mx !== d.f ? d.mx : '';
    return `<div class="cst-row"><span class="cst-lab">Blend in a second family <b>${esc(mx ? SCR_FAM[mx] : 'none')}</b></span><div class="cst-seg">${[['', 'None'], ...Object.entries(SCR_FAM).filter(([k]) => k !== d.f)].map(([k, l]) => `<button type="button" class="cst-b${mx === k ? ' on' : ''}" data-scs="set" data-f="mx" data-v="${k}" aria-pressed="${mx === k}">${esc(l)}</button>`).join('')}</div></div>${mx ? range(d, 'mp') : ''}`;
  }
  function pen(d) {
    const joined = d.f === 'chan' || d.f === 'dot' || d.f === 'cord', hex = /^#/.test(d.ink || ''), ink = d.ink && SCR_INK[d.ink] ? SCR_INK[d.ink][0] : hex ? 'Your own colour' : 'The page’s own';
    return `<h3 class="scs-h">The pen</h3>${seg(d, 'Weight', 'w', [[1, 'Fine'], [2, 'Medium'], [3, 'Bold']])}
    ${range(d, 'sl')}
    ${SCR_BRF.has(d.f) ? '<p class="hint">This family makes its own ends (the brush, the chisel, the nib, the tiles, the stars or the stencil): there are none to choose.</p>' : seg(d, 'Ends of the strokes', 'tm', Object.entries(SCR_TM))}
    ${SCR_BRF.has(d.f) ? '' : seg(d, 'Thick and thin', 'ct', Object.entries(SCR_CT))}
    ${SCR_NRD.has(d.f) ? '' : seg(d, 'How the strokes turn', 'rd', Object.entries(SCR_RD))}
    <h3 class="scs-h">The letters</h3>${range(d, 'ht', ['Wide', 'Tall'])}${range(d, 'gp', ['Close', 'Far apart'])}
    ${joined ? '<p class="hint">This family joins its letters by itself.</p>' : seg(d, 'Joined writing', 'jn', [['', 'Apart'], ...Object.entries(SCR_JN)]) + (d.jn && d.dr === 'ttb' ? '<p class="hint">In columns the letters stand apart.</p>' : '')}
    ${seg(d, 'First letters', 'cp', Object.entries(SCR_CP))}
    ${seg(d, 'Numerals', 'nm', [['', 'As the alphabet'], ...Object.entries(SCR_NM)])}
    <h3 class="scs-h">The ink</h3><div class="cst-row"><span class="cst-lab">Colour <b>${esc(ink)}</b></span><div class="cst-sws"><button type="button" class="cst-sw scs-sw0${d.ink ? '' : ' on'}" data-scs="set" data-f="ink" data-v="" aria-pressed="${!d.ink}" title="The page’s own ink" aria-label="The page’s own ink"></button>${Object.entries(SCR_INK).map(([k, [l, c]]) => `<button type="button" class="cst-sw${d.ink === k ? ' on' : ''}" style="background:${c}" data-scs="set" data-f="ink" data-v="${k}" aria-pressed="${d.ink === k}" title="${esc(l)}" aria-label="${esc(l)}"></button>`).join('')}<input type="color" id="scs-ink" data-scs-in="ink" class="${hex ? 'on' : ''}" value="${hex ? d.ink : scrInk(d).toLowerCase() || '#2b2622'}" title="Any colour" aria-label="Any colour"></div></div>
    ${seg(d, 'What the ink does', 'fx', [['', 'Plain'], ...Object.entries(SCR_FX)])}
    <p class="hint">${d.fx === 'gold' ? 'Gold leaf has a colour of its own. ' : ''}The ink is lightened on a dark screen so the letters stay readable; the charter card prints it as chosen.</p>`;
  }
  function keptTab(n) {
    const V = kept(n), H = Array.isArray(n.scrH) ? n.scrH : [], fig = (c, cap, acts) => `<figure class="scs-kf">${scrLine(n, n.name, { sp: { ...c, dr: 'ltr' }, notitle: 1 })}<figcaption>${cap}</figcaption><div class="cst-seg">${acts}</div></figure>`, b = (a, i, l, t) => `<button type="button" class="cst-b" data-scs="${a}" data-i="${i}"${t ? ` aria-label="${esc(t)}"` : ''}>${l}</button>`;
    return `<h3 class="scs-h">Alphabets you keep <span class="hint">${V.length} of ${SCR_VER}</span></h3>
    <div class="cst-row"><label class="cst-lab" for="scs-knm">A name for this one</label><div class="scs-trrow scs-knm"><input class="input" id="scs-knm" maxlength="30" placeholder="${esc(SCR_FAM[SCS.d.f])}" autocomplete="off"${V.length >= SCR_VER ? ' disabled' : ''}><button type="button" class="cst-b cst-pri" data-scs="keep"${V.length >= SCR_VER ? ' disabled' : ''}>Keep it</button></div></div>
    ${V.length ? `${V.map((v, i) => fig(kOf(v.c), `<b>${esc(v.nm)}</b> · ${esc(fmtDate(v.t))}`, b('take', i, 'Work on this one') + b('drop', i, 'Delete', 'Delete ' + v.nm))).join('')}<button type="button" class="cst-b cst-out" data-scs="see" data-v="cmp">See them side by side</button>` : `<p class="hint">Keep up to ${SCR_VER} alphabets while you try others. Keeping one does not change the script in use: open it again, or compare them side by side.</p>`}
    <h3 class="scs-h">Written before</h3>${H.length ? H.map((h, i) => ({ h, i })).reverse().map(({ h, i }) => fig(kOf(h.c), `${h.a ? esc(fmtDate(h.a)) + ' –' : 'Until'} ${esc(fmtDate(h.b))}`, b('past', i, 'Work on this one'))).join('') : '<p class="hint">Your nation has written in only this script so far. Each one you replace is kept here and in the museum’s Gallery of Leaders.</p>'}`;
  }

  const edNew=(c,E)=>({c,tool:E?E.tool:'draw',cur:null,sel:null,gd:E?E.gd:'fine',kx:E?E.kx:5,ky:E?E.ky:7,pen:E?E.pen:{c:'c',b:'1',w:'2',dz:'2'},tr:E?E.tr:'',tf:E?E.tf:'sans'});
  function one(n,d){
    const E=SCS.ed;if(!E)return '<p class="hint">Click a letter in the key to give it a sign from another family, or to draw it yourself.</p>';
    const c=E.c,i=SCR_ABC.indexOf(c),from=scrFamOf(d,c),pick=(d.cg||{})[c]?'own':(d.lf||{})[c]||'',G=scrSet(d),dup=from==='num'?[]:[...SCR_ABC].filter((x,j)=>j!==i&&scrFamOf(d,x)!=='num'&&scrAlike(G[j],G[i])),pin=pinOf(d,c),fam=own(SCR_FAM,from);
    const nx=k=>SCR_ABC[(i+k+36)%36],m=model(),sel=E.sel&&m.st[E.sel.s]?m.st[E.sel.s]:null,st=E.cur||sel||E.pen;
    const opt=(k,l,g)=>`<button type="button" class="scs-lf${pick===k?' on':''}" data-scs="lfam" data-v="${k}" aria-pressed="${pick===k}">${g}<span>${esc(l)}</span></button>`;
    const seg=(a,cur,opts,dis)=>`<div class="cst-seg">${opts.map(([v,l])=>`<button type="button" class="cst-b${String(cur)===String(v)?' on':''}" data-scs="${a}" data-v="${v}" aria-pressed="${String(cur)===String(v)}"${dis?' disabled':''}>${esc(l)}</button>`).join('')}</div>`;
    const which=E.cur?'The stroke being drawn':sel?`Stroke ${E.sel.s+1} of ${m.st.length}, chosen on the grid`:'The next stroke';
    return `<div class="scs-lh"><button type="button" class="cst-b" data-scs="step" data-d="-1" aria-label="The letter before, ${nx(-1)}">← ${nx(-1)}</button><span class="scs-lc">${c}</span><button type="button" class="cst-b" data-scs="step" data-d="1" aria-label="The next letter, ${nx(1)}">${nx(1)} →</button></div>
      <p class="hint scs-lfrom">${from==='own'?'Drawn by hand: New letters leaves it as it is.':from==='num'?`One of the numerals chosen under Pen and ink (${esc(SCR_NM[d.nm])}).`:`From ${esc(SCR_FAM[from])}${pin?', and locked':pick?'':from===d.f?', as the alphabet draws it':', the blended family'}.`}</p>
      ${fam?`<div class="cst-seg scs-lacts"><button type="button" class="cst-b cst-out" id="scs-again" data-scs="again">🎲 Redraw it</button><button type="button" class="cst-b cst-out${pin?' on':''}" id="scs-lock" data-scs="lock" aria-pressed="${!!pin}">${LOCK} ${pin?'Locked':'Lock it'}</button></div>
      <p class="hint">Redraw it changes this letter alone. A locked letter stays as it is when you draw new letters or choose another family.</p>`:''}
      ${dup.length?`<p class="cst-chip w">${c} looks the same as ${esc(dup.join(', '))}: readers cannot tell them apart.${fam?' Redraw it to set them apart.':''}</p>`:''}
      <div class="cst-row"><span class="cst-lab">Take its sign from</span><div class="scs-lfs">${opt('','The alphabet’s',scrSVG({...d,cg:{},lf:{},pn:{},cp:0},c,{label:''}))}${Object.keys(SCR_FAM).map(f=>opt(f,SCR_FAM[f],scrSVG({...d,cg:{},lf:{[c]:f},pn:{},cp:0,nm:''},c,{label:''}))).join('')}</div></div>
      <div class="cst-row"><span class="cst-lab">Draw it yourself <b>${m.st.length} of ${SCR_MAX.st} strokes · ${m.dt.length} of ${SCR_MAX.dt} dots</b></span>${seg('tool',E.tool,[['draw','Strokes'],['dot','Dots']])}</div>
      <div class="cst-row"><span class="cst-lab">Grid</span>${seg('gd',E.gd,Object.entries(GD).map(([k,v])=>[k,v[2]]))}</div>
      ${E.tool==='dot'?`<div class="cst-row"><span class="cst-lab">Size of the next dot</span>${seg('pz',E.pen.dz,[['1','Small'],['2','Medium'],['3','Large']])}</div><p class="hint">Click a point to put a dot there, or click a dot to take it off.</p>`
      :`<div class="scs-stroke"><p class="cst-lab scs-which">${which}</p>
        <div class="cst-row"><span class="cst-lab">Shape</span>${seg('pc',st.c,[['s','Straight'],['c','Curve']])}</div>
        <div class="cst-row"><span class="cst-lab">Brush</span>${seg('pb',st.b,Object.entries(SCR_BRUSH))}</div>
        <div class="cst-row"><span class="cst-lab">Width${st.b==='0'?' <b>the pen follows the script’s weight</b>':''}</span>${seg('pw',st.w,[['1','Thin'],['2','Normal'],['3','Thick']],st.b==='0')}</div>
        ${sel&&!E.cur?`<div class="cst-seg"><button type="button" class="cst-b cst-out" data-scs="rev">Reverse it</button><button type="button" class="cst-b cst-out" data-scs="del">${E.sel.p!=null?'Delete the point':'Delete the stroke'}</button><button type="button" class="cst-b cst-out" data-scs="desel">Done with it</button></div>`:''}</div>
      <div class="cst-seg"><button type="button" class="cst-b cst-out" data-scs="end"${E.cur&&E.cur.p.length>=2?'':' disabled'}>Finish the stroke</button><button type="button" class="cst-b cst-out" data-scs="back"${E.cur||m.st.length||m.dt.length?'':' disabled'}>Take a point back</button><button type="button" class="cst-b cst-out" data-scs="clear"${m.st.length||m.dt.length?'':' disabled'}>Clear</button></div>
      <p class="hint">Click the grid to place points; click the last point again, or press Enter, to finish the stroke, and click its first point to close a shape. Drag any point to move it; Shift-click begins a new stroke even on another stroke’s point. Click a stroke to choose it and change its shape, brush or width; the brush runs the way the stroke was drawn. Keys: arrows move (a chosen point moves with them), Space adds a point, Enter finishes, Backspace takes back, Escape lets go.</p>`}
      <div class="cst-row"><label class="cst-lab" for="scs-tr">Trace a character <b>not saved</b></label><div class="scs-trrow"><input class="input" id="scs-tr" data-scs-in="tr" maxlength="2" value="${esc(E.tr)}" placeholder="あ" autocomplete="off" lang="ja">${seg('tf',E.tf,[['sans','Gothic'],['serif','Mincho']])}</div></div>
      <p class="hint">A character from your device’s own fonts, shown faintly behind the grid to draw over.</p>
      <div class="cst-seg"><button type="button" class="cst-b cst-out" data-scs="done">Back to the key</button></div>`;
  }
  /* the drawing grid on the stage: the grid's points, a character to trace, the sign as it will look (faint while it is
     not drawn by hand), each stroke's line and points (the chosen one stronger), the stroke being drawn and the
     keyboard's cursor; beside it, the letter at size and in a word */
  const near=(a,b)=>Math.abs(a[0]-b[0])<.01&&Math.abs(a[1]-b[1])<.01;
  const closed=t=>t.p.length>2&&near(t.p[0],t.p[t.p.length-1]);
  function model(){return scrEdParse(((SCS.d&&SCS.d.cg)||{})[SCS.ed.c]);}
  function setModel(m,label){const c=SCS.ed.c,code=scrEdCode(m);act(label,d=>put(d,c,code?code.split(','):[]));}
  function skel(t){const r=v=>Math.round(v*100)/100,z=closed(t),P=z?t.p.slice(0,-1):t.p;if(t.p.length<2)return '';return t.c==='c'&&P.length>2?scrSmooth(P,z?1:0):'M'+t.p.map(q=>r(q[0])+' '+r(q[1])).join('L');}
  function grid(n,d){
    const E=SCS.ed,c=E.c,i=SCR_ABC.indexOf(c),own=!!(d.cg||{})[c],g=scrSet(d)[i],r=v=>Math.round(v*100)/100,m=model(),[sx,sy]=GD[E.gd]||GD.fine,look=scrPaths(g,0,{...d,sl:0,fx:''}),ink=scrInk(d);
    let pts='';for(let y=0;y<=14.001;y+=sy)for(let x=0;x<=10.001;x+=sx)pts+=`<circle cx="${r(x)}" cy="${r(y)}" r="${E.gd==='finer'?.08:.15}" class="scs-nd"/>`;
    let sk='',hd='';
    m.st.forEach((t,si)=>{const on=!!E.sel&&E.sel.s===si;sk+=`<path d="${skel(t)}" class="scs-sk${on?' on':''}"/>`;
      (closed(t)?t.p.slice(0,-1):t.p).forEach((q,pi)=>{hd+=`<circle cx="${r(q[0])}" cy="${r(q[1])}" r="${on?.36:.24}" class="scs-hd${on?' on':''}${on&&E.sel.p===pi?' sel':''}${pi===0?' first':''}"/>`;});});
    const cur=E.cur&&E.cur.p.length?`<path d="${E.cur.p.length>1?skel(E.cur):''}" class="scs-cur"/>${E.cur.p.map((q,pi)=>`<circle cx="${r(q[0])}" cy="${r(q[1])}" r="${pi===0?.4:.3}" class="scs-nd on"/>`).join('')}`:'';
    const tr=E.tr?`<text x="5" y="12.3" text-anchor="middle" font-size="13" class="scs-tr" font-family="${TF[E.tf]||TF.sans}" aria-hidden="true">${esc(E.tr)}</text>`:'';
    const word=String(n.name||'').toUpperCase().normalize('NFD').includes(c)?n.name:`${n.name} ${c}`;
    return `<div class="scs-edit"><svg class="scs-grid${E.cur?' drawing':''}${E.tool==='dot'?' dots':''}" id="scs-grid" viewBox="-1.2 -1.2 12.4 16.4" tabindex="0" role="application" aria-label="Drawing grid for ${c}: arrows move, Space adds a point, Enter finishes the stroke, Backspace takes back">${tr}<rect x="0" y="0" width="10" height="14" class="scs-box"/><path d="M0 7H10M5 0V14" class="scs-box"/>${pts}
      <g class="${own?'scs-own':'scs-ghost'}${ink?' scr-ink':''}"${ink?` style="--scr-ink:${ink}"`:''} stroke="currentColor" fill="none" stroke-width="${SCR_W[d.w||2]}" stroke-linecap="${d.tm==='flat'?'butt':'round'}" stroke-linejoin="round">${look.st?`<path d="${look.st}"/>`:''}${look.fl?`<path d="${look.fl}" fill="currentColor" stroke="none"/>`:''}</g>
      ${sk}${hd}${cur}<circle cx="${r(E.kx)}" cy="${r(E.ky)}" r=".65" class="scs-kc"/></svg>
      <div class="scs-edit-side${ink?' scr-ink':''}"${ink?` style="--scr-ink:${ink}"`:''}><div class="scs-big">${scrSVG({...d,cp:0},c,{label:''})}</div><p class="scs-lc">${c}</p>${scrLine(n,word,{sp:d})}<span class="scr-pl">${esc(word)}</span><p class="hint${own?' scs-hold':''}">The faint sign is the one it has now. Draw on the grid to make your own.</p></div></div>`;
  }
  /* drawing: where a click falls on the grid, snapped to its points */
  const parts=(d,c)=>String((d.cg||{})[c]||'').split(',').filter(Boolean);
  function put(d,c,q){d.cg=Object.assign({},d.cg);if(q.length)d.cg[c]=q.join(',');else delete d.cg[c];if(d.lf&&d.lf[c]){d.lf=Object.assign({},d.lf);delete d.lf[c];}}
  function snap(x,y){const [sx,sy]=GD[SCS.ed.gd]||GD.fine,h=v=>Math.round(v*2)/2;return [h(Math.min(10,Math.max(0,Math.round(x/sx)*sx))),h(Math.min(14,Math.max(0,Math.round(y/sy)*sy)))];}
  function gridAt(svg,ev){const M=svg.getScreenCTM();if(!M)return null;const q=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(M.inverse());return [q.x,q.y];}
  /* what is under a point of the grid: a stroke's point (the chosen stroke first), else a stroke's line */
  function hitAt(m,q){
    const E=SCS.ed,d2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);let best=null;
    m.st.forEach((t,si)=>(closed(t)?t.p.slice(0,-1):t.p).forEach((pt,pi)=>{const k=d2(pt,q)-(E.sel&&E.sel.s===si?.2:0);if(k<.7&&(!best||k<best.k))best={s:si,p:pi,k};}));
    if(best)return {s:best.s,p:best.p};
    let bs=null;m.st.forEach((t,si)=>{const P=t.c==='c'&&t.p.length>2?(closed(t)?scrSampleZ(t.p.slice(0,-1),8,1):scrSample(t.p,8)):t.p;
      for(let j=0;j+1<P.length;j++){const a=P[j],b=P[j+1],dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy||1,u=Math.max(0,Math.min(1,((q[0]-a[0])*dx+(q[1]-a[1])*dy)/L)),k=Math.hypot(a[0]+dx*u-q[0],a[1]+dy*u-q[1]);if(k<.6&&(!bs||k<bs.k))bs={s:si,k};}});
    return bs?{s:bs.s,p:null}:null;
  }
  /* a click (or Space) at a point of the grid: a dot on or off; the next point of the stroke being drawn (its last point
     again finishes it, its first closes it); a point or a stroke chosen; or, with nothing chosen (or force: Shift), a new
     stroke begun */
  function tap(q,raw,force){
    const E=SCS.ed;if(!E)return;const c=E.c,m=model();SCS.see='edit';E.kx=q[0];E.ky=q[1];
    if(E.tool==='dot'){const j=m.dt.findIndex(t=>near(t.p,q));if(j<0&&m.dt.length>=SCR_MAX.dt){toast(`A sign holds up to ${SCR_MAX.dt} dots.`);return;}
      if(j<0)m.dt.push({z:E.pen.dz||'2',p:q});else m.dt.splice(j,1);setModel(m,j<0?`A dot on ${c}`:`A dot off ${c}`);paint();return;}
    if(E.cur){const P=E.cur.p;
      if(P.length&&near(q,P[P.length-1])){end();return;}
      if(P.length>=2&&near(q,P[0])){P.push(P[0].slice());end();return;}
      if(P.length>=SCR_MAX.pt){toast(`A stroke holds up to ${SCR_MAX.pt} points: finish it first.`);return;}
      P.push(q);paint();return;}
    const hit=force?null:hitAt(m,raw||q);
    if(hit){E.sel=hit;paint();return hit;}
    if(E.sel&&!force){E.sel=null;paint();return;}
    if(m.st.length>=SCR_MAX.st){toast(`A sign holds up to ${SCR_MAX.st} strokes. Delete one first.`);return;}
    E.cur={c:E.pen.c,b:E.pen.b,w:E.pen.w,p:[q]};paint();
  }
  function end(){
    const E=SCS.ed;if(!E||!E.cur)return;const t=E.cur;E.cur=null;if(t.p.length<2){paint();return;}
    const m=model();m.st.push(t);setModel(m,`A ${closed(t)?'closed shape':t.c==='c'?'curve':'stroke'} on ${E.c}`);E.sel=null;paint();
  }
  /* Backspace: a point of the stroke being drawn, the chosen point or stroke, else the last stroke (or dot) */
  function takeBack(){
    const E=SCS.ed;if(!E)return;if(E.cur){E.cur.p.pop();if(!E.cur.p.length)E.cur=null;paint();return;}
    const m=model(),c=E.c;
    if(E.sel&&m.st[E.sel.s]){del();return;}
    if(m.st.length){m.st.pop();setModel(m,`Took a stroke off ${c}`);}else if(m.dt.length){m.dt.pop();setModel(m,`Took a dot off ${c}`);}else return;paint();
  }
  function del(){
    const E=SCS.ed,m=model(),t=E&&E.sel&&m.st[E.sel.s];if(!t)return;
    if(E.sel.p!=null){const z=closed(t),P=z?t.p.slice(0,-1):t.p;P.splice(E.sel.p,1);t.p=z&&P.length>2?P.concat([P[0].slice()]):P;if(t.p.length<2)m.st.splice(E.sel.s,1);E.sel=t.p.length<2?null:{s:E.sel.s,p:null};setModel(m,`Took a point off ${E.c}`);}
    else{m.st.splice(E.sel.s,1);E.sel=null;setModel(m,`Deleted a stroke of ${E.c}`);}
    paint();
  }
  /* a setting of the stroke: the chosen stroke's, else the next stroke's (and the one being drawn) */
  function penSet(k,v){
    const E=SCS.ed;if(!E)return;
    if(k==='dz'){E.pen.dz=v;paint();return;}
    const m=model(),t=!E.cur&&E.sel&&m.st[E.sel.s];
    if(t){if(t[k]===v)return;t[k]=v;setModel(m,`Stroke ${E.sel.s+1} of ${E.c}: ${k==='c'?(v==='c'?'curve':'straight'):k==='b'?SCR_BRUSH[v].toLowerCase():['thin','normal','thick'][+v-1]}`);}
    else{E.pen[k]=v;if(E.cur)E.cur[k]=v;}
    paint();
  }
  /* moving a point: by dragging it, or with the arrow keys once it is chosen */
  function move(si,pi,q,label,first){
    const E=SCS.ed,m=model(),t=m.st[si];if(!t)return false;const z=closed(t),cur=t.p[pi];if(!cur||near(cur,q))return false;
    t.p[pi]=q;if(z&&pi===0)t.p[t.p.length-1]=q.slice();
    const c=E.c,code=scrEdCode(m);if(first)act(label,d=>put(d,c,code.split(',')));else put(SCS.d,c,code.split(','));return true;
  }

  /* ── the charter card: the nation's letters on one sheet, to keep or share ── */
  function charterSVG(n,sp){
    const ink=scrInk(sp)||'#2B2622',br='#6B4423',dk='#2B1F10',W=1080,H=1350,name=String(n.name||''),fz=Math.min(50,Math.round(1700/Math.max(12,name.length+14))),motto=String(n.motto||'');
    let flag='';try{flag=cuNest(flagSVG(n.flag,''),450,64,180,120);}catch(e){}
    const one={...sp,cp:0},keys=[...SCR_ABC].map((c,i)=>{const cx=100+(i%9)*110,y=760+Math.floor(i/9)*122;return `<rect x="${cx-46}" y="${y-8}" width="92" height="106" rx="8" fill="#FBF4E2" stroke="#D9C69C"/>${scrRow(one,c,cx,y+64,52,74,ink)}<text x="${cx}" y="${y+90}" text-anchor="middle" font-family="Georgia,serif" font-size="20" style="font-variant-numeric:lining-nums" fill="${br}">${c}</text>`;}).join('');
    let when='';try{when=`${annoOf(n)} · ${new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}`;}catch(e){}
    return `<svg xmlns="http://www.w3.org/2000/svg" class="scr-charter" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc('The charter of letters of '+name)}">
  <rect width="${W}" height="${H}" fill="#F3E7C9"/><rect x="28" y="28" width="${W-56}" height="${H-56}" fill="none" stroke="${br}" stroke-width="4"/><rect x="42" y="42" width="${W-84}" height="${H-84}" fill="none" stroke="${br}" stroke-width="1.5"/>
  ${[[42,42],[W-42,42],[42,H-42],[W-42,H-42]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="9" fill="${br}"/>`).join('')}
  ${flag}<text x="${W/2}" y="250" text-anchor="middle" font-family="Georgia,serif" font-size="22" letter-spacing="7" fill="${br}">CHARTER OF LETTERS</text>
  <text x="${W/2}" y="${300+fz*.2}" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="${fz}" fill="${dk}">${esc('The script of '+name)}</text>
  ${scrRow(sp,name,W/2,440,72,900,ink)}
  ${motto?`${scrRow(sp,motto,W/2,545,42,900,ink)}<text x="${W/2}" y="598" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="26" fill="${dk}">${esc('“'+motto.slice(0,70)+'”')}</text>`:''}
  <path d="M140 650H${W-140}" stroke="${br}" stroke-width="1.5"/><text x="${W/2}" y="712" text-anchor="middle" font-family="Georgia,serif" font-size="20" letter-spacing="6" fill="${br}">THE KEY</text>
  ${keys}
  <text x="${W/2}" y="1262" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="24" fill="${dk}">${esc('Given at '+(n.capital||name)+(when?', '+when:''))}</text>
  <text x="${W/2}" y="1300" text-anchor="middle" font-family="Georgia,serif" font-size="15" letter-spacing="4" fill="${br}">${esc(SCR_FAM[sp.f].toUpperCase())} · EDICTUMGAME.COM</text></svg>`;
  }
  const slug=n=>String(n&&n.name||'nation').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'nation';
  function charterBlob(n,sp){
    return new Promise(ok=>{
      const svg=charterSVG(n,sp),img=new Image(),u=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
      img.onload=()=>{try{const cv=document.createElement('canvas');cv.width=1080;cv.height=1350;cv.getContext('2d').drawImage(img,0,0);URL.revokeObjectURL(u);cv.toBlob(b=>ok(b),'image/png');}catch(e){ok(null);}};
      img.onerror=()=>{URL.revokeObjectURL(u);ok(null);};img.src=u;
    });
  }
  async function charterOut(share){
    const n=S.nation;if(!n)return;const b=await charterBlob(n,SCS.d||scrOf(n));
    if(!b){toast('The picture could not be made in this browser.');return;}
    const file=slug(n)+'-script-charter.png';
    if(share){try{const f=new File([b],file,{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'The script of '+n.name,text:n.name+' writes in letters of its own · edictumgame.com'});return;}}catch(e){if(e&&e.name==='AbortError')return;}
      toast('This browser cannot share pictures, so the charter is saved instead.');}
    cstDown(b,file);toast('The charter card is saved as a picture.');
  }

  /* ── the cards below: small real drawings, made one at a time once the draft has rested, and kept until it changes ── */
  const FP = { k: '', h: {}, t: 0 };
  const SMALL = {
    key: (n, d) => scrSVG({ ...d, dr: 'ltr', cp: 0 }, 'ABC', { label: '' }), title: (n, d) => scrSVG({ ...d, dr: 'ltr' }, String(n.name || '').split(/\s+/)[0] || 'Name', { label: '' }),
    arms: armsArt, note: (n, d) => noteArt(n, d, 'scs-fpn'), coin: coinArt, letter: (n, d) => `<div class="scs-mini">${letterArt(n, d)}</div>`, town: mapArt, charter: charterSVG,
    pass: (n, d) => `<svg viewBox="0 0 84 53"><rect x=".5" y=".5" width="83" height="52" rx="4" fill="#eef1ea" stroke="#8a9a94"/><rect x="6" y="12" width="24" height="16" fill="#1d6a5c"/>${scrRow(d, String(n.name || ''), 57, 24, 9, 44, scrInk(d) || '#13292a')}<path d="M36 32h38M36 37h26M6 45h72" stroke="#8a9a94" stroke-width="1.4"/></svg>`,
    cmp: (n, d) => scrSVG({ ...d, dr: 'ltr', cp: 0 }, 'A', { label: '' }) + (kept(n)[0] ? scrSVG({ ...kOf(kept(n)[0].c), dr: 'ltr', cp: 0 }, 'A', { label: '' }) : '') };
  const PLAIN = new Set(['key', 'title', 'cmp']); /* light enough to draw with every paint */
  function filmDraw() {
    clearTimeout(FP.t); FP.t = setTimeout(() => {
      const n = N(); if (!SCS.on || !n) return; const d = SCS.d, k = JSON.stringify(scrClean(d)) + '|' + n.motto; if (FP.k !== k) { FP.k = k; FP.todo = Object.keys(SMALL).filter(v => !PLAIN.has(v)); }
      const v = FP.todo && FP.todo.shift(); if (!v) return; let h = ''; try { h = SMALL[v](n, d); } catch (e) {} FP.h[v] = h; const box = $('scs-fp-' + v); if (box) box.innerHTML = h; if (FP.todo.length) filmDraw();
    }, FP.todo && FP.todo.length ? 40 : 250);
  }
  function film(n, d) {
    filmDraw(); const ink = scrInk(d);
    return `<span class="cst-film-l">See it</span>${Object.entries(SEE).map(([k, l]) => `<button type="button" class="cst-card scs-use${SCS.see === k ? ' on' : ''}${PLAIN.has(k) && ink ? ' scr-ink' : ''}"${PLAIN.has(k) && ink ? ` style="--scr-ink:${ink}"` : ''} data-scs="see" data-v="${k}" aria-pressed="${SCS.see === k}"><span class="scs-fp" id="scs-fp-${k}" aria-hidden="true">${PLAIN.has(k) ? SMALL[k](n, d) : FP.h[k] || ''}</span><span>${esc(l)}</span></button>`).join('')}`;
  }

  /* ── painting ── */
  function paint(only) {
    const el = $('sc-st'); if (!el || !SCS.on) return; const n = N(); if (!n) { G.shut(); return; } const d = SCS.d;
    try { if (dirty()) sdrKeep('script', scrClean(d) || {}, sdrBase.script(n)); else sdrDrop('script'); } catch (e) {}
    /* a redraw keeps the stage scrolled where it was while it shows the same view: a point clicked low on the grid stays in sight */
    const cv0 = $('scs-cv'), top = cv0 && cv0.dataset.scsSee === SCS.see ? cv0.scrollTop : 0, stay = () => { const cv = top && $('scs-cv'); if (cv) cv.scrollTop = top; }, strip = scrLine(n, n.name, { sp: { ...d, dr: 'ltr' }, notitle: 1 });
    if (only === 'stage') {
      const s = $('scs-stage'), f = $('scs-film'), b = $('scs-bar'), st = $('scs-strip'), fid = s && s.contains(document.activeElement) ? document.activeElement.id : ''; if (s) s.innerHTML = stage(n, d); stay();
      if (f) { const x = f.scrollLeft; f.innerHTML = film(n, d); f.scrollLeft = x; } if (b) b.innerHTML = bar(); if (st) st.innerHTML = strip; if (fid) { const x = $(fid); if (x) x.focus({ preventScroll: true }); } return;
    }
    const foc = document.activeElement && el.contains(document.activeElement) ? document.activeElement.id : '', fx = $('scs-film') ? $('scs-film').scrollLeft : 0, rt = $('scs-right') ? $('scs-right').scrollTop : 0, lt = $('scs-left') ? $('scs-left').scrollTop : 0, tab = el.dataset.tab === SCS.tab, pg = el.scrollTop;
    el.innerHTML = `<div id="scs-bar">${bar()}</div><div class="scs-strip" id="scs-strip" aria-hidden="true">${strip}</div><div class="cst-main"><aside class="cst-pane" id="scs-left">${left(n, d)}</aside><section class="cst-pane cst-stage" id="scs-stage">${stage(n, d)}</section><aside class="cst-pane" id="scs-right">${right(n, d)}</aside></div><div class="cst-film" id="scs-film">${film(n, d)}</div>`; stay();
    el.dataset.tab = SCS.tab; $('scs-film').scrollLeft = fx; $('scs-left').scrollTop = lt; if (tab) $('scs-right').scrollTop = rt; el.scrollTop = pg;
    if (foc) { const x = $(foc); if (x) x.focus({ preventScroll: true }); }
  }
  /* on a phone a letter opened from the key is above its tools: the grid comes into sight */
  function toStage() { if (window.innerWidth <= 1000) { const s = $('scs-stage'); if (s) s.scrollIntoView({ block: 'start' }); } }
  const letterTo = c => { SCS.ed = edNew(c, SCS.ed); SCS.tab = 'one'; SCS.see = 'edit'; paint(); };
  function set(f, v, name) {
    if (!own(LAB, f)) return; const val = NUMS.has(f) ? +v : v, was = SCS.d[f] == null ? '' : SCS.d[f]; if (String(was || '') === String(val || '')) return;
    act(`${LAB[f]}: ${f === 'f' ? SCR_FAM[v] : f === 'mx' ? SCR_FAM[v] || 'none' : f === 'dr' ? SCR_DIR[v] : name || 'the page’s own'}`, d => { d[f] = val; }); paint();
  }

  /* ── clicks, changes and keys ── */
  function onClick(e) {
    const el = e.target.closest && e.target.closest('#sc-st [data-scs]'); if (!el || !SCS.on || !SCS.d || !S.nation) return; const a = el.dataset.scs, v = el.dataset.v, n = N(), E = SCS.ed;
    switch (a) {
      case 'close': G.shut(); break; case 'undo': undo(); break; case 'redo': redo(); break; case 'jump': { const i = +el.dataset.i; while (SCS.hist.length > i) undo(1); paint(); break; }
      case 'tab': SCS.tab = own(TABS, v) ? v : 'style'; if (SCS.tab === 'one' && E) SCS.see = 'edit'; paint(); break;
      case 'see': SCS.see = own(SEE, v) ? v : 'key'; paint('stage'); break;
      case 'save': save(); break;
      case 'discard': SCS.d = draft(n); SCS.hist = []; SCS.fut = []; SCS.ed = null; if (SCS.see === 'edit') SCS.see = 'key'; paint(); toast('Back to your saved script.'); break;
      case 'new': act('New letters', d => { d.s = hash(String(d.s) + ':' + Date.now() + ':' + Math.random()) >>> 0; d.rr = {}; }); paint(); break;
      case 'png': charterOut(false); break; case 'share': charterOut(true); break;
      case 'set': set(el.dataset.f, v, (el.getAttribute('title') || el.textContent).trim()); break;
      case 'on-all': act('Shown everywhere', d => { d.on = Object.keys(SCR_ON); }); paint(); break; case 'on-none': act('Shown on the nation page only', d => { d.on = []; }); paint(); break;
      case 'play': write([...document.querySelectorAll('#scs-cv [data-scw]')], SCS.d); break;
      case 'unlock': act('Unlocked every letter', d => { d.pn = {}; }); paint(); break;
      case 'keep': keep(); break; case 'drop': drop(+el.dataset.i); break;
      case 'take': { const i = el.dataset.i, x = i === 'use' ? { nm: 'the script in use', c: scrOf(n) } : kept(n)[+i]; if (x) { SCS.see = 'key'; take(x.c, x.nm); } break; }
      case 'past': { const x = (n.scrH || [])[+el.dataset.i]; if (x) { SCS.see = 'key'; take(x.c, 'an earlier script'); } break; }
      /* one letter: open it, draw it again, lock it, take its sign from a family, draw it */
      case 'ed': if (v && v.length === 1 && SCR_ABC.includes(v)) { letterTo(v); toStage(); } break;
      case 'step': if (E) letterTo(SCR_ABC[(SCR_ABC.indexOf(E.c) + (+el.dataset.d) + 36) % 36]); break;
      case 'done': if (E) { E.cur = null; E.sel = null; } SCS.see = 'key'; paint(); break;
      case 'again': if (E) { SCS.see = 'edit'; again(E.c); paint(); } break; case 'lock': if (E) { lock(E.c); paint(); } break;
      case 'lfam': { const c = E && E.c; if (!c || v && !own(SCR_FAM, v)) break; act(v ? `${c}: from ${SCR_FAM[v]}` : `${c}: the alphabet’s own`, d => { set1(d, 'cg', c, ''); set1(d, 'pn', c, ''); set1(d, 'lf', c, v || ''); }); E.cur = null; E.sel = null; paint(); break; }
      case 'tool': if (E) { E.tool = v === 'dot' ? 'dot' : 'draw'; E.cur = null; E.sel = null; SCS.see = 'edit'; paint(); } break;
      case 'gd': if (E && own(GD, v)) { E.gd = v; [E.kx, E.ky] = snap(E.kx, E.ky); SCS.see = 'edit'; paint(); } break;
      case 'pc': if (v === 's' || v === 'c') penSet('c', v); break; case 'pb': if (own(SCR_BRUSH, v)) penSet('b', v); break; case 'pw': if (['1', '2', '3'].includes(v)) penSet('w', v); break; case 'pz': if (['1', '2', '3'].includes(v)) penSet('dz', v); break;
      case 'tf': if (E && own(TF, v)) { E.tf = v; SCS.see = 'edit'; paint(); } break;
      case 'rev': if (E && E.sel) { const m = model(), t = m.st[E.sel.s]; if (t) { t.p.reverse(); E.sel.p = null; setModel(m, `Reversed a stroke of ${E.c}`); paint(); } } break;
      case 'del': del(); break; case 'desel': if (E) { E.sel = null; paint(); } break;
      case 'end': end(); break; case 'back': takeBack(); break;
      case 'clear': if (E && parts(SCS.d, E.c).length) { const c = E.c; E.cur = null; E.sel = null; act(`Cleared ${c}`, d => put(d, c, [])); paint(); } break;
    }
  }
  function onChange(e) {
    if (!SCS.on || !SCS.d) return; const t = e.target, k = t.dataset && t.dataset.scsOn; if (t.id === 'scs-ink') { paint(); return; } if (!k || !own(SCR_ON, k)) return;
    act(`${t.checked ? 'Shown' : 'Hidden'}: ${SCR_ON[k].toLowerCase()}`, d => { d.on = t.checked ? [...new Set(d.on.concat(k))] : d.on.filter(x => x !== k); }); SCS.see = SEE_ON[k] || 'key'; paint('stage');
  }
  function onInput(e) {
    if (!SCS.on || !SCS.d) return; const t = e.target, k = t.dataset && t.dataset.scsIn; if (!k) return;
    if (k === 'try') { SCS.try = String(t.value).slice(0, 60); if (SCS.see !== 'key') SCS.see = 'key'; paint('stage'); return; }
    if (k === 'tr') { if (SCS.ed) { SCS.ed.tr = [...String(t.value)].slice(0, 2).join(''); SCS.see = 'edit'; paint('stage'); } return; }
    /* a slider or the colour, dragged: one step of the history */
    const drag = (label, v) => { const h = SCS.hist[SCS.hist.length - 1]; if (h && h.l === label && !SCS.fut.length) SCS.d[k] = v; else act(label, d => { d[k] = v; }); };
    if (k === 'ink') { const v = String(t.value).toLowerCase(); if (/^#[0-9a-f]{6}$/.test(v)) { drag('Ink of your own', v); paint('stage'); } return; }
    if (!own(RNG, k)) return; const [lab, say, a, b, st, def] = RNG[k], v = Math.max(a, Math.min(b, Math.round((+t.value || 0) / st) * st)) || (a <= 0 ? 0 : def);
    drag(lab, v); const l = t.closest('.cst-row') && t.closest('.cst-row').querySelector('b'); if (l) l.textContent = say(v); if (!['key', 'edit', 'title'].includes(SCS.see) && (k === 'mp')) SCS.see = 'key'; paint('stage');
  }
  function onKey(e) {
    if (!SCS.on || !SCS.d) return; const tg = e.target, typing = tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName) && !['range', 'checkbox', 'color'].includes(tg.type);
    if (tg && tg.id === 'scs-knm' && e.key === 'Enter') { e.preventDefault(); keep(); return; }
    if (tg && tg.id === 'scs-grid' && SCS.ed) {
      const E = SCS.ed, k = e.key, [sx, sy] = GD[E.gd] || GD.fine, mv = { ArrowLeft: [-sx, 0], ArrowRight: [sx, 0], ArrowUp: [0, -sy], ArrowDown: [0, sy] }[k];
      if (mv) {
        e.preventDefault();
        if (E.sel && E.sel.p != null && !E.cur) { const t = model().st[E.sel.s], pt = t && t.p[E.sel.p]; if (pt) { const q = snap(pt[0] + mv[0], pt[1] + mv[1]); if (move(E.sel.s, E.sel.p, q, `Moved a point of ${E.c}`, true)) { E.kx = q[0]; E.ky = q[1]; paint(); } } return; }
        [E.kx, E.ky] = snap(E.kx + mv[0], E.ky + mv[1]); paint('stage'); return;
      }
      if (k === ' ') { e.preventDefault(); tap([E.kx, E.ky]); return; } if (k === 'Enter') { e.preventDefault(); end(); return; }
      if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); takeBack(); return; }
    }
    if (tg && tg.getAttribute && tg.getAttribute('role') === 'tab' && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key) && tg.closest('#sc-st')) { e.preventDefault(); const T = Object.keys(TABS), i = T.indexOf(SCS.tab); SCS.tab = T[e.key === 'Home' ? 0 : e.key === 'End' ? T.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : T.length - 1)) % T.length]; paint(); const x = document.querySelector('#sc-st .cst-tab.on'); if (x) x.focus(); return; }
    if (e.key === 'Escape') { e.preventDefault(); if (SCS.ed && SCS.ed.cur) { SCS.ed.cur = null; paint(); return; } if (SCS.ed && SCS.ed.sel) { SCS.ed.sel = null; paint(); return; } G.shut(); return; }
    if ((e.ctrlKey || e.metaKey) && !typing) { const k = e.key.toLowerCase(); if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); } else if (k === 'y' || k === 'z' && e.shiftKey) { e.preventDefault(); redo(); } }
    if (e.key === 'Tab') {
      const el = $('sc-st'), f = el ? [...el.querySelectorAll('button:not([disabled]),input,[tabindex="0"],summary')].filter(x => x.offsetParent !== null) : []; if (!f.length) return; const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  }
  let DRAG = null;
  if (typeof document !== 'undefined') {
    document.addEventListener('click', onClick); document.addEventListener('change', onChange); document.addEventListener('input', onInput); document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', e => {
      const g = e.target.closest && e.target.closest('#scs-grid'); if (!g || !SCS.on || !SCS.ed || e.button > 0) return; e.preventDefault(); g.focus({ preventScroll: true });
      const raw = gridAt(g, e); if (!raw) return; const q = snap(raw[0], raw[1]), hit = tap(q, raw, e.shiftKey); if (hit && hit.p != null) DRAG = { s: hit.s, p: hit.p, moved: false };
    });
    document.addEventListener('pointermove', e => {
      const D = DRAG; if (!D || !SCS.on || !SCS.ed) return; const g = $('scs-grid'), raw = g && gridAt(g, e); if (!raw) return;
      const q = snap(raw[0], raw[1]); if (move(D.s, D.p, q, `Moved a point of ${SCS.ed.c}`, !D.moved)) { D.moved = true; SCS.ed.kx = q[0]; SCS.ed.ky = q[1]; paint('stage'); }
    });
    document.addEventListener('pointerup', () => { const D = DRAG; DRAG = null; if (D && D.moved && SCS.on) paint(); });
  }

  return { open, paint, dirty, write, keysOf: twins, charterSVG, SEE, TABS, again, lock };
};
