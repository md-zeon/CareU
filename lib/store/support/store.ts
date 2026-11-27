/**
 * One vanilla Zustand store for the support draft and mock cases. Like the
 * account store, it is created per browser tree, skips hydration on the server,
 * and normalizes anything read from storage before a page uses it.
 */

import type { StoreApi } from "zustand";
import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import { z } from "zod";
import type { LocalizedText } from "@/lib/mock/types";
import {
  CASE_LIST_CAP,
  CASE_REFERENCE_START,
  SUPPORT_CUSTOMER_IDS,
  SUPPORT_CASE_STATUSES,
  SUPPORT_CATEGORY_IDS,
  SUPPORT_PRIORITIES,
  mockSupportCaseViews,
  supportError,
  supportFailure,
  supportSuccess,
  type SupportCaseView,
  type SupportDraft,
  type SupportResult,
  type SupportVariant,
} from "@/lib/mock/support";
import { createSupportCaseSchema } from "./schemas";
import type { SupportStore, SupportStoredState } from "./types";

export const SUPPORT_STORAGE_KEY = "careu.prototype.support-v1";
export const SUPPORT_STORAGE_VERSION = 1;

const caseSchema = createSupportCaseSchema({
  categoryRequired: "categoryRequired",
  priorityRequired: "priorityRequired",
  descriptionRequired: "descriptionRequired",
  descriptionMin: "descriptionMin",
  descriptionMax: "descriptionMax",
});

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function ownedDefaults(customerPersonaId: string | null): SupportStoredState {
  if (!customerPersonaId) {
    return { customerPersonaId: null, draft: null, cases: [], nextCaseNumber: CASE_REFERENCE_START };
  }
  return {
    customerPersonaId,
    draft: null,
    cases: mockSupportCaseViews
      .filter((item) => item.customerPersonaId === customerPersonaId)
      .slice(0, CASE_LIST_CAP)
      .map((item) => ({ ...item })),
    nextCaseNumber: CASE_REFERENCE_START,
  };
}

/** Server and first client render both start from the signed in mock customer. */
export const initialSupportState: SupportStoredState = ownedDefaults(SUPPORT_CUSTOMER_IDS[0] ?? null);

/** Actions only write the persona that is currently loaded in this store. */
function forbiddenFor<T>(
  customerPersonaId: string,
  activePersonaId: string | null,
): SupportResult<T> | null {
  if (
    !SUPPORT_CUSTOMER_IDS.includes(customerPersonaId) ||
    activePersonaId !== customerPersonaId
  ) {
    return supportFailure(supportError("forbidden", "forbiddenMessage"));
  }
  return null;
}

function normalizeLocalizedText(raw: unknown): LocalizedText | undefined {
  const value = asRecord(raw);
  if (!value || typeof value.en !== "string" || typeof value.bn !== "string") return undefined;
  return { en: value.en, bn: value.bn };
}

function normalizeDraft(raw: unknown, customerPersonaId: string | null): SupportDraft | null {
  const value = asRecord(raw);
  if (!customerPersonaId || !value || value.customerPersonaId !== customerPersonaId) return null;
  const parsed = caseSchema.safeParse({
    category: value.category,
    priority: value.priority,
    description: value.description,
  });
  if (!parsed.success) return null;
  const updatedAt = typeof value.updatedAt === "string" && !Number.isNaN(Date.parse(value.updatedAt))
    ? value.updatedAt
    : new Date(0).toISOString();
  return {
    customerPersonaId,
    category: parsed.data.category,
    priority: parsed.data.priority,
    description: parsed.data.description,
    orderId: typeof value.orderId === "string" ? value.orderId : undefined,
    orderNumber: typeof value.orderNumber === "string" ? value.orderNumber : undefined,
    shipmentId: typeof value.shipmentId === "string" ? value.shipmentId : undefined,
    shopName: normalizeLocalizedText(value.shopName),
    updatedAt,
  };
}

function normalizeCases(raw: unknown, customerPersonaId: string | null): SupportCaseView[] {
  const fallback = ownedDefaults(customerPersonaId).cases;
  if (!customerPersonaId || !Array.isArray(raw)) return fallback;
  const result: SupportCaseView[] = [];
  for (const item of raw) {
    const value = asRecord(item);
    if (!value || value.customerPersonaId !== customerPersonaId) continue;
    if (
      typeof value.caseId !== "string" ||
      typeof value.reference !== "string" ||
      typeof value.summary !== "string" ||
      typeof value.createdAt !== "string" ||
      typeof value.updatedAt !== "string" ||
      !SUPPORT_CATEGORY_IDS.includes(value.category as SupportCaseView["category"]) ||
      !SUPPORT_PRIORITIES.includes(value.priority as SupportCaseView["priority"]) ||
      !SUPPORT_CASE_STATUSES.includes(value.status as SupportCaseView["status"])
    ) {
      continue;
    }
    const shop = asRecord(value.shopName);
    result.push({
      caseId: value.caseId,
      reference: value.reference,
      customerPersonaId,
      category: value.category as SupportCaseView["category"],
      priority: value.priority as SupportCaseView["priority"],
      status: value.status as SupportCaseView["status"],
      summary: value.summary,
      createdAt: value.createdAt,
      updatedAt: value.updatedAt,
      orderId: typeof value.orderId === "string" ? value.orderId : undefined,
      orderNumber: typeof value.orderNumber === "string" ? value.orderNumber : undefined,
      shipmentId: typeof value.shipmentId === "string" ? value.shipmentId : undefined,
      shopName: normalizeLocalizedText(shop),
    });
    if (result.length >= CASE_LIST_CAP) break;
  }
  return result.length > 0 ? result : fallback;
}

export type SupportStoreApi = StoreApi<SupportStore> & {
  persist: { rehydrate: () => Promise<void> };
};

export function createSupportStore() {
  return createStore<SupportStore>()(
    persist<SupportStore, [], [], SupportStoredState>(
      (set, get) => ({
        ...initialSupportState,

        saveDraft: (customerPersonaId: string, draft: SupportDraft): SupportResult<SupportDraft> => {
          const denied = forbiddenFor<SupportDraft>(customerPersonaId, get().customerPersonaId);
          if (denied) return denied;
          const parsed = caseSchema.safeParse({
            category: draft.category,
            priority: draft.priority,
            description: draft.description,
          });
          if (!parsed.success) {
            return supportFailure(
              supportError("invalid", "invalidFormHint", false, z.flattenError(parsed.error).fieldErrors),
            );
          }
          const current = get();
          const normalized: SupportDraft = {
            customerPersonaId,
            category: parsed.data.category,
            priority: parsed.data.priority,
            description: parsed.data.description,
            orderId: draft.orderId,
            orderNumber: draft.orderNumber,
            shipmentId: draft.shipmentId,
            shopName: draft.shopName,
            updatedAt: new Date().toISOString(),
          };
          set({ ...current, customerPersonaId, draft: normalized });
          return supportSuccess(normalized);
        },

        clearDraft: (customerPersonaId: string) => {
          const denied = forbiddenFor<null>(customerPersonaId, get().customerPersonaId);
          if (denied) return;
          set({ ...get(), draft: null });
        },

        submitCase: (
          customerPersonaId: string,
          draft: SupportDraft,
          variant: SupportVariant = "default",
        ): SupportResult<SupportCaseView> => {
          const denied = forbiddenFor<SupportCaseView>(customerPersonaId, get().customerPersonaId);
          if (denied) return denied;
          if (variant === "submit_failed") {
            return supportFailure(supportError("submit_failed", "failureMessage", true));
          }
          const parsed = caseSchema.safeParse({
            category: draft.category,
            priority: draft.priority,
            description: draft.description,
          });
          if (!parsed.success) {
            return supportFailure(
              supportError("invalid", "invalidFormHint", false, z.flattenError(parsed.error).fieldErrors),
            );
          }
          const current = get();
          const sequence = current.nextCaseNumber;
          const createdCase: SupportCaseView = {
            caseId: `case-sup-${sequence}`,
            reference: `CU-SUP-${sequence}`,
            customerPersonaId,
            category: parsed.data.category,
            priority: parsed.data.priority,
            status: "open",
            summary: parsed.data.description,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            orderId: draft.orderId,
            orderNumber: draft.orderNumber,
            shipmentId: draft.shipmentId,
            shopName: draft.shopName,
          };
          const cases = [createdCase, ...current.cases].slice(0, CASE_LIST_CAP);
          set({
            customerPersonaId,
            draft: null,
            cases,
            nextCaseNumber: sequence + 1,
          });
          return supportSuccess(createdCase);
        },

        resetForPersona: (customerPersonaId: string | null) => set({ ...ownedDefaults(customerPersonaId) }),
      }),
      {
        name: SUPPORT_STORAGE_KEY,
        version: SUPPORT_STORAGE_VERSION,
        skipHydration: true,
        partialize: (state): SupportStoredState => ({
          customerPersonaId: state.customerPersonaId,
          draft: state.draft,
          cases: state.cases,
          nextCaseNumber: state.nextCaseNumber,
        }),
        merge: (persisted, current) => {
          const value = asRecord(persisted) ?? {};
          const customerPersonaId =
            typeof value.customerPersonaId === "string" && SUPPORT_CUSTOMER_IDS.includes(value.customerPersonaId)
              ? value.customerPersonaId
              : null;
          const nextCaseNumber =
            typeof value.nextCaseNumber === "number" &&
            Number.isInteger(value.nextCaseNumber) &&
            value.nextCaseNumber >= CASE_REFERENCE_START
              ? value.nextCaseNumber
              : CASE_REFERENCE_START;
          return {
            ...current,
            customerPersonaId,
            draft: normalizeDraft(value.draft, customerPersonaId),
            cases: normalizeCases(value.cases, customerPersonaId),
            nextCaseNumber,
          };
        },
      },
    ),
  );
}
