/**
 * Browser only store for shop profile, staff drafts, and shop status in the
 * seller management prototype. It has its own versioned key and never changes
 * a real membership, permission, or shop record.
 */

import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import { z } from "zod";
import { SHOP_ROLE_KEYS } from "../../mock/shops/types";
import { SELLER_SHOP_PROFILE_MESSAGE_KEYS, SELLER_SHOP_STAFF_MESSAGE_KEYS, SELLER_SHOP_STATUS_MESSAGE_KEYS } from "./shop-message-keys";
import { createShopProfileSchema, createStaffInviteSchema, splitShopProfile, type SellerShopValidationMessages } from "./schemas";
import {
  SELLER_SHOP_PERSONA_IDS,
  canChangeShopStatus,
  canEditShopProfile,
  canManageShopStaff,
  sellerShopAccessForPersona,
  shopIdForSellerPersona,
  type SellerShopError,
  type SellerShopFailure,
  type SellerShopProfileDraft,
  type SellerShopResult,
  type SellerShopStaffDraft,
  type SellerShopStatus,
  type SellerShopStoredState,
  type SellerShopStore,
} from "./shop-types";

export const SELLER_SHOP_STORAGE_KEY = "careu.prototype.seller-shop-v1";
export const SELLER_SHOP_STORAGE_VERSION = 1;

const VALIDATION_MESSAGES: SellerShopValidationMessages = {
  shopNameRequired: "shopNameRequired",
  shopNameMax: "shopNameMax",
  slugRequired: "slugRequired",
  slugPattern: "slugPattern",
  contactNameRequired: "contactNameRequired",
  contactNameMax: "contactNameMax",
  profileEmailRequired: "profileEmailRequired",
  profileEmailPattern: "profileEmailPattern",
  profilePhoneRequired: "profilePhoneRequired",
  profilePhonePattern: "profilePhonePattern",
  shopAddressRequired: "shopAddressRequired",
  shopAddressMax: "shopAddressMax",
  staffNameRequired: "staffNameRequired",
  staffNameMax: "staffNameMax",
  shopRoleInvalid: "shopRoleInvalid",
};

const profileSchema = createShopProfileSchema(VALIDATION_MESSAGES);
const staffInviteSchema = createStaffInviteSchema(VALIDATION_MESSAGES);
const staffStatusSchema = z.enum(["active", "invited", "removed"]);
const shopStatusSchema = z.enum(["active", "paused", "suspended"]);

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function failure(code: SellerShopError["code"], messageKey: string): SellerShopFailure {
  return { ok: false, error: { code, messageKey } };
}

function guard(
  personaId: string,
  activePersonaId: string | null,
  messageKey: string,
  activeShopId: string | null = null,
): SellerShopFailure | null {
  const expectedShopId = shopIdForSellerPersona(personaId);
  if (
    !expectedShopId ||
    activePersonaId !== personaId ||
    activeShopId !== expectedShopId
  ) {
    return failure("forbidden", messageKey);
  }
  return null;
}

function normalizedProfile(raw: unknown): SellerShopProfileDraft | null {
  const value = asRecord(raw);
  if (!value || typeof value.updatedAt !== "string") return null;
  const { input, updatedAt } = splitShopProfile(value as SellerShopProfileDraft);
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return null;
  return { ...parsed.data, updatedAt };
}

function normalizedStaff(raw: unknown, shopId: string): SellerShopStaffDraft[] | null {
  if (!Array.isArray(raw)) return null;
  const result: SellerShopStaffDraft[] = [];
  for (const item of raw) {
    const value = asRecord(item);
    if (!value) return null;
    const roleKey = SHOP_ROLE_KEYS.includes(value.roleKey as (typeof SHOP_ROLE_KEYS)[number])
      ? (value.roleKey as SellerShopStaffDraft["roleKey"])
      : null;
    const status = staffStatusSchema.safeParse(value.status);
    if (
      !roleKey ||
      !status.success ||
      value.shopId !== shopId ||
      typeof value.id !== "string" ||
      typeof value.personaId !== "string" ||
      typeof value.displayName !== "string"
    ) {
      return null;
    }
    result.push({
      id: value.id,
      shopId,
      personaId: value.personaId,
      displayName: value.displayName,
      roleKey,
      status: status.data,
    });
  }
  return result;
}

function normalizedStatus(raw: unknown): SellerShopStatus | null {
  const parsed = shopStatusSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

function emptyState(): SellerShopStoredState {
  return { personaId: null, shopId: null, profile: null, staff: [], status: null };
}

export const initialSellerShopState: SellerShopStoredState = emptyState();

export function createSellerShopStore() {
  return createStore<SellerShopStore>()(
    persist<SellerShopStore, [], [], SellerShopStoredState>(
      (set, get) => ({
        ...initialSellerShopState,
        previewStatus: null,

        resetForPersona: (state) => set({ ...state, previewStatus: null }),

        saveProfile: (personaId, profile): SellerShopResult<SellerShopProfileDraft> => {
          const blocked = guard(
            personaId,
            get().personaId,
            SELLER_SHOP_PROFILE_MESSAGE_KEYS.forbiddenMessage,
            get().shopId,
          );
          if (blocked) return blocked;
          if (!canEditShopProfile(sellerShopAccessForPersona(personaId))) {
            return failure("forbidden", SELLER_SHOP_PROFILE_MESSAGE_KEYS.forbiddenMessage);
          }
          const { input, updatedAt } = splitShopProfile(profile);
          const parsed = profileSchema.safeParse(input);
          if (!parsed.success) {
            return {
              ok: false,
              error: {
                code: "invalid",
                messageKey: SELLER_SHOP_PROFILE_MESSAGE_KEYS.invalidFormHint,
                fieldErrors: z.flattenError(parsed.error).fieldErrors,
              },
            };
          }
          const normalized: SellerShopProfileDraft = { ...parsed.data, updatedAt };
          set({ ...get(), profile: normalized });
          return { ok: true, data: normalized };
        },

        inviteStaff: (personaId, input): SellerShopResult<SellerShopStaffDraft> => {
          const blocked = guard(
            personaId,
            get().personaId,
            SELLER_SHOP_STAFF_MESSAGE_KEYS.forbiddenMessage,
            get().shopId,
          );
          if (blocked) return blocked;
          if (!canManageShopStaff(sellerShopAccessForPersona(personaId)) || !get().shopId) {
            return failure("forbidden", SELLER_SHOP_STAFF_MESSAGE_KEYS.forbiddenMessage);
          }
          const parsed = staffInviteSchema.safeParse(input);
          if (!parsed.success) {
            return {
              ok: false,
              error: {
                code: "invalid",
                messageKey: SELLER_SHOP_STAFF_MESSAGE_KEYS.invalidFormHint,
                fieldErrors: z.flattenError(parsed.error).fieldErrors,
              },
            };
          }
          const id = `staff-mock-${Date.now()}`;
          const record: SellerShopStaffDraft = {
            id,
            shopId: get().shopId as string,
            personaId: `invited:${id}`,
            displayName: parsed.data.displayName,
            roleKey: parsed.data.roleKey,
            status: "invited",
          };
          set({ ...get(), staff: [...get().staff, record] });
          return { ok: true, data: record };
        },

        changeStaffRole: (personaId, staffId, roleKey): SellerShopResult<SellerShopStaffDraft> => {
          const blocked = guard(
            personaId,
            get().personaId,
            SELLER_SHOP_STAFF_MESSAGE_KEYS.forbiddenMessage,
            get().shopId,
          );
          if (blocked) return blocked;
          if (!canManageShopStaff(sellerShopAccessForPersona(personaId))) {
            return failure("forbidden", SELLER_SHOP_STAFF_MESSAGE_KEYS.forbiddenMessage);
          }
          const validRole = SHOP_ROLE_KEYS.includes(roleKey as (typeof SHOP_ROLE_KEYS)[number]);
          if (!validRole) return failure("invalid", SELLER_SHOP_STAFF_MESSAGE_KEYS.invalidFormHint);
          const current = get().staff.find((item) => item.id === staffId);
          if (!current) return failure("not_found", SELLER_SHOP_STAFF_MESSAGE_KEYS.notFoundMessage);
          const updated: SellerShopStaffDraft = { ...current, roleKey };
          set({
            ...get(),
            staff: get().staff.map((item) => (item.id === staffId ? updated : item)),
          });
          return { ok: true, data: updated };
        },

        removeStaff: (personaId, staffId): SellerShopResult<SellerShopStaffDraft> => {
          const blocked = guard(
            personaId,
            get().personaId,
            SELLER_SHOP_STAFF_MESSAGE_KEYS.forbiddenMessage,
            get().shopId,
          );
          if (blocked) return blocked;
          if (!canManageShopStaff(sellerShopAccessForPersona(personaId))) {
            return failure("forbidden", SELLER_SHOP_STAFF_MESSAGE_KEYS.forbiddenMessage);
          }
          const current = get().staff.find((item) => item.id === staffId);
          if (!current) return failure("not_found", SELLER_SHOP_STAFF_MESSAGE_KEYS.notFoundMessage);
          const updated: SellerShopStaffDraft = { ...current, status: "removed" };
          set({
            ...get(),
            staff: get().staff.map((item) => (item.id === staffId ? updated : item)),
          });
          return { ok: true, data: updated };
        },

        setStatus: (personaId, status): SellerShopResult<SellerShopStatus> => {
          const blocked = guard(
            personaId,
            get().personaId,
            SELLER_SHOP_STATUS_MESSAGE_KEYS.forbiddenMessage,
            get().shopId,
          );
          if (blocked) return blocked;
          if (!canChangeShopStatus(sellerShopAccessForPersona(personaId)) || get().status === "suspended") {
            return failure("forbidden", SELLER_SHOP_STATUS_MESSAGE_KEYS.forbiddenMessage);
          }
          if (status !== "active" && status !== "paused") {
            return failure("invalid", SELLER_SHOP_STATUS_MESSAGE_KEYS.invalidStatus);
          }
          set({ ...get(), status });
          return { ok: true, data: status };
        },

        setPreviewStatus: (personaId, status) => {
          const blocked = guard(
            personaId,
            get().personaId,
            SELLER_SHOP_STATUS_MESSAGE_KEYS.forbiddenMessage,
            get().shopId,
          );
          if (blocked) return;
          set({ ...get(), previewStatus: status });
        },

        clearShop: () => set({ ...emptyState(), previewStatus: null }),
      }),
      {
        name: SELLER_SHOP_STORAGE_KEY,
        version: SELLER_SHOP_STORAGE_VERSION,
        skipHydration: true,
        partialize: (state): SellerShopStoredState => ({
          personaId: state.personaId,
          shopId: state.shopId,
          profile: state.profile,
          staff: state.staff,
          status: state.status,
        }),
        merge: (persisted, current) => {
          const value = asRecord(persisted) ?? {};
          const personaId =
            typeof value.personaId === "string" &&
            (SELLER_SHOP_PERSONA_IDS as readonly string[]).includes(value.personaId)
              ? value.personaId
              : null;
          const expectedShopId = shopIdForSellerPersona(personaId);
          const shopId = expectedShopId && value.shopId === expectedShopId ? value.shopId : null;
          return {
            ...current,
            personaId,
            shopId,
            profile: personaId && shopId ? normalizedProfile(value.profile) : null,
            staff: shopId ? normalizedStaff(value.staff, shopId) ?? [] : [],
            status: normalizedStatus(value.status),
          };
        },
      },
    ),
  );
}

export type SellerShopStoreApi = ReturnType<typeof createSellerShopStore>;
