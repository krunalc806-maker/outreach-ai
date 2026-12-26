import { createClient } from "@/lib/supabase/server";
import { Campaign, Lead, OutreachSnapshot } from "@/lib/outreach/types";

interface DbRow {
  [key: string]: unknown;
}

function str(val: unknown, fallback = ""): string {
  return typeof val === "string" ? val : fallback;
}

export async function getDbOutreachSnapshot(
  userId?: string,
  organizationId?: string
): Promise<OutreachSnapshot> {
  if (!userId) {
    return { campaigns: [], leads: [], templates: [] };
  }

  try {
    const supabase = await createClient();
    let campaignQuery = supabase.from("campaigns").select("*").order("created_at", { ascending: false });
    let leadQuery = supabase.from("leads").select("*").order("created_at", { ascending: false });

    if (organizationId) {
      campaignQuery = campaignQuery.eq("organization_id", organizationId);
      leadQuery = leadQuery.eq("organization_id", organizationId);
    } else {
      campaignQuery = campaignQuery.eq("user_id", userId).is("organization_id", null);
      leadQuery = leadQuery.eq("user_id", userId).is("organization_id", null);
    }

    const [campaignsRes, leadsRes] = await Promise.all([campaignQuery, leadQuery]);

    const campaigns: Campaign[] = (campaignsRes.data || []).map((raw) => {
      const c = raw as DbRow;
      return {
        id: str(c.id),
        name: str(c.name),
        objective: str(c.objective, "Consumer Dispute Resolution"),
        audience: str(c.audience, "E-Commerce Brands"),
        status: str(c.status, "Running") as Campaign["status"],
        sent: Number(c.sent || 0),
        replies: Number(c.replies || 0),
        openRate: Number(c.open_rate || 0),
        conversionRate: Number(c.conversion_rate || 0),
        archived: false,
        createdAt: str(c.created_at),
        templateId: "tmpl-1",
        sequenceSteps: ["Initial Notice", "SLA Follow-up", "Statutory Escalation"],
      };
    });

    const leads: Lead[] = (leadsRes.data || []).map((raw) => {
      const l = raw as DbRow;
      const company = str(l.company_name || l.company || l.name);
      return {
        id: str(l.id),
        name: str(l.name || company),
        company,
        email: str(l.contact_email || l.email),
        status: str(l.pipeline_stage || l.status, "New") as Lead["status"],
        score: Number(l.resolution_rate ?? l.score ?? 0),
        tags: Array.isArray(l.tags) ? (l.tags as string[]) : [],
        notes: str(l.notes),
        lastActivity: str(l.last_activity || l.updated_at || l.created_at),
        source: str(l.source, "Inbound"),
      };
    });

    return { campaigns, leads, templates: [] };
  } catch {
    return { campaigns: [], leads: [], templates: [] };
  }
}

export async function createDbCampaign(data: {
  name: string;
  objective?: string;
  audience?: string;
  userId?: string;
  organizationId?: string;
}): Promise<{ success: boolean; campaign?: Campaign; error?: string }> {
  if (!data.userId) {
    return { success: false, error: "Authenticated user ID is required." };
  }

  try {
    const supabase = await createClient();
    const id = `camp-${Date.now()}`;
    const now = new Date().toISOString();
    const payload = {
      id,
      user_id: data.userId,
      organization_id: data.organizationId || null,
      name: data.name,
      objective: data.objective || "Consumer Dispute Resolution",
      audience: data.audience || "Logistics Hubs & Merchants",
      status: "Running",
      sent: 0,
      replies: 0,
      open_rate: 0,
      conversion_rate: 0,
      created_at: now,
      updated_at: now,
    };

    const { error } = await supabase.from("campaigns").insert(payload);
    if (error) {
      return { success: false, error: "Database unavailable while creating campaign." };
    }

    const created: Campaign = {
      id,
      name: data.name,
      objective: payload.objective,
      audience: payload.audience,
      status: "Running",
      sent: 0,
      replies: 0,
      openRate: 0,
      conversionRate: 0,
      archived: false,
      createdAt: now,
      templateId: "tmpl-1",
      sequenceSteps: ["Initial Notice", "SLA Follow-up", "Statutory Escalation"],
    };

    return { success: true, campaign: created };
  } catch {
    return { success: false, error: "Failed to create campaign in DB." };
  }
}
