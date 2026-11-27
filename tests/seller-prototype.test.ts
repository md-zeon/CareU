/**
 * Focused regression tests for the seller onboarding and shop management
 * browser prototypes.
 */
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createSellerApplicationSchema,
  createShopProfileSchema,
  splitApplicationDraft,
  splitShopProfile,
  type SellerShopValidationMessages,
  type SellerValidationMessages,
} from "../lib/store/seller/schemas.ts";
import {
  SELLER_APPLICATION_MESSAGE_KEYS,
  SELLER_SETUP_MESSAGE_KEYS,
} from "../lib/store/seller/message-keys.ts";
import {
  SELLER_SHOP_PROFILE_MESSAGE_KEYS,
  SELLER_SHOP_STAFF_MESSAGE_KEYS,
  SELLER_SHOP_STATUS_MESSAGE_KEYS,
} from "../lib/store/seller/shop-message-keys.ts";
import {
  canEditShopProfile,
  canManageShopStaff,
  EMPTY_SELLER_SHOP_PROFILE,
  SELLER_SHOP_PERSONA_IDS,
  sellerShopAccessForPersona,
  shopIdForSellerPersona,
} from "../lib/store/seller/shop-types.ts";
import { EMPTY_SELLER_APPLICATION } from "../lib/store/seller/types.ts";
import { getMockSellerStaff, getMockShopById, getMockShopSummary } from "../lib/mock/shops/index.ts";
import { getSellerShopStatus } from "../lib/mock/seller/scenarios.ts";

const messages: SellerValidationMessages = {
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

const shopMessages: SellerShopValidationMessages = {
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

function readMessages(locale: string): Record<string, unknown> {
  return JSON.parse(readFileSync(new URL(`../lib/i18n/messages/${locale}.json`, import.meta.url), "utf8"));
}

function resolveMessage(catalog: Record<string, unknown>, key: string): unknown {
  return key.split(".").reduce<unknown>((value, part) => {
    if (!value || typeof value !== "object") return undefined;
    return (value as Record<string, unknown>)[part];
  }, catalog);
}

const storeMessageKeys = [
  ...Object.values(SELLER_APPLICATION_MESSAGE_KEYS),
  ...Object.values(SELLER_SETUP_MESSAGE_KEYS),
  ...Object.values(SELLER_SHOP_PROFILE_MESSAGE_KEYS),
  ...Object.values(SELLER_SHOP_STAFF_MESSAGE_KEYS),
  ...Object.values(SELLER_SHOP_STATUS_MESSAGE_KEYS),
];

const uiMessageKeys = [
  "nav.profile",
  "nav.staff",
  "nav.shopStatus",
  "roles.owner",
  "roles.firstParty",
  "roles.catalogue",
  "dashboard.title",
  "profile.title",
  "staff.title",
  "shopStatus.statusLabels.suspended",
  "states.successTitle",
  "validation.contactNameRequired",
  "validation.shopRoleInvalid",
];

describe("Seller store message keys", () => {
  for (const locale of ["en", "bn"]) {
    test(`${locale} catalog contains every seller store error message`, () => {
      const catalog = readMessages(locale);
      for (const key of [...storeMessageKeys, ...uiMessageKeys]) {
        assert.equal(typeof resolveMessage(catalog, `Seller.${key}`), "string", `Missing Seller.${key}`);
      }
    });
  }
});

describe("Seller application draft validation", () => {
  test("a valid draft with updatedAt is parsed without the stored timestamp", () => {
    const draft = {
      ...EMPTY_SELLER_APPLICATION,
      fullName: "Demo Seller",
      phone: "01712345678",
      email: "seller@example.com",
      address: "Dhaka, Bangladesh",
      updatedAt: "2026-11-27T00:00:00.000Z",
    };
    const schema = createSellerApplicationSchema(messages);

    assert.equal(schema.safeParse(draft).success, false);

    const { input, updatedAt } = splitApplicationDraft(draft);
    assert.equal(schema.safeParse(input).success, true);
    assert.equal(updatedAt, draft.updatedAt);
  });
});

describe("Seller shop profile validation", () => {
  test("a valid profile with updatedAt is parsed without the stored timestamp", () => {
    const draft = {
      ...EMPTY_SELLER_SHOP_PROFILE,
      name: "Urban Thread",
      slug: "urban-thread",
      contactName: "Rahim Uddin",
      email: "rahim@urbanthread.example",
      phone: "01712345678",
      address: "Gulshan, Dhaka",
      updatedAt: "2026-11-28T00:00:00.000Z",
    };
    const schema = createShopProfileSchema(shopMessages);

    assert.equal(schema.safeParse(draft).success, false);

    const { input, updatedAt } = splitShopProfile(draft);
    assert.equal(schema.safeParse(input).success, true);
    assert.equal(updatedAt, draft.updatedAt);
  });
});

describe("Seller shop fixtures and access", () => {
  test("staff are filtered by shop and never include an owner row", () => {
    const urban = getMockSellerStaff("shop-urban");
    const careu = getMockSellerStaff("shop-caru");

    assert.equal(urban.scenario, "default");
    assert.equal(careu.scenario, "default");
    assert.deepEqual(urban.data?.map((item) => item.shopId), ["shop-urban", "shop-urban"]);
    assert.deepEqual(careu.data?.map((item) => item.shopId), ["shop-caru"]);
    assert.equal(urban.data?.some((item) => (item.roleKey as string) === "OWNER"), false);
  });

  test("every seller persona maps to a real mock shop with summary data", () => {
    for (const personaId of SELLER_SHOP_PERSONA_IDS) {
      const shopId = shopIdForSellerPersona(personaId);
      assert.ok(shopId, `${personaId} has no shop id`);
      const shop = getMockShopById(shopId);
      assert.equal(shop.scenario, "default", `${personaId} does not resolve to a mock shop`);
      const summary = getMockShopSummary(shopId);
      assert.ok(summary.cards.length > 0, `${personaId} has no dashboard cards`);
      assert.ok(summary.alerts.length > 0, `${personaId} has no dashboard alert`);
    }
  });

  test("every seller persona maps to staff fixtures in the same shop", () => {
    for (const personaId of SELLER_SHOP_PERSONA_IDS) {
      const shopId = shopIdForSellerPersona(personaId);
      assert.ok(shopId, `${personaId} has no shop id`);
      const staff = getMockSellerStaff(shopId);
      assert.ok((staff.data?.length ?? 0) > 0, `${personaId} has no staff fixture in ${shopId}`);
    }
  });

  test("an unknown shop has an empty summary", () => {
    const missing = getMockShopSummary("shop-missing");
    const urban = getMockShopSummary("shop-urban");

    assert.deepEqual(missing.cards, []);
    assert.deepEqual(missing.alerts, []);
    assert.equal(urban.cards.length, 4);
    assert.ok(urban.alerts.includes("low_stock"));
  });

  test("shop access is derived only from the trusted persona mapping", () => {
    assert.equal(sellerShopAccessForPersona("persona-seller-owner"), "owner");
    assert.equal(sellerShopAccessForPersona("persona-seller-staff"), "staff");
    assert.equal(sellerShopAccessForPersona("persona-careu-shop-staff"), "first_party");
    assert.equal(sellerShopAccessForPersona("persona-platform-admin"), null);
    assert.equal(shopIdForSellerPersona("persona-seller-staff"), "shop-urban");
    assert.equal(shopIdForSellerPersona("???"), null);
    assert.equal(canEditShopProfile("owner"), true);
    assert.equal(canEditShopProfile("staff"), false);
    assert.equal(canManageShopStaff("first_party"), false);
  });

  test("unknown shop status values fall back to active", () => {
    assert.equal(getSellerShopStatus("paused"), "paused");
    assert.equal(getSellerShopStatus("not_a_status"), "active");
  });
});
