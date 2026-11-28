import type { LocalizedText } from "../types";
import type {
  SupportCaseStatus,
  SupportCaseStatusEvent,
  SupportCategoryId,
  SupportPriority,
} from "../support/types";

export const SELLER_FIRST_PARTY_SHOP_ID = "shop-caru";

export type MockInventoryView = {
  id: string;
  shopId: string;
  listingId: string;
  variantId?: string;
  availableQuantity: number;
  reservedQuantity: number;
  lowStock: boolean;
  movementSummary: LocalizedText;
};

export type MockPayout = {
  id: string;
  shopId: string;
  periodId: string;
  periodLabel: LocalizedText;
  status: "pending" | "processing" | "paid" | "failed";
  amountBdt: number;
  methodLabel: LocalizedText;
  reference?: string;
  /** Failed transfers have a review note, never a new or retried transfer. */
  reconciliationNote?: LocalizedText;
};

export type MockSettlement = {
  id: string;
  shopId: string;
  periodId: string;
  periodLabel: LocalizedText;
  status: "draft" | "ready" | "settled";
  amountBdt: number;
  orderRefs: string[];
  /** Fixture wording only; no eligibility policy is computed here. */
  eligibilityNote?: LocalizedText;
};

export type MockCommissionSummary = {
  id: string;
  shopId: string;
  periodId: string;
  orderId?: string;
  basis: LocalizedText;
  /** Always an unconfirmed placeholder, never a category rate value. */
  rateLabel: LocalizedText;
  amountBdt: number;
};

export type MockSellerMoneySummary = {
  shopId: string;
  periodLabel: LocalizedText;
  settlement: MockSettlement | null;
  commissionRows: MockCommissionSummary[];
  eligibility: LocalizedText;
};

export type SellerCaseOptions = {
  scenario?: "default" | "empty" | "loading" | "error" | "success";
  personaId?: string | null;
};

export type MockSellerCaseDispute = {
  sellerExplanation: LocalizedText;
  careuExplanation: LocalizedText;
  impact: LocalizedText;
};

/** Seller side case view. It is scoped by both shop and seller persona. */
export type MockSellerCaseView = {
  caseId: string;
  reference: string;
  shopId: string;
  sellerPersonaIds: string[];
  category: SupportCategoryId;
  priority: SupportPriority;
  status: SupportCaseStatus;
  summary: string;
  createdAt: string;
  updatedAt: string;
  orderId?: string;
  orderNumber?: string;
  shipmentId?: string;
  dispute?: MockSellerCaseDispute;
};

export type MockSellerCaseDetail = MockSellerCaseView & {
  events: SupportCaseStatusEvent[];
};
