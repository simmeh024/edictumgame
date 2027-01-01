// Nations admitted to an alliance (Open Doors, civic honours): the server marks each membership with the member who let
// it in (functions/alliances.js, join's by: who approved its request, or who sent the invitation it accepted), and the
// admitter's game notes each once in its own log (game/edictum.html, alAdmitSync), where the tally counts it.
// Until 5 December 2026 only the admitter's own reply was noted, so an invitation accepted later never counted.
// Run with: node --test test/admit-credit.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
const srv = fs.readFileSync(new URL('../functions/alliances.js', import.meta.url), 'utf8');
function fn(src, name) {
  const at = src.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = src.indexOf('{', at), depth = 0;
  for (; i < src.length; i++) { const ch = src[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return src.slice(at + 1, i + 1);
}
const J = v => JSON.parse(JSON.stringify(v));
function sync(nation, me = 'me') {
  const ctx = vm.createContext({ S: { nation }, myId: () => me, num0: v => Number(v) || 0, nameOf: id => 'N-' + id, clone: J, commits: [] });
  ctx.commit = n => { ctx.commits.push(n); ctx.S.nation = n; };
  vm.runInContext(fn(html, 'alAdmitSync') + '\nthis.run=alAdmitSync;', ctx);
  return ctx;
}
const al = (name, mem) => ({ srv: true, name, doc: { mem } });

test('an admission by this nation is noted once, at its own time; others\' and its own seat are not', () => {
  const log = [{ t: 500, k: 'edict' }, { t: 300, k: 'trade' }, { t: 100, k: 'found' }];
  const X = sync({ name: 'Balbosa', log });
  const all = [al('Golden Sunshine Union', { me: { t: 50, by: '' }, p1: { t: 200, by: 'me' }, p2: { t: 400, by: 'officer' }, p3: { t: 450, by: 'me' } }), { srv: false }];
  X.run(all);
  assert.equal(X.commits.length, 1);
  const n = X.commits[0];
  assert.deepEqual(n.log.map(l => l.t + ':' + l.k + ':' + (l.a || '')), ['500:edict:', '450:aladmit:p3', '300:trade:', '200:aladmit:p1', '100:found:']);
  assert.deepEqual(J(n.log[1]), { t: 450, k: 'aladmit', a: 'p3', b: 'N-p3', fx: 'Golden Sunshine Union' });
  assert.equal(n.alAdT, 450);
  X.run(all);
  assert.equal(X.commits.length, 1, 'nothing new: no second note');
  all[0].doc.mem.p4 = { t: 600, by: 'me' };
  X.run(all);
  assert.equal(X.commits.length, 2);assert.equal(X.S.nation.log[0].a, 'p4');assert.equal(X.S.nation.alAdT, 600);
});

test('a full log keeps the new note and lets an older line go', () => {
  const log = Array.from({ length: 60 }, (_, i) => ({ t: 10000 - i * 10, k: 'x' + i }));
  const X = sync({ name: 'Busy', log });
  X.run([al('A', { p1: { t: 1, by: 'me' }, p2: { t: 5000, by: 'me' } })]);
  const n = X.commits[0];
  assert.equal(n.log.length, 60);
  assert.ok(n.log.some(l => l.a === 'p1') && n.log.some(l => l.a === 'p2'), 'both kept');
  assert.equal(n.log[59].a, 'p1', 'the oldest at the end');
  assert.ok(!n.log.some(l => l.k === 'x59') && !n.log.some(l => l.k === 'x58'), 'the two oldest lines made room');
});

test('the server names who let a nation in: the approver, the inviter (or, for an older invitation, the leader)', () => {
  const join = fn(srv, 'join');
  assert.match(join, /function join\(tx, db, aid, A, S, nm, now, how, g, by\)/);
  assert.match(join, /isUid\(by\) \? \{ by \} : \{\}/);
  assert.match(join, /isUid\(by\) \? \{ x: by \} : \{\}/);
  /* both as an officer approves it (alAnswer) and as one invites a nation that had asked (alInvite): the nation as it was founded, and who let it in */
  assert.equal(srv.match(/const (?:now = Date\.now\(\), )?g = target\.createTime\.toMillis\(\), wars = [^\n]+\n[^\n]*by: who\.uid, g,[^\n]+\n\s+join\(tx, db, aid, A, S, nameOf\(target\), now, 'admit', g, who\.uid\);/g).length, 2, 'alAnswer, and alInvite of a nation that asked');
  assert.match(srv, /ivb\[id\] = who\.uid;\n\s+tx\.update\(ref, \{ iv: A\.iv, ivb \}\);/, 'alInvite keeps the inviter');
  assert.match(srv, /const by = A\.iv\[who\.uid\] \? \(A\.ivb && isUid\(A\.ivb\[who\.uid\]\) \? A\.ivb\[who\.uid\] : A\.ld\) : wait \? wait\.by : '', /, 'alRequest; one that waits for peace (#850), who let it in then');
});

test('the game notes a player admitted only from the membership, a computer nation at once; the count is of nations', () => {
  const ans = fn(html, 'alAnswerRequest'), inv = fn(html, 'inviteAllyBase');
  assert.doesNotMatch(ans, /alLog\('aladmit'/, 'an approval is noted by alAdmitSync, not twice');
  assert.match(inv, /if\(r\.joined&&x\.npc\)alLog\('aladmit'/);
  assert.match(html, /try\{alAdmitSync\(all\);\}catch\(e\)\{\}\n\}\nsetInterval\(\(\)=>\{try\{alTick\(\);\}catch\(e\)\{\}\},15000\);/, 'alTick runs it');
  assert.match(html, /,by:str\(o\(v\)\.by,128\)\};/, 'alNorm keeps mem.by');
  assert.match(html, /if\(tm\(d\.alAdT\)\)n\.alAdT=d\.alAdT;/, 'the record keeps alAdT');
  assert.match(html, /achDef\('dip','dip-admit','s','Open Doors','Admit 3 members to your alliance\.',3,x=>aKeys\(x,'aladmit:'\)\);/);
});
