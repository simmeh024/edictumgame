import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// The Club's reward at every rank-up in the browser, on the page as built, with no Firestore (a local game) and a
// stand-in for the server's answers (docs/par-pari.md › Club rewards at every rank-up): the switch above the road of
// rewards; the Club's room for a nation that is no member, with what it has won behind glass; a piece looked at on the
// player's own nation; the rank-up's pop-up with the Club's half, locked and open, and put away for good; the Club's page
// in the Shop, its line dragged, its plans; the free days that show and do not unlock; the welcome after joining, all of
// it put on at once and undone; the room of a season that is over; a member's page and a visitor's. Pictures in test/out
// (ppclub-<tag>-….png). Light on a desktop, dark on a phone. The rules themselves, with the server:
// test/par-pari-ops.test.mjs and test/shop-backend.test.mjs.
//   python3 build.py && node test/par-pari-club-e2e.mjs [desk|phone]
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => {
  let f = path.join(PUB, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(PUB)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const pwMod = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const pw = pwMod.chromium ? pwMod : pwMod.default;
const browser = await pw.chromium.launch();
let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info).slice(0, 900)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NOW = Date.parse('2027-01-10T12:00:00Z'), DAY = 864e5;

async function look([theme, viewport, tag, name]) {
  const ctx = await browser.newContext({ viewport, colorScheme: theme, hasTouch: tag === 'phone' }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message + ' ' + String(e.stack || '').split('\n').slice(1, 3).join(' ')));
  await page.clock.install({ time: NOW });
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', name); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  const shot = async (n, el) => { await sleep(120); return (el ? page.locator(el).first() : page).screenshot({ path: path.join(OUT, `ppclub-${tag}-${n}.png`) }); };
  const text = el => page.evaluate(q => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }, el);
  const press = async (el, wait = 250) => { await page.evaluate(q => { const b = document.querySelector(q); if (!b) throw new Error('nothing to press: ' + q); b.click(); }, el); await sleep(wait); };
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  /* the server's stand-in: calls are kept, the design comes back as it was sent; the Shop open, with its three plans */
  await page.evaluate(async ({ NOW }) => {
    const G = window.__game, n = G.clone(G.S.nation); delete n.onb; n.pprk = [9, 0, 0]; G.commit(n); G.S.ownIn = true; G.S.mode = 'world'; G.S.google = 1;
    const D = new Proxy(function () {}, { get: (t, k) => k === 'then' ? undefined : k === 'get' ? () => new Promise(() => {}) : D, apply: () => D }); G.S.db = D;
    const H = window.EDICTUM_PROBE.pcl.shop(); Object.assign(H, { cfg: { on: true, env: 'live', now: NOW, prices: { vip: 'pri_vip', vipyear: 'pri_vipyear' } }, doc: {}, statusAt: NOW + 1e12 });
    location.hash = '#parpari'; const pp = window.EDICTUM_PROBE.parpari; for (let i = 0; i < 80 && !(pp().mods().core && pp().mods().ui); i++) await new Promise(r => setTimeout(r, 100));
    const P = pp().mods().core, PRP = pp().PRP;
    PRP.st = { now: NOW, w: P.ppWeek(NOW), open: true, start: P.PP.START, s1: P.PP.S1, season: 0, ends: P.PP.S1, next: NOW + 864e5, day: 'legion', cup: 'court', offer: [{ k: 'legion', why: 'day' }, { k: 'forum', why: 'home' }, { k: 'treasury', why: 'lot' }],
      me: { s: 941, g: 3, gn: 'Vellum I', w: 40, l: 20, d: 0, st: 2, sh: 2, hi: 941, tickets: 15, toNext: 59, pl: 1, top: 3, c1: 0, cd: {}, rr: [9, 0, 0], rc: [0, 0, 0] }, def: { f: {} }, matches: [], unseen: 0, reg: true };
    PRP.at = NOW; PRP.err = ''; G.render();
  }, { NOW });
  await page.waitForSelector('.crm-sw', { timeout: 20000 }); await sleep(300);
  const set = f => page.evaluate(({ f, NOW, DAY }) => { const G = window.__game, H = window.EDICTUM_PROBE.pcl.shop(), PRP = window.EDICTUM_PROBE.parpari().PRP; new Function('G', 'H', 'PRP', 'NOW', 'DAY', f)(G, H, PRP, NOW, DAY); window.EDICTUM_PROBE.pcl.enumShop(); G.render(); }, { f, NOW, DAY });

  /* the switch */
  /* on screen first: off screen it is not drawn (content-visibility), and innerText reads what is drawn */
  await page.evaluate(() => document.querySelector('.pru-road').scrollIntoView()); await page.waitForTimeout(300);
  check(`${tag}: the switch above the road: nine free ones won, nine to unlock`, /For everyone 9 of 21 yours/.test(await text('.crm-sw')) && /Chancery Club 9 to unlock/.test(await text('.crm-sw')) && (await page.$$('.pru-road .pru-r')).length === 21, await text('.crm-sw'));
  await shot('switch', '.pru-road');
  await press('[data-prp="club"][data-k="side"][data-v="1"]');
  check(`${tag}: the focus stays on the switch`, await page.evaluate(() => document.activeElement && document.activeElement.dataset.k === 'side' && document.activeElement.getAttribute('aria-pressed') === 'true'));

  /* the room */
  const room = await page.evaluate(() => { const q = s => document.querySelectorAll('.crm-road ' + s).length; const pics = [...document.querySelectorAll('.crm-road .crm-arch')]; return { n: q('.crm-n'), wait: q('.crm-n.wait'), next: q('.crm-n.next'), not: q('.crm-n.not'), glass: q('.crm-case'), empty: pics.filter(p => { const r = p.firstElementChild && p.firstElementChild.getBoundingClientRect(); return !r || r.width < 30 || r.height < 20; }).length, bad: /undefined|NaN|\[object/.test(document.querySelector('.crm-road').outerHTML), ids: (() => { const l = [...document.querySelectorAll('.crm-road [id]')].map(e => e.id); return l.length - new Set(l).size; })() }; });
  check(`${tag}: the room: twenty-four rewards, nine won behind their locks, the next with its Seals`, room.n === 24 && room.wait === 9 && room.next === 1 && room.not === 14 && room.glass === 1 && !room.empty && !room.bad && !room.ids, room);
  const T1 = await text('.crm-road');
  check(`${tag}: what it says, with the price beside the button`, /THE PARADE ARMOURY/i.test(T1) && /You have won nine\. The Club unlocks them\./i.test(T1) && /Unlock all nine/.test(T1) && /With the Club, €4\.99 a month\. Cancel any time\./.test(T1) && /59 Seals to go/.test(T1) && /Looks only/.test(T1), T1);
  check(`${tag}: the shelf of Lapis has its three`, /The Vexillum.*Crossed Swords.*Armourer’s Post/i.test(T1), T1);
  check(`${tag}: nothing wider than the screen`, (await wide()) <= 0, await wide());
  await shot('room', '.crm-road');
  const names = await page.evaluate(() => window.EDICTUM_PROBE.pcl.RUNGS[0]);
  const same = await page.evaluate(() => { const X = window.EDICTUM_PROBE.pcl, m = X.art(1), ix = m.index(X.RUNGS.map(at => ({ at }))), out = []; for (const id of X.RUNGS.flat(2)) { const x = ix.get(id); if (!x && !/^(e|cf)-/.test(id)) out.push(id + ': no drawing'); else if (x && x.name !== X.name(id)) out.push(id + ': ' + x.name + ' / ' + X.name(id)); } return out; });
  check(`${tag}: the drawings and the game use the same names`, !same.length, same);
  const hats = await page.evaluate(() => window.EDICTUM_PROBE.pcl.hats());
  check(`${tag}: the leader’s three new pieces of headwear are in the portraits`, hats.join() === 'The Golden Helm,Crown of the Sun,The Golden Olive', hats);
  await press('[data-prp="club"][data-k="pick"][data-v="3"]');
  check(`${tag}: a reward pressed stands on the pedestal, and keeps the focus`, /The Gorgon Shield|Gorgon/.test(await text('.crm-ab')) && /Won, not unlocked yet/.test(await text('.crm-ab')) && await page.evaluate(() => document.activeElement && document.activeElement.dataset.v === '3'), await text('.crm-ab'));
  await press(`[data-prp="club"][data-k="see"][data-v="${names[2][0]}"]`);
  check(`${tag}: See it on the nation: its own arms in the light, out of the glass`, !!(await page.$('.crm-piece.own svg')) && !(await page.$('.crm-case')) && /Back to the pedestal/.test(await text('.crm-ab')), await text('.crm-ab'));
  await shot('own', '.crm-stage');
  await press('[data-prp="club"][data-k="step"][data-v="1"]');
  check(`${tag}: the arrows walk along the shelf`, !(await page.$('.crm-piece.own')) && await page.evaluate(() => document.querySelector('.crm-n.sel .crm-nb').dataset.v === '4'));
  /* a card back is looked at in the Card Studio, and cannot be saved */
  await press('[data-prp="club"][data-k="pick"][data-v="6"]'); await press(`[data-prp="club"][data-k="see"][data-v="${names[5][0]}"]`, 500);
  check(`${tag}: a card back opens the Card Studio on it, which says whose it is`, await page.evaluate(() => window.EDICTUM_PROBE.parpari().PRP.studio === true) && /is a Club reward for your rank in Par Pari/.test(await text('.layout')) && !!(await page.$('[data-act="pcl-room"][data-id="' + names[5][0] + '"]')), (await text('.layout')).slice(0, 300));
  check(`${tag}: with the win’s scenes, none of them the nation’s`, (await page.$$('.prp-st-shop [data-prp="cd"][data-k="a"]')).length >= 2 && !!(await page.$('[data-prp="cd"][data-k="a"].lock .pcl-win svg')));
  await shot('studio');
  await press('[data-act="pcl-room"]', 700);
  check(`${tag}: and its link leads back to the room, on that reward`, !!(await page.$('.crm-road')) && await page.evaluate(() => document.querySelector('.crm-n.sel .crm-nb').dataset.v === '6'));

  /* the pop-up of a rank-up, the Club's half behind glass */
  await page.evaluate(() => { const G = window.__game, X = window.EDICTUM_PROBE, R = X.parpari().PRP; Object.assign(R.st.me, { s: 1000, hi: 1000, g: 3, gn: 'Bronze III', rr: [10, 0, 0] }); R.rk = X.pru.pruSync([10, 0, 0]); G.render(); });
  await page.waitForSelector('#prc-dlg', { timeout: 5000 }); await sleep(1500);
  const pop = async () => page.evaluate(() => { const d = document.querySelector('#prc-dlg .prc-dlg'), r = d.getBoundingClientRect(); return { t: d.innerText.replace(/\s+/g, ' '), two: d.classList.contains('crm-two'), glass: !!d.querySelector('.crm-case'), focus: d.contains(document.activeElement), fits: r.left >= 0 && r.right <= innerWidth && d.scrollWidth <= d.clientWidth + 1 }; });
  let p1 = await pop();
  check(`${tag}: a rank-up shows both rewards: the free one yours, the Club’s not unlocked, with what else would open and the price`, /Rank up: Bronze/i.test(p1.t) && /✓ Yours/.test(p1.t) && /Club reward, not unlocked/.test(p1.t) && /Unlock it with the Club/.test(p1.t) && /Your nine earlier Club rewards unlock with it\. €4\.99 a month, cancel any time\./i.test(p1.t) && p1.two && p1.glass && p1.focus && p1.fits, p1);
  await shot('popup');
  await press('[data-prp="club"][data-k="hide"]');
  check(`${tag}: a small link leaves the Club out of the pop-up, now and from then on`, !(await page.$('#prc-dlg .crm-half')) && !(await page.$('#prc-dlg .crm-two')) && await page.evaluate(() => JSON.parse(localStorage.getItem('edictum.pcl')).hide === 1));
  await page.keyboard.press('Escape');
  await press('[data-prp="club"][data-k="side"][data-v="0"]'); await press('[data-prp="rung"][data-r="10"]', 500);
  check(`${tag}: so a rank pressed shows the free one alone`, !!(await page.$('#prc-dlg')) && !(await page.$('#prc-dlg .crm-half'))); await page.keyboard.press('Escape');
  await press('[data-prp="club"][data-k="side"][data-v="1"]'); await press('[data-prp="club"][data-k="unhide"]');
  await press('[data-prp="club"][data-k="side"][data-v="0"]'); await press('[data-prp="rung"][data-r="12"]', 500); p1 = await pop();
  check(`${tag}: shown again, and a rank not reached says so without a gold button`, /Club reward at Marble III/.test(p1.t) && /See the Club’s room/.test(p1.t) && !/Unlock it/.test(p1.t), p1); await page.keyboard.press('Escape');

  /* the Shop's page of the Club */
  await press('[data-prp="club"][data-k="side"][data-v="1"]'); await press('.crm-call [data-act="pcl-club"]', 900);
  await page.waitForSelector('.crm-cmp', { timeout: 8000 }); const club = await text('.shp-club');
  check(`${tag}: the Club’s page: the nation in gold, ten won already, the plans, what it costs and when`, new RegExp(`See ${name} in gold`, 'i').test(club) && /You have won ten already/i.test(club) && /The other eleven unlock as you reach their ranks/.test(club) && /€4\.99 today, then every month until you cancel\. Cancel or pause it any time, here in the Shop\./.test(club) && /Also in the Club/i.test(club), club.slice(0, 900));
  const pg = await page.evaluate(() => ({ minis: document.querySelectorAll('.crm-page .crm-mini li').length, svgs: document.querySelectorAll('.crm-cmp .crm-lay svg').length > 11, bad: /undefined|NaN|\[object/.test(document.querySelector('.crm-page').outerHTML), plans: [...document.querySelectorAll('[data-act="shop-plan"]')].map(b => b.innerText.replace(/\s+/g, ' ')), buy: document.querySelector('.crm-buy .shop-buy').dataset.p, bt: document.querySelector('.crm-buy .shop-buy').textContent, h: document.querySelectorAll('#shop-v-h').length }));
  check(`${tag}: ten small pictures, two plans, one button that buys`, pg.minis === 10 && pg.svgs && !pg.bad && pg.plans.length === 2 && /Yearly €49\.99 a year, two months free/.test(pg.plans[1]) && pg.buy === 'vip' && pg.bt === 'Join and unlock all ten' && pg.h === 1, pg);
  check(`${tag}: and nothing wider than the screen`, (await wide()) <= 0, await wide());
  await shot('club', '.crm-page');
  await page.evaluate(() => { const i = document.getElementById('crm-x'); i.value = 80; i.dispatchEvent(new Event('input', { bubbles: true })); window.__game.render(); });
  check(`${tag}: the line follows the hand, also after the page is drawn again`, await page.evaluate(() => document.querySelector('.crm-cmp').style.getPropertyValue('--x') === '80%' && document.getElementById('crm-x').value === '80'));
  await press('[data-act="shop-plan"][data-v="year"]');
  check(`${tag}: the button follows the plan`, await page.evaluate(() => document.querySelector('.crm-buy .shop-buy').dataset.p === 'vipyear') && /€49\.99 today, then every year until you cancel/.test(await text('.crm-buy')), await text('.crm-buy'));
  await press('[data-act="shop-plan"][data-v="month"]');

  /* the three free days: they show, and do not unlock */
  await set(`H.doc = { vip: { status: 'active', until: NOW + 2 * DAY, d7: 1 }, cr: [] }; H.docAt = NOW; PRP.cv = 1; location.hash = '#parpari';`); await sleep(500);
  const trial = await text('.crm-road');
  check(`${tag}: the free days show the room and do not unlock it, and say so`, /The free days you have now show the Club, and do not unlock these/.test(trial) && /You have won ten/i.test(trial) && !(await page.$('.crm-n.got')), trial.slice(0, 500));

  /* joined: every rank reached is open */
  await set(`PRP.co = ''; PRP.cr = 0; H.doc = { vip: { status: 'active', until: NOW + 30 * DAY }, cr: [{ s: NOW - 60000, e: NOW + 30 * DAY }], prc: [10, 0, 0] }; PRP.st.me.rc = [10, 0, 0];`); await sleep(400);
  const inn = await text('.crm-road');
  check(`${tag}: joined: the welcome, all ten open and the lamps lit`, /Welcome to the Club\. All ten are unlocked\./i.test(inn) && (await page.$$('.crm-n.got')).length === 10 && !!(await page.$('.crm.lit .crm-hall')) && !(await page.$('.crm-case')) && !(await page.$('.crm-call')) && /Chancery Club 10 of 21 yours/.test(inn), inn.slice(0, 600));
  await sleep(3200); await shot('member', '.crm-road');
  const before = await page.evaluate(() => { const n = window.__game.S.nation; return JSON.stringify([n.cz, n.pp, n.cur, n.rpt]); });
  await press('[data-prp="club"][data-k="dress"]', 600);
  /* the answer goes ahead of the notices waiting, after the one on screen has had its time */
  await page.waitForSelector('[data-act="pcl-undo"]', { timeout: 12000 }).catch(() => {});
  const worn = await page.evaluate(() => { const n = window.__game.S.nation, c = window.EDICTUM_PROBE.pcl.cz(n); return { np: c.np, lp: c.lp, ls: c.ls, st: c.st, f: c.f, s: c.a && c.a.s, c: c.a && c.a.c, tex: n.pp && n.pp.c && n.pp.c.tex, w: window.EDICTUM_PROBE.pcl.worn(n).length, toast: document.body.innerText.match(/wears [^\n]*/)?.[0] || '' }; });
  check(`${tag}: all put on at once: the plate, the paper, the seal, the stamp, the shield with its charge, the passport`, worn.np === names[0][0] && worn.lp === names[1][0] && worn.s === names[2][0].slice(3) && worn.ls === names[3][0] && worn.st === names[4][0] && worn.c === names[6][0] && worn.tex === names[7][0] && worn.f === names[8][0] && worn.w >= 8 && /of your Club rewards/.test(worn.toast), worn);
  await press('[data-act="pcl-undo"]', 500);
  check(`${tag}: and undone, as it was`, (await page.evaluate(() => { const n = window.__game.S.nation; const c = window.EDICTUM_PROBE.pcl.cz(n); return [c.np || '', c.a && c.a.s, n.pp && n.pp.c && n.pp.c.tex || ''].join(); })).indexOf(names[0][0]) < 0, before.slice(0, 200));

  /* the next rank-up of a member: both open; then Porphyry, with all four */
  await page.evaluate(() => { const G = window.__game, X = window.EDICTUM_PROBE, R = X.parpari().PRP; Object.assign(R.st.me, { s: 1100, hi: 1100, gn: 'Bronze II', rr: [11, 0, 0], rc: [11, 0, 0] }); R.rk = X.pru.pruSync([11, 0, 0]); G.render(); });
  await page.waitForSelector('#prc-dlg', { timeout: 5000 }); await sleep(1500); p1 = await pop();
  check(`${tag}: a member’s rank-up opens both`, /Your Club reward/.test(p1.t) && new RegExp(`Put it on ${name}`).test(p1.t) && !p1.glass && !/€/.test(p1.t) && p1.fits, p1);
  await shot('popup-member'); await page.keyboard.press('Escape');
  await page.evaluate(() => { const G = window.__game, X = window.EDICTUM_PROBE, R = X.parpari().PRP; Object.assign(R.st.me, { s: 2100, hi: 2100, gn: 'Porphyry', rr: [21, 0, 0, 0], rc: [21, 0, 0, 0], cg: 1 }); R.rk = X.pru.pruSync([21, 0, 0, 0]); G.render(); });
  await page.waitForSelector('#prc-dlg', { timeout: 5000 }); await sleep(2200); p1 = await pop();
  check(`${tag}: ten ranks at once: the last one’s reward, and that nine more stand in the room`, /Ten Club rewards/.test(p1.t) && /The other nine stand in the Club’s room/.test(p1.t) && p1.fits, p1); await shot('popup-porphyry'); await page.keyboard.press('Escape');
  /* everything on at once: Lapis' ornament and postage with it, and the flag keeps its own pattern */
  await set(`H.doc = { ...H.doc, prc: [21, 0, 0, 0] };`); const flag0 = await page.evaluate(() => JSON.stringify(window.__game.S.nation.flag)); await press('[data-prp="club"][data-k="dress"]', 900);
  const full = await page.evaluate(() => { const n = window.__game.S.nation, c = window.EDICTUM_PROBE.pcl.cz(n); return { lm: c.lm, tb: c.tb, orn: n.pp && n.pp.c && n.pp.c.orn, tex: n.pp && n.pp.c && n.pp.c.tex, flag: JSON.stringify(n.flag) }; });
  check(`${tag}: everything put on: the postage and the passport’s ornament too, the flag as it was`, full.lm === 'lm-armourer' && full.orn === 'po-swords' && full.tex === 'px-silver' && full.tb === 'tb-goldchain' && full.flag === flag0, full);
  const marks = await page.evaluate(() => { const d = document.createElement('div'); d.id = 'pmk'; d.innerHTML = ['lm-armourer', 'lm-peacock', 'lm-wingedpost'].map(id => '<div style="position:relative;flex:1;height:84px;max-width:220px">' + window.EDICTUM_PROBE.pcl.post(window.__game.S.nation, id) + '</div>').join(''); d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;display:flex;gap:18px;padding:14px;background:#f6efdf;color:#333'; document.body.append(d); const r = [...d.querySelectorAll('.pcl-post .dm-pm-st svg')].map(e => { const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; }); return { r, bad: /undefined|NaN/.test(d.innerHTML) }; });
  check(`${tag}: the three stamps on a letter, each a picture of its own size`, marks.r.length === 3 && marks.r.every(x => x[0] > 40 && x[1] > 30) && !marks.bad, marks); await shot('stamps', '#pmk'); await page.evaluate(() => document.getElementById('pmk').remove());

  /* a season that is over (not a month on, or the nation would be dormant): what was not unlocked in time stays closed, and nothing is sold there */
  await page.clock.setSystemTime(Date.parse('2027-01-29T12:00:00Z'));
  await set(`H.doc = {}; PRP.st.season = 1; PRP.st.now = Date.now(); PRP.st.me.rc = [4, 0, 0]; PRP.st.me.s = 0; H.doc = { prc: [4, 0, 0] }; PRP.rs = 0; PRP.cv = 1; PRP.cr = 0;`); await sleep(400);
  const past = await text('.crm-road');
  check(`${tag}: the preseason over: four stay the nation’s, the others closed, no gold button`, /The preseason is over/i.test(past) && (await page.$$('.crm-n.got')).length === 4 && (await page.$$('.crm-n.shut')).length === 20 && !(await page.$('.crm-road .crm-gold')), { past: past.slice(0, 400), got: (await page.$$('.crm-n.got')).length, shut: (await page.$$('.crm-n.shut')).length });
  await press('.crm-call [data-prp="club"][data-k="season"]'); const s1 = await text('.crm-road');
  check(`${tag}: and the way to the new season: the Golden House`, /The Golden House/i.test(s1) && /A second reward at every rank-up/i.test(s1), s1.slice(0, 300)); await shot('goldenhouse', '.crm-road');
  await press('.crm-tabs [data-v="2"]'); check(`${tag}: and the one after it, from its day`, /The Treasure Houses/i.test(await text('.crm-road')) && /from 28 February/.test(await text('.crm-road'))); await shot('treasure', '.crm-road');

  /* a member's page of the Club, and what a visitor sees */
  await set(`H.doc = { vip: { status: 'active', until: Date.now() + 30 * DAY }, cr: [{ s: NOW, e: Date.now() + 30 * DAY }], prc: [21, 3, 0, 0] }; PRP.st.me.rc = [21, 3, 0, 0]; PRP.st.me.rr = [21, 3, 0, 0]; H.tab = 'club'; location.hash = '#shop';`); await sleep(700);
  check(`${tag}: a member’s page leads to its room, without the plans`, /3 of 21 Club rewards for your ranks in Par Pari are yours/.test(await text('.crm-line')) && !(await page.$('.crm-page')), await text('.crm-line')); await shot('line', '.crm-line');
  const visit = await page.evaluate(() => { const m = window.EDICTUM_PROBE.pcl.mod(), h = m.visit(window.__game.S.nation, [21, 3, 0, 0]), d = document.createElement('div'); d.id = 'vv'; d.innerHTML = h; document.querySelector('#main, main, .layout').prepend(d); return { n: d.querySelectorAll('.crm-mini li').length, t: d.innerText.replace(/\s+/g, ' ').slice(0, 200), bad: /undefined|NaN/.test(h) }; });
  check(`${tag}: a visitor sees the rewards it has opened, the newest season first`, visit.n === 3 + 24 && /3 of 21 Club rewards, won in Season I of Par Pari/.test(visit.t) && !visit.bad, visit); await shot('visit', '#vv');

  /* what plays over a match won */
  const win = await page.evaluate(async () => { const m = window.EDICTUM_PROBE.pcl.art(1), out = []; const d = document.getElementById('vv'); for (const a of ['gold', 'ceiling', 'wings']) { d.innerHTML = `<div class="pcw pcw-${a}">${m.win(a)}</div>`; await new Promise(r => setTimeout(r, 700)); out.push([a, d.querySelectorAll('.pcw *').length > 5, /undefined|NaN/.test(d.innerHTML), document.documentElement.scrollWidth - innerWidth]); } return out; });
  check(`${tag}: the three scenes for a match won play over the page, and make it no wider`, win.every(x => x[1] && !x[2] && x[3] <= 0), win);
  check(`${tag}: no errors on the page`, !errors.length, errors);
  await ctx.close();
}
const ALL = [['light', { width: 1360, height: 950 }, 'desk', 'Flavia'], ['dark', { width: 390, height: 844 }, 'phone', 'Vespasia']], only = process.argv.slice(2);
for (const t of ALL) if (!only.some(a => a === 'desk' || a === 'phone') || only.includes(t[2])) await look(t).catch(e => { failed++; console.log(`FAIL ${t[2]}: ${e.stack}`); });
await browser.close(); server.close();
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
