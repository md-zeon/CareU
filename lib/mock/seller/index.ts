import type { ScenarioOptions, ScenarioResult } from "../types";
import { l, withScenario } from "../types";
import { mockCodViews, mockShipments } from "../orders";
import type { MockCodView } from "../orders/types.ts";
import type { SellerInventoryOptions } from "./scenarios";
import type {
  MockCommissionSummary,
  MockInventoryView,
  MockPayout,
  MockSellerMoneySummary,
  MockSettlement,
} from "./types";
import { SELLER_FIRST_PARTY_SHOP_ID } from "./types";

export * from "./types";
export * from "./documents";
export * from "./scenarios";
export * from "./cases";

/** Low stock is a fixture flag, never a threshold presented as a business rule. */
export const mockInventoryViews: MockInventoryView[] = [
  { id: "inv-1", shopId: "shop-caru", listingId: "list-vivo-y28-caru", variantId: "var-vivo-y28-128", availableQuantity: 18, reservedQuantity: 2, lowStock: false, movementSummary: l("2 sold today, 10 restocked this week", "আজ ২টি বিক্রি, এই সপ্তাহে ১০টি যোগ হয়েছে") },
  { id: "inv-caru-charger", shopId: "shop-caru", listingId: "list-charger-caru", variantId: "var-charger-white", availableQuantity: 42, reservedQuantity: 0, lowStock: false, movementSummary: l("5 sold this week, no open reservation", "এই সপ্তাহে ৫টি বিক্রি, কোনো মুক্ত সংরক্ষণ নেই") },
  { id: "inv-caru-laptop", shopId: "shop-caru", listingId: "list-laptop-caru", variantId: "var-laptop-8", availableQuantity: 6, reservedQuantity: 1, lowStock: true, movementSummary: l("Low stock flag set in this preview", "এই প্রিভিউতে স্টক কমের চিহ্ন দেওয়া আছে") },
  { id: "inv-2", shopId: "shop-urban", listingId: "list-shirt-urban", variantId: "var-shirt-m", availableQuantity: 3, reservedQuantity: 1, lowStock: true, movementSummary: l("Low stock, consider restock", "স্টক কম, পুনরায় স্টক করুন") },
  { id: "inv-urban-shirt-l", shopId: "shop-urban", listingId: "list-shirt-urban-l", variantId: "var-shirt-l", availableQuantity: 0, reservedQuantity: 0, lowStock: true, movementSummary: l("Out of stock in this preview", "এই প্রিভিউতে স্টক নেই") },
  { id: "inv-home-cookware", shopId: "shop-homecraft", listingId: "list-cookware-home", variantId: "var-cookware-6", availableQuantity: 12, reservedQuantity: 2, lowStock: false, movementSummary: l("3 sold today, 6 restocked this week", "আজ ৩টি বিক্রি, এই সপ্তাহে ৬টি যোগ হয়েছে") },
];

/**
 * Money records are immutable fixture snapshots. No amount here is computed
 * from a live order and no action in the UI moves money.
 */
export const mockPayouts: MockPayout[] = [
  { id: "payout-1", shopId: "shop-urban", periodId: "period-nov-1", periodLabel: l("Nov 1–7, 2026", "১–৭ নভেম্বর ২০২৬"), status: "paid", amountBdt: 2450000, methodLabel: l("Bank transfer", "ব্যাংক ট্রান্সফার"), reference: "BNK-UT-001" },
  { id: "payout-2", shopId: "shop-urban", periodId: "period-nov-2", periodLabel: l("Nov 8–14, 2026", "৮–১৪ নভেম্বর ২০২৬"), status: "processing", amountBdt: 870000, methodLabel: l("Bank transfer", "ব্যাংক ট্রান্সফার"), reference: "BNK-UT-002" },
  { id: "payout-3", shopId: "shop-urban", periodId: "period-nov-3", periodLabel: l("Nov 15–21, 2026", "১৫–২১ নভেম্বর ২০২৬"), status: "pending", amountBdt: 620000, methodLabel: l("Mobile wallet", "মোবাইল ওয়ালেট") },
  { id: "payout-4", shopId: "shop-urban", periodId: "period-nov-4", periodLabel: l("Nov 22–28, 2026", "২২–২৮ নভেম্বর ২০২৬"), status: "failed", amountBdt: 410000, methodLabel: l("Bank transfer", "ব্যাংক ট্রান্সফার"), reference: "BNK-UT-004", reconciliationNote: l("CareU is reviewing the failed transfer. No retry is created in this prototype.", "কেয়ারইউ ব্যর্থ ট্রান্সফারটি পর্যালোচনা করছে। এই প্রোটোটাইপে কোনো পুনরায় চেষ্টা তৈরি হয় না।") },
  { id: "payout-5", shopId: "shop-homecraft", periodId: "period-nov-2", periodLabel: l("Nov 8–14, 2026", "৮–১৪ নভেম্বর ২০২৬"), status: "paid", amountBdt: 890000, methodLabel: l("Mobile wallet", "মোবাইল ওয়ালেট"), reference: "WLT-HC-002" },
];

export const mockSettlements: MockSettlement[] = [
  { id: "set-1", shopId: "shop-urban", periodId: "period-nov-1", periodLabel: l("Nov 1–7, 2026", "১–৭ নভেম্বর ২০২৬"), status: "settled", amountBdt: 2450000, orderRefs: ["order-1001"], eligibilityNote: l("Eligibility after delivery and the unconfirmed return window.", "ডেলিভারির পর এবং অনিশ্চিত ফেরত সময়কালের ভিত্তিতে যোগ্যতা।") },
  { id: "set-2", shopId: "shop-urban", periodId: "period-nov-2", periodLabel: l("Nov 8–14, 2026", "৮–১৪ নভেম্বর ২০২৬"), status: "draft", amountBdt: 620000, orderRefs: ["order-1003"], eligibilityNote: l("Blocked by an unresolved dispute on this seller's case SC-2001.", "এই বিক্রেতার SC-2001 কেসের অমীমাংসিত বিরোধের কারণে ব্লক করা।") },
  { id: "set-3", shopId: "shop-homecraft", periodId: "period-nov-2", periodLabel: l("Nov 8–14, 2026", "৮–১৪ নভেম্বর ২০২৬"), status: "ready", amountBdt: 890000, orderRefs: ["order-1001"], eligibilityNote: l("No blocking dispute for this shop in these fixtures.", "এই নমুনা তথ্যে এই দোকানের কোনো ব্লকিং বিরোধ নেই।") },
];

export const mockCommissionSummaries: MockCommissionSummary[] = [
  { id: "comm-1", shopId: "shop-urban", periodId: "period-nov-1", orderId: "order-1001", basis: l("CareU funded discount; seller commission base unchanged", "কেয়ারইউ অর্থায়িত ছাড়; বিক্রেতা কমিশন ভিত্তি অপরিবর্তিত"), rateLabel: l("Rate not confirmed", "হার নিশ্চিত নয়"), amountBdt: 11992 },
  { id: "comm-2", shopId: "shop-urban", periodId: "period-nov-2", orderId: "order-1003", basis: l("Seller funded discount; seller discounted amount used", "বিক্রেতা অর্থায়িত ছাড়; বিক্রেতার ছাড়কৃত অঙ্ক ব্যবহৃত"), rateLabel: l("Rate not confirmed", "হার নিশ্চিত নয়"), amountBdt: 9200 },
  { id: "comm-3", shopId: "shop-homecraft", periodId: "period-nov-2", orderId: "order-1001", basis: l("Eligible delivered items", "যোগ্য ডেলিভার্ড আইটেম"), rateLabel: l("Rate not confirmed", "হার নিশ্চিত নয়"), amountBdt: 14990 },
];

function emptyMoneySummary(shopId: string): MockSellerMoneySummary {
  return {
    shopId,
    periodLabel: l("No period selected", "কোনো সময়কাল নির্বাচিত নয়"),
    settlement: null,
    commissionRows: [],
    eligibility: l("No seller money view is available for this shop.", "এই দোকানের জন্য কোনো বিক্রেতা অর্থ ভিউ নেই।"),
  };
}

/** Shop scope comes from the caller and the view filter is a preview choice, never a stock rule. */
export function getMockInventoryViews(shopId: string, options?: SellerInventoryOptions): ScenarioResult<MockInventoryView[]> {
  const scoped = mockInventoryViews.filter((view) => {
    if (view.shopId !== shopId) return false;
    if (options?.view === "available") return view.availableQuantity > 0;
    if (options?.view === "reserved") return view.reservedQuantity > 0;
    if (options?.view === "low_stock") return view.lowStock;
    return true;
  });
  return withScenario(scoped, { ...options, emptyData: [] });
}

/** First party never creates seller commission, balance, or payout records. */
export function getMockPayoutsForShop(shopId: string | null, options?: ScenarioOptions): ScenarioResult<MockPayout[]> {
  const scoped =
    !shopId || shopId === SELLER_FIRST_PARTY_SHOP_ID
      ? []
      : mockPayouts.filter((payout) => payout.shopId === shopId);
  return withScenario(scoped, { ...options, emptyData: [] });
}

export function getMockSettlementsForShop(
  shopId: string | null,
  options?: ScenarioOptions,
): ScenarioResult<MockSettlement[]> {
  const scoped =
    !shopId || shopId === SELLER_FIRST_PARTY_SHOP_ID
      ? []
      : mockSettlements.filter((settlement) => settlement.shopId === shopId);
  return withScenario(scoped, { ...options, emptyData: [] });
}

export function getMockCommissionSummaries(
  shopId: string | null,
  options?: ScenarioOptions,
): ScenarioResult<MockCommissionSummary[]> {
  const scoped =
    !shopId || shopId === SELLER_FIRST_PARTY_SHOP_ID
      ? []
      : mockCommissionSummaries.filter((summary) => summary.shopId === shopId);
  return withScenario(scoped, { ...options, emptyData: [] });
}

/** Composite read model for the money hub. It never computes a new financial value. */
export function getMockSellerMoneySummary(
  shopId: string | null,
  options?: ScenarioOptions,
): ScenarioResult<MockSellerMoneySummary> {
  if (!shopId || shopId === SELLER_FIRST_PARTY_SHOP_ID) {
    return withScenario(emptyMoneySummary(shopId ?? ""), {
      ...options,
      emptyData: emptyMoneySummary(shopId ?? ""),
    });
  }
  const settlements = mockSettlements.filter((settlement) => settlement.shopId === shopId);
  const commissionRows = mockCommissionSummaries.filter((summary) => summary.shopId === shopId);
  const settlement = settlements[0] ?? null;
  const summary: MockSellerMoneySummary = {
    shopId,
    periodLabel: settlement?.periodLabel ?? l("No period selected", "কোনো সময়কাল নির্বাচিত নয়"),
    settlement,
    commissionRows,
    eligibility:
      settlement?.eligibilityNote ??
      l("No settlement is available for this shop.", "এই দোকানের জন্য কোনো সেটেলমেন্ট নেই।"),
  };
  return withScenario(summary, { ...options, emptyData: emptyMoneySummary(shopId) });
}

/**
 * COD records stay CareU owned. Shop scope is derived from the linked shipment,
 * and a discrepancy remains an open review item rather than a seller debt.
 */
export function getMockCodViewsForShop(
  shopId: string | null,
  options?: ScenarioOptions,
): ScenarioResult<MockCodView[]> {
  const allowedShipmentIds = new Set(
    shopId ? mockShipments.filter((shipment) => shipment.shopId === shopId).map((shipment) => shipment.id) : [],
  );
  const scoped = mockCodViews.filter((view) => view.shipmentId && allowedShipmentIds.has(view.shipmentId));
  return withScenario(scoped, { ...options, emptyData: [] });
}
