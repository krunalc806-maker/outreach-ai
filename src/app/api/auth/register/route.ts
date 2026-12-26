import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { upsertDbProfile } from "@/lib/db/profiles";
import { checkRateLimit } from "@/lib/chat/rate-limit";
import { signSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth/session";

const registerSchema = z.object({
  fullName: z.string().trim().min(1).max(120).optional(),
  email: z.string().trim().email().max(180),
  password: z.string().min(8).max(256),
});

export async function POST(request: NextRequest) {
  try {
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const rl = await checkRateLimit(`register:${clientIp}`, { limit: 10, windowSeconds: 60, failClosed: true });
    if (rl.limited) {
      return NextResponse.json(
        {
          success: false,
          error:
            rl.backend === "unavailable"
              ? "Rate limiting service is temporarily unavailable."
              : "Too many registration attempts. Please wait a minute and try again.",
        },
        { status: rl.backend === "unavailable" ? 503 : 429 }
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Please provide a valid email and a password of at least 8 characters." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const { password } = parsed.data;
    const finalName = parsed.data.fullName || email.split("@")[0];

    const origin =
      request.headers.get("origin") ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      request.nextUrl.origin;
    const emailRedirectTo = `${origin.replace(/\/$/, "")}/auth/confirm`;

    let signUpData;
    let signUpError;
    try {
      const supabase = await createClient();
      const result = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo,
          data: {
            full_name: finalName,
            name: finalName,
          },
        },
      });
      signUpData = result.data;
      signUpError = result.error;
    } catch {
      return NextResponse.json(
        { success: false, error: "Registration service is temporarily unavailable." },
        { status: 503 }
      );
    }

    if (signUpError) {
      return NextResponse.json(
        { success: false, error: signUpError.message || "Unable to complete registration." },
        { status: 400 }
      );
    }

    if (!signUpData?.user) {
      return NextResponse.json(
        { success: false, error: "Registration failed. No user was created." },
        { status: 500 }
      );
    }

    const user = signUpData.user;
    const sessionUser = {
      id: user.id,
      email: user.email || email,
      fullName: finalName,
      role: "Individual Consumer",
    };

    try {
      await upsertDbProfile({
        id: user.id,
        email: user.email || email,
        full_name: finalName,
        role: "Individual Consumer",
        city: "India",
        primary_objective: "ECOMMERCE_NDR_REFUND",
        onboarding_completed: false,
      });
    } catch {
      // Profile sync failure must not mask account creation
    }

    const response = NextResponse.json({
      success: true,
      message: "Account created successfully",
      user: sessionUser,
      redirect: "/onboarding",
    });

    if (signUpData.session) {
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
    }

    return response;
  } catch {
    return NextResponse.json(
      { success: false, error: "Internal registration error." },
      { status: 500 }
    );
  }
}
