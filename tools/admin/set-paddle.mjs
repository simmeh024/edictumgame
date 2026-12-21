// Set up the shop's payments for a Firebase project (functions/shop.js; docs/shop.md, the owner's steps).
//
//   cd tools/admin && npm ci
//   GOOGLE_APPLICATION_CREDENTIALS=/path/outside/the/repo/service-account.json node set-paddle.mjs --env sandbox
//   GOOGLE_APPLICATION_CREDENTIALS=... node set-paddle.mjs --check
//   GOOGLE_APPLICATION_CREDENTIALS=... node set-paddle.mjs --off
//
// It asks for Paddle's server-side API key and the notification destination's secret key (neither is shown as you
// type it), the client-side token, and the three price IDs, and keeps them in Firestore at authConfig/paddle, which
// only the Cloud Functions read (firestore.rules). Then it checks them with Paddle (as --check does alone): each price
// is active, in euros, at the catalogue's amount (functions/shop-catalogue.json), one-off or monthly as it should be,
// and a notification destination sends the events the shop needs to the paddle function. --env live switches to
// Paddle's live API (keys pdl_live_…, tokens live_…); sandbox is the default. --off removes the set-up: the Shop then
// says it is not open, and what players own stays theirs. Prices may be given as --prices founder=pri_…,idpack=pri_…,
// vip=pri_…[,vipyear=pri_…,giftvip=pri_…]; a product may keep older prices after the first (vip=pri_new+pri_old) so
// renewals at an old price count. vipyear (the Club, yearly), vipq (the Club, every three months) and giftvip (a month of
// it, as a gift) are optional: the shop opens without them and offers each once its price is set.
// Changing one thing in a set-up that already works, with nothing else asked again:
//   node set-paddle.mjs --add-price bfpack=pri_…   adds (or replaces) one product's price, e.g. a new product such as the
//                                                  Black Friday Pack; nothing secret is asked
//   node set-paddle.mjs --new-secret               asks only for the notification destination's new secret key (after
//                                                  regenerating it in Paddle), not shown as you type it
// Both keep the environment, keys and other prices already saved, and then check everything with Paddle.
// With FIRESTORE_EMULATOR_HOST set, this talks to the Firestore emulator instead and needs no key.
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { readFileSync } from 'node:fs';

const CAT = JSON.parse(readFileSync(new URL('../../functions/shop-catalogue.json', import.meta.url), 'utf8'));
const PRODUCTS = Object.keys(CAT.products);
const EVENTS = ['transaction.completed', 'subscription.created', 'subscription.updated', 'subscription.canceled', 'subscription.past_due', 'subscription.activated', 'adjustment.created', 'adjustment.updated'];
const args = process.argv.slice(2), arg = k => { const i = args.indexOf(k); return i >= 0 ? String(args[i + 1] || '') : null; };
const off = args.includes('--off'), checkOnly = args.includes('--check'), addPrice = arg('--add-price'), newSecret = args.includes('--new-secret');
const env = arg('--env') || 'sandbox';
if (!['sandbox', 'live'].includes(env)) { console.error('--env is sandbox or live.'); process.exit(2); }
const emulator = !!process.env.FIRESTORE_EMULATOR_HOST;
if (!emulator && !process.env.GOOGLE_APPLICATION_CREDENTIALS) { console.error('Set GOOGLE_APPLICATION_CREDENTIALS to the path of your service account JSON file.'); process.exit(2); }
initializeApp(emulator ? { projectId: process.env.GCLOUD_PROJECT || 'demo-edictum' } : { credential: applicationDefault() });
const ref = getFirestore().doc('authConfig/paddle');
const priceList = v => [].concat(v || []);
const priceOk = v => /^pri_[a-z0-9]{8,64}$/.test(v);

async function check(cfg) {
  const api = cfg.env === 'live' ? 'https://api.paddle.com' : 'https://sandbox-api.paddle.com';
  const get = async path => { const r = await fetch(api + path, { headers: { authorization: 'Bearer ' + cfg.apiKey } }); const b = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${path}: ${r.status} ${b.error?.code || ''} ${b.error?.detail || ''}`); return b.data; };
  let bad = 0;
  const say = (ok, msg) => { console.log((ok ? '  ok    ' : '  WRONG ') + msg); if (!ok) bad++; };
  console.log(`Checking with Paddle (${cfg.env}):`);
  for (const p of PRODUCTS) {
    const want = CAT.products[p], [id] = priceList(cfg.prices[p]);
    if (!id && want.optional) { console.log(`  -     ${p}: not offered (no price set; optional)`); continue; }
    let pr;
    try { pr = await get('/prices/' + id); } catch (e) { say(false, `${p}: ${e.message}`); continue; }
    say(pr.status === 'active', `${p}: price ${id} is ${pr.status}`);
    say(pr.unit_price?.currency_code === CAT.currency, `${p}: in ${pr.unit_price?.currency_code} (want ${CAT.currency})`);
    say(String(pr.unit_price?.amount) === String(want.amount), `${p}: ${pr.unit_price?.amount} cents (the catalogue says ${want.amount})`);
    const [every, freq] = { monthly: ['month', 1], quarterly: ['month', 3], yearly: ['year', 1] }[want.kind] || [], bc = pr.billing_cycle;
    say(every ? !!bc && bc.interval === every && bc.frequency === freq : !bc, `${p}: ${bc ? 'every ' + bc.frequency + ' ' + bc.interval : 'one payment'} (want ${every ? 'every ' + freq + ' ' + every : 'one payment'})`);
    say(pr.tax_mode !== 'external', `${p}: tax mode ${pr.tax_mode} (the shop shows prices with tax included: account setting or internal)`);
  }
  try {
    const dests = (await get('/notification-settings')).filter(d => d.active && /\/paddle\/?$/.test(String(d.destination || '')));
    say(dests.length > 0, dests.length ? `notifications go to ${dests.map(d => d.destination).join(', ')}` : 'no active notification destination ends in /paddle');
    const have = new Set(dests.flatMap(d => (d.subscribed_events || []).map(e => e.name)));
    for (const e of EVENTS) say(have.has(e), `notification ${e}`);
  } catch (e) { say(false, 'notification destinations: ' + e.message); }
  console.log(bad ? `${bad} thing(s) to fix in Paddle before the shop opens.` : 'Everything Paddle needs is in place.');
  return bad;
}

try {
  if (off) { await ref.delete(); console.log('The shop is closed. What players own stays theirs; reopen it by running this again.'); process.exit(0); }
  if (checkOnly) {
    const s = await ref.get();
    if (!s.exists) { console.error('Not set up yet: run this without --check.'); process.exit(1); }
    process.exit(await check(s.data()) ? 1 : 0);
  }
  /* one change to the saved set-up: a price, or the notification secret */
  if (addPrice !== null || newSecret) {
    const s = await ref.get();
    if (!s.exists) { console.error('Not set up yet: run this without --add-price or --new-secret first.'); process.exit(1); }
    const cfg = s.data();
    if (addPrice !== null) {
      const [k, v] = addPrice.split('=').map(x => String(x || '').trim()), ids = String(v || '').split('+').map(x => x.trim()).filter(Boolean);
      if (!PRODUCTS.includes(k)) { console.error(`--add-price: ${k || '(nothing)'} is not a product. The products are ${PRODUCTS.join(', ')}.`); process.exit(2); }
      if (!ids.length || !ids.every(priceOk)) { console.error(`--add-price: give it as ${k}=pri_… (Paddle's price ID, which starts with pri_).`); process.exit(2); }
      cfg.prices = Object.assign({}, cfg.prices, { [k]: ids.length === 1 ? ids[0] : ids });
      console.log(`${CAT.products[k].name}: price ${ids.join(' + ')}.`);
    }
    if (newSecret) {
      const clean = v => String(v || '').replace(/[\s\u0000-\u001f\u007f\u200b-\u200d\u2060\ufeff]/g, '');
      let muted = false;
      const out = new Writable({ write(chunk, enc, done) { if (!muted) process.stdout.write(chunk); done(); } });
      const rl = createInterface({ input: process.stdin, output: out, terminal: !!process.stdin.isTTY });
      process.stdout.write('New notification destination secret key (pdl_ntfset_…, not shown; paste with a right-click, then Enter): ');
      muted = true;const v = clean(clean(process.env.PADDLE_WEBHOOK_SECRET) || (await rl[Symbol.asyncIterator]().next()).value);muted = false;process.stdout.write('\n');rl.close();
      if (!/^pdl_ntfset_[A-Za-z0-9_+/=-]{10,}$/.test(v) || v.indexOf('pdl_ntfset_', 1) > 0) { console.error(`That is not a notification secret key: it ${v.startsWith('pdl_ntfset_') ? 'starts' : 'does not start'} with pdl_ntfset_ and has ${v.length} characters. Nothing was changed.`); process.exit(2); }
      cfg.webhookSecret = v;console.log('The notification secret key is replaced.');
    }
    cfg.at = Date.now();await ref.set(cfg);
    console.log(`Saved for Paddle ${cfg.env}. The Shop picks it up at the next page load.`);
    process.exit(await check(cfg) ? 1 : 0);
  }
  let muted = false;
  const out = new Writable({ write(chunk, enc, done) { if (!muted) process.stdout.write(chunk); done(); } });
  const rl = createInterface({ input: process.stdin, output: out, terminal: !!process.stdin.isTTY }), lines = rl[Symbol.asyncIterator]();
  /* a key pasted into a terminal can bring invisible company (spaces, line breaks, zero-width marks, a Ctrl+V the
     console did not turn into a paste): none of it belongs in a key, so it goes; what is left is checked and, when
     wrong, described without being shown */
  const clean = v => String(v || '').replace(/[\s\u0000-\u001f\u007f\u200b-\u200d\u2060\ufeff]/g, '');
  const ask = async (q, hide) => { process.stdout.write(q); muted = hide; const { value } = await lines.next(); muted = false; if (hide) process.stdout.write('\n'); return clean(value); };
  const refuse = (v, prefix, what, chars) => {
    const odd = [...new Set([...v].filter(c => !new RegExp(chars).test(c)))].map(c => 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'));
    rl.close();
    console.error(`That is not ${what}. ` + (!v ? 'Nothing arrived: in this window, paste with a right-click (Ctrl+V may not paste here), then press Enter once.'
      : twice(v, prefix) ? `Its start, ${prefix}, appears more than once: it was probably pasted twice. Paste it once, then press Enter.`
      : `It ${v.startsWith(prefix) ? 'starts' : 'does not start'} with ${prefix} and has ${v.length} characters` + (odd.length ? `, among them characters a key never has (${odd.join(', ')})` : '') + '.'));
    process.exit(2);
  };
  const twice = (v, prefix) => v.indexOf(prefix, 1) > 0;
  /* Paddle's secrets are letters, digits and _ with base64's + / = (a live notification secret had a /) */
  const SECRET = '[A-Za-z0-9_+/=-]', TOKEN = '[A-Za-z0-9]';
  const fits = (v, prefix, chars) => !twice(v, prefix) && new RegExp(`^${prefix}${chars}{10,}$`).test(v);
  const live = env === 'live', akp = `pdl_${live ? 'live' : 'sdbx'}_apikey_`, ctp = `${live ? 'live' : 'test'}_`;
  const apiKey = clean(process.env.PADDLE_API_KEY) || await ask(`Paddle API key (${akp}…, not shown): `, true);
  if (!fits(apiKey, akp, SECRET)) refuse(apiKey, akp, `a ${env} API key`, SECRET);
  const webhookSecret = clean(process.env.PADDLE_WEBHOOK_SECRET) || await ask('Notification destination secret key (pdl_ntfset_…, not shown): ', true);
  if (!fits(webhookSecret, 'pdl_ntfset_', SECRET)) refuse(webhookSecret, 'pdl_ntfset_', 'a notification secret key', SECRET);
  const clientToken = clean(process.env.PADDLE_CLIENT_TOKEN) || await ask(`Client-side token (${ctp}…): `, false);
  if (!fits(clientToken, ctp, TOKEN)) refuse(clientToken, ctp, `a ${env} client-side token`, TOKEN);
  const prices = {};
  const given = Object.fromEntries((arg('--prices') || '').split(',').filter(Boolean).map(s => s.split('=')).map(([k, v]) => [k.trim(), String(v || '').split('+').map(x => x.trim())]));
  /* an optional product (the yearly Club, a gifted month) is left out with an empty answer: the shop opens without it */
  for (const p of PRODUCTS) {
    const w = CAT.products[p], per = { monthly: ' a month', quarterly: ' every three months', yearly: ' a year' }[w.kind] || '';
    const v = given[p] || [await ask(`Price ID for ${w.name} (${(w.amount / 100).toFixed(2)} ${CAT.currency}${per})${w.optional ? ', optional: Enter to leave it out' : ''}: `, false)].filter(Boolean);
    if (!v.length && w.optional) continue;
    if (!v.length || !v.every(priceOk)) { rl.close(); console.error(`${p}: price IDs look like pri_…`); process.exit(2); }
    prices[p] = v.length === 1 ? v[0] : v;
  }
  rl.close();
  const cfg = { env, apiKey, webhookSecret, clientToken, prices, at: Date.now() };
  await ref.set(cfg);
  console.log(`Saved for Paddle ${env}. The Shop opens at the next page load.`);
  process.exit(await check(cfg) ? 1 : 0);
} catch (e) {
  console.error('Could not save the set-up: ' + e.message);
  process.exit(1);
}
