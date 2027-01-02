// Firestore security rules tests. Run with the emulator:
//   npm run test:rules
// (that is: firebase emulators:exec --only firestore "node --test test/rules.test.mjs")
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test, before, after, beforeEach } from 'node:test';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';
import { setLogLevel } from 'firebase/firestore';

setLogLevel('error'); // denied writes are expected here; keep the SDK's warnings out of the report

const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const NOW = () => firebase.firestore.FieldValue.serverTimestamp();
const AGO = ms => firebase.firestore.Timestamp.fromMillis(Date.now() - ms);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let env;

// the documents src/shim.js writes for one save
const nation = (name, extra = {}) => {
  const rec = { name, reg: extra.reg || 'meridian', updatedAt: Date.now(), pop: 1200, dsp: { a: [[1, 2], [3, 4]] } };
  return { v: 1, j: JSON.stringify(rec), reg: rec.reg, name, updatedAt: rec.updatedAt, ts: NOW(), pop: 1200, army: 40, cl: 3, ...extra };
};
const summaryOf = (n, extra = {}) => ({ reg: n.reg, name: n.name, pop: n.pop ?? 1200, t: n.updatedAt, ...extra });
const privateOf = (n, extra = {}) => ({ j: JSON.stringify({ inbox: [], tly: { a: 1 } }), t: n.updatedAt, ts: NOW(), ...extra });
const spaceOf = (n, extra = {}) => ({ reg: n.reg, name: n.name, t: n.updatedAt, j: JSON.stringify({ sp: { moon: {} } }), ts: NOW(), ...extra });
async function save(db, uid, n, { summary = summaryOf(n), space = null, priv = null, own = null, approved = true, sk = null, stamps = [] } = {}) {
  if(n&&approved)await env.withSecurityRulesDisabled(async ctx=>{
    const admin=ctx.firestore(),current=await admin.doc('nations/'+uid).get();
    if(n.rev===undefined)n.rev=(current.exists&&current.data().rev||0)+1;
    n.permit=crypto.randomUUID();
    const fields=Object.fromEntries(['j','reg','name','pop','army','cl','updatedAt','rev'].filter(k=>n[k]!==undefined).map(k=>[k,n[k]]));
    await admin.doc('nationPermits/'+uid+'/requests/'+n.permit).set({...fields,...(sk?{sk}:{}),exp:firebase.firestore.Timestamp.fromMillis(Date.now()+120000)});
  });
  const b = db.batch();
  if (n) b.set(db.doc('nations/' + uid), n);
  if (summary) b.set(db.doc('summaries/' + uid), summary);
  if (priv) b.set(db.doc('nationx/' + uid), priv);
  if (own) b.set(db.doc('nationp/' + uid), own);
  for (const k of stamps) b.set(db.doc('stamps/' + (n ? n.reg : 'meridian') + '/' + k + '/' + uid), { t: NOW() });
  if (space) b.set(db.doc('space/' + uid), space);
  return b.commit();
}
function post(db, uid, reg, x, { limits = true, extra = {} } = {}) {
  const b = db.batch();
  b.set(db.collection('boards/' + reg + '/posts').doc(), { a: uid, t: NOW(), x, ...extra });
  if (limits) b.set(db.doc('limits/' + uid), { p: NOW() });
  return b.commit();
}

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-edictum-rules', firestore: { rules } });
});
after(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore(), n = nation('Bobland', { ts: AGO(60000) });
    await db.doc('nations/bob').set(n);
    await db.doc('summaries/bob').set(summaryOf(n));
    await db.doc('space/bob').set(spaceOf(n, { ts: AGO(60000) }));
    await db.doc('boards/meridian/posts/p1').set({ a: 'bob', t: AGO(60000), x: 'Hello from Bobland' });
    const c = nation('Carolia', { reg: 'frostmarch', ts: AGO(60000) });
    await db.doc('nations/carol').set(c);
    await db.doc('summaries/carol').set(summaryOf(c));
    await db.doc('other/x').set({ a: 1 });
    await db.doc('rmb/bob').set({ posts: [] });
  });
});

const anon = () => env.unauthenticatedContext().firestore();
const as = (uid, claims) => env.authenticatedContext(uid, claims).firestore();

test('expanded storage allows supported saves and refuses older clients dropping its version guard', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const n = nation('Bobland', { storageV: 1, ts: AGO(60000) });
    await ctx.firestore().doc('nations/bob').set(n);
    await ctx.firestore().doc('summaries/bob').set(summaryOf(n));
  });
  await assertFails(save(as('bob'), 'bob', nation('Bobland')));
  await assertSucceeds(save(as('bob'), 'bob', nation('Bobland', { storageV: 1 })));
});

test('legacy nations may adopt expanded storage without invalidating other legacy saves', async () => {
  await assertSucceeds(save(as('bob'), 'bob', nation('Bobland', { storageV: 1 })));
  await assertSucceeds(save(as('alice'), 'alice', nation('Aliceland')));
  await assertSucceeds(save(as('dana'), 'dana', nation('Danaland', { storageV: 1 })));
});

test('expanded storage version rejects invalid or downgraded values', async () => {
  for (const storageV of [0, 2, '1', null]) await assertFails(save(as('alice'), 'alice', nation('Aliceland', { storageV })));
});

// mv (src/shim.js, encode): the map version the saving page numbers hexes on. A page of an older map never saves over a
// record a newer map's page saved (Lévice, 19 Nov 2026: a tab on map 4 read its own map-5 record as lost land and saved that)
test('a save from an older map cannot go over a record a newer map saved', async () => {
  await assertSucceeds(save(as('bob'), 'bob', nation('Bobland', { mv: 5 })));
  await sleep(1100);
  await assertSucceeds(save(as('bob'), 'bob', nation('Bobland'))); // a build from before mv counts as map 5
  await env.withSecurityRulesDisabled(async ctx => {
    const n = nation('Bobland', { mv: 6, rev: 9, ts: AGO(60000) });
    await ctx.firestore().doc('nations/bob').set(n);
    await ctx.firestore().doc('summaries/bob').set(summaryOf(n));
  });
  await assertFails(save(as('bob'), 'bob', nation('Bobland', { mv: 5 })));
  await assertFails(save(as('bob'), 'bob', nation('Bobland')));
  await assertSucceeds(save(as('bob'), 'bob', nation('Bobland', { mv: 6 })));
  await sleep(1100);
  await assertSucceeds(save(as('bob'), 'bob', nation('Bobland', { mv: 7 }))); // and a newer map still may
  await assertSucceeds(save(as('alice'), 'alice', nation('Aliceland', { mv: 5 }))); // a new record names its map
  for (const mv of [0, 1000, '5', 5.5, null]) await assertFails(save(as('dana'), 'dana', nation('Danaland', { mv })));
});

test('disabled regions reject founding, saves, moves out and posts without deleting existing records', async () => {
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('regionStatus/meridian').set({ enabled: false }));
  await assertFails(save(as('alice'), 'alice', nation('Aliceland')));
  await assertFails(save(as('bob'), 'bob', nation('Bobland')));
  await assertFails(save(as('bob'), 'bob', nation('Bobland', { reg: 'frostmarch' })));
  await assertFails(post(as('bob'), 'bob', 'meridian', 'Still playing'));
  await assertSucceeds(anon().doc('nations/bob').get());
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('regionStatus/meridian').set({ enabled: true }));
  await assertSucceeds(save(as('alice'), 'alice', nation('Aliceland')));
});
test('the front page’s figures and maps are public to read and the server’s alone to write; the job’s memory is nobody’s', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('home/live').set({ v: 1, at: 1, c: { n: 1, a: 1, e: 0 }, r: {}, ev: [] });
    await ctx.firestore().doc('homeState/main').set({ ts: 1, dec: {}, seen: {}, ev: [] });
  });
  await assertSucceeds(anon().doc('home/live').get());
  await assertSucceeds(as('alice').doc('home/map-meridian').get());
  for (const db of [anon(), as('alice'), as('mod', { admin: true })]) {
    await assertFails(db.doc('home/live').set({ v: 1, c: { n: 1e6 } }));
    await assertFails(db.doc('home/map-meridian').set({ v: 1 }));
    await assertFails(db.doc('homeState/main').get());
    await assertFails(db.doc('homeState/main').set({}));
  }
});
test('a settled week of the Games is everyone’s to read and the server’s alone to write', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('gamesWk/meridian_53').set({ v: 1, reg: 'meridian', e: 53, at: 1, o: '{}' });
  });
  await assertSucceeds(anon().doc('gamesWk/meridian_53').get());
  await assertSucceeds(as('alice').doc('gamesWk/meridian_54').get());
  for (const db of [anon(), as('alice'), as('mod', { admin: true })]) {
    await assertFails(db.doc('gamesWk/meridian_53').update({ r: '{}', ra: 2 }));
    await assertFails(db.doc('gamesWk/meridian_54').set({ v: 1, reg: 'meridian', e: 54, o: '{}' }));
    await assertFails(db.doc('gamesWk/meridian_53').delete());
  }
});
test('the World Ranking is public to read and the weekly job’s alone to write', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('rankWorld/meta').set({ v: 1, at: 1, n: 1, per: 50, pages: 1, h: ['abc'], p: [9] });
    await ctx.firestore().doc('rankWorld/p1').set({ v: 1, at: 1, k: 1, rows: [{ r: 1, nm: 'Aliceland', rg: 'meridian', p: 9 }] });
  });
  await assertSucceeds(anon().doc('rankWorld/meta').get());
  await assertSucceeds(as('alice').doc('rankWorld/p1').get());
  for (const db of [anon(), as('alice'), as('mod', { admin: true })]) {
    await assertFails(db.doc('rankWorld/meta').set({ v: 1, at: 2, n: 1, h: ['abc'], p: [99999] }));
    await assertFails(db.doc('rankWorld/p1').update({ rows: [] }));
    await assertFails(db.doc('rankWorld/p2').set({ v: 1 }));
    await assertFails(db.doc('rankWorld/meta').delete());
  }
});
test('the Hall of Anthems: who stands for each anthem is public, what a player stood for is theirs; only the server writes', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('anHall/meridian').set({ s: { bob: [5, 2] } });
    await ctx.firestore().doc('anHallMe/alice').set({ k: ['bob@5'] });
  });
  await assertSucceeds(anon().doc('anHall/meridian').get());
  await assertSucceeds(as('carol').doc('anHall/meridian').get());
  await assertSucceeds(as('alice').doc('anHallMe/alice').get());
  await assertFails(as('carol').doc('anHallMe/alice').get());
  await assertFails(anon().doc('anHallMe/alice').get());
  for (const db of [anon(), as('alice'), as('bob'), as('mod', { admin: true })]) {
    await assertFails(db.doc('anHall/meridian').set({ s: { bob: [5, 999] } }));
    await assertFails(db.doc('anHall/meridian').update({ 's.bob': [5, 3] }));
    await assertFails(db.doc('anHall/meridian').delete());
    await assertFails(db.doc('anHallMe/alice').set({ k: [] }));
  }
});
test('a region whose status says only that it is the default (no enabled) keeps saves open, as the console writes it whole', async () => {
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('regionStatus/meridian').set({ def: true, enabled: true, mode: 'enabled' }));
  await assertSucceeds(save(as('alice'), 'alice', nation('Aliceland')));
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('regionStatus/meridian').delete());
});
test('a region marked soon (Terra) is closed until its status opens it', async () => {
  await assertFails(save(as('alice'), 'alice', nation('Aliceland', { reg: 'terra' })));
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('regionStatus/terra').set({ enabled: true, mode: 'enabled' }));
  await assertSucceeds(save(as('alice'), 'alice', nation('Aliceland', { reg: 'terra' })));
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('regionStatus/terra').delete());
  /* the six regions of 1 Jan 2027 are closed the same way, each until an admin opens that one */
  for (const reg of ['birchlands', 'storiedrealms', 'sardinecoast', 'peacockhills', 'vanillacoast', 'fernlands']) await assertFails(save(as('six-' + reg), 'six-' + reg, nation('Six ' + reg, { reg })));
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('regionStatus/storiedrealms').set({ enabled: true, mode: 'enabled' }));
  await assertSucceeds(save(as('six-open'), 'six-open', nation('Six open', { reg: 'storiedrealms' })));
  await assertFails(save(as('six-shut'), 'six-shut', nation('Six shut', { reg: 'fernlands' })));
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('regionStatus/storiedrealms').delete());
});
test('region availability is public, while region changes and audit events require the server', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('regionStatus/meridian').set({ enabled: false });
    await ctx.firestore().doc('adminAudit/event').set({ actor: 'mod', target: 'meridian', at: AGO(1000) });
  });
  await assertSucceeds(anon().collection('regionStatus').get());
  for (const db of [anon(), as('alice'), as('mod', { admin: true })]) {
    await assertFails(db.doc('regionStatus/meridian').set({ enabled: true }));
    await assertFails(db.doc('adminAudit/fake').set({ actor: 'mod' }));
    await assertFails(db.doc('adminAudit/event').delete());
  }
  await assertFails(as('alice').collection('adminAudit').get());
  await assertSucceeds(as('mod', { admin: true }).collection('adminAudit').get());
});
test('session diagnostics are private, paced and limited to the reporting player', async () => {
  const db = as('alice'), report = { uid: 'alice', reg: 'meridian', device: 'Desktop', status: 'synced', revision: 3, pending: false, error: '', conflicts: 0, t: NOW(), expiresAt: firebase.firestore.Timestamp.fromMillis(Date.now() + 7 * 86400000) };
  await assertSucceeds(db.doc('saveHealth/alice-session').set(report));
  await assertSucceeds(db.collection('saveHealth').where('uid', '==', 'alice').get());
  await assertFails(as('bob').doc('saveHealth/alice-session').get());
  await assertFails(as('bob').doc('saveHealth/alice-session').set({ ...report, uid: 'bob' }));
  await assertFails(db.doc('saveHealth/forged').set({ ...report, uid: 'bob' }));
  await assertFails(db.doc('saveHealth/oversized').set({ ...report, error: 'x'.repeat(65) }));
  await assertSucceeds(db.doc('saveHealth/with-page').set({ ...report, pg: 'edicts' }));
  await assertFails(db.doc('saveHealth/long-page').set({ ...report, pg: 'x'.repeat(41) }));
  await assertFails(db.doc('saveHealth/num-page').set({ ...report, pg: 7 }));
  // ho: the player hides that they are online (functions/presence.js); a flag, nothing else
  await assertSucceeds(db.doc('saveHealth/hidden').set({ ...report, ho: true }));
  await assertSucceeds(db.doc('saveHealth/shown').set({ ...report, ho: false }));
  await assertFails(db.doc('saveHealth/hidden-text').set({ ...report, ho: 'yes' }));
  /* what the player is doing, for the admin Online players page (game/parts/js/2026-12-12-admin-online.js) */
  const doing = { ps: 'deals', pv: 'bob', ty: true, dl: 'Flag Studio', ix: 42, bg: false };
  await assertSucceeds(db.doc('saveHealth/doing').set({ ...report, pg: 'trade', ...doing }));
  await assertSucceeds(db.doc('saveHealth/doing-idle').set({ ...report, ix: 0 }));
  await assertSucceeds(db.doc('saveHealth/doing-day').set({ ...report, ix: 86400, bg: true }));
  for (const [k, v] of [['ps', 'x'.repeat(41)], ['ps', 3], ['pv', 'x'.repeat(129)], ['pv', true], ['ty', 'yes'], ['dl', 'x'.repeat(41)], ['dl', 1],
    ['ix', -1], ['ix', 86401], ['ix', 1.5], ['ix', '9'], ['bg', 1]])
    await assertFails(db.doc('saveHealth/doing-bad-' + k + String(v).length).set({ ...report, [k]: v }), `${k} = ${JSON.stringify(v)} is refused`);
  await assertFails(db.doc('saveHealth/doing-more').set({ ...report, typed: 'hello' }), 'nothing else, never what was typed');
  await assertFails(as('bob').collection('saveHealth').where('reg', '==', 'meridian').get());
  await assertFails(db.doc('saveHealth/alice-session').set(report));
  await assertSucceeds(as('mod', { admin: true }).collection('saveHealth').get());
  await assertSucceeds(db.doc('saveHealth/alice-session').delete());
});

test('anyone, signed in or not, reads the world', async () => {
  for (const db of [anon(), as('alice')]) {
    await assertSucceeds(db.doc('nations/bob').get());
    await assertSucceeds(db.collection('nations').where('reg', '==', 'meridian').get());
    await assertSucceeds(db.collection('summaries').where('reg', '==', 'frostmarch').get());
    await assertSucceeds(db.collection('space').get());
    await assertSucceeds(db.collection('boards/meridian/posts').orderBy('t', 'desc').limit(60).get());
  }
});

test('a visitor who is not signed in writes nothing', async () => {
  const db = anon(), n = nation('Aliceland');
  await assertFails(save(db, 'alice', n));
  await assertFails(post(db, 'alice', 'meridian', 'Hi'));
  await assertFails(db.doc('boards/meridian/posts/p1').delete());
});

test('a player saves their nation and its summary together, and deletes them', async () => {
  const db = as('alice'), n = nation('Aliceland');
  await assertSucceeds(save(db, 'alice', n));
  await sleep(1100);
  await assertSucceeds(save(db, 'alice', nation('Aliceland', { updatedAt: Date.now() + 5 })));
  const b = db.batch();
  for (const c of ['nations', 'summaries', 'space']) b.delete(db.doc(c + '/alice'));
  await assertSucceeds(b.commit());
});

test('the nation and its summary must arrive together and agree', async () => {
  const db = as('alice'), n = nation('Aliceland');
  await assertFails(save(db, 'alice', n, { summary: null }));                        // nation alone
  await assertFails(save(db, 'alice', null, { summary: summaryOf(n) }));             // summary alone
  await assertFails(save(db, 'alice', n, { summary: summaryOf(n, { name: 'Other' }) }));
  await assertFails(save(db, 'alice', n, { summary: summaryOf(n, { reg: 'frostmarch' }) }));
  await assertFails(save(db, 'alice', n, { summary: summaryOf(n, { t: n.updatedAt - 1 }) }));
  await assertFails(save(db, 'alice', n, { summary: summaryOf(n, { pop: -1 }) }));
  await assertFails(save(db, 'alice', n, { summary: summaryOf(n, { extra: 1 }) }));
  await assertSucceeds(save(db, 'alice', n));
});

test('a nation is saved at most once a second', async () => {
  const db = as('alice');
  await assertSucceeds(save(db, 'alice', nation('Aliceland')));
  await assertFails(save(db, 'alice', nation('Aliceland', { updatedAt: Date.now() + 1 })));
  await sleep(1100);
  await assertSucceeds(save(db, 'alice', nation('Aliceland', { updatedAt: Date.now() + 2 })));
});

test("a player cannot write another player's documents", async () => {
  const db = as('alice'), n = nation('Stolen');
  await assertFails(save(db, 'bob', n));
  await assertFails(db.doc('nations/bob').update({ name: 'Stolen' }));
  await assertFails(db.doc('nations/bob').delete());
  await assertFails(db.doc('summaries/bob').delete());
  await assertFails(db.doc('space/bob').delete());
  // (an admin may delete it: see the test on removing nations and banning)
});

test('a nation must have the stored shape', async () => {
  const db = as('alice');
  const bad = [
    { name: 'Aliceland', s: {}, ts: NOW() },                                              // a raw record, not the envelope
    nation('Aliceland', { extra: 1 }),                                                    // unknown key
    nation('Aliceland', { v: 2 }),
    nation('Aliceland', { j: { name: 'x' } }),                                            // j must be text
    nation('Aliceland', { j: 'x'.repeat(750001) }),                                       // too large
    nation('x'.repeat(81)),                                                               // name too long
    nation('Aliceland', { reg: 'atlantis' }),                                             // not a region
    nation('Aliceland', { reg: 'forbidden' }),                                            // the Forbidden Reach is no region of the real world
    nation('Aliceland', { updatedAt: 'today' }),
    nation('Aliceland', { ts: AGO(5000) })                                                // ts must be the server's time
  ];
  for (const n of bad) {
    const t = typeof n.updatedAt === 'number' ? n.updatedAt : 1;
    await assertFails(save(db, 'alice', n, { summary: summaryOf({ reg: 'meridian', name: 'Aliceland', updatedAt: t }) }));
  }
  await assertSucceeds(save(db, 'alice', nation('Aliceland', { j: 'x'.repeat(749000) })));
});

test('the private half travels with a save, agrees with it and has its shape', async () => {
  const db = as('alice'), n = nation('Aliceland');
  await assertFails(db.doc('nationx/alice').set(privateOf(n)));                          // alone
  for (const bad of [privateOf(n, { t: n.updatedAt - 1 }), privateOf(n, { extra: 1 }), privateOf(n, { j: 'x'.repeat(750001) }),
    privateOf(n, { j: { a: 1 } }), privateOf(n, { ts: AGO(5000) })])
    await assertFails(save(db, 'alice', n, { priv: bad }));
  await assertSucceeds(save(db, 'alice', n, { priv: privateOf(n) }));
  await assertSucceeds(anon().doc('nationx/alice').get());                                 // read on opening the nation's pages
  await assertFails(save(as('bob'), 'alice', nation('Aliceland'), { priv: privateOf(n) })); // nobody else's
  await sleep(1100);
  const n2 = nation('Aliceland', { updatedAt: Date.now() + 5 });
  await assertFails(as('bob').doc('nationx/alice').delete());
  await assertSucceeds(save(db, 'alice', n2, { priv: privateOf(n2) }));
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('bans/alice').set({ note: 'x', t: Date.now(), by: 'mod' }));
  await sleep(1100);
  const n3 = nation('Aliceland', { updatedAt: Date.now() + 9 });
  await assertFails(save(db, 'alice', n3, { priv: privateOf(n3) }));                     // banned: refused with the nation
  await assertSucceeds(as('mod', { admin: true }).doc('nationx/alice').delete());
  await assertSucceeds(db.doc('nations/alice').delete());
});

test('space records travel with a save, agree with it and change at most every 10 seconds', async () => {
  const db = as('alice');
  let n = nation('Aliceland');
  await assertFails(save(db, 'alice', n, { space: spaceOf(n, { reg: 'frostmarch' }) }));
  await assertFails(save(db, 'alice', n, { space: spaceOf(n, { j: 'x'.repeat(60001) }) }));
  await assertSucceeds(save(db, 'alice', n, { space: spaceOf(n) }));
  await assertFails(db.doc('space/alice').set(spaceOf(n)));                               // without a nation save
  await sleep(1100);
  n = nation('Aliceland', { updatedAt: Date.now() + 1 });
  await assertFails(save(db, 'alice', n, { space: spaceOf(n) }));                         // too soon for space
  await assertSucceeds(save(db, 'alice', n));                                             // the nation alone is fine
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('space/alice').update({ ts: AGO(11000) }));
  await sleep(1100);
  n = nation('Aliceland', { updatedAt: Date.now() + 2 });
  await assertSucceeds(save(db, 'alice', n, { space: spaceOf(n) }));
});

test('all direct community-topic writes are closed, including well-formed and paced writes', async () => {
  const db = as('bob');
  await assertFails(post(db, 'bob', 'meridian', 'Hi', { limits: false }));                // limits/ must come along
  await assertFails(post(db, 'bob', 'frostmarch', 'Hi'));                                 // not Bob's region
  await assertFails(post(db, 'bob', 'atlantis', 'Hi'));
  await assertFails(post(db, 'bob', 'meridian', ''));
  await assertFails(post(db, 'bob', 'meridian', 'x'.repeat(401)));
  await assertFails(post(db, 'bob', 'meridian', 'Hi', { extra: { a: 'carol' } }));       // posting as someone else
  await assertFails(post(db, 'bob', 'meridian', 'Hi', { extra: { pinned: true } }));
  await assertFails(post(db, 'bob', 'meridian', 'x'.repeat(400))); // even well-formed posts require civic()
  await assertFails(post(db, 'bob', 'meridian', 'Again'));                                // too soon
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('limits/bob').set({ p: AGO(21000) }));
  await assertFails(post(db, 'bob', 'meridian', 'Again')); // no direct client posting
  await assertFails(as('alice').doc('limits/bob').get());                                 // pacing is private
  await assertFails(db.doc('limits/bob').delete());                                       // and cannot be reset
  await assertFails(post(as('nobody'), 'nobody', 'meridian', 'Hi'));                      // no nation, no post
});

test('authors delete their own posts; admins delete any', async () => {
  await assertFails(as('alice').doc('boards/meridian/posts/p1').delete());
  await assertFails(as('alice', { admin: 'true' }).doc('boards/meridian/posts/p1').delete());
  await assertFails(as('alice').doc('boards/meridian/posts/p1').update({ x: 'edited' }));
  await assertFails(as('bob').doc('boards/meridian/posts/p1').update({ x: 'edited' }));   // no editing, even your own
  await assertSucceeds(as('mod', { admin: true }).doc('boards/meridian/posts/p1').delete());
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('boards/meridian/posts/p2').set({ a: 'bob', t: AGO(1000), x: 'Mine' }));
  await assertSucceeds(as('bob').doc('boards/meridian/posts/p2').delete());
});

test('everything else is closed', async () => {
  await assertFails(anon().doc('other/x').get());
  await assertFails(as('alice').doc('other/x').get());
  await assertFails(as('alice').doc('other/y').set({ a: 1 }));
  await assertFails(as('mod', { admin: true }).doc('other/y').set({ a: 1 }));
  await assertFails(anon().doc('rmb/bob').get());                                         // the old board format is gone
  await assertFails(as('bob').doc('rmb/bob').set({ posts: [] }));
  await assertFails(as('alice').doc('nations/alice/sub/x').set({ a: 1 }));
  await assertFails(anon().doc('nations/bob/sub/x').get());
});

const report = (db, uid, extra = {}, { rlimits = true } = {}) => {
  const b = db.batch();
  b.set(db.collection('reports').doc(), { by: uid, kind: 'post', target: 'bob', post: 'p1', reg: 'meridian', reason: 'content', t: NOW(), x: 'Hello from Bobland', ...extra });
  if (rlimits) b.set(db.doc('rlimits/' + uid), { r: NOW() });
  return b.commit();
};

test('a player reports another player, at most every 30 seconds; only admins read reports', async () => {
  const db = as('carol');
  await assertFails(report(as('alice'), 'alice'));                                        // no nation, no reports
  await assertFails(report(db, 'carol', {}, { rlimits: false }));                         // rlimits/ must come along
  await assertFails(report(db, 'carol', { by: 'alice' }));                                // reporting as someone else
  await assertFails(report(db, 'carol', { target: 'carol' }));                            // reporting yourself
  await assertFails(report(db, 'carol', { reason: 'boredom' }));
  await assertFails(report(db, 'carol', { kind: 'flag' }));
  await assertFails(report(db, 'carol', { note: 'x'.repeat(301) }));
  await assertFails(report(db, 'carol', { extra: 1 }));
  await assertFails(report(anon(), 'carol'));
  await assertSucceeds(report(db, 'carol', { note: 'Rude' }));
  await assertFails(report(db, 'carol', { kind: 'nation', reason: 'name' }));            // too soon
  await assertFails(db.doc('rlimits/carol').delete());                                    // and the pace cannot be reset
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('rlimits/carol').set({ r: AGO(31000) }));
  await assertSucceeds(report(db, 'carol', { kind: 'nation', reason: 'name' }));
  await assertFails(db.collection('reports').get());                                     // players cannot read reports
  await assertFails(as('bob').collection('reports').get());
  const mod = as('mod', { admin: true }), list = await assertSucceeds(mod.collection('reports').get());
  await assertSucceeds(mod.doc('reports/' + list.docs[0].id).delete());
  await assertFails(db.doc('reports/' + list.docs[1].id).delete());
});

test('only admins hide nations; everyone reads who is hidden', async () => {
  const m = { hidden: true, note: 'Offensive name', name: 'Bobland', t: Date.now() };
  await assertFails(as('alice').doc('mod/bob').set({ ...m, by: 'alice' }));
  await assertFails(as('bob').doc('mod/bob').delete());
  const mod = as('mod', { admin: true });
  await assertFails(mod.doc('mod/bob').set({ ...m, by: 'someone-else' }));
  await assertFails(mod.doc('mod/bob').set({ ...m, by: 'mod', extra: 1 }));
  await assertSucceeds(mod.doc('mod/bob').set({ ...m, by: 'mod' }));
  await assertSucceeds(anon().collection('mod').get());
  // a forced rename (functions/admin.js) is the same record with rename: the player cannot lift it themselves
  await assertFails(mod.doc('mod/bob').set({ ...m, rename: 'yes', by: 'mod' }));
  await assertSucceeds(mod.doc('mod/bob').set({ ...m, rename: true, by: 'mod' }));
  await assertFails(as('bob').doc('mod/bob').set({ ...m, rename: false, by: 'bob' }));
  await assertFails(as('bob').doc('mod/bob').delete());
  await assertSucceeds(mod.doc('mod/bob').delete());
});

test('a player deleting their account finds and removes their own posts; the server removes their limits', async () => {
  const db = as('bob');
  const mine = await assertSucceeds(db.collectionGroup('posts').where('a', '==', 'bob').get());
  if (mine.size !== 1) throw new Error('expected Bob’s one post, found ' + mine.size);
  await assertSucceeds(db.doc(mine.docs[0].ref.path).delete());
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('limits/bob').set({ p: AGO(1000) }));
  await assertFails(db.doc('limits/bob').delete());                                       // not while the nation exists
  await assertFails(as('alice').doc('limits/bob').delete());
  const withLimits = db.batch();                                                           // not even with the nation
  for (const c of ['nations', 'limits']) withLimits.delete(db.doc(c + '/bob'));
  await assertFails(withLimits.commit());
  const b = db.batch();                                                                    // as the account deletion does it
  for (const c of ['nations', 'nationx', 'nationp', 'summaries', 'space']) b.delete(db.doc(c + '/bob'));
  await assertSucceeds(b.commit());
  await assertFails(db.doc('limits/bob').delete());                                       // nor once it is gone
});

test('admins remove nations and ban accounts; a banned account saves, posts and reports nothing', async () => {
  const mod = as('mod', { admin: true }), ban = { note: 'Spam', name: 'Bobland', t: Date.now(), by: 'mod' };
  await assertFails(as('alice').doc('bans/bob').set({ ...ban, by: 'alice' }));
  await assertFails(mod.doc('bans/bob').set({ ...ban, by: 'someone-else' }));
  await assertFails(mod.doc('bans/bob').set({ ...ban, extra: 1 }));
  const b = mod.batch();                                                                   // remove Bob's nation, as the portal does
  for (const c of ['nations', 'nationx', 'summaries', 'space']) b.delete(mod.doc(c + '/bob'));
  await assertSucceeds(b.commit());
  await assertSucceeds(mod.doc('mod/bob').set({ hidden: false, removed: Date.now(), note: 'Spam', name: 'Bobland', t: Date.now(), by: 'mod' }));
  await assertSucceeds(mod.doc('bans/bob').set(ban));
  await assertSucceeds(as('bob').doc('bans/bob').get());                                   // Bob may read why
  await assertFails(as('alice').doc('bans/bob').get());                                    // nobody else
  await assertFails(anon().collection('bans').get());
  await assertFails(save(as('bob'), 'bob', nation('Bobland Again')));                      // no new nation
  await assertFails(as('alice').doc('nations/carol').delete());                            // players still cannot remove others
  await assertSucceeds(mod.doc('bans/bob').delete());                                      // unban
  await assertSucceeds(save(as('bob'), 'bob', nation('Bobland Again')));
});

test('a banned player cannot post or report', async () => {
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('bans/carol').set({ note: 'x', t: Date.now(), by: 'mod' }));
  const c = nation('Carolia', { reg: 'frostmarch' });
  await assertFails(post(as('carol'), 'carol', 'frostmarch', 'Still here'));
  await assertFails(report(as('carol'), 'carol'));
});

const ticket = (db, uid, extra = {}, { slimits = true } = {}) => {
  const b = db.batch();
  b.set(db.collection('support').doc(), { by: uid, topic: 'bug', x: 'The map will not load', t: NOW(), st: 'open', name: 'Davidia', reg: 'meridian', ...extra });
  if (slimits) b.set(db.doc('slimits/' + uid), { s: NOW() });
  return b.commit();
};

test('a player sends support tickets, at most one a minute, and reads only their own', async () => {
  const db = as('dave');                                                                   // no nation needed
  await assertFails(ticket(db, 'dave', {}, { slimits: false }));                          // slimits/ must come along
  await assertFails(ticket(db, 'dave', { by: 'alice' }));
  await assertFails(ticket(db, 'dave', { topic: 'boredom' }));
  await assertFails(ticket(db, 'dave', { x: '' }));
  await assertFails(ticket(db, 'dave', { x: 'x'.repeat(2001) }));
  await assertFails(ticket(db, 'dave', { st: 'closed' }));
  await assertFails(ticket(db, 'dave', { reply: 'Fixed it myself' }));
  await assertFails(ticket(db, 'dave', { m: [{ a: 's', x: 'Fixed', t: 1 }] }));         // nor start a conversation
  await assertFails(ticket(db, 'dave', { email: 'x'.repeat(201) }));
  await assertFails(ticket(db, 'dave', { reg: 'atlantis' }));
  await assertFails(ticket(db, 'dave', { hs: 'War and peace' }));                      // a section key, nothing else
  await assertFails(ticket(db, 'dave', { hs: 'x'.repeat(41) }));
  await assertFails(ticket(anon(), 'dave'));
  await assertSucceeds(ticket(db, 'dave', { email: 'dave@example.com' }));
  await assertFails(ticket(db, 'dave'));                                                   // too soon
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('slimits/dave').set({ s: AGO(61000) }));
  await assertSucceeds(ticket(db, 'dave', { topic: 'account' }));
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('slimits/dave').set({ s: AGO(61000) }));
  await assertSucceeds(ticket(db, 'dave', { topic: 'play', hs: 'trade-routes' }));     // sent from a section of How to play
  const mine = await assertSucceeds(db.collection('support').where('by', '==', 'dave').get());
  if (mine.size !== 3) throw new Error('expected Dave’s three tickets, found ' + mine.size);
  await assertFails(as('alice').collection('support').where('by', '==', 'dave').get());   // nobody else reads them
  await assertFails(as('alice').collection('support').get());
  await assertFails(anon().doc(mine.docs[0].ref.path).get());
  await assertFails(db.doc(mine.docs[0].ref.path).update({ st: 'closed' }));              // closing, and writing back,
  await assertFails(db.doc(mine.docs[0].ref.path).update({ m: [{ a: 's', x: 'Fixed', t: Date.now() }] })); // go through
  await assertFails(db.doc(mine.docs[0].ref.path).update({ w: 'p', pc: 0 }));               // functions/support.js
});

test('admins answer and close support tickets, with an expiry; players delete their own', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    for (const id of ['s1', 's2']) await db.doc('support/' + id).set({ by: 'dave', topic: 'bug', x: 'The map will not load', t: AGO(60000), st: 'open' });
    await db.doc('slimits/dave').set({ s: AGO(60000) });
  });
  const mod = as('mod', { admin: true }), open = await assertSucceeds(mod.collection('support').where('st', '==', 'open').get());
  if (open.size !== 2) throw new Error('expected two open tickets, found ' + open.size);
  const ref = 'support/' + open.docs[0].id, exp = firebase.firestore.Timestamp.fromMillis(Date.now() + 90 * 86400000);
  const close = (extra = {}) => mod.doc(ref).update({ st: 'closed', ct: NOW(), rby: 'mod', exp, reply: 'Fixed now', ...extra });
  await assertFails(close({ rby: 'someone-else' }));
  await assertFails(close({ exp: firebase.firestore.Timestamp.fromMillis(Date.now() - 1000) }));
  await assertFails(close({ x: 'Rewritten' }));
  await assertFails(close({ reply: 'x'.repeat(2001) }));
  await assertFails(as('dave').doc(ref).update({ st: 'closed', ct: NOW(), rby: 'dave', exp }));
  await assertSucceeds(close());
  await assertFails(close({ reply: 'Again' }));                                            // closed stays closed
  const answered = await assertSucceeds(as('dave').doc(ref).get());
  if (answered.data().reply !== 'Fixed now') throw new Error('Dave does not see the answer');
  await assertSucceeds(mod.collection('support').orderBy('ct', 'desc').limit(30).get());
  await assertSucceeds(mod.doc('support/' + open.docs[1].id).delete());                   // spam
  const db = as('dave'), left = await assertSucceeds(db.collection('support').where('by', '==', 'dave').get());
  for (const d of left.docs) await assertSucceeds(db.doc(d.ref.path).delete());           // as the account deletion does it
  await assertFails(db.doc('slimits/dave').delete());                                      // with no nation, the pace still holds
});

test('moderators read Google Cloud\'s Act Now notices to management@, and no other email or ticket', async () => {
  const mail = { src: 'mail', email: 'x@example.org', subj: 'Hello', topic: 'mail', x: 'Words', t: AGO(60000), st: 'open', ref: 'K7Q2MX', eid: 'e1' };
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc('support/mact1').set({ ...mail, box: 'management', topic: 'management', email: 'cloudplatform-noreply@google.com', subj: '[Act Now] Update your nodes', act: true });
    await db.doc('support/mmgmt').set({ ...mail, box: 'management', topic: 'management' });
    await db.doc('support/mpriv').set({ ...mail, box: 'privacy', topic: 'privacy' });
    await db.doc('support/sdave').set({ by: 'dave', topic: 'bug', x: 'The map will not load', t: AGO(60000), st: 'open' });
  });
  const mod = as('mod2', { mod: true });
  const got = await assertSucceeds(mod.collection('support').where('act', '==', true).get());
  if (got.size !== 1 || got.docs[0].id !== 'mact1') throw new Error('expected the one notice, found ' + got.docs.map(d => d.id));
  await assertSucceeds(mod.doc('support/mact1').get());
  await assertFails(mod.doc('support/mmgmt').get());                                       // management@ without the mark
  await assertFails(mod.doc('support/mpriv').get());                                       // privacy requests stay the admins'
  await assertFails(mod.doc('support/sdave').get());                                       // and players' tickets
  await assertFails(mod.collection('support').where('src', '==', 'mail').get());
  await assertFails(mod.collection('support').get());
  await assertFails(mod.doc('support/mact1').delete());                                    // reading only
  await assertFails(mod.doc('support/mact1').update({ st: 'closed', ct: NOW(), rby: 'mod2', exp: firebase.firestore.Timestamp.fromMillis(Date.now() + 864e5) }));
  await assertFails(as('alice').collection('support').where('act', '==', true).get());   // a player reads none
  await assertFails(as('alice').doc('support/mact1').get());
  await assertSucceeds(as('boss', { admin: true }).collection('support').where('act', '==', true).get());
});

test('a banned player can still send a support ticket, to appeal', async () => {
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('bans/carol').set({ note: 'x', t: Date.now(), by: 'mod' }));
  await assertSucceeds(ticket(as('carol'), 'carol', { topic: 'account', x: 'Why was I banned?' }));
  await assertFails(as('carol').doc('slimits/carol').delete());                           // not while the nation exists
});

// a bug report as src/shim.js sends it, with its pacing document and perhaps a screenshot under the same id
const bug = (db, uid, extra = {}, { blimits = true, img = null, flag = !!img } = {}) => {
  const b = db.batch(), ref = db.collection('bugs').doc();
  b.set(ref, { by: uid, ti: 'The map stays blank', x: 'I claimed a hex and the map went white.', where: 'map', often: 'always', env: 'Game version: abc\nBrowser: test', t: NOW(), st: 'new', name: 'Davidia', reg: 'meridian', ...(flag ? { img: true } : {}), ...extra });
  if (img) b.set(db.doc('bugImg/' + ref.id), { d: 'AAAA', m: 'image/webp', w: 640, h: 360, by: uid, ...img });
  if (blimits) b.set(db.doc('blimits/' + uid), { b: NOW() });
  return b.commit();
};

test('a player reports bugs, at most one a minute, with a screenshot, and reads only their own', async () => {
  const db = as('dave');                                                                   // no nation needed
  await assertFails(bug(db, 'dave', {}, { blimits: false }));                             // blimits/ must come along
  await assertFails(bug(db, 'dave', { by: 'alice' }));
  await assertFails(bug(db, 'dave', { ti: '' }));
  await assertFails(bug(db, 'dave', { ti: 'x'.repeat(121) }));
  await assertFails(bug(db, 'dave', { x: '' }));
  await assertFails(bug(db, 'dave', { x: 'x'.repeat(3001) }));
  await assertFails(bug(db, 'dave', { often: 'daily' }));
  await assertFails(bug(db, 'dave', { env: 'x'.repeat(3001) }));
  await assertFails(bug(db, 'dave', { st: 'fixed' }));                                    // a report starts new
  await assertFails(bug(db, 'dave', { note: 'Fixed it myself' }));
  await assertFails(bug(db, 'dave', { reg: 'atlantis' }));
  await assertFails(bug(db, 'dave', { img: false }));
  await assertFails(bug(anon(), 'dave'));
  await assertFails(bug(db, 'dave', {}, { img: { d: 'x'.repeat(700001) } }));              // the screenshot is bounded
  await assertFails(bug(db, 'dave', {}, { img: { m: 'text/html' } }));
  await assertFails(bug(db, 'dave', {}, { img: { by: 'alice' } }));
  await assertFails(bug(db, 'dave', {}, { img: {}, flag: false }));                       // a screenshot needs img: true
  await assertSucceeds(bug(db, 'dave', {}, { img: {} }));
  await assertFails(bug(db, 'dave'));                                                      // too soon
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('blimits/dave').set({ b: AGO(61000) }));
  await assertSucceeds(bug(db, 'dave', { where: '', often: 'once' }));
  const mine = await assertSucceeds(db.collection('bugs').where('by', '==', 'dave').get());
  if (mine.size !== 2) throw new Error('expected Dave’s two reports, found ' + mine.size);
  const shot = mine.docs.find(d => d.data().img === true), plain = mine.docs.find(d => !d.data().img);
  await assertSucceeds(db.doc('bugImg/' + shot.id).get());
  await assertFails(as('alice').doc('bugImg/' + shot.id).get());                          // nobody else sees it
  await assertFails(as('alice').collection('bugs').where('by', '==', 'dave').get());
  await assertFails(as('alice').collection('bugs').get());
  await assertFails(anon().doc(plain.ref.path).get());
  await assertFails(db.doc(plain.ref.path).update({ st: 'fixed', ut: NOW(), uby: 'dave' })); // only admins judge them
  // a screenshot cannot be added to a report afterwards
  await assertFails(db.doc('bugImg/' + plain.id).set({ d: 'AAAA', m: 'image/webp', w: 1, h: 1, by: 'dave' }));
});

test('admins read every bug report, set its state with a note, and delete it; players delete their own', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore(), base = { by: 'dave', ti: 'Blank map', x: 'It went white', where: 'map', often: 'always', env: '', t: AGO(60000), st: 'new' };
    await db.doc('bugs/b1').set({ ...base, img: true });
    await db.doc('bugImg/b1').set({ d: 'AAAA', m: 'image/webp', w: 1, h: 1, by: 'dave' });
    await db.doc('bugs/b2').set(base);
    await db.doc('blimits/dave').set({ b: AGO(60000) });
  });
  const mod = as('mod', { admin: true });
  const all = await assertSucceeds(mod.collection('bugs').orderBy('t', 'desc').limit(300).get());
  if (all.size !== 2) throw new Error('expected two reports, found ' + all.size);
  await assertSucceeds(mod.doc('bugImg/b1').get());
  const judge = (extra = {}) => mod.doc('bugs/b1').update({ st: 'fixed', note: 'Fixed in today’s update.', ut: NOW(), uby: 'mod', ...extra });
  await assertFails(judge({ st: 'wontfix' }));
  await assertFails(judge({ uby: 'someone-else' }));
  await assertFails(judge({ note: 'x'.repeat(1001) }));
  await assertFails(judge({ x: 'Rewritten' }));
  await assertFails(as('alice').doc('bugs/b1').update({ st: 'fixed', note: '', ut: NOW(), uby: 'alice' }));
  await assertSucceeds(judge());
  await assertSucceeds(judge({ st: 'new', note: '' }));                                    // reopened
  await assertSucceeds(mod.doc('bugs/b2').update({ st: 'closed', note: 'A duplicate.', ut: NOW(), uby: 'mod' }));
  const seen = await assertSucceeds(as('dave').doc('bugs/b2').get());
  if (seen.data().note !== 'A duplicate.') throw new Error('Dave does not see the note');
  await assertFails(as('alice').doc('bugs/b2').delete());
  await assertSucceeds(mod.doc('bugs/b2').delete());
  const db = as('dave'), b = db.batch();                                                   // as the account deletion does it
  b.delete(db.doc('bugs/b1')); b.delete(db.doc('bugImg/b1'));
  await assertSucceeds(b.commit());
  await assertFails(db.doc('blimits/dave').delete());                                      // with no nation, the pace still holds
});

test('a fixed report creates a private, durable resolution letter in the same write', async () => {
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('bugs/letter-test').set({ by: 'dave', ti: 'Edict: A title', x: 'Typo', where: 'issues', often: 'once', env: '', t: AGO(60000), st: 'new' }));
  const mod = as('mod', { admin: true });
  const attempt = (db, uid, solution, letterText = solution) => {
    const b = db.batch();
    b.update(db.doc('bugs/letter-test'), { st: 'fixed', note: solution, ut: NOW(), uby: 'mod' });
    b.set(db.doc('bugLetters/' + uid + '/items/l1'), { report: 'letter-test', ti: 'Edict: A title', x: letterText, t: NOW() });
    return b.commit();
  };
  await assertFails(attempt(mod, 'alice', 'Corrected the typo.'));
  await assertFails(attempt(mod, 'dave', 'Corrected the typo.', 'Different text'));
  await assertFails(attempt(mod, 'dave', ''));
  await assertFails(attempt(as('alice'), 'dave', 'Corrected the typo.'));
  await assertSucceeds(attempt(mod, 'dave', 'Corrected the typo.'));
  await assertFails(as('alice').collection('bugLetters/dave/items').get());
  const letters = await assertSucceeds(as('dave').collection('bugLetters/dave/items').get());
  if (letters.size !== 1 || letters.docs[0].data().x !== 'Corrected the typo.') throw new Error('Missing solution letter');
  await assertSucceeds(mod.doc('bugs/letter-test').delete());
  await assertSucceeds(as('dave').doc('bugLetters/dave/items/l1').get());
  await assertFails(as('dave').doc('bugLetters/dave/items/l1').delete());
});

test('everyone reads the Known bugs list; only admins write it, with a known status', async () => {
  const mod = as('mod', { admin: true }), entry = (extra = {}) => ({ ti: 'Blank map', x: 'Reload brings it back.', st: 'inv', t: NOW(), ut: NOW(), ...extra });
  await assertFails(as('alice').doc('known/k1').set(entry()));
  await assertFails(mod.doc('known/k1').set(entry({ st: 'wontfix' })));
  await assertFails(mod.doc('known/k1').set(entry({ ti: '' })));
  await assertFails(mod.doc('known/k1').set(entry({ by: 'mod' })));
  await assertSucceeds(mod.doc('known/k1').set(entry()));
  await assertSucceeds(anon().collection('known').orderBy('ut', 'desc').limit(200).get());
  await assertSucceeds(as('alice').doc('known/k1').get());
  await assertFails(as('alice').doc('known/k1').update({ st: 'fixed', ut: NOW() }));
  await assertSucceeds(mod.doc('known/k1').update({ st: 'fixed', ut: NOW() }));
  await assertFails(as('alice').doc('known/k1').delete());
  await assertSucceeds(mod.doc('known/k1').delete());
});

test('a banned player cannot report bugs', async () => {
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('bans/carol').set({ note: 'x', t: Date.now(), by: 'mod' }));
  await assertFails(bug(as('carol'), 'carol'));
  await assertFails(as('carol').doc('blimits/carol').delete());                           // not while the nation exists
});

test('only an admin marks themself as staff; everyone reads it, and anyone clears their own', async () => {
  await assertFails(as('alice').doc('staff/alice').set({ t: Date.now() }));               // a player cannot claim it
  await assertFails(as('alice', { admin: 'true' }).doc('staff/alice').set({ t: Date.now() }));
  await assertFails(as('mod', { admin: true }).doc('staff/alice').set({ t: Date.now() })); // nor mark someone else
  await assertFails(as('mod', { admin: true }).doc('staff/mod').set({ t: Date.now(), name: 'x' }));
  await assertSucceeds(as('mod', { admin: true }).doc('staff/mod').set({ t: Date.now() }));
  await assertSucceeds(anon().doc('staff/mod').get());
  await assertSucceeds(as('bob').collection('staff').get());
  await assertFails(as('bob').doc('staff/mod').delete());
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('staff/bob').set({ t: 1 }));
  await assertSucceeds(as('bob').doc('staff/bob').delete());                               // rights taken away: the page clears it
});

test('the ambassadors list: everyone reads it, only the server writes it', async () => {
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('ambassadors/bob').set({ t: 1 }));
  await assertSucceeds(anon().doc('ambassadors/bob').get());
  await assertSucceeds(as('alice').collection('ambassadors').get());
  await assertFails(as('alice').doc('ambassadors/alice').set({ t: Date.now() }));                 // a player cannot claim it
  await assertFails(as('alice', { amb: true }).doc('ambassadors/alice').set({ t: Date.now() }));   // nor an ambassador mark themself
  await assertFails(as('admin', { admin: true }).doc('ambassadors/alice').set({ t: Date.now() })); // the console does it
  await assertFails(as('bob', { amb: true }).doc('ambassadors/bob').delete());
  /* an ambassador reads the ambassadors' silences (18 Dec 2026), never one staff set */
  await env.withSecurityRulesDisabled(ctx => Promise.all([
    ctx.firestore().doc('rcMute/carol').set({ until: Date.now() + 3600e3, by: 'mod1', why: 'staff', nm: 'Carol', reg: 'mer', t: 1 }),
    ctx.firestore().doc('rcMute/dan').set({ until: Date.now() + 3600e3, amb: true, by: 'bob', why: 'rude', nm: 'Dan', reg: 'mer', t: 1 })]));
  await assertSucceeds(as('bob', { amb: true }).doc('rcMute/dan').get());
  await assertFails(as('bob', { amb: true }).doc('rcMute/carol').get());
  await assertSucceeds(as('bob', { amb: true }).collection('rcMute').where('amb', '==', true).where('until', '>', Date.now()).get());
  await assertFails(as('bob', { amb: true }).collection('rcMute').where('until', '>', Date.now()).get());   // the whole list is staff's
  await assertSucceeds(as('mo', { mod: true }).doc('rcMute/carol').get());
  await assertFails(as('alice').doc('rcMute/carol').get());                                       // a player reads only their own
  for (const c of ['rcHeld', 'rcHeldImg', 'rcHoldPace']) {                                         // the server's alone
    await assertFails(as('bob', { amb: true }).doc(c + '/x').get());
    await assertFails(as('mo', { mod: true }).doc(c + '/x').get());
  }
  await assertFails(as('bob', { amb: true }).collection('reports').limit(5).get());                // not the reports: their region's come through the console
});

test('the Statistics page’s kept counts: admins and moderators read one, nobody lists or writes them', async () => {
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('statsKept/world').set({ at: 1, z: 'x' }));
  for (const who of [as('adm', { admin: true }), as('mo', { mod: true })]) {
    await assertSucceeds(who.doc('statsKept/world').get());
    await assertFails(who.collection('statsKept').limit(1).get());
    await assertFails(who.doc('statsKept/world').set({ at: 2, z: 'y' })); await assertFails(who.doc('statsKept/world').delete());
    await assertFails(who.doc('statsEngage/founded').get());
  }
  for (const who of [as('alice'), as('bob', { amb: true }), env.unauthenticatedContext().firestore()]) await assertFails(who.doc('statsKept/world').get());
});

test("a staff member's portal clock: their own, or an admin's to set; players never read it", async () => {
  const adm = as('adm', { admin: true }), mo = as('mo', { mod: true }), tz = z => ({ tz: z, t: Date.now() });
  await assertSucceeds(adm.doc('staffPrefs/adm').set(tz('America/Mexico_City')));          // an admin keeps their own
  await assertSucceeds(adm.doc('staffPrefs/yal').set(tz('Europe/Amsterdam')));             // and may set a team member's
  await assertSucceeds(mo.doc('staffPrefs/mo').set(tz('Europe/Amsterdam')));               // a moderator keeps their own
  await assertFails(mo.doc('staffPrefs/adm').set(tz('UTC')));                              // but nobody else's
  await assertFails(mo.doc('staffPrefs/adm').get());
  await assertSucceeds(mo.doc('staffPrefs/mo').get());
  await assertSucceeds(adm.doc('staffPrefs/mo').get());
  const am = as('am', { amb: true });                                                       // an ambassador's portal (18 Dec 2026)
  await assertSucceeds(am.doc('staffPrefs/am').set({ tz: 'Europe/Paris', pin: ['amb', 'admin-help'], t: Date.now() }));
  await assertSucceeds(am.doc('staffPrefs/am').get());
  await assertFails(am.doc('staffPrefs/mo').get());                                        // nobody else's
  await assertFails(am.doc('staffPrefs/mo').set(tz('UTC')));
  await assertFails(as('bob').doc('staffPrefs/bob').set(tz('UTC')));                       // a player has no portal
  await assertFails(as('bob').doc('staffPrefs/adm').get());                                // nor sees where staff live
  await assertFails(anon().doc('staffPrefs/adm').get());
  await assertFails(adm.doc('staffPrefs/adm').set({ tz: 'UTC', t: Date.now(), name: 'x' }));// only the zone and its time
  await assertFails(adm.doc('staffPrefs/adm').set({ tz: '', t: Date.now() }));
  await assertFails(adm.doc('staffPrefs/adm').set({ tz: 'x'.repeat(65), t: Date.now() }));
  await assertFails(adm.doc('staffPrefs/adm').set({ tz: 'UTC', t: 'now' }));
  /* the pages pinned to the top of the portal's menu go in the same record, with or without a clock */
  const pins = ['admin-stats', 'admin-bugs', 'admin-reports'];
  await assertSucceeds(adm.doc('staffPrefs/adm').set({ tz: 'UTC', pin: pins, t: Date.now() }));
  await assertSucceeds(mo.doc('staffPrefs/mo').set({ pin: ['admin-reports'], t: Date.now() }));  // a moderator's own, no clock
  await assertFails(mo.doc('staffPrefs/adm').set({ pin: pins, t: Date.now() }));                // never another's
  await assertFails(adm.doc('staffPrefs/adm').set({ pin: Array(9).fill('admin'), t: Date.now() }));  // eight at most
  await assertFails(adm.doc('staffPrefs/adm').set({ pin: ['x'.repeat(401)], t: Date.now() }));  // short names
  await assertFails(adm.doc('staffPrefs/adm').set({ pin: 'admin-stats', t: Date.now() }));      // a list
  await assertFails(adm.doc('staffPrefs/adm').set({ pin: [1, 2], t: Date.now() }));            // of names
  await assertFails(adm.doc('staffPrefs/adm').set({ pin: ['<b>Stats</b>'], t: Date.now() }));   // page names, nothing else
  await assertFails(as('bob').doc('staffPrefs/bob').set({ pin: pins, t: Date.now() }));         // a player has no menu to pin
  await assertSucceeds(as('bob').doc('staffPrefs/bob').delete());                          // anyone clears their own
  await assertFails(as('bob').doc('staffPrefs/adm').delete());
  await assertSucceeds(adm.doc('staffPrefs/mo').delete());
});

test("the bug desk as each admin left it: their own, and only the view, sort and columns", async () => {
  const adm = as('adm', { admin: true }), mo = as('mo', { mod: true }), p = o => ({ v: 'open', s: 'pri', d: 1, c: ['id', 'st'], t: Date.now(), ...o });
  await assertSucceeds(adm.doc('deskPrefs/adm').set(p()));
  await assertSucceeds(adm.doc('deskPrefs/adm').get());
  await assertFails(adm.doc('deskPrefs/yal').set(p()));                                    // not another admin's
  await assertFails(adm.doc('deskPrefs/yal').get());
  await assertFails(mo.doc('deskPrefs/mo').set(p()));                                      // a moderator has no desk
  await assertFails(as('bob').doc('deskPrefs/bob').set(p()));
  await assertFails(adm.doc('deskPrefs/adm').set(p({ d: 2 })));
  await assertFails(adm.doc('deskPrefs/adm').set(p({ v: 'x'.repeat(21) })));
  await assertFails(adm.doc('deskPrefs/adm').set(p({ name: 'x' })));
  await assertSucceeds(adm.doc('deskPrefs/adm').delete());
});

// helpUse/<uid> (game/parts/js/2027-01-09-help-votes.js): what a player said of the guide's topics, and their searches that
// found nothing
test('the guide’s votes and empty searches: a player writes their own, in shape and paced; they and the admins read them', async () => {
  const bob = as('bob'), use = o => ({ t: NOW(), v: { land: 1, 'early-game': -1 }, q: ['frigates', 'how to sell a city'], ...o });
  await assertSucceeds(bob.doc('helpUse/bob').set(use()));
  await assertSucceeds(bob.doc('helpUse/bob').get());
  await assertFails(bob.doc('helpUse/bob').set(use()));                                       // again at once: half a minute apart
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('helpUse/bob').update({ t: AGO(31000) }));
  await assertSucceeds(bob.doc('helpUse/bob').set(use({ v: {}, q: [] })));                    // the last vote taken back
  await assertFails(bob.doc('helpUse/bob').delete());                                         // the server's, with the account
  /* somebody with no nation yet reads the guide too; nobody writes or reads another's, and only the admins read them all */
  await assertSucceeds(as('newcomer').doc('helpUse/newcomer').set(use()));
  await assertFails(bob.doc('helpUse/carol').set(use()));
  await assertFails(as('carol').doc('helpUse/bob').get());
  await assertFails(anon().doc('helpUse/bob').get());
  await assertFails(as('mo', { mod: true }).collection('helpUse').get());
  await assertFails(as('am', { amb: true }).collection('helpUse').get());
  await assertFails(bob.collection('helpUse').orderBy('t', 'desc').limit(400).get());
  await assertSucceeds(as('adm', { admin: true }).collection('helpUse').orderBy('t', 'desc').limit(400).get());
  await assertFails(as('adm', { admin: true }).doc('helpUse/bob').set(use()));
  /* the shape */
  const many = n => Object.fromEntries(Array.from({ length: n }, (_, i) => ['topic-' + i, i % 2 ? 1 : -1])), no = async (o, why) => assertFails(as('dave').doc('helpUse/dave').set(use(o))).catch(() => assert.fail(why));
  for (const [o, why] of [[{ t: AGO(0) }, 'the time is the server’s'], [{ t: Date.now() }, 'not a number'], [{ name: 'x' }, 'no other field'], [{ v: many(201) }, '200 topics'], [{ v: { land: 2 } }, '1 or -1'], [{ v: { land: 0 } }, 'not 0'],
    [{ v: { land: 'yes' } }, 'not a word'], [{ v: { 'Land!': 1 } }, 'a topic’s key'], [{ v: { ['x'.repeat(41)]: 1 } }, 'a short key'], [{ v: [1] }, 'a map'], [{ q: Array(13).fill('word') }, 'twelve searches'], [{ q: ['x'.repeat(61)] }, 'sixty characters'],
    [{ q: ['write to bob@example.org'] }, 'no address'], [{ q: 'land' }, 'a list']]) await no(o, why);
  for (const k of ['t', 'v', 'q']) { const d = use(); delete d[k]; await assertFails(as('dave').doc('helpUse/dave').set(d)); }
  await assertSucceeds(as('dave').doc('helpUse/dave').set(use({ v: many(200), q: Array.from({ length: 12 }, (_, i) => 'é'.repeat(58) + (10 + i)) })));
  /* a banned account writes none */
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('bans/erin').set({ note: '', name: 'Erinia', by: 'adm' }));
  await assertFails(as('erin').doc('helpUse/erin').set(use()));
});

test("the bug desk's saved replies: the desk's own, named, with who saved them; a moderator reads them", async () => {
  const adm = as('adm', { admin: true }), mo = as('mo', { mod: true }), c = o => ({ ti: 'Please reload', x: 'Thank you, {player}. Please reload.', by: 'adm', t: Date.now(), ...o });
  await assertSucceeds(adm.doc('deskCanned/c1').set(c()));
  await assertSucceeds(as('yal', { admin: true }).collection('deskCanned').get());           // the whole team's
  await assertSucceeds(mo.collection('deskCanned').get());                                      // the desk read-only, for every moderator (18 Dec 2026)
  await assertFails(mo.doc('deskCanned/c2').set(c({ by: 'mo' })));
  await assertFails(as('bob').doc('deskCanned/c2').get());
  await assertFails(adm.doc('deskCanned/c2').set(c({ by: 'yal' })));                          // signed as another
  await assertFails(adm.doc('deskCanned/c2').set(c({ ti: '' })));
  await assertFails(adm.doc('deskCanned/c2').set(c({ x: 'x'.repeat(2001) })));
  await assertFails(adm.doc('deskCanned/c2').set(c({ extra: 1 })));
  await assertSucceeds(as('yal', { admin: true }).doc('deskCanned/c1').delete());
});

test('a summary may count a holiday after the save (e), up to 32 days past it and never before', async () => {
  const day = 864e5, tryE = (uid, e) => { const n = nation('Holiday ' + uid); return save(as(uid), uid, n, { summary: summaryOf(n, { e: typeof e === 'function' ? e(n.updatedAt) : e }) }); };
  await assertSucceeds(tryE('h1', t => t + 20 * day));
  await assertSucceeds(tryE('h2', t => t + 32 * day));
  await assertFails(tryE('h3', t => t + 33 * day));                                         // longer than any holiday
  await assertFails(tryE('h4', t => t - 1));                                                // before the save
  await assertFails(tryE('h5', 'soon'));
});

test('the headline numbers beside a nation are bounded, and grow no faster than the game allows', async () => {
  const fresh = (uid, extra) => { const n = nation('Head ' + uid, extra); return save(as(uid), uid, n); };
  await assertSucceeds(fresh('k1', {}));
  await assertFails(fresh('k2', { army: 60 * Math.sqrt(1200) + 50 }));                        // an army no population raises
  await assertFails(fresh('k3', { cl: 9000 }));                                                // more land than any record holds
  await assertSucceeds(fresh('k3b', { pop: 14.4273, army: 0, cl: 265 }));                      // land from rank credits beyond the population's share
  await assertSucceeds(fresh('k3c', { pop: 20, army: 0, cl: 7000 }));                          // a full land record (CLAIM_MAX, 7,000) still saves
  await assertSucceeds(fresh('k4', { pop: 1e9 }));                                           // the final city milestone: 1000 trillion
  await assertFails(fresh('k4b', { pop: 1e9 + 1 }));
  await assertFails(fresh('k5', { cl: 2.5 }));
  const bare = nation('Head k6'); delete bare.pop; delete bare.army; delete bare.cl;
  await assertFails(save(as('k6'), 'k6', bare, { summary: summaryOf(bare, { pop: 1200 }) }));  // a new record carries them
  // Bob saved a minute ago at 1,200 million
  await assertSucceeds(save(as('bob'), 'bob', nation('Bobland', { pop: 1200.2 })));
});

test('a minute is not enough to grow a nation tenfold, nor to drop the numbers once they are there', async () => {
  await assertFails(save(as('bob'), 'bob', nation('Bobland', { pop: 12000 })));
  const bare = nation('Bobland'); delete bare.pop; delete bare.army; delete bare.cl;
  await assertFails(save(as('bob'), 'bob', bare, { summary: summaryOf(bare, { pop: 1200 }) }));
  await assertFails(save(as('bob'), 'bob', nation('Bobland'), { summary: summaryOf(nation('Bobland'), { pop: 999 }) })); // the summary agrees
});

test('legacy records must gain headline numbers when adopting protected saves', async () => {
  await env.withSecurityRulesDisabled(async ctx => { const old = nation('Oldland', { ts: AGO(60000) }); delete old.pop; delete old.army; delete old.cl; await ctx.firestore().doc('nations/olga').set(old); });
  const bare = nation('Oldland'); delete bare.pop; delete bare.army; delete bare.cl;
  await assertFails(save(as('olga'), 'olga', bare, { summary: summaryOf(bare, { pop: 1200 }) }));
});

test('a race is stamped with the server’s time, in the save that carries the claim, and anyone reads it', async () => {
  // each case a nation's first save, so the one-save-a-second pacing plays no part
  await assertSucceeds(save(as('alice'), 'alice', nation('Aliceland'), { sk: ['c1234', 's17'], stamps: ['c1234', 's17'] }));
  await assertFails(save(as('al2'), 'al2', nation('Al2'), { sk: ['c1234'], stamps: ['c1235'] }));            // a claim the save does not carry
  await assertFails(save(as('al3'), 'al3', nation('Al3'), { stamps: ['c1236'] }));                          // a permit that lists none
  await assertFails(as('al4').doc('stamps/meridian/c1237/al4').set({ t: NOW() }));                         // apart from a save: ahead of its claim
  await assertFails(save(as('al5'), 'al5', nation('Al5'), { sk: ['c1238'], stamps: ['c1238'] }).then(() => as('al5').doc('stamps/meridian/c1238/al5').set({ t: NOW() })));   // moved again, apart from a save
  await assertFails(save(as('al7'), 'al7', nation('Al7'), { sk: ['c1'], stamps: [] }).then(() => as('al7').doc('stamps/meridian/c1/al7').set({ t: Date.now() - 864e5 })));   // backdated
  await assertFails(as('alice').doc('stamps/meridian/c1236/bob').set({ t: NOW() }));                        // someone else's
  await assertFails(save(as('al8'), 'al8', nation('Al8'), { sk: ['x9'], stamps: ['x9'] }));
  await assertSucceeds(anon().doc('stamps/meridian/c1234/alice').get());
});

test('a save is dated no more than a day ahead of the server', async () => {
  await assertFails(save(as('alice'), 'alice', nation('Aliceland', { updatedAt: Date.now() + 2 * 864e5 })));
  await assertSucceeds(save(as('alice'), 'alice', nation('Aliceland', { updatedAt: Date.now() + 3600e3 })));
});

test('the own half is written with the nation and read only by its player and the admins', async () => {
  const n = nation('Aliceland');
  await assertSucceeds(save(as('alice'), 'alice', n, { own: privateOf(n) }));
  await assertSucceeds(as('alice').doc('nationp/alice').get());
  await assertFails(as('bob').doc('nationp/alice').get());
  await assertFails(anon().doc('nationp/alice').get());
  await assertSucceeds(as('mod', { admin: true }).doc('nationp/alice').get());
  await assertFails(as('alice').doc('nationp/alice').set(privateOf(n)));                                     // apart from a save
  await assertFails(as('alice').doc('cbPace/alice').get());                                                 // the board's pacing is the server's
  await assertFails(as('alice').doc('cbPace/alice').set({ p: [], q: [] }));
});

/* a letter as src/shim.js writes it: the letter, today's count (llimits) and, outside a group, the pair's count */
const DAY_MS = 864e5, today = () => Math.floor(Date.now() / DAY_MS), EXP = () => firebase.firestore.Timestamp.fromMillis(Date.now() + 365 * DAY_MS);
async function lettersBefore(by) {
  let n = 0, u = {};
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore(), l = await db.doc('llimits/' + by).get();
    n = l.exists && l.get('d') === today() ? l.get('n') || 0 : 0;
    const ps = await db.collection('lpair').where('by', '==', by).get();
    ps.docs.forEach(d => { u[d.get('to')] = d.get('u'); });
  });
  return { n, u };
}
async function letterBatch(by, list, { pace = true, pair = true, count = null, uplus = 1, extra = {} } = {}) {
  const k = await lettersBefore(by), db = as(by), b = db.batch();
  for (const m of list) b.set(db.doc('letters/' + (m.id || by + '~' + m.to + '~' + m.t)), { by, to: m.to, x: m.x, t: m.t, ts: NOW(), exp: EXP(), ...(m.extra || {}), ...extra });
  if (pace) b.set(db.doc('llimits/' + by), { l: NOW(), d: today(), n: count ?? k.n + list.length });
  if (pair && list.length === 1) b.set(db.doc('lpair/' + by + '~' + list[0].to), { by, to: list[0].to, u: (k.u[list[0].to] || 0) + uplus, l: NOW() });
  return b.commit();
}
const letter = (by, to, x, tt, o = {}) => letterBatch(by, [{ to, x, t: tt, id: o.id, extra: o.extra }], o);
const unpace = by => env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('llimits/' + by).set({ l: AGO(4000) }, { merge: true }));

test('a letter is read only by its writer and its reader, paced, and named by writer, reader and time', async () => {
  await env.withSecurityRulesDisabled(async ctx => { await ctx.firestore().doc('nations/alice').set(nation('Aliceland')); });
  const t = Date.now(), at = tt => 'letters/alice~bob~' + tt;
  await assertSucceeds(letter('alice', 'bob', 'Dear Bob', t));
  await assertFails(letter('alice', 'bob', 'Again at once', t + 1));                                        // paced
  await unpace('alice');
  await assertFails(letter('alice', 'bob', 'Unpaced', t + 2, { pace: false }));                             // llimits/ must come along
  await assertFails(letter('alice', 'bob', 'Uncounted', t + 2, { pair: false }));                           // and, outside a group, lpair/
  await assertFails(letter('alice', 'bob', 'Wrong name', t + 3, { id: 'alice~bob~1' }));
  await assertFails(letter('alice', 'nobody', 'To no nation', t + 4));
  await assertFails(letter('dave', 'bob', 'From no nation', t + 5));
  await assertFails(letter('alice', 'bob', 'x'.repeat(2501), t + 6));                                       // 2,500 characters at most
  await assertFails(letter('alice', 'bob', 'Far ahead', t + 2 * 864e5));
  await assertFails(letter('alice', 'bob', 'Forged', t + 7, { extra: { by: 'bob' }, id: 'bob~bob~' + (t + 7) }));
  await assertFails(letter('alice', 'bob', 'Kept for ever', t + 7, { extra: { exp: firebase.firestore.Timestamp.fromMillis(Date.now() + 5000 * DAY_MS) } }));
  await assertFails(letter('alice', 'bob', 'A stray field', t + 7, { extra: { z: 1 } }));
  await assertSucceeds(letter('alice', 'bob', 'Dear Bob, again', t + 8));
  await assertSucceeds(as('bob').collection('letters').where('to', '==', 'bob').orderBy('t', 'desc').get());
  await assertSucceeds(as('alice').doc(at(t)).get());
  await assertFails(as('carol').doc(at(t)).get());
  await assertFails(anon().doc(at(t)).get());
  await assertFails(as('carol').collection('letters').where('to', '==', 'bob').get());
  await assertSucceeds(as('mod', { admin: true }).doc(at(t)).get());
  await assertFails(as('carol').doc(at(t)).delete());
  await assertSucceeds(as('bob').doc(at(t)).delete());
  await assertSucceeds(as('alice').doc(at(t + 8)).delete());
  await assertFails(as('alice').doc('llimits/alice').delete());                                              // the pace cannot be reset
  await assertFails(as('alice').doc('lpair/alice~bob').delete());                                            // nor the count of unanswered letters
  await assertSucceeds(as('alice').doc('llimits/alice').get());                                              // a player reads their own count
  await assertFails(as('bob').doc('llimits/alice').get());
});

test('a letter may be a formal note, answer a letter, carry an attachment, or go to a group', async () => {
  await env.withSecurityRulesDisabled(async ctx => { await ctx.firestore().doc('nations/alice').set(nation('Aliceland')); await ctx.firestore().doc('nations/dan').set(nation('Danmark')); });
  const t = Date.now(), ok = async (x, extra, o) => { await unpace('alice'); return letter('alice', 'bob', x, t + Math.floor(Math.random() * 1e6), { extra, ...o }); };
  await assertSucceeds(ok('A note', { k: 'protest' }));
  await assertSucceeds(ok('y'.repeat(2500)));                                                               // a long letter
  await assertFails(ok('No such note', { k: 'insult' }));
  await assertSucceeds(ok('', { sub: 'Photograph', img: 'data:image/jpeg;base64,AAAA' }));
  await assertFails(ok('', { img: 'data:image/svg+xml;base64,AAAA' }));
  await assertFails(ok('x', { img: 'data:image/jpeg;base64,' + 'A'.repeat(16000) }));
  await assertFails(ok('x', { sub: 'x'.repeat(101) }));
  await assertSucceeds(ok('An answer', { r: { t: t - 5, x: 'Your letter' } }));
  await assertFails(ok('A long answer', { r: { t: t - 5, x: 'y'.repeat(161) } }));
  await assertSucceeds(ok('A trade offer', { a: { k: 'deal', id: 'd1' } }));
  await assertSucceeds(ok('A city', { a: { k: 'city', c: 1234, nm: 'Port Alder' } }));
  await assertFails(ok('No such thing', { a: { k: 'bomb' } }));
  await assertFails(ok('A loose key', { a: { k: 'city', html: '<b>' } }));
  // a group letter: one document for each member, counted by the day only, four to a batch
  const g = { id: 'gr:abc-3', m: ['alice', 'bob', 'dan'], nm: 'The Three' };
  await unpace('alice');
  await assertSucceeds(letterBatch('alice', [{ to: 'bob', x: 'To all', t: t + 1 }, { to: 'dan', x: 'To all', t: t + 1 }], { pair: false, extra: { g } }));
  await unpace('alice');
  await assertFails(letterBatch('alice', [{ to: 'carol', x: 'Not a member', t: t + 2 }], { pair: false, extra: { g } }));
  await assertFails(letterBatch('alice', [{ to: 'bob', x: 'Not one of them', t: t + 3 }], { pair: false, extra: { g: { id: 'gr:x', m: ['bob', 'dan'] } } }));
  await assertFails(letterBatch('alice', [1, 2, 3, 4, 5].map(i => ({ to: 'bob', x: 'Five', t: t + 10 + i })), { pair: false, extra: { g } }));   // more than four a batch
});

test('ten letters in a row wait for an answer, and 150 a day is the most', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc('nations/alice').set(nation('Aliceland'));
    await db.doc('lpair/alice~bob').set({ by: 'alice', to: 'bob', u: 9, l: AGO(60000) });
  });
  const t = Date.now();
  await assertSucceeds(letter('alice', 'bob', 'The tenth', t));
  await unpace('alice');
  await assertFails(letter('alice', 'bob', 'The eleventh', t + 1));
  await assertFails(letter('alice', 'bob', 'Counted wrong', t + 1, { uplus: 0 }));
  await assertFails(letter('alice', 'bob', 'Counted down', t + 1, { uplus: -9 }));
  // bob answers, and sets alice's count back to nought in the same batch
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('lpair/bob~alice').set({ by: 'bob', to: 'alice', u: 1, l: AGO(60000) }));
  await assertFails(as('alice').doc('lpair/bob~alice').update({ u: 5 }));                                   // only back to nought
  await assertFails(as('carol').doc('lpair/alice~bob').update({ u: 0 }));                                   // and only by its reader
  {
    const k = await lettersBefore('bob'), db = as('bob'), b = db.batch();
    b.set(db.doc('letters/bob~alice~' + t), { by: 'bob', to: 'alice', x: 'At last', t, ts: NOW(), exp: EXP() });
    b.set(db.doc('llimits/bob'), { l: NOW(), d: today(), n: k.n + 1 });
    b.set(db.doc('lpair/bob~alice'), { by: 'bob', to: 'alice', u: 2, l: NOW() });
    b.update(db.doc('lpair/alice~bob'), { u: 0 });
    await assertSucceeds(b.commit());
  }
  await unpace('alice');
  await assertSucceeds(letter('alice', 'bob', 'Thank you', t + 2));
  await assertSucceeds(as('alice').doc('lpair/alice~bob').get());
  await assertFails(as('carol').doc('lpair/alice~bob').get());
  // the day's count: at most 150, never counted down, a new day starts again
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('llimits/alice').set({ l: AGO(4000), d: today(), n: 150 }));
  await assertFails(letter('alice', 'bob', 'One too many', t + 3));
  await assertFails(letter('alice', 'bob', 'Counted back', t + 3, { count: 1 }));
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('llimits/alice').set({ l: AGO(4000), d: today() - 1, n: 150 }));
  await assertSucceeds(letter('alice', 'bob', 'A new day', t + 4));
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('llimits/alice').set({ l: AGO(4000) }));       // a record from before the count
  await assertSucceeds(letter('alice', 'bob', 'From an older record', t + 5));
});

test('a blocked nation writes no letters and sends no pings; read receipts are their reader’s', async () => {
  await env.withSecurityRulesDisabled(async ctx => { await ctx.firestore().doc('nations/alice').set(nation('Aliceland')); });
  const t = Date.now();
  await assertSucceeds(as('bob').doc('lblock/bob~alice').set({ b: 'bob', x: 'alice', t: NOW() }));
  await assertFails(as('alice').doc('lblock/bob~alice').delete());                                          // only the blocker lifts it
  await assertFails(as('alice').doc('lblock/alice~bob').set({ b: 'bob', x: 'alice', t: NOW() }));           // nor writes one in another's name
  await assertSucceeds(as('alice').doc('lblock/bob~alice').get());                                          // the blocked may see why
  await assertSucceeds(as('alice').doc('lblock/carol~alice').get());                                        // (and that there is none)
  await assertFails(as('carol').doc('lblock/bob~alice').get());
  await assertFails(letter('alice', 'bob', 'Let me in', t));
  await assertFails(as('alice').doc('mailQ/alice~bob~msg').set({ to: 'bob', by: 'alice', k: 'msg', nm: 'Aliceland', t: NOW() }));
  await assertSucceeds(as('bob').doc('lblock/bob~alice').delete());
  await assertSucceeds(letter('alice', 'bob', 'Thank you for unblocking', t + 1));
  // read receipts
  await assertSucceeds(as('bob').doc('lseen/bob~alice').set({ r: 'bob', w: 'alice', t }));
  await assertFails(as('alice').doc('lseen/bob~alice').set({ r: 'bob', w: 'alice', t }));
  await assertFails(as('bob').doc('lseen/bob~alice').set({ r: 'bob', w: 'alice', t: Date.now() + 864e5 }));
  await assertSucceeds(as('alice').collection('lseen').where('w', '==', 'alice').get());
  await assertFails(as('carol').doc('lseen/bob~alice').get());
  await assertFails(as('alice').doc('lseen/bob~alice').delete());
  await assertSucceeds(as('bob').doc('lseen/bob~alice').delete());
  // the server's own records
  await assertFails(as('bob').doc('pushSubs/bob').get());
  await assertFails(as('bob').doc('pushSubs/bob').set({ s: [] }));
  await assertFails(as('bob').doc('lnote/alice~bob').get());
});

test('a letter can be reported, with its words', async () => {
  await env.withSecurityRulesDisabled(async ctx => { await ctx.firestore().doc('nations/alice').set(nation('Aliceland')); });
  const db = as('alice'), b = db.batch();
  b.set(db.collection('reports').doc(), { by: 'alice', kind: 'letter', target: 'bob', post: 'bob~alice~' + Date.now(), reg: 'meridian', reason: 'harassment', t: NOW(), name: 'Bobland', x: 'A rude letter, at length. '.repeat(90) });   // 2,340 characters: a long letter, reported whole
  b.set(db.doc('rlimits/alice'), { r: NOW() });
  await assertSucceeds(b.commit());
});

test('the referee’s records: anyone reads its public key, a player their own army, and nobody writes them', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc('referee/pub').set({ k: 'MFkw', at: 1 });
    await db.doc('referee/key').set({ priv: 'secret', pub: 'MFkw', at: 1 });
    await db.doc('armies/bob').set({ r: 3, at: 1, n: 4, w: 2, last: 1 });
    await db.doc('armies/bob/log/b1').set({ d: 'npc-vellmark', c: 12, p: 0.6, pe: 0.6, cap: 0.95, roll: 0.3, win: true, t: 1 });
  });
  await assertSucceeds(anon().doc('referee/pub').get());
  await assertFails(anon().doc('referee/key').get());
  await assertFails(as('bob').doc('referee/key').get());
  await assertFails(as('bob', { admin: true }).doc('referee/key').get());
  await assertSucceeds(as('bob').doc('armies/bob').get());
  await assertSucceeds(as('bob').doc('armies/bob/log/b1').get());
  await assertFails(as('alice').doc('armies/bob').get());
  await assertFails(as('alice').doc('armies/bob/log/b1').get());
  await assertSucceeds(as('alice', { admin: true }).doc('armies/bob/log/b1').get());
  await assertFails(as('bob').doc('armies/bob').set({ r: 8, at: Date.now() }));             // a refilled army
  await assertFails(as('bob').doc('armies/bob').delete());
  await assertFails(as('bob').doc('armies/bob/log/b2').set({ win: true }));
  await assertFails(as('bob', { admin: true }).doc('referee/pub').set({ k: 'forged' }));
});

test('currencies: everyone reads values, prestige and history; nobody sets them from the game, admins included', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc('fx/meridian').set({ v: 1, day: '2026-10-27', t: 1, j: JSON.stringify({ u: 'Meridian Reach', n: { bob: { v: 2, p: 50, r: 1 } }, ev: [] }) });
    await db.doc('fxh/bob').set({ reg: 'meridian', t: 1, d: { '2026-10-27': [2, 50] } });
    await db.doc('fxs/meridian').set({ v: 1, day: '2026-10-27', t: 1, j: '{}' });
  });
  for (const db of [anon(), as('alice'), as('bob')]) {
    await assertSucceeds(db.doc('fx/meridian').get());
    await assertSucceeds(db.doc('fxh/bob').get());
    await assertFails(db.doc('fxs/meridian').get());
  }
  await assertSucceeds(as('mod', { admin: true }).doc('fxs/meridian').get());
  const pumped = { v: 1, day: '2026-10-28', t: 2, j: JSON.stringify({ u: 'Meridian Reach', n: { bob: { v: 9999, p: 100, r: 1 } }, ev: [] }) };
  for (const db of [anon(), as('bob'), as('mod', { admin: true })]) {
    await assertFails(db.doc('fx/meridian').set(pumped));
    await assertFails(db.doc('fx/meridian').update({ day: 'x' }));
    await assertFails(db.doc('fx/frostmarch').set(pumped));
    await assertFails(db.doc('fx/meridian').delete());
    await assertFails(db.doc('fxh/bob').set({ reg: 'meridian', t: 2, d: { '2026-10-28': [9999, 100] } }, { merge: true }));
    await assertFails(db.doc('fxh/bob').delete());
    await assertFails(db.doc('fxs/meridian').set({ v: 1, day: '', t: 0, j: '{}' }));
  }
});


test('save revisions migrate legacy nations and reject stale, removed, or skipped revisions', async () => {
  const db = as('bob');
  await assertSucceeds(save(db, 'bob', nation('Bobland', { rev: 1 })));
  await sleep(1100);
  await assertFails(save(db, 'bob', nation('Stale', { rev: 1 })));
  await assertFails(save(db, 'bob', nation('Old browser'), {approved:false}));
  await assertFails(save(db, 'bob', nation('Skipped', { rev: 3 })));
  await assertSucceeds(save(db, 'bob', nation('Latest', { rev: 2 })));
});

test('revisioned nations start at one and only integer positive revisions are accepted', async () => {
  const db = as('alice');
  for (const rev of [0, -1, 1.5, 2, '1']) await assertFails(save(db, 'alice', nation('Aliceland', { rev })));
  await assertSucceeds(save(db, 'alice', nation('Aliceland', { rev: 1 })));
});


test('political records, recovery secrets and save permits reject every direct client write',async()=>{
  for(const db of [anon(),as('alice'),as('mod',{admin:true})]){
    for(const path of ['accountIdentity/alice','accountSeen/alice','staffNotes/alice','statsDays/2026-11-01','guestRecovery/hash','recoveryLimits/u_alice','nationPermits/alice/requests/fake','assemblyRegions/meridian/actors/alice','assemblyRegions/meridian/cycles/1/votes/alice','assemblyRegions/meridian/proposals/fake','assemblyRegions/meridian/leadership/current','regionSymbols/meridian','regionSymbols/_all']){
      await assertFails(db.doc(path).set({uid:'alice',v:1}));
      await assertFails(db.doc(path).get());
    }
  }
});
test('an approved save cannot be changed into a forged political payload or replayed after expiry',async()=>{
  const n=nation('Aliceland',{rev:1,permit:'approved'});
  await env.withSecurityRulesDisabled(ctx=>ctx.firestore().doc('nationPermits/alice/requests/approved').set({...Object.fromEntries(['j','reg','name','pop','army','cl','updatedAt','rev'].map(k=>[k,n[k]])),exp:firebase.firestore.Timestamp.fromMillis(Date.now()+120000)}));
  const forged={...n,j:JSON.stringify({name:'Aliceland',asm:{v:[{v:1,w:9999}]}})};
  await assertFails(save(as('alice'),'alice',forged,{approved:false}));
  await assertSucceeds(save(as('alice'),'alice',n,{approved:false}));
  const expired=nation('Danaland',{rev:1,permit:'expired'});
  await env.withSecurityRulesDisabled(ctx=>ctx.firestore().doc('nationPermits/dana/requests/expired').set({...Object.fromEntries(['j','reg','name','pop','army','cl','updatedAt','rev'].map(k=>[k,expired[k]])),exp:AGO(1000)}));
  await assertFails(save(as('dana'),'dana',expired,{approved:false}));
});
test('a deflated save (v 2, z) must carry the permit\'s exact bytes, and never j beside them',async()=>{
  const {deflateRawSync}=await import('node:zlib');
  const n=nation('Zedland',{rev:1,permit:'zip'}),z=firebase.firestore.Blob.fromUint8Array(new Uint8Array(deflateRawSync(Buffer.from(n.j))));
  const permit={...Object.fromEntries(['j','reg','name','pop','army','cl','updatedAt','rev'].map(k=>[k,n[k]])),z,exp:firebase.firestore.Timestamp.fromMillis(Date.now()+120000)};
  await env.withSecurityRulesDisabled(ctx=>ctx.firestore().doc('nationPermits/zed/requests/zip').set(permit));
  const {j,...rest}=n,zipped={...rest,v:2,z};
  const other=firebase.firestore.Blob.fromUint8Array(new Uint8Array(deflateRawSync(Buffer.from(JSON.stringify({name:'Zedland',reg:'meridian',asm:{v:[1]}})))));
  await assertFails(save(as('zed'),'zed',{...zipped,z:other},{approved:false}));   // bytes the permit did not approve
  await assertFails(save(as('zed'),'zed',{...zipped,j},{approved:false}));         // j and z together
  await assertFails(save(as('zed'),'zed',{...zipped,v:1},{approved:false}));       // z under the old version
  await assertFails(save(as('zed'),'zed',{...rest,v:2},{approved:false}));         // neither
  await assertSucceeds(save(as('zed'),'zed',zipped,{approved:false}));
  // the same permit still approves the old form, for a build from before
  await env.withSecurityRulesDisabled(ctx=>ctx.firestore().doc('nationPermits/yan/requests/zip').set(permit));
  await assertSucceeds(save(as('yan'),'yan',{...n},{approved:false}));
});

// development news: admins write posts, images and the index; players read what is published and comment through civic()
const NEWS_ID = 'N0tAReal1dButTwenty0', IMG_ID = 'Img0000000000000000A';
const newsPost = (by, extra = {}) => ({ ti: 'What is new', h: '<p>Hello</p>', ex: 'Hello', as: 'staff', by, nm: 'Pascal', rl: 'Founder & Developer', pub: true, t: Date.now(), ...extra });
test('admins write development news; players read only what is published', async () => {
  const admin = as('mod', { admin: true });
  await assertSucceeds(admin.doc('devnews/' + NEWS_ID).set(newsPost('mod')));
  await assertSucceeds(admin.doc('devnews/draft0000000000000ab').set(newsPost('mod', { pub: false })));
  await assertFails(as('alice').doc('devnews/x0000000000000000000').set(newsPost('alice')));
  await assertFails(as('alice', { mod: true }).doc('devnews/x0000000000000000000').set(newsPost('alice')));
  await assertFails(admin.doc('devnews/x0000000000000000000').set(newsPost('someone-else')));   // signed by the writer
  await assertFails(admin.doc('devnews/x0000000000000000000').set(newsPost('mod', { js: '<script>' })));
  await assertFails(admin.doc('devnews/x0000000000000000000').set(newsPost('mod', { as: 'robot' })));
  await assertFails(admin.doc('devnews/x0000000000000000000').set(newsPost('mod', { h: 'x'.repeat(100001) })));
  await assertSucceeds(admin.doc('devnews/x0000000000000000000').set(newsPost('mod', { as: 'nation', nm: 'Eternia', fl: '{}', rg: 'meridian', lk: true, ed: Date.now(), im: [IMG_ID] })));
  await assertFails(admin.doc('devnews/y0000000000000000000').set(newsPost('mod', { rg: 'atlantis' })));
  await assertSucceeds(anon().doc('devnews/' + NEWS_ID).get());
  await assertSucceeds(as('alice').collection('devnews').where('pub', '==', true).get());
  await assertFails(as('alice').doc('devnews/draft0000000000000ab').get());
  await assertFails(as('alice').collection('devnews').get());                                    // drafts are only for admins
  await assertSucceeds(admin.collection('devnews').get());
  await assertFails(as('alice').doc('devnews/' + NEWS_ID).delete());
  await assertSucceeds(admin.doc('devnews/draft0000000000000ab').delete());
});
test('news comments come only from civic(); their author or an admin deletes one', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('devnews/' + NEWS_ID).set(newsPost('mod'));
    await ctx.firestore().doc('devnews/' + NEWS_ID + '/posts/c1').set({ a: 'bob', t: AGO(1000), x: 'Nice', nm: 'Bobland', rg: 'meridian' });
    await ctx.firestore().doc('devnews/' + NEWS_ID + '/posts/c2').set({ a: 'bob', t: AGO(1000), x: 'Again', nm: 'Bobland', rg: 'meridian' });
  });
  await assertSucceeds(anon().doc('devnews/' + NEWS_ID + '/posts/c1').get());
  await assertFails(as('alice').doc('devnews/' + NEWS_ID + '/posts/c3').set({ a: 'alice', t: NOW(), x: 'Hi', nm: 'Aliceland', rg: 'meridian' }));
  await assertFails(as('bob').doc('devnews/' + NEWS_ID + '/posts/c1').update({ x: 'edited' }));
  await assertFails(as('alice').doc('devnews/' + NEWS_ID + '/posts/c1').delete());
  await assertFails(as('alice', { mod: true }).doc('devnews/' + NEWS_ID + '/posts/c1').delete());   // moderators go through civic(), for the audit log
  await assertSucceeds(as('bob').doc('devnews/' + NEWS_ID + '/posts/c1').delete());
  await assertSucceeds(as('mod', { admin: true }).doc('devnews/' + NEWS_ID + '/posts/c2').delete());
});
test('a news read counts one per player, with their own mark, on a published post', async () => {
  const DRAFT = 'draft0000000000000ab', admin = as('mod', { admin: true }), inc = by => firebase.firestore.FieldValue.increment(by);
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('devnews/' + NEWS_ID).set(newsPost('mod'));
    await ctx.firestore().doc('devnews/' + DRAFT).set(newsPost('mod', { pub: false }));
    await ctx.firestore().doc('devnewsStat/' + NEWS_ID).delete();
  });
  const read = (db, uid, { pid = NEWS_ID, by = 1, mark = {}, count = true, sign = true } = {}) => {
    const b = db.batch();
    if (sign) b.set(db.doc('devnews/' + pid + '/rd/' + uid), mark);
    if (count) b.set(db.doc('devnewsStat/' + pid), { n: inc(by) }, { merge: true });
    return b.commit();
  };
  const n = async () => (await admin.doc('devnewsStat/' + NEWS_ID).get()).data()?.n;
  await assertSucceeds(read(as('alice'), 'alice'));                          // the first read makes the count
  await assertFails(read(as('alice'), 'alice'));                             // once per player
  await assertFails(read(as('bob'), 'bob', { by: 2 }));                      // one at a time
  await assertFails(read(as('bob'), 'carol'));                               // in their own name
  await assertFails(read(as('bob'), 'bob', { mark: { at: 1 } }));            // an empty mark
  await assertFails(read(as('bob'), 'bob', { count: false }));               // no mark without the count
  await assertFails(read(as('bob'), 'bob', { sign: false }));                // no count without a mark
  await assertFails(read(anon(), 'bob'));
  await assertFails(read(as('bob'), 'bob', { pid: DRAFT }));                 // published posts only
  await assertFails(as('bob').doc('devnewsStat/' + NEWS_ID).set({ n: 1, r: { up: 9 } }, { merge: true }));
  await assertSucceeds(read(as('bob'), 'bob'));
  assert.equal(await n(), 2);
  // civic() writes the reactions beside the count; a reader adds to it all the same
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('devnewsStat/' + NEWS_ID).set({ r: { up: 1 }, v: [] }, { merge: true }));
  await assertSucceeds(read(as('carol'), 'carol'));
  assert.equal(await n(), 3);
  await assertSucceeds(anon().doc('devnewsStat/' + NEWS_ID).get());
  await assertFails(as('bob').doc('devnews/' + NEWS_ID + '/rd/bob').get());   // who read what is for admins
  await assertFails(as('bob').doc('devnews/' + NEWS_ID + '/rd/bob').delete());
  await assertSucceeds(admin.collection('devnews/' + NEWS_ID + '/rd').get());
  await assertSucceeds(admin.doc('devnews/' + NEWS_ID + '/rd/bob').delete());
});
test('news images and the index are written only by admins, and read by everyone', async () => {
  const img = (by, extra = {}) => ({ d: 'AAAA', m: 'image/webp', w: 800, h: 600, by, t: Date.now(), ...extra });
  const admin = as('mod', { admin: true });
  await assertSucceeds(admin.doc('devnewsImg/' + IMG_ID).set(img('mod')));
  await assertFails(as('alice').doc('devnewsImg/Img0000000000000000B').set(img('alice')));
  await assertFails(admin.doc('devnewsImg/short').set(img('mod')));
  await assertFails(admin.doc('devnewsImg/Img0000000000000000C').set(img('mod', { m: 'text/html' })));
  await assertFails(admin.doc('devnewsImg/Img0000000000000000C').set(img('mod', { d: 'A'.repeat(960001) })));
  await assertFails(admin.doc('devnewsImg/' + IMG_ID).update({ m: 'image/png' }));               // never changed, only replaced
  await assertSucceeds(anon().doc('devnewsImg/' + IMG_ID).get());
  await assertSucceeds(admin.doc('devnewsMeta/latest').set({ p: [{ i: NEWS_ID, t: Date.now() }] }));
  await assertFails(admin.doc('devnewsMeta/other').set({ p: [] }));
  await assertFails(admin.doc('devnewsMeta/latest').set({ p: [], x: 1 }));
  await assertFails(as('alice').doc('devnewsMeta/latest').set({ p: [] }));
  await assertSucceeds(anon().doc('devnewsMeta/latest').get());
  await assertSucceeds(admin.doc('devnewsImg/' + IMG_ID).delete());
});

test('the Community Board is read by everyone and written only by civic(); presence is the player\'s own', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('cb/meridian').set({ n: 1, r: 0 });
    await ctx.firestore().doc('cb/meridian/posts/t1').set({ a: 'bob', nm: 'Bobland', ti: 'Hi', x: 'Hello', t: 1, la: 1, rc: 0 });
    await ctx.firestore().doc('cbHidden/t1').set({ x: 'secret' });
  });
  await assertSucceeds(anon().doc('cb/meridian').get());
  await assertSucceeds(anon().collection('cb/meridian/posts').orderBy('la', 'desc').limit(30).get());
  await assertFails(as('alice').doc('cb/meridian/posts/t2').set({ a: 'alice', ti: 'Mine', x: 'Forged', t: 1, la: 1, rc: 0 }));
  await assertFails(as('bob').doc('cb/meridian/posts/t1').update({ x: 'edited' }));
  await assertFails(as('alice').doc('cb/meridian').set({ n: 0 }));
  await assertFails(as('alice').doc('cb/meridian/posts/t1').delete());
  await assertFails(as('alice').doc('cbHidden/t1').get());
  await assertSucceeds(as('mod', { admin: true }).doc('cbHidden/t1').get());
  await assertSucceeds(as('alice').doc('presence/alice').set({ t: NOW() }));
  await assertFails(as('alice').doc('presence/alice').set({ t: 1 }));
  await assertFails(as('alice').doc('presence/bob').set({ t: NOW() }));
  await assertSucceeds(anon().doc('presence/alice').get());
  await assertSucceeds(as('bob').doc('cb/meridian/posts/t1').delete());
});

test('the Chancery board is read only by Club members, Founding Supporters, admins and each post’s author', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc('cb/chancery/posts/c1').set({ a: 'carl', nm: 'Carlia', ti: 'Hi', x: 'Members', t: 1, la: 1, rc: 1 });
    await db.doc('cb/chancery/posts/c1/posts/r1').set({ a: 'carl', x: 'Reply', t: 2 });
    await db.doc('shop/vip').set({ vip: { until: Date.now() + 86400000 } });
    await db.doc('shop/old').set({ vip: { until: 5 } });
    await db.doc('shop/fd').set({ owns: { founder: 1700000000000 } });
  });
  for (const who of [as('vip'), as('fd'), as('boss', { admin: true })]) {
    await assertSucceeds(who.collection('cb/chancery/posts').orderBy('la', 'desc').limit(30).get());
    await assertSucceeds(who.doc('cb/chancery/posts/c1/posts/r1').get());
  }
  for (const who of [anon(), as('old'), as('nobody')]) {
    await assertFails(who.collection('cb/chancery/posts').orderBy('la', 'desc').limit(30).get());
    await assertFails(who.doc('cb/chancery/posts/c1/posts/r1').get());
  }
  await assertSucceeds(as('carl').collectionGroup('posts').where('a', '==', 'carl').get());
  await assertFails(as('vip').doc('cb/chancery/posts/c2').set({ a: 'vip', ti: 'x', x: 'y', t: 1, la: 1, rc: 0 }));
});

/* the 2026-12-14 redesign's closed boards: the World Assembly Council's (Delegates and Envoys in councilSeats, the Chair
   in council/state), Admins & Moderators (staff) and Ambassadors & Mentors; Suggestions and Off-topic are open */
test('the closed boards are read only by their members and staff; Suggestions and Off-topic by everyone', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    for (const b of ['council', 'staff', 'ambmentors', 'suggestions', 'offtopic']) {
      await db.doc(`cb/${b}`).set({ n: 1, r: 1 });
      await db.doc(`cb/${b}/posts/p1`).set({ a: 'auth', nm: 'Authoria', ti: 'Hi', x: 'Inside', t: 1, la: 1, rc: 1 });
      await db.doc(`cb/${b}/posts/p1/posts/r1`).set({ a: 'auth', x: 'Reply', t: 2 });
    }
    await db.doc('councilSeats/dele').set({ reg: 'meridian', t: 1 });
    await db.doc('councilSeats/envo').set({ reg: 'frostmarch', t: 1, env: 1 });
    await db.doc('council/state').set({ seats: {}, ch: { reg: 'meridian', id: 'chair', nm: 'Chairland' } });
    await db.doc('ambassadors/ambd').set({ reg: 'meridian', t: 1 });
    await db.doc('mentors/ment').set({ t: 1 });
  });
  const reads = async (who, b) => { await assertSucceeds(who.collection(`cb/${b}/posts`).orderBy('la', 'desc').limit(30).get()); await assertSucceeds(who.doc(`cb/${b}/posts/p1/posts/r1`).get()); };
  const shut = async (who, b) => { await assertFails(who.collection(`cb/${b}/posts`).orderBy('la', 'desc').limit(30).get()); await assertFails(who.doc(`cb/${b}/posts/p1/posts/r1`).get()); };
  for (const b of ['suggestions', 'offtopic']) { await reads(anon(), b); await reads(as('nobody'), b); }
  for (const who of [as('dele'), as('envo'), as('chair'), as('boss', { admin: true }), as('moddy', { mod: true })]) await reads(who, 'council');
  for (const who of [anon(), as('nobody'), as('ambd'), as('ment')]) await shut(who, 'council');
  for (const who of [as('boss', { admin: true }), as('moddy', { mod: true })]) await reads(who, 'staff');
  for (const who of [anon(), as('nobody'), as('dele'), as('ambd', { amb: true }), as('ment')]) await shut(who, 'staff');
  for (const who of [as('ambd'), as('amby', { amb: true }), as('ment'), as('boss', { admin: true })]) await reads(who, 'ambmentors');
  for (const who of [anon(), as('nobody'), as('dele')]) await shut(who, 'ambmentors');
  // every board's summary (its counts) is public; an author still reads their own post wherever it is
  for (const b of ['council', 'staff', 'ambmentors']) await assertSucceeds(anon().doc(`cb/${b}`).get());
  await assertSucceeds(as('auth').collectionGroup('posts').where('a', '==', 'auth').get());
  for (const b of ['council', 'staff', 'ambmentors', 'suggestions']) await assertFails(as('boss', { admin: true }).doc(`cb/${b}/posts/p2`).set({ a: 'boss', ti: 'x', x: 'y', t: 1, la: 1, rc: 0 }));
});

test('a player keeps their own board bookmarks and ignore list (cbMe), and only ambassadors, mentors and staff read New here', async () => {
  const me = as('keeper'), bm = { T1: ['meridian', 'A topic', 1] }, ig = { rude: 'Rudeland' };
  await assertSucceeds(me.doc('cbMe/keeper').set({ bm, ig }));
  await assertSucceeds(me.doc('cbMe/keeper').get());
  await assertSucceeds(me.doc('cbMe/keeper').set({ bm: {}, ig }));
  await assertFails(as('other').doc('cbMe/keeper').get());
  await assertFails(as('other').doc('cbMe/keeper').set({ bm, ig }));
  await assertFails(anon().doc('cbMe/keeper').get());
  await assertFails(me.doc('cbMe/keeper').set({ bm, ig, x: 1 }), 'only the two lists');
  await assertFails(me.doc('cbMe/keeper').set({ bm: 'all', ig }), 'maps only');
  await assertFails(me.doc('cbMe/keeper').set({ bm: Object.fromEntries([...Array(101).keys()].map(i => ['T' + i, ['meridian', 'x', 1]])), ig }), 'at most 100 bookmarks');
  await assertFails(me.doc('cbMe/keeper').set({ bm, ig: Object.fromEntries([...Array(201).keys()].map(i => ['u' + i, 'x'])) }), 'at most 200 ignored');
  await assertSucceeds(me.doc('cbMe/keeper').delete());
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc('cbNew/N1').set({ reg: 'meridian', ti: 'Hello', nm: 'Newland', t: 1 });
    await db.doc('ambassadors/ambd2').set({ reg: 'meridian', t: 1 }); await db.doc('mentors/ment2').set({ t: 1 });
  });
  for (const who of [as('ambd2'), as('amby2', { amb: true }), as('ment2'), as('boss', { admin: true }), as('moddy', { mod: true })])
    await assertSucceeds(who.collection('cbNew').where('t', '<', 5).orderBy('t', 'desc').limit(20).get());
  for (const who of [anon(), as('nobody')]) await assertFails(who.doc('cbNew/N1').get());
  await assertFails(as('boss', { admin: true }).doc('cbNew/N2').set({ reg: 'meridian', ti: 'x', nm: 'x', t: 1 }), 'only the server writes it');
});

test('a board poll\'s counts are for anyone signed in; a vote, and support for a suggestion, only for the nation that gave it', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc('cbPoll/T1').set({ n: [1, 0], v: 1 });
    await db.doc('cbPv/T1~bob').set({ a: 'bob', tid: 'T1', i: 0, t: 1 });
    await db.doc('cbSu/T1~bob').set({ a: 'bob', tid: 'T1', t: 1 });
    await db.doc('cbVc/T1').set({ n: 5 });
    await db.doc('cbVw/bob').set({ d: '2026-12-15', l: ['T1'] });
  });
  await assertSucceeds(as('carol').doc('cbPoll/T1').get());
  await assertFails(anon().doc('cbPoll/T1').get());
  for (const c of ['cbPv', 'cbSu']) {
    await assertSucceeds(as('bob').doc(c + '/T1~bob').get());
    await assertFails(as('carol').doc(c + '/T1~bob').get());
    await assertFails(as('carol').collection(c).where('tid', '==', 'T1').get(), 'no list of who voted');
    await assertFails(as('bob').doc(c + '/T1~bob').set({ a: 'bob', tid: 'T1', i: 1, t: 2 }), 'only the server writes it');
  }
  await assertFails(as('carol').doc('cbPoll/T1').set({ n: [9, 9], v: 18 }), 'only the server counts');
  for (const p of ['cbVc/T1', 'cbVw/bob']) await assertFails(as('bob').doc(p).get(), 'the view counts are the server\'s');
});

test('a player reads and clears only their own @mentions; nobody writes them', async () => {
  await env.withSecurityRulesDisabled(async ctx => { await ctx.firestore().doc('mentions/bob/m/m1').set({ by: 'alice', nm: 'Alicia', reg: 'meridian', tid: 't', x: 'hi', t: 1 }); });
  await assertSucceeds(as('bob').collection('mentions/bob/m').orderBy('t', 'desc').limit(20).get());
  await assertFails(as('alice').doc('mentions/bob/m/m1').get());
  await assertFails(anon().doc('mentions/bob/m/m1').get());
  await assertFails(as('alice').doc('mentions/bob/m/m2').set({ by: 'alice', t: 1 }));
  await assertFails(as('bob').doc('mentions/bob/m/m1').update({ x: 'changed' }));
  await assertFails(as('alice').doc('mentions/bob/m/m1').delete());
  await assertSucceeds(as('bob').doc('mentions/bob/m/m1').delete());
});

test('a player reads their own copies of the topics they follow and only marks them read; board profiles are public and server-written', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc('cbWatch/bob/t/t1').set({ reg: 'meridian', ti: 'Iron for oil?', f: 1, n: 3, t: 5, nt: 5, nm: 'Aliceland', s: 1 });
    await db.doc('cbSubs/t1').set({ reg: 'meridian', f: { bob: 1 } });
    await db.doc('cbRx/bob').set({ p: ['meridian/t1'] });
    await db.doc('cbUser/bob').set({ n: 4, t: 5, nm: 'Bobland', rg: 'meridian', sg: 'Hello' });
  });
  await assertSucceeds(as('bob').collection('cbWatch/bob/t').orderBy('t', 'desc').limit(100).get());
  await assertFails(as('alice').doc('cbWatch/bob/t/t1').get());
  await assertFails(anon().doc('cbWatch/bob/t/t1').get());
  // reading the topic: n back to 0 and the time it was read, nothing else
  await assertSucceeds(as('bob').doc('cbWatch/bob/t/t1').set({ n: 0, s: Date.now() }, { merge: true }));
  await assertFails(as('bob').doc('cbWatch/bob/t/t1').set({ n: 5 }, { merge: true }));
  await assertFails(as('bob').doc('cbWatch/bob/t/t1').set({ f: 0 }, { merge: true }));
  await assertFails(as('bob').doc('cbWatch/bob/t/t1').set({ n: 0, s: 'now' }, { merge: true }));
  await assertFails(as('bob').doc('cbWatch/bob/t/t2').set({ reg: 'meridian', ti: 'Mine', f: 1, n: 0, t: 1 }));
  await assertFails(as('alice').doc('cbWatch/bob/t/t1').set({ n: 0, s: 1 }, { merge: true }));
  await assertFails(as('bob').doc('cbWatch/bob/t/t1').delete());
  for (const path of ['cbSubs/t1', 'cbRx/bob']) { await assertFails(as('bob').doc(path).get()); await assertFails(as('bob').doc(path).set({})); }
  await assertSucceeds(anon().doc('cbUser/bob').get());
  await assertFails(as('bob').doc('cbUser/bob').set({ n: 999 }, { merge: true }));
  await assertFails(as('bob').doc('cbUser/bob').delete());
  await assertFails(as('alice').doc('cbUser/alice').set({ n: 1, sg: 'Forged' }));
});

test('a mail ping is one per sender, nation and kind, under the sender\'s saved name, to its own region, and paced', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc('nations/alice').set(nation('Aliceland'));
    await db.doc('nations/carol').set(nation('Caroland', { reg: 'frostmarch' }));
  });
  const ping = (by, to, k, extra = {}, id = by + '~' + to + '~' + k) => as(by).doc('mailQ/' + id).set({ to, by, k, nm: 'Aliceland', t: NOW(), ...extra });
  await assertSucceeds(ping('alice', 'bob', 'msg'));
  await assertFails(ping('alice', 'bob', 'msg'), 'refreshed within 10 minutes');
  await assertSucceeds(ping('alice', 'bob', 'war'));
  await assertFails(ping('alice', 'bob', 'trade', {}, 'random-id'), 'any other document');
  await assertFails(ping('alice', 'bob', 'trade', { nm: 'Click here, prize inside' }), 'words of the player\'s own');
  await assertFails(ping('alice', 'carol', 'msg'), 'another region');
  await assertFails(ping('alice', 'nobody', 'msg'), 'a nation that does not exist');
  await assertFails(as('alice').doc('mailQ/bob~alice~msg').set({ to: 'alice', by: 'bob', k: 'msg', nm: 'Bobland', t: NOW() }), 'in someone else\'s name');
  await assertFails(as('dave').doc('mailQ/dave~bob~msg').set({ to: 'bob', by: 'dave', k: 'msg', nm: 'Daveland', t: NOW() }), 'without a nation');
  await env.withSecurityRulesDisabled(async ctx => { await ctx.firestore().doc('mailQ/alice~bob~msg').update({ t: AGO(11 * 60000) }); });
  await assertSucceeds(ping('alice', 'bob', 'msg'), 'refreshed after 10 minutes');
  await assertFails(as('alice').doc('mailQ/alice~bob~msg').get(), 'write-only');
});

test('recruits are filed only by the server; a recruiter reads the ones naming them', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc('nations/alice').set(nation('Aliceland'));
    await db.doc('recruits/carol').set({ r: 'bob', t: AGO(1000) });
  });
  await assertFails(as('alice').doc('recruits/alice').set({ r: 'bob', t: NOW() }));
  await assertSucceeds(as('bob').collection('recruits').where('r', '==', 'bob').get());
  await assertFails(as('alice').doc('recruits/carol').get());
});

test('the lineage reads the recruits naming it as g; the notes are public, the weekend too; /join/ records are the server’s', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc('recruits/dave').set({ r: 'carol', g: 'bob', t: AGO(1000), p: 1 });
    await db.doc('recruitNote/bob').set({ m: 'Come and be my neighbour', t: Date.now() });
    await db.doc('rcEvent/live').set({ m: 2, from: Date.now() - 1000, until: Date.now() + 3600e3 });
    await db.doc('joinSlug/bobland').set({ u: 'bob', t: Date.now() });
    await db.doc('joinCard/bob').set({ s: 'bobland' });
  });
  await assertSucceeds(as('bob').collection('recruits').where('g', '==', 'bob').get());
  await assertSucceeds(as('bob').doc('recruits/dave').get(), 'its recruiter’s recruiter');
  await assertSucceeds(as('carol').doc('recruits/dave').get(), 'its recruiter');
  await assertFails(as('alice').doc('recruits/dave').get());
  await assertFails(as('alice').collection('recruits').where('g', '==', 'bob').get());
  await assertSucceeds(as('alice').doc('recruitNote/bob').get());
  await assertFails(as('bob').doc('recruitNote/bob').set({ m: 'Written by hand', t: Date.now() }), 'only the server writes the note');
  await assertSucceeds(as('alice').doc('rcEvent/live').get());
  await assertFails(as('alice').doc('rcEvent/live').set({ m: 2, from: 0, until: Date.now() + 1e9 }));
  await assertFails(as('bob').doc('joinSlug/bobland').get());
  await assertFails(as('bob').doc('joinCard/bob').get());
});

test('Supply Caches are written only by the server; the nation that sent one and the nation it is for read it', async () => {
  const x = Date.now() + 86400000;
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('supply/alice_abc12345').set({ f: 'alice', to: 'bob', r: { goods: 5 }, q: 5, m: 'Welcome!', x, o: 0 });
  });
  await assertSucceeds(as('alice').doc('supply/alice_abc12345').get());
  await assertSucceeds(as('bob').doc('supply/alice_abc12345').get());
  await assertFails(as('carol').doc('supply/alice_abc12345').get());
  await assertSucceeds(as('bob').collection('supply').where('to', '==', 'bob').where('x', '>', Date.now()).get());
  await assertSucceeds(as('alice').collection('supply').where('f', '==', 'alice').where('x', '>', Date.now()).get());
  await assertFails(as('carol').collection('supply').where('to', '==', 'bob').get());
  await assertFails(as('bob').doc('supply/bob_abc12345').set({ f: 'bob', to: 'alice', r: { goods: 300 }, q: 300, m: '', x, o: 0 }));
  await assertFails(as('bob').doc('supply/alice_abc12345').update({ o: 1 }));
  await assertFails(as('alice').doc('supply/alice_abc12345').delete());
});

test('alliances and the allyOf index are read by everyone and written only by the server; only members read the channel', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc('alliances/al1').set({ reg: 'meridian', name: 'The Pact', ld: 'bob', mem: { bob: { t: 1 }, carol: { t: 2 } }, npc: {}, iv: {}, rq: {} });
    await db.doc('alliances/al1/chat/m1').set({ a: 'bob', nm: 'Bobland', x: 'Allies only', t: 1 });
    await db.doc('allyOf/bob').set({ a: 'al1', reg: 'meridian', t: 1 });
    await db.doc('alliances/al1/priv/plan').set({ tg: 'npc-x', tn: 'Vellmark', at: 1, end: 2, by: 'bob', t: 1, nt: '', p: {} });
    await db.doc('alMarks/dave').set({ l: [{ aid: 'al1', an: 'The Pact', t: 1, q: 600 }] });
  });
  await assertSucceeds(anon().doc('alliances/al1').get());
  /* alliance roles (4 December 2026): the war planner is the members' own; the marks of leaving with supplies are public */
  await assertSucceeds(as('carol').doc('alliances/al1/priv/plan').get());
  await assertFails(as('alice').doc('alliances/al1/priv/plan').get());
  await assertFails(anon().doc('alliances/al1/priv/plan').get());
  await assertFails(as('bob').doc('alliances/al1/priv/plan').set({ tg: 'npc-y' }));
  await assertSucceeds(anon().doc('alMarks/dave').get());
  await assertFails(as('dave').doc('alMarks/dave').set({ l: [] }));
  await assertFails(as('dave').doc('alMarks/dave').delete());
  await assertSucceeds(anon().collection('alliances').where('reg', '==', 'meridian').get());
  await assertSucceeds(anon().doc('allyOf/bob').get());
  await assertSucceeds(as('carol').collection('alliances/al1/chat').orderBy('t', 'desc').limit(60).get());
  await assertFails(as('alice').collection('alliances/al1/chat').orderBy('t', 'desc').limit(60).get());
  await assertFails(anon().doc('alliances/al1/chat/m1').get());
  await assertSucceeds(as('mod', { admin: true }).collection('alliances/al1/chat').orderBy('t', 'desc').limit(60).get());  // an observing admin reads it
  await assertFails(as('mod', { admin: true }).doc('alliances/al1/chat/m3').set({ a: 'mod', x: 'Staff', t: 3 }));
  await assertFails(as('bob').doc('alliances/al1/chat/m2').set({ a: 'bob', x: 'Forged', t: 2 }));
  await assertFails(as('bob').doc('alliances/al1').update({ ld: 'alice' }));
  await assertFails(as('alice').doc('alliances/al2').set({ reg: 'meridian', name: 'Mine', ld: 'alice', mem: { alice: { t: 1 } } }));
  await assertFails(as('alice').doc('allyOf/alice').set({ a: 'al1' }));
  await assertFails(as('alice').doc('alPace/alice').get());
  /* a player deleting their account finds their board posts, never the channel (not a 'posts' collection) */
  await assertSucceeds(as('bob').collectionGroup('posts').where('a', '==', 'bob').get());
});

test('treaties are read by everyone and written only by the server', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('treaties/nap_alice_bob').set({ k: 'nap', reg: 'meridian', p: ['alice', 'bob'], a: 'alice', b: 'bob', st: 'active', t: 1, at: 1 });
  });
  await assertSucceeds(anon().doc('treaties/nap_alice_bob').get());
  await assertSucceeds(anon().collection('treaties').where('reg', '==', 'meridian').get());
  await assertSucceeds(as('carol').collection('treaties').where('p', 'array-contains', 'bob').get());
  await assertFails(as('alice').doc('treaties/nap_alice_bob').update({ st: 'broken', by: 'bob' }));
  await assertFails(as('alice').doc('treaties/trade_alice_bob').set({ k: 'trade', reg: 'meridian', p: ['alice', 'bob'], a: 'alice', b: 'bob', st: 'active', t: 1 }));
  await assertFails(as('bob').doc('treaties/nap_alice_bob').delete());
});

test('nation market offers are public and only the referee writes offers and releases', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('nationMarket/alice_abc123').set({ owner: 'alice', region: 'meridian', status: 'open' });
    await ctx.firestore().doc('marketReleases/alice_abc123').set({ owner: 'alice', generation: 1 });
  });
  await assertSucceeds(anon().doc('nationMarket/alice_abc123').get());
  await assertSucceeds(as('bob').collection('nationMarket').where('region', '==', 'meridian').where('status', '==', 'open').get());
  await assertFails(as('bob').doc('nationMarket/alice_abc123').update({ status: 'accepted', acceptedBy: 'bob' }));
  await assertFails(as('alice').doc('nationMarket/alice_abc123').delete());
  await assertFails(as('alice').doc('marketReleases/alice_abc123').get());
  await assertFails(as('alice').doc('marketReleases/alice_new123').set({ owner: 'alice' }));
});

test('joint ventures are read by everyone and written only by the server', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('ventures/alice_abc123').set({ k: 'road', reg: 'meridian', p: ['alice', 'bob'], a: 'alice', b: 'bob', ca: 1, cb: 3, path: [1, 2, 3], st: 'offered', t: 1, x: 2 });
  });
  await assertSucceeds(anon().doc('ventures/alice_abc123').get());
  await assertSucceeds(anon().collection('ventures').where('reg', '==', 'meridian').get());
  await assertFails(as('bob').doc('ventures/alice_abc123').update({ st: 'active', at: 1, d: 1 }));
  await assertFails(as('alice').doc('ventures/alice_def456').set({ k: 'rail', reg: 'meridian', p: ['alice', 'bob'], a: 'alice', b: 'bob', st: 'active', t: 1 }));
  await assertFails(as('alice').doc('ventures/alice_abc123').delete());
});

test('the riddle of the week: read by everyone, a nation reads only its own guesses, and nobody reads the answer', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('riddles/meridian_20261116').set({ reg: 'meridian', t: 1, x: 2, q: ['a line'], n: 0, top: [], tu: [] });
    await ctx.firestore().doc('riddles/meridian_20261116/guesses/alice').set({ u: 'alice', g: [5], ok: 0, r: 0, t: 1 });
    await ctx.firestore().doc('riddleKeys/meridian_20261116').set({ c: 1234 });
  });
  await assertSucceeds(anon().doc('riddles/meridian_20261116').get());
  await assertSucceeds(as('alice').doc('riddles/meridian_20261116/guesses/alice').get());
  await assertFails(as('bob').doc('riddles/meridian_20261116/guesses/alice').get());
  await assertFails(anon().doc('riddles/meridian_20261116/guesses/alice').get());
  await assertFails(as('alice').doc('riddleKeys/meridian_20261116').get());
  await assertFails(anon().doc('riddleKeys/meridian_20261116').get());
  await assertFails(as('alice').doc('riddles/meridian_20261116').update({ n: 1 }));
  await assertFails(as('alice').doc('riddles/meridian_20261116/guesses/alice').set({ u: 'alice', g: [], ok: 1, r: 1, t: 1 }));
  await assertFails(as('alice').doc('riddleKeys/meridian_20261116').set({ c: 1 }));
});

test('the newspaper: press/ is read by everyone and written only by the server; an edition is filed once, by a player of its region, a week at most after it closed', async () => {
  const EPOCH = Date.UTC(2026, 0, 1), DAYMS = 86400000, today = Math.floor((Date.now() - EPOCH) / DAYMS) + 1;
  const paper = (no, by, extra = {}) => ({ r: 'meridian', no, by, v: 1, j: '{"v":1}', t: NOW(), ...extra });
  await assertSucceeds(anon().doc('press/meridian').get());
  await assertFails(as('bob').doc('press/meridian').set({ nm: 'The Bob Times' }));
  const no = today - 2, id = 'papers/meridian_' + no;
  await assertSucceeds(as('bob').doc(id).set(paper(no, 'bob')));
  // filed once: nobody changes or removes it but an admin
  await assertFails(as('bob').doc(id).set(paper(no, 'bob', { j: '{"v":1,"x":1}' })));
  await assertFails(as('bob').doc(id).delete());
  await assertSucceeds(as('bob').doc(id).get());
  await assertFails(anon().doc(id).get());
  // only a player of the region, under their own name, with the server's time, nothing else
  await assertFails(as('carol').doc('papers/meridian_' + (today - 3)).set(paper(today - 3, 'carol')));
  await assertFails(as('bob').doc('papers/meridian_' + (today - 3)).set(paper(today - 3, 'carol')));
  await assertFails(as('bob').doc('papers/meridian_' + (today - 3)).set(paper(today - 3, 'bob', { t: AGO(0) })));
  await assertFails(as('bob').doc('papers/meridian_' + (today - 3)).set(paper(today - 3, 'bob', { extra: 1 })));
  await assertFails(as('bob').doc('papers/meridian_' + (today - 4)).set(paper(today - 3, 'bob')));
  // not before it has closed (and an hour more), not more than a week after
  await assertFails(as('bob').doc('papers/meridian_' + today).set(paper(today, 'bob')));
  await assertFails(as('bob').doc('papers/meridian_' + (today - 8)).set(paper(today - 8, 'bob')));
  await assertSucceeds(as('mod', { admin: true }).doc(id).delete());
});

test('the retired flag competition: its records and the Club months it gave are the server’s alone; nothing is read or written from a browser', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc('flagc/2026-11').set({ n: 2, st: 'done', res: { top: [] } });
    await db.doc('flagc/2026-11/hall/e1').set({ u: 'alice', nm: 'Aliceland', pl: 1 });
    await db.doc('flagc/2026-11/flags/e1').set({ u: 'alice', fl: '{}', n: 0 });
    await db.doc('flagc/2026-11/votes/alice').set({ v: {} });
    await db.doc('fcDraft/alice').set({ fl: '{}', t: 1 });
    await db.doc('shopPrize/alice').set({ m: { 'fc-2026-11': 1 } });
  });
  for (const who of [anon(), as('alice'), as('bob'), as('mod', { admin: true })]) {
    await assertFails(who.doc('flagc/2026-11').get());
    await assertFails(who.collection('flagc/2026-11/hall').get());
    await assertFails(who.doc('flagc/2026-11/hall/e1').get());
    await assertFails(who.doc('flagc/2026-11/flags/e1').get());
    await assertFails(who.doc('flagc/2026-11/votes/alice').get());
    await assertFails(who.doc('fcDraft/alice').get());
    await assertFails(who.doc('shopPrize/alice').get());
  }
  for (const who of [as('alice'), as('mod', { admin: true })]) {
    await assertFails(who.doc('flagc/2026-11').set({ n: 99 }, { merge: true }));
    await assertFails(who.doc('flagc/2026-12').set({ n: 1 }));
    await assertFails(who.doc('flagc/2026-11/hall/e1').delete());
    await assertFails(who.doc('fcDraft/alice').set({ fl: '{}', t: 2 }));
    await assertFails(who.doc('shopPrize/alice').set({ m: { x: 1 } }));
  }
});

test('Certamen: the plan, each edition and its hall are public; the gallery opens with the voting; whose an entry is, the ballots and reports are the server’s', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc('certamenPlan/main').set({ s: { 1: { e: 1, c: ['sedes'] } } });
    await db.doc('certamen/40').set({ e: 40, st: 'entries', n: 1 });
    await db.doc('certamen/40/gallery/g1').set({ k: 0.5, d: '{}', c: 'vexillum' });
    await db.doc('certamen/41').set({ e: 41, st: 'voting', n: 1, pub: 1 });
    await db.doc('certamen/41/gallery/g1').set({ k: 0.5, d: '{}', c: 'vexillum' });
    await db.doc('certamen/41/hall/g1').set({ u: 'alice', nm: 'Aliceland', v: 3, pl: 1 });
    await db.doc('certamen/41/entries/g1').set({ u: 'alice', nm: 'Aliceland', d: '{}' });
    await db.doc('certamen/41/mine/alice').set({ e: 'g1' });
    await db.doc('certamen/41/ballots/bob').set({ v: ['g1'] });
    await db.doc('certamen/41/reps/g1~bob').set({ e: 'g1', by: 'bob', why: 'copy' });
    await db.doc('ctTest/clock').set({ skew: 0 });
  });
  for (const who of [anon(), as('bob')]) {
    await assertSucceeds(who.doc('certamenPlan/main').get());
    await assertSucceeds(who.doc('certamen/40').get());
    await assertSucceeds(who.collection('certamen/41/gallery').orderBy('k').limit(24).get());
    await assertSucceeds(who.doc('certamen/41/gallery/g1').get());
    await assertSucceeds(who.collection('certamen/41/hall').orderBy('v', 'desc').get());
  }
  for (const who of [anon(), as('alice'), as('bob'), as('mod', { admin: true })]) {
    await assertFails(who.doc('certamen/40/gallery/g1').get());
    await assertFails(who.collection('certamen/40/gallery').get());
    await assertFails(who.doc('certamen/41/entries/g1').get());
    await assertFails(who.collection('certamen/41/entries').get());
    await assertFails(who.doc('certamen/41/mine/alice').get());
    await assertFails(who.doc('certamen/41/ballots/bob').get());
    await assertFails(who.collection('certamen/41/reps').get());
    await assertFails(who.doc('ctTest/clock').get());
  }
  for (const who of [as('alice'), as('bob'), as('mod', { admin: true })]) {
    await assertFails(who.doc('certamen/41').set({ n: 99 }, { merge: true }));
    await assertFails(who.doc('certamen/42').set({ e: 42 }));
    await assertFails(who.doc('certamenPlan/main').set({ s: {} }));
    await assertFails(who.doc('certamen/41/gallery/g2').set({ k: 0.1, d: '{}' }));
    await assertFails(who.doc('certamen/41/hall/g1').set({ pl: 1 }, { merge: true }));
    await assertFails(who.doc('certamen/41/ballots/bob').set({ v: ['g1', 'g1'] }));
    await assertFails(who.doc('certamen/41/entries/g9').set({ u: 'bob', d: '{}' }));
    await assertFails(who.doc('ctTest/clock').set({ skew: 1 }));
  }
});

test('a region chat is read by the nations of that region and by admins, and written only by the server', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('rchat/meridian/chat/l1').set({ a: 'bob', nm: 'Bobland', x: 'Hello', t: 1 });
  });
  await assertSucceeds(as('bob').collection('rchat/meridian/chat').orderBy('t', 'desc').limit(60).get());
  await assertSucceeds(as('bob').doc('rchat/meridian/chat/l1').get());
  await assertFails(as('carol').collection('rchat/meridian/chat').orderBy('t', 'desc').limit(60).get());
  await assertFails(as('carol').doc('rchat/meridian/chat/l1').get());
  await assertFails(as('nobody').collection('rchat/meridian/chat').limit(1).get());
  await assertFails(anon().collection('rchat/meridian/chat').limit(1).get());
  await assertFails(as('bob').doc('rchat/atlantis/chat/l1').get());
  await assertSucceeds(as('admin', { admin: true }).collection('rchat/meridian/chat').orderBy('t', 'desc').limit(60).get());
  await assertSucceeds(as('admin', { admin: true }).collection('rchat/frostmarch/chat').limit(1).get());
  await assertFails(as('bob').doc('rchat/meridian/chat/l2').set({ a: 'bob', nm: 'Bobland', x: 'Forged', t: 2 }));
  await assertFails(as('bob').doc('rchat/meridian/chat/l1').update({ x: 'Changed' }));
  await assertFails(as('bob').doc('rchat/meridian/chat/l1').delete());
  await assertFails(as('admin', { admin: true }).doc('rchat/meridian/chat/l1').delete());
  await assertFails(as('bob').doc('rcPace/bob').get());
  await assertFails(as('bob').doc('rcPace/bob').set({ p: [] }));
  // the flags chat lines name by key (functions/regionchat.js rcFlagKey): any signed-in player reads one, only the
  // server writes them
  await env.withSecurityRulesDisabled(async ctx => { await ctx.firestore().doc('chatFlags/k0k0k0k0k0k0k0k0').set({ f: '{"p":"tri-v"}' }); });
  await assertSucceeds(as('bob').doc('chatFlags/k0k0k0k0k0k0k0k0').get());
  await assertFails(anon().doc('chatFlags/k0k0k0k0k0k0k0k0').get());
  await assertFails(as('bob').doc('chatFlags/k0k0k0k0k0k0k0k0').set({ f: '{"p":"plain"}' }));
  await assertFails(as('bob').doc('chatFlags/k1k1k1k1k1k1k1k1').set({ f: '{"p":"plain"}' }));
  await assertFails(as('bob').doc('chatFlags/k0k0k0k0k0k0k0k0').delete());
  await assertFails(as('bob').doc('rcNote/bob').get());
  await assertFails(as('bob').doc('rcNote/bob').set({ t: 1 }));
  await assertFails(as('bob').doc('rchat/meridian/chat/l1').update({ rv: { bob: 'hear' } }));
  // when a new nation was welcomed in the chat (functions/regionchat.js, rcHello): the server's alone
  await assertFails(as('bob').doc('rcHello/bob').get());
  await assertFails(as('bob').doc('rcHello/bob').set({ g: 1, t: 1 }));
  // a chat's pinned line (functions/regionchat.js, rcPin; 19 Dec 2026): read as the chat's lines are, written only by the
  // server; a duel's picks while one duellist waits for the other (rcDuel): nobody's to read, not even an admin's
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('rcpin/meridian/chat/now').set({ id: 'l1', a: 'bob', nm: 'Bobland', x: 'Hello', t: 1 });
    await ctx.firestore().doc('rcduel/meridian/chat/l1').set({ a: 'bob', pa: 'e' });
  });
  await assertSucceeds(as('bob').doc('rcpin/meridian/chat/now').get());
  await assertSucceeds(as('admin', { admin: true }).doc('rcpin/meridian/chat/now').get());
  await assertFails(as('carol').doc('rcpin/meridian/chat/now').get());
  await assertFails(anon().doc('rcpin/meridian/chat/now').get());
  await assertFails(as('bob').doc('rcpin/meridian/chat/now').set({ id: 'l2', a: 'bob', x: 'Mine now', t: 2 }));
  await assertFails(as('bob').doc('rcpin/meridian/chat/now').delete());
  await assertFails(as('bob').doc('rcduel/meridian/chat/l1').get());
  await assertFails(as('admin', { admin: true }).doc('rcduel/meridian/chat/l1').get());
  await assertFails(as('bob').doc('rcduel/meridian/chat/l1').set({ a: 'bob', pb: 'g' }));
  await assertFails(as('bob').doc('rcHello/~meridian').get());
  await assertFails(as('bob').doc('rchat/meridian/chat/l3').set({ a: 'bob', nm: 'Bobland', x: 'Bobland has been founded', t: 3, sys: 'found' }));
  // GIFs (functions/gifs.js): the GIPHY key, the shared cache of searches and each player's searches and GIFs shown are
  // the server's alone; whether GIFs are on is public, and only the server writes it
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('authConfig/giphy').set({ key: 'secretkey123', rating: 'g' });
    await ctx.firestore().doc('gifs/cache/chat/abc').set({ k: 'trend:g:0:', r: [], t: 1 });
    await ctx.firestore().doc('gifPace/bob').set({ p: [], s: ['abcde'] });
    await ctx.firestore().doc('home/gifs').set({ on: true, at: 1 });
  });
  await assertFails(as('bob').doc('authConfig/giphy').get());
  await assertFails(as('admin', { admin: true }).doc('authConfig/giphy').get());
  await assertFails(as('bob').doc('gifs/cache/chat/abc').get());
  await assertFails(as('bob').doc('gifs/cache/chat/new').set({ k: 'q:g:0:cat', r: [{ id: 'evil1', w: 1, h: 1 }], t: 9 }));
  await assertFails(as('bob').doc('gifPace/bob').get());
  await assertFails(as('bob').doc('gifPace/bob').set({ p: [], s: ['forged1'] }));
  await assertSucceeds(anon().doc('home/gifs').get());
  await assertFails(as('admin', { admin: true }).doc('home/gifs').set({ on: false, at: 2 }));
});

test('mentors, ambassadors and staff read every region’s chat and how lively each is; players read neither', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc('rchat/meridian/chat/l9').set({ a: 'bob', nm: 'Bobland', x: 'Hello', t: 1 });
    await db.doc('rchat/meridian').set({ t: 1, h: { 1: 1 } });
    await db.doc('mentors/mira').set({ t: 1, by: 'admin', nm: 'Miraland', reg: 'frostmarch', lang: ['en'] });
    await db.doc('nations/mira').set({ name: 'Miraland', reg: 'frostmarch' });
    await db.doc('ambassadors/envy').set({ t: 1 });
    await db.doc('nations/envy').set({ name: 'Envyland', reg: 'frostmarch' });
    await db.doc('nations/fred').set({ name: 'Fredland', reg: 'frostmarch' });
  });
  // a region's lines: its own nations, and the roaming roles from anywhere (functions/regionchat.js, rcRoams)
  await assertSucceeds(as('mira').doc('rchat/meridian/chat/l9').get());
  await assertSucceeds(as('mira').collection('rchat/meridian/chat').orderBy('t', 'desc').limit(60).get());
  await assertSucceeds(as('envy').collection('rchat/meridian/chat').orderBy('t', 'desc').limit(60).get());
  await assertSucceeds(as('mod', { mod: true }).collection('rchat/meridian/chat').limit(1).get());
  await assertFails(as('fred').doc('rchat/meridian/chat/l9').get());
  // the regions' activity, for the Region list (rchat/{reg} {t, h})
  await assertSucceeds(as('mira').collection('rchat').where('t', '>', 0).get());
  await assertSucceeds(as('envy').doc('rchat/meridian').get());
  await assertSucceeds(as('admin', { admin: true }).collection('rchat').where('t', '>', 0).get());
  await assertFails(as('fred').collection('rchat').where('t', '>', 0).get());
  await assertFails(as('bob').doc('rchat/meridian').get());
  await assertFails(anon().doc('rchat/meridian').get());
  // and written only by the server
  await assertFails(as('mira').doc('rchat/meridian').set({ t: 2, h: {} }));
  await assertFails(as('admin', { admin: true }).doc('rchat/meridian').set({ t: 2, h: {} }));
  await assertFails(as('mira').doc('rchat/meridian/chat/l10').set({ a: 'mira', nm: 'Miraland', x: 'Forged', t: 2 }));
});

test('the world chat is read by every player with a nation, of any region, and by admins, and written only by the server', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('rchat/world/chat/w1').set({ a: 'bob', nm: 'Bobland', x: 'Hello, every region', t: 1, rg: 'meridian' });
    await ctx.firestore().doc('rcimg/world/chat/w1').set({ a: 'admin', d: 'data:image/png;base64,iVBORw0KGgo=', k: 'png', t: 1 });
  });
  // a nation of the Meridian Reach and one of the Frostmarch read it alike
  await assertSucceeds(as('bob').collection('rchat/world/chat').orderBy('t', 'desc').limit(60).get());
  await assertSucceeds(as('carol').collection('rchat/world/chat').orderBy('t', 'desc').limit(60).get());
  await assertSucceeds(as('carol').doc('rchat/world/chat/w1').get());
  await assertSucceeds(as('carol').doc('rcimg/world/chat/w1').get());
  // not a player with no nation, nor anyone signed out
  await assertFails(as('nobody').collection('rchat/world/chat').limit(1).get());
  await assertFails(as('nobody').doc('rcimg/world/chat/w1').get());
  await assertFails(anon().collection('rchat/world/chat').limit(1).get());
  await assertSucceeds(as('admin', { admin: true }).collection('rchat/world/chat').orderBy('t', 'desc').limit(60).get());
  // nobody writes a line, a reaction or a picture; the server does
  await assertFails(as('bob').doc('rchat/world/chat/w2').set({ a: 'bob', nm: 'Bobland', x: 'Forged', t: 2 }));
  await assertFails(as('carol').doc('rchat/world/chat/w1').update({ x: 'Changed' }));
  await assertFails(as('carol').doc('rchat/world/chat/w1').update({ rv: { carol: 'hear' } }));
  await assertFails(as('bob').doc('rchat/world/chat/w1').delete());
  await assertFails(as('admin', { admin: true }).doc('rchat/world/chat/w1').delete());
  await assertFails(as('bob').doc('rcimg/world/chat/w3').set({ a: 'bob', d: 'x', k: 'png', t: 3 }));
});

test('the French chat is read as the world chat is: by every player with a nation, of any region, and by staff, and written only by the server', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('rchat/fr/chat/f1').set({ a: 'bob', nm: 'Bobland', x: 'Bonjour à toutes les régions', t: 1, rg: 'meridian' });
    await ctx.firestore().doc('rcimg/fr/chat/f1').set({ a: 'admin', d: 'data:image/png;base64,iVBORw0KGgo=', k: 'png', t: 1 });
  });
  await assertSucceeds(as('bob').collection('rchat/fr/chat').orderBy('t', 'desc').limit(60).get());
  await assertSucceeds(as('carol').collection('rchat/fr/chat').orderBy('t', 'desc').limit(60).get());
  await assertSucceeds(as('carol').doc('rcimg/fr/chat/f1').get());
  await assertFails(as('nobody').collection('rchat/fr/chat').limit(1).get());
  await assertFails(anon().collection('rchat/fr/chat').limit(1).get());
  await assertSucceeds(as('admin', { admin: true }).collection('rchat/fr/chat').orderBy('t', 'desc').limit(60).get());
  await assertSucceeds(as('moddy', { mod: true }).collection('rchat/fr/chat').orderBy('t', 'desc').limit(60).get());
  // only the open shared chats are shared: any other name that is not a region is read by staff alone
  await assertFails(as('bob').collection('rchat/de/chat').limit(1).get());
  await assertFails(as('bob').doc('rchat/fr/chat/f2').set({ a: 'bob', nm: 'Bobland', x: 'Forged', t: 2 }));
  await assertFails(as('carol').doc('rchat/fr/chat/f1').update({ rv: { carol: 'hear' } }));
  await assertFails(as('bob').doc('rchat/fr/chat/f1').delete());
});

test('the Par Pari chat is read as the world chat is: by every player with a nation, of any region, and by staff, and written only by the server', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('rchat/pp/chat/p1').set({ a: 'parpari', nm: 'Par Pari', x: 'Bobland beat Carolia 3–2 in Par Pari.', t: 1, sys: 'pp', tm: true });
    await ctx.firestore().doc('rcimg/pp/chat/p1').set({ a: 'admin', d: 'data:image/png;base64,iVBORw0KGgo=', k: 'png', t: 1 });
  });
  await assertSucceeds(as('bob').collection('rchat/pp/chat').orderBy('t', 'desc').limit(60).get());
  await assertSucceeds(as('carol').collection('rchat/pp/chat').orderBy('t', 'desc').limit(60).get());
  await assertSucceeds(as('carol').doc('rcimg/pp/chat/p1').get());
  await assertFails(as('nobody').collection('rchat/pp/chat').limit(1).get());
  await assertFails(anon().collection('rchat/pp/chat').limit(1).get());
  await assertSucceeds(as('admin', { admin: true }).collection('rchat/pp/chat').orderBy('t', 'desc').limit(60).get());
  await assertSucceeds(as('moddy', { mod: true }).collection('rchat/pp/chat').orderBy('t', 'desc').limit(60).get());
  await assertFails(as('bob').doc('rchat/pp/chat/p2').set({ a: 'bob', nm: 'Bobland', x: 'Forged', t: 2 }));
  await assertFails(as('bob').doc('rchat/pp/chat/p3').set({ a: 'parpari', nm: 'Par Pari', x: 'A forged result', t: 3, sys: 'pp', tm: true }));
  await assertFails(as('carol').doc('rchat/pp/chat/p1').update({ rv: { carol: 'hear' } }));
  await assertFails(as('bob').doc('rchat/pp/chat/p1').delete());
});

test('the Spanish chat is read as the French chat is: by every player with a nation, of any region, and by staff, and written only by the server', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('rchat/es/chat/e1').set({ a: 'bob', nm: 'Bobland', x: '¡Hola a todas las regiones!', t: 1, rg: 'meridian' });
    await ctx.firestore().doc('rcimg/es/chat/e1').set({ a: 'admin', d: 'data:image/png;base64,iVBORw0KGgo=', k: 'png', t: 1 });
  });
  await assertSucceeds(as('bob').collection('rchat/es/chat').orderBy('t', 'desc').limit(60).get());
  await assertSucceeds(as('carol').collection('rchat/es/chat').orderBy('t', 'desc').limit(60).get());
  await assertSucceeds(as('carol').doc('rcimg/es/chat/e1').get());
  await assertFails(as('nobody').collection('rchat/es/chat').limit(1).get());
  await assertFails(anon().collection('rchat/es/chat').limit(1).get());
  await assertSucceeds(as('admin', { admin: true }).collection('rchat/es/chat').orderBy('t', 'desc').limit(60).get());
  await assertSucceeds(as('moddy', { mod: true }).collection('rchat/es/chat').orderBy('t', 'desc').limit(60).get());
  await assertFails(as('bob').doc('rchat/es/chat/e2').set({ a: 'bob', nm: 'Bobland', x: 'Forged', t: 2 }));
  await assertFails(as('carol').doc('rchat/es/chat/e1').update({ rv: { carol: 'hear' } }));
  await assertFails(as('bob').doc('rchat/es/chat/e1').delete());
});

test('the ambassadors’ chat is read by the Edictum Ambassadors (their ambassadors record) and staff alone, and written only by the server', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('ambassadors/envoy').set({ t: 1 });
    await ctx.firestore().doc('rchat/amb/chat/a1').set({ a: 'envoy', nm: 'Envoyland', x: 'A player asked about borders', t: 1, rg: 'meridian' });
    await ctx.firestore().doc('rcimg/amb/chat/a1').set({ a: 'admin', d: 'data:image/png;base64,iVBORw0KGgo=', k: 'png', t: 1 });
  });
  await assertSucceeds(as('envoy').collection('rchat/amb/chat').orderBy('t', 'desc').limit(60).get());
  await assertSucceeds(as('envoy').doc('rcimg/amb/chat/a1').get());
  await assertSucceeds(as('admin', { admin: true }).collection('rchat/amb/chat').orderBy('t', 'desc').limit(60).get());
  await assertSucceeds(as('moddy', { mod: true }).collection('rchat/amb/chat').orderBy('t', 'desc').limit(60).get());
  // a player with a nation, a claim without the record (stood down a moment ago), nobody: refused
  await assertFails(as('bob').collection('rchat/amb/chat').limit(1).get());
  await assertFails(as('bob').doc('rcimg/amb/chat/a1').get());
  await assertFails(as('carol', { amb: true }).collection('rchat/amb/chat').limit(1).get());
  await assertFails(as('nobody').collection('rchat/amb/chat').limit(1).get());
  await assertFails(anon().collection('rchat/amb/chat').limit(1).get());
  // the record of an ambassador opens every region's chat (the chat categories, 5 Dec 2026), and no other closed chat
  await assertSucceeds(as('envoy').collection('rchat/frostmarch/chat').limit(1).get());
  await assertFails(as('envoy').collection('rchat/wac/chat').limit(1).get());
  // only the server writes
  await assertFails(as('envoy').doc('rchat/amb/chat/a2').set({ a: 'envoy', nm: 'Envoyland', x: 'Forged', t: 2 }));
  await assertFails(as('envoy').doc('rchat/amb/chat/a1').update({ rv: { envoy: 'hear' } }));
  await assertFails(as('envoy').doc('rchat/amb/chat/a1').delete());
  await assertFails(as('moddy', { mod: true }).doc('rchat/amb/chat/a1').delete());
});

test('the picture an admin’s chat line carries is read as the line is, and written only by the server', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('rcimg/meridian/chat/l1').set({ a: 'admin', d: 'data:image/png;base64,iVBORw0KGgo=', k: 'png', t: 1 });
  });
  await assertSucceeds(as('bob').doc('rcimg/meridian/chat/l1').get());
  await assertFails(as('carol').doc('rcimg/meridian/chat/l1').get());
  await assertFails(as('nobody').doc('rcimg/meridian/chat/l1').get());
  await assertFails(anon().doc('rcimg/meridian/chat/l1').get());
  await assertFails(as('bob').doc('rcimg/atlantis/chat/l1').get());
  await assertSucceeds(as('admin', { admin: true }).doc('rcimg/meridian/chat/l1').get());
  await assertFails(as('admin', { admin: true }).doc('rcimg/meridian/chat/l2').set({ a: 'admin', d: 'data:image/png;base64,iVBORw0KGgo=', t: 2 }));
  await assertFails(as('bob').doc('rcimg/meridian/chat/l1').update({ d: 'data:image/png;base64,AAAA' }));
  await assertFails(as('bob').doc('rcimg/meridian/chat/l1').delete());
});

test('a chat silence is read by the silenced player and admins, and written only by the server', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('rcMute/bob').set({ until: Date.now() + 3600000, why: 'Spam', by: 'staff', t: 1, nm: 'Bobland', reg: 'meridian' });
  });
  await assertSucceeds(as('bob').doc('rcMute/bob').get());
  await assertFails(as('carol').doc('rcMute/bob').get());
  await assertFails(anon().doc('rcMute/bob').get());
  await assertSucceeds(as('admin', { admin: true }).collection('rcMute').where('until', '>', Date.now()).orderBy('until').limit(200).get());
  await assertFails(as('carol').collection('rcMute').limit(10).get());
  await assertFails(as('bob').doc('rcMute/bob').delete());
  await assertFails(as('bob').doc('rcMute/bob').update({ until: 0 }));
  await assertFails(as('admin', { admin: true }).doc('rcMute/carol').set({ until: 1 }));
});

test('a moderator reads reports, every region chat and the silences, and marks only themself green', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc('reports/r1').set({ by: 'alice', target: 'bob', kind: 'nation', reason: 'name', t: 1 });
    await db.doc('rchat/frostmarch/chat/l1').set({ a: 'bob', x: 'hi', t: 1 });
    await db.doc('rcMute/carol').set({ until: Date.now() + 1e6 });
  });
  const mod = as('mo', { mod: true });
  await assertSucceeds(mod.collection('reports').get());
  await assertFails(mod.doc('reports/r1').delete());
  await assertSucceeds(mod.doc('rchat/frostmarch/chat/l1').get());
  await assertSucceeds(mod.collection('rcMute').limit(10).get());
  await assertSucceeds(mod.doc('staff/mo').set({ t: 1, m: true }));
  await assertFails(mod.doc('staff/mo').set({ t: 1 }));
  await assertFails(mod.doc('staff/zed').set({ t: 1, m: true }));
  await assertFails(as('pl').doc('staff/pl').set({ t: 1, m: true }));
  await assertFails(as('pl').collection('reports').get());
});

test('technology licences (rsLic): only the two nations read one, and nobody writes one but the server', async () => {
  await env.withSecurityRulesDisabled(async ctx => { await ctx.firestore().doc('rsLic/bob_2').set({ reg: 'meridian', p: ['alice', 'bob'], f: 'alice', to: 'bob', i: 2, st: 'offered', t: Date.now() }); });
  await assertSucceeds(env.authenticatedContext('bob').firestore().doc('rsLic/bob_2').get());
  await assertSucceeds(env.authenticatedContext('alice').firestore().collection('rsLic').where('p', 'array-contains', 'alice').get());
  await assertFails(env.authenticatedContext('carol').firestore().doc('rsLic/bob_2').get());
  await assertFails(env.unauthenticatedContext().firestore().doc('rsLic/bob_2').get());
  await assertFails(env.authenticatedContext('bob').firestore().doc('rsLic/bob_2').update({ st: 'active' }));
  await assertFails(env.authenticatedContext('alice').firestore().doc('rsLic/alice_9').set({ p: ['alice'], f: 'alice', to: 'alice', i: 9, st: 'active' }));
});

/* land credits granted by the staff (functions/admin.js, landCredits): the player's own game reads them, nobody writes */
test('a staff grant of land credits is read by its player alone and written by nobody', async () => {
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('lcGrant/alice').set({ g: [{ id: 'x', k: 3, t: 1, why: 'refund' }] }));
  await assertSucceeds(as('alice').doc('lcGrant/alice').get());
  await assertFails(as('bob').doc('lcGrant/alice').get());
  await assertFails(anon().doc('lcGrant/alice').get());
  for (const db of [as('alice'), as('bob'), as('mod', { admin: true })]) await assertFails(db.doc('lcGrant/alice').set({ g: [{ id: 'y', k: 20, t: 2, why: 'mine' }] }));
});

/* tester tools' grants (functions/forbidden-tools.js; Forbidden Reach part 0, PR 12): read by their test account alone, written by nobody */
test('a tester tools grant is read by its account alone and written by nobody', async () => {
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('frGrant/alice').set({ g: [{ id: 'x', k: 'gold', n: 3, t: 1, by: 'mod' }] }));
  await assertSucceeds(as('alice').doc('frGrant/alice').get());
  await assertFails(as('bob').doc('frGrant/alice').get());
  await assertFails(anon().doc('frGrant/alice').get());
  for (const db of [as('alice'), as('bob'), as('mod', { admin: true })]) await assertFails(db.doc('frGrant/alice').set({ g: [{ id: 'y', k: 'gold', n: 999, t: 2 }] }));
});

test('Colloquium Conditorum: drafts are the admins’, public sessions and the notice everyone’s, votes their own, nothing written from a browser', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const d = ctx.firestore();
    await d.doc('colloquium/1').set({ n: 1, st: 'open', pub: true, ti: 'The First Dialogue', op: 1, cl: 2, q: 1 });
    await d.doc('colloquium/2').set({ n: 2, st: 'draft', pub: false, ti: 'A draft', op: 0, cl: 0 });
    await d.doc('colloquiumMeta/now').set({ n: 1, st: 'open', op: 1, cl: 2, ev: { k: 'open', id: 'ccsys0001openxxxxxxx', t: 1 } });
    await d.doc('colloquiumStat/1').set({ rd: 3, chat: 1 });
    await d.doc('ccVotes/q1~alice').set({ u: 'alice', q: 'q1', cs: 1, t: 1 });
    await d.doc('ccVotes/q1~bob').set({ u: 'bob', q: 'q1', cs: 1, t: 1 });
    await d.doc('ccPart/1~alice').set({ u: 'alice', cs: 1, p: 1 });
    await d.doc('cb/colloquium/posts/q1').set({ a: 'bob', nm: 'Bobland', ti: 'Mars?', x: 'When?', t: 1, la: 1, rc: 0, cs: 1, vc: 1, qs: 'await' });
    await d.doc('rchat/meridian/chat/ccsys0001openxxxxxxx').set({ a: 'system', nm: 'SYSTEM', sys: 'cc', x: 'Open', t: 1, cc: { n: 1, k: 'open' } });
  });
  /* a visitor, signed in or not, reads the proceedings and the notice */
  for (const db of [anon(), as('alice')]) {
    await assertSucceeds(db.doc('colloquium/1').get());
    await assertSucceeds(db.collection('colloquium').where('pub', '==', true).get());
    await assertSucceeds(db.doc('colloquiumMeta/now').get());
    await assertSucceeds(db.collection('cb/colloquium/posts').where('cs', '==', 1).limit(500).get());
    await assertFails(db.doc('colloquium/2').get());
    await assertFails(db.collection('colloquium').get());
    await assertFails(db.doc('colloquiumStat/1').get());
    await assertFails(db.doc('ccPart/1~alice').get());
  }
  await assertSucceeds(as('mod', { admin: true }).doc('colloquium/2').get());
  await assertSucceeds(as('mod', { admin: true }).collection('colloquium').orderBy('n', 'desc').limit(60).get());
  await assertSucceeds(as('mod', { admin: true }).doc('colloquiumStat/1').get());
  /* a player reads their own votes only */
  await assertSucceeds(as('alice').collection('ccVotes').where('u', '==', 'alice').where('cs', '==', 1).get());
  await assertSucceeds(as('alice').doc('ccVotes/q1~alice').get());
  await assertFails(as('alice').doc('ccVotes/q1~bob').get());
  await assertFails(anon().collection('ccVotes').where('u', '==', 'alice').get());
  /* nobody writes any of it from a browser, an admin neither: sessions, notice, votes, questions, proclamations */
  for (const db of [as('alice'), as('mod', { admin: true })]) {
    await assertFails(db.doc('colloquium/1').update({ st: 'closed' }));
    await assertFails(db.doc('colloquium/3').set({ n: 3, st: 'open', pub: true }));
    await assertFails(db.doc('colloquiumMeta/now').set({ n: 9, st: 'open' }));
    await assertFails(db.doc('colloquiumStat/1').set({ rd: 99 }));
    await assertFails(db.doc('ccVotes/q1~alice').delete());
    await assertFails(db.doc('ccVotes/q2~alice').set({ u: 'alice', q: 'q2', cs: 1, t: 1 }));
    await assertFails(db.doc('ccPart/1~alice').set({ p: 0 }));
    await assertFails(db.doc('cb/colloquium/posts/q2').set({ a: 'alice', ti: 'Mine', x: 'Forged', t: 1, la: 1, rc: 0, cs: 1, vc: 99, qs: 'answered', an: { x: 'Yes' } }));
    await assertFails(db.doc('cb/colloquium/posts/q1').update({ vc: 99 }));
    await assertFails(db.doc('cb/colloquium/posts/q1').update({ an: { x: 'Forged response', nm: 'Pascal' } }));
    await assertFails(db.doc('rchat/meridian/chat/ccsys0001openxxxxxxx').set({ a: 'system', nm: 'SYSTEM', sys: 'cc', x: 'Forged', t: 2 }));
    await assertFails(db.doc('rchat/meridian/chat/forgedproclamation01').set({ a: 'system', nm: 'SYSTEM', sys: 'cc', x: 'Forged', t: 2, cc: { n: 1, k: 'open' } }));
  }
});

test('the orchestrator’s own collections are closed to every browser', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc('efo/state').set({ v: 1, mode: 2, frontier: 'meridian' });
    await db.doc('efoLog/l1').set({ k: 'MODE_CHANGE', ti: 'Surge', at: NOW() });
    await db.doc('foundings/f1').set({ reg: 'meridian', at: NOW(), rg: 1, ip0: 'aabbccdd', ac: '11223344', via: '' });
    await db.doc('regionCount/meridian').set({ n: 120, pend: 0, at: Date.now() });
  });
  /* a player, a signed out client and a moderator: none of them reads or writes any of it. The counts players are
     shown come from home/live, which the front page job writes; the rest is the admin console's, through op 'efo'. */
  for (const db of [as('alice'), anon(), as('mod', { mod: true })]) {
    await assertFails(db.doc('efo/state').get());
    await assertFails(db.doc('efo/state').set({ mode: 0 }));
    await assertFails(db.doc('efo/salt').get());
    await assertFails(db.doc('efoLog/l1').get());
    await assertFails(db.collection('efoLog').orderBy('at', 'desc').limit(30).get());
    await assertFails(db.doc('efoLog/mine').set({ k: 'SIM', ti: 'Forged', at: NOW() }));
    await assertFails(db.doc('foundings/f1').get());
    await assertFails(db.collection('foundings').where('reg', '==', 'meridian').get());
    await assertFails(db.doc('foundings/f2').set({ reg: 'meridian', at: NOW(), rg: 1 }));
    await assertFails(db.doc('regionCount/meridian').get());
    await assertFails(db.collection('regionCount').get());
    await assertFails(db.doc('regionCount/meridian').set({ n: 0, pend: 0 }));
    await assertFails(db.doc('regionCount/meridian').update({ n: 0 }));
    await assertFails(db.doc('regionCount/meridian').delete());
  }
  /* an administrator's browser has no more of a way in: the console asks the server, which answers from these */
  await assertFails(as('root', { admin: true }).doc('efo/state').get());
  await assertFails(as('root', { admin: true }).doc('regionCount/meridian').set({ n: 1 }));
  await assertFails(as('root', { admin: true }).collection('foundings').get());
  /* and the settings the orchestrator reads are the admin configuration, which is server written as before */
  await assertFails(as('alice').doc('adminCfg/efo').get());
  await assertFails(as('root', { admin: true }).doc('adminCfg/efo').set({ enforce: false }));
});

test('mentors (functions/mentors.js): the list and who is on duty are public; a help request is read by its asker, its mentor and anyone mentorish; the rest is the server’s', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc('mentors/mia').set({ t: 1, by: 'admin', nm: 'Mialand', reg: 'meridian', lang: ['en'] });
    await db.doc('ambassadors/envoy').set({ t: 1 });
    await db.doc('mentorDuty/mia').set({ on: true, t: firebase.firestore.Timestamp.now() });
    await db.doc('helpReq/r1').set({ by: 'bob', nm: 'Bobland', st: 'claimed', m: 'mia', x: 'How do I get iron?', t: 1, msgs: [] });
    await db.doc('helpReq/r2').set({ by: 'bob', nm: 'Bobland', st: 'open', x: 'How do I build a port?', t: 2, msgs: [] });
    await db.doc('helpReq/r3').set({ by: 'carol', nm: 'Carolia', st: 'open', x: 'Where is the market?', t: 3, msgs: [] });
    await db.doc('mentorApps/bob').set({ t: 1, st: 'new', why: 'I like helping.', en: [] });
    await db.doc('mentorStats/mia').set({ take: 1, ans: 1, last: 1 });
    await db.doc('ambGreet/bob').set({ by: 'mia', nm: 'Mialand', t: 1, wrote: true, bx: 'b' });
    await db.doc('ambGreet/carol').set({ by: 'envoy', nm: 'Envoyland', t: 2, wrote: true });
    await db.doc('mentorMail/mia/items/l1').set({ k: 'accepted', x: 'Welcome', t: 1 });
    await db.doc('mentorMonth/current').set({ m: '2026-11', uid: 'mia', nm: 'Mialand', th: 3, s: 1, a: 2, t: 1 });
    await db.doc('mentorSweep/last').set({ t: 1 });
    await db.doc('rchat/mentors/chat/c1').set({ a: 'mia', nm: 'Mialand', x: 'Who takes the French questions?', t: 1, rg: 'meridian' });
    await db.doc('rcimg/mentors/chat/c1').set({ a: 'admin', d: 'data:image/png;base64,iVBORw0KGgo=', k: 'png', t: 1 });
  });
  // public: the mentors (for the pill and the online list), who is on duty, Mentor of the Month
  await assertSucceeds(anon().doc('mentors/mia').get());
  await assertSucceeds(as('bob').collection('mentors').where('lang', 'array-contains', 'en').get());
  await assertSucceeds(anon().collection('mentorDuty').where('on', '==', true).get());
  await assertSucceeds(anon().doc('mentorMonth/current').get());
  // only the server writes those
  await assertFails(as('bob').doc('mentors/bob').set({ t: 1, nm: 'Bobland', lang: ['en'] }));
  await assertFails(as('mia').doc('mentors/mia').update({ lang: ['en', 'fr'] }));
  await assertFails(as('admin', { admin: true }).doc('mentors/bob').set({ t: 1 }));
  await assertFails(as('mia').doc('mentorMonth/current').update({ uid: 'bob' }));
  // on duty: the mentor's (or an ambassador's) own game, {on, t} with the server's time, nothing else
  await assertSucceeds(as('mia').doc('mentorDuty/mia').set({ on: false, t: NOW() }));
  await assertSucceeds(as('envoy', { amb: true }).doc('mentorDuty/envoy').set({ on: true, t: NOW() }));
  await assertFails(as('mia').doc('mentorDuty/mia').set({ on: true, t: firebase.firestore.Timestamp.fromMillis(Date.now() + 3600000) }), 'never a time of its own');
  await assertFails(as('mia').doc('mentorDuty/mia').set({ on: 'yes', t: NOW() }));
  await assertFails(as('mia').doc('mentorDuty/mia').set({ on: true }));
  await assertFails(as('mia').doc('mentorDuty/mia').set({ on: true, t: NOW(), nm: 'Forged' }));
  await assertFails(as('bob').doc('mentorDuty/bob').set({ on: true, t: NOW() }), 'a player who is no mentor');
  await assertFails(as('bob').doc('mentorDuty/mia').set({ on: false, t: NOW() }), 'never someone else’s');
  await assertFails(as('mia').doc('mentorDuty/mia').delete());
  // a help request: the asker, the mentor holding it, and anyone mentorish
  await assertSucceeds(as('bob').doc('helpReq/r1').get());
  await assertSucceeds(as('bob').collection('helpReq').where('by', '==', 'bob').get());
  await assertSucceeds(as('mia').doc('helpReq/r3').get());
  await assertSucceeds(as('mia').collection('helpReq').where('st', '==', 'open').get());
  await assertSucceeds(as('envoy', { amb: true }).collection('helpReq').where('st', '==', 'amb').get());
  await assertSucceeds(as('admin', { admin: true }).doc('helpReq/r3').get());
  await assertFails(as('carol').doc('helpReq/r1').get(), 'another player’s request');
  await assertFails(as('carol').collection('helpReq').where('st', '==', 'open').get());
  await assertSucceeds(as('moddy', { mod: true }).doc('helpReq/r1').get(), 'a moderator has every mentor tool an ambassador has (18 Dec 2026)');
  await assertFails(anon().doc('helpReq/r1').get());
  await assertFails(as('bob').doc('helpReq/r2').update({ st: 'solved' }));
  await assertFails(as('bob').doc('helpReq/r9').set({ by: 'bob', st: 'open', x: 'Forged', t: 9 }));
  await assertFails(as('mia').doc('helpReq/r2').update({ m: 'mia', st: 'claimed' }));
  // an application: the applicant's own; the stats: the mentor, the ambassadors, the admins; letters: the player's own
  await assertSucceeds(as('bob').doc('mentorApps/bob').get());
  await assertFails(as('carol').doc('mentorApps/bob').get());
  await assertFails(as('bob').doc('mentorApps/bob').update({ st: 'accepted' }));
  await assertFails(as('carol').doc('mentorApps/carol').set({ t: 1, st: 'new', why: 'Forged' }));
  await assertSucceeds(as('mia').doc('mentorStats/mia').get());
  await assertSucceeds(as('envoy', { amb: true }).doc('mentorStats/mia').get());
  await assertSucceeds(as('admin', { admin: true }).doc('mentorStats/mia').get());
  await assertFails(as('bob').doc('mentorStats/mia').get());
  await assertFails(as('mia').doc('mentorStats/mia').update({ thanks: 99 }));
  // a welcome (docs/newcomers.md): read by the nation it went to and by the mentor who wrote it, written by the server only
  await assertSucceeds(as('bob').doc('ambGreet/bob').get());
  await assertSucceeds(as('mia').doc('ambGreet/bob').get());
  await assertSucceeds(as('mia').collection('ambGreet').where('by', '==', 'mia').get());
  await assertSucceeds(as('dave').doc('ambGreet/dave').get()); // none yet: a new nation listens for it
  await assertFails(as('mia').doc('ambGreet/carol').get());
  await assertFails(as('carol').doc('ambGreet/bob').get());
  await assertFails(as('mia').collection('ambGreet').get());
  await assertFails(as('mia').collection('ambGreet').where('by', '==', 'envoy').get());
  await assertFails(as('bob').doc('ambGreet/bob').update({ o2: 0 }));
  await assertFails(as('mia').doc('ambGreet/bob').update({ bx: 's' }));
  await assertFails(as('mia').doc('ambGreet/dave').set({ by: 'mia', nm: 'Mialand', t: 3, wrote: true }));
  await assertSucceeds(as('mia').collection('mentorMail/mia/items').get());
  await assertFails(as('bob').collection('mentorMail/mia/items').get());
  await assertFails(as('mia').doc('mentorMail/mia/items/l2').set({ k: 'motm', x: 'Forged', t: 2 }));
  // the sweep's clock is nobody's
  await assertFails(as('admin', { admin: true }).doc('mentorSweep/last').get());
  await assertFails(as('mia').doc('mentorSweep/last').set({ t: 0 }));
  // the mentors' chat: mentors, ambassadors (their record) and staff read it; only the server writes
  await assertSucceeds(as('mia').collection('rchat/mentors/chat').orderBy('t', 'desc').limit(60).get());
  await assertSucceeds(as('mia').doc('rcimg/mentors/chat/c1').get());
  await assertSucceeds(as('envoy').collection('rchat/mentors/chat').orderBy('t', 'desc').limit(60).get());
  await assertSucceeds(as('moddy', { mod: true }).collection('rchat/mentors/chat').limit(1).get());
  await assertSucceeds(as('admin', { admin: true }).collection('rchat/mentors/chat').limit(1).get());
  await assertFails(as('bob').collection('rchat/mentors/chat').limit(1).get());
  await assertFails(as('bob').doc('rcimg/mentors/chat/c1').get());
  await assertFails(anon().collection('rchat/mentors/chat').limit(1).get());
  await assertFails(as('mia').collection('rchat/amb/chat').limit(1).get(), 'a mentor’s record opens no other closed chat');
  await assertFails(as('mia').doc('rchat/mentors/chat/c2').set({ a: 'mia', nm: 'Mialand', x: 'Forged', t: 2 }));
  await assertFails(as('mia').doc('rchat/mentors/chat/c1').delete());
});

// The Forbidden Reach (docs/forbidden-reach.md, part 0 PR 1). The role is the claim fr and frRole/{uid}, both written by
// the server (functions/forbidden.js). The holder reads their own record and stamps "I understand" (ok) once, at the
// server's time, with the claim on their token; nobody else reads or writes it. And the region's id is in no list of real
// regions, so no save of the real world may name it, whoever saves.
test('the Forbidden Reach: the role’s record is the holder’s to read, and theirs to stamp once; no save of the real world may name the region', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc('frRole/alice').set({ t: 1, name: 'Aliceland' });
    await ctx.firestore().doc('frRole/carol').set({ t: 1, name: 'Caroland', ok: new Date(5) });
  });
  const holder = () => as('alice', { fr: true });
  // the holder reads their own record; nobody else reads it, nor lists the holders, admins included
  await assertSucceeds(holder().doc('frRole/alice').get());
  await assertSucceeds(as('alice').doc('frRole/alice').get());
  for (const db of [anon(), as('bob'), as('bob', { fr: true }), as('owner', { admin: true }), as('mo', { mod: true })]) {
    await assertFails(db.doc('frRole/alice').get());
    await assertFails(db.collection('frRole').limit(5).get());
  }
  await assertFails(holder().collection('frRole').limit(5).get());
  // nobody gives themself the role, nor writes another's record; only the server does
  await assertFails(as('bob', { fr: true }).doc('frRole/bob').set({ t: 1, name: 'Bobland' }));
  await assertFails(as('owner', { admin: true }).doc('frRole/dave').set({ t: 1, name: 'Daveland' }));
  await assertFails(as('owner', { admin: true }).doc('frRole/alice').update({ ok: NOW() }));
  await assertFails(holder().doc('frRole/alice').delete());
  await assertFails(as('owner', { admin: true }).doc('frRole/alice').delete());
  // "I understand": only the ok field, only at the server's time, only with the claim, and only once
  await assertFails(as('alice').doc('frRole/alice').update({ ok: NOW() }), 'not without the claim on the token');
  await assertFails(holder().doc('frRole/alice').update({ ok: new Date(7) }), 'not a time of the player’s choosing');
  await assertFails(holder().doc('frRole/alice').update({ ok: NOW(), t: 2 }), 'nothing else with it');
  await assertFails(holder().doc('frRole/alice').set({ ok: NOW() }), 'not the record replaced');
  await assertFails(as('bob', { fr: true }).doc('frRole/alice').update({ ok: NOW() }), 'not another holder’s');
  await assertSucceeds(holder().doc('frRole/alice').set({ ok: NOW() }, { merge: true }));
  await assertFails(holder().doc('frRole/alice').update({ ok: NOW() }), 'and once');
  await assertFails(as('carol', { fr: true }).doc('frRole/carol').update({ ok: NOW() }), 'once, whenever it was');
  // no record, no stamp: the role is the server's to give
  await assertFails(as('erin', { fr: true }).doc('frRole/erin').set({ ok: NOW() }, { merge: true }));
  // the guest list of the first draft is gone: nothing of it may be written
  await assertFails(as('owner', { admin: true }).doc('frInvites/alice').set({ t: 1 }));
  // a nation, summary or space record in the Forbidden Reach is refused in the real database, holder or admin alike
  await assertFails(save(holder(), 'alice', nation('Aliceland', { reg: 'forbidden' })));
  await assertFails(save(as('owner', { admin: true }), 'owner', nation('Ownerland', { reg: 'forbidden' })));
  const here = nation('Aliceland');
  await assertFails(save(holder(), 'alice', here, { space: spaceOf(here, { reg: 'forbidden' }) }));
  await assertFails(save(as('bob', { fr: true }), 'bob', nation('Bobland', { ts: AGO(60000), reg: 'forbidden' })), 'nor may a nation move there');
  // the same founding in a real region goes through: the refusal is the region's
  await assertSucceeds(save(holder(), 'alice', nation('Aliceland')));
});


test('bug conversations are private and staff notes stay staff-only', async () => {
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('bugs/VIT-TEST1').set({ by: 'dave', ti: 'Map', x: 'Blank', where: '', often: 'once', env: '', t: AGO(1000), st: 'new' }));
  const player = as('dave'), stranger = as('alice'), admin = as('mod', { admin: true });
  const msg = (db, uid, role) => db.collection('bugThreads/VIT-TEST1/items').add({ by: uid, a: role, x: 'More details', t: NOW() });
  await assertSucceeds(msg(player, 'dave', 'p'));
  await assertSucceeds(msg(admin, 'mod', 's'));
  await assertFails(msg(stranger, 'alice', 'p'));
  await assertFails(msg(player, 'dave', 's'));
  await assertFails(stranger.collection('bugThreads/VIT-TEST1/items').get());
  await assertSucceeds(player.collection('bugThreads/VIT-TEST1/items').get());
  await assertSucceeds(admin.doc('bugStaff/VIT-TEST1').set({ notes: 'Private' }));
  await assertFails(player.doc('bugStaff/VIT-TEST1').get());
  await assertFails(stranger.doc('bugStaff/VIT-TEST1').delete());
  await assertSucceeds(player.doc('bugStaff/VIT-TEST1').delete());
});


test('the bug desk’s moderators answer reports like an admin, but delete nothing (bug desk, part 3)', async () => {
  await env.withSecurityRulesDisabled(ctx => Promise.all([
    ctx.firestore().doc('bugs/VIT-DESK1').set({ by: 'dave', ti: 'Map', x: 'Blank', where: '', often: 'once', env: '', t: AGO(1000), st: 'new' }),
    ctx.firestore().doc('bugImg/VIT-DESK1').set({ d: 'x', m: 'image/png', w: 1, h: 1, by: 'dave' })]));
  const desk = as('sue', { mod: true, desk: true }), mod = as('tom', { mod: true }), ghost = as('gus', { desk: true });
  /* a plain moderator reads the desk since 18 Dec 2026, and writes nothing on it */
  await assertSucceeds(mod.doc('bugs/VIT-DESK1').get());
  await assertSucceeds(mod.collection('bugs').get());
  await assertSucceeds(mod.doc('bugImg/VIT-DESK1').get());
  await assertFails(ghost.doc('bugs/VIT-DESK1').get());                                         // desk without mod reads nothing
  await assertFails(ghost.collection('bugs').get());
  for (const db of [mod, ghost]) {                                                              // and neither of them writes
    await assertFails(db.doc('bugStaff/VIT-DESK1').set({ priority: 'High' }));
    await assertFails(db.collection('bugThreads/VIT-DESK1/items').add({ by: db === mod ? 'tom' : 'gus', a: 's', x: 'Hi', t: NOW() }));
  }
  await assertSucceeds(desk.collection('bugs').get());
  await assertSucceeds(desk.doc('bugImg/VIT-DESK1').get());
  /* the desk's list reads its staff notes thirty at a time (src/shim.js, staffAll) */
  const notes = db => db.collection('bugStaff').where(firebase.firestore.FieldPath.documentId(), 'in', ['VIT-DESK1', 'VIT-NONE']).get();
  await assertSucceeds(notes(desk)); await assertSucceeds(notes(mod)); await assertFails(notes(ghost));
  await assertSucceeds(desk.doc('bugStaff/VIT-DESK1').set({ priority: 'High', own: 'sue', log: [{ k: 'e', by: 'sue', x: 'took the ticket', t: 1 }] }));
  await assertSucceeds(desk.collection('bugThreads/VIT-DESK1/items').add({ by: 'sue', a: 's', x: 'Which browser?', t: NOW() }));
  const b = desk.batch();
  b.update(desk.doc('bugs/VIT-DESK1'), { st: 'seen', note: '', ut: NOW(), uby: 'sue' });
  b.set(desk.doc('bugLetters/dave/items/l1'), { report: 'VIT-DESK1', ti: 'Map', x: '', st: 'seen', t: NOW() });
  await assertSucceeds(b.commit());
  await assertSucceeds(desk.doc('known/VIT-DESK1').set({ ti: 'Blank map', x: '', st: 'inv', t: NOW(), ut: NOW() }));
  await assertFails(desk.doc('known/VIT-DESK1').delete());                                     // deleting stays the admins'
  await assertFails(desk.doc('bugs/VIT-DESK1').delete());
  await assertFails(desk.doc('bugImg/VIT-DESK1').delete());
  await assertSucceeds(desk.doc('deskPrefs/sue').set({ v: 'open', s: 'pri', d: 1, c: ['id'], t: 1 }));
  await assertSucceeds(desk.doc('deskCanned/c9').set({ ti: 'Mine', x: 'Hello {player}', by: 'sue', t: 1 }));
  await assertSucceeds(desk.doc('deskCanned/c9').delete());                                     // their own saved reply
  // the list of the desk's moderators is the server's to write
  await assertSucceeds(desk.collection('deskStaff').get());
  await assertFails(desk.doc('deskStaff/sue').set({ t: 1, by: 'sue' }));
  await assertSucceeds(mod.collection('deskStaff').get());                                       // a moderator reads who works the desk
  await assertFails(mod.doc('deskPrefs/tom').set({ v: 'open', s: 'pri', d: 1, c: ['id'], t: 1 })); // and keeps no desk of their own
});

test('who is looking at which ticket, and the desk inbox (bug desk, part 3)', async () => {
  const desk = as('sue', { mod: true, desk: true }), adm = as('adm', { admin: true }), mod = as('tom', { mod: true });
  await assertSucceeds(desk.doc('deskView/sue').set({ id: 'VIT-DESK1', w: false, t: 1 }));
  await assertSucceeds(adm.collection('deskView').get());
  await assertFails(desk.doc('deskView/adm').set({ id: 'VIT-DESK1', w: false, t: 1 }));      // only their own
  await assertFails(desk.doc('deskView/sue').set({ id: 'VIT-DESK1', w: 'yes', t: 1 }));
  await assertFails(desk.doc('deskView/sue').set({ id: 'VIT-DESK1', w: false, t: 1, x: 1 }));
  await assertFails(mod.collection('deskView').get());
  const item = o => ({ k: 'own', tk: 'VIT-DESK1', ti: 'Map', x: '', by: 'adm', t: 1, ...o });
  await assertSucceeds(adm.doc('deskInbox/sue/items/i1').set(item()));
  await assertSucceeds(adm.doc('deskInbox/sue/items/i2').set(item({ k: 'at', x: '@Sueland can you look?' })));
  await assertFails(adm.doc('deskInbox/sue/items/i3').set(item({ by: 'sue' })));               // signed as another
  await assertFails(adm.doc('deskInbox/adm/items/i4').set(item()));                              // not to oneself
  await assertFails(adm.doc('deskInbox/sue/items/i5').set(item({ k: 'other' })));
  await assertFails(mod.doc('deskInbox/sue/items/i6').set(item({ by: 'tom' })));
  await assertFails(adm.doc('deskInbox/sue/items/i1').get());                                    // read by its owner alone
  await assertSucceeds(desk.collection('deskInbox/sue/items').get());
  await assertFails(desk.doc('deskInbox/sue/items/i1').update({ x: 'changed' }));
  await assertSucceeds(desk.doc('deskInbox/sue/items/i1').delete());
});

test('bug status letters follow the report and are private', async () => {
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('bugs/VIT-STAT1').set({ by: 'dave', ti: 'Map', x: 'Blank', where: '', often: 'once', env: '', t: AGO(1000), st: 'new' }));
  const admin = as('mod', { admin: true }), batch = admin.batch();
  batch.update(admin.doc('bugs/VIT-STAT1'), { st: 'seen', note: '', ut: NOW(), uby: 'mod' });
  batch.set(admin.doc('bugLetters/dave/items/confirm'), { report: 'VIT-STAT1', ti: 'Map', x: '', st: 'seen', t: NOW() });
  await assertSucceeds(batch.commit());
  await assertSucceeds(as('dave').doc('bugLetters/dave/items/confirm').get());
  await assertFails(as('alice').doc('bugLetters/dave/items/confirm').get());
});


test('a new bug can send its initial status letter atomically', async () => {
  const db = as('dave'), b = db.batch();
  b.set(db.doc('bugs/VIT-ABCDE'), { by: 'dave', ti: 'Map', x: 'Blank', where: '', often: 'once', env: '', t: NOW(), st: 'new' });
  b.set(db.doc('blimits/dave'), { b: NOW() });
  b.set(db.doc('bugTicketKeys/VIT-ABCDE'), { t: NOW() });
  b.set(db.doc('bugLetters/dave/items/new'), { report: 'VIT-ABCDE', ti: 'Map', x: '', st: 'new', t: NOW() });
  await assertSucceeds(b.commit());
  await assertSucceeds(db.doc('bugLetters/dave/items/new').get());
  await assertFails(db.doc('bugTicketKeys/VIT-ABCDE').delete());
  await assertFails(db.doc('bugTicketKeys/VIT-ABCDE').set({ t: NOW() }));
});


test('the bug desk’s train: On train with its time, the player’s reopen and yes, no answer once closed, follow-ups (bug desk, part 4)', async () => {
  const bug = (id, st) => env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('bugs/' + id).set({ by: 'dave', ti: 'Map', x: 'Blank', where: '', often: 'once', env: '', t: AGO(1000), st }));
  await bug('VIT-TRN01', 'progress'); await bug('VIT-TRN02', 'fixed'); await bug('VIT-TRN03', 'closed'); await bug('VIT-TRN04', 'new');
  const admin = as('adm', { admin: true }), dave = as('dave'), eta = Date.now() + 3600e3;
  /* On train: the status, its time and the pull request's merge time, and the letter with the same time */
  const b = admin.batch();
  b.update(admin.doc('bugs/VIT-TRN01'), { st: 'train', note: '', ut: NOW(), uby: 'adm', eta, pm: eta - 7200e3 });
  b.set(admin.doc('bugLetters/dave/items/t1'), { report: 'VIT-TRN01', ti: 'Map', x: '', st: 'train', eta, t: NOW() });
  await assertSucceeds(b.commit());
  const bad = admin.batch();
  bad.update(admin.doc('bugs/VIT-TRN04'), { st: 'train', note: '', ut: NOW(), uby: 'adm', eta, pm: 1 });
  bad.set(admin.doc('bugLetters/dave/items/t2'), { report: 'VIT-TRN04', ti: 'Map', x: '', st: 'train', eta: eta + 1, t: NOW() });
  await assertFails(bad.commit(), 'the letter’s time is the report’s');
  await assertFails(admin.doc('bugs/VIT-TRN04').update({ st: 'train', note: '', ut: NOW(), uby: 'adm', eta: 'soon' }));
  /* the player: a word on a report On train or Resolved reopens it; yes on a Resolved one closes it */
  await assertFails(dave.doc('bugs/VIT-TRN04').update({ st: 'reopened', responseAt: NOW() }), 'not a report that is still open');
  await assertFails(dave.doc('bugs/VIT-TRN01').update({ st: 'new', responseAt: NOW() }));
  await assertFails(dave.doc('bugs/VIT-TRN01').update({ st: 'closed' }), 'yes only on a Resolved report');
  await assertFails(as('alice').doc('bugs/VIT-TRN01').update({ st: 'reopened', responseAt: NOW() }));
  await assertSucceeds(dave.doc('bugs/VIT-TRN01').update({ st: 'reopened', responseAt: NOW() }));
  await assertFails(dave.doc('bugs/VIT-TRN02').update({ st: 'closed', note: 'Ha' }));
  await assertSucceeds(dave.doc('bugs/VIT-TRN02').update({ st: 'closed' }));
  /* a closed report takes no more words from its player: a new report follows it instead */
  await assertFails(dave.collection('bugThreads/VIT-TRN03/items').add({ by: 'dave', a: 'p', x: 'Still broken', t: NOW() }));
  await assertSucceeds(admin.collection('bugThreads/VIT-TRN03/items').add({ by: 'adm', a: 's', x: 'Noted', t: NOW() }));
  const f = dave.batch(), base = { by: 'dave', ti: 'Map', x: 'Still blank', where: '', often: 'once', env: '', t: NOW(), st: 'new' };
  f.set(dave.doc('bugs/VIT-FOLLO'), { ...base, prev: 'VIT-TRN03' });
  f.set(dave.doc('blimits/dave'), { b: NOW() });
  f.set(dave.doc('bugTicketKeys/VIT-FOLLO'), { t: NOW() });
  await assertSucceeds(f.commit());
  const erin = as('erin'), g = erin.batch();
  g.set(erin.doc('bugs/VIT-FOLL2'), { ...base, by: 'erin', prev: 'anything at all' });
  g.set(erin.doc('blimits/erin'), { b: NOW() });
  g.set(erin.doc('bugTicketKeys/VIT-FOLL2'), { t: NOW() });
  await assertFails(g.commit(), 'prev names a report');
});

test('the desk’s clocks are the admins’ to set; the newest deploy is the server’s (bug desk, part 4)', async () => {
  const admin = as('adm', { admin: true }), desk = as('sue', { mod: true, desk: true }), dave = as('dave');
  const sla = { Urgent: [4, 24], High: [24, 72], Normal: [72, 336], Low: [168, 720], w: 7, by: 'adm', t: 1 };
  await assertSucceeds(admin.doc('deskConfig/sla').set(sla));
  await assertSucceeds(desk.doc('deskConfig/sla').get());
  await assertFails(dave.doc('deskConfig/sla').get());
  await assertFails(desk.doc('deskConfig/sla').set({ ...sla, by: 'sue' }));
  await assertFails(admin.doc('deskConfig/other').set(sla));
  await assertFails(admin.doc('deskConfig/sla').set({ ...sla, Urgent: [4] }));
  await assertFails(admin.doc('deskConfig/sla').set({ ...sla, High: [0, 72] }));
  await assertFails(admin.doc('deskConfig/sla').set({ ...sla, w: 0 }));
  await assertFails(admin.doc('deskConfig/sla').set({ ...sla, by: 'sue' }));
  await assertFails(admin.doc('deskConfig/sla').set({ ...sla, extra: 1 }));
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('deskTrain/last').set({ ok: true, headT: 1, sha: 'abc', run: '', t: 1 }));
  await assertSucceeds(desk.doc('deskTrain/last').get());
  await assertFails(dave.doc('deskTrain/last').get());
  await assertFails(admin.doc('deskTrain/last').set({ ok: true, headT: 2, sha: 'x', run: '', t: 2 }));
});

test('Founding Day greetings: only the nation greeted reads them, and no one writes them but the server (Almanac part 3)', async () => {
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('almGreet/dave').set({ y: 2027, g: [{ u: 'alice', nm: 'Aliceland', t: 1 }], t: 1 }));
  await assertSucceeds(as('dave').doc('almGreet/dave').get());
  await assertFails(as('alice').doc('almGreet/dave').get());
  await assertFails(anon().doc('almGreet/dave').get());
  await assertFails(as('alice').doc('almGreet/dave').set({ y: 2027, g: [{ u: 'alice', nm: 'Aliceland', t: 2 }], t: 2 }));
  await assertFails(as('dave').doc('almGreet/dave').update({ g: [] }));
  await assertFails(as('alice').collection('almGreet').get());
});

test('bug reply indicators and letters are private to the ticket', async () => {
  await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('bugs/VIT-REPLY').set({ by:'dave', ti:'Map', x:'Blank', where:'', often:'once', env:'', t:AGO(1000), st:'new' }));
  const dave=as('dave'), alice=as('alice'), admin=as('mod',{admin:true});
  await assertFails(alice.doc('bugs/VIT-REPLY').update({responseAt:NOW()}));
  await assertSucceeds(dave.doc('bugs/VIT-REPLY').update({responseAt:NOW()}));
  await assertFails(dave.doc('bugs/VIT-REPLY').update({responseAt:NOW(),st:'fixed'}));
  await assertSucceeds(admin.doc('bugLetters/dave/items/reply').set({report:'VIT-REPLY',ti:'Map',x:'Please tell us more.',kind:'reply',t:NOW()}));
  await assertFails(alice.doc('bugLetters/dave/items/reply').get());
  await assertFails(admin.doc('bugLetters/alice/items/reply').set({report:'VIT-REPLY',ti:'Map',x:'Hello',kind:'reply',t:NOW()}));
});
