"use client";

import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import {
  canAccessReturnsSupportArea,
  canPerformReturnsSupportAction,
  getReturnsSupportPersonaScope,
  isReturnsSupportReadOnly,
  roleKeyForPlatformPersona,
  type ReturnsSupportActionId,
  type ReturnsSupportAreaId,
} from "@/lib/mock/platform-admin/returns-support";
import { usePrototypeSession } from "@/lib/prototype/session";
import { useReturnsSupportStoreContext } from "./returns-support-provider";
import type { ReturnsSupportStore } from "./returns-support-types";

export { useReturnsSupportStore, useReturnsSupportStoreContext } from "./returns-support-provider";

export function useReturnsSupportReady(): boolean {
  return useReturnsSupportStoreContext().ready;
}

export function useReturnsSupportStoreShallow<T>(selector: (state: ReturnsSupportStore) => T): T {
  const { store } = useReturnsSupportStoreContext();
  return useStore(store, useShallow(selector));
}

export function useReturnsSupportActions() {
  return useReturnsSupportStoreShallow((state) => ({
    recordReturnDecision: state.recordReturnDecision,
    recordRefundDecision: state.recordRefundDecision,
    resolveDispute: state.resolveDispute,
    updateSupportCase: state.updateSupportCase,
    approvePayoutBatch: state.approvePayoutBatch,
    recordPayoutItemOutcome: state.recordPayoutItemOutcome,
    resetForPersona: state.resetForPersona,
    clear: state.clear,
  }));
}

export function useReturnsSupportPersonaId(): string | null {
  const { activePersona } = usePrototypeSession();
  return activePersona.kind === "platform" ? activePersona.mockPersonaId ?? null : null;
}

export function useReturnsSupportRoleKey() {
  return roleKeyForPlatformPersona(useReturnsSupportPersonaId());
}

export function useReturnsSupportData() {
  return useReturnsSupportStoreShallow((state) => ({
    returns: state.returns,
    refunds: state.refunds,
    disputes: state.disputes,
    cases: state.cases,
    balances: state.balances,
    batches: state.batches,
    activity: state.activity,
  }));
}

export function useReturnsSupportAreaScope(area: ReturnsSupportAreaId) {
  const ready = useReturnsSupportReady();
  const roleKey = useReturnsSupportRoleKey();
  return {
    ready,
    roleKey,
    allowed: canAccessReturnsSupportArea(roleKey, area),
    readOnly: isReturnsSupportReadOnly(roleKey),
    scope: getReturnsSupportPersonaScope(roleKey),
  };
}

export function useReturnsSupportActionAllowed(action: ReturnsSupportActionId): boolean {
  const personaId = useReturnsSupportPersonaId();
  return canPerformReturnsSupportAction(roleKeyForPlatformPersona(personaId), action);
}
