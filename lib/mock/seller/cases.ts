/** Read only seller side support fixtures. No case is created or written here. */

import { l, withScenario, type ScenarioResult } from "../types";
import type {
  MockSellerCaseDetail,
  MockSellerCaseView,
  SellerCaseOptions,
} from "./types";

export const mockSellerCases: MockSellerCaseView[] = [
  {
    caseId: "case-seller-payment",
    reference: "SC-2001",
    shopId: "shop-urban",
    sellerPersonaIds: ["persona-seller-owner", "persona-seller-staff"],
    category: "payment",
    priority: "high",
    status: "in_progress",
    summary: "Dispute: eligible earnings for order CU-1003",
    createdAt: "2026-11-19T10:00:00Z",
    updatedAt: "2026-11-21T15:20:00Z",
    orderId: "order-1003",
    orderNumber: "CU-1003",
    shipmentId: "ship-5",
    dispute: {
      sellerExplanation: l(
        "The shipment shows out for delivery, so the seller expects this order to be reviewed for eligibility.",
        "চালানে ডেলিভারিতে আছে দেখানো হয়েছে, তাই বিক্রেতা এই অর্ডারের যোগ্যতা পর্যালোচনা করতে চান।",
      ),
      careuExplanation: l(
        "CareU is checking delivery confirmation and the unconfirmed return window before any eligibility view changes.",
        "যোগ্যতার কোনো ভিউ বদলানোর আগে কেয়ারইউ ডেলিভারি নিশ্চিতকরণ এবং অনিশ্চিত ফেরত সময়কাল যাচাই করছে।",
      ),
      impact: l(
        "This unresolved dispute blocks only Urban Thread's affected settlement view.",
        "এই অমীমাংসিত বিরোধ শুধু আরবান থ্রেডের সংশ্লিষ্ট সেটেলমেন্ট ভিউকে ব্লক করে।",
      ),
    },
  },
  {
    caseId: "case-seller-delivery",
    reference: "SC-2002",
    shopId: "shop-urban",
    sellerPersonaIds: ["persona-seller-owner", "persona-seller-staff"],
    category: "delivery",
    priority: "normal",
    status: "open",
    summary: "Delivery assignment question for CU-1003",
    createdAt: "2026-11-18T08:30:00Z",
    updatedAt: "2026-11-18T08:30:00Z",
    orderId: "order-1003",
    orderNumber: "CU-1003",
    shipmentId: "ship-5",
  },
  {
    caseId: "case-seller-return",
    reference: "SC-2003",
    shopId: "shop-homecraft",
    sellerPersonaIds: ["persona-seller-owner", "persona-seller-staff"],
    category: "returns",
    priority: "low",
    status: "resolved",
    summary: "Returned cookware set reviewed",
    createdAt: "2026-11-12T11:00:00Z",
    updatedAt: "2026-11-15T09:45:00Z",
    orderId: "order-1001",
    orderNumber: "CU-1001",
    shipmentId: "ship-2",
  },
  {
    caseId: "case-caru-support",
    reference: "SC-2004",
    shopId: "shop-caru",
    sellerPersonaIds: ["persona-careu-shop-staff"],
    category: "product",
    priority: "normal",
    status: "open",
    summary: "First party product listing question",
    createdAt: "2026-11-20T13:10:00Z",
    updatedAt: "2026-11-20T13:10:00Z",
    orderId: "order-1002",
    orderNumber: "CU-1002",
    shipmentId: "ship-3",
  },
];

export const mockSellerCaseEvents: Record<string, MockSellerCaseDetail["events"]> = {
  "case-seller-payment": [
    {
      eventId: "seller-event-1",
      caseId: "case-seller-payment",
      status: "open",
      at: "2026-11-19T10:00:00Z",
      note: l("Seller opened a dispute.", "বিক্রেতা একটি বিরোধ খুলেছেন।"),
    },
    {
      eventId: "seller-event-2",
      caseId: "case-seller-payment",
      status: "in_progress",
      at: "2026-11-21T15:20:00Z",
      note: l("CareU support is reviewing both explanations.", "কেয়ারইউ সাপোর্ট উভয় ব্যাখ্যা পর্যালোচনা করছে।"),
    },
  ],
  "case-seller-delivery": [
    {
      eventId: "seller-event-3",
      caseId: "case-seller-delivery",
      status: "open",
      at: "2026-11-18T08:30:00Z",
      note: l("Delivery assignment question received.", "ডেলিভারি অ্যাসাইনমেন্টের প্রশ্ন পাওয়া গেছে।"),
    },
  ],
  "case-seller-return": [
    {
      eventId: "seller-event-4",
      caseId: "case-seller-return",
      status: "open",
      at: "2026-11-12T11:00:00Z",
      note: l("Return question received.", "ফেরত সংক্রান্ত প্রশ্ন পাওয়া গেছে।"),
    },
    {
      eventId: "seller-event-5",
      caseId: "case-seller-return",
      status: "resolved",
      at: "2026-11-15T09:45:00Z",
      note: l("CareU support recorded a resolution.", "কেয়ারইউ সাপোর্ট একটি সমাধান রেকর্ড করেছে।"),
    },
  ],
  "case-caru-support": [
    {
      eventId: "seller-event-6",
      caseId: "case-caru-support",
      status: "open",
      at: "2026-11-20T13:10:00Z",
      note: l("First party listing question received.", "প্রথম পক্ষের লিস্টিংয়ের প্রশ্ন পাওয়া গেছে।"),
    },
  ],
};

function scopedCases(shopId: string | null, personaId: string | null | undefined): MockSellerCaseView[] {
  if (!shopId || !personaId) return [];
  return mockSellerCases
    .filter((item) => item.shopId === shopId && item.sellerPersonaIds.includes(personaId))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/** A case list is visible only inside the active persona's shop scope. */
export function getMockSellerCases(
  shopId: string | null,
  options?: SellerCaseOptions,
): ScenarioResult<MockSellerCaseView[]> {
  return withScenario(scopedCases(shopId, options?.personaId), { ...options, emptyData: [] });
}

/** A guessed case id from another shop or persona resolves to the not found view. */
export function getMockSellerCaseById(
  shopId: string | null,
  caseId: string,
  options?: SellerCaseOptions,
): ScenarioResult<MockSellerCaseDetail | null> {
  const target = scopedCases(shopId, options?.personaId).find((item) => item.caseId === caseId) ?? null;
  const detail: MockSellerCaseDetail | null = target
    ? {
        ...target,
        events: mockSellerCaseEvents[target.caseId] ?? [
          {
            eventId: `${target.caseId}-event-1`,
            caseId: target.caseId,
            status: "open",
            at: target.createdAt,
            note: l("Case received", "কেস পাওয়া গেছে"),
          },
        ],
      }
    : null;
  return withScenario(detail, { ...options, emptyData: null });
}
