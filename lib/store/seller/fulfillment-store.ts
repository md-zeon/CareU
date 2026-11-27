/**
 * Browser only store for simulated fulfillment steps, delivery assignment,
 * and proof of delivery. It has a versioned key and never changes a real
 * shipment, stock row, courier booking, payment, or file.
 */

import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import { z } from "zod";
import { mockShipments } from "../../mock/orders/index.ts";
import type { LocalizedText } from "../../mock/types";
import { SELLER_FULFILLMENT_MESSAGE_KEYS } from "./fulfillment-message-keys.ts";
import {
  createProofDraftSchema,
  type SellerFulfillmentValidationMessages,
} from "./fulfillment-schemas.ts";
import {
  canAdvanceStep,
  DELIVERY_ASSIGNEE_LABELS,
  FULFILLMENT_STEPS,
  isTerminalStep,
  type FulfillmentAssigneeKey,
  type FulfillmentHistoryEntry,
  type FulfillmentStep,
  type SellerDeliveryAssignmentDraft,
  type SellerFulfillmentError,
  type SellerFulfillmentFailure,
  type SellerFulfillmentResult,
  type SellerFulfillmentStore,
  type SellerFulfillmentStoredState,
  type SellerProofDraft,
} from "./fulfillment-types.ts";
import {
  SELLER_SHOP_PERSONA_IDS,
  shopIdForSellerPersona,
} from "./shop-types.ts";

export const SELLER_FULFILLMENT_STORAGE_KEY = "careu.prototype.seller-fulfillment-v1";
export const SELLER_FULFILLMENT_STORAGE_VERSION = 1;

const VALIDATION_MESSAGES: SellerFulfillmentValidationMessages = {
  recipientRequired: SELLER_FULFILLMENT_MESSAGE_KEYS.recipientRequired,
  confirmationRequired: SELLER_FULFILLMENT_MESSAGE_KEYS.confirmationRequired,
};

const proofDraftSchema = createProofDraftSchema(VALIDATION_MESSAGES);
const ASSIGNEE_KEYS: readonly FulfillmentAssigneeKey[] = ["staff", "courier"];

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function failure(code: SellerFulfillmentError["code"], messageKey: string): SellerFulfillmentFailure {
  return { ok: false, error: { code, messageKey } };
}

function guard(
  personaId: string,
  activePersonaId: string | null,
  activeShopId: string | null,
  shipmentId: string,
  messageKey: string,
): SellerFulfillmentFailure | null {
  const expectedShopId = shopIdForSellerPersona(personaId);
  if (!expectedShopId || activePersonaId !== personaId || activeShopId !== expectedShopId) {
    return failure("forbidden", messageKey);
  }
  const shipment = mockShipments.find((item) => item.id === shipmentId);
  if (!shipment) return failure("not_found", SELLER_FULFILLMENT_MESSAGE_KEYS.notFound);
  if (shipment.shopId !== expectedShopId) return failure("forbidden", messageKey);
  return null;
}

function allowedShipmentIds(shopId: string): Set<string> {
  return new Set(mockShipments.filter((shipment) => shipment.shopId === shopId).map((shipment) => shipment.id));
}

function normalizedLocalizedText(value: unknown): LocalizedText | undefined {
  const record = asRecord(value);
  if (!record || typeof record.en !== "string" || typeof record.bn !== "string") return undefined;
  return { en: record.en, bn: record.bn };
}

function normalizeSteps(raw: unknown, allowedIds: Set<string>): Record<string, FulfillmentStep> {
  const value = asRecord(raw);
  if (!value) return {};
  const result: Record<string, FulfillmentStep> = {};
  for (const [id, step] of Object.entries(value)) {
    if (allowedIds.has(id) && (FULFILLMENT_STEPS as readonly string[]).includes(step as string)) {
      result[id] = step as FulfillmentStep;
    }
  }
  return result;
}

function normalizeHistory(
  raw: unknown,
  allowedIds: Set<string>,
): Record<string, FulfillmentHistoryEntry[]> {
  const value = asRecord(raw);
  if (!value) return {};
  const result: Record<string, FulfillmentHistoryEntry[]> = {};
  for (const [id, entries] of Object.entries(value)) {
    if (!allowedIds.has(id) || !Array.isArray(entries)) continue;
    const valid = entries.flatMap((entry): FulfillmentHistoryEntry[] => {
      const record = asRecord(entry);
      if (!record || typeof record.status !== "string" || typeof record.at !== "string") return [];
      const note = normalizedLocalizedText(record.note);
      return [{ status: record.status, at: record.at, ...(note ? { note } : {}) }];
    });
    result[id] = valid;
  }
  return result;
}

function normalizeProofs(
  raw: unknown,
  allowedIds: Set<string>,
): Record<string, SellerProofDraft> {
  const value = asRecord(raw);
  if (!value) return {};
  const result: Record<string, SellerProofDraft> = {};
  for (const [id, draft] of Object.entries(value)) {
    if (!allowedIds.has(id)) continue;
    const parsed = proofDraftSchema.safeParse(draft);
    if (parsed.success) result[id] = parsed.data;
  }
  return result;
}

function normalizeAssignments(
  raw: unknown,
  allowedIds: Set<string>,
): Record<string, SellerDeliveryAssignmentDraft> {
  const value = asRecord(raw);
  if (!value) return {};
  const result: Record<string, SellerDeliveryAssignmentDraft> = {};
  for (const [id, draft] of Object.entries(value)) {
    if (!allowedIds.has(id)) continue;
    const record = asRecord(draft);
    if (!record || !ASSIGNEE_KEYS.includes(record.assigneeKey as FulfillmentAssigneeKey)) continue;
    const label = normalizedLocalizedText(record.assigneeLabel);
    if (!label || typeof record.updatedAt !== "string") continue;
    const assigneeKey = record.assigneeKey as FulfillmentAssigneeKey;
    result[id] = {
      assigneeKey,
      assigneeLabel: label,
      updatedAt: record.updatedAt,
      ...(typeof record.scheduledAt === "string" ? { scheduledAt: record.scheduledAt } : {}),
    };
  }
  return result;
}

function emptyState(): SellerFulfillmentStoredState {
  return { personaId: null, shopId: null, steps: {}, history: {}, proofDrafts: {}, assignments: {} };
}

export const initialSellerFulfillmentState: SellerFulfillmentStoredState = emptyState();

export function createSellerFulfillmentStore() {
  return createStore<SellerFulfillmentStore>()(
    persist<SellerFulfillmentStore, [], [], SellerFulfillmentStoredState>(
      (set, get) => ({
        ...initialSellerFulfillmentState,

        resetForPersona: (personaId) => {
          const shopId = shopIdForSellerPersona(personaId);
          set(shopId ? { ...emptyState(), personaId, shopId } : emptyState());
        },

        advanceStep: (personaId, shipmentId, step, note): SellerFulfillmentResult<FulfillmentStep> => {
          const blocked = guard(
            personaId,
            get().personaId,
            get().shopId,
            shipmentId,
            SELLER_FULFILLMENT_MESSAGE_KEYS.forbidden,
          );
          if (blocked) return blocked;
          if (!(FULFILLMENT_STEPS as readonly string[]).includes(step)) {
            return failure("invalid", SELLER_FULFILLMENT_MESSAGE_KEYS.invalidStep);
          }
          const shipment = mockShipments.find((item) => item.id === shipmentId);
          if (!shipment) return failure("not_found", SELLER_FULFILLMENT_MESSAGE_KEYS.notFound);
          const current = get().steps[shipmentId] ?? shipment.status;
          if (isTerminalStep(current) || !canAdvanceStep(current, step)) {
            return failure("invalid", SELLER_FULFILLMENT_MESSAGE_KEYS.terminalStep);
          }
          const entry: FulfillmentHistoryEntry = {
            status: step,
            at: new Date().toISOString(),
            ...(note ? { note } : {}),
          };
          set({
            ...get(),
            steps: { ...get().steps, [shipmentId]: step },
            history: {
              ...get().history,
              [shipmentId]: [...(get().history[shipmentId] ?? []), entry],
            },
          });
          return { ok: true, data: step };
        },

        saveProof: (personaId, shipmentId, draft): SellerFulfillmentResult<SellerProofDraft> => {
          const blocked = guard(
            personaId,
            get().personaId,
            get().shopId,
            shipmentId,
            SELLER_FULFILLMENT_MESSAGE_KEYS.forbidden,
          );
          if (blocked) return blocked;
          const parsed = proofDraftSchema.safeParse(draft);
          if (!parsed.success) {
            return {
              ok: false,
              error: {
                code: "invalid",
                messageKey: SELLER_FULFILLMENT_MESSAGE_KEYS.recipientRequired,
                fieldErrors: z.flattenError(parsed.error).fieldErrors,
              },
            };
          }
          const proof = parsed.data;
          const current = get().steps[shipmentId] ?? mockShipments.find((item) => item.id === shipmentId)?.status;
          const history = [...(get().history[shipmentId] ?? [])];
          const steps = { ...get().steps };
          if (current !== "delivered" && current !== "cancelled" && current !== "returned") {
            steps[shipmentId] = "delivered";
            history.push({
              status: "delivered",
              at: proof.updatedAt,
              note: { en: "Mock proof recorded in prototype", bn: "প্রোটোটাইপে নমুনা প্রমাণ রেকর্ড হয়েছে" },
            });
          }
          set({
            ...get(),
            steps,
            history: { ...get().history, [shipmentId]: history },
            proofDrafts: { ...get().proofDrafts, [shipmentId]: proof },
          });
          return { ok: true, data: proof };
        },

        assignDelivery: (
          personaId,
          shipmentId,
          assigneeKey,
        ): SellerFulfillmentResult<SellerDeliveryAssignmentDraft> => {
          const blocked = guard(
            personaId,
            get().personaId,
            get().shopId,
            shipmentId,
            SELLER_FULFILLMENT_MESSAGE_KEYS.forbidden,
          );
          if (blocked) return blocked;
          const shipment = mockShipments.find((item) => item.id === shipmentId);
          if (!shipment) return failure("not_found", SELLER_FULFILLMENT_MESSAGE_KEYS.notFound);
          if (shipment.deliveryManagedBy !== "careu") {
            return failure("invalid", SELLER_FULFILLMENT_MESSAGE_KEYS.notCareUManaged);
          }
          if (!ASSIGNEE_KEYS.includes(assigneeKey)) {
            return failure("invalid", SELLER_FULFILLMENT_MESSAGE_KEYS.invalidAssignee);
          }
          const assignment: SellerDeliveryAssignmentDraft = {
            assigneeKey,
            assigneeLabel: DELIVERY_ASSIGNEE_LABELS[assigneeKey],
            updatedAt: new Date().toISOString(),
          };
          set({ ...get(), assignments: { ...get().assignments, [shipmentId]: assignment } });
          return { ok: true, data: assignment };
        },

        clearFulfillment: () => set(emptyState()),
      }),
      {
        name: SELLER_FULFILLMENT_STORAGE_KEY,
        version: SELLER_FULFILLMENT_STORAGE_VERSION,
        skipHydration: true,
        partialize: (state): SellerFulfillmentStoredState => ({
          personaId: state.personaId,
          shopId: state.shopId,
          steps: state.steps,
          history: state.history,
          proofDrafts: state.proofDrafts,
          assignments: state.assignments,
        }),
        merge: (persisted, current) => {
          const value = asRecord(persisted) ?? {};
          const personaId =
            typeof value.personaId === "string" &&
            (SELLER_SHOP_PERSONA_IDS as readonly string[]).includes(value.personaId)
              ? value.personaId
              : null;
          const expectedShopId = shopIdForSellerPersona(personaId);
          const shopId =
            expectedShopId && typeof value.shopId === "string" && value.shopId === expectedShopId
              ? value.shopId
              : null;
          const ids = shopId ? allowedShipmentIds(shopId) : new Set<string>();
          return {
            ...current,
            personaId,
            shopId,
            steps: shopId ? normalizeSteps(value.steps, ids) : {},
            history: shopId ? normalizeHistory(value.history, ids) : {},
            proofDrafts: shopId ? normalizeProofs(value.proofDrafts, ids) : {},
            assignments: shopId ? normalizeAssignments(value.assignments, ids) : {},
          };
        },
      },
    ),
  );
}

export type SellerFulfillmentStoreApi = ReturnType<typeof createSellerFulfillmentStore>;
