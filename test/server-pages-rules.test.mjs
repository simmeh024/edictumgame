// Pages kept on the server (docs/server-pages.md): nobody reads or writes any of it from a page, in either database's
// rules, admins included; the server alone hands them out.   npm run test:rules
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { setLogLevel } from 'firebase/firestore';
setLogLevel('error');
const PATHS = ['srvPg/live', 'srvPgVer/1', 'srvPgBit/x_0', 'srvPgUp/owner_0', 'srvPgTk/player', 'srvPgOf/player', 'srvPgTk/owner', 'markBook/player_1_mark_0', 'markBy/player', 'markBy/owner'];
for (const [k, f] of [['real', 'firestore.rules'], ['reach', 'firestore.forbidden.rules']]) test('no page reads or writes the kept pages: ' + f, async () => {
  const env = await initializeTestEnvironment({ projectId: 'demo-edictum-sp-' + k, firestore: { rules: readFileSync(new URL('../' + f, import.meta.url), 'utf8') } });
  try {
    await env.withSecurityRulesDisabled(async ctx => { for (const p of PATHS) await ctx.firestore().doc(p).set({ v: 1 }); });
    const who = [env.unauthenticatedContext(), env.authenticatedContext('player'), env.authenticatedContext('owner', { admin: true }), env.authenticatedContext('mod', { mod: true }), env.authenticatedContext('test', { frt: 'owner', frr: 1, fra: 1 })];
    for (const c of who) for (const p of PATHS) { const r = c.firestore().doc(p); await assertFails(r.get()); await assertFails(r.set({ v: 2 })); await assertFails(r.delete()); await assertFails(c.firestore().collection(p.split('/')[0]).get()); }
  } finally { await env.cleanup(); }
});
/* what a nation's steps put on the map (docs/region-marks.md): everybody reads it, the server alone writes it */
for (const [k, f] of [['real', 'firestore.rules'], ['reach', 'firestore.forbidden.rules']]) test('a region’s marks are read, and never written, by a page: ' + f, async () => {
  const env = await initializeTestEnvironment({ projectId: 'demo-edictum-mk-' + k, firestore: { rules: readFileSync(new URL('../' + f, import.meta.url), 'utf8') } });
  try {
    await env.withSecurityRulesDisabled(ctx => ctx.firestore().doc('regionMarks/meridian').set({ m: {}, at: 1 }));
    const tester = env.authenticatedContext('test', { frt: 'owner', frr: 1, admin: true }), who = [env.authenticatedContext('player'), env.authenticatedContext('owner', { admin: true }), env.unauthenticatedContext(), tester];
    if (k === 'real') await assertSucceeds(who[2].firestore().doc('regionMarks/meridian').get());
    for (const c of who) { const r = c.firestore().doc('regionMarks/meridian'); await assertFails(r.set({ m: {} })); await assertFails(r.update({ at: 2 })); await assertFails(r.delete()); await assertFails(c.firestore().doc('regionMarks/other').set({ m: {} })); }
  } finally { await env.cleanup(); }
});
