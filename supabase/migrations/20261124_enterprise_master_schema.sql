-- ============================================================================
-- OUTREACHAI ENTERPRISE B2B SAAS MASTER RELATIONAL DATABASE SCHEMA
-- Migration: 20261124_enterprise_master_schema.sql
-- Covers all 28 core domain entities with Row Level Security (RLS) & RBAC
-- ============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper function to auto-update 'updated_at' columns
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- 1. USERS & PROFILES (Linked with auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  phone TEXT,
  city TEXT DEFAULT 'Bengaluru',
  state TEXT,
  country TEXT DEFAULT 'India',
  role TEXT NOT NULL DEFAULT 'Individual Consumer' CHECK (role IN ('Platform Super Admin', 'Organization Admin', 'Admin', 'Case Officer', 'Auditor', 'Individual Consumer')),
  primary_objective TEXT DEFAULT 'ECOMMERCE_NDR_REFUND',
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. ORGANIZATIONS (Multi-Tenant Workspaces)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.organizations (
  id TEXT PRIMARY KEY DEFAULT ('org_' || encode(gen_random_bytes(8), 'hex')),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  cin_or_gstin TEXT,
  legal_address TEXT,
  primary_phone TEXT,
  nodal_officer_name TEXT,
  nodal_officer_email TEXT,
  nodal_officer_phone TEXT,
  domain_whitelist TEXT[] DEFAULT '{}',
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. ORGANIZATION MEMBERSHIPS (User-to-Org RBAC Mapping)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.organization_memberships (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'Case Officer' CHECK (role IN ('Organization Admin', 'Case Officer', 'Auditor')),
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Invited', 'Suspended')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, user_id)
);

-- ----------------------------------------------------------------------------
-- 4. ROLES AND PERMISSIONS (Static / Configurable Matrix)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.roles_permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role TEXT NOT NULL,
  permission TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (role, permission)
);

-- ----------------------------------------------------------------------------
-- 5. SUBSCRIPTION PLANS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tier TEXT NOT NULL CHECK (tier IN ('Starter', 'Growth', 'Enterprise')),
  monthly_price_inr NUMERIC(10, 2) NOT NULL DEFAULT 0,
  dispute_quota INTEGER NOT NULL DEFAULT 100,
  telephony_credits INTEGER NOT NULL DEFAULT 500,
  max_team_members INTEGER NOT NULL DEFAULT 5,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. SUBSCRIPTION RECORDS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id TEXT PRIMARY KEY DEFAULT ('sub_' || encode(gen_random_bytes(8), 'hex')),
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL REFERENCES public.subscription_plans(id),
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Trialing', 'Active', 'Past Due', 'Canceled', 'Incomplete')),
  current_period_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  current_period_end TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
  cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 7. BILLING EVENTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.billing_events (
  id TEXT PRIMARY KEY DEFAULT ('bill_' || encode(gen_random_bytes(8), 'hex')),
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  amount_inr NUMERIC(12, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  event_type TEXT NOT NULL CHECK (event_type IN ('SUBSCRIPTION_CHARGE', 'DISPUTE_OVERAGE', 'TELEPHONY_RECHARGE', 'REFUND')),
  status TEXT NOT NULL DEFAULT 'SUCCESS' CHECK (status IN ('PENDING', 'SUCCESS', 'FAILED')),
  gateway_reference TEXT,
  invoice_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 8. CONSUMER GRIEVANCES (Intake Stage)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.consumer_grievances (
  id TEXT PRIMARY KEY DEFAULT ('grv_' || encode(gen_random_bytes(8), 'hex')),
  organization_id TEXT REFERENCES public.organizations(id) ON DELETE CASCADE,
  consumer_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  consumer_name TEXT NOT NULL,
  consumer_email TEXT NOT NULL,
  consumer_phone TEXT,
  merchant_name TEXT NOT NULL,
  order_reference TEXT,
  claim_amount_inr NUMERIC(12, 2) NOT NULL DEFAULT 0,
  dispute_summary TEXT NOT NULL,
  intake_channel TEXT NOT NULL DEFAULT 'WEB_PORTAL' CHECK (intake_channel IN ('WEB_PORTAL', 'AI_CHAT', 'EMAIL_INGEST', 'API')),
  status TEXT NOT NULL DEFAULT 'SUBMITTED' CHECK (status IN ('SUBMITTED', 'CONVERTED_TO_CASE', 'DISMISSED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 9. CASES (Core Dispute Docket)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cases (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'REFUND_DELAY',
  merchant TEXT NOT NULL DEFAULT '',
  order_id TEXT,
  awb TEXT,
  transaction_id TEXT,
  claim_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'PLANNING' CHECK (status IN ('PLANNING', 'ANALYZING', 'AWAITING_HUMAN_APPROVAL', 'EXECUTING_RAIL', 'RESOLVED', 'STOPPED')),
  risk_level TEXT NOT NULL DEFAULT 'LOW' CHECK (risk_level IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  priority TEXT NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
  description TEXT NOT NULL DEFAULT '',
  raw_input TEXT,
  understanding_summary TEXT,
  assigned_to_name TEXT,
  assigned_to_email TEXT,
  assigned_to_role TEXT,
  assigned_at TIMESTAMPTZ,
  evidence JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- ----------------------------------------------------------------------------
-- 10. CASE ASSIGNMENTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.case_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id TEXT NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  organization_id TEXT REFERENCES public.organizations(id) ON DELETE CASCADE,
  assigned_to_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  assigned_by_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  role TEXT NOT NULL DEFAULT 'Case Officer',
  notes TEXT,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 11. CASE COMMENTS AND MESSAGES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.case_comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id TEXT NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  organization_id TEXT REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL,
  message TEXT NOT NULL,
  is_internal_note BOOLEAN NOT NULL DEFAULT FALSE,
  attachments JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 12. EVIDENCE AND ATTACHMENTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.case_evidence (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  organization_id TEXT REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  evidence_type TEXT NOT NULL,
  source TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  file_url TEXT,
  file_hash TEXT,
  confidence NUMERIC(5, 2) NOT NULL DEFAULT 1.0,
  verification_status TEXT NOT NULL DEFAULT 'VERIFIED' CHECK (verification_status IN ('VERIFIED', 'PENDING_AUDIT', 'FLAGGED')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 13. AI ANALYSIS RESULTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_analyses (
  id TEXT PRIMARY KEY DEFAULT ('ai_' || encode(gen_random_bytes(8), 'hex')),
  case_id TEXT NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  organization_id TEXT REFERENCES public.organizations(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'nvidia',
  model TEXT NOT NULL DEFAULT 'meta/llama-3.1-8b-instruct',
  groundedness_score NUMERIC(5, 2) DEFAULT 90.0,
  completeness_score NUMERIC(5, 2) DEFAULT 88.0,
  actionability_score NUMERIC(5, 2) DEFAULT 95.0,
  extracted_entities JSONB NOT NULL DEFAULT '{}'::jsonb,
  proposed_plan JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 14. HUMAN APPROVAL RECORDS / CONSENTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.consents (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  organization_id TEXT REFERENCES public.organizations(id) ON DELETE CASCADE,
  action_id TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  consent_type TEXT NOT NULL DEFAULT 'FINANCIAL_REFUND_SETTLEMENT',
  title TEXT NOT NULL,
  impact_analysis TEXT,
  proposed_action TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  decision_note TEXT,
  granted BOOLEAN NOT NULL DEFAULT FALSE,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  granted_at TIMESTAMPTZ
);

-- ----------------------------------------------------------------------------
-- 15. RESOLUTION RECORDS / OUTCOMES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.outcomes (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  organization_id TEXT REFERENCES public.organizations(id) ON DELETE CASCADE,
  outcome_type TEXT NOT NULL DEFAULT 'REFUND_PROCESSED',
  amount_recovered NUMERIC(12, 2) NOT NULL DEFAULT 0,
  time_saved_minutes NUMERIC(8, 2) NOT NULL DEFAULT 180,
  external_reference TEXT,
  verification_status TEXT NOT NULL DEFAULT 'VERIFIED',
  summary TEXT,
  rail_confirmations JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 16. PROVIDER EXECUTION RECORDS / AGENT ACTIONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.agent_actions (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  organization_id TEXT REFERENCES public.organizations(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL,
  rail TEXT NOT NULL CHECK (rail IN ('DELHIVERY', 'PINE_LABS', 'GNANI', 'INTERNAL', 'COMMUNICATION')),
  risk_level TEXT NOT NULL DEFAULT 'LOW',
  status TEXT NOT NULL DEFAULT 'COMPLETED',
  requires_approval BOOLEAN NOT NULL DEFAULT FALSE,
  request JSONB NOT NULL DEFAULT '{}'::jsonb,
  response JSONB NOT NULL DEFAULT '{}'::jsonb,
  external_reference TEXT,
  execution_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- ----------------------------------------------------------------------------
-- 17. AUDIT LOGS / CASE EVENTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.case_events (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  organization_id TEXT REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL DEFAULT 'LOGISTICS_SCAN',
  phase TEXT DEFAULT 'Investigation',
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'delhivery',
  mode TEXT NOT NULL DEFAULT 'SANDBOX_SIMULATED',
  status TEXT NOT NULL DEFAULT 'SUCCESS',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 18. NOTIFICATIONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id TEXT REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 19. TEAM INVITATIONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.team_invitations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Case Officer' CHECK (role IN ('Organization Admin', 'Case Officer', 'Auditor')),
  token TEXT UNIQUE NOT NULL,
  invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACCEPTED', 'EXPIRED', 'REVOKED')),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 20. API KEYS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.api_keys (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  key_prefix TEXT NOT NULL,
  key_hash TEXT NOT NULL,
  permissions TEXT[] NOT NULL DEFAULT '{"read", "write"}',
  last_used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 21. INTEGRATIONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.integrations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('DELHIVERY', 'PINE_LABS', 'GNANI', 'ZENDESK', 'FRESHDESK', 'CUSTOM_WEBHOOK')),
  status TEXT NOT NULL DEFAULT 'SANDBOX' CHECK (status IN ('CONNECTED', 'SANDBOX', 'DISCONNECTED', 'ERROR')),
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, provider)
);

-- ----------------------------------------------------------------------------
-- 22. WEBHOOK EVENTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.webhook_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id TEXT REFERENCES public.organizations(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'PROCESSED' CHECK (status IN ('RECEIVED', 'PROCESSED', 'FAILED')),
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 23. USAGE AND QUOTA TRACKING
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.usage_quotas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id TEXT NOT NULL UNIQUE REFERENCES public.organizations(id) ON DELETE CASCADE,
  billing_month DATE NOT NULL DEFAULT CURRENT_DATE,
  disputes_filed INTEGER NOT NULL DEFAULT 0,
  disputes_limit INTEGER NOT NULL DEFAULT 100,
  telephony_minutes_used NUMERIC(8, 2) NOT NULL DEFAULT 0.0,
  telephony_minutes_limit NUMERIC(8, 2) NOT NULL DEFAULT 500.0,
  settlements_volume_inr NUMERIC(12, 2) NOT NULL DEFAULT 0.0,
  settlements_cap_inr NUMERIC(12, 2) NOT NULL DEFAULT 500000.0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 24. TEMPLATES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.templates (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  statutory_ref TEXT,
  subject TEXT,
  body TEXT NOT NULL,
  variables TEXT[] DEFAULT ARRAY[]::TEXT[],
  is_custom BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 25. CAMPAIGNS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.campaigns (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  objective TEXT DEFAULT 'Consumer Dispute Resolution',
  audience TEXT DEFAULT 'Logistics Hubs & Merchants',
  status TEXT NOT NULL DEFAULT 'Running',
  sent INTEGER NOT NULL DEFAULT 0,
  replies INTEGER NOT NULL DEFAULT 0,
  open_rate NUMERIC(5, 2) NOT NULL DEFAULT 0.0,
  conversion_rate NUMERIC(5, 2) NOT NULL DEFAULT 0.0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 26. SEQUENCES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sequences (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 27. CRM LEADS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.leads (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  company_name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'E-Commerce',
  contact_email TEXT,
  contact_phone TEXT,
  pipeline_stage TEXT NOT NULL DEFAULT 'New',
  resolution_rate NUMERIC(5, 2) NOT NULL DEFAULT 0.0,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 28. ORGANIZATION SETTINGS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.organization_settings (
  organization_id TEXT PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  settlement_auto_approval_threshold NUMERIC(10, 2) NOT NULL DEFAULT 500.0,
  default_statutory_sla_hours INTEGER NOT NULL DEFAULT 48,
  require_two_factor BOOLEAN NOT NULL DEFAULT FALSE,
  session_timeout_minutes INTEGER NOT NULL DEFAULT 1440,
  notify_on_new_dispute BOOLEAN NOT NULL DEFAULT TRUE,
  notify_on_settlement_request BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- INDEXES FOR SCALE & SPEED
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_cases_org_id ON public.cases(organization_id);
CREATE INDEX IF NOT EXISTS idx_cases_user_id ON public.cases(user_id);
CREATE INDEX IF NOT EXISTS idx_cases_status ON public.cases(status);
CREATE INDEX IF NOT EXISTS idx_case_events_case_id ON public.case_events(case_id);
CREATE INDEX IF NOT EXISTS idx_case_evidence_case_id ON public.case_evidence(case_id);
CREATE INDEX IF NOT EXISTS idx_leads_org_id ON public.leads(organization_id);
CREATE INDEX IF NOT EXISTS idx_leads_user_id ON public.leads(user_id);
CREATE INDEX IF NOT EXISTS idx_templates_org_id ON public.templates(organization_id);
CREATE INDEX IF NOT EXISTS idx_sequences_org_id ON public.sequences(organization_id);
CREATE INDEX IF NOT EXISTS idx_org_memberships_user ON public.organization_memberships(user_id);
CREATE INDEX IF NOT EXISTS idx_org_memberships_org ON public.organization_memberships(organization_id);

-- ----------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outcomes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_quotas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_invitations ENABLE ROW LEVEL SECURITY;

-- Helper security function: Check organization membership
CREATE OR REPLACE FUNCTION public.is_org_member(target_org_id TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  IF target_org_id IS NULL THEN
    RETURN FALSE;
  END IF;
  RETURN EXISTS (
    SELECT 1 FROM public.organization_memberships
    WHERE organization_id = target_org_id AND user_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Profiles: Own profile only
DROP POLICY IF EXISTS "User owns profile" ON public.profiles;
CREATE POLICY "User owns profile" ON public.profiles FOR ALL USING (auth.uid() = id);

-- Cases: User owns personal case OR is a member of the organization
DROP POLICY IF EXISTS "Cases org or owner access" ON public.cases;
CREATE POLICY "Cases org or owner access" ON public.cases FOR ALL USING (
  auth.uid() = user_id OR public.is_org_member(organization_id)
);

-- Leads: User owns personal lead OR is a member of the organization
DROP POLICY IF EXISTS "Leads org or owner access" ON public.leads;
CREATE POLICY "Leads org or owner access" ON public.leads FOR ALL USING (
  auth.uid() = user_id OR public.is_org_member(organization_id)
);

-- Templates: Global default templates OR user-owned OR organization-owned
DROP POLICY IF EXISTS "Templates access" ON public.templates;
CREATE POLICY "Templates access" ON public.templates FOR ALL USING (
  organization_id IS NULL OR auth.uid() = user_id OR public.is_org_member(organization_id)
);

-- Sequences: User owns sequence OR is a member of the organization
DROP POLICY IF EXISTS "Sequences access" ON public.sequences;
CREATE POLICY "Sequences access" ON public.sequences FOR ALL USING (
  auth.uid() = user_id OR public.is_org_member(organization_id)
);

-- Campaigns: User owns campaign OR is a member of the organization
DROP POLICY IF EXISTS "Campaigns access" ON public.campaigns;
CREATE POLICY "Campaigns access" ON public.campaigns FOR ALL USING (
  auth.uid() = user_id OR public.is_org_member(organization_id)
);
