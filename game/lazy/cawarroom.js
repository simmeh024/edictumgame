/* ───────── Citadel Ares: the War Room (#861; docs/ca-war-room.md; ideas 387, 443 and 491; a lazy page) ─────────
   One page for everything to do with war, where the war office was: the daily muster first (readiness, refits due, warnings),
   then the wars and demands with their score, the marches of the nation's own and those its border patrols have seen, the
   sieges, and what the last day cost. The war channels and the regular army's old cards come after them.
   It reads nothing of its own but the older battles of a day with many: the rest is what the page follows already. Each thing is
   worded and pressed where it belongs (the divisions' cards, the warning's, the war box), so a button here is the same button.
   The part that asks for this file is game/parts/js/2027-01-05-ca-war-room.js; G is what it lends this file. */
(window.EdictumLazy || (window.EdictumLazy = {})).cawarroom = function (G) {
  'use strict';
  const { S, CDV, CMR, CRF, COR, CWN, esc, lzMod, lzWait, regMs, fmtWait, fmtDate, peaceWhen, placePhrase, nameOf, enemies, territory, myId, cellOf, cabMine, sieged, sieging, siegeLeft, siegeStill, warnings, alertRow, refitNow, casus, channels, warOf, warBrief, dayMs, dayMeter, strip, front, joins, targets, groundItems, ground, cities, weary, reports, battles, battleList, caps, open } = G;
  const C = () => lzMod('cadivcore'), D = () => lzMod('cadivs'), R = () => lzMod('careadycore');
  const plural = (n, one, many) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
  const map = c => `<button type="button" class="linkish small" data-act="cab-show" data-c="${c}">Show on the map</button>`;
  const left = (t, now) => (t > now ? `in ${fmtWait(t - now)}` : 'any moment now');
  const meter = (n, of, bad) => `<span class="cwm-bar${bad ? ' bad' : ''}" aria-hidden="true"><i style="width:${of > 0 ? Math.min(100, Math.round(n / of * 100)) : 0}%"></i></span>`;

  const CSS = `
.cwm{display:grid;gap:26px}
.cwm .h2{margin:0 0 10px}.cwm>.section,.cwm .cas-office{margin-top:0}.cwm .cas-office{margin-bottom:16px}
.cwm-card{padding:16px 18px;background:var(--sheet);border:1px solid var(--rule);border-radius:4px;min-width:0}
.cwm-mu{border-color:var(--accent)}
.cwm-hd{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;justify-content:space-between}
.cwm-mg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px 26px}
.cwm-mg h3{margin:0 0 4px;font:600 12px/1.3 var(--f-mono);letter-spacing:.08em;text-transform:uppercase;color:var(--ink-2)}
.cwm-mg p{margin:0 0 6px}.cwm-mg ul{margin:0 0 8px;padding:0;list-style:none}.cwm-mg li{padding:3px 0;font-size:14px}
.cwm-v{font-family:var(--f-display);font-weight:650;font-size:20px;line-height:1.15}
.cwm-mu .cwm-hot{color:var(--down);font-weight:650}
.cwm-bar{display:block;height:8px;border-radius:4px;background:var(--track);overflow:hidden;margin:6px 0 8px}.cwm-bar i{display:block;height:100%;background:var(--accent)}.cwm-bar.bad i{background:var(--down)}
.cwm-two{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:26px 36px;align-items:start}
.cwm-side{display:grid;gap:26px;min-width:0}
.cwm-l{list-style:none;margin:0;padding:0;border-top:1px solid var(--rule)}
.cwm-l>li{padding:11px 0;border-bottom:1px solid var(--rule);min-width:0;overflow-wrap:anywhere}
.cwm-l p{margin:0 0 4px}.cwm-l .chip{margin-left:4px}
.cwm-in>li{border-left:3px solid var(--down);padding-left:11px}
.cwm h3.cwm-s{margin:14px 0 6px;font-size:15px}
.cwm .front{margin-bottom:14px}
.cwm summary.front-h{flex-wrap:wrap;cursor:pointer;list-style:none}.cwm summary.front-h::-webkit-details-marker{display:none}
.cwm summary.front-h:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.cwm .front-chips::after{content:"";width:9px;height:9px;margin:4px 2px 0 6px;border-right:2px solid var(--ink-2);border-bottom:2px solid var(--ink-2);transform:rotate(45deg);flex:none}
.cwm details[open]>summary .front-chips::after{transform:rotate(225deg);margin-top:9px}
.cwm-sc{flex:1 0 100%;display:grid;gap:5px;font-size:13px;color:var(--ink)}.cwm-sc .cwr-bar{display:block;height:7px;margin:0}
.cwm details[open]>summary .cwm-sc{display:none}
.cwm-f>summary{cursor:pointer;padding:9px 0;font-weight:600}
.cwm-n{display:flex;justify-content:space-between;gap:12px;align-items:baseline}.cwm-n b{font-variant-numeric:tabular-nums}
.cwm-n{margin:10px 0 4px}.cwm #cwm-marches>p.hint{margin-top:10px}
.cwm-old{border-top:1px solid var(--rule);padding-top:20px}.cwm-old .wo-strip{margin-top:12px}
.cwm-old summary{cursor:pointer}.cwm-old summary .h2{display:inline;margin:0 0 0 4px}.cwm-old details>.hint{margin:10px 0 0}
@media (max-width:900px){.cwm-two{grid-template-columns:minmax(0,1fr)}}
@media (max-width:700px){.cwm,.cwm-two,.cwm-side{gap:18px}.cwm .h2{font-size:19px;margin-bottom:6px}.cwm-card{padding:12px 13px}.cwm-mg{grid-template-columns:minmax(0,1fr);gap:0}
.cwm-mg>div{padding:9px 0;border-top:1px solid var(--rule)}.cwm-v{font-size:17px}.cwm-l>li{padding:8px 0;font-size:14px}.cwm-in>li{padding-left:9px}
.cwm .front{margin:0;border-width:0 0 1px;border-radius:0;border-color:var(--rule);background:none}.cwm .front-h,.cwm .front.calm .front-h{padding:9px 0;background:none}.cwm .front-b{padding:4px 0 10px}.cwm .front-nm b{font-size:17px}
.cwm summary .front-meta{display:none}.cwm details[open]>summary .front-meta{display:block}}`;
  function style() { if (!document.getElementById('cwm-css')) { const s = document.createElement('style'); s.id = 'cwm-css'; s.textContent = CSS; document.head.appendChild(s); } }

  /* ── the divisions, as their cards on the Cities page have them ── */
  const units = d => (d.s || []).reduce((t, sl) => t + Object.values((sl && sl.u) || {}).reduce((a, c) => a + (c > 0 ? c : 0), 0), 0);
  const divs = () => (CDV.army && CDV.head ? Object.entries(D().layout().divs).map(([id, d]) => ({ ...d, id })).filter(d => units(d) > 0).sort((a, b) => a.n - b.n) : null);

  /* ── the daily muster ── */
  const SHOW = 4, LIST = 12;
  function readyHTML(L, now) {
    const V = D().rdVals(), m = D().rdModsNow();
    const all = L.map(d => ({ d, v: R().rdView(V, d, m, R().rdFast(V, D().baseOf(d)), ms => regMs(ms), now) })).filter(x => x.v.max > 0);
    if (!all.length) return L.length ? '<p class="hint">Readiness cannot be shown just now.</p>' : '<p>No division of yours has a unit in it yet.</p>';
    const p = all.reduce((t, x) => t + x.v.p, 0), max = all.reduce((t, x) => t + x.v.max, 0), low = all.filter(x => x.v.p < x.v.max).sort((a, b) => a.v.p / a.v.max - b.v.p / b.v.max || a.d.n - b.d.n);
    return `<p class="cwm-v">${p} of ${plural(max, 'point', 'points')}</p>${meter(p, max)}`
      + (low.length ? `<ul>${low.slice(0, SHOW).map(({ d, v }) => `<li>${esc(C().divName(d))}: ${v.p} of ${v.max}${v.next ? `, the next ${esc(left(v.next, now))}` : ''}</li>`).join('')}</ul>${low.length > SHOW ? `<p class="hint">And ${plural(low.length - SHOW, 'more division', 'more divisions')} not at full readiness.</p>` : ''}`
        : `<p>${all.length === 1 ? 'Your division is' : `All ${all.length} divisions are`} at full readiness.</p>`);
  }
  /* battalions with a unit behind the current mark of its model (old), or with battered ones (bat: how many such units, #849), and those
     being refitted now */
  function refits() {
    const des = CRF.des || COR.des, out = { known: !!des, n: 0, d: 0, busy: 0, old: 0, bat: 0 };
    for (const d of Object.values((CDV.army && CDV.army.div) || {})) {
      let n = 0;
      for (const sl of (d && d.s) || []) { if (!sl) continue; if (sl.rf) { out.busy++; continue; }
        const r = des && Object.prototype.hasOwnProperty.call(des, sl.m) ? des[sl.m] : null, old = !!r && Object.entries(sl.u || {}).some(([k, c]) => c > 0 && Number(k) < r.mark), bt = sl.bt > 0 ? sl.bt : 0;
        if (old) out.old++; out.bat += bt; if (old || bt) n++; }
      if (n) { out.n += n; out.d++; }
    }
    return out;
  }
  function refitHTML() {
    const r = refits(), busy = r.busy ? `<p class="hint">${plural(r.busy, 'battalion is', 'battalions are')} in refit now.</p>` : '';
    if (!r.known) return `<p class="hint">${CRF.key ? 'Your designs are being read…' : 'You have no design to refit to yet.'}</p>${busy}`;
    if (!r.n) return `<p class="cwm-v">None</p><p>Every battalion ${r.busy ? 'not in refit ' : ''}is at the current mark of its model.</p>${busy}`;
    return `<p class="cwm-v">${plural(r.n, 'battalion', 'battalions')}</p><p>In ${plural(r.d, 'division', 'divisions')}${r.old ? `, ${r.old < r.n ? `${r.old} of them ` : ''}behind the current mark of ${r.old === 1 ? 'its model' : 'their models'}` : ''}${r.bat ? `${r.old ? ', and' : ','} with ${plural(r.bat, 'battered unit', 'battered units')}` : ''}.</p>`
      + (refitNow() ? '<p><button type="button" class="btn small" data-act="cwm-refit">Refit your divisions</button></p>' : '<p class="hint">A division is refitted at home, in a base with the factory for its units.</p>') + busy;
  }
  /* divisions that left their base as troops came, by its standing order (#860), and wait to be ordered home */
  const fell = () => (CMR.all ? [...CMR.all.values()].filter(m => m.fl && (m.st === 'go' || m.st === 'in')).length : 0);
  function warnHTML(now) {
    const W = warnings(), G1 = sieged(), f = fell(), L = [
      ...W.slice(0, SHOW).map(w => `Troops of ${nameOf(w.f)} are coming to your land ${placePhrase(w.c)}: there ${left(w.end, now)}.`),
      ...G1.map(b => `${b.nm} is under siege. The final storm comes ${siegeLeft(b.sg.end, now)}.`)];
    const n = W.length + G1.length, more = W.length - SHOW;
    return `<p class="cwm-v${n ? ' cwm-hot' : ''}">${n ? plural(n, 'warning', 'warnings') : 'None'}</p>`
      + (n ? `<ul>${L.map(t => `<li>${esc(t)}</li>`).join('')}</ul>${more > 0 ? `<p class="hint">And ${plural(more, 'more attack', 'more attacks')} on the way, under Marches.</p>` : ''}` : `<p>${CWN.err ? esc(CWN.err) : 'Your border patrols see no troops coming, and no base of yours is under siege.'}</p>`)
      + (f ? `<p class="hint">${f === 1 ? 'A division' : f + ' divisions'} fell back and ${f === 1 ? 'waits' : 'wait'} for your order to go home.</p>` : '');
  }
  function musterHTML(now) {
    const L = divs(), base = cabMine().length > 0;
    return `<section class="cwm-card cwm-mu" id="cwm-muster" aria-labelledby="cwm-mu-h"><div class="cwm-hd"><h2 class="h2" id="cwm-mu-h">Daily muster</h2><span class="hint">${esc(fmtDate(now))}</span></div>
      <div class="cwm-mg"><div><h3>Readiness</h3>${!base ? '<p>You have no military base yet, so no division.</p><p><button type="button" class="linkish small" data-act="go" data-v="cities">Found one on the Cities page</button></p>' : !L ? `<p class="hint">${CDV.err ? esc(CDV.err) : 'Your divisions are being read…'}</p>` : readyHTML(L, now)}</div>
      <div><h3>Refits due</h3>${base && L ? refitHTML() : '<p>None.</p>'}</div>
      <div><h3>Warnings</h3>${warnHTML(now)}</div></div></section>`;
  }

  /* ── wars and demands ── */
  function warsHTML(T, now) {
    const en = enemies(), cs = casus().replace(/<h2 class="h2" id="cas-o-h">([^<]*)<\/h2>/, '<h3 class="h3" id="cas-o-h">$1</h3>'), al = joins(T, now);
    const one = x => { const W = warOf(x.id), k = 'w:' + x.id; return front(x, T, now, { k, open: open(k), line: W ? `<span class="cwm-sc">${warBrief(W)}</span>` : '' }); };
    return `<section id="cwm-wars" aria-labelledby="cwm-w-h"><h2 class="h2" id="cwm-w-h">Wars and demands</h2>${en.length || al || cs ? cs + en.map(one).join('') + al : '<p class="muted">You are at war with nobody, and nobody demands anything of you.</p>'}</section>`;
  }

  /* ── marches: the nation's own, and those its border patrols have seen ── */
  const STATE = m => (m.st === 'back' ? (Number.isInteger(m.sb) ? 'Moving' : 'Going home') : m.st === 'go' ? (m.k === 'at' ? 'Attacking' : 'Moving') : m.hd ? (m.sg ? 'Besieging' : 'Holding') : 'Standing');
  function marchesHTML(now) {
    const W = warnings(), X = lzMod('camarchcore'), L = divs();
    const mine = (L || []).filter(d => d.mr).map(d => ({ d, m: D().marchOf(d) })), at = m => (!m ? Infinity : m.st === 'go' ? m.end : m.st === 'back' ? m.hm : Infinity);
    mine.sort((a, b) => at(a.m) - at(b.m) || a.d.n - b.d.n);
    const home = (L || []).length - mine.length;
    const row = ({ d, m }) => `<li data-div="${esc(d.id)}"><p><b>${esc(C().divName(d))}</b>${m ? ` <span class="chip${m.st === 'go' && m.k === 'at' ? ' war' : ''}">${STATE(m)}</span>` : ''}</p><p>${esc(D().whereText(d, m, now))}</p>${m ? `<p>${map(m.st === 'go' ? m.h[m.h.length - 1] : X.marchAt(m))}</p>${D().homeHTML(d, m, now)}` : ''}</li>`;
    const come = w => `<li data-warn="${esc(w.id)}"><p><b>Troops of ${esc(nameOf(w.f))}</b> <span class="chip war">${w.end > now ? esc(fmtWait(w.end - now)) : 'now'}</span></p><p>Coming to your land ${esc(placePhrase(w.c))}: there ${w.end > now ? 'at ' + esc(peaceWhen(w.end, now)) : 'any moment now'}.</p>${alertRow(w)}<p>${map(w.c)}</p></li>`;
    return `<section id="cwm-marches" aria-labelledby="cwm-m-h"><h2 class="h2" id="cwm-m-h">Marches</h2>${CDV.msg ? `<p class="war-msg" role="alert">${esc(CDV.msg)}</p>` : ''}
      ${W.length ? `<h3 class="cwm-s">Coming to your land</h3><ul class="cwm-l cwm-in">${W.map(come).join('')}</ul>` : ''}
      ${mine.length ? `<h3 class="cwm-s">Your own</h3><ul class="cwm-l">${mine.map(row).join('')}</ul>` : ''}
      <p class="hint">${W.length ? '' : 'Your border patrols see no troops coming. '}${!L ? 'Your divisions are being read…' : !L.length ? 'You have no division that can march yet.' : home ? `${home === 1 ? 'One division is' : home + ' divisions are'} at ${home === 1 ? 'its' : 'their'} base${home === 1 ? '' : 's'}.` : ''}${L && L.length ? ' <button type="button" class="linkish small" data-act="cwm-divs">Go to your divisions</button>' : ''}</p></section>`;
  }

  /* ── sieges, of a base and of a capital ── */
  function siegesHTML(now, items) {
    const L = [
      ...sieged().sort((a, b) => a.sg.end - b.sg.end).map(b => `<li class="cwm-on"><p><b>${esc(b.nm)}</b> <span class="chip war">Under siege</span></p><p>${esc(nameOf(b.sg.by))} besieges it. The final storm comes ${esc(siegeLeft(b.sg.end, now))}.${esc(siegeStill(b.sg.cp, now))} Win its hex back before then, and the siege is over.</p><p>${map(b.c)}</p></li>`),
      ...sieging().sort((a, b) => a.end - b.end).map(s => `<li><p><b>${esc(s.nm)}</b> <span class="chip">Your siege</span></p><p>Your final storm comes ${esc(siegeLeft(s.end, now))}.${esc(siegeStill(s.cp, now))} Hold the hex until then.</p><p>${map(s.c)}</p></li>`),
      ...items.map(t => `<li><p>${t}</p></li>`)];
    return `<section id="cwm-sieges" aria-labelledby="cwm-s-h"><h2 class="h2" id="cwm-s-h">Sieges</h2>${L.length ? `<ul class="cwm-l">${L.join('')}</ul>` : '<p class="muted">No base or capital of yours is under siege, and you besiege none.</p>'}</section>`;
  }

  /* ── what the last day cost ── the day is the one the limit on hexes taken goes by (gsWin) */
  function lost(now) {
    const since = now - dayMs(now), L = battles().filter(r => r.at >= since), by = new Map(); let n = 0, k = 0, w = 0;
    for (const r of L) { k += r.me.k || 0; w += r.me.w || 0; for (const u of r.me.hg ? [] : r.me.u || []) if (u.l > 0) { n += u.l; by.set(u.m, (by.get(u.m) || 0) + u.l); } }
    const have = Object.values(D().counts(CDV.head)).reduce((t, a) => t + Object.values(a).reduce((x, c) => x + c, 0), 0);
    return { L, n, k, w, have, by: [...by].sort((a, b) => b[1] - a[1]) };
  }
  /* the nation's land others took in that time, by who took it: each hex counts once for whoever took it */
  function landLost(T, now) {
    const since = now - dayMs(now), me = myId(), by = new Map(), hex = new Set();
    for (const x of T.list) { if (x.id === me) continue; for (const e of (x.n && x.n.conq) || []) if (e && !e.n && e.d === me && e.t >= since && e.t <= now) { hex.add(e.c); (by.get(x.id) || by.set(x.id, new Set()).get(x.id)).add(e.c); } }
    return { n: hex.size, by: [...by].map(([id, s]) => [id, s.size]).sort((a, b) => b[1] - a[1]) };
  }
  function lossesHTML(T, now) {
    const h = Math.round(dayMs(now) / 3600000), U = CDV.head ? lost(now) : null, H = landLost(T, now), had = U ? U.n + U.have : 0, name = m => (C().CAT[m] || { name: m }).name;
    const won = U ? U.L.filter(r => r.w).length : 0;
    /* what it can still lose in a day (#849), by the server's own count and rules once they are here */
    const X = caps(), lo = X ? X.M.landOf(X.day, now) : null, ln = lo ? Object.keys(lo).length : H.n, most = X ? X.M.landMost(X.V) : Infinity, shut = X ? X.M.landFull(X.day, X.V, now) : 0;
    const by = lo ? [...Object.values(lo).reduce((m, x) => m.set(x.u, (m.get(x.u) || 0) + 1), new Map())].sort((a, b) => b[1] - a[1]) : H.by;
    const more = X && U && U.have ? X.M.unitsLeft(X.day, X.V, { have: U.have, t: now, win: X.win }) : Infinity;
    const units = more === Infinity ? '' : `<p class="hint" id="cwm-more">${more > 0 ? `In your defence ${more === 1 ? 'one more unit' : `${more.toLocaleString('en-US')} more units`} can be destroyed for now. Beyond that yours are battered, not lost.` : 'You have lost as many units in your defence as a day can cost you. Until some of that time is over yours are battered, not lost.'}</p>`;
    return `<section id="cwm-losses" aria-labelledby="cwm-l-h"><h2 class="h2" id="cwm-l-h">Today’s losses</h2><p class="hint">In the last ${h} hours.</p>
      ${U ? `<p class="cwm-n"><span>Units lost</span><b>${U.n ? `${U.n.toLocaleString('en-US')} of ${had.toLocaleString('en-US')}` : 'None'}</b></p>${U.n ? meter(U.n, had, true) : ''}
      <p class="hint">${U.L.length ? `${plural(U.L.length, 'battle', 'battles')}, ${won} won.` : 'No battle of yours.'}${U.n ? ` ${esc(U.by.slice(0, 3).map(([m, c]) => `${name(m)}: ${c}`).join(', '))}${U.by.length > 3 ? ' and others' : ''}.` : ''}${U.k || U.w ? ` ${U.k.toLocaleString('en-US')} soldiers killed, ${U.w.toLocaleString('en-US')} wounded.` : ''}</p>${units}` : '<p class="hint">Your army is being read…</p>'}
      <p class="cwm-n"><span>Hexes lost</span><b>${most < Infinity ? `${ln} of ${most}` : ln || 'None'}</b></p>${ln && most < Infinity ? meter(ln, most, true) : ''}${ln ? `<p class="hint">${esc(by.slice(0, 3).map(([id, c]) => `${nameOf(id)}: ${c}`).join(', '))}${by.length > 3 ? ' and others' : ''}.</p>` : ''}
      ${most < Infinity ? `<p class="hint" id="cwm-shut">${shut ? `That is the most you can lose in ${h} hours, to all your enemies together. The next hex can be taken ${shut > now ? `in ${esc(fmtWait(shut - now))}` : 'now'}.` : `The most you can lose in ${h} hours, to all your enemies together. A hex you win back does not count.`}</p>` : ''}
      ${dayMeter(S.nation, now)}
      ${U && U.L.length ? `<details class="cwm-f" data-uxk="fights"${open('fights') ? ' open' : ''}><summary>The battles (${U.L.length})</summary>${battleList(U.L.slice(0, LIST)) || lzWait('careport', 'your battles')}${U.L.length > LIST ? `<p class="hint">These are the ${LIST} latest.</p>` : ''}</details>` : ''}</section>`;
  }

  /* ── the page ── */
  const HEAD = '<header class="vh"><p class="eyebrow">Ministry of war</p><h1>The War Room</h1>';
  const side = (T, now, items) => marchesHTML(now) + siegesHTML(now, items.filter(([k]) => k === 'siege').map(([, t]) => t)) + lossesHTML(T, now);
  function page(now) {
    const n = S.nation;
    if (cellOf(n.loc) < 0) return `${HEAD}<p>${esc(n.name || 'Your nation')} is not on the map yet, so it has no army in the field.</p></header>`;
    const T = territory(); if (T.byId[myId()] === undefined) return `${HEAD}<p>${esc(n.name)} holds no land, so it has no front.</p></header>`;
    style();
    const e = enemies().length, items = groundItems(T, now), W = warnings().length, ch = channels();
    const lede = `${e ? `${e === 1 ? 'One war is' : e + ' wars are'} on.` : 'You are at peace with everyone.'}${W ? ` ${W === 1 ? 'An attack is' : W + ' attacks are'} on the way to your land.` : ''} Everything your army can tell you is here.`;
    const tg = e ? targets(T, now).replace(/<div class="gs-meter">[\s\S]*?<\/div>/, '') : '';
    return `${HEAD}<p>${lede}</p></header><div class="cwm" data-ca="ca1">${musterHTML(now)}
      <div class="cwm-two"><div>${warsHTML(T, now)}</div><div class="cwm-side" id="cwm-side">${side(T, now, items)}</div></div>${ch}
      <section class="cwm-old" aria-labelledby="cwm-o-h"><details data-uxk="army"${open('army') ? ' open' : ''}><summary><h2 class="h2" id="cwm-o-h">The regular army</h2></summary><p class="hint">What it can do without your divisions, with its own readiness, and how the war weighs on the nation.</p>
      ${strip(now)}<div class="wo-grid"><div>${tg}${weary(now)}</div><div>${ground(T, now, items.filter(([k]) => k !== 'siege'))}${cities()}${reports()}</div></div></details></section></div>`;
  }
  /* the pieces whose words count down, drawn again on their own each minute; one that holds the focus is left as it is */
  function again(now) {
    const T = territory(), put = (id, h) => { const el = document.getElementById(id); if (!el || el.contains(document.activeElement)) return; if (id === 'cwm-muster') el.outerHTML = h; else el.innerHTML = h; };
    if (T.byId[myId()] === undefined) return;
    put('cwm-muster', musterHTML(now)); put('cwm-side', side(T, now, groundItems(T, now)));
  }
  return { page, again, refits, lost, landLost, muster: musterHTML, marches: marchesHTML, sieges: siegesHTML, losses: lossesHTML, HEAD };
};
