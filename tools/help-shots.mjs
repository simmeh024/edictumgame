// The pictures of How to play (docs/help.md): taken in the game itself, light and dark, of the nation tools/help-scene.mjs
// makes. Writes src/help/<name>-light.webp and -dark.webp, and the list with sizes, words and numbered points to
// game/parts/js/2027-01-09-help-pictures.js.
//   python3 build.py && node tools/help-shots.mjs            (all of them, about a minute and a half)
//   node tools/help-shots.mjs cities,ch-war                  (only these; the others keep their place in the list)
// A picture: k its name (a topic of the guide, or ch-<chapter>, tree, blds, why, new for a tile), h the page, pre what to
// do first, s what to photograph (one or more selectors, their common box), mh its greatest height, a what it shows for
// a screen reader, c a line under it, p its points: [selector, words]. A selector may end in |text: the first match
// with that text. A tile (th) is a close-up of w × w*10/16 px from the corner of s.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, serve, scene, sleep } from './help-scene.mjs';

const capital = K => K.S(() => window.__game.S.nation.cities[0].id);
const city = async K => { await K.act('cx-sel', { id: await capital(K) }); await sleep(500); };
const plans = async K => { await city(K); await K.act('cx-tab', { k: 'b' }); await sleep(300); const b = await K.page.$('[data-act="ct-open"]'); if (b) await b.click(); await sleep(700); };
const tab = (a, v) => async K => { await K.act(a, { v, k: v }); await sleep(400); };
const click = sel => async K => { const b = await K.page.$(sel); if (b) await b.click(); await sleep(600); };

const SHOTS = [
  { k: 'start', h: 'nation', s: ['.stp'], mh: 430, a: 'The Nation page of a young nation, with its next tasks', p: [['.tut-seals .is-on b|Capital', 'The four steps that set a nation up'], ['.tut-pk-r.is-rec b|Claim', 'What to do next'], ['.tut-pk-r.is-rec .btn', 'This button takes you there'], ['.tut-pk-r.is-rec .tut-tok', 'What you earn for it']] },
  { k: 'issues', h: 'issues', s: ['.ed-head', '.dd', '.ed-first', '.ed-tabs', '.ed-rows'], mh: 620, a: 'The Edicts page with three edicts waiting', p: [['.ed-slots', 'How many edicts wait, and when the next one comes'], ['.dd h2', 'Small tasks for today, with a reward'], ['.ed-first .btn,.ed-first [data-act="open"]|Read', 'Read the edict, then choose an answer'], ['.edict-pin', 'Pin it to answer later']] },
  { k: 'land', h: 'map', vp: [900, 760], s: ['.map-wrap'], mh: 560, a: 'The World map with the nation’s land and a highlighted block beside it', p: [['button|Claim the', 'Claims the highlighted block beside your border'], ['.mpr-bar button|Claim,.mpr-over button|Claim', 'The tools. Claim shows how many credits you have']] },
  { k: 'pop', h: 'nation/people', s: ['.mile-now'], mh: 320, a: 'The growth card: people now, the next milestone and what it opens', p: [['.mile-pop', 'Your people now'], ['.mile-next .bar', 'How far to the next milestone'], ['.mile-next p:last-of-type', 'What opens when you get there']] },
  { k: 'cities', h: 'cities', pre: K => K.act('cx-view', { v: 'all' }), s: ['.cx-cl'], mh: 420, a: 'The Cities page with a card for each city', p: [['.cx-card-n', 'How many things there wait for you'], ['.cx-mood-t', 'The city’s mood'], ['.cx-blks', 'Its building blocks: a filled one has a building, in the colour of its upgrade'], ['.cx-cl [data-act="cx-cf"]|Needs', 'Show only the cities that need you']] },
  { k: 'city-build', h: 'cities', pre: plans, s: ['#bk-farm'], fix: 1, mh: 400, max: 420, a: 'The card of a building you can put up', p: [['.opt-t', 'How long it takes'], ['.opt-gain', 'What it adds in this very city'], ['.ux-requirements', 'The price, ticked when you have it']] },
  { k: 'research', h: 'research', s: ['.rs-figbox', '#rs-p-overview'], mh: 640, a: 'The Research page with technologies ready to study', p: [['.fig.rs-fig-t', 'How much of the tree you have'], ['.rs-figs .fig:nth-child(2)', 'Research Credits to spend'], ['.rs-figs .fig:nth-child(3)', 'How many come every day'], ['[data-act="rs-research"],.rs-ov .btn|Research', 'Studies it']] },
  { k: 'trade', h: 'trade', s: ['.stk-strip', '#trv-tabs', '.tr-strip', '.tr-short'], mh: 700, a: 'The Trade page: what is in store, and what is short', p: [['.stk-strip .stk-food', 'What you have, and what comes in a day'], ['.trs-c.down', 'Red: you use more than you make'], ['.trs-c.up', 'Green: you have some to spare'], ['.tr-short .chip-btn', 'Fills in a deal that solves it']] },
  { k: 'cab', h: 'government/cabinet', s: ['#gv-brief'], mh: 420, a: 'A minister’s briefing with two answers', p: [['#gv-brief button|', 'Two answers to a question a day'], ['#gv-brief .gl|loyalty,#gv-brief li|loyalty', 'Every answer moves the minister’s loyalty']] },
  { k: 'tax', h: 'government/budget', s: ['#gv-txw'], mh: 330, a: 'What the income tax does, on a scale', p: [] , c: 'The green box is where your mandate refills fastest.' },
  { k: 'spies', h: 'intel', s: ['.ib-roster', '#ib-panel .ib-col:first-child'], mh: 760, max: 804, a: 'The Intelligence page: three agents and an operation being planned', p: [['.ib-roster b', 'Your agents, and who is free'], ['.cv-card select', 'The nation it is aimed at'], ['.cv-card .on,.cv-card [aria-pressed="true"]', 'The operation, and its cost']] },
  { k: 'airroutes', h: 'airroutes', s: ['#arp-p'], mh: 460, a: 'The Air routes page with its board of departures', p: [['.arp-figs li:nth-child(2)', 'Gates: each Airport has a few'], ['.arp-figs .sum', 'What your flights leave you after their oil'], ['.arp-board tbody tr', 'A route, and what it brings']] },
  { k: 'nb', h: 'diplomacy', s: ['.dp-cards'], mh: 500, a: 'The Diplomacy page: alliances, relations, gifts and embassies', p: [['.dp-card:nth-child(1)', 'Your alliances'], ['.dp-card:nth-child(3)', 'Who is warm to you, and who is not'], ['.dp-card:nth-child(4)', 'Gifts raise goodwill']] },
  { k: 'exp', h: 'explore', s: ['.xp-exp'], mh: 260, a: 'An expedition ready to leave', p: [['.xp-pill', 'How far it can go'], ['.xp-lede b', 'The chance that it finds something'], ['[data-act="exp-send"]', 'Sends it there']] },
  { k: 'museum', h: 'museum', s: ['.mu-plan'], mh: 560, max: 500, a: 'The floor plan of the Museum', c: 'Choose a room on the plan to walk in.', p: [] },
  { k: 'stats', h: 'stats', s: ['.fp-card'], mh: 660, a: 'The national fingerprint: a flower with a petal for each census score', c: 'A petal for each score. The ring inside marks the middle.', p: [] },
  { k: 'studios', h: 'customise', s: ['#cz-studios'], mh: 150, a: 'The row of Studios on the Customise page', c: 'Each Studio opens with a tap.', p: [] },
  { k: 'passport', h: 'passport', s: ['.pp-book'], mh: 640, a: 'The cover of a passport', p: [] },
  { k: 'events', h: 'almanac', s: ['.alm-next'], mh: 280, a: 'The Almanac: four dates with a clock that counts down', c: 'The Almanac has every date of the game.', p: [] },
  { k: 'dispatch', h: 'dispatch', s: ['.dsp'], mh: 760, a: 'The front page of the Daily Dispatch', p: [] },
  { k: 'achievements', h: 'achievements', s: ['.hr-how'], mh: 290, a: 'How achievements, prestige and ranks follow from each other', p: [] },
  { k: 'settings', h: 'settings', s: ['#sg'], mh: 560, a: 'The Settings page, a list of its parts', p: [['#sg input[type="search"]', 'Type what you are looking for']] },
  { k: 'wonder', h: 'wonder', s: ['.wd-svg', '.wd-box|Give to this phase'], mh: 560, a: 'The Great Statue, still to be built, with what its first phase needs', p: [['.wd-box|Give to this phase', 'What the phase still needs, and what you give']] },
  { k: 'currency', h: 'exchange', s: ['#fxb-work'], mh: 420, a: 'The Foreign Exchange Bureau: four figures that set what a currency is worth', p: [] },
  { k: 'world', h: 'region', s: ['#rgn'], mh: 560, a: 'The Region page: its Assembly, newcomers, harvests and who leads', p: [] },
  { k: 'inspect', h: 'map', vp: [1400, 900], pre: K => K.S(() => { window.__game.S.mapPick = window.__game.S.nation.cities[0].c; window.__game.render(); }), s: ['#map-panel'], mh: 620, max: 420, a: 'The panel that tells about a hex you choose', p: [] },
  /* the tiles */
  { k: 'tree', th: 1, h: 'help/research-tree', s: ['.hrt-grid'], w: 430 },
  { k: 'blds', th: 1, h: 'help/buildings', s: ['.hbd-list'], w: 430 },
  { k: 'why', th: 1, h: 'help/why-tech', s: ['.hp-why-v', '.hp-chk'], w: 400 },
  { k: 'new', th: 1, h: 'help/new', s: ['.hp-nw'], w: 430 },
  { k: 'ch-first', th: 1, h: 'nation', s: ['.tut-seals'], dy: -60, w: 430 },
  { k: 'ch-rule', th: 1, h: 'issues', s: ['.ed-first'], w: 480 },
  { k: 'ch-land', th: 1, h: 'map', s: ['.map-wrap'], mid: 1, w: 420 },
  { k: 'ch-city', th: 1, h: 'cities', pre: K => K.act('cx-view', { v: 'all' }), s: ['.cx-cards'], w: 420 },
  { k: 'ch-res', th: 1, h: 'research', s: ['[data-labfig="ov"]'], w: 420, mid: 1 },
  { k: 'ch-econ', th: 1, h: 'trade', s: ['.tr-strip'], w: 440, dy: -56 },
  { k: 'ch-map', th: 1, h: 'map', pre: async K => { await K.act('map-fit'); await sleep(900); }, s: ['.map-wrap'], dy: 90, dx: 30, w: 640 },
  { k: 'ch-dip', th: 1, h: 'diplomacy', s: ['.dp-cards'], w: 400 },
  { k: 'ch-war', th: 1, h: 'intel', s: ['.cv-card'], dy: 70, w: 400 },
  { k: 'ch-far', th: 1, h: 'explore', s: ['.xp-exp'], w: 420 },
  { k: 'ch-reg', th: 1, h: 'dispatch', s: ['.dsp'], dx: 90, dy: 46, w: 480 },
  { k: 'ch-play', th: 1, h: 'achievements', s: ['.ach-head'], w: 420 },
  { k: 'ch-look', th: 1, h: 'customise', s: ['#cz-studios'], w: 420, dy: 22 },
  { k: 'ch-acct', th: 1, h: 'settings', s: ['#sg'], w: 420 }
];

const only = (process.argv[2] || '').split(',').filter(Boolean), list = SHOTS.filter(x => !only.length || only.includes(x.k)), OUT = path.join(ROOT, 'src', 'help'), PART = path.join(ROOT, 'game/parts/js/2027-01-09-help-pictures.js');
fs.mkdirSync(OUT, { recursive: true });
/* in the page: the first visible element a selector names */
const FIND = `(q,root)=>{for(const one of q.split(/,(?![^\\[]*\\])/)){const [sel,t]=one.split('|');const e=[...(root||document).querySelectorAll(sel)].find(e=>{const r=e.getBoundingClientRect();return r.width>4&&r.height>4&&(!t||e.textContent.trim().replace(/\\s+/g,' ').includes(t));});if(e)return e;}return null;}`;
const box = (K, x) => K.S(([FIND, x]) => {
  const find = eval(FIND), E = x.s.map(q => find(q)).filter(Boolean); if (!E.length) return null;
  const R = E.map(e => e.getBoundingClientRect()), pad = x.th ? 0 : x.fix ? 3 : 10, l = Math.min(...R.map(r => r.left)), t = Math.min(...R.map(r => r.top)), r = Math.max(...R.map(r => r.right)), b = Math.max(...R.map(r => r.bottom));
  let B; if (x.th) { const h = x.w * 10 / 16; B = { x: l + (x.dx || 0) + (x.mid ? (r - l - x.w) / 2 : 0), y: t + (x.dy || 0) + (x.mid ? (b - t - h) / 2 : 0), width: x.w, height: h }; }
  else { const y = t + (x.from || 0); let X = l - pad, W = r - l + 2 * pad; if (x.max && W > x.max) { X += x.from ? (W - x.max) / 2 : 0; W = x.max; } B = { x: X, y: y - pad, width: W, height: Math.min(b - y + 2 * pad, x.mh || 9999) }; }
  B.x = Math.max(0, B.x); B.y = Math.max(-scrollY, B.y);
  const P = (x.p || []).map(([q]) => { const e = find(q, E.length === 1 && E[0]) || find(q); if (!e) return null; const k = e.getBoundingClientRect(); /* a button or a card: on its corner; words: right after them */
    if (k.height > 34 || e.matches('button,.btn,select,input,summary')) return [(k.right - 3 - B.x) / B.width * 100, (k.top + 3 - B.y) / B.height * 100];
    const g = document.createRange(); g.selectNodeContents(e); const w = e.childNodes.length ? g.getBoundingClientRect() : k; return [(Math.min(w.right, k.right + 2) + 14 - B.x) / B.width * 100, (w.top + w.height / 2 - B.y) / B.height * 100]; });
  if (!x.fix && x.h !== 'map') { B.y += scrollY; B.x += scrollX; } return { B, P };
}, [FIND, { ...x, pre: 0 }]);

const X = await serve(), res = {}, bad = [];
/* the dark picture takes the size of the light one, which is measured first */
const sized = {}; for (const x of list) { let ok; const p = new Promise(r => { ok = r; }); sized[x.k] = { p, ok }; }
async function run(dark) {
  const K = await scene(X, { dark }), pen = await K.ctx.newPage(); let at = '';
  const webp = (png, w) => pen.evaluate(async ([b64, w]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode(); const k = Math.min(1, w / i.width), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/webp', .8).split(',')[1]; }, [png.toString('base64'), w]);
  for (const x of list) {
    try {
      const vp = x.vp || [1060, 900]; if (String(vp) !== at) { await K.page.setViewportSize({ width: vp[0], height: vp[1] }); at = String(vp); }
      await K.go(x.h); await K.page.waitForFunction(() => !document.querySelector('#main .lz-wait'), null, { timeout: 15000 }).catch(() => {});
      if (x.pre) await x.pre(K);
      await K.S(([F, q]) => { const e = eval(F)(q); if (e) e.scrollIntoView({ block: 'center' }); }, [FIND, x.s[0]]); await sleep(x.h === 'map' ? 1400 : 500);
      const m = await box(K, x); if (!m) { bad.push(x.k + ': nothing to photograph'); continue; }
      if (dark) { const z = await sized[x.k].p; if (z) { m.B.width = z.width; m.B.height = z.height; } } else sized[x.k].ok(m.B);
      const png = await K.page.screenshot({ clip: m.B, fullPage: x.h !== 'map' && !x.fix, animations: 'disabled' });
      fs.writeFileSync(path.join(OUT, `${x.k}-${dark ? 'dark' : 'light'}.webp`), Buffer.from(await webp(png, x.th ? 480 : 1000), 'base64'));
      if (!dark) { m.P.forEach((p, i) => { if (!p || p[0] < -1 || p[0] > 101 || p[1] < 0 || p[1] > 100) bad.push(`${x.k}: point ${i + 1} (${x.p[i][0]}) ${p ? 'outside' : 'not found'}`); });
        res[x.k] = { w: Math.round(m.B.width), h: Math.round(m.B.height), ...(x.th ? { th: 1 } : { a: x.a, ...(x.c ? { c: x.c } : {}), ...(x.p.length ? { p: x.p.map((p, i) => [...(m.P[i] || [0, 0]).map(v => +Math.max(1.8, Math.min(98.2, v)).toFixed(1)), p[1]]) } : {}) }) }; }
    } catch (e) { bad.push(x.k + ': ' + e.message.split('\n')[0]); } finally { if (!dark) sized[x.k].ok(null); }
  }
  if (K.errors.length) bad.push('page errors: ' + K.errors.slice(0, 3).join(' | '));
}
await Promise.all([run(false), run(true)]);
await X.browser.close(); X.server.close();
const src = fs.readFileSync(PART, 'utf8'), old = JSON.parse((/const HELP_PICS=(\{[\s\S]*?\});\n/.exec(src) || [, '{}'])[1]), all = {};
for (const x of SHOTS) if (res[x.k] || old[x.k]) all[x.k] = res[x.k] || old[x.k];
fs.writeFileSync(PART, src.replace(/const HELP_PICS=\{[\s\S]*?\};\n/, () => `const HELP_PICS={\n${Object.entries(all).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n};\n`));
const kb = fs.readdirSync(OUT).reduce((n, f) => n + fs.statSync(path.join(OUT, f)).size, 0) / 1024;
console.log(`${Object.keys(res).length} pictures, ${Math.round(kb)} KB in src/help`); for (const b of bad) console.log('  ' + b);
process.exit(bad.length ? 1 : 0);
