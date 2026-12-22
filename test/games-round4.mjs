// The Games, round four, in the page (game/parts/js/2026-12-11-games-fun.js): in the week before GAMES_V4 nothing new
// shows but the vote for next week's novelty event; from GAMES_V4 every event (and the novelty event) offers "Improve your
// team's skill", and each of the four kinds of drill can be played to a good score and counts in the event; fans can be
// sent to another team, which then scores more; a dirty trick is kept quiet until the Games end; the week after, the medal
// ceremony shows the novelty's winner, the wooden spoons and what friends and rivals did, the claim counts the spoons, and
// a reload keeps all of it. Then the page and the drill fit on a phone, and the beat of a drill reaches the speakers.
//   python3 build.py
//   node test/games-round4.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators), and drives the nation through the test
// probe, with the clock set to the week before GAMES_V4 and moved on from there.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gameSource } from '../game/source.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  let f = path.join(PUB, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(PUB)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const html = gameSource();
const V4 = +html.match(/const GAMES_V4=(\d+)/)[1], WEEK = 7 * 864e5, EPOCH = Date.UTC(2026, 0, 5);
const at = e => EPOCH + e * WEEK + 2 * 864e5 + 3 * 3600e3;
const SHOTS = process.env.G4_SHOTS || '';

let failed = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) failed++; };
const { chromium } = await import('playwright');
const browser = await chromium.launch();
const errs = [];
/* a weak nation (last in most events, so it wins wooden spoons) with full stores */
const setup = async (label, vp, t, init) => {
  const page = await (await browser.newContext(vp)).newPage();
  page.on('pageerror', e => errs.push(label + ': ' + e.message));
  await page.clock.setFixedTime(t);
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  if (init) await page.addInitScript(init);
  await page.goto(BASE);
  await page.fill('#d-name', 'Spoonwick'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.EDICTUM_PROBE.GF);
  await page.evaluate(() => {
    const G = window.__game, M = G.GM2(), n = M.clone(G.S.nation), now = Date.now();
    for (const k of Object.keys(n.s)) n.s[k] = 3; n.s.corrupt = 97; n.s.crime = 97;
    n.pop = 30; n.popAt = now;
    const cap = M.stockCap(n); n.stock = { food: cap, timber: cap, iron: cap, oil: 0, goods: cap }; n.stockAt = now; n._stockSet = true;
    M.commit(n); G.S.view = 'games'; G.render();
  });
  return page;
};
const game = (page, f, a) => page.evaluate(f, a);
const toWeek = async (page, e) => {
  await page.clock.setFixedTime(at(e));
  await game(page, () => { const G = window.__game, M = G.GM2(); M.commit(M.clone(G.S.nation)); G.S.view = 'games'; G.render(); });
};
/* plays the open drill as a good player would, by its state (d._g4), and waits for its result */
const playDrill = page => page.evaluate(() => new Promise(res => {
  const d = document.getElementById('g4-drill'), R = d._g4, hit = () => d.querySelector('[data-g4="hit"]').click();
  const done = () => { const r = d.querySelector('.g4-res[data-q]'); if (r) { clearInterval(iv); res({ m: R.m, q: +r.dataset.q, text: d.textContent }); } };
  let iv;
  if (R.m === 'time') { const tick = () => { if (R.dead) return; if (R.live && Math.abs(R.pos - R.c) < 0.025) hit(); requestAnimationFrame(tick); }; tick(); }
  else if (R.m === 'beat') { for (const b of R.beats) setTimeout(hit, Math.max(0, b - performance.now() + 15)); }
  else if (R.m === 'pick') { iv = setInterval(() => { for (const c of d.querySelectorAll('.g4-cell[data-on]')) if (c.dataset.g === '1' && c.dataset.done !== c.dataset.k) c.click(); done(); }, 60); return; }
  else { let fed = -1; iv = setInterval(() => { const keys = [...d.querySelectorAll('.g4-key')]; if (R.seq && R.in && R.in.length === 0 && keys.length && !keys[0].disabled && fed !== R.round) { fed = R.round; for (const i of R.seq) keys[i].click(); } done(); }, 60); return; }
  iv = setInterval(done, 60);
}));

/* ── desktop: the week before, the first week of round four, and the week after ── */
{
  const page = await setup('desktop', { viewport: { width: 1280, height: 900 } }, at(V4 - 1));
  const before = await game(page, () => { const G = window.__game, F = window.EDICTUM_PROBE.GF, e = G.GM2().edOf(Date.now());
    return { e, drills: document.querySelectorAll('#main [data-act="g4-drill"]').length, fr: !!document.getElementById('g4-fr'), nv: !!document.getElementById('g4-nv'),
      opts: [...document.querySelectorAll('#main [data-act="g4-vote"]')].map(b => b.dataset.k), short: F.g4NovShort(e + 1) }; });
  ok(before.e === V4 - 1 && before.drills === 0 && !before.fr && !before.nv, 'the week before round four has no drills, cheers, tricks or novelty event');
  ok(before.opts.length === 3 && before.opts.join() === before.short.join(), `but it holds the vote for next week's novelty event (${before.opts.join(', ')})`);
  const pick = before.opts[2];
  await page.click(`#main [data-act="g4-vote"][data-k="${pick}"]`);
  const voted = await game(page, k => { const G = window.__game, b = document.querySelector(`#main [data-act="g4-vote"][data-k="${k}"]`);
    return { vt: G.S.nation.games.vt, on: b.getAttribute('aria-pressed'), count: b.textContent, nov: window.EDICTUM_PROBE.GF.g4Novelty(G.GM2().edOf(Date.now()) + 1) }; }, pick);
  ok(voted.vt && voted.vt.length === 1 && voted.vt[0].k === pick && voted.on === 'true' && /1 vote/.test(voted.count), `the vote is kept and counted (${pick})`);
  ok(voted.nov === pick, 'and it decides next week’s novelty, though it was third on the list');

  /* the first week of round four */
  await toWeek(page, V4);
  const wk = await game(page, () => { const G = window.__game, M = G.GM2(), e = M.edOf(Date.now());
    return { e, evs: M.edEvents(e), rows: document.querySelectorAll('#main .gev').length, drills: [...document.querySelectorAll('#main [data-act="g4-drill"]')].map(b => b.dataset.ev),
      nv: (document.querySelector('#g4-nv h2') || {}).textContent || '', vote: document.querySelectorAll('#main [data-act="g4-vote"]').length }; });
  ok(wk.e === V4 && wk.rows === 6 && wk.drills.length === 7 && wk.evs.every(ev => wk.drills.includes(ev)) && wk.drills.includes('nv'), `every event and the novelty event offer "Improve your team’s skill" (${wk.drills.join(', ')})`);
  ok(new RegExp(await game(page, k => window.EDICTUM_PROBE.GF.G4_NV[k].n, pick)).test(wk.nv), `the novelty event is the one voted for: ${wk.nv.trim()}`);
  ok(wk.vote === 3, 'and the vote for the week after is open');
  const label = await page.textContent(`#main [data-act="g4-drill"][data-ev="${wk.evs[0]}"]`);
  ok(label === 'Improve your team’s skill', `the button reads "${label}"`);

  /* the four kinds of drill: one event of each kind that the week holds is played for real; the kinds the week lacks are
     played on the novelty event or opened for an event of another week (which cannot count) */
  const kinds = await game(page, () => { const G = window.__game, F = window.EDICTUM_PROBE.GF, M = G.GM2(), e = M.edOf(Date.now()), out = {};
    for (const ev of M.edEvents(e)) { const m = F.G4_DRILL[ev].m; if (!out[m]) out[m] = ev; }
    const nm = F.G4_NV[F.g4Novelty(e)].m; if (!out[nm]) out[nm] = 'nv';
    for (const [ev, D] of Object.entries(F.G4_DRILL)) if (!out[D.m]) out[D.m] = '!' + ev;
    return out; });
  const scores = {};
  for (const [m, ev0] of Object.entries(kinds)) {
    const ev = ev0.replace('!', '');
    if (ev0.startsWith('!')) await game(page, k => window.EDICTUM_PROBE.GF.g4DrillOpen(k), ev);
    else await page.click(`#main [data-act="g4-drill"][data-ev="${ev}"]`);
    await page.waitForSelector('#g4-drill [data-g4="go"]');
    if (SHOTS && m === 'time') await page.screenshot({ path: SHOTS + '/drill-intro.png' });
    await page.click('#g4-drill [data-g4="go"]');
    const playing = playDrill(page);
    if (SHOTS) { await page.waitForTimeout(m === 'pick' ? 2600 : m === 'memo' ? 1500 : m === 'beat' ? 3200 : 900); await page.screenshot({ path: `${SHOTS}/drill-${m}.png` }); }
    const r = await playing;
    scores[m] = r.q;
    ok(r.q >= 80, `the ${m} drill (${ev}) can be played to a good score: ${r.q}%`);
    if (ev0.startsWith('!')) ok(/could not be counted/.test(r.text), `an event outside this week's draw (${ev}) does not count`);
    if (SHOTS) { await page.waitForTimeout(1600); await page.screenshot({ path: `${SHOTS}/drill-result-${m}.png` }); }
    await page.click('#g4-drill [data-g4="close"]');
    await page.waitForFunction(() => !document.getElementById('g4-drill'));
  }
  const evT = kinds.time && !kinds.time.startsWith('!') ? kinds.time : Object.values(kinds).find(v => !v.startsWith('!') && v !== 'nv');
  const after = await game(page, ev => { const G = window.__game, M = G.GM2(), e = M.edOf(Date.now()), en = M.entryOf(G.S.nation, e), R = M.gamesResults(e), me = M.myId();
    const row = R.res[ev].find(r => r.p.id === me), li = [...document.querySelectorAll('#main .gev')].find(x => x.querySelector(`[data-act="g4-drill"][data-ev="${ev}"]`));
    if (li) li.querySelector('details.gw').open = true;
    return { sk: en.sk, sn: en.sn, x: row && row.x, chip: li ? (li.querySelector('.g4-skc') || {}).textContent : '', why: li ? li.querySelector('details.gw').textContent : '', left: li ? li.querySelector('.g4-sk .hint').textContent : '' }; }, evT);
  ok(after.sk && after.sk[evT] >= 80 && after.sn[evT] === 1, `the run is kept on the entry: ${JSON.stringify(after.sk)} after ${JSON.stringify(after.sn)} runs`);
  ok(after.x && after.x.sk > 1.5 && after.x.sk <= 2, `and counts in the ${evT}: +${after.x && after.x.sk}`);
  ok(/Skill \d+% · \+\d\.\d/.test(after.chip) && /2 of 3 runs left/.test(after.left), `the event shows it (${after.chip}; ${after.left})`);
  ok(/Skill drill \(your best run this week\)\s*\+\d\.\d/.test(after.why), '"Why this score" counts the drill');

  /* cheers: fans for a computer team, which then scores more */
  const ch0 = await game(page, () => { const G = window.__game, M = G.GM2(), e = M.edOf(Date.now()), R = M.gamesResults(e), ev = M.edEvents(e)[1], t = R.parts.find(p => p.npc);
    return { ev, t: t.id, v: R.res[ev].find(r => r.p.id === t.id).v, goods: M.stockNow(G.S.nation, Date.now()).goods }; });
  await page.selectOption('#g4-ch-t', ch0.t); await page.selectOption('#g4-ch-e', ch0.ev);
  await page.click('#main [data-act="g4-cheer"]');
  const ch1 = await game(page, c => { const G = window.__game, M = G.GM2(), e = M.edOf(Date.now()), R = M.gamesResults(e), en = M.entryOf(G.S.nation, e), r = R.res[c.ev].find(q => q.p.id === c.t);
    return { ch: en.ch, v: r.v, x: r.x, goods: M.stockNow(G.S.nation, Date.now()).goods, list: (document.querySelector('#g4-fr .g4-ul') || {}).textContent || '',
      chat: M.gmChatLines(Date.now()).filter(m => m.gk === 'cheer').map(m => M.gmChatLine(m)).join('') }; }, ch0);
  ok(ch1.ch && ch1.ch.length === 1 && ch1.ch[0].id === ch0.t && ch1.ch[0].ev === ch0.ev, 'the cheer is kept on the entry');
  ok(Math.abs(ch1.v - ch0.v - 1.5) < 0.11 && ch1.x && ch1.x.ch === 1.5, `the team cheered for scores +1.5 at once (${ch0.v} → ${ch1.v})`);
  ok(ch0.goods - ch1.goods >= 14.9 && /You cheered for/.test(ch1.list), `fans cost materials (${Math.round(ch0.goods - ch1.goods)} goods) and the page lists the cheer`);
  ok(/sent fans to cheer/.test(ch1.chat), 'the region chat tells of it');

  /* a dirty trick: kept quiet during the week */
  await page.click('#main [data-act="g4-trick-ask"]');
  const dt0 = await game(page, () => { const G = window.__game, M = G.GM2(), e = M.edOf(Date.now()), R = M.gamesResults(e), ev = M.edEvents(e)[2], t = R.parts.filter(p => p.npc)[1];
    return { ev, t: t.id, v: R.res[ev].find(r => r.p.id === t.id).v }; });
  await page.selectOption('#g4-dt-t', dt0.t); await page.selectOption('#g4-dt-e', dt0.ev); await page.selectOption('#g4-dt-k', 'bags');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/tricks.png', fullPage: false, clip: await page.evaluate(() => { const r = document.getElementById('g4-fr').getBoundingClientRect(); return { x: 0, y: Math.max(0, r.top + scrollY - 10), width: 1280, height: Math.min(900, r.height + 20) }; }) }).catch(() => {});
  await page.click('#main [data-act="g4-trick"]');
  const dt1 = await game(page, c => { const G = window.__game, M = G.GM2(), e = M.edOf(Date.now()), R = M.gamesResults(e), en = M.entryOf(G.S.nation, e);
    return { dt: en.dt, v: R.res[c.ev].find(r => r.p.id === c.t).v, box: document.querySelector('#g4-fr .g4-dt').textContent }; }, dt0);
  ok(dt1.dt && dt1.dt.id === dt0.t && dt1.dt.ev === dt0.ev && dt1.dt.k === 'bags', 'the trick is kept on the entry');
  ok(dt1.v === dt0.v && /You will hear how it went/.test(dt1.box), 'and changes nothing anyone can see during the week');

  /* a reload keeps the drills, the cheer and the trick (normGames) */
  await page.reload();
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.EDICTUM_PROBE.GF);
  const kept = await game(page, () => { const G = window.__game, M = G.GM2(), en = M.entryOf(G.S.nation, M.edOf(Date.now())); return { sk: en.sk, sn: en.sn, ch: en.ch, dt: en.dt, vt: G.S.nation.games.vt }; });
  ok(kept.sk && kept.sn && kept.ch && kept.ch.length === 1 && kept.dt && kept.vt && kept.vt.length === 1, 'a reload keeps the drills, the cheer, the trick and the vote');
  if (SHOTS) { await game(page, () => { const G = window.__game; G.S.view = 'games'; G.render(); }); await page.screenshot({ path: SHOTS + '/games-week.png', fullPage: true }); for (const id of ['g4-nv', 'g4-vote', 'g4-fr']) await page.locator('#' + id).screenshot({ path: `${SHOTS}/${id}.png` }); await page.locator('#main .gev').first().screenshot({ path: SHOTS + '/event-row.png' }); }

  /* the week after: the ceremony, the spoons and the claim */
  await toWeek(page, V4 + 1);
  const res = await game(page, () => { const G = window.__game, F = window.EDICTUM_PROBE.GF, M = G.GM2(), e = M.edOf(Date.now()) - 1, R = M.gamesResults(e), me = M.myId(), en = M.entryOf(G.S.nation, e);
    const caught = F.g4Caught(e, me, en.dt, R.parts), x = F.g4Mods(e, R.parts, R.host, true);
    return { e, sp: F.g4Spoons(R, me), nov: R.nov && R.nov.n, cup: R.nov && R.nov.rows[0].p.id === me, caught, mine: x.get(me), tgt: x.get(en.dt.id), dt: en.dt, games: G.S.nation.games }; });
  ok(res.sp.length >= 1, `a weak team takes wooden spoons (${res.sp.join(', ')})`);
  ok(res.games.sp === res.sp.length, `the claim counts them (${res.games.sp})`);
  ok(res.caught ? res.mine[res.dt.ev].cg === -3 && !(res.tgt && res.tgt[res.dt.ev] && res.tgt[res.dt.ev].dt) : res.tgt[res.dt.ev].dt === -2.5, `the trick ${res.caught ? 'was found out: our team lost 3' : 'worked: the target lost 2.5'} in the ${res.dt.ev}`);
  await page.click('#main [data-act="g-cer"]');
  const cer = await game(page, () => ({ txt: document.getElementById('g-cer').textContent, spoons: document.querySelectorAll('#g-cer .g4-spoon').length, nv: !!document.querySelector('#g-cer .g4-cnv'), cday: (document.querySelector('#g-cer .g4-cday') || {}).textContent || '' }));
  ok(cer.nv && cer.txt.includes(res.nov + ' · the Novelty Cup'), `the ceremony crowns the novelty's winner (${res.nov})`);
  ok(cer.spoons === 6, `and hands out a wooden spoon in each of the six events (${cer.spoons})`);
  ok(/Skill drill/.test(cer.cday) && /The wooden spoon/.test(cer.cday) && (!res.caught || /Your trick was found out/.test(cer.cday)), 'and lists the drills, the spoons and the trick: ' + cer.cday.replace(/\s+/g, ' ').slice(0, 160));
  if (SHOTS) { await page.waitForTimeout(5000); await page.screenshot({ path: SHOTS + '/ceremony.png' }); await page.evaluate(() => { const d = document.getElementById('g-cer'); d.scrollTop = d.scrollHeight; }); await page.screenshot({ path: SHOTS + '/ceremony-end.png' }); }
  await page.click('[data-act="g-cer-close"]');
  const last = await game(page, () => ({ pods: document.querySelectorAll('#main .pods .podc').length, spoons: document.querySelectorAll('#main .pods .g4-spoon').length, nvc: !!document.querySelector('#main .pods .g4-nvc'),
    cab: [...document.querySelectorAll('#g-cabinet .gcab')].map(l => l.textContent.replace(/\s+/g, ' ').trim()).filter(t => /spoon|Novelty/.test(t)) }));
  ok(last.pods === 6 && last.spoons === 6 && last.nvc, `last week's results show six podiums with spoons and the novelty's (${last.pods}, ${last.spoons})`);
  ok(last.cab.length === 2 && /3 wooden spoons/.test(last.cab[0]) && /3 Novelty Cups/.test(last.cab[1]), `the medal cabinet holds the two new titles: ${last.cab.join(' | ')}`);
  const chat = await game(page, () => { const M = window.__game.GM2(); return M.gmChatLines(Date.now()).map(m => M.gmChatLine(m)).join(' '); });
  ok(/The Novelty Cup \(/.test(chat) || !/Gold medals/.test(chat), 'the results line in the chat names the novelty winner once the ceremony is seen');
  ok(res.caught ? /was caught trying a dirty trick/.test(chat) : !/dirty trick/.test(chat), `the chat ${res.caught ? 'tells of the scandal' : 'says nothing of a trick that worked'}`);
  const disp = await game(page, () => { const M = window.__game.GM2(); try { const D = M.dspBuild(M.dspNoOf(Date.now())); return JSON.stringify(D).slice(0, 200000); } catch (e) { return 'ERR ' + e.message; } });
  ok(!/^ERR/.test(disp), 'the Dispatch builds' + (/^ERR/.test(disp) ? ': ' + disp : ''));
}

/* ── phone, in the first week of round four: the page and a drill fit ── */
{
  const page = await setup('phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, at(V4));
  const fit = await game(page, () => ({ w: document.documentElement.scrollWidth, v: window.innerWidth,
    wide: [...document.querySelectorAll('#main .g4-sk, #main .g4-nv, #main .g4-fr, #main .g4-vote, #main .g4-vb, #main .g4-form')].filter(el => el.getBoundingClientRect().right > window.innerWidth + 1).length }));
  ok(fit.w <= fit.v && !fit.wide, `on a phone the Games page fits (${fit.w}px of ${fit.v})`);
  const ev = await game(page, () => { const M = window.__game.GM2(), F = window.EDICTUM_PROBE.GF; return M.edEvents(M.edOf(Date.now())).find(k => F.G4_DRILL[k].m === 'pick') || M.edEvents(M.edOf(Date.now()))[0]; });
  await page.click(`#main [data-act="g4-drill"][data-ev="${ev}"]`);
  await page.click('#g4-drill [data-g4="go"]');
  await page.waitForTimeout(1200);
  const dfit = await game(page, () => { const d = document.getElementById('g4-drill').getBoundingClientRect(); return { r: d.right, b: d.bottom, v: innerWidth, h: innerHeight }; });
  ok(dfit.r <= dfit.v && dfit.b <= dfit.h, `the drill fits on a phone (${Math.round(dfit.r)}×${Math.round(dfit.b)} of ${dfit.v}×${dfit.h})`);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/phone-drill.png' });
  await page.keyboard.press('Escape');
}
/* ── the beat can be heard (VIT-JY9W0): what reaches the speakers at every beat of a real run. A driven browser makes no
   sound of its own accord (fxAuto), so this page says it may (__fxForce), and a meter sits before the speakers ── */
{
  const page = await setup('sound', { viewport: { width: 1280, height: 900 } }, at(V4), () => {
    window.__fxForce = 1; const con = AudioNode.prototype.connect, M = window.__meter = { an: null, log: [] };
    AudioNode.prototype.connect = function (to, ...a) {
      if (to !== this.context.destination || this === M.an) return con.call(this, to, ...a);
      if (!M.an) { M.an = this.context.createAnalyser(); M.an.fftSize = 4096; con.call(M.an, to); const b = new Float32Array(4096);
        setInterval(() => { M.an.getFloatTimeDomainData(b); let e = 0; for (const x of b) e += x * x; M.log.push([performance.now(), 10 * Math.log10(e / 4096 || 1e-12)]); }, 25); }
      return con.call(this, M.an, ...a);
    };
  });
  /* Settings › Sound: on for a player who never chose, and Hear it plays the drum */
  await game(page, () => { const G = window.__game; G.S.view = 'settings'; G.render(); });
  await page.click('#sg-tab-sound');
  await page.waitForSelector('#sg-p-sound [data-sgs="games"]', { state: 'attached' });
  ok(await page.$eval('#sg-p-sound [data-sgs="games"]', b => b.checked), 'Settings › Sound has a switch for the skill drills, on until chosen');
  const t0 = await page.evaluate(() => performance.now());
  await page.click('#sg-p-sound [data-act="snd-try"][data-v="games"]');
  /* a busy machine can take seconds to open its audio: then what was asked for sounds, and the drill below is in time */
  await page.waitForFunction(t => window.__meter.log.some(x => x[0] > t && x[1] > -45), t0, { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(1500);
  const tried = await page.evaluate(t => Math.round(Math.max(-120, ...window.__meter.log.filter(x => x[0] > t).map(x => x[1]))), t0);
  ok(tried > -35, `and Hear it plays it (${tried} dB)`);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/settings-sound.png' });
  const ev = await game(page, () => Object.entries(window.EDICTUM_PROBE.GF.G4_DRILL).find(([, D]) => D.m === 'beat')[0]);
  await game(page, k => window.EDICTUM_PROBE.GF.g4DrillOpen(k), ev);
  await page.click('#g4-drill [data-g4="go"]');
  const heard = await page.evaluate(() => new Promise(res => {
    const R = document.getElementById('g4-drill')._g4, all = [0, 1, 2].map(i => R.beats[0] - (3 - i) * 620).concat(R.beats);
    setTimeout(() => res(all.map(b => Math.round(Math.max(-120, ...window.__meter.log.filter(([t]) => t >= b && t < b + 300).map(x => x[1]))))), all[10] + 340 - performance.now());
  }));
  ok(heard.slice(0, 3).every(v => v > -45), `the count-in of the ${ev} drill is heard (${heard.slice(0, 3).join(', ')} dB)`);
  ok(heard.slice(3).length === 8 && heard.slice(3).every(v => v > -35), `and so is every beat to tap on (${heard.slice(3).join(', ')} dB)`);
  await page.waitForSelector('#g4-drill .g4-res[data-q]'); await page.click('#g4-drill [data-g4="close"]');
}
ok(!errs.length, 'no errors in the page' + (errs.length ? ': ' + errs.join(' | ') : ''));
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
