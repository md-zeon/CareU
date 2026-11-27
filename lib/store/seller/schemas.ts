/** Shared validation for the seller application and shop setup screens. */

import { z } from "zod";
import { SHOP_ROLE_KEYS } from "../../mock/shops/types.ts";

const BD_PHONE = /^(\+880|0)1[3-9]\d{8}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type SellerValidationMessages = {
  typeRequired: string;
  fullNameRequired: string;
  phoneRequired: string;
  phonePattern: string;
  emailRequired: string;
  emailPattern: string;
  businessNameRequired: string;
  tradeLicenseRequired: string;
  addressRequired: string;
  shopNameRequired: string;
  shopNameMax: string;
  slugRequired: string;
  slugPattern: string;
  shopTypeInvalid: string;
};

export function createSellerApplicationSchema(messages: SellerValidationMessages) {
  return z
    .object({
      type: z.enum(["individual", "business"], { error: messages.typeRequired }),
      fullName: z.string().trim().min(1, messages.fullNameRequired).max(120),
      phone: z.string().trim().min(1, messages.phoneRequired).regex(BD_PHONE, messages.phonePattern),
      email: z.string().trim().min(1, messages.emailRequired).regex(EMAIL, messages.emailPattern),
      businessName: z.string().trim(),
      tradeLicense: z.string().trim(),
      address: z.string().trim().min(1, messages.addressRequired).max(240),
      taxId: z.string().trim(),
    })
    .strict()
    .superRefine((value, context) => {
      if (value.type !== "business") return;
      if (!value.businessName) {
        context.addIssue({ code: "custom", path: ["businessName"], message: messages.businessNameRequired });
      }
      if (!value.tradeLicense) {
        context.addIssue({ code: "custom", path: ["tradeLicense"], message: messages.tradeLicenseRequired });
      }
    });
}

export type SellerApplicationSchema = ReturnType<typeof createSellerApplicationSchema>;

/** `updatedAt` is store metadata, not a field of the strict application schema. */
export function splitApplicationDraft<T extends { updatedAt: string }>(draft: T) {
  const { updatedAt, ...input } = draft;
  return { input, updatedAt };
}

export type SellerApplicationFormValues = z.input<SellerApplicationSchema>;
export type SellerApplicationFormOutput = z.output<SellerApplicationSchema>;

export function createShopSetupSchema(messages: SellerValidationMessages) {
  return z
    .object({
      name: z.string().trim().min(1, messages.shopNameRequired).max(80, messages.shopNameMax),
      slug: z.string().trim().min(1, messages.slugRequired).regex(SLUG, messages.slugPattern),
      type: z.enum(["third_party", "careu"], { error: messages.shopTypeInvalid }),
    })
    .strict();
}

export type ShopSetupSchema = ReturnType<typeof createShopSetupSchema>;
export type ShopSetupFormValues = z.input<ShopSetupSchema>;
export type ShopSetupFormOutput = z.output<ShopSetupSchema>;

export type SellerShopValidationMessages = {
  shopNameRequired: string;
  shopNameMax: string;
  slugRequired: string;
  slugPattern: string;
  contactNameRequired: string;
  contactNameMax: string;
  profileEmailRequired: string;
  profileEmailPattern: string;
  profilePhoneRequired: string;
  profilePhonePattern: string;
  shopAddressRequired: string;
  shopAddressMax: string;
  staffNameRequired: string;
  staffNameMax: string;
  shopRoleInvalid: string;
};

export function createShopProfileSchema(messages: SellerShopValidationMessages) {
  return z
    .object({
      name: z.string().trim().min(1, messages.shopNameRequired).max(80, messages.shopNameMax),
      slug: z.string().trim().min(1, messages.slugRequired).regex(SLUG, messages.slugPattern),
      contactName: z.string().trim().min(1, messages.contactNameRequired).max(120, messages.contactNameMax),
      email: z.string().trim().min(1, messages.profileEmailRequired).regex(EMAIL, messages.profileEmailPattern),
      phone: z.string().trim().min(1, messages.profilePhoneRequired).regex(BD_PHONE, messages.profilePhonePattern),
      address: z.string().trim().min(1, messages.shopAddressRequired).max(240, messages.shopAddressMax),
    })
    .strict();
}

export function createStaffInviteSchema(messages: SellerShopValidationMessages) {
  return z
    .object({
      displayName: z.string().trim().min(1, messages.staffNameRequired).max(80, messages.staffNameMax),
      roleKey: z.enum(SHOP_ROLE_KEYS, { error: messages.shopRoleInvalid }),
    })
    .strict();
}

export type ShopProfileSchema = ReturnType<typeof createShopProfileSchema>;

/** `updatedAt` is store metadata, not a field of the strict profile schema. */
export function splitShopProfile<T extends { updatedAt: string }>(draft: T) {
  const { updatedAt, ...input } = draft;
  return { input, updatedAt };
}

export type ShopProfileFormValues = z.input<ShopProfileSchema>;
export type ShopProfileFormOutput = z.output<ShopProfileSchema>;
export type StaffInviteSchema = ReturnType<typeof createStaffInviteSchema>;
export type StaffInviteFormValues = z.input<StaffInviteSchema>;
export type StaffInviteFormOutput = z.output<StaffInviteSchema>;
