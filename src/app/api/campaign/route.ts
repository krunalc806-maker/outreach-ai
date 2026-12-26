import { NextRequest, NextResponse } from "next/server";
import { createDbCampaign, getDbOutreachSnapshot } from "@/lib/db/campaigns";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { canManageCampaigns } from "@/lib/auth/rbac";

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const snapshot = await getDbOutreachSnapshot(user.id, user.organizationId);
    return NextResponse.json({
      success: true,
      campaigns: snapshot.campaigns,
      stats: {
        totalSent: snapshot.campaigns.reduce((sum, c) => sum + c.sent, 0),
        totalReplies: snapshot.campaigns.reduce((sum, c) => sum + c.replies, 0),
      },
    });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to fetch campaigns." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!canManageCampaigns(user.role)) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Read-only role cannot create campaigns." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || !body.name) {
      return NextResponse.json({ success: false, error: "Batch name is required" }, { status: 400 });
    }

    const result = await createDbCampaign({
      name: String(body.name).trim().slice(0, 160),
      objective: body.objective ? String(body.objective).trim().slice(0, 500) : undefined,
      audience: body.audience ? String(body.audience).trim().slice(0, 200) : undefined,
      userId: user.id,
      organizationId: user.organizationId,
    });

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error || "Failed to create campaign." }, { status: 503 });
    }

    return NextResponse.json({ success: true, createdBatch: result.campaign });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to create campaign." }, { status: 500 });
  }
}
