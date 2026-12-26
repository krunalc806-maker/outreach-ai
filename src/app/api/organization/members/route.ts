import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { canManageOrganization } from "@/lib/auth/rbac";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/chat/rate-limit";

const inviteSchema = z.object({
  email: z.string().trim().email().max(180),
  role: z.enum(["Organization Admin", "Case Officer", "Auditor"]).default("Case Officer"),
});

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!user.organizationId) {
      return NextResponse.json({ success: true, members: [] });
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("organization_memberships")
      .select("id, organization_id, user_id, role, status, joined_at, updated_at")
      .eq("organization_id", user.organizationId);

    if (error) {
      return NextResponse.json(
        { success: false, error: "Database unavailable while loading members." },
        { status: 503 }
      );
    }

    return NextResponse.json({ success: true, members: data ?? [] });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to list members." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!canManageOrganization(user.role)) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Only Organization Admins can invite team members." },
        { status: 403 }
      );
    }

    const rl = await checkRateLimit(`invite:${user.id}`, { limit: 15, windowSeconds: 60, failClosed: true });
    if (rl.limited) {
      return NextResponse.json(
        { success: false, error: rl.backend === "unavailable" ? "Service temporarily unavailable." : "Too many invitations sent." },
        { status: rl.backend === "unavailable" ? 503 : 429 }
      );
    }

    if (!user.organizationId) {
      return NextResponse.json(
        { success: false, error: "No organization is associated with this account." },
        { status: 400 }
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = inviteSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Please provide a valid email and role." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const role = parsed.data.role;
    const token = crypto.randomBytes(24).toString("base64url");
    const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("team_invitations")
      .insert({
        organization_id: user.organizationId,
        email,
        role,
        token,
        invited_by: user.id,
        status: "PENDING",
        expires_at: expiresAt,
      })
      .select("id, organization_id, email, role, status, expires_at, created_at")
      .single();

    if (error) {
      return NextResponse.json(
        { success: false, error: "Database unavailable while creating invitation." },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { success: true, message: "Invitation created.", invitation: data },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ success: false, error: "Failed to invite member." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!canManageOrganization(user.role)) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Only Organization Admins can remove team members." },
        { status: 403 }
      );
    }

    if (!user.organizationId) {
      return NextResponse.json(
        { success: false, error: "No organization is associated with this account." },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(request.url);
    const memberId = searchParams.get("id")?.trim();
    if (!memberId) {
      return NextResponse.json({ success: false, error: "Member ID is required." }, { status: 400 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("organization_memberships")
      .delete()
      .eq("id", memberId)
      .eq("organization_id", user.organizationId)
      .select("id");

    if (error) {
      return NextResponse.json(
        { success: false, error: "Database unavailable while removing member." },
        { status: 503 }
      );
    }

    if (!data || data.length === 0) {
      return NextResponse.json({ success: false, error: "Member not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Team member removed." });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to remove member." }, { status: 500 });
  }
}
