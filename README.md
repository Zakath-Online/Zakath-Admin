<div align="center">

<h1>Diwan</h1>

<p><strong>The Zakath Online admin portal (repository Zakath-Admin): support tickets, accounts and the launch waitlist.</strong></p>

<p>
  <a href="https://github.com/Zakath-Online/Zakath-Admin/actions/workflows/ci.yml"><img src="https://github.com/Zakath-Online/Zakath-Admin/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-Apache--2.0-0f5132" alt="Licence: Apache-2.0"></a>
</p>

</div>

---

Diwan runs at `admin.zakath.online` for Zakath Online admins only ([ADR 0011](https://github.com/Zakath-Online/Zakath-Docs/blob/main/decisions/0011-diwan-admin-portal-and-support.md)). It shares the Firebase project with [Hawl](https://github.com/Zakath-Online/Zakath-App) and the [website](https://github.com/Zakath-Online/Zakath-Web).

## What it does

- **Inbox:** support requests from Hawl's Help page, by status (new, open, waiting on user, resolved). Reply (the person gets an email; Hawl users read the reply in the app), add internal notes, change status.
- **Users:** find an account by email; see sign-in methods, verification, two-step sign-in and activity; resend the verification email; disable or enable sign-in; delete the account on request, data key first.
- **Waitlist:** everyone who joined on zakath.online; search, mark contacted, remove on request, download as CSV.
- **Audit:** every admin action is recorded and cannot be edited.

Diwan cannot see anyone's finances. Records are encrypted with per-user keys wrapped by Hawl's key-encryption key, which Diwan never holds.

## Access

Sign-in needs a verified email and the Firebase custom claim `admin: true`, checked against Firebase on every request. The claim is granted only with the script in [Zakath-Firebase](https://github.com/Zakath-Online/Zakath-Firebase) (`pnpm set-admin you@example.com`). Admin sessions last 12 hours.

## Stack

Next.js 16 on the Cloudflare Workers free tier (OpenNext), Firebase Authentication and Firestore on the free Spark plan through their REST APIs, Tailwind CSS 4, Vitest. `src/firebase/` is shared with Hawl; keep the two copies in step.

## Local development

```sh
pnpm install
cp .dev.vars.example .dev.vars   # then set DIWAN_SECRET: openssl rand -base64 32
pnpm emulators                    # Auth on 9099, Firestore on 8080 (needs Java 21)
pnpm dev                          # http://localhost:3001
```

To make a local admin, create an account in the Auth emulator and set its custom claims to `{"admin":true}` and its email to verified, for example with the emulator's `accounts:update` endpoint.

## Deploying

Cloudflare Workers Builds is connected to this repository: every merge to `main` builds with `npx opennextjs-cloudflare build` and deploys with `npx opennextjs-cloudflare deploy` (Node 26, set by the `NODE_VERSION` build variable). Secrets stay on the Worker and are not needed at build time. The steps below are for the first deployment or a manual one.

Free plans only. One-time setup:

1. In `wrangler.jsonc`, set `FIREBASE_PROJECT_ID` and `FIREBASE_API_KEY` (the Diwan web app's config).
2. `wrangler secret put` for `FIREBASE_SERVICE_ACCOUNT`, `DIWAN_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `RESEND_API_KEY`.
3. Add `https://admin.zakath.online/api/auth/google/callback` to the Google OAuth client's redirect URIs, and `admin.zakath.online` to Firebase's authorised domains.
4. `pnpm deploy`, or connect Workers Builds.

## Licence

[Apache-2.0](LICENSE).
