-- ============================================================================
-- OUTREACHAI AI ECOSYSTEM RECONCILED MIGRATION
-- File: supabase/migrations/20261226_ai_ecosystem_reconciled.sql
--
-- Replaces legacy 20260831_ai_ecosystem.sql safely and idempotently:
-- 1. Uses gen_random_uuid() instead of requiring uuid-ossp.
-- 2. Dynamically matches memory_records.case_id type to existing public.cases.id
--    (TEXT on 20260827/20261124 schemas, UUID on 20260829 schemas).
-- 3. Avoids colliding with legacy 20260827 public.agent_runs (case_id TEXT) by
--    creating public.ecosystem_agent_runs when legacy agent_runs lacks agent_id.
-- 4. Uses DROP POLICY IF EXISTS + TO authenticated strict owner RLS policies.
--
-- DO NOT execute against staging or production without backup & owner approval.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.workspace_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES public.workspace_items(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('folder', 'note', 'document', 'task')),
  title TEXT NOT NULL,
  body TEXT,
  storage_path TEXT,
  mime_type TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Dynamically create memory_records with case_id matching public.cases.id
DO $$
DECLARE
  case_id_type TEXT;
BEGIN
  IF to_regclass('public.memory_records') IS NULL THEN
    SELECT data_type INTO case_id_type
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'cases'
      AND column_name = 'id'
    LIMIT 1;

    IF case_id_type = 'uuid' THEN
      EXECUTE $sql$
        CREATE TABLE public.memory_records (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
          workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE,
          case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
          scope TEXT NOT NULL CHECK (scope IN ('conversation', 'workspace', 'case')),
          content TEXT NOT NULL,
          tags TEXT[] NOT NULL DEFAULT '{}',
          importance NUMERIC(3,2) NOT NULL DEFAULT 0.5 CHECK (importance BETWEEN 0 AND 1),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      $sql$;
    ELSIF case_id_type IS NOT NULL THEN
      EXECUTE $sql$
        CREATE TABLE public.memory_records (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
          workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE,
          case_id TEXT REFERENCES public.cases(id) ON DELETE CASCADE,
          scope TEXT NOT NULL CHECK (scope IN ('conversation', 'workspace', 'case')),
          content TEXT NOT NULL,
          tags TEXT[] NOT NULL DEFAULT '{}',
          importance NUMERIC(3,2) NOT NULL DEFAULT 0.5 CHECK (importance BETWEEN 0 AND 1),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      $sql$;
    ELSE
      EXECUTE $sql$
        CREATE TABLE public.memory_records (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
          workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE,
          case_id TEXT,
          scope TEXT NOT NULL CHECK (scope IN ('conversation', 'workspace', 'case')),
          content TEXT NOT NULL,
          tags TEXT[] NOT NULL DEFAULT '{}',
          importance NUMERIC(3,2) NOT NULL DEFAULT 0.5 CHECK (importance BETWEEN 0 AND 1),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      $sql$;
    END IF;
  END IF;
END $$;

-- Reconcile agent_runs collision non-destructively
CREATE TABLE IF NOT EXISTS public.ecosystem_agent_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  workspace_id UUID REFERENCES public.workspaces(id) ON DELETE SET NULL,
  agent_id TEXT NOT NULL CHECK (agent_id IN ('research', 'coding', 'document', 'marketing', 'email', 'automation', 'data-analysis')),
  task TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'context_prepared' CHECK (status IN ('context_prepared', 'running', 'awaiting_approval', 'completed', 'failed', 'cancelled')),
  context_summary TEXT,
  output JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.document_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES public.workspace_items(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  page_number INTEGER,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memory_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ecosystem_agent_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_chunks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users own workspaces" ON public.workspaces;
DROP POLICY IF EXISTS "workspaces_own" ON public.workspaces;
CREATE POLICY "workspaces_own" ON public.workspaces
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users own workspace items" ON public.workspace_items;
DROP POLICY IF EXISTS "workspace_items_own" ON public.workspace_items;
CREATE POLICY "workspace_items_own" ON public.workspace_items
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users own memory" ON public.memory_records;
DROP POLICY IF EXISTS "memory_records_own" ON public.memory_records;
CREATE POLICY "memory_records_own" ON public.memory_records
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "ecosystem_agent_runs_own" ON public.ecosystem_agent_runs;
CREATE POLICY "ecosystem_agent_runs_own" ON public.ecosystem_agent_runs
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users own document chunks" ON public.document_chunks;
DROP POLICY IF EXISTS "document_chunks_own" ON public.document_chunks;
CREATE POLICY "document_chunks_own" ON public.document_chunks
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS memory_records_retrieval_idx ON public.memory_records(user_id, workspace_id, created_at DESC);
CREATE INDEX IF NOT EXISTS workspace_items_lookup_idx ON public.workspace_items(workspace_id, parent_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS document_chunks_item_idx ON public.document_chunks(item_id, page_number);
CREATE INDEX IF NOT EXISTS ecosystem_agent_runs_user_idx ON public.ecosystem_agent_runs(user_id, created_at DESC);
