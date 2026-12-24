/* ───────── Citadel Ares: the warning before a war without a casus belli (#843; docs/ca-undeclared.md; a lazy page) ─────────
   ask: the warning, for nation id: what such a war costs, line by line, who defends that nation, what the war is for, and the
   press that declares it (cundDeclare). A casus belli is one press away too. status: the countdown to the first attack in the
   war box, of either side; office: the same in the war office.
   The window, its keys and its closing are those of a casus belli (game/lazy/cacasus.js dialog, key; #cas-dlg), the rules the
   server's (lazy page cacasuscore: casNdTimes, casNdBlame).
   G is what the game lends this file (LZ_API.caundecl, game/parts/js/2026-12-24-ca-undeclared.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).caundecl = function (G) {
  'use strict';
  const { S, CCB, esc, list, fmtDate, peaceWhen, findNation, alliesOf, caCfg, regMs, lzMod, cpwVs, casName, casLeft, casGone, wrGoalPicker, cundDeclare } = G;
  const K = () => lzMod('cacasuscore'), U = () => lzMod('cacasus');
  const when = t => esc(peaceWhen(t, Date.now())), count = t => `<b data-cas-t="${t}">${esc(casLeft(t))}</b>`;
  const name = (id, was) => esc(casName(id, was || ''));

  /* what it brings, from now on: {T: its times, bl: until when it counts against this nation (now for not at all), k: how
     much faster the war wears it down} */
  function costs(now) {
    const C = K(), v = {}; for (const k of [...Object.values(C.CAS_CFG), ...Object.values(C.CAS_ND_CFG)]) v[k] = caCfg(k);
    return { T: C.casNdTimes(v, now, regMs), bl: C.casNdBlame(v, now, regMs), k: Number(v[C.CAS_ND_CFG.weary]) || 1 };
  }
  function body(id) {
    const x = findNation(id), nm = name(id), now = Date.now(), { T, bl, k } = costs(now), v = cpwVs(id), L = alliesOf(id).map(a => casName(a, ''));
    const stop = !x ? K().CAS_WHY.ca_cas_gone : !T ? K().CAS_WHY.ca_und_unset : v && v.out && v.out.why ? v.out.say : '';
    return `<p>${nm} gets no reason from you, no demands and no time to answer. That has a price:</p>
      ${T ? `<ul class="cas-then cund-costs"><li>The war begins at once, and ${nm} is told. Your first attack can set out only in <b>${esc(casLeft(T.w, now))}</b>, ${when(T.w)}. ${nm} may attack you before then.</li>
      ${k > 1 ? `<li>This war wears your people down <b>${k} times</b> as fast.</li>` : ''}
      ${bl > now ? `<li>It costs you your good name: the region sees an <b>Aggressor</b> until ${esc(fmtDate(bl))}.</li>` : ''}
      ${L.length ? `<li>${L.length === 1 ? 'Its ally' : 'Its allies'} ${esc(list(L))} will defend it.</li>` : ''}
      <li>You can send ${nm} no casus belli before ${when(T.a)}. With no battle by then, the war counts against your reputation too.</li></ul>` : ''}
      ${x ? wrGoalPicker(x) : ''}
      ${stop ? `<p class="war-msg" role="alert">${esc(stop)}</p>` : ''}
      <div class="row cas-foot"><button type="button" class="btn danger solid" id="cund-go" data-cund="go" data-id="${esc(id)}"${stop ? ' disabled' : ''}>Declare war without a cause</button><button type="button" class="btn" id="cund-cas" data-cund="cas" data-id="${esc(id)}">Send a casus belli instead…</button><button type="button" class="btn ghost" id="cas-close" data-cas="close">Cancel</button></div>`;
  }
  function ask(id) {
    if (document.querySelector('[aria-modal="true"]')) return false;
    S.warGoal = 'b'; S.confirmWar = null; CCB.f = null;
    U().dialog('cund', 'War', 'This declares war without a cause', body(id));
    return true;
  }
  function on(el) {
    const a = el.dataset.cund, id = el.dataset.id;
    if (a === 'go') { if (el.disabled) return; el.disabled = true; casGone(); cundDeclare(id); }
    else if (a === 'cas') { const o = CCB.opener; casGone(); CCB.opener = o; U().open(id); }
  }

  /* c: such a war of this nation's, while its attacker's first attack waits */
  function status(c) {
    const mine = c.u === S.uid, nm = mine ? name(c.d, c.dn) : name(c.u, c.un);
    return `<div class="war-box cas-box cund-box" data-ca="ca1"><p class="war-k">${mine ? 'Your' : 'Their'} first attack in ${count(c.w)}</p><p>${mine
      ? `You declared war on ${nm} without a casus belli. Your first attack can set out ${when(c.w)}. ${nm} may attack you before then.`
      : `${nm} declared war on you without a casus belli. Its first attack can set out ${when(c.w)}. You can attack it now.`}</p></div>`;
  }
  const office = L => `<section class="section cas-office" data-ca="ca1" aria-labelledby="cund-o-h"><h2 class="h2" id="cund-o-h">War without a casus belli</h2>${L.map(c => { const id = c.u === S.uid ? c.d : c.u, x = findNation(id);
    return status(c) + (x ? `<p><button type="button" class="linkish small" data-act="visit" data-id="${esc(id)}">Go to ${esc(x.n.name)}</button></p>` : ''); }).join('')}</section>`;
  return { ask, on, status, office };
};
