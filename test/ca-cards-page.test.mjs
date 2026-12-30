// The page of the deal cards (#848; docs/ca-cards.md): game/parts/js/2027-01-03-ca-cards.js and game/lazy/cacards.js on the stand-ins
// of test/ca-casus-page.mjs. These tests check:
//   - the page and the server judge the same: when an offer of peace stands, what asks for land, and what it does to the war;
//   - peace in a war the server keeps goes through the server: offered, changed, taken back, refused and taken, with one press, or
//     by the form where land is at stake; every other peace as before;
//   - the form: what is ticked is what is sent, what it says will happen, its limits, and what a refusal of the server's says;
//   - an offer that asks for land of this nation is read before it is taken;
//   - the first page, the bell, the history, the goodwill and the card once it is sealed;
//   - the land: a peace's deal passes the page's own limits, and all of it is written down;
//   - the demands and a counter-offer refused; the mute, which only the defender has;
//   - dark: nothing at all while the part is off, and nothing sent while its lever is shut.
// The cards in the channel: test/ca-channel-page.test.mjs; the server: test/ca-cards.test.mjs; in a browser: test/ca-channel-e2e.mjs.
//   node --test test/ca-cards-page.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as R from '../functions/ca-peace-core.js';
import { regionMs } from '../functions/forbidden.js';
import { at, page, settle } from './ca-casus-page.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const J = x => JSON.parse(JSON.stringify(x));
const HOUR = 3600000, DAY = 24 * HOUR, NOW = 1_800_000_000_000, ID = 'cbAAAAAAAAAA', ASK = regionMs('forbidden', R.PEACE_ASK * HOUR), min = ms => Math.round(ms / 60000);
const MINE = at(5, 10), MINE2 = at(5, 11), THEIRS = at(5, 2); /* two hexes of theirs that this nation holds, and one of its own that they hold */
const text = h => h.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim();
const BOX = '<div class="war-box"><p class="war-k">At war since day 0 (today)</p><p>You declared this war.</p></div>';
/* the war, with an offer in it; land: who holds what of the other's */
const world = (o = {}) => { const foe = o.npc ? 'npc-forbidden-x' : 'foe', P = page({ nation: { wars: { [foe]: { t: NOW - 2 * DAY } }, ...(o.rec || {}) }, h: BOX, ...o }); P.id = foe;
  if (o.land) { P.T.owner[MINE] = P.T.owner[MINE2] = 0; P.T.owner[THEIRS] = 1; P.occ = { [MINE]: foe, [MINE2]: foe, [THEIRS]: 'me' }; } P.w = P.war(o.war || {}); return P; };
const po = (u, more = {}) => ({ po: { u, at: NOW - HOUR, ...more } }), ask = (u, more = {}) => po(u, { k: u === 'me' ? [THEIRS] : [MINE, MINE2], x: NOW + 5 * HOUR, ...more });
const buttons = P => [...P.XP.peaceButtons(P.foe, {}).matchAll(/data-(act|pce)="([\w-]+)"[^>]*>([^<]+)</g)].map(m => [m[1] + ':' + m[2], m[3]]);
/* a press on one of the part's buttons; a box ticked; what the page's own field holds */
const press = async (P, k, more = {}) => { const b = { dataset: { pce: k, id: P.id, ...more }, disabled: false, textContent: k }; b.closest = q => (q === '[data-pce]' ? b : null); P.fire('click', b); await settle(); return b; };
const tick = (P, k, on) => { const b = { dataset: { pceOn: k }, checked: on }; b.closest = () => null; P.fire('change', b); };
/* the form's own fields, kept, as the page would */
const fields = P => { const F = {}, get = P.box.document.getElementById; P.box.document.getElementById = i => (/^pce-/.test(i) && P.dlg() ? (F[i] = F[i] || { hidden: true, disabled: false }) : get(i)); return F; };
/* the server: it takes the act as it is asked for */
const srv = P => async q => { const W = P.w, by = { ok: true }; if (q.op !== 'caPeace') throw new Error(q.op); const t = P.clock.t;
  if (q.a === 'offer') P.w = { ...W, po: { u: 'me', at: t, ...(q.g.length ? { g: q.g } : {}), ...(q.k.length ? { k: q.k, x: t + ASK } : {}) } };
  else if (q.a === 'take') { const { po: o, ...w } = W; P.w = { ...w, st: 'peace', tu: t + 30 * DAY, pc: { t, w: 'terms', ...R.peaceFrom(o, 'me', 'x_y') } }; }
  else P.w = R.peaceOff(W, 'me', t);
  return { ...by, war: P.w }; };
const live = (o = {}) => { const P = world({ ...o, answer: q => (o.why ? Promise.reject(o.why()) : P.srv(q)) }); P.srv = srv(P); return P; };

test('the page judges as the server does: when an offer stands, what asks for land, and what it does to the war', () => {
  const src = read('game/parts/js/2027-01-03-ca-cards.js'); assert.match(src, new RegExp(`const PCE_ASK=${R.PEACE_ASK},PCE_MAX=${R.PEACE_HEX_MAX};`)); assert.match(read('functions/ca-peace.js'), /regionMs\(reg, PEACE_ASK \* 3600000\)/);
  const P = world(), X = P.XP; for (const more of [{}, po('me'), po('foe'), po('me', { at: NOW - DAY }), po('me', { at: NOW - DAY + 1 }), po('me', { g: [MINE] }), ask('me'), ask('foe', { x: NOW }), ask('foe', { x: NOW + 1, g: [3] }), { ...po('me'), st: 'peace' }, { ...po('me'), x: NOW }]) {
    const W = { ...P.w, ...more }, s = JSON.stringify(more); assert.deepEqual(J(X.pceOffer(W, NOW)), J(R.peaceOffer(W, NOW, DAY)), s); assert.equal(X.pceAsks(W.po), !!R.peaceAsks(W.po), s);
    if (W.st !== 'war' || W.x <= NOW) continue; P.war(more); const w = P.XP.pairWar('me', 'foe'), r = R.peaceStands(W, 'me', {}, 'foe', {}), lay = W.po && !R.peaceAsks(W.po) && NOW < W.po.at + DAY;
    assert.deepEqual([w.war, !!w.offA, !!w.offB], [!(W.po && !R.peaceAsks(W.po) && NOW >= W.po.at + DAY), !!(lay && r.mine.peace), !!(lay && r.them.peace)], s); }
  /* it takes effect by itself, for every page at that moment, and from the other side too */
  P.war(po('foe')); let w = P.XP.pairWar('foe', 'me'); assert.deepEqual([w.offA, w.offB, w.ends], [true, false, NOW - HOUR + DAY]); P.clock.t = NOW + 23 * HOUR; w = P.XP.pairWar('me', 'foe'); assert.deepEqual([w.war, w.peaceAt, w.auto], [false, NOW - HOUR + DAY, 'foe']); assert.ok(w.truceUntil > w.peaceAt);
  /* a computer nation's waits */
  const N = world({ npc: true, war: po('npc-forbidden-x', { at: NOW - 1.9 * DAY }) }); w = N.XP.pairWar('me', N.id); assert.deepEqual([w.war, w.offB], [true, true]);
});

test('peace with no land at stake: one press offers it, takes it, refuses it or takes it back', async () => {
  let P = live(); assert.deepEqual(buttons(P), [['act:peace', 'Offer peace']]); await P.XP.offerPeace('foe', 'keep');
  assert.deepEqual(P.asked, [{ op: 'caPeace', d: 'foe', a: 'offer', g: [], k: [], cv: 7 }]); assert.equal(P.toasts.at(-1), `Your offer of peace is with Brask & Co. Left unanswered, it takes effect at T+${min(DAY)}.`); assert.equal(P.old, undefined, 'and nothing in the records');
  assert.deepEqual(buttons(P), [['act:peace-withdraw', 'Take the offer back']]); assert.equal(P.XP.pairWar('me', 'foe').offA, true); await P.XP.withdrawPeace('foe'); assert.deepEqual(P.asked.at(-1), { op: 'caPeace', d: 'foe', a: 'off', t: NOW }); assert.equal(P.toasts.at(-1), 'You took your offer of peace back. Your army may attack again.'); assert.deepEqual(buttons(P), [['act:peace', 'Offer peace']]);
  P = live({ war: po('foe') }); assert.deepEqual(buttons(P), [['act:peace', 'Accept peace'], ['pce:off', 'Refuse']]); await press(P, 'off'); assert.deepEqual(P.asked, [{ op: 'caPeace', d: 'foe', a: 'off', t: NOW - HOUR }]); assert.equal(P.toasts.at(-1), 'You refused the peace of Brask & Co.');
  P = live({ war: po('foe') }); await P.XP.offerPeace('foe', 'keep'); assert.deepEqual(P.asked, [{ op: 'caPeace', d: 'foe', a: 'take', t: NOW - HOUR }]); assert.equal(P.toasts.at(-1), `Peace with Brask & Co. A truce holds until T+${min(30 * DAY)}.`); assert.equal(P.XP.pairWar('me', 'foe').war, false);
  assert.deepEqual(P.saved.at(-1).log[0], { t: NOW, k: 'peace', a: 'foe', b: 'Brask & Co', fx: 'keep' }); assert.equal(P.saved.at(-1).gw, undefined);
  /* two presses at once, and what the server says */
  P = live(); await Promise.all([P.XP.offerPeace('foe', 'keep'), P.XP.offerPeace('foe', 'keep')]); assert.equal(P.asked.length, 1);
  P = live({ why: () => Object.assign(new Error('You sent that nation three offers in the last hour.'), { code: 'resource-exhausted', details: { code: 'ca_pc_many', until: NOW + 9 * 60000 } }) }); await P.XP.offerPeace('foe', 'keep'); assert.equal(P.toasts.at(-1), 'You sent that nation three offers in the last hour. You can send the next one T+9.'); assert.equal(P.XP.PCE.busy, '');
  P = live({ why: () => Object.assign(new Error('internal'), { code: 'internal' }) }); await P.XP.offerPeace('foe', 'keep'); assert.match(P.toasts.at(-1), /^The server could not be reached/);
});

test('every other peace goes as it went: a war the server does not keep, an offer in the records, the lever shut, the part off', async () => {
  const old = async (P, t = 'keep') => { assert.equal(P.XP.peaceButtons(P.foe, {}), '<i>as before</i>'); await P.XP.offerPeace(P.id, t); assert.deepEqual([P.old, P.asked], [[['offer', P.id, t]], []]); await P.XP.withdrawPeace(P.id); assert.equal(P.old.length, 2); };
  await old(live({ war: { st: 'peace', pc: { t: NOW - 5, w: 'idle' }, tu: NOW - 5 } })); await old(live({ lever: false })); await old(live({ on: false })); await old(live({ rec: { peace: { foe: NOW + 1 } } })); await old(live({ theirs: { peace: { me: NOW + 1 } } }));
  const Q = live(); Q.box.CWR.a.clear(); Q.box.CWR.live.clear(); await old(Q); const E = live({ lever: false }); await press(E, 'ask'); assert.equal(E.dlg(), null);
  /* an own offer in both: the server's is the one taken back */
  const B = live({ rec: { peace: { foe: NOW + 1 } }, war: po('me') }); await B.XP.withdrawPeace('foe'); assert.equal(B.asked[0].a, 'off');
});

test('the form: what is ticked is sent, with what will happen; nothing asked for, the army holds its fire', async () => {
  const P = live({ land: true }), F = fields(P); assert.deepEqual(buttons(P), [['pce:ask', 'Offer peace…']]); await press(P, 'ask'); const h = P.dlg().innerHTML, t = text(h);
  assert.match(t, /^War office Offer Brask &amp; Co peace Taken, the war is over at once, and a truce holds for 7\.5 days\. Each side keeps the land it holds, but for what you agree on here\./); assert.match(t, /You withdraw from 2 hexes of their land .* They withdraw from one hex of yours They have to agree to that\./); assert.doesNotMatch(h, / checked/); assert.match(h, new RegExp(`data-cas="show" data-c="${MINE}"`));
  assert.match(t, new RegExp(`Each side keeps the land it holds\\. Your army holds its fire while the offer stands\\. If Brask &amp; Co does not answer, the peace takes effect by itself in ${min(DAY)} min\\.`));
  tick(P, 'g', true); assert.match(F['pce-sum'].innerHTML, /^You hand over 2 hexes: your games do that by themselves, within three days\. Not done in time, the truce is over\. Your army holds its fire/);
  tick(P, 'k', true); assert.match(F['pce-sum'].innerHTML, new RegExp(`^You hand over 2 hexes, and Brask &amp; Co hands you one hex: .* Brask &amp; Co can take it until T\\+${min(ASK)}\\. Until then the war goes on, for your army too\\.$`));
  await press(P, 'go-offer'); assert.deepEqual(P.asked, [{ op: 'caPeace', d: 'foe', a: 'offer', g: [MINE, MINE2], k: [THEIRS], cv: 7 }]); assert.equal(P.dlg(), null); assert.equal(P.toasts.at(-1), `Your offer of peace is with Brask & Co. It can take it until T+${min(ASK)}.`);
  assert.equal(P.XP.pairWar('me', 'foe').offA, false, 'it asks for land: the war goes on'); assert.deepEqual(buttons(P), [['act:peace-withdraw', 'Take the offer back'], ['pce:ask', 'Change it…']]);
  await press(P, 'ask'); assert.match(text(P.dlg().innerHTML), /It takes the place of the offer you made\./); await press(P, 'go-offer'); assert.deepEqual([P.asked.at(-1).g, P.asked.at(-1).k], [[], []], 'the boxes begin empty again');
  /* the old button's own words for giving land back still do that */
  const O = live({ land: true }); await O.XP.offerPeace('foe', 'return'); assert.deepEqual([O.asked[0].g, O.asked[0].k], [[MINE, MINE2], []]);
  /* refused by the server: said in the form, which stays */
  const R2 = live({ land: true, why: () => Object.assign(new Error('Some of that land is promised in another deal.'), { code: 'failed-precondition' }) }), G = fields(R2); await press(R2, 'ask'); const b = await press(R2, 'go-offer'); assert.ok(R2.dlg()); assert.deepEqual([G['pce-err'].hidden, G['pce-err'].textContent, b.disabled, b.textContent], [false, 'Some of that land is promised in another deal.', false, 'go-offer']);
  /* the war ended while it stood open */
  const Z = live({ land: true }), ZF = fields(Z); await press(Z, 'ask'); Z.war({ st: 'peace', pc: { t: NOW, w: 'max' }, tu: NOW + DAY }); await press(Z, 'go-offer'); assert.deepEqual([Z.asked, ZF['pce-err'].textContent], [[], 'The two of you are not at war any more.']);
  /* more than one offer can hold */
  const M = live({ land: true }); for (let i = 0; i < 401; i++) M.occ = { ...M.occ }; const many = Array.from({ length: 401 }, (_, i) => i); M.box.occupiedFrom = (t, a) => (a === 0 ? many : []); vm.runInContext('occupiedFrom=this.occupiedFrom', M.box); const MF = fields(M); await press(M, 'ask'); tick(M, 'g', true); assert.equal(MF['pce-sum'].innerHTML, 'One offer can move 400 hexes at the most.'); assert.equal(MF['pce-go'].disabled, true);
});

test('an offer that asks for land of this nation is read before it is taken; and another can take its place', async () => {
  const P = live({ land: true, war: ask('foe', { g: [THEIRS] }) }), F = fields(P); assert.deepEqual(buttons(P), [['act:peace', 'Accept peace…'], ['pce:off', 'Refuse'], ['pce:ask', 'Make another offer…']]);
  const top = text(P.XP.ccfBox(P.w).top); assert.match(top, /^Brask &amp; Co offers you peace You hand over 2 hexes, and Brask &amp; Co hands you one hex\. Each side keeps the rest of the land it holds\. You can take it until T\+300\. Until then the war goes on\./);
  await P.XP.offerPeace('foe', 'keep'); await settle(); assert.deepEqual(P.asked, []); assert.match(text(P.dlg().innerHTML), /^War office Make peace with Brask &amp; Co\? The war is over at once, and a truce holds for 7\.5 days\. You hand over 2 hexes\. Your game does it by itself, within three days\. .* Brask &amp; Co hands you one hex, within three days\. .* Each side keeps the rest of the land it holds\. You can take it until T\+300\. You cannot take a peace back\. Make peace Not now$/);
  await press(P, 'go-take'); assert.deepEqual(P.asked, [{ op: 'caPeace', d: 'foe', a: 'take', t: NOW - HOUR }]); assert.equal(P.dlg(), null); for (const t of P.timers) if (t.ms === 400) t.f(); assert.ok(P.steps > 0, 'the land goes at once'); assert.deepEqual([P.saved.at(-1).log[0].fx, P.saved.at(-1).gw], ['return', { foe: 8 }]);
  /* changed under the open window: what is asked now is not what was read */
  const Q = live({ land: true, war: ask('foe') }), G = fields(Q); await press(Q, 'take'); Q.w = Q.war(ask('foe', { at: NOW - 5 })); await press(Q, 'go-take'); assert.deepEqual([Q.asked, G['pce-err'].textContent], [[], 'That offer does not stand any more.']); assert.ok(F);
  /* another instead */
  const A = live({ land: true, war: ask('foe') }); await press(A, 'ask'); assert.match(text(A.dlg().innerHTML), /It takes the place of the offer Brask &amp; Co made\./); await press(A, 'go-offer'); assert.equal(A.asked[0].a, 'offer');
  /* its own that asks for land, and one that was refused */
  const O = world({ land: true, war: ask('me') }); assert.match(text(O.XP.ccfBox(O.w).top), /^You offered peace Brask &amp; Co hands you one hex\. .* Brask &amp; Co can take it until T\+300\./); O.w = O.war({ pr: { u: 'foe', t: NOW - 5, ot: NOW - 9 } }); assert.match(text(O.XP.ccfBox(O.w).top), /^Brask &amp; Co refused your offer of peace\./); O.w = O.war({ pr: { u: 'me', t: NOW - 5, ot: NOW - 9 } }); assert.doesNotMatch(O.XP.ccfBox(O.w).top, /refused your offer/);
});

test('a computer nation: it answers at once, hands over no land, and will not sign while its own is held', async () => {
  let P = live({ npc: true }); assert.deepEqual(buttons(P), [['act:peace', 'Make peace']]); P = live({ npc: true, land: true }); assert.deepEqual(buttons(P), [['pce:ask', 'Make peace…']]); const F = fields(P); await press(P, 'ask'); const h = P.dlg().innerHTML; assert.match(h, /id="pce-g" data-pce-on="g" checked/); assert.doesNotMatch(h, /id="pce-k"/); assert.match(text(h), /You hand over 2 hexes: .* Brask &amp; Co answers at once\./);
  tick(P, 'g', false); assert.equal(F['pce-sum'].innerHTML, 'Brask &amp; Co will not sign while your troops hold 2 hexes of its land.'); assert.equal(F['pce-go'].disabled, true); tick(P, 'g', true); assert.equal(F['pce-go'].disabled, false);
  await P.XP.offerPeace(P.id, 'keep'); assert.deepEqual([P.old, P.asked], [[['offer', P.id, 'keep']], []], 'the page says why, as before');
  /* the scenario's: it offers, and this nation answers */
  P = live({ npc: true, war: po('npc-forbidden-x') }); assert.deepEqual(buttons(P), [['act:peace', 'Accept peace'], ['pce:off', 'Refuse']]); await P.XP.offerPeace(P.id, 'keep'); assert.equal(P.asked[0].a, 'take');
});

test('sanctions of this nation: the pledge to lift them goes with the peace, unless it was unticked', async () => {
  const P = live(), F = fields(P); P.sanctions = true; assert.deepEqual(buttons(P), [['pce:ask', 'Offer peace…']]); await press(P, 'ask'); assert.match(P.dlg().innerHTML, /data-pce-on="sx" checked/); await press(P, 'go-offer'); assert.deepEqual(J(P.S.nation.ptsx), { foe: NOW }); assert.ok(F);
  const Q = live({ war: po('foe') }); Q.sanctions = true; assert.equal(buttons(Q)[0][1], 'Accept peace…'); await press(Q, 'take'); tick(Q, 'sx', false); assert.equal(Q.S.sxPeace.foe, false); await press(Q, 'go-take'); assert.equal(Q.asked[0].a, 'take'); assert.equal(Q.S.nation.ptsx, undefined);
  const D = live(); D.sanctions = true; await D.XP.offerPeace('foe', 'keep'); assert.deepEqual(J(D.S.nation.ptsx), { foe: NOW }, 'and by any older button'); const E = live(); E.sanctions = true; E.S.sxPeace = { foe: false }; await E.XP.offerPeace('foe', 'keep'); assert.equal(E.S.nation.ptsx, undefined);
  /* it stands as long as the offer does */
  assert.match(read('game/parts/js/1130-economic-sanctions.js'), /else if\(!\(n\.peace&&n\.peace\[id\]\|\|typeof pceMine==='function'&&pceMine\(id\)\)\|\|/);
});

test('the first page and the bell: an offer that asks for land, a refusal, and the peace, told once', () => {
  const bell = P => P.box.NOTIF_SOURCES.flatMap(f => f(P.S.nation, P.clock.t)).map(x => x.txt).filter(x => /peace/i.test(x));
  let P = world({ land: true, war: ask('foe') }); assert.match(text(P.XP.warNotice()), /^Peace Brask &amp; Co offers you peace, and asks for 2 hexes\. You can take it until T\+300\. Answer it → none$/); assert.deepEqual(bell(P), ['Brask & Co offers you peace, and asks for 2 hexes. You can take it until T+300.']);
  P = world({ war: po('foe') }); assert.equal(text(P.XP.warNotice()), 'none', 'the game’s own notice of an offer says it'); assert.deepEqual(bell(P), []);
  P = world({ land: true, war: ask('me') }); assert.deepEqual([text(P.XP.warNotice()), bell(P)], ['none', []]);
  P = world({ war: { pr: { u: 'foe', t: NOW - 5, ot: NOW - 9 } } }); assert.deepEqual(bell(P), ['Brask & Co refused your offer of peace.']); P = world({ war: { pr: { u: 'me', t: NOW - 5, ot: NOW - 9 } } }); assert.deepEqual(bell(P), []);
  const over = (pc, more = {}) => world({ war: { st: 'peace', tu: NOW + 9 * DAY, pc: { t: NOW - 5, w: 'terms', ot: NOW - 9, ...pc } }, ...more }), told = theirs => ({ theirs: { log: [{ k: 'peace', a: 'me', t: NOW - 5 }], ...theirs } });
  assert.deepEqual(bell(over({ by: 'me', ok: 'foe' })), ['Brask & Co took your offer of peace. The war is over.']); assert.deepEqual(bell(over({ by: 'me', ok: 'foe' }, told())), [], 'the other’s record told it'); assert.deepEqual(bell(over({ by: 'foe', ok: 'me', k: [MINE, MINE2], l: 'x' }, told())), ['You took the peace Brask & Co offered. The war is over. You hand over 2 hexes. Each side keeps the rest of the land it holds.']);
  assert.deepEqual(bell(over({ by: 'me' })), ['Brask & Co did not answer your offer of peace, so it took effect. The war is over.']); P = over({ by: 'foe', ok: 'me', k: [MINE] }); P.war({ ...P.w, brk: NOW - 2 }); assert.match(bell(P)[1], /^The land of your peace with Brask & Co was not handed over in time, so the truce between you is over\.$/);
});

test('the sealed peace as a card: whose offer it was and the land that goes with it; not to who took it', () => {
  const see = (pc, more = {}) => { const P = world({ war: { st: 'peace', tu: NOW + 9 * DAY, pc: { t: NOW - 5, w: 'terms', ot: NOW - 9, ...pc }, ...more } }), W = P.XW.cwrNews(); if (!W) return null; P.XW.ui().pop(W); return text(P.dlg().innerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '')); };
  assert.match(see({ by: 'me', ok: 'foe', g: [MINE], l: 'x' }), /Peace by agreement Brask &amp; Co took your offer of peace\. You hand over one hex\. Each side keeps the rest of the land it holds\. Your games hand it over by themselves, within three days\./); assert.match(see({ by: 'me', ok: 'foe', g: [MINE], l: 'x', lk: NOW - 1 }), /The land of the peace has been handed over\./);
  assert.match(see({ by: 'foe' }), /You did not answer the peace Brask &amp; Co offered, so it took effect by itself\. Each side keeps the land it holds\./); assert.equal(see({ by: 'foe', ok: 'me' }), null, 'it pressed the button itself'); assert.equal(see({}), null, 'a peace in the records: as before');
});

test('the land of a peace: more than another deal may move, all of it written down, and lost land calls nothing off', () => {
  const src = read('game/parts/js/0850-land-deals.js'), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
  const box = { LD_DOC: /./, LD_RULES: { hexes: 40, days: [], perDay: 1, max: 1 }, MAP: { N: 5000 }, RES: [], ldPayClean: () => ({}), ldTotal: () => 0 }; vm.createContext(box); vm.runInContext(cut('function ldNorm(', '/* as things stand now') + ';this.ldNorm=ldNorm;', box);
  const cells = Array.from({ length: 450 }, (_, i) => i), D = more => box.ldNorm('a_b', { st: 'agreed', ga: cells, gb: [], ...more }); assert.deepEqual([D({}).ga.length, D({ pw: 'foe~me' }).ga.length, D({ pw: 'foe~me' }).pw, D({}).pw], [40, R.PEACE_HEX_MAX, 'foe~me', '']);
  const step = cut('async function ldStepIn(', '/* 2. land a called-off'); assert.match(step, /if\(ldSt\(D,now\)==='void'\|\|!D\.pw&&give\.some\(c=>T\.owner\[c\]!==mi\|\|T\.isCap\[c\]\)\)\{/); assert.match(step, /need=give\.filter\(c=>!bx\.some\(/, 'also a hex it holds no longer: the server asks for all of them (functions/land.js ldCede)');
  assert.match(src, /if\(D\.pw\)return 'Peace terms';/); assert.match(src, /if\(D\.cas\|\|D\.pw\)continue;const s=ldSt/, 'no second notice of it');
});

test('demands refused, and a counter-offer refused: said once, to the side it concerns', async () => {
  const bell = P => J(P.X.notes(NOW + 60000)).map(x => x.txt), ans = more => async q => ({ ok: true, casus: { ...P0.c, ...more, st: 'on' }, ...(q ? {} : {}) }); let P0 = { c: null };
  const P = page({ answer: ans({ no: NOW }) }); P0.c = P.put({}, false); P.press('no', { id: ID }); await settle(); assert.deepEqual(P.asked.map(q => [q.op, q.a]), [['caCasusAns', 'no']]); assert.match(P.toasts.at(-1), /^You refused the demands of Brask & Co\. Until the war begins you can still give in\.$/);
  const M = page(); M.put({ no: NOW }); assert.ok(bell(M).some(x => /^Brask & Co refuses your demands\. The war may begin from T\+/.test(x)), bell(M).join('|')); const O = page(); O.put({ o: { at: NOW, m: [{ k: 'sorry' }], no: NOW + 5 } }, false); assert.ok(bell(O).some(x => /refuses your counter-offer/.test(x)), bell(O).join('|'));
  const Q = page(); Q.put({ o: { at: NOW, m: [{ k: 'sorry' }], no: NOW + 5 } }); assert.ok(!bell(Q).some(x => /makes you a counter-offer/.test(x)), 'a refused one asks for nothing');
});

test('the mute: the defender’s alone, kept by the server, and shown at once', async () => {
  const P = page({ answer: async q => ({ ok: true, c: q.c, on: q.on }) }), H = { c: ID, a: 'foe', d: 'me', st: 'war' }, btn = h => vm.runInContext('wchMuteBtn', P.box)(h); P.box.WCH.heads.set(ID, H); assert.match(btn(H), /data-wcm="1"[^>]*aria-pressed="false">Mute this channel</); assert.match(btn({ ...H, mu: true }), /data-wcm="0"[^>]*aria-pressed="true">Unmute this channel</);
  assert.equal(btn({ ...H, a: 'me', d: 'foe' }), ''); assert.equal(btn({ ...H, st: 'end' }), ''); const b = { dataset: { wcm: '1', id: ID } }; b.closest = q => (q === '[data-wcm]' ? b : null); P.fire('click', b); await settle(); assert.deepEqual(P.asked, [{ op: 'caChanMute', c: ID, on: true }]); assert.equal(P.box.WCH.heads.get(ID).mu, true); assert.match(P.toasts.at(-1), /muted\. Offers in it still reach you\./);
  const N = page({ answer: async () => { throw Object.assign(new Error('Only the nation that is attacked can mute its war channel.'), { code: 'failed-precondition' }); } }); N.box.WCH.heads.set(ID, H); await N.XP.wchMute(ID, true); assert.equal(N.toasts.at(-1), 'Only the nation that is attacked can mute its war channel.'); assert.equal(N.box.WCH.heads.get(ID).mu, undefined);
});

test('dark: no word of it, no press and no change to a war while the part is off', async () => {
  const P = live({ on: false, land: true, war: ask('foe') }); assert.equal(P.XP.warNotice(), '<i>none</i>'); assert.equal(P.XP.pairWar('me', 'foe').offB, false); assert.deepEqual(P.box.NOTIF_SOURCES.flatMap(f => f(P.S.nation, NOW)), []); for (const k of ['ask', 'take', 'off']) await press(P, k); assert.deepEqual([P.dlg(), P.asked, P.toasts], [null, [], []]);
  const Q = live({ on: false, war: po('foe') }); assert.equal(Q.XP.pairWar('me', 'foe').offB, false); assert.equal(vm.runInContext('wchMuteBtn', Q.box)({ d: 'me', c: ID }), '');
  for (const f of ['game/lazy/cacards.js', 'game/parts/js/2027-01-03-ca-cards.js']) assert.doesNotMatch(read(f), /caPeace[^']*'[^}]*uid/, 'who it is comes from the sign-in alone');
});
