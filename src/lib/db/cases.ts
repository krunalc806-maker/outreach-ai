import { createClient } from "@/lib/supabase/server";
import { AgentCase, CaseAuditEntry, CaseResolution, HumanApprovalRequest, TaskPlanStep } from "@/lib/agent/types";
import { SEEDED_DEMO_CASES } from "@/lib/agent/memory";

export type ScopedAgentCase = AgentCase & {
  userId?: string;
  organizationId?: string;
};

interface DbRow {
  [key: string]: unknown;
}

function toValidUuid(id?: string | null): string | null {
  if (!id) return null;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return id;
  }
  const hex = Buffer.from(id).toString("hex").padEnd(32, "0").slice(0, 32);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function extractCustomerFromText(text?: string): string | undefined {
  if (!text) return undefined;
  const match = text.match(/(?:Customer(?:\s*Name)?|User(?:\s*Name)?)\s*[:=]?\s*([A-Za-z0-9\s._-]+?)(?:\.|$|,|;|\n|Order|Amount|Refund|pending)/i);
  if (match) return match[1].trim();
  const titleMatch = text.match(/^([A-Za-z0-9\s._-]+?)\s*—/);
  return titleMatch ? titleMatch[1].trim() : undefined;
}

function extractDurationFromText(text?: string): string | undefined {
  if (!text) return undefined;
  const match =
    text.match(/(?:pending(?:\s*for)?|delayed(?:\s*by)?|duration)\s*[:=]?\s*(\d+\s*(?:days?|hours?|weeks?|months?))/i) ||
    text.match(/(\d+\s*(?:days?|hours?|weeks?|months?))\s*(?:pending|delayed|ago)/i);
  return match ? match[1].trim() : undefined;
}

function str(val: unknown, fallback = ""): string {
  return typeof val === "string" ? val : fallback;
}

function mapRowToAgentCase(
  caseRow: DbRow,
  events: DbRow[] = [],
  actions: DbRow[] = [],
  consents: DbRow[] = [],
  outcomes: DbRow[] = []
): ScopedAgentCase {
  const latestOutcome = outcomes[0];

  const planSteps: TaskPlanStep[] = (actions || []).map((action) => ({
    id: str(action.id),
    title: str(action.action_type).replace(/_/g, " ").toUpperCase() || str(action.action_name) || "Rail Action",
    description: str(action.execution_note, "Executed rail step"),
    riskLevel: (str(action.risk_level, "LOW") as TaskPlanStep["riskLevel"]),
    rail: (str(action.rail, "delhivery").toLowerCase() as TaskPlanStep["rail"]),
    status: (str(action.status, "COMPLETED") as TaskPlanStep["status"]),
    requiresHumanApproval: Boolean(action.requires_approval),
    executedAt: str(action.created_at),
    executionNote: str(action.execution_note, "Confirmed on network"),
    resultPayload: (action.response || action.payload) as Record<string, unknown> | undefined,
  }));

  const approvals: HumanApprovalRequest[] = (consents || []).map((c) => ({
    id: str(c.id),
    caseId: str(c.case_id),
    stepId: str(c.action_id, "action-1"),
    title: str(c.title, "Authorize Financial Action"),
    description: str(c.impact_analysis, "Claim direct bank settlement"),
    riskLevel: "HIGH",
    impactAnalysis: str(c.impact_analysis),
    proposedAction: str(c.proposed_action),
    actionPayload: {},
    status: (str(c.status) || (c.granted ? "APPROVED" : "PENDING")) as HumanApprovalRequest["status"],
    requestedAt: str(c.requested_at || c.created_at),
    decidedAt: c.granted_at ? str(c.granted_at) : undefined,
    decisionNote: c.decision_note ? str(c.decision_note) : undefined,
  }));

  const auditLog: CaseAuditEntry[] = (events || []).map((e) => ({
    id: str(e.id),
    timestamp: str(e.created_at),
    phase: str(e.phase, "Investigation") as CaseAuditEntry["phase"],
    title: str(e.title),
    detail: str(e.description),
    rail: str(e.source) as CaseAuditEntry["rail"],
    mode: str(e.mode, "SANDBOX_SIMULATED") as CaseAuditEntry["mode"],
    status: str(e.status, "SUCCESS") as CaseAuditEntry["status"],
  }));

  const status = str(caseRow.status, "PLANNING") as AgentCase["status"];
  let resolution: CaseResolution | undefined;
  if (latestOutcome || status === "RESOLVED") {
    resolution = {
      resolvedAt: str(latestOutcome?.created_at || caseRow.resolved_at || caseRow.updated_at),
      summary: str(latestOutcome?.summary, "Disputed claim resolved."),
      outcomeType: str(latestOutcome?.outcome_type, "REFUND_PROCESSED") as CaseResolution["outcomeType"],
      moneyRecovered: Number(latestOutcome?.amount_recovered ?? caseRow.claim_amount ?? 0),
      timeSavedMinutes: Number(latestOutcome?.time_saved_minutes ?? 180),
      railConfirmations: Array.isArray(latestOutcome?.rail_confirmations)
        ? (latestOutcome.rail_confirmations as CaseResolution["railConfirmations"])
        : [],
    };
  }

  const rawText = str(caseRow.raw_input || caseRow.description);
  const summaryText = str(caseRow.understanding_summary || caseRow.description);
  const title = str(caseRow.title);

  return {
    id: str(caseRow.id),
    userId: caseRow.user_id ? str(caseRow.user_id) : undefined,
    organizationId: caseRow.organization_id ? str(caseRow.organization_id) : undefined,
    createdAt: str(caseRow.created_at),
    updatedAt: str(caseRow.updated_at),
    title,
    consumerRawInput: rawText,
    agentUnderstandingSummary: summaryText,
    status,
    riskLevel: str(caseRow.risk_level, "LOW") as AgentCase["riskLevel"],
    extractedEntities: {
      customerName: str(caseRow.customer_name) || extractCustomerFromText(rawText || summaryText || title),
      pendingDuration: str(caseRow.pending_duration) || extractDurationFromText(rawText || summaryText),
      merchant: caseRow.merchant ? str(caseRow.merchant) : undefined,
      orderId: caseRow.order_id ? str(caseRow.order_id) : undefined,
      awbNumber: caseRow.awb ? str(caseRow.awb) : undefined,
      transactionId: caseRow.transaction_id ? str(caseRow.transaction_id) : undefined,
      amount: Number(caseRow.claim_amount) || 0,
      issueCategory: (str(caseRow.category, "REFUND_DELAY")) as AgentCase["extractedEntities"]["issueCategory"],
    },
    missingFields: [],
    planSteps,
    approvals,
    auditLog,
    followUp: {
      currentAttempt: 1,
      maxAttempts: 3,
      intervalMinutes: 120,
      responseReceived: status === "RESOLVED",
      status: status === "RESOLVED" ? "RESOLVED" : "SCHEDULED",
    },
    resolution,
  };
}

export async function listDbCases(
  userId?: string,
  includeDemo = false,
  organizationId?: string
): Promise<ScopedAgentCase[]> {
  if (!userId) {
    return includeDemo ? SEEDED_DEMO_CASES : [];
  }

  try {
    const supabase = await createClient();
    const uuid = toValidUuid(userId);
    let query = supabase.from("cases").select("*").order("created_at", { ascending: false });

    if (organizationId) {
      query = query.eq("organization_id", organizationId);
    } else if (uuid) {
      query = query.eq("user_id", uuid).is("organization_id", null);
    } else {
      return [];
    }

    const { data: caseRows, error } = await query;
    if (error || !Array.isArray(caseRows) || caseRows.length === 0) {
      return includeDemo && !caseRows?.length ? SEEDED_DEMO_CASES : [];
    }

    const caseIds = caseRows.map((c) => str((c as DbRow).id)).filter(Boolean);
    const [eventsRes, actionsRes, consentsRes, outcomesRes] = await Promise.all([
      supabase.from("case_events").select("*").in("case_id", caseIds).order("created_at", { ascending: true }),
      supabase.from("agent_actions").select("*").in("case_id", caseIds).order("created_at", { ascending: true }),
      supabase.from("consents").select("*").in("case_id", caseIds),
      supabase.from("outcomes").select("*").in("case_id", caseIds),
    ]);

    const groupByCase = (rows: unknown[] | null | undefined) => {
      const map = new Map<string, DbRow[]>();
      (rows || []).forEach((row) => {
        const rec = row as DbRow;
        const cid = str(rec.case_id);
        const list = map.get(cid) || [];
        list.push(rec);
        map.set(cid, list);
      });
      return map;
    };

    const eventsByCase = groupByCase(eventsRes.data);
    const actionsByCase = groupByCase(actionsRes.data);
    const consentsByCase = groupByCase(consentsRes.data);
    const outcomesByCase = groupByCase(outcomesRes.data);

    return caseRows.map((raw) => {
      const caseRow = raw as DbRow;
      const cid = str(caseRow.id);
      return mapRowToAgentCase(
        caseRow,
        eventsByCase.get(cid) || [],
        actionsByCase.get(cid) || [],
        consentsByCase.get(cid) || [],
        outcomesByCase.get(cid) || []
      );
    });
  } catch {
    return includeDemo ? SEEDED_DEMO_CASES : [];
  }
}

export async function getDbCaseById(
  caseId: string,
  includeDemo = false
): Promise<ScopedAgentCase | null> {
  try {
    const supabase = await createClient();
    const { data: caseRow, error } = await supabase
      .from("cases")
      .select("*")
      .eq("id", caseId)
      .maybeSingle();

    if (error || !caseRow) {
      return includeDemo ? SEEDED_DEMO_CASES.find((c) => c.id === caseId) || null : null;
    }

    const [eventsRes, actionsRes, consentsRes, outcomesRes] = await Promise.all([
      supabase.from("case_events").select("*").eq("case_id", caseId).order("created_at", { ascending: true }),
      supabase.from("agent_actions").select("*").eq("case_id", caseId).order("created_at", { ascending: true }),
      supabase.from("consents").select("*").eq("case_id", caseId),
      supabase.from("outcomes").select("*").eq("case_id", caseId),
    ]);

    return mapRowToAgentCase(
      caseRow as DbRow,
      (eventsRes.data || []) as DbRow[],
      (actionsRes.data || []) as DbRow[],
      (consentsRes.data || []) as DbRow[],
      (outcomesRes.data || []) as DbRow[]
    );
  } catch {
    return includeDemo ? SEEDED_DEMO_CASES.find((c) => c.id === caseId) || null : null;
  }
}

export async function saveDbCase(
  agentCase: AgentCase,
  userId?: string,
  organizationId?: string
): Promise<{ success: boolean; error?: string }> {
  if (!userId) {
    return { success: false, error: "Authenticated user ID is required." };
  }

  try {
    const supabase = await createClient();
    const uuid = toValidUuid(userId);
    const orgId = organizationId || null;

    const casePayload = {
      id: agentCase.id,
      user_id: uuid,
      organization_id: orgId,
      title: agentCase.title,
      category: agentCase.extractedEntities.issueCategory || "REFUND_DELAY",
      merchant: agentCase.extractedEntities.merchant || "",
      order_id: agentCase.extractedEntities.orderId || null,
      awb: agentCase.extractedEntities.awbNumber || null,
      transaction_id: agentCase.extractedEntities.transactionId || null,
      claim_amount: agentCase.extractedEntities.amount || 0,
      status: agentCase.status,
      risk_level: agentCase.riskLevel,
      description: agentCase.agentUnderstandingSummary || agentCase.consumerRawInput,
      raw_input: agentCase.consumerRawInput,
      understanding_summary: agentCase.agentUnderstandingSummary,
      created_at: agentCase.createdAt,
      updated_at: new Date().toISOString(),
      resolved_at: agentCase.resolution?.resolvedAt || (agentCase.status === "RESOLVED" ? new Date().toISOString() : null),
    };

    const { error: caseError } = await supabase.from("cases").upsert(casePayload, { onConflict: "id" });
    if (caseError) {
      return { success: false, error: "Database unavailable while saving case." };
    }

    if (agentCase.auditLog?.length) {
      const eventsPayload = agentCase.auditLog.map((log) => ({
        id: log.id,
        case_id: agentCase.id,
        organization_id: orgId,
        event_type: "LOGISTICS_SCAN",
        phase: log.phase,
        title: log.title,
        description: log.detail,
        source: log.rail || "delhivery",
        mode: log.mode || "SANDBOX_SIMULATED",
        status: log.status || "SUCCESS",
        created_at: log.timestamp || new Date().toISOString(),
      }));
      await supabase.from("case_events").upsert(eventsPayload, { onConflict: "id" });
    }

    if (agentCase.planSteps?.length) {
      const actionsPayload = agentCase.planSteps.map((step) => ({
        id: step.id,
        case_id: agentCase.id,
        organization_id: orgId,
        action_type: step.title.toLowerCase().replace(/\s+/g, "_"),
        rail: String(step.rail || "INTERNAL").toUpperCase(),
        risk_level: step.riskLevel,
        status: step.status,
        requires_approval: step.requiresHumanApproval,
        execution_note: step.executionNote || step.description,
        response: (step.resultPayload as Record<string, unknown>) || {},
        created_at: step.executedAt || new Date().toISOString(),
      }));
      await supabase.from("agent_actions").upsert(actionsPayload, { onConflict: "id" });
    }

    if (agentCase.approvals?.length) {
      const consentsPayload = agentCase.approvals.map((appr) => ({
        id: appr.id,
        case_id: agentCase.id,
        organization_id: orgId,
        action_id: appr.stepId,
        user_id: uuid,
        consent_type: "FINANCIAL_REFUND_SETTLEMENT",
        title: appr.title,
        impact_analysis: appr.impactAnalysis,
        proposed_action: appr.proposedAction,
        status: appr.status,
        decision_note: appr.decisionNote,
        granted: appr.status === "APPROVED",
        requested_at: appr.requestedAt,
        granted_at: appr.decidedAt,
      }));
      await supabase.from("consents").upsert(consentsPayload, { onConflict: "id" });
    }

    if (agentCase.resolution) {
      const outcomePayload = {
        id: `outcome-${agentCase.id}`,
        case_id: agentCase.id,
        organization_id: orgId,
        outcome_type: agentCase.resolution.outcomeType || "REFUND_PROCESSED",
        amount_recovered: agentCase.resolution.moneyRecovered || agentCase.extractedEntities.amount || 0,
        time_saved_minutes: agentCase.resolution.timeSavedMinutes || 180,
        external_reference: agentCase.resolution.railConfirmations?.[0]?.referenceNumber || null,
        verification_status: "VERIFIED",
        summary: agentCase.resolution.summary,
        rail_confirmations: agentCase.resolution.railConfirmations || [],
        created_at: agentCase.resolution.resolvedAt || new Date().toISOString(),
      };
      await supabase.from("outcomes").upsert(outcomePayload, { onConflict: "id" });
    }

    return { success: true };
  } catch {
    return { success: false, error: "Failed to persist case." };
  }
}

export async function deleteDbCase(
  caseId: string,
  userId?: string,
  organizationId?: string
): Promise<{ success: boolean; error?: string }> {
  if (!userId) {
    return { success: false, error: "Authenticated user ID is required." };
  }

  try {
    const supabase = await createClient();
    const uuid = toValidUuid(userId);
    let query = supabase.from("cases").delete().eq("id", caseId);

    if (organizationId) {
      query = query.eq("organization_id", organizationId);
    } else if (uuid) {
      query = query.eq("user_id", uuid).is("organization_id", null);
    } else {
      return { success: false, error: "Invalid user context." };
    }

    const { error } = await query;
    if (error) {
      return { success: false, error: "Database unavailable while deleting case." };
    }

    return { success: true };
  } catch {
    return { success: false, error: "Failed to delete case." };
  }
}
