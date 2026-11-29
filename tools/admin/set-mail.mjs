// Set up Letters by post for a Firebase project (functions/mail-core.js; docs/mail.md).
//
//   cd tools/admin && npm ci
//   GOOGLE_APPLICATION_CREDENTIALS=/path/outside/the/repo/service-account.json node set-mail.mjs
//   GOOGLE_APPLICATION_CREDENTIALS=... node set-mail.mjs --from "The Herald of Edictum <herald@edictumgame.com>"
//   GOOGLE_APPLICATION_CREDENTIALS=... node set-mail.mjs --off
//
// Asks for the Resend API key (not shown as you type it; or RESEND_API_KEY) and keeps it in Firestore at
// authConfig/mail, which only the Cloud Functions and the mail job read (firestore.rules). --off removes it, and
// the game then says letters are not set up. With FIRESTORE_EMULATOR_HOST set this talks to the emulator.
//
// The support inbox (email to support@ and privacy@ as tickets, functions/mail-in.js; docs/mail.md, Support inbox):
//
//   GOOGLE_APPLICATION_CREDENTIALS=... node set-mail.mjs --inbound
//   GOOGLE_APPLICATION_CREDENTIALS=... node set-mail.mjs --inbound --off
//
// asks for the webhook's signing secret, whsec_… (or RESEND_WEBHOOK_SECRET), and a Resend API key with Full access
// (reading received mail needs it; or RESEND_INBOUND_KEY). Enter, or RESEND_INBOUND_KEY='', reads mail with the Letters
// by post key instead, which works when that key has Full access. Both are kept at authConfig/mailIn.
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';

const args = process.argv.slice(2), off = args.includes('--off'), inbound = args.includes('--inbound');
const fi = args.indexOf('--from'), from = fi >= 0 ? String(args[fi + 1] || '').trim() : '';
if (fi >= 0 && !/^[^<>]*<[^\s@<>]+@[^\s@<>]+>$|^[^\s@<>]+@[^\s@<>]+$/.test(from)) { console.error('--from is "Name <address>" or an address.'); process.exit(2); }
const emulator = !!process.env.FIRESTORE_EMULATOR_HOST;
if (!emulator && !process.env.GOOGLE_APPLICATION_CREDENTIALS) { console.error('Set GOOGLE_APPLICATION_CREDENTIALS to the path of your service account JSON file.'); process.exit(2); }
initializeApp(emulator ? { projectId: process.env.GCLOUD_PROJECT || 'demo-edictum' } : { credential: applicationDefault() });
const db = getFirestore();

/* one line, typed without showing it */
async function hidden(prompt) {
  let muted = false;
  const out = new Writable({ write(c, e, done) { if (!muted) process.stdout.write(c); done(); } });
  const rl = createInterface({ input: process.stdin, output: out, terminal: !!process.stdin.isTTY });
  process.stdout.write(prompt); muted = true;
  const v = String((await rl[Symbol.asyncIterator]().next()).value || '').trim();
  muted = false; process.stdout.write('\n'); rl.close();
  return v;
}

try {
  if (inbound) {
    const ref = db.doc('authConfig/mailIn');
    if (off) { await ref.delete(); console.log('The support inbox is switched off: email to support@ and privacy@ is no longer filed. Tickets already filed stay.'); process.exit(0); }
    const whsec = (process.env.RESEND_WEBHOOK_SECRET || '').trim() || await hidden('The webhook\'s signing secret, whsec_… (not shown): ');
    if (!/^whsec_[A-Za-z0-9+/=]{16,}$/.test(whsec)) { console.error('That does not look like a webhook signing secret (it starts with whsec_).'); process.exit(2); }
    /* a key of its own only when the Letters by post key has sending access alone: Enter keeps using that one */
    const key = process.env.RESEND_INBOUND_KEY !== undefined ? process.env.RESEND_INBOUND_KEY.trim()
      : await hidden('A Resend API key with Full access, or Enter to use the Letters by post key (not shown): ');
    if (key && !/^re_[\w-]{10,}$/.test(key)) { console.error('That does not look like a Resend API key (it starts with re_).'); process.exit(2); }
    const out = await db.doc('authConfig/mail').get();
    if (!key && !(out.exists && out.get('key'))) { console.error('Letters by post have no key yet either: give a Resend API key with Full access.'); process.exit(2); }
    await db.doc('authConfig/mailIn').set({ secret: whsec, key: key || FieldValue.delete(), at: Date.now() }, { merge: true });
    console.log('The support inbox is set up' + (key ? '' : ', reading mail with the Letters by post key (it needs Full access)') + '. Email to support@ and privacy@ now opens tickets on the admin portal\'s Inbox page.');
    process.exit(0);
  }
  const ref = db.doc('authConfig/mail');
  if (off) { await ref.delete(); console.log('Letters by post are switched off. Confirmed addresses are kept for when they are back.'); process.exit(0); }
  const key = (process.env.RESEND_API_KEY || '').trim() || await hidden('Resend API key (not shown): ');
  if (!/^re_[\w-]{10,}$/.test(key)) { console.error('That does not look like a Resend API key (it starts with re_).'); process.exit(2); }
  await ref.set({ key, ...(from ? { from } : {}), at: Date.now() }, { merge: true });
  console.log('Letters by post are set up. Players can confirm an address in Settings at once.');
} catch (e) { console.error('Could not save the set-up: ' + e.message); process.exit(1); }
