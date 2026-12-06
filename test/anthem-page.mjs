// The Anthem Studio (game/edictum.html, "the Anthem Studio"; the composer src/anthem.js): the Studio card locked in
// Customise until the Ministry of Culture's edict The Sound of a Nation; the edict, in royal blue, after the fifteenth decision;
// any answer opens the Studio over the page in that answer's style; the composer fetched only then; the sequencer drawn from the real notes; a preview
// that plays (an AudioContext running, the playhead moving, the measure lit) and stops; settings, Randomise, Randomise
// all and Reset changing the music but writing nothing; the Club's styles heard but not kept outside the Club; a draft
// saved and still there after a reload; the anthem adopted, on the Overview with a player, and played from there; the
// player stopped when its page is left. On a desktop (light) and a phone (dark). Screenshots go to test/out/.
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
  const G = f => page.evaluate(f);
  const go = async (v, sel) => { await page.evaluate(v => { const S = window.__game.S; S.result = null; S.openIssue = null; S.notifOpen = false; S.view = v; location.hash = '#' + v; window.__game.render(); }, v); return sel ? until(() => page.$(sel)) : true; };
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);

  /* before the edict: the card is locked, and the composer is not fetched */
  check(`${tag}: Customise shows the Anthem Studio among the Studios, locked`, !!await go('customise', '#cz-studios .cz-stc-anthem.lk'));
  check(`${tag}: it says an edict opens it`, await G(() => /edict/i.test(document.querySelector('.cz-stc-anthem .cz-stc-s').textContent)));
  check(`${tag}: nothing of the composer is fetched before the Studio opens`, fetched.length === 0 && await G(() => !window.EdictumAnthem), fetched);
  check(`${tag}: the Overview tells of the anthem to come`, !!await go('nation', '#an-card.an-card-w'));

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
  const st = await G(() => { const P = window.EDICTUM_PROBE.AN(), d = P.AN.d; return { d: JSON.parse(JSON.stringify(d)), rows: [...document.querySelectorAll('#an-sc .an-tr')].map(r => r.dataset.i), marks: document.querySelectorAll('#an-sc .an-lane rect').length,
    notes: Object.values(P.anArr(P.anClean(d)).tracks).reduce((s, t) => s + t.length, 0), styles: document.querySelectorAll('[data-an="set"][data-f="st"]').length, moods: document.querySelectorAll('[data-an="set"][data-f="mo"]').length,
    keys: document.querySelectorAll('[data-an-in="k"] option').length, ins: document.querySelectorAll('[data-an-ins]').length, wave: document.querySelectorAll('#an-st .an-wave rect').length }; });
  check(`${tag}: a lane for each instrument chosen`, JSON.stringify(st.rows) === JSON.stringify(st.d.ins), st);
  check(`${tag}: the sequencer draws every note of the arrangement`, st.marks === st.notes && st.notes > 40, st);
  check(`${tag}: all the settings are there: 11 styles, 8 atmospheres, 12 keys, 12 instruments, a waveform`, st.styles === 11 && st.moods === 8 && st.keys === 12 && st.ins === 12 && st.wave > 0, st);
  check(`${tag}: no sideways scrolling in the Studio`, !await wide() && await G(() => { const m = document.querySelector('#an-st .an-main'); return m.scrollWidth <= m.clientWidth + 1; }));
  await page.screenshot({ path: path.join(OUT, `anthem-studio-${tag}.png`) });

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
  await page.click('#an-card .an-pb');
  check(`${tag}: it plays from the Overview`, !!await until(() => G(() => { const P = window.EDICTUM_PROBE.AN(); return P.ANP.sess && /^n:/.test(P.ANP.id) && P.ANP.sess.pos() > 0.3; })));
  await page.evaluate(() => document.querySelector('#an-card').scrollIntoView({ block: 'center' }));
  await sleep(300);
  await (await page.$('#an-card')).screenshot({ path: path.join(OUT, `anthem-card-${tag}.png`) });
  await go('customise');
  check(`${tag}: leaving the page stops the music`, !!await until(() => G(() => !window.EDICTUM_PROBE.AN().ANP.sess), 3000));
  const ach = await G(() => { const P = window.EDICTUM_PROBE.AN(); return { primus: P.ach('an-primus'), harmony: P.ach('an-harmony'), voice: P.ach('an-voice'), maestro: P.ach('an-maestro') }; });
  check(`${tag}: Hymnus Primus and National Harmony are earned; Voice of the Nation and Maestro not yet`, ach.primus >= 1 && ach.harmony >= 1 && !(ach.voice >= 1) && !(ach.maestro >= 1), ach);

  check(`${tag}: no errors on the page`, errors.length === 0, errors);
  await ctx.close();
}

try {
  await run('light', { width: 1360, height: 900 }, 'desktop');
  await run('dark', { width: 390, height: 844 }, 'phone');
} finally { await browser.close(); server.close(); }
console.log(failed ? `\n${failed} check(s) failed` : '\nall anthem page checks passed');
process.exit(failed ? 1 : 0);
