"use client";

import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import {
  useSellerFulfillmentStore,
  useSellerFulfillmentStoreContext,
} from "./fulfillment-provider";
import type {
  FulfillmentHistoryEntry,
  FulfillmentStep,
  SellerDeliveryAssignmentDraft,
  SellerFulfillmentStore,
  SellerProofDraft,
} from "./fulfillment-types";

export {
  useSellerFulfillmentStore,
  useSellerFulfillmentStoreContext,
} from "./fulfillment-provider";

export function useSellerFulfillmentReady(): boolean {
  return useSellerFulfillmentStoreContext().ready;
}

export function useSellerFulfillmentStoreShallow<T>(selector: (state: SellerFulfillmentStore) => T): T {
  const { store } = useSellerFulfillmentStoreContext();
  return useStore(store, useShallow(selector));
}

export function useSellerFulfillmentActions() {
  return useSellerFulfillmentStoreShallow((state) => ({
    resetForPersona: state.resetForPersona,
    advanceStep: state.advanceStep,
    saveProof: state.saveProof,
    assignDelivery: state.assignDelivery,
    clearFulfillment: state.clearFulfillment,
  }));
}

export function useSellerShipmentStep(shipmentId: string, fallback: FulfillmentStep): FulfillmentStep {
  return useSellerFulfillmentStore((state) => state.steps[shipmentId] ?? fallback);
}

export function useSellerShipmentHistory(
  shipmentId: string,
  fallback: readonly FulfillmentHistoryEntry[],
): FulfillmentHistoryEntry[] {
  return useSellerFulfillmentStore((state) => state.history[shipmentId] ?? fallback);
}

export function useSellerShipmentProof(shipmentId: string): SellerProofDraft | null {
  return useSellerFulfillmentStore((state) => state.proofDrafts[shipmentId] ?? null);
}

export function useSellerShipmentAssignment(
  shipmentId: string,
): SellerDeliveryAssignmentDraft | null {
  return useSellerFulfillmentStore((state) => state.assignments[shipmentId] ?? null);
}
