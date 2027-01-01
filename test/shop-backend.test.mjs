// The shop's server against the emulators, with a stand-in for Paddle's API (an HTTP server in this process that the
// Functions emulator calls) and Paddle's notifications signed here as Paddle signs them.
//   npm run test:shop-backend
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { signature, FOUNDER_CUTOFF, FOUNDER_GRACE, FOUNDER_GIFT, XMAS_GIFT, xmasPacks, CATALOGUE, SEAL_V, saleOff, addMonths, CASES, FD_LEFT_FROM } from '../functions/shop-core.js';
import { PP, PP_CLUB_RUNGS, ppClubIds } from '../functions/parpari-core.js';
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum', AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099', FN = process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001';
initializeApp({ projectId: PROJECT });
const db = getFirestore(), auth = getAuth(), DAY = 864e5, H = 36e5, SECRET = 'pdl_ntfset_test_secret';
const PRICES = { signpack: 'pri_signpack000001', pppass: 'pri_pppass00000001', founder: 'pri_founder0000001', idpack: 'pri_idpack00000001', vip: 'pri_vip00000000001', vipyear: 'pri_vipyear0000001', vipq: 'pri_vipq0000000001', giftvip: 'pri_giftvip0000001', bfpack: 'pri_bfpack00000001', orpack: 'pri_orpack00000001', sailpack: 'pri_sailpack000001', cbpack: 'pri_cbpack00000001', tulippack: 'pri_tulippack00001', cartopack: 'pri_cartopack0001', embpack: 'pri_embpack000001', mayapack: 'pri_mayapack00001', afripack: 'pri_afripack00001', beastpack: 'pri_beastpack0001', winterpack: 'pri_winterpack0001', sparpack: 'pri_sparpack00001', sagapack: 'pri_sagapack00001', retropack: 'pri_retropack00001', medpack: 'pri_medpack0000001', floatpack: 'pri_floatpack000001', banqpack: 'pri_banqpack0000001', glasspack: 'pri_glasspack000001' };
const rid = p => p + '_' + crypto.randomBytes(13).toString('hex');

/* ── the stand-in for Paddle ── */
const P = { tx: new Map(), subs: new Map(), adj: [], calls: [] };
let base = '';
const server = http.createServer(async (req, res) => {
  let body = '';for await (const c of req) body += c;
  const u = new URL(req.url, 'http://x'), b = body ? JSON.parse(body) : null, send = (code, data) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(data)); };
  P.calls.push({ m: req.method, p: u.pathname, q: u.search, b, auth: req.headers.authorization });
  if (req.headers.authorization !== 'Bearer pdl_sdbx_apikey_test') return send(403, { error: { code: 'forbidden' } });
  let m;
  if (req.method === 'POST' && u.pathname === '/transactions') {
    const t = { id: rid('txn'), status: 'ready', items: b.items.map(i => ({ price: { id: i.price_id }, quantity: i.quantity })), custom_data: b.custom_data, customer_id: b.customer_id || null, created_at: new Date().toISOString(), origin: 'api' };
    P.tx.set(t.id, t); return send(201, { data: t });
  }
  if (req.method === 'GET' && u.pathname === '/transactions') return send(200, { data: [...P.tx.values()].filter(t => t.subscription_id === u.searchParams.get('subscription_id') && t.status === 'completed') });
  if ((m = /^\/transactions\/(txn_\w+)$/.exec(u.pathname)) && req.method === 'GET') return P.tx.has(m[1]) ? send(200, { data: P.tx.get(m[1]) }) : send(404, { error: { code: 'not_found' } });
  if ((m = /^\/subscriptions\/(sub_\w+)$/.exec(u.pathname))) {
    const s = P.subs.get(m[1]);if (!s) return send(404, { error: { code: 'not_found' } });
    if (req.method === 'PATCH' && b && 'scheduled_change' in b) { s.scheduled_change = b.scheduled_change; s.updated_at = new Date().toISOString(); }
    if (req.method === 'PATCH' && b && 'next_billed_at' in b) { if (P.refuseNext) return send(400, { error: { code: 'invalid_field' } }); s.next_billed_at = b.next_billed_at; s.updated_at = new Date().toISOString(); }
    return send(200, { data: s });
  }
  if ((m = /^\/subscriptions\/(sub_\w+)\/cancel$/.exec(u.pathname)) && req.method === 'POST') {
    const s = P.subs.get(m[1]);if (!s) return send(404, { error: { code: 'not_found' } });
    s.status = 'canceled'; s.canceled_at = new Date().toISOString(); s.updated_at = s.canceled_at; return send(200, { data: s });
  }
  /* a pause from the end of the billing period, until resume_at; a paused subscription resumed at once starts a new period */
  if ((m = /^\/subscriptions\/(sub_\w+)\/(pause|resume)$/.exec(u.pathname)) && req.method === 'POST') {
    const s = P.subs.get(m[1]);if (!s) return send(404, { error: { code: 'not_found' } });
    if (m[2] === 'pause') { if (P.refusePause) return send(400, { error: { code: 'subscription_locked_pending_changes' } }); s.scheduled_change = { action: 'pause', effective_at: s.current_billing_period.ends_at, resume_at: b.resume_at || null }; s.next_billed_at = null; }
    else { if (s.status !== 'paused') return send(400, { error: { code: 'subscription_not_paused' } }); const n = new Date(); Object.assign(s, { status: 'active', paused_at: null, scheduled_change: null, current_billing_period: { starts_at: n.toISOString(), ends_at: new Date(addMonths(n.getTime(), 3)).toISOString() }, next_billed_at: new Date(addMonths(n.getTime(), 3)).toISOString() }); }
    s.updated_at = new Date().toISOString(); return send(200, { data: s });
  }
  if (req.method === 'POST' && u.pathname === '/adjustments') { const a = { id: rid('adj'), action: b.action, type: b.type || 'partial', transaction_id: b.transaction_id, status: 'pending_approval', reason: b.reason, items: b.items || [], updated_at: new Date().toISOString() }; P.adj.push(a); return send(201, { data: a }); }
  if (req.method === 'GET' && u.pathname === '/adjustments') { const ids = (u.searchParams.get('transaction_id') || '').split(','); return send(200, { data: P.adj.filter(a => ids.includes(a.transaction_id)) }); }
  /* a token that lets Paddle.js show the customer's saved cards (shop round five) */
  if ((m = /^\/customers\/(ctm_\w+)\/auth-token$/.exec(u.pathname)) && req.method === 'POST') return send(201, { data: { customer_auth_token: 'pca_' + m[1].slice(4), expires_at: new Date(Date.now() + 1800000).toISOString() } });
  /* a completed transaction's invoice, as a short-lived link */
  if ((m = /^\/transactions\/(txn_\w+)\/invoice$/.exec(u.pathname)) && req.method === 'GET') { const t = P.tx.get(m[1]); return t && t.status === 'completed' ? send(200, { data: { url: 'https://sandbox-invoice.paddle.com/' + m[1] + '.pdf?sig=x' } }) : send(400, { error: { code: 'transaction_not_completed' } }); }
  if ((m = /^\/customers\/(ctm_\w+)\/portal-sessions$/.exec(u.pathname)) && req.method === 'POST')
    return send(201, { data: { id: 'cpls_1', customer_id: m[1], urls: { general: { overview: 'https://sandbox-customer-portal.paddle.com/cpl_test?action=overview&token=t' }, subscriptions: (b.subscription_ids || []).map(id => ({ id, cancel_subscription: 'https://sandbox-customer-portal.paddle.com/cpl_test?action=cancel&token=t', update_subscription_payment_method: 'https://sandbox-customer-portal.paddle.com/cpl_test?action=pay&token=t' })) } } });
  send(404, { error: { code: 'not_found' } });
});

/* ── helpers ── */
async function sign(method, data) { const r = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:${method}?key=fake-api-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...data, returnSecureToken: true }) }); const b = await r.json(); assert.ok(r.ok, JSON.stringify(b)); return { uid: b.localId, token: b.idToken }; }
async function player(linked = true, reg = 'meridian') {
  let p;
  if (linked) { const email = `shop-${crypto.randomUUID()}@example.test`, password = 'test-only-password'; await auth.createUser({ email, password, emailVerified: true }); p = await sign('signInWithPassword', { email, password }); }
  else p = await sign('signUp', {});
  await db.doc('nations/' + p.uid).set({ v: 1, j: JSON.stringify({ reg, name: 'N' + p.uid.slice(0, 6), pop: 10, s: {} }), reg, name: 'N' + p.uid.slice(0, 6), pop: 10, army: 1, cl: 0, updatedAt: Date.now(), rev: 1, ts: new Date() });
  return p;
}
async function call(p, data) { const r = await fetch(`http://${FN}/${PROJECT}/europe-west1/accounts`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + p.token }, body: JSON.stringify({ data: { op: 'shop', ...data } }) }); const b = await r.json(); if (b.error) throw Object.assign(new Error(b.error.message), { code: b.error.details?.code, status: b.error.status }); return b.result; }
const rejects = (pr, code) => assert.rejects(pr, e => { assert.equal(e.code || e.status, code, e.message); return true; });
async function hook(type, data, { occurred = new Date().toISOString(), id = rid('evt'), secret = SECRET, raw } = {}) {
  const body = raw || JSON.stringify({ event_id: id, event_type: type, occurred_at: occurred, notification_id: rid('ntf'), data });
  const r = await fetch(`http://${FN}/${PROJECT}/europe-west1/paddle`, { method: 'POST', headers: { 'content-type': 'application/json', 'paddle-signature': signature(Buffer.from(body), secret) }, body });
  return { status: r.status, id };
}
/* Paddle takes the payment: the transaction completes (and a subscription starts, for the Club) */
function pay(txnId, { at = Date.now(), ctm = 'ctm_' + crypto.randomBytes(8).toString('hex'), sub = null, period = null } = {}) {
  const t = P.tx.get(txnId);
  /* each line by its own id, as Paddle names them (a basket's lines are refunded by these) */
  const byPrice = Object.fromEntries(Object.entries(PRICES).map(([k, v]) => [v, k]));
  const lines = t.items.map(i => ({ id: rid('txnitm'), price_id: i.price.id, quantity: i.quantity, totals: { total: String(CATALOGUE.products[byPrice[i.price.id]]?.amount || 999) } }));
  Object.assign(t, { status: 'completed', customer_id: ctm, billed_at: new Date(at).toISOString(), updated_at: new Date(at).toISOString(), payments: [{ status: 'captured', captured_at: new Date(at).toISOString() }], currency_code: 'EUR',
    details: { line_items: lines, totals: { total: String(lines.reduce((a, l) => a + Number(l.totals.total), 0)) } } });
  if (sub) { t.subscription_id = sub; t.billing_period = { starts_at: new Date(period.s).toISOString(), ends_at: new Date(period.e).toISOString() };
    if (!P.subs.has(sub)) P.subs.set(sub, { id: sub, status: 'active', customer_id: ctm, transaction_id: txnId, current_billing_period: t.billing_period, next_billed_at: t.billing_period.ends_at, scheduled_change: null, items: [{ price: { id: PRICES.vip } }], updated_at: new Date(at).toISOString() }); }
  return t;
}
const shop = async uid => (await db.doc('shop/' + uid).get()).data() || {};
const finery = async uid => (await db.doc('finery/' + uid).get()).data();
const config = (extra = {}) => db.doc('authConfig/paddle').set({ env: 'sandbox', apiKey: 'pdl_sdbx_apikey_test', webhookSecret: SECRET, clientToken: 'test_clienttoken', prices: PRICES, api: base, ...extra });
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; let v; while (Date.now() < end) { v = await fn(); if (v) return v; await new Promise(r => setTimeout(r, 150)); } return v; };

test('first-month Club gift is time-limited, retryable and claimed once, including by guests', async () => {
  const day = 86400000, now = Date.UTC(2026, 10, 27, 12), guest = await player(false);
  await config({ skew: now - Date.now() });
  const result = await Promise.all([call(guest, { step: 'anniversary' }), call(guest, { step: 'anniversary' })]);
  assert.equal(result[0].at, result[1].at);
  assert.equal(result[0].vip.until, result[0].at + 3 * day);
  assert.equal((await db.doc('shopPrize/' + guest.uid).get()).get('d3.anniversary-2026'), result[0].at);
  assert.equal((await shop(guest.uid)).vip.until, result[0].at + 3 * day);
  await config({ skew: Date.UTC(2026, 11, 5) - Date.now() });
  assert.equal((await call(guest, { step: 'anniversary' })).at, result[0].at, 'a lost response can be retried after the window');
  const late = await player(false);
  await rejects(call(late, { step: 'anniversary' }), 'anniversary_closed');
  await config();
});

before(async () => { await new Promise(r => server.listen(0, '127.0.0.1', r)); base = 'http://127.0.0.1:' + server.address().port; await config(); });
after(async () => { server.close(); await db.doc('authConfig/paddle').delete(); });

test('not set up, a guest, an unknown product: refused, and nothing reaches Paddle', async () => {
  const g = await player(false), r = await player();
  await db.doc('authConfig/paddle').delete();
  assert.equal((await call(r, { step: 'status' })).on, false);
  await rejects(call(r, { step: 'checkout', product: 'founder' }), 'shop_off');
  await config();
  const st = await call(r, { step: 'status' });
  assert.equal(st.on, true); assert.equal(st.env, 'sandbox'); assert.equal(st.token, 'test_clienttoken'); assert.equal(st.until, FOUNDER_CUTOFF); assert.deepEqual(st.catalogue, CATALOGUE);
  assert.ok(!('apiKey' in st) && !JSON.stringify(st).includes('pdl_'), 'no secret leaves the server');
  assert.deepEqual(st.prices, PRICES, 'the prices on sale, for the local-currency preview');
  const n = P.calls.length;
  await rejects(call(g, { step: 'checkout', product: 'founder' }), 'email_required');
  await rejects(call(g, { step: 'checkout', product: 'founder', email: 'pat@' }), 'email_invalid');
  for (const product of ['vip', 'vipyear']) await rejects(call(g, { step: 'checkout', product, email: 'pat@example.test' }), 'registration_required');
  await assert.rejects(call(r, { step: 'checkout', product: 'gold-bars' }), e => e.status === 'INVALID_ARGUMENT');
  assert.equal(P.calls.length, n);
});

test('the Founder’s Package: the server’s price, a signed report, ownership on every device, the public list, the checkout reused', async () => {
  const p = await player();
  const c = await call(p, { step: 'checkout', product: 'founder', price: 1 });
  assert.match(c.txn, /^txn_/); assert.equal(c.env, 'sandbox');
  const made = P.calls.find(x => x.m === 'POST' && x.p === '/transactions' && x.b.custom_data.uid === p.uid);
  assert.deepEqual(made.b.items, [{ price_id: PRICES.founder, quantity: 1 }], 'the price is the server’s'); assert.equal(made.b.custom_data.product, 'founder');
  assert.equal((await call(p, { step: 'checkout', product: 'founder' })).txn, c.txn, 'two tabs, one bill');
  assert.ok((await shop(p.uid)).pend.founder, 'awaiting confirmation on every device');
  const t = pay(c.txn);
  /* a forged or unsigned report changes nothing */
  const body = JSON.stringify({ event_id: rid('evt'), event_type: 'transaction.completed', occurred_at: new Date().toISOString(), data: t });
  assert.equal((await hook('', null, { raw: body, secret: 'not-the-secret' })).status, 401);
  assert.equal((await fetch(`http://${FN}/${PROJECT}/europe-west1/paddle`, { method: 'POST', body })).status, 401);
  assert.ok(!(await shop(p.uid)).owns?.founder);
  const ev = await hook('transaction.completed', t);
  assert.equal(ev.status, 200);
  const s = await shop(p.uid);
  assert.ok(s.owns.founder); assert.deepEqual(s.pend, {}); assert.equal(s.reg, 'meridian');
  assert.deepEqual((await finery(p.uid)).c.sort(), [...CATALOGUE.products.founder.grants].sort());
  /* the same notification again (Paddle retries): handled once */
  const adj = P.adj.length;assert.equal((await hook('transaction.completed', t, { id: ev.id })).status, 200);assert.equal(P.adj.length, adj);
  /* the notification simulator's signed sample: acknowledged, nothing stored, nothing refunded */
  const sim = await hook('transaction.completed', { ...t, id: rid('txn'), custom_data: null }, { id: rid('ntfsimevt') });
  assert.equal(sim.status, 200); assert.ok(!(await db.doc('shopEvents/' + sim.id).get()).exists); assert.equal(P.adj.length, adj);
  await rejects(call(p, { step: 'checkout', product: 'founder' }), 'owned');
  /* another device: the same account reads the same ownership */
  const again = await sign('signInWithPassword', { email: (await auth.getUser(p.uid)).email, password: 'test-only-password' });
  assert.equal(again.uid, p.uid); assert.ok((await shop(again.uid)).owns.founder);
});

test('the Founder’s deadline: the server’s clock closes the sale; a late payment is refunded, and delivered if the refund is turned down', async () => {
  const a = await player(), b = await player();
  await config({ skew: FOUNDER_CUTOFF - 60000 - Date.now() });
  const ca = await call(a, { step: 'checkout', product: 'founder' }), cb = await call(b, { step: 'checkout', product: 'founder' });
  await config({ skew: FOUNDER_CUTOFF - Date.now() });
  await rejects(call(await player(), { step: 'checkout', product: 'founder' }), 'sale_ended');
  await config();
  /* a: opened in time, paid an hour after the end: delivered */
  await hook('transaction.completed', pay(ca.txn, { at: FOUNDER_CUTOFF + H }));
  assert.ok((await shop(a.uid)).owns.founder);
  /* b: paid after the grace: refunded in full, not delivered */
  await hook('transaction.completed', pay(cb.txn, { at: FOUNDER_CUTOFF + FOUNDER_GRACE + 60000 }));
  const refund = await until(() => P.adj.find(x => x.transaction_id === cb.txn));
  assert.equal(refund.action, 'refund'); assert.equal(refund.type, 'full'); assert.match(refund.reason, /ended/);
  assert.ok(!(await shop(b.uid)).owns?.founder); assert.equal(await finery(b.uid), undefined);
  assert.ok((await shop(b.uid)).notes.some(x => x.k === 'late'));
  /* Paddle turns the refund down: the package is delivered after all */
  await hook('adjustment.updated', { ...refund, status: 'rejected' });
  assert.ok((await shop(b.uid)).owns.founder, 'nobody is charged without receiving it');
});

test('refunds, chargebacks and their reversal follow the money; reports out of order change nothing', async () => {
  const p = await player();
  const c = await call(p, { step: 'checkout', product: 'idpack' }), t = pay(c.txn);
  const adjId = rid('adj'), base0 = Date.now();
  /* the chargeback reported before the payment itself */
  await hook('adjustment.created', { id: adjId, action: 'chargeback', type: 'full', status: 'approved', transaction_id: c.txn }, { occurred: new Date(base0 + 2000).toISOString() });
  await hook('transaction.completed', t, { occurred: new Date(base0).toISOString() });
  assert.ok(!(await shop(p.uid)).owns?.idpack, 'charged back');
  await hook('adjustment.created', { id: rid('adj'), action: 'chargeback_reverse', type: 'full', status: 'approved', transaction_id: c.txn });
  assert.ok((await shop(p.uid)).owns.idpack, 'won back');
  /* an older report of the same adjustment arriving late does not undo a newer one */
  await hook('adjustment.updated', { id: adjId, action: 'chargeback', type: 'full', status: 'pending_approval', transaction_id: c.txn }, { occurred: new Date(base0).toISOString() });
  assert.equal((await db.doc('shopAdj/' + adjId).get()).get('status'), 'approved');
  await hook('adjustment.created', { id: rid('adj'), action: 'refund', type: 'full', status: 'approved', transaction_id: c.txn });
  assert.ok(!(await shop(p.uid)).owns?.idpack, 'refunded'); assert.equal(await finery(p.uid), undefined);
});

test('a refund made in Paddle’s dashboard takes the item back while it awaits approval, though Paddle calls it partial', async () => {
  const p = await player();
  const c = await call(p, { step: 'checkout', product: 'idpack' });
  await hook('transaction.completed', pay(c.txn));
  assert.ok((await shop(p.uid)).owns.idpack);
  /* shaped as the live one came: type partial, its one item refunded in full */
  const a = { id: rid('adj'), action: 'refund', type: 'partial', status: 'pending_approval', transaction_id: c.txn, subscription_id: null, reason: 'Accidental purchase',
    items: [{ id: rid('adjitm'), type: 'full', amount: '299', item_id: rid('txnitm'), proration: null }], totals: { total: '299', currency_code: 'EUR' } };
  await hook('adjustment.created', a);
  assert.ok(!(await shop(p.uid)).owns?.idpack, 'taken back on the request'); assert.equal(await finery(p.uid), undefined);
  await hook('adjustment.updated', { ...a, status: 'approved' });
  assert.ok(!(await shop(p.uid)).owns?.idpack, 'and once approved');
  /* part of the price given back keeps the item */
  const q = await player(), d = await call(q, { step: 'checkout', product: 'idpack' });
  await hook('transaction.completed', pay(d.txn));
  await hook('adjustment.created', { ...a, id: rid('adj'), transaction_id: d.txn, status: 'approved', items: [{ ...a.items[0], type: 'partial', amount: '100' }], totals: { total: '100', currency_code: 'EUR' } });
  assert.ok((await shop(q.uid)).owns.idpack, 'a partial refund keeps it');
});

test('the Chancery Club: months paid, cancellation kept to the end of the month, renewal, failed renewal, refund, portal and resume', async () => {
  const p = await player(), t0 = Date.now() - H, m1 = t0 + 30 * DAY, m2 = m1 + 30 * DAY, sub = rid('sub');
  const c = await call(p, { step: 'checkout', product: 'vip' });
  await hook('transaction.completed', pay(c.txn, { sub, period: { s: t0, e: m1 } }));
  let s = await shop(p.uid);
  assert.equal(s.vip.until, m1); assert.deepEqual(s.vip.runs, [{ s: t0, e: m1 }]); assert.equal(s.vip.status, 'active');
  await rejects(call(p, { step: 'checkout', product: 'vip' }), 'vip_active');
  /* cancelled from the portal: still a member to the end of the month */
  const ps = P.subs.get(sub);
  Object.assign(ps, { scheduled_change: { action: 'cancel', effective_at: new Date(m1).toISOString() }, updated_at: new Date().toISOString() });
  await hook('subscription.updated', ps);
  s = await shop(p.uid);
  assert.equal(s.vip.cancelAt, m1); assert.equal(s.vip.until, m1); assert.equal(s.vip.renews, 0);
  /* an older notification (from before the cancellation) arriving late changes nothing */
  await hook('subscription.updated', { ...ps, scheduled_change: null }, { occurred: new Date(Date.now() - 60000).toISOString() });
  assert.equal((await shop(p.uid)).vip.cancelAt, m1);
  /* the portal: links that come straight from Paddle; resume takes the cancellation back */
  const portal = await call(p, { step: 'portal' });
  assert.match(portal.url, /^https:\/\/sandbox-customer-portal\.paddle\.com\//); assert.match(portal.cancel, /action=cancel/);
  await call(p, { step: 'resume' });
  assert.ok(P.calls.some(x => x.m === 'PATCH' && x.p === '/subscriptions/' + sub && x.b.scheduled_change === null));
  assert.equal((await shop(p.uid)).vip.cancelAt, 0);
  /* the renewal, reported before the subscription's own update */
  const r = { id: rid('txn'), status: 'completed', origin: 'subscription_recurring', subscription_id: sub, customer_id: ps.customer_id, items: [{ price: { id: PRICES.vip }, quantity: 1 }], billing_period: { starts_at: new Date(m1).toISOString(), ends_at: new Date(m2).toISOString() }, payments: [{ captured_at: new Date(m1).toISOString() }] };
  P.tx.set(r.id, r);
  await hook('transaction.completed', r);
  s = await shop(p.uid); assert.equal(s.vip.until, m2); assert.equal(s.vip.n, 2);
  /* the next renewal fails: past due, no payment, no more months */
  Object.assign(ps, { status: 'past_due', updated_at: new Date().toISOString() });
  await hook('subscription.past_due', ps);
  s = await shop(p.uid); assert.equal(s.vip.until, m2); assert.equal(s.vip.status, 'past_due');
  /* the renewal refunded: back to one month */
  await hook('adjustment.created', { id: rid('adj'), action: 'refund', type: 'full', status: 'approved', transaction_id: r.id, subscription_id: sub });
  assert.equal((await shop(p.uid)).vip.until, m1);
});

test('two notifications at once: the newer one is kept, and the membership shows it', async () => {
  /* a cancellation from the portal, and a notification from before it, reported at the same moment, in either order:
     each reads, compares and writes in one transaction now, and the membership is worked out from what it reads in its own */
  const p = await player(), t0 = Date.now() - H, m1 = t0 + 30 * DAY, sub = rid('sub');
  const c = await call(p, { step: 'checkout', product: 'vip' });
  await hook('transaction.completed', pay(c.txn, { sub, period: { s: t0, e: m1 } }));
  const ps = P.subs.get(sub);
  for (let k = 0; k < 4; k++) {
    const at = Date.now() + k * 1000;
    const newer = () => hook('subscription.updated', { ...ps, scheduled_change: { action: 'cancel', effective_at: new Date(m1).toISOString() }, updated_at: new Date(at).toISOString() }, { occurred: new Date(at).toISOString() });
    const older = () => hook('subscription.updated', { ...ps, scheduled_change: null }, { occurred: new Date(at - 60000).toISOString() });
    await Promise.all(k % 2 ? [newer(), older()] : [older(), newer()]);
    const s = await shop(p.uid);
    assert.equal(s.vip.cancelAt, m1, 'round ' + k + ': the cancellation stands');
    assert.equal(s.vip.until, m1);
  }
});

test('two subscriptions paid side by side: the second is cancelled and refunded', async () => {
  const p = await player(), t0 = Date.now() - H, m1 = t0 + 30 * DAY;
  const c1 = await call(p, { step: 'checkout', product: 'vip' });
  P.tx.get(c1.txn).status = 'canceled';  // as if the first tab's checkout had lapsed, so the second gets a new one
  const c2 = await call(p, { step: 'checkout', product: 'vip' });
  assert.notEqual(c1.txn, c2.txn);
  P.tx.get(c1.txn).status = 'ready';
  const s1 = rid('sub'), s2 = rid('sub');
  await hook('transaction.completed', pay(c1.txn, { at: t0, sub: s1, period: { s: t0, e: m1 } }));
  await hook('transaction.completed', pay(c2.txn, { at: t0 + 60000, sub: s2, period: { s: t0 + 60000, e: m1 + 60000 } }));
  await until(() => P.calls.find(x => x.p === '/subscriptions/' + s2 + '/cancel'));
  assert.equal(P.subs.get(s2).status, 'canceled'); assert.equal(P.subs.get(s1).status, 'active');
  assert.ok(P.adj.some(a => a.transaction_id === c2.txn && a.action === 'refund'));
  assert.equal((await shop(p.uid)).vip.until, m1);
});

test('the monthly pick: one per paid month, from the collection, kept after the membership ends', async () => {
  const p = await player(), q = await player(), t0 = Date.now() - H, m1 = t0 + 30 * DAY;
  await rejects(call(q, { step: 'pick', key: 'p-moire' }), 'vip_required');
  const c = await call(p, { step: 'checkout', product: 'vip' });
  await hook('transaction.completed', pay(c.txn, { sub: rid('sub'), period: { s: t0, e: m1 } }));
  await assert.rejects(call(p, { step: 'pick', key: 'bg-founder' }), e => e.status === 'INVALID_ARGUMENT');
  const r = await call(p, { step: 'pick', key: 'p-moire' });
  assert.equal(r.key, 'p-moire'); assert.equal(r.period.s, t0);
  await rejects(call(p, { step: 'pick', key: 'f-ribbon' }), 'picked');
  assert.ok((await finery(p.uid)).c.includes('p-moire'));
  /* the month refunded: no membership, the pick stays */
  await hook('adjustment.created', { id: rid('adj'), action: 'refund', type: 'full', status: 'approved', transaction_id: c.txn });
  const s = await shop(p.uid);
  assert.equal(s.vip, undefined); assert.deepEqual(Object.values(s.picks), ['p-moire']); assert.deepEqual((await finery(p.uid)).c, ['p-moire']);
});

/* a pack every paid month (docs/shop.md; the rules by themselves: test/club-pack.test.mjs) */
test('the Club’s monthly pack: one permanent pack a paid month, chosen once, kept after leaving, gone with a refund; none for free days', async () => {
  const p = await player(), q = await player(), t0 = Date.now() - H, m1 = t0 + 30 * DAY, sub = rid('sub'), wait = () => new Promise(r => setTimeout(r, 2100));
  await rejects(call(q, { step: 'cpack', p: 'medpack' }), 'vip_required');
  const c = await call(p, { step: 'checkout', product: 'vip' });
  await hook('transaction.completed', pay(c.txn, { sub, period: { s: t0, e: m1 } }));
  const per = (await shop(p.uid)).vip.per; assert.equal(per.at(-1).k, c.txn, 'the month is called by its payment');
  for (const x of ['founder', 'signpack', 'winterpack', 'vip', 'pppass', 'nothing', '']) await assert.rejects(call(p, { step: 'cpack', p: x }), e => e.status === 'INVALID_ARGUMENT', x);
  const r = await call(p, { step: 'cpack', p: 'medpack' }); assert.equal(r.p, 'medpack'); assert.equal(r.month, c.txn);
  let s = await shop(p.uid); assert.ok(s.owns.medpack > t0); assert.equal(s.packs[c.txn].p, 'medpack'); const pub = new Set((await finery(p.uid)).c);
  assert.ok(CATALOGUE.products.medpack.grants.some(id => pub.has(id)), 'its pieces are on the public list');
  assert.ok((await db.doc('shopPerkUse/' + p.uid).get()).get('pack') > 0, 'counted as a use');
  /* the answer lost on the way: asked again, answered again. Another: not this month */
  await wait(); assert.equal((await call(p, { step: 'cpack', p: 'medpack' })).month, c.txn); await wait(); await rejects(call(p, { step: 'cpack', p: 'orpack' }), 'cpack_chosen');
  /* the next month: another choice; what it has already is refused, by purchase, by choice, or inside something owned */
  const own = await call(p, { step: 'checkout', product: 'orpack' }); await hook('transaction.completed', pay(own.txn));
  const r2 = rid('txn'); await hook('transaction.completed', { ...pay(c.txn, { sub, period: { s: m1, e: m1 + 30 * DAY } }), id: r2, origin: 'subscription_recurring', created_at: new Date().toISOString() });
  s = await shop(p.uid); assert.ok(s.packs[c.txn], 'kept at every settling');
  await wait(); await rejects(call(p, { step: 'cpack', p: 'retropack' }), 'cpack_chosen'); /* paid ahead: its choice opens with the month */
  /* refunded: the month goes, and its pack with it; the bought one stays */
  await hook('adjustment.created', { id: rid('adj'), action: 'refund', type: 'full', status: 'approved', transaction_id: c.txn });
  s = await shop(p.uid); assert.equal(s.owns.medpack, undefined); assert.ok(s.owns.orpack);
  /* a membership an admin gives: the Club, and no pack */
  await db.doc('shopComp/' + q.uid).set({ at: t0, until: t0 + 30 * DAY });
  const qb = await call(q, { step: 'checkout', product: 'cbpack' }); await hook('transaction.completed', pay(qb.txn)); /* settles the account */
  assert.equal((await shop(q.uid)).vip.plan, 'comp'); await wait(); await rejects(call(q, { step: 'cpack', p: 'medpack' }), 'cpack_paid');
});

test('what stands in the seal: the arms, or the quill the player prefers, published with the seal', async () => {
  const p = await player(), t0 = Date.now() - H, c = await call(p, { step: 'checkout', product: 'vip' });
  await hook('transaction.completed', pay(c.txn, { sub: rid('sub'), period: { s: t0, e: t0 + 30 * DAY } }));
  assert.ok((await finery(p.uid)).cl && !('q' in (await finery(p.uid)).cl));
  assert.deepEqual(await call(p, { step: 'seal', q: true }), { ok: true, q: true }); assert.equal((await finery(p.uid)).cl.q, 1); assert.equal((await shop(p.uid)).sealq, true);
  await new Promise(r => setTimeout(r, 2100)); await call(p, { step: 'seal', id: '' }); assert.equal((await finery(p.uid))?.cl ?? null, null, 'no seal shown'); assert.equal((await shop(p.uid)).sealq, true, 'the choice is kept');
  await new Promise(r => setTimeout(r, 2100)); await call(p, { step: 'seal', id: 'auto' }); assert.equal((await finery(p.uid)).cl.q, 1);
  await new Promise(r => setTimeout(r, 2100)); await call(p, { step: 'seal', q: false }); assert.ok(!('q' in (await finery(p.uid)).cl)); assert.ok(!('sealq' in (await shop(p.uid))));
});

test('the collection grows on its day, a month’s choice stays open five weeks, and a missed one can still be made', async () => {
  const drop = CATALOGUE.products.vip.drops[0], first = Date.parse(drop.from), now0 = first - DAY;
  await config({ skew: now0 - Date.now() });
  try {
    /* one paid month that ended ten days ago, with no choice made for it */
    const p = await player(), t0 = now0 - 40 * DAY, m1 = now0 - 10 * DAY;
    const c = await call(p, { step: 'checkout', product: 'vip' });
    await hook('transaction.completed', pay(c.txn, { sub: rid('sub'), period: { s: t0, e: m1 } }));
    assert.ok((await shop(p.uid)).vip.until < now0, 'no longer a member');
    await rejects(call(p, { step: 'pick', key: drop.ids[0] }), 'not_yet');
    await assert.rejects(call(p, { step: 'pick', key: 'not-a-piece' }), e => e.status === 'INVALID_ARGUMENT');
    /* the first of the month: the new pieces can be chosen, for the month still open */
    await config({ skew: first + H - Date.now() });
    const r = await call(p, { step: 'pick', key: drop.ids[0] });
    assert.equal(r.period.s, t0);
    assert.ok((await finery(p.uid)).c.includes(drop.ids[0]));
    await rejects(call(p, { step: 'pick', key: 'p-moire' }), 'vip_required');
    /* five weeks after the month ended, a choice not made lapses */
    const q = await player(), d = await call(q, { step: 'checkout', product: 'vip' });
    await config({ skew: m1 + 35 * DAY + H - Date.now() });
    await hook('transaction.completed', pay(d.txn, { sub: rid('sub'), period: { s: t0, e: m1 } }));
    await rejects(call(q, { step: 'pick', key: 'p-moire' }), 'vip_required');
  } finally { await config(); }
});

test('Chancery seals: the best held shown until the player chooses, held by months of membership, published for every game, none kept, the best again', async () => {
  const later = () => new Promise(r => setTimeout(r, 2100));
  /* a member of one month: the wax seal, not yet brass */
  const p = await player(), t0 = Date.now() - H, sp = rid('sub');
  const c = await call(p, { step: 'checkout', product: 'vip' });
  await hook('transaction.completed', pay(c.txn, { sub: sp, period: { s: t0, e: t0 + 30 * DAY } }));
  await assert.rejects(call(p, { step: 'seal', id: 'csl-nope' }), e => e.status === 'INVALID_ARGUMENT');
  await rejects(call(p, { step: 'seal', id: 'csl-brass' }), 'seal_locked');
  await later();
  /* before any choice: the best seal held, published for every game with d (the games work the best out again) */
  assert.deepEqual((await finery(p.uid)).cl, { s: 'csl-member', u: t0 + 30 * DAY, m: 1, f: [], d: 1 }, 'a new member shows the wax seal');
  assert.ok(!('seal' in (await shop(p.uid))), 'no choice is recorded'); assert.equal((await shop(p.uid)).sv, SEAL_V);
  const r = await call(p, { step: 'seal', id: 'csl-member' });
  assert.equal(r.seal, 'csl-member');
  assert.equal((await shop(p.uid)).seal, 'csl-member');
  const f = await finery(p.uid);
  assert.deepEqual(f.cl, { s: 'csl-member', u: t0 + 30 * DAY, m: 1, f: [] }); assert.deepEqual(f.c, []); assert.equal(f.reg, 'meridian');
  await rejects(call(p, { step: 'seal', id: '' }), 'RESOURCE_EXHAUSTED');
  /* a pick keeps the seal's figures */
  await call(p, { step: 'pick', key: 'p-moire' });
  assert.deepEqual((await finery(p.uid)).cl.s, 'csl-member');
  /* a later notification keeps the choice */
  await hook('subscription.updated', P.subs.get(sp));
  assert.equal((await shop(p.uid)).seal, 'csl-member'); assert.equal((await finery(p.uid)).cl.s, 'csl-member');
  await later();
  await call(p, { step: 'seal', id: '' });
  const g = await finery(p.uid);
  assert.ok(!('cl' in g), 'taken down'); assert.deepEqual(g.c, ['p-moire']);
  /* none stays chosen: a later notification works the record out again and leaves it down */
  assert.equal((await shop(p.uid)).seal, '');
  await hook('subscription.updated', P.subs.get(sp));
  assert.equal((await shop(p.uid)).seal, '', 'none is kept'); assert.ok(!('cl' in (await finery(p.uid))), 'and nothing is published');
  /* and back to the best held, as before any choice */
  await later();
  assert.equal((await call(p, { step: 'seal', id: 'auto' })).seal, 'auto');
  assert.ok(!('seal' in (await shop(p.uid))), 'the choice is gone');
  assert.deepEqual((await finery(p.uid)).cl, { s: 'csl-member', u: t0 + 30 * DAY, m: 1, f: [], d: 1 });
  /* a member worked out before the default (no sv, nothing published): its first status publishes it */
  await db.doc('shop/' + p.uid).update({ sv: FieldValue.delete() });
  await db.doc('finery/' + p.uid).update({ cl: FieldValue.delete() });
  await call(p, { step: 'status' });
  assert.equal((await shop(p.uid)).sv, SEAL_V, 'worked out again once');
  assert.deepEqual((await finery(p.uid)).cl, { s: 'csl-member', u: t0 + 30 * DAY, m: 1, f: [], d: 1 }, 'its seal shown for every game');
  /* three months of membership: brass; a record kept before months were counted is counted once on status. The year
     begins on 31 August and the server's clock stands 70 days later, so its months cross the 30ths and February the same
     way whatever day this runs (a year begun on the 29th–31st once came to thirteen months) */
  const y0 = Date.UTC(2026, 7, 31, 10), y1 = y0 + 365 * DAY;
  await config({ skew: y0 + 70 * DAY - Date.now() });
  try {
    const q = await player();
    const d = await call(q, { step: 'checkout', product: 'vipyear' }), sub = rid('sub');
    await hook('transaction.completed', pay(d.txn, { at: y0, sub, period: { s: y0, e: y1 } }));
    const v = (await shop(q.uid)).vip;
    assert.equal(v.m, 3, '31 August, 30 September and 31 October have begun'); assert.equal(v.n, 12, 'twelve months, not a thirteenth');
    assert.deepEqual(v.f.slice(0, 4), [Date.UTC(2026, 10, 30, 10), Date.UTC(2026, 11, 31, 10), Date.UTC(2027, 0, 31, 10), Date.UTC(2027, 1, 28, 10)]);
    await db.doc('shop/' + q.uid).update({ 'vip.m': FieldValue.delete() });
    await call(q, { step: 'status' });
    assert.equal((await shop(q.uid)).vip.m, 3, 'counted again');
    await call(q, { step: 'seal', id: 'csl-brass' });
    await later();
    await rejects(call(q, { step: 'seal', id: 'csl-silver' }), 'seal_locked');
    assert.equal((await finery(q.uid)).cl.s, 'csl-brass'); assert.equal((await finery(q.uid)).cl.f.length, 9, 'the year’s months still to come');
  } finally { await config(); }
  /* not a member at all */
  const x = await player();
  await rejects(call(x, { step: 'seal', id: 'csl-member' }), 'seal_locked');
});

test('reconciliation: a payment whose notification never came is found when the player checks back', async () => {
  const p = await player(), c = await call(p, { step: 'checkout', product: 'idpack' });
  pay(c.txn);
  assert.ok(!(await shop(p.uid)).owns?.idpack);
  await call(p, { step: 'refresh' });
  assert.ok((await shop(p.uid)).owns.idpack);
  await rejects(call(p, { step: 'refresh' }), 'resource-exhausted'.toUpperCase().replace(/-/g, '_'));
});

test('gifts: to a player’s nation a week old, theirs once paid, the giver named, the payer’s billing kept apart', async () => {
  const a = await player(), b = await player();
  await rejects(call(a, { step: 'checkout', product: 'idpack', to: b.uid }), 'gift_new');
  /* the record keeps its founding inside its JSON (src/shim.js encode) */
  await db.doc('nations/' + b.uid).update({ j: JSON.stringify({ reg: 'meridian', name: 'N' + b.uid.slice(0, 6), founded: Date.now() - 8 * DAY }) });
  await rejects(call(a, { step: 'checkout', product: 'idpack', to: a.uid }), 'gift_self');
  await rejects(call(a, { step: 'checkout', product: 'idpack', to: 'nosuchnation0000000000' }), 'gift_unknown');
  await assert.rejects(call(a, { step: 'checkout', product: 'vip', to: b.uid }), e => e.status === 'INVALID_ARGUMENT', 'a subscription is not given');
  await assert.rejects(call(a, { step: 'checkout', product: 'giftvip' }), e => e.status === 'INVALID_ARGUMENT', 'a gifted month needs a nation');
  const c = await call(a, { step: 'checkout', product: 'idpack', to: b.uid });
  assert.equal(c.gift, true);
  assert.equal(P.calls.find(x => x.m === 'POST' && x.p === '/transactions' && x.b.custom_data.to === b.uid).b.custom_data.uid, a.uid);
  assert.deepEqual((await shop(a.uid)).pend || {}, {}, 'a gift is not awaited by the giver');
  assert.equal((await hook('transaction.completed', pay(c.txn, { ctm: 'ctm_giver000000001' }))).status, 200);
  const s = await shop(b.uid);
  assert.ok(s.owns.idpack); assert.equal(s.gifts[0].p, 'idpack'); assert.equal(s.gifts[0].name, 'N' + a.uid.slice(0, 6));
  assert.ok(!(await shop(a.uid)).owns?.idpack, 'the giver does not own it');
  assert.equal((await db.doc('shopAcct/' + a.uid).get()).get('ctm'), 'ctm_giver000000001', 'the Paddle customer stays the payer’s');
  assert.ok(!(await db.doc('shopAcct/' + b.uid).get()).exists, 'the recipient gets no access to the payer’s billing');
  await rejects(call(a, { step: 'checkout', product: 'idpack', to: b.uid }), 'gift_owned');
  /* a month of the Club, given */
  const g = await call(a, { step: 'checkout', product: 'giftvip', to: b.uid });
  await hook('transaction.completed', pay(g.txn, { ctm: 'ctm_giver000000001' }));
  const v = (await shop(b.uid)).vip;
  assert.equal(v.plan, 'gift'); assert.ok(v.until > Date.now() + 27 * DAY); assert.equal(v.renews, 0);
  /* the card pack refunded to the giver: the recipient no longer owns it */
  await hook('adjustment.created', { id: rid('adj'), action: 'refund', type: 'full', status: 'approved', transaction_id: c.txn });
  assert.ok(!(await shop(b.uid)).owns?.idpack);
});

test('the Chancery Club yearly, and the optional products offered only once their price is set', async () => {
  const p = await player();
  await config({ prices: { founder: PRICES.founder, idpack: PRICES.idpack, vip: PRICES.vip } });
  const st = await call(p, { step: 'status' });
  assert.equal(st.on, true, 'the shop opens without the optional prices'); assert.ok(!('vipyear' in st.prices) && !('giftvip' in st.prices));
  await rejects(call(p, { step: 'checkout', product: 'vipyear' }), 'not_on_sale');
  /* the Signature Set and the Season Pass too, on a day both would be on sale: no price, no checkout, alone or in a basket */
  await config({ prices: { founder: PRICES.founder, idpack: PRICES.idpack, vip: PRICES.vip }, skew: Date.UTC(2027, 1, 3) - Date.now() });
  assert.ok(!('signpack' in (await call(p, { step: 'status' })).prices));
  await rejects(call(p, { step: 'checkout', product: 'signpack' }), 'not_on_sale'); await rejects(call(p, { step: 'checkout', product: 'pppass', season: 1 }), 'not_on_sale');
  await rejects(call(p, { step: 'checkout', products: ['idpack', 'signpack'] }), 'not_on_sale');
  await config();
  const c = await call(p, { step: 'checkout', product: 'vipyear' });
  assert.deepEqual(P.calls.find(x => x.m === 'POST' && x.p === '/transactions' && x.b.custom_data.uid === p.uid && x.b.custom_data.product === 'vipyear').b.items, [{ price_id: PRICES.vipyear, quantity: 1 }]);
  const sub = rid('sub'), t0 = Date.now() - H, y1 = t0 + 365 * DAY;
  await hook('transaction.completed', pay(c.txn, { sub, period: { s: t0, e: y1 } }));
  await hook('subscription.created', P.subs.get(sub));
  const v = (await shop(p.uid)).vip;
  assert.equal(v.plan, 'year'); assert.equal(v.until, y1); assert.ok(v.per.length >= 12, 'the year, month by month'); assert.ok(v.per[0].e - v.per[0].s < 32 * DAY);
  await rejects(call(p, { step: 'checkout', product: 'vip' }), 'vip_active');
  await call(p, { step: 'pick', key: 'p-moire' });
  assert.deepEqual(Object.values((await shop(p.uid)).picks), ['p-moire'], 'the first month’s pick');
});

test('a checkout closed without paying stops being awaited when the player checks; one Paddle has taken money for does not', async () => {
  const p = await player();
  await call(p, { step: 'checkout', product: 'idpack' });
  assert.ok((await shop(p.uid)).pend.idpack);
  await call(p, { step: 'refresh' });
  assert.deepEqual((await shop(p.uid)).pend || {}, {}, 'closed unpaid: nothing awaited');
  const q = await player(), d = await call(q, { step: 'checkout', product: 'founder' });
  P.tx.get(d.txn).status = 'paid';
  await call(q, { step: 'refresh' });
  assert.ok((await shop(q.uid)).pend.founder, 'paid, not yet completed: still awaited');
});

test('a purchase this game never opened is refunded; a closing account has its membership cancelled first', async () => {
  const orphan = { id: rid('txn'), status: 'completed', items: [{ price: { id: PRICES.idpack }, quantity: 1 }], customer_id: 'ctm_' + crypto.randomBytes(8).toString('hex'), custom_data: { uid: 'someone-else' }, payments: [{ captured_at: new Date().toISOString() }] };
  P.tx.set(orphan.id, orphan);
  await hook('transaction.completed', orphan);
  assert.ok(P.adj.some(a => a.transaction_id === orphan.id && a.action === 'refund' && /not started from the game/.test(a.reason)));
  assert.equal((await db.doc('shop/someone-else').get()).exists, false, 'custom data never decides an owner');
  const p = await player(), sub = rid('sub'), c = await call(p, { step: 'checkout', product: 'vip' });
  await hook('transaction.completed', pay(c.txn, { sub, period: { s: Date.now() - H, e: Date.now() + 30 * DAY } }));
  await call(p, { step: 'closing' });
  assert.equal(P.subs.get(sub).status, 'canceled');
});

test('a pack that has grown: an owner settled under an older grants version gets the new pieces when the game asks for the status', async () => {
  const p = await player(), c = await call(p, { step: 'checkout', product: 'idpack' });
  await hook('transaction.completed', pay(c.txn));
  assert.deepEqual((await finery(p.uid)).c.sort(), [...CATALOGUE.products.idpack.grants].sort(), 'every piece of the pack, papers too');
  const GV = Math.max(...Object.values(CATALOGUE.products).map(x => x.grantsV || 1));
  assert.equal((await shop(p.uid)).gv, GV);
  /* as an account settled before the pack grew: the first three cards, no version */
  await db.doc('finery/' + p.uid).update({ c: ['cd-ledger', 'cd-atlas', 'cd-civic'] });
  await db.doc('shop/' + p.uid).update({ gv: FieldValue.delete() });
  await call(p, { step: 'status' });
  assert.deepEqual((await finery(p.uid)).c.sort(), [...CATALOGUE.products.idpack.grants].sort(), 'settled again, with the new pieces');
  assert.equal((await shop(p.uid)).gv, GV);
});

test('founders are numbered by when they paid, kept on the Founders’ Wall, and get the Card Pack with the package', async () => {
  const a = await player(), b = await player();
  const ca = await call(a, { step: 'checkout', product: 'founder' }), cb = await call(b, { step: 'checkout', product: 'founder' });
  const t0 = Date.now() - 60000;
  /* the reports may come in any order: each founder gets a number of their own */
  await hook('transaction.completed', pay(cb.txn, { at: t0 + 1000 }));
  await hook('transaction.completed', pay(ca.txn, { at: t0 }));
  const na = (await shop(a.uid)).fno, nb = (await shop(b.uid)).fno;
  assert.ok(na > 0 && nb > 0 && na !== nb, `numbered: ${na}, ${nb}`);
  assert.equal((await finery(a.uid)).fno, na, 'every game can show it');
  const wall = (await db.doc('founders/' + a.uid).get()).data();
  assert.equal(wall.no, na); assert.equal(wall.reg, 'meridian'); assert.ok(wall.n, 'the nation’s name is on the wall');
  /* settling again never moves a number */
  await call(a, { step: 'refresh' }).catch(() => {});
  assert.equal((await shop(a.uid)).fno, na);
  /* the Card Pack comes with the package: its pieces are held, and it is not sold to them again */
  const c = (await finery(a.uid)).c;
  for (const id of CATALOGUE.products.idpack.grants) assert.ok(c.includes(id), id + ' comes with the Founder’s Package');
  await rejects(call(a, { step: 'checkout', product: 'idpack' }), 'owned');
});

test('the Black Friday Pack: €1.99, its three pieces held, gifts allowed, and no checkout after 30 November', async () => {
  assert.equal(CATALOGUE.products.bfpack.amount, 199);
  const until = Date.parse(CATALOGUE.products.bfpack.until);
  /* bought by the server's clock two hours before its end, whatever the day the test runs */
  await config({ skew: until - 2 * H - Date.now() });
  try {
    const p = await player(), c = await call(p, { step: 'checkout', product: 'bfpack' });
    await hook('transaction.completed', pay(c.txn));
    const f = (await finery(p.uid)).c;
    for (const id of ['sh-midnight', 'c-nowl', 'e-nowl', 'cd-midnight', 's-sold', 'p-barcode', 'pn-tag', 'lp-i-receipt', 't-bargain', 'a-midgold']) assert.ok(f.includes(id), id + ' is held');
    await rejects(call(p, { step: 'checkout', product: 'bfpack' }), 'owned');
    /* after the end of 30 November, by the server's clock */
    await config({ skew: until + 3600e3 - Date.now() });
    const q = await player(); await rejects(call(q, { step: 'checkout', product: 'bfpack' }), 'sale_ended');
  } finally { await config(); }
});

test('the Winter Pack: €1.99 and all of its pieces held, sold only from 1 December until the end of 30 December, alone or in a basket', async () => {
  const W = CATALOGUE.products.winterpack, from = Date.parse(W.from), until = Date.parse(W.until);
  assert.equal(W.amount, 199); assert.equal(W.grants.length, 25); assert.ok(W.giftable);
  try {
    await config({ skew: from - H - Date.now() });
    const a = await player();
    await rejects(call(a, { step: 'checkout', product: 'winterpack' }), 'not_yet');
    await rejects(call(a, { step: 'checkout', products: ['winterpack', 'orpack'] }), 'not_yet');
    await config({ skew: from + H - Date.now() });
    const p = await player(), c = await call(p, { step: 'checkout', product: 'winterpack' });
    await hook('transaction.completed', pay(c.txn));
    const f = (await finery(p.uid)).c;
    for (const id of W.grants) assert.ok(f.includes(id), id + ' is held');
    await rejects(call(p, { step: 'checkout', product: 'winterpack' }), 'owned');
    await config({ skew: until - H - Date.now() });
    const q = await player(); assert.ok((await call(q, { step: 'checkout', product: 'winterpack' })).txn, 'the last hour of 30 December');
    await config({ skew: until + H - Date.now() });
    const r = await player(); await rejects(call(r, { step: 'checkout', product: 'winterpack' }), 'sale_ended');
  } finally { await config(); }
});

test('the Old Republic Pack: €2.99 and all of its pieces held', async () => {
  assert.equal(CATALOGUE.products.orpack.amount, 199);assert.equal(CATALOGUE.products.orpack.grants.length, 17);
  const p = await player(), c = await call(p, { step: 'checkout', product: 'orpack' });
  await hook('transaction.completed', pay(c.txn));
  const f = (await finery(p.uid)).c;
  for (const id of CATALOGUE.products.orpack.grants) assert.ok(f.includes(id), id + ' is held');
  await rejects(call(p, { step: 'checkout', product: 'orpack' }), 'owned');
});

test('the Age of Sail Pack: €2.99 and all of its pieces held', async () => {
  assert.equal(CATALOGUE.products.sailpack.amount, 299);assert.equal(CATALOGUE.products.sailpack.grants.length, 17);
  const p = await player(), c = await call(p, { step: 'checkout', product: 'sailpack' });
  await hook('transaction.completed', pay(c.txn));
  const f = (await finery(p.uid)).c;
  for (const id of CATALOGUE.products.sailpack.grants) assert.ok(f.includes(id), id + ' is held');
  await rejects(call(p, { step: 'checkout', product: 'sailpack' }), 'owned');
});

test('the Central Bank Pack: €2.49 and all of its pieces held', async () => {
  assert.equal(CATALOGUE.products.cbpack.amount, 199);assert.equal(CATALOGUE.products.cbpack.grants.length, 17);
  const p = await player(), c = await call(p, { step: 'checkout', product: 'cbpack' });
  await hook('transaction.completed', pay(c.txn));
  const f = (await finery(p.uid)).c;
  for (const id of CATALOGUE.products.cbpack.grants) assert.ok(f.includes(id), id + ' is held');
  await rejects(call(p, { step: 'checkout', product: 'cbpack' }), 'owned');
});

test('a sale: packs at half price as a Paddle discount on their own lines, the Club at its usual price, a checkout reused only under the same sale', async () => {
  const S = CATALOGUE.sale, mid = (Date.parse(S.from) + Date.parse(S.until)) / 2, mine = (p, k) => P.calls.filter(x => x.m === 'POST' && x.p === '/transactions' && x.b.custom_data.uid === p.uid && x.b.custom_data.product === k);
  /* whichever packs the catalogue's sale is for: every one of them (16 Nov 2026) or only those it names (the Spartan
     Pack, 3 Dec 2026). The test read the sale off the catalogue but bought a pack of its own choosing, so a sale that
     named its products left the checkout at full price and the discount undefined. The Founder's Package (17 Dec 2026)
     is not optional, so a pack the sale names is taken whether optional or not. */
  const packs = Object.keys(PRICES).filter(k => { const q = CATALOGUE.products[k] || {}; return q.kind === 'once' && (q.optional || saleOff(k, mid)) && (!q.from || Date.parse(q.from) <= mid) && (!q.until || mid < Date.parse(q.until)); });
  const on = packs.filter(k => saleOff(k, mid)), off = packs.filter(k => !saleOff(k, mid));
  assert.ok(on.length, 'at its midpoint the sale is on: ' + JSON.stringify([on, off]));
  await config({ skew: mid - Date.now() });
  const p = await player();
  const c = await call(p, { step: 'checkout', product: on[0] }), made = mine(p, on[0])[0];
  assert.deepEqual(made.b.items, [{ price_id: PRICES[on[0]], quantity: 1 }], 'the line keeps its own price');
  assert.deepEqual({ ...made.b.discount, description: '' }, { description: '', type: 'percentage', amount: String(S.pct), restrict_to: [PRICES[on[0]]] });
  assert.match(made.b.discount.description, /^Edictum sale: \d+% off .+ until \d{4}-\d\d-\d\d$/);
  assert.ok(made.b.discount.description.startsWith('Edictum sale: ' + S.pct + '% off '), 'the discount names the sale and its percentage: ' + made.b.discount.description);
  assert.equal((await db.doc('shopCheckouts/' + c.txn).get()).get('sale'), S.pct + '@' + Date.parse(S.until), 'the checkout knows its sale');
  assert.equal((await call(p, { step: 'checkout', product: on[0] })).txn, c.txn, 'two tabs, one bill, at the sale price');
  /* a basket: the lines on sale carry the discount, the rest are billed in full */
  /* one on sale and one at full price; when the sale is for every pack (16 Nov 2026) there is nothing at full price,
     so take a second one on sale and let the assertion below follow it */
  const bag = [on[0], off[0] || on[1]];
  assert.ok(bag[1] && bag[0] !== bag[1], 'two packs for the basket: ' + JSON.stringify(bag));
  const b = await call(p, { step: 'checkout', products: bag }), bm = mine(p, 'basket')[0];
  assert.match(b.txn, /^txn_/);
  assert.deepEqual([...((bm.b.discount || {}).restrict_to || [])].sort(), bag.filter(k => saleOff(k, mid)).map(k => PRICES[k]).sort(), 'only the lines on sale');
  await call(p, { step: 'checkout', product: 'vip' });
  assert.equal(mine(p, 'vip')[0].b.discount, undefined, 'the Chancery Club is not on sale');
  /* after the sale, the sale's checkout is not reused: a new one opens at the full price */
  await config({ skew: Date.parse(S.until) + H - Date.now() });
  const c2 = await call(p, { step: 'checkout', product: on[0] });
  assert.notEqual(c2.txn, c.txn); assert.equal(mine(p, on[0]).at(-1).b.discount, undefined);
  await config();
});

test('a basket: several packs in one checkout at the server’s prices, the same basket reused, each delivered, refusals named', async () => {
  const p = await player();
  const c = await call(p, { step: 'checkout', products: ['sailpack', 'orpack'], prices: [1] });
  assert.match(c.txn, /^txn_/); assert.deepEqual(c.products, ['orpack', 'sailpack'], 'in the Shop’s order');
  const made = P.calls.find(x => x.m === 'POST' && x.p === '/transactions' && x.b.custom_data.uid === p.uid);
  assert.deepEqual(made.b.items, [{ price_id: PRICES.orpack, quantity: 1 }, { price_id: PRICES.sailpack, quantity: 1 }], 'one line each, the server’s prices');
  assert.equal(made.b.custom_data.product, 'basket'); assert.deepEqual(made.b.custom_data.products, ['orpack', 'sailpack']);
  assert.equal((await call(p, { step: 'checkout', products: ['orpack', 'sailpack'] })).txn, c.txn, 'two tabs, one bill');
  const pend = (await shop(p.uid)).pend; assert.ok(pend.orpack && pend.sailpack, 'awaiting confirmation for each');
  /* what a basket may not hold: refused before Paddle hears of it */
  const n = P.calls.length;
  await rejects(call(p, { step: 'checkout', products: ['orpack', 'vip'] }), 'basket_alone');
  await rejects(call(p, { step: 'checkout', products: ['orpack', 'giftvip'] }), 'basket_alone');
  await rejects(call(p, { step: 'checkout', products: ['founder', 'idpack'] }), 'basket_included');
  for (const bad of [[], ['orpack', 'orpack'], ['orpack', 'gold-bars'], Array(11).fill('orpack')]) await assert.rejects(call(p, { step: 'checkout', products: bad }), e => e.status === 'INVALID_ARGUMENT', JSON.stringify(bad));
  await assert.rejects(call(p, { step: 'checkout', products: ['orpack', 'sailpack'], to: p.uid }), e => e.status === 'INVALID_ARGUMENT', 'a gift is bought on its own');
  const guest = await player(false);
  await rejects(call(guest, { step: 'checkout', products: ['orpack', 'sailpack'] }), 'email_required');
  await rejects(call(guest, { step: 'checkout', products: ['orpack', 'vip'], email: 'pat@example.test' }), 'basket_alone');
  assert.equal(P.calls.length, n);
  /* paid: everything in it is owned, and every game shows it */
  await hook('transaction.completed', pay(c.txn));
  const s = await shop(p.uid);
  assert.ok(s.owns.orpack && s.owns.sailpack); assert.deepEqual(s.pend, {});
  assert.deepEqual((await finery(p.uid)).c.sort(), [...CATALOGUE.products.orpack.grants, ...CATALOGUE.products.sailpack.grants].sort());
  const rec = (await db.doc('shopTx/' + c.txn).get()).data();
  assert.equal(rec.product, 'basket'); assert.deepEqual(rec.products, ['orpack', 'sailpack']); assert.equal(rec.items.length, 2); assert.equal(rec.total, CATALOGUE.products.orpack.amount + CATALOGUE.products.sailpack.amount);
  /* something owned cannot go in a basket again, and is named */
  await assert.rejects(call(p, { step: 'checkout', products: ['cbpack', 'sailpack'] }), e => e.code === 'owned' && /Age of Sail/.test(e.message));
  /* one product is an ordinary checkout */
  const one = await call(p, { step: 'checkout', products: ['cbpack'] });
  assert.equal((await db.doc('shopCheckouts/' + one.txn).get()).get('product'), 'cbpack');
});

test('a basket refunded one line at a time: that line goes, the rest stays; the whole basket refunded takes all of it', async () => {
  const p = await player(), c = await call(p, { step: 'checkout', products: ['orpack', 'cbpack'] }), t = pay(c.txn);
  await hook('transaction.completed', t);
  const [orLine, cbLine] = t.details.line_items;
  /* shaped as Paddle's dashboard sends it: partial, the one line in full */
  const a = { id: rid('adj'), action: 'refund', type: 'partial', status: 'pending_approval', transaction_id: c.txn, items: [{ id: rid('adjitm'), type: 'full', amount: '249', item_id: cbLine.id }] };
  await hook('adjustment.created', a);
  let s = await shop(p.uid);
  assert.ok(s.owns.orpack && !s.owns.cbpack, 'the refunded line only');
  await hook('adjustment.updated', { ...a, status: 'approved' });
  s = await shop(p.uid);
  assert.ok(s.owns.orpack && !s.owns.cbpack);
  assert.ok(!(await finery(p.uid)).c.includes('cn-deco') && (await finery(p.uid)).c.includes('sh-scutum'));
  /* the rest of it refunded too */
  await hook('adjustment.created', { ...a, id: rid('adj'), status: 'approved', items: [{ id: rid('adjitm'), type: 'full', amount: '299', item_id: orLine.id }] });
  assert.ok(!(await shop(p.uid)).owns?.orpack);
  /* another basket, refunded whole */
  const q = await player(), d = await call(q, { step: 'checkout', products: ['orpack', 'sailpack'] });
  await hook('transaction.completed', pay(d.txn));
  await hook('adjustment.created', { id: rid('adj'), action: 'refund', type: 'full', status: 'approved', transaction_id: d.txn });
  s = await shop(q.uid);
  assert.ok(!s.owns?.orpack && !s.owns?.sailpack); assert.equal(await finery(q.uid), undefined);
});

test('a pack paid twice, on its own and in a basket: only that line of the basket is refunded, the rest delivered', async () => {
  const p = await player();
  const single = await call(p, { step: 'checkout', product: 'orpack' }), bag = await call(p, { step: 'checkout', products: ['orpack', 'sailpack'] });
  assert.notEqual(single.txn, bag.txn);
  await hook('transaction.completed', pay(single.txn, { at: Date.now() - 60000 }));
  const t = pay(bag.txn);
  await hook('transaction.completed', t);
  const orLine = t.details.line_items.find(l => l.price_id === PRICES.orpack);
  const asked = await until(() => P.adj.find(x => x.transaction_id === bag.txn));
  assert.equal(asked.action, 'refund'); assert.equal(asked.type, 'partial'); assert.deepEqual(asked.items, [{ item_id: orLine.id, type: 'full' }]);
  assert.ok(!P.adj.some(x => x.transaction_id === single.txn), 'the first payment stands');
  let s = await shop(p.uid);
  assert.ok(s.owns.orpack && s.owns.sailpack, 'everything delivered');
  assert.ok(s.notes.some(x => x.k === 'duplicate' && x.p === 'orpack'));
  /* asked once: another report changes nothing */
  const before = P.adj.length;
  await hook('transaction.completed', t);
  assert.equal(P.adj.length, before);
  assert.equal(Object.values((await db.doc('shopTx/' + bag.txn).get()).get('refundItems')).length, 1);
  /* Paddle approves the line's refund (as it reports it): the Old Republic Pack stays, from the first payment */
  await hook('adjustment.updated', { ...asked, status: 'approved', items: [{ id: rid('adjitm'), type: 'full', amount: '299', item_id: orLine.id }] });
  s = await shop(p.uid);
  assert.equal(s.owns.orpack, Date.parse(P.tx.get(single.txn).billed_at)); assert.ok(s.owns.sailpack);
});

test('a basket closed without paying stops being awaited; paid and not yet completed, each of it is still awaited', async () => {
  const p = await player();
  await call(p, { step: 'checkout', products: ['orpack', 'cbpack'] });
  await call(p, { step: 'refresh' });
  assert.deepEqual((await shop(p.uid)).pend || {}, {});
  const q = await player(), d = await call(q, { step: 'checkout', products: ['orpack', 'cbpack'] });
  P.tx.get(d.txn).status = 'paid';
  await call(q, { step: 'refresh' });
  const pend = (await shop(q.uid)).pend;
  assert.ok(pend.orpack && pend.cbpack);
});

test('the Tulip Mania Pack: €2.99 and all of its pieces held', async () => {
  assert.equal(CATALOGUE.products.tulippack.amount, 199);assert.equal(CATALOGUE.products.tulippack.grants.length, 18);
  const p = await player(), c = await call(p, { step: 'checkout', product: 'tulippack' });
  await hook('transaction.completed', pay(c.txn));
  const f = (await finery(p.uid)).c;
  for (const id of CATALOGUE.products.tulippack.grants) assert.ok(f.includes(id), id + ' is held');
  await rejects(call(p, { step: 'checkout', product: 'tulippack' }), 'owned');
});

test('the Cartographer’s Pack: €3.99 and all of its pieces held', async () => {
  assert.equal(CATALOGUE.products.cartopack.amount, 199);assert.equal(CATALOGUE.products.cartopack.grants.length, 20);
  const p = await player(), c = await call(p, { step: 'checkout', product: 'cartopack' });
  await hook('transaction.completed', pay(c.txn));
  const f = (await finery(p.uid)).c;
  for (const id of CATALOGUE.products.cartopack.grants) assert.ok(f.includes(id), id + ' is held');
  await rejects(call(p, { step: 'checkout', product: 'cartopack' }), 'owned');
});

test('Embassy Stationery: €2.49 and all of its pieces held', async () => {
  assert.equal(CATALOGUE.products.embpack.amount, 199);assert.equal(CATALOGUE.products.embpack.grants.length, 18);
  const p = await player(), c = await call(p, { step: 'checkout', product: 'embpack' });
  await hook('transaction.completed', pay(c.txn));
  const f = (await finery(p.uid)).c;
  for (const id of CATALOGUE.products.embpack.grants) assert.ok(f.includes(id), id + ' is held');
  await rejects(call(p, { step: 'checkout', product: 'embpack' }), 'owned');
});

test('the Mayan Pack: €3.99 and all of its pieces held, the portrait pieces on the finery list for others to see', async () => {
  assert.equal(CATALOGUE.products.mayapack.amount, 199);assert.equal(CATALOGUE.products.mayapack.grants.length, 20);
  const p = await player(), c = await call(p, { step: 'checkout', product: 'mayapack' });
  await hook('transaction.completed', pay(c.txn));
  const f = (await finery(p.uid)).c;
  for (const id of CATALOGUE.products.mayapack.grants) assert.ok(f.includes(id), id + ' is held');
  assert.ok(['rp-quetzal', 'rp-fretring', 'rp-jade'].every(id => f.includes(id)), 'a headdress, the ring and the ink');
  await rejects(call(p, { step: 'checkout', product: 'mayapack' }), 'owned');
});

test('the African Kingdoms Pack: €2.99 and all of its pieces held, the portrait pieces on the finery list for others to see', async () => {
  assert.equal(CATALOGUE.products.afripack.amount, 199);assert.equal(CATALOGUE.products.afripack.grants.length, 20);
  const p = await player(), c = await call(p, { step: 'checkout', product: 'afripack' });
  await hook('transaction.completed', pay(c.txn));
  const f = (await finery(p.uid)).c;
  for (const id of CATALOGUE.products.afripack.grants) assert.ok(f.includes(id), id + ' is held');
  assert.ok(['rp-gele', 'rp-plaque', 'e-sankofa', 'sh-zimbabwe'].every(id => f.includes(id)), 'the gele, the ring, the emblem and the shield');
  await rejects(call(p, { step: 'checkout', product: 'afripack' }), 'owned');
});

test('the Saga Pack: €1.99 and all thirty-two of its pieces held, the office and the anthem style on the finery list the server asks', async () => {
  const S = CATALOGUE.products.sagapack; assert.equal(S.amount, 199); assert.equal(S.grants.length, 32); assert.ok(S.optional && S.giftable);
  const p = await player(), c = await call(p, { step: 'checkout', product: 'sagapack' });
  assert.ok(!((await finery(p.uid)) || { c: [] }).c.includes('an-skald'), 'nothing before it is paid');
  await hook('transaction.completed', pay(c.txn));
  const f = (await finery(p.uid)).c;
  for (const id of S.grants) assert.ok(f.includes(id), id + ' is held');
  assert.ok(f.includes('of-meadhall') && f.includes('an-skald'), 'what the office and functions/civic.js look for');
  await rejects(call(p, { step: 'checkout', product: 'sagapack' }), 'owned');
});

test('the Retro Pack: €1.99 and all thirty-seven of its pieces held, four card backs among them, the office and the anthem style on the finery list the server asks', async () => {
  const S = CATALOGUE.products.retropack; assert.equal(S.amount, 199); assert.equal(S.grants.length, 37); assert.ok(S.optional && S.giftable);
  const p = await player(), c = await call(p, { step: 'checkout', product: 'retropack' });
  assert.ok(!((await finery(p.uid)) || { c: [] }).c.includes('an-rink'), 'nothing before it is paid');
  await hook('transaction.completed', pay(c.txn));
  const f = (await finery(p.uid)).c;
  for (const id of S.grants) assert.ok(f.includes(id), id + ' is held');
  assert.ok(f.includes('of-lounge') && f.includes('an-rink'), 'what the office and functions/civic.js look for');
  await rejects(call(p, { step: 'checkout', product: 'retropack' }), 'owned');
});

test('the Medieval Pack: €1.99 and all thirty-four of its pieces held, the office and the anthem style on the finery list the server asks', async () => {
  const S = CATALOGUE.products.medpack; assert.equal(S.amount, 199); assert.equal(S.grants.length, 34); assert.ok(S.optional && S.giftable);
  const p = await player(), c = await call(p, { step: 'checkout', product: 'medpack' });
  assert.ok(!((await finery(p.uid)) || { c: [] }).c.includes('an-macabre'), 'nothing before it is paid');
  await hook('transaction.completed', pay(c.txn));
  const f = (await finery(p.uid)).c;
  for (const id of S.grants) assert.ok(f.includes(id), id + ' is held');
  assert.ok(f.includes('of-scriptorium') && f.includes('an-macabre'), 'what the office and functions/civic.js look for');
  await rejects(call(p, { step: 'checkout', product: 'medpack' }), 'owned');
});

test('the Floating World Pack: €1.99 and all thirty-four of its pieces held, the office and the anthem style on the finery list the server asks', async () => {
  const S = CATALOGUE.products.floatpack; assert.equal(S.amount, 199); assert.equal(S.grants.length, 34); assert.ok(S.optional && S.giftable);
  const p = await player(), c = await call(p, { step: 'checkout', product: 'floatpack' });
  assert.ok(!((await finery(p.uid)) || { c: [] }).c.includes('an-matsuri'), 'nothing before it is paid');
  await hook('transaction.completed', pay(c.txn));
  const f = (await finery(p.uid)).c;
  for (const id of S.grants) assert.ok(f.includes(id), id + ' is held');
  assert.ok(f.includes('of-teahouse') && f.includes('an-matsuri'), 'what the office and functions/civic.js look for');
  await rejects(call(p, { step: 'checkout', product: 'floatpack' }), 'owned');
});

test('the State Banquet Pack: €1.99 and all thirty-four of its pieces held, the office and the anthem style on the finery list the server asks', async () => {
  const S = CATALOGUE.products.banqpack; assert.equal(S.amount, 199); assert.equal(S.grants.length, 34); assert.ok(S.optional && S.giftable);
  const p = await player(), c = await call(p, { step: 'checkout', product: 'banqpack' });
  assert.ok(!((await finery(p.uid)) || { c: [] }).c.includes('an-tablemusic'), 'nothing before it is paid');
  await hook('transaction.completed', pay(c.txn));
  const f = (await finery(p.uid)).c;
  for (const id of S.grants) assert.ok(f.includes(id), id + ' is held');
  assert.ok(f.includes('of-kitchen') && f.includes('an-tablemusic'), 'what the office and functions/civic.js look for');
  await rejects(call(p, { step: 'checkout', product: 'banqpack' }), 'owned');
});

test('the Stained Glass Pack: €1.99 and all thirty-seven of its pieces held, the office and the three card backs on the finery list the server asks', async () => {
  const S = CATALOGUE.products.glasspack; assert.equal(S.amount, 199); assert.equal(S.grants.length, 37); assert.ok(S.optional && S.giftable);
  const p = await player(), c = await call(p, { step: 'checkout', product: 'glasspack' });
  assert.ok(!((await finery(p.uid)) || { c: [] }).c.includes('cv-patron'), 'nothing before it is paid');
  await hook('transaction.completed', pay(c.txn));
  const f = (await finery(p.uid)).c;
  for (const id of S.grants) assert.ok(f.includes(id), id + ' is held');
  assert.ok(f.includes('of-chapel') && ['pb-tortoisehare', 'pb-mothlamp', 'pb-peacock'].every(id => f.includes(id)), 'what the office and functions/parpari-core.js look for');
  await rejects(call(p, { step: 'checkout', product: 'glasspack' }), 'owned');
});

test('the founders’ thank-you gift: a founder chooses one pack, once, while the offer runs; a pack owned or a non-founder is refused', async t => {
  await config({ skew: FOUNDER_GIFT.until - H - Date.now() });
  t.after(() => config());
  const founder = async () => { const p = await player(), c = await call(p, { step: 'checkout', product: 'founder' }); await hook('transaction.completed', pay(c.txn)); return p; };
  const other = await player();
  await rejects(call(other, { step: 'fgift', p: 'cbpack' }), 'fgift_founders');
  assert.equal((await db.doc('shopFGift/' + other.uid).get()).exists, false);
  const f = await founder();
  await assert.rejects(call(f, { step: 'fgift', p: 'bfpack' }), e => e.status === 'INVALID_ARGUMENT', 'only the offer’s packs');
  await assert.rejects(call(f, { step: 'fgift', p: 'founder' }), e => e.status === 'INVALID_ARGUMENT');
  assert.deepEqual(await call(f, { step: 'fgift', p: 'sailpack' }), { ok: true, p: 'sailpack' });
  const s = await shop(f.uid);
  assert.ok(s.owns.sailpack, 'owned'); assert.equal(s.fg, 'sailpack', 'the game knows it was the gift');
  const fin = (await finery(f.uid)).c;
  for (const id of CATALOGUE.products.sailpack.grants) assert.ok(fin.includes(id), id + ' is shown to other players');
  const g = (await db.doc('shopFGift/' + f.uid).get()).data();
  assert.equal(g.p, 'sailpack'); assert.equal(g.reg, 'meridian'); assert.ok(g.fno > 0, 'the founder’s number, for the statistics'); assert.ok(g.at > 0);
  /* once only, and the pack is not sold or given to them again */
  await new Promise(r => setTimeout(r, 2100));
  await rejects(call(f, { step: 'fgift', p: 'orpack' }), 'fgift_chosen');
  await rejects(call(f, { step: 'checkout', product: 'sailpack' }), 'owned');
  assert.equal((await db.doc('shopFGift/' + f.uid).get()).get('p'), 'sailpack', 'the first choice stands');
  /* a founder who bought a pack already chooses another */
  const h = await founder(), b = await call(h, { step: 'checkout', product: 'orpack' });
  await hook('transaction.completed', pay(b.txn));
  await rejects(call(h, { step: 'fgift', p: 'orpack' }), 'owned');
  await new Promise(r => setTimeout(r, 2100));
  await call(h, { step: 'fgift', p: 'cbpack' });
  const hs = await shop(h.uid);
  assert.ok(hs.owns.orpack && hs.owns.cbpack); assert.equal(hs.fg, 'cbpack'); assert.ok(!(hs.notes || []).some(n => n.k === 'duplicate'), 'nothing refunded');
  /* the Founder's Package refunded: the gift goes with it */
  const fx = (await db.collection('shopTx').where('uid', '==', f.uid).where('product', '==', 'founder').get()).docs[0].id;
  await hook('adjustment.created', { id: rid('adj'), action: 'refund', type: 'full', transaction_id: fx, status: 'approved', items: [] });
  const after = await until(async () => { const x = await shop(f.uid); return !x.owns?.founder && x; });
  assert.ok(after && !after.owns.sailpack, 'the pack left with the package'); assert.equal(after.fg, 'sailpack', 'the choice is still on record');
  /* after the offer ends, by the server's clock */
  const late = await founder();
  await config({ skew: FOUNDER_GIFT.until + H - Date.now() });
  try { await rejects(call(late, { step: 'fgift', p: 'cbpack' }), 'fgift_ended'); } finally { await config(); }
});

/* One Month at the Chancery (functions/shop.js founderDays, founderUse): the Founder's Package's thirty days of the Club */
async function adminAccount() {
  const email = `fdadmin-${crypto.randomUUID()}@example.test`, password = 'test-only-password';
  const u = await auth.createUser({ email, password, emailVerified: true });
  await auth.setCustomUserClaims(u.uid, { admin: true });
  return sign('signInWithPassword', { email, password });
}
async function adminCall(p, data) {
  const r = await fetch(`http://${FN}/${PROJECT}/europe-west1/adminConsole`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + p.token }, body: JSON.stringify({ data }) });
  const b = await r.json(); if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status, code: b.error.details?.code }); return b.result;
}
test('One Month at the Chancery: nothing until an admin switches it on, then every founder gets thirty days once, whatever Paddle repeats', async () => {
  await db.doc('shopMeta/fdays').delete();
  const founder = async () => { const p = await player(), c = await call(p, { step: 'checkout', product: 'founder' }), t = pay(c.txn); await hook('transaction.completed', t); return { p, t }; };
  const early = await founder();
  let s = await shop(early.p.uid);
  assert.ok(s.owns.founder); assert.equal(s.fd, undefined, 'nothing before the gift is switched on'); assert.ok(!s.vip);
  /* the dry run lists who would get them, and gives nothing */
  const admin = await adminAccount();
  await assert.rejects(adminCall(early.p, { op: 'founderDays', mode: 'run' }), e => e.status === 'PERMISSION_DENIED', 'an admin’s alone');
  const dry = await adminCall(admin, { op: 'founderDays', mode: 'dry' });
  assert.equal(dry.on, false); assert.equal(dry.days, 30);
  const row = dry.rows.find(r => r.uid === early.p.uid);
  assert.ok(row && row.owns && !row.fd && !row.renews, JSON.stringify(row)); assert.ok(dry.sum.pending >= 1);
  assert.equal((await db.doc('shopPrize/' + early.p.uid).get()).get('fd'), undefined, 'a dry run gives nothing');
  assert.equal((await db.doc('shopMeta/fdays').get()).exists, false);
  /* the run switches it on and settles the founder: thirty days from now, marked as from before the gift (the letter) */
  const run = await adminCall(admin, { op: 'founderDays', mode: 'run', max: 100 });
  assert.equal(run.on, true); assert.ok(run.ran >= 1);
  s = await shop(early.p.uid);
  assert.ok(s.fd && s.fd.r === 1 && s.fd.bank === 0, JSON.stringify(s.fd));
  assert.equal(s.vip.plan, 'founder'); assert.equal(s.vip.renews, 0);
  assert.ok(Math.abs(s.vip.until - s.fd.at - 30 * DAY) < 2000, 'thirty days');
  const fd1 = (await db.doc('shopPrize/' + early.p.uid).get()).get('fd');
  assert.equal((await db.doc('shopFd/' + early.p.uid).get()).get('ok'), true, 'the outcome is recorded');
  /* a second run, Paddle's notification sent again and the player checking back: given once */
  const again = await adminCall(admin, { op: 'founderDays', mode: 'run', max: 100 });
  assert.equal(again.rows.find(r => r.uid === early.p.uid).fd, fd1);
  await hook('transaction.completed', early.t);
  await call(early.p, { step: 'refresh' });
  assert.equal((await db.doc('shopPrize/' + early.p.uid).get()).get('fd'), fd1, 'one grant per founder');
  assert.ok(Math.abs((await shop(early.p.uid)).vip.until - fd1 - 30 * DAY) < 2000, 'still thirty days, not sixty');
  /* a founder who buys now gets them with the purchase, without the letter */
  const late = await founder();
  s = await shop(late.p.uid);
  assert.ok(s.fd && !s.fd.r && s.vip && s.vip.plan === 'founder', JSON.stringify(s.fd));
  assert.ok((await db.collection('adminAudit').where('action', '==', 'founder_days').get()).docs.length >= 2, 'each run is in the audit log');
  /* the package refunded: the days go with it */
  const fx = (await db.collection('shopTx').where('uid', '==', late.p.uid).where('product', '==', 'founder').get()).docs[0].id;
  await hook('adjustment.created', { id: rid('adj'), action: 'refund', type: 'full', transaction_id: fx, status: 'approved', items: [] });
  const gone = await until(async () => { const x = await shop(late.p.uid); return !x.owns?.founder && x; });
  assert.ok(gone && !gone.vip && !gone.fd, 'no package, no days');
});
test('One Month at the Chancery for a member whose subscription renews: banked, never paid twice; moving the next payment uses them, once', async () => {
  await db.doc('shopMeta/fdays').set({ on: true, at: Date.now() - DAY });
  const p = await player(), t0 = Date.now() - H, m1 = t0 + 30 * DAY, sub = rid('sub');
  const v = await call(p, { step: 'checkout', product: 'vip' });
  await hook('transaction.completed', pay(v.txn, { sub, period: { s: t0, e: m1 } }));
  await hook('subscription.created', P.subs.get(sub));
  const f = await call(p, { step: 'checkout', product: 'founder' });
  await hook('transaction.completed', pay(f.txn));
  let s = await shop(p.uid);
  assert.equal(s.fd.bank, 30, 'banked'); assert.equal(s.vip.until, m1, 'the paid month as it was'); assert.equal(s.vip.renews, m1);
  /* Paddle refuses to move the payment: nothing changes, and it can be asked again */
  P.refuseNext = true;
  try { await rejects(call(p, { step: 'fduse' }), 'shop_unavailable'); } finally { P.refuseNext = false; }
  assert.equal((await db.doc('shopPrize/' + p.uid).get()).get('fdu'), undefined);
  assert.equal((await shop(p.uid)).fd.bank, 30);
  /* moved: the next payment thirty days later, nothing charged for the days between */
  const r = await call(p, { step: 'fduse' });
  assert.equal(r.from, m1); assert.equal(r.to, m1 + 30 * DAY);
  const patch = P.calls.filter(x => x.m === 'PATCH' && x.p === '/subscriptions/' + sub && x.b && x.b.next_billed_at).at(-1);
  assert.equal(patch.b.proration_billing_mode, 'do_not_bill'); assert.equal(Date.parse(patch.b.next_billed_at), m1 + 30 * DAY);
  assert.deepEqual(Object.keys(patch.b).sort(), ['next_billed_at', 'proration_billing_mode'], 'nothing else about the subscription');
  s = await shop(p.uid);
  assert.equal(s.vip.until, m1 + 30 * DAY); assert.equal(s.fd.used, 1); assert.equal(s.fd.bank, 0);
  await rejects(call(p, { step: 'fduse' }), 'fd_none');
  /* Paddle's own word about the new date changes nothing more */
  await hook('subscription.updated', P.subs.get(sub));
  assert.equal((await shop(p.uid)).vip.until, m1 + 30 * DAY);
  /* a non-founder has nothing to use */
  await rejects(call(await player(), { step: 'fduse' }), 'fd_none');
});

test('round five: a basket of packs costs less, the checkout carries a saved-card token, purchases list with invoices, the funnel counts once a day', async () => {
  const p = await player(), ctm = 'ctm_' + crypto.randomBytes(8).toString('hex');
  await db.doc('shopAcct/' + p.uid).set({ ctm });
  const mine = (who, k) => P.calls.filter(x => x.m === 'POST' && x.p === '/transactions' && x.b.custom_data.uid === who.uid && x.b.custom_data.product === k);
  /* two packs in one basket: 15% off both lines */
  const two = await call(p, { step: 'checkout', products: ['orpack', 'cbpack'] }), b2 = mine(p, 'basket')[0].b;
  assert.equal(b2.discount.type, 'percentage'); assert.equal(b2.discount.amount, '15');
  assert.deepEqual([...b2.discount.restrict_to].sort(), [PRICES.orpack, PRICES.cbpack].sort());
  assert.match(b2.discount.description, /^Edictum basket: 15% off 2 packs$/);
  assert.equal((await db.doc('shopCheckouts/' + two.txn).get()).get('sale'), 'b15', 'the checkout knows its discount');
  /* saved cards: a token for the player's own Paddle customer, never anyone else's */
  assert.equal(b2.customer_id, ctm);
  assert.equal(two.auth, 'pca_' + ctm.slice(4));
  assert.ok(P.calls.some(x => x.m === 'POST' && x.p === '/customers/' + ctm + '/auth-token'));
  assert.equal((await call(p, { step: 'checkout', products: ['cbpack', 'orpack'] })).auth, 'pca_' + ctm.slice(4), 'the reused checkout too');
  /* three: 25% off, a checkout of its own */
  const three = await call(p, { step: 'checkout', products: ['orpack', 'cbpack', 'tulippack'] });
  assert.notEqual(three.txn, two.txn); assert.equal(mine(p, 'basket').at(-1).b.discount.amount, '25');
  /* a player Paddle does not know yet: no token */
  const q = await player();
  await db.doc('nations/' + q.uid).update({ j: JSON.stringify({ reg: 'meridian', name: 'N' + q.uid.slice(0, 6), founded: Date.now() - 8 * DAY }) });
  assert.equal((await call(q, { step: 'checkout', product: 'orpack' })).auth, undefined);

  /* Your purchases: the basket paid, and a gift to q */
  await hook('transaction.completed', pay(two.txn, { ctm }));
  const g = await call(p, { step: 'checkout', product: 'idpack', to: q.uid });
  await hook('transaction.completed', pay(g.txn, { ctm }));
  await until(async () => (await db.doc('shopTx/' + two.txn).get()).exists && (await db.doc('shopTx/' + g.txn).get()).exists);
  const mineList = await call(p, { step: 'purchases' });
  assert.deepEqual(mineList.list.map(x => x.txn).sort(), [two.txn, g.txn].sort(), 'what the player paid for, and nothing unpaid');
  const bx = mineList.list.find(x => x.txn === two.txn), gx = mineList.list.find(x => x.txn === g.txn);
  assert.deepEqual(bx.lines.map(l => l.p).sort(), ['cbpack', 'orpack']); assert.equal(bx.cur, 'EUR'); assert.equal(bx.total, 398); assert.equal(bx.gift, ''); assert.equal(bx.invoice, true);
  assert.equal(gx.gift, 'to'); assert.equal(gx.who, 'N' + q.uid.slice(0, 6)); assert.equal(gx.invoice, true);
  await rejects(call(p, { step: 'purchases' }), 'RESOURCE_EXHAUSTED');
  const theirs = await call(q, { step: 'purchases' }), got = theirs.list.find(x => x.txn === g.txn);
  assert.equal(got.gift, 'from'); assert.equal(got.who, 'N' + p.uid.slice(0, 6));
  assert.ok(!('cur' in got) && !('total' in got), 'a gift received shows no price'); assert.equal(got.invoice, false);
  /* the invoice: its payer's alone */
  assert.match((await call(p, { step: 'invoice', txn: two.txn })).url, /^https:\/\/sandbox-invoice\.paddle\.com\//);
  await rejects(call(q, { step: 'invoice', txn: g.txn }), 'not_yours');
  await rejects(call(q, { step: 'invoice', txn: g.txn }), 'RESOURCE_EXHAUSTED');
  await new Promise(r => setTimeout(r, 2100));
  await rejects(call(q, { step: 'invoice', txn: three.txn }), 'not_yours');
  await assert.rejects(call(q, { step: 'invoice', txn: 'nope' }), e => e.status === 'INVALID_ARGUMENT');

  /* the funnel: once a day for each player and step */
  const day = new Date().toISOString().slice(0, 10), fref = db.doc('shopFunnel/' + day), was = (await fref.get()).data() || {};
  for (const s of [{ what: 'view' }, { what: 'view' }, { what: 'drawer', p: 'orpack' }, { what: 'drawer', p: 'orpack' }, { what: 'drawer', p: 'cbpack' }, { what: 'spot', p: 'orpack' }])
    assert.deepEqual(await call(p, { step: 'seen', ...s }), { ok: true });
  const now = (await fref.get()).data();
  assert.equal((now.view || 0) - (was.view || 0), 1); assert.equal((now.drawer || 0) - (was.drawer || 0), 2); assert.equal((now.spot || 0) - (was.spot || 0), 1);
  assert.equal((now.drawerP?.orpack || 0) - (was.drawerP?.orpack || 0), 1); assert.equal((now.spotP?.orpack || 0) - (was.spotP?.orpack || 0), 1);
  assert.deepEqual((await db.doc('shopSeen/' + p.uid).get()).get('k'), ['view', 'drawer.orpack', 'drawer.cbpack', 'spot.orpack']);
  for (const bad of [{ what: 'buy' }, { what: 'drawer' }, { what: 'drawer', p: 'gold-bars' }, { what: 'view', p: 'orpack' }])
    await assert.rejects(call(p, { step: 'seen', ...bad }), e => e.status === 'INVALID_ARGUMENT', JSON.stringify(bad));
});

test('Club round four: the plan every three months, a pause instead of a cancellation, Don’t pause, and coming back', async () => {
  await config();
  const p = await player(), q1 = Date.now() + 2 * H, t0 = addMonths(q1, -3), sub = rid('sub');
  const c = await call(p, { step: 'checkout', product: 'vipq' });
  assert.deepEqual(P.calls.find(x => x.m === 'POST' && x.p === '/transactions' && x.b.custom_data.uid === p.uid && x.b.custom_data.product === 'vipq').b.items, [{ price_id: PRICES.vipq, quantity: 1 }]);
  await hook('transaction.completed', pay(c.txn, { sub, period: { s: t0, e: q1 } }));
  const ps = P.subs.get(sub);ps.items = [{ price: { id: PRICES.vipq } }];
  await hook('subscription.created', ps);
  let v = (await shop(p.uid)).vip;
  assert.equal(v.plan, 'quarter'); assert.equal(v.until, q1); assert.equal(v.n, 3, 'three months counted (the ones older than five weeks are past their pick)');
  /* cancelled in the portal, then paused instead: the cancellation is taken back and the pause set for the end of the paid time */
  Object.assign(ps, { scheduled_change: { action: 'cancel', effective_at: new Date(q1).toISOString() }, updated_at: new Date().toISOString() });
  await hook('subscription.updated', ps);
  await assert.rejects(call(p, { step: 'pause', months: 3 }), e => e.status === 'INVALID_ARGUMENT');
  const r = await call(p, { step: 'pause', months: 1 });
  assert.equal(r.pauseAt, q1); assert.equal(r.resumeAt, addMonths(q1, 1));
  const mine = P.calls.filter(x => x.p.startsWith('/subscriptions/' + sub)), pz = mine.findIndex(x => x.m === 'POST' && x.p.endsWith('/pause'));
  assert.ok(mine.findIndex(x => x.m === 'PATCH' && x.b && x.b.scheduled_change === null) < pz, 'the cancellation taken back first');
  assert.equal(mine[pz].b.effective_from, 'next_billing_period'); assert.equal(Date.parse(mine[pz].b.resume_at), addMonths(q1, 1));
  v = (await shop(p.uid)).vip;
  assert.equal(v.pauseAt, q1); assert.equal(v.resumeAt, addMonths(q1, 1)); assert.ok(!v.cancelAt); assert.equal(v.renews, 0); assert.equal(v.until, q1, 'the paid time runs to its end');
  await new Promise(res => setTimeout(res, 2100));
  await rejects(call(p, { step: 'pause', months: 1 }), 'pause_set');
  /* Don't pause */
  assert.equal((await call(p, { step: 'resume' })).done, 'unpaused');
  assert.ok(!(await shop(p.uid)).vip.pauseAt);
  /* Paddle refuses a pause: nothing changes */
  await new Promise(res => setTimeout(res, 2100));
  P.refusePause = true;await rejects(call(p, { step: 'pause', months: 2 }), 'shop_unavailable');P.refusePause = false;
  assert.ok(!(await shop(p.uid)).vip.pauseAt, 'no pause when Paddle refuses');
  /* paused for two months, and the pause begins: no member, the months kept; joining again is refused, coming back starts a new paid time */
  await new Promise(res => setTimeout(res, 2100));
  await call(p, { step: 'pause', months: 2 });
  Object.assign(ps, { status: 'paused', paused_at: new Date(q1).toISOString(), scheduled_change: { action: 'resume', effective_at: new Date(addMonths(q1, 2)).toISOString() }, next_billed_at: null, updated_at: new Date().toISOString() });
  await config({ skew: 3 * H });
  await hook('subscription.updated', ps);
  v = (await shop(p.uid)).vip;
  assert.equal(v.status, 'paused'); assert.equal(v.until, q1); assert.equal(v.pauseAt, q1); assert.equal(v.resumeAt, addMonths(q1, 2)); assert.equal(v.m, 3, 'three months counted, kept');
  await rejects(call(p, { step: 'checkout', product: 'vip' }), 'vip_paused');
  assert.equal((await call(p, { step: 'resume' })).done, 'back');
  assert.ok(P.calls.some(x => x.m === 'POST' && x.p === '/subscriptions/' + sub + '/resume' && x.b.effective_from === 'immediately'));
  const n0 = Date.parse(ps.current_billing_period.starts_at), n1 = Date.parse(ps.current_billing_period.ends_at);
  const rt = { id: rid('txn'), status: 'completed', origin: 'subscription_recurring', subscription_id: sub, customer_id: ps.customer_id, items: [{ price: { id: PRICES.vipq }, quantity: 1 }], billing_period: { starts_at: new Date(n0).toISOString(), ends_at: new Date(n1).toISOString() }, payments: [{ captured_at: new Date(n0).toISOString() }] };
  P.tx.set(rt.id, rt);await hook('transaction.completed', rt);
  v = (await shop(p.uid)).vip;
  assert.equal(v.status, 'active'); assert.equal(v.until, n1); assert.ok(!v.pauseAt); assert.equal(v.n, 6);
  await config();
});

test('Club round four: Chancery Cases decided in order by members, the epithet kept and published; perks counted once a day', async () => {
  const dec = CASES.find(c => c.m === '2026-12'), at = Date.UTC(2026, 11, 23, 12);
  await config({ skew: at - Date.now() });
  const p = await player(), sub = rid('sub'), c = await call(p, { step: 'checkout', product: 'vip' });
  await rejects(call(p, { step: 'case', m: '2026-12', ch: 0, o: 1 }), 'vip_required');
  await hook('transaction.completed', pay(c.txn, { sub, period: { s: at - DAY, e: at + 30 * DAY } }));
  await new Promise(res => setTimeout(res, 1600));
  await rejects(call(p, { step: 'case', m: '2026-12', ch: 1, o: 0 }), 'in_order');
  await assert.rejects(call(p, { step: 'case', m: '2026-12', ch: 0, o: 3 }), e => e.status === 'INVALID_ARGUMENT');
  await assert.rejects(call(p, { step: 'case', m: '2027-01', ch: 0, o: 0 }), e => e.code === 'not_yet' || e.status === 'FAILED_PRECONDITION');
  for (const [ch, o] of [[0, 1], [1, 0], [2, 2]]) { await new Promise(res => setTimeout(res, 1600)); const r = await call(p, { step: 'case', m: '2026-12', ch, o }); assert.equal(r.done, false); }
  await new Promise(res => setTimeout(res, 1600));
  await rejects(call(p, { step: 'case', m: '2026-12', ch: 1, o: 2 }), 'answered');
  await new Promise(res => setTimeout(res, 1600));
  assert.deepEqual((await shop(p.uid)).cases, { '2026-12': [1, 0, 2] });
  assert.ok(!((await finery(p.uid)) || { c: [] }).c.includes(dec.keep));
  const r = await call(p, { step: 'case', m: '2026-12', ch: 3, o: 0 });
  assert.equal(r.done, true); assert.deepEqual(r.answers, [1, 0, 2, 0]);
  assert.ok((await finery(p.uid)).c.includes(dec.keep), 'the epithet joins the finery others see');
  assert.deepEqual((await shop(p.uid)).cases, { '2026-12': [1, 0, 2, 0] }, 'kept through settle');
  /* the perks: once a day per player, members only but for the preview */
  await call(p, { step: 'perk', k: 'bureau' });await call(p, { step: 'perk', k: 'bureau' });
  await assert.rejects(call(p, { step: 'perk', k: 'pick' }), e => e.status === 'INVALID_ARGUMENT');
  const day = new Date(at).toISOString().slice(0, 10);
  assert.equal((await db.doc('shopPerks/' + day).get()).get('bureau') >= 1, true);
  const use = (await db.doc('shopPerkUse/' + p.uid).get()).data();
  assert.ok(use.bureau > 0 && use.case > 0, 'the case counted by the server itself');
  const guest = await player();
  await call(guest, { step: 'perk', k: 'preview' });
  await call(guest, { step: 'perk', k: 'bureau' });
  const g = (await db.doc('shopPerkUse/' + guest.uid).get()).data();
  assert.ok(g.preview > 0, 'the preview counts anyone'); assert.ok(!g.bureau, 'a perk only a member’s');
  await config();
});

test('Club round four: a founder who stays a member while the days run: joining is allowed, only the days left are banked, and they move the next payment on', async () => {
  const T = Math.max(Date.now(), FD_LEFT_FROM + DAY);
  await config({ skew: T - Date.now() });
  await db.doc('shopMeta/fdays').set({ on: true, at: T - 40 * DAY });
  const p = await player(), f = await call(p, { step: 'checkout', product: 'founder' });
  await hook('transaction.completed', pay(f.txn, { at: T - 30 * DAY }));
  /* the days were given 25 days ago: five are left */
  await db.doc('shopPrize/' + p.uid).set({ fd: T - 25 * DAY }, { merge: true });
  await call(p, { step: 'refresh' });
  let s = await shop(p.uid);
  assert.equal(s.vip.plan, 'founder'); assert.equal(s.vip.until, T + 5 * DAY);
  const c = await call(p, { step: 'checkout', product: 'vip' });
  const sub = rid('sub'), m1 = addMonths(T, 1);
  await hook('transaction.completed', pay(c.txn, { at: T, sub, period: { s: T, e: m1 } }));
  await hook('subscription.created', P.subs.get(sub));
  s = await shop(p.uid);
  assert.equal(s.fd.bank, 5, 'the five days left'); assert.equal(s.fd.days, 5); assert.equal(s.fd.se, T, 'spent up to the payment');
  assert.equal(s.vip.until, m1); assert.equal(s.vip.runs.length, 1, 'one membership, unbroken');
  const r = await call(p, { step: 'fduse' });
  assert.equal(r.from, m1); assert.equal(r.to, m1 + 5 * DAY); assert.equal(r.days, 5);
  assert.equal(Date.parse(P.calls.filter(x => x.m === 'PATCH' && x.p === '/subscriptions/' + sub && x.b && x.b.next_billed_at).at(-1).b.next_billed_at), m1 + 5 * DAY);
  s = await shop(p.uid);
  assert.equal(s.vip.until, m1 + 5 * DAY, 'the paid month, then the days left'); assert.equal(s.fd.bank, 0);
  await db.doc('shopMeta/fdays').delete();
  await config();
});

/* ── guests buy with an email address (24 December 2026) ── */
test('a guest buys with an email address: kept for the team, handed to the checkout, and never tied to a Paddle customer', async () => {
  const g = await player(false), email = `guest-${g.uid.slice(0, 8)}@example.test`.toLowerCase();
  const c = await call(g, { step: 'checkout', product: 'orpack', email: ` ${email} ` });
  assert.match(c.txn, /^txn_/); assert.equal(c.email, email); assert.ok(!('auth' in c));
  const made = P.calls.filter(x => x.m === 'POST' && x.p === '/transactions' && x.b.custom_data.uid === g.uid);
  assert.equal(made.length, 1); assert.ok(!('customer_id' in made[0].b)); assert.ok(!JSON.stringify(made[0].b).includes('@'), 'the address is not in the bill');
  assert.equal((await db.doc('shopMail/' + g.uid).get()).get('e'), email);
  assert.equal((await db.doc('shopCheckouts/' + c.txn).get()).get('guest'), 1);
  /* the address belongs to somebody Paddle knows: paying gives the pack, and nothing of theirs */
  const ctm = 'ctm_' + crypto.randomBytes(8).toString('hex');
  await hook('transaction.completed', pay(c.txn, { ctm }));
  assert.ok((await shop(g.uid)).owns.orpack, 'owned');
  assert.equal((await db.doc('shopAcct/' + g.uid).get()).exists && (await db.doc('shopAcct/' + g.uid).get()).get('ctm') || '', '', 'no customer bound');
  assert.equal((await db.doc('shopCustomers/' + ctm).get()).exists, false);
  await assert.rejects(call(g, { step: 'portal' }));
  const again = await call(g, { step: 'checkout', products: ['sailpack', 'cbpack'], email });
  assert.ok(!('auth' in again)); assert.equal(again.email, email);
  assert.ok(!P.calls.some(x => x.p.startsWith('/customers/' + ctm)), 'nothing of that customer was asked for');
  assert.ok(!('customer_id' in P.calls.filter(x => x.m === 'POST' && x.p === '/transactions').at(-1).b));
});

/* ── the Christmas present ── */
test('the Christmas present: one pack on sale for every nation, a guest with an address too, once, from the 25th to 7 January', async () => {
  const H = 3600000, r = await player(), g = await player(false), late = await player();
  try {
    await config({ skew: XMAS_GIFT.from - H - Date.now() });
    await rejects(call(r, { step: 'xgift', p: 'sagapack' }), 'xgift_early');
    await config({ skew: XMAS_GIFT.from + 24 * H - Date.now() });
    for (const p of ['founder', 'vip', 'giftvip', 'bfpack', 'valpack', 'gold-bars', '', undefined]) await assert.rejects(call(r, { step: 'xgift', p }), e => e.status === 'INVALID_ARGUMENT', String(p));
    assert.equal((await db.doc('shopXGift/' + r.uid).get()).exists, false);
    const n = P.calls.length;
    assert.deepEqual(await call(r, { step: 'xgift', p: 'sagapack' }), { ok: true, p: 'sagapack' });
    let s = await shop(r.uid);
    assert.ok(s.owns.sagapack); assert.equal(s.xg, 'sagapack');
    assert.deepEqual((await finery(r.uid)).c.sort(), [...CATALOGUE.products.sagapack.grants].sort(), 'every game shows its pieces');
    await new Promise(x => setTimeout(x, 2100));
    assert.deepEqual(await call(r, { step: 'xgift', p: 'sagapack' }), { ok: true, p: 'sagapack' }, 'a lost answer can be asked again');
    await new Promise(x => setTimeout(x, 2100));
    await rejects(call(r, { step: 'xgift', p: 'retropack' }), 'xgift_chosen');
    assert.ok(!(await shop(r.uid)).owns.retropack);
    await rejects(call(r, { step: 'checkout', product: 'sagapack' }), 'owned');
    /* a guest */
    await rejects(call(g, { step: 'xgift', p: 'medpack' }), 'email_required');
    await rejects(call(g, { step: 'xgift', p: 'medpack', email: 'nobody' }), 'email_invalid');
    await call(g, { step: 'xgift', p: 'medpack', email: 'guest@example.test' });
    s = await shop(g.uid); assert.ok(s.owns.medpack); assert.equal(s.xg, 'medpack');
    assert.equal((await db.doc('shopMail/' + g.uid).get()).get('e'), 'guest@example.test');
    const log = (await db.doc('shopXGift/' + g.uid).get()).data(); assert.equal(log.g, 1); assert.deepEqual(log.own, []); assert.equal(log.reg, 'meridian'); assert.ok(log.at > XMAS_GIFT.from);
    assert.equal(P.calls.length, n, 'Paddle has no part in it');
    /* still taken while the 7th lasts anywhere, and no longer after it */
    await config({ skew: XMAS_GIFT.until - H - Date.now() });
    await assert.rejects(call(late, { step: 'xgift', p: 'winterpack' }), e => e.status === 'INVALID_ARGUMENT', 'no longer on sale in January');
    await config({ skew: XMAS_GIFT.until + H - Date.now() });
    await rejects(call(late, { step: 'xgift', p: 'idpack' }), 'xgift_ended');
    assert.ok((await shop(r.uid)).owns.sagapack, 'and what was chosen stays');
  } finally { await config(); }
});

/* ── a free pack won ── */
test('a free pack won on Par Pari’s Porphyry ladder: one pack on sale, chosen once and whenever the winner likes, a guest’s with an address', async () => {
  const { grantPrizePack, grantPrizeDays } = await import('../functions/shop.js'), wait = () => new Promise(x => setTimeout(x, 2100));
  const r = await player(), g = await player(false), at = PP.S1 + DAY;
  await config({ skew: at - Date.now() });
  try {
    await rejects(call(r, { step: 'prize', p: 'sagapack' }), 'prize_none');
    assert.equal((await grantPrizePack(r.uid, 'pp-0', at)).fresh, true); assert.equal((await grantPrizePack(r.uid, 'pp-0', at + 5)).fresh, false, 'given once');
    assert.equal((await shop(r.uid)).pw, 1);
    for (const p of ['founder', 'signpack', 'vip', 'giftvip', 'bfpack', 'winterpack', 'gold-bars', '', undefined]) await assert.rejects(call(r, { step: 'prize', p }), e => e.status === 'INVALID_ARGUMENT', String(p));
    const n = P.calls.length; await wait();
    assert.deepEqual(await call(r, { step: 'prize', p: 'sagapack' }), { ok: true, p: 'sagapack' });
    let s = await shop(r.uid);
    assert.ok(s.owns.sagapack); assert.equal(s.pw, undefined); assert.equal(s.ag, undefined, 'not called a gift from the Edictum team');
    assert.deepEqual((await finery(r.uid)).c.sort(), [...CATALOGUE.products.sagapack.grants].sort());
    await wait(); assert.deepEqual(await call(r, { step: 'prize', p: 'sagapack' }), { ok: true, p: 'sagapack' }, 'a lost answer can be asked again');
    await wait(); await rejects(call(r, { step: 'prize', p: 'retropack' }), 'prize_none');
    await rejects(call(r, { step: 'checkout', product: 'sagapack' }), 'owned');
    /* first again the next season: another pack, not the one it owns */
    await grantPrizePack(r.uid, 'pp-1', at + 30 * DAY); assert.equal((await shop(r.uid)).pw, 1);
    await wait(); await call(r, { step: 'prize', p: 'retropack' });
    s = await shop(r.uid); assert.ok(s.owns.sagapack && s.owns.retropack); assert.equal(s.pw, undefined);
    const pk = (await db.doc('shopPrize/' + r.uid).get()).get('pk'); assert.equal(pk['pp-0'].p, 'sagapack'); assert.equal(pk['pp-0'].at, at); assert.equal(pk['pp-1'].p, 'retropack');
    /* a guest gives an address */
    await grantPrizePack(g.uid, 'pp-0', at);
    await rejects(call(g, { step: 'prize', p: 'medpack' }), 'email_required');
    await call(g, { step: 'prize', p: 'medpack', email: 'guest@example.test' });
    assert.ok((await shop(g.uid)).owns.medpack); assert.equal((await db.doc('shopMail/' + g.uid).get()).get('e'), 'guest@example.test');
    assert.equal(P.calls.length, n, 'Paddle has no part in it');
    /* the second place's five days */
    const c = await player(); await grantPrizeDays(c.uid, 'pp-0', at, 5);
    s = await shop(c.uid); assert.equal(s.vip.until, at + 5 * DAY); assert.deepEqual(s.cr, [], 'the Club’s rewards in Par Pari stay closed');
    await assert.rejects(grantPrizeDays(c.uid, 'pp-0', at, 6));
  } finally { await config(); }
});

test('the Club’s rewards in Par Pari: joining opens every rank reached this season and none of a season before; the free days none; a refund and leaving take nothing back', async () => {
  const at = PP.S1 + 5 * DAY;
  await config({ skew: at - Date.now() });
  const rungs = { s: 940, hi: 940, g: 3, top: 3, ss: 1, w: 9, l: 3, rr: [12, 9, 0] }, lad = async p => (await db.doc('ppLadder/' + p.uid).get()).data();
  /* a free week of the Club, worked out as the nation buys a pack: a member on the desk, and the rewards stay closed */
  const T = await player();
  await db.doc('ppLadder/' + T.uid).set(rungs); await db.doc('shopPrize/' + T.uid).set({ d7: { pcl: at - DAY } }, { merge: true });
  await hook('transaction.completed', pay((await call(T, { step: 'checkout', product: 'idpack' })).txn, { at }));
  let s = await shop(T.uid);
  assert.ok(s.vip && s.vip.until > at, 'its free week runs'); assert.deepEqual(s.cr, []); assert.equal(s.prc, undefined); assert.deepEqual((await lad(T)).rc || [0, 0, 0, 0], [0, 0, 0, 0]);
  /* one that pays: Season I's nine open at once, the preseason's twelve stay closed: it was no member as that ended */
  const p = await player(), sub = rid('sub'), c = await call(p, { step: 'checkout', product: 'vip' });
  await db.doc('ppLadder/' + p.uid).set({ ...rungs, cd: { w: 'turningroom' } });
  await hook('transaction.completed', pay(c.txn, { at, sub, period: { s: at, e: at + 30 * DAY } }));
  s = await shop(p.uid);
  assert.deepEqual(s.prc, [0, 9, 0, 0]); assert.equal(s.cr.length, 1); assert.ok(s.cr[0].s <= at && s.cr[0].e >= at + 30 * DAY);
  assert.deepEqual((await lad(p)).rc, [0, 9, 0, 0], 'on the ladder record too');
  let f = (await finery(p.uid)).c;
  assert.ok(ppClubIds([0, 9, 0]).every(id => f.includes(id)), 'and in the finery others see'); assert.ok(!f.includes('np-parade') && !f.includes('cm-cameo'));
  assert.equal((await lad(p)).cd.w, 'turningroom', 'a card back it now holds stays on its cards');
  /* two ranks more, their write lost: the next look at the Shop opens them */
  await db.doc('ppLadder/' + p.uid).set({ rr: [12, 11, 0], s: 1140, hi: 1140 }, { merge: true });
  await new Promise(res => setTimeout(res, 1600)); await call(p, { step: 'status' });
  assert.deepEqual((await shop(p.uid)).prc, [0, 11, 0, 0]); assert.deepEqual((await lad(p)).rc, [0, 11, 0, 0]);
  /* the money goes back: no member any more, and the rewards are kept, like the Club's monthly pieces */
  await hook('adjustment.created', { id: rid('adj'), action: 'refund', type: 'full', status: 'approved', transaction_id: c.txn, subscription_id: sub });
  s = await shop(p.uid); assert.ok(!s.vip || s.vip.until <= at, 'the membership is over'); assert.deepEqual(s.prc, [0, 11, 0, 0]);
  f = (await finery(p.uid)).c; assert.ok(ppClubIds([0, 11, 0]).every(id => f.includes(id)));
  /* and what it reaches from here on waits */
  await db.doc('ppLadder/' + p.uid).set({ rr: [12, 14, 0], s: 1440, hi: 1440 }, { merge: true });
  await new Promise(res => setTimeout(res, 1600)); await call(p, { step: 'refresh' });
  assert.deepEqual((await shop(p.uid)).prc, [0, 11, 0, 0]); assert.equal(PP_CLUB_RUNGS.length, 3);
  /* ranks opened before Lapis came, up to Gold II (the sixteenth then): its Lapis rewards come at the next look, a member still or not */
  const L = PP_CLUB_RUNGS[0].at; await db.doc('shop/' + p.uid).update({ prc: [16, 11, 0] }); await db.doc('ppLadder/' + p.uid).set({ rc: [16, 11, 0] }, { merge: true });
  await db.doc('finery/' + p.uid).set({ c: [...f, ...L.slice(0, 14).flat(), ...L.slice(17, 19).flat()] }, { merge: true });
  await new Promise(res => setTimeout(res, 1600)); await call(p, { step: 'status' });
  assert.deepEqual((await shop(p.uid)).prc, [19, 11, 0, 0]); f = (await finery(p.uid)).c;
  assert.ok(ppClubIds([19, 11, 0, 0]).every(id => f.includes(id)) && f.includes('lm-armourer'), 'the three of Lapis with them: ' + f); assert.ok(!f.includes('mo-silvereagle'), 'and nothing it had not reached');
  await config();
});

test('the Signature Set: sold since 28 December 2026, the Card Pack with it and two packs of choice, chosen once and gone with a refund', async t => {
  const S = CATALOGUE.products.signpack, from = Date.parse(S.from), day = FOUNDER_CUTOFF; /* the day after the other one has gone */
  assert.equal(S.amount, 499); assert.equal(from, Date.UTC(2026, 11, 28)); assert.ok(S.optional && S.giftable);
  t.after(() => config());
  await config({ skew: from - H - Date.now() });
  const early = await player(); await rejects(call(early, { step: 'checkout', product: 'signpack' }), 'not_yet');
  /* beside the Founder's Package, from its first day: bought, and the Founder's Package cannot be chosen with it, nor the set as the Christmas present */
  await config({ skew: from + DAY - Date.now() });
  const b = await player(); await assert.rejects(call(b, { step: 'xgift', p: 'signpack' }), e => e.status === 'INVALID_ARGUMENT');
  await hook('transaction.completed', pay((await call(b, { step: 'checkout', product: 'signpack' })).txn, { at: from + DAY + 5000 }));
  assert.deepEqual((await shop(b.uid)).set, { n: 2, p: [] }); await assert.rejects(call(b, { step: 'spick', p: ['founder'] }), e => e.status === 'INVALID_ARGUMENT');
  await config({ skew: day + DAY - Date.now() });
  const now = () => day + DAY + 5000, p = await player();
  await rejects(call(p, { step: 'spick', p: ['sagapack'] }), 'set_none');
  const c = await call(p, { step: 'checkout', product: 'signpack' });
  assert.equal(P.calls.findLast(x => x.m === 'POST' && x.p === '/transactions').b.items[0].price_id, PRICES.signpack);
  await hook('transaction.completed', pay(c.txn, { at: now() }));
  let s = await shop(p.uid);
  assert.ok(s.owns.signpack); assert.deepEqual(s.set, { n: 2, p: [] }); assert.ok(!s.owns.idpack, 'the Card Pack comes inside it');
  let f = (await finery(p.uid)).c;
  for (const id of [...S.grants, ...CATALOGUE.products.idpack.grants]) assert.ok(f.includes(id), id + ' is shown to other players');
  await rejects(call(p, { step: 'checkout', product: 'idpack' }), 'owned');
  await rejects(call(p, { step: 'checkout', product: 'signpack' }), 'owned');
  /* not a pack inside it, the set itself, one no longer sold, nor three */
  await new Promise(r => setTimeout(r, 2100));
  for (const x of ['idpack', 'signpack', 'winterpack', 'founder', 'vip', 'nothing']) await assert.rejects(call(p, { step: 'spick', p: [x] }), e => e.status === 'INVALID_ARGUMENT', x);
  await rejects(call(p, { step: 'spick', p: ['sagapack', 'medpack', 'retropack'] }), 'set_full');
  await new Promise(r => setTimeout(r, 2100));
  const r = await call(p, { step: 'spick', p: ['sagapack', 'medpack'] });
  assert.deepEqual(r.set, { n: 2, p: ['sagapack', 'medpack'] });
  s = await shop(p.uid); assert.ok(s.owns.sagapack && s.owns.medpack); f = (await finery(p.uid)).c;
  for (const id of CATALOGUE.products.medpack.grants) assert.ok(f.includes(id), id);
  /* the answer lost on the way: the same again is fine, another is one too many */
  await new Promise(r => setTimeout(r, 2100)); assert.equal((await call(p, { step: 'spick', p: ['sagapack', 'medpack'] })).ok, true);
  await new Promise(r => setTimeout(r, 2100)); await rejects(call(p, { step: 'spick', p: ['retropack'] }), 'set_full');
  await rejects(call(p, { step: 'checkout', product: 'sagapack' }), 'owned');
  /* the money goes back: the set, the Card Pack and both packs with it */
  await hook('adjustment.created', { id: rid('adj'), action: 'refund', type: 'full', transaction_id: c.txn, status: 'approved', items: [] });
  s = await shop(p.uid); assert.deepEqual(s.owns, {}); assert.equal(s.set, undefined); assert.equal(await finery(p.uid), undefined);
  /* one who holds the Card Pack already chooses three; as a gift, the nation it goes to chooses */
  const giver = await player(), q = await player();
  await db.doc('nations/' + q.uid).set({ j: JSON.stringify({ reg: 'meridian', name: 'Old', pop: 10, s: {}, founded: day - 30 * DAY }) }, { merge: true });
  await hook('transaction.completed', pay((await call(q, { step: 'checkout', product: 'idpack' })).txn, { at: now() }));
  await hook('transaction.completed', pay((await call(giver, { step: 'checkout', product: 'signpack', to: q.uid })).txn, { at: now() }));
  s = await shop(q.uid); assert.ok(s.owns.signpack && s.owns.idpack); assert.equal(s.set.n, 3); assert.equal(s.gifts.at(-1).p, 'signpack');
  assert.deepEqual((await call(q, { step: 'spick', p: ['orpack', 'cbpack'] })).set, { n: 3, p: ['orpack', 'cbpack'] });
  await new Promise(r => setTimeout(r, 2100)); assert.deepEqual((await call(q, { step: 'spick', p: 'embpack' })).set.p, ['orpack', 'cbpack', 'embpack']);
  assert.equal((await db.doc('shopSet/' + q.uid).get()).get('reg'), 'meridian');
});

test('the Par Pari Season Pass: on sale from five days before a season, one a season; it opens that season’s Club rewards and no other’s, and takes them back with a refund', async t => {
  assert.equal(CATALOGUE.products.pppass.amount, 249);
  t.after(() => config());
  const S2 = Date.UTC(2027, 1, 28), rungs = { s: 940, hi: 940, g: 3, top: 3, ss: 1, w: 9, l: 3, rr: [12, 9, 0] }, lad = async p => (await db.doc('ppLadder/' + p.uid).get()).data();
  const p = await player(), at = PP.S1 + 5 * DAY;
  await config({ skew: PP.S1 - 5 * DAY - H - Date.now() });
  await rejects(call(p, { step: 'checkout', product: 'pppass', season: 1 }), 'not_yet');
  await config({ skew: PP.S1 - 5 * DAY + H - Date.now() });
  assert.ok((await call(p, { step: 'checkout', product: 'pppass', season: 1 })).txn, 'five days before the season');
  for (const season of [undefined, 0, 3, 1.5, '1']) await assert.rejects(call(p, { step: 'checkout', product: 'pppass', season }), e => e.status === 'INVALID_ARGUMENT', String(season));
  await rejects(call(p, { step: 'checkout', product: 'pppass', season: 2 }), 'not_yet');
  await assert.rejects(call(p, { step: 'checkout', product: 'pppass', season: 1, to: p.uid }), e => e.status === 'INVALID_ARGUMENT', 'no gift');
  await rejects(call(p, { step: 'checkout', products: ['pppass', 'sagapack'] }), 'basket_alone');
  await config({ skew: at - Date.now() });
  await db.doc('ppLadder/' + p.uid).set({ ...rungs, cd: { w: 'turningroom' } });
  const c = await call(p, { step: 'checkout', product: 'pppass', season: 1 });
  assert.equal(P.calls.findLast(x => x.m === 'POST' && x.p === '/transactions').b.items[0].price_id, PRICES.pppass);
  assert.ok((await shop(p.uid)).pend.pppass1); assert.equal((await call(p, { step: 'checkout', product: 'pppass', season: 1 })).txn, c.txn, 'the same checkout again');
  await hook('transaction.completed', pay(c.txn, { at }));
  let s = await shop(p.uid);
  assert.deepEqual(Object.keys(s.pass), ['1']); assert.deepEqual(s.prc, [0, 9, 0, 0], 'the nine reached, and none of the preseason'); assert.equal(s.vip, undefined); assert.equal(s.cr, undefined); assert.deepEqual(s.owns, {}); assert.deepEqual(s.pend, {});
  assert.deepEqual((await lad(p)).rc, [0, 9, 0, 0]); assert.equal((await lad(p)).s, 940, 'not a Seal of it');
  let f = (await finery(p.uid)).c; assert.deepEqual([...f].sort(), ppClubIds([0, 9, 0, 0]).sort());
  await rejects(call(p, { step: 'checkout', product: 'pppass', season: 1 }), 'owned');
  /* two more ranks: the next look opens them */
  await db.doc('ppLadder/' + p.uid).set({ rr: [12, 11, 0] }, { merge: true });
  await call(p, { step: 'status' }); assert.deepEqual((await shop(p.uid)).prc, [0, 11, 0, 0]);
  /* the last days of Season I: both are on sale; Season II's opens nothing until it begins, and then only its own */
  await config({ skew: S2 - DAY - Date.now() });
  const c2 = await call(p, { step: 'checkout', product: 'pppass', season: 2 }); await hook('transaction.completed', pay(c2.txn, { at: S2 - DAY }));
  s = await shop(p.uid); assert.deepEqual(Object.keys(s.pass), ['1', '2']); assert.deepEqual(s.prc, [0, 11, 0, 0]);
  await config({ skew: S2 + DAY - Date.now() });
  await db.doc('ppLadder/' + p.uid).set({ rr: [12, 14, 4] }, { merge: true }); await call(p, { step: 'status' });
  assert.deepEqual((await shop(p.uid)).prc, [0, 14, 4, 0]);
  await rejects(call(await player(), { step: 'checkout', product: 'pppass', season: 1 }), 'sale_ended');
  const list = (await call(p, { step: 'purchases' })).list; assert.deepEqual(list.map(x => x.season).sort(), [1, 2]);
  /* Season I's money goes back: its rewards close again, Season II's stay */
  await hook('adjustment.created', { id: rid('adj'), action: 'refund', type: 'full', transaction_id: c.txn, status: 'approved', items: [] });
  s = await shop(p.uid); assert.deepEqual(Object.keys(s.pass), ['2']); assert.deepEqual(s.prc, [0, 0, 4, 0]); f = (await finery(p.uid)).c;
  assert.deepEqual([...f].sort(), ppClubIds([0, 0, 4, 0]).sort()); assert.deepEqual((await lad(p)).rc, [0, 0, 4, 0]); assert.equal((await lad(p)).cd.w, undefined, 'and its card back leaves the cards');
  /* a member whose Club renews is not sold what the Club opens */
  const m = await player(), sub = rid('sub'), v = await call(m, { step: 'checkout', product: 'vip' }), t0 = S2 + DAY;
  await hook('transaction.completed', pay(v.txn, { at: t0, sub, period: { s: t0, e: t0 + 30 * DAY } }));
  await rejects(call(m, { step: 'checkout', product: 'pppass', season: 2 }), 'pass_member');
  /* a guest buys one with an email address */
  const g = await player(false); await rejects(call(g, { step: 'checkout', product: 'pppass', season: 2 }), 'email_required');
  assert.ok((await call(g, { step: 'checkout', product: 'pppass', season: 2, email: 'guest@example.test' })).txn);
});
