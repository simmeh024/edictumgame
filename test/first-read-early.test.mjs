// The page's own records at start-up (game/edictum.html, connect). On a reload the saved nation came about 2 s after this
// browser's copy was on screen (from Mexico, 4 Dec 2026): the token, the regions' status, the ban and the moderator's
// word were four trips to Europe in a row before the nation's read began, so an older copy (another device saved since)
// showed that long. They are now all asked for at once, while the answers are still weighed in the old order. Not before
// the token comes back: Firestore restarts its connection on a new token and sends again every listener open then, and
// with the four answered before that restart, the region's feeds started just in time to be cut off by it (region-e2e,
// CI 4 Dec: the other player missing from the Nations tab after a reload).
//   node --test test/first-read-early.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const i = src.indexOf('async function connect(){'), j = src.indexOf('\n  ownWaitEnd();\n  publishSync();\n  /* the nation', i);
const r = src.indexOf('async function regionControls('), r2 = src.indexOf('\n}\n', r);
/* connect up to the moment its own save is read, and the regions' check it calls, run against the names given */
const body = src.slice(src.indexOf('{', i) + 1, j), rc = src.slice(r, r2 + 2);

const later = () => { let res, rej; const p = new Promise((a, b) => { res = a; rej = b; }); return { p, res, rej }; };
const tick = async (n = 20) => { for (let k = 0; k < n; k++) await Promise.resolve(); };
const snap = data => ({ exists: data != null, data: () => data });

/* listed: the list of this browser's unsent changes came along (start, actsTake; since 26 Dec 2026), so none is carried */
function page({ OBS = null, PV = null, nation = null, listed = false } = {}) {
  const asked = [], log = [], wait = {}, token = later();
  const pending = path => wait[path] || (wait[path] = later());
  const db = {
    doc: path => ({ get: () => { asked.push(path); return pending(path).p; } }),
    collection: name => ({ get: () => { asked.push(name); return pending(name).p; } }),
  };
  const user = {
    id: async () => 'u1', isOwner: () => token.p, isMod: async () => false, isAmb: async () => false,
    google: async () => false, can: async () => true,
  };
  const S = { nation };
  const env = {
    window: { claude: { use: async k => (k === 'db' ? db : user) } },
    S, OBS, PV, mapStale: false, REG: { id: 'meridian' }, REG_BY_ID: { meridian: {} }, RCTRL: {},
    remoteBusy: false, sentLog: [], hmEngaged: true, saveChecked: false, saveFailed: false, carried: !!(nation && nation._dirty) && !listed, ownActsBroken: 0,
    ownWaitEnd() {}, bootDone() {}, obsExit() {}, pvExit() {}, pvLoad: async () => true, publishSync() {}, raceKept() {}, render() {}, obsConnected() {},
    regBlocked: () => false, resumeNation() {}, rctrlListen() {}, hmEngage() {}, mapAhead: () => false, mapStaleStop() {}, SAVE_BV: 1, buildOf: () => 1,
    banNotice() { log.push('ban'); }, modRemoved() { log.push('mod'); S.nation = null; }, modMoved: (m, n) => !!(m.rp && n.rp && n.rp.k === m.rp),
    saveRev: n => (n && n._rev) || 0, savedAfter: (a, b) => (a._rev || 0) > (b._rev || 0), normalize: n => n,
    keepUnsaved() { log.push('kept'); }, regionReload() { log.push('reload'); }, toast() {}, queueRemote() { log.push('queue'); }, replaySoon() { log.push('replay'); },
    saveLocal(n) { log.push('nation:' + (n && n.name)); },
    setTimeout: f => f(),
  };
  /* every other name reads from the real globals (Promise, Object…); assignments land in env */
  const scope = new Proxy(env, { has: (t, k) => k in t || !(k in globalThis), get: (t, k) => (k in t ? t[k] : globalThis[k]) });
  const run = new Function('scope', `with(scope){ ${rc}\n return (async()=>{ ${body}\n })(); }`);
  const done = run(scope);
  return { asked, log, wait, token, done, env, S, pending };
}

test('the account’s own records are asked for at once as the token comes back, not while it is out', async () => {
  assert.ok(i > 0 && j > i && r > 0, 'connect and regionControls found');
  const p = page({ nation: { name: 'Corvana', _rev: 3 } });
  await tick();
  assert.deepEqual(p.asked, [], 'nothing goes out beside the token (Firestore restarts on a new token)');
  p.token.res(false);
  await tick();
  assert.deepEqual(p.asked.sort(), ['bans/u1', 'mod/u1', 'nations/u1', 'regionStatus'],
    'the regions, the ban, the moderator’s word and the nation all go out before any of them answers');
});

test('the answers are weighed in the old order, whatever order they arrive in', async () => {
  const p = page({ nation: { name: 'Corvana', _rev: 3 } });
  await tick();
  /* the nation answers first, the regions last */
  p.pending('nations/u1').res(snap({ name: 'Corvana', _rev: 5, reg: 'meridian' }));
  p.pending('mod/u1').res(snap({ removed: 1 }));
  p.pending('bans/u1').res(snap({ note: 'x' }));
  await tick();
  assert.deepEqual(p.log, [], 'nothing is acted on before the token and the regions are in');
  p.token.res(false);
  await tick();
  assert.deepEqual(p.log, [], 'nor before the regions');
  p.pending('regionStatus').res({ docs: [{ id: 'meridian', data: () => ({ enabled: true }) }] });
  await p.done;
  assert.equal(p.env.RCTRL.ready, true, 'the regions’ status read at start-up is the one applied');
  assert.deepEqual(p.log, ['ban', 'mod', 'nation:Corvana'], 'the ban, then the moderator’s removal, then the save');
  assert.equal(p.S.mode, 'readonly', 'a banned account is read-only before its save is weighed');
  assert.equal(p.asked.filter(x => x === 'nations/u1').length, 1, 'each record is read once');
  assert.equal(p.asked.filter(x => x === 'regionStatus').length, 1);
});

test('a newer save elsewhere replaces this browser’s copy; an older one leaves it to be saved', async () => {
  for (const [rev, want, listed] of [[7, ['nation:Corvana II']], [1, ['queue']], [7, ['replay'], true], [1, ['queue'], true]]) {
    const p = page({ nation: { name: 'Corvana', _rev: 3, _dirty: true }, listed });
    await tick();
    p.token.res(false);
    for (const k of ['bans/u1', 'mod/u1']) p.pending(k).res(snap(null));
    p.pending('regionStatus').res({ docs: [] });
    p.pending('nations/u1').res(snap({ name: 'Corvana II', _rev: rev, reg: 'meridian' }));
    await p.done;
    assert.deepEqual(p.log.filter(x => x !== 'kept'), want, 'remote rev ' + rev + (listed ? ', the list of what is unsent kept: replayed onto it' : ''));
  }
});

test('a failed early read is the old failed read, and never an unhandled rejection', async () => {
  const seen = [], on = e => seen.push(e);
  process.on('unhandledRejection', on);
  try {
    const p = page({ nation: { name: 'Corvana', _rev: 3, _dirty: true } });
    const fail = () => Object.assign(new Error('unavailable'), { code: 'unavailable' });
    p.token.res(false);
    await tick();
    /* the ban, the moderator's word and the nation fail while the page still waits for the regions */
    for (const k of ['bans/u1', 'mod/u1', 'nations/u1']) p.pending(k).rej(fail());
    await new Promise(res => setTimeout(res, 20));
    p.pending('regionStatus').rej(fail());
    await p.done;
    assert.equal(p.env.saveFailed, true, 'the first read failed');
    assert.equal(p.env.carried, true, 'this browser’s unsent changes still go, known as an earlier visit’s');
    assert.deepEqual(p.log, ['queue']);
    assert.ok(p.env.RCTRL.err, 'the regions could not be checked');
  } finally { process.off('unhandledRejection', on); }
  assert.deepEqual(seen, []);
});

test('observing reads none of the account’s own records; the player view nothing before its player', async () => {
  const o = page({ OBS: 'meridian' });
  o.token.res(false);
  await tick();
  assert.deepEqual(o.asked.sort(), ['bans/u1', 'regionStatus']);
  const v = page({ PV: { uid: 'u2', reg: 'meridian' } });
  v.token.res(true);
  await tick();
  assert.ok(!v.asked.some(x => /u1$/.test(x)), JSON.stringify(v.asked));
});
