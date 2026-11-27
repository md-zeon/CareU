/** State and actions for the browser only seller onboarding prototype store. */

export type SellerApplicantType = "individual" | "business";
export type SellerShopType = "third_party" | "careu";

export type SellerApplicationDraft = {
  type: SellerApplicantType;
  fullName: string;
  phone: string;
  email: string;
  businessName: string;
  tradeLicense: string;
  address: string;
  taxId: string;
  updatedAt: string;
};

export type SellerShopSetupDraft = {
  personaId: string;
  shopId: string;
  name: string;
  slug: string;
  type: SellerShopType;
  step: "details" | "done";
};

export type SellerStoredState = {
  personaId: string | null;
  draft: SellerApplicationDraft | null;
  submitted: boolean;
  shopSetup: SellerShopSetupDraft | null;
};

export type SellerError = {
  code: "invalid" | "forbidden" | "shop_exists";
  messageKey: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export type SellerResult<T> = { ok: true; data: T } | { ok: false; error: SellerError };

export type SellerActions = {
  saveDraft: (personaId: string, draft: SellerApplicationDraft) => SellerResult<SellerApplicationDraft>;
  submitApplication: (personaId: string, draft: SellerApplicationDraft) => SellerResult<SellerApplicationDraft>;
  clearDraft: (personaId: string) => void;
  saveShopSetup: (personaId: string, setup: Omit<SellerShopSetupDraft, "personaId" | "shopId" | "step">) => SellerResult<SellerShopSetupDraft>;
  resetForPersona: (personaId: string | null) => void;
};

export type SellerOnboardingStore = SellerStoredState & SellerActions;

export const SELLER_ONBOARDING_PERSONA_IDS = [
  "persona-seller-owner",
  "persona-seller-staff",
  "persona-careu-shop-staff",
] as const;

export const EMPTY_SELLER_APPLICATION: Omit<SellerApplicationDraft, "updatedAt"> = {
  type: "individual",
  fullName: "",
  phone: "",
  email: "",
  businessName: "",
  tradeLicense: "",
  address: "",
  taxId: "",
};
