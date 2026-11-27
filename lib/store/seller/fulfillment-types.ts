/** Types and guards for the browser only seller fulfillment prototype. */

import type { LocalizedText } from "../../mock/types";
import type { MockShipmentStatus } from "../../mock/orders/types";

export type FulfillmentStep = MockShipmentStatus;
export type FulfillmentAssigneeKey = "staff" | "courier";

export type FulfillmentHistoryEntry = {
  status: string;
  at: string;
  note?: LocalizedText;
};

export type SellerProofDraft = {
  recipientName: string;
  confirmed: boolean;
  photoPlaceholder: boolean;
  signaturePlaceholder: boolean;
  updatedAt: string;
};

export type SellerDeliveryAssignmentDraft = {
  assigneeKey: FulfillmentAssigneeKey;
  assigneeLabel: LocalizedText;
  scheduledAt?: string;
  updatedAt: string;
};

export type SellerFulfillmentStoredState = {
  personaId: string | null;
  shopId: string | null;
  steps: Record<string, FulfillmentStep>;
  history: Record<string, FulfillmentHistoryEntry[]>;
  proofDrafts: Record<string, SellerProofDraft>;
  assignments: Record<string, SellerDeliveryAssignmentDraft>;
};

export type SellerFulfillmentError = {
  code: "invalid" | "forbidden" | "not_found";
  messageKey: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export type SellerFulfillmentFailure = { ok: false; error: SellerFulfillmentError };
export type SellerFulfillmentResult<T> = { ok: true; data: T } | SellerFulfillmentFailure;

export type SellerFulfillmentActions = {
  resetForPersona: (personaId: string) => void;
  advanceStep: (
    personaId: string,
    shipmentId: string,
    step: FulfillmentStep,
    note?: LocalizedText,
  ) => SellerFulfillmentResult<FulfillmentStep>;
  saveProof: (
    personaId: string,
    shipmentId: string,
    draft: SellerProofDraft,
  ) => SellerFulfillmentResult<SellerProofDraft>;
  assignDelivery: (
    personaId: string,
    shipmentId: string,
    assigneeKey: FulfillmentAssigneeKey,
  ) => SellerFulfillmentResult<SellerDeliveryAssignmentDraft>;
  clearFulfillment: () => void;
};

export type SellerFulfillmentStore = SellerFulfillmentStoredState & SellerFulfillmentActions;

export const FULFILLMENT_STEPS: readonly FulfillmentStep[] = [
  "pending",
  "packed",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
  "returned",
];

/** Only forward steps in the normal path can be simulated from the UI. */
export const NEXT_FULFILLMENT_STEPS: Partial<Record<FulfillmentStep, readonly FulfillmentStep[]>> = {
  pending: ["packed", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["out_for_delivery", "returned"],
  out_for_delivery: ["delivered", "returned"],
};

export function canAdvanceStep(from: FulfillmentStep, to: FulfillmentStep): boolean {
  return NEXT_FULFILLMENT_STEPS[from]?.includes(to) ?? false;
}

export function isTerminalStep(step: FulfillmentStep): boolean {
  return step === "delivered" || step === "cancelled" || step === "returned";
}

export const DELIVERY_ASSIGNEE_LABELS: Record<FulfillmentAssigneeKey, LocalizedText> = {
  staff: { en: "Staff: CareU Delivery", bn: "স্টাফ: কেয়ারইউ ডেলিভারি" },
  courier: { en: "Courier: Rahim", bn: "কুরিয়ার: রহিম" },
};
