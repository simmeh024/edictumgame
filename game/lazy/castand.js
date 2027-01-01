/* ───────── Citadel Ares: the window "Keep your army, or stand it down?" (#809; docs/ca-stand.md; a lazy page) ─────────
   open: the two answers side by side with what each means, or, when standing down was chosen, the question once more, for it cannot be
   undone. q is what the server said (civic op caStand, a: see). When to open it and what its buttons do is the part's
   (game/parts/js/2027-01-10-ca-stand.js), which lends this file G. */
(window.EdictumLazy || (window.EdictumLazy = {})).castand = function (G) {
  'use strict';
  const { CDV, CSD, esc, corCost, cabMine, peaceWhen } = G;
  const CSS = `.csd{max-width:640px;max-height:calc(100dvh - 32px);overflow:auto;text-align:left;border-color:var(--rule)}.csd .h2:focus{outline:none}
.csd-os{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;margin:14px 0}
.csd-o{display:flex;flex-direction:column;padding:14px;border:1px solid var(--rule);border-radius:8px;background:var(--sheet-2)}
.csd-o svg{display:block;width:52px;height:52px}.csd-o .h3{margin:8px 0 4px}.csd-o ul{margin:0 0 14px;padding-left:18px;font-size:14px;color:var(--ink-2)}.csd-o li{margin:4px 0}.csd-o li b{color:var(--ink)}
.csd-o .btn{margin-top:auto;min-height:44px;width:100%}.csd .row .btn{min-height:44px}.csd-end{margin-top:10px!important}
@media(max-width:600px){.csd-os{gap:10px;margin:10px 0}.csd-o{display:grid;grid-template-columns:34px 1fr;align-items:center;column-gap:10px;padding:12px}.csd-o svg{width:34px;height:34px}.csd-o .h3{margin:0}.csd-o ul,.csd-o .btn{grid-column:1/-1}.csd-o ul{margin:6px 0 10px}}
.csd-l{fill:none;stroke:var(--ink);stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}.csd-a{fill:var(--accent)}.csd-b{fill:var(--ink-3)}.csd-s{fill:var(--sheet)}`;
  const style = () => { if (!document.getElementById('csd-css')) { const s = document.createElement('style'); s.id = 'csd-css'; s.textContent = CSS; document.head.appendChild(s); } };
  /* a flag over a camp, and a crate that comes back */
  const ART = { keep: '<path class="csd-a" d="M26 7h17l-5 6 5 6H26Z"/><path class="csd-s" d="M8 44 26 24l18 20Z"/><path class="csd-b" d="m20 44 6-10 6 10Z"/><path class="csd-l" d="M26 24V5M8 44l18-20 18 20M5 44h42"/>',
    down: '<path class="csd-s" d="M8 24h36v20H8Z"/><path class="csd-b" d="M8 24h36v6H8Z"/><path class="csd-l" d="M8 24h36v20H8ZM8 30h36M20 30v14M32 30v14"/><path class="csd-a" d="M22 4h8v8h6L26 21 16 12h6Z"/>' };
  const art = k => `<svg viewBox="0 0 52 52" aria-hidden="true">${ART[k]}</svg>`;
  const NAMES = { boltRifle: ['Bolt-action rifle', 'Bolt-action rifles'], landship: ['Landship', 'Landships'] };
  const n0 = n => n.toLocaleString('en-GB'), units = n => (n === 1 ? 'one unit' : `${n0(n)} units`), divs = n => (n === 1 ? 'one division' : n === 2 ? 'both divisions' : `${n0(n)} divisions`);
  const mixed = mix => Object.entries(mix).map(([m, c]) => `${n0(c)} ${(NAMES[m] || [m, m])[c === 1 ? 0 : 1]}`).join(' and ');
  const box = () => document.getElementById('csd-dlg');
  /* where Muster Day's divisions stand: the free base, or the nation's own */
  function home() { const A = CDV.army || {}, d = Object.values(A.div || {}).find(x => x && A.mu && x.at === A.mu.t), b = d && cabMine().find(x => x.id === d.b); return b ? b.nm : ''; }
  const back = q => (Object.keys(q.p).length ? corCost(q.p) : '');
  function ask(q) {
    const was = CDV.army && CDV.army.mu && CDV.army.mu.u > q.n ? CDV.army.mu.u : 0, at = home(), pay = back(q), all = q.n === 1 ? 'Its one unit is' : `All ${n0(q.n)} units are`;
    return `<p>On Muster Day your army became <b>${units(was || q.n)}</b>${at ? ` at ${esc(at)}` : ''}${was ? `. ${q.n === 1 ? 'One is' : `${n0(q.n)} are`} still there` : ''}: ${esc(mixed(q.mix))}.</p>
      <div class="csd-os"><section class="csd-o" aria-labelledby="csd-k">${art('keep')}<h3 class="h3" id="csd-k">Keep it</h3><ul><li>Your divisions can march, attack and defend your land.</li><li>They use food, oil and iron every day.</li></ul><button type="button" class="btn" data-csd="keep">Keep my army</button></section>
      <section class="csd-o" aria-labelledby="csd-d">${art('down')}<h3 class="h3" id="csd-d">Stand it down</h3><ul><li>${all} disbanded${q.d ? `, and ${divs(q.d)} with ${q.n === 1 ? 'it' : 'them'}` : ''}.</li>${pay ? `<li>You get ${q.s < 1 ? 'part of their price' : 'their full price'} back: <b>${esc(pay)}</b>.</li>` : ''}<li>${cabMine().length ? 'Your base stays, and your' : 'Your'} Home Guard still defends your land.</li></ul><button type="button" class="btn ghost" data-csd="sure"${q.why ? ' disabled aria-describedby="csd-no"' : ''}>Stand it down…</button></section></div>
      ${q.why ? `<p class="hint" id="csd-no">You cannot stand it down just now. ${esc(q.say || '')}</p>` : ''}<p class="hint csd-end">You are asked this once. You can answer until ${esc(peaceWhen(q.x))}. If you do not, you keep your army.</p>
      <p><button type="button" class="linkish" data-csd="later">Decide later</button></p>`;
  }
  function sure(q) {
    const pay = back(q);
    return `<p>${q.n === 1 ? 'It is' : 'They are'} disbanded for good${q.d ? `, and ${divs(q.d)} with ${q.n === 1 ? 'it' : 'them'}` : ''}.${pay ? ` Into your stock: <b>${esc(pay)}</b>.` : ''} You cannot undo this.</p>
      <div class="row"><button type="button" class="btn" data-csd="down">Yes, stand ${q.n === 1 ? 'it' : 'them'} down</button><button type="button" class="btn ghost" data-csd="back">Back</button></div>`;
  }
  function open(q, say, two) {
    style(); let o = box();
    if (!o) { if (!CSD.opener) CSD.opener = document.activeElement; o = document.createElement('div'); o.id = 'csd-dlg'; o.className = 'm50-bg'; o.dataset.ca = 'ca1'; document.body.appendChild(o); }
    o.innerHTML = `<div class="m50 csd" role="dialog" aria-modal="true" aria-labelledby="csd-h"><p class="eyebrow">Muster Day</p><h2 class="h2" id="csd-h" tabindex="-1">${two ? `Stand down ${units(q.n)}?` : 'Keep your army, or stand it down?'}</h2>${say ? `<p class="war-msg" role="alert">${esc(say)}</p>` : ''}${two ? sure(q) : ask(q)}</div>`;
    document.getElementById('csd-h').focus({ preventScroll: true });
  }
  /* an answer is on its way: nothing else can be pressed */
  function busy(a) { const o = box(); if (o) for (const b of o.querySelectorAll('button')) { b.disabled = true; if (b.dataset.csd === a) b.textContent = 'Sending…'; } }
  function shut() {
    const o = box(); if (o) o.remove();
    let b = CSD.opener; CSD.opener = null; if (b && !b.isConnected && b.id) b = document.getElementById(b.id);
    if (b && b.isConnected) try { b.focus(); } catch (e) {}
  }
  function key(e, o) {
    if (e.key === 'Escape') return 'close';
    if (e.key !== 'Tab') return '';
    const L = [...o.querySelectorAll('button')].filter(b => !b.disabled), i = L.indexOf(document.activeElement);
    if (!L.length) { e.preventDefault(); return ''; }
    if (e.shiftKey && i <= 0) { e.preventDefault(); L[L.length - 1].focus(); } else if (!e.shiftKey && (i === L.length - 1 || !o.contains(document.activeElement))) { e.preventDefault(); L[0].focus(); }
    return '';
  }
  return { open, busy, shut, key };
};
