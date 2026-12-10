# DEXSPHERE

[![DEXSPHERE CI](https://github.com/shushankreddyk-lab/DEXsphere/actions/workflows/ci.yml/badge.svg)](https://github.com/shushankreddyk-lab/DEXsphere/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Live:** [https://dexsphere.in](https://dexsphere.in)

**DEXSPHERE** is a student developer ecosystem and campus innovation network uniting a multi-event tech arena, a student dev studio, and cryptographically signed Student IDs.

## Architecture

- **`frontend/`** — React + Vite + Tailwind CSS v4, Web Crypto API (`AES-GCM` 256-bit E2EE), React Router (lazy-loaded routes), Zod validation, Vitest, and Vercel security headers (`vercel.json`).
- **`backend/supabase/`** — Managed PostgreSQL with `pgcrypto`, Row-Level Security (RLS), `HMAC-SHA256` Student ID signing, server-side eligibility checks (`apply_for_opportunity`), referral XP engine, teammate pairing (`projects`, `team_requests`), and Deno Edge Function (`functions/verify/index.ts`).

## Environment Variables (`frontend/.env.local`)

| Variable | Description |
| :--- | :--- |
| `VITE_SUPABASE_URL` | Your Supabase Project URL |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase `anon` public key |

## Local Setup

```bash
npm --prefix frontend install
npm --prefix frontend run lint
npm --prefix frontend test
npm run dev
```

## Roadmap

- **Phase 1 (Dec 2026):** Core Platform, AES-GCM 256 E2EE Vaults, HMAC-SHA256 DEX IDs, Admin Console, and Teammate Pairing.
- **Phase 2 (Jan 2027):** DEX Duel 2027 (Round 1: AI Arena — Jan 6; Round 2: Code Sprint — Jan 10).
- **Phase 3 (Q1–Q2 2027):** Multi-campus expansion & Recruiter Verification Portal.
