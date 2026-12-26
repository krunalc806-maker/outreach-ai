import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { canManageSequences } from "@/lib/auth/rbac";

export interface SequenceStep {
  id: string;
  stepNumber: number;
  title: string;
  channel:
    | "Email Grievance (CPA 2019)"
    | "Delhivery Logistics Override"
    | "Pine Labs Switch Audit"
    | "Gnani Regional Voice Call"
    | "National Consumer Helpline (NCH)";
  delayHours: number;
  statutorySla: string;
  actionPayload: string;
}

export interface EscalationSequence {
  id: string;
  name: string;
  description: string;
  status: "Active" | "Paused" | "Completed";
  maxAttempts: number;
  currentAttempt?: number;
  steps: SequenceStep[];
  linkedMerchant?: string;
  createdAt: string;
  updatedAt: string;
}

interface DbRow {
  [key: string]: unknown;
}

function str(val: unknown, fallback = ""): string {
  return typeof val === "string" ? val : fallback;
}

export async function GET(request: NextRequest) {
  try {
    const authUser = await getAuthenticatedUser(request);
    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const supabase = await createClient();
    let query = supabase.from("sequences").select("*").order("created_at", { ascending: false });

    if (authUser.organizationId) {
      query = query.eq("organization_id", authUser.organizationId);
    } else {
      query = query.eq("user_id", authUser.id).is("organization_id", null);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json(
        { success: false, error: "Database unavailable while loading sequences." },
        { status: 503 }
      );
    }

    const sequences: EscalationSequence[] = (data || []).map((raw) => {
      const s = raw as DbRow;
      return {
        id: str(s.id),
        name: str(s.title || s.name, "Escalation Sequence"),
        description: str(s.description),
        status: s.is_active === false ? "Paused" : (str(s.status, "Active") as EscalationSequence["status"]),
        maxAttempts: Number(s.max_attempts || 3),
        steps: Array.isArray(s.steps) ? (s.steps as SequenceStep[]) : [],
        createdAt: str(s.created_at),
        updatedAt: str(s.updated_at || s.created_at),
      };
    });

    return NextResponse.json({ success: true, sequences });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to load sequences." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthenticatedUser(request);
    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!canManageSequences(authUser.role)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    const title = String(body?.name || body?.title || "").trim().slice(0, 160);
    const steps = body?.steps;

    if (!title || !Array.isArray(steps) || steps.length === 0) {
      return NextResponse.json(
        { success: false, error: "Sequence name and at least 1 step are required." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const id = `seq-${Date.now()}`;
    const normalizedSteps: SequenceStep[] = steps.map((st: Record<string, unknown>, idx: number) => ({
      id: str(st.id, `step-${Date.now()}-${idx}`),
      stepNumber: idx + 1,
      title: str(st.title, `Escalation Step ${idx + 1}`).slice(0, 160),
      channel: str(st.channel, "Email Grievance (CPA 2019)") as SequenceStep["channel"],
      delayHours: Number(st.delayHours) || 0,
      statutorySla: str(st.statutorySla, `${Number(st.delayHours) || 24} Hours`).slice(0, 80),
      actionPayload: str(st.actionPayload, "Autonomous action dispatched by agent.").slice(0, 1000),
    }));

    const description = String(body?.description || "Custom Escalation Sequence").trim().slice(0, 500);
    const maxAttempts = Math.min(Math.max(Number(body?.maxAttempts) || 3, 1), 10);

    const supabase = await createClient();
    const { error } = await supabase.from("sequences").insert({
      id,
      user_id: authUser.id,
      organization_id: authUser.organizationId || null,
      title,
      description,
      is_active: true,
      max_attempts: maxAttempts,
      steps: normalizedSteps,
      created_at: now,
      updated_at: now,
    });

    if (error) {
      return NextResponse.json(
        { success: false, error: "Database unavailable while creating sequence." },
        { status: 503 }
      );
    }

    const created: EscalationSequence = {
      id,
      name: title,
      description,
      status: "Active",
      maxAttempts,
      steps: normalizedSteps,
      createdAt: now,
      updatedAt: now,
    };

    return NextResponse.json({ success: true, sequence: created }, { status: 201 });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to create sequence." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const authUser = await getAuthenticatedUser(request);
    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!canManageSequences(authUser.role)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    const id = String(body?.id || "").trim();
    if (!id) {
      return NextResponse.json({ success: false, error: "Sequence ID required." }, { status: 400 });
    }

    const isActive = body?.status === "Paused" ? false : true;
    const now = new Date().toISOString();
    const supabase = await createClient();
    let query = supabase
      .from("sequences")
      .update({ is_active: isActive, updated_at: now })
      .eq("id", id);

    if (authUser.organizationId) {
      query = query.eq("organization_id", authUser.organizationId);
    } else {
      query = query.eq("user_id", authUser.id).is("organization_id", null);
    }

    const { data, error } = await query.select("id, title, description, is_active, max_attempts, steps, created_at, updated_at").maybeSingle();
    if (error) {
      return NextResponse.json(
        { success: false, error: "Database unavailable while updating sequence." },
        { status: 503 }
      );
    }
    if (!data) {
      return NextResponse.json({ success: false, error: "Sequence not found." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      sequence: {
        id: data.id,
        name: data.title,
        description: data.description || "",
        status: data.is_active ? "Active" : "Paused",
        maxAttempts: data.max_attempts || 3,
        steps: Array.isArray(data.steps) ? data.steps : [],
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      },
    });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to update sequence." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authUser = await getAuthenticatedUser(request);
    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!canManageSequences(authUser.role)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ success: false, error: "Sequence ID is required." }, { status: 400 });
    }

    const supabase = await createClient();
    let query = supabase.from("sequences").delete().eq("id", id);

    if (authUser.organizationId) {
      query = query.eq("organization_id", authUser.organizationId);
    } else {
      query = query.eq("user_id", authUser.id).is("organization_id", null);
    }

    const { error } = await query;
    if (error) {
      return NextResponse.json(
        { success: false, error: "Database unavailable while deleting sequence." },
        { status: 503 }
      );
    }

    return NextResponse.json({ success: true, message: "Sequence deleted." });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to delete sequence." }, { status: 500 });
  }
}
