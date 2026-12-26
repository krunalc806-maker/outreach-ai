import { NextRequest, NextResponse } from "next/server";
import { getDbProfile, upsertDbProfile } from "@/lib/db/profiles";
import { getAuthenticatedUser } from "@/lib/auth/session";

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const profile = await getDbProfile(user.id);
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: profile.email || user.email,
        fullName: profile.full_name || user.fullName,
        role: profile.role || user.role,
        organization: profile.city,
        primaryObjective: profile.primary_objective,
        isOnboarded: profile.onboarding_completed,
      },
    });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to fetch user profile." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const updatedProfile = {
      id: user.id,
      email: user.email,
      full_name: String(body?.fullName || user.fullName).trim().slice(0, 120),
      role: user.role,
      city: String(body?.organization || "Not provided").trim().slice(0, 120),
      primary_objective: String(body?.primaryObjective || "ECOMMERCE_NDR_REFUND").trim().slice(0, 80),
      onboarding_completed: true,
    };

    const result = await upsertDbProfile(updatedProfile);
    if (!result.success) {
      return NextResponse.json({ success: false, error: "Failed to persist profile." }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: "Profile persisted successfully",
      user: {
        id: updatedProfile.id,
        email: updatedProfile.email,
        fullName: updatedProfile.full_name,
        role: updatedProfile.role,
        organization: updatedProfile.city,
        primaryObjective: updatedProfile.primary_objective,
        isOnboarded: updatedProfile.onboarding_completed,
      },
    });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to update profile." }, { status: 500 });
  }
}
