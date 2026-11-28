/** Prototype role rehearsal for moderation. Never treated as real authorization. */

import type { AdminPlatformRole } from "../types.ts";
import {
  MODERATION_DECISIONS,
  type ModerationDecision,
  type ModerationFlowId,
  type ModerationPersonaScope,
  type ModerationStatus,
  type ModerationStatusFilter,
} from "./types.ts";

const allActions = [...MODERATION_DECISIONS];
const listingActions: ModerationDecision[] = ["approve", "reject", "request_changes"];

export const PLATFORM_PERSONA_ROLES: Record<string, AdminPlatformRole> = {
  "persona-platform-admin": "platform_admin",
  "persona-platform-catalog": "catalogue_pricing",
  "persona-platform-inventory": "inventory_procurement",
  "persona-platform-delivery": "delivery_operations",
  "persona-platform-support": "customer_support",
  "persona-platform-finance": "finance_settlements",
};

export const PLATFORM_PERSONA_IDS = Object.keys(PLATFORM_PERSONA_ROLES);

export const MODERATION_PERSONA_SCOPES: Record<AdminPlatformRole, ModerationPersonaScope> = {
  platform_admin: {
    roleKey: "platform_admin",
    visibleFlowIds: ["applications", "shops", "listings", "trust"],
    allowedActions: allActions,
    readOnly: false,
  },
  catalogue_pricing: {
    roleKey: "catalogue_pricing",
    visibleFlowIds: ["listings"],
    allowedActions: listingActions,
    readOnly: false,
  },
  inventory_procurement: {
    roleKey: "inventory_procurement",
    visibleFlowIds: [],
    allowedActions: [],
    readOnly: true,
  },
  delivery_operations: {
    roleKey: "delivery_operations",
    visibleFlowIds: [],
    allowedActions: [],
    readOnly: true,
  },
  customer_support: {
    roleKey: "customer_support",
    visibleFlowIds: ["listings", "trust"],
    allowedActions: [],
    readOnly: true,
  },
  finance_settlements: {
    roleKey: "finance_settlements",
    visibleFlowIds: [],
    allowedActions: [],
    readOnly: true,
  },
};

export function roleKeyForPlatformPersona(personaId: string | null | undefined): AdminPlatformRole | null {
  if (!personaId) return null;
  return PLATFORM_PERSONA_ROLES[personaId] ?? null;
}

export function platformPersonaIdForRole(roleKey: AdminPlatformRole | null | undefined): string | null {
  if (!roleKey) return null;
  return PLATFORM_PERSONA_IDS.find((id) => PLATFORM_PERSONA_ROLES[id] === roleKey) ?? null;
}

export function getModerationPersonaScope(roleKey: string | null | undefined): ModerationPersonaScope | null {
  if (!roleKey || !(roleKey in MODERATION_PERSONA_SCOPES)) return null;
  return MODERATION_PERSONA_SCOPES[roleKey as AdminPlatformRole];
}

export function canAccessModerationFlow(roleKey: string | null | undefined, flow: ModerationFlowId): boolean {
  return getModerationPersonaScope(roleKey)?.visibleFlowIds.includes(flow) ?? false;
}

export function canPerformModerationAction(roleKey: string | null | undefined, action: ModerationDecision): boolean {
  return getModerationPersonaScope(roleKey)?.allowedActions.includes(action) ?? false;
}

export function isModerationReadOnly(roleKey: string | null | undefined): boolean {
  return getModerationPersonaScope(roleKey)?.readOnly ?? true;
}

export function getStatusesForFlow(flow: ModerationFlowId): ModerationStatus[] {
  switch (flow) {
    case "applications":
      return ["pending", "approved", "rejected"];
    case "shops":
      return ["active", "paused", "suspended"];
    case "listings":
      return ["pending", "approved", "rejected", "changes_requested"];
    case "trust":
      return ["not_trusted", "trusted", "flagged", "removed"];
  }
}

export function parseModerationStatus(flow: ModerationFlowId, value: string | null | undefined): ModerationStatusFilter {
  if (!value) return "all";
  const allowed = getStatusesForFlow(flow) as readonly string[];
  return allowed.includes(value) ? (value as ModerationStatus) : "all";
}

export function requiresReason(action: ModerationDecision): boolean {
  return action !== "approve" && action !== "reactivate" && action !== "resubmit";
}

export function isTerminalForReview(flow: ModerationFlowId, status: ModerationStatus): boolean {
  if (flow === "applications") return status === "approved" || status === "rejected";
  if (flow === "listings") return status === "approved" || status === "rejected";
  if (flow === "trust") return status === "removed";
  return false;
}

export function statusAfterDecision(flow: ModerationFlowId, action: ModerationDecision): ModerationStatus | null {
  switch (flow) {
    case "applications":
      if (action === "approve") return "approved";
      if (action === "reject") return "rejected";
      if (action === "resubmit") return "pending";
      return null;
    case "shops":
      if (action === "pause") return "paused";
      if (action === "suspend") return "suspended";
      if (action === "reactivate") return "active";
      return null;
    case "listings":
      if (action === "approve") return "approved";
      if (action === "reject") return "rejected";
      if (action === "request_changes") return "changes_requested";
      return null;
    case "trust":
      if (action === "grant_trust") return "trusted";
      if (action === "revoke_trust") return "not_trusted";
      if (action === "flag") return "flagged";
      if (action === "remove") return "removed";
      return null;
  }
}

export function getAvailableDecisions(
  flow: ModerationFlowId,
  status: ModerationStatus,
  roleKey: string | null | undefined,
): ModerationDecision[] {
  const allowed = getModerationPersonaScope(roleKey)?.allowedActions ?? [];
  let candidates: ModerationDecision[] = [];
  switch (flow) {
    case "applications":
      candidates = status === "pending" ? ["approve", "reject"] : [];
      break;
    case "shops":
      candidates = status === "active" ? ["pause", "suspend"] : ["reactivate"];
      break;
    case "listings":
      candidates = ["approve", "reject", "request_changes"];
      break;
    case "trust":
      if (status === "removed") candidates = [];
      else if (status === "trusted") candidates = ["revoke_trust", "flag", "remove"];
      else if (status === "flagged") candidates = ["grant_trust", "revoke_trust", "remove"];
      else candidates = ["grant_trust", "flag", "remove"];
      break;
  }
  return candidates.filter((action) => allowed.includes(action));
}

export function canResubmitApplication(status: ModerationStatus, roleKey: string | null | undefined): boolean {
  return flowSupportsResubmit(status) && canPerformModerationAction(roleKey, "resubmit");
}

function flowSupportsResubmit(status: ModerationStatus): boolean {
  return status === "rejected" || status === "changes_requested";
}
