import { NextRequest, NextResponse } from "next/server";
import { communicationRail } from "@/lib/rails/CommunicationRailProvider";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/chat/rate-limit";

export async function GET() {
  return NextResponse.json({
    success: true,
    status: "HEALTHY",
    rail: "Communication & Notice Generation Rail",
    statutoryFramework: "CPA 2019 Section 2(47)",
  });
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || user.id;
    const rl = await checkRateLimit(`email:${clientIp}`, { limit: 20, windowSeconds: 60, failClosed: true });
    if (rl.limited) {
      return NextResponse.json(
        { success: false, error: rl.backend === "unavailable" ? "Service temporarily unavailable." : "Too many requests." },
        { status: rl.backend === "unavailable" ? 503 : 429 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ success: false, error: "Missing notice payload" }, { status: 400 });
    }

    const notice = communicationRail.generateFormalGrievanceNotice({
      consumerName: String(body.consumerName || user.fullName || "Consumer").slice(0, 120),
      consumerPhone: String(body.consumerPhone || "").slice(0, 32),
      merchantName: String(body.merchantName || "Merchant").slice(0, 120),
      orderId: String(body.orderId || "ORD-000").slice(0, 80),
      awbNumber: String(body.awbNumber || "AWB-000").slice(0, 80),
      amount: typeof body.amount === "number" ? body.amount : parseInt(body.amount, 10) || 0,
      issueDescription: String(body.issueDescription || "Delivery exception and delayed refund.").slice(0, 2000),
      demandedResolution: String(body.demandedResolution || "Immediate refund credit under CPA 2019.").slice(0, 500),
    });

    return NextResponse.json({
      success: true,
      notice: {
        subject: notice.subject,
        body: notice.body,
        statutoryReference: "Section 2(47) Consumer Protection Act 2019 & E-Commerce Rules 2020",
        generatedAt: new Date().toISOString(),
      },
    });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to generate notice." }, { status: 500 });
  }
}
