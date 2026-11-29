/**
 * Browser only customer return drafts. A valid submit updates this persona's
 * draft store and the unpersisted shared return view; it never touches a
 * persona's local admin review state or any server side record.
 */

import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import { z } from "zod";
import { accountCustomerIds } from "../../mock/account/fixtures.ts";
import { l, type LocalizedText } from "../../mock/types.ts";
import {
  addCustomerReturn,
  CUSTOMER_RETURN_REASONS,
  CUSTOMER_RETURN_REASON_LABELS,
  fixedTimeLabel,
  getCustomerOwnedItem,
  getSharedReturns,
  type CustomerReturnDraft,
  type CustomerReturnReason,
  type ReturnRequest,
} from "../../mock/platform-admin/returns-support/index.ts";

export const CUSTOMER_RETURN_REQUESTS_STORAGE_KEY = "careu.prototype.customer-return-requests-v1";
export const CUSTOMER_RETURN_REQUESTS_STORAGE_VERSION = 1;

export const CUSTOMER_RETURN_REQUEST_MESSAGE_KEYS = {
  forbidden: "Account.returnRequests.errors.forbidden",
  invalid: "Account.returnRequests.errors.invalid",
  invalidLocale: "Account.returnRequests.errors.invalidLocale",
  notFound: "Account.returnRequests.errors.notFound",
  conflict: "Account.returnRequests.errors.conflict",
  stale: "Account.returnRequests.errors.stale",
  reasonRequired: "Account.returnRequests.errors.reasonRequired",
  invalidReason: "Account.returnRequests.errors.invalidReason",
  descriptionRequired: "Account.returnRequests.errors.descriptionRequired",
  descriptionTooLong: "Account.returnRequests.errors.descriptionTooLong",
} as const;

export type CustomerReturnLocale = "en" | "bn";

export type SubmitCustomerReturnInput = {
  locale: CustomerReturnLocale;
  stale?: boolean;
  orderNumber: string;
  itemId: string;
  reason: CustomerReturnReason;
  description: string;
};

export type CustomerReturnErrorCode = "invalid" | "forbidden" | "not_found" | "conflict" | "stale";

export type CustomerReturnError = {
  code: CustomerReturnErrorCode;
  messageKey: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export type CustomerReturnFailure = { ok: false; error: CustomerReturnError };
export type CustomerReturnSuccessData = CustomerReturnDraft & { returnId: string };
export type CustomerReturnResult = { ok: true; data: CustomerReturnSuccessData } | CustomerReturnFailure;

export type CustomerReturnActions = {
  resetForPersona: (personaId: string) => void;
  submitCustomerReturn: (input: SubmitCustomerReturnInput, activePersonaId: string) => CustomerReturnResult;
  clear: () => void;
};

export type CustomerReturnStoredState = {
  personaId: string | null;
  drafts: CustomerReturnDraft[];
};

export type CustomerReturnStore = CustomerReturnStoredState & CustomerReturnActions;

const localeSchema = z.enum(["en", "bn"]);

const submitSchema = z
  .object({
    reason: z.enum(CUSTOMER_RETURN_REASONS, { error: CUSTOMER_RETURN_REQUEST_MESSAGE_KEYS.reasonRequired }),
    description: z
      .string()
      .trim()
      .min(10, CUSTOMER_RETURN_REQUEST_MESSAGE_KEYS.descriptionRequired)
      .max(280, CUSTOMER_RETURN_REQUEST_MESSAGE_KEYS.descriptionTooLong),
  })
  .strict();

const localizedTextSchema = z.object({ en: z.string(), bn: z.string() });

const draftSchema = z.object({
  personaId: z.string(),
  orderNumber: z.string(),
  itemId: z.string(),
  reason: z.enum(CUSTOMER_RETURN_REASONS),
  description: z.string(),
  savedAtLabel: localizedTextSchema,
  submittedReturnId: z.string().optional(),
});

const storedStateSchema = z.object({
  personaId: z.string().nullable(),
  drafts: z.array(draftSchema),
});

function fixtureState(): CustomerReturnStoredState {
  return { personaId: null, drafts: [] };
}

export const initialCustomerReturnState = fixtureState();

let sequence = 0;

function nextReturnId(orderNumber: string, itemId: string): string {
  sequence += 1;
  const slug = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `ret-customer-${slug(orderNumber)}-${slug(itemId)}-${sequence}`;
}

function failure(
  code: CustomerReturnErrorCode,
  messageKey: string,
  fieldErrors?: CustomerReturnError["fieldErrors"],
): CustomerReturnFailure {
  return { ok: false, error: { code, messageKey, fieldErrors } };
}

function normalizeState(persisted: unknown): CustomerReturnStoredState {
  const parsed = storedStateSchema.safeParse(persisted);
  if (!parsed.success) return fixtureState();
  const personaId =
    typeof parsed.data.personaId === "string" && accountCustomerIds.includes(parsed.data.personaId)
      ? parsed.data.personaId
      : null;
  return { ...parsed.data, personaId };
}

function reasonLabel(reason: CustomerReturnReason): LocalizedText {
  return CUSTOMER_RETURN_REASON_LABELS[reason];
}

export function createCustomerReturnStore() {
  return createStore<CustomerReturnStore>()(
    persist<CustomerReturnStore, [], [], CustomerReturnStoredState>(
      (set, get) => ({
        ...initialCustomerReturnState,

        resetForPersona: (personaId) => {
          if (!accountCustomerIds.includes(personaId)) {
            set(fixtureState());
            return;
          }
          set({ ...fixtureState(), personaId });
        },

        submitCustomerReturn: (
          input: SubmitCustomerReturnInput,
          activePersonaId: string,
        ): CustomerReturnResult => {
          const state = get();
          if (!accountCustomerIds.includes(activePersonaId) || state.personaId !== activePersonaId) {
            return failure("forbidden", CUSTOMER_RETURN_REQUEST_MESSAGE_KEYS.forbidden);
          }
          if (!localeSchema.safeParse(input.locale).success) {
            return failure("invalid", CUSTOMER_RETURN_REQUEST_MESSAGE_KEYS.invalidLocale);
          }
          if (input.stale) return failure("stale", CUSTOMER_RETURN_REQUEST_MESSAGE_KEYS.stale);

          const owned = getCustomerOwnedItem(activePersonaId, input.orderNumber, input.itemId);
          if (!owned) return failure("not_found", CUSTOMER_RETURN_REQUEST_MESSAGE_KEYS.notFound);

          const parsed = submitSchema.safeParse({ reason: input.reason, description: input.description });
          if (!parsed.success) {
            return failure("invalid", CUSTOMER_RETURN_REQUEST_MESSAGE_KEYS.invalid, z.flattenError(parsed.error).fieldErrors);
          }

          const duplicateDraft = state.drafts.some(
            (draft) => draft.personaId === activePersonaId && draft.orderNumber === input.orderNumber,
          );
          const duplicateShared = getSharedReturns().some(
            (record) =>
              record.customerPersonaId === activePersonaId &&
              record.orderNumber === input.orderNumber &&
              record.itemIds.includes(input.itemId),
          );
          if (duplicateDraft || duplicateShared) {
            return failure("conflict", CUSTOMER_RETURN_REQUEST_MESSAGE_KEYS.conflict);
          }

          const returnId = nextReturnId(input.orderNumber, input.itemId);
          const savedAtLabel = fixedTimeLabel(getSharedReturns().length + state.drafts.length + 1);
          const draft: CustomerReturnDraft = {
            personaId: activePersonaId,
            orderNumber: input.orderNumber,
            itemId: input.itemId,
            reason: parsed.data.reason,
            description: parsed.data.description,
            savedAtLabel,
            submittedReturnId: returnId,
          };
          const record: ReturnRequest = {
            id: returnId,
            orderNumber: input.orderNumber,
            shipmentId: owned.shipmentId,
            itemIds: [input.itemId],
            shopId: owned.shopId,
            shopLabel: l(owned.shopId, owned.shopId),
            customerPersonaId: activePersonaId,
            reason: reasonLabel(parsed.data.reason),
            description: parsed.data.description,
            status: "REQUESTED",
            requestedBy: activePersonaId,
            requestedAtLabel: savedAtLabel,
            fixtureKey: `customer-${returnId}`,
            overlayByPersona: activePersonaId,
          };
          addCustomerReturn(record);
          set({ drafts: [...state.drafts, draft] });
          return { ok: true, data: { ...draft, returnId } };
        },

        clear: () => set(fixtureState()),
      }),
      {
        name: CUSTOMER_RETURN_REQUESTS_STORAGE_KEY,
        version: CUSTOMER_RETURN_REQUESTS_STORAGE_VERSION,
        skipHydration: true,
        partialize: (state): CustomerReturnStoredState => ({
          personaId: state.personaId,
          drafts: state.drafts,
        }),
        merge: (persisted, current) => ({ ...current, ...normalizeState(persisted) }),
      },
    ),
  );
}

export type CustomerReturnStoreApi = ReturnType<typeof createCustomerReturnStore>;
