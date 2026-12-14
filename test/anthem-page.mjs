// The Anthem Studio (game/edictum.html, "the Anthem Studio"; the composer src/anthem.js): the Studio card locked in
// Customise until the Ministry of Culture's edict The Sound of a Nation; the edict, in royal blue, after the fifteenth decision;
// any answer opens the Studio over the page in that answer's style; the composer fetched only then; the sequencer drawn from the real notes; a preview
// that plays (an AudioContext running, the playhead moving, the measure lit) and stops; settings, Randomise, Randomise
// all and Reset changing the music but writing nothing; the Club's styles heard but not kept outside the Club; a draft
// saved and still there after a reload; the anthem adopted, on the Overview with a player, and played from there; the
// player stopped when its page is left; the melody's notes moved one by one (by keys, buttons and the pointer), each
// section put back on its own, the moves left with the old tune and adopted with the anthem; rock, K-pop and cyberpunk
// with their bands, heard; the anthem above the script, on the page and in Customise. The third edition: every instrument's
// voice rendered offline and heard; the eight new styles with their bands, heard; a time signature; the mixer (mute, solo
// and a level, heard as it plays); the order of the parts; who plays when; Show me four; 45 seconds free and 75 and 90 the
// Club's; the Hall of Anthems from the anthem's card. On a desktop (light) and a phone (dark). Screenshots go to test/out/.
//   python3 build.py
//   node test/anthem-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
if (!fs.readdirSync(path.join(PUB, 'assets')).some(f => /^anthem\.[0-9a-f]{10}\.js$/.test(f))) throw new Error('the build has no anthem engine: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const fetched = [];
const server = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x').pathname;if (/\/assets\/anthem\./.test(u)) fetched.push(u);
  let f = path.join(PUB, decodeURIComponent(u));
  if (!f.startsWith(PUB)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(120); } }

async function run(theme, viewport, tag) {
  fetched.length = 0;
  const ctx = await browser.newContext({ viewport, colorScheme: theme, hasTouch: viewport.width < 600 }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && /anthem/i.test(m.text())) errors.push(m.text()); });
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', 'Cantoria');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view && window.EDICTUM_PROBE.AN);
  const G = (f, x) => page.evaluate(f, x);
  const go = async (v, sel) => { await page.evaluate(v => { const S = window.__game.S; S.result = null; S.openIssue = null; S.notifOpen = false; S.view = v; location.hash = '#' + v; window.__game.render(); }, v); return sel ? until(() => page.$(sel)) : true; };
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);

  /* before the edict: the card is locked, and the composer is not fetched */
  check(`${tag}: Customise shows the Anthem Studio among the Studios, locked`, !!await go('customise', '#cz-studios .cz-stc-anthem.lk'));
  check(`${tag}: its card comes just before the Script Studio's`, await G(() => { const c = document.querySelector('#cz-studios .cz-stc-anthem'); return !!c.nextElementSibling && c.nextElementSibling.classList.contains('cz-stc-script'); }));
  check(`${tag}: it says an edict opens it`, await G(() => /edict/i.test(document.querySelector('.cz-stc-anthem .cz-stc-s').textContent)));
  check(`${tag}: nothing of the composer is fetched before the Studio opens`, fetched.length === 0 && await G(() => !window.EdictumAnthem), fetched);
  check(`${tag}: the Overview tells of the anthem to come`, !!await go('nation', '#an-card.an-card-w'));
  const order = await G(() => { const a = document.querySelector('.overview #an-card'), s = document.querySelector('.overview #scr-card'); return { a: !!a, s: !!s, before: !!(a && s && (a.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING)) }; });
  check(`${tag}: on the Overview the anthem comes above the script`, order.a && order.s && order.before, order);

  /* fourteen decisions: not yet; the fifteenth: the edict is on the desk */
  const decide = k => page.evaluate(k => { const S = window.__game.S, n = S.nation, now = Date.now();
    n.answered = Array.from({ length: k }, (_, i) => ({ id: 'an-test-' + i, o: 0, t: now - (20 - i) * 60000 }));
    if (n.dec != null) n.dec = k; n.inbox = []; window.__game.render(); }, k);
  await decide(14);
  check(`${tag}: after fourteen decisions the edict has not come`, await G(() => !window.EDICTUM_PROBE.AN().anDue(window.__game.S.nation, Date.now())));
  check(`${tag}: before the edict, no line into the Studio on the card at the top of the Nation page`, !!await go('nation', '#an-card') && !await page.$('.hero-an'));
  await decide(15);
  await go('customise', '#cz-studios .cz-stc-anthem');
  check(`${tag}: after the fifteenth decision the card says the edict is on the desk`, !!await until(() => G(() => /on your desk/i.test(document.querySelector('.cz-stc-anthem .cz-stc-s').textContent))));
  await page.click('#cz-studios .cz-stc-anthem');
  check(`${tag}: the locked card opens the edict`, !!await until(() => page.$('.paper.edict .edict-an')));
  const ed = await G(() => { const p = document.querySelector('.paper.edict'); return { h: p.querySelector('.h1').textContent, q: p.querySelector('.issue-q').textContent, o: [...document.querySelectorAll('.opts [data-act="answer"]')].map(x => x.closest('.opt').textContent),
    top: getComputedStyle(p).borderTopColor, btn: getComputedStyle(document.querySelector('.opts [data-act="answer"]')).backgroundColor }; });
  check(`${tag}: “The Sound of a Nation”, filled in, three answers`, ed.h === 'The Sound of a Nation' && !/\{/.test(ed.q + ed.o.join('')) && /National Academy of Music/.test(ed.q) && /needs an anthem/.test(ed.q) && ed.o.length === 3, ed);
  const blue = theme === 'dark' ? 'rgb(127, 158, 242)' : 'rgb(29, 58, 138)';
  check(`${tag}: printed in royal blue, its answers too`, ed.top === blue && ed.btn === blue, ed);
  check(`${tag}: no sideways scrolling on the edict`, !await wide());
  await sleep(1500); await page.screenshot({ path: path.join(OUT, `anthem-edict-${tag}.png`), fullPage: true });
  /* the desktop answers for the people's folk tune, the phone for the army's march: either opens the Studio in its style */
  const pick = theme === 'dark' ? 2 : 1, want = ['orchestral', 'folk', 'march'][pick];
  for (let k = 0; k < 3; k++) {
    const b = await page.$(`.opts [data-act="answer"][data-o="${pick}"]`); if (!b) break;
    await b.click(); if (await until(() => G(() => !!window.__game.S.nation.anthU), 2000)) break;
  }
  check(`${tag}: the answer opens the Studio for good (anthU), keeping its style (anthP)`, await page.evaluate(p => window.__game.S.nation.anthU > 0 && window.__game.S.nation.anthP === p && window.EDICTUM_PROBE.AN().anOpen(window.__game.S.nation), pick));
  check(`${tag}: the edict does not come again`, await G(() => { const P = window.EDICTUM_PROBE.AN(), n = window.__game.S.nation; return P.anDue(n, Date.now() + 40 * 864e5) === null; }));
  check(`${tag}: the Studio opens by itself once the answer is given`, !!await until(() => page.$('#an-st:not([hidden]) .an-main')));
  const pre = await G(() => { const d = window.EDICTUM_PROBE.AN().AN.d; return { st: d.st, on: (document.querySelector('[data-an="set"][data-f="st"].on') || {}).dataset?.v, say: document.querySelector('.an-of-none').textContent }; });
  check(`${tag}: its new anthem starts in the style the answer chose (${want}), marked and explained`, pre.st === want && pre.on === want && /The Academy has started on a/.test(pre.say) && !/\{/.test(pre.say), pre);
  await page.click('[data-an="set"][data-f="st"][data-v="medieval"]');
  check(`${tag}: and the style can still be changed`, await G(() => window.EDICTUM_PROBE.AN().AN.d.st === 'medieval'));
  await page.click('[data-an="discard"]');
  await page.click('#an-close');
  check(`${tag}: closed, the edict's result offers the Studio again`, !!await until(() => page.$('#an-st[hidden]')) && !!await page.$('.row [data-an="open"]'));

  /* the Nation page: from the edict on, a line into the Studio on the card at the top, anthem or none; others see nothing yet */
  await go('nation', '#an-card');
  check(`${tag}: the card at the top of the Nation page has a way into the Studio, though no anthem is saved`, /Compose our anthem/.test(await until(() => G(() => (document.querySelector('.hero-an [data-an="open"]') || {}).textContent || '')) || ''));
  check(`${tag}: and the Overview's card still offers it too`, !!await page.$('#an-card.an-card-w [data-an="open"]'));
  await page.click('.hero-an [data-an="open"]');
  check(`${tag}: the line opens the Studio`, !!await until(() => page.$('#an-st:not([hidden]) .an-main')));
  await page.click('#an-close');
  await until(() => page.$('#an-st[hidden]'));
  await page.click('[data-act="vl-preview"]');
  check(`${tag}: “As others see it” shows neither the line nor the card before an anthem is adopted`, !!await until(() => G(() => window.__game.S.view === 'visit')) && await G(() => !document.querySelector('.hero-an') && !document.querySelector('#an-card')));
  await page.screenshot({ path: path.join(OUT, `anthem-hero-none-${tag}.png`) });

  /* the Studio */
  await go('customise', '#cz-studios .cz-stc-anthem:not(.lk)');
  check(`${tag}: the card is open now and invites a first anthem`, await G(() => /Compose/.test(document.querySelector('.cz-stc-anthem .cz-stc-s').textContent)));
  await page.click('#cz-studios .cz-stc-anthem');
  check(`${tag}: the Studio opens over the page`, !!await until(() => page.$('#an-st:not([hidden]) .an-main')));
  check(`${tag}: the empty state invites the first anthem`, await G(() => /has no anthem yet/.test(document.querySelector('.an-of-none').textContent)));
  check(`${tag}: the composer is fetched once the Studio opens`, !!await until(() => G(() => !!window.EdictumAnthem && !!document.querySelector('#an-sc .an-tr'))) && fetched.length === 1, fetched);
  const st = await G(() => { const P = window.EDICTUM_PROBE.AN(), d = P.AN.d; return { d: JSON.parse(JSON.stringify(d)), rows: [...document.querySelectorAll('#an-sc .an-tr')].map(r => r.dataset.i), marks: document.querySelectorAll('#an-sc .an-lane:not(.an-mlane) rect').length,
    notes: Object.values(P.anArr(P.anClean(d)).tracks).reduce((s, t) => s + t.length, 0), styles: document.querySelectorAll('[data-an="set"][data-f="st"]').length, moods: document.querySelectorAll('[data-an="set"][data-f="mo"]').length,
    keys: document.querySelectorAll('[data-an-in="k"] option').length, ins: document.querySelectorAll('[data-an-ins]').length, wave: document.querySelectorAll('#an-st .an-wave rect').length,
    fams: [...document.querySelectorAll('.an-fam-h')].map(h => h.firstChild.textContent.trim()), groups: [...document.querySelectorAll('.an-seg-g')].map(g => g.textContent) }; });
  check(`${tag}: the Melody lane, then a lane for each instrument chosen`, JSON.stringify(st.rows) === JSON.stringify(['mel', ...st.d.ins]), st);
  check(`${tag}: the sequencer draws every note of the arrangement`, st.marks === st.notes && st.notes > 40, st);
  check(`${tag}: all the settings are there: 29 styles (the Conservatory's six, the third edition's eight and Music hall among them), 15 atmospheres, 12 keys, 33 instruments, a waveform`, st.styles === 29 && st.moods === 15 && st.keys === 12 && st.ins === 33 && st.wave > 0, st);
  check(`${tag}: the styles in six groups, the instruments in six families`, st.groups.join() === 'Ceremonial,Popular,World,Screen,Conservatory,Willow Street' && st.fams.join() === 'Orchestra,Percussion,Band,Folk,World,Electronic', st);
  /* Music hall (test/anthem-musichall.test.mjs): locked until the nation has finished Letters from Willow Street */
  const mh = await G(() => { const b = document.querySelector('[data-an="set"][data-f="st"][data-v="musichall"]'); return b && { lk: b.classList.contains('lk'), cv: !!b.querySelector('.an-cv'), title: b.title }; });
  check(`${tag}: Music hall is locked until Letters from Willow Street is finished`, !!mh && mh.lk && mh.cv && /Music hall opens when you finish Letters from Willow Street/.test(mh.title), mh);
  const tsr = await G(() => [...document.querySelectorAll('[data-an="set"][data-f="ts"]')].map(b => b.textContent));
  check(`${tag}: the time signatures: the style's own, 6/8, 5/4 and 7/8`, tsr.length === 4 && /The style’s own/.test(tsr[0]) && tsr.slice(1).join() === '6/8,5/4,7/8', tsr);
  const dus = await G(() => [...document.querySelectorAll('[data-an="set"][data-f="du"]')].map(b => b.textContent.replace(/New|Club/g, '').trim() + (b.querySelector('.an-cl') ? '*' : '')));
  check(`${tag}: six lengths, the last three the Club's`, dus.join() === '15 s,30 s,45 s,60 s*,75 s*,90 s*', dus);
  check(`${tag}: no sideways scrolling in the Studio`, !await wide() && await G(() => { const m = document.querySelector('#an-st .an-main'); return m.scrollWidth <= m.clientWidth + 1; }));
  await page.screenshot({ path: path.join(OUT, `anthem-studio-${tag}.png`) });

  /* the melody, note by note: chosen by keys, buttons and the pointer, moved up and down, each section put back on its own */
  const AP = () => window.EDICTUM_PROBE.AN(), mvOf = () => G(() => JSON.parse(JSON.stringify(window.EDICTUM_PROBE.AN().AN.d.mv || [])));
  const mel0 = await G(() => { const P = window.EDICTUM_PROBE.AN(), a = P.anArr(P.anClean(P.AN.d)); return { n: a.mel.length, t: a.mel.map(x => x[0]), rects: document.querySelectorAll('#an-mel .an-mlane rect').length, hint: /Click a note/.test(document.getElementById('an-ned').textContent) }; });
  check(`${tag}: the Melody lane draws every note of the tune, and says how to move one`, mel0.n > 10 && mel0.rects === mel0.n && mel0.hint, mel0);
  const parts = await G(() => [...document.querySelectorAll('.an-parts span')].map(x => x.firstChild.textContent));
  check(`${tag}: the parts are named once each, the held last chord in the coda`, parts.filter(x => x === 'Coda').length <= 1 && parts.filter(x => x === 'Intro').length <= 1, parts);
  await page.focus('#an-mel');
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp');
  let mv = await mvOf();
  const ed1 = await G(() => ({ on: document.querySelector('#an-mel rect.on')?.dataset.mi, mv: !!document.querySelector('#an-mel rect.on.mv'), t: document.getElementById('an-ned').textContent, badge: [...document.querySelectorAll('.an-pmv')].map(b => b.textContent).join() }));
  check(`${tag}: arrows choose the second note and move it two steps up, marked in the lane, its part and the editor`, JSON.stringify(mv) === JSON.stringify([[mel0.t[1], 2]]) && ed1.on === '1' && ed1.mv && /note 2 of/.test(ed1.t) && /\+2 steps/.test(ed1.t) && ed1.badge === '1', { mv, ed1 });
  await page.click('[data-an="ndn"]');
  check(`${tag}: ▼ Lower brings it a step down`, JSON.stringify(await mvOf()) === JSON.stringify([[mel0.t[1], 1]]));
  await page.focus('#an-mel'); await page.keyboard.press('End'); await page.click('[data-an="nup"]');
  mv = await mvOf();
  check(`${tag}: End chooses the last note, ▲ Higher moves it`, mv.length === 2 && mv[1][0] === mel0.t[mel0.n - 1] && mv[1][1] === 1, mv);
  /* the pointer: a tap on a note chooses it */
  await page.evaluate(() => document.querySelector('#an-mel rect[data-mi="4"]').scrollIntoView({ block: 'center', inline: 'center' }));
  await page.click('#an-mel rect[data-mi="4"]', { force: true });
  check(`${tag}: a tap on a note chooses it`, await until(() => G(() => document.querySelector('#an-mel rect.on')?.dataset.mi === '4')));
  /* put back one section's notes: the other section keeps its move */
  await page.focus('#an-mel'); await page.keyboard.press('Home'); await page.keyboard.press('ArrowRight');
  const sec = await G(() => { const P = window.EDICTUM_PROBE.AN(), a = P.anArr(P.anClean(P.AN.d)); return [P.anSecOf(a, a.mel[1][0]).l, P.anSecOf(a, a.mel[a.mel.length - 1][0]).l]; });
  await page.click('[data-an="nsec"]');
  mv = await mvOf();
  check(`${tag}: “Put back the ${sec[0]}’s notes” puts back only that section's (the ${sec[1]} keeps its move)`, sec[0] !== sec[1] && mv.length === 1 && mv[0][0] === mel0.t[mel0.n - 1], { sec, mv });
  await page.click('[data-an="undo"]');
  check(`${tag}: Undo brings them back`, (await mvOf()).length === 2);
  /* the key and the instruments keep the moves; a new tune leaves them with the old one, and Undo brings them back */
  await page.selectOption('[data-an-in="k"]', '7');
  check(`${tag}: another key keeps the moved notes`, (await mvOf()).length === 2);
  /* every toast shown from here on (another, the tutorial's, may follow it at once) */
  await G(() => { window.__toasts = []; const t = document.getElementById('toast'); if (t) new MutationObserver(() => window.__toasts.push(t.textContent)).observe(t, { childList: true, subtree: true, characterData: true }); return true; });
  await page.click('[data-an="seed"]');
  /* toasts queue: it may wait behind the tutorial's, so any other toast showing is closed until it comes */
  const said = () => G(() => { const t = document.getElementById('toast'); if (t && !t.hidden && !/went with the old one/.test(t.textContent)) t.querySelector('[data-act="toast-x"]')?.click(); return window.__toasts.slice(); });
  await until(async () => (await said()).some(x => /went with the old one/.test(x)), 12000);
  const gone = { mv: await G(() => window.EDICTUM_PROBE.AN().AN.d.mv), toasts: await said() };
  check(`${tag}: a new tune leaves the moves with the old one, and says so`, !gone.mv && gone.toasts.some(x => /the 2 notes you moved went with the old one/.test(x)), gone);
  await page.click('[data-an="undo"]');
  check(`${tag}: Undo brings the old tune and its moves back`, (await mvOf()).length === 2);
  await sleep(300); await page.screenshot({ path: path.join(OUT, `anthem-notes-${tag}.png`) });
  await page.click('[data-an="nall"]');
  check(`${tag}: “Put back every note”`, (await mvOf()).length === 0 && !await page.$('#an-mel rect.mv'));

  /* rock, K-pop and cyberpunk, each with the band it suggests, heard */
  for (const [sty, band] of [['rock', ['brass', 'guitar', 'bassgtr', 'kit']], ['kpop', ['piano', 'bassgtr', 'kit', 'synth']], ['cyberpunk', ['guitar', 'bassgtr', 'kit', 'synth']]]) {
    await page.click(`[data-an="set"][data-f="st"][data-v="${sty}"]`);
    const sug = await G(() => document.getElementById('an-band')?.textContent || '');
    check(`${tag}: ${sty}: its band is suggested`, /Suggested for/.test(sug), sug);
    await page.click('[data-an="band"]');
    const now = await G(() => ({ ins: window.EDICTUM_PROBE.AN().AN.d.ins.slice(), rows: [...document.querySelectorAll('#an-sc .an-tr')].map(r => r.dataset.i), sug: !!document.getElementById('an-band') }));
    check(`${tag}: ${sty}: “Use these” brings the band (the Club’s left out), and the suggestion goes`, JSON.stringify(now.ins) === JSON.stringify(band) && JSON.stringify(now.rows) === JSON.stringify(['mel', ...band]) && !now.sug, now);
    await page.click('#an-play');
    check(`${tag}: ${sty}: it plays`, !!await until(() => G(() => { const P = window.EDICTUM_PROBE.AN(); return P.ANP.sess && P.ANP.sess.pos() > 1.2; }), 8000));
    await page.click('#an-play');
    await until(() => G(() => !window.EDICTUM_PROBE.AN().ANP.sess));
  }
  if (Date.now() < Date.UTC(2027, 0, 6)) check(`${tag}: the newer styles (Rock, K-pop, Cyberpunk, the Conservatory's six, the third edition's eight and Music hall) and instruments are marked New`, await G(() => document.querySelectorAll('[data-f="st"] .an-new').length === 18 && document.querySelectorAll('.an-it .an-new').length === 21));
  check(`${tag}: no sideways scrolling with the editor and the families`, !await wide() && await G(() => { const m = document.querySelector('#an-st .an-main'); return m.scrollWidth <= m.clientWidth + 1; }));
  await page.screenshot({ path: path.join(OUT, `anthem-cyberpunk-${tag}.png`) });
  await page.click('[data-an="discard"]');

  /* the third edition: every instrument's voice, rendered offline alone (its own anthem, soloed): sound, and no error */
  const voices = await G(async () => { const E = window.EdictumAnthem, out = {}, errs = [];
    for (const i of E.INSTS) {
      const f = E._V[i]; E._V[i] = function () { try { return f.apply(this, arguments); } catch (e) { errs.push(i + ': ' + e.message); throw e; } };
      const a = E.compose({ s: 777, v: 2, st: 'orchestral', mo: 'triumphant', k: 2, sc: 'major', bpm: 120, du: 15, ins: E.PERC.includes(i) ? [i, 'piano'] : [i] });
      const ctx = new OfflineAudioContext(2, 22050 * 3, 22050); E.play(a, ctx, { offline: true, solo: i });
      const buf = await ctx.startRendering(); E.stop(); E._V[i] = f;
      let pk = 0, bad = false; for (let c = 0; c < 2; c++) for (const x of buf.getChannelData(c)) { if (!Number.isFinite(x)) bad = true; else if (Math.abs(x) > pk) pk = Math.abs(x); }
      out[i] = bad ? 'NaN' : +pk.toFixed(4);
    }
    return { out, errs }; });
  const quiet = Object.entries(voices.out).filter(([, v]) => !(v > 0.002 && v < 4));
  check(`${tag}: all ${Object.keys(voices.out).length} instruments sound alone, every one of the thirteen new among them, with no error`, Object.keys(voices.out).length === 33 && !quiet.length && !voices.errs.length, { quiet, errs: voices.errs });

  /* the eight new styles, each with its band, heard */
  for (const sty of ['mariachi', 'samba', 'reggae', 'reel', 'gospel', 'chiptune', 'epic', 'space']) {
    await page.click(`[data-an="set"][data-f="st"][data-v="${sty}"]`);
    if (await page.$('[data-an="band"]')) await page.click('[data-an="band"]');
    const v2 = await G(() => { const d = window.EDICTUM_PROBE.AN().AN.d; return { v: d.v, st: d.st, ins: d.ins.slice() }; });
    await page.click('#an-play');
    check(`${tag}: ${sty} with its band (${v2.ins.join(', ')}) plays, a version 2 anthem`, v2.st === sty && v2.v === 2 && !!await until(() => G(() => { const P = window.EDICTUM_PROBE.AN(); return P.ANP.sess && P.ANP.sess.pos() > 0.8; }), 8000), v2);
    await page.click('#an-play');
    await until(() => G(() => !window.EDICTUM_PROBE.AN().ANP.sess));
  }
  await page.click('[data-an="discard"]');
  check(`${tag}: discarded, the anthem is version 1 again`, await G(() => window.EDICTUM_PROBE.AN().AN.d.v === 1));

  /* a time signature over the style */
  await page.click('[data-an="set"][data-f="ts"][data-v="7/8"]');
  const t78 = await G(() => { const P = window.EDICTUM_PROBE.AN(), d = P.AN.d, a = P.anArr(P.anClean(d)); return { ts: d.ts, v: d.v, bpb: a.bpb, on: document.querySelector('[data-an="set"][data-f="ts"].on')?.dataset.v }; });
  check(`${tag}: 7/8: the bars are three and a half beats, and the anthem needs version 2`, t78.ts === '7/8' && t78.v === 2 && t78.bpb === 3.5 && t78.on === '7/8', t78);
  await page.click('[data-an="set"][data-f="ts"][data-v=""]');
  check(`${tag}: the style's own again: no time signature kept, version 1`, await G(() => { const d = window.EDICTUM_PROBE.AN().AN.d; return !('ts' in d) && d.v === 1; }));

  /* the mixer: a row for each instrument; mute, solo and a level, heard while it plays (nothing composed again) */
  const mx0 = await G(() => ({ rows: document.querySelectorAll('.an-mx-r').length, ins: window.EDICTUM_PROBE.AN().AN.d.ins.slice() }));
  check(`${tag}: the mixer has a row for each instrument`, mx0.rows === mx0.ins.length && mx0.rows >= 2, mx0);
  check(`${tag}: the mixer comes directly below the lyrics`, await G(() => { const m = document.querySelector('#an-st .an-mx'), l = m && m.previousElementSibling; return !!l && l.matches('.an-ly, [aria-labelledby="an-ly-h"]'); }), await G(() => document.querySelector('#an-st .an-mx')?.previousElementSibling?.className));
  const [i0, i1] = mx0.ins;
  await page.click('#an-play');
  await until(() => G(() => { const P = window.EDICTUM_PROBE.AN(); return P.ANP.sess && P.ANP.sess.pos() > 0.3; }));
  const sess0 = await G(() => { window.__anSess = window.EDICTUM_PROBE.AN().ANP.sess; return !!window.__anSess; });
  await page.click(`[data-an="mute"][data-v="${i0}"]`);
  const gain = i => G(i => +window.__anSess.bus[i].gain.value.toFixed(3), i);
  check(`${tag}: M mutes the ${i0}: saved as level 0, silent at once, the same performance going on`, sess0 && !!await until(async () => (await gain(i0)) < 0.01, 3000) && await G(([i, s]) => { const P = window.EDICTUM_PROBE.AN(); return P.AN.d.mx[i][0] === 0 && P.ANP.sess === window.__anSess && P.AN.d.v === 2; }, [i0]), { g: await gain(i0) });
  await page.click(`[data-an="solo"][data-v="${i1}"]`);
  const alone = () => G(() => { const P = window.EDICTUM_PROBE.AN(), B = window.__anSess.bus; return { solo: P.AN.solo, same: P.ANP.sess === window.__anSess, saved: JSON.stringify(P.AN.d).includes('solo'), g: Object.fromEntries(Object.entries(B).map(([k, b]) => [k, +b.gain.value.toFixed(3)])) }; });
  const al = await until(async () => { const x = await alone(); return x.solo === i1 && x.g[i1] > 0.05 && Object.entries(x.g).every(([k, v]) => k === i1 || v < 0.02) && x; }, 3000) || await alone();
  check(`${tag}: S lets the ${i1} be heard alone (the others fade out), and is not saved`, al.solo === i1 && al.same && !al.saved && al.g[i1] > 0.05 && Object.entries(al.g).every(([k, v]) => k === i1 || v < 0.02), al);
  await page.click(`[data-an="solo"][data-v="${i1}"]`);
  await page.click(`[data-an="mute"][data-v="${i0}"]`);
  check(`${tag}: and both undone: the ${i0} at its own level again, nothing of the mix kept`, !!await until(async () => (await gain(i0)) > 0.05, 3000) && await G(() => { const P = window.EDICTUM_PROBE.AN(); return !P.AN.solo && !P.AN.d.mx; }));
  await page.locator(`[data-an-mx="lv"][data-v="${i1}"]`).fill('50');
  await page.locator(`[data-an-mx="pn"][data-v="${i1}"]`).fill('-60');
  const lv = await G(i => ({ mx: window.EDICTUM_PROBE.AN().AN.d.mx, l: document.getElementById('an-mxl-' + i).textContent, p: document.getElementById('an-mxp-' + i).textContent }), i1);
  check(`${tag}: a level and a place, as the sliders say`, lv.mx && lv.mx[i1] && lv.mx[i1][0] === 50 && lv.mx[i1][1] === -60 && lv.l === '50%' && lv.p === 'Left 60', lv);
  await page.click('#an-play');
  await until(() => G(() => !window.EDICTUM_PROBE.AN().ANP.sess));
  await page.click('[data-an="mx-reset"]');
  check(`${tag}: Reset the mix`, await G(() => !window.EDICTUM_PROBE.AN().AN.d.mx));

  /* the order of the parts: moved, left out, back to the composer's */
  const fm0 = await G(() => { const P = window.EDICTUM_PROBE.AN(); return { L: P.anFmList(P.AN.d), chips: document.querySelectorAll('.an-fm-c[data-fj]').length }; });
  check(`${tag}: the order of the parts lists the composer's`, fm0.L.length >= 2 && fm0.chips === fm0.L.length, fm0);
  await page.click('[data-an="fm-r"][data-i="0"]');
  const fm1 = await G(() => { const P = window.EDICTUM_PROBE.AN(), d = P.AN.d, a = P.anArr(P.anClean(d)); return { fm: d.fm, v: d.v, form: a.form, focus: document.activeElement?.dataset?.an + ':' + document.activeElement?.dataset?.i }; });
  check(`${tag}: › moves the first part later, the arrangement follows, the focus stays with it`, fm1.fm && fm1.fm[0] === fm0.L[1] && fm1.fm[1] === fm0.L[0] && JSON.stringify(fm1.form) === JSON.stringify(fm1.fm.slice(0, fm1.form.length)) && fm1.v === 2 && /:1$/.test(fm1.focus), fm1);
  await page.click('[data-an="fm-x"][data-i="0"]');
  const fm2 = await G(() => { const P = window.EDICTUM_PROBE.AN(); return { fm: P.AN.d.fm, say: document.querySelector('.an-fm-say').textContent }; });
  await (await page.$('.an-fm')).screenshot({ path: path.join(OUT, `anthem-order-${tag}.png`) });
  await (await page.$('.an-mx')).screenshot({ path: path.join(OUT, `anthem-mixer-${tag}.png`) });
  check(`${tag}: ✕ leaves a part out, and says what the length holds`, fm2.fm.length === fm0.L.length - 1 && /seconds hold/.test(fm2.say), fm2);
  await page.click('[data-an="fm-reset"]');
  check(`${tag}: the composer's order again`, await G(() => !window.EDICTUM_PROBE.AN().AN.d.fm));

  /* who plays when: one instrument sits the refrain out */
  const sxK = await G(() => [...document.querySelectorAll('.an-sx-t thead th')].map(t => t.textContent));
  const notes = i => G(i => { const P = window.EDICTUM_PROBE.AN(); return P.anArr(P.anClean(P.AN.d)).tracks[i].length; }, i);
  const n0 = await notes(i0);
  await page.click(`[data-an="sx"][data-f="C"][data-v="${i0}"]`);
  const sx1 = await G(i => { const P = window.EDICTUM_PROBE.AN(), b = document.querySelector(`[data-an="sx"][data-f="C"][data-v="${i}"]`); return { sx: P.AN.d.sx, pressed: b.getAttribute('aria-pressed'), lane: document.querySelectorAll(`#an-sc .an-tr[data-i="${i}"] rect`).length }; }, i0);
  const n1 = await notes(i0);
  check(`${tag}: who plays when: a column for each part (${sxK.join(', ')}); the ${i0} sits out the refrain, fewer of its notes drawn`, sxK.includes('Refrain') && JSON.stringify(sx1.sx) === JSON.stringify({ C: [i0] }) && sx1.pressed === 'false' && n1 < n0 && sx1.lane === n1, { sx1, n0, n1 });
  await page.click('[data-an="sx-reset"]');
  check(`${tag}: everyone everywhere again`, await G(() => !window.EDICTUM_PROBE.AN().AN.d.sx) && (await notes(i0)) === n0);

  /* Show me four: four tunes, each heard, one kept */
  const s0 = await G(() => window.EDICTUM_PROBE.AN().AN.d.s);
  await page.click('[data-an="four"]');
  check(`${tag}: Show me four: four tunes with these settings`, await G(() => document.querySelectorAll('#an-four .an-4c').length === 4 && window.EDICTUM_PROBE.AN().AN.four.length === 4));
  if (theme === 'light') await (await page.$('#an-four')).screenshot({ path: path.join(OUT, `anthem-four-${tag}.png`) });
  await page.click('[data-anp="f1"]');
  check(`${tag}: tune B plays`, !!await until(() => G(() => { const P = window.EDICTUM_PROBE.AN(); return P.ANP.id === 'f1' && P.ANP.sess && P.ANP.sess.pos() > 0.3; })));
  const seeds = await G(() => window.EDICTUM_PROBE.AN().AN.four.slice());
  await page.click('[data-an="four-use"][data-i="1"]');
  check(`${tag}: “Use tune B” makes it the tune, stops it and closes the four`, await G(s => { const P = window.EDICTUM_PROBE.AN(); return P.AN.d.s === s && !P.AN.four && !document.getElementById('an-four') && !P.ANP.sess; }, seeds[1]) && seeds[1] !== s0);
  await page.click('[data-an="undo"]');
  check(`${tag}: Undo brings the old tune back`, await G(s => window.EDICTUM_PROBE.AN().AN.d.s === s, s0));

  /* the lengths: 45 seconds is everyone's, 90 the Club's */
  await page.click('[data-an="set"][data-f="du"][data-v="45"]');
  const d45 = await G(() => ({ du: window.EDICTUM_PROBE.AN().AN.d.du, draft: document.querySelector('[data-an="draft"]').disabled }));
  check(`${tag}: 45 seconds can be saved outside the Club`, d45.du === 45 && !d45.draft, d45);
  await page.click('[data-an="set"][data-f="du"][data-v="90"]');
  const d90 = await G(() => ({ du: window.EDICTUM_PROBE.AN().AN.d.du, v: window.EDICTUM_PROBE.AN().AN.d.v, draft: document.querySelector('[data-an="draft"]').disabled, say: document.querySelector('.an-say').textContent }));
  check(`${tag}: 90 seconds is the Club's, heard but not kept outside it`, d90.du === 90 && d90.v === 2 && d90.draft && /Chancery Club/.test(d90.say), d90);
  check(`${tag}: no sideways scrolling with the mixer, the order of the parts and who plays when`, !await wide() && await G(() => { const m = document.querySelector('#an-st .an-main'); return m.scrollWidth <= m.clientWidth + 1; }));
  await page.screenshot({ path: path.join(OUT, `anthem-third-${tag}.png`), fullPage: true });
  await page.click('[data-an="discard"]');

  /* composing writes nothing */
  const rec0 = await G(() => { window.__anRec = window.__game.S.nation; return true; });
  await page.click('[data-an="set"][data-f="st"][data-v="march"]');
  const m1 = await G(() => { const P = window.EDICTUM_PROBE.AN(); return P.anMusic(P.AN.d); });
  check(`${tag}: a style sets its tempo too`, await G(() => window.EDICTUM_PROBE.AN().AN.d.bpm === 112));
  await page.click('[data-an="seed"]');
  const m2 = await G(() => { const P = window.EDICTUM_PROBE.AN(); return { m: P.anMusic(P.AN.d), st: P.AN.d.st, bpm: P.AN.d.bpm }; });
  check(`${tag}: Randomise draws a new tune and keeps the settings`, m2.m !== m1 && m2.st === 'march' && m2.bpm === 112, m2);
  await page.click('[data-an="rall"]');
  await page.click('[data-an="reset"]');
  await page.click('[data-an="undo"]');
  await page.click('[data-an="redo"]');
  await page.locator('[data-an-in="nm"]').fill('Song of the Silver Hills');
  check(`${tag}: settings, randomising and typing commit nothing`, await G(() => window.__game.S.nation === window.__anRec));
  const ttl = await G(() => window.EDICTUM_PROBE.AN().AN.d.nm);
  check(`${tag}: the title is kept as typed`, ttl === 'Song of the Silver Hills', ttl);

  /* every setting changes the notes */
  const diffs = await G(() => { const P = window.EDICTUM_PROBE.AN(), E = window.EdictumAnthem, base = { s: 4242, v: 1, st: 'orchestral', mo: 'triumphant', k: 2, sc: 'major', bpm: 96, du: 30, ins: ['brass', 'strings', 'drums', 'piano'] };
    const sig = c => JSON.stringify(E.compose(c).tracks), b = sig(base), out = {};
    for (const [k, v] of [['s', 4243], ['st', 'folk'], ['mo', 'solemn'], ['k', 5], ['sc', 'minor'], ['bpm', 130], ['du', 15], ['ins', ['brass', 'strings', 'piano']]]) out[k] = sig(Object.assign({}, base, { [k]: v })) !== b || (k === 'bpm' && E.compose(Object.assign({}, base, { bpm: 130 })).sec !== E.compose(base).sec);
    out.same = sig(base) === b; return out; });
  check(`${tag}: each setting changes the composition, and the same recipe gives the same notes`, Object.values(diffs).every(Boolean), diffs);

  /* a preview plays: the context runs, the playhead moves, the measure is lit; Stop stops it */
  await page.click('[data-an="set"][data-f="st"][data-v="orchestral"]');
  await page.click('#an-play');
  const playing = await until(() => G(() => { const P = window.EDICTUM_PROBE.AN(); return P.ANP.sess && P.ANP.ctx && P.ANP.ctx.state === 'running' && P.ANP.sess.pos() > 0.6; }), 8000);
  check(`${tag}: Preview plays (an AudioContext running, the position moving)`, !!playing);
  const ph = await G(() => ({ x: getComputedStyle(document.getElementById('an-ph')).transform, bh: !document.getElementById('an-bh').hidden, lit: document.querySelectorAll('#an-sc .an-tr.snd').length, btn: document.getElementById('an-play').textContent.trim(), t: document.querySelector('[data-anp-t="st"]').textContent }));
  check(`${tag}: the playhead moves, the measure is lit, the instruments sounding are lit`, ph.x !== 'none' && ph.bh && ph.lit > 0 && ph.btn === 'Stop' && /^0:0[1-9] \//.test(ph.t), ph);
  check(`${tag}: previewing commits nothing`, await G(() => window.__game.S.nation === window.__anRec));
  await page.screenshot({ path: path.join(OUT, `anthem-preview-${tag}.png`) });
  await page.click('#an-play');
  check(`${tag}: Stop stops it`, !!await until(() => G(() => !window.EDICTUM_PROBE.AN().ANP.sess && document.getElementById('an-play').textContent.trim() === 'Preview')));

  /* the Club's music: heard, not kept */
  await page.click('[data-an="set"][data-f="st"][data-v="waltz"]');
  const club = await G(() => ({ draft: document.querySelector('[data-an="draft"]').disabled, adopt: document.querySelector('[data-an="adopt"]').disabled, say: document.querySelector('.an-say').textContent, play: !document.getElementById('an-play').disabled }));
  check(`${tag}: a Club style can be heard but not saved or adopted outside the Club`, club.draft && club.adopt && /Chancery Club/.test(club.say) && club.play, club);
  await page.click('[data-an="undo"]');

  /* a draft */
  await page.click('[data-an="draft"]');
  const dr = await G(() => window.__game.S.nation.anthD);
  check(`${tag}: Save draft keeps it in the record`, Array.isArray(dr) && dr.length === 1 && dr[0].nm === 'Song of the Silver Hills' && dr[0].t > 0, dr);
  check(`${tag}: the draft is listed with a player`, await G(() => document.querySelectorAll('.an-drl .an-dr [data-anp="d0"]').length === 1));
  await page.click('[data-an="seed"]');
  await page.click('[data-an="close"]');
  check(`${tag}: closed with changes, the card says a draft is waiting on this device`, !!await until(() => G(() => /Draft waiting/.test((document.querySelector('.cz-stc-anthem .cz-stc-s') || {}).textContent || ''))));

  /* a reload: the saved draft is still there, and the work in progress comes back */
  await sleep(1500);
  await page.reload();
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.EDICTUM_PROBE.AN);
  check(`${tag}: the saved draft is still there after a reload`, await G(() => (window.__game.S.nation.anthD || []).length === 1 && window.__game.S.nation.anthD[0].nm === 'Song of the Silver Hills'));
  await go('customise', '#cz-studios .cz-stc-anthem');
  await page.click('#cz-studios .cz-stc-anthem');
  check(`${tag}: the work left unsaved comes back`, !!await until(() => G(() => { const P = window.EDICTUM_PROBE.AN(); return P.AN.on && P.AN.slot === 0 && P.anMusic(P.AN.d) !== P.anMusic(window.__game.S.nation.anthD[0]); })));
  await until(() => page.$('#an-sc .an-tr'));

  /* adopt */
  await page.click('[data-an="adopt"]');
  const an = await G(() => ({ a: window.__game.S.nation.anth, nm: window.__game.S.nation.anthem }));
  check(`${tag}: Adopt makes it the national anthem`, !!an.a && an.a.nm === 'Song of the Silver Hills' && an.a.at > 0 && an.nm === 'Song of the Silver Hills', an);
  check(`${tag}: the header shows it with the ADOPTED stamp and a waveform`, !!await until(() => G(() => /Song of the Silver Hills/.test(document.querySelector('.an-of .an-of-h').textContent) && !!document.querySelector('.an-of .an-stamp') && !!document.querySelector('.an-of .an-wave'))));
  check(`${tag}: Adopt is spent until something changes`, await G(() => document.querySelector('[data-an="adopt"]').disabled));
  await page.click('[data-anp="of"]');
  check(`${tag}: the official anthem plays from the header`, !!await until(() => G(() => { const P = window.EDICTUM_PROBE.AN(); return P.ANP.id === 'of' && P.ANP.sess && P.ANP.sess.pos() > 0.3; })));
  await page.click('[data-anp="of"]');
  check(`${tag}: and pauses where it was`, !!await until(() => G(() => { const P = window.EDICTUM_PROBE.AN(); return !P.ANP.sess && P.ANP.paused && P.ANP.paused.id === 'of' && P.ANP.paused.pos > 0.2; })));
  await page.screenshot({ path: path.join(OUT, `anthem-adopted-${tag}.png`) });
  await page.click('[data-an="close"]');

  /* the Overview */
  check(`${tag}: the Overview shows the anthem with a player`, !!await go('nation', '#an-card .an-cp'));
  const card = await G(() => { const c = document.querySelector('#an-card'); return { t: c.querySelector('.an-cp-nm').textContent, flag: !!c.querySelector('.an-cp-f svg'), date: /Adopted/.test(c.textContent), btn: !!c.querySelector('.an-pb') }; });
  check(`${tag}: its title, flag, adoption date and play button`, card.t === 'Song of the Silver Hills' && card.flag && card.date && card.btn, card);
  check(`${tag}: the card at the top names the anthem beside the way into the Studio`, await G(() => { const l = document.querySelector('.hero-an'); return !!l && /“Song of the Silver Hills”/.test(l.textContent) && /Anthem Studio/.test(l.querySelector('[data-an="open"]').textContent); }));
  check(`${tag}: nothing plays by itself on the page`, await G(() => !window.EDICTUM_PROBE.AN().ANP.sess));

  /* the Hall of Anthems, from the anthem's card: the nation's own anthem listed, heard, never stood for by itself */
  await page.click('#an-card [data-an="hall"]');
  check(`${tag}: the card opens the Hall of Anthems`, !!await until(() => page.$('dialog#an-hall[open] .an-hl')));
  const hall = await G(() => { const d = document.getElementById('an-hall'); return { h: d.querySelector('h2').textContent, me: d.querySelectorAll('.an-hl.me').length, yours: /Yours/.test(d.querySelector('.an-hl.me')?.textContent || ''), stand: d.querySelectorAll('.an-hl.me [data-ah="stand"]').length,
    n: d.querySelector('.an-hl.me .an-hl-n')?.textContent, say: d.querySelector('#an-hall-s').textContent, wide: d.scrollWidth > d.clientWidth + 1 }; });
  check(`${tag}: its own anthem, marked Yours, a count and no button to stand for itself; offline, nobody stands`, /The anthems of/.test(hall.h) && hall.me === 1 && hall.yours && hall.stand === 0 && hall.n === '0 standing' && /Only the nations of this region stand/.test(hall.say) && !hall.wide, hall);
  await page.click('#an-hall .an-hl.me [data-anp^="h:"]');
  check(`${tag}: it plays in the Hall`, !!await until(() => G(() => { const P = window.EDICTUM_PROBE.AN(); return /^h:/.test(P.ANP.id) && P.ANP.sess && P.ANP.sess.pos() > 0.3; })));
  await page.locator('#an-hall [data-ah-q]').fill('zzzz no such anthem');
  check(`${tag}: a search that finds nothing says so`, await G(() => /No anthem matches/.test(document.querySelector('#an-hll-w').textContent)));
  await page.locator('#an-hall [data-ah-q]').fill('');
  await page.click('#an-hall [data-ah="sort"][data-v="az"]');
  check(`${tag}: the order can be changed`, await G(() => document.querySelector('#an-hall [data-ah="sort"][data-v="az"]').getAttribute('aria-checked') === 'true'));
  await page.screenshot({ path: path.join(OUT, `anthem-hall-${tag}.png`) });
  await page.click('#an-hall [data-ah="close"]');
  check(`${tag}: closing the Hall stops its music`, !!await until(() => G(() => !document.getElementById('an-hall') && !window.EDICTUM_PROBE.AN().ANP.sess), 3000));
  await page.click('#an-card .an-pb');
  check(`${tag}: it plays from the Overview`, !!await until(() => G(() => { const P = window.EDICTUM_PROBE.AN(); return P.ANP.sess && /^n:/.test(P.ANP.id) && P.ANP.sess.pos() > 0.3; })));
  await page.evaluate(() => document.querySelector('#an-card').scrollIntoView({ block: 'center' }));
  await sleep(300);
  await (await page.$('#an-card')).screenshot({ path: path.join(OUT, `anthem-card-${tag}.png`) });
  await go('customise');
  check(`${tag}: leaving the page stops the music`, !!await until(() => G(() => !window.EDICTUM_PROBE.AN().ANP.sess), 3000));
  const ach = await G(() => { const P = window.EDICTUM_PROBE.AN(); return { primus: P.ach('an-primus'), harmony: P.ach('an-harmony'), voice: P.ach('an-voice'), maestro: P.ach('an-maestro') }; });
  check(`${tag}: Hymnus Primus and National Harmony are earned; Voice of the Nation and Maestro not yet`, ach.primus >= 1 && ach.harmony >= 1 && !(ach.voice >= 1) && !(ach.maestro >= 1), ach);

  /* a moved note is part of the anthem adopted */
  await go('customise', '#cz-studios .cz-stc-anthem');
  await page.click('#cz-studios .cz-stc-anthem');
  await until(() => page.$('#an-mel .an-mlane rect'));
  await page.focus('#an-mel'); await page.keyboard.press('Home'); await page.keyboard.press('ArrowDown');
  await page.click('[data-an="adopt"]');
  const mvA = await G(() => window.__game.S.nation.anth);
  check(`${tag}: a moved note is adopted with the anthem`, !!mvA && Array.isArray(mvA.mv) && mvA.mv.length === 1 && mvA.mv[0][1] === -1, mvA);
  await page.click('[data-an="close"]');
  check(`${tag}: the Overview plays the anthem as moved`, !!await go('nation', '#an-card .an-pb') && await G(() => { const P = window.EDICTUM_PROBE.AN(), a = P.anArr(P.anClean(window.__game.S.nation.anth)); return a.mel[0][3] === -1; }));

  check(`${tag}: no errors on the page`, errors.length === 0, errors);
  await ctx.close();
}

try {
  await run('light', { width: 1360, height: 900 }, 'desktop');
  await run('dark', { width: 390, height: 844 }, 'phone');
} finally { await browser.close(); server.close(); }
console.log(failed ? `\n${failed} check(s) failed` : '\nall anthem page checks passed');
process.exit(failed ? 1 : 0);
