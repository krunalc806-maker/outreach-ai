import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { canManageTemplates } from "@/lib/auth/rbac";

export interface GrievanceTemplate {
  id: string;
  name: string;
  category: string;
  statutoryRef: string;
  subject: string;
  body: string;
  variables: string[];
  isCustom?: boolean;
  createdAt: string;
}

interface DbRow {
  [key: string]: unknown;
}

function str(val: unknown, fallback = ""): string {
  return typeof val === "string" ? val : fallback;
}

export const STATUTORY_TEMPLATES: GrievanceTemplate[] = [
  {
    id: "tmpl-cpa-ndr",
    name: "Consumer Protection Act (2019) Formal Grievance",
    category: "Consumer Rights (CPA)",
    statutoryRef: "Section 2(47) & Section 35, Consumer Protection Act 2019",
    subject: "STATUTORY NOTICE: Unfair Trade Practice & Deficiency of Service - Order #{{order_id}}",
    body: `To,\nThe Nodal Officer & Principal Grievance Officer,\n{{merchant}}\n\nSubject: Formal Notice under Consumer Protection Act (2019) for Deficiency of Service (Order #{{order_id}})\n\nDear Sir/Madam,\n\nI am issuing this formal statutory notice regarding order #{{order_id}} for the transaction amount of INR {{amount}}.\n\nSummary of Dispute:\n{{issue}}\n\nUnder Section 2(47) of the Consumer Protection Act, 2019, failure to deliver promised goods/services and withholding authorized refunds beyond statutory banking SLAs constitutes an 'Unfair Trade Practice' and 'Deficiency of Service'.\n\nDEMAND FOR RESOLUTION:\n{{requested_resolution}}\n\nKindly note that if this grievance is not resolved within {{deadline}}, I reserve the statutory right to escalate this matter to the National Consumer Helpline (NCH Docket) and institute proceedings before the District Consumer Disputes Redressal Commission (DCDRC).\n\nSincerely,\n{{consumer_name}}\nOutreachAI Autonomous Dispute Docket Ref: {{case_id}}`,
    variables: ["consumer_name", "merchant", "order_id", "amount", "issue", "requested_resolution", "deadline", "case_id"],
    createdAt: "2026-08-25T10:00:00.000Z",
  },
  {
    id: "tmpl-delhivery-ndr",
    name: "Delhivery Hub NDR Escalation & Rider Audit",
    category: "Logistics & NDR",
    statutoryRef: "Logistics Carriage SLA & False Non-Delivery Investigation",
    subject: "URGENT: False NDR Marking & Immediate Delivery Re-Attempt - AWB #{{awb_number}}",
    body: `To,\nThe Operations Supervisor & Hub In-Charge,\nDelhivery Logistics Hub,\n\nSubject: Formal Escalation for False NDR Exception on AWB #{{awb_number}}\n\nDear Delhivery Operations Team,\n\nI am writing regarding consignment AWB #{{awb_number}} (Merchant: {{merchant}}).\n\nThe tracking system marked this shipment as 'Customer Not Reachable / Premises Closed', whereas no delivery attempt or phone call was made to the registered mobile number.\n\nREVISED INSTRUCTIONS:\n1. Schedule priority re-attempt within next 24 hours.\n2. Ensure delivery personnel calls prior to arrival.\n\nDemanded Resolution:\n{{requested_resolution}}\n\nRegards,\n{{consumer_name}}`,
    variables: ["consumer_name", "merchant", "awb_number", "requested_resolution"],
    createdAt: "2026-08-25T10:00:00.000Z",
  },
  {
    id: "tmpl-pine-labs-refund",
    name: "Pine Labs Gateway Refund Statutory Reversal",
    category: "Payments & Refunds",
    statutoryRef: "RBI Circular DPSS.CO.PD No.629/02.01.014/2019-20 (Turn Around Time & Compensation)",
    subject: "PAYMENT DISPUTE: Statutory Reversal Request under RBI TAT Framework | TxID #{{order_id}}",
    body: `To,\nMerchant Acquiring & Nodal Escalation Desk,\nPine Labs / Payment Gateway Partner,\n\nSubject: Delayed Refund Reversal Request for Transaction ID #{{order_id}}\n\nDear Nodal Officer,\n\nI refer to payment transaction of INR {{amount}} debited for merchant {{merchant}} under reference #{{order_id}}.\n\nIssue:\n{{issue}}\n\nIn terms of the Reserve Bank of India Harmonisation of Turn Around Time (TAT) framework, failed transactions and authorized refunds must be reversed within T + 1 day, failing which a compensation of INR 100/- per day is mandated.\n\nDemanded Action: Verify gateway reversal status and provide Bank UTR Number immediately.\n\nRegards,\n{{consumer_name}}`,
    variables: ["consumer_name", "merchant", "order_id", "amount", "issue"],
    createdAt: "2026-08-25T10:00:00.000Z",
  },
  {
    id: "tmpl-dgca-airline",
    name: "DGCA Airline Weather / Cancellation Claim",
    category: "Aviation & Travel",
    statutoryRef: "DGCA Civil Aviation Requirements (CAR) Section 3, Series M, Part IV",
    subject: "STATUTORY CLAIM: Mandatory Ticket Refund & Delay Relief | PNR #{{order_id}}",
    body: `To,\nThe Appellate Authority & Customer Care Nodal Desk,\n{{merchant}}\n\nSubject: Full Refund Claim under DGCA CAR Passenger Charter for PNR #{{order_id}}\n\nDear Airline Grievance Team,\n\nBooking Reference: PNR {{order_id}}\nPassenger Name: {{consumer_name}}\nClaim Amount: INR {{amount}}\n\nReason for Dispute:\n{{issue}}\n\nUnder DGCA Passenger Charter rules, passengers affected by airline flight cancellations or involuntary rescheduling are legally entitled to a full 100% refund of tickets and ancillary charges without cancellation fees within 7 days for credit/debit card transactions.\n\nDEMANDED RESOLUTION:\nProcess complete refund of INR {{amount}} immediately.\n\nRegards,\n{{consumer_name}}`,
    variables: ["consumer_name", "merchant", "order_id", "amount", "issue"],
    createdAt: "2026-08-25T10:00:00.000Z",
  },
  {
    id: "tmpl-quick-commerce",
    name: "Quick Commerce Undelivered Item Reversal",
    category: "Quick Commerce",
    statutoryRef: "Consumer Rights SLA for On-Demand Instant Delivery",
    subject: "GRIEVANCE: Missing / Spoiled Items Refund Request | Order #{{order_id}}",
    body: `To,\nCustomer Grievance Desk,\n{{merchant}}\n\nSubject: Immediate UPI / Wallet Refund for Incomplete Delivery under Order #{{order_id}}\n\nHi Support Team,\n\nOrder #{{order_id}} was delivered with missing or damaged items. Total disputed amount is INR {{amount}}.\n\nDetails:\n{{issue}}\n\nDemanded Action: {{requested_resolution}}.\n\nRegards,\n{{consumer_name}}`,
    variables: ["consumer_name", "merchant", "order_id", "amount", "issue", "requested_resolution"],
    createdAt: "2026-08-25T10:00:00.000Z",
  },
];

export async function GET(request: NextRequest) {
  try {
    const authUser = await getAuthenticatedUser(request);
    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const supabase = await createClient();
    let query = supabase.from("templates").select("*").order("created_at", { ascending: false });

    if (authUser.organizationId) {
      query = query.eq("organization_id", authUser.organizationId);
    } else {
      query = query.eq("user_id", authUser.id).is("organization_id", null);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json(
        { success: false, error: "Database unavailable while loading templates." },
        { status: 503 }
      );
    }

    const userCustomTemplates: GrievanceTemplate[] = (data || []).map((raw) => {
      const t = raw as DbRow;
      return {
        id: str(t.id),
        name: str(t.title || t.name, "Custom Template"),
        category: str(t.category, "Custom"),
        statutoryRef: str(t.statutory_ref, "Custom Consumer Grievance"),
        subject: str(t.subject, "Grievance Notice"),
        body: str(t.body || t.content),
        variables: Array.isArray(t.variables) ? (t.variables as string[]) : ["consumer_name", "merchant", "order_id", "amount", "issue"],
        isCustom: Boolean(t.is_custom ?? true),
        createdAt: str(t.created_at),
      };
    });

    return NextResponse.json({
      success: true,
      templates: [...userCustomTemplates, ...STATUTORY_TEMPLATES],
    });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to load templates." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthenticatedUser(request);
    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!canManageTemplates(authUser.role)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ success: false, error: "Missing payload" }, { status: 400 });
    }

    const title = String(body.name || body.title || "").trim().slice(0, 160);
    const category = String(body.category || "Custom").trim().slice(0, 80);
    const statutoryRef = String(body.statutoryRef || body.statutory_ref || "Statutory Consumer Notice").trim().slice(0, 200);
    const subject = String(body.subject || title || "Statutory Grievance Notice").trim().slice(0, 200);
    const templateBody = String(body.templateBody || body.body || body.content || "").trim().slice(0, 10_000);
    const variables = Array.isArray(body.variables) && body.variables.length > 0
      ? body.variables.map((v: unknown) => String(v).trim()).filter(Boolean)
      : ["consumer_name", "merchant", "order_id", "amount", "issue"];

    if (!title || !templateBody) {
      return NextResponse.json({ success: false, error: "Name and body are required." }, { status: 400 });
    }

    const templateId = `tmpl-${Date.now()}`;
    const now = new Date().toISOString();

    const supabase = await createClient();
    const { error } = await supabase.from("templates").insert({
      id: templateId,
      user_id: authUser.id,
      organization_id: authUser.organizationId || null,
      title,
      category,
      statutory_ref: statutoryRef,
      subject,
      body: templateBody,
      variables,
      is_custom: true,
      created_at: now,
      updated_at: now,
    });

    if (error) {
      return NextResponse.json(
        { success: false, error: "Database unavailable while creating template." },
        { status: 503 }
      );
    }

    const newTemplate: GrievanceTemplate = {
      id: templateId,
      name: title,
      category,
      statutoryRef,
      subject,
      body: templateBody,
      variables,
      isCustom: true,
      createdAt: now,
    };

    return NextResponse.json(
      { success: true, template: newTemplate, message: "Template persisted successfully" },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ success: false, error: "Failed to create template." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authUser = await getAuthenticatedUser(request);
    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!canManageTemplates(authUser.role)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ success: false, error: "Template ID is required." }, { status: 400 });
    }

    const supabase = await createClient();
    let query = supabase.from("templates").delete().eq("id", id);

    if (authUser.organizationId) {
      query = query.eq("organization_id", authUser.organizationId);
    } else {
      query = query.eq("user_id", authUser.id).is("organization_id", null);
    }

    const { error } = await query;
    if (error) {
      return NextResponse.json(
        { success: false, error: "Database unavailable while deleting template." },
        { status: 503 }
      );
    }

    return NextResponse.json({ success: true, message: "Template deleted." });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to delete template." }, { status: 500 });
  }
}
