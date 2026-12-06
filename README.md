# Sleigh List – Christmas gift tracker

Track Christmas presents: who they're for, what they cost and how much you've spent.

- Next.js App Router, deployed on Vercel
- Neon Postgres (`DATABASE_URL`, server-only) via `@neondatabase/serverless`
- Neon Auth email/password and Google sign-in via `@neondatabase/auth` (`NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`)

## Development

```bash
cp .env.example .env.local   # fill in values
npm install
npm run dev
```

## Database

App-owned migrations live in `db/migrations.mjs` (tables `recipients`, `gifts`, `app_migrations`).
They run during `npm run build` when `DATABASE_URL` is set, and lazily on the first query at runtime.
The managed `neon_auth` schema is never modified.

## Auth

- `proxy.ts` guards `/dashboard` and `/recipients/*` using the Neon Auth middleware.
- "Continue with Google" calls `signIn.social` from a server action; Google returns to `/dashboard`, where the
  middleware completes the OAuth session exchange. Google must be enabled as a provider in the Neon Auth settings,
  and the production domain must be listed as a trusted domain there.
- Every protected page and server action also verifies the session server-side (`requireUser()` in `lib/auth.ts`)
  and scopes all queries to the signed-in user's id.
