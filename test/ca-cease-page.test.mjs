// The page of a ceasefire (#845; docs/ca-ceasefires.md): game/parts/js/2026-12-27-ca-cease.js and game/lazy/cacease.js on the
// stand-ins of test/ca-casus-page.mjs. These tests check:
//   - the page and the server judge the same: when a ceasefire holds, an offer stands and the next one may be made;
//   - the war box: offering one, the offer that waits, taking or refusing it, the ceasefire that holds, and its early end;
//   - the two forms, what they send, and what a refusal of the server's says;
//   - no attack, nor a computer nation's strike, while one holds; a third nation's war is another;
//   - today's sieges: ready, and gone, as much later as the server has them;
//   - the first page, the bell, the region's news, the Dispatch; and nothing at all while the part is off.
// The rules and the server: test/ca-cease.test.mjs; in a browser: test/ca-wars-e2e.mjs.
//   node --test test/ca-cease-page.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as E from '../functions/ca-cease-core.js';
import * as W from '../functions/ca-war-core.js';
import { csgLive, csgReady, siegeReady, siegeStands } from '../functions/war-rules.js';
import { regionMs } from '../functions/forbidden.js';
import { VALS, page, settle } from './ca-casus-page.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const J = x => JSON.parse(JSON.stringify(x));
const HOUR = 3600000, DAY = 24 * HOUR, NOW = 1_800_000_000_000, fr = ms => regionMs('forbidden', ms), min = ms => Math.round(ms / 60000);
const S = E.ceaseSpans(VALS, fr);
const BOX = '<div class="war-box"><p class="war-k">At war since day 0 (today)</p><p>You declared this war.</p></div>';
const world = (o = {}) => page({ nation: { wars: { [o.npc ? 'npc-forbidden-x' : 'foe']: { t: NOW } } }, h: BOX, ...o });
const text = h => h.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim();
const html = P => P.XW.warControls(P.foe), box = P => text(html(P));
/* a button of the war box, or of the open form; the select of the days */
const press = async (P, k, inBox = true) => { const b = { dataset: { ccf: k }, disabled: false, textContent: k }, id = [...P.box.CWR.a.keys(), ...P.box.CWR.d.keys()][0]; b.closest = q => (q === '.ccf,.wch-b' ? (inBox ? { dataset: { p: id } } : null) : q.includes('data-ccf') ? b : null); P.fire('click', b); await settle(); return b; };
const cf = (more = {}) => ({ at: NOW - HOUR, x: NOW + 5 * HOUR, n: 1, by: 'foe', ok: 'me', ot: NOW - 2 * HOUR, ...more }), co = (u, more = {}) => ({ u, n: 2, at: NOW - HOUR, x: NOW + 3 * HOUR, ...more });

test('the page judges as the server does: when one holds, an offer stands and the next may be made', () => {
  const P = world(), X = P.XC; assert.deepEqual(J(X.ccfSpans()), J(S)); const w = P.war();
  const all = [{}, { cf: cf() }, { cf: cf({ x: NOW }) }, { cf: cf({ at: NOW }) }, { cf: cf({ at: NOW + 5 }) }, { co: co('me') }, { co: co('foe', { x: NOW }) }, { cq: { me: NOW - 5 } }, { cq: { me: NOW - S.o } }, { st: 'peace', cf: cf(), co: co('me') }, { x: NOW, cf: cf(), co: co('me') }];
  for (const more of all) { const V = { ...w, ...more }, s = JSON.stringify(more); assert.deepEqual(J(X.ccfOn(V, NOW)), J(E.ceaseOn(V, NOW)), s); assert.deepEqual(J(X.ccfOffer(V, NOW)), J(E.ceaseOffer(V, NOW)), s); assert.equal(X.ccfSoon(V, 'me', NOW), E.ceaseSoon(V, 'me', NOW, S), s); }
  assert.equal(X.ccfOn(null, NOW), null); assert.equal(X.ccfOffer(null, NOW), null);
});
test('the war box: a ceasefire is offered from its foot, in a form that says what it brings', async () => {
  const P = world({ answer: async q => ({ ok: true, war: { ...P.w, co: { u: 'me', n: q.n, at: NOW, x: NOW + S.o }, cq: { me: NOW } } }) }); P.w = P.war();
  assert.match(html(P), /At the latest it ends [^<]*<\/p><div class="ccf" data-p="foe~me"><div class="row"><button type="button" class="btn ghost" data-ccf="ask-offer">Offer a ceasefire…</);
  await press(P, 'ask-offer'); const d = P.dlg().innerHTML, t = text(d); assert.match(t, /War office Offer Brask &amp; Co a ceasefire A ceasefire pauses the war for as long as you both agree\. It is no peace/); assert.equal((d.match(/<option/g) || []).length, S.max); assert.match(d, /<option value="2" selected>2 days</);
  assert.match(t, new RegExp(`Taken now, it would hold until T\\+${min(fr(2 * DAY))}\\. Marches against each other turn back, with their readiness\\. .*It then holds for another ${min(S.k)} min\\. Brask &amp; Co has ${min(S.o)} min to take it\\.`)); assert.match(d, /data-cas="close">Cancel</);
  const get = P.box.document.getElementById; P.box.document.getElementById = i => (i === 'ccf-n' ? { value: '1' } : get(i)); await press(P, 'offer', false);
  assert.deepEqual(P.asked, [{ op: 'caCease', d: 'foe', a: 'offer', n: 1 }]); assert.equal(P.dlg(), null); assert.match(P.toasts.at(-1), new RegExp(`^Your offer is with Brask & Co\\. It can take it until T\\+${min(S.o)}\\.$`));
  assert.match(box(P), /At war since day 0 \(today\) You offered a ceasefire of one day Brask &amp; Co can take it until T\+\d+\. Take the offer back Change it… You Even/); await press(P, 'ask-offer'); assert.match(text(P.dlg().innerHTML), /to take it\. It takes the place of the offer that stands now\./, 'replaced at once, by one of its own'); P.press('close');
  /* and until it may offer the next */
  P.war({ cq: { me: NOW }, cr: { u: 'foe', t: NOW } }); assert.match(box(P), new RegExp(`Brask &amp; Co refused your ceasefire\\. You can offer another at T\\+${min(S.o)}\\.`)); P.clock.t += S.o; assert.match(box(P), /Brask &amp; Co refused your ceasefire\. Offer a ceasefire…/); P.war({ cq: { me: P.clock.t } }); assert.match(box(P), /You can offer a ceasefire again at T/);
});
test('the war box: an offer waits for this nation above the score, and is taken or refused with one press', async () => {
  let why = null; const P = world({ answer: async q => { if (why) throw why; const { co: _o, ...w } = P.w; return { ok: true, war: q.a === 'take' ? { ...w, cf: { at: NOW, x: NOW + fr(2 * DAY), n: 2, by: 'foe', ok: 'me', ot: NOW - HOUR } } : { ...w, cr: { u: 'me', t: NOW } } }; } });
  P.w = P.war({ co: co('foe') }, false); const h = html(P); assert.match(h, /<\/p><div class="cwr" data-ca="ca1"><div class="ccf"/); assert.match(text(h), /Brask &amp; Co offers you a ceasefire of 2 days You can take it within 180 min, until T\+180\. Marches against .* Take the ceasefire Refuse Make another offer… You Even/);
  why = Object.assign(new Error('That offer does not stand any more.'), { code: 'failed-precondition' }); await press(P, 'take'); assert.match(html(P), /<p class="war-msg" role="alert">That offer does not stand any more\.<\/p>/); why = Object.assign(new Error('x'), { code: 'unavailable' }); await press(P, 'take'); assert.match(box(P), /The server could not be reached/); why = null;
  await press(P, 'take'); assert.deepEqual(P.asked.at(-1), { op: 'caCease', d: 'foe', a: 'take', t: NOW - HOUR }); assert.equal(P.toasts.at(-1), `The ceasefire holds until T+${min(fr(2 * DAY))}.`); assert.match(box(P), /Ceasefire for another 720 min, until T\+720 Neither of you can attack the other\. .* End it early…/); assert.doesNotMatch(html(P), /war-msg/);
  P.w = P.war({ co: co('foe') }, false); await press(P, 'off'); assert.equal(P.toasts.at(-1), 'You refused the ceasefire of Brask & Co.'); assert.match(box(P), /You Even .* Offer a ceasefire…$|You Even .* Offer a ceasefire… You declared this war\./);
});
test('the ceasefire that holds: ended early after a warning, with notice; both sides read who did it', async () => {
  const P = world({ answer: async () => ({ ok: true, war: { ...P.w, cf: { ...P.w.cf, x: NOW + S.k, nb: 'me', nt: NOW, x0: P.w.cf.x } } }) }); P.w = P.war({ cf: cf() }); await press(P, 'ask-end');
  assert.match(text(P.dlg().innerHTML), new RegExp(`End the ceasefire early\\? It then holds for another ${min(S.k)} min, until T\\+${min(S.k)}, instead of T\\+300\\. Brask &amp; Co is told at once, and so is the region\\. .* You cannot take the notice back\\. End it early Keep the ceasefire$`));
  await press(P, 'end', false); assert.deepEqual(P.asked, [{ op: 'caCease', d: 'foe', a: 'end' }]); assert.equal(P.dlg(), null); assert.match(box(P), /You ended it early\. It would have held until T\+300\./); assert.doesNotMatch(html(P), /ask-end/);
  P.war({ cf: cf({ nb: 'foe', nt: NOW, x0: NOW + DAY }) }); assert.match(box(P), /Brask &amp; Co ended it early/); P.war({ cf: cf({ x: NOW + S.k }) }); assert.doesNotMatch(html(P), /ask-end/, 'with less than the notice left');
  /* what the server refuses is said in the form, which stays */
  const Q = world({ answer: async () => { throw Object.assign(new Error('There is no ceasefire between the two of you.'), { code: 'failed-precondition' }); } }); Q.war({ cf: cf() }); await press(Q, 'ask-end'); const err = { hidden: true }, get = Q.box.document.getElementById; Q.box.document.getElementById = i => (i === 'ccf-err' ? err : get(i)); const b = await press(Q, 'end', false); assert.ok(Q.dlg()); assert.deepEqual([err.hidden, err.textContent, b.disabled], [false, 'There is no ceasefire between the two of you.', false]);
  /* the war's last day moves with it, in its own words */
  const w = W.warSum({ ...P.war(), cf: cf() }); P.box.CWR.a.set(w.p, w); assert.match(box(P), new RegExp(`At the latest it ends T\\+${min(w.xl - NOW)}\\.`)); P.war({ cf: cf({ at: NOW - 5, x: NOW }), lb: NOW + 18 * DAY / 4 }); assert.match(box(P), /no war lasts longer than 5\.3 days, its ceasefires not counted\. Each/);
});
test('nothing is attacked while one holds, by this nation or a computer nation; a war of others is another', () => {
  let P = world(), X = P.XC; P.war(); assert.equal(X.wrAttackWhy(P.foe), ''); P.war({ cf: cf() }); assert.equal(X.wrAttackWhy(P.foe), 'A ceasefire holds between the two of you until T+300. Nobody may attack in that war before it is over.'); assert.equal(X.ccfHold('foe'), NOW + 5 * HOUR); P.clock.t = NOW + 5 * HOUR; assert.equal(X.wrAttackWhy(P.foe), '');
  /* the map's panel of a hex of theirs says so before it is tried: its button is off, for an attack as for a city's siege */
  const panel = act => `<dl class="mp-dl"><div></div></dl><button class="btn danger solid" data-act="${act}">Go</button><button class="btn ghost" data-act="map-untarget">Cancel</button>`, T = { owner: [1], list: [{ id: 'me' }, P.foe] };
  for (const act of ['attack', 'csg-start']) {
    P = world(); X = P.XC; P.box.PANEL = panel(act); P.war(); assert.equal(X.targetPanel(T, 0), panel(act), 'the war goes on: as ever');
    P.war({ cf: cf() }); const h = X.targetPanel(T, 0); assert.match(h, new RegExp(`data-act="${act}" disabled>Go<`)); assert.match(h, /<\/dl><p class="mp-note ccf-tp">A ceasefire holds between the two of you until T\+300\. /); assert.match(h, /data-act="map-untarget">Cancel/);
    P.box.PANEL = h; assert.equal((X.targetPanel(T, 0).match(/ disabled/g) || []).length, 1, 'off already: once');
  }
  /* an ally's war that has brought this nation in: that war's ceasefire counts */
  P = world(); X = P.XC; P.box.warWith = () => ({ war: true, direct: false, attacker: 'foe', defending: 'pal' }); P.box.CWR.live.set('foe~pal', { p: 'foe~pal', reg: 'forbidden', a: 'foe', an: 'Brask', d: 'pal', dn: 'Pal', st: 'war', x: NOW + DAY, cf: cf() }); assert.match(X.wrAttackWhy(P.foe), /^A ceasefire holds between Brask & Co and Pal until/);
  /* a computer nation: at no moment of any of its ceasefires, as the strikes are worked out later */
  P = world({ npc: true }); X = P.XC; P.war({ pa: [{ a: NOW - DAY, x: NOW - DAY + HOUR }], cf: cf() }); const hit = t => !!X.npcCounter(P.T, 1, t); assert.deepEqual([NOW - DAY - 1, NOW - DAY, NOW - DAY + HOUR, NOW - HOUR, NOW, NOW + 5 * HOUR].map(hit), [true, false, true, false, false, true]); assert.ok(X.npcCounter(P.T, 1), 'a strike of the player’s own answered: not its business');
  P.S.db = {}; P.box.CWR.key = 'x'; P.box.CWR.reads = 1; assert.equal(hit(NOW - 2 * DAY), false, 'the wars not read yet'); P.box.CWR.reads = 3; assert.equal(hit(NOW - 2 * DAY), true);
});
test('today’s sieges of a capital and a city: ready and gone when the server says, and no assault before the ceasefire is over', () => {
  const M = read('game/parts/js/0970-how-to-play-rebuilt.js'), C = read('game/parts/js/0960-moon-seen-from-here.js'), fn = (s, n) => { const i = s.indexOf('\nfunction ' + n + '('); assert.ok(i >= 0, n); return s.slice(i, s.indexOf('\n', i + 1)); };
  const ctx = vm.createContext({ regMs: fr, SIEGE_MS: 24 * HOUR, SIEGE_MAX: 72 * HOUR, CSG_HOLD: 24 * HOUR, CSG_MULTS: [0.5, 1.5] }); vm.runInContext(['wrStill', 'wrSiegeReady', 'wrSiegeEnd'].map(n => fn(M, n)).join('') + ['csgDone', 'csgReady', 'csgLive'].map(n => fn(C, n)).join(''), ctx);
  for (const pz of [0, 7 * HOUR]) for (const ed of [0, 2]) { const s = { st: 'on', t: NOW, ed, ...(pz ? { pz, cp: { a: NOW + 1, x: NOW + 1 + pz } } : {}) }, k = { st: 'on', t: NOW, ms: HOUR, m: 1.5, ...(pz ? { pz, cp: { a: NOW + 1, x: NOW + 1 + pz } } : {}) };
    assert.equal(ctx.wrSiegeReady(s), siegeReady(s, fr)); assert.equal(siegeStands(s, ctx.wrSiegeEnd(s), fr), true); assert.equal(siegeStands(s, ctx.wrSiegeEnd(s) + 1, fr), false); assert.equal(ctx.csgReady(k), csgReady(k, fr)); for (const t of [0, 1]) { const at = csgReady(k, fr) + fr(DAY) + t; assert.equal(ctx.csgLive(k, at), csgLive(k, at, fr)); } }
  /* ready before the ceasefire: the assault waits for its end, and the siege is gone no later for it */
  const late = { st: 'on', t: NOW, ms: HOUR, pz: DAY, cp: { a: NOW + 5 * HOUR, x: NOW + 29 * HOUR } }; assert.equal(ctx.csgReady(late), NOW + 29 * HOUR); assert.equal(ctx.csgLive(late, csgReady(late, fr) + fr(DAY) + 1), false); assert.equal(ctx.wrSiegeReady(late), Math.max(NOW + fr(DAY) + DAY, NOW + 29 * HOUR));
});
test('the first page, the bell, the region’s news and the Dispatch', () => {
  const P = world({ npc: false }), X = P.XC, all = L => L.flatMap(f => f(P.S.nation, P.clock.t) || []).map(x => [x.t, x.txt]).filter(([, t]) => /ceasefire/i.test(t)); P.war({ co: co('foe') }, false);
  assert.match(text(X.warNotice()), /^Ceasefire Brask &amp; Co offers you a ceasefire of 2 days\. You can take it until T\+180\. Answer it → none$/); assert.deepEqual(all(P.box.NOTIF_SOURCES), [[NOW - HOUR, 'Brask & Co offers you a ceasefire of 2 days. You can take it until T+180.']]);
  P.war({ co: co('me'), cr: { u: 'foe', t: NOW - 5 } }, false); assert.equal(X.warNotice(), '<i>none</i>'); assert.deepEqual(all(P.box.NOTIF_SOURCES), [[NOW - 5, 'Brask & Co refused your ceasefire.']]);
  P.war({ cf: cf({ by: 'me' }) }, false); assert.deepEqual(all(P.box.NOTIF_SOURCES), [[NOW - HOUR, 'Brask & Co took your ceasefire. It holds until T+300.']]);
  P.war({ cf: cf({ nb: 'foe', nt: NOW - 60000, x0: NOW + DAY }) }, false); assert.deepEqual(all(P.box.NOTIF_SOURCES), [[NOW - HOUR, 'You agreed on a ceasefire with Brask & Co.'], [NOW - 60000, 'Brask & Co ended your ceasefire early. It holds until T+300.']]);
  assert.deepEqual(all(P.box.HAP_REGION_SOURCES).map(x => x[1]), ['Brask &amp; Co and Ardent agree on a ceasefire of one day.', 'Brask &amp; Co ends its ceasefire with Ardent early.']);
  const D = P.box.DISPATCH_SOURCES.flatMap(f => f({ from: NOW - DAY, to: NOW, reg: 'forbidden' })).filter(x => x.kick === 'Ceasefire'); assert.equal(D.length, 2); assert.match(D[0].h, /^The guns fall silent between /); assert.match(D[1].b, /ends its ceasefire with .* early\. It holds until T\+300\./); assert.equal(P.box.DISPATCH_SOURCES.flatMap(f => f({ from: NOW, to: NOW + 5 })).length, 0);
  P.clock.t = NOW + 5 * HOUR; assert.equal(all(P.box.NOTIF_SOURCES).at(-1)[1], 'The ceasefire with Brask & Co is over. You may attack each other again.');
});
test('its clock: drawn again as an offer or a ceasefire comes and as it runs out', () => {
  const P = world(); P.war({ co: co('foe') }, false); P.box.cwrTick(); const n = P.drawn; P.box.cwrTick(); assert.equal(P.drawn, n, 'nothing new'); assert.ok(P.timers.some(t => t.ms === 3 * HOUR + 300)); P.war({ cf: cf() }, false); P.box.cwrTick(); assert.ok(P.drawn > n);
  const t = P.timers.filter(x => x.ms === 5 * HOUR + 300).at(-1), d = P.drawn; P.clock.t = NOW + 5 * HOUR + 300; t.f(); assert.ok(P.drawn > d);
});
test('dark: nothing drawn, said, held up or sent where Citadel Ares 1 is off; with its lever closed the server’s ceasefire still counts', async () => {
  let P = world({ on: false, answer: async () => ({}) }), X = P.XC; P.war({ cf: cf(), co: co('foe') }, false); assert.equal(html(P), BOX); assert.equal(X.wrAttackWhy(P.foe), ''); assert.equal(X.warNotice(), '<i>none</i>'); assert.equal(P.box.NOTIF_SOURCES.concat(P.box.HAP_REGION_SOURCES).flatMap(f => f(P.S.nation, NOW)).length, 0); await press(P, 'take'); assert.deepEqual(P.asked, []); assert.ok(X.npcCounter(P.T, 1, NOW));
  P = world({ lever: false, answer: async () => ({}) }); X = P.XC; P.war({ cf: cf() }); assert.match(X.wrAttackWhy(P.foe), /^A ceasefire holds/); await press(P, 'end'); assert.deepEqual(P.asked, []);
  /* and offered nowhere while a number is not set */
  P = world(); const cfg = P.box.caCfg; P.box.caCfg = k => (k === 'cease.max' ? null : cfg(k)); P.war(); assert.doesNotMatch(html(P), /data-ccf/); assert.equal(P.XC.ccfSpans(), null);
});
