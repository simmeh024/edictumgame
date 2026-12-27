/* ───────── Forbidden Reach: the tester tools' form (docs/forbidden-reach.md › 12; a lazy page, docs/game-source.md) ─────────
   The form an admin uses to grant a test nation materials, gold bars, a research era or tier I units (#800), or to
   reset it: in the admin
   portal (Forbidden Reach › Testers › Tester tools) and in the Reach (an admin's own test account's Tester tools page).
   Only admins open it, so it is not in the game's script: the game fetches this file the first time the form is shown
   (lzMod('frtools')). The game keeps what must work without it (2026-12-11-reach-tester-tools.js): the grants a
   tester's game applies, the menu entry and the banner's button, who may see the tools, and the button that opens a
   tester's tools in the portal. G is what the game lends this file (LZ_API.frtools there). */
(window.EdictumLazy || (window.EdictumLazy = {})).frtools = function (G) {
  'use strict';
  const { S, FRT, RES, RS_ERAS, esc, resName, fmtPop, render, frtMay, adminRequest, inReach } = G;
  /* the tier I units a grant may build (functions/forbidden-tools.js FR_UNIT_MODELS, the blueprints' models) */
  const UNITS = [['boltRifle', 'Bolt-action rifle squads'], ['landship', 'Landships']];

  /* one form, for one test nation ({uid, name}); its values are kept as they are typed (FRT.vals), so a drawing of the
     page never loses them */
  function form(t) {
    const v = FRT.vals, dis = FRT.busy ? ' disabled' : '', nm = esc(t.name || 'this test nation');
    const mats = RES.map(r => `<label class="frt-m"><span>${esc(resName(r))}</span><input class="input" type="number" inputmode="numeric" min="0" max="100000" step="1" id="frt-${r}" value="${esc(v['frt-' + r] || '')}" placeholder="0"></label>`).join('');
    const eras = RS_ERAS.slice(1).map((E, i) => `<option value="${i + 2}"${String(v['frt-era'] || '2') === String(i + 2) ? ' selected' : ''}>${i + 2} · ${esc(E[0])} (tiers ${E[1]}–${E[2]})</option>`).join('');
    const reset = FRT.ask === 'reset' ? `<span class="frt-ask"><button type="button" class="btn small danger" data-act="frt-reset" data-id="${esc(t.uid)}"${dis}>Reset ${nm}</button> <button type="button" class="btn ghost small" data-act="frt-reset-no">Cancel</button></span>`
      : `<button type="button" class="btn ghost small" data-act="frt-reset-ask" data-id="${esc(t.uid)}"${dis}>Reset the test nation…</button>`;
    return `<div class="frt" data-frt="${esc(t.uid)}" data-no-tr>
    <div class="field"><label for="frt-why">Note (optional: kept in the audit log and shown in the tester’s record)</label><input class="input" id="frt-why" maxlength="300" value="${esc(v['frt-why'] || '')}" placeholder="e.g. Ready for the tier III test"></div>
    <fieldset class="frt-set"><legend>Materials</legend><div class="frt-mats">${mats}</div>
      <div class="row"><button type="button" class="btn small" data-act="frt-mat" data-id="${esc(t.uid)}"${dis}>Grant materials</button><span class="hint">Up to 100,000 of each, as far as the stockpile’s storage allows.</span></div></fieldset>
    <fieldset class="frt-set"><legend>Gold</legend><div class="row"><input class="input" type="number" inputmode="numeric" min="1" max="1000" step="1" id="frt-gold" value="${esc(v['frt-gold'] || '')}" placeholder="10" aria-label="Gold bars" style="width:7em">
      <button type="button" class="btn small" data-act="frt-gold" data-id="${esc(t.uid)}"${dis}>Grant gold bars</button></div></fieldset>
    <fieldset class="frt-set"><legend>Units</legend><div class="frt-mats">${UNITS.map(([m, n]) => `<label class="frt-m"><span>${esc(n)}</span><input class="input" type="number" inputmode="numeric" min="0" max="500" step="1" id="frt-u-${m}" value="${esc(v['frt-u-' + m] || '')}" placeholder="0"></label>`).join('')}</div>
      <div class="row"><button type="button" class="btn small" data-act="frt-units" data-id="${esc(t.uid)}"${dis}>Build units</button><span class="hint">Citadel Ares tier I, at each model’s mark now, up to 500 of each. Built at once: they wait in the reserve of the nation’s first military base.</span></div></fieldset>
    <fieldset class="frt-set"><legend>Research era</legend><div class="row"><select class="input" id="frt-era" aria-label="Research era">${eras}</select>
      <button type="button" class="btn small" data-act="frt-era" data-id="${esc(t.uid)}"${dis}>Set the research era</button></div>
      <p class="hint">Every technology of the eras before it, and the institution’s level they allow. Research is never taken away: to go back, reset the nation. It waits until the nation has founded its National Laboratory.</p></fieldset>
    <fieldset class="frt-set"><legend>Finish everything</legend><div class="row"><button type="button" class="btn small" data-act="frt-all" data-id="${esc(t.uid)}"${dis}>Finish everything</button></div>
      <p class="hint">Every technology researched, and what is under way on the server finished. Only for an admin’s own test nation. Press it again to finish what was started since.</p></fieldset>
    <fieldset class="frt-set"><legend>Reset</legend><div class="row">${reset}</div><p class="hint">Dissolves the test nation and founds it again at once from the same particulars, as Settings › Dissolve nation does in the Reach. An open game does it at once; a closed one when the tester next opens it.</p></fieldset>
    ${FRT.msg ? `<p class="${FRT.err ? 'err' : 'hint'}" role="${FRT.err ? 'alert' : 'status'}" id="frt-msg">${esc(FRT.msg)}</p>` : ''}
    <p class="hint">Each tool is written to the audit log. A grant reaches the game the next time it is open, and is applied once.</p></div>`;
  }

  document.addEventListener('input', e => { const id = e.target && e.target.id; if (id && /^frt-/.test(id)) FRT.vals[id] = e.target.value; });
  document.addEventListener('change', e => {
    const id = e.target && e.target.id;
    if (id === 'frt-era' || id === 'frt-pick') { FRT.vals[id] = e.target.value; if (id === 'frt-pick') { FRT.pick = e.target.value; FRT.msg = ''; FRT.ask = ''; render(); } }
  });

  /* to the server: in the Reach through the admin's own test account (accounts op frTool), in the portal as an admin */
  async function send(uid, d, what) {
    if (FRT.busy || !frtMay()) return;
    const why = String(FRT.vals['frt-why'] || '').trim().slice(0, 300);
    FRT.busy = true; FRT.msg = ''; FRT.err = false; render();
    try {
      const body = { ...d, uid, ...(why ? { why } : {}) };
      const r = inReach() ? await window.claude.use('user').then(u => { if (!u || typeof u.frTool !== 'function') throw new Error('Reload the page first.'); return u.frTool(body); })
        : await adminRequest({ op: 'frTool', ...body });
      FRT.msg = `${what} for ${r && r.name || 'the test nation'}. ${d.kind === 'reset' ? 'Their game resets it when it is next open.' : d.kind === 'units' ? 'They are in its army ledger now.' : 'It reaches their game the next time it is open.'}`; FRT.ask = '';
    } catch (e) { FRT.msg = 'That did not work: ' + ((e && (e.message || e.code)) || 'unknown error'); FRT.err = true; }
    FRT.busy = false; render();
  }
  const int = id => { const v = String(FRT.vals[id] || '').trim(); return /^\d+$/.test(v) ? parseInt(v, 10) : 0; };
  /* the form's buttons (the game handles frt-open and frt-go, which work before this file has arrived) */
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-act^="frt-"]'); if (!el || !frtMay()) return;
    const a = el.dataset.act, uid = el.dataset.id || '';
    if (a === 'frt-reset-ask') { FRT.ask = 'reset'; FRT.msg = ''; render(); return; }
    if (a === 'frt-reset-no') { FRT.ask = ''; render(); return; }
    if (!uid) return;
    if (a === 'frt-mat') {
      const g = {}; for (const r of RES) { const v = int('frt-' + r); if (v) g[r] = v; }
      if (!Object.keys(g).length) { FRT.msg = 'Write an amount of at least one material.'; FRT.err = true; render(); return; }
      send(uid, { kind: 'mat', g }, 'Materials granted'); return;
    }
    if (a === 'frt-gold') { const k = int('frt-gold'); if (!k) { FRT.msg = 'Write how many gold bars.'; FRT.err = true; render(); return; } send(uid, { kind: 'gold', n: k }, `${k} gold ${k === 1 ? 'bar' : 'bars'} granted`); return; }
    if (a === 'frt-era') { const e2 = parseInt(FRT.vals['frt-era'] || '2', 10) || 2; send(uid, { kind: 'era', e: e2 }, `Research era ${e2} (${RS_ERAS[e2 - 1][0]}) granted`); return; }
    if (a === 'frt-all') { send(uid, { kind: 'all' }, 'Everything finished'); return; }
    if (a === 'frt-reset') { send(uid, { kind: 'reset' }, 'A reset sent'); return; }
    if (a === 'frt-units') {
      const u = {}; for (const [m] of UNITS) { const v = int('frt-u-' + m); if (v) u[m] = v; }
      if (!Object.keys(u).length) { FRT.msg = 'Write a number of units of at least one model.'; FRT.err = true; render(); return; }
      send(uid, { kind: 'units', u }, 'Units built'); return;
    }
  });

  return {
    form,
    /* the portal: under the testers' table, the tools of the tester whose row was opened (rows from frRoles) */
    portal(rows) {
      const r = (rows || []).find(x => x.test && x.test.uid === FRT.open); if (!r) return '';
      return `<section class="section frt-sec" aria-labelledby="frt-h"><h2 class="h2" id="frt-h">Tester tools: ${esc(r.test.name || 'their test nation')}</h2>
    <p class="hint">The test nation of ${esc(r.name || 'this tester')}${r.test.pop ? `, ${esc(fmtPop(r.test.pop))} people` : ''}. <button type="button" class="linkish small" data-act="frt-open" data-id="${esc(r.test.uid)}">Close</button></p>
    ${form({ uid: r.test.uid, name: r.test.name })}</section>`;
    },
    /* inside the Reach: a page of its own, with any test nation of the region to choose, the admin's own first */
    view() {
      const mine = S.nation ? [{ uid: S.uid, name: S.nation.name + ' (yours)' }] : [];
      const others = Object.keys(S.world || {}).filter(id => id !== S.uid && S.world[id] && S.world[id].name).map(id => ({ uid: id, name: String(S.world[id].name) })).sort((a, b) => a.name.localeCompare(b.name));
      const all = mine.concat(others), pick = all.find(x => x.uid === FRT.pick) || all[0];
      const sel = all.length > 1 ? `<div class="field"><label for="frt-pick">Test nation</label><select class="input" id="frt-pick">${all.map(x => `<option value="${esc(x.uid)}"${pick && x.uid === pick.uid ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>` : '';
      return `<p class="eyebrow">Forbidden Reach</p><h1 class="display">Tester tools</h1>
    <p class="lede">Materials, gold, a research era or a clean start, for any test nation in the Reach. An admin’s tools, here and in the admin portal; nothing of it reaches the real world.</p>
    <section class="section">${sel}${pick ? form(pick) : '<p class="hint">No test nation yet.</p>'}</section>`;
    }
  };
};
