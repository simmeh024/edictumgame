/* ───────── Citadel Ares: a ceasefire in the war box, and the two forms (#845; docs/ca-ceasefires.md; a lazy page) ─────────
   box: what the war box says of one, for cawar: above the score the ceasefire that holds, or the offer that waits for an answer;
   below all else the way to offer one. on: its buttons, and the forms': one that offers a ceasefire for so many days, and one that
   warns before it is ended early. The window, its keys and its closing are the casus belli's (game/lazy/cacasus.js dialog, key).
   G is what the game lends this file (LZ_API.cacease, game/parts/js/2026-12-27-ca-cease.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).cacease = function (G) {
  'use strict';
  const { S, CCF, CCB, esc, peaceWhen, casName, casLeft, casUI, casGone, CWR, regMs, cwrDraw, ccfOn, ccfOffer, ccfSpans, ccfSoon, ccfSend, ccfMay } = G;
  const DAY = 24 * 3600000, when = t => esc(peaceWhen(t, Date.now())), days = n => (n === 1 ? 'one day' : n + ' days');
  const foeOf = W => esc(casName(W.a === S.uid ? W.d : W.a, W.a === S.uid ? W.dn : W.an));
  const btn = (k, label, cls = 'btn') => `<button type="button" class="${cls}" data-ccf="${k}"${CCF.busy ? ' disabled' : ''}>${CCF.busy === k ? 'Sending…' : label}</button>`;
  /* the war the open form is about, as it stands now */
  let at = null;
  const now = () => Date.now();

  /* what one brings, line by line. S0: its numbers */
  const brings = (W, S0) => `<ul class="cas-then"><li>Marches against each other turn back, with their readiness. No new one can set out.</li><li>Neither of you can attack the other. Divisions stay where they stand.</li><li>Sieges between you stand still, and so do the clocks of the war.</li><li>Either of you can end it early. It then holds for another ${esc(casLeft(now() + S0.k))}.</li></ul>`;
  function box(W) {
    const t = now(), cf = ccfOn(W, t), co = ccfOffer(W, t), nm = foeOf(W), S0 = ccfSpans(), me = S.uid, may = ccfMay();
    const msg = CCF.msg && CCF.id === W.p ? `<p class="war-msg" role="alert">${esc(CCF.msg)}</p>` : '', card = b => `<div class="ccf" data-p="${esc(W.p)}">${b}${msg}</div>`;
    if (cf) {
      const early = cf.nb ? `<p>${cf.nb === me ? 'You ended it early' : `${nm} ended it early`}. It would have held until ${when(cf.x0)}.</p>` : '';
      return { top: card(`<p class="ccf-h"><b>Ceasefire</b> for another <b data-cas-t="${cf.x}">${esc(casLeft(cf.x))}</b>, until ${when(cf.x)}</p><p>Neither of you can attack the other. Sieges between you and the clocks of the war stand still.</p>${early}${!cf.nb && may && S0 && cf.x - t > S0.k ? `<div class="row">${btn('ask-end', 'End it early…', 'btn ghost')}</div>` : ''}`), foot: '' };
    }
    if (co && co.u !== me) return { top: card(`<p class="ccf-h"><b>${nm} offers you a ceasefire of ${days(co.n)}</b></p><p>You can take it within <b data-cas-t="${co.x}">${esc(casLeft(co.x))}</b>, until ${when(co.x)}.</p>${S0 ? brings(W, S0) : ''}${may ? `<div class="row">${btn('take', 'Take the ceasefire')}${btn('off', 'Refuse', 'btn ghost')}${S0 ? btn('ask-offer', 'Make another offer…', 'btn ghost') : ''}</div>` : ''}`), foot: '' };
    if (co) return { top: card(`<p class="ccf-h"><b>You offered a ceasefire of ${days(co.n)}</b></p><p>${nm} can take it until ${when(co.x)}.</p>${may ? `<div class="row">${btn('off', 'Take the offer back', 'btn ghost')}${S0 ? btn('ask-offer', 'Change it…', 'btn ghost') : ''}</div>` : ''}`), foot: '' };
    if (!S0 || !may) return { top: '', foot: '' };
    const soon = ccfSoon(W, me, t), no = W.cr && W.cr.u !== me ? `${nm} refused your ceasefire. ` : '';
    return { top: '', foot: card(soon ? `<p class="hint">${no}You can offer ${no ? 'another' : 'a ceasefire again'} at ${when(soon)}.</p>` : `${no ? `<p class="hint">${no}</p>` : ''}<div class="row">${btn('ask-offer', 'Offer a ceasefire…', 'btn ghost')}</div>`) };
  }

  /* ── the forms ── */
  const foot = (id, act, label, cls, stop) => `<p class="war-msg" id="ccf-err" role="alert" hidden></p><div class="row cas-foot"><button type="button" class="btn${cls}" id="${id}" data-ccf="${act}">${label}</button><button type="button" class="btn ghost" id="cas-close" data-cas="close">${stop}</button></div>`;
  const until = n => `Taken now, it would hold until ${when(now() + regMs(n * DAY))}.`;
  function askOffer(W) {
    const S0 = ccfSpans(), nm = foeOf(W), pick = Math.min(2, S0.max);
    casUI().dialog('ccf-form', 'War office', `Offer ${nm} a ceasefire`, `<p>A ceasefire pauses the war for as long as you both agree. It is no peace: the war goes on when it is over.</p>
      <label class="cas-pick" for="ccf-n"><span class="lbl">How long</span><select class="input" id="ccf-n">${Array.from({ length: S0.max }, (_, i) => `<option value="${i + 1}"${i + 1 === pick ? ' selected' : ''}>${i ? i + 1 + ' days' : 'One day'}</option>`).join('')}</select></label>
      <p class="hint" id="ccf-u" aria-live="polite">${until(pick)}</p>${brings(W, S0)}
      <p class="cas-sum">${nm} has ${esc(casLeft(now() + S0.o))} to take it.${ccfOffer(W, now()) ? ' It takes the place of the offer that stands now.' : ''}</p>${foot('ccf-go', 'offer', 'Offer the ceasefire', '', 'Cancel')}`);
  }
  function askEnd(W) {
    const S0 = ccfSpans(), nm = foeOf(W), cf = ccfOn(W, now());
    casUI().dialog('ccf-form', 'War office', 'End the ceasefire early?', `<p>It then holds for another ${esc(casLeft(now() + S0.k))}, until ${when(now() + S0.k)}, instead of ${when(cf.x)}. ${nm} is told at once, and so is the region.</p>
      <p>After that you may attack each other again, and sieges go on. You cannot take the notice back.</p>${foot('ccf-go', 'end', 'End it early', ' danger solid', 'Keep the ceasefire')}`);
  }
  /* the days chosen in the form */
  function pickDays(el) { const p = document.getElementById('ccf-u'); if (p) p.innerHTML = until(Number(el.value) || 1); }
  /* the war a button is about: the box it stands in, or the open form's */
  const warOf = p => CWR.a.get(p) || CWR.d.get(p) || null;
  async function on(el) {
    const a = el.dataset.ccf, b = el.closest('.ccf,.wch-b'), W = warOf(b ? b.dataset.p : at); if (!W || el.disabled) return;
    if (a === 'ask-offer' || a === 'ask-end') {
      if (document.querySelector('[aria-modal="true"]') || !ccfSpans() || (a === 'ask-end' && !ccfOn(W, now()))) return;
      CCB.opener = el; at = W.p; if (a === 'ask-end') askEnd(W); else askOffer(W); return;
    }
    const form = !b, sel = document.getElementById('ccf-n'), was = el.textContent; el.disabled = true; el.textContent = 'Sending…';
    const why = await ccfSend(W, a, a === 'offer' ? Number(sel && sel.value) || 1 : undefined);
    if (!form) { CCF.msg = why; CCF.id = W.p; cwrDraw(); return; }
    if (!why) { if (document.getElementById('ccf-go')) casGone(); cwrDraw(); return; }
    const err = document.getElementById('ccf-err'); el.disabled = false; el.textContent = was; if (err) { err.textContent = why; err.hidden = false; }
  }
  return { box, on, days: pickDays };
};
