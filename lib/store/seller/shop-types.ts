/** State and actions for the browser only seller shop management prototype. */

import type { ShopRoleKey } from "../../authz/roles";
import type { MockShopStatus } from "../../mock/shops/types";
import { SELLER_FIRST_PARTY_SHOP_ID } from "../../mock/seller/types.ts";
import { SELLER_ONBOARDING_PERSONA_IDS } from "./types.ts";

export type SellerShopStatus = Extract<MockShopStatus, "active" | "paused" | "suspended">;
export type SellerShopAccess = "owner" | "staff" | "first_party";
export type SellerShopStaffStatus = "active" | "invited" | "removed";

export type SellerShopProfileDraft = {
  name: string;
  slug: string;
  contactName: string;
  email: string;
  phone: string;
  address: string;
  updatedAt: string;
};

export type SellerShopStaffDraft = {
  id: string;
  shopId: string;
  personaId: string;
  displayName: string;
  roleKey: ShopRoleKey;
  status: SellerShopStaffStatus;
};

export type SellerShopStoredState = {
  personaId: string | null;
  shopId: string | null;
  profile: SellerShopProfileDraft | null;
  staff: SellerShopStaffDraft[];
  status: SellerShopStatus | null;
};

export type SellerShopInitialState = SellerShopStoredState & { personaId: string; shopId: string };

export type SellerShopError = {
  code: "invalid" | "forbidden" | "not_found";
  messageKey: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export type SellerShopFailure = { ok: false; error: SellerShopError };
export type SellerShopResult<T> = { ok: true; data: T } | SellerShopFailure;

export type SellerShopActions = {
  resetForPersona: (state: SellerShopInitialState) => void;
  saveProfile: (personaId: string, profile: SellerShopProfileDraft) => SellerShopResult<SellerShopProfileDraft>;
  inviteStaff: (
    personaId: string,
    input: { displayName: string; roleKey: ShopRoleKey },
  ) => SellerShopResult<SellerShopStaffDraft>;
  changeStaffRole: (
    personaId: string,
    staffId: string,
    roleKey: ShopRoleKey,
  ) => SellerShopResult<SellerShopStaffDraft>;
  removeStaff: (personaId: string, staffId: string) => SellerShopResult<SellerShopStaffDraft>;
  setStatus: (personaId: string, status: "active" | "paused") => SellerShopResult<SellerShopStatus>;
  setPreviewStatus: (personaId: string, status: SellerShopStatus | null) => void;
  clearShop: () => void;
};

/** A scenario preview never changes persisted shop state or grants real access. */
export type SellerShopStore = SellerShopStoredState & {
  previewStatus: SellerShopStatus | null;
} & SellerShopActions;

export const SELLER_SHOP_PERSONA_IDS = SELLER_ONBOARDING_PERSONA_IDS;

export const SELLER_SHOP_PERSONA_SHOP_ID: Record<
  (typeof SELLER_ONBOARDING_PERSONA_IDS)[number],
  string
> = {
  "persona-seller-owner": "shop-urban",
  "persona-seller-staff": "shop-urban",
  "persona-careu-shop-staff": "shop-caru",
};

/** The persona-to-shop mapping is fixed by the prototype config, not the URL. */
export function shopIdForSellerPersona(personaId: string | null): string | null {
  if (!personaId || !(SELLER_SHOP_PERSONA_IDS as readonly string[]).includes(personaId)) return null;
  return SELLER_SHOP_PERSONA_SHOP_ID[personaId as (typeof SELLER_ONBOARDING_PERSONA_IDS)[number]] ?? null;
}

export const EMPTY_SELLER_SHOP_PROFILE: Omit<SellerShopProfileDraft, "updatedAt"> = {
  name: "",
  slug: "",
  contactName: "",
  email: "",
  phone: "",
  address: "",
};

export function sellerShopAccessForPersona(personaId: string | null): SellerShopAccess | null {
  if (personaId === "persona-seller-owner") return "owner";
  if (personaId === "persona-seller-staff") return "staff";
  if (personaId === "persona-careu-shop-staff") return "first_party";
  return null;
}

/** First party shop staff never receive seller money drafts. */
export function isFirstPartySellerShop(shopId: string | null): boolean {
  return shopId === SELLER_FIRST_PARTY_SHOP_ID;
}

export function canEditShopProfile(access: SellerShopAccess | null): boolean {
  return access === "owner";
}

export function canManageShopStaff(access: SellerShopAccess | null): boolean {
  return access === "owner";
}

export function canChangeShopStatus(access: SellerShopAccess | null): boolean {
  return access === "owner";
}
