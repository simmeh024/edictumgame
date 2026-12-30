/* ───────── Citadel Ares: the two windows of a peace (#848; docs/ca-cards.md; a lazy page) ─────────
   ask: the form that offers one: whose land goes back, and what happens when nobody answers. take: the question before an offer is
   taken that asks for land, or that may lift this nation's sanctions. on: their buttons; change: what was ticked.
   The window, its keys and its closing are the casus belli's (game/lazy/cacasus.js dialog, key).
   G is what the game lends this file (LZ_API.cacards, game/parts/js/2027-01-03-ca-cards.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).cacards = function (G) {
  'use strict';
  const { S, PCE, CCB, NPC_SET, esc, hexWord, peaceWhen, casName, casLeft, casUI, casGone, truceWord, regMs, PCE_ASK, PCE_MAX, pceWar, pceOffer, pceAsks, pceEnds, pceStake, pceSend, sxHas, warWith } = G;
  const when = t => esc(peaceWhen(t, Date.now())), nameOf = W => esc(casName(W.a === S.uid ? W.d : W.a, W.a === S.uid ? W.dn : W.an));
  const el = id => document.getElementById(id);
  const tick = (k, on, t, s) => `<li><label class="cas-d"><input type="checkbox" id="pce-${k}" data-pce-on="${k}"${on ? ' checked' : ''}><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></label></li>`;
  /* on as it was until now, unless it was unticked for this nation (S.sxPeace) */
  const pledge = id => !(S.sxPeace && S.sxPeace[id] === false);
  const sanctions = f => (f.has ? tick('sx', f.sx, 'Lift my sanctions on them with the peace') : '');
  const show = (cells, t) => (cells.length ? ` <button type="button" class="linkish small" data-cas="show" data-c="${cells[0]}">${t}</button>` : '');
  const foot = (act, label, stop) => `<p class="war-msg" id="pce-err" role="alert" hidden></p><div class="row cas-foot"><button type="button" class="btn" id="pce-go" data-pce="${act}" data-id="${esc(PCE.f.id)}">${label}</button><button type="button" class="btn ghost" id="cas-close" data-cas="close">${stop}</button></div>`;
  const gone = why => casUI().dialog('pce-form', 'War office', 'It can no longer be done', `<p>${why}</p><div class="row cas-foot"><button type="button" class="btn" id="cas-close" data-cas="close">Close</button></div>`);

  /* ── an offer ── */
  const chosen = f => ({ g: f.on.g ? f.g : [], k: f.on.k ? f.k : [] });
  /* what stops this offer, or '' */
  function stop(f, W) {
    const { g, k } = chosen(f);
    if (g.length + k.length > PCE_MAX) return `One offer can move ${PCE_MAX} hexes at the most.`;
    return f.npc && f.g.length && !f.on.g && !warWith(f.id).theyOffered ? `${nameOf(W)} will not sign while your troops hold ${hexWord(f.g.length)} of its land.` : '';
  }
  /* what follows from what is ticked */
  function sum(f, W) {
    const nm = nameOf(W), { g, k } = chosen(f), no = stop(f, W); if (no) return no;
    const land = [g.length ? `You hand over ${hexWord(g.length)}` : '', k.length ? `${nm} hands you ${hexWord(k.length)}` : ''].filter(Boolean).join(', and ');
    const then = f.npc ? `${nm} answers at once.` : k.length ? `${nm} can take it until ${when(Date.now() + regMs(PCE_ASK * 3600000))}. Until then the war goes on, for your army too.`
      : `Your army holds its fire while the offer stands. If ${nm} does not answer, the peace takes effect by itself in ${esc(casLeft(pceEnds(W, { u: S.uid, at: Date.now() }, Date.now())))}.`;
    return `${land ? `${land}: your games do that by themselves, within three days. Not done in time, the truce is over.` : 'Each side keeps the land it holds.'} ${then}`;
  }
  function ask(id) {
    const W = pceWar(id); if (!W) return gone('The two of you are not at war any more, or an offer of peace stands already.');
    const L = pceStake(id), npc = NPC_SET.has(id), po = pceOffer(W, Date.now()), nm = nameOf(W), has = sxHas(S.uid, id);
    PCE.f = { id, npc, g: L.g, k: L.k, on: { g: npc && L.g.length > 0, k: false }, has, sx: pledge(id) };
    const f = PCE.f, rows = (f.g.length ? tick('g', f.on.g, `You withdraw from ${hexWord(f.g.length)} of their land`, `Taken in this war or before it.${show(f.g, 'Show it on the map')}`) : '')
      + (f.k.length ? tick('k', false, `They withdraw from ${hexWord(f.k.length)} of yours`, `They have to agree to that.${show(f.k, 'Show it on the map')}`) : '') + sanctions(f);
    casUI().dialog('pce-form', 'War office', `Offer ${nm} peace`, `<p>Taken, the war is over at once, and a truce holds for ${esc(truceWord(id))}. Each side keeps the land it holds, but for what you agree on here.</p>
      ${rows ? `<ul class="cas-ds pce-ds">${rows}</ul>` : ''}<p class="cas-sum" id="pce-sum" aria-live="polite">${sum(f, W)}</p>${po ? `<p class="hint">${po.u === S.uid ? 'It takes the place of the offer you made.' : `It takes the place of the offer ${nm} made.`}</p>` : ''}${foot('go-offer', 'Offer peace', 'Cancel')}`);
    el('pce-go').disabled = !!stop(f, W);
  }
  function change(b) {
    const f = PCE.f, k = b.dataset.pceOn, W = f && pceWar(f.id); if (!f || !W || PCE.busy) return;
    if (k === 'sx') { f.sx = b.checked; S.sxPeace = { ...(S.sxPeace || {}), [f.id]: f.sx }; } else f.on[k] = b.checked;
    const p = el('pce-sum'), go = el('pce-go'), err = el('pce-err'); if (p && k !== 'sx') p.innerHTML = sum(f, W); if (go && k !== 'sx') go.disabled = !!stop(f, W); if (err) err.hidden = true;
  }

  /* ── one taken ── */
  function take(id) {
    const W = pceWar(id), po = W && pceOffer(W, Date.now()); if (!po || po.u !== id) return gone('That offer does not stand any more.');
    const nm = nameOf(W), k = po.k || [], g = po.g || []; PCE.f = { id, at: po.at, on: {}, has: sxHas(S.uid, id), sx: pledge(id) };
    casUI().dialog('pce-form', 'War office', `Make peace with ${nm}?`, `<ul class="cas-then"><li>The war is over at once, and a truce holds for ${esc(truceWord(id))}.</li>
      ${k.length ? `<li>You hand over ${hexWord(k.length)}. Your game does it by itself, within three days.${show(k, 'Show it on the map')}</li>` : ''}${g.length ? `<li>${nm} hands you ${hexWord(g.length)}, within three days.${show(g, 'Show it on the map')}</li>` : ''}
      <li>Each side keeps ${k.length + g.length ? 'the rest of ' : ''}the land it holds.</li></ul>${PCE.f.has ? `<ul class="cas-ds pce-ds">${sanctions(PCE.f)}</ul>` : ''}${pceAsks(po) ? `<p class="hint">You can take it until ${when(po.x)}. You cannot take a peace back.</p>` : ''}${foot('go-take', 'Make peace', 'Not now')}`);
  }

  /* ── presses ── */
  async function on(a, b) {
    const f = PCE.f, W = f && pceWar(f.id), err = el('pce-err'); if (!f || b.disabled || (a !== 'go-offer' && a !== 'go-take')) return;
    const po = W && pceOffer(W, Date.now()), late = !W ? 'The two of you are not at war any more.' : a === 'go-take' && !(po && po.at === f.at) ? 'That offer does not stand any more.' : '', was = b.textContent;
    b.disabled = true; b.textContent = 'Sending…';
    const why = late || await pceSend(W, a === 'go-take' ? 'take' : 'offer', { ...chosen(f), sx: f.has && f.sx });
    if (PCE.f !== f || el('pce-go') === null) return;
    if (!why) { PCE.f = null; casGone(); return; }
    b.disabled = false; b.textContent = was; if (err) { err.textContent = why; err.hidden = false; }
  }
  return { ask, take, on, change };
};
