/* Builds tools/mockups/trade-floor.html: the four-tab split of the Board of Trade, drawn with the game's own
   stylesheet rules so the mock-up is the game's colour, type and components. Not served, not tested.
   Takes the game file to draw from as its first argument, so the mock-up can be built against a branch this
   checkout is not on:
     git show origin/main:game/edictum.html > /tmp/main.html && node tools/mockups/build-trade-floor.mjs /tmp/main.html
   Without one it reads this checkout's own game/edictum.html. */
import fs from 'node:fs';
import path from 'node:path';
import { gameSource } from '../../game/source.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(?=[A-Za-z]:)/, '')), '../..');
const SRCNOTE = process.argv[3] || (process.argv[2] ? path.basename(process.argv[2]) : 'game/parts');
const src = process.argv[2] ? fs.readFileSync(process.argv[2], 'utf8') : gameSource();
const css = src.slice(src.indexOf('<style>') + 7, src.indexOf('</style>'));

/* ── keep only the rules the mock-up uses, so the page opens straight from disk ── */
function topLevel(s) {
  const out = []; let depth = 0, start = 0, q = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === q && s[i - 1] !== '\\') q = null; continue; }
    if (c === '"' || c === "'") { q = c; continue; }
    if (c === '{') depth++;
    else if (c === '}' && --depth === 0) { out.push(s.slice(start, i + 1)); start = i + 1; }
  }
  return out;
}
const BARE = ['\\:root', 'html', 'body', '\\*', 'button', 'input', 'select', 'textarea', 'h1', 'h2', 'h3'];
const CLS = ['main', 'wrap', 'vh', 'eyebrow', 'hint', 'lbl', 'lbl-h', 'muted', 'num', 'times', 'badge', 'chip',
  'btn', 'ghost', 'small', 'linkish', 'chip-btn', 'seg', 'seg-b', 'h2', 'u-sr',
  'gv-tabs', 'gv-tab', 'gv-dot',
  'res-card', 'res-row', 'res-n', 'res-v', 'res-bar', 'res-sd', 'res-pol', 'sbar', 'pill', 'up', 'down',
  'figs', 'fig', 'fig-v', 'fig-s', 'r-ic', 'r-ic-s', 'stk-food', 'stk-timber', 'stk-iron', 'stk-oil', 'stk-goods',
  'deals', 'deal', 'deal-b', 'deal-a', 'deal-warn', 'deal-end', 'deal-form', 'deal-cols', 'deal-preview', 'mflag',
  'tr-slots', 'tr-health', 'tr-log', 'tr-spark', 'tr-trends', 'tr-short', 'tr-favs', 'tr-mf', 'tr-in-h',
  'tr-open-h', 'tr-meta', 'tr-nu',
  'market', 'prices', 'tb', 'tb-c', 'tb-cell', 'tb-tbl', 'tb-star', 'tb-tags', 'tb-match', 'tb-war', 'tb-m',
  'tb-tr', 'tb-sup', 'tb-find', 'tb-more', 'tb-none', 'tbl', 'tbl-wrap', 'plenty', 'some', 'even', 'short', 'want',
  'field', 'flabel', 'input', 'num-in', 'name-row', 'row', 'err',
  'empty', 'empty-h', 'notice', 'notice-k', 'notice-go', 'trade-grid', 'war-msg',
  /* sanctions (#660) and the nation market (#670) */
  'sx-lede', 'mk-grid', 'mk-lede'];
/* modifier classes the game adds to the components above */
const MOD = ['on', 'up', 'down', 's', 'z', 'ghost', 'small', 'solid', 'danger', 'full'];
const OK = new Set([...CLS, ...MOD]);
const BARE_RE = new RegExp('(^|[\\s,>+~])(' + BARE.join('|') + ')([\\s,:\\[{.]|$)');

/* A rule is kept only when every class it names is one the mock-up draws. That is far stricter than matching any
   one class, which otherwise drags in a long tail of other pages through names like .on, .up and .row. */
function keep(chunk) {
  const head = chunk.slice(0, chunk.indexOf('{')).trim();
  if (head.startsWith('@font-face') || head.startsWith('@property')) return '';
  if (head.startsWith('@keyframes')) return chunk;
  if (head.startsWith('@media') || head.startsWith('@supports')) {
    const inner = chunk.slice(chunk.indexOf('{') + 1, chunk.lastIndexOf('}'));
    const kept = topLevel(inner).map(keep).filter(Boolean).join('');
    return kept ? chunk.slice(0, chunk.indexOf('{') + 1) + kept + '}' : '';
  }
  const names = head.match(/\.[A-Za-z][\w-]*/g) || [];
  if (names.some(c => !OK.has(c.slice(1)))) return '';
  return names.length || BARE_RE.test(head) ? chunk : '';
}
const gameCss = topLevel(css).map(keep).filter(Boolean).join('\n');

/* ── the game's resource icons, copied from STK_ICON ── */
const sv = b => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
const ICON = {
  food: sv('<path d="M12 21V8"/><path d="M12 12c-2.5 0-4-1.6-4-4 2.5 0 4 1.6 4 4zM12 12c2.5 0 4-1.6 4-4-2.5 0-4 1.6-4 4zM12 16.5c-2.5 0-4-1.6-4-4 2.5 0 4 1.6 4 4zM12 16.5c2.5 0 4-1.6 4-4-2.5 0-4 1.6-4 4zM12 8c-1-1-1-3 0-5 1 2 1 4 0 5z"/>'),
  timber: sv('<ellipse cx="17" cy="12" rx="3" ry="5"/><path d="M17 7H6c-1.7 0-3 2.2-3 5s1.3 5 3 5h11"/><path d="M17 10.5c.6 0 1 .7 1 1.5s-.4 1.5-1 1.5"/>'),
  iron: sv('<path d="M3 17l3-7h12l3 7z"/><path d="M6 10l2-3h8l2 3"/><path d="M3 17h18"/>'),
  oil: sv('<path d="M12 3c3 4.2 5.5 7.3 5.5 10.5a5.5 5.5 0 0 1-11 0C6.5 10.3 9 7.2 12 3z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/>'),
  goods: sv('<path d="M3 8l9-4 9 4v9l-9 4-9-4z"/><path d="M3 8l9 4 9-4M12 12v9"/><path d="M7.5 6l9 4"/>'),
};
const ico = (r, s) => `<span class="r-ic stk-${r}${s ? ' r-ic-s' : ''}" aria-hidden="true">${ICON[r]}</span>`;
const NAME = { food: 'Food', timber: 'Timber', iron: 'Iron', oil: 'Oil', goods: 'Goods' };
const low = r => NAME[r].toLowerCase();

/* the game's spark(), copied */
function spark(vals, label) {
  const w = 72, h = 18, lo = Math.min(...vals, 0), hi = Math.max(...vals, 0), sp = hi - lo || 1;
  const X = j => (j / (vals.length - 1) * w).toFixed(1), Y = v => (h - 1 - (v - lo) / sp * (h - 2)).toFixed(1);
  return `<svg class="tr-spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}"><line x1="0" x2="${w}" y1="${Y(0)}" y2="${Y(0)}" class="z"/><polyline points="${vals.map((v, j) => X(j) + ',' + Y(v)).join(' ')}"/></svg>`;
}
/* a stand-in flag, in place of the game's flagSVG */
let fi = 0;
const FL = [['#1d6a5c', '#f3efd5'], ['#b3302a', '#e8eeeb'], ['#2b4a7a', '#efd9a4'], ['#6a3db3', '#f8fbf9'], ['#1b7843', '#efd9a4'], ['#8a5a1c', '#eef3f0']];
const flag = () => { const [a, b] = FL[fi++ % FL.length]; return `<span class="mflag"><svg viewBox="0 0 30 20" width="30" height="20" aria-hidden="true"><rect width="30" height="20" fill="${a}"/><rect y="12" width="30" height="8" fill="${b}"/></svg></span>`; };

/* ── sample state: a nation short of iron and oil, with goods and timber to spare ── */
const R = [
  { r: 'food', prod: 16.5, net: 1.5, sup: 18.0, dem: 15.5, q: 1.16 },
  { r: 'timber', prod: 12.0, net: -2.0, sup: 10.0, dem: 7.5, q: 1.33 },
  { r: 'iron', prod: 4.5, net: 2.0, sup: 6.5, dem: 9.0, q: 0.72 },
  { r: 'oil', prod: 1.5, net: 1.0, sup: 2.5, dem: 4.5, q: 0.56 },
  { r: 'goods', prod: 14.0, net: -1.5, sup: 12.5, dem: 12.0, q: 1.04 },
];
const st = q => q >= 1.1 ? ['up', 'Surplus'] : q >= 0.9 ? ['', 'Balanced'] : ['down', 'Shortage'];
const fa = v => (Math.round(v * 2) / 2).toFixed(1).replace(/\.0$/, '');
const sign = v => (v > 0.05 ? '+' : v < -0.05 ? '\u2212' : '') + fa(Math.abs(v));

/* ── the compact resource strip (new) ──
   The figure is the gap, supply less demand, so it agrees with the colour and the word beneath it. What trade
   brings or sends goes on the sub-line, where the old page kept its "Traded" column. */
const strip = R.map(({ r, prod, net, sup, dem, q }) => {
  const s = st(q), gap = sup - dem;
  return `<div class="trs-c${s[0] ? ' ' + s[0] : ''}">
    <span class="trs-h">${ico(r)}<span>${NAME[r]}</span></span>
    <b class="trs-v num">${sign(gap)}</b>
    <span class="sbar ${s[0]}" role="img" aria-label="${NAME[r]}: ${fa(sup)} available against ${fa(dem)} needed"><i style="width:${(Math.min(Math.max(q, 0), 1.5) / 1.5 * 100).toFixed(1)}%"></i><b></b></span>
    <span class="trs-s">${s[1]} · <span class="num">${fa(sup)} of ${fa(dem)}</span> a day<br><span class="trs-t">${Math.abs(net) < 0.05 ? 'nothing traded' : net > 0 ? `trade brings <span class="num">${fa(net)}</span>` : `trade sends <span class="num">${fa(-net)}</span>`}</span></span>
  </div>`;
}).join('');

/* ── Floor ── */
const FLOOR = `
<div class="tr-needs">
  <button class="notice" type="button"><span class="notice-k">Needs you</span><span>Pennyholm and Saltbarrow offer you trade deals, and you are short of iron and oil.</span><span class="notice-go">Open deals \u2192</span></button>
</div>

<section>
  <h2 class="h2">Your resources</h2>
  <div class="tr-strip">${strip}</div>
  <p class="tr-eff">
    <span><span class="lbl">Army</span> <b class="num"><span class="times">\u00d7</span>0.84</b></span>
    <span><span class="lbl">Economy</span> <b class="num"><span class="times">\u00d7</span>1.06</b></span>
    <span><span class="lbl">Growth</span> <b class="num"><span class="times">\u00d7</span>1.11</b></span>
    <button type="button" class="linkish small">Why these figures</button>
  </p>
  <div class="market tr-short">
    <button type="button" class="chip-btn">Fix iron shortage \u00b7 Karvesk</button>
    <button type="button" class="chip-btn">Fix oil shortage \u00b7 Lucanto</button>
  </div>
</section>

<div class="trade-grid tr-floor-grid">
  <section>
    <h2 class="h2">Propose a deal</h2>
    <form class="deal-form" novalidate onsubmit="return false">
      <div class="field"><label for="m-w">Trade with</label>
        <div class="name-row">
          <select class="input" id="m-w">
            <option>\u2605 Karvesk (computer)</option><option>\u2605 Lucanto</option>
            <option selected>Pennyholm (computer)</option><option>Saltbarrow</option>
            <option>Beurshaven (ally)</option><option disabled>Ashmoor (at war)</option>
            <option disabled>Mewstone (embargo)</option>
          </select>
          <button type="button" class="btn ghost small" aria-pressed="false">\u2606 Pin</button>
        </div>
        <div class="market tr-favs">
          <button type="button" class="chip-btn">\u2605 Karvesk</button>
          <button type="button" class="chip-btn">\u2605 Lucanto</button>
        </div>
      </div>
      <div class="deal-cols">
        <div class="field"><label for="m-ga">You send (per day)</label>
          <div class="name-row"><input class="input num-in" id="m-ga" type="number" value="4" step="0.5">
            <select class="input" aria-label="Resource you send"><option>Food</option><option selected>Timber</option><option>Iron</option><option>Oil</option><option>Goods</option></select></div></div>
        <div class="field"><label for="m-ra">You receive (per day)</label>
          <div class="name-row"><input class="input num-in" id="m-ra" type="number" value="2.5" step="0.5">
            <select class="input" aria-label="Resource you receive"><option>Food</option><option>Timber</option><option selected>Iron</option><option>Oil</option><option>Goods</option></select></div></div>
      </div>
      <div class="field"><label for="m-end">Runs for</label>
        <select class="input" id="m-end"><option>No end date</option><option selected>30 days</option><option>7 days</option></select></div>
      <div class="deal-preview">
        <p>You send <b>4 timber</b> a day and receive <b>2.5 iron</b> a day. A fair price is about 2.5 iron, so this is <b>fair</b>.</p>
        <p class="hint">Pennyholm can spare 3.5 iron a day and is short of timber, so it should accept at once. Your iron shortage would close to 0.5 a day.</p>
      </div>
      <div class="row"><button class="btn" type="submit">Propose deal</button>
        <button type="button" class="btn ghost">Open to the whole region</button></div>
    </form>
  </section>

  <section>
    <h2 class="h2">At a glance</h2>
    <div class="tr-slots">
      <p><b>7 of 14</b> deal slots used <span class="hint">(12 base, 1 from Market Hall, 1 from your alliance)</span></p>
      <span class="sbar" role="img" aria-label="7 of 14 deal slots used"><i style="width:50%"></i></span>
      <p class="hint">7 free. Offers you send count until they are answered or withdrawn.</p>
      <p><button type="button" class="linkish small">Rent one more slot for 7 days (40 goods from your stockpile)</button></p>
    </div>
    <h3 class="lbl-h" style="margin-top:24px">Best matches</h3>
    <p class="hint" style="margin-bottom:10px">They can spare what you lack and lack what you have spare.</p>
    <ul class="tr-match">
      <li><b>Karvesk</b><span>Spares 4.5 iron \u00b7 short of timber</span><button type="button" class="btn ghost small">Fill in</button></li>
      <li><b>Lucanto</b><span>Spares 3 oil \u00b7 short of goods</span><button type="button" class="btn ghost small">Fill in</button></li>
      <li><b>Beurshaven</b><span>Spares 2 iron \u00b7 short of food</span><button type="button" class="btn ghost small">Fill in</button></li>
    </ul>
    <p class="hint" style="margin-top:12px"><button type="button" class="linkish small">See all 23 nations on the Market tab \u2192</button></p>
  </section>
</div>`;

/* ── Deals ── */
const dRow = (nm, send, get, status, acts, warn) => `<li class="deal">${flag()}<div class="deal-b"><b>${nm}</b><span>You send ${send} a day \u00b7 you receive ${get} a day</span>${warn || ''}</div>${status}<span class="deal-a">${acts}</span></li>`;

const DEALS = `
<section>
  <p class="tr-slim"><b>7 of 14</b> deal slots used \u00b7 <span class="hint">7 free</span> <button type="button" class="linkish small">Rent a slot</button></p>

  <h3 class="lbl-h tr-in-h">Offers to you</h3>
  <ul class="deals">
    ${dRow('Pennyholm', '3 goods', '2 iron', '<span class="pill">Offer</span><span class="deal-end">waiting 2 days</span>', '<button class="btn" type="button">Accept</button><button class="btn ghost" type="button">Counter</button><button class="btn ghost" type="button">Decline</button>')}
    ${dRow('Saltbarrow', '5 timber', '2.5 oil', '<span class="pill">Offer</span><span class="deal-end">waiting 4 days</span><span class="pill tr-nu">Reminder sent</span>', '<button class="btn" type="button">Accept</button><button class="btn ghost" type="button">Counter</button><button class="btn ghost" type="button">Decline</button>', '<span class="deal-warn">Saltbarrow can spare only 1.5 oil a day, so both sides would deliver only that share.</span>')}
  </ul>

  <h3 class="lbl-h tr-open-h" style="margin-top:22px">Open offers in Meridian Reach</h3>
  <p class="hint">Posted on the Community Board. The first nation to sign one gets the deal.</p>
  <ul class="deals">
    ${dRow('Open to every nation of Meridian Reach', '2 food', '1.5 iron', '<span class="pill">Open</span><span class="deal-end">posted 6 hours ago</span>', '<button class="btn small" type="button">Sign the deal</button>')}
  </ul>

  <h3 class="lbl-h" style="margin-top:22px">Active deals</h3>
  <p class="deal-warn tr-health">One deal is not delivering in full: you are missing 0.8 oil a day. Suspended and frozen deals deliver nothing; the others are short because a side cannot spare enough.</p>
  <ul class="deals">
    ${dRow('Karvesk', '3.5 timber', '2 iron', '<span class="pill up">Active</span><span class="deal-end">ends in 19 days</span>', '<button class="linkish small" type="button">End deal</button>')}
    ${dRow('Beurshaven', '2 goods', '1.5 food', '<span class="pill up">Active</span><span class="deal-end">no end date</span>', '<button class="linkish small" type="button">End deal</button>', '<span class="deal-warn">A customs union’s common tariff: 10% less flow with outsiders.</span>')}
    ${dRow('Lucanto', '4 goods', '2.5 oil', '<span class="pill">68% delivered</span>', '<button class="linkish small" type="button">End deal</button>')}
    ${dRow('Threshing Floor', '2 food', '1.5 iron', '<span class="pill up">Active</span><span class="deal-end">no end date</span>', '<button class="linkish small" type="button">End deal</button>', '<span class="deal-warn">The Assembly’s sanctions on Threshing Floor: this deal delivers 25% less until 8 December. Trading on makes you a sanctions breaker.</span>')}
    ${dRow('Mewstone', '3 timber', '2 goods', '<span class="pill down">Stopped by an embargo</span>', '<button class="linkish small" type="button">End deal</button>')}
    ${dRow('Ilsund Isles', '2 oil', '1.5 food', '<span class="pill down">Stopped by an export ban</span>', '<button class="linkish small" type="button">End deal</button>')}
    ${dRow('Ashmoor', '2 timber', '1 iron', '<span class="pill down">Suspended by war</span>', '<button class="linkish small" type="button">End deal</button>')}
  </ul>

  <h3 class="lbl-h" style="margin-top:22px">Your offers</h3>
  <p class="hint">Oldest first. Unanswered offers lapse after 10 days and free their slot. <button type="button" class="linkish small">Only those waiting over 3 days (1)</button></p>
  <ul class="deals">
    ${dRow('Threshing Floor', '3 goods', '2 food', '<span class="pill">Waiting</span><span class="deal-end">waiting 5 days</span><span class="deal-end tr-meta">Threshing Floor: last seen 2 days ago \u00b7 usually answers within a day</span>', '<button class="linkish small" type="button">Send a reminder</button> <button class="linkish small" type="button">Withdraw</button>')}
    ${dRow('Mewstone', '2 timber', '1 oil', '<span class="pill down">Declined</span>', '<button class="linkish small" type="button">Withdraw</button>')}
  </ul>
</section>`;

/* ── Market ── */
const BOARD = [
  { nm: 'Karvesk', tags: 'computer', sp: { food: -2, timber: -3, iron: 4.5, oil: 1, goods: 0.5 }, match: 1, fav: 1 },
  { nm: 'Lucanto', tags: 'computer', sp: { food: 1, timber: 0, iron: 0.5, oil: 3, goods: -2.5 }, match: 1, fav: 1 },
  { nm: 'Beurshaven', tags: 'your trade bloc', sp: { food: -1.5, timber: 2, iron: 2, oil: 0, goods: 6 }, match: 1, fav: 0 },
  { nm: 'Pennyholm', tags: 'computer \u00b7 trade agreement', sp: { food: 3, timber: -2, iron: 3.5, oil: -0.5, goods: 1 }, match: 1, fav: 0 },
  { nm: 'Saltbarrow', tags: '', sp: { food: 2, timber: 1, iron: 0, oil: 1.5, goods: -1 }, match: 0, fav: 0 },
  { nm: 'Threshing Floor', tags: 'computer', sp: { food: 8, timber: 0.5, iron: -2, oil: -1.5, goods: -3 }, match: 0, fav: 0 },
  { nm: 'Ilsund Isles', tags: '', sp: { food: -1, timber: 5, iron: 0, oil: 0.5, goods: 2 }, match: 0, fav: 0 },
  { nm: 'Ashmoor', tags: 'at war', sp: { food: 0, timber: 1, iron: 2, oil: 0, goods: 0 }, match: 0, war: 1, fav: 0 },
];
const band = v => v >= 5 ? ['plenty', 'Plenty'] : v >= 1 ? ['some', 'Some'] : v > -1 ? ['even', 'Even'] : ['short', 'Short'];
const exact = o => /bloc|agreement/.test(o.tags);
const show = o => v => exact(o) ? (v > 0 ? '+' : v < 0 ? '\u2212' : '') + fa(Math.abs(v)) : band(v)[1].toLowerCase();
const RES = ['food', 'timber', 'iron', 'oil', 'goods'];
const LACK = new Set(['iron', 'oil']);

const bHead = `<tr><th scope="col">Nation</th>${RES.map(r => `<th scope="col" class="num"><button type="button" class="linkish small${r === 'iron' ? ' on' : ''}" aria-pressed="${r === 'iron'}">${ico(r, 1)}${NAME[r]}${r === 'iron' ? ' \u25be' : ''}</button></th>`).join('')}</tr>`;
const bBody = BOARD.map(o => {
  const cells = RES.map(r => {
    const v = o.sp[r], b = band(v), can = !o.war && v >= 1;
    const inner = show(o)(v) + (r === 'iron' && v >= 1 ? '<i class="tb-tr up" title="Growing since an earlier day">\u25b2</i>' : '');
    return `<td class="num tb-c ${b[0]}${LACK.has(r) && v >= 1 ? ' want' : ''}">${can ? `<button type="button" class="tb-cell" title="Propose: ${o.nm} sends you ${low(r)}">${inner}</button>` : inner}</td>`;
  }).join('');
  return `<tr class="${o.war ? 'tb-war' : ''}${o.match ? ' tb-m' : ''}"><th scope="row"><button type="button" class="tb-star" aria-pressed="${!!o.fav}" title="${o.fav ? 'Unpin' : 'Pin to the top'}">${o.fav ? '\u2605' : '\u2606'}</button> ${o.nm}${o.match ? '<span class="pill up tb-match">Match</span>' : ''}${o.tags ? `<span class="hint tb-tags">${o.tags}</span>` : ''}</th>${cells}</tr>`;
}).join('');

const PRICE = { food: [0.9, 0.95, 1.0, 0.98, 1.05, 1.02, 1.04], timber: [1.2, 1.15, 1.1, 1.12, 1.08, 1.05, 1.02],
  iron: [1.3, 1.35, 1.4, 1.48, 1.52, 1.6, 1.66], oil: [1.8, 1.85, 1.9, 2.0, 2.1, 2.15, 2.24], goods: [1.0, 1.02, 0.99, 0.97, 0.96, 0.95, 0.94] };

/* the nation market of PR #670, one-time exchanges, with mkView()'s own markup */
const mkRow = (nm, kind, ends, give, want, mine) => `<li class="deal">${flag()}<div><b>${nm}</b> <span class="hint">${mine ? 'Your offer' : kind} · ${ends}</span><p>Offers ${give} for ${want}.</p></div><button type="button" class="btn ghost small">${mine ? 'Withdraw' : 'Accept'}</button></li>`;
const resOpts = sel => RES.map(r => `<option${r === sel ? ' selected' : ''}>${NAME[r]}</option>`).join('');
/* a rule between the board and the new market, so the two mechanics do not read as one list */

const NATION_MARKET = `
<section id="nation-market">
  <h3 class="lbl-h mk-h">One-time exchanges</h3>
  <p class="hint">Make a one-time exchange from your stockpile, with no trade route. Offers last seven days; offered resources are reserved until the exchange closes.</p>
  <div class="trade-grid mk-grid">
    <div>
      <div class="field"><label for="mk-search">Search nations or resources</label><input class="input" id="mk-search" autocomplete="off"></div>
      <div class="name-row">
        <select class="input" id="mk-filter" aria-label="Offer type"><option>All offers</option><option>Buying</option><option>Selling</option><option>My offers</option></select>
        <select class="input" id="mk-resource" aria-label="Resource"><option>All resources</option>${resOpts()}</select>
      </div>
      <ul class="deals" id="mk-results">
        ${mkRow('Karvesk', 'Seller', '7 December', '40 iron', '55 goods')}
        ${mkRow('Beurshaven', 'Buyer', '6 December', '60 goods', '45 timber')}
        ${mkRow('Saltbarrow', 'Seller', '5 December', '25 oil', '40 food')}
        ${mkRow('Envoyland', '', '4 December', '30 timber', '35 iron', true)}
      </ul>
    </div>
    <div>
      <h3 class="lbl-h">Post an offer</h3>
      <form class="deal-form" onsubmit="return false">
        <div class="field"><label for="mk-kind">Offer type</label><select class="input" id="mk-kind"><option>Buy</option><option selected>Sell</option></select></div>
        <div class="field"><label for="mk-give">You offer</label><div class="name-row"><input class="input num-in" id="mk-give" type="number" min="1" max="300" step="1" value="15"><select class="input" aria-label="Resource you offer">${resOpts('timber')}</select></div></div>
        <div class="field"><label for="mk-want">You want</label><div class="name-row"><input class="input num-in" id="mk-want" type="number" min="1" max="300" step="1" value="20"><select class="input" aria-label="Resource you want">${resOpts('goods')}</select></div></div>
        <button class="btn" type="submit">Post offer</button>
      </form>
      <p class="hint">You need a Registered Nation. The recipient needs stockpile room for the full exchange.</p>
    </div>
  </div>
</section>`;

const MARKET = `
<section class="tb">
  <h2 class="h2">Market</h2>
  <p class="mk-lede">Two different things live here. <b>Standing offers</b> is who in the region could trade with you, and fills in a deal that runs every day. <b>One-time exchanges</b> is a single swap out of your stockpile, which happens once and is done.</p>
  <h3 class="lbl-h" style="margin-top:26px">Standing offers</h3>
  <p class="hint">What every nation in your region can spare each day, and what it is short of. Exact figures for allies and trade-agreement partners, bands for the rest. Choose a resource to rank suppliers; select a figure to fill in a deal. Matches have what you lack and lack what you have spare.</p>
  <p class="tb-sup">Best suppliers of iron: <b>Karvesk, Pennyholm, Beurshaven</b> <button type="button" class="linkish small">Clear</button></p>
  <p class="tb-find"><input type="search" aria-label="Find a nation" placeholder="Find a nation\u2026"></p>
  <div class="tbl-wrap"><table class="tbl tb-tbl"><thead>${bHead}</thead><tbody>${bBody}</tbody></table></div>
  <p class="tb-more"><button type="button" class="linkish">Show 15 more</button> <span class="hint">8 of 23 nations</span></p>
</section>
<section>
  <h3 class="lbl-h" style="margin-top:8px">World prices</h3>
  <ul class="prices">${RES.map(r => `<li><span>${ico(r, 1)}${NAME[r]}</span>${spark(PRICE[r], NAME[r] + ' world price trend')}<b>${PRICE[r][PRICE[r].length - 1].toFixed(2)}</b></li>`).join('')}</ul>
  <p class="hint" style="margin-top:8px">How much the world needs of each resource compared with what it produces. Above 1 is scarce.</p>
</section>
${NATION_MARKET}`;

/* ── Ledger ── */
const NET = { food: [0, 0.5, 1, 1.5, 1, 1.5, 1.5], timber: [0, -1, -1.5, -2, -2.5, -2, -2],
  iron: [0, 0, 1, 1.5, 2, 2, 2], oil: [0, 0, 0, 0.5, 1, 1, 1], goods: [0, -0.5, -1, -1, -1.5, -1.5, -1.5] };
const LEDGER = `
<section>
  <h2 class="h2">Trends</h2>
  <div class="tr-trends">${RES.map(r => `<div>${ico(r, 1)}<span class="lbl">${NAME[r]}</span>${spark(NET[r], NAME[r] + ' net trade, last 7 days')}<span class="hint">net ${sign(NET[r][6])}</span></div>`).join('')}</div>
  <p class="hint">Net trade per day over the last 7 days, kept on this device.</p>

  <h3 class="lbl-h" style="margin-top:28px">Trade history</h3>
  <ul class="tr-log">
    <li><span class="muted">a day ago</span> Signed with Karvesk \u00b7 sent 3.5 timber, received 2 iron a day</li>
    <li><span class="muted">2 days ago</span> Declined an offer from Mewstone</li>
    <li><span class="muted">4 days ago</span> Signed with Lucanto \u00b7 sent 4 goods, received 2.5 oil a day</li>
    <li><span class="muted">9 days ago</span> Ended with Cresswick \u00b7 sent 2 food, received 1 iron a day \u00b7 ran 12 days, about 12 iron received</li>
    <li><span class="muted">11 days ago</span> Signed with Beurshaven \u00b7 sent 2 goods, received 1.5 food a day</li>
    <li><span class="muted">16 days ago</span> Signed with Cresswick \u00b7 sent 2 food, received 1 iron a day</li>
  </ul>
</section>`;

/* ── what moved where ── */
const KEY = `
<section class="tr-key">
  <h2 class="h2">What moved where</h2>
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th scope="col">On the page today</th><th scope="col">Goes to</th><th scope="col">Change</th></tr></thead><tbody>
  <tr><th scope="row">Header, four-sentence intro</th><td>Floor</td><td>Cut to one sentence; the rest moves to Help</td></tr>
  <tr><th scope="row">Resources, five full rows</th><td>Floor</td><td>One five-cell strip, each cell expandable</td></tr>
  <tr><th scope="row">Army / Economy / Growth figures</th><td>Floor</td><td>Three figures on one line</td></tr>
  <tr><th scope="row">Shortage fix chips</th><td>Floor</td><td>Unchanged</td></tr>
  <tr><th scope="row">Slot meter and rent</th><td>Floor</td><td>Unchanged; one line repeated on Deals</td></tr>
  <tr><th scope="row">Propose a deal form</th><td>Floor</td><td>Moves up, beside the slot meter</td></tr>
  <tr><th scope="row">Offers to you, open offers, active deals, your offers</th><td>Deals</td><td>Unchanged; tab carries a count</td></tr>
  <tr><th scope="row">Embargo, export-ban and sanctions lines on a deal (#660)</th><td>Deals</td><td>Unchanged; they are why the tab needs the room</td></tr>
  <tr><th scope="row">World market chip list</th><td>\u2014</td><td><b>Dropped.</b> The board is the one picker</td></tr>
  <tr><th scope="row">Market board</th><td>Market</td><td>Renamed <b>Standing offers</b>; the canonical partner picker</td></tr>
  <tr><th scope="row">World prices</th><td>Market</td><td>Beside the board, where prices are read</td></tr>
  <tr><th scope="row">Nation market (#670)</th><td>Market</td><td>Renamed <b>One-time exchanges</b>; on the same tab as the board, ruled off from it so the two mechanics are told apart</td></tr>
  <tr><th scope="row">Trends, trade history</th><td>Ledger</td><td>Unchanged</td></tr>
  </tbody></table></div>
  <h3 class="lbl-h" style="margin-top:30px">Found while building this</h3>
  <ul class="tr-log">
    <li>In <b>#660</b>, the partner list disables an embargoed nation but labels it <b>\u201c(at war)\u201d</b>: the option\u2019s label reads the same flag that mixes war and embargo. The mock-up says \u201c(embargo)\u201d, which is what it should say.</li>
    <li><b>#670</b>\u2019s <code>mkView()</code> opens its own <code>.trade-grid</code>, so it assumes the full page width and cannot sit in one column of another grid.</li>
    <li><b>#670</b> calls <code>quietRender()</code> on every market snapshot while <code>S.view==='trade'</code>. With tabs it should repaint only while the Market tab is open.</li>
  </ul>
</section>`;

const TABS = [['floor', 'Floor', ''], ['deals', 'Deals', '<span class="badge">2</span>'], ['market', 'Market', ''], ['ledger', 'Ledger', ''], ['key', 'What moved where', '']];

const page = `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>The Board of Trade in four tabs, mock-up</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:opsz,wght@6..96,400;6..96,600;6..96,700&family=Public+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500;600&display=swap" rel="stylesheet">
<style>
/* ── the game's own rules, sliced out of game/edictum.html ── */
${gameCss}

/* ── what the mock-up adds ── */
.wrap{max-width:1180px;margin:0 auto;padding:28px 20px 80px}
.tr-needs{margin:22px 0 26px}
.tr-needs .notice{width:100%}
.trs-t{color:var(--ink-3)}

/* the compact resource strip, in place of five res-rows */
.tr-strip{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:1px;background:var(--rule);border:1px solid var(--rule);border-radius:3px;overflow:hidden}
.trs-c{background:var(--sheet);padding:12px 13px 13px;display:flex;flex-direction:column;gap:7px;min-width:0}
.trs-c.down{background:color-mix(in srgb,var(--down-soft) 55%,var(--sheet))}
.trs-h{display:flex;align-items:center;gap:7px;font-family:var(--f-mono);font-size:11.5px;font-weight:500;text-transform:uppercase;letter-spacing:.1em;color:var(--ink-3);min-width:0}
.trs-h span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.trs-h .r-ic svg{width:17px;height:17px}
.trs-v{font-family:var(--f-display);font-size:27px;line-height:1;font-weight:600;font-variation-settings:"opsz" 40}
.trs-c.down .trs-v{color:var(--down)}
.trs-c.up .trs-v{color:var(--up)}
.trs-c .sbar{width:100%}
.trs-s{font-size:12.5px;color:var(--ink-2);line-height:1.35}

/* the three effect figures on one line */
.tr-eff{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 26px;margin:16px 0 0}
.tr-eff>span{display:inline-flex;align-items:baseline;gap:8px}
.tr-eff b{font-family:var(--f-display);font-size:19px;font-weight:600}
.tr-short{margin-top:16px}

.tr-floor-grid{margin-top:34px}
.tr-match{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:1px;background:var(--rule);border:1px solid var(--rule);border-radius:3px;overflow:hidden}
.tr-match li{background:var(--sheet);padding:11px 13px;display:grid;grid-template-columns:1fr auto;gap:2px 12px;align-items:center}
.tr-match b{font-weight:600}
.tr-match span{grid-column:1;font-size:13px;color:var(--ink-2)}
.tr-match .btn{grid-column:2;grid-row:1/3}
.tr-slim{padding:10px 13px;border:1px solid var(--rule);border-radius:3px;background:var(--sheet);margin:0 0 22px}

.tr-key{margin-top:44px;padding-top:30px;border-top:3px double var(--rule-2)}
/* the two markets are different mechanics, so a rule keeps them apart */
#nation-market{margin-top:40px;padding-top:28px;border-top:3px double var(--rule-2)}
.mk-h{font-size:13px;color:var(--ink)}
.mk-grid{margin-top:16px}
.mk-lede{max-width:78ch;color:var(--ink-2);margin:0 0 4px}
.tr-key .tbl th[scope=row]{font-weight:400;color:var(--ink-2)}

/* the tab bar and panels of the mock-up itself */
.mk-note{max-width:70ch;margin:0 0 22px;color:var(--ink-2)}
.mk-panel[hidden]{display:none}
@media (max-width:900px){
  .tr-strip{grid-template-columns:repeat(2,minmax(0,1fr))}
  .trs-c:last-child{grid-column:1/-1}
  .wrap{padding:18px 16px 60px}
}
@media (max-width:560px){
  .tr-eff{gap:6px 18px}
}
</style>
</head>
<body>
<main class="main"><div class="wrap">
  <header class="vh">
    <p class="eyebrow">Board of Trade</p>
    <h1>Trade</h1>
    <p>Swap what your land has spare for what it lacks. Shortages slow growth, weaken your army and cost your economy.</p>
  </header>
  <p class="mk-note">Mock-up, ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}, built from <code>${SRCNOTE}</code>. The one long page split four ways, drawn with the game's own stylesheet, and carrying the sanctions of #660 and the nation market of #670. A nation short of iron and oil, with timber and goods to spare.</p>

  <div class="gv-tabs" role="tablist" aria-label="Board of Trade">
    ${TABS.map(([k, l, b], j) => `<button type="button" role="tab" class="gv-tab${j ? '' : ' on'}" aria-selected="${!j}" data-t="${k}">${l}${b}</button>`).join('')}
  </div>

  <div class="mk-panel" id="p-floor">${FLOOR}</div>
  <div class="mk-panel" id="p-deals" hidden>${DEALS}</div>
  <div class="mk-panel" id="p-market" hidden>${MARKET}</div>
  <div class="mk-panel" id="p-ledger" hidden>${LEDGER}</div>
  <div class="mk-panel" id="p-key" hidden>${KEY}</div>
</div></main>
<script>
document.querySelectorAll('.gv-tab').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.gv-tab').forEach(o => { const on = o === b; o.classList.toggle('on', on); o.setAttribute('aria-selected', on); });
  document.querySelectorAll('.mk-panel').forEach(p => { p.hidden = p.id !== 'p-' + b.dataset.t; });
}));
</script>
</body>
</html>`;

const dest = path.join(root, 'tools/mockups/trade-floor.html');
fs.writeFileSync(dest, page);
console.log('wrote ' + dest + ' (' + Math.round(page.length / 1024) + ' KB, of which ' + Math.round(gameCss.length / 1024) + ' KB is the game\u2019s own stylesheet)');
