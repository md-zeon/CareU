/** Prototype role rehearsal for catalog operations. Never real authorization. */

import type { AdminPlatformRole } from "../types.ts";
import {
  PLATFORM_PERSONA_IDS,
  PLATFORM_PERSONA_ROLES,
  roleKeyForPlatformPersona,
} from "../moderation/scope.ts";
import {
  CATALOG_ACTIONS,
  CATALOG_AREAS,
  type CatalogActionId,
  type CatalogAreaId,
  type CatalogPersonaScope,
  type CatalogReasonCode,
  type CatalogStockState,
} from "./types.ts";

const catalogActions = [...CATALOG_ACTIONS];
const catalogAreas = [...CATALOG_AREAS];
const catalogStaffActions: CatalogActionId[] = ["create_category", "archive_category", "set_price"];
const inventoryStaffActions: CatalogActionId[] = ["record_receipt", "adjust_stock", "resolve_alert"];

export { PLATFORM_PERSONA_IDS, PLATFORM_PERSONA_ROLES, roleKeyForPlatformPersona };

export const CATALOG_PERSONA_SCOPES: Record<AdminPlatformRole, CatalogPersonaScope> = {
  platform_admin: {
    roleKey: "platform_admin",
    visibleAreaIds: catalogAreas,
    allowedActions: catalogActions,
    readOnly: false,
  },
  catalogue_pricing: {
    roleKey: "catalogue_pricing",
    visibleAreaIds: ["overview", "categories", "products"],
    allowedActions: catalogStaffActions,
    readOnly: false,
  },
  inventory_procurement: {
    roleKey: "inventory_procurement",
    visibleAreaIds: ["overview", "procurement", "inventory"],
    allowedActions: inventoryStaffActions,
    readOnly: false,
  },
  delivery_operations: {
    roleKey: "delivery_operations",
    visibleAreaIds: ["overview"],
    allowedActions: [],
    readOnly: true,
  },
  customer_support: {
    roleKey: "customer_support",
    visibleAreaIds: [],
    allowedActions: [],
    readOnly: true,
  },
  finance_settlements: {
    roleKey: "finance_settlements",
    visibleAreaIds: [],
    allowedActions: [],
    readOnly: true,
  },
};

export function getCatalogPersonaScope(roleKey: string | null | undefined): CatalogPersonaScope | null {
  if (!roleKey || !(roleKey in CATALOG_PERSONA_SCOPES)) return null;
  return CATALOG_PERSONA_SCOPES[roleKey as AdminPlatformRole];
}

export function canAccessCatalogArea(roleKey: string | null | undefined, area: CatalogAreaId): boolean {
  return getCatalogPersonaScope(roleKey)?.visibleAreaIds.includes(area) ?? false;
}

export function canPerformCatalogAction(roleKey: string | null | undefined, action: CatalogActionId): boolean {
  return getCatalogPersonaScope(roleKey)?.allowedActions.includes(action) ?? false;
}

export function isCatalogReadOnly(roleKey: string | null | undefined): boolean {
  return getCatalogPersonaScope(roleKey)?.readOnly ?? true;
}

export function catalogAreaForAction(action: CatalogActionId): CatalogAreaId {
  if (action === "record_receipt") return "procurement";
  if (action === "adjust_stock" || action === "resolve_alert") return "inventory";
  if (action === "set_price") return "products";
  return "categories";
}

export function catalogActionAllowed(roleKey: string | null | undefined, action: CatalogActionId): boolean {
  return canAccessCatalogArea(roleKey, catalogAreaForAction(action)) && canPerformCatalogAction(roleKey, action);
}

export function getStockState(
  variant: { stock: number; threshold: number },
): CatalogStockState {
  if (variant.stock <= 0) return "out_of_stock";
  if (variant.stock <= variant.threshold) return "low_stock";
  return "in_stock";
}

const reasonCodesByAction: Record<CatalogActionId, readonly CatalogReasonCode[]> = {
  create_category: ["new_category"],
  archive_category: ["category_archive"],
  set_price: ["price_review"],
  record_receipt: ["supplier_receipt"],
  adjust_stock: ["restock", "damage", "stock_count", "other"],
  resolve_alert: ["alert_resolution", "restock", "other"],
};

export function reasonCodesForAction(action: CatalogActionId): readonly CatalogReasonCode[] {
  return reasonCodesByAction[action];
}

export function isReasonAllowedForAction(action: CatalogActionId, reasonCode: CatalogReasonCode): boolean {
  return reasonCodesForAction(action).includes(reasonCode);
}

export function requiresCatalogReason(action: CatalogActionId): boolean {
  void action;
  return true;
}
