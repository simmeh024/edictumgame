/* ───────── Citadel Ares: the card of leave, in Settings › Edicts (#852; docs/ca-leave.md; a lazy page) ─────────
   card(now) says what leave does and offers the days there are; once asked for, when it begins; while it is on, until when, and the
   way back. What it says goes by the server's own rules (game/lazy/caleavecore.js) and the army record. It only draws: asking,
   calling off and ending are game/parts/js/2027-01-11-ca-leave.js.
   G is what the game lends this file (LZ_API.caleave). */
(window.EdictumLazy || (window.EdictumLazy = {})).caleave = function (G) {
  'use strict';
  const { S, LVE, esc, caCfg, lzMod, regMs, DAY, fmtWait, awayOf, awayWhen, lveLv, lveMissed } = G;
  const K = () => lzMod('caleavecore');
  const days = n => `${n} ${n === 1 ? 'day' : 'days'}`;
  const vals = () => Object.fromEntries(K().LV_KEYS.map(k => [k, caCfg(k)]));
  const box = (on, h) => `<div class="away-box lve${on ? ' on' : ''}" id="away-box" data-ca="ca1"><h3 class="sub-h">Leave</h3>${h}${LVE.say ? `<p class="err" role="alert">${esc(LVE.say)}</p>` : ''}</div>`;
  const shut = () => (LVE.busy ? ' disabled' : ''), btn = (act, word, kind = '') => `<button data-lve="${act}"${shut()} class="btn${kind}" type="button">${word}</button>`;
  /* what it does, in four lines */
  const what = () => `<ul class="lve-what">
    <li>Nobody can begin a war with you, and you begin none.</li>
    <li>Your divisions come home and stay there, and your bases are on Hold.</li>
    <li>Your whole army costs what units in reserve cost, and its morale stays as it is.</li>
    <li>No new edicts arrive, and the time away does not count towards ${esc(S.nation.name)} going dormant.</li></ul>`;

  function card(now) {
    const R = K(), v = vals(), V = lveLv() && R.lvAt(lveLv(), now);
    if (!V) return box(false, '<p class="muted">Reading your leave…</p>');
    const sure = t => (LVE.ask ? `<p class="lve-sure">${t}</p><div class="row">${btn('end', LVE.busy ? 'One moment…' : 'Yes')}${btn('no', 'No', ' ghost')}</div>` : '');
    if (V.on && now < V.b) {
      return box(true, `<p class="away-now">On leave until <b>${esc(awayWhen(V.b))}</b>, for another ${esc(fmtWait(V.b - now))}.</p>${what()}
        ${sure('End your leave now? You can be attacked again at once, and a new leave takes a while to begin.') || `<div class="row">${btn('sure', 'End leave now', ' ghost')}</div>`}`);
    }
    if (V.a) {
      return box(true, `<p class="away-now">Your leave begins <b>${esc(awayWhen(V.a))}</b>, in ${esc(fmtWait(Math.max(0, V.a - now)))}, and ends ${esc(awayWhen(V.b))}.</p>
        <p class="hint">It begins only if you are not at war then, and no casus belli is open between you and anybody. Until it begins you can be attacked as ever.</p>
        ${sure('Call it off? You can ask for leave again at any time.') || `<div class="row">${btn('sure', 'Call it off', ' ghost')}</div>`}`);
    }
    let h = '';
    if (lveMissed(now)) h += `<p class="cmp-warn" role="note"><b>Your leave did not begin</b>, because ${V.no.w === 'war' ? 'you were at war' : 'a casus belli was open'}. You can be attacked. No new edicts come until ${esc(awayWhen(awayOf(S.nation).b))}.</p><div class="row"><button type="button" class="btn ghost" data-act="away-end">I am here: let edicts come</button></div>`;
    if (!R.lvReady(v)) return box(false, h + `<p class="hint">${esc(R.LV_WHY.ca_lv_unset)}</p>`);
    const a = R.lvStart(v, now, regMs), C = R.LV_CFG, most = R.lvRoom(v, V, a, regMs);
    h += `<p class="hint fs-hint">Going away? Ask for leave, for ${days(v[C.most])} at the most, and no more than ${days(v[C.total])} in any ${v[C.over]}.</p>${what()}`;
    if (!most) return box(false, h + `<p class="hint">${esc(R.lvSay({ why: 'ca_lv_full', t: v[C.total], o: v[C.over] }))}</p>`);
    const pick = Math.min(most, Math.max(1, Math.round(Number(LVE.days)) || Math.min(7, most)));
    h += `<div class="fields"><div class="field"><label for="lve-n">For how long</label><select class="input" id="lve-n"${LVE.busy ? ' disabled' : ''}>${Array.from({ length: most }, (_, i) => `<option value="${i + 1}"${i + 1 === pick ? ' selected' : ''}>${days(i + 1)}</option>`).join('')}</select></div></div>
      <p class="hint">It begins ${esc(awayWhen(a))}, in ${esc(fmtWait(a - now))}, and ends ${esc(awayWhen(a + regMs(pick * DAY)))}. You can come back sooner. It does not begin while you are at war or a casus belli is open.${most < v[C.most] ? ` You have had leave lately, so ${days(most)} ${most === 1 ? 'is' : 'are'} what is left now.` : ''}</p>
      <div class="row">${btn('ask', LVE.busy ? 'One moment…' : 'Ask for leave')}</div>`;
    return box(false, h);
  }
  return { card };
};
