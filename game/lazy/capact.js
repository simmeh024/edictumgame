/* ───────── Citadel Ares: a call to arms answered (#850; docs/ca-pacts.md; a lazy page) ─────────
   ask: the question before nation S.uid joins the war of its ally w against e: what it means, line by line, what the war is for, and
   the press that declares it (cptJoin). What the server would refuse is said instead, with the button off.
   The window, its keys and its closing are those of a casus belli (game/lazy/cacasus.js dialog; #cas-dlg), the rules the
   server's (lazy page capactcore).
   G is what the game lends this file (LZ_API.capact, game/parts/js/2027-01-12-ca-pacts.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).capact = function (G) {
  'use strict';
  const { S, esc, fmtDate, findNation, popNow, pol, canFeature, featureAt, fmtPopShort, civicRegistered, lzMod, cpwVs, casName, casGone, wrGoalPicker, cptCall, cptJoin, cptWhy } = G;
  const K = () => lzMod('capactcore'), U = () => lzMod('cacasus');
  const name = id => esc(casName(id, ''));

  /* what keeps this nation from it, in words; '' when nothing does */
  function stopOf(w, e) {
    const x = findNation(e), why = x ? cptWhy(w, e) : 'ca_al_none', v = cpwVs(e), nm = casName(e, '');
    if (why) return K().PACT_WHY[why] || '';
    if (!civicRegistered()) return 'A Registered Nation is required for a war with a player. Link a sign-in account in your account menu.';
    if (pol(S.nation).pacifistConstitution) return 'Your pacifist constitution forbids declaring war.';
    if (!canFeature(S.nation, 'war')) return `Declaring war unlocks at ${fmtPopShort(featureAt('war'))} people.`;
    if (!canFeature(x.n, 'war')) return `${nm} has fewer than ${fmtPopShort(featureAt('war'))} people and is protected from war.`;
    return v && v.out && v.out.why ? v.out.say : '';
  }
  function body(w, e) {
    const x = findNation(e), z = findNation(w), c = cptCall(e), now = Date.now(), stop = stopOf(w, e), big = z && popNow(z.n, now) > popNow(S.nation, now);
    return `<p>${name(e)} attacked your ally ${name(w)}${c ? ` on ${esc(fmtDate(c.since))}` : ''}. If you join, you are at war with ${name(e)} too.</p>
      <ul class="cas-then cpt-then"><li>The war begins at once. You can attack ${name(e)}, and ${name(e)} can attack you.</li>
      <li>Your divisions join no battle by themselves. Send them where they are needed.</li>
      <li>It is a war of your own. It ends with your own peace, not with that of ${name(w)}.</li>
      ${big ? `<li>${name(w)} is bigger than you. While you fight beside it, your size does not protect you from the other side’s allies.</li>` : ''}
      <li>It does not count against your reputation.</li></ul>
      ${x ? wrGoalPicker(x) : ''}
      ${stop ? `<p class="war-msg" role="alert">${esc(stop)}</p>` : ''}
      <div class="row cas-foot"><button type="button" class="btn danger solid" id="cpt-go" data-cpt="go" data-w="${esc(w)}" data-e="${esc(e)}"${stop ? ' disabled' : ''}>Join the war</button><button type="button" class="btn ghost" id="cas-close" data-cas="close">Not now</button></div>`;
  }
  function ask(w, e) {
    if (document.querySelector('[aria-modal="true"]')) return false;
    S.warGoal = 'b'; S.confirmWar = null;
    U().dialog('cpt', 'Call to arms', `Join the war beside ${name(w)}?`, body(w, e));
    return true;
  }
  function on(el) { if (el.dataset.cpt === 'go' && !el.disabled) { el.disabled = true; casGone(); cptJoin(el.dataset.w, el.dataset.e); } }
  return { ask, on, stopOf };
};
