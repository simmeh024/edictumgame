/* ───────── the Codebreaker (a lazy page; 31 December 2026, docs/script-studio.md) ─────────
   A cipher of another nation: two lines in its own signs, put in another order every week. The first is its motto, which
   its page shows in plain letters; the second a dispatch of its clerks (LINES). The player gives each sign a letter; a sign
   has the same letter wherever it stands. CBK is the game's; what is counted is cbkWon's (2026-12-31-script-studio.js).
   G is what the game lends this file (LZ_API.codebreaker). */
(window.EdictumLazy || (window.EdictumLazy = {})).codebreaker = function (G) {
  'use strict';
  const { S, CBK, esc, hash, rng, toast, findNation, allNations, scrFor, scrSVG, scrChars, scrInk, scrLine, cbkWeek, cbkDone, cbkWon, cbkCan } = G;
  const $ = id => document.getElementById(id), AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', HINTS = 3;
  const LINES = [
    'The harbour master has lost the key to the harbour', 'Send more biscuits before the talks begin', 'The spy in the bakery reports only on the bread', 'Our tanks are ready but nobody can park them', 'The minister believes this code is unbreakable',
    'Do not trust the ambassador with the good chairs', 'The bridge will open once we agree who built it', 'All maps of the swamp are drawn by optimists', 'The parade is cancelled because the horses objected', 'We have captured their flag and washed it by mistake',
    'The secret tunnel is now on the tourist map', 'Please stop reading our letters aloud at dinner', 'The new uniforms have no pockets and morale is low', 'Three goats have crossed the border without papers', 'The lighthouse is exactly where the ships expected the pub',
    'Our agent has married the woman he was watching', 'The treasury is guarded by a very friendly dog', 'Tell the general that the map was upside down', 'The coffee at their embassy is worth another visit', 'We will deny everything as soon as we know what it is',
    'The statue faces the wrong way and must be told so', 'Their fleet is painted blue and we cannot find it', 'The census has counted the same village twice', 'The opposition has asked for a louder bell', 'Nobody noticed the coup until the next morning',
    'The king has hidden in the kitchen again', 'Our codebreakers are on strike until Thursday', 'The fog was ordered by the ministry of defence', 'Hide the good cheese before their delegation arrives', 'The railway is on time and the station master is worried',
    'The peace treaty has gravy on the final page', 'We advise against swimming near the submarine', 'The weather report has been classified', 'The anthem was played backwards and nobody stood up', 'Their minister of silence gave a very long speech',
    'The vault contains one spoon and a polite note', 'A pigeon has defected with half of the plans', 'The new tax on hats has emptied the parliament', 'The observatory has discovered its own reflection', 'We need a smaller flag for a windier hill',
    'The elephant in the room has asked for asylum', 'The fire brigade was late because of the parade', 'Bring an umbrella and say that you know nothing', 'The museum has borrowed the crown and likes it', 'The canal runs uphill according to the contract',
    'Every witness agrees that the soup was suspicious', 'The night watchman reports a remarkable moon', 'The library fines would pay for a small war'];

  if (typeof document !== 'undefined' && document.head && !$('cbk-css')) document.head.insertAdjacentHTML('beforeend', `<style id="cbk-css">
.cbst{grid-template-rows:auto minmax(0,1fr)}
.cbk{overflow:auto;border:1px solid var(--rule);border-radius:10px;background:var(--sheet);padding:20px clamp(14px,4vw,44px) 28px;display:grid;gap:20px;align-content:start;justify-items:center}
.cbk>*{width:min(880px,100%)}.cbk h3{margin:0 0 8px;font-size:14px;font-weight:600}.cbk p{margin:0;font-size:14px}
.cbk-l{display:flex;flex-wrap:wrap;gap:14px 26px}.cbk-w{display:flex;gap:3px;align-items:flex-end}
.cbk-c{display:grid;justify-items:center;align-content:end;gap:4px;width:34px;min-height:66px;padding:5px 2px 4px;border:1px solid transparent;border-radius:6px;background:none;color:var(--ink);font:inherit;cursor:pointer}.cbk-c svg.scr{height:30px;width:auto;max-width:32px}
.cbk-c b{display:grid;place-items:center;width:24px;height:23px;border-bottom:2px solid var(--rule-2);font:600 16px/1 var(--f-mono)}.cbk-c.has b{border-color:var(--ink-3)}.cbk-c.given b{color:var(--accent);border-color:var(--accent)}
.cbk-c:hover{background:var(--sheet-2)}.cbk-c.same{background:var(--accent-soft)}.cbk-c.on{border-color:var(--accent);background:var(--accent-soft)}.cbk-c:focus-visible,.cbk-k:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.cbk-p{align-self:flex-end;padding:0 1px 5px;font:600 18px/1 var(--f-mono)}
.cbk-pad{display:grid;grid-template-columns:repeat(13,minmax(0,1fr));gap:5px}.cbk-k{min-height:42px;border:1px solid var(--rule-2);border-radius:6px;background:var(--sheet);color:var(--ink);font:600 15px/1 var(--f-mono);cursor:pointer}.cbk-k:hover{border-color:var(--ink-3)}.cbk-k.used{color:var(--ink-3);background:var(--sheet-2)}
.cbk-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.cbk-say{min-height:21px;color:var(--ink-2)}.cbk-won{display:grid;gap:14px;padding:18px 20px;border:1px solid var(--accent);border-radius:10px;background:var(--sheet-2)}.cbk-won blockquote{margin:0;font-size:19px;line-height:1.4}.cbk-won .scr-l svg.scr{height:1.7em}
@media (max-width:1000px){.cbst{display:grid}}
@media (max-width:560px){.cbk-c{width:27px;min-height:58px}.cbk-c svg.scr{height:24px;max-width:25px}.cbk-l{gap:10px 16px}.cbk-pad{grid-template-columns:repeat(9,minmax(0,1fr))}.cbk-k{min-height:44px}}
</style>`);

  /* the cipher of a nation this week: its lines in plain letters, and which sign stands for which letter (no letter stands
     for itself, so the key on the nation's page is always wrong) */
  function make(x, w) {
    const r = rng(hash('cbk:' + x.id + ':' + w)), P = [...AZ]; do { for (let i = 25; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [P[i], P[j]] = [P[j], P[i]]; } } while (P.some((c, i) => c === AZ[i]));
    const sp = Object.assign({}, scrFor(x.n, 'page'), { fx: '', cp: 0, jn: '', dr: 'ltr', nm: '' }), up = t => scrChars(t).join('').trim(), m = up(x.n.motto || ''), nm = up(x.n.name || '');
    const motto = m.replace(/[^A-Z]/g, '').length >= 6, first = motto ? m : nm, line = up(LINES[Math.floor(r() * LINES.length)]);
    return { id: x.id, w, n: x.n, sp, sign: c => { const i = AZ.indexOf(c); return i < 0 ? '' : P[i]; }, plain: s => AZ[P.indexOf(s)], motto, L: [first, line], g: {}, given: {}, sel: '', left: HINTS, say: '' };
  }
  const KEPT = new Map(); /* a cipher left half done is as it was when it is opened again on this page */
  const signs = q => [...new Set(q.L.join(' ').split('').map(q.sign).filter(Boolean))];
  const right = q => signs(q).every(s => q.g[s] === q.plain(s));
  const count = (q, s) => q.L.join('').split('').filter(c => q.sign(c) === s).length;

  function open(el) {
    const x = findNation(CBK.id); if (!cbkCan(x) || !scrFor(x.n, 'page')) { G.shut(); return; } const w = cbkWeek(), k = x.id + ':' + w;
    if (!KEPT.has(k)) KEPT.set(k, make(x, w)); CBK.q = KEPT.get(k); if (cbkDone(x.id, w) && !CBK.q.won) CBK.q.won = 'before'; if (!CBK.q.sel) CBK.q.sel = signs(CBK.q)[0]; paint(el); requestAnimationFrame(() => { const b = document.querySelector('#cb-st .cbk-c.on') || $('cbk-close'); if (b) b.focus({ preventScroll: true }); });
  }
  function line(q, t, i) {
    const ink = scrInk(q.sp); let at = 0;
    return `<div class="cbk-l${ink ? ' scr-ink' : ''}"${ink ? ` style="--scr-ink:${ink}"` : ''} role="group" aria-label="${i ? 'The dispatch' : 'The first line'}">${t.split(' ').filter(Boolean).map(w => `<span class="cbk-w">${[...w].map(c => { const s = q.sign(c); if (!s) return `<span class="cbk-p">${esc(c)}</span>`; const v = q.g[s] || '';
      return `<button type="button" class="cbk-c${q.sel === s ? ' same' : ''}${v ? ' has' : ''}${q.given[s] ? ' given' : ''}" id="cbk-${i}-${at++}" data-cbk="sel" data-v="${s}" aria-label="Sign ${signs(q).indexOf(s) + 1}, ${v ? 'read as ' + v : 'not read yet'}">${scrSVG(q.sp, s, { label: '' })}<b>${v}</b></button>`; }).join('')}</span>`).join('')}</div>`;
  }
  function won(q) {
    const next = others(q.id).length;
    return `<div class="cbk-won" role="status"><h3>${q.won === 'before' ? 'You have broken this cipher' : 'Broken'}</h3><blockquote>“${esc(q.L[1][0] + q.L[1].slice(1).toLowerCase())}.”</blockquote>${scrLine(q.n, q.L[1], { sp: { ...q.sp, dr: 'ltr' }, label: 'The dispatch in the signs of ' + q.n.name })}
    <p>${esc(q.n.name)} puts its signs in another order every Monday, and a new dispatch comes with it.${q.won === 'new' ? ' Ciphers you have broken: ' + ((S.nation.cb || {}).n || 0) + '.' : ''}</p><div class="cbk-row">${next ? '<button type="button" class="btn" data-cbk="next">Another nation’s cipher</button>' : ''}<button type="button" class="btn ghost" data-cbk="close">Close</button></div></div>`;
  }
  function paint(el) {
    el = el || $('cb-st'); const q = CBK.q; if (!el || !q) return; const foc = document.activeElement && el.contains(document.activeElement) ? document.activeElement.id : '', box = el.querySelector('.cbk'), top = box ? box.scrollTop : 0, used = new Set(Object.values(q.g)), n = signs(q).length, k = Object.keys(q.g).length;
    el.innerHTML = `<div class="cst-bar"><h2 class="cst-h">Codebreaker</h2><span>${esc(q.n.name)}</span><span class="cst-sp"></span><button type="button" class="cst-b" id="cbk-close" data-cbk="close" aria-label="Close the Codebreaker">✕</button></div>
    <div class="cbk">${q.won ? won(q) : `<p>Your listening post caught two lines from ${esc(q.n.name)}. Their clerks write in their own signs, in a new order every week, so the key on their page is of no use. Give each sign a letter: it is the same letter wherever that sign stands.</p>
    <section><h3>${q.motto ? 'The first line is always their motto. You can read it on their nation page' : 'They have no motto, so the first line is the name of their nation'}</h3>${line(q, q.L[0], 0)}</section>
    <section><h3>The dispatch</h3>${line(q, q.L[1], 1)}</section>
    <p class="cbk-say" role="status">${esc(q.say || (q.sel ? `The sign you chose stands here ${count(q, q.sel) === 1 ? 'once' : count(q, q.sel) + ' times'}. Signs read: ${k} of ${n}.` : ''))}</p>
    <div class="cbk-pad" role="group" aria-label="Letters">${[...AZ].map(c => `<button type="button" class="cbk-k${used.has(c) ? ' used' : ''}" id="cbk-k-${c}" data-cbk="put" data-v="${c}"${used.has(c) ? ` aria-label="${c}, in use"` : ''}>${c}</button>`).join('')}</div>
    <div class="cbk-row"><button type="button" class="btn ghost small" data-cbk="hint" id="cbk-hint"${q.left && !q.given[q.sel] ? '' : ' disabled'}>Ask the clerks for this letter (${q.left} left)</button><button type="button" class="btn ghost small" data-cbk="off" id="cbk-off"${q.g[q.sel] && !q.given[q.sel] ? '' : ' disabled'}>Take it off</button><button type="button" class="btn ghost small" data-cbk="wipe" id="cbk-wipe"${k > Object.keys(q.given).length ? '' : ' disabled'}>Start again</button></div>`}</div>`;
    const b = el.querySelector('.cbk'); if (b) b.scrollTop = top; const here = foc && $(foc); if (here && !here.disabled) here.focus({ preventScroll: true }); mark();
  }
  /* the chosen place in the lines (its id) is where the keyboard writes on from */
  let AT = ''; function mark() { const e = AT && $(AT); document.querySelectorAll('#cb-st .cbk-c.on').forEach(x => x.classList.remove('on')); const q = CBK.q, t = e && e.dataset.v === (q && q.sel) ? e : q && document.querySelector(`#cb-st .cbk-c[data-v="${q.sel}"]`); if (t) { t.classList.add('on'); AT = t.id; } }
  function pick(e, focus) { const q = CBK.q; if (!q || !e) return; q.sel = e.dataset.v; q.say = ''; AT = e.id; paint(); if (focus) { const x = $(AT); if (x) x.focus(); } }
  function step(d, open1) { const L = [...document.querySelectorAll('#cb-st .cbk-c')], i = L.findIndex(e => e.id === AT), q = CBK.q; for (let k = 1; k <= L.length; k++) { const e = L[(i + d * k + L.length * k) % L.length]; if (!open1 || !q.g[e.dataset.v]) { pick(e, 1); return; } } }
  function finish(q) {
    if (right(q)) { q.won = cbkWon(q.id, q.w) ? 'new' : 'before'; paint(); const b = document.querySelector('#cb-st .cbk-won .btn'); if (b) b.focus(); return true; }
    if (signs(q).every(s => q.g[s])) { q.say = 'Every sign has a letter, but some of them are wrong.'; paint(); return true; } return false;
  }
  function put(c) { const q = CBK.q; if (!q || q.won || !q.sel) return; if (q.given[q.sel]) { q.say = 'The clerks gave you that letter.'; paint(); return; } const o = Object.keys(q.g).find(s => q.g[s] === c); if (o && q.given[o]) { q.say = `${c} is taken: the clerks gave it to you.`; paint(); return; } if (o) delete q.g[o]; q.g[q.sel] = c; q.say = ''; if (!finish(q)) step(1, 1); }
  function hint() { const q = CBK.q; if (!q || q.won || !q.left || q.given[q.sel]) return; const c = q.plain(q.sel), o = Object.keys(q.g).find(s => q.g[s] === c); if (o) delete q.g[o]; q.g[q.sel] = c; q.given[q.sel] = 1; q.left--; if (!finish(q)) paint(); }
  function off() { const q = CBK.q; if (!q || q.given[q.sel] || !q.g[q.sel]) return; delete q.g[q.sel]; q.say = ''; paint(); }
  const others = id => allNations().filter(x => x.id !== id && cbkCan(x) && scrFor(x.n, 'page') && !cbkDone(x.id));
  if (typeof document !== 'undefined') {
    document.addEventListener('click', e => {
      const el = CBK.on && e.target.closest && e.target.closest('#cb-st [data-cbk]'), q = CBK.q; if (!el || !q) return; const a = el.dataset.cbk;
      if (a === 'close') G.shut(); else if (a === 'sel') pick(el, 1); else if (a === 'put') put(el.dataset.v); else if (a === 'hint') hint(); else if (a === 'off') off();
      else if (a === 'wipe') { for (const s of Object.keys(q.g)) if (!q.given[s]) delete q.g[s]; q.say = ''; paint(); }
      else if (a === 'next') { const O = others(q.id); if (!O.length) { toast('You have broken every cipher of this week.'); return; } CBK.id = O[Math.floor(Math.random() * O.length)].id; AT = ''; open($('cb-st')); }
    });
    document.addEventListener('keydown', e => {
      if (!CBK.on || !CBK.q) return; const el = $('cb-st'), q = CBK.q; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); G.shut(); return; }
      if (e.key === 'Tab') { const L = [...el.querySelectorAll('button:not(:disabled)')].filter(b => b.offsetParent), a = L[0], z = L[L.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } return; }
      if (q.won || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^[a-z]$/i.test(e.key)) { e.preventDefault(); e.stopPropagation(); put(e.key.toUpperCase()); } else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); off(); } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); }
    }, true);
  }
  return { open, paint, make, right, signs, LINES, put, hint };
};
