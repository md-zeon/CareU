import type { ShopRoleKey } from "@/lib/authz/roles";
import type { LocalizedText } from "../types.ts";

export const SHOP_ROLE_KEYS = ["MANAGER", "CATALOGUE", "FULFILMENT", "SUPPORT"] as const satisfies readonly ShopRoleKey[];

export type MockShopStatus = "active" | "paused" | "suspended" | "pending";
export type MockShopSummaryCardId = "orders" | "sales" | "fulfilment" | "stock";
export type MockShopSummaryTrend = "up" | "down" | "neutral";
export type MockShopSummaryAlertId = "low_stock" | "shop_paused" | "first_party";

export type MockShopSummaryCard = {
  id: MockShopSummaryCardId;
  value: string | number;
  trend: MockShopSummaryTrend;
  period: "today" | "week";
};

export type MockShopSummary = {
  shopId: string;
  cards: MockShopSummaryCard[];
  alerts: MockShopSummaryAlertId[];
};

export type MockShop = {
  id: string;
  slug: string;
  name: LocalizedText;
  type: "careu" | "third_party";
  status: MockShopStatus;
  logo?: string;
  rating?: number;
  contactName: string;
  email: string;
  phone: string;
  address: string;
  summary: MockShopSummary;
};

export type MockSellerApplicationStatus =
  | "draft"
  | "submitted"
  | "approved"
  | "rejected"
  | "needs_changes";

/** Representative applicant fields. Empty fields are simply absent in a fixture. */
export type MockSellerProfileFields = {
  fullName?: string;
  phone?: string;
  email?: string;
  businessName?: string;
  tradeLicense?: string;
  address?: string;
  taxId?: string;
};

export type MockSellerSubmissionEvent = {
  status: MockSellerApplicationStatus;
  at: string;
  note?: LocalizedText;
};

export type MockSellerApplication = {
  id: string;
  applicantPersonaId: string;
  type: "individual" | "business";
  status: MockSellerApplicationStatus;
  submittedAt?: string;
  documentRefs: string[];
  reviewNotes?: LocalizedText;
  profileFields: MockSellerProfileFields;
  rejectionReason?: LocalizedText;
  submissionHistory: MockSellerSubmissionEvent[];
};

export type MockSellerStaff = {
  id: string;
  shopId: string;
  personaId: string;
  displayName: string;
  roleKey: ShopRoleKey;
  roleLabel: LocalizedText;
  status: "active" | "invited" | "removed";
};
