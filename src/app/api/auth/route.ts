import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser, SESSION_COOKIE_NAME } from "@/lib/auth/session";

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);

    if (user) {
      return NextResponse.json({
        authenticated: true,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          avatarUrl: null,
          role: user.role,
        },
      });
    }

    return NextResponse.json({ authenticated: false, user: null });
  } catch {
    return NextResponse.json({ authenticated: false, error: "Internal error." }, { status: 500 });
  }
}

export async function POST() {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut({ scope: "global" });
  } catch {
    // Still clear client cookies below
  }

  const response = NextResponse.json({
    success: true,
    authenticated: false,
    message: "Signed out successfully",
  });

  response.cookies.delete(SESSION_COOKIE_NAME);
  response.cookies.set(SESSION_COOKIE_NAME, "", { maxAge: 0, path: "/", httpOnly: true, sameSite: "lax" });
  response.cookies.delete("outreachai-user-session");
  response.cookies.set("outreachai-user-session", "", { maxAge: 0, path: "/" });

  return response;
}
