import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/* Flag Studio, round five: thirty new charges (and the Bestiary Pack's five), what the flag means, the share sizes, and
   the naval ensign, war flag and leader's standard on the map. In the game's local mode, without the emulators. */
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = path.join(process.env.TEST_OUT || path.join(ROOT, 'test', 'out'), 'flag-studio-5');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => {
  let f = path.join(PUB, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(PUB)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, acceptDownloads: true });
const page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const F5 = (expr, arg) => page.evaluate(new Function('a', `const F=window.EDICTUM_PROBE.FG5,g=window.__game;return (${expr});`), arg);
/* a PNG's width and height, from its header */
const pngWH = b => b.slice(1, 4).toString() === 'PNG' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null;

await page.goto(BASE);
await page.fill('#d-name', 'Heraldry');
await page.click('#found-btn');
await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view, null, { timeout: 30000 });
/* settled, as test/map-look.mjs does, so there is a capital for the flags on the map */
const act = a => page.evaluate(a => { const b = document.createElement('button'); b.dataset.act = a; document.body.appendChild(b); b.click(); b.remove(); }, a);
await page.evaluate(() => { location.hash = '#map'; }); await until(() => page.evaluate(() => window.__game.S.view === 'map')); await sleep(400);
await act('map-suggest'); await act('settle'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0)); await sleep(300);
await page.evaluate(() => { const b = [...document.querySelectorAll('[role="dialog"] button')].find(x => /^Later$/.test(x.textContent.trim())); if (b) b.click(); });
await page.evaluate(() => { const b = [...document.querySelectorAll('#map-panel button')].find(x => /^Cancel$/.test(x.textContent.trim())); if (b) b.click(); });

/* ── 21: thirty charges, each an arms charge and a flag emblem ── */
const C = await F5(`(()=>{const E=F.emblems(),K=Object.keys(F.FG5_ART);return {n:K.length,names:K.map(k=>F.FG5_NAMES[k]),inE:K.filter(k=>E['e-'+k]===F.FG5_NAMES[k]).length,
  drawn:K.filter(k=>/<path/.test(F.charge(k))&&/<path/.test(F.charge(k,'#fff','rgba(0,0,0,.28)',1))).length,blaz:K.filter(k=>F.blazon(k)).length,
  free:F.FG5_FREE.filter(k=>F.unlock('c-'+k)?.src==='free'&&F.unlock('e-'+k)?.src==='free').length,
  ach:Object.entries(F.FG5_ACH).filter(([k,a])=>F.ach(a)?.u==='c-'+k&&F.unlock('c-'+k)?.tw==='e-'+k&&F.achBy('e-'+k)===a).length,
  shop:F.FG5_SHOP.filter(k=>F.unlock('c-'+k)?.src==='beastpack'&&F.unlock('e-'+k)?.src==='beastpack').length,lost:F.lostEmblems()};})()`);
check('thirty new charges, each named and drawn for the arms and as a flat emblem', C.n === 30 && C.drawn === 30 && C.blaz === 30, JSON.stringify(C));
check('all thirty are emblems on the flag', C.inE === 30, C.inE);
check('fifteen free, ten earned with an achievement (charge and emblem through tw), five in the Bestiary Pack', C.free === 15 && C.ach === 10 && C.shop === 5, JSON.stringify(C));
check('no earned emblem is left off the list (Lantern, Signpost, Raised arm, Ballot box)', C.lost.length === 0 && await F5(`['e-lantern','e-signpost','e-arm','e-ballot'].every(id=>F.emblems()[id])`), JSON.stringify(C.lost));
const cat = JSON.parse(fs.readFileSync(path.join(ROOT, 'functions', 'shop-catalogue.json'), 'utf8')).products.beastpack;
check('the catalogue sells the Bestiary Pack once, optional, at €1.99, its thirty-three grants the game’s', cat && cat.kind === 'once' && cat.optional && cat.amount === 199 && cat.grants.length === 33 && JSON.stringify(cat.grants) === JSON.stringify(await F5('F.shopIds()')));

/* the icon pass (30 November): fourteen redrawn, the base flag crown jewelled, four flag emblems drawn as their charges */
const IP = await page.evaluate(() => { const F = window.EDICTUM_PROBE.FG5, I = window.EDICTUM_PROBE.ICN, keys = Object.keys(I.ICN_ART);
  return { keys, drawn: keys.filter(k => /<path/.test(F.charge(k)) && /<path/.test(F.charge(k, '#fff', 'rgba(0,0,0,.28)', 1))).length,
    crown: F.emblemSVG('crown', 150, 100, 62, '#fff').includes(I.ICN_FG.crown.slice(0, 60)),
    asCharge: I.ICN_TO_CHARGE.filter(k => F.emblemSVG(k, 150, 100, 62, '#fff').includes(F.charge(k, '#fff', 'rgba(0,0,0,.28)', 1))),
    emb: ['e-arm', 'e-door', 'e-letter', 'e-milestone', 'e-moonchart'].filter(e => F.emblemSVG(e, 150, 100, 62, '#fff').includes(F.charge(e.slice(2), '#fff', 'rgba(0,0,0,.28)', 1))) }; });
check('the icon pass: the redrawn charges draw on a shield and flat', IP.keys.length === 9 && IP.drawn === 9 && ['arm', 'hands', 'axe', 'hammer', 'fleur', 'door', 'letter', 'milestone', 'moonchart'].every(k => IP.keys.includes(k)), JSON.stringify(IP));
check('and their flag emblems are the new drawings', IP.emb.length === 5, JSON.stringify(IP.emb));
check('the flag crown is the jewelled one, and the lion, fish, key and wheat sheaf fly as their arms charges', IP.crown && IP.asCharge.join() === 'lion,fish,key,sheaf', JSON.stringify(IP));
/* a sheet of all thirty, for the eye */
await page.evaluate(() => { const F = window.EDICTUM_PROBE.FG5, d = document.createElement('div'); d.id = 'fg5-sheet'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#fff;display:grid;grid-template-columns:repeat(10,1fr);gap:6px;padding:8px;overflow:auto';
  d.innerHTML = Object.keys(F.FG5_ART).map(k => `<figure style="margin:0;text-align:center;font:11px sans-serif"><svg viewBox="0 0 100 100" width="80" height="80" style="background:#2a4b8d">${F.charge(k)}</svg><br><svg viewBox="0 0 150 100" width="60" height="40" style="background:#c8102e"><g transform="translate(25,0)">${F.charge(k, '#fff', 'rgba(0,0,0,.28)', 1)}</g></svg><figcaption>${F.FG5_NAMES[k]}</figcaption></figure>`).join(''); document.body.appendChild(d); });
await page.screenshot({ path: path.join(OUT, 'charges.png') });
await page.evaluate(() => document.getElementById('fg5-sheet').remove());

/* the Studio: free ones open, earned ones locked with their achievement, the pack's locked with the pack */
await page.evaluate(() => { location.hash = '#customise'; });
await until(() => page.evaluate(() => window.__game.S.view === 'customise'));
await page.evaluate(() => { const x = document.createElement('button'); x.dataset.fst = 'open'; document.body.appendChild(x); x.click(); x.remove(); });
await until(() => page.evaluate(() => { const e = document.getElementById('fg-st'); return e && !e.hidden; }));
await page.click('#fg-st [data-fst="tab"][data-v="charges"]');
const tiles = await page.evaluate(() => ({ horse: !!document.querySelector('#fg-st #c-e-e-horse'), rainbow: !!document.querySelector('#fg-st #c-e-e-rainbow'),
  phoenix: document.querySelector('#fg-st [data-ux-unlock="e-phoenix"]')?.getAttribute('title') || '', dragon: document.querySelector('#fg-st [data-ux-unlock="e-dragon"]')?.getAttribute('title') || '' }));
check('a free charge can be picked in the Studio', tiles.horse && tiles.rainbow, JSON.stringify(tiles));
check('an earned one is locked, naming its achievement', /Phoenix/.test(tiles.phoenix) && /achievement|Phoenix/i.test(tiles.phoenix), tiles.phoenix);
check('a beast is locked, naming the Bestiary Pack', /Bestiary Pack/.test(tiles.dragon), tiles.dragon);
await page.click('#fg-st #c-e-e-horse');
check('the Horse goes on the flag', await page.evaluate(() => window.__game.S.czFlag.e === 'e-horse'));

/* the Arms Studio offers the same charges: the free ones to choose, the beasts with the pack */
await page.keyboard.press('Escape');
await until(() => page.evaluate(() => { const e = document.getElementById('fg-st'); return !e || e.hidden; }));
await page.evaluate(() => { const x = document.createElement('button'); x.dataset.ars = 'open'; document.body.appendChild(x); x.click(); x.remove(); });
await until(() => page.evaluate(() => !!document.querySelector('[data-ars="tab"][data-v="charges"]')));
await page.click('[data-ars="tab"][data-v="charges"]');
const arms = await page.evaluate(() => ({ horse: !!document.querySelector('[data-ars="set"][data-f="c"][data-v="c-horse"]'), lotus: !!document.querySelector('[data-ars="set"][data-f="c"][data-v="c-lotus"]'),
  dragon: !!document.querySelector('[data-ars="set"][data-f="c"][data-v="c-dragon"]') }));
check('the Arms Studio offers the free charges, not the pack’s beasts', arms.horse && arms.lotus && !arms.dragon, JSON.stringify(arms));
await page.click('[data-ars="set"][data-f="c"][data-v="c-horse"]');
await page.keyboard.press('Escape');
await sleep(300);
const pack = await F5('F.shopBeastPack()');
check('the Bestiary Pack’s shop section shows its thirty-three pieces, each a picture and a line of words', (pack.match(/class="shp-tile"/g) || []).length === 33 && (pack.match(/<li>/g) || []).length === 33 && /Sea-horse/.test(pack) && /Hydra/.test(pack) && /beastpack/.test(pack), pack.slice(0, 200));
/* the pack, grown (30 November): fifteen more pieces, each drawn where it goes, and kept on a nation that owns the pack */
const BS = await page.evaluate(() => { const B = window.EDICTUM_PROBE.BST, F = window.EDICTUM_PROBE.FG5, E = F.emblems();
  return { beasts: Object.keys(B.BST_ART).filter(k => /<path/.test(B.charge(k)) && E['e-' + k] === B.BST_NAMES[k] && F.unlock('c-' + k)?.src === 'beastpack' && F.unlock('e-' + k)?.src === 'beastpack').length,
    shield: B.arms('wyvern', 'c-hydra').includes('M6,32Q8,16'), serpent: B.flag({ p: 'serpent' }).includes(B.fgSerpent().body.slice(0, 30)), frame: B.framed('f-ouroboros').includes('#5f8f3a'),
    stamp: /DRAGONS/.test(B.stamp('s-dragons')), pats: ['p-scales', 'p-feathers'].every(p => /<(path|g)/.test(B.pat(p))), land: B.land('te-scales').length > 200,
    letter: /lp-i-bestiary/.test(B.letter('lp-i-bestiary', 'ls-e-griffin', 'x')) && /ls-e-griffin/.test(B.letter('lp-i-bestiary', 'ls-e-griffin', 'x')), pin: /<path/.test(B.pin()) }; });
check('the three new beasts are charges and emblems of the pack', BS.beasts === 3, JSON.stringify(BS));
check('the shield, the Serpent, the frame, the stamp, both banners, the land, the paper and seal, and the hoard are all drawn', BS.shield && BS.serpent && BS.frame && BS.stamp && BS.pats && BS.land && BS.letter && BS.pin, JSON.stringify(BS));
const WORN = await page.evaluate(() => { const G = window.__game, B = window.EDICTUM_PROBE.BST, was = G.SHOP.SHOP.doc, n0 = G.S.nation; G.SHOP.SHOP.doc = Object.assign({}, was || {}, { owns: { beastpack: true } });
  const n = G.clone(n0); n.cz = Object.assign({}, n.cz || {}, { cd: 'cd-bestiary', p: 'p-feathers', t: 't-dragontamer', f: 'f-ouroboros', st: 's-dragons', pn: 'pn-hoard', te: 'te-scales', lp: 'lp-i-bestiary', ls: 'ls-e-griffin', a: Object.assign({}, n.cz && n.cz.a || {}, { s: 'wyvern', c: 'c-salamander', on: 1 }) });
  G.commit(n); const c = B.cz(), out = { mine: B.mine().length, kept: [c.cd, c.p, c.t, c.f, c.st, c.pn, c.te, c.lp, c.ls, c.a && c.a.s, c.a && c.a.c].join() };
  G.SHOP.SHOP.doc = was; G.commit(G.clone(n0)); return out; });
check('a nation that owns the pack holds all thirty-three and wears every piece', WORN.mine === 33 && WORN.kept === 'cd-bestiary,p-feathers,t-dragontamer,f-ouroboros,s-dragons,pn-hoard,te-scales,lp-i-bestiary,ls-e-griffin,wyvern,c-salamander', JSON.stringify(WORN));
/* the pack's beasts as Flag Studio layers outlive loading (18 Dec 2026, Svoboda: "the dragons get deleted whenever I
   reload, and nobody else can see them"). Loading a record asked the Shop's list of owners for each emblem layer before
   the nation was on the page, found none, and dropped every Shop emblem layer; the next save kept the loss. Loading now
   reads what the record holds (cz.u), as for the main emblem; drawing another player's flag still asks the Shop's list. */
const LAY = await page.evaluate(() => { const G = window.__game, S = G.S, Sh = G.SHOP.SHOP, was = Sh.doc, n0 = G.S.nation, id = 'fg5LayerOther0001';
  const L = (e, x) => ({ k: 'emblem', e, x, y: 50, w: 30, h: 40, r: 0, c: '#F2C230' }), es = f => (f && f.layers || []).map(l => l.e).join();
  Sh.doc = Object.assign({}, was || {}, { owns: { beastpack: true } });
  const n = G.clone(n0); n.flag = Object.assign({}, n.flag, { layers: [L('e-dragon', 30), L('e-dragon', 70), L('e-horse', 50)] }); G.commit(n);
  const rec = G.clone(S.nation), held = (rec.cz && rec.cz.u || []).includes('e-dragon'), loaded = es(G.normalize(G.clone(rec)).flag);
  const not = G.clone(rec); not.cz.u = not.cz.u.filter(x => x !== 'e-dragon'); const notHeld = es(G.normalize(not).flag);
  const o = G.normalize(G.clone(rec)); S.world = S.world || {}; S.world[id] = o;
  const unlisted = es(G.SHOP.flagNorm(o.flag, o)); Sh.fin.set(id, new Set(['e-dragon'])); const listed = es(G.SHOP.flagNorm(o.flag, o));
  delete S.world[id]; Sh.fin.delete(id); Sh.doc = was; G.commit(G.clone(n0));
  return { held, loaded, notHeld, unlisted, listed }; });
check('two Dragon layers saved by an owner of the pack come back when the record is loaded again', LAY.held && LAY.loaded === 'e-dragon,e-dragon,e-horse', JSON.stringify(LAY));
check('a record that does not hold the Dragon still loses its Dragon layers on loading', LAY.notHeld === 'e-horse', JSON.stringify(LAY));
check('another player’s Dragon layers show only when the Shop’s list says the nation owns them', LAY.unlisted === 'e-horse' && LAY.listed === 'e-dragon,e-dragon,e-horse', JSON.stringify(LAY));
await page.evaluate(h => { const d = document.createElement('div'); d.id = 'fg5-pack'; d.className = 'shop'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:var(--sheet,#fff);overflow:auto;padding:24px'; d.innerHTML = h; document.body.appendChild(d); }, pack);
await page.screenshot({ path: path.join(OUT, 'bestiary-pack.png') });
await page.evaluate(() => document.getElementById('fg5-pack').remove());
await page.evaluate(() => { const x = document.createElement('button'); x.dataset.fst = 'open'; document.body.appendChild(x); x.click(); x.remove(); });
await until(() => page.evaluate(() => { const e = document.getElementById('fg-st'); return e && !e.hidden; }));
await page.click('#fg-st [data-fst="tab"][data-v="charges"]');
await page.click('#fg-st #c-e-e-horse');

/* ── 4: what the flag means ── */
check('ten tabs, Meaning among them', await page.locator('#fg-st .cst-tab').count() === 10 && await page.locator('#fg-st [data-fst="tab"][data-v="mean"]').count() === 1);
await page.click('#fg-st [data-fst="tab"][data-v="mean"]');
const ins = await page.evaluate(() => [...document.querySelectorAll('#fg-st [data-fst-mn]')].map(i => i.dataset.fstMn));
check('a line for each colour, the emblem and the flag as a whole', ins.length >= 4 && ins.includes('e-horse') && ins.includes('_') && ins.filter(k => /^#[0-9A-F]{6}$/.test(k)).length >= 2, JSON.stringify(ins));
const c0 = ins.find(k => /^#/.test(k));
await page.fill(`#fg-st [data-fst-mn="${c0}"]`, 'The sea that feeds us');
await page.fill('#fg-st [data-fst-mn="e-horse"]', 'The <b>herds</b> of the plains');
await page.fill('#fg-st [data-fst-mn="_"]', 'One people, many roads');
check('typing keeps focus in the field', await page.evaluate(() => document.activeElement?.dataset?.fstMn === '_'));
await page.screenshot({ path: path.join(OUT, 'meaning-tab.png') });
await page.click('#fg-st [data-fst="undo"]');
check('the words are one Undo step at a time', await page.evaluate(() => !window.__game.S.czFlag.mn?._));
await page.click('#fg-st [data-fst="redo"]');
await page.click('#c-flag-save');
const mn = await until(() => page.evaluate(() => { const m = window.__game.S.nation.flag.mn; return m && m._ ? m : null; }));
check('saved with the flag, cleaned of markup', mn && mn[c0] === 'The sea that feeds us' && mn['e-horse'] === 'The bherds/b of the plains' && mn._ === 'One people, many roads', JSON.stringify(mn));
check('the Studio’s check no longer asks', await page.evaluate(() => ![...document.querySelectorAll('#fg-st .cst-proof li')].some(l => /stand for/.test(l.textContent))));
/* the monthly competition closed with November 2026: Share sends flags to Certamen instead */
await page.click('#fg-st [data-fst="tab"][data-v="share"]');
const share = await page.evaluate(() => [...document.querySelectorAll('#fg-st [data-fst="xs"]')].map(b => b.dataset.v));
{ const sh = await page.evaluate(() => ({ comp: document.querySelectorAll('#fg-st [data-fst="comp"]').length, ct: document.querySelectorAll('#fg-st [data-fst="ct"]').length }));
  check('the closed competition has no button; Share points to Certamen', sh.comp === 0 && sh.ct === 1, JSON.stringify(sh)); }
check('Share offers four sizes', JSON.stringify(share) === JSON.stringify(['avatar', 'wall', 'banner', 'emoji']), JSON.stringify(share));

/* ── 20: the share sizes ── */
async function grab(v) { const [d] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.click(`#fg-st [data-fst="xs"][data-v="${v}"]`)]); const p = path.join(OUT, d.suggestedFilename()); await d.saveAs(p); return [d.suggestedFilename(), fs.readFileSync(p)]; }
const want = { avatar: [512, 512], wall: [1080, 2340], banner: [1500, 500] };
for (const [v, wh] of Object.entries(want)) { let r = null; try { r = await grab(v); } catch (e) { r = [String(e.message), Buffer.alloc(0)]; }
  check(`the ${v} downloads as a PNG of ${wh.join(' × ')}`, /\.png$/.test(r[0]) && JSON.stringify(pngWH(r[1])) === JSON.stringify(wh), r[0] + ' ' + JSON.stringify(pngWH(r[1]))); }
{ let r = null; try { r = await grab('emoji'); } catch (e) { r = [String(e.message), Buffer.alloc(0)]; }
  const z = r[1], names = [], sizes = [];let o = 0;
  while (o + 30 < z.length && z.readUInt32LE(o) === 0x04034b50) { const n = z.readUInt16LE(o + 26), len = z.readUInt32LE(o + 18), nm = z.slice(o + 30, o + 30 + n).toString(), data = z.slice(o + 30 + n, o + 30 + n + len); names.push(nm); sizes.push(pngWH(data)); o += 30 + n + len; }
  check('the emoji set is a zip of three PNGs, 16, 32 and 64 pixels', /\.zip$/.test(r[0]) && names.length === 3 && JSON.stringify(sizes) === JSON.stringify([[16, 16], [32, 32], [64, 64]]), r[0] + ' ' + JSON.stringify(names) + JSON.stringify(sizes));
  check('a zip any unzipper takes (central directory at the end)', z.length > 22 && z.readUInt32LE(z.length - 22) === 0x06054b50); }
await page.keyboard.press('Escape');
await until(() => page.evaluate(() => { const e = document.getElementById('fg-st'); return !e || e.hidden; }));

/* the nation page: the flag's meaning beside it */
await page.evaluate(() => { location.hash = '#nation'; });
await until(() => page.evaluate(() => window.__game.S.view === 'nation'));
await until(() => page.evaluate(() => !!document.querySelector('.hero .fgm .fgm-b')));
const hide = await page.evaluate(() => getComputedStyle(document.querySelector('.hero .fgm-l')).display);
check('the nation page has What the flag means, folded', hide === 'none', hide);
await page.hover('.hero [data-vt="hero-flag"]');
const hov = await until(() => page.evaluate(() => getComputedStyle(document.querySelector('.hero .fgm-l')).display !== 'none'));
check('hovering over the flag opens it', hov);
await page.screenshot({ path: path.join(OUT, 'nation-meaning.png'), clip: await page.locator('.hero').boundingBox() });
await page.mouse.move(5, 890);
await page.click('.hero .fgm-b');
const open = await page.evaluate(() => { const l = document.querySelector('.hero .fgm-l'); return { d: getComputedStyle(l).display, t: l.textContent, x: document.querySelector('.hero .fgm-b').getAttribute('aria-expanded') }; });
check('a click (a tap on a phone) opens it too, with each line', open.d !== 'none' && open.x === 'true' && /The sea that feeds us/.test(open.t) && /Horse/.test(open.t) && /One people, many roads/.test(open.t), JSON.stringify(open));
check('what it means comes as text, never markup', await page.evaluate(() => !document.querySelector('.hero .fgm-l b b')));
const other = await F5(`F.fgMeanHero({name:'Elsewhere',flag:{p:'plain',c:['#112233','#FFFFFF','#445566'],e:'none',ec:'#F2C230'}})`);
check('another nation with no words shows nothing', other === '', other);

/* ── 1: the variants on the map ── */
const imgs = await until(() => F5(`['naval','war','std'].every(k=>F.fvImg(g.S.nation,k))`), 8000);
check('the naval ensign, war flag and standard become pictures', imgs);
await F5(`(()=>{F.FV_T.on=true;F.FV_T.war=false;const T=g.territory(),i=T.list.findIndex(x=>x.me),cap=T.list[i].cap,n=g.clone(g.S.nation);let c2=-1,d=1e9;
  for(let c=0;c<T.owner.length;c++)if(T.owner[c]===i&&c!==cap){const dd=Math.hypot(g.MAP.cx[c]-g.MAP.cx[cap],g.MAP.cy[c]-g.MAP.cy[cap]);if(dd>40&&dd<d){d=dd;c2=c;}}
  const ct=g.clone(n.cities[0]);ct.c=c2;ct.nm='Portside';ct.b=[{k:'harbour',d:0}];n.cities.push(ct);g.commit(n);return c2;})()`);
await page.evaluate(() => { location.hash = '#map'; });
await until(() => page.evaluate(() => window.__game.S.view === 'map'));
await sleep(800);
const mapShot = async name => { const cv = page.locator('canvas[data-map="main"]').first(); if (!(await cv.count())) return; const b = await cv.boundingBox(); await page.screenshot({ path: path.join(OUT, name), clip: { x: b.x + b.width / 2 - 110, y: b.y + b.height / 2 - 80, width: 220, height: 160 } }); };
/* close in on the capital, as the map's own Home does (centerMain) */
const zoomTo = z => page.evaluate(z => { const g = window.__game, T = g.territory(), i = T.list.findIndex(x => x.me); if (i < 0) return false; const c = T.list[i].cap;
  if (!g.S.mapViews) g.S.mapViews = {}; g.S.mapViews.main = { z, cx: g.MAP.cx[c], cy: g.MAP.cy[c] }; g.render(); return true; }, z);
/* the flags are images: fvImg draws nothing until one has decoded, and redraws the map itself when it has (fvRedraw).
   A fixed wait raced that first decode on a busy runner and read an empty FV_T.drawn, so wait for the flags themselves. */
/* While it waits the view is set on the capital again and the map drawn again: on a busy runner the capital's
   standard was missing from the flags drawn while the Harbour's was there (CI, 4 Dec, also on another branch), and the
   failure now says whether the capital was on the map and its standard decoded */
const flagsUp = async want => (await until(async () => { const d = await F5('F.FV_T.drawn'); if (Array.isArray(d) && want.every(k => d.includes(k))) return d; await zoomTo(9); return null; }, 15000))
  || { drawn: await F5('F.FV_T.drawn'), why: await F5(`(()=>{const T=g.territory(),i=T.list.findIndex(x=>x.me),c=T.list[i].cap,v=g.S.mapViews&&g.S.mapViews.main;return {view:v&&{z:v.z,dx:Math.round(v.cx-g.MAP.cx[c]),dy:Math.round(v.cy-g.MAP.cy[c])},std:!!F.fvImg(T.list[i].n,'std'),war:!!F.fvImg(T.list[i].n,'war'),count:T.count[i]};})()`) };
const has = (d, k) => Array.isArray(d) && d.includes(k);
check('the map closes in on the capital', await zoomTo(9));
await sleep(900);
const dStd = await flagsUp(['std:me', 'naval:me']);
await mapShot('map-standard.png');
check('online, the capital flies the standard, and the Harbour city the naval ensign', has(dStd, 'std:me') && has(dStd, 'naval:me'), JSON.stringify(dStd));
await F5(`(()=>{F.FV_T.war=true;return 1;})()`);
await page.click('[data-act="map-zoom"][data-d="-1"]'); await sleep(600); await page.click('[data-act="map-zoom"][data-d="1"]');
await sleep(900);
const dWar = await flagsUp(['war:me']);
await mapShot('map-war.png');
check('at war, the capital flies the war flag instead', has(dWar, 'war:me') && !has(dWar, 'std:me'), JSON.stringify(dWar));
check('the map draws its flags without an error', !errors.length, errors.join(' | '));
await F5(`(()=>{F.FV_T.on=false;F.FV_T.war=false;return 1;})()`);
check('the map key can turn the flags off', await page.evaluate(() => !!document.querySelector('[data-mp-opt="flags"]')));

check('no page errors', !errors.length, errors.join(' | '));
await browser.close(); server.close();
if (failed) { console.log(`${failed} failed`); process.exit(1); }
console.log('all passed');
