// Replaying this device's actions onto another device's save (game/edictum.html, actRecord/rebaseActs): each action
// applies whole or not at all, its cost included.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const from = html.indexOf('const ACT_SKIP='), to = html.indexOf('/* The account control lives in the Firebase adapter.');
assert.ok(from > 0 && to > from, 'the replay code is found');
const RES = ['goods', 'food'];
/* store: this browser's storage, shared by a page and the one that loads after it; room: how much it takes */
const storage = (room = 5e6) => { const m = new Map(); return { m, getItem: k => m.has(k) ? m.get(k) : null, removeItem: k => m.delete(k),
  setItem(k, v) { let used = 0; for (const [q, x] of m) if (q !== k) used += x.length; if (used + v.length > room) throw new Error('QuotaExceededError'); m.set(k, String(v)); } }; };
const SAVE_LOCAL = html.slice(html.indexOf('function saveLocal(n){'), html.indexOf('\n\n', html.indexOf('function saveLocal(n){')));
const make = (store = storage(), reg = 'meridian', map = 6) => new Function('RES', 'localStorage', 'REG', 'MAP_VER', `
  const clone=v=>JSON.parse(JSON.stringify(v)),num0=v=>Number(v)||0,OBS=false,PV=null,tabPassive=false,LS_SUF='',LS_KEY='nation',S={nation:null};let commitNo=0,carried=false;
  /* the browser's database (spill, storage-full.test.mjs): none here */
  const saveWithin=p=>p,rlfDB=()=>Promise.reject(new Error('none')),publishSync=()=>{},window={addEventListener(){},removeEventListener(){}},remoteDirty=false,remoteBusy=false;
  const roundStock=st=>Object.fromEntries(RES.map(r=>[r,Math.round(num0(st[r])*100)/100]));
  const stockNow=n=>({...n.stock}),saveRev=n=>n&&Number.isSafeInteger(n._rev)?n._rev:0,normalize=n=>{const c=clone(n);delete c._stockSet;return c;};
  ${html.slice(from, to)}
  ${SAVE_LOCAL}
  return {S,act(n){const r=actRecord(n);n._dirty=true;S.nation=n;saveLocal(n);commitNo++;return r;},rebase:rebaseActs,acts:()=>ownActs,carry(v){carried=v;},carried:()=>carried,broken:()=>ownActsBroken,
    load(){S.nation=JSON.parse(localStorage.getItem(LS_KEY)||'null');carried=!!(S.nation&&S.nation._dirty)&&!actsTake(S.nation);return S.nation;},
    landed(rev){const c=sentLog[sentLog.length-1].c;ownActs=ownActs.filter(a=>a.c>c);if(ownActsBroken&&ownActsBroken<=c)ownActsBroken=0;carried=false;S.nation._rev=rev;S.nation._dirty=ownActs.length>0;saveLocal(S.nation);},
    sent(){sentLog.push({t:S.nation.updatedAt,c:commitNo});actsKeep(S.nation);return JSON.parse(JSON.stringify(S.nation));}};`)(RES, store, { id: reg }, map);

const base = () => ({ name: 'Testland', updatedAt: 1, stock: { goods: 100, food: 50 }, cities: [{ id: 'c1', nm: 'Port', b: [] }], mayor: null, motto: 'Old' });
// one action: a copy of the nation changed by f, with its resources set as an action does (_stockSet)
const play = (g, f) => { const n = JSON.parse(JSON.stringify(g.S.nation)); f(n); n._stockSet = true; g.act(n); };

test('a clashing action is left out whole: no cost without its effect', () => {
  const g = make(); g.S.nation = base();
  play(g, n => { n.mayor = 'Ada'; n.stock.goods -= 15; });
  const cloud = { ...base(), updatedAt: 2, mayor: 'Bo', stock: { goods: 85, food: 50 } };
  const r = g.rebase(cloud);
  assert.equal(r, null, 'nothing left to replay: the old notice and saved copy apply');
});

test('a clashing action is dropped while the others still apply', () => {
  const g = make(); g.S.nation = base();
  play(g, n => { n.mayor = 'Ada'; n.stock.goods -= 15; });
  play(g, n => { n.cities[0].b.push({ k: 'mill', s: 5 }); n.stock.goods -= 20; });
  const cloud = { ...base(), updatedAt: 2, mayor: 'Bo', stock: { goods: 85, food: 50 } };
  const r = g.rebase(cloud);
  assert.equal(r.clash, 1);
  assert.equal(r.n.mayor, 'Bo', 'the other device keeps its mayor');
  assert.equal(r.n.stock.goods, 65, 'only the mill is paid for: 85 - 20');
  assert.deepEqual(r.n.cities[0].b, [{ k: 'mill', s: 5 }]);
});

test('different changes on both devices are both kept, each paid once', () => {
  const g = make(); g.S.nation = base();
  play(g, n => { n.cities[0].b.push({ k: 'mill', s: 5 }); n.stock.goods -= 20; });
  const cloud = { ...base(), updatedAt: 2, motto: 'New', stock: { goods: 90, food: 50 } };
  const r = g.rebase(cloud);
  assert.equal(r.clash, 0);
  assert.equal(r.n.motto, 'New');
  assert.equal(r.n.stock.goods, 70);
});

test('an action the other save no longer affords is left out', () => {
  const g = make(); g.S.nation = base();
  play(g, n => { n.cities[0].b.push({ k: 'mill', s: 5 }); n.stock.goods -= 80; });
  const cloud = { ...base(), updatedAt: 2, motto: 'Spent', stock: { goods: 30, food: 50 } };
  assert.equal(g.rebase(cloud), null);
});

test('an action built on one that was left out is left out too', () => {
  const g = make(); g.S.nation = base();
  play(g, n => { n.mayor = 'Ada'; n.stock.goods -= 15; });
  play(g, n => { n.mayor = 'Ada the Second'; n.stock.goods -= 5; });
  const cloud = { ...base(), updatedAt: 2, mayor: 'Bo', stock: { goods: 85, food: 50 } };
  assert.equal(g.rebase(cloud), null);
});

test('an edit to a city the other save no longer has is left out, cost included', () => {
  const g = make(); g.S.nation = base();
  play(g, n => { n.cities[0].nm = 'Harbour'; n.stock.goods -= 10; });
  play(g, n => { n.motto = 'Kept'; });
  const cloud = { ...base(), updatedAt: 2, cities: [], stock: { goods: 100, food: 50 } };
  const r = g.rebase(cloud);
  assert.equal(r.clash, 1);
  assert.equal(r.n.motto, 'Kept');
  assert.equal(r.n._stockSet, undefined, 'no cost was charged');
  assert.equal(r.n.stock.goods, 100);
});

test('changes carried over from an earlier visit are never replayed: the copy and the notice apply', () => {
  const g = make(); g.S.nation = base(); g.carry(true);
  const cloud = { ...base(), updatedAt: 2, motto: 'Elsewhere' };
  assert.equal(g.rebase(cloud), null, 'even with no action of this visit to replay');
  play(g, n => { n.mayor = 'Ada'; });
  assert.equal(g.rebase(cloud), null);
  g.carry(false);
  assert.ok(g.rebase(cloud), 'once a save has carried them, the actions of this visit replay again');
});

/* CI, flag-designs2 (19 and 21 Nov 2026): a nation founded before the page's first read (so connect set carried: the
   founding is no action, S.nation was null), settled while its first save was on the way. That save landed but its answer
   was lost, and the next one was refused as a conflict with it. The record was this page's own first save (mine): it holds
   the founding, so only the settling after it is replayed. carried was left set, and the page loaded the record instead:
   no capital, the founding edict back on the desk. */
test('this page\'s own save that landed unheard holds what was carried: what came after it is replayed', () => {
  const g = make();
  g.S.nation = { name: 'Peakland', updatedAt: 1, stock: { goods: 100, food: 50 }, loc: null, cities: [], inbox: [{ id: 'fd-settle' }, { id: 'pop-exile' }] };
  g.carry(true);
  const first = g.sent();
  play(g, n => { n.loc = { c: 3, r: 4, m: 5 }; n.cities = [{ id: 'c1', nm: 'Port Alder', b: [] }]; n.inbox = n.inbox.filter(x => x.id !== 'fd-settle'); n.updatedAt = 2; });
  const r = g.rebase({ ...first, _rev: 1 });
  assert.ok(r, 'replayed, not given up');
  assert.equal(r.mine, true, 'known as this page\'s own save: no notice of another device');
  assert.deepEqual(r.n.loc, { c: 3, r: 4, m: 5 }, 'the capital stays where it was settled');
  assert.deepEqual(r.n.cities.map(c => c.id), ['c1']);
  assert.deepEqual(r.n.inbox.map(x => x.id), ['pop-exile'], 'and the founding edict stays answered');
  assert.equal(g.carried(), false, 'what was carried is in that save, as when a save is acknowledged');
  /* another device's save is no such thing: the copy and the notice, as before */
  const h = make();
  h.S.nation = { name: 'Peakland', updatedAt: 1, stock: { goods: 100, food: 50 }, loc: null, cities: [] };
  h.carry(true); h.sent();
  play(h, n => { n.loc = { c: 3, r: 4, m: 5 }; n.updatedAt = 2; });
  assert.equal(h.rebase({ name: 'Peakland', updatedAt: 7, stock: { goods: 100, food: 50 }, loc: null, cities: [], _rev: 1 }), null);
  assert.equal(h.carried(), true);
});

/* The list kept in this browser (actsKeep, actsTake; 26 Dec 2026): a visit that ended before its changes were saved is
   replayed by the next one. at: each change has a time of its own, as commit gives it. */
let clock = 1000;
const at = (g, f) => play(g, n => { f(n); n.updatedAt = ++clock; });
const first = store => { const g = make(store); g.S.nation = { ...base(), founded: 5, _rev: 3, log: [], dec: 4 }; return g; };

test('changes made before the page was closed are replayed by the next visit, each paid once', () => {
  const store = storage(), g = first(store);
  at(g, n => { n.motto = 'Made offline'; n.stock.goods -= 5; }); at(g, n => { n.cities[0].b.push({ k: 'mill', s: 5 }); n.stock.goods -= 20; });
  const h = make(store); h.load();
  assert.equal(h.carried(), false, 'every unsaved change is in the list');
  at(h, n => { n.mayor = 'Ada'; });
  const r = h.rebase({ ...base(), founded: 5, _rev: 4, updatedAt: 1500, about: 'Elsewhere', stock: { goods: 90, food: 50 } });
  assert.equal(r.acts, 3); assert.equal(r.clash, 0); assert.equal(r.mine, false);
  assert.deepEqual([r.n.motto, r.n.about, r.n.mayor, r.n.cities[0].b.length, r.n.stock.goods], ['Made offline', 'Elsewhere', 'Ada', 1, 65]);
});

test('a save the closed page never heard of is known as its own: only what came after it is replayed', () => {
  const store = storage(), g = first(store);
  at(g, n => { n.motto = 'Sent'; n.stock.goods -= 5; }); const sent = g.sent();
  at(g, n => { n.mayor = 'Ada'; n.stock.goods -= 10; });
  const h = make(store); h.load();
  const r = h.rebase({ ...sent, _rev: 4, _dirty: false });
  assert.equal(r.mine, true, 'no word of another device'); assert.equal(r.acts, 1); assert.equal(r.n.mayor, 'Ada'); assert.equal(r.n.stock.goods, 85);
});

test('what such a save carried is not done twice when another device saved on top of it, nor is it a clash', () => {
  const store = storage(), g = first(store);
  at(g, n => { n.motto = 'Sent'; n.log.unshift({ t: 11, k: 'act' }); n.stock.goods -= 5; }); at(g, n => { n.mayor = 'Ada'; }); g.sent();
  at(g, n => { n.cities[0].b.push({ k: 'mill', s: 5 }); n.stock.goods -= 20; });
  const h = make(store); h.load();
  const r = h.rebase({ ...base(), founded: 5, _rev: 5, updatedAt: 9000, motto: 'Changed since, elsewhere', mayor: 'Ada', log: [{ t: 12, k: 'other' }, { t: 11, k: 'act' }], stock: { goods: 95, food: 50 } });
  assert.equal(r.clash, 0); assert.equal(r.acts, 1, 'the mill alone'); assert.equal(r.n.stock.goods, 75); assert.equal(r.n.motto, 'Changed since, elsewhere'); assert.equal(r.n.log.length, 2);
});

test('resources spent alone in a save that may have landed are not charged again', () => {
  const store = storage(), g = first(store);
  at(g, n => { n.stock.goods -= 30; }); g.sent();
  const h = make(store); h.load();
  assert.equal(h.rebase({ ...base(), founded: 5, _rev: 5, updatedAt: 9000, stock: { goods: 70, food: 50 } }), null, 'kept as a copy instead');
});

test('a list that does not fit the copy is not used', () => {
  const kept = change => { const store = storage(), g = first(store); at(g, n => { n.motto = 'Mine'; }); change(store, g); return store; };
  const carried = (store, reg, map) => { const h = make(store, reg, map); h.load(); return h.carried(); };
  assert.equal(carried(kept(() => {})), false, 'it fits');
  assert.equal(carried(kept(() => {}), 'aurelia'), true, 'another region');
  assert.equal(carried(kept(() => {}), 'meridian', 7), true, 'an older map');
  const copy = f => (store, g) => store.setItem('nation', JSON.stringify(f({ ...g.S.nation })));
  assert.equal(carried(kept(copy(n => ({ ...n, updatedAt: n.updatedAt + 1 })))), true, 'the copy was saved since by a page that keeps no list');
  assert.equal(carried(kept(copy(n => ({ ...n, _rev: 0 })))), true, 'set back to a new record (signing in)');
  assert.equal(carried(kept(copy(n => ({ ...n, founded: 6 })))), true, 'another nation');
  assert.equal(carried(kept(store => store.removeItem('edictum.acts'))), true, 'none kept');
  assert.equal(carried(kept(store => store.setItem('edictum.acts', '{"v":1,'))), true, 'cut off');
  assert.equal(carried(kept((store, g) => { g.carry(true); at(g, n => { n.mayor = 'Ada'; }); })), true, 'what was carried stays carried');
});

test('once a save has carried everything the list is gone, and the rest stays in it until then', () => {
  const store = storage(), g = first(store);
  at(g, n => { n.motto = 'One'; }); g.sent(); at(g, n => { n.mayor = 'Ada'; });
  g.landed(4); assert.equal(JSON.parse(store.getItem('edictum.acts')).a.length, 1);
  g.sent(); g.landed(5); assert.equal(store.getItem('edictum.acts'), null);
});

test('a founding no save has carried: what follows it is never put on another record', () => {
  const store = storage(), g = make(store);
  g.act({ ...base(), founded: 7, _rev: 0, updatedAt: ++clock }); at(g, n => { n.motto = 'Second'; });
  const h = make(store); h.load();
  assert.ok(h.broken() < 0, 'known as not read');
  assert.equal(h.rebase({ ...base(), founded: 7, _rev: 1, updatedAt: 9000 }), null);
  const s = storage(), p = make(s); p.act({ ...base(), founded: 7, _rev: 0, updatedAt: ++clock }); const sent = p.sent(); at(p, n => { n.motto = 'Second'; });
  const q = make(s); q.load();
  assert.equal(q.rebase({ ...sent, _rev: 1, _dirty: false }).n.motto, 'Second', 'its own first save, landed unheard, holds the founding');
});

test('with the browser’s storage full the nation is kept and its list left out, never the other way round', () => {
  const store = storage(2600), g = first(store);
  for (let i = 0; i < 12; i++) at(g, n => { n.motto = 'Change ' + i; n.about = 'x'.repeat(100 + i); });
  assert.equal(JSON.parse(store.getItem('nation')).motto, 'Change 11', 'the last change is in the copy');
  const h = make(store); h.load();
  assert.equal(h.rebase({ ...base(), founded: 5, _rev: 4, updatedAt: 9000 }), null, 'without the whole list nothing is replayed: the copy and the notice');
  const big = storage(), k = first(big);
  for (let i = 0; i < 4; i++) at(k, n => { n.about = String(i).repeat(200000); });
  const kept = JSON.parse(big.getItem('edictum.acts')); assert.equal(kept.a.length, 0, 'a list past its room is left out'); assert.ok(kept.b > 0, 'and says so');
});

/* An edict answered on each device (26 Dec 2026): both change the count of decisions, the same figures and the same capped
   lists, so held to exact values one of the two was always a clash. answer: the changes answering makes (game answer) */
const desk = more => ({ ...base(), founded: 5, _rev: 3, dec: 4, drAt: 100, issueClock: 50, issueSeq: 2, iseen: [1], isd: [9], s: { edu: 50, tax: 30, happy: 98 }, budget: { edu: 8 }, policies: {},
  log: Array.from({ length: 60 }, (_, i) => ({ t: 90 - i, k: 'old' })), answered: Array.from({ length: 80 }, (_, i) => ({ id: 'old' + i, o: 0, t: i + 1, fx: '' })), inbox: [{ id: 'space', at: 40 }, { id: 'schools', at: 45 }], ...more });
const answer = (n, id, t, fx) => { const i = n.inbox.findIndex(x => x.id === id); n.inbox.splice(i, 1); n.answered = n.answered.concat({ id, o: 0, t, fx: id }).slice(-80); n.dec++; n.drAt = t; n.issueClock = t; n.iseen.push(t); n.isd.push(t);
  n.log = [{ t, k: 'cat', a: id }, ...n.log].slice(0, 60); fx(n); };
const phone = store => { const g = make(store); g.S.nation = desk(); at(g, n => { answer(n, 'space', 200, m => { m.s.edu += 2; m.s.tax += 1.5; m.s.happy += 1.5; m.budget.edu += 3; m.policies.space = true; }); n.stock.goods -= 5; }); return g; };
const desktop = (id, f) => { const n = desk({ _rev: 4, updatedAt: 9000 }); answer(n, id, 300, f); return n; };

test('an edict answered on each device: both are answered, and what they did to a figure is added up', () => {
  const r = phone().rebase(desktop('schools', m => { m.s.edu += 4; m.s.tax -= 1; m.s.happy += 1; m.budget.edu += 1; }));
  assert.equal(r.clash, 0); assert.equal(r.acts, 1);
  assert.deepEqual([r.n.s.edu, r.n.s.tax, r.n.s.happy], [56, 30.5, 100], 'a figure stays within its bounds');
  assert.equal(r.n.budget.edu, 12); assert.equal(r.n.dec, 6); assert.equal(r.n.policies.space, true); assert.deepEqual(r.n.inbox, []);
  assert.equal(r.n.drAt, 300, 'a clock keeps its later time'); assert.equal(r.n.stock.goods, 95, 'its cost is paid once');
  assert.deepEqual(r.n.answered.slice(-2).map(x => x.id), ['space', 'schools'], 'in the order answered'); assert.equal(r.n.answered.length, 80);
  assert.deepEqual(r.n.log.slice(0, 2).map(x => x.a), ['schools', 'space'], 'the log newest first'); assert.equal(r.n.log.length, 60);
});

test('the same edict answered on both: the other device’s answer stands and nothing of this one is added', () => {
  assert.equal(phone().rebase(desktop('space', m => { m.s.edu -= 5; })), null, 'kept as a copy instead');
});

test('an answer the other save already holds is not given twice', () => {
  const store = storage(), g = phone(store), sent = g.sent(); at(g, n => { n.motto = 'After it'; });
  const h = make(store); h.load();
  const r = h.rebase({ ...sent, _rev: 5, updatedAt: 9000, about: 'Elsewhere' });
  assert.equal(r.acts, 1); assert.equal(r.clash, 0); assert.deepEqual([r.n.dec, r.n.s.edu, r.n.stock.goods, r.n.motto], [5, 52, 95, 'After it']);
});

test('an edict whose other changes no longer fit is left out whole', () => {
  const r = phone().rebase(desktop('schools', m => { m.policies.space = 'other'; m.s.edu += 4; }));
  assert.equal(r, null, 'the policy it set was set otherwise');
  const g = phone(); at(g, n => { n.motto = 'Still kept'; });
  const q = g.rebase(desktop('schools', m => { m.policies.space = 'other'; m.s.edu += 4; }));
  assert.equal(q.clash, 1); assert.deepEqual([q.n.motto, q.n.s.edu, q.n.dec, q.n.stock.goods], ['Still kept', 54, 5, 100]);
});

test('a figure changed by anything but an edict is still held to the value it had', () => {
  const g = make(); g.S.nation = desk(); at(g, n => { n.budget.edu = 20; });
  assert.equal(g.rebase(desk({ _rev: 4, updatedAt: 9000, budget: { edu: 9 } })), null, 'a budget set by hand on both: the newer save stays');
});

test('a log entry made on each device is kept from both, though the log was full', () => {
  const g = make(); g.S.nation = desk(); at(g, n => { n.log = [{ t: 150, k: 'mine' }, ...n.log].slice(0, 60); n.motto = 'Mine'; });
  const o = desk({ _rev: 4, updatedAt: 9000 }); o.log = [{ t: 160, k: 'theirs' }, ...o.log].slice(0, 60);
  const r = g.rebase(o); assert.equal(r.clash, 0); assert.deepEqual(r.n.log.slice(0, 2).map(x => x.k), ['theirs', 'mine']); assert.equal(r.n.log.length, 60);
});

/* The same values can come from two different actions (review of the change of 26 Dec 2026): an exchange on the nation
   market leaves the day's total and its tallies, no time and no entry */
const market = more => ({ ...base(), founded: 5, _rev: 3, mkt: { d: 9, q: 10 }, tly: { mkt: 1 }, stock: { goods: 100, food: 50, iron: 40 }, ...more });
const exchange = (n, give) => { n.mkt = { d: 9, q: n.mkt.q + 20 }; n.tly = { mkt: n.tly.mkt + 1 }; n.stock[give] -= 20; n.stock.food += 10; };

test('an exchange on each device for the same amount: never dropped without a word, nor paid twice', () => {
  const store = storage(), g = make(store); g.S.nation = market(); at(g, n => exchange(n, 'goods'));
  const other = market({ _rev: 4, updatedAt: 9000 }); exchange(other, 'iron');
  assert.equal(g.rebase(other), null, 'kept as a copy, and said');
  at(g, n => { n.motto = 'And this'; }); g.sent(); /* sent and refused, as in an ordinary conflict */
  const r = g.rebase(other);
  assert.equal(r.clash, 1); assert.equal(r.n.motto, 'And this'); assert.deepEqual([r.n.stock.goods, r.n.stock.iron, r.n.stock.food, r.n.mkt.q], [100, 20, 60, 30], 'the other device’s exchange stands alone');
});

test('a paid action known by an entry or a time of its own is simply in, though a number changed with it', () => {
  const T = Date.UTC(2026, 11, 26, 9) + 123, start = () => market({ spare: ['urn', 'mask'], lvl: { mill: { n: 1 } } });
  for (const f of [n => { n.lvl.mill = { n: 2, s: T }; n.stock.goods -= 20; }, n => { n.spare = ['mask']; n.tly = { mkt: 1, sold: 1 }; n.stock.goods += 5; }]) {
    const g = make(); g.S.nation = start(); at(g, f); at(g, n => { n.mayor = 'Ada'; });
    const other = { ...start(), _rev: 5, updatedAt: 9000, motto: 'On top' }; f(other);
    const r = g.rebase(other); assert.equal(r.clash, 0); assert.equal(r.acts, 1); assert.equal(r.n.mayor, 'Ada'); assert.deepEqual({ ...r.n.stock }, { ...other.stock });
  }
});

test('a list started on both devices: different entries join, the same one is not paid twice', () => {
  const g = make(); g.S.nation = market(); at(g, n => { n.kits = ['tent']; n.stock.goods -= 20; });
  const other = list => ({ ...market({ _rev: 4, updatedAt: 9000 }), kits: list, stock: { goods: 80, food: 50, iron: 40 } });
  const r = g.rebase(other(['lamp'])); assert.deepEqual(r.n.kits, ['lamp', 'tent']); assert.equal(r.n.stock.goods, 60);
  at(g, n => { n.motto = 'After it'; });
  const s = g.rebase(other(['lamp', 'tent'])); assert.equal(s.clash, 0); assert.deepEqual(s.n.kits, ['lamp', 'tent']); assert.equal(s.n.stock.goods, 80); assert.equal(s.n.motto, 'After it');
});
