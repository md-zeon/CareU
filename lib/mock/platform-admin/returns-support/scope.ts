/** Prototype duty rehearsal for returns support. Never real authorization. */

import type { AdminPlatformRole } from "../types.ts";
import {
  PLATFORM_PERSONA_IDS,
  PLATFORM_PERSONA_ROLES,
  roleKeyForPlatformPersona,
} from "../moderation/scope.ts";
import {
  RETURNS_SUPPORT_ACTIONS,
  RETURNS_SUPPORT_AREAS,
  RETURNS_SUPPORT_REASON_CODES,
  type ReturnsSupportActionId,
  type ReturnsSupportAreaId,
  type ReturnsSupportPersonaScope,
  type ReturnsSupportReasonCode,
} from "./types.ts";

const allActions = [...RETURNS_SUPPORT_ACTIONS];
const allAreas = [...RETURNS_SUPPORT_AREAS];

const financeActions: ReturnsSupportActionId[] = [
  "decide_return",
  "decide_refund",
  "approve_payout_batch",
  "record_payout_item",
];

const supportActions: ReturnsSupportActionId[] = ["resolve_dispute", "update_support_case"];

export { PLATFORM_PERSONA_IDS, PLATFORM_PERSONA_ROLES, roleKeyForPlatformPersona };

export const RETURNS_SUPPORT_PERSONA_SCOPES: Record<AdminPlatformRole, ReturnsSupportPersonaScope> = {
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
    visibleAreaIds: [],
    allowedActions: [],
    readOnly: true,
  },
  customer_support: {
    roleKey: "customer_support",
    visibleAreaIds: ["support", "disputes", "returns", "refunds"],
    allowedActions: supportActions,
    readOnly: false,
  },
  finance_settlements: {
    roleKey: "finance_settlements",
    visibleAreaIds: ["returns", "refunds", "balances", "payouts", "disputes"],
    allowedActions: financeActions,
    readOnly: false,
  },
};

export function getReturnsSupportPersonaScope(
  roleKey: string | null | undefined,
): ReturnsSupportPersonaScope | null {
  if (!roleKey || !(roleKey in RETURNS_SUPPORT_PERSONA_SCOPES)) return null;
  return RETURNS_SUPPORT_PERSONA_SCOPES[roleKey as AdminPlatformRole];
}

export function canAccessReturnsSupportArea(
  roleKey: string | null | undefined,
  area: ReturnsSupportAreaId,
): boolean {
  return getReturnsSupportPersonaScope(roleKey)?.visibleAreaIds.includes(area) ?? false;
}

export function canPerformReturnsSupportAction(
  roleKey: string | null | undefined,
  action: ReturnsSupportActionId,
): boolean {
  return getReturnsSupportPersonaScope(roleKey)?.allowedActions.includes(action) ?? false;
}

export function isReturnsSupportReadOnly(roleKey: string | null | undefined): boolean {
  return getReturnsSupportPersonaScope(roleKey)?.readOnly ?? true;
}

export function returnsSupportAreaForAction(action: ReturnsSupportActionId): ReturnsSupportAreaId {
  switch (action) {
    case "decide_return":
      return "returns";
    case "decide_refund":
      return "refunds";
    case "resolve_dispute":
      return "disputes";
    case "update_support_case":
      return "support";
    case "approve_payout_batch":
    case "record_payout_item":
      return "payouts";
  }
}

export function returnsSupportActionAllowed(
  roleKey: string | null | undefined,
  action: ReturnsSupportActionId,
): boolean {
  return (
    canAccessReturnsSupportArea(roleKey, returnsSupportAreaForAction(action)) &&
    canPerformReturnsSupportAction(roleKey, action)
  );
}

const reasonCodesByAction: Record<ReturnsSupportActionId, readonly ReturnsSupportReasonCode[]> = {
  decide_return: ["return_approved", "return_rejected", "other"],
  decide_refund: [
    "refund_reviewed",
    "refund_processing",
    "refund_completed",
    "refund_failed",
    "other",
  ],
  resolve_dispute: ["dispute_decision", "other"],
  update_support_case: ["support_progress", "support_message", "support_resolution", "other"],
  approve_payout_batch: ["batch_approval", "other"],
  record_payout_item: ["payout_paid", "payout_failed", "payout_retry", "other"],
};

export function reasonCodesForReturnsSupportAction(
  action: ReturnsSupportActionId,
): readonly ReturnsSupportReasonCode[] {
  return reasonCodesByAction[action];
}

export function isReturnsSupportReasonAllowed(
  action: ReturnsSupportActionId,
  reasonCode: ReturnsSupportReasonCode,
): boolean {
  return reasonCodesForReturnsSupportAction(action).includes(reasonCode);
}

export function isReturnsSupportReasonCode(value: string): value is ReturnsSupportReasonCode {
  return (RETURNS_SUPPORT_REASON_CODES as readonly string[]).includes(value);
}
