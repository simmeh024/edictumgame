// Changes made just after a reload, or without a connection before another device played, are kept (emulators). The page
// keeps the list of what the player did since the last confirmed save beside its copy of the nation in this browser
// (game/parts/js/0410-state-storage.js, actsKeep), so the next visit replays it onto a newer save (rebaseActs), as an
// open page always has. Until 26 Dec 2026 that list went with the page: the changes were set aside as a copy, with
// "Please repeat your unsaved changes", though nothing the other device did touched them.
//   python3 build.py
//   npx firebase emulators:exec --project demo-edictum --only auth,firestore,functions,hosting "node test/edits-kept-e2e.mjs"
import { check, finish, sleep, until, player, open, ownSave, found, localNation, nationDoc, clearEmulators } from './lib.mjs';

const PHONE = { vp: { width: 390, height: 844 } };
await clearEmulators();
const A = await player('desktop'); const uid = await open(A); await found(A, 'Keepfast');
const settled = p => until(async () => { const n = await localNation(p); return n && n._rev > 0 && !n._dirty && await p.evaluate(() => window.__edictum.syncStatus === 'synced'); }, 30000);
await settled(A);
const st = await A.ctx.storageState({ indexedDB: true });
for (const o of st.origins) o.localStorage = (o.localStorage || []).filter(e => e.name !== 'statehood.nation.v1' && !/^edictum\.(unsaved|acts)/.test(e.name));

/* one change, as an action makes it */
const change = (p, k, v) => p.evaluate(([k, v]) => { const n = G.clone(G.S.nation); n[k] = v; G.commit(n); }, [k, v]);
const cloud = async () => (await nationDoc(uid)).rec;
const copies = p => p.evaluate(uid => { const o = JSON.parse(localStorage.getItem('edictum.unsaved.' + uid) || 'null'); return o ? [o].concat(o.prev || []).map(c => ({ motto: c.nation.motto, about: c.nation.about })) : []; }, uid);
/* every notice the page has shown since it loaded */
const listen = p => p.addInitScript(() => { window.__said = []; new MutationObserver(() => { for (const t of document.querySelectorAll('.toast, .ed-toast')) if (!window.__said.includes(t.textContent)) window.__said.push(t.textContent); }).observe(document, { childList: true, subtree: true, characterData: true }); });
const said = async p => (await p.evaluate(() => window.__said)).filter(t => /another device|repeat|unsaved/i.test(t)).join(' | ');
/* the saves of a page: held on the way there (hold), answered with nothing though they landed (deaf), or refused a connection (off) */
const saves = async p => {
  const o = { mode: 'on', held: 0, landed: 0, let: () => {} };
  await p.ctx.route('**/europe-west1/civic', async route => {
    if (!['authorizeSave', 'save'].includes(route.request().postDataJSON()?.data?.op) || o.mode === 'on') return route.continue();
    if (o.mode === 'off') return route.abort();
    if (o.mode === 'deaf') { const r = await route.fetch().catch(() => null); if (r) o.landed++; return; }
    o.held++; await new Promise(res => { o.let = res; }); /* on its way: it lands though the page that sent it is gone */ const r = await route.fetch().catch(() => null); if (r) o.landed++; return r ? route.fulfill({ response: r }).catch(() => {}) : route.abort().catch(() => {});
  });
  return o;
};
const B = await player('phone', { ...PHONE, storageState: st }); await listen(B); await listen(A);
const net = await saves(B);
await open(B); await ownSave(B); await settled(B);
const reload = async () => { await B.reload(); await B.waitForSelector('.layout'); };
const clean = async () => { net.mode = 'on'; net.let(); await settled(B); await settled(A); await B.evaluate(uid => localStorage.removeItem('edictum.unsaved.' + uid), uid); };
const both = (motto, about) => until(async () => { const r = await cloud(); return r.motto === motto && r.about === about; }, 25000);

// 1. offline, closed, then another device plays: both are kept
net.mode = 'off'; await change(B, 'motto', 'Made offline'); await sleep(400);
await B.goto('about:blank');
await change(A, 'about', 'Written on the desktop'); await settled(A);
net.mode = 'on'; await open(B); await B.waitForSelector('.layout');
check('offline, closed, then another device: both changes reach the server', await both('Made offline', 'Written on the desktop'), JSON.stringify({ motto: (await cloud()).motto, about: (await cloud()).about, said: await said(B), copies: await copies(B) }));
check('and nothing asks the player to repeat anything', !/repeat/.test(await said(B)) && !(await copies(B)).length, await said(B));
await clean();

// 2. a change made at once after a reload, while the change before it is still on its way: it lands after the reload
net.mode = 'hold'; net.held = net.landed = 0; await change(B, 'motto', 'Before the reload'); await until(() => net.held > 0, 15000);
const late = net.let; await reload(); await change(B, 'about', 'Right after the reload'); late();
await until(() => net.landed > 0, 15000); net.mode = 'on'; net.let();
check('a change just after a reload is kept with the one before it', await both('Before the reload', 'Right after the reload'), JSON.stringify({ landed: net.landed, motto: (await cloud()).motto, about: (await cloud()).about, said: await said(B), copies: await copies(B) }));
check('and nothing is said of another device', !(await said(B)) && !(await copies(B)).length, await said(B) + JSON.stringify(await copies(B)));
await clean();

// 2b. a change made before the page has read its record, and another device saves before it goes out
let readLet = null; const readGate = new Promise(r => { readLet = r; }), read = async route => { await readGate; return route.continue().catch(() => {}); };
await B.ctx.route(/documents:(batchGet|runQuery)|\/documents\/nations\//, read);
await reload(); net.mode = 'hold'; net.held = 0; await change(B, 'motto', 'Before the first read');
check('the page has not read its record yet', await B.evaluate(() => !G.S.ownIn));
readLet(); await until(() => net.held > 0, 20000);
await change(A, 'about', 'Saved in between'); await settled(A);
net.mode = 'on'; net.let();
check('a change made before the first read is kept when another device saved first', await both('Before the first read', 'Saved in between'), JSON.stringify({ motto: (await cloud()).motto, about: (await cloud()).about, said: await said(B), copies: await copies(B) }));
await B.ctx.unroute(/documents:(batchGet|runQuery)|\/documents\/nations\//, read);
await clean();

// 3. the save landed, but the page was closed before it heard: only what came after it is replayed, and nobody is warned
net.mode = 'deaf'; net.landed = 0; await change(B, 'motto', 'Landed unheard'); await until(() => net.landed > 0, 15000);
await change(B, 'about', 'After the save that landed'); await reload(); net.mode = 'on';
check('a save that landed unheard: what came after it is kept', await both('Landed unheard', 'After the save that landed'), JSON.stringify({ motto: (await cloud()).motto, about: (await cloud()).about, said: await said(B), copies: await copies(B) }));
check('and it is not taken for another device', !(await said(B)) && !(await copies(B)).length, await said(B) + JSON.stringify(await copies(B)));
await clean();

// 4. the same, and then another device played on: nothing of the first save is done twice, and nobody is warned
net.mode = 'deaf'; net.landed = 0;
await B.evaluate(() => { const n = G.clone(G.S.nation); n.motto = 'Paid once'; n.log.unshift({ t: Date.now(), k: 'zz', a: 'once' }); n.stock = { ...n.stock, goods: (n.stock.goods || 0) + 7 }; n._stockSet = true; G.commit(n); });
await until(() => net.landed > 0, 15000); await B.goto('about:blank');
await until(async () => (await localNation(A)).motto === 'Paid once', 20000);
await change(A, 'about', 'Played on at the desktop'); await settled(A);
const once = (await cloud()).log.filter(x => x.a === 'once').length;
net.mode = 'on'; await open(B); await B.waitForSelector('.layout'); await settled(B); await sleep(2500);
check('a save heard of by the other device only is not done again', once === 1 && (await cloud()).log.filter(x => x.a === 'once').length === 1 && await both('Paid once', 'Played on at the desktop'), JSON.stringify(await said(B)));
check('and no copy is set aside for it', !(await copies(B)).length && !/repeat/.test(await said(B)), JSON.stringify(await copies(B)) + await said(B));
await clean();

// 5. both changed the same thing: the save already in the cloud stays, the other is a copy, and the player is told
net.mode = 'off'; await change(B, 'motto', 'The phone’s motto'); await sleep(400); await B.goto('about:blank');
await change(A, 'motto', 'The desktop’s motto'); await settled(A);
net.mode = 'on'; await open(B); await B.waitForSelector('.layout');
check('the same thing changed on both: the newer save stays', await until(async () => (await localNation(B)).motto === 'The desktop’s motto', 20000) && (await cloud()).motto === 'The desktop’s motto');
check('and the other is kept as a copy, and said', await until(async () => (await copies(B)).some(c => c.motto === 'The phone’s motto'), 10000) && /account menu/.test(await said(B)), JSON.stringify(await copies(B)) + await said(B));
await clean();

// 6. edicts answered on both devices
const answer = (p, i) => p.evaluate(i => { const e = G.S.nation.inbox[i], t = e && e.id; if (!t) return null; G.answer(t, 0); return t; }, i);
net.mode = 'off'; const desk = (await localNation(B)).inbox.map(e => e.id);
const onPhone = await answer(B, 0); await sleep(400); await B.goto('about:blank');
const onDesk = await answer(A, 1); await settled(A);
net.mode = 'on'; await open(B); await B.waitForSelector('.layout'); await settled(B); await sleep(2000);
const end = await cloud();
check('an edict answered on each device: both are answered', onPhone && onDesk && onPhone !== onDesk && !end.inbox.some(e => e.id === onPhone || e.id === onDesk), JSON.stringify({ desk, onPhone, onDesk, left: end.inbox.map(e => e.id), said: await said(B), copies: (await copies(B)).length }));

await finish();
