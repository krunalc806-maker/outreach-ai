# OutreachAI Security Audit (Consolidated Final)

**Date:** December 26, 2026
**Scope:** Reconciled `origin/main` (`7f61943`) vs local WIP branch `safety/cto-verification-2026-11-25` inside isolated worktree `.cto-audit-worktree`.
**Safety:** `safety/cto-verification-2026-11-25` was never modified. No migrations were executed against production. No secrets were printed or committed.

## 1. Fixed (in isolated worktree — awaiting owner approval to deploy)
- **Hardened session signing (`src/lib/auth/session.ts`)**: Removed public anon-key fallback and hardcoded secret from local WIP branch; fails closed unless `SESSION_SIGNING_SECRET` / `SUPABASE_JWT_SECRET` (≥ 16 chars) is set; timing-safe HMAC-SHA256 + strict `exp`.
- **RBAC engine (`src/lib/auth/rbac.ts`)**: Pure 5-tier role enforcement helpers.
- **Auth routes**:
  - `POST /api/auth/login`: Removed auto-signup on failed login, unsigned `httpOnly: false` cookies, and hardcoded judge bypass; added `zod`, distributed rate limiting (`failClosed: true`), real `signInWithPassword()`, `HttpOnly`/`Secure`/`SameSite=Lax` cookie (when secret set), legacy cookie cleanup, and sanitized errors.
  - `POST /api/auth/register`: Removed synthetic offline bypass; password ≥ 8 + `zod`, distributed rate limiting (`failClosed: true`), genuine errors (`400`/`503`).
  - `GET`/`POST /api/auth`: Verified session check + clears both `outreachai_auth_token` and legacy `outreachai-user-session`.
- **Cases API (`src/app/api/cases/route.ts`)**: Strict `401` (`!demo`), fixed `GET ?id=` ownership bypass, stopped trusting client-supplied `userId`/`organizationId`, RBAC `403`, owner/org check on `DELETE`.
- **Organization APIs (`src/app/api/organization/route.ts`, `src/app/api/organization/members/route.ts`)**: Supabase-only (zero `persistentStore` offline bypass, zero fake `"Acme"` default records), `crypto.randomBytes(24).toString("base64url")` invite tokens, strict `organization_id` scoping on `GET`/`POST`/`DELETE`, `zod` validation, distributed rate limiting (`failClosed: true`), explicit `401`/`403`/`404`/`429`/`503`.
- **Webhook ingestion (`src/app/api/webhook/route.ts`)**: HMAC-SHA256 `x-webhook-signature` (timing-safe) + ±300s `x-webhook-timestamp` replay protection, fail-closed `503` without `WEBHOOK_SIGNING_SECRET`, distributed rate limiting (`failClosed: true`), sanitized errors.
- **All remaining APIs (`leads`, `chat`, `email`, `ecosystem`, `user`, `campaign`, `sequences`, `templates`)**: Strict `401` + RBAC (`403`), removed `getDbProfile()` guest fallbacks, blocked self-role escalation on `POST /api/user`, `zod` + async distributed `checkRateLimit` (`failClosed: true`) on `login`, `register`, `webhook`, `leads`, `organization`, `organization/members`, `chat`, `email`, and `ecosystem` (zero remaining sync `isRateLimited()` calls in `src/app/api/`).
- **Distributed rate limiter (`src/lib/chat/rate-limit.ts`)**: Native Upstash Redis REST pipeline (`INCR` + `EXPIRE`) with `failClosed: true` when Upstash is configured and unreachable, plus explicit `RATE_LIMIT_FAIL_CLOSED=true` support to prevent silent in-memory fallback in hardened production; returns HTTP `503` on Redis unavailability.
- **HTTP security headers (`next.config.ts`)**: `poweredByHeader: false`, `HSTS`, `nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`, `X-DNS-Prefetch-Control`.
- **Additive, idempotent RLS migration (`supabase/migrations/20261226_security_rls_hardening.sql`)**: Authored (NOT executed) covering all 28 enterprise tables, safely adds missing `organization_id` column on legacy `20260827` tables when `public.organizations` exists, drops legacy permissive `20260827` policies, uses recursion-safe `public.current_user_role()`, sets `SET search_path = public` + `STABLE` + matched `REVOKE`/`GRANT` on all 5 `SECURITY DEFINER` helpers, replaces overlapping `FOR ALL` policies with explicit non-overlapping CRUD rules, and includes 3 verification SQL queries.

## 2. Verified
- `npx tsc --noEmit`: `0` errors.
- `npx eslint` on all 11 security, org & rate-limit files: `0` errors, `0` warnings.
- `npm run build`: `50/50` static pages generated in `1071ms`.
- Security & AuthZ Matrix (`verify_security_matrix.js`): **`37/37 PASS` (`0` failures)**.
- Static SQL validation: balanced `$$` (`38`), `DO $$`/`END $$;` (`14/14`), zero destructive SQL (`DROP TABLE`/`TRUNCATE`/`DELETE FROM`), `5/5` `SECURITY DEFINER` functions hardened with `SET search_path = public` + matched `REVOKE`/`GRANT`.
- API rate-limiter sweep: `0` remaining sync `isRateLimited()` calls in `src/app/api/`.
- 13-route mobile SEO/A11y/Responsive/Link/Header Suite: **`TOTAL FAILED: 0`**.
- 13-route desktop (`1440×900`) responsive check: **`13/13 PASS`**.

## 3. Still needs manual action
- Reconcile `20260831_ai_ecosystem.sql` vs `20260827_initial_schema.sql` / `20261124_enterprise_master_schema.sql` before applying `20260831` (`memory_records.case_id UUID` vs `cases.id TEXT`, and `agent_runs.id TEXT` vs `UUID` / `agent_id`).
- Run `npm audit` on a network with standard npm TLS trust (or enable GitHub Dependabot alerts) — blocked here by sandbox/local TLS root CA.
- Back up staging/production Supabase, apply `20261124_enterprise_master_schema.sql` (if not yet applied), then review and apply `20261226_security_rls_hardening.sql` and run its 3 verification SQL queries.
- Execute Part B of `STAGING_E2E_TEST_PLAN.md` with 3 disposable staging test accounts.
- Never set `OUTREACHAI_OFFLINE_TEST_MODE=true` in Vercel Production.
- Consider adding `RATE_LIMIT_FAIL_CLOSED=true` once Upstash env vars are verified in Vercel Production, adding a `Content-Security-Policy-Report-Only` header, and splitting public `/contact` inquiries into a dedicated `/api/contact` endpoint later.

## 4. Blocked by missing credentials or external approval
- `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (not present in `.env.local` — required for distributed multi-instance rate limiting).
- `WEBHOOK_SIGNING_SECRET` (not present in `.env.local` — `POST /api/webhook` safely returns `503` until set).
- `SESSION_SIGNING_SECRET` / `SUPABASE_JWT_SECRET` (optional fallback cookie signing; currently fails closed to Supabase Auth SSR cookies only).
- `SUPABASE_SERVICE_ROLE_KEY` (only if server-side admin scripts/jobs are added; never expose client-side).
- Live Supabase RLS inspection and staging authenticated E2E execution.
