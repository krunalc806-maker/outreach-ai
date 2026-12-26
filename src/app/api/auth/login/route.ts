import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { upsertDbProfile } from "@/lib/db/profiles";
import { checkRateLimit } from "@/lib/chat/rate-limit";
import { signSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth/session";

const loginSchema = z.object({
  email: z.string().trim().email().max(180),
  password: z.string().min(1).max(256),
});

export async function POST(request: NextRequest) {
  try {
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const rl = await checkRateLimit(`login:${clientIp}`, { limit: 15, windowSeconds: 60, failClosed: true });
    if (rl.limited) {
      return NextResponse.json(
        {
          success: false,
          error:
            rl.backend === "unavailable"
              ? "Rate limiting service is temporarily unavailable."
              : "Too many sign-in attempts. Please wait a minute and try again.",
        },
        { status: rl.backend === "unavailable" ? 503 : 429 }
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid email and password." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const { password } = parsed.data;

    let signInData;
    let signInError;
    try {
      const supabase = await createClient();
      const result = await supabase.auth.signInWithPassword({ email, password });
      signInData = result.data;
      signInError = result.error;
    } catch {
      return NextResponse.json(
        { success: false, error: "Authentication service is temporarily unavailable." },
        { status: 503 }
      );
    }

    if (signInError || !signInData?.user) {
      return NextResponse.json(
        { success: false, error: "Invalid email or password credentials." },
        { status: 401 }
      );
    }

    const user = signInData.user;
    const fullName =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      email.split("@")[0];

    let role = "Individual Consumer";
    let organizationId: string | undefined;
    try {
      const supabase = await createClient();
      const [{ data: profile }, { data: membership }] = await Promise.all([
        supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
        supabase
          .from("organization_memberships")
          .select("organization_id, role")
          .eq("user_id", user.id)
          .eq("status", "Active")
          .order("joined_at", { ascending: true })
          .limit(1)
          .maybeSingle(),
      ]);

      if (membership?.organization_id) {
        organizationId = String(membership.organization_id);
        if (membership.role) role = String(membership.role);
      } else if (profile?.role) {
        role = String(profile.role);
      }
    } catch {
      // Fail safe to least-privilege default
    }

    try {
      await upsertDbProfile({
        id: user.id,
        email: user.email || email,
        full_name: fullName,
        city: "India",
        primary_objective: "ECOMMERCE_NDR_REFUND",
        onboarding_completed: true,
      });
    } catch {
      // Profile sync failure must not block verified authentication
    }

    const sessionUser = {
      id: user.id,
      email: user.email || email,
      fullName,
      role,
      organizationId,
    };

    const response = NextResponse.json({
      success: true,
      message: "Authenticated successfully",
      user: sessionUser,
      redirect: "/dashboard",
    });

    const sessionToken = signSessionToken(sessionUser);
    if (sessionToken) {
      response.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 7 * 24 * 3600,
      });
    }

    response.cookies.delete("outreachai-user-session");
    response.cookies.set("outreachai-user-session", "", { maxAge: 0, path: "/" });

    return response;
  } catch {
    return NextResponse.json(
      { success: false, error: "Internal sign-in error." },
      { status: 500 }
    );
  }
}
