import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { canManageOrganization } from "@/lib/auth/rbac";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/chat/rate-limit";

const updateOrganizationSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only.")
    .optional(),
  cinOrGstin: z.string().trim().max(40).nullable().optional(),
  nodalOfficerName: z.string().trim().max(120).nullable().optional(),
  nodalOfficerEmail: z.string().trim().email().max(180).nullable().optional().or(z.literal("")),
  nodalOfficerPhone: z.string().trim().max(32).nullable().optional(),
  settlementAutoApprovalThreshold: z.number().min(0).max(1_000_000).optional(),
  defaultStatutorySlaHours: z.number().int().min(1).max(720).optional(),
  requireTwoFactor: z.boolean().optional(),
  sessionTimeoutMinutes: z.number().int().min(15).max(10_080).optional(),
  notifyOnNewDispute: z.boolean().optional(),
  notifyOnSettlementRequest: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const orgId = user.organizationId;
    if (!orgId) {
      return NextResponse.json(
        { success: false, error: "No organization is associated with this account." },
        { status: 404 }
      );
    }

    const supabase = await createClient();
    const { data: org, error: orgError } = await supabase
      .from("organizations")
      .select("id, name, slug, cin_or_gstin, nodal_officer_name, nodal_officer_email, nodal_officer_phone, created_at, updated_at")
      .eq("id", orgId)
      .maybeSingle();

    if (orgError) {
      return NextResponse.json(
        { success: false, error: "Database unavailable while loading organization." },
        { status: 503 }
      );
    }

    if (!org) {
      return NextResponse.json(
        { success: false, error: "Organization not found." },
        { status: 404 }
      );
    }

    const [{ data: members }, { data: settings }, { data: quota }] = await Promise.all([
      supabase
        .from("organization_memberships")
        .select("id, organization_id, user_id, role, status, joined_at, updated_at")
        .eq("organization_id", orgId),
      supabase
        .from("organization_settings")
        .select("organization_id, settlement_auto_approval_threshold, default_statutory_sla_hours, require_two_factor, session_timeout_minutes, notify_on_new_dispute, notify_on_settlement_request, updated_at")
        .eq("organization_id", orgId)
        .maybeSingle(),
      supabase
        .from("usage_quotas")
        .select("organization_id, billing_month, disputes_filed, disputes_limit, telephony_minutes_used, telephony_minutes_limit, settlements_volume_inr, settlements_cap_inr, updated_at")
        .eq("organization_id", orgId)
        .maybeSingle(),
    ]);

    return NextResponse.json({
      success: true,
      organization: org,
      members: members ?? [],
      settings: settings ?? null,
      quota: quota ?? null,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to fetch organization." },
      { status: 500 }
    );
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
        { success: false, error: "Forbidden: Only Organization Admins can update organization settings." },
        { status: 403 }
      );
    }

    const rl = await checkRateLimit(`org:${user.id}`, { limit: 20, windowSeconds: 60, failClosed: true });
    if (rl.limited) {
      return NextResponse.json(
        { success: false, error: rl.backend === "unavailable" ? "Service temporarily unavailable." : "Too many requests." },
        { status: rl.backend === "unavailable" ? 503 : 429 }
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = updateOrganizationSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Invalid organization payload." },
        { status: 400 }
      );
    }

    const orgId = user.organizationId;
    if (!orgId) {
      return NextResponse.json(
        { success: false, error: "No organization is associated with this account." },
        { status: 400 }
      );
    }

    const body = parsed.data;
    const slug = body.slug || `org-${orgId.slice(-8).toLowerCase().replace(/[^a-z0-9]/g, "")}`;
    const supabase = await createClient();

    const { data: updatedOrg, error: orgError } = await supabase
      .from("organizations")
      .update({
        name: body.name,
        slug,
        cin_or_gstin: body.cinOrGstin ?? null,
        nodal_officer_name: body.nodalOfficerName ?? null,
        nodal_officer_email: body.nodalOfficerEmail || null,
        nodal_officer_phone: body.nodalOfficerPhone ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", orgId)
      .select("id, name, slug, cin_or_gstin, nodal_officer_name, nodal_officer_email, nodal_officer_phone, updated_at")
      .maybeSingle();

    if (orgError) {
      return NextResponse.json(
        { success: false, error: "Database unavailable while saving organization." },
        { status: 503 }
      );
    }

    if (!updatedOrg) {
      return NextResponse.json(
        { success: false, error: "Organization not found." },
        { status: 404 }
      );
    }

    if (body.settlementAutoApprovalThreshold !== undefined) {
      const { error: settingsError } = await supabase.from("organization_settings").upsert({
        organization_id: orgId,
        settlement_auto_approval_threshold: body.settlementAutoApprovalThreshold,
        default_statutory_sla_hours: body.defaultStatutorySlaHours ?? 48,
        require_two_factor: body.requireTwoFactor ?? false,
        session_timeout_minutes: body.sessionTimeoutMinutes ?? 1440,
        notify_on_new_dispute: body.notifyOnNewDispute ?? true,
        notify_on_settlement_request: body.notifyOnSettlementRequest ?? true,
        updated_at: new Date().toISOString(),
      });

      if (settingsError) {
        return NextResponse.json(
          { success: false, error: "Database unavailable while saving organization settings." },
          { status: 503 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: "Organization updated successfully.",
      organization: updatedOrg,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to update organization." },
      { status: 500 }
    );
  }
}
