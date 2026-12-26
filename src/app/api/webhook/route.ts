import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { replyIntelligence } from "@/lib/agent/replyIntelligence";
import { checkRateLimit } from "@/lib/chat/rate-limit";

const MAX_TIMESTAMP_SKEW_SECONDS = 300;

function verifyWebhookSignature(rawBody: string, signature: string | null, timestamp: string | null): boolean {
  const secret = process.env.WEBHOOK_SIGNING_SECRET;
  if (!secret || !signature || !timestamp) return false;

  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum)) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - tsNum) > MAX_TIMESTAMP_SKEW_SECONDS) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");

  const sigBuf = Buffer.from(signature.trim().toLowerCase());
  const expBuf = Buffer.from(expected.toLowerCase());
  return sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);
}

export async function GET() {
  return NextResponse.json({
    success: true,
    status: "HEALTHY",
    service: "Carrier & Nodal Webhook Ingestion",
    mode: process.env.WEBHOOK_SIGNING_SECRET ? "SIGNED_LISTENING" : "UNCONFIGURED",
  });
}

export async function POST(request: NextRequest) {
  try {
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const rl = await checkRateLimit(`webhook:${clientIp}`, { limit: 60, windowSeconds: 60, failClosed: true });
    if (rl.limited) {
      return NextResponse.json(
        { success: false, error: rl.backend === "unavailable" ? "Service temporarily unavailable." : "Too many requests." },
        { status: rl.backend === "unavailable" ? 503 : 429 }
      );
    }

    if (!process.env.WEBHOOK_SIGNING_SECRET) {
      return NextResponse.json(
        { success: false, error: "Webhook ingestion is not configured." },
        { status: 503 }
      );
    }

    const rawBody = await request.text();
    if (!rawBody) {
      return NextResponse.json({ success: false, error: "Empty webhook body" }, { status: 400 });
    }

    const signature = request.headers.get("x-webhook-signature");
    const timestamp = request.headers.get("x-webhook-timestamp");
    if (!verifyWebhookSignature(rawBody, signature, timestamp)) {
      return NextResponse.json({ success: false, error: "Invalid webhook signature." }, { status: 401 });
    }

    const body = JSON.parse(rawBody);
    const eventType = typeof body?.event === "string" ? body.event : typeof body?.type === "string" ? body.type : "GENERAL_NOTIFICATION";
    const rawContent = typeof body?.message === "string" ? body.message : JSON.stringify(body);
    const classification = replyIntelligence.analyzeMerchantReply(rawContent);

    return NextResponse.json({
      success: true,
      processedAt: new Date().toISOString(),
      eventType,
      classification: {
        category: classification.category,
        sentiment: classification.sentiment,
        extractedUtr: classification.extractedUtr,
        extractedTicketId: classification.extractedTicketId,
        isIssueResolved: classification.isIssueResolved,
        recommendedAction: classification.recommendedAction,
        summary: classification.summary,
      },
    });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to process webhook." }, { status: 400 });
  }
}
