# DEXSPHERE

**DEXSPHERE** is a student developer ecosystem and campus innovation network uniting a multi-event tech arena, a student dev studio, and cryptographically signed Student IDs.

## Architecture

- **`frontend/`** — React + Vite + Tailwind CSS v4, Web Crypto API (`AES-GCM` 256-bit E2EE), React Router (lazy-loaded routes), Zod validation, and Vercel security headers (`vercel.json`).
- **`backend/supabase/`** — Managed PostgreSQL with `pgcrypto`, Row-Level Security (RLS), `HMAC-SHA256` Student ID signing, server-side eligibility checks (`apply_for_opportunity`), referral XP engine, and Deno Edge Function (`functions/verify/index.ts`).

## Local Setup

1. Copy `frontend/.env.local.example` to `frontend/.env.local` and add your `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. Run the SQL migrations in `backend/supabase/migrations/` (`001` through `005`) in your Supabase SQL Editor.
3. Install dependencies and start the dev server:
   ```bash
   npm --prefix frontend install
   npm run dev
   ```
