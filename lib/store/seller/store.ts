/**
 * One browser scoped Zustand store for the seller application draft and the
 * single shop setup record. It skips hydration on the server, validates every
 * value read from storage, and never keeps personal documents or real data.
 */

import type { StoreApi } from "zustand";
import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import { z } from "zod";
import { SELLER_APPLICATION_MESSAGE_KEYS, SELLER_SETUP_MESSAGE_KEYS } from "./message-keys";
import { createSellerApplicationSchema, createShopSetupSchema, splitApplicationDraft } from "./schemas";
import {
  SELLER_ONBOARDING_PERSONA_IDS,
  type SellerApplicationDraft,
  type SellerError,
  type SellerOnboardingStore,
  type SellerResult,
  type SellerShopSetupDraft,
  type SellerStoredState,
} from "./types";

export const SELLER_STORAGE_KEY = "careu.prototype.seller-onboarding-v1";
export const SELLER_STORAGE_VERSION = 1;

const VALIDATION_MESSAGES = {
  typeRequired: "typeRequired",
  fullNameRequired: "fullNameRequired",
  phoneRequired: "phoneRequired",
  phonePattern: "phonePattern",
  emailRequired: "emailRequired",
  emailPattern: "emailPattern",
  businessNameRequired: "businessNameRequired",
  tradeLicenseRequired: "tradeLicenseRequired",
  addressRequired: "addressRequired",
  shopNameRequired: "shopNameRequired",
  shopNameMax: "shopNameMax",
  slugRequired: "slugRequired",
  slugPattern: "slugPattern",
  shopTypeInvalid: "shopTypeInvalid",
};

const applicationSchema = createSellerApplicationSchema(VALIDATION_MESSAGES);
const shopSetupSchema = createShopSetupSchema(VALIDATION_MESSAGES);

const CAREU_PERSONA_ID = "persona-careu-shop-staff";

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function ownedDefaults(personaId: string | null): SellerStoredState {
  return { personaId, draft: null, submitted: false, shopSetup: null };
}

/** Server and first client render both start signed out until the session hydrates. */
export const initialSellerState: SellerStoredState = ownedDefaults(null);

function denied<T>(messageKey: string): SellerResult<T> {
  const error: SellerError = { code: "forbidden", messageKey };
  return { ok: false, error };
}

function forbiddenFor<T>(
  personaId: string,
  activePersonaId: string | null,
  messageKey: string,
): SellerResult<T> | null {
  if (
    !(SELLER_ONBOARDING_PERSONA_IDS as readonly string[]).includes(personaId) ||
    activePersonaId !== personaId
  ) {
    return denied<T>(messageKey);
  }
  return null;
}

function normalizedApplication(raw: unknown): SellerApplicationDraft | null {
  const value = asRecord(raw);
  if (!value) return null;
  const parsed = applicationSchema.safeParse({
    type: value.type,
    fullName: value.fullName ?? "",
    phone: value.phone ?? "",
    email: value.email ?? "",
    businessName: value.businessName ?? "",
    tradeLicense: value.tradeLicense ?? "",
    address: value.address ?? "",
    taxId: value.taxId ?? "",
  });
  if (!parsed.success || !("updatedAt" in value) || typeof value.updatedAt !== "string") return null;
  return { ...parsed.data, updatedAt: value.updatedAt };
}

function normalizedShopSetup(raw: unknown, personaId: string): SellerShopSetupDraft | null {
  const value = asRecord(raw);
  if (!value || value.personaId !== personaId) return null;

  const parsed = shopSetupSchema.safeParse({
    name: value.name,
    slug: value.slug,
    type: value.type,
  });
  if (!parsed.success || typeof value.shopId !== "string" || value.step !== "done") return null;
  return { ...parsed.data, personaId, shopId: value.shopId, step: "done" };
}

export type SellerStoreApi = StoreApi<SellerOnboardingStore> & {
  persist: { rehydrate: () => Promise<void> };
};

export function createSellerStore() {
  return createStore<SellerOnboardingStore>()(
    persist<SellerOnboardingStore, [], [], SellerStoredState>(
      (set, get) => ({
        ...initialSellerState,

        saveDraft: (personaId, draft): SellerResult<SellerApplicationDraft> => {
          const blocked = forbiddenFor<SellerApplicationDraft>(
            personaId,
            get().personaId,
            SELLER_APPLICATION_MESSAGE_KEYS.forbiddenMessage,
          );
          if (blocked) return blocked;
          const { input, updatedAt } = splitApplicationDraft(draft);
          const parsed = applicationSchema.safeParse(input);
          if (!parsed.success) {
            return {
              ok: false,
              error: {
                code: "invalid",
                messageKey: SELLER_APPLICATION_MESSAGE_KEYS.invalidFormHint,
                fieldErrors: z.flattenError(parsed.error).fieldErrors,
              },
            };
          }
          const normalized: SellerApplicationDraft = { ...parsed.data, updatedAt };
          set({ ...get(), personaId, draft: normalized });
          return { ok: true, data: normalized };
        },

        submitApplication: (personaId, draft): SellerResult<SellerApplicationDraft> => {
          const blocked = forbiddenFor<SellerApplicationDraft>(
            personaId,
            get().personaId,
            SELLER_APPLICATION_MESSAGE_KEYS.forbiddenMessage,
          );
          if (blocked) return blocked;
          const { input, updatedAt } = splitApplicationDraft(draft);
          const parsed = applicationSchema.safeParse(input);
          if (!parsed.success) {
            return {
              ok: false,
              error: {
                code: "invalid",
                messageKey: SELLER_APPLICATION_MESSAGE_KEYS.invalidFormHint,
                fieldErrors: z.flattenError(parsed.error).fieldErrors,
              },
            };
          }
          const normalized: SellerApplicationDraft = { ...parsed.data, updatedAt };
          set({ ...get(), personaId, draft: normalized, submitted: true });
          return { ok: true, data: normalized };
        },

        clearDraft: (personaId) => {
          const blocked = forbiddenFor<null>(
            personaId,
            get().personaId,
            SELLER_APPLICATION_MESSAGE_KEYS.forbiddenMessage,
          );
          if (blocked) return;
          set({ ...get(), draft: null, submitted: false });
        },

        saveShopSetup: (personaId, setup): SellerResult<SellerShopSetupDraft> => {
          const blocked = forbiddenFor<SellerShopSetupDraft>(
            personaId,
            get().personaId,
            SELLER_SETUP_MESSAGE_KEYS.forbiddenMessage,
          );
          if (blocked) return blocked;
          if (get().shopSetup) {
            return {
              ok: false,
              error: { code: "shop_exists", messageKey: SELLER_SETUP_MESSAGE_KEYS.shopExistsMessage },
            };
          }
          const parsed = shopSetupSchema.safeParse(setup);
          if (!parsed.success) {
            return {
              ok: false,
              error: {
                code: "invalid",
                messageKey: SELLER_SETUP_MESSAGE_KEYS.invalidFormHint,
                fieldErrors: z.flattenError(parsed.error).fieldErrors,
              },
            };
          }
          const expectedType = personaId === CAREU_PERSONA_ID ? "careu" : "third_party";
          if (parsed.data.type !== expectedType) {
            return {
              ok: false,
              error: { code: "forbidden", messageKey: SELLER_SETUP_MESSAGE_KEYS.shopTypeMismatch },
            };
          }
          const record: SellerShopSetupDraft = {
            ...parsed.data,
            personaId,
            shopId: `shop-draft-${personaId}`,
            step: "done",
          };
          set({ ...get(), shopSetup: record });
          return { ok: true, data: record };
        },

        resetForPersona: (personaId) => set({ ...ownedDefaults(personaId) }),
      }),
      {
        name: SELLER_STORAGE_KEY,
        version: SELLER_STORAGE_VERSION,
        skipHydration: true,
        partialize: (state): SellerStoredState => ({
          personaId: state.personaId,
          draft: state.draft,
          submitted: state.submitted,
          shopSetup: state.shopSetup,
        }),
        merge: (persisted, current) => {
          const value = asRecord(persisted) ?? {};
          const personaId =
            typeof value.personaId === "string" &&
            (SELLER_ONBOARDING_PERSONA_IDS as readonly string[]).includes(value.personaId)
              ? value.personaId
              : null;
          return {
            ...current,
            personaId,
            draft: personaId ? normalizedApplication(value.draft) : null,
            submitted: personaId !== null && value.submitted === true,
            shopSetup: personaId ? normalizedShopSetup(value.shopSetup, personaId) : null,
          };
        },
      },
    ),
  );
}
