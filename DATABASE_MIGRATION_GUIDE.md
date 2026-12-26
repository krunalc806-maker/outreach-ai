# OutreachAI — Database Migration Guide

**Date:** December 26, 2026
**Status:** Reconciled and statically validated (`ok: true`, zero destructive SQL). **NOT executed against staging or production.**

## 1. Migration Inventory
| File | Location | Purpose |
| --- | --- | --- |
| `20260827_initial_schema.sql` | `main` | Legacy core tables (`profiles.full_name`, `cases.id TEXT`, `case_events` TEXT, `agent_runs` TEXT + `case_id TEXT NOT NULL`, `chat_conversations` TEXT, `templates` UUID, `sequences` UUID). |
| `20260829_unstop_master_schema.sql` | `main` | Alternate legacy schema (`profiles.name` without `role`/`full_name`, `cases.id UUID`, `leads.id UUID`, `chat_conversations.id UUID`, `"User owns ..."` policies, `handle_new_user()` without `search_path`). |
| `20260831_ai_ecosystem.sql` | `main` | Legacy AI ecosystem migration — **superseded** by `20261226_ai_ecosystem_reconciled.sql` due to `memory_records.case_id UUID` vs `TEXT`, `agent_runs` table collision, `uuid_generate_v4()`, and non-idempotent `CREATE POLICY`. |
| `20261124_enterprise_master_schema.sql` | `safety/cto-verification-2026-11-25` (untracked, read-only) | Enterprise 28-table multi-tenant schema (`organizations`, `organization_memberships`, `team_invitations`, `api_keys`, `integrations`, `webhook_events`, `usage_quotas`, etc.). Uses `CREATE TABLE IF NOT EXISTS`. **Copy/review into release branch before running.** |
| `20261226_ai_ecosystem_reconciled.sql` | `.cto-audit-worktree` | **New additive, idempotent AI ecosystem migration** — uses `gen_random_uuid()`, dynamically matches `memory_records.case_id` to `public.cases.id` (`UUID` or `TEXT`), creates `public.ecosystem_agent_runs` (matching `src/app/api/ecosystem/route.ts`), drops old policies idempotently, enables strict owner RLS. |
| `20261226_security_rls_hardening.sql` | `.cto-audit-worktree` | **Hardened additive, idempotent RLS migration** — ensures `profiles.role` exists, hardens 5 `SECURITY DEFINER` helpers (`SET search_path = public`, `STABLE`, `REVOKE`/`GRANT`) plus legacy `handle_new_user()` `search_path`, adds missing `organization_id` on 10 legacy tables, enables RLS on all 28 enterprise + legacy + ecosystem tables, drops `20260827`/`20260829`/`20260831`/`20261124` permissive policies (`OR user_id IS NULL`), and enforces strict `(organization_id IS NULL AND user_id = auth.uid()) OR (organization_id IS NOT NULL AND org-role check)` policies to block cross-org spoofing. |

## 2. Resolved Conflicts
1. **`memory_records.case_id` (`UUID` vs `TEXT`)**: Resolved dynamically in `20261226_ai_ecosystem_reconciled.sql` by inspecting `information_schema.columns` for `public.cases.id`.
2. **`agent_runs` table collision**: Resolved non-destructively by creating `public.ecosystem_agent_runs` and updating `src/app/api/ecosystem/route.ts` to write/update `ecosystem_agent_runs`. Legacy `public.agent_runs` (if present) stays untouched and receives strict `auth.uid() = user_id` RLS policies.
3. **`profiles.role` missing on `20260829` schemas**: Resolved additively via `ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'Individual Consumer'` before `current_user_role()` and `profiles_*` policies.
4. **Legacy `handle_new_user()` missing `search_path`**: Hardened dynamically via `ALTER FUNCTION public.handle_new_user() SET search_path = public;` when present.
5. **Cross-org spoofing via `user_id = auth.uid()` + foreign `organization_id`**: Fixed in `20261226_security_rls_hardening.sql` across `cases`, `leads`, `campaigns`, `sequences`, `templates`, `consumer_grievances`, and 8 case-linked child tables.
6. **Legacy `OR user_id IS NULL` leaks on `agent_runs`, `chat_conversations`, `chat_messages`, `workspaces`, `workspace_items`, `memory_records`, `document_chunks`**: Now explicitly dropped and replaced with strict `TO authenticated` owner policies.
7. **Org-admin initial membership bootstrap**: `memberships_insert_admin` intentionally stays non-recursive and admin-only; create the first `Organization Admin` membership row via Supabase SQL / `service_role` (or a future atomic `create_organization_with_owner()` RPC).

## 3. Recommended Execution Order (Staging First)
1. **Confirm staging project ref is NOT production** (`oevifluecwdnjrxmaglx.supabase.co` is currently in `.env.local` — verify before connecting anything).
2. **Take a full Supabase backup/snapshot.**
3. **Inspect live tables and column types (read-only):**
   ```sql
   SELECT table_name, column_name, data_type
   FROM information_schema.columns
   WHERE table_schema = 'public' AND column_name IN ('id', 'case_id', 'organization_id', 'agent_id', 'role')
   ORDER BY table_name, column_name;
   ```
4. Apply baseline (`20260827` / `20260829`) **only** on a blank staging DB matching your production baseline.
5. Review and apply `20261124_enterprise_master_schema.sql` (28 enterprise tables).
6. Apply `20261226_ai_ecosystem_reconciled.sql` (do **not** run legacy `20260831_ai_ecosystem.sql`).
7. Apply `20261226_security_rls_hardening.sql`.
8. Run all 3 verification SQL queries at the bottom of `20261226_security_rls_hardening.sql`:
   - Confirm `rowsecurity = true` on every public table.
   - Confirm zero leftover `OR user_id IS NULL`, `"User owns ..."`, or `"Cases org or owner access"` policies.
   - Confirm `proconfig` includes `search_path=public` on all `SECURITY DEFINER` functions (`current_user_role`, `is_org_member`, `org_role`, `is_org_admin`, `can_write_org`, and `handle_new_user` if present).

## 4. Rollback Considerations
- Both `20261226_security_rls_hardening.sql` and `20261226_ai_ecosystem_reconciled.sql` contain **zero** `DROP TABLE`, `TRUNCATE`, `DELETE FROM`, or column-drop statements.
- If a policy blocks a legitimate staging query, inspect `pg_policies` and adjust that specific policy before promoting to production.
- Restore from the pre-migration snapshot only if an earlier baseline migration needs full reversal.
