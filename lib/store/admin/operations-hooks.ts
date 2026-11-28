"use client";

import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import {
  canAccessOpsArea,
  canPerformOpsAction,
  getOpsPersonaScope,
  isOpsReadOnly,
  roleKeyForPlatformPersona,
  type OpsActionId,
  type OpsAreaId,
} from "@/lib/mock/platform-admin/operations";
import { usePrototypeSession } from "@/lib/prototype/session";
import { useOpsStoreContext } from "./operations-provider";
import type { OpsStore } from "./operations-types";

export { useOpsStore, useOpsStoreContext } from "./operations-provider";

export function useOpsReady(): boolean {
  return useOpsStoreContext().ready;
}

export function useOpsStoreShallow<T>(selector: (state: OpsStore) => T): T {
  const { store } = useOpsStoreContext();
  return useStore(store, useShallow(selector));
}

export function useOpsActions() {
  return useOpsStoreShallow((state) => ({
    advanceShipment: state.advanceShipment,
    reconcilePayment: state.reconcilePayment,
    recordCodCollection: state.recordCodCollection,
    recordCodRemittance: state.recordCodRemittance,
    resolveCodDiscrepancy: state.resolveCodDiscrepancy,
    assignDelivery: state.assignDelivery,
    reassignDelivery: state.reassignDelivery,
    recordProof: state.recordProof,
    resetForPersona: state.resetForPersona,
    clear: state.clear,
  }));
}

export function useOpsPersonaId(): string | null {
  const { activePersona } = usePrototypeSession();
  return activePersona.kind === "platform" ? activePersona.mockPersonaId ?? null : null;
}

export function useOpsRoleKey() {
  return roleKeyForPlatformPersona(useOpsPersonaId());
}

export function useOpsData() {
  return useOpsStoreShallow((state) => ({
    orders: state.orders,
    shipments: state.shipments,
    payments: state.payments,
    collections: state.collections,
    remittances: state.remittances,
    discrepancies: state.discrepancies,
    assignments: state.assignments,
    proofs: state.proofs,
    activity: state.activity,
  }));
}

export function useOpsAreaScope(area: OpsAreaId) {
  const ready = useOpsReady();
  const roleKey = useOpsRoleKey();
  return {
    ready,
    roleKey,
    allowed: canAccessOpsArea(roleKey, area),
    readOnly: isOpsReadOnly(roleKey),
    scope: getOpsPersonaScope(roleKey),
  };
}

export function useOpsActionAllowed(action: OpsActionId): boolean {
  const personaId = useOpsPersonaId();
  const roleKey = roleKeyForPlatformPersona(personaId);
  return canPerformOpsAction(roleKey, action);
}
