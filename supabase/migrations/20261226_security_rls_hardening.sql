-- ============================================================================
-- OUTREACHAI ADDITIVE, IDEMPOTENT SUPABASE RLS & SECURITY HARDENING MIGRATION
-- File: supabase/migrations/20261226_security_rls_hardening.sql
--
-- IMPORTANT:
-- - DO NOT execute automatically against staging or production without owner
--   backup, schema inspection, and explicit approval.
-- - Safe and idempotent: checks table/column/function existence before altering
--   or creating policies. Zero DROP TABLE / TRUNCATE / DELETE FROM statements.
-- - Prerequisite: apply 20261124_enterprise_master_schema.sql FIRST so
--   public.organizations and public.organization_memberships exist.
-- - For 20260831 AI ecosystem tables, apply 20261226_ai_ecosystem_reconciled.sql
--   instead of the legacy 20260831_ai_ecosystem.sql file.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. ENSURE public.profiles HAS role COLUMN BEFORE DEFINING role-based helpers
--    (Legacy 20260829_unstop_master_schema.sql omits profiles.role.)
-- ----------------------------------------------------------------------------
DO $$ BEGIN
  IF to_regclass('public.profiles') IS NOT NULL THEN
    ALTER TABLE public.profiles
      ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'Individual Consumer';
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 1. HARDENED SECURITY DEFINER HELPERS (explicit search_path = public)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_org_member(target_org_id TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
BEGIN
  IF target_org_id IS NULL OR auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;
  RETURN EXISTS (
    SELECT 1
    FROM public.organization_memberships
    WHERE organization_id = target_org_id
      AND user_id = auth.uid()
      AND status = 'Active'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.org_role(target_org_id TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
DECLARE
  member_role TEXT;
BEGIN
  IF target_org_id IS NULL OR auth.uid() IS NULL THEN
    RETURN NULL;
  END IF;
  SELECT role INTO member_role
  FROM public.organization_memberships
  WHERE organization_id = target_org_id
    AND user_id = auth.uid()
    AND status = 'Active'
  LIMIT 1;
  RETURN member_role;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_org_admin(target_org_id TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
BEGIN
  RETURN public.org_role(target_org_id) = 'Organization Admin';
END;
$$;

CREATE OR REPLACE FUNCTION public.can_write_org(target_org_id TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
BEGIN
  RETURN public.org_role(target_org_id) IN ('Organization Admin', 'Case Officer');
END;
$$;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_org_member(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.org_role(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_org_admin(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_write_org(TEXT) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_org_member(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.org_role(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_org_admin(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_write_org(TEXT) TO authenticated;

-- Harden legacy SECURITY DEFINER trigger function if present
DO $$ BEGIN
  IF to_regprocedure('public.handle_new_user()') IS NOT NULL THEN
    EXECUTE 'ALTER FUNCTION public.handle_new_user() SET search_path = public;';
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 2. SAFELY ADD MISSING organization_id COLUMN ON LEGACY 20260827/20260829 TABLES
--    (CREATE TABLE IF NOT EXISTS in 20261124 does not add columns to existing
--     tables created by earlier migrations.)
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  tbl TEXT;
  legacy_tables TEXT[] := ARRAY[
    'cases',
    'case_events',
    'case_evidence',
    'consents',
    'outcomes',
    'agent_actions',
    'leads',
    'templates',
    'sequences',
    'campaigns'
  ];
BEGIN
  IF to_regclass('public.organizations') IS NOT NULL THEN
    FOREACH tbl IN ARRAY legacy_tables LOOP
      IF to_regclass('public.' || tbl) IS NOT NULL THEN
        EXECUTE format(
          'ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS organization_id TEXT REFERENCES public.organizations(id) ON DELETE CASCADE;',
          tbl
        );
      END IF;
    END LOOP;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 3. ENABLE RLS ON ALL 28 ENTERPRISE + LEGACY + AI ECOSYSTEM TABLES
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  tbl TEXT;
  all_tables TEXT[] := ARRAY[
    'profiles',
    'organizations',
    'organization_memberships',
    'roles_permissions',
    'subscription_plans',
    'subscriptions',
    'billing_events',
    'consumer_grievances',
    'cases',
    'case_assignments',
    'case_comments',
    'case_evidence',
    'ai_analyses',
    'consents',
    'outcomes',
    'agent_actions',
    'case_events',
    'notifications',
    'team_invitations',
    'api_keys',
    'integrations',
    'webhook_events',
    'usage_quotas',
    'templates',
    'campaigns',
    'sequences',
    'leads',
    'organization_settings',
    'agent_runs',
    'ecosystem_agent_runs',
    'chat_conversations',
    'chat_messages',
    'workspaces',
    'workspace_items',
    'memory_records',
    'document_chunks'
  ];
BEGIN
  FOREACH tbl IN ARRAY all_tables LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    END IF;
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- 4. EXPLICIT NON-OVERLAPPING POLICIES
--    (Drops legacy 20260827, 20260829, 20260831, and 20261124 policies first.
--     Prevents cross-org spoofing by requiring organization_id IS NULL for
--     personal-owner checks and strict org role checks when NOT NULL.)
-- ----------------------------------------------------------------------------

-- Profiles: strict owner access, recursion-safe role immutability check
DO $$ BEGIN
  IF to_regclass('public.profiles') IS NOT NULL THEN
    DROP POLICY IF EXISTS "User owns profile" ON public.profiles;
    DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
    DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
    DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
    DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
    DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
    DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;

    CREATE POLICY "profiles_select_own" ON public.profiles
      FOR SELECT TO authenticated USING (auth.uid() = id);
    CREATE POLICY "profiles_insert_own" ON public.profiles
      FOR INSERT TO authenticated WITH CHECK (auth.uid() = id AND role = 'Individual Consumer');
    CREATE POLICY "profiles_update_own" ON public.profiles
      FOR UPDATE TO authenticated USING (auth.uid() = id)
      WITH CHECK (auth.uid() = id AND role = public.current_user_role());
  END IF;
END $$;

-- Organizations: creator/members read; admins update/delete; authenticated users create
DO $$ BEGIN
  IF to_regclass('public.organizations') IS NOT NULL THEN
    DROP POLICY IF EXISTS "orgs_select_member" ON public.organizations;
    DROP POLICY IF EXISTS "orgs_insert_auth" ON public.organizations;
    DROP POLICY IF EXISTS "orgs_update_admin" ON public.organizations;
    DROP POLICY IF EXISTS "orgs_delete_admin" ON public.organizations;

    CREATE POLICY "orgs_select_member" ON public.organizations
      FOR SELECT TO authenticated USING (created_by = auth.uid() OR public.is_org_member(id));
    CREATE POLICY "orgs_insert_auth" ON public.organizations
      FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid());
    CREATE POLICY "orgs_update_admin" ON public.organizations
      FOR UPDATE TO authenticated USING (public.is_org_admin(id)) WITH CHECK (public.is_org_admin(id));
    CREATE POLICY "orgs_delete_admin" ON public.organizations
      FOR DELETE TO authenticated USING (public.is_org_admin(id));
  END IF;
END $$;

-- Organization memberships: members read; admins manage
DO $$ BEGIN
  IF to_regclass('public.organization_memberships') IS NOT NULL THEN
    DROP POLICY IF EXISTS "memberships_select_org" ON public.organization_memberships;
    DROP POLICY IF EXISTS "memberships_insert_admin" ON public.organization_memberships;
    DROP POLICY IF EXISTS "memberships_update_admin" ON public.organization_memberships;
    DROP POLICY IF EXISTS "memberships_delete_admin" ON public.organization_memberships;

    CREATE POLICY "memberships_select_org" ON public.organization_memberships
      FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_org_member(organization_id));
    CREATE POLICY "memberships_insert_admin" ON public.organization_memberships
      FOR INSERT TO authenticated WITH CHECK (public.is_org_admin(organization_id));
    CREATE POLICY "memberships_update_admin" ON public.organization_memberships
      FOR UPDATE TO authenticated USING (public.is_org_admin(organization_id)) WITH CHECK (public.is_org_admin(organization_id));
    CREATE POLICY "memberships_delete_admin" ON public.organization_memberships
      FOR DELETE TO authenticated USING (public.is_org_admin(organization_id));
  END IF;
END $$;

-- Catalog tables: read-only for authenticated users (writes via service_role only)
DO $$ BEGIN
  IF to_regclass('public.roles_permissions') IS NOT NULL THEN
    DROP POLICY IF EXISTS "roles_permissions_read_auth" ON public.roles_permissions;
    CREATE POLICY "roles_permissions_read_auth" ON public.roles_permissions
      FOR SELECT TO authenticated USING (TRUE);
  END IF;
  IF to_regclass('public.subscription_plans') IS NOT NULL THEN
    DROP POLICY IF EXISTS "subscription_plans_read_auth" ON public.subscription_plans;
    CREATE POLICY "subscription_plans_read_auth" ON public.subscription_plans
      FOR SELECT TO authenticated USING (is_active = TRUE);
  END IF;
END $$;

-- Org-admin-only operational tables (explicit non-overlapping CRUD policies)
DO $$
DECLARE
  tbl TEXT;
  admin_tables TEXT[] := ARRAY[
    'subscriptions',
    'billing_events',
    'team_invitations',
    'api_keys',
    'integrations',
    'organization_settings'
  ];
BEGIN
  FOREACH tbl IN ARRAY admin_tables LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', tbl || '_select_admin', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', tbl || '_insert_admin', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', tbl || '_update_admin', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', tbl || '_delete_admin', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', tbl || '_write_admin', tbl);

      EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.is_org_admin(organization_id));', tbl || '_select_admin', tbl);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (public.is_org_admin(organization_id));', tbl || '_insert_admin', tbl);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (public.is_org_admin(organization_id)) WITH CHECK (public.is_org_admin(organization_id));', tbl || '_update_admin', tbl);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (public.is_org_admin(organization_id));', tbl || '_delete_admin', tbl);
    END IF;
  END LOOP;
END $$;

-- Usage quotas & webhook events: read-only for members/admins; writes via service_role
DO $$ BEGIN
  IF to_regclass('public.usage_quotas') IS NOT NULL THEN
    DROP POLICY IF EXISTS "usage_quotas_select_member" ON public.usage_quotas;
    CREATE POLICY "usage_quotas_select_member" ON public.usage_quotas
      FOR SELECT TO authenticated USING (public.is_org_member(organization_id));
  END IF;
  IF to_regclass('public.webhook_events') IS NOT NULL THEN
    DROP POLICY IF EXISTS "webhook_events_select_admin" ON public.webhook_events;
    CREATE POLICY "webhook_events_select_admin" ON public.webhook_events
      FOR SELECT TO authenticated USING (public.is_org_admin(organization_id));
  END IF;
END $$;

-- Notifications: strict recipient access
DO $$ BEGIN
  IF to_regclass('public.notifications') IS NOT NULL THEN
    DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
    DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
    DROP POLICY IF EXISTS "notifications_delete_own" ON public.notifications;
    CREATE POLICY "notifications_select_own" ON public.notifications
      FOR SELECT TO authenticated USING (user_id = auth.uid());
    CREATE POLICY "notifications_update_own" ON public.notifications
      FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
    CREATE POLICY "notifications_delete_own" ON public.notifications
      FOR DELETE TO authenticated USING (user_id = auth.uid());
  END IF;
END $$;

-- Cases: personal (org IS NULL) owner OR strict org role checks (no cross-org spoofing)
DO $$ BEGIN
  IF to_regclass('public.cases') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Cases org or owner access" ON public.cases;
    DROP POLICY IF EXISTS "User owns cases" ON public.cases;
    DROP POLICY IF EXISTS "Users can view their cases or demo cases" ON public.cases;
    DROP POLICY IF EXISTS "Users can insert their own cases" ON public.cases;
    DROP POLICY IF EXISTS "Users can update their own cases" ON public.cases;
    DROP POLICY IF EXISTS "Users can delete their own cases" ON public.cases;
    DROP POLICY IF EXISTS "cases_select_scoped" ON public.cases;
    DROP POLICY IF EXISTS "cases_insert_scoped" ON public.cases;
    DROP POLICY IF EXISTS "cases_update_scoped" ON public.cases;
    DROP POLICY IF EXISTS "cases_delete_scoped" ON public.cases;

    CREATE POLICY "cases_select_scoped" ON public.cases
      FOR SELECT TO authenticated USING (
        (organization_id IS NULL AND auth.uid() = user_id)
        OR (organization_id IS NOT NULL AND public.is_org_member(organization_id))
      );
    CREATE POLICY "cases_insert_scoped" ON public.cases
      FOR INSERT TO authenticated WITH CHECK (
        (organization_id IS NULL AND auth.uid() = user_id)
        OR (organization_id IS NOT NULL AND public.can_write_org(organization_id))
      );
    CREATE POLICY "cases_update_scoped" ON public.cases
      FOR UPDATE TO authenticated
      USING (
        (organization_id IS NULL AND auth.uid() = user_id)
        OR (organization_id IS NOT NULL AND public.can_write_org(organization_id))
      )
      WITH CHECK (
        (organization_id IS NULL AND auth.uid() = user_id)
        OR (organization_id IS NOT NULL AND public.can_write_org(organization_id))
      );
    CREATE POLICY "cases_delete_scoped" ON public.cases
      FOR DELETE TO authenticated USING (
        (organization_id IS NULL AND auth.uid() = user_id)
        OR (organization_id IS NOT NULL AND public.is_org_admin(organization_id))
      );
  END IF;
END $$;

-- Owner-or-org-writer tables (Auditors read-only; Admins/Owners delete; no cross-org spoofing)
DO $$
DECLARE
  tbl TEXT;
  rw_tables TEXT[] := ARRAY['leads', 'campaigns', 'sequences'];
BEGIN
  FOREACH tbl IN ARRAY rw_tables LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', initcap(tbl) || ' org or owner access', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', initcap(tbl) || ' access', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'Users can manage their own ' || tbl, tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'User owns ' || tbl, tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', tbl || '_select_scoped', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', tbl || '_insert_scoped', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', tbl || '_update_scoped', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', tbl || '_delete_scoped', tbl);

      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING ((organization_id IS NULL AND auth.uid() = user_id) OR (organization_id IS NOT NULL AND public.is_org_member(organization_id)));',
        tbl || '_select_scoped', tbl
      );
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK ((organization_id IS NULL AND auth.uid() = user_id) OR (organization_id IS NOT NULL AND public.can_write_org(organization_id)));',
        tbl || '_insert_scoped', tbl
      );
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING ((organization_id IS NULL AND auth.uid() = user_id) OR (organization_id IS NOT NULL AND public.can_write_org(organization_id))) WITH CHECK ((organization_id IS NULL AND auth.uid() = user_id) OR (organization_id IS NOT NULL AND public.can_write_org(organization_id)));',
        tbl || '_update_scoped', tbl
      );
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING ((organization_id IS NULL AND auth.uid() = user_id) OR (organization_id IS NOT NULL AND public.is_org_admin(organization_id)));',
        tbl || '_delete_scoped', tbl
      );
    END IF;
  END LOOP;
END $$;

-- Templates: global read (org IS NULL AND user_id IS NULL), personal or org scoped write, admin/owner delete
DO $$ BEGIN
  IF to_regclass('public.templates') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Templates access" ON public.templates;
    DROP POLICY IF EXISTS "User owns templates" ON public.templates;
    DROP POLICY IF EXISTS "Users can manage their own templates" ON public.templates;
    DROP POLICY IF EXISTS "templates_select_scoped" ON public.templates;
    DROP POLICY IF EXISTS "templates_insert_scoped" ON public.templates;
    DROP POLICY IF EXISTS "templates_update_scoped" ON public.templates;
    DROP POLICY IF EXISTS "templates_delete_scoped" ON public.templates;

    CREATE POLICY "templates_select_scoped" ON public.templates
      FOR SELECT TO authenticated USING (
        (organization_id IS NULL AND (user_id IS NULL OR auth.uid() = user_id))
        OR (organization_id IS NOT NULL AND public.is_org_member(organization_id))
      );
    CREATE POLICY "templates_insert_scoped" ON public.templates
      FOR INSERT TO authenticated WITH CHECK (
        (organization_id IS NULL AND auth.uid() = user_id)
        OR (organization_id IS NOT NULL AND public.can_write_org(organization_id))
      );
    CREATE POLICY "templates_update_scoped" ON public.templates
      FOR UPDATE TO authenticated
      USING (
        (organization_id IS NULL AND auth.uid() = user_id)
        OR (organization_id IS NOT NULL AND public.can_write_org(organization_id))
      )
      WITH CHECK (
        (organization_id IS NULL AND auth.uid() = user_id)
        OR (organization_id IS NOT NULL AND public.can_write_org(organization_id))
      );
    CREATE POLICY "templates_delete_scoped" ON public.templates
      FOR DELETE TO authenticated USING (
        (organization_id IS NULL AND auth.uid() = user_id)
        OR (organization_id IS NOT NULL AND public.is_org_admin(organization_id))
      );
  END IF;
END $$;

-- Case-linked child tables (scoped via org when NOT NULL, or owning personal case when NULL)
DO $$
DECLARE
  tbl TEXT;
  child_tables TEXT[] := ARRAY[
    'case_assignments',
    'case_comments',
    'case_evidence',
    'ai_analyses',
    'consents',
    'outcomes',
    'agent_actions',
    'case_events'
  ];
BEGIN
  FOREACH tbl IN ARRAY child_tables LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'Users can view case events for their accessible cases', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'Users can insert case events for their cases', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'Users can view ' || replace(tbl, '_', ' '), tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'Users can insert ' || replace(tbl, '_', ' '), tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'Users can update ' || replace(tbl, '_', ' '), tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'Users can insert/update consents', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'User owns events', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'User owns evidence', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'User owns agent actions', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', tbl || '_select_scoped', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', tbl || '_insert_scoped', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', tbl || '_update_scoped', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', tbl || '_delete_scoped', tbl);

      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING ((organization_id IS NOT NULL AND public.is_org_member(organization_id)) OR (organization_id IS NULL AND EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.organization_id IS NULL AND c.user_id = auth.uid())));',
        tbl || '_select_scoped', tbl
      );
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK ((organization_id IS NOT NULL AND public.can_write_org(organization_id)) OR (organization_id IS NULL AND EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.organization_id IS NULL AND c.user_id = auth.uid())));',
        tbl || '_insert_scoped', tbl
      );
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING ((organization_id IS NOT NULL AND public.can_write_org(organization_id)) OR (organization_id IS NULL AND EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.organization_id IS NULL AND c.user_id = auth.uid()))) WITH CHECK ((organization_id IS NOT NULL AND public.can_write_org(organization_id)) OR (organization_id IS NULL AND EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.organization_id IS NULL AND c.user_id = auth.uid())));',
        tbl || '_update_scoped', tbl
      );
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING ((organization_id IS NOT NULL AND public.is_org_admin(organization_id)) OR (organization_id IS NULL AND EXISTS (SELECT 1 FROM public.cases c WHERE c.id = case_id AND c.organization_id IS NULL AND c.user_id = auth.uid())));',
        tbl || '_delete_scoped', tbl
      );
    END IF;
  END LOOP;
END $$;

-- Consumer grievances: personal owner or strict org role checks
DO $$ BEGIN
  IF to_regclass('public.consumer_grievances') IS NOT NULL THEN
    DROP POLICY IF EXISTS "grievances_select_scoped" ON public.consumer_grievances;
    DROP POLICY IF EXISTS "grievances_insert_scoped" ON public.consumer_grievances;
    DROP POLICY IF EXISTS "grievances_update_scoped" ON public.consumer_grievances;
    DROP POLICY IF EXISTS "grievances_delete_admin" ON public.consumer_grievances;

    CREATE POLICY "grievances_select_scoped" ON public.consumer_grievances
      FOR SELECT TO authenticated USING (
        (organization_id IS NULL AND consumer_user_id = auth.uid())
        OR (organization_id IS NOT NULL AND public.is_org_member(organization_id))
      );
    CREATE POLICY "grievances_insert_scoped" ON public.consumer_grievances
      FOR INSERT TO authenticated WITH CHECK (
        (organization_id IS NULL AND consumer_user_id = auth.uid())
        OR (organization_id IS NOT NULL AND public.can_write_org(organization_id))
      );
    CREATE POLICY "grievances_update_scoped" ON public.consumer_grievances
      FOR UPDATE TO authenticated
      USING (
        (organization_id IS NULL AND consumer_user_id = auth.uid())
        OR (organization_id IS NOT NULL AND public.can_write_org(organization_id))
      )
      WITH CHECK (
        (organization_id IS NULL AND consumer_user_id = auth.uid())
        OR (organization_id IS NOT NULL AND public.can_write_org(organization_id))
      );
    CREATE POLICY "grievances_delete_admin" ON public.consumer_grievances
      FOR DELETE TO authenticated USING (
        (organization_id IS NULL AND consumer_user_id = auth.uid())
        OR (organization_id IS NOT NULL AND public.is_org_admin(organization_id))
      );
  END IF;
END $$;

-- Legacy chat & agent_runs tables: remove OR user_id IS NULL leaks
DO $$ BEGIN
  IF to_regclass('public.agent_runs') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Users can view their agent runs" ON public.agent_runs;
    DROP POLICY IF EXISTS "Users can insert their agent runs" ON public.agent_runs;
    DROP POLICY IF EXISTS "Users own agent runs" ON public.agent_runs;
    DROP POLICY IF EXISTS "agent_runs_select_own" ON public.agent_runs;
    DROP POLICY IF EXISTS "agent_runs_insert_own" ON public.agent_runs;
    DROP POLICY IF EXISTS "agent_runs_update_own" ON public.agent_runs;
    DROP POLICY IF EXISTS "agent_runs_delete_own" ON public.agent_runs;

    CREATE POLICY "agent_runs_select_own" ON public.agent_runs
      FOR SELECT TO authenticated USING (auth.uid() = user_id);
    CREATE POLICY "agent_runs_insert_own" ON public.agent_runs
      FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "agent_runs_update_own" ON public.agent_runs
      FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "agent_runs_delete_own" ON public.agent_runs
      FOR DELETE TO authenticated USING (auth.uid() = user_id);
  END IF;

  IF to_regclass('public.ecosystem_agent_runs') IS NOT NULL THEN
    DROP POLICY IF EXISTS "ecosystem_agent_runs_own" ON public.ecosystem_agent_runs;
    CREATE POLICY "ecosystem_agent_runs_own" ON public.ecosystem_agent_runs
      FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;

  IF to_regclass('public.chat_conversations') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Users can manage their chat conversations" ON public.chat_conversations;
    DROP POLICY IF EXISTS "User owns conversations" ON public.chat_conversations;
    DROP POLICY IF EXISTS "chat_conversations_own" ON public.chat_conversations;

    CREATE POLICY "chat_conversations_own" ON public.chat_conversations
      FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;

  IF to_regclass('public.chat_messages') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Users can manage their chat messages" ON public.chat_messages;
    DROP POLICY IF EXISTS "User owns messages" ON public.chat_messages;
    DROP POLICY IF EXISTS "chat_messages_own" ON public.chat_messages;

    CREATE POLICY "chat_messages_own" ON public.chat_messages
      FOR ALL TO authenticated
      USING (EXISTS (SELECT 1 FROM public.chat_conversations cc WHERE cc.id = conversation_id AND cc.user_id = auth.uid()))
      WITH CHECK (EXISTS (SELECT 1 FROM public.chat_conversations cc WHERE cc.id = conversation_id AND cc.user_id = auth.uid()));
  END IF;
END $$;

-- AI Ecosystem tables: idempotent strict owner policies
DO $$
DECLARE
  tbl TEXT;
  eco_tables TEXT[] := ARRAY['workspaces', 'workspace_items', 'memory_records', 'document_chunks'];
BEGIN
  FOREACH tbl IN ARRAY eco_tables LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'Users own ' || replace(tbl, '_', ' '), tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'Users own memory', tbl);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', tbl || '_own', tbl);
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);',
        tbl || '_own', tbl
      );
    END IF;
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- 5. POST-MIGRATION VERIFICATION QUERIES (run manually in Supabase SQL Editor)
-- ----------------------------------------------------------------------------
-- A. Confirm RLS is enabled on every public table:
-- SELECT tablename, rowsecurity FROM pg_tables
-- WHERE schemaname = 'public' ORDER BY rowsecurity ASC, tablename ASC;
--
-- B. Inspect active policies (confirm zero OR user_id IS NULL or User owns ...):
-- SELECT tablename, policyname, cmd, roles, qual, with_check FROM pg_policies
-- WHERE schemaname = 'public' ORDER BY tablename, cmd, policyname;
--
-- C. Verify SECURITY DEFINER functions set search_path = public:
-- SELECT proname, prosecdef, proconfig FROM pg_proc p
-- JOIN pg_namespace n ON n.oid = p.pronamespace
-- WHERE n.nspname = 'public' AND prosecdef = TRUE;
