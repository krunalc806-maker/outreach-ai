# OutreachAI — Staging Test Results

**Date:** December 26, 2026
**Environment:** Local isolated production build (`next start` from `.cto-audit-worktree`) + Headless Chromium (`412×915` mobile & `1440×900` desktop).
**External staging Supabase / Upstash / Vercel Preview:** **BLOCKED** — both `.env.local` files (`mtime=2026-11-25`) still reference production (`oevifluecwdnjrxmaglx.supabase.co`), and `.env.staging.local` has not been created yet.

## 1. Automated & Local Checks — PASS
- `npx tsc --noEmit`: **PASS** (`0` errors)
- `npx eslint` (auth, proxy, profile, DB, API, chat, rate-limit files): **PASS** (`0` errors, `0` warnings)
- `npm run build` (Next.js 16.2.12 Turbopack): **PASS** (`50/50` static pages in `1037ms`)
- `verify_security_matrix.js`: **37/37 PASS** (`0` failures)
- `verify_crypto_rbac.js`: **14/14 PASS** (`0` failures) — webhook HMAC valid/tampered/stale/missing, signed/expired/tampered session tokens, RBAC `403`, `RATE_LIMIT_FAIL_CLOSED=true` (`503`)
- `verify_proxy_legacy.js`: **PASS** (`HTTP 307 -> /login?next=%2Fdashboard` on forged `outreachai-user-session`)
- `verify_cto_suite.js` (`412×915` mobile): **TOTAL FAILED: 0** (`6/6` headers, `X-Powered-By` removed, `/dashboard` `307`, `13/13` SEO/JSON-LD, `13/13` contrast across `1,156` text elements, `13/13` `overflowX=false`, `15/15` valid links)
- `verify_desktop_13.js` (`1440×900` desktop): **13/13 PASS** (`overflowX=false`, single `<h1>`)
- `validate_sql_new.js`: **PASS**
  - `20261226_security_rls_hardening.sql`: `ok: true`, `dollars: 46`, `doBlocks/endBlocks: 18/18`, `secDef: 5`, `searchPath: 6`, `revokePub: 5`, `grantAuth: 5`, `destructive: []`, `orUserNull: []`
  - `20261226_ai_ecosystem_reconciled.sql`: `ok: true`, `dollars: 2`, `doBlocks/endBlocks: 1/1`, `sqlTags: 6`, `destructive: []`, `orUserNull: []`
- `scripts/check-staging-env.mjs .env.local`: **Expected FAIL (`8` items)** — accurately flagged production Supabase ref `oevifluecwdnjrxmaglx.supabase.co`, production `SITE_URL`, `OUTREACHAI_OFFLINE_TEST_MODE=true`, and missing Upstash/`WEBHOOK_SIGNING_SECRET`/`RATE_LIMIT_FAIL_CLOSED`.
- `scripts/check-staging-env.mjs .env.staging.local`: **FAIL** — file not found yet.

## 2. Live Staging Checks — BLOCKED (Not Executed)
- **`npm audit`**: Blocked locally by host TLS root CA (`unable to verify the first certificate`).
- **Live Lighthouse CLI**: Blocked by the same TLS restriction.
- **20-point live staging E2E** (registration, email confirmation, login/logout, password recovery, profile, org creation & invitations, RBAC, cases/leads/campaigns/sequences/templates CRUD, AI chat persistence, document uploads, webhook delivery, Upstash `429`/`503`, cross-org denial, live SQL verification queries): **NOT executed** until `.env.staging.local` is populated with the separate resumed staging project and migrations are approved and applied.
