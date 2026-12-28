// The seven additions to the portal's Statistics (27 December 2026) in a real page and a real portal: a new visitor's steps
// from opening the game to founding a nation, counted by the server as a day's totals; then the portal on a record with
// estimated nights: the morning summary on the Overview and on Statistics, the nights, From visitor to nation, the first
// day, Stocks with its sizes and its resource, and Newer features. The pictures (stats-seven-*.png) are taken in the light
// and in the dark theme, and on a phone.
//   python3 build.py && firebase emulators:exec --project demo-edictum --only auth,firestore,functions,hosting "node test/stats-seven-e2e.mjs"
import { OUT, FS_HOST, FN_HOST, PROJECT, player, open, ready, found, register, until, check, finish, setClaims, text, clearEmulators, sleep } from './lib.mjs';
await clearEmulators();
const DAY = 864e5, now = Date.now(), date = n => new Date(now - n * DAY).toISOString().slice(0, 10), base = `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/`, H = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const val = v => typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : typeof v === 'object' ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, val(x)])) } } : Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
const put = (p, o) => fetch(base + p, { method: 'PATCH', headers: H, body: JSON.stringify({ fields: val(o).mapValue.fields }) }).then(r => r.status);
/* today's visits: the day's parts (visitDays/<date>-<0 to 9>) added up */
const visits = async () => { const r = await fetch(base + 'visitDays?pageSize=300', { headers: H }); if (r.status !== 200) return {}; const o = { c: {}, m: {} };
  for (const x of (await r.json()).documents || []) if (x.name.split('/').at(-1).startsWith(new Date().toISOString().slice(0, 10) + '-')) for (const w of ['c', 'm']) for (const [k, v] of Object.entries(x.fields[w]?.mapValue?.fields || {})) o[w][k] = (o[w][k] || 0) + Number(v.integerValue);
  return o; };
const same = (a, b) => JSON.stringify(Object.entries(a || {}).sort()) === JSON.stringify(Object.entries(b).sort());

/* the server's function is started first: the first question to it took over a minute on a busy machine (27 Dec 2026) */
await fetch(`http://${FN_HOST}/${PROJECT}/europe-west1/accounts`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"data":{"op":"visit"}}' }).then(r => r.text());

// 3: a visitor who looks and leaves, one who comes back to the page, and one who founds a nation
const A = await player('looker', { ua: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36', vp: { width: 390, height: 844 } }); await open(A);
check('a phone’s first visit is counted: opened, and saw the front page', await until(async () => same((await visits()).m, { open: 1, look: 1 }), 30000), JSON.stringify(await visits()));
await A.reload(); await ready(A); await sleep(2500);
check('loading the page again adds nothing', same((await visits()).m, { open: 1, look: 1 }), JSON.stringify(await visits()));
await A.ctx.close();
const B = await player('founder'); const uid = await open(B); await found(B, 'Statistica');
check('a computer’s, to the founding', await until(async () => { const c = (await visits()).c || {}; return c.open === 1 && c.found === 1; }, 30000), JSON.stringify(await visits()));
const c = (await visits()).c; check('each step once, and the way it took', Object.values(c).every(n => n === 1) && c.found === 1, JSON.stringify(c));

/* a count that is refused, or never answered, costs the visitor nothing: the nation is founded and saved all the same */
const before = JSON.stringify(await visits());
for (const [tag, name, how] of [['refused', 'Recusata', r => r.fulfill({ status: 503, contentType: 'application/json', body: '{"error":{"status":"UNAVAILABLE","message":"busy"}}' })], ['unanswered', 'Silentia', () => {}]]) {
  const P = await player(tag); let asked = 0;
  await P.route('**/europe-west1/accounts', r => /"op":"visit"/.test(r.request().postData() || '') ? (asked++, how(r)) : r.fallback());
  const u = await open(P); await found(P, name);
  const kept = await until(async () => { const r = await fetch(base + 'nations/' + u, { headers: H }); return r.status === 200 && (await r.text()).includes(name); }, 90000, 500);
  const seen = await P.evaluate(() => ({ nation: window.G.S.nation?.name, off: /could not|offline|unavailable/i.test([...document.querySelectorAll('.toast')].map(x => x.innerText).join(' ')) }));
  check(`a count that is ${tag}: the nation is founded and saved, and the player sees nothing of it`, kept && asked >= 1 && seen.nation === name && !seen.off, JSON.stringify({ kept, asked, seen }));
  await P.ctx.close();
}
check('and neither was counted', JSON.stringify(await visits()) === before, before);

/* the record: twelve counted nights, ten estimated ones, and last night well up; the last two with stocks and features */
await register(B); await setClaims(uid, { admin: true });
const stk = f => ({ all: { n: 40, cap: 1200, food: [f, 14, 210], timber: [9, 6, 480], iron: [7, 8, 390], oil: [5, 11, 260], goods: [16, 2, 800] } }), st = [];
for (let i = 23; i >= 1; i--) { const est = i <= 12 && i >= 3, w = Math.round(6 * Math.sin(i));
  st.push(await put('statsDays/' + date(i), { d: date(i), at: now - (i - 1) * DAY - 6 * 36e5, ...(est ? { est: true } : {}), all: { nations: 400 + (23 - i) * 4, a1: i === 1 ? 190 : 120 + w, a7: 260 + w, dec1: 900 + 8 * w, deciders1: 80 + w, new1: i === 1 ? 14 : 13, visitors1: i === 1 ? 31 : 60 + w,
    act: { claim: 300 + w, spy: i === 1 ? 90 : 40, trade: i === 1 ? 6 : 30 }, ...(i <= 2 ? { stk: stk(i === 2 ? 8 : 5), use: { market: 12, parpari: 30 } } : {}) } })); }
st.push(await put('visitDays/' + date(1) + '-3', { d: date(1), c: { open: 40, look: 40, touch: 30, region: 6, quick: 9, form: 12, go: 20, found: 15, fq: 8, ff: 7 } }), await put('visitDays/' + date(1) + '-7', { d: date(1), c: { open: 4, look: 2 }, m: { open: 38, look: 33, touch: 18, region: 2, quick: 8, form: 3, go: 11, found: 6, fq: 5, ff: 1 } }));
/* nations of other players: what they hold, what they did on their first day, and which stayed */
for (let i = 0; i < 40; i++) { const f = now - (10 + i) * DAY, stays = i % 5 < 2 + (i % 2), cl = i % 4 !== 3, on = stays ? now - 36e5 * (1 + i) : f + 2 * DAY, hx = [40, 700, 2600, 6000][i % 4];
  const n = { name: 'Testland ' + i, reg: 'meridian', pop: 5 + i, founded: f, updatedAt: on, stock: { food: i % 4 * 130, timber: 200, iron: 30, oil: 399, goods: 100 }, claims: Array.from({ length: hx }, (_, k) => k), tly: { claim: 9, mkt: i % 3, jvj: i % 2 }, ppo: { w: i % 6, l: 1, d: 0 }, tlf: { ...(cl ? { claim: f + 36e5 } : {}), ...(i % 2 ? { build: f + 2 * 36e5 } : {}), 'iss:econ': f + 36e5, 'iss:gov': f + 36e5, ...(i < 4 ? { spy: f + 36e5 } : {}), mkt: f + 3 * DAY } };
  st.push(await put('nations/seven' + i, { name: n.name, reg: n.reg, pop: n.pop, updatedAt: on, j: JSON.stringify(n) })); }
check('the record, the visits and the nations are written', st.every(s => s === 200), st.join());

await B.reload(); await ready(B); await B.waitForSelector('.side-who .adm-pill'); await B.setViewportSize({ width: 1440, height: 1000 });
await B.click('.side-who .adm-pill'); await B.click('.adm-nav [data-v="admin"]'); await B.waitForSelector('.adm-kpis .akc');
const wide = () => B.evaluate(() => { const over = [...document.querySelectorAll('.adm-main .sv7-m,.adm-main .adst-row,.adm-main .sv7-key')].filter(e => e.scrollWidth > e.clientWidth + 1).length; return { page: document.documentElement.scrollWidth - innerWidth, over }; });
const shot = async n => { for (const t of ['light', 'dark']) { await B.evaluate(t => { document.documentElement.dataset.theme = t; }, t); await sleep(250); await B.screenshot({ path: `${OUT}/stats-seven-${n}-${t}.png`, fullPage: true }); } };
// 20: the morning summary on the Overview
check('the Overview opens with yesterday in a few sentences', await until(async () => /Yesterday,/.test(await text(B, '.sv7-m')), 60000), await text(B, '.sv7-m'));
const m = await text(B, '.sv7-m');
for (const w of ['190 nations played, more than usual (', '31 new visitors opened the game, fewer than usual (', '14 nations were founded, about as usual (13)', 'Well up: Spy missions 90 (usually 40)', '6 (usually 30)']) check('it says: ' + w, m.includes(w), m);
check('a normal day is made of counted nights only', /middle one of the 12 nights/.test(m), m); await shot('overview');

await B.click('.adm-nav [data-v="admin-stats"]'); await B.waitForSelector('.adst-tabs'); await B.click('.adm-fresh .adm-rf');
const tab = async k => { await B.click('#adst-t-' + k); await B.waitForSelector(`#adst-t-${k}[aria-selected="true"]`); await sleep(200); }, main = () => text(B, '.adm-main'), bad = [];
await until(async () => /estimates that count at least so many/.test(await main()), 60000);
// 1 and 2: the nights
check('Statistics names the last night on record and the estimated ones', /Last night on record: /.test(await main()) && /estimates that count at least so many, drawn paler/.test(await main()), (await main()).slice(0, 900));
check('the estimated days are drawn as such, and say so', (await B.$$('.adst-c.est')).length === 10 && /at least \d+ players \(an estimate\)/.test(await B.$eval('.adst-c.est', e => e.dataset.tip)), String((await B.$$('.adst-c.est')).length));
bad.push(['overview', await wide()]); await shot('stats');
await tab('players'); const pl = await main();
check('From visitor to nation: the steps, the way and where most stop', /Opened the game/.test(pl) && /Most stop before “/.test(pl) && /Quick Found, on the front page/.test(pl), pl.slice(0, 1500));
check('the first day: who claimed land, who stayed, and the few apart', /Claimed land/.test(pl) && /Too few to tell/.test(pl) && /were still played a week after founding/.test(pl), pl.slice(0, 3000)); bad.push(['players', await wide()]); await shot('players');
await tab('stocks'); await B.click('[data-act="sv7-size"][data-v="medium"]');
check('Stocks: by size, with full, in between and nearly empty', await B.$eval('[data-act="sv7-size"][data-v="medium"]', e => e.getAttribute('aria-pressed')) === 'true' && (await B.$$('.sv7-r')).length === 5, await main());
await B.selectOption('#sv7-res', 'oil'); check('and night by night for the resource chosen', await until(async () => /room for oil was full/.test(await main())), (await main()).slice(-900)); await B.click('[data-act="sv7-size"][data-v="all"]'); bad.push(['stocks', await wide()]); await shot('stocks');
await tab('content'); const ct = await main();
check('Newer features: tried, more than once, and what the ledger does not know yet', /Newer features/.test(ct) && /Par Pari/.test(ct) && /Embassies/.test(ct) && /from the first night after this page’s release/.test(ct), ct.slice(-2500)); bad.push(['content', await wide()]); await shot('content');
await B.setViewportSize({ width: 390, height: 844 });
for (const k of ['overview', 'players', 'stocks', 'content']) { await tab(k); await sleep(200); bad.push(['phone ' + k, await wide()]); await B.screenshot({ path: `${OUT}/stats-seven-${k}-phone.png`, fullPage: true }); }
check('nothing runs out of the page, on a screen or a phone', bad.every(([, w]) => w.page <= 1 && !w.over), JSON.stringify(bad));
await finish();
