import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/chat/rate-limit";

const createLeadSchema = z.object({
  company_name: z.string().trim().min(1).max(160).optional(),
  company: z.string().trim().min(1).max(160).optional(),
  category: z.string().trim().max(80).optional(),
  contact_email: z.string().trim().email().max(180).nullable().optional().or(z.literal("")),
  email: z.string().trim().email().max(180).nullable().optional().or(z.literal("")),
  contact_phone: z.string().trim().max(32).nullable().optional().or(z.literal("")),
  phone: z.string().trim().max(32).nullable().optional().or(z.literal("")),
  pipeline_stage: z.string().trim().max(80).optional(),
  stage: z.string().trim().max(80).optional(),
  resolution_rate: z.number().min(0).max(100).optional(),
  notes: z.string().trim().max(4000).optional(),
});

export interface LeadItem {
  id: string;
  user_id: string | null;
  organization_id: string | null;
  company_name: string;
  category: string;
  contact_email?: string | null;
  contact_phone?: string | null;
  pipeline_stage: string;
  resolution_rate: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

interface DbRow {
  [key: string]: unknown;
}

function str(val: unknown, fallback = ""): string {
  return typeof val === "string" ? val : fallback;
}

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const supabase = await createClient();
    let query = supabase.from("leads").select("*").order("created_at", { ascending: false });

    if (user.organizationId) {
      query = query.eq("organization_id", user.organizationId);
    } else {
      query = query.eq("user_id", user.id).is("organization_id", null);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json(
        { success: false, error: "Database unavailable while loading leads." },
        { status: 503 }
      );
    }

    const leads: LeadItem[] = (data || []).map((raw) => {
      const row = raw as DbRow;
      return {
        id: str(row.id),
        user_id: row.user_id ? str(row.user_id) : null,
        organization_id: row.organization_id ? str(row.organization_id) : null,
        company_name: str(row.company_name || row.company, "Counterparty"),
        category: str(row.category, "E-Commerce"),
        contact_email: (row.contact_email || row.email) ? str(row.contact_email || row.email) : null,
        contact_phone: (row.contact_phone || row.phone) ? str(row.contact_phone || row.phone) : null,
        pipeline_stage: str(row.pipeline_stage || row.stage, "New"),
        resolution_rate: Number(row.resolution_rate ?? row.score ?? 0),
        notes: str(row.notes),
        created_at: str(row.created_at),
        updated_at: str(row.updated_at || row.created_at),
      };
    });

    return NextResponse.json({ success: true, leads });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to load leads." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const rl = await checkRateLimit(`leads:${clientIp}`, { limit: 15, windowSeconds: 60, failClosed: true });
    if (rl.limited) {
      return NextResponse.json(
        {
          success: false,
          error:
            rl.backend === "unavailable"
              ? "Service temporarily unavailable."
              : "Too many submissions. Please wait a minute and try again.",
        },
        { status: rl.backend === "unavailable" ? 503 : 429 }
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = createLeadSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Invalid inquiry fields. Please check your name, email, and message." },
        { status: 400 }
      );
    }
    const body = parsed.data;
    const companyName = body.company_name || body.company;
    if (!companyName) {
      return NextResponse.json({ success: false, error: "Company or name is required." }, { status: 400 });
    }

    const authUser = await getAuthenticatedUser(request);
    const leadId = `lead-${Date.now()}`;
    const now = new Date().toISOString();

    const newLead: LeadItem = {
      id: leadId,
      user_id: authUser?.id || null,
      organization_id: authUser?.organizationId || null,
      company_name: companyName,
      category: body.category || "Inbound Lead",
      contact_email: body.contact_email || body.email || null,
      contact_phone: body.contact_phone || body.phone || null,
      pipeline_stage: body.pipeline_stage || body.stage || "New",
      resolution_rate: body.resolution_rate ?? 0,
      notes: body.notes || "",
      created_at: now,
      updated_at: now,
    };

    // Only authenticated users persist directly into org/user-scoped public.leads.
    // Anonymous /contact submissions return accepted without writing fake auth.users IDs.
    if (authUser) {
      const supabase = await createClient();
      const { error } = await supabase.from("leads").insert({
        id: newLead.id,
        user_id: authUser.id,
        organization_id: authUser.organizationId || null,
        company_name: newLead.company_name,
        category: newLead.category,
        contact_email: newLead.contact_email,
        contact_phone: newLead.contact_phone,
        pipeline_stage: newLead.pipeline_stage,
        resolution_rate: newLead.resolution_rate,
        notes: newLead.notes,
        created_at: now,
        updated_at: now,
      });

      if (error) {
        return NextResponse.json(
          { success: false, error: "Database unavailable while saving lead." },
          { status: 503 }
        );
      }
    }

    return NextResponse.json({ success: true, lead: newLead }, { status: 201 });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to submit inquiry." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, error: "Lead ID is required." }, { status: 400 });
    }

    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const supabase = await createClient();
    let query = supabase.from("leads").delete().eq("id", id);

    if (user.organizationId) {
      query = query.eq("organization_id", user.organizationId);
    } else {
      query = query.eq("user_id", user.id).is("organization_id", null);
    }

    const { error } = await query;
    if (error) {
      return NextResponse.json(
        { success: false, error: "Database unavailable while deleting lead." },
        { status: 503 }
      );
    }

    return NextResponse.json({ success: true, message: "Lead deleted." });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to delete lead." }, { status: 500 });
  }
}
