# Sign in with Microsoft

"Continue with Microsoft" sits with Google, Discord and email in the account dialog. It is Firebase's own
`microsoft.com` provider, free like Google (not an OpenID Connect provider, which Firebase bills from the
50th monthly user). The game links it to a guest the way it links Google: a pop-up on a computer, a trip to
Microsoft and back on a phone (`src/shim.js`, `oauthLink`). A Microsoft account that already has a nation
switches to it, asked first while the guest has a nation of its own.

Firebase needs an app registration from Microsoft: an **Application (client) ID** and a **client secret**.
The registration lives in a Microsoft Entra tenant of the game's own, never in an employer's tenant: whoever
runs that tenant runs the game's Microsoft sign-in.

## 1. A tenant of the game's own

Microsoft lets an app be registered only inside a tenant, and asks for an Azure account to create one.

1. Use a **personal** Microsoft account for it (Outlook.com, or a Microsoft account made with your own
   address at <https://signup.live.com>), with two-step verification on. Not a work or school account:
   when that job ends, so does the access.
2. With that account, sign up at <https://azure.microsoft.com/free>. Microsoft asks for a phone and a card
   to check who you are. App registrations and Microsoft Entra ID Free cost nothing; nothing in this
   guide needs a paid service. The sign-up makes a tenant called **Default Directory**, with you as its
   Global Administrator.
3. Open <https://entra.microsoft.com>, check the tenant in the top-right corner, and give it the game's
   name: **Entra ID** → **Overview** → **Properties** → **Name**: `Edictum` → **Save**.
   (A separate tenant instead: **Entra ID** → **Overview** → **Manage tenants** → **Create** →
   **Microsoft Entra ID**, organisation name Edictum, initial domain such as `edictumgame`. Its
   `.onmicrosoft.com` name cannot be changed later.)
4. Add a second Global Administrator you trust, or keep the account's recovery details current: a tenant
   whose only admin is locked out takes Microsoft support to recover.

## 2. The app registration

In <https://entra.microsoft.com>, in the Edictum tenant:

1. **Entra ID** → **App registrations** → **New registration**.
   - **Name**: `Edictum`. Players see it on Microsoft's consent page.
   - **Supported account types**: **Any Entra ID Tenant + Personal Microsoft accounts**. The game asks
     Microsoft's `common` tenant (Firebase's default), which needs exactly this choice. ("Personal
     accounts only" refuses `common`: the game would then need `tenant: 'consumers'` in `provider()`.)
   - **Redirect URI**: platform **Web**, `https://edictumgame.com/__/auth/handler`.
   - **Register**. Copy the **Application (client) ID** from the overview page.
2. **Authentication** (or **Redirect URIs**) → under **Web**, add the other two handlers, each exactly:
   - `https://edictum-b30de.firebaseapp.com/__/auth/handler` (the game at `edictum-b30de.web.app`)
   - `https://edictum-staging.firebaseapp.com/__/auth/handler` (staging and PR previews)

   Leave **Implicit grant** (access tokens, ID tokens) off: Firebase uses the authorisation code.
   **Save**.
3. **Certificates & secrets** → **Client secrets** → **New client secret**. Description `Firebase`,
   expiry **24 months** (the longest offered) → **Add**. Copy the **Value** at once (not the Secret ID):
   it is never shown again. Put a reminder in your calendar a few weeks before it expires (see
   *Renewing the secret*).
4. **Branding & properties**: home page `https://edictumgame.com`, terms
   `https://edictumgame.com/terms`, privacy `https://edictumgame.com/privacy`, and the logo (a square
   PNG, such as `src/apple-touch-icon.png`). **Save**.
5. **API permissions**: keep the default **Microsoft Graph › User.Read** (delegated) and add nothing else.
   The game adds only OpenID's own `email` and `profile` scopes, so the account panel can show the address.

## 3. Firebase

For each project, production `edictum-b30de` and staging `edictum-staging`:

1. Firebase console → **Authentication** → **Sign-in method** → **Add new provider** → **Microsoft**.
2. Switch on **Enable**, paste the **Application ID** (the client ID) and the **Application secret**
   (the secret's Value), **Save**.
3. The dialog shows the project's callback URL (`https://<project id>.firebaseapp.com/__/auth/handler`):
   it should be one of the redirect URIs of step 2. The game on edictumgame.com uses
   `https://edictumgame.com/__/auth/handler` instead (`SIGN_IN_HOSTS` in `src/shim.js`).
4. **Settings** → **Authorised domains** already lists edictumgame.com (Google sign-in needs it too).

Ship the game's Microsoft button only once production has the provider switched on: until then the
button answers "This way of signing in is not switched on for this game yet."

## What players see

- A personal account (Outlook, Hotmail, Live, Xbox) signs in after Microsoft's consent page, which names
  Edictum and says it is not from a verified publisher. Microsoft's **publisher verification** removes
  that line, but needs a Microsoft AI Cloud Partner Program account for a business, so the game does
  without it.
- A work or school account works where that organisation lets its people consent to apps themselves.
  Many do not, for apps from unverified publishers: Microsoft then asks for an administrator's approval,
  and the player should use a personal account or another way to sign in.
- The account panel shows the address Microsoft shares; the ban marks (`functions/eligibility.js`,
  `identityHashes`) note the Microsoft account's ID, as they do Google's.

## Renewing the secret

When the secret expires, Microsoft refuses the code exchange and "Continue with Microsoft" fails for
everyone (players already linked can still use their other ways, and every device that is signed in
stays signed in). Before then: **Certificates & secrets** → **New client secret**, paste its Value into
Firebase in both projects (step 3), check a sign-in, then delete the old secret.

## Testing

The Auth emulator stands in for Microsoft's window as it does for Google's: `npm run test:signin`
(section 18) links Microsoft to a guest and switches another browser to that account.
