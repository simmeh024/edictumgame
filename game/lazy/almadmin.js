/* ───────── The Almanac's dates from the Edictum team: Admin portal › Events › Almanac dates (15 December 2026; a lazy page) ─────────
   docs/almanac.md › Round two. An admin lists what every player's Almanac shows under "The world": a live stream,
   maintenance, an event on Discord, a game update or anything else, each with words, a time (in the portal's zone,
   Settings of the portal clock), perhaps an end and a link (https, to edictumgame.com, Discord, YouTube or Twitch). The
   whole list is saved at once (adminConsole op almWorld; functions/almanac.js almWorldSave checks it and notes it in the
   audit log) into almWorld/now, which the games read. Only admins open the page, so it is not in the game's script: the
   game fetches this file the first time the page is shown. G is what the game lends (LZ_API.almadmin,
   2026-12-15-almanac-plus.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).almadmin = function (G) {
  'use strict';
  const { S, ALM_TEAM, esc, render, toast, adminRequest, adminTime, cagZone, cagZoneMs, cagZoneInput, cagUtc, almWorldSet } = G;
  const MAX = 20;
  const A = { list: null, loading: false, err: '', busy: false, ed: null, ask: '' };
  const here = () => S.view === 'admin-almanac' && S.isOwner;
  const zoneTxt = () => cagZone() || 'this device’s time';
  const id = () => Math.random().toString(36).slice(2, 10).padEnd(6, '0');

  function load() {
    if (A.loading || A.list) return;
    if (!S.db || typeof S.db.doc !== 'function') { A.err = 'This page needs a connection.'; return; }
    A.loading = true;
    Promise.resolve(S.db.doc('almWorld/now').get()).then(s => {
      const d = s && s.exists ? s.data() || {} : {};
      A.list = Array.isArray(d.e) ? d.e.filter(x => x && typeof x.i === 'string') : [];
    }, e => { A.err = 'The dates could not be read: ' + ((e && e.message) || 'try again'); A.list = null; })
      .finally(() => { A.loading = false; if (here()) render(); });
  }
  const blank = () => { const t = Date.now() + 86400000; return { i: '', k: 'stream', t: '', l: '', at: cagZoneInput(t - (t % 3600000)), e: '', u: '', err: '' }; };
  const edOf = x => ({ i: x.i, k: x.k, t: x.t || '', l: x.l || '', at: cagZoneInput(x.at), e: x.e ? cagZoneInput(x.e) : '', u: x.u || '', err: '' });

  function form() {
    const E = A.ed; if (!E) return '';
    const kinds = Object.keys(ALM_TEAM).map(k => `<option value="${k}"${E.k === k ? ' selected' : ''}>${esc(ALM_TEAM[k][0])}</option>`).join('');
    return `<section class="card ama-form" aria-labelledby="aad-f-h"><h2 class="h3" id="aad-f-h">${E.i ? 'Change a date' : 'A new date'}</h2>
      <form class="alm-ofg" data-aad-form="1">
        <label>Kind<select class="input" id="aad-k">${kinds}</select></label>
        <label class="alm-ofw">Title<input class="input" id="aad-t" maxlength="80" required value="${esc(E.t)}" placeholder="Developer stream: the road to Citadel Ares"></label>
        <label class="alm-ofw">A line under it, if you like<input class="input" id="aad-l" maxlength="160" value="${esc(E.l)}" placeholder="${esc(ALM_TEAM[E.k] ? ALM_TEAM[E.k][1] : '')}"></label>
        <label>Starts, ${esc(zoneTxt())}<input class="input" type="datetime-local" id="aad-at" required value="${esc(E.at)}"></label>
        <label>Ends (if it runs a while), ${esc(zoneTxt())}<input class="input" type="datetime-local" id="aad-e" value="${esc(E.e)}"></label>
        <label class="alm-ofw">Link (https: edictumgame.com, Discord, YouTube or Twitch)<input class="input" id="aad-u" maxlength="300" value="${esc(E.u)}" placeholder="https://discord.gg/…"></label>
        ${E.err ? `<p class="err alm-ofw" role="alert">${esc(E.err)}</p>` : ''}
        <p class="alm-ofb alm-ofw"><button type="submit" class="btn small"${A.busy ? ' disabled' : ''}>${E.i ? 'Save' : 'Add it for everyone'}</button><button type="button" class="btn ghost small" data-act="aad-x">Cancel</button></p>
      </form></section>`;
  }
  function row(x) {
    const K = ALM_TEAM[x.k] || ['Date', ''], past = (x.e || x.at) < Date.now();
    return `<tr${past ? ' class="muted"' : ''}><td>${esc(K[0])}</td><td><b>${esc(x.t)}</b>${x.l ? `<br><small>${esc(x.l)}</small>` : ''}${x.u ? `<br><small><a href="${esc(x.u)}" target="_blank" rel="noopener noreferrer">${esc(x.u)}</a></small>` : ''}</td>
      <td>${esc(adminTime(x.at))}<br><small>${esc(cagUtc(x.at))}</small>${x.e ? `<br><small>to ${esc(adminTime(x.e))}</small>` : ''}</td>
      <td class="row">${A.ask === x.i ? `<span>Remove it for everyone?</span><button type="button" class="btn small danger" data-act="aad-del" data-i="${esc(x.i)}"${A.busy ? ' disabled' : ''}>Remove</button><button type="button" class="btn ghost small" data-act="aad-ask" data-i="">Keep</button>`
        : `<button type="button" class="btn ghost small" data-act="aad-ed" data-i="${esc(x.i)}">Edit</button><button type="button" class="btn ghost small" data-act="aad-ask" data-i="${esc(x.i)}">Remove</button>`}</td></tr>`;
  }
  function view() {
    load();
    const head = `<header class="vh"><p class="eyebrow">Events</p><h1>Almanac dates</h1><p>Dates from the Edictum team in every player’s Almanac, under “The world”: a live stream, maintenance, an event on Discord, a game update. Players see them in their own time, can ring a bell and share them; a date with an end shows under “Under way” while it runs. Times here are in ${esc(zoneTxt())}.</p></header>`;
    if (A.err && !A.list) return head + `<p class="err" role="alert">${esc(A.err)}</p>`;
    if (!A.list) return head + '<p class="hint">Reading the dates…</p>';
    const L = A.list.slice().sort((p, q) => p.at - q.at);
    const add = A.ed ? '' : `<p><button type="button" class="btn" data-act="aad-new"${L.length >= MAX ? ' disabled' : ''}>Add a date</button> <span class="hint">${L.length} of ${MAX}</span></p>`;
    const table = L.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Kind</th><th>Date</th><th>When</th><th></th></tr></thead><tbody>${L.map(row).join('')}</tbody></table></div>`
      : '<p class="hint" data-none="cal">No dates yet. Players see only the game’s own dates.</p>';
    return head + (A.err ? `<p class="err" role="alert">${esc(A.err)}</p>` : '') + add + form() + table;
  }

  async function save(list, done) {
    if (A.busy) return; A.busy = true; A.err = ''; render();
    try {
      const r = await adminRequest({ op: 'almWorld', e: list }), d = r && r.data && typeof r.data === 'object' ? r.data : r || {};
      if (!d.ok) throw new Error(d.err || 'The dates were not saved.');
      A.list = Array.isArray(d.e) ? d.e : list; almWorldSet(A.list); A.ed = null; A.ask = ''; toast(done);
    } catch (e) { const m = (e && e.message) || 'The dates were not saved.'; if (A.ed) A.ed.err = m; else A.err = m; }
    finally { A.busy = false; render(); }
  }
  function submit() {
    const E = A.ed; if (!E) return;
    const at = cagZoneMs(E.at), e = E.e ? cagZoneMs(E.e) : 0, t = String(E.t || '').replace(/\s+/g, ' ').trim();
    E.err = !t ? 'Give it a title.' : !(at > 0) ? 'Choose when it starts.' : E.e && !(e > at) ? 'It has to end after it starts.' : '';
    if (E.err) { render(); return; }
    const x = { i: E.i || id(), k: E.k, t, at, ...(String(E.l).trim() ? { l: String(E.l).trim() } : {}), ...(e ? { e } : {}), ...(String(E.u).trim() ? { u: String(E.u).trim() } : {}) };
    const list = E.i ? A.list.map(y => y.i === E.i ? x : y) : A.list.concat(x);
    save(list, E.i ? 'The date is changed in every Almanac.' : 'The date is in every Almanac.');
  }

  document.addEventListener('click', ev => {
    const el = ev.target.closest && ev.target.closest('[data-act^="aad-"]'); if (!el || !here()) return;
    const a = el.dataset.act, x = A.list && A.list.find(y => y.i === el.dataset.i);
    if (a === 'aad-new') { A.ed = blank(); A.ask = ''; render(); return; }
    if (a === 'aad-ed' && x) { A.ed = edOf(x); A.ask = ''; render(); return; }
    if (a === 'aad-x') { A.ed = null; render(); return; }
    if (a === 'aad-ask') { A.ask = el.dataset.i || ''; render(); return; }
    if (a === 'aad-del' && x) save(A.list.filter(y => y.i !== x.i), 'The date is gone from every Almanac.');
  });
  document.addEventListener('input', ev => {
    const el = ev.target; if (!A.ed || !el || !el.id || el.id.slice(0, 4) !== 'aad-' || !here()) return;
    const f = el.id.slice(4); if (['k', 't', 'l', 'at', 'e', 'u'].includes(f)) A.ed[f] = el.value;
  });
  document.addEventListener('change', ev => { const el = ev.target; if (A.ed && el && el.id === 'aad-k' && here()) { A.ed.k = el.value; render(); } });
  document.addEventListener('submit', ev => { const f = ev.target; if (!f || !f.dataset || !f.dataset.aadForm || !here()) return; ev.preventDefault(); submit(); });

  return { view };
};
