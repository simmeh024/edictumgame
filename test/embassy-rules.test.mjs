// The server's one rule for missions (functions/embassy-rules.js, 24 December 2026): a mission with another player, which
// brings its host goods and a place in the Census, is no further than its age by the server's clock allows.
// Run with: node --test test/embassy-rules.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gameSource } from '../game/source.mjs';
import { emSettle, emAt, emLeast, EM_H, EM_MIN_K, EM_SLACK, EM_KEEP } from '../functions/embassy-rules.js';

const source = gameSource(), HOUR = 36e5, DAY = 24 * HOUR, NOW = Date.UTC(2026, 11, 24, 12);
const npc = id => id.startsWith('npc-'), copy = v => JSON.parse(JSON.stringify(v));
const rec = ems => ({ founded: 1, ems });
/* a save: what comes out for one host */
const save = (m, was, now = NOW, over = {}) => { const n = rec({ host: copy(m) }), cut = emSettle(n, was === null ? {} : rec({ host: copy(was) }), now, npc, over.span, over.trust, over.savedAt); return { m: n.ems.host, cut }; };

test('its hours are the game’s own, and its least time covers every cut the game can make', () => {
  const at = source.indexOf('const EM_LV=['), LV = new Function('return ' + source.slice(at + 12, source.indexOf('];', at) + 1))();
  assert.deepEqual(EM_H, LV.slice(1).map(V => V.st.map(s => s[2 + 1])), 'the hours of every stage');
  const eh = Number(source.match(/const RS_FX_CAP=\{[^}]*?\beh:([\d.]+)/)[1]);
  assert.ok(EM_MIN_K <= (1 - eh) / 2, `a hurried stage under the most research takes ${(1 - eh) / 2} of its hours`);
  assert.equal(EM_KEEP, Number(source.match(/const EM_MAX=(\d+)/)[1]));
});

test('the stages in all: 0 to 12, whatever the record says', () => {
  assert.deepEqual([[0, 0], [0, 2], [1, 0], [2, 0], [2, 4], [3, 0], [9, 9], [-1, -1], [0, 99]].map(([l, s]) => emAt({ l, s })), [0, 2, 3, 7, 11, 12, 12, 0, 2]);
  assert.equal(emLeast(12), 30 * HOUR);
});

test('an honest mission is never cut: each stage saved as it ends, at the fastest the game allows', () => {
  let was = null, t = NOW, m = { l: 0, s: 0, o: NOW };
  const flat = EM_H.flat(); let r = save(m, was, t); assert.deepEqual(r.cut, []); was = r.m;
  for (let i = 0; i < flat.length; i++) {
    t += flat[i] * HOUR * 0.36;
    const s = m.s + 1, up = s >= EM_H[m.l].length; m = { ...m, l: m.l + (up ? 1 : 0), s: up ? 0 : s };
    r = save(m, was, t); assert.deepEqual(r.cut, [], `stage ${i + 1}`); assert.equal(emAt(r.m), i + 1); was = r.m;
  }
  assert.equal(was.l, 3); assert.equal(was.v, NOW, 'v stays the first save’s time');
});

test('two stages in one save, after days offline, are let in', () => {
  const was = save({ l: 0, s: 0, o: NOW }, null).m;
  assert.deepEqual(save({ l: 1, s: 2, o: NOW }, was, NOW + 2 * DAY).cut, []);
});

test('a forged Embassy is cut to what its age allows, and grows into it as time passes', () => {
  const claim = { l: 3, s: 0, o: NOW, g: { goods: 1 }, u: NOW + 1, us: NOW, h: 1, v: 5 };
  const a = save(claim, null); assert.deepEqual(a.cut, ['host']); assert.equal(emAt(a.m), 1, 'the hour of slack is one short stage');
  assert.equal(a.m.v, NOW, 'v is the server’s, whatever the page sends'); for (const k of ['g', 'u', 'us', 'h']) assert.ok(!(k in a.m), k);
  const b = save(claim, a.m, NOW + 6 * HOUR); assert.deepEqual([b.m.l, b.m.s, b.m.v], [1, 1, NOW], 'seven hours are four stages (4.8) and not five (7.2)');
  const c = save(claim, b.m, NOW + 30 * HOUR); assert.deepEqual([c.m.l, c.cut], [3, []]);
});

test('a mission from before the rule keeps what it had, and one that claims no more is left alone', () => {
  const old = { l: 2, s: 3, o: 9, g: { iron: 4 }, u: NOW + HOUR };
  const r = save(old, old); assert.deepEqual(r.cut, []); assert.deepEqual({ ...r.m, v: 0 }, { ...old, v: 0 });
  assert.equal(save({ ...old, l: 3, s: 0 }, old).cut.length, 1, 'but goes no further than the hours it still needs');
  assert.deepEqual(save({ l: 1, s: 0, o: 9 }, old).cut, [], 'a page behind (an older tab) may say less');
});

test('works under way when the rule came in end when they should: the stage was paid for', () => {
  const done = (was, now, over) => { const m = { ...was, s: was.s + 1 }; for (const k of ['g', 'u', 'us', 'h']) delete m[k]; return save(m, was, now, over); };
  /* they ended while the player was away: 14 hours begun 20 hours ago, and a first Outpost stage of 6 */
  for (const [l, s, h] of [[2, 3, 14], [1, 1, 8], [1, 0, 6], [0, 1, 4]]) {
    const r = done({ l, s, o: 9, us: NOW - 20 * HOUR, u: NOW - (20 - h) * HOUR }, NOW);
    assert.deepEqual([r.cut, r.m.l, r.m.s], [[], l, s + 1], `level ${l}, stage ${s + 1}, ended while away`);
  }
  /* they are under way at the first save under the rule, and end an hour later */
  const was = { l: 2, s: 3, o: 9, us: NOW - 13 * HOUR, u: NOW + HOUR }, first = save(was, was); assert.deepEqual(first.cut, []);
  const r = done(first.m, NOW + HOUR); assert.deepEqual([r.cut, r.m.l, r.m.s, r.m.v], [[], 2, 4, first.m.v]);
  /* hurried just before: seven hours of fourteen at the most, begun four hours ago */
  const q = { l: 2, s: 3, o: 9, us: NOW - 5 * HOUR, u: NOW - HOUR, h: 1 }; assert.deepEqual(done(q, NOW).cut, []);
  /* and it is no door: a page that says its works began long ago, for a mission the server first sees now, gains nothing */
  assert.equal(emAt(save({ l: 3, s: 0, o: NOW, us: 1, u: 2 }, null).m), 1);
  assert.equal(emAt(save({ l: 2, s: 3, o: 9, us: 1 }, { l: 1, s: 0, o: 9 }).m), emAt({ l: 1, s: 0 }), 'the saved record’s us, not the page’s');
});

test('a stage begun and ended between the last save before the rule and the first after it is let in', () => {
  const was = { l: 2, s: 3, o: 9, g: { iron: 4 } }, m = { l: 2, s: 4, o: 9 };
  assert.deepEqual(save(m, was, NOW, { savedAt: NOW - 15 * HOUR }).cut, []);
  assert.equal(save(m, was, NOW, { savedAt: NOW - HOUR }).cut.length, 1, 'not within an hour of that save');
});

test('a carried nation’s works under way end when they should', () => {
  const m = { l: 1, s: 2, o: 9, us: NOW - 9 * HOUR, u: NOW + HOUR }, c = save(m, null, NOW, { trust: true }); assert.deepEqual(c.cut, []);
  assert.deepEqual(save({ l: 1, s: 3, o: 9 }, c.m, NOW + HOUR).cut, []);
});

test('a mission closed and opened again starts anew; so does one of a nation founded again', () => {
  const was = { l: 3, s: 0, o: 9, v: NOW - 90 * DAY };
  assert.equal(emAt(save({ l: 3, s: 0, o: NOW }, was).m), 1);
  const n = { founded: 2, ems: { host: { ...was } } }; emSettle(n, rec({ host: was }), NOW, npc); assert.equal(emAt(n.ems.host), 1);
});

test('computer nations’ missions are left as they come, a carried nation is taken as it is, and fifteen is the most', () => {
  const n = rec({ 'npc-vellmark': { l: 3, s: 0, o: NOW } }); assert.deepEqual(emSettle(n, {}, NOW, npc), []); assert.equal(n.ems['npc-vellmark'].l, 3);
  const c = save({ l: 3, s: 0, o: 9 }, null, NOW, { trust: true }); assert.deepEqual(c.cut, []); assert.equal(c.m.l, 3);
  const many = rec(Object.fromEntries(Array.from({ length: 18 }, (_, i) => ['h' + i, { l: 0, s: 0, o: i + 1 }])));
  assert.deepEqual(emSettle(many, rec({ h17: { l: 0, s: 0, o: 18 } }), NOW, npc).sort(), ['h14', 'h15', 'h16'], 'the newest go, never one it had');
  for (const bad of [undefined, null, {}, { ems: 3 }, { ems: { a: 'x' } }]) assert.deepEqual(emSettle(bad, {}, NOW, npc), []);
});

test('in the Forbidden Reach a stage takes a quarter of its hours, and the rule with it', () => {
  const span = ms => ms / 4, was = save({ l: 0, s: 0, o: NOW }, null, NOW, { span }).m;
  assert.deepEqual(save({ l: 3, s: 0, o: NOW }, was, NOW + 7.5 * HOUR, { span }).cut, []);
  assert.equal(save({ l: 3, s: 0, o: NOW }, was, NOW + 4 * HOUR, { span }).cut.length, 1);
  /* the page stamps us in real time there too: works of 14 hours, begun four hours ago, are done */
  assert.deepEqual(save({ l: 2, s: 4, o: 9 }, { l: 2, s: 3, o: 9, us: NOW - 4 * HOUR, u: NOW - HOUR / 2 }, NOW, { span }).cut, []);
});

test('every save goes through it, and a fault in it never stops one', () => {
  const civic = readFileSync(new URL('../functions/civic.js', import.meta.url), 'utf8');
  const at = civic.indexOf('const cut = emSettle('), end = civic.indexOf('const result = { j: JSON.stringify(n)');
  assert.ok(at > civic.indexOf('async function settleSave(') && end > at, 'settled before the record is written');
  assert.match(civic.slice(at - 200, at + 500), /try \{[\s\S]*emSettle\(n, e\.saved\.exists \? before : \{\}, now, id => npcIds\.has\(id\), callerMs, !!carry, [^;]*get\('ts'\)\.toMillis\(\) : 0, soonOf\(n\)\);[\s\S]*catch/);
  assert.equal(EM_SLACK, HOUR);
});
