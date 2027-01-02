// The page of a war and its end (#844; docs/ca-wars.md): game/parts/js/2026-12-24-ca-wars.js and game/lazy/cawar.js on the
// stand-ins of test/ca-casus-page.mjs, with the game's own pairWar. These tests check:
//   - the war box: the score, the demanded land, when the war ends and by which rule, for both sides;
//   - the peace of the server counts at once, on every page, and is written into the nation's own record once;
//   - the truce: as long as the server's, and the same after any other peace between two players;
//   - the demands accepted in the war: what is left of them, line by line, then one press;
//   - the peace card once a device, the notices, the news, the history and the Dispatch;
//   - dark: nothing at all where Citadel Ares 1 is off.
// The rules and the server: test/ca-wars.test.mjs; in a browser: test/ca-casus-e2e.mjs.
//   node --test test/ca-wars-page.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as C from '../functions/ca-casus-core.js';
import * as W from '../functions/ca-war-core.js';
import * as D from '../functions/ca-war-due.js';
import { regionMs } from '../functions/forbidden.js';
import { at, page, settle } from './ca-casus-page.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const J = x => JSON.parse(JSON.stringify(x));
const HOUR = 3600000, DAY = 24 * HOUR, NOW = 1_800_000_000_000, ID = 'cbAAAAAAAAAA', fr = ms => regionMs('forbidden', ms), min = ms => Math.round(ms / 60000);
const H1 = at(2, 8), H2 = at(2, 9), atWar = () => ({ wars: { foe: { t: NOW } } });
/* at war, declared by this nation; mine: it is the one that demands. the box of the other nation, tags away */
const world = (o = {}) => page({ nation: { ...atWar(), ...(o.rec || {}) }, h: o.h ?? '<div class="war-box"><p class="war-k">At war since day 0 (today)</p><p>You declared this war.</p></div>', stock: { food: 1000 }, ...o });
const text = h => h.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').replace(/ ,/g, ',').trim();
const box = P => text(P.XW.warControls(P.foe));

test('the war box: the score, who holds the land, and when the war ends, for both sides', () => {
  let P = world(); P.war(); let h = P.XW.warControls(P.foe);
  assert.match(h, /class="cwr" data-ca="ca1"/); assert.match(h, /aria-label="War score: even, out of 100"><i class="up" style="width:0%"/); assert.match(h, /data-cas="show" data-c="40"/); assert.doesNotMatch(h, /data-cas="give"/, 'nothing to accept for who demands');
  assert.match(text(h), /At war since day 0 \(today\) You Even Brask &amp; Co You hold none of the 2 hexes you demand\. Show them on the map No battle has been decided yet\. Win a battle within 2520 min, before T\+2520, or the war ends with your demands unmet\. Hold all the land you demand for 6 hours, and your demands are met\. At the latest it ends T\+7560\. Offer a ceasefire… You declared this war\./);
  const won = { wa: 3, wd: 1, hx: { [H1]: { u: 'me', t: NOW + 60000 } }, lb: NOW + 60000 };
  P.war(won); assert.match(box(P), /You 50 in your favour Brask &amp; Co You hold 1 of the 2 hexes you demand\. Show them on the map You have won 3 battles, Brask &amp; Co one battle\./); assert.match(P.XW.warControls(P.foe), /data-c="41"/, 'the one it does not hold yet');
  P.war({ ...won, hx: { [H1]: { u: 'me', t: NOW + 60000 }, [H2]: { u: 'me', t: NOW + 120000 } } }); assert.match(box(P), /80 in your favour .*You hold all the land you demand\. Hold it for another 362 min, until T\+362, and the war ends with your demands met\. At the latest it ends/);
  /* the same war, seen by the side the demands are made of */
  P = world(); P.war({ ...won, hx: { [H1]: { u: 'foe', t: NOW + 60000 }, [H2]: { u: 'foe', t: NOW + 120000 } } }, false); h = P.XW.warControls(P.foe); assert.match(h, /<i class="down" style="width:40%"/);
  assert.match(text(h), /You 80 against you Brask &amp; Co Brask &amp; Co holds 2 of the 2 hexes it demands of you\. .*You have won one battle, Brask &amp; Co 3 battles\. Brask &amp; Co holds all the land it demands\. Take a hex of it back within 362 min, before T\+362, or the war ends and it keeps that land\./);
  P.war({}, false); assert.match(box(P), /If Brask &amp; Co wins no battle against you within 2520 min, before T\+2520, the war ends and its demands fall\. Its demands are met once it has held all that land for 6 hours\./);
  P.war({ lb: NOW + 18 * DAY / 4 }); assert.match(box(P), /The war ends in 7560 min, on T\+7560: no war lasts longer than 5\.3 days\. Each side then keeps the land it holds\./);
  P.clock.t = NOW + fr(21 * DAY); assert.match(box(P), /The war is over\. The peace is being sealed\./);
  /* no land in it, or no demands at all */
  P = world(); P.war({ m: [{ k: 'sorry' }], hex: [] }); assert.match(box(P), /You demand that Brask &amp; Co apologise in public\. No battle/); P.war({ m: [], hex: [], nd: true }); assert.match(box(P), /You began this war without a casus belli, so you demand nothing\. No battle .* Win a battle within 2520 min, before T\+2520, or the war ends with nothing gained\. At the latest it ends/);
  /* one joined beside an ally (#850) demands nothing either, and is not one without a cause */
  for (const [mine, re] of [[true, /You joined this war beside Dorne, and demand nothing\./], [false, /Brask &amp; Co joined this war beside Dorne, and demands nothing\./]]) { P = world(); P.war({ m: [], hex: [], al: 'dorne', aln: 'Dorne' }, mine); assert.match(box(P), re); assert.doesNotMatch(box(P), /without a casus belli/); }
  P = world(); P.war({ m: [], hex: [], nd: true }, false); assert.match(box(P), /Brask &amp; Co began this war without a casus belli, and demands nothing\. .* If Brask &amp; Co wins no battle against you within 2520 min, before T\+2520, the war ends with nothing gained\./); assert.doesNotMatch(P.XW.warControls(P.foe), /data-cas="give"/, 'there is nothing to accept'); P = world();
  P.war({ m: [{ k: 'hex', c: [H1] }], hex: [H1] }); assert.match(box(P), /You do not hold the hex you demand yet\. Show it on the map/);
});

test('its clock asks the server to seal a war that has run its course, once in 30 seconds', async () => {
  const P = world(); const w = P.war(); P.clock.t = w.x - 5000; P.XW.cwrTick(); assert.equal(P.timers.at(-1).ms, 5300); P.clock.t = w.x + 1; P.timers.at(-1).f(); await settle(); assert.equal(P.resolves, 1); P.XW.cwrTick(); await settle(); assert.equal(P.resolves, 1); P.clock.t += 30000; P.XW.cwrTick(); await settle(); assert.equal(P.resolves, 2);
});

test('the server’s peace: over from its moment for every page, and written into the record once', () => {
  const P = world(), t = NOW + HOUR; assert.equal(P.XW.pairWar('me', 'foe').war, true); P.clock.t = t + 5000; const w = P.war({ st: 'peace', pc: { t, w: 'idle' }, tu: t + fr(30 * DAY) });
  assert.deepEqual(J(P.XW.pairWar('me', 'foe')), { war: false, peaceAt: t, truceUntil: w.tu, srv: 'idle' }); assert.equal(P.XW.pairWar('foe', 'me').war, false);
  P.XW.cwrTake(); assert.equal(P.saved.length, 1); const n = P.saved[0]; assert.deepEqual([n.peace, n.joy, n.log], [{ foe: t }, 2, [{ t, k: 'warend', a: 'foe', b: 'Brask & Co', fx: 'idle' }]]);
  P.clock.t += 60000; P.XW.cwrTake(); assert.equal(P.saved.length, 1, 'once'); assert.equal(P.box.logLine(n.log[0], n), 'The war with Brask & Co is over: peace with no gains.'); assert.equal(P.box.logLine({ k: 'war' }), 'log war');
  assert.deepEqual([P.XW.pairWar('me', 'foe').war, P.XW.pairWar('me', 'foe').truceUntil], [false, w.tu], 'and the truce is the server’s once both records say so too');
  P.S.nation = { ...P.S.nation, wars: {} }; assert.deepEqual([P.XW.pairWar('me', 'foe').truceUntil, P.XW.pairWar('me', 'foe').peaceAt], [w.tu, t], 'and when a war refused under it was taken out of the record');
  /* a war declared since is a war, and its truce fell with land that was not handed over */
  P.S.nation = { ...P.S.nation, wars: { foe: { t: t + 5 } } }; assert.equal(P.XW.pairWar('me', 'foe').war, true); P.XW.cwrTake(); assert.equal(P.saved.length, 1);
  /* never from a record the server has not given yet, in a tab at rest, or for a nation founded again since */
  for (const f of [Q => { Q.S.ownIn = false; }, Q => { Q.box.tabPassive = true; }, Q => { Q.box.OBS = {}; }, Q => { Q.S.nation.founded = NOW + 5; }, Q => { Q.S.nation.surr = { foe: t - 5 }; }, Q => { Q.S.nation.peace = { foe: t - 5 }; }, Q => { Q.S.nation.wars = {}; }]) { const Q = world(); Q.clock.t = t + 5000; Q.war({ st: 'peace', pc: { t, w: 'idle' }, tu: w.tu }); f(Q); Q.XW.cwrTake(); assert.equal(Q.saved.length, 0, f.toString()); }
  /* the other side declared it: only its record knows */
  const Q = page({ theirs: { wars: { me: { t: NOW } } } }); Q.clock.t = t + 5000; Q.war({ st: 'peace', pc: { t, w: 'max' }, tu: w.tu }, false); Q.XW.cwrTake(); assert.deepEqual(Q.saved[0].peace, { foe: t });
});

test('the truce: war.truce days after any peace between two players, the game’s own with a computer nation or where it is dark', () => {
  const both = { nation: { ...atWar(), peace: { foe: NOW + 5 } }, theirs: { peace: { me: NOW + 9 } } }, until = o => page({ ...both, ...o }).XW.pairWar('me', 'foe').truceUntil;
  assert.equal(until(), NOW + 9 + fr(30 * DAY)); assert.equal(until({ on: false }), NOW + 9 + 72 * HOUR); assert.equal(until({ lever: false }), NOW + 9 + 72 * HOUR);
  assert.equal(page({ nation: atWar(), theirs: { surr: { me: NOW + 9 } } }).XW.pairWar('me', 'foe').truceUntil, NOW + 9 + fr(30 * DAY)); assert.equal(page({ nation: atWar(), theirs: { surr: { me: NOW + 9 } }, on: false }).XW.pairWar('me', 'foe').truceUntil, NOW + 9 + 14 * DAY);
  const N = page({ npc: true }); assert.deepEqual([N.XW.truceMs('me', 'npc-forbidden-x'), N.XW.truceMs('me', 'npc-forbidden-x', true)], [72 * HOUR, 14 * DAY]);
  /* the war box under it */
  const P = world({ h: '<div class="war-box calm"><p>A truce holds until T+5.</p></div>' }), t = NOW - HOUR; P.S.nation.wars.foe.t = t - DAY; P.war({ st: 'peace', pc: { t, w: 'held' }, tu: t + DAY }); assert.equal(box(P), 'Demands met You held all the land you demanded for 6 hours. Your demands are met, and the land is yours. A truce holds until T+5.');
});

test('the demands accepted in the war: what is left of them line by line, then one press ends it', async () => {
  let P; P = world({ answer: q => ({ ok: true, casus: { ...P.box.CCB.in.get(ID), id: ID, st: 'gave', a: NOW + fr(30 * DAY), g: { war: true, hd: [41], m: P.war({}, false).m, at: P.clock.t, l: 'x' } } }) });
  P.T.owner[H1] = 0; P.T.owner[H2] = 1; const m = [{ k: 'hex', c: [H1, H2] }, { k: 'pay', n: 25 }]; P.put({ st: 'war', m, wt: NOW, wb: 'foe' }, false); P.war({ m, hx: { [H2]: { u: 'foe', t: NOW + 5 } }, wa: 1 }, false);
  assert.match(P.XW.warControls(P.foe), /data-cas="give" data-id="cbAAAAAAAAAA">Accept the demands…</); P.press('give', { id: ID }); const h = P.dlg().innerHTML;
  for (const r of [/Accept the demands of Brask &amp; Co<\/h2>/, /You do all that Brask &amp; Co demands, and the war is over at once:/, /Brask &amp; Co keeps the hex of them it has taken already\./, /1 hex at 40 goes to Brask &amp; Co\./, /You pay 250 food in reparations/, /A truce holds between you until T\+10800\. Until then neither of you can send the other a casus belli or begin a war\./, /data-cas="giveNow">Accept the demands</]) assert.match(h, r);
  assert.doesNotMatch(h, /counter-offer|there is no war|Neither of you/); P.press('giveNow'); await settle(); assert.deepEqual(P.asked, [{ op: 'caCasusAns', id: ID, a: 'give', cv: 7 }]); assert.equal(P.toasts.at(-1), 'You accepted the demands of Brask & Co. The war is over.');
  assert.match(text(P.X.warControls(P.foe)), /Demands accepted You accepted the demands of Brask &amp; Co, and the war is over\. The land is being handed over\. 1 hex at 40 goes to Brask &amp; Co\./);
  P.war({ st: 'peace', pc: { t: P.clock.t, w: 'give' }, tu: P.clock.t + DAY }, false); assert.equal((text(P.X.warControls(P.foe)).match(/Demands accepted/g) || []).length, 1, 'told once');
  /* its own days over long before the war is: the war knows what it demanded; one broken before cannot be accepted again; nor what is lost to a third */
  P = world(); P.war({}, false); P.T.owner[H1] = P.T.owner[H2] = 0; P.press('give', { id: ID }); assert.match(P.dlg().innerHTML, /2 hexes at 40 go to Brask &amp; Co/); P.press('close'); P.T.owner[H2] = 1; P.press('give', { id: ID }); assert.match(P.dlg().innerHTML, /You no longer hold everything they demand, so you cannot accept it now\.[\s\S]*data-cas="giveNow" disabled/); P.press('close');
  P.war({ ba: true }, false); assert.doesNotMatch(P.XW.warControls(P.foe), /data-cas="give"/); P.press('give', { id: ID }); assert.match(P.dlg().innerHTML, new RegExp(C.CAS_WHY.ca_cas_broke.slice(0, 20)));
  /* the pop-up of a war that came while the player was away has it too */
  P = world(); P.put({ st: 'war', wt: NOW, wb: 'foe', nw: true }, false); P.war({}, false); P.pop(); assert.match(text(P.dlg().innerHTML), /is at war with you.*Accept the demands… Do all that it demands, and the war is over at once\. Offer peace…/);
});

test('the peace card: once a device, for what the server ended or the other side accepted; told in the words of each side', () => {
  const t = NOW - HOUR, tu = t + fr(30 * DAY), card = (w, mine = true, more = {}) => { const P = world(); P.war({ st: 'peace', pc: { t, w }, tu, ...more }, mine); P.seal(); return P; };
  let P = card('held', true, { wa: 4, wd: 1, hx: { [H1]: { u: 'me', t }, [H2]: { u: 'me', t } } }); const h = text(P.dlg().innerHTML);
  assert.match(h, /^Sealed peace Your demands are met Ardent and Brask &amp; Co Demands met You held all the land you demanded for 6 hours\. .* Began day 0 Ended day 0 Battles won You 4, Brask &amp; Co 1 Demanded land held 2 of 2 hexes A truce holds until T\+10740\. Until then neither of you can send the other a casus belli or begin a war\. The peace is sealed in the ledgers of both armies\. Close Write to them$/);
  P.press('close'); assert.equal(P.dlg(), null); P.seal(); assert.equal(P.dlg(), null, 'once'); assert.equal(P.saved.length, 0, 'its war began after that peace: nothing to write down');
  assert.match(text(card('held', false).dlg().innerHTML), /The war with Brask &amp; Co is over .* Brask &amp; Co held all the land it demanded for 6 hours/); assert.match(text(card('idle', false).dlg().innerHTML), /You held out against Brask &amp; Co .* Peace with no gains Brask &amp; Co won no battle against you for 42 hours\./); assert.match(text(card('max').dlg().innerHTML), /The war lasted 5\.3 days, the longest a war can\./);
  assert.match(text(card('give').dlg().innerHTML), /Brask &amp; Co accepts your demands/); for (const [w, mine] of [['give', false], ['terms', true], ['surr', false]]) assert.equal(card(w, mine).dlg(), null, w);
  assert.equal(card('idle', true, { pc: { t: NOW - 15 * DAY, w: 'idle' } }).dlg(), null, 'not a fortnight later'); const Q = world(); Q.put({}, false); Q.war({ st: 'peace', pc: { t, w: 'idle' }, tu }); Q.pop(); const up = Q.dlg(); assert.ok(up); Q.seal(); assert.equal(Q.dlg(), up, 'never over another');
});

test('the notices, the news and the Dispatch: a war’s end told once, in the right words', () => {
  const t = NOW - HOUR, tu = t + fr(30 * DAY), notes = (more, mine = true) => { const P = world(); P.war(more, mine); return P.box.NOTIF_SOURCES.flatMap(f => f(P.S.nation, NOW)).map(x => x.txt); }, over = (w, mine) => notes({ st: 'peace', pc: { t, w }, tu }, mine);
  const all = { hx: { [H1]: { u: 'me', t }, [H2]: { u: 'me', t } } }; assert.deepEqual(notes({ ...all, at: t, lb: t }), ['You hold all the land you demand of Brask & Co. Hold it until T+300, and the war ends with your demands met.']); assert.deepEqual(notes({}), []);
  assert.deepEqual(notes({ at: t, lb: t, hx: { [H1]: { u: 'foe', t }, [H2]: { u: 'foe', t } } }, false), ['Brask & Co holds all the land it demands of you. Take a hex of it back before T+300, or the war ends and it keeps that land.']);
  assert.deepEqual([over('held'), over('idle'), over('idle', false), over('max'), over('give'), over('give', false), over('terms')], [['The war with Brask & Co is over: your demands are met. A truce holds until T+10740.'], ['The war with Brask & Co is over: your army won no battle for 42 hours, and your demands fall. A truce holds until T+10740.'], ['The war with Brask & Co is over: it won no battle for 42 hours, and its demands fall. A truce holds until T+10740.'], ['The war with Brask & Co is over after 5.3 days, the longest a war can last. A truce holds until T+10740.'], ['Brask & Co accepts your demands. The war is over. A truce holds until T+10740.'], [], []]);
  /* a settlement that ended a war is told as the end of that war, not as a war that never was */
  const P = world(); P.put({ st: 'gave', g: { m: [{ k: 'sorry' }], at: t, ok: t, war: true } }); P.war({ st: 'peace', pc: { t, w: 'give' }, tu }); const news = P.box.HAP_REGION_SOURCES.flatMap(f => f()).map(x => x.txt), D2 = P.box.DISPATCH_SOURCES.flatMap(f => f({ from: NOW - DAY, to: NOW + DAY }));
  assert.deepEqual(news.filter(x => /war/.test(x)), ['Brask &amp; Co accepts the demands of Ardent, and apologises to it in public. The war between them is over.']); assert.deepEqual(J(D2.filter(x => x.kick !== 'Ultimatum').map(x => [x.kick, x.h, x.b])), [['Peace', 'Brask & Co accepts the demands of Ardent', 'Brask & Co accepts the demands of Ardent, and apologises to it in public. The war between them is over. “We regret the offence we gave Ardent, and we say so in public,” said the government of Brask & Co. They fought no battle. A truce holds until T+10740.']]);
  assert.equal(P.box.NOTIF_SOURCES.flatMap(f => f(P.S.nation, NOW)).filter(x => /There is no war/.test(x.txt)).length, 0); P.pop(); assert.equal(P.dlg(), null, 'one card for it, not two'); P.seal(); assert.match(text(P.dlg().innerHTML), /Brask &amp; Co accepts your demands .* The region’s news carries the apology of Brask &amp; Co\./);
});

test('followed: the region’s wars and this nation’s own, by three queries the rules let through', () => {
  const P = world(), asked = []; let subs = 0; const q = l => ({ where: (k, o, v) => q([...l, [k, o, v]]), limit: () => q(l), as: n => q([...l, n]), onSnapshot: f => { asked.push(l); subs++; P.subs[l.at(-1)] = f; return () => { subs--; }; } });
  P.S.db = { collection: c => q([c]) }; P.box.shell(); const mine = asked.filter(l => l[0] === 'caWars').map(l => l.slice(1)); assert.deepEqual(J(mine), [[['reg', '==', 'forbidden'], ['live', '==', true], 'ca.wars'], [['a', '==', 'me'], ['open', '==', true], 'ca.wars-a'], [['d', '==', 'me'], ['open', '==', true], 'ca.wars-d']]);
  const w = P.war(); P.box.CWR.a.clear(); P.box.CWR.live.clear(); P.subs['ca.wars-a']({ docs: [{ id: w.p, data: () => w }, { id: 'x~y', data: () => ({ ...w, reg: 'meridian' }) }] }); assert.deepEqual([...P.box.CWR.a.keys()], [w.p]); assert.ok(P.drawn > 0); P.box.shell(); assert.equal(asked.length, 6, 'once');
  P.S.uid = 'other'; P.box.shell(); assert.equal(P.box.CWR.a.size, 0);
});

test('dark: where Citadel Ares 1 is off nothing is followed, drawn or changed; the names are the server’s', () => {
  const P = world({ on: false }); P.war(); P.S.db = { collection: () => { throw new Error('read'); } }; assert.equal(P.box.shell(), ''); assert.equal(P.XW.warControls(P.foe), '<div class="war-box"><p class="war-k">At war since day 0 (today)</p><p>You declared this war.</p></div>');
  P.war({ st: 'peace', pc: { t: NOW + 5, w: 'idle' }, tu: NOW + DAY }); P.clock.t = NOW + 60000; assert.equal(P.XW.pairWar('me', 'foe').war, true); P.XW.cwrTake(); P.seal(); assert.deepEqual([P.saved, P.dlg(), P.box.NOTIF_SOURCES.flatMap(f => f(P.S.nation, NOW)), P.box.HAP_REGION_SOURCES.flatMap(f => f())], [[], null, [], []]);
  assert.deepEqual(J(world().XW.CWR_ENDS), Object.fromEntries(Object.entries(W.WAR_ENDS).map(([k, e]) => [k, e.n]))); for (const ms of [HOUR, fr(DAY), DAY, fr(7 * DAY), fr(21 * DAY), 30 * DAY]) assert.equal(P.XW.cwrSpan(ms), D.spanWord(ms));
  /* the outermost elements carry the switch */
  assert.match(read('game/lazy/cawar.js'), /class="cwr" data-ca="ca1"/); assert.match(read('game/lazy/cacasus.js'), /o\.dataset\.ca = 'ca1'/);
});
