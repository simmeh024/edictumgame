/* ───────── the admin portal's Pages on the server (docs/server-pages.md; a lazy page, docs/game-source.md) ─────────
   Publishing › Pages on the server: the packs of pages the server keeps and hands out itself (functions/server-pages.js).
   An admin chooses a pack file, sees what is in it, and saves it as a new version; any version can be looked at, or be the
   one that is handed out; and the switch says whether players get it at all. Under it, the nations furthest into the
   Research Programme, and when each may have the whole of it. Only admins open it. G is what the game lends this file
   (LZ_API.srvpages, game/parts/js/2026-12-27-server-pages.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).srvpages = function (G) {
  'use strict';
  const { S, SPGA, esc, render, adminRequest, adminTime, toast, spgaLoad, spgLoad, spgForget, regName, fmt0 } = G;
  const A = SPGA, DAY = 864e5, PARTS = ['core', 'page', 'pics'], YEAR = 365 * DAY;
  const here = () => S.view === 'admin-srvpages' && S.isOwner;
  const kb = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  const who = u => esc(A.d && A.d.names[u] || (u ? 'An admin' : ''));
  const day = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const liveRow = () => A.d.rows.find(r => r.v === A.d.v) || null;

  /* what the page can tell of a chosen file before it is sent; the server checks all of it again */
  function readPack(text, name) {
    let p; try { p = JSON.parse(text); } catch (e) { return { err: 'That file is not a pack: it is not JSON.' }; }
    if (!p || p.fmt !== (A.d ? A.d.fmt : 1) || !p.parts || !p.rules) return { err: 'That file is not a pack this portal can read.' };
    const len = new Blob([text]).size, room = (A.d ? A.d.slice * A.d.slices : 6291456);
    if (text.length > room) return { err: `The pack is larger than ${kb(room)}.` };
    return { name, text, len, label: String(p.label || '').slice(0, 80), ready: p.ready === true, parts: PARTS.map(k => [k, typeof p.parts[k] === 'string' ? new Blob([p.parts[k]]).size : 0]), near: Object.keys(p.near || {}).length };
  }
  async function send() {
    const F = A.file; if (!F || F.err || A.work) return;
    const slice = A.d.slice, all = [];
    /* by characters, never through the middle of one that takes two */
    for (let i = 0; i < F.text.length;) { let j = Math.min(F.text.length, i + Math.floor(slice / 3)); const c = F.text.charCodeAt(j - 1); if (j < F.text.length && c >= 0xD800 && c < 0xDC00) j--; all.push(F.text.slice(i, j)); i = j; }
    A.err = ''; A.msg = '';
    try {
      const sha = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(F.text)));
      for (let i = 0; i < all.length; i++) { A.work = `Sending the pack, ${i + 1} of ${all.length}…`; render(); await adminRequest({ op: 'srvPgPut', i, n: all.length, s: all[i] }); }
      A.work = 'Checking and saving it…'; render();
      const r = await adminRequest({ op: 'srvPgSave', n: all.length, sha, note: A.note, use: A.use });
      A.d = r.page; A.file = null; A.note = ''; A.msg = `Version ${r.saved} is saved${A.use ? ' and is the one handed out' : ''}.`; A.use = false; toast(A.msg);
    } catch (e) { A.err = e.message || 'The pack was not saved.'; }
    A.work = ''; if (here()) render();
  }
  async function act(req, done) {
    if (A.work) return; A.work = 'Saving…'; A.err = ''; A.msg = ''; A.ask = ''; render();
    try { const r = await adminRequest(req); A.d = r.page; A.msg = done; toast(done); } catch (e) { A.err = e.message || 'That was not saved.'; }
    A.work = ''; if (here()) render();
  }
  /* an admin's look at a version's page: the page draws itself in the box, with whatever it shows an admin (view) */
  async function see(v) {
    if (A.work) return; A.work = `Fetching version ${v}…`; A.err = ''; A.see = null; render();
    try {
      PARTS.forEach(spgForget);
      const ask = p => adminRequest({ op: 'srvPgLook', p, v }), m = {};
      for (const p of PARTS) m[p] = await spgLoad(p, ask);
      A.see = { v, m };
    } catch (e) { A.err = 'Version ' + v + ' could not be shown: ' + (e.message || 'try again') + '.'; }
    A.work = ''; if (here()) render();
  }

  function switchHTML() {
    const D = A.d, L = liveRow(), can = L && L.ready;
    const state = D.on ? '<span class="chip ok">On</span> Nations that have reached the pages are handed them.' : '<span class="chip">Off</span> No player is handed anything.';
    const why = !L ? 'There is no version to hand out yet.' : !L.ready ? `Version ${L.v} is not finished, so it cannot be switched on.` : '';
    const btn = A.ask === 'on' ? `<span>Hand version ${D.v} to every nation that has reached it, from now on?</span> <button type="button" class="btn small" data-act="spg-on">Switch on</button> <button type="button" class="btn ghost small" data-act="spg-ask" data-k="">Not yet</button>`
      : A.ask === 'off' ? '<span>Stop handing the pages out? Players who have a page open keep it until they load the game again.</span> <button type="button" class="btn small danger" data-act="spg-off">Switch off</button> <button type="button" class="btn ghost small" data-act="spg-ask" data-k="">Keep it on</button>'
        : D.on ? '<button type="button" class="btn ghost small" data-act="spg-ask" data-k="off">Switch off…</button>' : `<button type="button" class="btn small" data-act="spg-ask" data-k="on"${can ? '' : ' disabled'}>Switch on…</button>`;
    return `<section class="adm-card spg-sw" aria-labelledby="spg-sw-h"><h2 class="h3" id="spg-sw-h">The switch</h2><p>${state}</p><p class="spg-b">${btn}</p>${why ? `<p class="hint">${esc(why)}</p>` : ''}${D.t ? `<p class="hint">Last changed ${esc(adminTime(D.t))}${D.by ? ' by ' + who(D.by) : ''}.</p>` : ''}</section>`;
  }
  function fileHTML() {
    const F = A.file;
    const got = !F ? '' : F.err ? `<p class="err" role="alert">${esc(F.err)}</p>` : `<div class="spg-got"><p><b>${esc(F.name)}</b>, ${kb(F.len)}${F.label ? ': ' + esc(F.label) : ''} ${F.ready ? '<span class="chip ok">Finished</span>' : '<span class="chip warn">Not finished</span>'}</p>
      <ul>${F.parts.map(([k, n]) => `<li>${esc(k)}: ${n ? kb(n) : '<b>missing</b>'}</li>`).join('')}<li>things other players may see: ${F.near}</li></ul>
      <label class="spg-l">What changed (for the list below)<input class="input" id="spg-note" maxlength="300" value="${esc(A.note)}"></label>
      <label class="spg-c"><input type="checkbox" id="spg-use"${A.use ? ' checked' : ''}> Make it the version that is handed out</label>
      <p class="spg-b"><button type="button" class="btn" data-act="spg-send"${A.work ? ' disabled' : ''}>Save as a new version</button> <button type="button" class="btn ghost" data-act="spg-drop"${A.work ? ' disabled' : ''}>Choose another file</button></p></div>`;
    return `<section class="adm-card" aria-labelledby="spg-f-h"><h2 class="h3" id="spg-f-h">A new version</h2>
      ${F && !F.err ? '' : '<p>Choose the pack file. You see what is in it before anything is sent.</p><p><label class="btn ghost small spg-file">Choose a file…<input type="file" id="spg-file" accept=".json,application/json"></label></p>'}${got}</section>`;
  }
  function versionsHTML() {
    const D = A.d;
    if (!D.rows.length) return '<p class="hint">No version has been saved yet.</p>';
    return `<div class="tbl-wrap"><table class="tbl spg-vers"><thead><tr><th>Version</th><th>Saved</th><th>What changed</th><th class="num">Size</th><th></th></tr></thead><tbody>${D.rows.map(r => {
      const live = r.v === D.v, size = PARTS.reduce((t, p) => t + (r.parts[p] ? r.parts[p].len : 0), 0);
      return `<tr${live ? ' class="spg-live"' : ''}><td><b>${r.v}</b> ${live ? '<span class="chip on">Handed out</span>' : ''} ${r.ready ? '' : '<span class="chip warn">Not finished</span>'}</td><td>${esc(adminTime(r.t))}${r.by ? '<br><small>' + who(r.by) + '</small>' : ''}</td><td>${esc(r.note || r.label || '')}</td><td class="num">${kb(size)}</td>
        <td class="spg-b">${A.ask === 'use' + r.v ? `<span>Hand out version ${r.v} instead?</span> <button type="button" class="btn small" data-act="spg-use" data-v="${r.v}">Yes</button> <button type="button" class="btn ghost small" data-act="spg-ask" data-k="">No</button>`
        : `<button type="button" class="btn ghost small" data-act="spg-see" data-v="${r.v}"${A.work ? ' disabled' : ''}>Look at it</button>${live ? '' : ` <button type="button" class="btn ghost small" data-act="spg-ask" data-k="use${r.v}"${A.work ? ' disabled' : ''}>Hand this one out…</button>`}`}</td></tr>`;
    }).join('')}</tbody></table></div>`;
  }
  function seeHTML() {
    if (!A.see) return '';
    let body = '';
    try { body = typeof A.see.m.page.view === 'function' ? A.see.m.page.view({ look: true, core: A.see.m.core, pics: A.see.m.pics }) : ''; } catch (e) { body = `<p class="err" role="alert">The page made a mistake: ${esc(e.message)}</p>`; }
    return `<section class="adm-card spg-see" aria-labelledby="spg-see-h"><h2 class="h3" id="spg-see-h">Version ${A.see.v}, as you look at it</h2><p class="hint">Only you see this. Nothing pressed here is saved. <button type="button" class="linkish" data-act="spg-seex">Close it</button></p><div class="spg-box">${body || '<p class="hint">This version’s page shows nothing on its own.</p>'}</div></section>`;
  }
  function farHTML() {
    const F = A.far;
    if (!F) return '<p class="hint" role="status">Reading the research…</p>';
    if (F.err) return `<p class="err" role="alert">${esc(F.err)}</p>`;
    if (!F.rows.length) return '<p class="hint">No nation has a technology yet.</p>';
    const when = t => t ? t <= F.at ? 'Now' : t > F.at + 40 * YEAR ? 'More than 40 years' : day(t) : 'Done', first = F.rows.reduce((m, r) => r.soon && (!m || r.soon < m) ? r.soon : m, 0), done = F.rows.some(r => r.n >= r.of);
    const word = done ? '<p class="spg-warn"><b>A nation has the whole Research Programme.</b></p>' : first && first < F.at + YEAR ? `<p class="spg-warn"><b>A nation could have the whole Research Programme within twelve months, from ${esc(day(first))}.</b></p>` : '';
    return `${word}<div class="tbl-wrap"><table class="tbl spg-far"><thead><tr><th>Nation</th><th class="num">Technologies</th><th class="num">Credits still needed</th><th class="num">Credits a day so far</th><th>At that pace</th><th>Not before</th></tr></thead><tbody>${F.rows.map(r => `<tr><td><b>${esc(r.name)}</b><br><small>${esc(regName(r.reg) || r.reg || '')}</small></td><td class="num">${fmt0(r.n)} of ${fmt0(r.of)}</td><td class="num">${fmt0(r.need)}</td><td class="num">${r.day}</td><td>${esc(when(r.at))}</td><td>${esc(when(r.soon))}</td></tr>`).join('')}</tbody></table></div>
      <p class="hint">“At that pace” is the average since the laboratory opened. “Not before” is the day it would be at the most any nation can earn.</p>`;
  }
  function view() {
    const head = '<p class="eyebrow">Admin portal</p><h1 class="display">Pages on the server</h1><p>Pages that are not in the game’s file, because anyone can read that. The server keeps them, and hands them only to a nation whose own record has reached them.</p>';
    if (!S.db) return head + '<div class="info">This page needs a connection.</div>';
    const say = (A.err ? `<p class="err" role="alert">${esc(A.err)}</p>` : '') + (A.work ? `<p class="info spg-say" role="status">${esc(A.work)}</p>` : A.msg ? `<p class="info spg-say" role="status">${esc(A.msg)}</p>` : '');
    if (!A.d) return head + (say || '<p class="hint" role="status">Fetching the pages…</p>');
    return head + say + `<div class="spg-two">${switchHTML()}${fileHTML()}</div>${seeHTML()}<h2 class="h2">Versions</h2>${versionsHTML()}<h2 class="h2">The furthest nations</h2>${farHTML()}`;
  }

  const ACT = {
    'spg-reload': () => spgaLoad(), 'spg-ask': el => { A.ask = el.dataset.k || ''; render(); }, 'spg-drop': () => { A.file = null; render(); }, 'spg-send': () => send(),
    'spg-on': () => act({ op: 'srvPgSwitch', on: true }, 'The pages are handed out from now on.'), 'spg-off': () => act({ op: 'srvPgSwitch', on: false }, 'The pages are handed to nobody now.'),
    'spg-use': el => act({ op: 'srvPgUse', v: +el.dataset.v }, `Version ${+el.dataset.v} is the one handed out now.`), 'spg-see': el => see(+el.dataset.v), 'spg-seex': () => { A.see = null; render(); },
  };
  document.addEventListener('click', e => { const el = e.target.closest && e.target.closest('[data-act^="spg-"]'); if (!el || !here() || !ACT[el.dataset.act]) return; e.preventDefault(); ACT[el.dataset.act](el); });
  document.addEventListener('input', e => { if (here() && e.target.id === 'spg-note') A.note = e.target.value; });
  document.addEventListener('change', e => {
    if (!here()) return;
    if (e.target.id === 'spg-use') { A.use = e.target.checked; return; }
    if (e.target.id !== 'spg-file') return;
    const f = e.target.files && e.target.files[0]; if (!f) return;
    f.text().then(t => { A.file = readPack(t, f.name); }, () => { A.file = { err: 'That file could not be read.' }; }).then(() => { A.msg = ''; if (here()) render(); });
  });
  return { view, readPack };
};
