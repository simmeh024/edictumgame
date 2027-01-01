// Shared helpers for the browser tests (test/e2e.mjs, test/smoke.mjs). They drive the built
// site in public/ as served by the Hosting emulator, against the Auth, Firestore and Functions emulators.
//
// Playwright is a pinned dev dependency (npm ci); its browser is installed once with
//   npx playwright install chromium
// or point at an existing install: PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs CHROMIUM_PATH=/path/to/chromium
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { inflateRawSync } from 'node:zlib';

const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
export const BASE = (process.env.BASE_URL || 'http://127.0.0.1:5000').replace(/\/$/, '');
export const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
export const FS_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
export const AUTH_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
export const FN_HOST = process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001';
export const OUT = process.env.TEST_OUT || path.join(path.dirname(fileURLToPath(import.meta.url)), 'out');
fs.mkdirSync(OUT, { recursive: true });
export const CONFIG = { apiKey: 'fake-api-key', projectId: PROJECT, authDomain: PROJECT + '.firebaseapp.com' };
export const EMULATORS = { firestore: FS_HOST, auth: 'http://' + AUTH_HOST, functions: FN_HOST };

export const browser = await pw.chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
export const errors = [];
const results = [];
export function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? '  (' + detail + ')' : ''));
  return !!ok;
}
export async function finish() {
  const failed = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - failed} of ${results.length} checks passed; page errors ${JSON.stringify(errors)}`);
  await browser.close();
  process.exit(failed || errors.length ? 1 : 0);
}
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function until(fn, ms = 8000, step = 150) {
  const end = Date.now() + ms;
  let v;
  while (Date.now() < end) { try { v = await fn(); if (v) return v; } catch (e) { /* try again */ } await sleep(step); }
  return v;
}
// Checks that the turn of the day would upset wait until it is over: when the next midnight is less than `before` ms
// away, or the last one less than `after` ms ago, this sleeps until `after` ms past it. Midnight is the page's own (a
// page given: its time zone, as the game draws its days) or UTC (null). CI runs often cross 00:00 UTC (16 Dec 2026, PR
// #1171). E2E_MIDNIGHT_IN=<ms> puts the next midnight that far ahead at each call, to try the wait.
export async function clearOfMidnight(p, { before = 120000, after = 2000, why = '' } = {}) {
  const DAY = 86400000, now = Date.now(), at = p
    ? await p.evaluate(() => { const d = new Date(), now = +d; d.setHours(0, 0, 0, 0); const last = +d; d.setDate(d.getDate() + 1); return { now, last, next: +d }; })
    : { now, last: now - now % DAY, next: now - now % DAY + DAY };
  if (process.env.E2E_MIDNIGHT_IN) { at.next = at.now + Number(process.env.E2E_MIDNIGHT_IN); at.last = at.next - DAY; }
  const turn = at.next - at.now < before ? at.next : at.now - at.last < after ? at.last : 0;
  if (!turn) return 0;
  const wait = turn + after - at.now;
  console.log(`waiting ${Math.round(wait / 1000)} s until ${new Date(turn + after).toISOString()}, past midnight${p ? ' in the page’s time zone' : ' UTC'}${why ? ': ' + why : ''}`);
  await sleep(wait);
  return wait;
}

// The Firestore emulator takes 5 to 7 seconds over its first answer, and longer while a page and the functions start beside
// it; a page kept waiting for more than 10 reports an error. Most suites wake it with clearEmulators(); for the others the
// first player waits for that answer (Goods and Statistics failed on it with every check passed, 23 December 2026).
// A suite without the emulators is refused at once and goes on.
let awake;
const databaseAwake = () => awake ??= fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/nations/none`, { signal: AbortSignal.timeout(60000) })
  .then(r => r.arrayBuffer()).catch(() => {});
// A player is a browser profile of its own (own storage, so its own anonymous account).
/* A picture of one element is for people to look at; no check reads it. Playwright waits for the element to stand still, and
   a page that keeps drawing it again stopped a whole suite there ("waiting for element to be stable", region-chat, CI
   23 Dec 2026). So it is tried three times and then left out, with a line in the log. An element that is not there, not
   shown, or not the only one still stops the suite, and so does a picture taken without a path, which a test wants to read. */
function easyPictures(p) {
  const L = Object.getPrototypeOf(p.locator('html')), take = L.screenshot;
  if (take.easy) return;
  L.screenshot = async function (o = {}) {
    if (!o.path) return take.call(this, o);
    for (let k = 1; ; k++) {
      try { return await take.call(this, { timeout: 10000, ...o }); } catch (e) {
        if (!await until(() => this.isVisible().catch(() => false), 3000)) throw e;
        if (k < 3) continue;
        console.log(`     picture left out: ${path.basename(o.path)} (${String(e.message).split('\n')[0]})`); return null;
      }
    }
  };
  L.screenshot.easy = true;
}
// opts: vp {width,height}, dpr (device pixel ratio, for sharper screenshots), dark, inject (default true: config and emulators set by the test),
//       block (a RegExp of requests to fail), tag (a name for error reports),
//       cap (players per region before founding steers elsewhere; the game's default otherwise),
//       saveGap (defaults to 1500; use 60000 to exercise the normal production interval),
//       desk (true keeps the daily desk; it is off otherwise, so its gifts never move a stock a test counts),
//       crisis (true lets crises arrive by their weekly clock; off otherwise, so no crisis lands on a desk a test counts)
//       snail (true lets Bartholomew the snail's story arrive after the first building, and an older nation's gift; off otherwise)
// Most tests shorten the background save interval; timing regressions use the production value.
// Every conquest needs the referee's seal (REF_EPOCH is set back to January 2026). window.G is the
// game's probe: its state S and a few of its functions (EDICTUM_PROBE in game/edictum.html).
export async function player(tag, opts = {}) {
  await databaseAwake();
  /* opts.ua: a browser's user agent, such as a phone's (the game sends a phone to Google and back rather than a pop-up) */
  const ctx = await browser.newContext({ viewport: opts.vp || { width: 1280, height: 900 }, deviceScaleFactor: opts.dpr || 1, colorScheme: opts.dark ? 'dark' : 'light', acceptDownloads: true, storageState: opts.storageState,
    ...(opts.ua ? { userAgent: opts.ua, isMobile: /Mobile/.test(opts.ua), hasTouch: /Mobile/.test(opts.ua) } : {}) });
  /* nothing from the internet: Google's fonts, and the Auth emulator's Google sign-in page's stylesheet and script from
     unpkg.com, which that page does without (window.mdc &&). Waiting on unpkg made the sign-in tests time out on CI
     (phone-google and once, 19 Nov 2026: the page's load event never came). Nor GitHub's API, which the admin Overview's
     release-train card asks (a test that wants it answers it with page.route, which comes first) */
  await ctx.route(/^https:\/\/(fonts\.(googleapis|gstatic)\.com|unpkg\.com|api\.github\.com)\//, r => r.abort());
  if (opts.block) await ctx.route(opts.block, r => r.abort());
  await ctx.addInitScript(([cap, gap, desk, crisis, guide, snail]) => {
    /* the first steps' guide (game/edictum.html, ntrNew) has tests of its own; elsewhere its card and panels stay away */
    if (!guide) window.EDICTUM_GUIDE_OFF = 1;
    window.EDICTUM_SAVE_GAP = gap; window.EDICTUM_REF_EPOCH = Date.UTC(2026, 0, 1); window.EDICTUM_SEAL2_AT = Date.UTC(2026, 0, 2); /* conquests checked by the seal that names the defender */ if (cap) window.EDICTUM_REGION_CAP = cap; if (!desk) window.EDICTUM_NO_DESK = true; if (!crisis) window.EDICTUM_NO_CRISIS = true; if (!snail) window.EDICTUM_NO_SNAIL = true;
    window.EDICTUM_PROBE = g => { window.G = g; };
    // every pop-up, whatever the nation's size, and rewards as they always were; the volume and the quiet first hour have tests of their own
    try { if (!localStorage.getItem('statehood.notif')) localStorage.setItem('statehood.notif', JSON.stringify({ rw: 'on', vol: 'all' })); } catch (e) {}
  }, [opts.cap || 0, opts.saveGap ?? 1500, !!opts.desk, !!opts.crisis, !!opts.guide, !!opts.snail]);
  if (opts.inject !== false) await ctx.addInitScript(([c, e]) => { window.EDICTUM_FIREBASE_CONFIG = c; window.EDICTUM_EMULATORS = e; }, [CONFIG, EMULATORS]);
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(tag + ' PAGEERROR ' + e.message));
  p.on('console', m => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/Failed to load resource|ERR_FAILED|fonts\.g/.test(t)) return; // blocked fonts, or Firebase blocked on purpose
    errors.push(tag + ' console: ' + t.slice(0, 300));
  });
  p.ctx = ctx; p.tag = tag; easyPictures(p);
  if(!opts.recovery)await p.addLocatorHandler(p.locator('[data-ed="recovery-saved"]'),async locator=>{await locator.click();});
  /* every player but one that waits for it sees the recovery code's dialog at founding, as before its wait (src/shim.js
     recoveryWait): one that does not keep it has it put away there, not over whatever its first real decision opens
     (the Assembly's summons ceremony took the focus from its dialog, CI 6 Dec) */
  if(!opts.recoveryWait)await ctx.addInitScript(()=>{window.EDICTUM_RECOVERY_NOW=1;});
  /* a new Delegate's letter of appointment (game/edictum.html asmLetter) opens once a term over whatever is on screen */
  await p.addLocatorHandler(p.locator('#dl-appt [data-act="dl-close"]'),async locator=>{await locator.click();});
  return p;
}
export async function open(p, url = BASE + '/') {
  await p.goto(url);
  return ready(p);
}
// wait until the runtime has settled; returns the uid, or null in browser-only mode
export function ready(p) { return p.evaluate(() => window.claude.use('user').then(u => u ? u.id() : null)); }
/* wait until the page has read the nation's own save (S.ownIn). A page loaded again the moment its save reached the server
   still holds the copy from before it; a change made on that copy is set aside when the newer save is read, as another
   device's would be. Measured 23 Dec 2026: 14 of 24 such changes lost, none of 12 after this wait. Use it between a load and
   the first change to the nation, where the test waited for the server's record and not for the page's own copy. */
export const ownSave = p => p.waitForFunction(() => window.G && G.S.ownIn === true, null, { timeout: 30000 });
export async function found(p, name, {newPlayer=false} = {}) {
  await p.waitForSelector('#d-name');
  await p.fill('#d-name', name);
  await p.click('#found-btn');
  /* 10 s was too short once on a busy machine (Core game, CI 23 Dec 2026). The button is pressed once only: where a press did
     nothing, the page says so in the failure */
  const t0 = Date.now();
  if (!(await p.waitForSelector('.layout', { timeout: 30000 }).then(() => 1, () => 0))) throw new Error(`founding ${name}: no nation page 30 s after the press ` + JSON.stringify(await p.evaluate(() => { const b = document.getElementById('found-btn');
    return { nation: window.G?.S.nation?.name || null, view: window.G?.S.view, button: b ? { off: b.disabled, inert: !!b.closest('[inert]') } : null, dialogs: [...document.querySelectorAll('dialog[open]')].map(d => d.id || d.className), page: document.body.innerText.slice(0, 400) }; }).catch(e => String(e))));
  if (Date.now() - t0 > 10000) console.log(`founding ${name} took ${Math.round((Date.now() - t0) / 1000)} s`);
  await sleep(400);
  if(!newPlayer){await settle(p);await establish(p);}
}
// Founding leaves the capital's place to the first edict; the established-nation suites settle at once on the map
// instead (which takes that edict off the desk unanswered), so their nations start as they always have.
// A suggested spot can be refused by the time it is taken (the game checks it again: another test player may have settled
// near it meanwhile, the map's data arriving between the two clicks), and the founding edict then stays: suggest and
// settle again, and say what the game said if it never takes.
// A suite that needs something of its land gives `good`, told the hex suggested: Suggest is pressed until it says yes (the
// game suggests any roomy spot at random, and a first land by the water or on a river may have no room for what it tests).
export async function settle(p,good){
  await nav(p,'map');
  const settled=()=>p.evaluate(()=>!G.S.nation.inbox.some(x=>x.id==='fd-settle'));
  for(let i=0;i<4&&!(await settled());i++){
    /* a redraw just then (a feed's first news) can swallow the click on Suggest: pick again until Settle is offered */
    /* settling that takes the game longer than the wait below has put Suggest away: then there is nothing left to press */
    await p.waitForFunction(()=>!G.S.nation.inbox.some(x=>x.id==='fd-settle')||document.querySelector('[data-act="map-suggest"]'),undefined,{timeout:30000}).catch(()=>{});
    if(await settled())break;
    if(!(await p.click('[data-act="map-suggest"]',{timeout:8000}).then(()=>1,()=>0))){console.log('settle: Suggest could not be pressed',JSON.stringify(await p.evaluate(()=>({pick:G.S.mapPick,msg:G.S.mapMsg,loc:G.S.nation.loc,view:G.S.view})).catch(()=>null)));continue;}
    if(good){let k=1;for(;k<60;k++){const c=await p.evaluate(()=>G.S.mapPick);if(c!=null&&await good(c))break;await p.click('[data-act="map-suggest"]');}if(k>1)console.log(`settle: suggestion ${k} taken`);}
    if(!(await p.waitForSelector('[data-act="settle"]',{timeout:6000}).catch(()=>null))){console.log('settle: no Settle button after Suggest',JSON.stringify(await p.evaluate(()=>({pick:G.S.mapPick,msg:G.S.mapMsg,view:G.S.view,wait:G.LAND().landWait()})).catch(()=>null)));continue;}
    /* the same redraw can take Settle away again before the click: then the next round suggests anew */
    if(!(await p.click('[data-act="settle"]',{timeout:8000}).then(()=>1,()=>0)))console.log('settle: the Settle button went before the click');
    await p.waitForFunction(()=>!G.S.nation.inbox.some(x=>x.id==='fd-settle'),undefined,{timeout:8000}).catch(()=>{});
  }
  if(!(await settled()))throw new Error('Settling did not take: '+JSON.stringify(await p.evaluate(()=>({pick:G.S.mapPick,msg:G.S.mapMsg,loc:G.S.nation.loc,view:G.S.view}))));
}
// Existing suites exercise established nations; the onboarding suite keeps the new-player record.
// Founding opens the map to claim the first land; these suites start from the Nation page, as before.
export async function establish(p){await p.evaluate(()=>{if(!G.S.nation?.onb)return;const n=G.clone(G.S.nation);delete n.onb;G.commit(n);G.PG.saveSoon();G.render();});if(await p.evaluate(()=>G.S.view==='map'))await nav(p,'nation');}
export const nav = async (p, v) => { await p.evaluate(v => document.querySelector(`.nav [data-v="${v}"]`).click(), v); if (v === 'help') await p.waitForSelector('.help .hp-front, .help .help-sec'); /* the guide is a file of its own */ await sleep(250); };
/* a topic of How to play, on its own page */
export const helpAt = async (p, k) => { await p.evaluate(k => { location.hash = '#help/' + k; }, k); await p.waitForSelector('.help #help-' + k); await sleep(250); };
/* a page of the Diplomacy page: its group in the top row, then its own tab in the row under it (a group of one page has
   none). The tab ids (#dp-tab-<k>) stay, but only the open group's row shows */
export async function dpTab(p, k) {
  if (!(await p.locator('#dp-tab-' + k).isVisible().catch(() => false))) await p.click(`.dp-grps [data-tabs~="${k}"]`);
  if (await p.$('#dp-tab-' + k)) await p.click('#dp-tab-' + k);
}
/* the Region page opens on its Overview: a test that clicks a nation in the table, or posts on the board, opens that tab
   first (from anywhere: it opens the Region page when it is not open) */
/* A window that opens by itself while the mouse button is down (the Delegate's letter of appointment) takes the press: the
   browser gives the click to no button, and nothing happens. A player presses again, and so does this, saying so */
export const regionTab = async (p, t = 'nations') => {
  if (!(await p.$('#rgn-tab-' + t))) await nav(p, 'region');
  for (let i = 0; ; i++) {
    await p.click('#rgn-tab-' + t); await sleep(120);
    if (i >= 2 || await p.evaluate(t => document.getElementById('rgn')?.dataset.tab === t, t)) return;
    console.log(`the press on the region's tab ${t} did nothing: pressed again`);
  }
};
/* Customise shows one section at a time: open one by its key (t e a y v b s z c), through its address */
const CZ_SLUGS = { t: 'epithet', e: 'flag', a: 'arms', y: 'symbols', v: 'provinces', b: 'banner', s: 'decrees', z: 'finery', c: 'currency', l: 'stationery', n: 'nationpage', w: 'board', g: 'map', p: 'passport', r: 'portraits' };
export async function czSection(p, k) {
  await p.evaluate(h => { if (location.hash !== h) location.hash = h; else window.dispatchEvent(new PopStateEvent('popstate')); }, '#customise/' + CZ_SLUGS[k]);
  await p.waitForSelector('#cz-sec-' + k, { state: 'visible', timeout: 15000 }); await sleep(150);
}
/* the tiles of a kind are in its picker (docs/customise.md): opened from its row in the section, by its grid's class (bd f p m
   cd, t bg np, pn te tb mo, s, lp lpg ls lg lm, ins). It lists what is held, the four locked closest and the Shop's */
export async function czPicker(p, sec, g) {
  await closePicker(p); await czSection(p, sec);
  await p.waitForSelector('#cz-kr-' + g, { state: 'attached', timeout: 15000 }); await p.evaluate(g => document.getElementById('cz-kr-' + g).click(), g);
  await p.waitForSelector('#cz-pk .cz-tile', { timeout: 15000 }); await sleep(120);
}
export async function closePicker(p) { await p.evaluate(() => { const b = document.querySelector('[data-act="cz-pk-x"]'); if (b) b.click(); }); await sleep(80); }
/* the arms are designed only in the Arms Studio: open it at a tab (shield tinct charges ach), choose there, save */
export async function armsStudio(p, tab) {
  if (!(await p.$('#ar-st:not([hidden]) .cst-bar'))) { await czSection(p, 'a'); await p.evaluate(() => document.querySelector('#cz-sec-a [data-ars="open"]').click()); await p.waitForSelector('#ar-st:not([hidden]) .cst-bar', { timeout: 15000 }); }
  if (tab) await p.evaluate(t => document.querySelector(`#ar-st [data-ars="tab"][data-v="${t}"]`).click(), tab);
  await sleep(150);
}
export async function armsSet(p, tab, f, v) { await armsStudio(p, tab); await p.evaluate(([f, v]) => { document.querySelector(`#ar-st [data-ars="set"][data-f="${f}"][data-v="${v}"]`).click(); document.getElementById('as-save').click(); }, [f, v]); await sleep(150); }
export async function closeArmsStudio(p) { await p.evaluate(() => { const b = document.querySelector('#ar-st [data-ars="close"]'); if (b) b.click(); }); await sleep(150); }
/* the passport is designed only in the Passport Studio: open it at a tab (c g s) and a kind (col tex foil orn emb word fn lay,
   tint pat wm uv hs num, sh bd ink ic fn t1), choose there, save (which closes it) */
export async function passStudio(p, tab = 'c', kind) {
  if (!(await p.$('#pp-stu:not([hidden]) .pps-tabs'))) { await czSection(p, 'p'); await p.evaluate(() => document.querySelector('#cz-sec-p [data-pps="open"]').click()); await p.waitForSelector('#pp-stu:not([hidden]) .pps-tabs', { timeout: 15000 }); }
  await p.evaluate(t => document.querySelector(`#pp-stu .pps-tabs [data-v="${t}"]`).click(), tab);
  if (kind) await p.evaluate(k => document.querySelector(`#pp-stu .pps-ks [data-v="${k}"]`).click(), kind);
  await sleep(150);
}
export async function savePassStudio(p) { await p.evaluate(() => document.querySelector('#pp-stu [data-pps="save"]').click()); await sleep(200); }
export async function closePassStudio(p) { await p.evaluate(() => { const b = document.querySelector('#pp-stu [data-pps="close"]'); if (b) b.click(); }); await sleep(150); }
/* the flag is designed only in the Flag Studio: open it from Customise › Flag, at a tab (style colour charges var share) */
export async function flagStudio(p, tab) {
  await czSection(p, 'e');
  await p.evaluate(() => document.querySelector('#cz-sec-e [data-fst="open"]').click());
  await p.waitForSelector('#fg-st:not([hidden]) .cst-bar', { timeout: 15000 });
  if (tab) await p.evaluate(t => document.querySelector(`#fg-st [data-fst="tab"][data-v="${t}"]`).click(), tab);
  await sleep(150);
}
export async function closeFlagStudio(p) { await p.evaluate(() => { const b = document.querySelector('#fg-st [data-fst="close"]'); if (b) b.click(); }); await sleep(150); }
/* a chat channel (game/edictum.html "the channels in categories"): a category with one channel is that channel's own tab
   (#rgc-tab-<k>); one with more is a tab (#rgc-cat-<c>) with a ▾ (#rgc-catc-<c>) whose list holds the channels' items
   (#rgc-cmenu #rgc-tab-<k>) while it is open */
export const chatCatOf = k => k === 'region' ? 'region' : k === 'haps' ? 'haps' : /^ally/.test(k) ? 'ally' : k === 'amb' || k === 'mentors' ? 'staff' : 'world';
export async function chatTab(p, k) {
  if (await p.$('#rgc-tabs #rgc-tab-' + k)) return p.click('#rgc-tabs #rgc-tab-' + k);
  if (!(await p.$('#rgc-cmenu #rgc-tab-' + k))) await p.click('#rgc-catc-' + chatCatOf(k));
  await p.waitForSelector('#rgc-cmenu #rgc-tab-' + k, { timeout: 5000 });
  await p.click('#rgc-cmenu #rgc-tab-' + k);
}
/* the items of a category's open list, by their ids, with their alliance short names and type marks */
export const chatMenu = async (p, c) => { if (!(await p.$('#rgc-catc-' + c))) return [];
  if (!(await p.$(`#rgc-catc-${c}[aria-expanded="true"]`))) await p.click('#rgc-catc-' + c); await p.waitForSelector('#rgc-cmenu .rgc-ci', { timeout: 5000 });
  const l = await p.$$eval('#rgc-cmenu .rgc-ci', l => l.map(b => [b.id, b.querySelector('.rgc-tl')?.textContent || '', [...(b.querySelector('svg.al-tym')?.classList || [])].find(c => /^al-tym-/.test(c)) || '']));
  await p.click('#rgc-catc-' + c); return l; };
export const text = (p, sel) => p.$eval(sel, el => el.textContent.replace(/\s+/g, ' ').trim()).catch(() => '');
export const sideName = p => text(p, '.side-nm');
export const localNation = p => p.evaluate(() => JSON.parse(localStorage.getItem('statehood.nation.v1') || 'null'));

// Firestore over REST with no sign-in at all (as a stranger on the internet)
export async function restGet(docPath) {
  const r = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${docPath}`);
  return { status: r.status, body: await r.json().catch(() => null) };
}
export async function restPatch(docPath, fields) {
  const r = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${docPath}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fields }) });
  return r.status;
}
// the documents of a collection (one page is plenty here), as {id, fields}
export async function restList(colPath) {
  const r = await restGet(colPath + '?pageSize=300');
  return r.status === 200 ? (r.body.documents || []).map(d => ({ id: d.name.split('/').pop(), fields: d.fields || {} })) : [];
}
// the same, past the rules (the Firestore emulator takes "Bearer owner" as an admin credential)
export async function restListAdmin(colPath) {
  const r = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${colPath}?pageSize=300`, { headers: { authorization: 'Bearer owner' } });
  const b = await r.json().catch(() => ({}));
  return r.status === 200 ? (b.documents || []).map(d => ({ id: d.name.split('/').pop(), fields: d.fields || {} })) : [];
}
// whether the Auth emulator still has an account
export async function accountExists(uid) {
  const r = await fetch(`http://${AUTH_HOST}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:lookup`, {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ localId: [uid] })
  });
  const b = await r.json().catch(() => ({}));
  return Array.isArray(b.users) && b.users.length > 0;
}
// a REST document's record text: j, else z deflated (nations/ v 2, functions/nationtext.js)
export const fieldsText = f => f && f.j ? f.j.stringValue : f && f.z ? inflateRawSync(Buffer.from(f.z.bytesValue, 'base64')).toString('utf8') : null;
// a nation's stored envelope: rec is the whole record (the shared half in nations/ joined with the private
// half in nationx/, as src/shim.js joins them), shared the shared half alone
export async function nationDoc(uid) {
  const [r, x] = await Promise.all([restGet('nations/' + uid), restGet('nationx/' + uid)]);
  if (r.status !== 200) return null;
  const f = r.body.fields || {}, shared = f.j || f.z ? JSON.parse(fieldsText(f)) : null;
  const ext = x.status === 200 && x.body.fields && x.body.fields.j ? JSON.parse(x.body.fields.j.stringValue) : null;
  let rec = shared;
  if (shared && ext) { rec = Object.assign({}, ext, shared); if (ext.pp && shared.pp) rec.pp = Object.assign({}, ext.pp, shared.pp); }
  return { v: f.v && Number(f.v.integerValue), name: f.name && f.name.stringValue, reg: f.reg && f.reg.stringValue, rec, shared, keys: Object.keys(f).sort() };
}
export async function clearEmulators() {
  await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' });
  await fetch(`http://${AUTH_HOST}/emulator/v1/projects/${PROJECT}/accounts`, { method: 'DELETE' });
}
// the Auth emulator accepts "Bearer owner" as an admin credential
/* a nation's public summary in the Forbidden Reach's database (or db), and its copy on the region's base map, which is what a page reads
   (functions/ca-base-map.js, #1200): as the server writes them together. The map stays without its mark of being whole, so the
   first founding reads the summaries */
export async function putSummary(uid, doc, db = 'forbidden') {
  const val = v => typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'boolean' ? { booleanValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : v && typeof v === 'object' ? { mapValue: { fields: all(v) } } : { stringValue: String(v) };
  const all = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)])), { v, t, reg, ...face } = doc;
  const patch = (path, o) => fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/${db}/documents/${path}`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields: all(o) }) }).then(r => r.status === 200);
  return await patch('caPublic/' + uid, doc) && await patch(`caBaseMap/${reg}?updateMask.fieldPaths=${encodeURIComponent('n.`' + uid + '`')}`, { n: { [uid]: face } });
}
export async function setClaims(uid, claims) {
  const r = await fetch(`http://${AUTH_HOST}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' },
    body: JSON.stringify({ localId: uid, customAttributes: JSON.stringify(claims) })
  });
  return r.status;
}
// The Auth emulator's stand-in for Google's sign-in window: pick an account by email, or add it.
export async function googlePopup(p, clickSelector, email) {
  const [pop] = await Promise.all([p.waitForEvent('popup'), p.click(clickSelector)]);
  await pop.waitForLoadState();
  await pop.waitForSelector('#accounts-list, #add-user');
  const existing = pop.locator('li.js-reuse-account', { hasText: email });
  if (await existing.count()) await existing.first().click();
  else {
    await pop.click('#add-account-button button');
    await pop.fill('#email-input', email);
    await pop.fill('#display-name-input', email.split('@')[0]);
    await pop.click('#sign-in');
  }
  await pop.waitForEvent('close', { timeout: 10000 }).catch(() => {});
}
/* the battle pop-up (#834) opens by itself when a battle is over: closed whenever it stands in the way of a click, for a suite
   in which battles are fought but that is about something else (the pop-up's own is test/ca-popup-e2e.mjs) */
export const pastBattles = p => p.addLocatorHandler(p.locator('#crp-dlg'), async () => { await p.keyboard.press('Escape'); });
/* a notice can come down over a button just as it is clicked (a medal from the museum over the account button, seen in
   the core suite on 13 Nov 2026; a museum piece or a prestige rank over the board's Post reply, 19 Nov 2026), and a
   notice stays while the pointer is on it, the next one waiting behind it, so the click would wait for good: close the
   notice, move the pointer off it and try again */
export const clickPast = async (p, sel) => {
  for (let i = 0; ; i++) {
    try { await p.click(sel, { timeout: i < 6 ? 4000 : 30000 }); return; }
    catch (e) { if (i >= 6) throw e; await p.locator('#toast .toast-x').first().click({ timeout: 2000 }).catch(() => {}); await p.mouse.move(2, 2).catch(() => {}); }
  }
};
export const openAccount = async p => {
  await clickPast(p, '.ed-acct-b');
  await p.waitForSelector('dialog.ed-dlg[open]');
};

// Explicit Registered fixtures for the Assembly, wars and the Club, without the Google-specific tutorial gift. old: two days
// old to the server. guest: no sign-in is linked, so the nation only grows older; TEST_AS_GUEST=1 runs a whole suite that way,
// for what guests do like anyone (alliances, treaties, borders, land, ventures, the market: since 26 December 2026).
export async function register(p,{old=false,guest=process.env.TEST_AS_GUEST==='1'}={}){
  const uid=await ready(p),email=uid+'@registered.example.test',password='test-only-password';
  // A guest's first save issues its recovery code, which writes accountIdentity, nationAt among it. Let that finish
  // first: landing after the backdating below, it made the nation young again (not yet an Assembly member). A nation
  // founded a moment ago may not have reached the server yet: wait for it, or the wait below was skipped and lost
  // that race whenever the page was busy.
  if(await p.evaluate(()=>!!(window.G&&G.S.nation&&G.S.nation.name)).catch(()=>false))await until(async()=>(await restGet('nations/'+uid)).status===200,15000);
  if((await restGet('nations/'+uid)).status===200)await until(async()=>{const r=await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/accountIdentity/${uid}`,{headers:{authorization:'Bearer owner'}});return r.status===200&&(await r.json()).fields?.recoveryIssued?.booleanValue===true;},15000);
  if(!guest)await p.evaluate(async({email,password})=>{await firebase.auth().currentUser.linkWithCredential(firebase.auth.EmailAuthProvider.credential(email,password));},{email,password});
  if(!guest)await fetch(`http://${AUTH_HOST}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer owner'},body:JSON.stringify({localId:uid,emailVerified:true})});
  if(old){const n=await restGet('nations/'+uid);await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/accountIdentity/${uid}?updateMask.fieldPaths=nationAt&updateMask.fieldPaths=nationGeneration`,{method:'PATCH',headers:{'content-type':'application/json',authorization:'Bearer owner'},body:JSON.stringify({fields:{nationAt:{integerValue:String(Date.now()-2*86400000)},nationGeneration:{doubleValue:Date.parse(n.body.createTime)}}})});}
  await p.evaluate(async()=>{await firebase.auth().currentUser.reload();await firebase.auth().currentUser.getIdToken(true);window.dispatchEvent(new Event('edictum:linked'));});
  await until(()=>p.evaluate(k=>G.S.civic?.account.kind===k,guest?'guest':'registered'));
}
