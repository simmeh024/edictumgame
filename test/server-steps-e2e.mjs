// Steps kept on the server, in the browser (docs/server-pages.md, Steps): the Research page of a nation with the whole
// programme shows what the server hands it in place of the categories, a study it starts is paid for and kept through a
// save, and every other nation's page is as it always was. The pages are a stand-in's.   npm run test:server-steps-page
import { FS_HOST, PROJECT, BASE, check, finish, until, player, open, ready, found, text, nationDoc, localNation, setClaims, clearEmulators, ownSave } from './lib.mjs';
import { standIn, wholeNation } from './lib-server-pages.mjs';
import { shaOf } from '../functions/server-pages-core.js';

await clearEmulators();
const doc = `http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/`;
async function rewrite(uid, change) {
  const n = (await nationDoc(uid)).shared; change(n);
  return (await fetch(`${doc}nations/${uid}?updateMask.fieldPaths=j&updateMask.fieldPaths=z`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields: { j: { stringValue: JSON.stringify(n) } } }) })).status;
}
const admin = (p, d) => p.evaluate(async d => (await window.claude.use('admin')).request(d), d);
/* a player's Research tree, on a page freshly opened */
async function tree(p) { await p.goto('about:blank'); await p.goto(BASE + '/#research/tree'); await ready(p); await ownSave(p); await p.waitForSelector('#rs-p-tree'); await p.evaluate(() => { G.S.view = 'research'; G.render(); }); }
/* it reads the state from the game, as the real one does: SXS missing from what the game lends would stop it */
const CORE = `const {esc,spsDo,rsBal,S,SXS,ask}=G;SXS.st;ask('page').then(m=>{window.standPage=typeof m.view;});window.standIn=G;return {tree:(n,now,six,rest)=>'<p id="sp-stand">Step A1 for '+esc(n.name)+', in place of '+(six.match(/class="rs-track /g)||[]).length+'</p>'+(window.standRest?rest:'')};`;

const A = await player('A'), uidA = await open(A); await found(A, 'Packland'); await setClaims(uidA, { admin: true }); await A.reload(); await ready(A);
const put = async (o, more = {}) => { const s = standIn(o); await admin(A, { op: 'srvPgPut', i: 0, n: 1, s }); await admin(A, { op: 'srvPgSave', n: 1, sha: shaOf(s), use: true, ...more }); };
/* the page hears of the mark a moment after it has loaded */
await until(() => admin(A, { op: 'srvPgPut', i: 0, n: 1, s: '{}' }).then(() => true, () => false), 60000);
await put({ core: CORE }); await admin(A, { op: 'srvPgSwitch', on: true });

const B = await player('B'), uidB = await open(B); await found(B, 'Farland');
/* its land and first city as well: the first save has the founding alone, and the page is left here and loses its own copy below */
if (!await until(async () => { const n = await localNation(B), r = (await nationDoc(uidB))?.rec; return n?._rev > 0 && !n._dirty && r?.loc && r.cities?.length; }, 30000)) throw Error('Farland and its first city were not saved: ' + JSON.stringify(await localNation(B)).slice(0, 300));
let asked = 0; B.on('request', r => { if (/civic/.test(r.url()) && /"spAsk"/.test(r.postData() || '')) asked++; });
await B.goto('about:blank');
const W = wholeNation({}, 5);
check('its record is given all but one', await rewrite(uidB, n => { n.nrp = { ...W.nrp, i: Date.now() - 9 * 864e5, ra: Date.now() }; n.stock = { ...(n.stock || {}), goods: 90, timber: 60, iron: 40 }; n.stockAt = Date.now(); }) === 200);
await B.addInitScript(() => { if (location.protocol !== 'about:' && !sessionStorage.getItem('once')) { sessionStorage.setItem('once', '1'); localStorage.removeItem('statehood.nation.v1'); } });
await tree(B); await B.waitForTimeout(5000);
check('one technology short, the page has its six categories', await B.$$eval('#rs-p-tree .rs-track', l => l.length) === 6 && !(await B.$('#sp-stand')));
check('and the server is not asked', asked === 0, String(asked));

await B.goto('about:blank'); await rewrite(uidB, n => { n.nrp = { ...n.nrp, ...wholeNation().nrp, i: n.nrp.i, ra: Date.now() }; }); await B.evaluate(() => {}); await B.addInitScript(() => { if (location.protocol !== 'about:' && !sessionStorage.getItem('twice')) { sessionStorage.setItem('twice', '1'); localStorage.removeItem('statehood.nation.v1'); } });
await tree(B);
check('with every one, what the server hands out stands in their place', await until(async () => (await text(B, '#sp-stand')) === 'Step A1 for Farland, in place of 6', 20000), await text(B, '#rs-p-tree').then(t => t.slice(0, 200)));
check('the rest of the tree is left out unless its page asks for it', !(await B.$('#rs-p-tree .rs-eras')));
await B.evaluate(() => { window.standRest = true; G.render(); }); check('and is there when it does', !!(await B.$('#rs-p-tree .rs-eras')));
await B.evaluate(() => document.querySelector('.rs-tab[data-v="lab"]').click()); check('the other tabs are the page’s own', await B.$eval('#rs', e => e.dataset.tab) === 'lab');

/* materials, then the study: the page takes over what the server answers, and the save agrees with it */
const has = () => B.evaluate(() => { const { S, rsBal, stockNow } = window.standIn, s = stockNow(S.nation, Date.now()); return { b: rsBal(S.nation, Date.now()), i: s.iron, t: s.timber, zs: S.nation.nrp.zs || 0 }; });
const h0 = await has(), r1 = await B.evaluate(() => window.standIn.spsDo('give', { id: 'a1', m: [500, 500, 500] })), h1 = await has();
/* goods are left out of it: a nation with all of it at once has many new achievements, and each pays in goods */
/* timber: achievements on the way may fill the stores of iron to their ceiling */
check('what was handed in leaves the stores', r1.took.join() === '50,20,10' && Math.abs(h0.t - h1.t - 20) < 1 && (h0.i - h1.i > 9 || h1.i >= 400), JSON.stringify([r1.took, h0, h1]));
await B.evaluate(() => window.standIn.spsDo('start', { id: 'a1' })); const h2 = await has();
check('the study is paid for', Math.abs(h1.b - h2.b - 100) < 1 && h2.zs === 100, JSON.stringify([h1, h2]));
check('and the record says the same after a save', await until(async () => { await B.evaluate(() => G.PG.flushNow && G.PG.flushNow()); const n = (await nationDoc(uidB)).shared; return n.nrp.zs === 100 && Math.abs(n.nrp.rs - 300000) < 0.01; }, 20000), JSON.stringify((await nationDoc(uidB)).shared.nrp).slice(0, 200));
check('a second study there is refused in words', (await B.evaluate(() => window.standIn.spsDo('start', { id: 'a2' }).then(() => '', e => e.message))) === 'A study is under way there: one at a time.');

/* works a step ends sooner (docs/server-pages.md, Hooks), with the game's own cities, missions, museum and teams */
const works = await B.evaluate(() => {
  const { rshSoon, rshSoonDo } = window.EDICTUM_PROBE.researchHooks, H = 36e5, now = Date.now(), cid = G.S.nation.cities[0].id;
  const base = () => { const n = G.clone(G.S.nation); n.cities[0].b = [{ k: 'sawmill', s: now - H, d: now + 5 * H }, { k: 'market', s: now + 5 * H, d: now + 9 * H }]; n.mw = { fl: 1, b: { f: 2, t0: now, t1: now + 900 * H } }; (n.cities[0].b).push({ k: 'library', s: now - H, d: now + 20 * H }); n.ems = { someone: { o: 1, l: 0, s: 0, u: now + 3 * H, us: now - H } }; n.exp = { s: 0, t0: now - H, t1: now + 2 * H }; delete n.exp2; delete n.exp3; return n; };
  const end = (k, id, more = {}) => { const n = base(); n.sx = { f: { soon: 24 }, c: { soon: { k, id, t: now, ...more } } }; const did = rshSoonDo(n, now); return { did, n, left: rshSoon(n, now).map(x => x.k + '|' + x.id) }; };
  const l = rshSoon(base(), now), b = end('b', 'b:' + cid + ':sawmill'), m = end('em', 'someone'), x = end('xp', 'exp:0'), f = l.find(y => y.k === 'mw');
  return { l: l.map(y => [y.k, y.id.replace(cid, 'C'), y.t]), next: b.n.cities[0].b[1].s === now + 20 * H && b.n.cities[0].b[1].d === now + 24 * H, first: b.n.cities[0].b[0].d === now, did: [b.did, m.did, x.did], left: [b.left.length, m.left.length, x.left.length], em: m.n.ems.someone.u === now, xp: x.n.exp.t1 === now, ok: f.ok === (f.d - now <= 24 * H),
    not: [end('b', 'b:' + cid + ':market').did, end('em', 'other').did, end('em', 'someone', { t: now - 3 * H }).did, end('em', 'someone', { t: now - 72 * H }).did, end('b', 'b:nowhere:sawmill').did, f.ok ? false : end('mw', f.id).did], untouched: JSON.stringify(G.S.nation.ems || {}) };
});
check('every work under way is found, the soonest first, and none that waits, nor a Wonder', JSON.stringify(works.l.map(x => x.slice(0, 2))) === JSON.stringify([['xp', 'exp:0'], ['em', 'someone'], ['b', 'b:C:sawmill'], ['mw', 'f2']]), JSON.stringify(works.l));
check('the one that was chosen is done, and the crew goes on with the next', works.first && works.next && works.em && works.xp && works.did.every(Boolean) && works.left.join() === '3,3,3', JSON.stringify(works));
check('nothing else is: a waiting one, one begun later, one too far off, or one long ago', works.not.every(v => v === false) && works.ok, JSON.stringify(works.not));

/* a page that makes a mistake costs nobody the Research page */
await put({ core: `return {view(){throw new Error('stand-in')},tree(){throw new Error('stand-in')}};` });
await tree(B); await B.waitForTimeout(5000);
check('with a page that fails, the six are there as ever', await B.$$eval('#rs-p-tree .rs-track', l => l.length) === 6);
await finish();
