/* ───────── The feature switches: Admin portal › Forbidden Reach (#794; docs/forbidden-reach.md › The levers; a lazy page) ─────────
   One switch per group of features of the update, below the part switches: On, Forbidden Reach only or Off everywhere.
   A group runs only where its part is on, so until the part ships it runs in the Reach alone whatever its switch says.
   A change takes one confirmation, with a note if wanted, and is logged: the latest changes are listed here, and each
   is in the audit log (ca_lever). The server reads the switches and refuses a group's ops where its switch is off
   (functions/ca-gate.js), and writes them (functions/ca-levers.js), with a copy for the Forbidden Reach's own pages.
   Only admins open the page, so it is not in the game's script: the game fetches this file the first time the section
   is shown (lzMod('calevers')). G is what the game lends this file (LZ_API.calevers, 2026-12-14-ca-levers.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).calevers = function (G) {
  'use strict';
  const { S, CLV, CA_PARTS, esc, render, adminRequest, adminTime, toast, clvLoad } = G;
  const STATES = ['on', 'reach', 'off'];
  const WORDS = { on: 'On', reach: 'Forbidden Reach only', off: 'Off everywhere' };
  const word = s => WORDS[s] || WORDS.on;
  const here = () => S.view === 'admin-forbidden' && S.isOwner;

  /* where a group runs now: its switch, and which of its parts are live in the real regions */
  function where(st, parts) {
    if (st === 'off') return 'Nowhere';
    if (st === 'reach') return 'The Forbidden Reach only';
    const live = parts.filter(p => p.live), dark = parts.filter(p => !p.live);
    if (!live.length) return `The Forbidden Reach (${parts.length === 1 ? 'its part is' : 'its parts are'} not live yet)`;
    if (!dark.length) return 'The Forbidden Reach and every real region';
    return `Every real region for ${live.map(p => p.k).join(', ')}; the Forbidden Reach alone for ${dark.map(p => p.k).join(', ')}`;
  }
  function seg(g, x, st) {
    const busy = !!CLV.busy;
    return `<div class="clv-seg" role="group" aria-label="${esc('Switch for ' + x.n)}">${STATES.map(s => `<button type="button" class="btn small ghost clv-s clv-${s}" data-act="clv-pick" data-g="${esc(g)}" data-to="${s}" aria-pressed="${st === s}"${busy ? ' disabled' : ''}>${esc(word(s))}</button>`).join('')}</div>`;
  }
  function ask(g, x, st) {
    const A = CLV.ask, to = A.to, busy = CLV.busy === 'set';
    const what = to === 'off' ? `${x.n} stops everywhere, the Forbidden Reach included: the server refuses its actions and its pages hide it.`
      : to === 'reach' ? `${x.n} runs in the Forbidden Reach alone: the real regions are spared it, testers keep it.`
        : `${x.n} runs wherever its part is on again.`;
    return `<tr class="clv-ask-r"><td colspan="4"><div class="adm-ask" id="clv-ask" role="group" aria-labelledby="clv-ask-h">
      <p id="clv-ask-h"><b>${esc(x.n)}: ${esc(word(st))} → ${esc(word(to))}.</b> ${esc(what)} Pages hear it at once, the server within 30 seconds.</p>
      <label class="lbl" for="clv-note">Note for the log (optional)</label><input class="input" id="clv-note" data-clv="note" maxlength="300" value="${esc(CLV.note)}" placeholder="Why, for whoever reads the log">
      <div class="row"><button type="button" class="btn${to === 'off' ? ' danger' : ''}" id="clv-go" data-act="clv-go"${busy ? ' disabled' : ''}>${busy ? 'Changing…' : esc('Set it to ' + word(to))}</button> <button type="button" class="btn ghost" data-act="clv-no"${busy ? ' disabled' : ''}>Cancel</button></div>
    </div></td></tr>`;
  }
  function table(D) {
    return `<div class="tbl-wrap"><table class="tbl clv-t"><thead><tr><th scope="col">Feature group</th><th scope="col">Part</th><th scope="col">Switch</th><th scope="col">Runs in</th></tr></thead><tbody>${Object.entries(D.groups).map(([g, x]) => {
      const st = D.lv[g] || 'on', parts = x.parts || [];
      const ps = parts.map(p => `<abbr title="${esc((CA_PARTS[p.k] || p.n || p.k) + (p.live ? ': live in the real regions' : ': not live yet'))}"><code>${esc(p.k)}</code></abbr>${p.live ? ' <span class="clv-live">live</span>' : ''}`).join(', ');
      return `<tr data-clv-g="${esc(g)}" data-clv-st="${esc(st)}"><th scope="row">${esc(x.n)}</th><td>${ps}</td><td>${seg(g, x, st)}</td><td class="clv-where">${esc(where(st, parts))}</td></tr>`
        + (CLV.ask && CLV.ask.g === g ? ask(g, x, st) : '');
    }).join('')}</tbody></table></div>`;
  }
  function reach(D) {
    if (!D.behind && D.reach !== null) return '';
    const busy = CLV.busy === 'sync';
    return `<div class="adm-ask" id="clv-reach"><p>${D.reach === null ? 'The Forbidden Reach’s copy of these switches could not be read.' : 'The Forbidden Reach’s pages have an older copy of these switches. The server reads the one above, so only the Reach’s pages are behind.'}</p>
      <button type="button" class="btn small" data-act="clv-sync"${busy || CLV.busy ? ' disabled' : ''}>${busy ? 'Copying…' : 'Copy them into the Forbidden Reach again'}</button></div>`;
  }
  function log(D) {
    const L = Array.isArray(D.log) ? D.log : [], names = D.names || {}, gn = g => (D.groups[g] && D.groups[g].n) || g;
    if (!L.length) return '<p class="hint" id="clv-log-none">No feature switch has been changed yet.</p>';
    return `<div class="tbl-wrap"><table class="tbl clv-log"><thead><tr><th scope="col">When</th><th scope="col">Feature group</th><th scope="col">Change</th><th scope="col">By</th><th scope="col">Note</th></tr></thead><tbody>${L.map(x =>
      `<tr><td>${esc(adminTime(x.t))}</td><td>${esc(gn(x.g))}</td><td>${esc(word(x.a))} → <b>${esc(word(x.b))}</b></td><td>${esc(names[x.by] || x.by)}</td><td>${esc(x.note || '')}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function view() {
    const D = CLV.d;
    const head = `<h2 class="h2" id="clv-h">Feature switches</h2>
      <p class="hint">One switch per group of features, beside the part switches above. A group runs only where its part is on, so until the part ships it runs in the Forbidden Reach alone, whatever its switch says. <b>Forbidden Reach only</b> spares the real regions and keeps it for testers; <b>Off everywhere</b> stops it in the Reach too. Every change is logged here and in the audit log.</p>`;
    const body = D ? table(D) + reach(D) + (CLV.warn ? `<p class="err" role="alert">${esc(CLV.warn)}</p>` : '') + `<h3 class="h3" id="clv-log-h">Changes</h3>` + log(D)
      : CLV.err ? '' : '<p class="hint" role="status">Fetching the feature switches…</p>';
    return `<section class="section clv" id="clv" aria-labelledby="clv-h">${head}${CLV.err ? `<p class="err" role="alert">${esc(CLV.err)}</p><div class="row"><button type="button" class="btn ghost small" data-act="clv-reload">Fetch again</button></div>` : ''}${body}</section>`;
  }

  async function send(op, data, busy, ok) {
    CLV.busy = busy; CLV.err = ''; CLV.warn = ''; render();
    try { const r = await adminRequest({ op, ...data }); if (r && r.page) CLV.d = r.page; if (r && r.warn) CLV.warn = r.warn; ok(r || {}); }
    catch (e) { CLV.err = e.message || 'That did not work.'; }
    CLV.busy = ''; render();
  }
  document.addEventListener('input', e => {
    const el = e.target; if (!el || !el.dataset || el.dataset.clv !== 'note' || !here()) return;
    CLV.note = String(el.value || '').slice(0, 300);
  });
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-act]'); if (!el || !here()) return;
    const a = el.dataset.act; if (!/^clv-/.test(a) || (CLV.busy && a !== 'clv-no')) return;
    if (a === 'clv-reload') { CLV.err = ''; clvLoad(); return; }
    if (a === 'clv-no') { CLV.ask = null; CLV.note = ''; render(); return; }
    if (a === 'clv-pick' && CLV.d) {
      const g = el.dataset.g, to = el.dataset.to, st = (CLV.d.lv || {})[g] || 'on';
      if (!CLV.d.groups[g] || !STATES.includes(to)) return;
      if (to === st) { CLV.ask = null; render(); return; }
      CLV.ask = { g, to }; CLV.warn = ''; render();
      const b = document.getElementById('clv-note'); if (b) b.focus();
      return;
    }
    if (a === 'clv-go' && CLV.ask) {
      const { g, to } = CLV.ask, n = (CLV.d.groups[g] || {}).n || g;
      send('caLvSet', { g, to, note: CLV.note }, 'set', r => { CLV.ask = null; CLV.note = ''; toast(r.unchanged ? `${n} was already ${word(to).toLowerCase()}.` : `${n}: ${word(r.from)} → ${word(to)}. Logged.`); });
      return;
    }
    if (a === 'clv-sync') { send('caLvSync', {}, 'sync', () => toast('The feature switches were copied into the Forbidden Reach again.')); return; }
  });

  return { view, where };
};
