/* ───────── Citadel Ares: a division for a hex (#826; docs/ca-odds.md; a lazy page) ─────────
   Under the map's panel, for the hex the player chose:
   - land of another nation, a computer nation's once it has its army (#810): the divisions that can attack it, the soonest there first. Each row has the odds as a
     range, "Best choice" on the best of those that can set out now, its readiness, its way and when it would be there, and
     only the strengths and weaknesses that matter on that hex. A row opened shows the battle as the server worked it out: the
     four buckets of both sides at both ends of the range, each number a button that opens its parts, the enemy's only as far
     as this nation knows them; and the order to set out;
   - the player's own land, or a hex a division of theirs holds in the field: the divisions that can move there, once opened.
   The odds and the Best choice are the server's (op caOdds, functions/ca-odds.js): nothing here works them out. The way, its
   time and its ground are worked out here, by the server's own rules (camarchcore marchRoute), and sent with the order (op
   caMarch), which the server judges again.
   The part that hooks it in is game/parts/js/2026-12-26-ca-send.js, and G is what it lends this file. */
(window.EdictumLazy || (window.EdictumLazy = {})).casend = function (G) {
  'use strict';
  const { S, CSN, caPzOn, caPzSay, CDV, CMR, CAB, CPW_TITLES, MAP, MAP_T0, esc, list, toast, caCfg, lzMod, pol, regMs, fmtWait, rel, peaceWhen, territory, cityState, myId, warWith, sameAlliance, conqCap, wrAttackWhy, wrSafeUntil, casHere, cundHold, cundAsk, ccfHold, ccfWaitSay, cmrDue, updateMapPanel, redrawMaps, tunnels } = G;
  const X = () => lzMod('camarchcore'), K = () => lzMod('cadivcore'), R = () => lzMod('careadycore'), U = () => lzMod('cadivs');
  const fin = x => typeof x === 'number' && Number.isFinite(x);
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const n0 = v => Math.round(v).toLocaleString('en-US');
  const mult = v => (Math.round(v * 100) / 100).toString();
  const pct = v => Math.round(v * 100) + '%';
  /* the most divisions the server answers for at once (functions/ca-odds.js ODDS_MAX), and how long an answer is taken as fresh */
  const MOST = 40, FRESH = 60000, KEPT = 12;

  /* ── who holds a hex, and where a march may go ── */
  /* the hexes this nation's divisions hold in the field */
  const holds = () => { const C = X(), out = new Set(); for (const m of CMR.all ? CMR.all.values() : []) { const c = C.marchAt(m); if (c >= 0 && C.marchHolds(m, c)) out.add(c); } return out; };
  /* a nation a division may be sent against: not an ally, nor one the moderators hid, nor a computer nation with no army */
  const canBe = x => !!x && !x.hid && (!x.npc || !!(CAB.sum && CAB.sum.has(x.id))) && !sameAlliance(myId(), x.id);
  /* what hex c is to this nation: {k: 'own' | 'held' | 'foe' | '', x: its owner} */
  function kindOf(T, c, H = holds()) {
    const mi = T.byId[myId()], o = T.owner[c], x = o >= 0 ? T.list[o] : null;
    if (mi === undefined) return { k: '', x };
    if (o === mi) return { k: 'own', x };
    if (H.has(c)) return { k: 'held', x };
    return { k: canBe(x) ? 'foe' : '', x };
  }
  /* a march passes through an enemy's land in a direct war whose first attack may set out, and in no ceasefire */
  const passes = (id, now) => { const w = warWith(id); return !!(w.war && w.direct && !cundHold(id, now) && !ccfHold(id, now)); };
  /* the letter of each hex's ground, as marchRoute asks for it; foe: the nation the attack is on, at war with it or not yet */
  function groundOf(T, foe, H, now) {
    const mi = T.byId[myId()], P = tunnels(now), ok = new Map();
    const enemy = o => { if (!ok.has(o)) { const x = T.list[o]; ok.set(o, canBe(x) && (x.id === foe || passes(x.id, now))); } return ok.get(o); };
    return c => {
      if (P.has(c)) return 't';
      const o = T.owner[c];
      if (o === mi) return 'o';
      if (H.has(c)) return 'h';
      if (o >= 0) return MAP_T0[c] > 0 && enemy(o) ? 'e' : '';
      return MAP.T[c] === 1 ? 's' : '';
    };
  }

  /* ── the divisions that can go to a hex ── */
  let memo = null;
  /* → {rows: [{id, d, m, base, w, sea, in}], away, far}: w the way (marchRoute's), sea: it crosses water, away: the
     divisions on their way somewhere, far: those with no way there. The soonest there first */
  function choices(T, c, foe) {
    const now = Date.now(), n = S.nation, rapid = !!pol(n).rapidMobilisation;
    const key = [T, c, foe, CDV.army, CDV.head, CMR.all, CAB.mine, rapid, Math.floor(now / 60000), warKey(T)];
    if (memo && memo.key.every((v, i) => v === key[i])) return memo.v;
    const C = X(), L = U().layout(), cfg = C.marchCfg(k => caCfg(k)), H = holds(), ground = groundOf(T, foe, H, now), kept = new Map(), rows = [];
    let away = 0, far = 0;
    for (const [id, D] of Object.entries(L.divs)) {
      const d = { ...D, id };
      const p = C.marchPace(d.s, C.CAT, cfg, rapid);
      if (!(p.sp > 0)) continue;
      const m = d.mr ? (CMR.all && CMR.all.get(d.mr)) || null : null, base = U().baseOf(d), from = d.mr ? (m ? C.marchAt(m) : -1) : base ? base.c : -1;
      if (!base) continue; /* its base fell (#832): it goes nowhere until it has one again */
      if (d.mr && from < 0) { away++; continue; }
      if (from < 0 || from === c) continue;
      const k = from + '|' + p.sp;
      if (!kept.has(k)) kept.set(k, C.marchRoute({ from, to: c, cols: MAP.COLS, rows: MAP.N / MAP.COLS, groundOf: ground, p, cfg, scale: ms => regMs(ms), ...(foe ? { last: C.MARCH_HOLD } : {}) }));
      const w = kept.get(k);
      if (!w) { far++; continue; }
      rows.push({ id, d, m, base, w, sea: C.marchSea(w.g), sup: C.marchSupply(base ? base.c : null, c, C.marchUnits(d.s, C.CAT), MAP.COLS, cfg) });
    }
    rows.sort((a, b) => a.w.ms - b.w.ms || a.d.n - b.d.n || (a.id < b.id ? -1 : 1));
    memo = { key, v: { rows, away, far } };
    return memo.v;
  }
  const warKey = T => Object.keys((S.nation && S.nation.wars) || {}).filter(id => T.byId[id] !== undefined && warWith(id).war).map(id => id + (ccfHold(id) ? '=' : '')).join(',');
  const rv = () => (CDV.army && Number.isInteger(CDV.army.rv) ? CDV.army.rv : 0);
  /* a division's readiness now, as its card shows it */
  function ready(d, now) { const Q = R(), V = U().rdVals(); return Q.rdView(V, d, U().rdModsNow(), Q.rdFast(V, U().baseOf(d)), ms => regMs(ms), now); }
  const refit = d => d.s.some(sl => sl.rf);
  /* in a drill (#805) it stays at its base for those few minutes */
  const drill = d => (K().inDrill(d) ? d.dl.end : 0);

  /* ── the odds, asked of the server ── */
  /* the answer for these divisions against hex c of nation x: {r, err, busy, t}. Asked again when it is a minute old, or what it
     was worked out from has changed; the last answer stands until the new one is in */
  function odds(c, x, rows) {
    const sum = CAB.sum.get(x.id) || {}, q = { op: 'caOdds', c, f: x.id, d: rows.slice(0, MOST).map(r => [r.id, r.sea ? 1 : 0]) };
    const key = JSON.stringify([q, rv(), sum.title || '', (sum.bases || []).map(b => b.hex), x.n.army, !!pol(S.nation).mountainTroops]), at = CSN.q.get(key), now = Date.now();
    if (!at || (!at.busy && !at.err && now - at.t > FRESH)) ask(key, q, at);
    return CSN.q.get(key);
  }
  async function ask(key, q, was) {
    CSN.q.delete(key); CSN.q.set(key, { r: was ? was.r : null, err: '', busy: true, t: Date.now() }); CSN.asked++;
    while (CSN.q.size > KEPT) CSN.q.delete(CSN.q.keys().next().value);
    const at = { r: null, err: '', busy: false, t: 0 };
    try {
      const api = await window.claude.use('civic'), r = await api.request(q);
      if (!r || !r.ok || !r.d) throw new Error('The odds could not be worked out just now.');
      at.r = r;
    } catch (e) { at.err = (e && e.message) || 'The odds could not be worked out just now.'; at.r = was ? was.r : null; }
    at.t = Date.now(); CSN.q.set(key, at);
    if (S.view === 'map') again();
  }
  /* the panel drawn again, with the focus where it was in this section */
  function again(id) {
    const el = document.activeElement, on = id || (el && el.dataset && el.dataset.csn && el.dataset.k) || '';
    updateMapPanel();
    if (on) { const b = [...document.querySelectorAll('#map-panel [data-csn]')].find(e => e.dataset.k === on); if (b) b.focus({ preventScroll: true }); }
  }

  /* ── in words ── */
  const oddsText = p => { const a = Math.floor(p[0] * 100 + 1e-6), b = Math.ceil(p[1] * 100 - 1e-6); return a >= b ? `${b}%` : `${a} to ${b}%`; };
  const model = m => K().CAT[m] || { name: m, branch: '' };
  const wayText = (r, now) => `${plural(r.w.h.length - 1, 'hex', 'hexes')}, there in ${fmtWait(r.w.ms)} (${peaceWhen(now + r.w.ms, now)})`;
  const TER = { lowland: 'Lowland', hills: 'Hills', mountains: 'Mountains' };
  /* what speaks for and against a division on this hex: its own traits, as its card has them, and only those that count here.
     o: the server's answer for it, A the whole answer, or null while it is not in */
  function traits(r, c, A, o) {
    const RX = lzMod('carefits'), all = K().divTraits(r.d.s, K().CAT, U().tables(), { marks: RX ? RX.marks() : {}, all: true });
    const t = MAP.T[c], here = new Set(['on-' + (t === 4 ? 2 : t === 3 ? 1 : 0), 'exp', 'low']);
    if (A && A.g.forest) here.add('on-3');
    for (const u of A ? A.foe.gu : []) here.add('vs-' + model(u.m).branch);
    const ok = x => here.has(x.k) || x.k.startsWith('marks-') || (x.k === 'role' && x.t === 'built to attack');
    const say = w => x => (x.k.startsWith('vs-') ? `${w} ${x.t} (its Home Guard)` : x.k.startsWith('on-') ? `${w} ${x.t}` : x.t);
    const plus = all.strong.filter(ok).map(say('strong')), less = all.weak.filter(ok).map(say('weak'));
    if (o && o.su > 0) plus.push('may not be seen coming');
    if (A && A.mt && A.g.terrain !== 'lowland') plus.push('Mountain Troops halve what the ground gives the defender');
    if (r.sea) less.push('crosses the sea');
    if (!r.sup.ok) less.push('out of supply there');
    return { plus, less };
  }

  /* ── the battle opened: four buckets, both sides, both ends ── */
  const ends = (a, b, f) => { const x = f(Math.min(a, b)), y = f(Math.max(a, b)); return x === y ? x : `${x} to ${y}`; };
  const bonus = v => (v > 0 ? '+' + pct(v) : 'none');
  const NAMES = { f: 'Forces', s: 'Situation', g: 'Ground', u: 'Support', v: 'Strength in all' };
  /* a number's parts, as sentences. who: 'a' the attack, 'd' the defence; k: the bucket */
  function partHTML(who, k, r, A, o, x) {
    const F = A.foe, him = esc(x.n.name), lo = o.lo, hi = o.hi, one = [];
    if (who === 'a') {
      if (k === 'f') return `<ul>${o.u.map(u => `<li><b>${esc(model(u.m).name)}</b> Mk ${u.mk}: ${plural(u.n, 'unit', 'units')} worth ${mult(u.r)} each${u.f !== 1 ? `, × ${mult(u.f)} for experience and morale` : ''}${u.up !== 1 ? `, × ${mult(u.up)} on this ground` : ''}${u.sl !== 1 ? `, × ${mult(u.sl)} for ${o.sea < 1 && o.out ? 'the sea crossing and being out of supply' : o.sea < 1 ? 'the sea crossing' : o.out ? 'being out of supply' : 'what slows it'}` : ''}${u.c[0] !== 1 || u.c[1] !== 1 ? `, × ${ends(u.c[0], u.c[1], mult)} against who may defend` : ''}: <b>${ends(u.s[0], u.s[1], n0)}</b></li>`).join('')}</ul>`;
      if (k === 's') one.push(o.su > 0 ? `If nobody sees it coming: +${pct(o.su)}, in its first battle since it left its base. At worst it is seen.` : r.m && !A.pat ? 'Nothing: it has fought since it left its base, so it is no surprise.' : A.pat ? 'Nothing: border patrols see an attack coming, so it is no surprise.' : 'Nothing.');
      if (k === 'g') one.push('The attacker has no bonus for the ground. What the ground does to its battalions is in its forces.');
      if (k === 'u') one.push((lo.a.u > 0 ? `Your Staff HQ: +${pct(lo.a.u)}. ` : 'Nothing yet: a Staff HQ at a base adds to it. ') + 'Air wings and fleets come later.');
      if (k === 'v') one.push(`Forces, with the situation, the ground and the support on top: ${ends(lo.a.v, hi.a.v, n0)}.`);
    } else {
      const top = F.top === null ? 'there is no limit to it that everyone knows' : `all its forces together are under ${n0(F.top)}`;
      if (k === 'f') {
        one.push(F.taken ? `At best nobody: ${him} took this hex in war, so what is left of a division may still hold it, and its Home Guard does not fight there.`
          : F.hid ? 'At best nobody that you know of: its army is classified, so its Home Guard is not known. Agents who read its armed forces can tell you.'
            : `At best its Home Guard alone: ${F.gu.length ? list(F.gu.map(u => `${n0(u.n)} ${esc(model(u.m).name)}`)) : 'nobody'}, worth ${n0(hi.d.f)} in all.`);
        one.push(`At worst one division with everything ${him} may have${lo.d ? `, worth ${n0(lo.d.f)} against this attack` : ''}: ${F.seen && !(F.top !== null && F.seen.hi >= F.top) ? `by your agents’ file, brought home ${rel(F.seen.t)}, its divisions together are worth ${n0(F.seen.hi)} at most` : `it is a ${esc(CPW_TITLES[F.t] || F.t)}, so ${top}`}.${F.near ? '' : ' No base of its is near enough to supply a division here.'}`);
        one.push('Which divisions it has, and where, nobody can tell you yet.');
      }
      if (k === 's') one.push('Nothing that you know of.');
      if (k === 'g') {
        one.push(`${TER[A.g.terrain]}${A.g.forest ? ', in forest' : ''}: ${hi.d.t === 1 ? 'no help to the defender' : `× ${mult(hi.d.t)}${A.mt ? ', half of it taken away by your Mountain Troops' : ''}`}.`);
        if (F.fort > 0) one.push(`It has a military base on this hex: +${pct(F.fort)} for whoever defends it.`);
        if (A.dig > 0) one.push(`At worst a division got there first and dug in: +${pct(A.dig)}.`);
        if (A.al > 0) one.push(`At worst it is on alert there: +${pct(A.al)}. Nobody can tell you whether it is.`);
      }
      if (k === 'u') one.push(lo.d && lo.d.u > 0 ? `At worst it has a Staff HQ at its best: +${pct(lo.d.u)}. Nobody can tell you whether it has.` : 'Nothing that you know of.');
      if (k === 'v') one.push(lo.d ? `Forces, with the situation, the ground and the support on top: ${ends(hi.d.v, lo.d.v, n0)}.` : `From ${n0(hi.d.v)}, with no limit that you know of.`);
    }
    return one.map(t => `<p>${t}</p>`).join('');
  }
  function battleHTML(r, A, o, x) {
    const L = o.lo.d, H = o.hi.d, val = {
      a: { f: ends(o.lo.a.f, o.hi.a.f, n0), s: ends(o.lo.a.s, o.hi.a.s, bonus), g: 'none', u: bonus(o.lo.a.u), v: ends(o.lo.a.v, o.hi.a.v, n0) },
      d: { f: L ? ends(H.f, L.f, n0) : `${n0(H.f)} or more`, s: 'none', g: (() => { const t = H.t !== 1 ? '× ' + mult(H.t) : ''; const fo = A.foe.fort || 0, cap = caCfg('battle.cap.ground'), most = Math.min(fo + A.dig + (A.al || 0), cap > 0 ? cap : Infinity); return most > 0 ? `${t ? t + ', ' : ''}${ends(Math.min(fo, most), most, bonus)}` : t || 'none'; })(), u: L ? ends(H.u, L.u, bonus) : 'none', v: L ? ends(H.v, L.v, n0) : `${n0(H.v)} or more` },
    };
    const cell = (who, k) => { const id = who + k, on = CSN.part === id; return `<td><button type="button" class="csn-n" data-csn="part" data-k="p-${id}" data-p="${id}" aria-expanded="${on}"${on ? ' aria-controls="csn-part"' : ''} aria-label="${esc(`${who === 'a' ? 'You' : x.n.name}, ${NAMES[k].toLowerCase()}: ${val[who][k]}. Its parts`)}">${esc(val[who][k])}</button></td>`; };
    const open = /^[ad][fsguv]$/.test(CSN.part) ? CSN.part : '';
    const min = caCfg('battle.odds.min'), max = caCfg('battle.odds.max');
    return `<table class="csn-t"><caption class="u-sr">The battle for this hex</caption><thead><tr><th scope="col"><span class="u-sr">What counts</span></th><th scope="col">You</th><th scope="col">${esc(x.n.name)}</th></tr></thead><tbody>${['f', 's', 'g', 'u', 'v'].map(k => `<tr${k === 'v' ? ' class="csn-sum"' : ''}><th scope="row">${NAMES[k]}</th>${cell('a', k)}${cell('d', k)}</tr>`).join('')}</tbody></table>
      ${open ? `<div class="csn-part" id="csn-part" role="status"><p class="csn-ph"><b>${open[0] === 'a' ? 'You' : esc(x.n.name)}: ${NAMES[open[1]].toLowerCase()}</b></p>${partHTML(open[0], open[1], r, A, o, x)}</div>` : '<p class="hint">Press a number to see what it is made of.</p>'}
      <p class="hint">Your chance is your strength out of both together${fin(min) && fin(max) ? `, never under ${pct(min)} or over ${pct(max)}` : ''}. It is a range because you do not know who will defend.</p>`;
  }

  /* ── may this nation attack that one now ── */
  /* → {why: a sentence, as HTML, or '', ask: offer to declare war without a casus belli} */
  function warSay(x, now) {
    const w = warWith(x.id), him = esc(x.n.name), safe = wrSafeUntil(x.n, now);
    if (w.war && !w.direct) return { why: `You are at war with ${him} only beside an ally. To send a division of your own, declare war on it yourself.` };
    if (!w.war) return w.truceUntil > now ? { why: `You have a truce with ${him} until ${esc(peaceWhen(w.truceUntil, now))}.` }
      : { why: `You are not at war with ${him}: a division cannot set out before that.`, ask: casHere() && !x.npc };
    if (w.iOffered) return { why: `You have offered ${him} peace. Your divisions wait for its answer.` };
    if (safe > now) return { why: `${him} cannot be attacked until ${esc(peaceWhen(safe, now))}: it is in its days of grace.` };
    const say = wrAttackWhy(x) || conqCap(S.nation);
    return { why: say ? esc(say) : '' };
  }
  /* why one division cannot set out now, or '' */
  function divSay(r, v, now) {
    if (refit(r.d)) return 'A battalion of it is in refit: call the refit off, or wait until it is done.';
    if (drill(r.d)) return `It is in a drill${drill(r.d) > now ? `: done in ${fmtWait(drill(r.d) - now)}` : ''}.`;
    return v.p >= 1 ? '' : `It has no readiness point to spend${v.next > now ? `: the next one comes in ${fmtWait(v.next - now)}` : ''}.`;
  }

  /* ── the panel ── */
  const wrap = body => `<section class="csn" data-ca="ca1" aria-labelledby="csn-h">${body}</section>`;
  const msgHTML = () => (CSN.msg ? `<p class="war-msg" role="alert">${esc(CSN.msg)}</p>` : '');
  function attackHTML(T, c, x) {
    const now = Date.now(), Z = choices(T, c, x.id), W = warSay(x, now), him = esc(x.n.name), city = T.isCap[c] ? 'capital' : cityState(T).byCell.has(c) ? 'city' : '';
    let h = '<h3 class="lbl-h" id="csn-h">Attack with a division</h3>';
    const rest = [Z.away ? `${plural(Z.away, 'division is', 'divisions are')} on the way somewhere.` : '', Z.far && Z.rows.length ? `${plural(Z.far, 'division has', 'divisions have')} no way there.` : ''].filter(Boolean).join(' ');
    if (!Z.rows.length) return wrap(h + `<p class="hint">None of your divisions can attack this hex${Z.far ? ': an attack starts from a hex you hold beside it, and the way there leads only over your own land, land of a nation you are at war with, and a little shallow sea' : ''}.${rest ? ' ' + rest : ''}</p>`);
    const at = odds(c, x, Z.rows), A = at.r, F = A && A.foe;
    if (W.why) h += `<p class="csn-war">${W.why}${W.ask ? ` <button type="button" class="linkish" data-csn="war" data-k="war" data-id="${esc(x.id)}">Attack without a casus belli…</button>` : ''}</p>`;
    if (F) h += `<p class="hint">${him} is a ${esc(CPW_TITLES[F.t] || F.t)}. ${F.hid ? 'Its army is classified' : F.taken ? 'It took this hex in war' : `Its Home Guard here is worth ${n0(F.gs)}`}; its divisions are not known to you, so the odds are a range.${city ? ` This is its ${city === 'city' ? 'city' : 'capital'}: winning here lets your division hold the hex, but the land stays with ${him}.` : (((CAB.sum && CAB.sum.get(x.id)) || {}).bases || []).some(b => b.hex === c) ? ` Its military base stands here: winning besieges it, and the land waits until the siege is over.` : ''}</p>`;
    if (at.err) h += `<p class="err" role="alert">${esc(at.err)} <button type="button" class="linkish" data-csn="again" data-k="again">Try again</button></p>`;
    h += `<ul class="csn-list">${Z.rows.map(r => rowHTML(r, c, x, at, W, now)).join('')}</ul>${rest ? `<p class="hint">${rest}</p>` : ''}`;
    return wrap(h + msgHTML());
  }
  function rowHTML(r, c, x, at, W, now) {
    const A = at.r, o = A ? A.d[r.id] : null, on = CSN.div === r.id, v = ready(r.d, now), best = A && A.best === r.id, tr = traits(r, c, A, o), name = K().divName(r.d), why = divSay(r, v, now);
    const say = o ? oddsText(o.p) : at.busy ? '<span class="hint">Working out…</span>' : '<span class="hint">No odds</span>';
    let h = `<li class="csn-div${best ? ' csn-best' : ''}" data-id="${esc(r.id)}"><button type="button" class="csn-row" data-csn="div" data-k="d-${esc(r.id)}" data-id="${esc(r.id)}" aria-expanded="${on}"><span class="csn-nm"><b>${esc(name)}</b>${best ? ' <span class="chip ok">Best choice</span>' : ''}</span><span class="csn-p">${say}</span></button>
      <p class="csn-w">Readiness ${fin(v.max) ? `${v.p} of ${v.max}, grade ${R().RD_ROMAN[v.gr]}` : 'not known'} · ${esc(wayText(r, now))}</p>`;
    if (tr.plus.length) h += `<p class="csn-w"><b>For it:</b> ${esc(list(tr.plus))}</p>`;
    if (tr.less.length) h += `<p class="csn-w"><b>Against it:</b> ${esc(list(tr.less))}</p>`;
    if (on) {
      const stop = !!(W.why || why || CSN.busy);
      h += `<div class="csn-open">${o ? battleHTML(r, A, o, x) : ''}${why ? `<p class="csn-war">${esc(why)}</p>` : ''}<div class="row"><button type="button" class="btn danger solid" data-csn="send" data-k="send" data-id="${esc(r.id)}"${stop ? ' disabled' : ''}>${CSN.busy === r.id ? 'Sending…' : `Send the ${esc(name)}`}</button></div>
        <p class="hint">It spends one readiness point. You can order it home until it arrives.</p></div>`;
    }
    return h + '</li>';
  }
  function moveHTML(T, c, H) {
    /* in a pause of the region's wars none sets out (#846) */
    if (caPzOn()) return wrap(`<h3 class="lbl-h" id="csn-h">Move a division</h3><p class="csn-war">${esc(caPzSay())}</p>`);
    /* a hex held on the other side's land is reinforced in no ceasefire (functions/ca-march.js) */
    if (H.k === 'held' && H.x && ccfHold(H.x.id)) return wrap(`<h3 class="lbl-h" id="csn-h">Move a division</h3><p class="csn-war">${esc(ccfWaitSay(H.x.id))} No other division can come here until then.</p>`);
    const now = Date.now(), b = `<button type="button" class="btn ghost small" data-csn="mv" data-k="mv" aria-expanded="${CSN.mv}">Send a division here…</button>`;
    if (!CSN.mv) return wrap(`<h3 class="u-sr" id="csn-h">Move a division</h3>${b}`);
    const Z = choices(T, c, ''), rest = [Z.away ? `${plural(Z.away, 'division is', 'divisions are')} on the way somewhere.` : '', Z.far ? `${plural(Z.far, 'division has', 'divisions have')} no way here.` : ''].filter(Boolean).join(' ');
    const rows = Z.rows.map(r => { const name = K().divName(r.d), rf = refit(r.d), stop = rf || drill(r.d) > 0;
      return `<li class="csn-div" data-id="${esc(r.id)}"><p class="csn-nm"><b>${esc(name)}</b> <button type="button" class="btn small" data-csn="send" data-k="s-${esc(r.id)}" data-id="${esc(r.id)}"${stop || CSN.busy ? ' disabled' : ''} aria-label="Send the ${esc(name)} here">${CSN.busy === r.id ? 'Sending…' : 'Send'}</button></p>
        <p class="csn-w">${esc(wayText(r, now))} · ${r.sup.ok ? 'in supply here' : 'out of supply here'}${stop ? ` · in ${rf ? 'refit' : 'a drill'}, so it stays where it is` : ''}</p></li>`; }).join('');
    return wrap(`<h3 class="lbl-h" id="csn-h">Move a division</h3>${b}${rows ? `<ul class="csn-list">${rows}</ul><p class="hint">A move costs no readiness. The division stands here and defends this hex until you send it on or order it home.</p>` : '<p class="hint">No other division of yours can come here now.</p>'}${rest ? `<p class="hint">${rest}</p>` : ''}${msgHTML()}`);
  }
  function panel(T, c) {
    if (CSN.c !== c) Object.assign(CSN, { c, div: '', part: '', mv: false, msg: '' });
    if (!CMR.all || !CDV.head || !CDV.army) return '';
    const H = kindOf(T, c);
    if (H.k === 'foe') return attackHTML(T, c, H.x);
    return H.k === 'own' || H.k === 'held' ? moveHTML(T, c, H) : '';
  }

  /* ── the order ── */
  async function send(id) {
    const T = territory(), c = CSN.c, H = kindOf(T, c), foe = H.k === 'foe' ? H.x.id : '', r = CSN.busy ? null : choices(T, c, foe).rows.find(x => x.id === id);
    if (!r) return;
    const e = {}, name = K().divName(r.d);
    r.w.h.forEach((x, i) => { if (r.w.g[i] === 'e') e[x] = T.list[T.owner[x]].id; });
    CSN.busy = id; CSN.msg = ''; again('d-' + id);
    try {
      const api = await window.claude.use('civic'), a = await api.request({ op: 'caMarch', rv: rv(), d: id, h: r.w.h, g: r.w.g, e });
      if (!a || !a.ok) throw new Error(`The ${name} could not set out just now.`);
      const A = CDV.army || {}, div = { ...(A.div || {}) };
      if (div[id]) div[id] = { ...div[id], mr: a.id, ...(a.rd ? { rd: a.rd } : {}) };
      if (!(rv() > a.rv)) CDV.army = { ...A, div, rv: a.rv };
      Object.assign(CSN, { div: '', part: '' }); cmrDue();
      toast(`The ${name} is on its way${a.k === 'at' ? (foe ? ' to attack' : ' to attack: an enemy division stands there') : ''}. It is there at ${peaceWhen(a.end, Date.now())}.`);
    } catch (err) {
      /* a nation that cannot lose more land now (#849): the server says until when */
      const D = (err && err.details) || {}, m = ((err && err.message) || `The ${name} could not set out just now.`) + (D.code === 'ca_mar_full' && D.until > 0 ? ` An attack can set out again ${D.until > Date.now() ? 'at ' + peaceWhen(D.until, Date.now()) : 'now'}.` : '');
      if (CSN.c === c) CSN.msg = m; else toast(m);
    }
    CSN.busy = '';
    if (S.view === 'map') { again('d-' + id); redrawMaps(); }
  }
  function on(el) {
    const a = el.dataset.csn, k = el.dataset.k;
    if (a === 'send') { send(el.dataset.id); return; }
    if (a === 'war') { cundAsk(el.dataset.id); return; }
    if (a === 'div') { const same = CSN.div === el.dataset.id; Object.assign(CSN, { div: same ? '' : el.dataset.id, part: '', msg: '' }); }
    else if (a === 'part') CSN.part = CSN.part === el.dataset.p ? '' : el.dataset.p;
    else if (a === 'mv') Object.assign(CSN, { mv: !CSN.mv, msg: '' });
    else if (a === 'again') { for (const [q, v] of CSN.q) if (v.err) CSN.q.delete(q); }
    else return;
    again(k);
  }
  return { panel, on, choices, kindOf, traits, oddsText, warSay, odds, send };
};
