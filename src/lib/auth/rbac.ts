export type UserRole =
  | "Platform Super Admin"
  | "Organization Admin"
  | "Admin"
  | "Case Officer"
  | "Auditor"
  | "Individual Consumer";

export function normalizeRole(role?: string | null): UserRole {
  if (!role) return "Individual Consumer";
  const lower = role.trim().toLowerCase();
  if (lower.includes("super")) return "Platform Super Admin";
  if (
    lower === "organization admin" ||
    lower === "org admin" ||
    lower === "admin" ||
    lower === "administrator"
  ) {
    return "Organization Admin";
  }
  if (lower === "case officer" || lower === "officer" || lower === "investigator") {
    return "Case Officer";
  }
  if (lower === "auditor" || lower === "compliance" || lower === "legal") {
    return "Auditor";
  }
  return "Individual Consumer";
}

export function canCreateCase(role?: string | null): boolean {
  return normalizeRole(role) !== "Auditor";
}

export function canDeleteCase(role?: string | null): boolean {
  const normalized = normalizeRole(role);
  return (
    normalized === "Platform Super Admin" ||
    normalized === "Organization Admin" ||
    normalized === "Admin" ||
    normalized === "Individual Consumer"
  );
}

export function canManageOrganization(role?: string | null): boolean {
  const normalized = normalizeRole(role);
  return (
    normalized === "Platform Super Admin" ||
    normalized === "Organization Admin" ||
    normalized === "Admin"
  );
}

export function canManageCampaigns(role?: string | null): boolean {
  return normalizeRole(role) !== "Auditor";
}

export function canManageLeads(role?: string | null): boolean {
  return normalizeRole(role) !== "Auditor";
}

export function canManageTemplates(role?: string | null): boolean {
  return normalizeRole(role) !== "Auditor";
}

export function canManageSequences(role?: string | null): boolean {
  return normalizeRole(role) !== "Auditor";
}
