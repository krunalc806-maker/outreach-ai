import { NextRequest, NextResponse } from "next/server";
import { deleteDbCase, getDbCaseById, listDbCases, saveDbCase } from "@/lib/db/cases";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { canCreateCase, canDeleteCase } from "@/lib/auth/rbac";
import { agentOrchestrator } from "@/lib/agent/orchestrator";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const caseId = searchParams.get("id");
    const demo = searchParams.get("demo") === "true";
    const user = await getAuthenticatedUser(request);

    if (!user && !demo) {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Please sign in to access cases." },
        { status: 401 }
      );
    }

    if (caseId) {
      if (caseId === "undefined" || caseId === "null" || !caseId.trim()) {
        return NextResponse.json({ success: false, error: "Invalid case ID" }, { status: 400 });
      }

      const singleCase = await getDbCaseById(caseId, demo);
      if (!singleCase) {
        return NextResponse.json({ success: false, error: "Case not found" }, { status: 404 });
      }

      if (!demo) {
        const record = singleCase as unknown as { userId?: string; organizationId?: string };
        const isSameUser = Boolean(user && record.userId === user.id);
        const isSameOrg = Boolean(
          user?.organizationId &&
            record.organizationId &&
            user.organizationId === record.organizationId
        );
        if (!isSameUser && !isSameOrg) {
          return NextResponse.json({ success: false, error: "Forbidden." }, { status: 403 });
        }
      }

      return NextResponse.json({ success: true, case: singleCase });
    }

    const cases = await listDbCases(user?.id, demo, user?.organizationId);
    return NextResponse.json({ success: true, cases });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to fetch cases." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Please sign in to create grievances." },
        { status: 401 }
      );
    }

    if (!canCreateCase(user.role)) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Read-only role cannot modify cases." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ success: false, error: "Missing request payload" }, { status: 400 });
    }

    if (body.input || body.consumerInput) {
      const inputText = String(body.input || body.consumerInput).trim();
      if (!inputText || inputText.length > 5000) {
        return NextResponse.json({ success: false, error: "Invalid case description." }, { status: 400 });
      }
      const newCase = await agentOrchestrator.createCaseFromInput(inputText);
      const result = await saveDbCase(newCase, user.id, user.organizationId);
      if (!result.success) {
        return NextResponse.json({ success: false, error: result.error || "Failed to save case." }, { status: 503 });
      }
      return NextResponse.json({ success: true, case: newCase, message: "Case created." });
    }

    if (body.id) {
      const result = await saveDbCase(body, user.id, user.organizationId);
      if (!result.success) {
        return NextResponse.json({ success: false, error: result.error || "Failed to persist case." }, { status: 503 });
      }
      return NextResponse.json({ success: true, case: body, message: "Case persisted." });
    }

    return NextResponse.json({ success: false, error: "Invalid case payload" }, { status: 400 });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to process case." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!canDeleteCase(user.role)) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Insufficient permissions to delete cases." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const caseId = searchParams.get("id");
    if (!caseId || caseId === "undefined" || caseId === "null" || !caseId.trim()) {
      return NextResponse.json({ success: false, error: "Missing or invalid case ID" }, { status: 400 });
    }

    const singleCase = await getDbCaseById(caseId);
    if (!singleCase) {
      return NextResponse.json({ success: false, error: "Case not found" }, { status: 404 });
    }

    const record = singleCase as unknown as { userId?: string; organizationId?: string };
    const isOwner = record.userId === user.id;
    const isSameOrg = Boolean(
      user.organizationId &&
        record.organizationId &&
        user.organizationId === record.organizationId
    );
    if (!isOwner && !isSameOrg) {
      return NextResponse.json({ success: false, error: "Forbidden." }, { status: 403 });
    }

    const result = await deleteDbCase(caseId, user.id, user.organizationId);
    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error || "Failed to delete case." }, { status: 503 });
    }

    return NextResponse.json({ success: true, message: "Case deleted." });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to delete case." }, { status: 500 });
  }
}
