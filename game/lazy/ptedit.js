/* ───────── Customise › Portraits: the editor (31 December 2026) ─────────
   A page of its own, fetched when the section is first opened (ptCzSec, 0920). What a look is, who sits, what is saved and what
   may be worn stay in the game (PT, ptCur, ptShown, ptDraft, ptSave, ptHas: 0920; the new keys: 2027-01-04-portraits-two.js).
   Here: the portrait beside four tabs of pictures (Face, Hair, Clothes, Frame), undo, eight new faces with locks, three outfits
   for each sitter, and the portrait saved as a picture.
   A press does not draw the page again: it changes the draft, writes the portrait and the marks at once, and then draws the
   tiles' pictures a few at a time, those in view first (fill). section() gives the same page to the game's own redraw, with the
   pictures as they were last drawn, so a redraw changes nothing on the screen. */
(window.EdictumLazy || (window.EdictumLazy = {})).ptedit = function (G) {
  'use strict';
  const { S, PT, PF, PF_KEYS, PT2A, PT_ROW_BY, PT_SKIN, PT_INKS, PT_RING_N, PT_LOCK, PT_SHOP, PT_NICKS, PT_NICK_BY, PT_CODES, PT_HAIRC, PT_INK2, PT_BACK, PT_SHAPE, PT_EXPR, PT_EYES, PT_LIPS, PT_MED, PT_EAR, PT_CHEST, PT_EAR_HID, CV_FIT, CX_TRAITS, AGE_MS, DAY,
    esc, list, clone, cabOf, cvDept, cvDay, cityLabel, ptIsMy, ptMyOf, ptMyList, ptCur, ptSitter, ptShown, ptCodeOf, ptCodeLocks, ptBase, ptDraft, ptTidy, ptSave, ptLockedIn, ptHas, ptOffered, ptPackOf, ptPackFrom, ptPieceName, ptLockWords, ptInk, ptFlagInk, ptCaption, ptMedalsHeld, ptCovers, ptFitNorm, ptFit, ptOpts, ptTermStart, ptBody, ptMedHTML, cvMed, look, slug, commit, render, toast } = G;

  /* ── the rows of each tab. t: tiles, sw (swatches), tog, seg, med; p: the piece's row, for its lock and name; vb: what of the
     bust a tile shows ('ring': the whole medallion); skin: only where the face is drawn ── */
  const HEAD = '15 9 66 66', FACE = '45 25 27 27', EAR = '35 28 28 28', CHEST = '19 47 45 45', BODY = '18 38 56 56', HAT = '11 3 76 76', BEARD = '36 30 40 40', LOOK = '43 26 36 36';
  const named = (k, L) => L.map((n, i) => [i, n]), row = k => named(k, PT_ROW_BY[k][2]), det = s => row('x').filter(([v]) => !v || slotOf(v) === s);
  const slotOf = v => PT_EAR.has(v) ? 'xe' : PT_CHEST.has(v) ? 'xc' : 'xf';
  const TABS = {
    face: ['Face', [
      { k: 's', l: 'Skin', t: 'sw' }, { k: 'p', l: 'Head shape', t: 'tiles', vb: HEAD, o: () => named('p', PT_SHAPE) },
      { k: 'z', l: 'Expression', t: 'tiles', vb: FACE, o: () => named('z', PT_EXPR), skin: 1 }, { k: 'n', l: 'Nose', t: 'tiles', vb: FACE, o: () => row('n') },
      { k: 'c', l: 'Chin', t: 'tiles', vb: FACE, o: () => row('c') }, { k: 'b', l: 'Brow', t: 'tiles', vb: FACE, o: () => row('b') },
      { k: 'l', l: 'Eyes', t: 'sw', skin: 1 }, { k: 'lash', l: 'Lashes', t: 'tog', bit: 4, skin: 1 }, { k: 'm', l: 'Lips', t: 'sw', skin: 1 },
      { k: 'xf', l: 'On the face', t: 'tiles', vb: LOOK, o: () => det('xf'), p: 'x' }, { k: 'xe', l: 'At the ear', t: 'tiles', vb: EAR, o: () => det('xe'), p: 'x' },
      { k: 'age', l: 'Grows older in office', t: 'tog', bit: 2, not: 1 }]],
    hair: ['Hair', [
      { k: 'a', l: 'Hair colour', t: 'sw' }, { k: 'h', l: 'Hairstyle', t: 'tiles', vb: HEAD, o: () => row('h'), p: 'h', find: 1 },
      { k: 'e', l: 'Facial hair', t: 'tiles', vb: BEARD, o: () => row('e'), p: 'e' }, { k: 'g', l: 'Grey hair', t: 'seg', o: () => row('g') }]],
    clothes: ['Clothes', [
      { k: 't', l: 'Coat colour', t: 'sw' }, { k: 'd', l: 'Dress', t: 'tiles', vb: BODY, o: () => row('d'), p: 'd', find: 1 },
      { k: 'u', l: 'Hat colour', t: 'sw' }, { k: 'w', l: 'Headwear', t: 'tiles', vb: HAT, o: () => row('w'), p: 'w', find: 1 },
      { k: 'xc', l: 'On the chest or shoulder', t: 'tiles', vb: CHEST, o: () => det('xc'), p: 'x' }, { k: 'v', l: 'Medals', t: 'med' }]],
    frame: ['Frame', [
      { k: 'i', l: 'Ink', t: 'sw', lead: 1 }, { k: 'y', l: 'Background', t: 'tiles', vb: 'ring', o: () => named('y', PT_BACK) },
      { k: 'r', l: 'Ring', t: 'tiles', vb: 'ring', o: () => named('r', PT_RING_N), p: 'r', find: 1 },
      { k: 'shade', l: 'Engraver’s shading', t: 'tog', bit: 1 }, { k: 'f', l: 'Faces left', t: 'tog' }, { k: 'nick', l: 'Nickname', t: 'nick', lead: 1 }]]
  };
  const TAB_OF = {}; for (const [t, [, R]] of Object.entries(TABS)) for (const r of R) TAB_OF[r.k] = t;
  Object.assign(TAB_OF, { x: 'face', o: 'frame' });
  const LOCKS = { face: ['Face', ['s', 'p', 'z', 'n', 'c', 'b', 'l', 'm', 'xf', 'xe', 'e']], hair: ['Hair', ['h', 'a']], clothes: ['Clothes', ['d', 't', 'w', 'u', 'xc', 'v']], frame: ['Frame', ['i', 'y', 'r']] };
  const FITS = ['Everyday', 'Military', 'Holiday'], NEW_UNTIL = Date.UTC(2027, 2, 1);
  const U = { undo: [], find: {}, lock: { face: 1 }, eight: null, job: 0 };

  /* ── the look as shown, and one row's value in it ── */
  function slots(L) { const o = { xf: 0, xe: 0, xc: 0 }; if (L.x) o[slotOf(L.x)] = L.x; if (L.j && !o.xe) o.xe = L.j; if (L.q && !o.xc) o.xc = L.q; return o; }
  function ctx() { const n = S.nation, who = PT.who, cur = ptCur(n, who), s = ptSitter(n, who); return { n, who, cur, s, L: ptShown(n, who, cur), base: ptBase(s.seed), lead: who === 'lead', code: who === 'lead' ? null : ptCodeOf(n) }; }
  function val(c, r) {
    const L = c.L; if (r.t === 'tog') return r.bit ? (((L.k | 0) & r.bit) ? 1 : 0) ^ (r.not ? 1 : 0) : L[r.k] ? 1 : 0;
    if (r.k[0] === 'x') return slots(L)[r.k]; if (r.k === 'h') return L.h != null ? L.h : c.base.hair; if (r.k === 'd') return L.d != null ? L.d : c.base.col;
    if (r.k === 'i') return c.cur.i; if (r.k === 'nick') return c.cur.k; if (r.k === 'r') return c.lead ? c.cur.r : L.o | 0; return L[r.k] | 0;
  }
  /* writes one row's value into a look (and, for the head of government, the ink and ring) */
  function setVal(c, d, r, v) {
    const l = d.l, shown = Object.assign({}, c.code ? c.code[2] : {}, l);
    if (r.t === 'tog') { if (r.bit) { const on = r.not ? !v : !!v; l.k = on ? (l.k | 0) | r.bit : (l.k | 0) & ~r.bit; } else l[r.k] = v ? 1 : 0; }
    else if (r.k[0] === 'x') { const o = slots(shown); o[r.k] = v; putSlots(l, o); if (r.k === 'xc' && v) l.v = 0; }
    else if (r.k === 'v') { l.v = v; if (v) { const o = slots(shown); o.xc = 0; putSlots(l, o); } }
    else if (r.k === 'i') d.i = v; else if (r.k === 'nick') d.k = v; else if (r.k === 'r') { if (c.lead) d.r = v; else l.o = v; }
    else l[r.k] = v;
  }
  /* the first detail stays in x, which every page and the banknotes know: the face's, else the chest's, else the ear's */
  function putSlots(l, o) { const x = o.xf || o.xc || o.xe; l.x = x; l.j = o.xe && o.xe !== x ? o.xe : 0; l.q = o.xc && o.xc !== x ? o.xc : 0; }
  /* a choice that says nothing is left out, unless it overrides the dress code */
  function tidy(c, d) { const cs = c.code ? c.code[2] : {}, l = d.l; for (const k of Object.keys(l)) { if (cs[k] != null) continue; if (k === 'h' ? l.h === c.base.hair : k === 'd' ? l.d === c.base.col : !l[k]) delete l[k]; } }
  function put(fn) {
    const c = ctx(), d = ptDraft(c.n, c.who); U.undo.push([c.who, JSON.stringify(d)]); if (U.undo.length > 80) U.undo.shift();
    fn(c, d); tidy(c, d); ptTidy(c.n, c.who); paint();
  }

  /* ── pictures ── */
  const crop = (o, vb) => { const b = ptBody(Object.assign({}, o, { sm: 1 })), g = b.s !== 1 ? `<g transform="translate(50 92) scale(${ptFit(b.s)}) translate(-50 -92)">${b.body}</g>` : b.body;
    return `<span class="cv-bw pte-c" style="color:${o.ink || o.pi}"><svg viewBox="${vb}" focusable="false"><g transform="${CV_FIT}"${b.tc ? ' class="tc"' : ''}>${g}</g></svg></span>`; };
  function art(c, r, v) {
    const d = { l: Object.assign({}, c.cur.l), i: c.cur.i, r: c.cur.r, k: c.cur.k }; setVal(c, d, r, v); const l = d.l; l.k = (l.k | 0) & ~1; if (r.vb !== 'ring') l.f = 0;
    if (r.k === 'h') l.w = 0; if (r.k === 'd') { const o = slots(ptShown(c.n, c.who, d)); o.xc = l.v = 0; putSlots(l, o); } if (r.k === 'xe' && ptCovers(ptShown(c.n, c.who, d).w)) l.w = 0; if (r.k === 'xe' && PT_EAR_HID.includes(l.h != null ? l.h : c.base.hair)) l.h = 4;
    if (r.k === 'z' || r.k === 'n' || r.k === 'b') { const o = slots(ptShown(c.n, c.who, d)); o.xf = 0; putSlots(l, o); }
    const o = ptOpts(c.n, c.who, d, r.vb === 'ring' ? 'pte-m' : '', 1); return r.vb === 'ring' ? ptMedHTML(o) : crop(o, r.vb);
  }
  /* what a row's pictures depend on: the look but for the row itself */
  const rowKey = (c, r) => { const l = Object.assign({}, c.L); if (r.k[0] === 'x') { const o = slots(l); o[r.k] = 0; putSlots(l, o); if (r.k === 'xc') l.v = 0; } else if (r.k === 'r') l.o = 0; else delete l[r.k]; if (r.k === 'h') { delete l.w; delete l.u; } l.k = (l.k | 0) & ~1;
    return JSON.stringify([c.s.seed, l, c.cur.i, r.k === 'r' ? 0 : r.vb === 'ring' ? c.cur.r : 0, look() ? 1 : 0]); };
  const ART = new Map(), tid = (c, r, v) => c.who + '|' + r.k + '|' + v;
  /* the list scrolls by itself: a redraw that changed the page brings a new list, which takes up the place of the last one */
  function keepPlace(box) {
    const at = () => PT.who + '|' + PT.tab + '|' + (U.eight ? 1 : 0); if (U.box === box) return; const p = U.place; U.box = box;
    if (p && p.at === at() && !box.scrollTop) box.scrollTop = p.y;
    box.addEventListener('scroll', () => { if (box.isConnected) U.place = { at: at(), y: box.scrollTop }; }, { passive: true });
  }
  function fill(c0) {
    const my = ++U.job, box = document.getElementById('pte-o'); if (!box) return; keepPlace(box); const c = c0 || ctx(), KEY = {}, h = innerHeight;
    const L = []; for (const e of box.querySelectorAll('.pte-t')) { const r = rowOf(e.dataset.k); if (!r) continue; const k = KEY[r.k] || (KEY[r.k] = rowKey(c, r)), a = ART.get(tid(c, r, e.dataset.v)); if (a && a.k === k && e.firstElementChild.firstChild) continue; const q = e.getBoundingClientRect(); L.push([e, r, k, q.bottom > 0 && q.top < h ? 0 : 1]); }
    if (!L.length) return; L.sort((a, b) => a[3] - b[3]);
    const step = () => { if (my !== U.job) return; const t = performance.now(); while (L.length && performance.now() - t < 9) { const [e, r, k] = L.shift(), v = +e.dataset.v; let a = ''; try { a = art(c, r, v); } catch (x) { console.warn('portrait tile', r.k, v, x); } ART.set(tid(c, r, v), { k, a }); if (e.isConnected) e.firstElementChild.innerHTML = a; } if (ART.size > 900) ART.clear(); if (L.length) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  const rowOf = k => { for (const [, [, R]] of Object.entries(TABS)) for (const r of R) if (r.k === k) return r; return null; };

  /* ── the rows ── */
  const lockOf = (n, r, v) => { const id = r.p && r.p !== 'e' && v ? r.p + v : ''; return !id || ptHas(n, id) ? '' : PT_SHOP[id] ? 'Shop' : PT_LOCK[id] ? 'Earned' : ''; };
  const isNew = (r, v) => !!r.p && PT2A[r.p] != null && v >= PT2A[r.p] && Date.now() < NEW_UNTIL;
  function tiles(c, r) {
    const cv = val(c, r), q = (U.find[r.k] || '').trim().toLowerCase(), rank = { '': 0, Earned: 1, Shop: 2 };
    const all = r.o(c).filter(([v]) => v === cv || !r.p || ptOffered(c.n, r.p + v)).map(([v, nm]) => [v, nm, lockOf(c.n, r, v)]).sort((a, b) => rank[a[2]] - rank[b[2]] || a[0] - b[0]), L = all.filter(x => !q || x[1].toLowerCase().includes(q));
    const T = L.map(([v, nm, lk]) => { const a = ART.get(tid(c, r, v)), tag = lk || (isNew(r, v) ? 'New' : ''), id = r.p + v, tip = lk ? ptLockWords(id) : '';
      return `<button type="button" class="pte-t" id="pt-${r.k}-${v}" data-pt="v" data-k="${r.k}" data-v="${v}" aria-pressed="${v === cv}"${tip ? ` title="${esc(tip)}"` : ''}><span class="pte-ar pt-paper" aria-hidden="true">${a ? a.a : ''}</span><span class="pte-tn">${esc(nm)}</span>${tag ? `<b class="pte-tg pte-${tag}">${tag === 'Earned' ? 'To earn' : tag}</b>` : ''}</button>`; }).join('');
    return `${r.find ? `<label class="pte-find"><span>Find</span><input class="input" id="pt-find-${r.k}" type="search" data-ptf="${r.k}" value="${esc(U.find[r.k] || '')}" placeholder="${all.length} to choose from"></label>` : ''}<div class="pte-ts${r.vb === FACE || r.vb === EAR ? ' sm' : ''}" role="group" aria-labelledby="pt-l-${r.k}">${T || '<p class="pt-note">Nothing by that name.</p>'}</div>`;
  }
  function swatches(c, r) {
    const cv = val(c, r), inkC = c.lead ? ptInk(c.n, c.cur.i, 1) || 'var(--cv-lead)' : ptIsMy(c.who) ? 'var(--accent)' : `var(--cv-${c.who})`, K = look() || {}; let o, note = '';
    if (r.k === 's') { const N = PT_ROW_BY.s[2]; o = [0, PT2A.s].concat(N.map((_, i) => i).filter(i => i && i !== PT2A.s)).map(i => [i, i ? N[i] : 'Engraved, a silhouette', i === 0 ? `repeating-linear-gradient(45deg,${inkC} 0 3px,var(--sheet) 3px 5px)` : i === PT2A.s ? `radial-gradient(circle at 64% 44%,${inkC} 0 2px,transparent 2.6px),linear-gradient(90deg,${inkC} 42%,var(--sheet) 42%)` : PT_SKIN[i][0]]); note = cv && cv !== PT2A.s ? 'Banknotes stay engraved in one ink.' : ''; }
    if (r.k === 'a') { o = PT_HAIRC.map(([n, h], i) => [i, n, h || inkC]); if (ptCovers(c.L.w)) note = 'The headwear covers the hair.'; }
    if (r.k === 'l') o = PT_EYES.map((n, i) => [i, n, i ? (K.EYES || [])[i] || 'var(--sheet)' : 'var(--sheet)']);
    if (r.k === 'm') o = PT_LIPS.map((n, i) => [i, n, i ? (K.LIPS || [])[i] || 'var(--sheet)' : 'var(--sheet)']);
    if (r.k === 't' || r.k === 'u') { if (r.k === 'u' && !c.L.w) return '<p class="pt-note">Choose headwear below first.</p>'; o = PT_INK2.map(([, n, h], i) => [i, n, h || inkC]); }
    if (r.k === 'i') { o = PT_INKS.filter(([k]) => k === cv || ptOffered(c.n, 'i' + k)).map(([k, n, h]) => [k, n, k === 'flag' ? ptFlagInk(c.n) : h, PT_SHOP['i' + k] && !ptHas(c.n, 'i' + k)]); note = 'Ministers keep their department’s colour, which tells you the department.'; }
    const on = o.find(x => x[0] === cv) || o[0];
    return `<div class="pt-sw pt-paper" role="group" aria-labelledby="pt-l-${r.k}">${o.map(([v, n, col, sh]) => `<button type="button" class="pt-ink${v === 'flag' ? ' pt-flag' : ''}${sh ? ' pt-ink-s' : ''}" id="pt-${r.k}-${v}" data-pt="v" data-k="${r.k}" data-v="${v}" aria-pressed="${v === on[0]}" title="${esc(n)}${sh ? ': ' + esc(ptLockWords('i' + v)) : ''}" aria-label="${esc(n)}" style="--sw:${col}"></button>`).join('')}</div><p class="pt-note">${esc(on[1])}${on[3] ? ': ' + esc(ptLockWords('i' + on[0]).replace(/^P/, 'p')) : ''}. ${note}</p>`;
  }
  function rowHTML(c, r) {
    const cv = val(c, r), noFace = r.skin && !c.L.s, own = c.cur.l[r.k] != null, byCode = c.code && c.code[2][r.k] != null && !own; let b = '';
    if (r.t === 'tog') { const years = Math.floor((Date.now() - (c.lead ? ptTermStart(c.n) : (c.s.my || c.s.m || {}).t || Date.now())) / AGE_MS), note = noFace ? '' : r.k === 'age' ? `In office for ${years} of the game’s years. After 4, 8 and 12 (${4 * AGE_MS / DAY}, ${8 * AGE_MS / DAY} and ${12 * AGE_MS / DAY} days) the face gains lines${c.L.a ? ' and the hair greys' : ', and a chosen hair colour greys'}.` : r.k === 'shade' ? 'Fine engraved lines on the larger portraits.' : '';
      return noFace ? '' : `<div class="pte-row pte-tgr" data-row="${r.k}"><button type="button" class="pte-tog" role="switch" id="pt-${r.k}" data-pt="tog" data-k="${r.k}" aria-checked="${!!cv}"><span></span><b id="pt-l-${r.k}">${esc(r.l)}</b></button>${note ? `<p class="pt-note">${esc(note)}</p>` : ''}</div>`; }
    if (noFace) b = '<p class="pt-note">A silhouette has no face to show it on. Choose a skin above, or Engraved in line.</p>';
    else if (r.t === 'sw') b = swatches(c, r); else if (r.t === 'tiles') b = tiles(c, r);
    else if (r.t === 'seg') b = `<div class="pte-ch" role="group" aria-labelledby="pt-l-${r.k}">${r.o().map(([v, n]) => `<button type="button" class="pt-cd" id="pt-${r.k}-${v}" data-pt="v" data-k="${r.k}" data-v="${v}" aria-pressed="${v === cv}">${esc(n)}</button>`).join('')}</div><p class="pt-note">Age ${c.s.age}.${c.L.a ? ' The hair colour chosen above is worn instead.' : ''}</p>`;
    else if (r.t === 'med') { const held = ptMedalsHeld(c.n);
      b = `<div class="pte-ch" role="group" aria-labelledby="pt-l-v">${PT_MED.map(([n, how], i) => { const has = held & 1 << i; return `<button type="button" class="pt-cd" id="pt-v-${i}" data-pt="med" data-v="${i}" aria-pressed="${!!(cv & 1 << i)}"${has ? '' : ' disabled'} title="${esc(how)}">${esc(n)}</button>`; }).join('')}</div><p class="pt-note">${held ? 'Really won by your nation. They take the place of a detail on the chest.' : 'None won yet.'}${PT_MED.some((m, i) => !(held & 1 << i)) ? ' To win: ' + esc(PT_MED.filter((m, i) => !(held & 1 << i)).map(m => m[0] + ' (' + m[1].charAt(0).toLowerCase() + m[1].slice(1) + ')').join('; ')) + '.' : ''}</p>`; }
    else if (r.t === 'nick') { const z = c.n.ptz || { k: [] }, got = PT_NICKS.filter(x => z.k.includes(x[0])), todo = PT_NICKS.filter(x => !z.k.includes(x[0]));
      b = `<div class="pt-nk-l" role="group" aria-labelledby="pt-l-nick"><button type="button" class="pt-nkb" id="pt-k-" data-pt="v" data-k="nick" data-v="" aria-pressed="${!cv}">None</button>${got.map(([k, w]) => `<button type="button" class="pt-nkb" id="pt-k-${k}" data-pt="v" data-k="nick" data-v="${k}" aria-pressed="${cv === k}">${esc(w)}</button>`).join('')}</div><p class="pt-note">${got.length ? 'Earned by this leader in office.' : 'This leader has not earned a nickname yet.'}</p>${todo.length ? `<details class="pt-note pt-todo"><summary>How nicknames are earned (${todo.length} still to earn)</summary><ul>${todo.map(([, w, how]) => `<li><i>${esc(w)}</i>: ${esc(how.charAt(0).toLowerCase() + how.slice(1))}</li>`).join('')}</ul></details>` : ''}`; }
    const hid = r.k === 'h' && ptCovers(c.L.w) ? 'The headwear covers the hair.' : r.k === 'xe' && cv && (ptCovers(c.L.w) || PT_EAR_HID.includes(c.L.h != null ? c.L.h : c.base.hair)) ? 'Hidden: the ' + (ptCovers(c.L.w) ? 'headwear' : 'hair') + ' covers the ear.' : '';
    return `<div class="pte-row" data-row="${r.k}"><h3 class="pte-h" id="pt-l-${r.k}">${esc(r.l)}${byCode ? '<span class="pt-tag">dress code</span>' : ''}</h3>${b}${hid ? `<p class="pt-note">${hid}</p>` : ''}</div>`;
  }
  const rows = c => TABS[PT.tab][1].filter(r => !r.lead || c.lead).map(r => rowHTML(c, r)).join('');

  /* ── eight new faces ── */
  const any = a => a[Math.floor(Math.random() * a.length)];
  function drawEight(c) {
    const held = k => PT_ROW_BY[k][2].map((_, i) => i).filter(i => ptHas(c.n, k + i)), some = (p, k) => Math.random() < p ? any(held(k)) : 0, X = held('x'), slot = (p, s) => { const L = X.filter(v => v && slotOf(v) === s); return Math.random() < p && L.length ? any(L) : 0; };
    U.eight = Array.from({ length: 8 }, () => {
      const d = { l: Object.assign({}, c.cur.l), i: c.cur.i, r: c.cur.r, k: c.cur.k }, set = (k, v) => setVal(c, d, rowOf(k), v), lk = U.lock;
      if (!lk.face) { set('s', 1 + Math.floor(Math.random() * 18)); set('p', Math.floor(Math.random() * PT_SHAPE.length)); set('z', any([0, 0, 1, 2, 3])); set('n', any(held('n'))); set('c', any(held('c'))); set('b', any(held('b'))); set('l', Math.floor(Math.random() * PT_EYES.length)); set('m', any([0, 0, 0, 1, 2, 3, 4])); set('xf', slot(.25, 'xf')); set('xe', slot(.2, 'xe')); set('e', some(.4, 'e')); }
      if (!lk.hair) { set('h', any(held('h'))); set('a', 1 + Math.floor(Math.random() * (PT_HAIRC.length - 1))); }
      if (!lk.clothes) { set('d', any(held('d'))); set('t', any([0, 0, 1, 2, 3, 4, 5, 6, 7])); set('w', some(.45, 'w')); set('u', any([0, 0, 0, 1, 2, 3, 4, 5])); set('xc', slot(.3, 'xc')); }
      if (!lk.frame) { set('y', Math.floor(Math.random() * PT_BACK.length)); set('r', any(PT_RING_N.map((_, i) => i).filter(i => ptHas(c.n, 'r' + i)))); if (c.lead) set('i', any(PT_INKS.map(x => x[0]).filter(k => ptHas(c.n, 'i' + k)))); }
      tidy(c, d); return d; });
  }
  const eightHTML = c => `<div class="pte-row"><h3 class="pte-h" id="pt-l-eight" tabindex="-1">Eight new faces</h3><p class="pt-note">Keep what you like and draw again. Choose a face to wear it; Undo takes you back.</p>
    <div class="pte-ch" role="group" aria-label="What to keep">${Object.entries(LOCKS).map(([k, [n]]) => `<button type="button" class="pt-cd" id="pt-lk-${k}" data-pt="lock" data-v="${k}" aria-pressed="${!!U.lock[k]}">Keep the ${n.toLowerCase()}</button>`).join('')}</div>
    <div class="pte-8">${U.eight.map((d, i) => `<button type="button" id="pt-8-${i}" data-pt="wear8" data-v="${i}" aria-label="Face ${i + 1}">${cvMed(ptOpts(c.n, c.who, d, 'pte-m', 1))}</button>`).join('')}</div>
    <div class="pte-ac"><button type="button" class="btn" id="pt-again" data-pt="eight">Draw again</button><button type="button" class="btn ghost" id="pt-8x" data-pt="eight-x">Back to the lists</button></div></div>`;

  /* ── who sits, the portrait, the outfits ── */
  function whoHTML(c) {
    const { n, who } = c, cab = cabOf(n), pic = (k, l, pc) => `<button type="button" class="pt-p${k === who ? ' on' : ''}" id="pt-p-${k}" data-pt="who" data-v="${k}" aria-pressed="${k === who}" style="--pc:${pc}">${cvMed(ptOpts(n, k, ptCur(n, k), 'cv-med-s'))}<span>${esc(l)}</span>${PT.dr[k] ? '<small class="pt-dot">Unsaved</small>' : ''}</button>`, mys = ptMyList(n);
    return `<div class="pt-who" role="group" aria-label="Whose portrait">${pic('lead', n.leader || 'Leader', ptInk(n, ptCur(n, 'lead').i) || 'var(--cv-lead)')}${PF_KEYS.map(k => cab[k] ? pic(k, cvDept(k), `var(--cv-${k})`) : `<button type="button" class="pt-p" disabled style="--pc:var(--cv-${k})">${cvMed({ cls: 'cv-med-s', vac: 1 })}<span>${esc(cvDept(k))}</span><small>Vacant</small></button>`).join('')}</div>`
      + (mys.length ? `<div class="pt-who pt-who-my" role="group" aria-label="Mayors"><span class="pt-who-h">Mayors</span>${mys.map(k => pic(k, cityLabel(n, ptMyOf(n, k).c), 'var(--accent)')).join('')}</div>` : '<p class="hint pt-my-none">Your cities’ mayors sit here too, once a city has one. Appoint them on a city’s People tab.</p>');
  }
  const lc = s => s.charAt(0).toLowerCase() + s.slice(1);
  /* Shop pieces being tried on, by pack: "the Tricorne (from the Age of Sail Pack)" and a button to each pack */
  function shopWarn(ids) {
    const by = new Map(); for (const id of ids) { const p = ptPackOf(id); if (!by.has(p)) by.set(p, []); by.get(p).push(id); }
    const one = by.size === 1, p0 = [...by.keys()][0], what = list([...by].map(([p, a]) => list(a.map(id => 'the ' + ptPieceName(id))) + (one ? '' : ' (from ' + ptPackFrom(p) + ')')));
    return `<p class="pt-warn pt-warn-s">${one ? 'From ' + esc(ptPackFrom(p0)) + ' in the Shop' : 'From the Shop'}: ${esc(what)}. You are trying ${ids.length === 1 ? 'it' : 'them'} on; saving needs ${one ? 'the pack' : 'the packs'}. ${[...by.keys()].map((p, i) => `<button type="button" class="linkish small"${i ? '' : ' id="pt-shop"'} data-act="pt-shop" data-p="${p}">See ${esc(ptPackFrom(p))}</button>`).join(' ')}</p>`;
  }
  function leftHTML(c) {
    const { n, who, cur, s, lead } = c, my = s.my, dirty = !!PT.dr[who], locked = ptLockedIn(n, who, cur), lkE = locked.filter(id => !PT_SHOP[id]), lkS = locked.filter(id => PT_SHOP[id]);
    const nm = lead ? `${esc(n.leader || 'Leader')}${n.ruler ? ' ' + esc(n.ruler) : ''}` : esc((my || s.m).nm), nick = lead && cur.k && PT_NICK_BY[cur.k] ? PT_NICK_BY[cur.k][1] : '', pc = lead ? ptInk(n, cur.i, 1) || 'var(--cv-lead)' : my ? 'var(--accent)' : `var(--cv-${who})`, fits = (n.ptf || {})[who] || [];
    return `<div class="pte-top" style="--pc:${pc}"><div class="pte-face" id="pte-face">${cvMed(ptOpts(n, who, cur, 'pte-big', 1))}</div>
      <div class="pte-id"><p class="pt-pf">${lead ? 'Head of government' : my ? 'Mayor of ' + esc(cityLabel(n, s.c)) : esc(PF[who][2])}</p><p class="pt-nm">${nm}${nick ? ` <em class="pt-nk">${esc(nick)}</em>` : ''}</p>
      <p class="pt-cp">${lead ? esc(ptCaption(n)) : my ? `Age ${s.age} · ${esc(CX_TRAITS[my.tr][0])} · in office since ${esc(cvDay(my.t))}` : `Age ${s.age}${s.m.t ? ' · in office since ' + esc(cvDay(s.m.t)) : ''}`}</p>
      <div class="pte-ac"><button type="button" class="btn" id="pt-save" data-pt="save"${!dirty || locked.length ? ' disabled' : ''}>Save portrait</button><button type="button" class="btn ghost" id="pt-step" data-pt="undo"${U.undo.some(u => u[0] === who) ? '' : ' disabled'}>Undo</button><button type="button" class="btn ghost" id="pt-rand" data-pt="eight">Eight new faces</button></div>
      ${lkE.length ? `<p class="pt-warn">Not yet earned: ${esc(list(lkE.map(id => 'the ' + ptPieceName(id) + ' (' + lc(ptLockWords(id)) + ')')))}. You can try ${lkE.length === 1 ? 'it' : 'them'} on, and save once earned.</p>` : ''}${lkS.length ? shopWarn(lkS) : ''}</div></div>
      <div class="pte-more"><p class="pte-ln">${dirty ? '<button type="button" class="linkish small" id="pt-undo" data-pt="discard">Discard changes</button>' : ''}<button type="button" class="linkish small" id="pt-reset" data-pt="reset">Back to original</button><button type="button" class="linkish small" id="pt-pic" data-pt="pic">Save as a picture</button></p><div class="pt-sizes" aria-hidden="true">${cvMed(ptOpts(n, who, cur, 'cv-med-m'))}${cvMed(ptOpts(n, who, cur, 'cv-med-s'))}</div>
      <h3 class="pte-h">Outfits</h3><div class="pte-fits">${FITS.map((f, i) => { const o = fits[i]; return `<div>${o ? `<button type="button" class="pte-fit pt-paper" id="pt-f-${i}" data-pt="fit" data-v="${i}" aria-label="Wear ${f}">${crop(ptOpts(n, who, wearFit(c, o), ''), '11 5 78 78')}</button>` : `<span class="pte-fit pte-fit0" aria-hidden="true"></span>`}<span>${f}</span><button type="button" class="linkish small" id="pt-fs-${i}" data-pt="keep" data-v="${i}" aria-label="Save these clothes as ${f}">Save here</button></div>`; }).join('')}</div></div>`;
  }
  /* an outfit is what is worn: the coat, the hat, their colours, and the chest */
  function wearFit(c, f) { const d = { l: Object.assign({}, c.cur.l), i: c.cur.i, r: c.cur.r, k: c.cur.k }; for (const k of ['d', 'w', 't', 'u']) if (f[k] != null) d.l[k] = f[k]; else delete d.l[k]; setVal(c, d, rowOf('xc'), f.q || (PT_CHEST.has(f.x) ? f.x : 0)); setVal(c, d, { k: 'v' }, f.v || 0); if (!f.v && f.q || PT_CHEST.has(f.x)) setVal(c, d, rowOf('xc'), f.q || f.x); return d; }
  function keepFit(i) {
    const c = ctx(), L = c.L, x = slots(L).xc, f = ptFitNorm({ d: val(c, rowOf('d')), w: L.w, t: L.t, u: L.u, q: x, v: L.v }) || {}; const n = clone(c.n), o = Object.assign({}, n.ptf || {}), a = (o[c.who] || []).slice(0, 3);
    while (a.length < 3) a.push(null); a[i] = f; o[c.who] = a; n.ptf = o; commit(n); toast(`These clothes are kept as ${FITS[i]}.`); paint();
  }
  function codesHTML(c) {
    const n = c.n, code = ptCodeOf(n), need = PT_CODES.map(([k, l, set]) => { const lk = ptCodeLocks(n, set); return lk.length ? `<p class="pt-note pt-cl" id="pt-c-${k}-w">${esc(l)} needs ${esc(list(lk.map(id => 'the ' + ptPieceName(id) + ' (' + lc(ptLockWords(id)) + ')')))}.</p>` : ''; }).join('');
    return `<div class="pt-code"><h3 class="pt-h3">Cabinet dress code</h3><p class="hint">One choice dresses every minister and mayor, and new ones arrive dressed to it. Their own choices still win. The head of government dresses apart.</p>
      <div class="pt-codes" role="group" aria-label="Dress code"><button type="button" class="pt-cd" id="pt-c-none" data-pt="code" data-v="" aria-pressed="${!code}">As drawn</button>${PT_CODES.map(([k, l, set]) => `<button type="button" class="pt-cd" id="pt-c-${k}" data-pt="code" data-v="${k}" aria-pressed="${!!code && code[0] === k}"${ptCodeLocks(n, set).length ? ` disabled aria-describedby="pt-c-${k}-w"` : ''}>${esc(l)}</button>`).join('')}</div>
      <p class="pt-note">${code ? esc(code[3]) : 'Every minister keeps the look drawn from their name.'}</p>${need}</div>`;
  }
  const tabsHTML = () => `<div class="pte-tabs" role="tablist" aria-label="Parts of the portrait">${Object.entries(TABS).map(([k, [n]]) => { const on = k === PT.tab && !U.eight; return `<button type="button" role="tab" id="pte-t-${k}" data-pt="tab" data-v="${k}" aria-selected="${on}" aria-controls="pte-o" tabindex="${k === PT.tab ? 0 : -1}">${n}</button>`; }).join('')}</div>`;
  function section() {
    if (PT.fresh || U.at !== PT.who) { U.eight = null; if (PT.fresh) { U.find = {}; U.place = null; } delete PT.fresh; U.at = PT.who; } if (!TABS[PT.tab]) PT.tab = 'hair';
    const c = ctx(); requestAnimationFrame(() => fill());
    return `<section class="cz-sec pt-czsec" id="cz-sec-r"><h2 class="fs-l"><span class="fs-n">VI</span>Portraits</h2>
      <p class="hint fs-hint">The faces of your government and your mayors, as every player sees them. Some pieces are earned in play or come from the Shop; you can try any of them on.</p>
      <div id="pte-who">${whoHTML(c)}</div><div class="pte"><div class="pte-l" id="pte-l">${leftHTML(c)}</div><div class="pte-r"><div id="pte-tabs">${tabsHTML()}</div><div class="pte-o" id="pte-o" role="tabpanel" aria-labelledby="pte-t-${PT.tab}">${U.eight ? eightHTML(c) : rows(c)}</div></div></div><div id="pte-codes">${codesHTML(c)}</div></section>`;
  }

  /* ── after a press: the portrait and the marks at once, then the pictures (full: the rows are other rows) ── */
  function paint(full) {
    const box = document.getElementById('pte-o'); if (!box) { render(); return; }
    const c = ctx(), act = document.activeElement, id = act && act.id, sel = act && act.type === 'search' ? act.value.length : -1, put1 = (q, h) => { const e = document.getElementById(q); if (e) e.innerHTML = h; };
    put1('pte-who', whoHTML(c)); put1('pte-l', leftHTML(c)); put1('pte-tabs', tabsHTML());
    if (U.eight) { if (full) box.innerHTML = eightHTML(c); }
    else if (full) box.innerHTML = rows(c);
    else for (const e of [...box.children]) { const r = rowOf(e.dataset.row); if (!r) continue; if (r.t === 'tiles' && !(r.skin && !c.L.s) && e.querySelector('.pte-ts')) { const v = String(val(c, r)); e.querySelectorAll('.pte-t').forEach(t => t.setAttribute('aria-pressed', String(t.dataset.v === v))); } else { const h = rowHTML(c, r); if (h) e.outerHTML = h; else full = 2; } }
    /* a face lost or gained its rows of eyes and lips */
    const want = U.eight ? [] : TABS[PT.tab][1].filter(r => (!r.lead || c.lead) && !(r.t === 'tog' && r.skin && !c.L.s)).map(r => r.k); if (!U.eight && (full === 2 || want.join() !== [...box.children].map(e => e.dataset.row).join())) box.innerHTML = rows(c);
    box.setAttribute('aria-labelledby', 'pte-t-' + PT.tab);
    if (id) { const e = document.getElementById(id); if (e && e !== document.activeElement) { e.focus({ preventScroll: true }); if (sel >= 0 && e.setSelectionRange) e.setSelectionRange(sel, sel); } }
    fill(c);
  }

  /* ── the portrait as a picture: the medallion's own drawing, its ring from the stylesheet's masks, as one SVG on a canvas ── */
  function pictureSVG(el, px) {
    const cs = getComputedStyle(el), ser = new XMLSerializer(), at = (e, o) => { for (const k of Object.keys(o)) e.setAttribute(k, o[k]); return e; };
    let css = ''; for (const s of document.styleSheets) { let R; try { R = s.cssRules; } catch (e) { continue; } for (const r of R) if (r.selectorText && r.selectorText.startsWith('.cv-bw ')) css += r.cssText.replace(/</g, ''); }
    const mask = p => { const q = getComputedStyle(el, p); if (q.display === 'none' || q.content === 'none') return ''; const m = /url\("?(data:image\/svg\+xml[^"]*)"?\)/.exec(q.maskImage || q.webkitMaskImage || ''); if (!m) return ''; const d = new DOMParser().parseFromString(decodeURIComponent(m[1].slice(m[1].indexOf(',') + 1)), 'image/svg+xml').documentElement; at(d, { x: 0, y: 0, width: 100, height: 100 }); return `<g opacity="${q.opacity || 1}">${ser.serializeToString(d).replace(/#000\b|#000000\b|\bblack\b/g, 'currentColor')}</g>`; };
    const inner = el.querySelector('.cv-bw>svg').cloneNode(true); inner.querySelectorAll('animateTransform').forEach(e => e.remove()); at(inner, { x: 13.6, y: 13.6, width: 72.8, height: 72.8 }); inner.style.fill = 'var(--hg,currentColor)';
    const over = [...el.children].filter(e => e.localName === 'svg').map(e => { const d = e.cloneNode(true); at(d, { x: 0, y: 0, width: 100, height: 100, fill: 'currentColor' }); return ser.serializeToString(d); }).join('');
    const body = `<circle cx="50" cy="50" r="50" fill="var(--sheet)"/>${mask('::before')}<defs><clipPath id="pte-cl"><circle cx="50" cy="50" r="36.4"/></clipPath></defs><g class="cv-bw" clip-path="url(#pte-cl)">${ser.serializeToString(inner)}</g>${mask('::after')}${over}`;
    const vars = [...new Set((css + body).match(/var\(--[\w-]+/g) || [])].map(v => v.slice(4)).map(v => [v, cs.getPropertyValue(v).trim()]).filter(x => x[1] && !['--hl', '--tt', '--hg'].includes(x[0])).map(([k, v]) => `${k}:${v}`).join(';');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${px}" height="${px}" style="color:${cs.color};${esc(vars)}"><style>${css.replace(/&/g, '&amp;')}</style>${body}</svg>`;
  }
  async function picture() {
    const el = document.querySelector('#pte-face .cv-med'), c = ctx(); if (!el) return;
    try {
      const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(pictureSVG(el, 1200)); await im.decode(); const cv = document.createElement('canvas'); cv.width = cv.height = 1200; cv.getContext('2d').drawImage(im, 0, 0, 1200, 1200);
      const b = await new Promise(r => cv.toBlob(r, 'image/png')); if (!b) throw new Error('no picture'); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'portrait-' + slug(c.lead ? c.n.ruler || c.n.leader || c.n.name : (c.s.my || c.s.m).nm) + '.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('The portrait is saved as a picture.');
    } catch (e) { console.warn('portrait picture', e); toast('Your browser could not make the picture. Try another browser.'); }
  }

  /* ── presses ── */
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('#cz-sec-r [data-pt]'); if (!el || el.disabled || !S.nation) return; const a = el.dataset.pt, v = el.dataset.v, who = PT.who;
    if (a === 'v') { const r = rowOf(el.dataset.k); if (r) put((c, d) => setVal(c, d, r, r.k === 'i' || r.k === 'nick' ? v : +v)); }
    else if (a === 'tog') { const r = rowOf(el.dataset.k); put((c, d) => setVal(c, d, r, val(c, r) ? 0 : 1)); }
    else if (a === 'med') put((c, d) => setVal(c, d, rowOf('v'), (c.L.v | 0) ^ 1 << +v));
    else if (a === 'who') { PT.who = U.at = v; U.eight = null; paint(1); }
    else if (a === 'tab') { PT.tab = v; U.eight = null; paint(1); }
    else if (a === 'eight') { drawEight(ctx()); const had = document.getElementById('pt-8-0'); paint(1); if (!had) { const h = document.getElementById('pt-l-eight'); if (h) { h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'nearest' }); } } }
    else if (a === 'eight-x') { U.eight = null; paint(1); const t = document.getElementById('pte-t-' + PT.tab); if (t) t.focus({ preventScroll: true }); }
    else if (a === 'lock') { U.lock[v] = U.lock[v] ? 0 : 1; paint(1); }
    else if (a === 'wear8') { const d8 = U.eight[+v]; if (d8) put((c, d) => { d.l = Object.assign({}, d8.l); if (c.lead) { d.i = d8.i; d.r = d8.r; } }); }
    else if (a === 'fit') { const f = ((S.nation.ptf || {})[who] || [])[+v]; if (f) put((c, d) => { d.l = wearFit(c, f).l; }); }
    else if (a === 'keep') keepFit(+v);
    else if (a === 'undo') { for (let i = U.undo.length - 1; i >= 0; i--) if (U.undo[i][0] === who) { PT.dr[who] = JSON.parse(U.undo.splice(i, 1)[0][1]); ptTidy(S.nation, who); break; } paint(); }
    else if (a === 'discard') { U.undo.push([who, JSON.stringify(ptDraft(S.nation, who))]); delete PT.dr[who]; paint(); }
    else if (a === 'reset') put((c, d) => { d.l = {}; });
    else if (a === 'save') { ptSave(); U.undo = U.undo.filter(u => u[0] !== who); paint(); }
    else if (a === 'pic') picture();
    else if (a === 'code') { const k = v ? PT_CODES.find(x => x[0] === v) : null; if (k && ptCodeLocks(S.nation, k[2]).length) return; const n = clone(S.nation); if (k) n.cdc = v; else delete n.cdc; commit(n); render(); paint(1); toast(k ? `The cabinet now dresses ${k[1].toLowerCase()} style.` : 'Every minister is back to the look drawn from their name.'); }
  });
  document.addEventListener('input', e => { const k = e.target && e.target.dataset && e.target.dataset.ptf; if (!k || !S.nation) return; U.find[k] = e.target.value; const c = ctx(), r = rowOf(k), t = e.target.closest('.pte-row').querySelector('.pte-ts'); if (!r || !t) return; const h = document.createElement('div'); h.innerHTML = tiles(c, r); t.innerHTML = h.querySelector('.pte-ts').innerHTML; fill(c); });
  document.addEventListener('keydown', e => { const t = e.target && e.target.closest && e.target.closest('.pte-tabs [role="tab"]'); if (!t) return; const K = Object.keys(TABS), i = K.indexOf(t.dataset.v), j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? K.length - 1 : null; if (j == null) return; e.preventDefault(); PT.tab = K[(j + K.length) % K.length]; U.eight = null; paint(1); const n = document.getElementById('pte-t-' + PT.tab); if (n) n.focus({ preventScroll: true }); });
  return { section, paint, tabOf: k => TAB_OF[k] || 'hair', pictureSVG, slots, U, TABS };
};
