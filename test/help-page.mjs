import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/* How to play, rebuilt (2026-11-20): chapters and folding sections, the guide's own search, links to a section (also
   before founding), "for you now", Still stuck?, the "?" beside a page's title, game words explained, /help <topic>
   cards, the admin's count of tickets per section, and every section saying something. Local mode, no emulators. */
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
/* the guide's own file (assets/lazy-help.<hash>.js): every time it is asked for; held back, or refused, on request */
const guide = { n: 0, hold: 0, refuse: false };
const server = http.createServer(async (q, r) => {
  let f = path.join(PUB, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(PUB)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
  if (/[\\/]lazy-help\./.test(f)) { guide.n++; if (guide.hold) await new Promise(ok => setTimeout(ok, guide.hold)); if (guide.refuse) { r.writeHead(503).end(); return; } }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${server.address().port}/`;

const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch();
let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
async function open(vp = { width: 1280, height: 900 }) {
  const ctx = await browser.newContext({ viewport: vp }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  return { ctx, page, errors };
}
const openSec = (page, k) => page.evaluate(k => { const b = document.querySelector(`[data-act="help-tg"][data-k="${k}"]`); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); }, k);

try {
  /* ── before founding: the founding page's How to play ── */
  {
    const { ctx, page, errors } = await open();
    await page.goto(BASE);
    await page.click('[data-act="found-help"]');
    await page.waitForSelector('.help .help-sec');
    const shape = await page.evaluate(() => ({
      ch: [...document.querySelectorAll('.help-ch-h')].map(h => h.textContent),
      first: [...document.querySelectorAll('.help-sec')].slice(0, 3).map(s => s.dataset.k),
      secs: document.querySelectorAll('.help-sec').length,
      open: document.querySelectorAll('.help-b:not([hidden])').length,
      sums: [...document.querySelectorAll('.help-sec')].every(s => (s.querySelector('.help-sum')?.textContent || '').trim().length > 10),
      toc: document.querySelectorAll('.help-toc-ch').length
    }));
    check('the guide is in chapters, each listed in the contents', shape.ch.length >= 10 && shape.toc === shape.ch.length && shape.ch[0] === 'Starting out', JSON.stringify(shape.ch));
    check('Getting started and Your first days come first, the tutorial after them', shape.first.join() === 'start,early-game,tut', shape.first.join());
    check('every section is folded to its title and one line', shape.open === 0 && shape.sums && shape.secs >= 70, JSON.stringify(shape));
    const empty = await page.evaluate(() => [...document.querySelectorAll('.help-sec')].filter(s => (s.querySelector('.help-b')?.textContent || '').replace(/Still stuck\?.*$/s, '').trim().length < 60).map(s => s.dataset.k));
    check('every section has something to say, the Bureau of Intelligence included', !empty.length, empty.join());
    const fresh = ['glossary', 'studios', 'borders', 'market', 'chat', 'board', 'events', 'achievements', 'museum', 'settings', 'stats', 'shop', 'invites'];
    const have = await page.evaluate(ks => ks.filter(k => document.getElementById('help-' + k)), fresh);
    check('the new sections are there', have.length === fresh.length, fresh.filter(k => !have.includes(k)).join());
    // a section opens and closes
    await page.click('[data-act="help-tg"][data-k="land"]');
    check('a section opens on its title', await page.evaluate(() => !document.getElementById('hb-land').hidden && document.querySelector('[data-act="help-tg"][data-k="land"]').getAttribute('aria-expanded') === 'true'));
    await page.click('[data-act="help-tg"][data-k="land"]');
    check('and folds again', await page.evaluate(() => document.getElementById('hb-land').hidden));
    // the contents open what they jump to
    await page.click('.help-toc a[href="#help-war"]');
    check('a contents link opens its section', await until(() => page.evaluate(() => !document.getElementById('hb-war').hidden)));
    // search
    await page.fill('#help-q', 'firewood');
    check('the guide’s search finds words inside sections', await until(() => page.evaluate(() => document.querySelectorAll('.help-hit').length > 0 && /firewood/i.test(document.querySelector('.help-hit').textContent))));
    await page.click('.help-hit');
    check('a hit opens its section with the word marked', await until(() => page.evaluate(() => { const m = document.querySelector('mark.hq-cur'); return !!m && /firewood/i.test(m.textContent) && !m.closest('.help-b').hidden; })));
    await page.fill('#help-q', 'zqxwv');
    check('a search with no hits says so', await until(() => page.evaluate(() => /Nothing in the guide matches/.test(document.querySelector('.help-res-n')?.textContent || ''))));
    check('a search with no hits offers the wiki, with the words asked for', await page.evaluate(() => {
      const a = document.querySelector('.help-res-n a');
      return !!a && a.href === 'https://edictum.fandom.com/wiki/Special:Search?query=zqxwv';
    }));
    const wiki = await page.evaluate(() => {
      const note = document.querySelector('.help-wiki-note a'), out = document.querySelectorAll('a[href^="https://edictum.fandom.com/"]');
      return {
        note: note ? note.href : '',
        issues: document.querySelector('#hb-issues .help-wiki')?.href || '',
        war: !!document.querySelector('#hb-war .help-wiki'),
        n: out.length,
        safe: [...out].every(a => a.target === '_blank' && /noopener/.test(a.rel))
      };
    });
    check('the contents point at the wiki', wiki.note === 'https://edictum.fandom.com/wiki/Edictum_Wiki', wiki.note);
    check('a section with a wiki page links to it, one without shows no link', wiki.issues === 'https://edictum.fandom.com/wiki/Edicts' && !wiki.war, JSON.stringify(wiki));
    check('every wiki link opens in a new tab and leaks no referrer', wiki.n > 4 && wiki.safe, JSON.stringify(wiki));
    await page.fill('#help-q', '');
    await page.screenshot({ path: path.join(OUT, 'help-founding.png') });
    check('no page errors before founding', !errors.length, errors.join(' | '));
    await ctx.close();
  }

  /* ── a link to a section, opened before founding ── */
  {
    const { ctx, page, errors } = await open({ width: 390, height: 844 });
    await page.goto(BASE + '#help/rivers');
    check('a link to a section opens How to play there, before founding', await until(() => page.evaluate(() => { const b = document.getElementById('hb-rivers'), h = document.getElementById('hh-rivers'); if (!b || b.hidden) return false; const r = h.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; }), 8000));
    await page.screenshot({ path: path.join(OUT, 'help-link-phone.png') });
    check('no page errors on the link', !errors.length, errors.join(' | '));
    await ctx.close();
  }

  /* ── the guide is a file of its own: nothing fetches it until it is opened, searched or asked for in a chat ── */
  {
    const { ctx, page, errors } = await open(), was = guide.n;
    await page.goto(BASE);
    await page.fill('#d-name', 'Lateguide');
    await page.click('#found-btn');
    await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view, null, { timeout: 30000 });
    const to = v => page.evaluate(v => { location.hash = '#' + v; }, v).then(() => until(() => page.evaluate(v => window.__game.S.view === v, v)));
    await to('trade');
    const q = await until(() => page.evaluate(() => document.querySelector('#main header.vh > .hlp-q')?.title || ''));
    check('the ? names its section before the guide is in', q === 'How to play: Resources and trade', q);
    await to('shop');
    const q2 = await until(() => page.evaluate(() => document.querySelector('#main header.vh > .hlp-q')?.title || ''));
    check('a section from another part of the guide too', !q2 || q2 === 'How to play: The Shop and the Chancery Club', q2);
    await sleep(300);
    check('no page but the guide\'s own fetches it', guide.n === was, String(guide.n - was));
    // a jump made while the file is on its way
    await to('trade'); await until(() => page.$('.hlp-q'));
    guide.hold = 1200; await page.click('.hlp-q');
    check('opened, the page says it is loading', await until(() => page.evaluate(() => window.__game.S.view === 'help' && /How to play/.test(document.querySelector('#main h1').textContent) && /Loading/.test(document.querySelector('.help .lz-wait')?.textContent || ''))));
    await page.screenshot({ path: path.join(OUT, 'help-loading.png') });
    check('then the section asked for opens, with the reader taken to it', await until(() => page.evaluate(() => { const b = document.getElementById('hb-trade'), h = document.getElementById('hh-trade'); return !!b && !b.hidden && document.activeElement === h && Math.abs(h.getBoundingClientRect().top) < innerHeight; })), await page.evaluate(() => document.activeElement?.id));
    check('one download', guide.n === was + 1, String(guide.n - was));
    await to('trade'); await page.click('.hlp-q');
    check('and none the next time', await until(() => page.evaluate(() => window.__game.S.view === 'help' && document.activeElement?.id === 'hh-trade')) && guide.n === was + 1);
    // the game's search, on a page opened anew
    await to('trade'); guide.hold = 0; await page.reload();
    await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view === 'trade');
    guide.hold = 2500; const n1 = guide.n;
    await page.keyboard.press('Control+k'); await page.waitForSelector('#qj-in'); await page.fill('#qj-in', 'firewood');
    const list = () => page.evaluate(() => [...document.querySelectorAll('#qj-list .qj-o')].map(o => o.dataset.v).filter(v => /^help/.test(v)));
    const none = await list();
    check('the search has nothing of the guide yet', none.length === 0, JSON.stringify([none, guide.n - n1]));
    check('and lists it by itself once it is in', !!await until(async () => (await list()).some(v => /^helpq:/.test(v))) && guide.n === n1 + 1);
    await page.keyboard.press('Escape');
    check('no page errors', !errors.length, errors.join(' | '));
    /* the game's other links to a section, pressed before the guide is in: the Government page's and the tutorial cards' */
    for (const [what, data, id] of [['How leadership buildings work', { act: 'ldr-help' }, 'help-leadbld'], ['the tutorial card\'s link', { act: 'tut-go', v: 'help', to: 'help-tut' }, 'help-tut']]) for (const ms of [0, 1500]) {
      guide.hold = 0; await to('trade'); await page.reload();
      await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view === 'trade');
      guide.hold = ms; const n2 = guide.n;
      await page.evaluate(d => { const b = document.createElement('button'); Object.assign(b.dataset, d); document.body.appendChild(b); b.click(); b.remove(); }, data);
      const at = () => page.evaluate(id => { const t = document.getElementById(id); return t ? { top: Math.round(t.getBoundingClientRect().top), y: Math.round(scrollY), h: innerHeight } : null; }, id);
      check(`${what} takes the reader to its section, ${ms ? 'the guide on its way' : 'the guide quick'}`, await until(async () => { const a = await at(); return !!a && a.y > 0 && a.top > -60 && a.top < a.h * 0.7; }) && guide.n === n2 + 1, JSON.stringify([await at(), guide.n - n2]));
    }
    await to('trade');
    // a failed download
    guide.hold = 0; guide.refuse = true; await page.reload();
    await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view === 'trade');
    await until(() => page.$('.hlp-q')); await page.click('.hlp-q');
    check('a failed download says so, with a way to try again', !!await until(() => page.$('.help .lz-bad [data-act="lz-retry"]')));
    guide.refuse = false; await page.click('.help .lz-bad [data-act="lz-retry"]');
    check('and trying again opens the section asked for', await until(() => page.evaluate(() => !!document.getElementById('hb-trade') && !document.getElementById('hb-trade').hidden && document.activeElement?.id === 'hh-trade')));
    // the guide opened from "Compare account types" before founding
    const two = await open(); await two.page.goto(BASE); await two.page.waitForSelector('#d-name'); guide.hold = 500;
    const link = await two.page.$('[data-act="account-compare"]');
    if (link) { await link.evaluate(b => b.click()); check('Compare account types opens its section before founding', await until(() => two.page.evaluate(() => !!document.getElementById('hb-account-types') && !document.getElementById('hb-account-types').hidden))); }
    guide.hold = 0; await two.ctx.close(); await ctx.close();
  }

  /* ── with a nation ── */
  {
    const { ctx, page, errors } = await open();
    await page.goto(BASE);
    await page.fill('#d-name', 'Helpmark');
    await page.click('#found-btn');
    await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view, null, { timeout: 30000 });
    await page.evaluate(() => { location.hash = '#help'; });
    await until(() => page.evaluate(() => window.__game.S.view === 'help' && !!document.querySelector('.help-sec')));
    await openSec(page, 'pop');
    const you = await until(() => page.evaluate(() => document.querySelector('#hb-pop .help-you')?.textContent || ''));
    check('Population shows the reader’s own figures', /For Helpmark now/.test(you) && /People/.test(you) && /Growth/.test(you), you);
    await openSec(page, 'trade');
    const tr = await page.evaluate(() => document.querySelector('#hb-trade .help-you')?.textContent || '');
    check('Resources and trade shows the stockpile, each resource of its cap', /Food/.test(tr) && /of \d/.test(tr) && /a day/.test(tr), tr);
    await page.reload();
    await until(() => page.evaluate(() => window.__game && window.__game.S.view === 'help' && !!document.querySelector('.help-sec')));
    check('open sections stay open on this device', await until(() => page.evaluate(() => !document.getElementById('hb-pop').hidden && !document.getElementById('hb-trade').hidden && document.getElementById('hb-war').hidden)));
    // the page drawn again (a save) keeps it as it was
    await page.evaluate(() => { window.__game.render(); window.__game.render(); });
    check('a redraw keeps open sections open and nothing doubled', await page.evaluate(() => !document.getElementById('hb-pop').hidden && document.querySelectorAll('#hb-pop .help-you').length === 1 && window.__game.RPATCH.err === 0), JSON.stringify(await page.evaluate(() => ({ err: window.__game.RPATCH.err }))));
    // game words
    await openSec(page, 'issues');
    const gl = await until(() => page.evaluate(() => document.querySelectorAll('#hb-issues .gl').length));
    check('game words are marked in an open section', gl > 0, String(gl));
    await page.evaluate(() => document.querySelector('#hb-issues .gl').focus());
    const pop = await until(() => page.evaluate(() => { const p = document.getElementById('gl-pop'); return p && !p.hidden ? p.textContent : ''; }));
    check('focusing a game word explains it, with a link into the guide', /How to play|Read:/.test(pop) && pop.length > 40, pop);
    await page.keyboard.press('Escape');
    check('Escape puts the explanation away', await page.evaluate(() => document.getElementById('gl-pop').hidden));
    await page.evaluate(() => window.__game.render());
    check('a redraw marks each word once, not twice', await page.evaluate(() => { const s = [...document.querySelectorAll('#hb-issues .gl')].map(x => x.dataset.g); return s.length === new Set(s).size && !document.querySelector('.gl .gl'); }));
    // Still stuck?
    await page.click('#hb-issues [data-act="help-stuck"]');
    check('Still stuck? offers someone to ask (by email in local mode)', await page.evaluate(() => { const b = document.getElementById('hst-issues'); return !b.hidden && /@/.test(b.textContent); }));
    check('Still stuck? also sends the reader to the wiki page for that section', await page.evaluate(() => {
      const a = document.querySelector('#hst-issues a[href^="https://edictum.fandom.com/"]');
      return !!a && a.href === 'https://edictum.fandom.com/wiki/Edicts';
    }));
    // copy link
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    await page.click('#hb-issues [data-act="help-link"]');
    const clip = await until(() => page.evaluate(() => navigator.clipboard.readText().catch(() => '')));
    check('Copy link copies a link to the section', /#help\/issues$/.test(clip || '') || await page.evaluate(() => /#help\/issues/.test(document.getElementById('toast')?.textContent || '')), clip);
    // open all, close all
    await page.click('[data-act="help-all"][data-v="1"]');
    check('Open all opens every section', await until(() => page.evaluate(() => !document.querySelector('.help-b[hidden]'))));
    await page.click('[data-act="help-all"][data-v="0"]');
    check('Close all folds them all', await until(() => page.evaluate(() => !document.querySelector('.help-b:not([hidden])'))));
    await page.screenshot({ path: path.join(OUT, 'help-nation.png') });
    // the "?" beside a page's title
    await page.evaluate(() => { location.hash = '#trade'; });
    await until(() => page.evaluate(() => window.__game.S.view === 'trade'));
    check('a page has a ? beside its title, outside the title itself', await until(() => page.evaluate(() => !!document.querySelector('#main header.vh > .hlp-q[data-k="trade"]') && !document.querySelector('#main h1 .hlp-q') && !/\?/.test(document.querySelector('#main header.vh > h1').textContent))));
    await page.evaluate(() => window.__game.render());
    check('only one, after the page is drawn again', await page.evaluate(() => document.querySelectorAll('.hlp-q').length === 1 && window.__game.RPATCH.err === 0));
    // a page with its own settings gear (the map): the ? sits beside it, and both can be clicked
    await page.evaluate(() => { location.hash = '#map'; });
    await until(() => page.evaluate(() => window.__game.S.view === 'map' && !!document.querySelector('#main header.vh > .hlp-q')));
    const pair = await page.evaluate(() => { const q = document.querySelector('#main header.vh > .hlp-q')?.getBoundingClientRect(), g = document.querySelector('#main header.vh > .sg-gear')?.getBoundingClientRect(); if (!q || !g) return { q: !!q, g: !!g }; const hit = (r) => document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { apart: q.right <= g.left, gearHit: hit(g)?.closest('.sg-gear') != null, qHit: hit(q)?.closest('.hlp-q') != null }; });
    check('beside a page’s settings gear the ? leaves the gear clickable', pair.apart && pair.gearHit && pair.qHit, JSON.stringify(pair));
    await page.evaluate(() => { location.hash = '#trade'; });
    await until(() => page.evaluate(() => window.__game.S.view === 'trade' && !!document.querySelector('#main header.vh > .hlp-q')));
    await page.click('.hlp-q');
    check('the ? opens How to play at that page’s section', await until(() => page.evaluate(() => window.__game.S.view === 'help' && !document.getElementById('hb-trade').hidden && document.activeElement && document.activeElement.id === 'hh-trade')));
    // a story keeps its words to itself: "a mental health crisis" is no edict with a clock (VIT-61E6A)
    const desk = (id, more) => page.evaluate(([id, more]) => {
      const G = window.__game, S = G.S, n = G.clone(S.nation);
      n.inbox = [{ id, at: Date.now(), ...more }]; G.commit(n); S.view = 'issues'; S.result = null; S.openIssue = id; G.render();
    }, [id, more || {}]);
    const marks = () => page.evaluate(() => ({ story: [...document.querySelectorAll('.paper.edict .issue-q,.paper.edict .opt-b>p:not([class])')].map(p => p.textContent).join(' '), inStory: document.querySelectorAll('.issue-q .gl,.opt-b>p:not([class]) .gl').length, all: [...document.querySelectorAll('.paper.edict .gl')].map(g => g.textContent.toLowerCase()) }));
    await desk('rx-crisis-teams');
    const st = await until(async () => { const m = await marks(); return /mental health crisis/.test(m.story) && m; }, 15000);
    check('an edict about a mental health crisis is not marked as the game’s Crisis', !!st && /crisis training/.test(st.story) && st.inStory === 0 && !st.all.includes('crisis'), JSON.stringify(st && st.all));
    check('the veto under the same edict still explains itself', !!st && st.all.includes('veto'), JSON.stringify(st && st.all));
    await page.screenshot({ path: path.join(OUT, 'help-story-edict.png') });
    // what a captured city's answers do to its people is a line of text, in one piece (VIT-GYTHR: it was drawn as the
    // passport's round button, and the marked "loyalty", a minister's in the glossary, cut it into three columns)
    await desk('cc-mayor');
    const note = await until(() => page.evaluate(() => {
      const p = [...document.querySelectorAll('.paper.edict .people-note')].find(e => /loyalty starts near 35/.test(e.textContent));if (!p) return null;
      const c = getComputedStyle(p);return { text: p.textContent, display: c.display, border: c.borderTopWidth, radius: c.borderTopLeftRadius, kids: p.childElementCount, gap: Math.round(p.getBoundingClientRect().top - p.previousElementSibling.getBoundingClientRect().bottom), notes: document.querySelectorAll('.paper.edict .people-note').length };
    }), 15000);
    check('a captured city’s note is a plain line of text, in one piece, clear of the motion above it', !!note && note.display === 'block' && note.border === '0px' && note.radius === '0px' && note.kids === 0 && note.notes >= 4 && note.gap >= 6, JSON.stringify(note));
    await page.screenshot({ path: path.join(OUT, 'help-people-note.png') });
    await desk('crs-glacier-lake', { cr: 1 });
    const cr = await until(async () => { const m = await marks(); return m.all.includes('crisis') && m; });
    check('a real crisis still has the word explained, in the game’s own line', !!cr && cr.inStory === 0, JSON.stringify(await marks()));
    await page.evaluate(() => {
      const G = window.__game, S = G.S, n = G.clone(S.nation);
      n.inbox = []; n.answered = [{ id: 'rx-crisis-teams', o: 1, t: Date.now(), fx: 'every police officer has done a week’s course in crisis talking' }]; G.commit(n); S.openIssue = null; S.view = 'nation'; G.render();
    });
    const nat = sel => until(() => page.evaluate(sel => { const e = document.querySelector(sel); return e && /crisis talking/.test(e.textContent) && { gl: [...document.querySelectorAll('#main .gl')].map(g => g.textContent.toLowerCase()) }; }, sel));
    const over = await nat('.overview');
    check('nor is its ruling, in the nation’s Overview or anywhere beside it', !!over && !over.gl.includes('crisis'), JSON.stringify(over));
    await page.click('[data-act="nv-tab"][data-v="laws"]');
    const law = await nat('.legis');
    check('nor under Recent legislation', !!law && !law.gl.includes('crisis'), JSON.stringify(law));
    await page.evaluate(() => { location.hash = '#region'; });
    const hap = await until(() => page.evaluate(() => { const S = window.__game.S; if (S.view !== 'region') return null; const h = [...document.querySelectorAll('.haps li')].find(l => /crisis talking/.test(l.textContent)); return h && { gl: h.querySelectorAll('.gl').length, t: h.textContent }; }));
    check('nor in the region’s Happenings', !!hap && hap.gl === 0 && /, every police officer has done a week’s course in crisis talking\.$/.test(hap.t), JSON.stringify(hap));
    // game words on another page, and Settings turning them off (the switch lives in Accessibility)
    await page.evaluate(() => { location.hash = '#settings/access'; });
    await until(() => page.evaluate(() => window.__game.S.view === 'settings' && !!document.querySelector('[data-act="sg-gloss"]')));
    check('Settings › Accessibility has the game-words switch, on', await page.evaluate(() => document.querySelector('[data-act="sg-gloss"]').checked));
    await page.click('[data-act="sg-gloss"]');
    await page.evaluate(() => { location.hash = '#help'; });
    await until(() => page.evaluate(() => window.__game.S.view === 'help'));
    await openSec(page, 'issues');
    await sleep(200);
    check('turned off, no word is marked', await page.evaluate(() => !document.querySelector('.gl')));
    // the game's search finds the guide's words
    const qj = await page.evaluate(() => window.__game.UXP2().qjItems('firewood').filter(x => x.g === 'How to play').map(x => x.v));
    check('the game’s search finds a word inside the guide', qj.some(v => /^helpq:/.test(v)), JSON.stringify(qj));
    // /help <topic> and its card
    const cmd = await page.evaluate(() => { const H = window.__game.HELPX(); return { war: H.rgcCmd('/help war'), mandate: H.rgcCmd('/help mandate'), none: H.rgcCmd('/help zqxwv'), bare: H.rgcCmd('/help'), card: H.rgcCardHTML(H.rgcCardOf({ k: 'help', s: 'war' }), {}, 'X'), bad: H.rgcCardOf({ k: 'help', s: 'War!' }) }; });
    check('/help war posts a card for the War section', cmd.war?.cd?.k === 'help' && cmd.war.cd.s === 'war', JSON.stringify(cmd.war));
    check('/help with a game word finds the section that explains it', cmd.mandate?.cd?.s === 'cab', JSON.stringify(cmd.mandate));
    check('/help with nothing to find says so, and /help alone still lists the commands', /No part of How to play/.test(cmd.none?.err || '') && /\/help <topic>/.test(cmd.bare?.err || ''), JSON.stringify([cmd.none, cmd.bare]));
    check('the card links to the section, and a bad card is dropped', /data-act="help-open" data-k="war"/.test(cmd.card) && cmd.bad === null, cmd.card);
    // the admin's Help queries page names the section
    const adm = await page.evaluate(() => { const H = window.__game.HELPX(); return { chip: H.admhHs({ hs: 'war' }), none: H.admhHs({}), count: H.admhHsCount({ open: [{ hs: 'war' }, { hs: 'war' }, { hs: 'land' }, {}], closed: [{ hs: 'land' }] }) }; });
    check('the admin page labels a ticket with its section and counts them', /How to play: War/.test(adm.chip) && adm.none === '' && /War 2 · Land 2|Land 2 · War 2/.test(adm.count), JSON.stringify(adm));
    check('no page errors with a nation', !errors.length, errors.join(' | '));
    await ctx.close();
  }

  /* ── a phone ── */
  {
    const { ctx, page, errors } = await open({ width: 390, height: 844 });
    await page.goto(BASE);
    await page.fill('#d-name', 'Pocketmark');
    await page.click('#found-btn');
    await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view, null, { timeout: 30000 });
    await page.evaluate(() => { location.hash = '#help/pop'; });
    await until(() => page.evaluate(() => window.__game.S.view === 'help' && !!document.getElementById('hb-pop') && !document.getElementById('hb-pop').hidden));
    const wide = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, vw: innerWidth }));
    check('nothing runs off a phone screen', wide.sw <= wide.vw + 1, JSON.stringify(wide));
    await page.screenshot({ path: path.join(OUT, 'help-phone.png') });
    check('no page errors on a phone', !errors.length, errors.join(' | '));
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
