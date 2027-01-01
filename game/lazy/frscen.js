/* ───────── Forbidden Reach: the scenarios page (docs/forbidden-reach.md › 13; a lazy page, docs/game-source.md) ─────────
   The page a tester sets a situation up from, with one of the Reach's computer nations: "Start a war with me", "Besiege
   my capital" and "Offer me a pact". Only testers open it, so it is not in the game's script: the game fetches this
   file the first time the page is shown (lzMod('frscen')). The game keeps what must work without it
   (2026-12-14-reach-scenarios.js): the war's grant, who may see the page, its menu entry and the banner's button, the
   computer nations to choose from and the call to the server. G is what the game lends this file (LZ_API.frscen). */
(window.EdictumLazy || (window.EdictumLazy = {})).frscen = function (G) {
  'use strict';
  const { S, FRS, FRSC, FRS_ST, TY_K, esc, render, go, frsMay, frsNpcs, frsPick, frsRun, warOk, warAt, fmtPop } = G;

  /* the computer nations, neighbours first, each saying what stands between it and the tester */
  function pick(sc, L) {
    const cur = frsPick(sc.k, L), opt = x => `<option value="${esc(x.id)}"${cur && cur.id === x.id ? ' selected' : ''}>${esc(x.name)}${x.war ? ' (at war with you)' : x.pact ? ' (a pact binds you)' : ''}</option>`;
    const nb = L.filter(x => x.nb), far = L.filter(x => !x.nb);
    const groups = (nb.length ? `<optgroup label="Your neighbours">${nb.map(opt).join('')}</optgroup>` : '') + (far.length ? `<optgroup label="${nb.length ? 'The others' : 'The Reach’s computer nations'}">${far.map(opt).join('')}</optgroup>` : '');
    return `<label class="lbl" for="frs-npc-${sc.k}">Computer nation</label><select class="input" id="frs-npc-${sc.k}" data-frs-npc="${sc.k}">${groups}</select>`;
  }
  function kinds() {
    return `<label class="lbl" for="frs-kind">Treaty</label><select class="input" id="frs-kind" data-frs-kind>${Object.keys(TY_K).map(k => `<option value="${esc(k)}"${FRSC.k === k ? ' selected' : ''}>${esc(TY_K[k][0])}</option>`).join('')}</select>`;
  }
  const stages = () => `<label class="lbl" for="frs-stage">How long nobody has played</label><select class="input" id="frs-stage" data-frs-stage>${Object.keys(FRS_ST).map(k => `<option value="${esc(k)}"${FRSC.st === k ? ' selected' : ''}>${esc(FRS_ST[k])}</option>`).join('')}</select>`;
  function card(sc, L) {
    const busy = FRSC.busy, msg = FRSC.msg[sc.k], err = FRSC.err[sc.k];
    const warNote = (sc.k === 'war' || sc.k === 'siege' || sc.k === 'basesiege') && !warOk() ? `<p class="hint">Your nation can fight back once it has ${esc(fmtPop(warAt()))} people: until then it is at war, but cannot attack.</p>` : '';
    return `<section class="section frs-card" data-frs="${esc(sc.k)}" aria-labelledby="frs-h-${sc.k}">
      <h2 class="h2" id="frs-h-${sc.k}">${esc(sc.n)}</h2><p class="hint">${esc(sc.d)}</p>${warNote}
      <div class="frs-row">${sc.solo ? '' : `<div class="field">${pick(sc, L)}</div>`}${sc.stages ? `<div class="field">${stages()}</div>` : ''}${sc.kinds ? `<div class="field">${kinds()}</div>` : ''}</div>
      <div class="row"><button type="button" class="btn${sc.k === 'pact' ? '' : ' danger'}" data-act="frs-run" data-k="${esc(sc.k)}"${busy ? ' disabled' : ''}>${busy === sc.k ? 'Setting it up…' : esc(sc.n)}</button>
        ${sc.k === 'pact' && msg && !err ? `<button type="button" class="btn ghost" data-act="frs-dp">Open the Diplomacy page</button>` : ''}</div>
      ${msg ? `<p class="${err ? 'err' : 'hint'}" role="${err ? 'alert' : 'status'}" data-frs-msg="${esc(sc.k)}">${esc(msg)}</p>` : ''}
    </section>`;
  }
  document.addEventListener('change', e => {
    const t = e.target; if (!t || !t.dataset) return;
    if (t.dataset.frsNpc) { FRSC.npc[t.dataset.frsNpc] = t.value; FRSC.msg[t.dataset.frsNpc] = ''; return; }
    if (t.dataset.frsKind !== undefined && TY_K[t.value]) FRSC.k = t.value;
    if (t.dataset.frsStage !== undefined && FRS_ST[t.value]) { FRSC.st = t.value; FRSC.msg.fade = ''; }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-act="frs-run"],[data-act="frs-dp"]'); if (!b || !frsMay()) return;
    if (b.dataset.act === 'frs-dp') { go('diplomacy'); return; }
    frsRun(b.dataset.k);
  });
  return {
    view() {
      const L = frsNpcs(), nm = S.nation ? esc(S.nation.name) : 'your test nation';
      return `<div class="frs" data-no-tr><p class="eyebrow">Forbidden Reach</p><h1 class="display">Scenarios</h1>
        <p class="lede">Set a situation up at once, to test it, with one of the Reach’s computer nations. Each one acts on ${nm} alone, and on nothing outside the Forbidden Reach.</p>
        ${L.length ? FRS.map(sc => card(sc, L)).join('') : `<div class="empty"><p>The Reach’s computer nations are not on the map yet. Try again in a moment.</p></div>`}</div>`;
    },
  };
};
