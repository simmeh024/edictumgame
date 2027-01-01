/* ───────── Citadel Ares: the Military power card and the war box's word on protection (#839; docs/ca-power.md; a lazy page) ─────────
   card: on the player's own Nation page, the title, the Military Power Index, which only they are told, how far the next
   title is, and while the nation is new until when nobody may declare war on it. Below 10 million people it is locked.
   box: the war box of another player's nation, with the server's own sentences (functions/ca-power.js PROTECT_WHY and
   PROTECT_THEM) where a war may not start, or where the other one could not have started it.
   Nothing here asks or sends anything: game/parts/js/2026-12-22-ca-power.js does, and G is what it lends this file. */
(window.EdictumLazy || (window.EdictumLazy = {})).capower = function (G) {
  'use strict';
  const { S, esc, caCfg, popNow, fmtPopShort, fmtPop, peaceWhen, cpwTitle, cpwLocked } = G;
  const TITLES = [['militia', 'Militia'], ['standing', 'Standing Army'], ['regional', 'Regional Power'], ['great', 'Great Power'], ['super', 'Superpower'], ['hyper', 'Hyperpower']];
  const num = (key, or) => { const v = caCfg(key); return typeof v === 'number' ? v : or; };
  const n0 = v => Math.round(v).toLocaleString('en-US');
  const bar = (share, say) => `<span class="bar" role="img" aria-label="${esc(say)}"><i style="width:${Math.max(0, Math.min(100, share * 100)).toFixed(1)}%"></i></span>`;
  const wrap = (cls, body) => `<section class="section cpw${cls}" data-ca="ca1" aria-labelledby="cpw-h"><h2 class="h2" id="cpw-h">Military power</h2>${body}</section>`;

  /* n the nation, r the server's answer ({power, title, sf}) or null while it is not in */
  function card(n, now, r) {
    const open = cpwLocked(n, now), at = caCfg('power.titles');
    if (open) {
      const pop = popNow(n, now);
      return wrap(' cpw-lock', `<div class="cpw-card"><p class="cpw-open"><span class="chip">Opens at ${Math.round(open)}M</span></p>
        <p>Your armed forces begin at ${esc(fmtPopShort(open))} people: a first Military Base, divisions, and wars with other players. Until then no player can declare war on you.</p>
        ${bar(pop / open, `${fmtPop(pop)} of ${fmtPopShort(open)} people`)}<p class="hint">${esc(fmtPop(pop))} of ${esc(fmtPopShort(open))} people</p></div>`);
    }
    const k = (r && r.title) || cpwTitle(S.uid), i = Math.max(0, TITLES.findIndex(t => t[0] === k)), power = r && typeof r.power === 'number' ? r.power : null;
    const next = Array.isArray(at) && i < at.length ? at[i] : 0, from = i > 0 && Array.isArray(at) ? at[i - 1] : 0;
    const ladder = TITLES.map(([, name], j) => `<li class="${j === i ? 'on' : j < i ? 'done' : ''}"${j === i ? ' aria-current="true"' : ''}><span>${name}</span>${j && Array.isArray(at) ? `<small>from ${n0(at[j - 1])}</small>` : ''}</li>`).join('');
    const figure = power !== null ? `<p class="cpw-ix"><b>${n0(power)}</b> Military Power Index <span class="hint">Only you see this number.</span></p>${next
      ? bar((power - from) / (next - from), `${n0(power)} of ${n0(next)}`) + `<p class="hint">${TITLES[i + 1][1]} from ${n0(next)}.</p>` : '<p class="hint">There is no higher title.</p>'}`
      : r ? '<p class="hint">Its index is not worked out yet.</p>' : G.CPW.err ? '<p class="hint">Your index could not be fetched just now. It is asked again shortly.</p>' : '<p class="hint" role="status">Counting your armed forces…</p>';
    const fresh = r && r.sf > now ? `<p class="cpw-new"><b>Your nation is new.</b> Until ${esc(peaceWhen(r.sf, now))} no player can declare war on you, and you can declare none on them.</p>` : '';
    return wrap('', `<div class="cpw-card"><p class="cpw-t">${TITLES[i][1]}</p>${figure}${fresh}
      <ol class="cpw-ladder" aria-label="The titles">${ladder}</ol>
      <p class="hint">It counts your divisions wherever they stand, your units in reserve and your Home Guard. Everyone sees your title; nobody else sees your index.</p>
      <p><button type="button" class="linkish small" data-act="go" data-v="army">Open the Armed Forces page</button></p>
      <p class="hint">With ${num('protect.people', 3)} times a nation’s people, or armed forces ${num('protect.power', 3)} times as strong, you cannot declare war on it: it is too small to attack. A nation that far ahead of you cannot attack you either, unless you attack it first.</p></div>`);
  }
  /* the war box h, with a declare button in it, and the server's word v = {out, in} on a war with nation x */
  function box(h, v, x) {
    const them = v.in && v.in.why ? `<p class="cpw-in">${esc(v.in.say)}</p>` : '';
    if (v.out && v.out.why) return `<div class="war-box calm cpw-box" data-ca="ca1"><p>${esc(v.out.say)}</p>${v.out.until ? `<p class="hint">Until ${esc(peaceWhen(v.out.until, Date.now()))}.</p>` : ''}${v.out.why === 'openMe' || v.out.why === 'newMe' ? '' : them}</div>`;
    if (!them) return h;
    if (S.confirmWar === x.id) return h.replace('<div class="row"><button class="btn danger solid" data-act="war-declare"', m => `<p class="cpw-warn" data-ca="ca1">${esc(v.in.say)} Declare this war and you give that up for as long as it lasts: it may then attack you.</p>${m}`);
    return `<div data-ca="ca1" class="cpw-safe">${them}</div>${h}`;
  }
  return { card, box };
};
