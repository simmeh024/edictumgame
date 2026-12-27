// A browser whose own storage is full (game/parts/js/0410-state-storage.js, spill): the page's copy of the nation goes to
// the browser's database, with the list of its unsaved changes, and is read back at the next visit; when that takes
// nothing either, the page knows that its changes are kept nowhere (unkept) and asks before it closes.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const CODE = cut('const ACT_SKIP=', '/* The account control lives in the Firebase adapter.') + '\n' + cut('function saveLocal(n){', '\n\n') + '\n' + src.match(/\nfunction loadLocal\(\)[^\n]+/)[0] + src.match(/\nif\(window\.__edictum\)\{window\.__edictum\.heldNation=[^\n]+/)[0];
const RES = ['goods', 'food'];
/* room: how many characters the browser's own storage takes; it can change while a page is open */
const storage = (room = 5e6) => { const m = new Map(), o = { m, room, getItem: k => m.has(k) ? m.get(k) : null, removeItem: k => { m.delete(k); },
  setItem(k, v) { let used = k.length; for (const [q, x] of m) if (q !== k) used += q.length + x.length; if (used + v.length > o.room) throw new Error('QuotaExceededError'); m.set(k, String(v)); } }; m.set('edictum.uid', 'me'); return o; };
/* the browser's database, one key-value store; full: it takes nothing; lost: its next connection is a dead one */
const database = () => { const rows = new Map(), o = { rows, full: false, lost: 0, puts: 0, open: async () => ({ transaction() {
  if (o.lost) { o.lost--; throw new Error('InvalidStateError'); }
  const t = { error: null, objectStore: () => ({ put(v, k) { o.puts++; if (o.full) { t.error = new Error('QuotaExceededError'); t.bad = true; } else rows.set(k, structuredClone(v)); return {}; }, get: k => ({ result: rows.get(k) }), delete: k => { rows.delete(k); return {}; } }) };
  setImmediate(() => t.bad ? t.onabort() : t.oncomplete()); return t; } }) }; return o; };
let clock = 1000;
/* a page: its storage and database are the browser's, shared with the page that comes after it */
function page(store, db, { uid, reg = 'meridian' } = {}) {
  if (uid !== undefined) store.m.set('edictum.uid', uid);
  const heard = new Set(), g = new Function('RES', 'localStorage', 'REG', 'open', 'window', `
    const clone=v=>JSON.parse(JSON.stringify(v)),num0=v=>Number(v)||0,OBS=false,PV=null,LS_SUF='',LS_KEY='nation',MAP_VER=6,S={nation:null},mapAhead=()=>false,mapOlder=()=>false,buildOf=d=>d.bv||0;
    let commitNo=0,carried=false,remoteDirty=false,remoteBusy=false,localOld=false,tabPassive=false,told=0;const publishSync=()=>{told++;};
    const saveWithin=(p,ms)=>p,rlfDB=()=>rlfDB.p||(rlfDB.p=open());
    const roundStock=st=>st,stockNow=n=>({...n.stock}),saveRev=n=>n&&Number.isSafeInteger(n._rev)?n._rev:0,normalize=n=>clone(n);
    ${CODE}
    return {S,save:saveLocal,rebase:rebaseActs,left:spillLeft,slot:spillSlot,read:spillRead,held:()=>window.__edictum.heldNation(),forget:()=>window.__edictum.heldEnd(),lost:()=>spillLost,unkept:unkeptNow,spilled:()=>spillOn,carried:()=>carried,passive(){tabPassive=true;},
      act(f){const n=clone(S.nation);f(n);n._stockSet=true;actRecord(n);delete n._stockSet;n.updatedAt=${'++'}window.clock.t;n._dirty=true;S.nation=n;saveLocal(n);commitNo++;},
      start(){S.nation=loadLocal();carried=!!(S.nation&&S.nation._dirty)&&!actsTake(S.nation);spillIn=null;return S.nation;},
      sent(){sentLog.push({t:S.nation.updatedAt,c:commitNo});actsKeep(S.nation);},
      saved(rev){ownActs=[];S.nation._rev=rev;S.nation._dirty=false;saveLocal(S.nation);}};`)(RES, store, { id: reg }, db.open,
    { clock: { get t() { return clock; }, set t(v) { clock = v; } }, __edictum: {}, addEventListener: (k, f) => heard.add(f), removeEventListener: (k, f) => heard.delete(f) });
  g.asks = () => { let asked = false; for (const f of heard) f({ preventDefault() { asked = true; } }); return asked; };
  return g;
}
const settle = async () => { for (let i = 0; i < 12; i++) await new Promise(r => setImmediate(r)); };
const nation = () => ({ name: 'Testland', founded: 5, _rev: 3, updatedAt: 100, motto: 'Old', about: '', stock: { goods: 100, food: 50 }, cities: [] });
/* a page whose storage holds the nation as last saved, and is full to its last character */
const full = async () => { const store = storage(), db = database(), g = page(store, db); g.slot(); g.S.nation = nation(); g.save(g.S.nation); store.room = [...store.m].reduce((s, [k, v]) => s + k.length + v.length, 0); return { store, db, g }; };
const visit = async (store, db, o) => { const h = page(store, db, o); if (h.left()) await h.read(); h.start(); return h; };
const LONG = 'long '.repeat(40);

test('a change that does not fit is there at the next visit, with the list that replays it', async () => {
  const { store, db, g } = await full();
  g.act(n => { n.about = LONG; n.stock.goods -= 5; }); g.act(n => { n.motto = 'New'; });
  assert.equal(g.asks(), true, 'still on its way: closing now would lose it'); assert.equal(g.unkept(), false, 'yet nothing to warn of'); await settle();
  assert.equal(JSON.parse(store.getItem('nation')).about, '', 'the browser\'s own storage has the older copy');
  assert.equal(g.unkept(), false); assert.equal(g.asks(), false, 'kept: nothing to ask');
  assert.equal(g.held().motto, 'New', 'and the account control is given the newer one');
  g.sent(); assert.equal(g.asks(), false, 'the same copy written again, as its save goes: there already');
  const h = await visit(store, db);
  assert.equal(h.S.nation.motto, 'New'); assert.equal(h.S.nation.about, LONG); assert.equal(h.carried(), false, 'every change is in the list');
  const r = h.rebase({ ...nation(), _rev: 4, updatedAt: 5000, mayor: 'Ada', stock: { goods: 90, food: 50 } });
  assert.deepEqual([r.acts, r.clash, r.n.motto, r.n.mayor, r.n.stock.goods], [2, 0, 'New', 'Ada', 85], 'added to another device\'s save');
});

test('a normal visit never asks the database for anything', async () => {
  const store = storage(), db = database(), g = page(store, db); g.S.nation = nation(); g.save(g.S.nation); g.act(n => { n.motto = 'New'; }); await settle();
  assert.equal(db.puts, 0); assert.equal(g.left(), false); assert.equal(page(store, db).left(), false);
  assert.equal(g.held(), null);
});

test('with room again the copy goes back to the browser\'s own storage, and the database is emptied', async () => {
  const { store, db, g } = await full(); g.act(n => { n.about = LONG; }); await settle();
  assert.equal(db.rows.size, 1); store.room = 5e6; g.act(n => { n.motto = 'New'; }); await settle();
  assert.equal(JSON.parse(store.getItem('nation')).motto, 'New'); assert.equal(store.getItem('edictum.spill'), '0'); assert.equal(db.rows.size, 0);
  const h = await visit(store, db); assert.equal(h.S.nation.about, LONG); assert.equal(h.carried(), false);
});

test('when only the list does not fit, it is kept there with its copy', async () => {
  const { store, db, g } = await full(); store.room += 60; g.act(n => { n.motto = 'New'; }); await settle();
  assert.equal(JSON.parse(store.getItem('nation')).motto, 'New', 'the nation comes first');
  const h = await visit(store, db); assert.equal(h.S.nation.motto, 'New'); assert.equal(h.carried(), false);
  db.full = true; const k = await full(); k.db.full = true; k.store.room += 60; k.g.act(n => { n.motto = 'New'; }); await settle();
  assert.equal(k.g.unkept(), false, 'the nation itself is kept: nothing to warn of');
});

test('kept nowhere: the page knows, asks before it closes, and stops once saved or once there is room', async () => {
  const { store, db, g } = await full(); db.full = true; g.act(n => { n.about = LONG; }); await settle();
  assert.equal(g.unkept(), true); assert.equal(g.asks(), true);
  g.saved(4); await settle(); assert.equal(g.unkept(), false, 'the server has it'); assert.equal(g.asks(), false);
  g.act(n => { n.about = LONG + 'more'; }); await settle(); assert.equal(g.asks(), true);
  store.room = 5e6; g.act(n => { n.motto = 'New'; }); await settle(); assert.equal(g.unkept(), false); assert.equal(g.asks(), false);
  const k = await full(); k.db.full = true; k.g.act(n => { n.about = LONG; }); await settle(); k.g.passive(); assert.equal(k.g.asks(), false, 'another tab plays: this one asks nothing');
});

test('a connection the browser closed is opened again', async () => {
  const { store, db, g } = await full(); db.lost = 1; g.act(n => { n.about = LONG; }); await settle();
  assert.equal(g.unkept(), false); assert.equal((await visit(store, db)).S.nation.about, LONG);
});

test('a saved nation that does not fit is kept there too: the next visit has no old copy to call unsaved', async () => {
  const { store, db, g } = await full(); store.room = 5e6; g.act(n => { n.motto = 'On its way'; }); store.room = [...store.m].reduce((s, [k, v]) => s + k.length + v.length, 0) + 5;
  g.act(n => { n.about = LONG; }); g.saved(4); await settle();
  const h = await visit(store, db); assert.equal(h.S.nation._dirty, false); assert.equal(h.S.nation._rev, 4); assert.equal(h.S.nation.about, LONG);
});

test('a copy that is not this visit\'s is left alone and taken away', async () => {
  const spilled = async () => { const f = await full(); f.g.act(n => { n.about = LONG; }); await settle(); return f; };
  const own = { ...nation(), motto: 'Its own' };
  let { store, db } = await spilled(); let h = await visit(store, db, { uid: 'ot' }); assert.equal(h.S.nation.about, '', 'another account'); await settle(); assert.equal(db.rows.size, 0); assert.equal(store.getItem('edictum.spill'), '0');
  ({ store, db } = await spilled()); assert.equal((await visit(store, db, { reg: 'aurelia' })).S.nation.about, '', 'another region');
  const put = async n => { const f = await spilled(); f.store.room = 5e6; f.store.setItem('nation', JSON.stringify(n)); return (await visit(f.store, f.db)).S.nation.motto; };
  assert.equal(await put({ ...own, founded: 6 }), 'Its own', 'another nation');
  assert.equal(await put({ ...own, _rev: 4 }), 'Its own', 'a later save');
  assert.equal(await put({ ...own, updatedAt: 1e9 }), 'Its own', 'a copy an older build\'s page kept since');
  ({ store, db } = await spilled()); store.m.delete('nation'); assert.equal((await visit(store, db)).S.nation.about, LONG, 'no copy left in the browser\'s own storage');
  ({ store, db } = await spilled()); store.m.delete('nation'); assert.equal((await visit(store, db, { uid: '' })).S.nation, null, 'nor an account to say whose it is');
});

test('a nation dissolved while its copy was there leaves nothing', async () => {
  const { store, db, g } = await full(); g.act(n => { n.about = LONG; }); g.S.nation = null; g.save(null); await settle();
  assert.equal(db.rows.size, 0); assert.equal(store.getItem('nation'), null); assert.equal((await visit(store, db)).S.nation, null);
});

test('the game waits for it only when it is there, and the page reloads by itself only when nothing is lost', () => {
  assert.match(src, /if\(spillLeft\(\)\)\{tabClaim\(\);spillRead\(\)\.then\(\(\)=>start\(data\)\);return false;\}/);
  assert.match(src, /if\(r!==false\)alHashOpen\(\)/, 'no page is opened from the address before the nation is read');
  assert.match(src, /window\.__edictum\.unkept=unkeptNow\(\)/); assert.match(src, /function trBusy\(\)\{[^\n]*return unkeptNow\(\)\|\|/);
});

test('a deleted account leaves no copy of its nation in the database, whatever the page still saves', async () => {
  const { store, db, g } = await full(); g.act(n => { n.about = LONG; }); await settle(); assert.equal(db.rows.size, 1);
  g.act(n => { n.motto = 'Just before'; }); await g.forget(); g.act(n => { n.motto = 'Just after'; }); await settle();
  assert.equal(db.rows.size, 0); assert.equal(store.getItem('edictum.spill'), '0'); assert.equal(page(store, db).left(), false);
  const shim = fs.readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8'), i = shim.indexOf('await within(E.heldEnd()'), j = shim.indexOf("'Your nation and account have been deleted.");
  assert.ok(i > 0 && i < j && j - i < 200, 'asked for right before the page leaves');
  /* the database would not have it just then: the next page deletes it */
  const k = await full(); k.g.act(n => { n.about = LONG; }); await settle(); k.db.lost = 2; await assert.rejects(k.g.forget()); assert.equal(k.db.rows.size, 1); assert.equal(k.store.getItem('edictum.spill'), '2');
  const h = page(k.store, k.db); assert.equal(h.left(), false, 'never read again'); h.slot(); await settle(); assert.equal(k.db.rows.size, 0); assert.equal(k.store.getItem('edictum.spill'), '0');
});

test('a copy still to be deleted does not take away the one that comes after it', async () => {
  const { store, db, g } = await full(); g.act(n => { n.about = LONG; }); await settle(); store.m.set('edictum.spill', '2');
  const h = page(store, db); h.start(); h.slot(); h.act(n => { n.about = LONG + 'new'; }); await settle();
  assert.equal(store.getItem('edictum.spill'), '1'); assert.equal((await visit(store, db)).S.nation.about, LONG + 'new');
});

test('a copy the database does not give back: the visit starts from the older one, and the player is told', async () => {
  const { store, db, g } = await full(); g.act(n => { n.about = LONG; }); await settle(); db.lost = 2;
  const h = await visit(store, db); assert.equal(h.lost(), true); assert.equal(h.S.nation.about, ''); assert.equal((await visit(store, db)).lost(), false);
  assert.match(src, /if\(spillLost\)\{spillLost=false;toast\('This browser could not read back/);
});

/* Firestore's notes to the browser's other tabs (firestore_…): one that does not fit stopped it for good, and the page with it */
test('a note of Firestore that does not fit is left out; everything else still says that it did not fit', () => {
  const shim = fs.readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8'), i = shim.indexOf('  function quietNotes() {'), code = shim.slice(i, shim.indexOf('\n  }\n', i) + 5);
  assert.ok(i > 0); assert.ok(shim.indexOf('quietNotes();\n') > 0 && shim.indexOf('quietNotes();\n') < shim.indexOf('fs.enablePersistence('), 'before the offline cache starts');
  class Store { constructor() { this.m = new Map(); this.full = false; } setItem(k, v) { if (this.full) throw new Error('QuotaExceededError'); this.m.set(k, v); return undefined; } }
  new Function('Storage', code + '\nquietNotes();')(Store);
  const s = new Store(); s.setItem('firestore_clients_a', '1'); s.setItem('b', '2'); assert.deepEqual([...s.m], [['firestore_clients_a', '1'], ['b', '2']], 'with room, both are written');
  s.full = true; assert.doesNotThrow(() => s.setItem('firestore_targets_a', '3')); assert.throws(() => s.setItem('statehood.nation.v1', '4'), /Quota/); assert.throws(() => s.setItem('my_firestore_', '5'), /Quota/);
});

/* the account control (src/shim.js) puts a nation in this browser, or takes it away: the next page starts with that, not
   with the copy in the database */
test('a nation the account control takes away, puts back or keeps aside is not undone by the copy in the database', () => {
  const shim = fs.readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n'), lift = name => { const i = shim.indexOf('  function ' + name + '('); assert.ok(i > 0, name); return shim.slice(i, shim.indexOf('\n  }\n', i) + 5); };
  const page = (m, room = 1e9) => {
    const L = { get: k => m.has(k) ? m.get(k) : null, set(k, v) { if (v == null) { m.delete(k); return true; } let used = String(v).length; for (const [a, b] of m) if (a !== k) used += b.length; if (used > room) return false; m.set(k, String(v)); return true; } };
    return new Function('L', `const LS_NATION='n',LS_ACTS='a',LS_SPILL='s',LS_UID='u',LS_PARK='p',SS_FLASH='f',SS={set(){}},A={},location={reload(){}},window={addEventListener(){}};
      const parse=s=>{try{return s?JSON.parse(s):null;}catch(e){return null;}},isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);${lift('leave')}${lift('park')}return {leave,park};`)(L);
  };
  let m = new Map([['n', '{"o":1}'], ['a', 'x'], ['s', '1'], ['u', 'me']]);
  page(m).leave({ nation: null, uid: 'me' }); assert.deepEqual(Object.fromEntries(m), { s: '2', u: 'me' }, 'taken away under the same sign-in: the copy in the database is to be deleted');
  m = new Map([['n', '{"o":1}'], ['a', 'x'], ['s', '1'], ['u', 'me']]);
  page(m).leave({}); assert.equal(m.get('s'), '1', 'only a reload: the copy in the database stays'); assert.equal(m.get('a'), 'x');
  m = new Map([['s', '1'], ['u', 'me']]); page(m).leave({ nation: '{"o":2}', uid: 'you' }); assert.deepEqual(Object.fromEntries(m), { n: '{"o":2}', s: '2', u: 'you' });
  m = new Map([['n', '{}'], ['a', 'x'.repeat(50)], ['u', 'me']]); page(m, 60).leave({ nation: '"' + 'y'.repeat(40) + '"' }); assert.equal(m.get('n').length, 42, 'the list makes room for the nation'); assert.equal(m.has('a'), false); assert.equal(m.has('s'), false);
  /* kept aside for the account it belongs to: the nation as the page has it, or else the older copy */
  m = new Map([['n', '{"o":1}'], ['a', 'x']]); page(m).park('me', { o: 2 }); assert.deepEqual(JSON.parse(m.get('p')).nation, { o: 2 }); assert.equal(m.has('n') || m.has('a'), false);
  m = new Map([['n', '{"o":1}']]); page(m, 80).park('me', { o: 'z'.repeat(90) }); assert.deepEqual(JSON.parse(m.get('p')).nation, { o: 1 });
});
