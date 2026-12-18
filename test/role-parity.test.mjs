// A moderator can always do what an ambassador can, and a little more (18 Dec 2026). The portal opened to ambassadors
// on that day, and the roles are spread over many files: the server's console (functions/admin.js), the chat
// (functions/regionchat.js), the Ambassador's Desk (functions/ambassador.js), the Mentor Desk (functions/mentors.js),
// the rules, and the game's page lists and menu. This test holds them together, so a page or an op given to the
// ambassadors one day cannot be left out for the moderators:
//   - every console op, help-query action and player field an ambassador gets, a moderator gets, and more besides;
//   - the console lets a moderator through wherever it lets an ambassador through, and an admin's preview of either
//     only reads;
//   - the desk, the mentor tools, lifting a silence and holding a chat line: a moderator is never refused where an
//     ambassador is let in, and lifts silences an ambassador could not;
//   - every page of the portal an ambassador opens, a moderator opens (Passed to staff is the ambassador's own list of
//     what they handed to staff: a moderator reads those as the Ambassadors' notes);
//   - on the server and in the rules, no check names an ambassador without naming a moderator beside it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { AMB_CONSOLE_OPS, MOD_CONSOLE_OPS, CONSOLE_READS, AMB_ACTIONS, MOD_ACTIONS, AMB_FIELDS, MOD_FIELDS, staffConsole } from '../functions/admin.js';
import { ambassador, AMB_OPS, AMB_CRED, credOf, deskRole } from '../functions/ambassador.js';
import { mtRole, mtAmbGate } from '../functions/mentors.js';
import { regionChat } from '../functions/regionchat.js';
import { gameSource } from '../game/source.mjs';

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const sub = (a, b) => a.filter(x => !b.includes(x));
/* an array as the game writes it, made in this realm, so deepEqual compares only what is in it */
const arr = src => [...vm.runInNewContext(src)];
const AMB = { uid: 'amb1', amb: true }, MOD = { uid: 'mod1', mod: true }, ADMIN = { uid: 'adm1', admin: true }, PLAYER = { uid: 'p1' };

test('what an ambassador gets in the console, a moderator gets, and more', () => {
  assert.deepEqual(sub(AMB_CONSOLE_OPS, MOD_CONSOLE_OPS), [], 'every ambassador op is a moderator op');
  assert.ok(MOD_CONSOLE_OPS.length > AMB_CONSOLE_OPS.length, 'a moderator has ops an ambassador has not');
  assert.deepEqual(sub(AMB_ACTIONS, MOD_ACTIONS), [], 'every help-query action an ambassador takes, a moderator takes');
  assert.ok(MOD_ACTIONS.length > AMB_ACTIONS.length);
  assert.deepEqual(sub(AMB_FIELDS, MOD_FIELDS), [], 'every field of a player an ambassador reads, a moderator reads');
  for (const k of ['reports', 'staffNote', 'watch', 'actions']) assert.ok(MOD_FIELDS.includes(k) && !AMB_FIELDS.includes(k), k + ' is the case file: a moderator’s');
  assert.deepEqual(sub(CONSOLE_READS, MOD_CONSOLE_OPS), [], 'a preview reads only what the role could');
  /* the game's copy of the reads (0500-portal-clock.js), which keeps a preview from asking for more */
  const m = /const CONSOLE_READS=(\[[^\]]*\]);/.exec(gameSource());
  assert.ok(m, 'the game lists the reads');
  assert.deepEqual(arr(m[1]).sort(), [...CONSOLE_READS].sort(), 'the game and the server agree on what a preview reads');
});

/* a database that is never reached: an op that gets this far was let through */
const REACHED = 'reached the database';
const nodb = new Proxy({}, { get: () => () => { throw new Error(REACHED); } });
const args = op => ({ op, action: op === 'moderate' ? 'support_reply' : op === 'deployOps' ? 'status' : op === 'note' ? 'add' : 'list', target: 'abcdefghij', uid: 'abcdefghij', reply: 'Hello', x: 'Hello' });
const refused = async (role, op, preview = false, d = args(op)) => {
  try { await staffConsole(nodb, 'u1', d, role, preview); return false; }
  catch (e) { return e.code === 'permission-denied'; }
};

test('the console lets a moderator through wherever it lets an ambassador through', async () => {
  for (const op of AMB_CONSOLE_OPS) {
    assert.equal(await refused('amb', op), false, op + ' is open to an ambassador');
    assert.equal(await refused('mod', op), false, op + ' is open to a moderator');
  }
  for (const op of sub(MOD_CONSOLE_OPS, AMB_CONSOLE_OPS)) {
    assert.equal(await refused('amb', op), true, op + ' is refused to an ambassador');
    assert.equal(await refused('mod', op), false, op + ' is open to a moderator');
  }
  for (const op of ['setMod', 'setAmb', 'ban', 'restore', 'refresh', 'grant', '']) {
    assert.equal(await refused('amb', op), true, op + ' is an admin’s');
    assert.equal(await refused('mod', op), true, op + ' is an admin’s');
  }
  /* the help queries: an ambassador answers, a moderator also closes, reopens and deletes */
  for (const action of MOD_ACTIONS) {
    const d = { ...args('moderate'), action };
    assert.equal(await refused('mod', 'moderate', false, d), false, action + ' is a moderator’s');
    assert.equal(await refused('amb', 'moderate', false, d), !AMB_ACTIONS.includes(action), action + (AMB_ACTIONS.includes(action) ? ' is an ambassador’s too' : ' is not an ambassador’s'));
  }
  /* what rides along with a help-query action stays the role's: an ambassador's reply closes no report, and blocking
     a sender's address is the Inbox's (functions/admin.js mutate would act on data.report and data.block) */
  const src = read('functions/admin.js'), mod = src.slice(src.indexOf("case 'moderate': {"), src.indexOf("case 'helpList':"));
  assert.match(mod, /const \{ report, block, \.\.\.rest \} = d;/);
  assert.match(mod, /role === 'mod' && !action\.startsWith\('support_'\) && report \? \{ report \} : \{\}/);
  assert.doesNotMatch(mod, /mutate\(db, actor, (d,|\{ \.\.\.d\b)/, 'never the whole request');
  /* the release train and the case file: reading, never running or dropping */
  assert.equal(await refused('mod', 'deployOps', false, { op: 'deployOps', action: 'depart' }), true, 'a moderator does not run the train');
  assert.equal(await refused('mod', 'note', false, { op: 'note', action: 'drop', uid: 'abcdefghij' }), true, 'a moderator does not drop a note');
});

test('an admin’s preview of either role only reads', async () => {
  for (const role of ['amb', 'mod']) for (const op of role === 'mod' ? MOD_CONSOLE_OPS : AMB_CONSOLE_OPS)
    assert.equal(await refused(role, op, true), !CONSOLE_READS.includes(op), `${op} in the ${role} preview`);
});

test('the desk and the mentor tools: a moderator is never refused where an ambassador is let in', async () => {
  for (const who of [AMB, MOD, ADMIN]) assert.ok(deskRole(who), JSON.stringify(who) + ' has a desk');
  assert.equal(deskRole(PLAYER), '');
  assert.equal(credOf(AMB), AMB_CRED);
  assert.ok(credOf(MOD) > credOf(AMB), 'a moderator commends more a week than an ambassador');
  for (const op of AMB_OPS) {
    const gate = async who => { try { await ambassador(nodb, who, { op }, new Set(['mer'])); return true; } catch (e) { return e.code !== 'permission-denied'; } };
    assert.equal(await gate(AMB), true, op + ' is an ambassador’s');
    assert.equal(await gate(MOD), true, op + ' is a moderator’s too');
    assert.equal(await gate(PLAYER), false, op + ' is not a player’s');
  }
  assert.equal(mtRole(AMB, false), 'amb');
  assert.equal(mtRole(MOD, false), 'mod');
  assert.equal(mtRole(PLAYER, false), '');
  assert.doesNotThrow(() => mtAmbGate(AMB));
  assert.doesNotThrow(() => mtAmbGate(MOD));
  assert.throws(() => mtAmbGate(PLAYER), e => e.code === 'permission-denied');
});

/* the chat's role checks, on a tiny database: one silence, set by an ambassador or by a moderator */
function chatDb(mute) {
  const writes = [];
  const snap = (data, id) => ({ exists: !!data, id, get: k => data ? data[k] : undefined, data: () => data });
  return {
    writes,
    doc: path => ({ path, get: async () => path.startsWith('rcMute/') ? snap(mute, path.slice(7)) : snap(null, path) }),
    collection: () => ({ doc: () => ({}) }),
    batch: () => ({ delete: r => writes.push(['delete', r.path]), create: () => {}, set: () => {}, commit: async () => {} }),
    runTransaction: async () => { throw new Error(REACHED); }
  };
}
const regions = new Set(['mer']);
const lift = async (who, mute) => {
  const db = chatDb(mute);
  try { await regionChat(db, who, { op: 'rcUnmute', uid: 'target1234', reg: 'mer' }, regions); return db.writes.length ? 'lifted' : 'none'; }
  catch (e) { return e.code === 'permission-denied' ? 'denied' : e.details && e.details.code || e.message; }
};

test('a silence: an ambassador lifts their own, a moderator lifts any', async () => {
  const byMe = { until: Date.now() + 3600e3, amb: true, by: 'amb1', nm: 'Somewhere', reg: 'mer' };
  const byOther = { ...byMe, by: 'amb2' }, byMod = { until: Date.now() + 3600e3, by: 'mod2', nm: 'Somewhere', reg: 'mer' };
  assert.equal(await lift(AMB, byMe), 'lifted', 'an ambassador lifts a silence they set');
  assert.equal(await lift(AMB, byOther), 'rc_not_yours', 'not another ambassador’s');
  assert.equal(await lift(AMB, byMod), 'rc_not_yours', 'nor a moderator’s');
  for (const m of [byMe, byOther, byMod]) assert.equal(await lift(MOD, m), 'lifted', 'a moderator lifts any silence');
  assert.equal(await lift(PLAYER, byMe), 'denied');
});

test('an ambassador’s silence never replaces one that is not theirs', async () => {
  const mute = async (who, running) => {
    try { await regionChat(chatDb(running), who, { op: 'rcMute', uid: 'target1234', hours: 24, reg: 'mer' }, regions); return 'set'; }
    catch (e) { return e.code === 'permission-denied' ? 'denied' : e.details && e.details.code || e.message; }
  };
  const soon = Date.now() + 3600e3, gone = Date.now() - 3600e3;
  assert.equal(await mute(AMB, { until: soon, by: 'mod2' }), 'rc_muted', 'not a moderator’s, which they could then lift');
  assert.equal(await mute(AMB, { until: soon, amb: true, by: 'amb2' }), 'rc_muted', 'not another ambassador’s');
  assert.equal(await mute(AMB, { until: soon, amb: true, by: 'amb1' }), 'set', 'their own, again');
  assert.equal(await mute(AMB, { until: gone, by: 'mod2' }), 'set', 'one that has run out');
  assert.equal(await mute(AMB, null), 'set');
  assert.equal(await mute(MOD, { until: soon, amb: true, by: 'amb2' }), 'set', 'a moderator replaces any');
});

test('holding a chat line: open to a moderator wherever to an ambassador; deciding on it is a moderator’s', async () => {
  const hold = async who => {
    try { await regionChat(chatDb(null), who, { op: 'rcHold', reg: 'mer', id: 'abcdefghijklmnopqrst' }, regions); return 'held'; }
    catch (e) { return e.code === 'permission-denied' ? 'denied' : e.details && e.details.code || e.message; }
  };
  /* the line is not there, so each gets as far as looking for it */
  assert.equal(await hold(AMB), 'rc_gone');
  assert.equal(await hold(MOD), 'rc_gone');
  assert.equal(await hold(PLAYER), 'denied');
  /* not in a chat the holder may not use: the Council's, for an ambassador without a seat */
  const closed = async who => {
    try { await regionChat(chatDb(null), who, { op: 'rcHold', reg: 'wac', id: 'abcdefghijklmnopqrst' }, regions); return 'held'; }
    catch (e) { return e.code === 'permission-denied' ? 'denied' : e.details && e.details.code || e.message; }
  };
  assert.equal(await closed(AMB), 'denied');
  assert.equal(await closed(MOD), 'rc_gone');
  const release = async who => {
    try { await regionChat(chatDb(null), who, { op: 'rcRelease', held: 'mer~abcdefghijklmnopqrst', act: 'restore' }, regions); return 'ok'; }
    catch (e) { return e.code === 'permission-denied' ? 'denied' : e.message === REACHED ? 'reached' : e.message; }
  };
  assert.equal(await release(AMB), 'denied', 'an ambassador does not decide on a held line');
  assert.equal(await release(MOD), 'reached', 'a moderator does');
});

/* the game's page lists: the arrays as written, and every push onto them, wherever it is */
const html = gameSource();
const pageLists = () => {
  const grab = n => { const m = new RegExp('const ' + n + '=(\\[[^\\]]*\\]);').exec(html); assert.ok(m, n + ' is in the game'); return vm.runInNewContext(m[1]); };
  const ctx = { MOD_VIEWS: grab('MOD_VIEWS'), AMB_PORTAL: grab('AMB_PORTAL'), AMB_VIEWS: grab('AMB_VIEWS') };
  vm.createContext(ctx);
  for (const m of html.matchAll(/\b(MOD_VIEWS|AMB_PORTAL)\.push\(([^;]*?)\);/g)) vm.runInContext(m[1] + '.push(' + m[2] + ')', ctx);
  return { MOD_VIEWS: [...ctx.MOD_VIEWS], AMB_PORTAL: [...ctx.AMB_PORTAL] };
};

test('every page of the portal an ambassador opens, a moderator opens', () => {
  const { MOD_VIEWS, AMB_PORTAL } = pageLists();
  assert.ok(AMB_PORTAL.length >= 15, 'the ambassador’s portal has its pages');
  assert.deepEqual(sub(AMB_PORTAL, MOD_VIEWS), ['amb-passed'], 'only an ambassador’s own Passed to staff is not a moderator’s page');
  assert.ok(MOD_VIEWS.includes('admin-ambnotes'), 'a moderator reads what ambassadors passed on as the Ambassadors’ notes');
  for (const v of ['admin-stats', 'admin-deploy', 'admin-bugs']) assert.ok(MOD_VIEWS.includes(v) && !AMB_PORTAL.includes(v), v + ' is a moderator’s and not an ambassador’s');
});

test('the menu shows each role its pages, and a moderator every page marked for an ambassador', () => {
  const src = read('game/parts/js/2026-12-12-admin-menu.js'), { MOD_VIEWS, AMB_PORTAL } = pageLists();
  const items = [...src.matchAll(/^\s*\['([a-z-]+)',.*,'([amdA])'\](?:\]\})?,?\s*$/gm)].map(m => [m[1], m[2]]);
  assert.ok(items.length >= 20, 'the menu marks its staff pages');
  for (const [v, who] of items) {
    if (who === 'a') assert.ok(AMB_PORTAL.includes(v) && MOD_VIEWS.includes(v), v + ' is marked for ambassadors and moderators, and opens for both');
    if (who === 'A') assert.ok(AMB_PORTAL.includes(v), v + ' is marked for ambassadors and opens for them');
    if (who === 'm') assert.ok(MOD_VIEWS.includes(v), v + ' is marked for moderators and opens for them');
  }
  for (const v of AMB_PORTAL) assert.ok(items.some(([x, who]) => x === v && (who === 'a' || who === 'A')), v + ' is in the ambassador’s menu');
  /* the gate itself: a moderator sees 'a' as an ambassador does */
  const gate = /function admNavCan\(it\)\{[\s\S]*?\n\}/.exec(src)[0];
  assert.match(gate, /r==='mod'&&\(who==='m'\|\|who==='a'/);
  assert.match(gate, /r==='amb'&&\(who==='a'\|\|who==='A'\)/);
});

test('help queries in the game: a moderator may press every button an ambassador may', () => {
  const amb = arr(/\bADMH_AMB=(\[[^\]]*\])/.exec(html)[1]), mod = arr(/\bADMH_MOD=(\[[^\]]*\])/.exec(html)[1]);
  assert.deepEqual(sub(amb, mod), []);
  assert.ok(mod.includes('admh-close') && !amb.includes('admh-close'));
});

test('no check on the server names an ambassador without a moderator beside it', () => {
  for (const f of fs.readdirSync(new URL('../functions/', import.meta.url)).filter(f => f.endsWith('.js'))) {
    const lines = read('functions/' + f).split('\n');
    lines.forEach((l, i) => {
      if (!/\bwho\.amb\b/.test(l)) return;
      /* the moderator is named on the line, or on one just before it (a staff variable, an early return for staff) */
      const near = lines.slice(Math.max(0, i - 3), i + 1).join('\n');
      assert.match(near, /\bwho\.mod\b/, `functions/${f}:${i + 1} checks an ambassador without a moderator: ${l.trim().slice(0, 120)}`);
    });
  }
});

test('the rules: what an ambassador may read, a moderator may read', () => {
  const rules = read('firestore.rules');
  assert.match(rules, /function isStaff\(\)\s*\{[^}]*isMod\(\)/, 'staff includes a moderator');
  for (const l of rules.split('\n').filter(l => /allow [^:]*:.*isAmb\(\)/.test(l)))
    assert.match(l, /isStaff\(\)|isMod\(\)/, 'beside an ambassador, a moderator: ' + l.trim());
});
