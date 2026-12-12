/* ───────── the Citadel Ares numbers: the admin portal's editor (#785; docs/ca-config.md; a lazy page, docs/game-source.md) ─────────
   Numbers › Citadel Ares numbers: every entry of the server's config (functions/ca-config.json), its range and default,
   its value now, and a field to change it; below, the versions with who changed what. Only admins open it, so it is not
   in the game's script: the game fetches this file the first time the page is shown (lzMod('cacfg')). The game keeps
   the page's state, the fetch, the menu's icon and the route (2026-12-12-ca-config.js). G is what the game lends this
   file (LZ_API.cacfg there).
   The server checks every value (functions/ca-config.js): this page only reads what was typed as numbers, and shows the
   server's answer if one is out of range. The entries come with the page from the server, the ones players must not see
   too, which is why it may list those: their values never reach a player's page. */
(window.EdictumLazy || (window.EdictumLazy = {})).cacfg = function (G) {
  'use strict';
  const { S, CFGA, esc, render, adminRequest, adminTime, toast, cfgaLoad, fmt0 } = G;
  const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  const isList = t => t === 'ints' || t === 'nums';
  const ISSUE = n => `https://github.com/simmeh024/edictumgame/issues/${n}`;

  const num = v => typeof v === 'number' ? (Number.isInteger(v) ? fmt0(v) : String(v)) : String(v);
  /* a value as the table shows it */
  const shown = (e, v) => v === null || v === undefined ? '<span class="hint">Not set</span>'
    : e.type === 'bool' ? (v ? 'Yes' : 'No') : Array.isArray(v) ? esc(v.map(num).join(', ')) : esc(num(v));
  /* a value as the field holds it: plain digits, lists with commas, so it reads back as typed */
  const raw = (e, v) => v === null || v === undefined ? '' : Array.isArray(v) ? v.join(', ') : String(v);
  const unit = e => e.unit ? ' ' + esc(e.unit) : '';
  function allowed(e) {
    if (e.type === 'bool') return 'Yes or no';
    const w = e.type === 'int' || e.type === 'ints', r = `${num(e.min)} to ${num(e.max)}${unit(e)}`;
    if (!isList(e.type)) return `${w ? 'A whole number' : 'A number'}, ${r}`;
    const [lo, hi] = e.len || [1, 50];
    return `${lo === hi ? lo : `${lo} to ${hi}`} ${w ? 'whole numbers' : 'numbers'}, each ${r}${e.rising ? ', each no smaller than the one before' : ''}`;
  }

  /* what was typed, as the value to send: undefined when nothing changed, null to go back to the default, or the
     error to show when it is not a number at all (the server checks the range) */
  function parsed(e, k) {
    if (!has(CFGA.edit, k)) return { v: undefined };
    const t = CFGA.edit[k], over = CFGA.d && CFGA.d.over || {};
    if (t === null) return { v: has(over, k) ? null : undefined };
    if (e.type === 'bool') { if (t === '') return { v: has(over, k) ? null : undefined }; const b = t === 'yes'; return { v: has(over, k) && over[k] === b ? undefined : b }; }
    const s = String(t).trim();
    if (!s) return { v: has(over, k) ? null : undefined };
    const one = x => { const c = x.replace(/[_  ']/g, ''); return /^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(c) ? Number(c) : NaN; };
    if (isList(e.type)) {
      const xs = s.split(/[\s,;]+/).filter(Boolean).map(one);
      if (!xs.length || xs.some(x => !Number.isFinite(x))) return { bad: 'Type numbers separated by commas.' };
      return { v: has(over, k) && JSON.stringify(over[k]) === JSON.stringify(xs) ? undefined : xs };
    }
    const x = one(s);
    if (!Number.isFinite(x)) return { bad: 'Type a number.' };
    return { v: has(over, k) && over[k] === x ? undefined : x };
  }
  function pending() {
    const D = CFGA.d, set = {}, bad = [];
    if (!D) return { set, bad, n: 0 };
    for (const [k, e] of Object.entries(D.entries || {})) {
      const p = parsed(e, k);
      if (p.bad) bad.push([k, p.bad]); else if (p.v !== undefined) set[k] = p.v;
    }
    return { set, bad, n: Object.keys(set).length };
  }

  function field(k, e) {
    const D = CFGA.d, over = D.over || {}, cur = has(CFGA.edit, k) ? CFGA.edit[k] : null, set = has(over, k);
    const id = 'cfga-' + k.replace(/\./g, '-');
    if (e.type === 'bool') {
      const val = has(CFGA.edit, k) ? (cur === null ? '' : cur) : set ? (over[k] ? 'yes' : 'no') : '';
      const dflt = has(e, 'def') ? `The default (${e.def ? 'yes' : 'no'})` : 'Not set';
      return `<select id="${id}" class="cfga-in" data-cfga="${esc(k)}" aria-label="${esc(e.label)}"><option value=""${val === '' ? ' selected' : ''}>${dflt}</option><option value="yes"${val === 'yes' ? ' selected' : ''}>Yes</option><option value="no"${val === 'no' ? ' selected' : ''}>No</option></select>`;
    }
    const val = has(CFGA.edit, k) ? (cur === null ? '' : cur) : set ? raw(e, over[k]) : '';
    const ph = has(e, 'def') ? 'Default: ' + raw(e, e.def) : 'Not set';
    const p = parsed(e, k);
    return `<input id="${id}" class="cfga-in${p.bad ? ' bad' : ''}" data-cfga="${esc(k)}" value="${esc(val)}" placeholder="${esc(ph)}" inputmode="${isList(e.type) ? 'text' : 'decimal'}" autocomplete="off" aria-label="${esc(e.label)}"${p.bad ? ` aria-invalid="true" aria-describedby="${id}-e"` : ''}>`
      + (p.bad ? `<span class="cfga-e" id="${id}-e">${esc(p.bad)}</span>` : '')
      + (set ? ` <button type="button" class="linkish small" data-act="cfga-clear" data-k="${esc(k)}">Back to the default</button>` : '');
  }

  function partTable(part, keys) {
    const D = CFGA.d, E = D.entries, over = D.over || {};
    const name = E[keys[0]].partName || part;
    const behind = D.reach && has(D.reach, part) && D.reach[part] !== D.v && keys.some(k => !E[k].secret);
    return `<section class="section" aria-labelledby="cfga-h-${esc(part)}"><h2 class="h2" id="cfga-h-${esc(part)}">${esc(name)} <code class="cfga-part">${esc(part)}</code></h2>
      ${behind ? `<p class="hint">The Forbidden Reach’s pages still have version ${D.reach[part] || 'none'} of this part’s numbers.</p>` : ''}
      <div class="tbl-wrap"><table class="tbl cfga-t"><thead><tr><th>Number</th><th>Allowed</th><th>Default</th><th>Value now</th><th>Change to</th></tr></thead><tbody>
      ${keys.map(k => { const e = E[k], set = has(over, k); return `<tr data-cfga-row="${esc(k)}"${set ? ' class="cfga-own"' : ''}>
        <td><b>${esc(e.label)}</b><br><code>${esc(k)}</code>${e.secret ? ' <span class="cfga-sec" title="Its value never reaches a player’s page">Server only</span>' : ''}${e.issue ? ` <a class="cfga-iss" href="${ISSUE(e.issue)}" target="_blank" rel="noopener">#${e.issue}</a>` : ''}</td>
        <td>${allowed(e)}</td>
        <td>${e.secret ? '<span class="hint">None: set it here</span>' : has(e, 'def') ? shown(e, e.def) + unit(e) : '<span class="hint">None</span>'}</td>
        <td>${shown(e, D.vals[k])}${D.vals[k] !== null && D.vals[k] !== undefined ? unit(e) : ''}${set ? '<br><span class="cfga-tag">Set here</span>' : ''}</td>
        <td>${field(k, e)}</td></tr>`; }).join('')}
      </tbody></table></div></section>`;
  }

  function who(D, by) { return by ? esc(D.names && D.names[by] || 'An admin (' + by.slice(0, 6) + '…)') : ''; }
  function logTable(D) {
    const E = D.entries || {};
    const line = c => {
      const e = E[c.k], l = e ? esc(e.label) : `<code>${esc(c.k)}</code>`;
      if (c.gone) return `<li>${l}: no longer a number (it was ${shown({}, c.a)})</li>`;
      const f = e || {};
      return `<li>${l}: ${shown(f, c.a)} → ${shown(f, c.b)}${c.o === 'set' ? ' <span class="cfga-tag">set here</span>' : c.o === 'clear' ? ' <span class="cfga-tag">back to the default</span>' : ''}</li>`;
    };
    const kind = x => x.kind === 'first' ? 'The first version' : x.kind === 'deploy' ? 'A deploy changed the entries' : who(D, x.by);
    if (!D.log || !D.log.length) return '<p class="hint">No versions yet.</p>';
    return `<div class="tbl-wrap"><table class="tbl cfga-log"><thead><tr><th>Version</th><th>When</th><th>Who</th><th>What changed</th><th>Note</th></tr></thead><tbody>
      ${D.log.map(x => `<tr data-cfga-v="${x.v}"><td>${x.v}</td><td>${esc(adminTime(x.t))}</td><td>${kind(x)}</td>
        <td>${x.ch && x.ch.length ? `<ul class="cfga-ch">${x.ch.map(line).join('')}</ul>` : '<span class="hint">Nothing</span>'}${x.dropped && x.dropped.length ? `<p class="hint">Values the new entries no longer allow were dropped: ${esc(x.dropped.join(', '))}.</p>` : ''}</td>
        <td>${x.note ? esc(x.note) : ''}</td></tr>`).join('')}
      </tbody></table></div>`;
  }

  function view() {
    const D = CFGA.d;
    const head = `<p class="eyebrow">Admin portal</p><h1 class="display">Citadel Ares numbers</h1>
      <p class="lede">Every balance number of Operation Citadel Ares, Pax Aeterna and Doctrina Imperii, held by the server. A change here reaches the server within 30 seconds and open pages at once, with no deploy. Each change is a new version, logged below with who made it, and every battle or order will record the version it used. Numbers marked Server only never reach a player’s page. Which numbers there are, their ranges and their defaults are the code’s (functions/ca-config.json).</p>
      <div class="row"><button type="button" class="btn ghost small" data-act="cfga-reload"${CFGA.busy ? ' disabled' : ''}>${CFGA.busy ? 'Fetching…' : 'Fetch again'}</button>${D ? `<span class="hint" id="cfga-ver">Version ${D.v}${D.t ? ' · since ' + esc(adminTime(D.t)) : ''}${D.by ? ' · by ' + who(D, D.by) : ''}</span>` : ''}</div>`;
    if (CFGA.err && !D) return head + `<p class="err" role="alert">${esc(CFGA.err)}</p>`;
    if (!D) return head + '<p class="hint">Fetching the numbers…</p>';
    const E = D.entries || {}, parts = {};
    for (const k of Object.keys(E).sort()) (parts[E[k].part] = parts[E[k].part] || []).push(k);
    const reachBehind = D.reach && Object.entries(D.reach).some(([, v]) => v !== D.v);
    const reach = D.reach === null ? '<p class="err" role="alert">The Forbidden Reach’s copy of these numbers could not be checked.</p>'
      : reachBehind ? `<div class="adm-ask" id="cfga-reach"><p>The Forbidden Reach’s pages do not have version ${D.v} of these numbers yet.</p><button type="button" class="btn small" data-act="cfga-sync"${CFGA.saving ? ' disabled' : ''}>Copy them into the Reach again</button></div>` : '';
    const P = pending(), n = P.n;
    const save = `<div class="cfga-save" id="cfga-save">
      ${CFGA.msg ? `<p class="ok" role="status">${esc(CFGA.msg)}</p>` : ''}${CFGA.warn ? `<p class="err" role="alert">${esc(CFGA.warn)}</p>` : ''}${CFGA.err ? `<p class="err" role="alert">${esc(CFGA.err)}</p>` : ''}
      ${n || P.bad.length ? `<p>${n ? `<b>${n} ${n === 1 ? 'change' : 'changes'}</b> not saved yet.` : ''}${P.bad.length ? ` ${P.bad.length} ${P.bad.length === 1 ? 'field needs' : 'fields need'} a number first.` : ''}</p>
        <label class="cfga-note">Note for the log (optional) <input id="cfga-note" maxlength="300" value="${esc(CFGA.note)}" autocomplete="off"></label>
        <div class="row"><button type="button" class="btn" data-act="cfga-save"${!n || P.bad.length || CFGA.saving ? ' disabled' : ''}>${CFGA.saving ? 'Saving…' : `Save as version ${D.v + 1}`}</button>
        <button type="button" class="btn ghost small" data-act="cfga-discard"${CFGA.saving ? ' disabled' : ''}>Discard the changes</button></div>` : ''}</div>`;
    const tables = Object.keys(parts).length ? Object.entries(parts).map(([p, ks]) => partTable(p, ks)).join('') : '<p class="hint">No numbers yet: each part adds its own to functions/ca-config.json.</p>';
    const log = `<section class="section" aria-labelledby="cfga-log-h"><h2 class="h2" id="cfga-log-h">Versions</h2><p class="hint">The last ${D.log ? D.log.length : 0}, newest first. Each is also in the Audit log.</p>${logTable(D)}</section>`;
    return head + reach + save + tables + log;
  }

  async function sendSave() {
    const D = CFGA.d, P = pending();
    if (!D || !P.n || P.bad.length || CFGA.saving) return;
    CFGA.saving = true; CFGA.msg = ''; CFGA.warn = ''; CFGA.err = ''; render();
    try {
      const r = await adminRequest({ op: 'caCfgSet', base: D.v, set: P.set, note: CFGA.note });
      CFGA.d = r.page; CFGA.edit = {}; CFGA.note = '';
      CFGA.msg = r.unchanged ? 'Nothing changed: those are the values already.' : `Saved as version ${r.v}: ${r.ch.length} ${r.ch.length === 1 ? 'number' : 'numbers'} changed.`;
      CFGA.warn = r.warn || '';
      toast(CFGA.msg);
    } catch (e) {
      CFGA.err = e && e.message || 'The numbers could not be saved.';
      if (e && e.details && e.details.code === 'ca_cfg_stale') { CFGA.err += ' Your changes are kept.'; CFGA.saving = false; await cfgaLoad(); return; }
    }
    CFGA.saving = false; render();
  }
  async function sendSync() {
    if (CFGA.saving) return;
    CFGA.saving = true; CFGA.msg = ''; CFGA.warn = ''; CFGA.err = ''; render();
    try { const r = await adminRequest({ op: 'caCfgSync' }); CFGA.d = r.page; CFGA.msg = `The Forbidden Reach has version ${r.v} of the numbers again.`; toast(CFGA.msg); }
    catch (e) { CFGA.err = e && e.message || 'The Forbidden Reach’s copy could not be written.'; }
    CFGA.saving = false; render();
  }

  /* typing keeps the value in CFGA.edit and redraws only the save bar, so the field keeps its focus */
  function drawSave() { const el = document.getElementById('cfga-save'); if (!el) return; const t = document.createElement('div'); t.innerHTML = view(); const n = t.querySelector('#cfga-save'); if (n) el.replaceWith(n); }
  document.addEventListener('input', e => {
    if (S.view !== 'admin-cacfg' || !S.isOwner) return;
    const t = e.target;
    if (t && t.id === 'cfga-note') { CFGA.note = t.value; return; }
    const k = t && t.dataset && t.dataset.cfga; if (!k) return;
    CFGA.edit[k] = t.value; CFGA.msg = ''; drawSave();
  });
  document.addEventListener('change', e => {
    if (S.view !== 'admin-cacfg' || !S.isOwner) return;
    const t = e.target, k = t && t.dataset && t.dataset.cfga; if (!k || t.tagName !== 'SELECT') return;
    /* a yes-or-no choice redraws the page. A text field's value is already kept as it is typed (input, above), and its
       change event comes as it loses focus, in the middle of the click that moves it: redrawing the save bar then would
       take away the note field or the Save button being clicked, and the typing or the click would go astray */
    CFGA.edit[k] = t.value; CFGA.msg = ''; render();
  });
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-act]'); if (!el || S.view !== 'admin-cacfg' || !S.isOwner) return;
    const a = el.dataset.act; if (!/^cfga-/.test(a)) return;
    if (a === 'cfga-reload') { CFGA.msg = ''; CFGA.warn = ''; CFGA.err = ''; cfgaLoad(); return; }
    if (a === 'cfga-clear') { CFGA.edit[el.dataset.k] = null; CFGA.msg = ''; render(); return; }
    if (a === 'cfga-discard') { CFGA.edit = {}; CFGA.note = ''; CFGA.msg = ''; CFGA.err = ''; render(); return; }
    if (a === 'cfga-save') { sendSave(); return; }
    if (a === 'cfga-sync') { sendSync(); return; }
  });

  return { view, pending };
};
