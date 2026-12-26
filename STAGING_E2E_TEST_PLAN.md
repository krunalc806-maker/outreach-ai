# OutreachAI Staging Authenticated End-to-End Test Plan

**Scope:** Non-destructive verification against a **staging** Supabase project and Vercel Preview deployment. Never run against real customer data.

## Prerequisites
- Dedicated staging Supabase project with `20261124_enterprise_master_schema.sql` and `20261226_security_rls_hardening.sql` applied (reconcile `memory_records.case_id` type if applying `20260831_ai_ecosystem.sql`).
- Vercel Preview environment variables set (see Production Environment Checklist below).
- Two disposable test accounts:
  - `org_a_admin@example.test` (Role: `Organization Admin`, Org A)
  - `org_a_auditor@example.test` (Role: `Auditor`, Org A)
  - `org_b_admin@example.test` (Role: `Organization Admin`, Org B)

## Test Execution Status

### A. Executed Locally (Automated — No Credentials Needed)
- [x] Unauthenticated `GET/POST/DELETE` on `/api/cases`, `/api/leads` (`GET`/`DELETE`), `/api/user`, `/api/campaign`, `/api/chat`, `/api/email`, `/api/ecosystem`, `/api/sequences`, `/api/templates`, `/api/organization`, `/api/organization/members` return HTTP `401`.
- [x] Forged legacy unsigned cookie (`outreachai-user-session`) is rejected (`401`).
- [x] Hardcoded judge bypass credentials are rejected (`401`/`503`).
- [x] `POST /api/webhook` fails closed (`503`) when `WEBHOOK_SIGNING_SECRET` is unset.
- [x] `POST /api/leads` rejects malformed email with HTTP `400`.
- [x] `POST /api/auth/login` rejects invalid payload (`400`); `POST /api/auth/register` rejects short password (`400`).
- [x] Unauthenticated `GET /dashboard` redirects `307 -> /login?next=%2Fdashboard`.
- [x] All 13 public routes pass SEO, JSON-LD, security headers, mobile WCAG 2.2 AA contrast, overflow, and broken-link checks.

### B. Blocked Pending Staging Credentials (Run After Setup)
1. **Registration & Login**:
   - Register `org_a_admin@example.test` via `POST /api/auth/register` → verify HTTP `200`, profile created in `public.profiles`, `role = 'Individual Consumer'`.
   - Login with wrong password → verify HTTP `401` and no cookie issued.
   - Login with correct password → verify HTTP `200`, `HttpOnly; Secure; SameSite=Lax` cookie only if `SESSION_SIGNING_SECRET` is configured.
2. **Logout & Session Expiry**:
   - Call `POST /api/auth` → verify `outreachai_auth_token` cleared (`maxAge=0`) and subsequent `GET /api/user` returns `401`.
   - Present an expired signed token (`exp < now`) → verify `401`.
3. **Organization Isolation & RBAC**:
   - As `org_a_admin`, create Org A + invite member via `POST /api/organization/members` → verify HTTP `201`, cryptographic token length ≥ 32 chars, no fake defaults returned by `GET /api/organization`.
   - As `org_b_admin`, call `GET /api/organization`, `DELETE /api/organization/members?id=<org_a_member>` → verify `404`/`403` (cannot access or delete Org A data).
   - As `org_a_auditor`, call `POST /api/cases`, `DELETE /api/cases?id=<id>`, `POST /api/organization` → verify HTTP `403`.
4. **Case Creation & Deletion**:
   - As `org_a_admin`, create case via `POST /api/cases` attempting to spoof `userId`/`organizationId` → verify server stamps real `user.id` and `org_a`.
   - As `org_b_admin`, request `GET /api/cases?id=<org_a_case_id>` → verify HTTP `403`.
   - As `org_a_admin`, delete test case via `DELETE /api/cases?id=<org_a_case_id>` → verify HTTP `200` and row removed.
5. **Webhook Signature & Replay Protection**:
   - Compute valid HMAC-SHA256 of `${unix_ts}.${raw_body}` using `WEBHOOK_SIGNING_SECRET` → verify `POST /api/webhook` returns `200`.
   - Replay with `x-webhook-timestamp` older than 300s → verify `401`.
   - Tamper 1 byte in body or signature → verify `401`.
6. **Distributed Rate Limiting (Upstash Redis)**:
   - Send >15 `POST /api/auth/login` requests within 60s across parallel connections → verify HTTP `429`.
   - Temporarily misconfigure Upstash URL on Preview → verify sensitive endpoints fail closed with HTTP `503`.
7. **Database RLS SQL Verification**:
   - Run the 3 verification queries at the bottom of `supabase/migrations/20261226_security_rls_hardening.sql` in the staging SQL Editor → confirm every public table has `rowsecurity = true`, explicit policies exist, and `proconfig` includes `search_path=public` on all `SECURITY DEFINER` functions.
