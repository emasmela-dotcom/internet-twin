# Internet Twin

An AI version of you that friends can chat with when you're offline.

## Setup

1. Copy `.env.example` to `.env.local` and add your Neon `DATABASE_URL` + `JWT_SECRET`.
2. Optional: add `OPENAI_API_KEY` for smarter replies (works without it using persona rules).
3. Run database setup once (after `DATABASE_URL` is in `.env.local`):

```bash
npm run db:setup
```

Or paste `scripts/schema.sql` into the Neon SQL Editor and run it there.

4. Start dev server:

```bash
npm run dev
```

## Flow

1. Sign up → train your twin (onboarding)
2. Copy share link from dashboard → `/t/your-slug`
3. Friends chat with your twin

## Stack

- Next.js 15
- Neon Postgres
- JWT auth (no Supabase)
