import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/* How to play (docs/help.md): a front page with a picture for every chapter, a page for every topic, technology and
   building, a search that takes questions, checks that look at the nation, the "?" that opens a panel beside a page, the
   whole guide on one page at #help/all, links to a page (also before founding), game words explained, /help and /tech
   cards, the admin's count of tickets per topic, and no topic without words or without a chapter. Local mode, no
   emulators. Its four parts run side by side, each with its own copy of the site. */
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
/* the guide's own file (assets/lazy-help.<hash>.js): every time it is asked for; held back, or refused, on request */
async function site() {
  const guide = { n: 0, hold: 0, refuse: false };
  const server = http.createServer(async (q, r) => {
    let f = path.join(PUB, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (!f.startsWith(PUB)) { r.writeHead(403).end(); return; }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
    if (/[\\/]lazy-help\./.test(f)) { guide.n++; if (guide.hold) await new Promise(ok => setTimeout(ok, guide.hold)); if (guide.refuse) { r.writeHead(503).end(); return; } }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise(res => server.listen(0, '127.0.0.1', res)); server.unref();
  return { guide, BASE: `http://127.0.0.1:${server.address().port}/` };
}

const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch();
let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
async function open(vp = { width: 1280, height: 900 }, dark) {
  const ctx = await browser.newContext({ viewport: vp, colorScheme: dark ? 'dark' : 'light' }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  return { ctx, page, errors };
}
const found = async (page, BASE, nm) => { await page.goto(BASE); await page.fill('#d-name', nm); await page.click('#found-btn'); await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view, null, { timeout: 30000 }); };
/* a page of the guide, by its address; its title when it is there */
const show = async (page, k) => { await page.evaluate(k => { location.hash = '#help' + (k ? '/' + k : ''); }, k); return until(() => page.evaluate(k => window.__game.S.view === 'help' && (k && k !== 'all' ? document.getElementById('hh-' + k)?.textContent.trim() : document.querySelector(k ? '.hp-one .help-sec' : '.hp-front')?.className) || '', k)); };
const ask = async (page, q) => { await page.fill('#help-q', q); return until(() => page.evaluate(q => document.querySelector('#help-res h1')?.textContent === `“${q}”` && { all: [...document.querySelectorAll('.hp-res .hp-rl a')].map(a => a.getAttribute('href').slice(6)), heads: [...document.querySelectorAll('.hp-res h2')].map(h => h.textContent), say: document.querySelector('.hp-res [role="status"]').textContent }, q)); };

const PARTS = {
  /* ── before founding: the founding page's How to play ── */
  async founding() {
    const { BASE } = await site(), { ctx, page, errors } = await open();
    await page.goto(BASE);
    await page.click('[data-act="found-help"]');
    await page.waitForSelector('.hp-front');
    const shape = await page.evaluate(() => ({ ch: [...document.querySelectorAll('.hp-tiles a')].map(a => [a.querySelector('b').textContent, a.getAttribute('href').slice(9), !!a.querySelector('.hp-th img')]), big: [...document.querySelectorAll('.hp-big a')].map(a => a.getAttribute('href').slice(6)), last: document.querySelector('.hp-front').lastElementChild.id || document.querySelector('.hp-front').lastElementChild.className }));
    check('the front page has a tile with a picture for every chapter', shape.ch.length >= 14 && shape.ch[0][0] === 'Starting out' && shape.ch.every(c => c[2]), JSON.stringify(shape.ch));
    check('and for the research tree, the buildings, the checks and what is new', shape.big.join() === 'research-tree,buildings,why,new', shape.big.join());
    check('no topic is left without a chapter (add it to HELP_CH)', !shape.ch.some(c => c[1] === 'more'), 'there is a chapter More');
    check('before founding nothing is said about a nation', await page.evaluate(() => !document.querySelector('.hp-now')));
    // every picture the guide has is there, and loads
    const pics = await page.evaluate(async () => { const P = window.__game.HELPX().HELP_PICS, bad = []; for (const k of Object.keys(P)) for (const t of ['light', 'dark']) { const i = new Image(); i.src = `/help/${k}-${t}.webp`; try { await i.decode(); } catch (e) { bad.push(k + '-' + t); continue; } if (Math.abs(i.width / i.height * P[k].h / P[k].w - 1) > .02) bad.push(k + '-' + t + ' has another shape'); } return { n: Object.keys(P).length, bad }; });
    check('every picture of the guide loads, in the shape the page keeps for it', pics.n >= 30 && !pics.bad.length, JSON.stringify(pics));
    // a page for every topic, each with words and a chapter
    const walk = await page.evaluate(async () => {
      const wait = async f => { for (let i = 0; i < 100; i++) { const v = f(); if (v) return v; await new Promise(r => setTimeout(r, 20)); } return null; }, chs = [...document.querySelectorAll('.hp-tiles a')].map(a => a.getAttribute('href').slice(6)), seen = [], bad = [], links = new Set();
      for (const c of chs) {
        location.hash = '#help/' + c; if (!await wait(() => document.getElementById('hh-' + c))) { bad.push(c + ': no page'); continue; }
        const keys = [...document.querySelectorAll('.hp-cards a')].map(a => a.getAttribute('href').slice(6));
        for (const k of keys) {
          location.hash = '#help/' + k; const h = await wait(() => document.getElementById('hh-' + k)); if (!h) { bad.push(k + ': no page'); continue; } seen.push(k);
          const m = document.getElementById('hp-main'), b = [...m.querySelectorAll('.help-b')];
          if (b.some(x => x.textContent.trim().length < 60) || m.textContent.length < 250) bad.push(k + ': hardly a word');
          if (m.querySelectorAll('h1').length !== 1) bad.push(k + ': not one title');
          if (!document.querySelector('.hp-side li.on .hp-ch-a')) bad.push(k + ': its chapter is not open in the menu');
          if (b.length && !m.querySelector('.hp-short li')) bad.push(k + ': no In short');
          for (const a of m.querySelectorAll('a[href^="#help/"]')) links.add(k + ' ' + a.getAttribute('href').slice(6));
          const ids = [...document.querySelectorAll('#main [id]')].map(e => e.id), two = ids.filter((x, i) => ids.indexOf(x) !== i); if (two.length) bad.push(k + ': an id twice: ' + two.join());
          if (document.documentElement.scrollWidth > innerWidth + 1) bad.push(k + ': runs off the page');
        }
      }
      const H = window.__game.HELPX(), is = new Set([...seen, ...chs, ...Object.keys(H.HELP_IN), ...Object.keys(H.HELP_PG), ...H.RS.map(r => r.id), ...H.hbdKeys().map(k => 'b-' + k), ...H.HWY_LIST.map(x => 'why-' + x.k), 'all']);
      for (const l of links) if (!is.has(l.split(' ')[1])) bad.push('a link to nothing: ' + l);
      return { seen, bad };
    });
    check('every topic has a page, in a chapter, with its words and In short', walk.seen.length >= 75 && !walk.bad.length, JSON.stringify([walk.seen.length, walk.bad]));
    check('the merged and the cut topics are where they belong', ['city-build', 'city-upgrades', 'war-sieges', 'war-peace', 'wonders', 'rails'].every(k => walk.seen.includes(k)) && !['lighthouse', 'airskies', 'numbers'].some(k => walk.seen.includes(k)), walk.seen.join());
    await show(page, 'lighthouse');
    check('the old address of a merged topic opens it on the page it is on', await until(() => page.evaluate(() => { const h = document.getElementById('hh-lighthouse'); return !!h && document.activeElement === h && /wonders/i.test(document.querySelector('#hp-main h1').textContent); })));
    await page.evaluate(() => { location.hash = '#help/no-such-page'; });
    check('an address that is not in the guide says so', await until(() => page.evaluate(() => /not in the guide/.test(document.querySelector('#hp-main h1')?.textContent || ''))));
    // search
    await show(page, '');
    let r = await ask(page, 'how do i get more land');
    check('a question finds the topic that answers it', r && r.all.includes('land') && r.all.indexOf('land') < 4, JSON.stringify(r));
    r = await ask(page, 'steam power');
    check('a technology is found by its name', r && r.heads.includes('Technologies') && r.all.some(k => /^g-|^t-|^w-/.test(k)), JSON.stringify(r));
    r = await ask(page, 'hospital');
    check('a building by its name, first', r && r.all[0] === 'b-hospital', JSON.stringify(r));
    r = await ask(page, 'firewood');
    check('and a word inside a topic', r && r.all.length > 0 && await page.evaluate(() => [...document.querySelectorAll('.hp-rl mark')].some(m => /firewood/i.test(m.textContent))), JSON.stringify(r));
    await page.click('.hp-rl a[href="#help/trade"]');
    check('a result opens its page with the word marked', await until(() => page.evaluate(() => !document.querySelector('.hp-res') && [...document.querySelectorAll('#hp-main mark')].some(m => /firewood/i.test(m.textContent)))));
    await show(page, ''); r = await ask(page, 'zqxwv');
    check('a search with no hits says so, and offers the wiki with the words asked for', r && /Nothing in the guide answers/.test(r.say) && await page.evaluate(() => [...document.querySelectorAll('.hp-res a')].some(a => a.href === 'https://edictum.fandom.com/wiki/Special:Search?query=zqxwv')), JSON.stringify(r));
    await page.fill('#help-q', '');
    check('an empty search is the front page again', await until(() => page.$('.hp-front')));
    const wiki = { front: await page.evaluate(() => document.querySelector('.hp-more a[href^="https://edictum.fandom.com/"]')?.href) }; await show(page, 'issues');
    wiki.issues = await page.evaluate(() => document.querySelector('.help-foot .help-wiki')?.href); wiki.safe = await page.evaluate(() => [...document.querySelectorAll('a[href^="https://edictum.fandom.com/"]')].every(a => a.target === '_blank' && /noopener/.test(a.rel))); await show(page, 'war'); wiki.war = await page.evaluate(() => !!document.querySelector('.help-foot .help-wiki'));
    check('the front page and a topic that has one link to the players’ wiki, in a new tab', wiki.front === 'https://edictum.fandom.com/wiki/Edictum_Wiki' && wiki.issues === 'https://edictum.fandom.com/wiki/Edicts' && !wiki.war && wiki.safe, JSON.stringify(wiki));
    // the checks before there is a nation to look at
    await show(page, 'why-claim');
    check('a check asks for a nation first', await page.evaluate(() => /Found a nation first/.test(document.getElementById('hp-main').textContent)));
    check('no page errors before founding', !errors.length, errors.join(' | '));
    // the whole guide on one page
    await show(page, 'all');
    const all = await page.evaluate(() => ({ ch: [...document.querySelectorAll('.help-ch-h')].map(h => h.textContent), first: [...document.querySelectorAll('.help-sec')].slice(0, 3).map(s => s.dataset.k), secs: document.querySelectorAll('.help-sec').length, open: document.querySelectorAll('.help-b:not([hidden])').length, sums: [...document.querySelectorAll('.help-sec')].every(s => (s.querySelector('.help-sum')?.textContent || '').trim().length > 10), empty: [...document.querySelectorAll('.help-sec')].filter(s => (s.querySelector('.help-b')?.textContent || '').replace(/Still stuck\?.*$/s, '').trim().length < 60).map(s => s.dataset.k) }));
    check('the whole guide on one page: every topic in its chapter, folded to its title and a line', all.ch.length >= 14 && all.ch[0] === 'Starting out' && all.first.join() === 'start,early-game,tut' && all.secs >= 110 && all.open === 0 && all.sums && !all.empty.length, JSON.stringify(all));
    await page.click('[data-act="help-tg"][data-k="land"]');
    check('a topic opens on its title', await page.evaluate(() => !document.getElementById('hb-land').hidden));
    await page.click('[data-act="help-tg"][data-k="land"]');
    check('and folds again', await page.evaluate(() => document.getElementById('hb-land').hidden));
    await page.click('[data-act="help-all"][data-v="1"]');
    check('Open all opens every topic', await until(() => page.evaluate(() => !document.querySelector('.help-b[hidden]'))));
    await page.click('[data-act="help-all"][data-v="0"]');
    check('Close all folds them all', await until(() => page.evaluate(() => !document.querySelector('.help-b:not([hidden])'))));
    await ctx.close();
    /* a link to a page, opened before founding, on a phone */
    const two = await open({ width: 390, height: 844 }); await two.page.goto(BASE + '#help/rivers');
    check('a link to a page opens it, before founding', await until(() => two.page.evaluate(() => { const h = document.getElementById('hh-rivers'); if (!h) return false; const r = h.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; }), 8000));
    await two.page.screenshot({ path: path.join(OUT, 'help-link-phone.png') });
    check('no page errors on the link', !two.errors.length, two.errors.join(' | '));
    await two.ctx.close();
  },

  /* ── the research tree, a technology, the buildings, a goal ── */
  async research() {
    const { BASE } = await site(), { ctx, page, errors } = await open({ width: 1366, height: 900 });
    await found(page, BASE, 'Treemark');
    await show(page, 'research-tree');
    const t = await page.evaluate(() => ({ cells: document.querySelectorAll('.hrt-c').length, rows: [...document.querySelectorAll('.hrt-grid .hrt-k')].map(x => x.textContent.trim()), fits: document.querySelector('.hrt-grid').scrollWidth <= document.querySelector('.hrt-grid').parentElement.clientWidth + 1, n: document.getElementById('hp-main').textContent }));
    check('the whole tree is on one screen: six categories of 24 tiers', t.cells === 144 && t.rows.join() === 'Trade,Growth,War,Exploration,Culture,Statecraft' && t.fits, JSON.stringify([t.cells, t.rows, t.fits]));
    await page.click('.hrt-c[data-k="1"][data-t="4"]');
    check('a tier opens with what comes first, its four and its milestone', await until(() => page.evaluate(() => /Growth, Tier IV/.test(document.getElementById('hrt-tier-h').textContent) && document.querySelectorAll('.hrt-four .hrt-card').length === 4 && document.querySelectorAll('.hrt-one .hrt-card').length === 1)));
    await page.fill('#hrt-q', 'teaching hospital');
    check('the tree finds a technology by what it opens, and lights its tier', await until(() => page.evaluate(() => document.querySelectorAll('.hrt-found .hrt-card').length > 0 && document.querySelectorAll('.hrt-c.hit').length > 0 && document.querySelectorAll('.hrt-c.dim').length > 100)));
    await page.fill('#hrt-q', '');
    /* every technology has a page that says something; a sample is opened, the rest is asked for */
    const all = await page.evaluate(async () => {
      const ids = window.__game.HELPX().RS.map(r => r.id), bad = []; for (let i = 0; i < ids.length; i += 37) { location.hash = '#help/' + ids[i]; for (let j = 0; j < 60 && !document.getElementById('hh-' + ids[i]); j++) await new Promise(r => setTimeout(r, 20));
        const m = document.getElementById('hp-main'); if (!document.getElementById('hh-' + ids[i]) || !/What it does/.test(m.textContent) || !/What it needs/.test(m.textContent) || !/What it takes/.test(m.textContent) || /undefined|NaN|\[object/.test(m.textContent)) bad.push(ids[i]); } return { n: ids.length, bad }; });
    check('each of the 720 technologies has a page', all.n === 720 && !all.bad.length, JSON.stringify(all));
    const id = await page.evaluate(() => window.__game.HELPX().RS.map(r => r.id)[30]); await show(page, id);
    await page.click('[data-act="rs-goal"]');
    check('a technology can be a goal, kept on this device', await until(() => page.evaluate(id => Object.keys(localStorage).some(k => /^edictum\.goal\./.test(k) && localStorage.getItem(k) === id), id)));
    await page.evaluate(() => { location.hash = '#research'; });
    const bar = await until(() => page.evaluate(() => document.querySelector('.rs-goal')?.textContent || ''));
    check('before there is a laboratory the goal waits; the Research page works', await until(() => page.evaluate(() => window.__game.S.view === 'research' && !!document.querySelector('#main h1'))), bar);
    /* buildings */
    await show(page, 'buildings');
    const keys = await page.evaluate(() => [...document.querySelectorAll('.hbd-list a')].map(a => a.getAttribute('href').slice(6)));
    check('every building is listed', keys.length >= 90 && new Set(keys).size === keys.length, String(keys.length));
    const bad = await page.evaluate(async keys => { const bad = []; for (const k of keys) { location.hash = '#help/' + k; for (let j = 0; j < 60 && !document.getElementById('hh-' + k); j++) await new Promise(r => setTimeout(r, 20)); const m = document.getElementById('hp-main'); if (!document.getElementById('hh-' + k) || m.textContent.length < 300 || /undefined|NaN|\[object/.test(m.textContent)) bad.push(k); } return bad; }, keys);
    check('and each has a page', !bad.length, bad.join());
    const txt = await page.evaluate(async () => { const o = []; for (const k of ['research-tree', 'research-opens', 'buildings', 'new', 'all']) { location.hash = '#help/' + k; await new Promise(r => setTimeout(r, 400)); o.push(document.getElementById('main').textContent); } return o.join(' '); });
    check('nothing of what is not out yet is in the guide', !/Citadel Ares|Pax Aeterna|Forbidden Reach|Design Bureau|military base|War Room/i.test(txt), (/.{30}(?:Citadel Ares|Pax Aeterna|Forbidden Reach|Design Bureau|military base|War Room).{30}/i.exec(txt) || [''])[0]);
    check('no page errors on the tree, the technologies and the buildings', !errors.length, errors.join(' | '));
    await ctx.close();
  },

  /* ── the guide is a file of its own: nothing fetches it until it is opened, searched or asked for in a chat ── */
  async file() {
    const { guide, BASE } = await site(), { ctx, page, errors } = await open(), was = guide.n;
    await found(page, BASE, 'Lateguide');
    const to = v => page.evaluate(v => { location.hash = '#' + v; }, v).then(() => until(() => page.evaluate(v => window.__game.S.view === v, v)));
    const again = async () => { await page.reload(); await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view === 'trade'); };
    await to('trade');
    const q = await until(() => page.evaluate(() => document.querySelector('#main header.vh > .hlp-q')?.title || ''));
    check('the ? names its topic before the guide is in', q === 'How to play: Resources and trade', q);
    await to('shop');
    const q2 = await until(() => page.evaluate(() => document.querySelector('#main header.vh > .hlp-q')?.title || ''));
    check('a topic from another part of the guide too', !q2 || q2 === 'How to play: The Shop and the Chancery Club', q2);
    await sleep(300);
    check('no page but the guide\'s own fetches it', guide.n === was, String(guide.n - was));
    // the ? opens a panel beside the page, the page stays
    await to('trade'); await until(() => page.$('.hlp-q'));
    guide.hold = 900; await page.click('.hlp-q');
    const pn = () => page.evaluate(() => { const p = document.getElementById('hlp-pn'); return p && { t: document.getElementById('hlp-pn-h')?.textContent, at: document.activeElement?.id, v: window.__game.S.view, n: p.textContent.length }; });
    const got = await until(pn);
    check('the ? opens the topic in a panel beside the page, which stays', !!got && got.t === 'Resources and trade' && got.at === 'hlp-pn-h' && got.v === 'trade' && got.n > 800, JSON.stringify(got));
    check('one download', guide.n === was + 1, String(guide.n - was));
    await page.evaluate(() => window.__game.render());
    check('a redraw of the page leaves the panel, and no id twice', await page.evaluate(() => { const ids = [...document.querySelectorAll('[id]')].map(e => e.id), two = ids.filter((x, i) => ids.indexOf(x) !== i); return !!document.getElementById('hlp-pn') && two.length === 0 || two.join(); }) === true);
    const into = await page.evaluate(() => { const a = [...document.querySelectorAll('#hlp-pn .hlp-pn-in a[href^="#help/"]')].filter(a => a.getAttribute('href') !== '#help/trade')[0]; a.click(); return a.getAttribute('href').slice(6); });
    check('a link in the panel opens in the panel, with a way back', await until(() => page.evaluate(() => !!document.querySelector('[data-act="hlp-pn-back"]') && window.__game.S.view === 'trade' && document.getElementById('hlp-pn-h').textContent !== 'Resources and trade')), into);
    await page.click('[data-act="hlp-pn-back"]');
    check('and back again', (await pn()).t === 'Resources and trade');
    await page.keyboard.press('Escape');
    check('Escape closes it and gives the focus back to the ?', await page.evaluate(() => !document.getElementById('hlp-pn') && !!document.activeElement.closest('.hlp-q')));
    await page.click('.hlp-q'); await page.click('[data-act="hlp-pn-full"]');
    check('the full page is a click away', await until(() => page.evaluate(() => window.__game.S.view === 'help' && !document.getElementById('hlp-pn') && !!document.getElementById('hh-trade'))) && guide.n === was + 1);
    // a page opened while the file is on its way
    await to('trade'); await again(); guide.hold = 1200; const n0 = guide.n; await page.evaluate(() => { location.hash = '#help/trade'; });
    check('opened, the page says it is loading', await until(() => page.evaluate(() => window.__game.S.view === 'help' && /How to play/.test(document.querySelector('#main h1').textContent) && /Loading/.test(document.querySelector('.help .lz-wait')?.textContent || ''))));
    check('then the topic asked for opens, with the reader taken to it', await until(() => page.evaluate(() => { const h = document.getElementById('hh-trade'); return !!h && document.activeElement === h && Math.abs(h.getBoundingClientRect().top) < innerHeight; })) && guide.n === n0 + 1, await page.evaluate(() => document.activeElement?.id));
    // the game's search, on a page opened anew
    await to('trade'); guide.hold = 0; await again();
    guide.hold = 2500; const n1 = guide.n;
    await page.keyboard.press('Control+k'); await page.waitForSelector('#qj-in'); await page.fill('#qj-in', 'firewood');
    const list = () => page.evaluate(() => [...document.querySelectorAll('#qj-list .qj-o')].map(o => o.dataset.v).filter(v => /^help/.test(v)));
    const none = await list();
    check('the search has nothing of the guide yet', none.length === 0, JSON.stringify([none, guide.n - n1]));
    check('and lists it by itself once it is in', !!await until(async () => (await list()).some(v => /^helpq:/.test(v))) && guide.n === n1 + 1);
    await page.fill('#qj-in', 'smart cities');
    check('a technology is found there too, and opens its page', await until(async () => (await list()).includes('helpq:g-smart-cities')), JSON.stringify(await list()));
    await page.evaluate(() => document.querySelector('#qj-list .qj-o[data-v="helpq:g-smart-cities"]')?.click());
    check('its page opens from the search', await until(() => page.evaluate(() => !!document.getElementById('hh-g-smart-cities'))));
    check('no page errors', !errors.length, errors.join(' | '));
    /* the game's other links to a topic, pressed before the guide is in: the Government page's and the tutorial cards' */
    for (const [what, data, id] of [['How leadership buildings work', { act: 'ldr-help' }, 'leadbld'], ['the tutorial card\'s link', { act: 'tut-go', v: 'help', to: 'help-tut' }, 'tut'],
      ['More in How to play, on income tax', { act: 'go', v: 'help', dl: 'sel:help:#hh-tax' }, 'tax'], ['the gold card\'s link', { act: 'go', v: 'help', dl: 'sel:help:#help-gold' }, 'gold']]) for (const ms of [0, 1500]) {
      guide.hold = 0; await to('trade'); await again(); guide.hold = ms; const n2 = guide.n;
      await page.evaluate(d => { const b = document.createElement('button'); Object.assign(b.dataset, d); document.body.appendChild(b); b.click(); b.remove(); }, data);
      const at = () => page.evaluate(id => { const t = document.getElementById('hh-' + id) || document.getElementById('help-' + id); return t && window.__game.S.view === 'help' ? { top: Math.round(t.getBoundingClientRect().top), h: innerHeight } : null; }, id);
      check(`${what} takes the reader to its topic, ${ms ? 'the guide on its way' : 'the guide quick'}`, await until(async () => { const a = await at(); return !!a && a.top > -60 && a.top < a.h * 0.7; }) && guide.n === n2 + 1, JSON.stringify([await at(), guide.n - n2]));
    }
    // a failed download
    await to('trade'); guide.hold = 0; guide.refuse = true; await again();
    await page.evaluate(() => { location.hash = '#help/trade'; });
    check('a failed download says so, with a way to try again', !!await until(() => page.$('.help .lz-bad [data-act="lz-retry"]')));
    guide.refuse = false; await page.click('.help .lz-bad [data-act="lz-retry"]');
    check('and trying again opens the topic asked for', await until(() => page.evaluate(() => !!document.getElementById('hh-trade'))));
    // the guide opened from "Compare account types" before founding
    const two = await open(); await two.page.goto(BASE); await two.page.waitForSelector('#d-name'); guide.hold = 500;
    const link = await two.page.$('[data-act="account-compare"]');
    if (link) { await link.evaluate(b => b.click()); check('Compare account types opens its topic before founding', await until(() => two.page.evaluate(() => !!document.querySelector('#hb-account-types table')))); }
    guide.hold = 0; await two.ctx.close(); await ctx.close();
  },

  /* ── with a nation ── */
  async nation() {
    const { BASE } = await site(), { ctx, page, errors } = await open({ width: 1280, height: 900 }, true);
    await found(page, BASE, 'Helpmark');
    await show(page, '');
    const now = await page.evaluate(() => [...document.querySelectorAll('.hp-now a')].map(a => a.textContent));
    check('the front page says what matters to this nation now', now.length > 0 && now.length <= 4, JSON.stringify(now));
    await show(page, 'pop');
    const you = await until(() => page.evaluate(() => document.querySelector('#hb-pop .help-you')?.textContent || ''));
    check('Population shows the reader’s own figures', /For Helpmark now/.test(you) && /People/.test(you) && /Growth/.test(you), you);
    await show(page, 'trade');
    const tr = await page.evaluate(() => document.querySelector('#hb-trade .help-you')?.textContent || '');
    check('Resources and trade shows the stockpile, each resource of its cap', /Food/.test(tr) && /of \d/.test(tr) && /a day/.test(tr), tr);
    await page.reload();
    check('a reload stays on the page', await until(() => page.evaluate(() => window.__game && window.__game.S.view === 'help' && !!document.getElementById('hh-trade'))));
    await page.evaluate(() => { window.__game.render(); window.__game.render(); });
    check('a redraw doubles nothing', await page.evaluate(() => document.querySelectorAll('#hb-trade .help-you').length === 1 && window.__game.RPATCH.err === 0), JSON.stringify(await page.evaluate(() => ({ err: window.__game.RPATCH.err }))));
    // why can't I …?
    await show(page, 'why-claim');
    const why = await page.evaluate(() => ({ v: document.querySelector('.hp-why-v')?.textContent, n: document.querySelectorAll('.hp-chk li').length }));
    check('a check looks at this nation and says what is in the way', /in the way/.test(why.v || '') && why.n > 1, JSON.stringify(why));
    // a picture shows itself in the page's own colours, with its points in words
    await show(page, 'start');
    const fig = await page.evaluate(() => { const f = document.querySelector('.hps'); return f && { l: getComputedStyle(f.querySelector('.hps-l')).display, d: getComputedStyle(f.querySelector('.hps-d')).display, dots: f.querySelectorAll('.hps-n').length, words: f.querySelectorAll('figcaption li').length, alt: f.querySelector('.hps-d').alt }; });
    check('a picture is the dark one on a dark page, its numbers explained under it', !!fig && fig.l === 'none' && fig.d !== 'none' && fig.dots > 1 && fig.dots === fig.words && fig.alt.length > 15, JSON.stringify(fig));
    // game words
    await show(page, 'issues');
    const gl = await until(() => page.evaluate(() => document.querySelectorAll('#hb-issues .gl').length));
    check('game words are marked on a topic’s page', gl > 0, String(gl));
    await page.evaluate(() => document.querySelector('#hb-issues .gl').focus());
    const pop = await until(() => page.evaluate(() => { const p = document.getElementById('gl-pop'); return p && !p.hidden ? p.textContent : ''; }));
    check('focusing a game word explains it, with a link into the guide', /How to play|Read:/.test(pop) && pop.length > 40, pop);
    await page.keyboard.press('Escape');
    check('Escape puts the explanation away', await page.evaluate(() => document.getElementById('gl-pop').hidden));
    await page.evaluate(() => window.__game.render());
    check('a redraw marks each word once, not twice', await page.evaluate(() => { const s = [...document.querySelectorAll('#hb-issues .gl')].map(x => x.dataset.g); return s.length === new Set(s).size && !document.querySelector('.gl .gl'); }));
    // Still stuck?
    await page.click('.hp-end [data-act="help-stuck"]');
    check('Still stuck? offers someone to ask (by email in local mode)', await page.evaluate(() => { const b = document.getElementById('hst-issues'); return !b.hidden && /@/.test(b.textContent); }));
    check('Still stuck? also sends the reader to the wiki page for that topic', await page.evaluate(() => {
      const a = document.querySelector('#hst-issues a[href^="https://edictum.fandom.com/"]');
      return !!a && a.href === 'https://edictum.fandom.com/wiki/Edicts';
    }));
    // copy link
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    await page.click('.hp-end [data-act="help-link"]');
    const clip = await until(() => page.evaluate(() => navigator.clipboard.readText().catch(() => '')));
    check('Copy link copies a link to the page', /#help\/issues$/.test(clip || '') || await page.evaluate(() => /#help\/issues/.test(document.getElementById('toast')?.textContent || '')), clip);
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
    check('the ? opens that page’s topic beside it', await until(() => page.evaluate(() => window.__game.S.view === 'trade' && document.getElementById('hlp-pn-h')?.textContent === 'Resources and trade')));
    await page.click('[data-act="hlp-pn-x"]');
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
    await show(page, 'issues');
    await sleep(200);
    check('turned off, no word is marked', await page.evaluate(() => !document.querySelector('.gl')));
    // the game's search finds the guide's words
    const qj = await page.evaluate(() => window.__game.UXP2().qjItems('firewood').filter(x => x.g === 'How to play').map(x => x.v));
    check('the game’s search finds a word inside the guide', qj.some(v => /^helpq:/.test(v)), JSON.stringify(qj));
    // /help <topic> and its card
    const cmd = await page.evaluate(() => { const H = window.__game.HELPX(); return { war: H.rgcCmd('/help war'), mandate: H.rgcCmd('/help mandate'), none: H.rgcCmd('/help zqxwv'), bare: H.rgcCmd('/help'), tech: H.rgcCmd('/tech smart cities'), tcard: H.rgcCardHTML(H.rgcCardOf({ k: 'help', s: 'g-smart-cities' }), {}, 'X'), noTech: H.rgcCmd('/tech zqxwv'), card: H.rgcCardHTML(H.rgcCardOf({ k: 'help', s: 'war' }), {}, 'X'), bad: H.rgcCardOf({ k: 'help', s: 'War!' }) }; });
    check('/help war posts a card for the War section', cmd.war?.cd?.k === 'help' && cmd.war.cd.s === 'war', JSON.stringify(cmd.war));
    check('/help with a game word finds the topic that explains it', ['cab', 'issues'].includes(cmd.mandate?.cd?.s), JSON.stringify(cmd.mandate));
    check('/help with nothing to find says so, and /help alone still lists the commands', /No part of How to play/.test(cmd.none?.err || '') && /\/help <topic>/.test(cmd.bare?.err || ''), JSON.stringify([cmd.none, cmd.bare]));
    check('the card links to the section, and a bad card is dropped', /data-act="help-open" data-k="war"/.test(cmd.card) && cmd.bad === null, cmd.card);
    check('/tech with a name posts that technology’s card, with a link to its page', cmd.tech?.cd?.s === 'g-smart-cities' && /Smart Cities/.test(cmd.tcard) && /data-act="help-open" data-k="g-smart-cities"/.test(cmd.tcard) && /No technology is called/.test(cmd.noTech?.err || ''), JSON.stringify([cmd.tech, cmd.noTech, cmd.tcard.slice(0, 200)]));
    // the admin's Help queries page names the section
    const adm = await page.evaluate(() => { const H = window.__game.HELPX(); return { chip: H.admhHs({ hs: 'war' }), none: H.admhHs({}), count: H.admhHsCount({ open: [{ hs: 'war' }, { hs: 'war' }, { hs: 'land' }, {}], closed: [{ hs: 'land' }] }) }; });
    check('the admin page labels a ticket with its section and counts them', /How to play: War/.test(adm.chip) && adm.none === '' && /War 2 · Land 2|Land 2 · War 2/.test(adm.count), JSON.stringify(adm));
    check('no page errors with a nation', !errors.length, errors.join(' | '));
    await ctx.close();
  },

  /* ── a phone ── */
  async phone() {
    const { BASE } = await site(), { ctx, page, errors } = await open({ width: 390, height: 844 });
    await found(page, BASE, 'Pocketmark');
    const wide = []; for (const k of ['', 'pop', 'research-tree', 'g-smart-cities', 'buildings', 'b-factory', 'city-upgrades', 'war-sieges', 'why-claim', 'new', 'ch-econ', 'covert', 'research-opens']) { await show(page, k); await sleep(120); const w = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); if (w[0] > w[1] + 1) wide.push(k + ' ' + w.join('/')); }
    check('nothing runs off a phone screen', !wide.length, wide.join());
    await show(page, 'pop');
    check('the menu is behind a button on a phone', await page.evaluate(() => getComputedStyle(document.querySelector('.hp-menu')).display === 'none' && getComputedStyle(document.querySelector('.hp-menu-b')).display !== 'none'));
    await page.click('.hp-menu-b');
    check('which opens it', await page.evaluate(() => getComputedStyle(document.querySelector('.hp-menu')).display !== 'none'));
    await page.evaluate(() => { location.hash = '#trade'; }); await until(() => page.$('#main header.vh > .hlp-q')); await page.click('.hlp-q');
    check('the ? opens the page itself on a phone', await until(() => page.evaluate(() => window.__game.S.view === 'help' && !!document.getElementById('hh-trade') && !document.getElementById('hlp-pn'))));
    await page.screenshot({ path: path.join(OUT, 'help-phone.png') });
    check('no page errors on a phone', !errors.length, errors.join(' | '));
    await ctx.close();
  }
};
/* the parts, side by side; node test/help-page.mjs research runs only that one */
const only = process.argv.slice(2);
try { await Promise.all(Object.entries(PARTS).filter(([k]) => !only.length || only.includes(k)).map(async ([k, f]) => { try { await f(); } catch (e) { check(`${k}: ${e.message.split('\n')[0]}`, false); } })); }
finally { await browser.close(); }
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
