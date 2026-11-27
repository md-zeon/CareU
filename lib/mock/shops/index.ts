import type { ScenarioOptions, ScenarioResult } from "../types";
import { findById, l, withScenario } from "../types";
import type { MockSellerApplication, MockSellerStaff, MockShop } from "./types";

export * from "./types";

export const mockShops: MockShop[] = [
  { id: "shop-caru", slug: "careu", name: l("CareU", "কেয়ারইউ"), type: "careu", status: "active", logo: "/products/product-1.svg", rating: 4.8 },
  { id: "shop-urban", slug: "urban-thread", name: l("Urban Thread", "আরবান থ্রেড"), type: "third_party", status: "active", logo: "/products/product-3.svg", rating: 4.4 },
  { id: "shop-homecraft", slug: "homecraft", name: l("HomeCraft", "হোমক্রাফট"), type: "third_party", status: "paused", logo: "/products/product-2.svg", rating: 4.5 },
];

export const mockSellerApplications: MockSellerApplication[] = [
  {
    id: "app-1",
    applicantPersonaId: "persona-seller-owner",
    type: "business",
    status: "approved",
    submittedAt: "2026-10-01T10:00:00Z",
    documentRefs: ["doc-trade-license", "doc-address-proof", "doc-authorized-nid"],
    reviewNotes: l("Approved after document check.", "ডকুমেন্ট যাচাইয়ের পর অনুমোদিত।"),
    profileFields: {
      fullName: "Rahim Uddin",
      phone: "01712345678",
      email: "rahim@urbanthread.example",
      businessName: "Urban Thread",
      tradeLicense: "TRAD-2026-1042",
      address: "Gulshan, Dhaka",
    },
    submissionHistory: [
      { status: "submitted", at: "2026-10-01T10:00:00Z" },
      { status: "approved", at: "2026-10-04T12:30:00Z", note: l("Documents verified.", "ডকুমেন্ট যাচাই করা হয়েছে।") },
    ],
  },
  {
    id: "app-2",
    applicantPersonaId: "persona-seller-staff",
    type: "individual",
    status: "submitted",
    submittedAt: "2026-11-10T09:00:00Z",
    documentRefs: ["doc-national-id", "doc-verified-phone", "doc-selfie"],
    reviewNotes: l("Waiting for review.", "পর্যালোচনার অপেক্ষায়।"),
    profileFields: {
      fullName: "Karim Sheikh",
      phone: "01812345679",
      email: "karim@example.com",
      address: "Mirpur, Dhaka",
    },
    submissionHistory: [{ status: "submitted", at: "2026-11-10T09:00:00Z" }],
  },
  {
    id: "app-3",
    applicantPersonaId: "persona-seller-owner",
    type: "individual",
    status: "rejected",
    submittedAt: "2026-09-18T08:45:00Z",
    documentRefs: ["doc-national-id", "doc-verified-phone"],
    rejectionReason: l(
      "The identity document was unreadable. Resubmit with a clear copy.",
      "পরিচয়পত্রের কপি পড়া যায়নি। স্পষ্ট কপি দিয়ে আবার জমা দিন।",
    ),
    profileFields: {
      fullName: "Rahim Uddin",
      phone: "01712345678",
      email: "rahim@urbanthread.example",
      address: "Gulshan, Dhaka",
    },
    submissionHistory: [
      { status: "submitted", at: "2026-09-18T08:45:00Z" },
      { status: "rejected", at: "2026-09-21T11:15:00Z", note: l("Unreadable identity document.", "পরিচয়পত্র পড়া যায়নি।") },
    ],
  },
  {
    id: "app-4",
    applicantPersonaId: "persona-seller-staff",
    type: "business",
    status: "needs_changes",
    submittedAt: "2026-11-02T14:10:00Z",
    documentRefs: ["doc-trade-license", "doc-authorized-nid"],
    reviewNotes: l("Add proof of business address before resubmitting.", "আবার জমা দেওয়ার আগে ব্যবসায়িক ঠিকানার প্রমাণ যোগ করুন।"),
    profileFields: {
      fullName: "Karim Sheikh",
      phone: "01812345679",
      email: "karim@example.com",
      businessName: "Sheikh Handicrafts",
      tradeLicense: "TRAD-2026-0881",
      address: "Mirpur, Dhaka",
    },
    submissionHistory: [
      { status: "submitted", at: "2026-11-02T14:10:00Z" },
      { status: "needs_changes", at: "2026-11-05T10:00:00Z", note: l("Address proof missing.", "ঠিকানার প্রমাণ নেই।") },
    ],
  },
];

export const mockSellerStaff: MockSellerStaff[] = [
  { id: "staff-1", shopId: "shop-urban", personaId: "persona-seller-owner", roleLabel: l("Owner", "মালিক"), status: "active" },
  { id: "staff-2", shopId: "shop-urban", personaId: "persona-seller-staff", roleLabel: l("Catalog manager", "ক্যাটালগ ম্যানেজার"), status: "active" },
];

type SellerApplicationOptions = ScenarioOptions & { personaId?: string };

export function getMockShops(options?: ScenarioOptions): ScenarioResult<MockShop[]> {
  return withScenario(mockShops, { ...options, emptyData: [] });
}

export function getMockSellerApplications(
  options?: SellerApplicationOptions,
): ScenarioResult<MockSellerApplication[]> {
  const { personaId, ...scenarioOptions } = options ?? {};
  const applications = personaId
    ? mockSellerApplications.filter((item) => item.applicantPersonaId === personaId)
    : mockSellerApplications;
  return withScenario(applications, { ...scenarioOptions, emptyData: [] });
}

export function getMockSellerApplicationById(
  id: string,
  options?: ScenarioOptions,
): ScenarioResult<MockSellerApplication | null> {
  return withScenario(findById(mockSellerApplications, id), { ...options, emptyData: null });
}

export function getMockSellerStaff(options?: ScenarioOptions): ScenarioResult<MockSellerStaff[]> {
  return withScenario(mockSellerStaff, { ...options, emptyData: [] });
}
