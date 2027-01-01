// A browser whose own storage (localStorage) is full, with no save getting through (emulators). The page's copy of the
// nation no longer fits there: it goes to the browser's database instead and is read back at the next visit
// (game/parts/js/0410-state-storage.js, spill), and when that fails too the page says so and asks before it closes.
// Until 27 Dec 2026 the change was gone at the next reload, without a word, while the page said it was kept.
//   python3 build.py
//   npx firebase emulators:exec --project demo-edictum --only auth,firestore,functions,hosting "node test/storage-full-e2e.mjs"
import { check, finish, sleep, until, player, open, ownSave, found, localNation, nationDoc, clearEmulators, openAccount } from './lib.mjs';

await clearEmulators();
const A = await player('desktop'); const uid = await open(A); await found(A, 'Fullstore');
const settled = p => until(async () => p.evaluate(() => window.__edictum.syncStatus === 'synced' && G.S.nation && !G.S.nation._dirty && G.S.nation._rev > 0), 30000);
await settled(A);
const st = await A.ctx.storageState({ indexedDB: true });
for (const o of st.origins) o.localStorage = (o.localStorage || []).filter(e => e.name !== 'statehood.nation.v1' && !/^edictum\.(unsaved|acts)/.test(e.name));

const change = (p, k, v) => p.evaluate(([k, v]) => { const n = G.clone(G.S.nation); n[k] = v; G.commit(n); }, [k, v]);
const mine = p => p.evaluate(() => ({ motto: G.S.nation.motto, about: G.S.nation.about, dirty: !!G.S.nation._dirty }));
const cloud = async () => (await nationDoc(uid)).rec;
const both = (motto, about) => until(async () => { const r = await cloud(); return r.motto === motto && r.about === about; }, 25000);
const said = p => p.evaluate(() => window.__said.filter(t => /another device|repeat|unsaved/i.test(t)).join(' | '));
const listen = p => p.addInitScript(() => { window.__said = []; new MutationObserver(() => { for (const t of document.querySelectorAll('.toast, .ed-toast')) if (!window.__said.includes(t.textContent)) window.__said.push(t.textContent); }).observe(document, { childList: true, subtree: true, characterData: true }); });
/* the storage filled to its last character, so that the nation with a longer text in it no longer fits; free: room again */
const fill = p => p.evaluate(() => { let t = localStorage.getItem('zz.fill') || ''; for (let k = 1 << 22; k >= 1; k >>= 1) for (;;) try { localStorage.setItem('zz.fill', t + 'x'.repeat(k)); t += 'x'.repeat(k); } catch (e) { break; } return t.length; });
const free = p => p.evaluate(() => localStorage.removeItem('zz.fill'));
/* each longer than the last, so that it never fits where the last one stood */
let size = 110; const LONG = t => (t + ' ' + 'long '.repeat(60)).slice(0, size += 32) + '.';
/* both at one moment: nothing the page puts away in between makes room. → true when the browser's own storage did not take it */
const changeFull = async (p, k, v) => { await fill(p); return p.evaluate(([k, v]) => { let t = localStorage.getItem('zz.fill') || ''; for (;;) try { localStorage.setItem('zz.fill', t + 'x'); t += 'x'; } catch (e) { break; }
  const n = G.clone(G.S.nation); n[k] = v; G.commit(n); return JSON.parse(localStorage.getItem('statehood.nation.v1') || 'null')?.[k] !== v; }, [k, v]); };

const B = await player('phone', { vp: { width: 390, height: 844 }, storageState: st }); await listen(B);
let off = false;
await B.ctx.route('**/europe-west1/civic', r => off && ['authorizeSave', 'save'].includes(r.request().postDataJSON()?.data?.op) ? r.abort() : r.continue());
const dialogs = []; B.on('dialog', d => { dialogs.push(d.type()); d.accept().catch(() => {}); });
await open(B); await B.waitForFunction(() => window.G && G.S.ownIn === true && G.S.nation, null, { timeout: 90000 }); await settled(B);
/* the page reached the server and read its nation there, however full the storage */
const online = p => until(() => p.evaluate(() => G.S.mode === 'world' && G.S.ownIn === true), 40000);
/* the copy with this in it stands in the browser's database: a busy computer takes a while to write it */
const inDb = (p, t) => until(() => p.evaluate(t => new Promise(ok => { const q = indexedDB.open('edictum-cache', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onerror = () => ok(false);
  q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get('own'); g.onsuccess = () => { ok(!!g.result && String(g.result.n).includes(t)); q.result.close(); }; g.onerror = () => ok(false); }; }), t), 20000);
const reload = async () => { await B.reload(); await B.waitForSelector('.layout'); await B.waitForFunction(() => window.G && G.S.nation); };

// 1. the storage is full and no save gets through: the change is still there after a reload, and goes out later
off = true;
const first = LONG('Written with a full store.');
check('the browser’s own storage did not take the change', await changeFull(B, 'about', first));
check('its database did', await inDb(B, 'Written with a full store'));
await reload();
check('a page with a full store still reaches the server', await online(B));
check('the change is there after a reload', /^Written with a full store/.test((await mine(B)).about || ''), JSON.stringify(await mine(B)).slice(0, 200));
await changeFull(B, 'motto', 'After the reload'); await inDb(B, 'After the reload'); await reload();
check('and so is one made after that reload', (await mine(B)).motto === 'After the reload' && /^Written with a full store/.test((await mine(B)).about || ''), JSON.stringify(await mine(B)).slice(0, 200));
check('and nothing warned: the changes were kept', !(await B.evaluate(() => { const w = document.getElementById('ed-unsaved-warn'); return window.__edictum.unkept || w && !w.hidden && /no room/.test(w.textContent); })));
off = false; await B.evaluate(() => window.dispatchEvent(new Event('online')));
check('both reach the server once saves get through', await both('After the reload', first), JSON.stringify({ motto: (await cloud()).motto, about: (await cloud()).about, mine: await mine(B), said: await said(B) }));
check('and nobody is told of another device', !(await said(B)), await said(B));
await settled(B); await reload(); await settled(B);
check('a reload after that is quiet too', !(await said(B)), await said(B));

// 2. the same, and another device played meanwhile: both are kept
off = true; check('nor the next one', await changeFull(B, 'about', LONG('Again with a full store.'))); await inDb(B, 'Again with a full store'); await B.goto('about:blank');
await until(async () => (await localNation(A)).motto === 'After the reload', 20000);
await change(A, 'motto', 'Meanwhile on the desktop'); await settled(A);
off = false; await open(B); await B.waitForSelector('.layout');
check('another device played meanwhile: both changes are kept', await until(async () => { const r = await cloud(); return r.motto === 'Meanwhile on the desktop' && /^Again with a full store/.test(r.about); }, 25000), JSON.stringify({ motto: (await cloud()).motto, about: (await cloud()).about.slice(0, 40), said: await said(B) }));
check('and nothing asks the player to repeat anything', !/repeat/.test(await said(B)), await said(B));
await settled(B);

// 3. room again: the copy goes back to the browser's own storage
await free(B); await change(B, 'motto', 'Room again'); await settled(B);
check('with room again, the copy is in the browser’s own storage', (await localNation(B)).motto === 'Room again' && await B.evaluate(() => localStorage.getItem('edictum.spill') === '0'));
await reload(); check('and is what the next visit shows', (await mine(B)).motto === 'Room again');

// 4. the database takes nothing either: said at once when no save gets through, and the page asks before it closes
await B.addInitScript(() => { const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (v, k) { if (/^own(\.fr)?$/.test(String(k))) throw new DOMException('full', 'QuotaExceededError'); return put.apply(this, arguments); }; });
await reload(); await settled(B); await B.mouse.click(200, 400);
off = true; dialogs.length = 0;
check('nor one with a database that takes nothing', await changeFull(B, 'about', LONG('Kept nowhere.'))); await B.evaluate(() => G.PG.saveSoon());
const warn = () => B.evaluate(() => { const w = document.getElementById('ed-unsaved-warn'), s = document.querySelector('.ed-sync'); return { banner: w && !w.hidden ? w.textContent : '', tip: s ? s.title : '', unkept: !!window.__edictum.unkept }; });
check('kept nowhere: the page says so', await until(async () => /no room left to keep them/.test((await warn()).banner), 20000), JSON.stringify(await warn()));
check('and no longer says the nation is saved in this browser', !/saved in this browser/.test((await warn()).tip), JSON.stringify(await warn()));
await B.reload().catch(() => {}); await sleep(300);
check('closing or reloading asks first', dialogs.includes('beforeunload'), dialogs.join() || 'no dialog');
await B.waitForSelector('.layout'); await ownSave(B);
await changeFull(B, 'about', LONG('Kept nowhere, then sent.')); await B.evaluate(() => G.PG.saveSoon());
await until(async () => !!(await warn()).banner, 20000);
off = false; await B.evaluate(() => window.dispatchEvent(new Event('online'))); await settled(B);
check('once saved, the warning goes', await until(async () => !(await warn()).banner && !(await warn()).unkept, 20000) && /^Kept nowhere, then sent/.test((await cloud()).about), JSON.stringify(await warn()));
await B.mouse.click(200, 400); dialogs.length = 0; await reload(); check('and closing asks nothing', !dialogs.length, dialogs.join());

// 5. the account is deleted while its nation stands in the database: nothing of it stays in this browser
await B.ctx.close();
await A.reload(); await A.waitForSelector('.layout'); await A.waitForFunction(() => window.G && G.S.ownIn === true && G.S.nation, null, { timeout: 90000 }); await settled(A);
check('on the desktop too, the change goes to the database', await changeFull(A, 'about', LONG('Written before the end.')) && await inDb(A, 'Written before the end'));
await openAccount(A); await A.click('[data-ed="delete"]');
/* should the page never leave, the log says what the dialog told the player and which calls were made and answered */
const asked = []; A.on('response', r => { if (/\/(accounts|referee|civic)$/.test(r.url())) { const d = (() => { try { return r.request().postDataJSON().data || {}; } catch (e) { return {}; } })(); asked.push([r.url().split('/').pop(), d.op, d.step || d.how || '', r.status()].join(' ').trim()); } });
A.on('console', m => { if (m.type() === 'error') asked.push('error: ' + m.text().slice(0, 200)); }); A.on('pageerror', e => asked.push('page error: ' + String(e).slice(0, 200)));
const [left1] = await Promise.all([A.waitForNavigation({ timeout: 90000 }).then(() => '', e => e.message.split('\n')[0]), A.click('[data-ed="delete-yes"]')]);
if (left1) { check('the page leaves once the account is deleted', false, left1 + ' | ' + await A.evaluate(() => (document.querySelector('dialog.ed-dlg[open]') || { textContent: 'no dialog' }).textContent.replace(/\s+/g, ' ')) + ' | ' + asked.join(', ')); await finish(); }
await A.waitForFunction(() => window.G && !G.S.nation, null, { timeout: 60000 });
const left = await A.evaluate(() => new Promise(ok => { const q = indexedDB.open('edictum-cache', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onerror = () => ok('not read'); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').getAllKeys(); g.onsuccess = () => ok({ own: g.result.includes('own'), mark: localStorage.getItem('edictum.spill'), copy: !!localStorage.getItem('statehood.nation.v1') }); }; }));
check('a deleted account leaves no copy of its nation in this browser', left.own === false && left.mark === '0' && !left.copy, JSON.stringify(left));

await finish();
