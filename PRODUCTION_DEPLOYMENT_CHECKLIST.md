# OutreachAI — Production Deployment Checklist

**Target Branch:** `main` (via Vercel Preview verification on `release/staging-consolidated-2026-12-26` first)
**Production URL:** `https://outreach-ai-xi-one.vercel.app/`

## Stage 1 — Staging / Vercel Preview Setup
- [ ] Confirm your separate **staging Supabase project ref** is NOT `oevifluecwdnjrxmaglx.supabase.co` (currently in `.env.local`).
- [ ] Create a staging **Upstash Redis** database and copy REST URL + token.
- [ ] Generate `WEBHOOK_SIGNING_SECRET` (`openssl rand -hex 32`) and optional `SESSION_SIGNING_SECRET` (`openssl rand -hex 32`).
- [ ] Configure **Vercel Preview** environment variables (separate from Production):
  - `NEXT_PUBLIC_SITE_URL` (preview URL or canonical staging URL)
  - `NEXT_PUBLIC_SUPABASE_URL` (staging URL)
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (staging anon key)
  - `UPSTASH_REDIS_REST_URL` (staging)
  - `UPSTASH_REDIS_REST_TOKEN` (staging)
  - `RATE_LIMIT_FAIL_CLOSED=true`
  - `WEBHOOK_SIGNING_SECRET` (staging)
  - Ensure `OUTREACHAI_OFFLINE_TEST_MODE` is **unset / not `true`**.
- [ ] Back up staging Supabase, run the read-only column inspection query from `DATABASE_MIGRATION_GUIDE.md`, and apply in order:
  1. `20261124_enterprise_master_schema.sql` (review/copy from `safety/cto-verification-2026-11-25`)
  2. `20261226_ai_ecosystem_reconciled.sql` (do **not** apply legacy `20260831_ai_ecosystem.sql`)
  3. `20261226_security_rls_hardening.sql`
  4. All 3 post-migration SQL verification queries (`rowsecurity`, `pg_policies`, `pg_proc.proconfig`).
- [ ] Commit verified changes inside `.cto-audit-worktree` and push staging branch only (never `main` yet):
  ```powershell
  git -C "D:\OutreachAI\.cto-audit-worktree" push -u origin release/staging-consolidated-2026-12-26
  ```
- [ ] Create 3 disposable staging accounts (`Organization Admin`, `Case Officer`, `Auditor`) and run Part B of `STAGING_E2E_TEST_PLAN.md` (including cross-org isolation, org member invite/delete, Upstash `429` burst & outage `503`, webhook HMAC & replay rejection).
- [ ] Run `npm audit` on a standard network or verify GitHub Dependabot alerts.

## Stage 2 — Production Cutover (Only After Owner Approval)
- [ ] Confirm all staging E2E checks pass and zero critical/high dependency CVEs remain unaddressed.
- [ ] Configure production **Upstash Redis**, `RATE_LIMIT_FAIL_CLOSED=true`, and production `WEBHOOK_SIGNING_SECRET` in **Vercel Production**.
- [ ] Confirm `NEXT_PUBLIC_SITE_URL=https://outreach-ai-xi-one.vercel.app` and `OUTREACHAI_OFFLINE_TEST_MODE` is unset/false in **Vercel Production**.
- [ ] Back up production Supabase and inspect live schemas.
- [ ] Apply reviewed migrations (`20261124` + `20261226_ai_ecosystem_reconciled.sql` + `20261226_security_rls_hardening.sql`) and run the 3 verification SQL queries.
- [ ] Merge/fast-forward push the approved release branch to `origin/main` (never force-push).
- [ ] Verify live production URLs (`/`, `/about`, `/demo`, `/evidence`, `/robots.txt`, `/sitemap.xml`, `/favicon.ico`, `/logo.png`, `/opengraph-image`, `/twitter-image`, `/manifest.webmanifest`), HTTP security headers, `/dashboard` `307`, and `/api/webhook` HMAC enforcement.
- [ ] Re-run mobile & desktop Lighthouse in Chrome DevTools / PageSpeed Insights.
- [ ] Submit `https://outreach-ai-xi-one.vercel.app/sitemap.xml` once in Google Search Console if needed.
