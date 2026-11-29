/** Shared, unpersisted return view for the browser only prototype journey. */

import { createStore } from "zustand/vanilla";
import type { RefundReview, ReturnRequest } from "./types.ts";

export type SharedReturnsState = {
  returns: ReturnRequest[];
  refunds: RefundReview[];
};

export const sharedReturnsStore = createStore<SharedReturnsState>()(() => ({
  returns: [],
  refunds: [],
}));

function isCustomerSubmitted(record: ReturnRequest): boolean {
  return record.fixtureKey.startsWith("customer-");
}

/**
 * Replaces the seeded view while keeping returns submitted in this browser.
 * Customer drafts are persisted separately by the customer store.
 */
export function initializeSharedReturns(returns: readonly ReturnRequest[], refunds: readonly RefundReview[]): void {
  const state = sharedReturnsStore.getState();
  const submittedReturns = state.returns.filter(isCustomerSubmitted);
  const submittedIds = new Set(submittedReturns.map((record) => record.id));
  const submittedRefunds = state.refunds.filter((refund) => refund.returnRequestId && submittedIds.has(refund.returnRequestId));
  sharedReturnsStore.setState({
    returns: [...returns, ...submittedReturns],
    refunds: [...refunds, ...submittedRefunds],
  });
}

export function addCustomerReturn(record: ReturnRequest, refund?: RefundReview): void {
  const state = sharedReturnsStore.getState();
  if (state.returns.some((item) => item.id === record.id)) return;
  sharedReturnsStore.setState({
    returns: [...state.returns, record],
    refunds: refund && !state.refunds.some((item) => item.id === refund.id)
      ? [...state.refunds, refund]
      : state.refunds,
  });
}

export function updateSharedReturn(id: string, patch: Partial<ReturnRequest>): ReturnRequest | null {
  const state = sharedReturnsStore.getState();
  const existing = state.returns.find((record) => record.id === id);
  if (!existing) return null;
  const updated = { ...existing, ...patch };
  sharedReturnsStore.setState({ returns: state.returns.map((record) => (record.id === id ? updated : record)) });
  return updated;
}

export function updateSharedRefund(id: string, patch: Partial<RefundReview>): RefundReview | null {
  const state = sharedReturnsStore.getState();
  const existing = state.refunds.find((record) => record.id === id);
  if (!existing) return null;
  const updated = { ...existing, ...patch };
  sharedReturnsStore.setState({ refunds: state.refunds.map((record) => (record.id === id ? updated : record)) });
  return updated;
}

export function getSharedReturns(): ReturnRequest[] {
  return sharedReturnsStore.getState().returns;
}

export function getSharedRefunds(): RefundReview[] {
  return sharedReturnsStore.getState().refunds;
}

export function removeCustomerReturnsForPersona(personaId: string): void {
  const state = sharedReturnsStore.getState();
  const removedIds = new Set(
    state.returns
      .filter((record) => isCustomerSubmitted(record) && record.customerPersonaId === personaId)
      .map((record) => record.id),
  );
  if (removedIds.size === 0) return;
  sharedReturnsStore.setState({
    returns: state.returns.filter((record) => !removedIds.has(record.id)),
    refunds: state.refunds.filter((refund) => !refund.returnRequestId || !removedIds.has(refund.returnRequestId)),
  });
}

export function resetSharedReturns(returns: readonly ReturnRequest[], refunds: readonly RefundReview[]): void {
  sharedReturnsStore.setState({ returns: [...returns], refunds: [...refunds] });
}
