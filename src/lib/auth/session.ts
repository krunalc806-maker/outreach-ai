import crypto from "crypto";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  organizationId?: string;
}

export const SESSION_COOKIE_NAME = "outreachai_auth_token";

function getSigningSecret(): string | null {
  const secret = process.env.SESSION_SIGNING_SECRET || process.env.SUPABASE_JWT_SECRET;
  if (!secret || secret.trim().length < 16) {
    return null;
  }
  return secret;
}

export function isCustomSessionSigningConfigured(): boolean {
  return getSigningSecret() !== null;
}

export function signSessionToken(user: SessionUser, expiresInSeconds = 7 * 24 * 3600): string | null {
  const secret = getSigningSecret();
  if (!secret) {
    return null;
  }

  const orgId = user.organizationId || `org_${user.id}`;
  const payload = {
    userId: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    organizationId: orgId,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");

  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(token?: string | null): SessionUser | null {
  if (!token || typeof token !== "string") return null;

  const secret = getSigningSecret();
  if (!secret) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encodedPayload, signature] = parts;

  try {
    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(encodedPayload)
      .digest("base64url");

    const sigBuf = Buffer.from(signature);
    const expectedBuf = Buffer.from(expectedSignature);

    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }

    const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
    const now = Math.floor(Date.now() / 1000);

    if (typeof payload.exp !== "number" || payload.exp <= now) {
      return null;
    }

    if (!payload.userId || !payload.email) {
      return null;
    }

    return {
      id: String(payload.userId),
      email: String(payload.email),
      fullName: String(payload.fullName || String(payload.email).split("@")[0]),
      role: String(payload.role || "Individual Consumer"),
      organizationId: String(payload.organizationId || `org_${payload.userId}`),
    };
  } catch {
    return null;
  }
}

export async function getAuthenticatedUser(request?: NextRequest): Promise<SessionUser | null> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user && user.id) {
      let role = "Individual Consumer";
      let organizationId: string | undefined;

      try {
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
          if (membership.role) {
            role = String(membership.role);
          }
        } else if (profile?.role) {
          role = String(profile.role);
        }
      } catch {
        // Fail safe to least-privilege default when DB lookup fails
      }

      return {
        id: user.id,
        email: user.email || "",
        fullName:
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          user.email?.split("@")[0] ||
          "Consumer",
        role,
        organizationId,
      };
    }
  } catch {
    // Fall through to signed session token check when configured
  }

  let token: string | undefined;
  if (request) {
    token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  } else {
    try {
      const cookieStore = await cookies();
      token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    } catch {
      return null;
    }
  }

  return token ? verifySessionToken(token) : null;
}
