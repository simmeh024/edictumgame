/* ───────── Pause the wars: Admin portal › Forbidden Reach (#846; docs/ca-pause.md; a lazy page) ─────────
   A row a region: whether the new wars are open there, and its pause. An admin pauses a region's wars for a number of hours, and
   sets a pause that holds to end now or so many hours from now. Every change takes one confirmation, with a note if wanted, and is
   logged: the latest are listed here, and each is in the audit log (ca_pause). The server keeps them (functions/ca-pause.js).
   Only admins open the page, so it is not in the game's script: the game fetches this file the first time the section is shown
   (lzMod('capause')). G is what the game lends this file (LZ_API.capause, 2027-01-11-ca-pause.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).capause = function (G) {
  'use strict';
  const { S, CPZ, esc, render, adminRequest, adminTime, toast, cpzLoad, fmtWait } = G;
  const here = () => S.view === 'admin-forbidden' && S.isOwner;
  const WHY = { admin: 'by an admin', live: 'by the go-live', truce: 'for the holidays' };
  const regOf = id => ((CPZ.d && CPZ.d.regs) || []).find(r => r.id === id) || { id, n: id, on: false, pz: null };
  const held = r => (r.pz && Date.now() < r.pz.x ? r.pz : null);
  /* the hours typed, or null */
  const hours = v => { const h = /^\d{1,3}$/.test(String(v).trim()) ? Number(v) : NaN; return Number.isInteger(h) && h >= 1 && h <= ((CPZ.d && CPZ.d.max) || 0) ? h : null; };

  /* what a change does, before it is made */
  function will() {
    const A = CPZ.ask, r = regOf(A.reg), p = held(r), h = hours(A.h);
    if (A.k === 'end') return p ? `The pause ends now, and not ${adminTime(p.x)}. Marches go on at once, and every siege and war clock comes ${fmtWait(p.x - Date.now())} sooner than it was to.` : '';
    if (h === null) return `Type a whole number of hours, ${CPZ.d.max} at the most.`;
    const t = Date.now() + h * 3600000;
    return p ? `The pause ends ${adminTime(t)}, and not ${adminTime(p.x)}.` : `No march sets out, no war begins and no battle is fought in ${r.n} until ${adminTime(t)}. Marches on their way stay where they are, and sieges and war clocks stand still. Readiness keeps coming back.`;
  }
  function ask() {
    const A = CPZ.ask, r = regOf(A.reg), p = held(r), busy = CPZ.busy === 'set', end = A.k === 'end';
    const t = end ? `End the pause in ${r.n} now?` : p ? `Change the end of the pause in ${r.n}` : `Pause the wars in ${r.n}`;
    return `<tr class="cpz-ask-r"><td colspan="3"><div class="adm-ask" id="cpz-ask" role="group" aria-labelledby="cpz-ask-h"><p id="cpz-ask-h"><b>${esc(t)}</b></p>
      ${end ? '' : `<label class="lbl" for="cpz-hours">Hours from now</label><input class="input cpz-hours" id="cpz-hours" data-cpz="h" inputmode="numeric" maxlength="3" value="${esc(A.h)}">`}
      <p class="hint" id="cpz-will" aria-live="polite">${esc(will())} The server hears it within 30 seconds, pages at once.</p>
      <label class="lbl" for="cpz-note">Note for the log (optional)</label><input class="input" id="cpz-note" data-cpz="note" maxlength="300" value="${esc(CPZ.note)}" placeholder="Why, for whoever reads the log">
      <div class="row"><button type="button" class="btn${p ? '' : ' danger'}" id="cpz-go" data-act="cpz-go"${busy || (!end && hours(A.h) === null) ? ' disabled' : ''}>${busy ? 'Changing…' : end ? 'End it now' : p ? 'Change the end' : 'Pause the wars'}</button> <button type="button" class="btn ghost" data-act="cpz-no"${busy ? ' disabled' : ''}>Cancel</button></div></div></td></tr>`;
  }
  function table(D) {
    const busy = CPZ.busy ? ' disabled' : '', b = (k, id, t) => `<button type="button" class="btn small ghost" data-act="cpz-pick" data-k="${k}" data-g="${esc(id)}" aria-label="${esc(`${t} in ${regOf(id).n}`)}"${busy}>${t}</button>`;
    return `<div class="tbl-wrap"><table class="tbl cpz-t"><thead><tr><th scope="col">Region</th><th scope="col">Its wars</th><th scope="col">Change</th></tr></thead><tbody>${D.regs.filter(r => r.on || held(r)).map(r => {
      const p = held(r), now = Date.now();
      const st = p ? `<b class="cpz-on">Paused</b> ${esc(WHY[p.w] || '')} until ${esc(adminTime(p.x))} <span class="hint">${esc(fmtWait(p.x - now))} left</span>` : `Going on${r.pz ? ` <span class="hint">last paused until ${esc(adminTime(r.pz.x))}</span>` : ''}`;
      return `<tr data-cpz-r="${esc(r.id)}"><th scope="row">${esc(r.n)}</th><td>${st}</td><td>${p ? b('end', r.id, 'End it now') + ' ' + b('set', r.id, 'Change the end') : b('set', r.id, 'Pause')}</td></tr>` + (CPZ.ask && CPZ.ask.reg === r.id ? ask() : '');
    }).join('')}</tbody></table></div>`;
  }
  function behind(D) {
    if (D.behind === false) return ''; const busy = CPZ.busy === 'sync';
    return `<div class="adm-ask" id="cpz-behind"><p>${D.behind === null ? 'The Forbidden Reach’s copy of its pause could not be read.' : 'The Forbidden Reach’s own copy of its pause is an older one, so its marches may not be held as they should.'}</p>
      <button type="button" class="btn small" data-act="cpz-sync"${CPZ.busy ? ' disabled' : ''}>${busy ? 'Copying…' : 'Copy it into the Forbidden Reach again'}</button></div>`;
  }
  function log(D) {
    const L = Array.isArray(D.log) ? D.log : [], names = D.names || {}; if (!L.length) return '<p class="hint" id="cpz-log-none">No admin has paused a region’s wars yet.</p>';
    const what = x => (!x.a ? `Paused until ${adminTime(x.b)}` : x.b <= x.t ? 'Ended the pause' : `Changed the end to ${adminTime(x.b)}`);
    return `<div class="tbl-wrap"><table class="tbl cpz-log"><thead><tr><th scope="col">When</th><th scope="col">Region</th><th scope="col">Change</th><th scope="col">By</th><th scope="col">Note</th></tr></thead><tbody>${L.map(x =>
      `<tr><td>${esc(adminTime(x.t))}</td><td>${esc(regOf(x.g).n)}</td><td>${esc(what(x))}</td><td>${esc(names[x.by] || x.by)}</td><td>${esc(x.note || '')}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function view() {
    const D = CPZ.d, dark = D ? D.regs.filter(r => !r.on && !held(r)).length : 0;
    const head = `<h2 class="h2" id="cpz-h">Pause the wars</h2><p class="hint">For one region at a time, and for real hours everywhere, the Forbidden Reach too. Marches stay where they are, sieges and war clocks stand still, and no march, war or battle begins. Everything at home goes on. Every change is logged here and in the audit log.</p>`;
    const body = D ? table(D) + (dark ? `<p class="hint" id="cpz-dark">${dark === 1 ? 'One region has' : dark + ' regions have'} no new wars yet, so there is nothing to pause.</p>` : '') + behind(D) + (CPZ.warn ? `<p class="err" role="alert">${esc(CPZ.warn)}</p>` : '') + `<h3 class="h3" id="cpz-log-h">Changes</h3>` + log(D)
      : CPZ.err ? '' : '<p class="hint" role="status">Fetching the pauses…</p>';
    return `<section class="section cpz-adm" id="cpz" aria-labelledby="cpz-h">${head}${CPZ.err ? `<p class="err" role="alert">${esc(CPZ.err)}</p><div class="row"><button type="button" class="btn ghost small" data-act="cpz-reload">Fetch again</button></div>` : ''}${body}</section>`;
  }

  async function send(op, data, busy, ok) {
    CPZ.busy = busy; CPZ.err = ''; CPZ.warn = ''; render();
    try { const r = await adminRequest({ op, ...data }); if (r && r.page) CPZ.d = r.page; if (r && r.warn) CPZ.warn = r.warn; ok(r || {}); }
    catch (e) { CPZ.err = e.message || 'That did not work.'; }
    CPZ.busy = ''; render();
  }
  document.addEventListener('input', e => {
    const el = e.target, k = el && el.dataset && el.dataset.cpz; if (!k || !here()) return;
    if (k === 'note') { CPZ.note = String(el.value || '').slice(0, 300); return; }
    if (k !== 'h' || !CPZ.ask) return;
    CPZ.ask.h = String(el.value || '').slice(0, 3);
    const w = document.getElementById('cpz-will'), b = document.getElementById('cpz-go');
    if (w) w.textContent = will() + ' The server hears it within 30 seconds, pages at once.'; if (b) b.disabled = hours(CPZ.ask.h) === null;
  });
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-act]'); if (!el || !here()) return;
    const a = el.dataset.act; if (!/^cpz-/.test(a) || (CPZ.busy && a !== 'cpz-no')) return;
    if (a === 'cpz-reload') { CPZ.err = ''; cpzLoad(); return; }
    if (a === 'cpz-no') { CPZ.ask = null; CPZ.note = ''; render(); return; }
    if (a === 'cpz-sync') { send('caPzSync', {}, 'sync', () => toast('The pause was copied into the Forbidden Reach again.')); return; }
    if (a === 'cpz-pick' && CPZ.d) {
      CPZ.ask = { reg: el.dataset.g, k: el.dataset.k === 'end' ? 'end' : 'set', h: '12' }; CPZ.warn = ''; render();
      const f = document.getElementById(CPZ.ask.k === 'end' ? 'cpz-note' : 'cpz-hours'); if (f) { f.focus(); if (f.select) f.select(); }
      return;
    }
    if (a === 'cpz-go' && CPZ.ask) {
      const { reg, k } = CPZ.ask, h = k === 'end' ? 0 : hours(CPZ.ask.h), n = regOf(reg).n; if (h === null) return;
      send('caPzSet', { reg, h, note: CPZ.note }, 'set', r => { CPZ.ask = null; CPZ.note = ''; toast(h === 0 ? `The pause in ${n} is over. Logged.` : `${n}: paused until ${adminTime(r.pz.x)}. Logged.`); });
    }
  });

  return { view };
};
