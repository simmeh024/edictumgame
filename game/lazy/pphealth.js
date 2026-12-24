/* ───────── Par Pari in the staff portal: the page (docs/par-pari.md › Par Pari in the staff portal; a lazy page,
   docs/game-source.md) ─────────
   Numbers › Par Pari: what the server counts of every match (functions/parpari.js ppHealth): each UTC day's matches,
   the nations playing, how many matches go to computer nations, the swaps and stand-ins, the attackers' wins, the Seals
   gained and lost and the pace they give, each group this season and each theme. Only admins open it, so it is not in
   the game's script: the game fetches this file the first time the page is shown (lzMod('pphealth')). The game keeps
   the page's state, the fetch, the menu's icon and the route (2026-12-22-pp-health.js). G is what the game lends this
   file (LZ_API.pphealth there). Nothing a player wrote is shown here but nations' counts. */
(window.EdictumLazy || (window.EdictumLazy = {})).pphealth = function (G) {
  'use strict';
  const { S, PPHA, esc, render, adminTime, pphaLoad, fmt0 } = G;
  const DAY = 864e5, WEEK = 7;
  const n = v => Number.isFinite(+v) ? +v : 0;
  const big = v => fmt0(n(v));
  const pct = (a, b) => n(b) > 0 ? `${Math.round(n(a) / n(b) * 100)}%` : '–';
  const signed = v => { const r = Math.round(n(v) * 10) / 10; return (r > 0 ? '+' : r < 0 ? '−' : '±') + Math.abs(r).toLocaleString('en-US'); };
  const dayName = d => new Date(d * DAY).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  /* the counters of the days given, added up (maps of counts too) */
  function sum(list) {
    const out = {};
    const add = (o, x) => { for (const [k, v] of Object.entries(x || {})) { if (v && typeof v === 'object') add(o[k] || (o[k] = {}), v); else o[k] = n(o[k]) + n(v); } };
    for (const x of list) add(out, x.c);
    return out;
  }
  /* the Seals into the ladder: the matches', and the Pots cashed in (ps; one paid because it was full is in ap) */
  const net = c => n(c.ap) - n(c.am) + n(c.bp) - n(c.bm) + n(c.ps);

  /* the pace: the attackers' Seals a match over the last week, as a day of every match the limit allows, and how long
     that is from Paper to the top group */
  function pace(D, c7) {
    const m = n(c7.m);
    if (!m) return '<p class="hint">No match in the last seven days yet: the pace shows once nations play.</p>';
    const per = (n(c7.ap) - n(c7.am) + n(c7.ps)) / m, most = n(D.most) || n(D.tickets), a = per * most, days = a > 0 ? Math.ceil(n(D.top) / a) : 0, gn = D.names && D.names.g || [], top = gn[gn.length - 1] || 'the top group';
    const flow = net(c7);
    return `<div class="adm-kpis">${[
      [signed(per), 'Seals an attack, on average'],
      [signed(a), `A day of all ${most} attacks`],
      [days ? `${days} ${days === 1 ? 'day' : 'days'}` : 'Never', `Paper to ${top} at that pace`],
      [signed(flow), 'Seals into the ladder, all matches'],
      [signed(m ? flow / m : 0), 'Seals into the ladder a match']].map(([v, l]) => `<div class="adm-kpi"><b class="num">${esc(String(v))}</b><span>${esc(l)}</span></div>`).join('')}</div>
      <p class="hint">Over the last seven days: attackers gained ${big(c7.ap)} Seals and lost ${big(c7.am)}; defenders gained ${big(c7.bp)} and lost ${big(c7.bm)}. ${big(c7.pc)} Pots were cashed in for ${big(c7.ps)} Seals more, counted in the pace. A match against a computer nation pays and costs half, and moves only the attacker.${days && days <= 28
        ? ` <b class="pphe-warn">At this pace a nation that plays every match reaches ${esc(top)} in ${days} days, sooner than a season lasts.</b>` : ''}</p>`;
  }

  function today(D, c) {
    const m = n(c.m), p = n(c.p1);
    return `<div class="adm-kpis">${[
      [big(m), 'Matches'], [big(p), 'Nations playing'], [big(c.nw), 'New to Par Pari'], [p ? (m / p).toFixed(1) : '–', 'Matches a nation'],
      [pct(c.n, m), 'Against computer nations'], [pct(c.aw, m), 'Won by the attacker'], [big(c.cap), `Played all ${n(D.tickets)}`], [big(c.ch), 'Challenges'], [big(c.rv), 'Revenges'], [big(c.fr), 'Friendly matches, not in the matches']]
      .map(([v, l]) => `<div class="adm-kpi"><b class="num">${esc(String(v))}</b><span>${esc(l)}</span></div>`).join('')}</div>`;
  }

  function days(D) {
    const cols = [['m', 'Matches'], ['p1', 'Nations'], ['nw', 'New'], ['n', 'Against computer nations', c => `${big(c.n)} <span class="hint">${pct(c.n, c.m)}</span>`],
      ['ch', 'Challenges'], ['rv', 'Revenges'], ['fr', 'Friendlies'], ['sw', 'Swaps'], ['si', 'Stood in'], ['aw', 'Attacker won', c => pct(c.aw, c.m)], ['dr', 'Drawn'],
      ['ap', 'Seals gained', c => big(n(c.ap) + n(c.bp) + n(c.ps))], ['am', 'Seals lost', c => big(n(c.am) + n(c.bm))], ['nt', 'Net', c => signed(net(c))], ['pc', 'Pots cashed in'],
      ['up', 'Promotions'], ['us', 'Upsets'], ['cap', `All ${n(D.tickets)}`]];
    return `<div class="tbl-wrap"><table class="tbl pphe-days"><thead><tr><th>Day (UTC)</th>${cols.map(([, l]) => `<th class="num">${esc(l)}</th>`).join('')}</tr></thead>
      <tbody>${D.days.map(x => `<tr${x.d === D.day ? ' class="pphe-today"' : ''}><td>${esc(dayName(x.d))}${x.d === D.day ? ' <span class="chip">today</span>' : ''}</td>${cols.map(([k, , f]) => `<td class="num">${f ? f(x.c) : big(x.c[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  function groups(D) {
    const total = D.groups.reduce((t, x) => t + n(x.n), 0), max = Math.max(1, ...D.groups.map(x => n(x.n)));
    return `<div class="tbl-wrap"><table class="tbl pphe-groups"><thead><tr><th>Group</th><th class="num">Nations</th><th class="num">Share</th><th class="num">Average Seals</th><th class="pphe-barh"><span class="u-sr">Nations, drawn</span></th></tr></thead>
      <tbody>${D.groups.map(x => `<tr><td>${esc((D.names.g || [])[x.g] || String(x.g))}</td><td class="num">${x.n == null ? '–' : big(x.n)}</td><td class="num">${x.n == null ? '–' : pct(x.n, total)}</td><td class="num">${x.n ? big(x.s) : '–'}</td>
        <td class="pphe-barc"><span class="pphe-bar" style="width:${Math.round(n(x.n) / max * 100)}%"></span></td></tr>`).join('')}</tbody></table></div>
      <p class="hint">${big(D.nations.season)} nations on the ladder this season, ${big(D.nations.all)} with a Par Pari record at all. A group shows “–” when it could not be counted.</p>`;
  }

  function themes(D, c7) {
    const th = c7.th || {}, tw = c7.tw || {}, list = Object.keys(D.names.th || {}).map(k => ({ k, m: n(th[k]), w: n(tw[k]) })).filter(x => x.m > 0).sort((a, b) => b.m - a.m);
    if (!list.length) return '<p class="hint">No match in a theme in the last seven days yet.</p>';
    const all = list.reduce((t, x) => t + x.m, 0);
    return `<div class="tbl-wrap"><table class="tbl pphe-themes"><thead><tr><th>Theme</th><th class="num">Matches</th><th class="num">Share</th><th class="num">Won by the attacker</th></tr></thead>
      <tbody>${list.map(x => { const r = x.w / x.m, odd = x.m >= 20 && (r >= 0.65 || r <= 0.35);
        return `<tr${odd ? ' class="pphe-odd"' : ''}><td>${esc(D.names.th[x.k])}</td><td class="num">${big(x.m)}</td><td class="num">${pct(x.m, all)}</td><td class="num">${pct(x.w, x.m)}${odd ? ' <span class="chip">look</span>' : ''}</td></tr>`; }).join('')}</tbody></table></div>
      <p class="hint">An attacker chooses the theme, so it wins more often than half where it knows its nation. A theme of 20 matches or more whose attackers win two in three, or one in three, is marked.</p>`;
  }

  function byGroup(D, c7) {
    const g = c7.g || {}, m = n(c7.m);
    if (!m) return '';
    return `<p class="hint pphe-bygroup">Matches by the attacker’s group, last seven days: ${(D.names.g || []).map((nm, i) => `${esc(nm)} ${big(g[String(i)])}`).join(' · ')}.</p>`;
  }

  function view() {
    const D = PPHA.d;
    const head = '<p class="eyebrow">Admin portal</p><h1 class="display">Par Pari</h1>';
    const bar = `<div class="row"><button type="button" class="btn ghost small" data-act="pphe-reload"${PPHA.busy ? ' disabled' : ''}>${PPHA.busy ? 'Counting…' : 'Count again'}</button>${D ? `<span class="hint">Counted ${esc(adminTime(D.now))}</span>` : ''}</div>`;
    if (!S.db) return head + '<div class="info">Par Pari’s numbers need a connection. This page works once the game is connected.</div>';
    if (PPHA.err) return head + bar + `<div class="info" role="alert">${esc(PPHA.err)}</div>`;
    if (!D || !Array.isArray(D.days)) return head + bar + '<p class="hint" role="status">Counting Par Pari’s matches…</p>';
    const c0 = (D.days.find(x => x.d === D.day) || { c: {} }).c, c7 = sum(D.days.slice(0, WEEK));
    const bf = D.bf || {};
    const since = `<p class="hint">Every match is counted as it is played since ${esc(adminTime(D.from))}; the ${big(bf.n)} matches before were counted once from the match records${bf.more ? ', the first ones only (the count stopped at its limit)' : ''}. Swaps and stand-ins are counted only from ${esc(adminTime(D.from))}: a match record does not keep them. Days are UTC days.</p>`;
    return head + bar + since
      + `<h2 class="h2">Today</h2>${today(D, c0)}`
      + `<h2 class="h2">The pace of the Seals</h2>${pace(D, c7)}`
      + `<h2 class="h2">The last ${D.days.length} days</h2>${days(D)}`
      + `<h2 class="h2">The groups this season</h2>${groups(D)}${byGroup(D, c7)}`
      + `<h2 class="h2">The themes, last seven days</h2>${themes(D, c7)}`;
  }

  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-act]'); if (!el || S.view !== 'admin-parpari' || !S.isOwner) return;
    if (el.getAttribute('data-act') === 'pphe-reload') { e.preventDefault(); pphaLoad(); }
  });
  return { view, sum, pace };
};
