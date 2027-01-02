/* ───────── Citadel Ares: the Armed Forces page (#806; docs/ca-army.md; ideas 19, 58, 128 and 279; a lazy page) ─────────
   The nation's whole army on one page, in two views. Simple, which a player starts with: a line for each division with its strength
   in one number, its readiness and a Refit button. Expert: the Order of Battle, a tree of bases, their divisions and the battalions
   in them, with each battalion's strength, experience, marks and the sections of every mark; what a division is strong and weak at;
   the self-defence its models carry; and the battle formula's counter table.
   It has no rule of its own and sends nothing of its own. The divisions are the ones their cards on the Cities page show
   (game/lazy/cadivs.js, which draws the same cards here, with the same buttons), a refit is the refits' (game/lazy/carefits.js), and the
   strength is worked out with the server's own rules (castrcore, written from functions/ca-strength-core.js, and cabattle).
   The part that asks for this file is game/parts/js/2027-01-09-ca-army.js; G is what it lends this file. */
(window.EdictumLazy || (window.EdictumLazy = {})).caarmy = function (G) {
  'use strict';
  const { S, CDV, CAB, CAB_LV, COR, CRF, esc, caCfg, cabMine, lzMod, regMs, fmtWait, fmtPopShort, cellOf, title, locked, expert, open } = G;
  const C = () => lzMod('cadivcore'), D = () => lzMod('cadivs'), R = () => lzMod('careadycore'), X = () => lzMod('castrcore'), B = () => lzMod('cabattle'), RX = () => lzMod('carefits');
  const own = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
  const fin = x => typeof x === 'number' && Number.isFinite(x);
  const n0 = v => Math.round(v).toLocaleString('en-US');
  const plural = (n, one, many) => `${n0(n)} ${n === 1 ? one : many}`;
  const units = s => (s || []).reduce((t, sl) => t + C().slotCount(sl), 0);
  /* n units of these models in the word of their branch (squads, tanks, guns), or units where they differ */
  const amount = (n, ms) => { const br = [...new Set(ms.map(m => (C().CAT[m] || {}).branch))], w = br.length === 1 && own(C().UNIT_WORDS, br[0]) ? C().UNIT_WORDS[br[0]] : ['unit', 'units']; return plural(n, w[0], w[1]); };
  /* a strength as it is said: whole, and one below 1 as just that */
  const say = s => (s === null ? '–' : s > 0 && s < 1 ? 'under 1' : n0(s));
  const sr = t => `<span class="u-sr">${t}</span>`;

  const CSS = `
.cay{display:grid;gap:24px}.cay .h2{margin:0 0 6px}
.cay-top{display:flex;flex-wrap:wrap;gap:14px 24px;align-items:flex-end;justify-content:space-between}
.cay-fig{display:flex;flex-wrap:wrap;gap:12px 30px;margin:0;padding:0;list-style:none}.cay-fig b{display:block;font-family:var(--f-display);font-weight:650;font-size:26px;line-height:1.1;font-variant-numeric:tabular-nums}.cay-fig span{font-size:13px;color:var(--ink-2)}
.cay-sw{display:flex;align-items:center;gap:10px}.cay-sw .lbl{margin:0}
.cay-l{list-style:none;margin:10px 0 0;padding:0;border-top:1px solid var(--rule)}
.cay-d{display:grid;grid-template-columns:40px minmax(0,1.5fr) 92px minmax(0,1.1fr) minmax(0,1.7fr);gap:6px 18px;align-items:center;padding:12px 0;border-bottom:1px solid var(--rule)}
.cay-sym{width:40px;height:28px;color:var(--ink-2)}.cay-sym svg{display:block;width:100%;height:100%}
.cay-nm{min-width:0;overflow-wrap:anywhere}.cay-nm b{font-size:16px;margin-right:3px}.cay-nm .hint{display:block;margin-top:2px}
.cay-st{text-align:right;font-size:12px;color:var(--ink-2)}.cay-st b{display:block;font-family:var(--f-display);font-weight:650;font-size:22px;line-height:1.1;color:var(--ink);font-variant-numeric:tabular-nums}
.cay-rd{font-size:13.5px}.cay-pips{display:flex;gap:4px;margin-bottom:4px}.cay-pips i{width:14px;height:8px;border-radius:2px;background:var(--track);border:1px solid var(--rule-2)}.cay-pips i.on{background:var(--accent);border-color:var(--accent)}
.cay-rf{font-size:13.5px;min-width:0}.cay-rf .btn{margin:0 8px 4px 0}.cay-rf .war-msg{margin:6px 0 0}
.cay details>summary{cursor:pointer;list-style:none;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;padding:10px 0 10px 20px;position:relative}.cay details>summary::-webkit-details-marker{display:none}
.cay details>summary::before{content:"";width:7px;height:7px;position:absolute;top:17px;left:3px;border-right:2px solid var(--ink-2);border-bottom:2px solid var(--ink-2);transform:rotate(-45deg)}.cay details[open]>summary::before{top:14px;transform:rotate(.125turn)}
.cay details>summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.cay summary h3{margin:0;font-family:var(--f-display);font-size:20px;line-height:1.2}.cay summary .cay-sm{font-size:13.5px;color:var(--ink-2)}.cay summary .cay-sm b{color:var(--ink);font-variant-numeric:tabular-nums}
.cay-b{border-top:2px solid var(--rule-2)}
.cay-tree{list-style:none;margin:0 0 14px;padding:0 0 0 20px}.cay-tree>li{border-top:1px solid var(--rule)}.cay-tree .cdv-div{margin:0 0 14px 20px}.cay-in{margin:0 0 14px 20px}
.cay-mk{flex-basis:100%;display:grid;gap:8px;margin:2px 0 4px;padding-left:10px;border-left:2px solid var(--rule)}.cay-mk p{margin:0;font-size:13px;color:var(--ink-2)}.cay-mk p b{color:var(--ink)}
.cay-secs{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:4px 14px;margin:3px 0 0;padding:0;list-style:none;font-size:12px;color:var(--ink-2)}
.cay-lv{display:flex;gap:3px;margin-top:2px}.cay-lv i{flex:0 0 14px;height:6px;border:1px solid var(--rule-2);border-radius:3px;background:var(--track)}.cay-lv i.on{background:var(--gold,var(--accent));border-color:var(--gold,var(--accent))}
.cay-tags{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0;padding:0;list-style:none}.cay-tags li{font-size:12.5px;line-height:1.3;padding:3px 8px;border:1px solid var(--rule-2);border-radius:3px}.cay-tags .up{border-color:var(--up);color:var(--up)}.cay-tags .dn{border-color:var(--down);color:var(--down)}
.cay-sd{margin:6px 0;font-size:13px}
.cay-t{border-collapse:collapse;width:100%;max-width:640px;margin:10px 0 4px;font-size:14px}.cay-t caption{text-align:left;font-weight:600;padding:0 0 4px}.cay-t th,.cay-t td{padding:8px 10px;border-top:1px solid var(--rule);text-align:right;font-variant-numeric:tabular-nums}.cay-t th:first-child{text-align:left;padding-left:0}.cay-t thead th{font-weight:500;font-size:12.5px;color:var(--ink-2);border-top:0}.cay-t .up{color:var(--up)}.cay-t .dn{color:var(--down)}
@media (max-width:900px){.cay-d{grid-template-columns:40px minmax(0,1fr) 84px;align-items:start}.cay-rd{grid-column:2}.cay-rf{grid-column:2/-1}}
@media (max-width:700px){.cay{gap:18px}.cay .h2{font-size:19px}.cay-fig{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 18px;width:100%}.cay-fig b{font-size:21px}
.cay-l{margin-top:6px}.cay-d{grid-template-columns:30px minmax(0,1fr) auto;gap:4px 10px;padding:9px 0}.cay-sym{width:30px;height:21px;margin-top:2px}.cay-nm b{font-size:15px}.cay-st b{font-size:18px}.cay-rd{display:flex;flex-wrap:wrap;gap:2px 8px;align-items:center;grid-column:2/-1}.cay-pips{margin:0}.cay-pips i{width:10px}
.cay summary h3{font-size:17px}.cay-tree{padding-left:8px}.cay-tree .cdv-div,.cay-in{margin-left:0}.cay-t{font-size:13px}.cay-t th,.cay-t td{padding:7px 5px}}`;
  function style() { if (!document.getElementById('cay-css')) { const s = document.createElement('style'); s.id = 'cay-css'; s.textContent = CSS; document.head.appendChild(s); } }

  /* ── strength, with the server's rules ── */
  /* the designs the nation has: the records the game follows, and the blueprint of each tier I model it has none of, as the server
     reads them (functions/ca-designs.js designsOf). null while they are not in */
  function designs() {
    const rec = COR.des || CRF.des, O = lzMod('caordercore');
    if (!rec || !O) return null;
    const out = { ...rec };
    for (const [m, M] of Object.entries(O.ORD_MODELS)) if (M.bp && !own(out, m) && own(C().CAT, m)) out[m] = { br: C().CAT[m].branch, tier: M.tier, mark: 1, mk: { 1: { sb: 0, sec: [0, 0, 0, 0, 0, 0] } } };
    return out;
  }
  /* what the strengths are worked out with, or why there are none yet: {cfg, des, why: '' | 'wait' | 'unset'} */
  function facts() {
    const N = X().strCfg(k => caCfg(k)), des = designs();
    return { cfg: N.cfg, des, why: N.missing.length || !X().strOk(N.cfg) ? 'unset' : des ? '' : 'wait' };
  }
  const morale = b => { const a = CDV.army && CDV.army.bm; return own(a, b) && fin(a[b]) ? a[b] : undefined; };
  /* battalion sl's strength at base b, with that base's morale (castrcore slotStrength), or null */
  const slotOf = (F, sl, b) => (F.why ? null : X().slotStrength(sl, F.des, X().moraleOf(morale(b), F.cfg), F.cfg, B().baseRating));
  const sum = (F, s, b) => (F.why ? null : s.reduce((t, sl) => t + slotOf(F, sl, b).s, 0));

  /* ── a division in a few words ── */
  const SYM = (() => {
    const box = '<rect x="2" y="2" width="36" height="24" rx="1.5"/>', cross = '<path d="M2 2 38 26M38 2 2 26"/>', oval = '<ellipse cx="20" cy="14" rx="11" ry="6.5"/>', dot = '<circle cx="20" cy="14" r="4" fill="currentColor" stroke="none"/>';
    const svg = p => `<svg viewBox="0 0 40 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true" focusable="false">${box}${p}</svg>`;
    return { infantry: svg(cross), armoured: svg(oval), artillery: svg(dot), mechanised: svg(cross + oval), mixed: svg('<path d="M2 26 38 2"/>' + dot), forming: svg('') };
  })();
  const type = d => C().divType(d.s, C().CAT, { tierBase: caCfg('battle.tier.base') });
  /* where it is, or what it is busy with */
  function state(d) {
    if (d.mr) {
      const m = D().marchOf(d);
      return !m ? 'on a march' : m.st === 'back' ? (Number.isInteger(m.sb) ? 'leaving land it was let over' : 'on its way home') : m.st === 'go' ? (m.k === 'at' ? 'on its way to attack' : 'on a march') : m.hd ? (m.sg ? 'besieging a base' : 'holding a hex') : 'in the field';
    }
    return C().inDrill(d) ? 'in a drill' : d.s.some(sl => sl.rf) ? 'in refit' : D().baseOf(d) ? 'at its base' : 'at the capital, with no base';
  }
  const ready = (d, now) => R().rdView(D().rdVals(), d, D().rdModsNow(), R().rdFast(D().rdVals(), D().baseOf(d)), ms => regMs(ms), now);
  const next = (v, now) => (v.next ? ` · next in ${esc(fmtWait(Math.max(0, v.next - now)))}` : '');
  const all = L => Object.entries(L.divs).map(([id, d]) => ({ ...d, id })).sort((a, b) => a.n - b.n);

  /* ── the simple view: a line for each division ── */
  function rowHTML(L, F, d, now) {
    const base = D().baseOf(d), v = ready(d, now), n = units(d.s), rf = RX() ? RX().brief(L, d) : null, t = type(d);
    return `<li class="cay-d" data-id="${esc(d.id)}"><span class="cay-sym">${SYM[t] || SYM.mixed}</span>
      <div class="cay-nm"><b>${esc(C().divName(d))}</b> <span class="chip">${esc(C().DIV_TYPES[t])}</span> <span class="hint">${base ? esc(base.nm || 'A military base') + ', ' : ''}${esc(state(d))} · ${esc(amount(n, d.s.map(sl => sl.m)))}</span></div>
      <p class="cay-st"><b>${say(sum(F, d.s, d.b))}</b> strength</p>
      <div class="cay-rd">${v.max === null ? '<span class="hint">Readiness is not set yet</span>' : `<span class="cay-pips" aria-hidden="true">${Array.from({ length: v.max }, (_, i) => `<i${i < v.p ? ' class="on"' : ''}></i>`).join('')}</span><span>${sr('Readiness: ')}${v.p} of ${v.max}<span class="hint">${v.next ? next(v, now) : ' · ready'}</span></span>`}</div>
      <div class="cay-rf">${!n ? '<span class="hint">No battalions yet</span>' : !base ? '<span class="hint">Without a base it cannot be refitted</span>' : rf ? rf.html : '<span class="hint">…</span>'}</div></li>`;
  }
  function simpleHTML(L, F, now) {
    const l = all(L), left = RX() ? RX().left() : '';
    return `<section aria-labelledby="cay-d-h"><h2 class="h2" id="cay-d-h">Your divisions</h2>
      <p class="hint">Strength is the units, their marks and experience and the morale of their base in one number. Readiness points pay for marches. A refit brings units to their newest mark; the division cannot march until it is done.</p>
      ${l.length ? `<ul class="cay-l">${l.map(d => rowHTML(L, F, d, now)).join('')}</ul>` : '<p>You have no division yet. Form one from the battalions in a base’s reserve.</p><p><button type="button" class="btn small" data-act="cay-divs">Go to your bases</button></p>'}${left}</section>`;
  }

  /* ── the expert view: the Order of Battle ── */
  const OFF = () => lzMod('cabureaucore');
  const office = m => { const K = OFF(); return K ? Object.values(K.OFFICES).find(o => o.tiers.some(t => t.some(x => x.id === m))) || null : null; };
  const levels = n => `<span class="cay-lv" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}</span>`;
  /* a battalion's strength, mark by mark, with the sections of each mark (#815) */
  function marksHTML(F, sl, b) {
    const S1 = slotOf(F, sl, b);
    if (!S1) return '';
    const K = OFF(), O = office(sl.m), rec = F.des[sl.m];
    const line = x => {
      const sec = own(rec && rec.mk, String(x.mk)) && Array.isArray(rec.mk[x.mk].sec) ? rec.mk[x.mk].sec : null, names = O && O.sections ? O.sections.concat([K.SELF_DEFENCE_SECTION]) : null;
      const up = sec && names ? names.map((s, i) => [s.name, sec[i] || 0]).filter(s => s[1] > 0) : [];
      return `<div><p><b>Mk ${x.mk}</b> · ${esc(amount(x.c, [sl.m]))} · strength <b>${say(x.s)}</b>${sec && names && !up.length ? ' · as drawn, no section upgraded' : ''}</p>${up.length ? `<ul class="cay-secs">${up.map(([t, n]) => `<li>${esc(t)}${sr(`: level ${n} of 5`)}${levels(n)}</li>`).join('')}</ul>` : ''}</div>`;
    };
    return `<div class="cay-mk">${S1.by.map(line).join('')}</div>`;
  }
  /* what a division is strong and weak at, as tags (idea 58), and the self-defence its models carry and still lack (idea 128) */
  function tagsHTML(F, tr, d) {
    const tag = (l, k, w) => l.map(x => `<li class="${k}">${/^(against|on|in) /.test(x.t) ? `${w} ` : sr(w + ': ')}${esc(x.t)}</li>`).join('');
    const tags = tag(tr.strong, 'up', 'Strong') + tag(tr.weak, 'dn', 'Weak'), K = OFF(), seen = new Map();
    if (K && F.des) for (const sl of d.s) for (const mk of Object.keys(sl.u || {})) {
      const r = F.des[sl.m], s = own(r && r.mk, mk) && Array.isArray(r.mk[mk].sec) ? r.mk[mk].sec[K.SELF_DEFENCE] || 0 : 0;
      seen.set(sl.m, Math.min(seen.has(sl.m) ? seen.get(sl.m) : 5, s));
    }
    const sd = [...seen].map(([m, n]) => { const O = office(m), L = (O && O.defence) || [], nm = (C().CAT[m] || { name: m }).name, low = t => String(t).replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase()); return !L.length ? '' : `${nm}: ${n ? `${low(L[n - 1])} (level ${n} of 5)` : 'none yet'}${n < 5 ? `, still without ${low(L[n])}` : ''}`; }).filter(Boolean);
    return (tags ? `<ul class="cay-tags" aria-label="Strong and weak at">${tags}</ul>` : '') + (sd.length ? `<p class="cay-sd"><b>Self-defence</b> <span class="hint">${esc(sd.join('. '))}.</span></p>` : '');
  }
  const more = (F, b) => ({ bat: sl => marksHTML(F, sl, b), tags: (tr, d) => tagsHTML(F, tr, d) });
  /* a part that folds; its line has an id, so that a redraw leaves the focus on it */
  const fold = (k, cls, head, body) => `<details class="${cls}" data-uxk="${esc(k)}"${open(k) ? ' open' : ''}><summary id="cay-s-${esc(k.replace(':', '-'))}">${head}</summary>${body}</details>`;
  function nodeHTML(L, lim, F, d, now) {
    const v = ready(d, now);
    return `<li>${fold('d:' + d.id, 'cay-dv', `<b>${esc(C().divName(d))}</b> <span class="chip">${esc(C().DIV_TYPES[type(d)])}</span> <span class="cay-sm">strength <b>${say(sum(F, d.s, d.b))}</b>${v.max === null ? '' : ` · readiness <b>${v.p} of ${v.max}</b>`} · ${esc(plural(d.s.length, 'battalion', 'battalions'))} · ${esc(state(d))}</span>`, D().card(L, lim, d, more(F, d.b)))}</li>`;
  }
  function baseHTML(L, lim, F, b, now) {
    const l = C().divsAt(L, b.id), r = L.rs[b.id] || [], m = morale(b.id), st = F.why ? null : l.concat([{ s: r }]).reduce((t, d) => t + sum(F, d.s, b.id), 0);
    return fold('b:' + b.id, 'cay-b', `<h3>${esc(b.nm || 'A military base')}</h3> <span class="chip">${esc(CAB_LV[b.lv] || CAB_LV[1])}</span> <span class="cay-sm">${l.length} of ${esc(plural(lim.divs[b.id] || 0, 'division', 'divisions'))} · strength <b>${say(st)}</b>${m === undefined ? '' : ` · morale <b>${n0(m)} of 100</b>`}</span>`,
      `<ul class="cay-tree">${l.map(d => nodeHTML(L, lim, F, d, now)).join('')}<li>${fold('r:' + b.id, 'cay-dv', `<b>Reserve</b> <span class="cay-sm">${r.length ? `strength <b>${say(sum(F, r, b.id))}</b> · ${esc(plural(r.length, 'battalion', 'battalions'))}` : 'no battalions'}</span>`, `<div class="cay-in">${D().reserve(L, lim, b, more(F, b.id))}</div>`)}</li></ul>`);
  }
  /* the battle formula's tables as they are set: each branch against each, and on each ground */
  const BR = { infantry: 'Infantry', tanks: 'Tanks', artillery: 'Artillery', ships: 'Ships', planes: 'Planes' };
  function counterHTML() {
    const list = C().DIV_BRANCHES, T = D().tables(), all5 = B().BRANCHES, ok = (o, n) => list.every(b => Array.isArray(o[b]) && o[b].length === n && o[b].every(fin));
    const pc = v => { const p = Math.round(v * 100); return !p ? '<td>–' + sr(' no difference') + '</td>' : `<td class="${p > 0 ? 'up' : 'dn'}">${p > 0 ? '+' : '−'}${Math.abs(p)}%</td>`; };
    const table = (cap, heads, row) => `<table class="cay-t"><caption>${cap}</caption><thead><tr><th scope="col">Yours</th>${heads.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${list.map(b => `<tr><th scope="row">${BR[b]}</th>${row(b).map(pc).join('')}</tr>`).join('')}</tbody></table>`;
    const a = ok(T.counter, all5.length) ? table('Against another branch', list.map(b => BR[b]), b => list.map(x => T.counter[b][all5.indexOf(x)])) : '', g = ok(T.terrain, 4) ? table('On the ground', ['Open', 'Hills', 'Mountains', 'Forest'], b => T.terrain[b].map(x => x - 1)) : '';
    return `<section aria-labelledby="cay-c-h"><h2 class="h2" id="cay-c-h">Counter table</h2>${a || g ? `<p class="hint">How much better or worse a branch fights, against what it meets and where it fights. The self-defence of a model makes its weaknesses against other branches smaller.</p>${a}${g}` : '<p class="muted">The numbers of the battle formula are not set yet.</p>'}</section>`;
  }
  function expertHTML(L, lim, F, now) {
    const homeless = all(L).filter(d => !D().baseOf(d));
    return `<section aria-labelledby="cay-o-h"><h2 class="h2" id="cay-o-h">Order of Battle</h2><p class="hint">Your bases, the divisions at each and the battalions in them. Open a division for its battalions, their marks and sections, and every order you can give it.</p>
      ${cabMine().map(b => baseHTML(L, lim, F, { id: b.id, nm: b.nm, lv: b.lv || 1 }, now)).join('')}
      ${homeless.length ? fold('b:capital', 'cay-b', `<h3>At the capital</h3> <span class="cay-sm">${esc(plural(homeless.length, 'division', 'divisions'))} with no base</span>`, `<p class="hint cay-in">Their base fell, and no other had room. They move into the next base with room.</p><ul class="cay-tree">${homeless.map(d => nodeHTML(L, lim, F, d, now)).join('')}</ul>`) : ''}</section>${counterHTML()}`;
  }

  /* ── the page ── */
  const HEAD = '<header class="vh" data-ca="ca1"><p class="eyebrow">Ministry of war</p><h1>Armed Forces</h1>';
  function topHTML(L, F, now) {
    const l = all(L), rs = Object.entries(L.rs || {}), inDiv = F.why ? null : l.reduce((t, d) => t + sum(F, d.s, d.b), 0), rest = F.why ? 0 : rs.reduce((t, [b, r]) => t + sum(F, r, b), 0);
    const V = l.filter(d => d.s.length).map(d => ready(d, now)).filter(v => v.max > 0), p = V.reduce((t, v) => t + v.p, 0), max = V.reduce((t, v) => t + v.max, 0), count = l.reduce((t, d) => t + units(d.s), 0) + rs.reduce((t, [, r]) => t + units(r), 0);
    const fig = (v, t) => `<li><b>${v}</b><span>${t}</span></li>`, x = expert(), btn = (k, t, on) => `<button type="button" class="seg-b${on ? ' on' : ''}" id="cay-v-${k}" data-act="cay-view" data-k="${k}" aria-pressed="${on}">${t}</button>`;
    return `<div class="cay-top"><ul class="cay-fig">${fig(say(inDiv), `strength${rest >= 0.5 ? `, and ${n0(rest)} in reserve` : ''}`)}${fig(n0(l.length), l.length === 1 ? 'division' : 'divisions')}${fig(n0(count), count === 1 ? 'unit' : 'units')}${max ? fig(`${p} of ${max}`, 'readiness points') : ''}</ul>
      <div class="cay-sw"><span class="lbl" id="cay-v-l">View</span><div class="seg" role="group" aria-labelledby="cay-v-l">${btn('simple', 'Simple', !x)}${btn('expert', 'Expert', x)}</div></div></div>`
      + (F.why === 'unset' ? '<p class="hint">Strength is not worked out yet: its numbers are not all set.</p>' : F.why ? '<p class="hint" role="status">Your designs are being read, for the strength of each division…</p>' : '');
  }
  function page(now) {
    const n = S.nation, pop = locked(n, now), bases = cabMine(), t = title();
    if (cellOf(n.loc) < 0) return `${HEAD}<p>${esc(n.name || 'Your nation')} is not on the map yet, so it has no armed forces.</p></header>`;
    style();
    const wait = CDV.err ? `<p class="err">${esc(CDV.err)}</p>` : '<p class="muted" role="status">Your armed forces are being read…</p>';
    if (CDV.army === null || CDV.head === null || CAB.mine === null) return `${HEAD}</header>${wait}`;
    const L = D().layout(), some = all(L).length > 0;
    if (!bases.length && !some) return `${HEAD}<p>${pop ? `Your armed forces begin at ${esc(fmtPopShort(pop))} people, with your first military base.` : 'Your armed forces begin with a military base: a division comes with it.'}</p></header>
      <div class="cay" data-ca="ca1"><p>You have no military base yet.</p>${pop ? '' : '<p><button type="button" class="btn small" data-act="cay-bases">Found one on the Cities page</button></p>'}</div>`;
    const F = facts();
    return `${HEAD}<p>The whole world knows you as ${/^[AEIOU]/.test(t) ? 'an' : 'a'} <b>${esc(t)}</b>. Here is all you have under arms.</p></header><div class="cay" data-ca="ca1">${topHTML(L, F, now)}${CDV.err ? `<p class="err">${esc(CDV.err)}</p>` : ''}${CDV.msg ? `<p class="war-msg" role="alert">${esc(CDV.msg)}</p>` : ''}
      ${expert() ? expertHTML(L, D().limits(), F, now) : simpleHTML(L, F, now)}</div>`;
  }
  return { page, HEAD, facts, designs, strength: (F, d) => sum(F, d.s, d.b), state };
};
