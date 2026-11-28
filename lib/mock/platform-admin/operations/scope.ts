/** Prototype role rehearsal for platform operations. Never real authorization. */

import type { AdminPlatformRole } from "../types.ts";
import {
  PLATFORM_PERSONA_IDS,
  PLATFORM_PERSONA_ROLES,
  roleKeyForPlatformPersona,
} from "../moderation/scope.ts";
import {
  OPS_ACTIONS,
  OPS_AREAS,
  type OpsActionId,
  type OpsAreaId,
  type OpsPersonaScope,
  type OpsReasonCode,
} from "./types.ts";

const allActions = [...OPS_ACTIONS];
const allAreas = [...OPS_AREAS];
const deliveryActions: OpsActionId[] = ["advance_shipment", "assign_delivery", "reassign_delivery", "record_proof"];
const financeActions: OpsActionId[] = [
  "reconcile_payment",
  "record_cod_collection",
  "record_cod_remittance",
  "resolve_cod_discrepancy",
];

export { PLATFORM_PERSONA_IDS, PLATFORM_PERSONA_ROLES, roleKeyForPlatformPersona };

export const OPS_PERSONA_SCOPES: Record<AdminPlatformRole, OpsPersonaScope> = {
  platform_admin: {
    roleKey: "platform_admin",
    visibleAreaIds: allAreas,
    allowedActions: allActions,
    readOnly: false,
  },
  catalogue_pricing: {
    roleKey: "catalogue_pricing",
    visibleAreaIds: [],
    allowedActions: [],
    readOnly: true,
  },
  inventory_procurement: {
    roleKey: "inventory_procurement",
    visibleAreaIds: [],
    allowedActions: [],
    readOnly: true,
  },
  delivery_operations: {
    roleKey: "delivery_operations",
    visibleAreaIds: ["hub", "orders", "delivery"],
    allowedActions: deliveryActions,
    readOnly: false,
  },
  customer_support: {
    roleKey: "customer_support",
    visibleAreaIds: ["hub", "orders"],
    allowedActions: [],
    readOnly: true,
  },
  finance_settlements: {
    roleKey: "finance_settlements",
    visibleAreaIds: ["hub", "orders", "payments", "cod"],
    allowedActions: financeActions,
    readOnly: false,
  },
};

export function getOpsPersonaScope(roleKey: string | null | undefined): OpsPersonaScope | null {
  if (!roleKey || !(roleKey in OPS_PERSONA_SCOPES)) return null;
  return OPS_PERSONA_SCOPES[roleKey as AdminPlatformRole];
}

export function canAccessOpsArea(roleKey: string | null | undefined, area: OpsAreaId): boolean {
  return getOpsPersonaScope(roleKey)?.visibleAreaIds.includes(area) ?? false;
}

export function canPerformOpsAction(roleKey: string | null | undefined, action: OpsActionId): boolean {
  return getOpsPersonaScope(roleKey)?.allowedActions.includes(action) ?? false;
}

export function isOpsReadOnly(roleKey: string | null | undefined): boolean {
  return getOpsPersonaScope(roleKey)?.readOnly ?? true;
}

export function opsAreaForAction(action: OpsActionId): OpsAreaId {
  if (action === "advance_shipment") return "orders";
  if (action === "reconcile_payment") return "payments";
  if (action === "record_cod_collection" || action === "record_cod_remittance" || action === "resolve_cod_discrepancy") {
    return "cod";
  }
  return "delivery";
}

export function opsActionAllowed(roleKey: string | null | undefined, action: OpsActionId): boolean {
  return canAccessOpsArea(roleKey, opsAreaForAction(action)) && canPerformOpsAction(roleKey, action);
}

const reasonCodesByAction: Record<OpsActionId, readonly OpsReasonCode[]> = {
  advance_shipment: ["shipment_progress", "other"],
  reconcile_payment: ["payment_verification", "other"],
  record_cod_collection: ["cash_collection", "other"],
  record_cod_remittance: ["cash_remittance", "other"],
  resolve_cod_discrepancy: ["cash_adjustment", "other"],
  assign_delivery: ["delivery_assignment", "other"],
  reassign_delivery: ["delivery_reassignment", "other"],
  record_proof: ["proof_recorded", "other"],
};

export function reasonCodesForOpsAction(action: OpsActionId): readonly OpsReasonCode[] {
  return reasonCodesByAction[action];
}

export function isOpsReasonAllowedForAction(action: OpsActionId, reasonCode: OpsReasonCode): boolean {
  return reasonCodesForOpsAction(action).includes(reasonCode);
}

export function requiresOpsReason(action: OpsActionId): boolean {
  void action;
  return true;
}

/** Read only support and finance order views never expose simulated writes. */
export function canReadOpsArea(roleKey: string | null | undefined, area: OpsAreaId): boolean {
  return canAccessOpsArea(roleKey, area);
}
