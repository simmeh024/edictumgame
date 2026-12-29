# Letters by post (email)

Players give an email address in **Settings › Notifications › Letters by post**, confirm it with a six-figure code, and get a
welcome letter with tips. After that, they choose which letters they want:

| Kind | What it says | When |
|---|---|---|
| Letters from other nations | who wrote (never the text) | hourly digest |
| Each letter right away | with the kind above: who wrote, at once, instead of in the digest (functions/letters.js, at most 40 a day) | right away |
| War | war declared, hex seized, peace made | hourly digest |
| Attacks on their way | Citadel Ares: attacks on their land that were seen coming (functions/ca-warn-tell.js, [ca-warnings.md](ca-warnings.md)); shown only where Citadel Ares 1 is on. An account that chose before it existed has it as it has War | the first right away, then at most one letter an hour |
| Diplomacy | trade deals, alliances, matters raised, hexes ceded | hourly digest |
| Development news | new posts from the team | the hour after they are published |
| Away reminder | the nation has not been visited for 3 days | once per absence |

A player gets at most one digest every 6 hours, and never about something from before their last visit. Every
letter has a "Stop these letters" link (`/mail?t=…`) that works without signing in.

## How it works

- `functions/mail.js`: the `accounts` callable, `op: 'mail'` (status, set, verify, prefs, remove, unsub). It is not a
  new function, because CI cannot deploy a new public function (Cloud Run invoker IAM).
- `functions/mail-core.js`: the letters (HTML + text, Herald style) and the sender (Resend batch API).
- `src/shim.js` `mail` API and the game's Settings card (`mailSection` in `game/edictum.html`). After each save, the
  game writes a ping (`mailQ/<id>`: to, by, kind, nation name) for things it did to another player's nation.
- `jobs/mail/run.mjs`, run every hour by `.github/workflows/mail.yml`: digests, news, away reminders.
- Firestore (server only): `mailAccounts/<uid>`, `mailTokens/<tok>`, `mailAddr/<hash>` (3 codes a day per address),
  `mailState/news`; `mailQ` is create-only for players. In the emulators letters go to `mailOutbox/` instead.

Limits against abuse: 1 code a minute and 5 a day per player, 3 a day per address, 5 wrong tries per code,
codes expire after 30 minutes.

## Owner setup (once per project)

1. Create a Resend account at https://resend.com and add the domain **edictumgame.com** (Domains › Add).
2. At Namecheap (Advanced DNS) add the records Resend shows. For edictumgame.com (done 2026-11-04) they were:
   TXT `resend._domainkey` (DKIM), CNAME `send` → `send.forge.rmta.net.`, CNAME `rsend` →
   `rsend-euw1.forge.rmta.net.`, and TXT `_dmarc` → `v=DMARC1; p=none;`. Wait until Resend shows Verified.
3. Create an API key with **Sending access** only, for edictumgame.com.
4. Save it in Firestore (it is never in the repo):

   ```bash
   cd tools/admin && npm ci
   GOOGLE_APPLICATION_CREDENTIALS=/path/outside/the/repo/key.json node set-mail.mjs
   ```

   The sender defaults to `The Herald of Edictum <herald@edictumgame.com>`; `--from "…"` changes it, `--off` removes
   the key.
5. The hourly workflow uses the existing `FIREBASE_SERVICE_ACCOUNT` secret and `FIREBASE_PROJECT_ID` variable.

Until step 4 is done the Settings card says letters are not set up when someone asks for a code, and the job
reports "skipped".

## Support inbox: support@ and privacy@ (29 November 2026)

Email to **support@edictumgame.com** and **privacy@edictumgame.com** becomes a support ticket on the admin portal's
**Inbox** page (Support › Inbox). The team replies there; the reply is emailed to the sender from the address they
wrote to ("Edictum Support" or "Edictum Privacy"), with the ticket's reference in the subject (`[#K7Q2MX]`), and their
answer by email joins the same ticket. These addresses replace the owner's personal address on the privacy notice,
the terms, the refund and price pages, and in the game.

- A privacy request shows the date it must be answered by: 20 business days, as the privacy notice promises.
- A player's own ticket (Help page) that gave an address now gets the team's replies by email too, from support@
  (Help queries has a tick box to leave one out), and the player's answer by email joins it.
- Not filed, only counted on the Inbox page: mail to other addresses (herald@ …), automatic replies, bounces and
  mailing lists, blocked senders (Delete › Delete and block), more than 5 new tickets a day from one address or 150
  from everyone. Mail the sender's domain does not vouch for (DMARC fail) is filed but marked Suspect.
- Attachments stay at Resend (30 days on the free plan); **Get download links** on a message fetches them.
- Closed tickets go after 90 days, like every support ticket. An answer within 14 days of closing reopens it.

How it works: Resend receives the mail and calls `POST https://edictumgame.com/hooks/mail-in` (a signed webhook);
Firebase Hosting sends that path to the `paddle` function, the project's one public HTTP function, which passes it to
`functions/mail-in.js`. That fetches the email from Resend's API and files it in `support/m<email id>`
(`src: 'mail'`, no player, so only admins read it). `functions/admin.js` emails replies (`supportMail`) before
`functions/support.js` records them. Firestore (server only): `authConfig/mailIn {key, secret}`, `mailIn/` (pacing per
sender, blocked senders), `mailInDay/<date>` (the day's counts).

### Owner setup (once; the deploy with this change must be live first)

1. **Let Resend receive mail for the domain.** In Resend, Domains › edictumgame.com, switch on receiving; it shows an
   MX record. Pick one of two ways:
   - **A. Resend takes all mail for edictumgame.com** (simplest, recommended unless you use other @edictumgame.com
     addresses). At Namecheap, Domain List › edictumgame.com › Advanced DNS › Mail Settings: change *Email
     Forwarding* to *Custom MX* and add the record Resend shows (host `@`, its value, its priority). Namecheap's
     forwarding of every @edictumgame.com address then stops, and the `v=spf1 include:spf.efwd.registrar-servers.com`
     TXT record can go. Resend's record must be the domain's only (or lowest-priority) MX.
   - **B. Keep Namecheap's forwarding** for other addresses. In Resend, Emails › Receiving › ⋯ › Receiving address
     shows your `<id>.resend.app` address. At Namecheap, Advanced DNS › Redirect Email, forward `support` to
     `support@<id>.resend.app` and `privacy` to `privacy@<id>.resend.app`.
2. **Webhook.** Resend › Webhooks › Add endpoint: URL `https://edictumgame.com/hooks/mail-in`, event
   `email.received`. Its **signing secret** (`whsec_…`) is needed only for step 4.
3. **API key.** Reading received mail needs a key with **Full access**. edictumgame.com's Letters by post key already
   has it, so the inbox uses that one unless it gets a key of its own. Only if that key has *Sending access* alone:
   Resend › API Keys › Create, permission Full access, e.g. "Edictum inbox".
4. **Save the secret** (and the key, if it has one; never in the repo):

   ```bash
   cd tools/admin && npm ci
   GOOGLE_APPLICATION_CREDENTIALS=/path/outside/the/repo/key.json node set-mail.mjs --inbound
   ```

   It asks for the signing secret, then for a key: press Enter to use the Letters by post key. `--inbound --off`
   switches it off again (filed tickets stay).

Step 4 is needed only when the Letters by post key has sending access alone: with a full-access key the game reads
the webhook's signing secret from Resend itself (`GET /webhooks/{id}`, for the enabled webhook ending in
`/hooks/mail-in`), so nothing is copied by hand. A secret saved with step 4 wins over it.

Done for edictumgame.com on 29 November 2026: way A (Namecheap Custom MX `@` → `receive-euw1.forge.rmta.net`,
priority 9), the webhook, and the Letters by post key has full access, so step 4 is not needed.
5. **Try it**: write to support@edictumgame.com from another address. Within a minute the Inbox page says
   *Receiving mail* and lists it. Reply from there and check the answer arrives, then answer that email.

Until step 4 is done, the Inbox page says *Not receiving mail yet*, and mail waits at Resend; replies to players' tickets are emailed
either way (they use the sending key from Letters by post). Every received email counts toward Resend's monthly quota.

## management@ and Google Cloud's Act Now notices (17 December 2026)

Email to **management@edictumgame.com** opens a ticket on the same Inbox page, under its own filter (management@), and
the team's reply goes out from "Edictum Management". The address is for notices services send the team, which are all
automatic, so the filters for automatic mail and mailing lists do not apply there; bounces and our own mail are still
left out.

Google Cloud sends the security fixes the team must act on (a change to code, configuration or a workflow before Google
applies the fix, usually 21 days later) only to the project's **Security Essential Contacts**, with **[Act Now]** in
the subject. When such an email reaches management@ from a Google address, and Resend's receiving server saw Google's
domain vouch for it (DMARC pass), the ticket is marked Act Now (`act: true`):

- Admins **and moderators** see it in bright red with a **[!]**: a banner at the top of every page of the admin portal,
  a [!] on the Admin or Mod button in the game's header, a [!] beside Inbox and Needs attention in the menu, the top
  of Needs attention, and the top of the Inbox. A moderator may open the Inbox for these notices alone, read-only
  (`firestore.rules` lets moderators read tickets with `act: true` and no other email).
- It is never dropped by the daily limits.
- There is no reply box (Google writes from a no-reply address). An admin presses **Mark as handled** once the change
  is made; it then sits under Recently closed. Delete offers no block, which would stop the next notice.

Anyone can write [Act Now] in a subject. From another sender, or without DMARC's pass, the email is an ordinary
management@ ticket, seen by admins only and not in red, so a forged notice never reaches the moderators as urgent.
Which senders count is `ACT_NOW.from` in `functions/mail-in.js` (google.com and its subdomains).

### Owner setup (once)

Nothing changes at Namecheap or Resend: Resend already takes all mail for edictumgame.com (way A above), so
management@ arrives as soon as this change is live.

1. Google Cloud console, the project (or the organization) › **IAM & Admin › Essential Contacts** › **Add contact**.
2. Email `management@edictumgame.com`, notification category **Security** (add Technical and Suspension too if the team
   should see those notices in the Inbox). Save.
3. Keep your own address as a Security contact as well: then every Act Now notice reaches you personally and the
   game's Inbox.

A real notice cannot be summoned on demand. To see the page, `npm run test:e2e` files one in the emulators; an email
you send yourself with [Act Now] in the subject lands as an ordinary management@ ticket, as it should.

## Tests

```bash
npm run test:mail        # callable + job against the emulators
npm run test:mail-e2e    # the Settings card and a ping, in the browser
node --test test/mail-in.test.mjs   # support inbox: signatures, parsing, threading, the reply, Act Now (in npm run test:fx)
npm run test:shop-backend           # ends with test/mail-in-flow.test.mjs: webhook → ticket → reply → answer, against a stand-in for Resend
```

## Costs

Resend's free plan covers 3,000 letters a month (100 a day). Watch the daily cap: a development news post goes to
every confirmed player who wants news at once. Beyond ~100 confirmed players, move to the $20/month plan
(50,000 letters). Gmail and Yahoo also want one-click unsubscribe (`List-Unsubscribe-Post`) from bulk senders
(over 5,000 a day); that is not built yet.
