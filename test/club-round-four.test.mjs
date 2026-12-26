// The Chancery Club, round four (Club ideas of 20 December 2026: 1, 2, 3, 4, 7, 12, 13, 15, 16, 17, 18): the server's
// rules without Firestore or Paddle (a plan every three months, a pause, the founder's days left when they subscribe,
// Chancery Cases and their keepsakes) and the game's side read from its source.
//   node --test test/club-round-four.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entitlement, subFacts, months, addMonths, planOf, PLAN_MONTHS, CASES, CASE_KEEPS, caseOpens, caseCloses, caseAnswers, caseDone, caseKeeps,
  CATALOGUE, CLUB, FOUNDER_DAYS, FD_LEFT_FROM, sealHeld } from '../functions/shop-core.js';
import { mixPart, perkSummary } from '../functions/shop-stats.js';
import { PERKS } from '../functions/shop-core.js';
import { readFileSync } from 'node:fs';
import { gameSource } from '../game/source.mjs';

const src = gameSource(), read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const server = read('functions/shop.js'), part = read('game/parts/js/2026-12-20-club-round-four.js'), lazyStats = read('game/lazy/shopstats.js');

const DAY = 864e5;
const tx = (id, product, o = {}) => ({ id, product, ok: true, ck: true, status: 'completed', created: Date.UTC(2026, 10, 1), paid: Date.UTC(2026, 10, 1, 1), period: null, sub: '', ...o });

test('a plan every three months: in the catalogue, a Club product, optional, cut into three calendar months', () => {
  const P = CATALOGUE.products.vipq;
  assert.equal(P.kind, 'quarterly'); assert.equal(P.amount, 1299); assert.ok(P.club && P.optional, 'a Club plan the shop opens without');
  assert.ok(CLUB.includes('vipq'));
  assert.deepEqual(PLAN_MONTHS, { monthly: 1, quarterly: 3, yearly: 12 });
  assert.deepEqual(planOf('vipq'), { len: 3, plan: 'quarter' }); assert.deepEqual(planOf('vip'), { len: 1, plan: 'month' }); assert.deepEqual(planOf('vipyear'), { len: 12, plan: 'year' });
  const t0 = Date.UTC(2026, 11, 21, 10), q1 = addMonths(t0, 3);
  const e = entitlement({ txs: [tx('txn_q', 'vipq', { sub: 'sub_q', paid: t0, period: { s: t0, e: q1 } })], subs: { sub_q: { status: 'active', next: q1 } }, now: t0 + DAY });
  assert.equal(e.vip.plan, 'quarter'); assert.equal(e.vip.until, q1); assert.equal(e.vip.n, 3, 'three months, each with its pick');
  assert.equal(e.vip.per.length, 3); assert.equal(e.vip.m, 1); assert.equal(e.vip.f.length, 2, 'the other two begin as their day comes');
  assert.equal(e.vip.renews, q1);
  /* without Paddle's period, three months from the payment */
  const e2 = entitlement({ txs: [tx('txn_q', 'vipq', { sub: 'sub_q', paid: t0 })], subs: { sub_q: { status: 'active' } }, now: t0 });
  assert.equal(e2.vip.until, q1);
  assert.equal(mixPart({}, 'vipq'), 'club', 'the statistics count it as the Club');
  assert.equal(months({ s: t0, e: q1 }).length, 3);
});

test('a pause: Paddle’s scheduled pause and a pause under way become facts, and the membership shows them', () => {
  const end = Date.UTC(2027, 0, 2, 17), back = addMonths(end, 1);
  const set = subFacts({ id: 'sub_p', status: 'active', current_billing_period: { starts_at: '2026-12-02T17:00:00Z', ends_at: '2027-01-02T17:00:00Z' },
    scheduled_change: { action: 'pause', effective_at: new Date(end).toISOString(), resume_at: new Date(back).toISOString() }, next_billed_at: null });
  assert.equal(set.pauseAt, end); assert.equal(set.resumeAt, back); assert.equal(set.cancelAt, 0);
  const under = subFacts({ id: 'sub_p', status: 'paused', paused_at: new Date(end).toISOString(), scheduled_change: { action: 'resume', effective_at: new Date(back).toISOString() } });
  assert.equal(under.pauseAt, end); assert.equal(under.resumeAt, back);
  const none = subFacts({ id: 'sub_p', status: 'active', scheduled_change: null });
  assert.equal(none.pauseAt, 0); assert.equal(none.resumeAt, 0);
  const t0 = Date.UTC(2026, 11, 2, 17), txs = [tx('txn_1', 'vip', { sub: 'sub_p', paid: t0, period: { s: t0, e: end } })];
  const e = entitlement({ txs, subs: { sub_p: { status: 'active', period: { s: t0, e: end }, pauseAt: end, resumeAt: back, next: 0 } }, now: t0 + DAY });
  assert.equal(e.vip.pauseAt, end); assert.equal(e.vip.resumeAt, back); assert.equal(e.vip.renews, 0, 'a pause set: no renewal date shown');
  assert.equal(e.vip.until, end, 'the paid month runs to its end');
  /* paused: the months, and the brass seal earned with them, stay */
  const old = [0, 1, 2].map(i => tx('txn_o' + i, 'vip', { sub: 'sub_p', paid: addMonths(t0, i - 3), period: { s: addMonths(t0, i - 3), e: addMonths(t0, i - 2) } }));
  const p = entitlement({ txs: [...old, ...txs], subs: { sub_p: { status: 'paused', pauseAt: end, resumeAt: back } }, now: end + 5 * DAY });
  assert.equal(p.vip.status, 'paused'); assert.ok(p.vip.until < end + 5 * DAY, 'no member while paused');
  assert.ok(sealHeld('csl-brass', p.vip, end + 5 * DAY), 'the brass seal is kept'); assert.ok(!sealHeld('csl-member', p.vip, end + 5 * DAY));
});

test('the founder’s days: a founder who subscribes while they run banks only the days left (since FD_LEFT_FROM)', () => {
  const fdAt = Date.UTC(2026, 11, 22), D = FOUNDER_DAYS * DAY, paid = fdAt + 25 * DAY, founder = tx('txn_f', 'founder', { created: fdAt - DAY, paid: fdAt - DAY });
  const sub = tx('txn_s', 'vip', { sub: 'sub_s', paid, period: { s: paid, e: addMonths(paid, 1) } });
  const subs = { sub_s: { status: 'active', next: addMonths(paid, 1) } };
  const e = entitlement({ txs: [founder, sub], subs, now: paid + DAY, founderDays: { at: fdAt } });
  assert.equal(e.vip.fd.bank, 5, 'five of the thirty days were left'); assert.equal(e.vip.fd.days, 5);
  assert.equal(e.vip.fd.ss, fdAt); assert.equal(e.vip.fd.se, paid, 'the days before the payment were spent');
  assert.equal(e.vip.runs.length, 1, 'one unbroken membership: the days, then the paid month');
  assert.equal(e.vip.from, fdAt);
  /* the five used: the next payment moved five days on, and the days fill the gap */
  const next = addMonths(paid, 1), used = entitlement({ txs: [founder, sub], subs: { sub_s: { status: 'active', next: next + 5 * DAY } }, now: paid + DAY,
    founderDays: { at: fdAt, use: { st: 'ok', from: next, to: next + 5 * DAY } } });
  assert.equal(used.vip.until, next + 5 * DAY); assert.equal(used.vip.fd.bank, 0); assert.equal(used.vip.fd.days, 5);
  /* before FD_LEFT_FROM, as before: all thirty banked */
  const early = Date.UTC(2026, 11, 1), ep = early + 10 * DAY;
  assert.ok(ep < FD_LEFT_FROM);
  const before = entitlement({ txs: [tx('txn_f', 'founder', { created: early - DAY, paid: early - DAY }), tx('txn_s', 'vip', { sub: 'sub_s', paid: ep, period: { s: ep, e: addMonths(ep, 1) } })],
    subs: { sub_s: { status: 'active' } }, now: ep + DAY, founderDays: { at: early } });
  assert.equal(before.vip.fd.bank, FOUNDER_DAYS);
  /* no subscription: the thirty days run as before */
  const alone = entitlement({ txs: [founder], now: fdAt + DAY, founderDays: { at: fdAt } });
  assert.equal(alone.vip.until, fdAt + D); assert.equal(alone.vip.fd.bank, 0); assert.equal(alone.vip.fd.days, undefined, 'thirty: as before, no count');
  /* a subscription set to pause renews until the pause begins; then the days fill the pause */
  const end = addMonths(paid, 1), pausing = { sub_s: { status: 'active', pauseAt: end, resumeAt: addMonths(end, 1) } };
  assert.equal(entitlement({ txs: [founder, sub], subs: pausing, now: paid + DAY, founderDays: { at: fdAt } }).vip.fd.bank, 5);
  const during = entitlement({ txs: [founder, sub], subs: { sub_s: { status: 'paused', pauseAt: end, resumeAt: addMonths(end, 1) } }, now: end + DAY, founderDays: { at: fdAt } });
  assert.equal(during.vip.fd.bank, 0); assert.equal(during.vip.fd.s, end, 'the days begin with the pause'); assert.ok(during.vip.until > end + DAY);
});

test('Chancery Cases: the calendar, answers in order, and the epithet a decided month keeps', () => {
  assert.ok(CASES.length >= 4, 'four months written'); assert.equal(new Set(CASE_KEEPS).size, CASES.length, 'one epithet each');
  for (const c of CASES) { assert.match(c.m, /^\d{4}-\d{2}$/); assert.equal(c.ch, 4); assert.match(c.keep, /^t-cc-[a-z]+$/); }
  const dec = CASES.find(c => c.m === '2026-12');
  assert.equal(caseOpens(dec, 0), Date.UTC(2026, 11, 1)); assert.equal(caseOpens(dec, 3), Date.UTC(2026, 11, 22));
  assert.equal(caseCloses(dec), Date.UTC(2027, 0, 1) + 35 * DAY, 'open until five weeks after the month');
  assert.deepEqual(caseAnswers(dec, [1, 0, 7, 2]), [1, 0], 'answers count in order, up to a bad one');
  assert.ok(!caseDone(dec, [1, 0, 2])); assert.ok(caseDone(dec, [1, 0, 2, 2]));
  assert.deepEqual(caseKeeps({ '2026-12': [0, 1, 2, 0], '2027-01': [0] }), [dec.keep]);
  const e = entitlement({ cases: { '2026-12': [0, 1, 2, 0] }, now: Date.UTC(2026, 11, 23) });
  assert.ok(e.cosmetics.includes(dec.keep), 'the epithet joins the finery others see');
  assert.ok(!entitlement({ cases: { '2026-12': [0, 1, 2] } }).cosmetics.includes(dec.keep));
});

test('17: perks counted once a day per player, members only but for the preview, and on the admin Shop page', () => {
  assert.ok(server.includes("export async function shopStep") && /if \(d\.step === 'perk'\) return perk\(cfg, uid, d\);/.test(server), 'a step of its own');
  assert.match(server, /\['pick', 'seal', 'adbox', 'case'\]\.includes\(d\.k\)/, 'what the server counts itself is not taken from the page');
  for (const k of ['preset', 'bureau', 'chronicle', 'poster', 'paper', 'anthem', 'board', 'desk', 'preview']) { /* letters and layout: test/club-comfort.test.mjs */
    assert.ok(PERKS.includes(k), k + ' is a perk the server knows'); assert.ok(part.includes(`cr4Perk('${k}')`), k + ' is told by the page');
  }
  /* the queue past five is no perk since 24 December 2026; the server still takes the word from a page opened before then */
  assert.ok(PERKS.includes('queue') && !part.includes("cr4Perk('queue')"), 'the queue is counted no more');
  assert.ok(read('firestore.rules').includes('match /shopPerkUse/{uid} { allow read, write: if false; }') && read('firestore.rules').includes('match /shopPerks/{day} { allow read, write: if false; }'));
  assert.ok(server.includes("await db.doc('shopPerkUse/' + uid).delete();"), 'gone with the account');
  const now = Date.UTC(2026, 11, 28), day = new Date(now).toISOString().slice(0, 10);
  const p = perkSummary({ uses: [{ uid: 'a', bureau: now - 864e5, pick: now - 40 * 864e5 }, { uid: 'b', bureau: now }, { uid: 'c', preview: now }], days: [{ d: day, bureau: 2 }], members: ['a', 'c'] }, now);
  const row = k => p.rows.find(r => r.k === k);
  assert.equal(p.members, 2); assert.equal(row('bureau').members, 1, 'b is no member now'); assert.equal(row('bureau').days, 2); assert.equal(row('bureau').ever, 2);
  assert.equal(row('pick').members, 0, 'used longer than 30 days ago'); assert.equal(row('preview').members, 1, 'the preview counts anyone');
  assert.ok(read('functions/admin.js').includes('out.perks = perkSummary('));
  assert.ok(lazyStats.includes("['perks','Club perks']") && lazyStats.includes("${d.perks?shPerks(d.perks):''}"), 'a section of the admin Shop page');
});

test('13: the plan every three months on the Club card, sold once the server has its price', () => {
  assert.match(src, /const SHOP_PRODUCTS=\[[^\]]*'valpack','vipq'[,\]]/, 'at the end: Google Analytics counts a product by its place');
  assert.ok(src.includes("const shopClub=p=>p==='vip'||p==='vipyear'||p==='vipq';"));
  assert.ok(src.includes("SHOP.plan=['year','quarter'].includes(el.dataset.v)?el.dataset.v:'month'"));
  assert.ok(src.includes(".filter(([k])=>k==='month'||shopSells(CR4_PLAN[k].p));"), 'only the plans that are sold can be chosen');
  assert.ok(src.includes("vipq:'Chancery Club, every three months'"), 'named in the admin portal');
  assert.match(read('tools/admin/set-paddle.mjs'), /quarterly/);
});

test('2: a pause instead of a cancellation, through Paddle, with the way back', () => {
  assert.match(server, /if \(d\.step === 'pause'\) return pause\(cfg, uid, d\);/);
  assert.match(server, /'\/pause'/); assert.match(server, /effective_from: 'next_billing_period'/);
  assert.ok(part.includes("shopReq({step:'pause',months:m})") && part.includes('data-act="shop-resume"'), 'pause, and Don’t pause / Come back now');
  assert.ok(src.includes("${paused?cr4PausedHTML(v,on):v?"), 'a paused membership says so, not Join again');
  assert.ok(src.includes("${cr4PauseHTML(v,on)}"));
});

test('1 and 3: the Chancery’s letters, each once per membership end, and the bell', () => {
  assert.ok(part.includes('v.plan===\'founder\'&&t<v.until&&v.until-t<=5*DAY&&n&&!n.npc&&n.fde!==v.until'), 'five days before the founder’s days end, once');
  assert.ok(part.includes('t-v.until>=30*DAY&&t-v.until<60*DAY&&n&&!n.npc&&n.wbl!==v.until'), 'a month after a membership ends, once');
  assert.ok(part.includes("['month','quarter','year','founder'].includes(v.plan)&&!shopMember(t)"), 'a paid membership or the founder’s days, not a short prize');
  assert.ok(part.includes("NORM_HOOKS.push((n,d)=>{if(d&&Number.isFinite(d.fde))n.fde=d.fde;if(d&&Number.isFinite(d.wbl))n.wbl=d.wbl;});"), 'kept through normalize');
  assert.ok(part.includes("kl:'The Chancery Club',go:'shop'") && part.includes('v.until-now>DAY'), 'the bell, the day before');
  assert.ok(part.includes('if(!f||!f.bank||!f.ss||CR4.fdAuto'), 'the days left are used once the payment is in');
  assert.ok(src.includes('function fdN(f){'), 'the letters and the Shop say how many days');
  assert.ok(server.includes("vip.until > now && vip.plan !== 'founder') refuse('vip_paid'"), 'a founder may join while the days run');
  assert.ok(src.includes("${fdp?`<div class=\"row shop-row\">${shopCta(PL.p,'Stay a member · '+shopPay(PL.p)+' '+PL.per)}</div>"), 'and the Club tab offers it');
});

test('4, 15, 16, 18: the first week, the preview, three perks first and the line by Join', () => {
  assert.ok(part.includes("NATION_SECTIONS.push(nvTag('overview',"), 'on the main page');
  assert.ok(part.includes('now-v.from>=7*DAY'), 'for a week from the membership’s start');
  assert.ok(src.includes("perk(CAP_VIP,") && src.includes("perk(5,'design presets: save whole looks") && src.includes('<summary>Everything the Club includes</summary>${clubCompare()}'), 'three perks, and the table behind a fold');
  assert.ok(src.includes("${member?'':cr4PreviewHTML(n,t)}") && part.includes("if(!n||OBS||PV||shopMember(t))return '';"), 'the preview, for those not yet members');
  assert.match(part, /Cancel or pause it any time, here in the Shop · what you choose from the collection stays yours/);
});

test('7: Chancery Cases: every month written, the epithets registered and held, the page', () => {
  const m = /const CASE_TEXT=(\{.*\});/.exec(read('game/parts/js/2026-12-20-chancery-cases-text.js')), T = JSON.parse(m[1]);
  for (const c of CASES) {
    const t = T[c.m]; assert.ok(t, c.m + ' is written'); assert.equal(t.k, c.keep, c.m + ': the same epithet as the server’s');
    assert.equal(t.ch.length, c.ch); for (const h of t.ch) { assert.equal(h.o.length, 3); for (const [l, r] of h.o) assert.ok(l && r); }
    assert.ok(t.t && t.i && t.c);
    assert.ok(src.includes(`['${c.keep}','title','`), c.keep + ' is a Club epithet in the game');
    assert.doesNotMatch(JSON.stringify(t), /\b(gold|food|timber|iron|oil|troops?|army|armies|resources?)\b/i, c.m + ': words only');
  }
  assert.ok(src.includes('out.push(...cr4Keeps(d));'), 'a decided month’s epithet is held');
  assert.ok(part.includes("EXT_PAGES.push('cases');NAV_LABELS.cases='Chancery Cases';") && part.includes('/*@lazy-view*/\nfunction cr4CasesView('));
  assert.match(server, /if \(d\.step === 'case'\) return chanceryCase\(cfg, uid, d\);/);
});

test('12: a letter on the Club’s paper or with its seal opens with the wax breaking, once, and never with reduced motion', () => {
  assert.ok(src.includes('${lpGlyph(P.lp)} data-t="${m.t}">${dmSealSpan(m,P)}'), 'in each letter');
  assert.ok(part.includes("!(P.lp==='lp-crest'||P.ls==='ls-gold')"));
  assert.ok(part.includes("matchMedia('(prefers-reduced-motion: reduce)')"));
  assert.match(read('game/parts/css/2026-12-20-club-round-four.css'), /@media \(prefers-reduced-motion:reduce\)\{\.bub \.cr4-wax\{display:none\}/);
});
