/** Mock moderation records. Ids deliberately reference the stable spec 0013 fixtures. */

import { l, type LocalizedText } from "../../../mock/types.ts";
import type {
  MockListingReview,
  MockReviewEvent,
  MockSellerApplicationReview,
  MockShopReview,
  MockTrustAction,
  MockTrustReview,
  ModerationDecision,
  ModerationEvidenceRef,
  ModerationFilterKey,
  ModerationReasonCode,
  ModerationStatus,
  ModerationSubjectKind,
} from "./types.ts";

type EventExtras = Partial<Pick<MockReviewEvent, "decision" | "reasonCode" | "note">>;

function event(
  reviewId: string,
  subjectKind: ModerationSubjectKind,
  subjectId: string,
  eventType: MockReviewEvent["eventType"],
  actorPersonaId: string,
  createdAtLabel: LocalizedText,
  extras: EventExtras = {},
): MockReviewEvent {
  return {
    id: `${reviewId}-evt-${eventType}`,
    reviewId,
    subjectKind,
    subjectId,
    eventType,
    actorPersonaId,
    createdAtLabel,
    ...extras,
  };
}

function evidence(id: string, en: string, bn: string): ModerationEvidenceRef {
  return { id, label: l(en, bn) };
}

type CommonInput = {
  id: string;
  subjectId: string;
  subjectKind: ModerationSubjectKind;
  subjectLabel: LocalizedText;
  subjectTypeLabel: LocalizedText;
  summary: LocalizedText;
  status: ModerationStatus;
  risk?: "high" | "standard";
  filterKey: ModerationFilterKey;
  submittedAtLabel?: LocalizedText;
  documentRefs?: ModerationEvidenceRef[];
  mediaRefs?: ModerationEvidenceRef[];
  flagCount?: number;
  resubmissionCount?: number;
  decision?: ModerationDecision;
  reasonCode?: ModerationReasonCode;
  note?: string;
  reviewerPersonaId?: string;
  decidedAtLabel?: LocalizedText;
  history?: MockReviewEvent[];
};

function common(input: CommonInput) {
  return {
    id: input.id,
    subjectId: input.subjectId,
    subjectKind: input.subjectKind,
    subjectLabel: input.subjectLabel,
    subjectTypeLabel: input.subjectTypeLabel,
    summary: input.summary,
    status: input.status,
    risk: input.risk ?? "standard",
    filterKey: input.filterKey,
    submittedAtLabel: input.submittedAtLabel ?? l("Nov 24, 10:15", "২৪ নভেম্বর, ১০:১৫"),
    documentRefs: input.documentRefs ?? [],
    mediaRefs: input.mediaRefs ?? [],
    flagCount: input.flagCount ?? 0,
    resubmissionCount: input.resubmissionCount ?? 0,
    decision: input.decision,
    reasonCode: input.reasonCode,
    note: input.note,
    reviewerPersonaId: input.reviewerPersonaId,
    decidedAtLabel: input.decidedAtLabel,
    history: input.history ?? [
      event(input.id, input.subjectKind, input.subjectId, "created", "persona-seller-owner", l("Nov 24, 10:15", "২৪ নভেম্বর, ১০:১৫")),
    ],
  };
}

function application(input: CommonInput): MockSellerApplicationReview {
  return { kind: "applications", ...common(input) };
}

function shop(input: CommonInput & { listingVisibilityLabel: LocalizedText }): MockShopReview {
  return { kind: "shops", ...common(input), listingVisibilityLabel: input.listingVisibilityLabel };
}

function listing(input: CommonInput & { shopId: string }): MockListingReview {
  return { kind: "listings", ...common(input), shopId: input.shopId };
}

function trust(input: CommonInput): MockTrustReview {
  return { kind: "trust", ...common(input) };
}

const individualDocs = [
  evidence("doc-nid", "National ID copy", "জাতীয় পরিচয়পত্রের কপি"),
  evidence("doc-phone", "Verified phone", "যাচাইকৃত ফোন"),
  evidence("doc-selfie", "Selfie or profile photo", "সেলফি বা প্রোফাইল ছবি"),
];

const businessDocs = [
  evidence("doc-trade", "Trade licence", "বাণিজ্যিক লাইসেন্স"),
  evidence("doc-address", "Business address proof", "ব্যবসায়িক ঠিকানার প্রমাণ"),
  evidence("doc-owner-nid", "Authorised person national ID", "কর্তৃপক্ষের জাতীয় পরিচয়পত্র"),
];

const listingMedia = [
  evidence("media-main", "Primary product image", "প্রধান পণ্য ছবি"),
  evidence("media-detail", "Detail image", "বিস্তারিত ছবি"),
];

const visible = l("Listings visible", "লিস্টিং দৃশ্যমান");
const hidden = l("Listings hidden from storefront", "লিস্টিং স্টোরফ্রন্টে লুকানো");

const seededApplications: MockSellerApplicationReview[] = [
  application({
    id: "review-app-1",
    subjectId: "app-1",
    subjectKind: "application",
    subjectLabel: l("Rin Analog Collection", "রিন অ্যানালগ কালেকশন"),
    subjectTypeLabel: l("Business applicant", "ব্যবসায়িক আবেদনকারী"),
    summary: l("Business seller with trade documents submitted for review.", "বাণিজ্যিক নথিসহ ব্যবসায়িক বিক্রেতার আবেদন পর্যালোচনার অপেক্ষায়।"),
    status: "pending",
    risk: "high",
    filterKey: "documents",
    documentRefs: businessDocs,
  }),
  application({
    id: "review-app-2",
    subjectId: "app-2",
    subjectKind: "application",
    subjectLabel: l("Tasnim Handicrafts", "তাসনিম হস্তশিল্প"),
    subjectTypeLabel: l("Individual applicant", "ব্যক্তিগত আবেদনকারী"),
    summary: l("Individual seller with verified phone and identity evidence.", "যাচাইকৃত ফোন ও পরিচয় প্রমাণসহ ব্যক্তিগত বিক্রেতা।"),
    status: "pending",
    filterKey: "identity",
    documentRefs: individualDocs,
  }),
  application({
    id: "review-app-3",
    subjectId: "app-3",
    subjectKind: "application",
    subjectLabel: l("Green Valley Foods", "গ্রিন ভ্যালি ফুডস"),
    subjectTypeLabel: l("Business applicant", "ব্যবসায়িক আবেদনকারী"),
    summary: l("Application approved after document review.", "নথি পর্যালোচনার পর আবেদন অনুমোদিত।"),
    status: "approved",
    filterKey: "routine",
    documentRefs: businessDocs,
    decision: "approve",
    reviewerPersonaId: "persona-platform-admin",
    decidedAtLabel: l("Nov 25, 14:20", "২৫ নভেম্বর, ১৪:২০"),
    history: [
      event("review-app-3", "application", "app-3", "created", "persona-seller-owner", l("Nov 23, 09:10", "২৩ নভেম্বর, ০৯:১০")),
      event("review-app-3", "application", "app-3", "decision", "persona-platform-admin", l("Nov 25, 14:20", "২৫ নভেম্বর, ১৪:২০"), { decision: "approve" }),
    ],
  }),
  application({
    id: "review-app-4",
    subjectId: "app-4",
    subjectKind: "application",
    subjectLabel: l("Swift Gadget House", "সুইফট গ্যাজেট হাউস"),
    subjectTypeLabel: l("Business applicant", "ব্যবসায়িক আবেদনকারী"),
    summary: l("Rejected for unreadable identity evidence; resubmission is available.", "অস্পষ্ট পরিচয় প্রমাণের কারণে প্রত্যাখ্যাত; পুনরায় জমা দেওয়া যাবে।"),
    status: "rejected",
    risk: "high",
    filterKey: "identity",
    documentRefs: businessDocs,
    resubmissionCount: 1,
    decision: "reject",
    reasonCode: "identity_mismatch",
    note: "Identity evidence could not be verified in this review round.",
    reviewerPersonaId: "persona-platform-admin",
    decidedAtLabel: l("Nov 26, 11:05", "২৬ নভেম্বর, ১১:০৫"),
    history: [
      event("review-app-4", "application", "app-4", "created", "persona-seller-staff", l("Nov 21, 16:40", "২১ নভেম্বর, ১৬:৪০")),
      event("review-app-4", "application", "app-4", "decision", "persona-platform-admin", l("Nov 26, 11:05", "২৬ নভেম্বর, ১১:০৫"), {
        decision: "reject",
        reasonCode: "identity_mismatch",
        note: "Identity evidence could not be verified in this review round.",
      }),
    ],
  }),
];

const extraApplicationSeed: Array<{
  id: string;
  status: ModerationStatus;
  filterKey: ModerationFilterKey;
  risk?: "high" | "standard";
  resubmissionCount?: number;
  decision?: ModerationDecision;
  reasonCode?: ModerationReasonCode;
}> = [
  { id: "app-5", status: "pending", filterKey: "routine" },
  { id: "app-6", status: "pending", filterKey: "documents", risk: "high" },
  { id: "app-7", status: "approved", filterKey: "routine", decision: "approve" },
  { id: "app-8", status: "rejected", filterKey: "report", decision: "reject", reasonCode: "policy_risk" },
  { id: "app-9", status: "pending", filterKey: "identity" },
  { id: "app-10", status: "approved", filterKey: "routine", decision: "approve" },
  { id: "app-11", status: "pending", filterKey: "documents" },
  { id: "app-12", status: "rejected", filterKey: "identity", decision: "reject", reasonCode: "identity_mismatch", resubmissionCount: 2 },
  { id: "app-13", status: "pending", filterKey: "routine" },
  { id: "app-14", status: "pending", filterKey: "documents", risk: "high" },
];

for (const seed of extraApplicationSeed) {
  seededApplications.push(
    application({
      id: `review-${seed.id}`,
      subjectId: seed.id,
      subjectKind: "application",
      subjectLabel: l(`Seller application ${seed.id.replace("app-", "")}`, `বিক্রেতা আবেদন ${seed.id.replace("app-", "")}`),
      subjectTypeLabel: l("Individual applicant", "ব্যক্তিগত আবেদনকারী"),
      summary: l("Mock seller application queued for prototype review.", "প্রোটোটাইপ পর্যালোচনার জন্য নকল বিক্রেতা আবেদন।"),
      status: seed.status,
      risk: seed.risk,
      filterKey: seed.filterKey,
      documentRefs: individualDocs,
      resubmissionCount: seed.resubmissionCount,
      decision: seed.decision,
      reasonCode: seed.reasonCode,
    }),
  );
}

const seededShops: MockShopReview[] = [
  shop({
    id: "review-shop-caru",
    subjectId: "shop-caru",
    subjectKind: "shop",
    subjectLabel: l("CareU first-party store", "কেয়ারইউ প্রথম পক্ষের দোকান"),
    subjectTypeLabel: l("First-party shop", "প্রথম পক্ষের দোকান"),
    summary: l("CareU operated inventory shop. Commission and payout rules never apply here.", "কেয়ারইউ পরিচালিত ইনভেন্টরি দোকান। এখানে কমিশন বা পেমেন্ট নীতি প্রযোজ্য নয়।"),
    status: "active",
    filterKey: "routine",
    listingVisibilityLabel: visible,
  }),
  shop({
    id: "review-shop-urban",
    subjectId: "shop-urban",
    subjectKind: "shop",
    subjectLabel: l("Urban Thread", "আরবান থ্রেড"),
    subjectTypeLabel: l("Third-party shop", "তৃতীয় পক্ষের দোকান"),
    summary: l("Active seller shop with pending catalogue checks.", "সক্রিয় বিক্রেতা দোকান, ক্যাটালগ যাচাই অপেক্ষমাণ।"),
    status: "active",
    filterKey: "quality",
    listingVisibilityLabel: visible,
  }),
  shop({
    id: "review-shop-homecraft",
    subjectId: "shop-homecraft",
    subjectKind: "shop",
    subjectLabel: l("Homecraft Bangladesh", "হোমক্রাফট বাংলাদেশ"),
    subjectTypeLabel: l("Third-party shop", "তৃতীয় পক্ষের দোকান"),
    summary: l("Shop paused after a documented review request.", "নথিভুক্ত পর্যালোচনা অনুরোধের পর দোকান থামানো হয়েছে।"),
    status: "paused",
    risk: "high",
    filterKey: "report",
    listingVisibilityLabel: hidden,
    decision: "pause",
    reasonCode: "shop_review",
    reviewerPersonaId: "persona-platform-admin",
    decidedAtLabel: l("Nov 26, 09:45", "২৬ নভেম্বর, ০৯:৪৫"),
  }),
];

const extraShopSeed: Array<{
  id: string;
  status: ModerationStatus;
  filterKey: ModerationFilterKey;
  decision?: ModerationDecision;
}> = [
  { id: "shop-4", status: "active", filterKey: "routine" },
  { id: "shop-5", status: "suspended", filterKey: "report", decision: "suspend" },
  { id: "shop-6", status: "active", filterKey: "routine" },
  { id: "shop-7", status: "paused", filterKey: "report", decision: "pause" },
  { id: "shop-8", status: "active", filterKey: "routine" },
  { id: "shop-9", status: "suspended", filterKey: "report", decision: "suspend" },
  { id: "shop-10", status: "active", filterKey: "routine" },
  { id: "shop-11", status: "active", filterKey: "quality" },
  { id: "shop-12", status: "paused", filterKey: "report", decision: "pause" },
];

for (const seed of extraShopSeed) {
  seededShops.push(
    shop({
      id: `review-${seed.id}`,
      subjectId: seed.id,
      subjectKind: "shop",
      subjectLabel: l(`Mock shop ${seed.id.replace("shop-", "")}`, `নকল দোকান ${seed.id.replace("shop-", "")}`),
      subjectTypeLabel: l("Third-party shop", "তৃতীয় পক্ষের দোকান"),
      summary: l("Mock shop status record for prototype review.", "প্রোটোটাইপ পর্যালোচনার জন্য নকল দোকান অবস্থা।"),
      status: seed.status,
      filterKey: seed.filterKey,
      listingVisibilityLabel: seed.status === "active" ? visible : hidden,
      decision: seed.decision,
    }),
  );
}

const seededListings: MockListingReview[] = [
  listing({
    id: "review-list-shirt-urban",
    subjectId: "list-shirt-urban",
    shopId: "shop-urban",
    subjectKind: "listing",
    subjectLabel: l("Premium Cotton Tee", "প্রিমিয়াম কটন টি"),
    subjectTypeLabel: l("Variant listing", "ভেরিয়েন্ট লিস্টিং"),
    summary: l("Simple apparel listing awaiting catalogue review.", "ক্যাটালগ পর্যালোচনার অপেক্ষায় সাধারণ পোশাক লিস্টিং।"),
    status: "pending",
    risk: "high",
    filterKey: "quality",
    mediaRefs: listingMedia,
    flagCount: 2,
  }),
  listing({
    id: "review-list-shirt-urban-l",
    subjectId: "list-shirt-urban-l",
    shopId: "shop-urban",
    subjectKind: "listing",
    subjectLabel: l("Premium Cotton Tee Large", "প্রিমিয়াম কটন টি.large"),
    subjectTypeLabel: l("Listing variant", "লিস্টিং ভেরিয়েন্ট"),
    summary: l("Variant listing approved for storefront display.", "স্টোরফ্রন্টে দেখানোর জন্য ভেরিয়েন্ট লিস্টিং অনুমোদিত।"),
    status: "approved",
    filterKey: "routine",
    mediaRefs: listingMedia,
    decision: "approve",
    reviewerPersonaId: "persona-platform-catalog",
    decidedAtLabel: l("Nov 25, 16:30", "২৫ নভেম্বর, ১৬:৩০"),
  }),
  listing({
    id: "review-list-shirt-urban-rejected",
    subjectId: "list-shirt-urban-rejected",
    shopId: "shop-urban",
    subjectKind: "listing",
    subjectLabel: l("Cotton Tee Correction", "কটন টি সংশোধন"),
    subjectTypeLabel: l("Listing correction", "লিস্টিং সংশোধন"),
    summary: l("Rejected listing with a reason and correction history.", "কারণ ও সংশোধন ইতিহাসসহ প্রত্যাখ্যাত লিস্টিং।"),
    status: "rejected",
    filterKey: "quality",
    mediaRefs: listingMedia,
    decision: "reject",
    reasonCode: "quality_issue",
    note: "Product claims need correction before resubmission.",
    reviewerPersonaId: "persona-platform-catalog",
    decidedAtLabel: l("Nov 24, 12:10", "২৪ নভেম্বর, ১২:১০"),
  }),
  listing({
    id: "review-list-cookware-home",
    subjectId: "list-cookware-home",
    shopId: "shop-homecraft",
    subjectKind: "listing",
    subjectLabel: l("Stainless Cookware Set", "স্টেইনলেস কুকওয়ার সেট"),
    subjectTypeLabel: l("Simple listing", "সাধারণ লিস্টিং"),
    summary: l("Home and kitchen listing pending review.", "পর্যালোচনার অপেক্ষায় গৃহ ও রান্নাঘর লিস্টিং।"),
    status: "pending",
    filterKey: "routine",
    mediaRefs: listingMedia,
  }),
  listing({
    id: "review-list-cookware-home-pending",
    subjectId: "list-cookware-home-pending",
    shopId: "shop-homecraft",
    subjectKind: "listing",
    subjectLabel: l("Ceramic Cookware Set", "সিরামিক কুকওয়ার সেট"),
    subjectTypeLabel: l("Simple listing", "সাধারণ লিস্টিং"),
    summary: l("Resubmitted listing waiting for another review.", "পুনরায় জমা দেওয়া লিস্টিং নতুন পর্যালোচনার অপেক্ষায়।"),
    status: "changes_requested",
    filterKey: "quality",
    mediaRefs: listingMedia,
    resubmissionCount: 1,
  }),
  listing({
    id: "review-list-vivo-y28-caru",
    subjectId: "list-vivo-y28-caru",
    shopId: "shop-caru",
    subjectKind: "listing",
    subjectLabel: l("Vivo Y28", "ভিভো ওয়াই২৮"),
    subjectTypeLabel: l("First-party listing", "প্রথম পক্ষের লিস্টিং"),
    summary: l("CareU first-party catalogue listing.", "কেয়ারইউ প্রথম পক্ষের ক্যাটালগ লিস্টিং।"),
    status: "approved",
    filterKey: "routine",
    mediaRefs: listingMedia,
    decision: "approve",
    reviewerPersonaId: "persona-platform-catalog",
    decidedAtLabel: l("Nov 22, 13:40", "২২ নভেম্বর, ১৩:৪০"),
  }),
];

const extraListingSeed: Array<{
  id: string;
  status: ModerationStatus;
  filterKey: ModerationFilterKey;
  flagCount?: number;
  decision?: ModerationDecision;
  reasonCode?: ModerationReasonCode;
}> = [
  { id: "list-7", status: "pending", filterKey: "quality", flagCount: 3 },
  { id: "list-8", status: "approved", filterKey: "routine", decision: "approve" },
  { id: "list-9", status: "rejected", filterKey: "quality", decision: "reject", reasonCode: "quality_issue" },
  { id: "list-10", status: "pending", filterKey: "report", flagCount: 1 },
  { id: "list-11", status: "changes_requested", filterKey: "quality" },
  { id: "list-12", status: "approved", filterKey: "routine", decision: "approve" },
  { id: "list-13", status: "pending", filterKey: "routine" },
  { id: "list-14", status: "pending", filterKey: "report", flagCount: 4 },
];

for (const seed of extraListingSeed) {
  seededListings.push(
    listing({
      id: `review-${seed.id}`,
      subjectId: seed.id,
      shopId: "shop-urban",
      subjectKind: "listing",
      subjectLabel: l(`Mock listing ${seed.id.replace("list-", "")}`, `নকল লিস্টিং ${seed.id.replace("list-", "")}`),
      subjectTypeLabel: l("Simple listing", "সাধারণ লিস্টিং"),
      summary: l("Mock listing record queued for prototype review.", "প্রোটোটাইপ পর্যালোচনার জন্য নকল লিস্টিং রেকর্ড।"),
      status: seed.status,
      filterKey: seed.filterKey,
      mediaRefs: listingMedia,
      flagCount: seed.flagCount,
      decision: seed.decision,
      reasonCode: seed.reasonCode,
    }),
  );
}

const seededTrust: MockTrustReview[] = [
  trust({
    id: "trust-shop-urban",
    subjectId: "shop-urban",
    subjectKind: "shop",
    subjectLabel: l("Urban Thread", "আরবান থ্রেড"),
    subjectTypeLabel: l("Shop trust state", "দোকানের বিশ্বাস অবস্থা"),
    summary: l("Third-party shop eligible for a mock trust review.", "নকল বিশ্বাস পর্যালোচনার উপযোগী তৃতীয় পক্ষের দোকান।"),
    status: "not_trusted",
    filterKey: "routine",
    documentRefs: businessDocs,
  }),
  trust({
    id: "trust-shop-homecraft",
    subjectId: "shop-homecraft",
    subjectKind: "shop",
    subjectLabel: l("Homecraft Bangladesh", "হোমক্রাফট বাংলাদেশ"),
    subjectTypeLabel: l("Shop trust state", "দোকানের বিশ্বাস অবস্থা"),
    summary: l("Shop currently marked trusted in the mock store.", "নকল স্টোরে দোকানটি বর্তমানে বিশ্বস্ত হিসেবে চিহ্নিত।"),
    status: "trusted",
    filterKey: "routine",
    documentRefs: businessDocs,
    decision: "grant_trust",
    reviewerPersonaId: "persona-platform-admin",
    decidedAtLabel: l("Nov 23, 15:25", "২৩ নভেম্বর, ১৫:২৫"),
  }),
  trust({
    id: "trust-list-shirt-urban",
    subjectId: "list-shirt-urban",
    subjectKind: "listing",
    subjectLabel: l("Premium Cotton Tee", "প্রিমিয়াম কটন টি"),
    subjectTypeLabel: l("Listing report", "লিস্টিং রিপোর্ট"),
    summary: l("Listing report history shown as read only to support.", "লিস্টিং রিপোর্ট ইতিহাস সাপোর্টের জন্য শুধু পড়ার উপযোগী।"),
    status: "flagged",
    risk: "high",
    filterKey: "report",
    mediaRefs: listingMedia,
    flagCount: 2,
    decision: "flag",
    reasonCode: "customer_report",
    reviewerPersonaId: "persona-platform-admin",
    decidedAtLabel: l("Nov 26, 08:50", "২৬ নভেম্বর, ০৮:৫০"),
  }),
];

const extraTrustSeed: Array<{
  id: string;
  status: ModerationStatus;
  filterKey: ModerationFilterKey;
  decision?: ModerationDecision;
  reasonCode?: ModerationReasonCode;
}> = [
  { id: "trust-4", status: "not_trusted", filterKey: "routine" },
  { id: "trust-5", status: "trusted", filterKey: "routine", decision: "grant_trust" },
  { id: "trust-6", status: "flagged", filterKey: "report", decision: "flag", reasonCode: "customer_report" },
  { id: "trust-7", status: "removed", filterKey: "report", decision: "remove", reasonCode: "policy_risk" },
  { id: "trust-8", status: "not_trusted", filterKey: "identity" },
  { id: "trust-9", status: "trusted", filterKey: "routine", decision: "grant_trust" },
  { id: "trust-10", status: "flagged", filterKey: "report", decision: "flag", reasonCode: "customer_report" },
  { id: "trust-11", status: "not_trusted", filterKey: "routine" },
  { id: "trust-12", status: "trusted", filterKey: "routine", decision: "grant_trust" },
];

for (const seed of extraTrustSeed) {
  seededTrust.push(
    trust({
      id: `review-${seed.id}`,
      subjectId: seed.id,
      subjectKind: "seller",
      subjectLabel: l(`Mock seller ${seed.id.replace("trust-", "")}`, `নকল বিক্রেতা ${seed.id.replace("trust-", "")}`),
      subjectTypeLabel: l("Seller trust state", "বিক্রেতার বিশ্বাস অবস্থা"),
      summary: l("Mock trust record for prototype review.", "প্রোটোটাইপ পর্যালোচনার জন্য নকল বিশ্বাস রেকর্ড।"),
      status: seed.status,
      filterKey: seed.filterKey,
      documentRefs: individualDocs,
      decision: seed.decision,
      reasonCode: seed.reasonCode,
    }),
  );
}

export function moderationFixtureRecords(): {
  applications: MockSellerApplicationReview[];
  shops: MockShopReview[];
  listings: MockListingReview[];
  trust: MockTrustReview[];
} {
  return {
    applications: seededApplications.map((record) => ({ ...record, history: [...record.history] })),
    shops: seededShops.map((record) => ({ ...record, history: [...record.history] })),
    listings: seededListings.map((record) => ({ ...record, history: [...record.history] })),
    trust: seededTrust.map((record) => ({ ...record, history: [...record.history] })),
  };
}

export const seededTrustActions: MockTrustAction[] = [
  {
    id: "trust-action-seed-1",
    subjectKind: "shop",
    subjectId: "shop-homecraft",
    action: "grant_trust",
    reasonCode: "seller_request",
    reviewerPersonaId: "persona-platform-admin",
    createdAtLabel: l("Nov 23, 15:25", "২৩ নভেম্বর, ১৫:২৫"),
    evidenceRefs: businessDocs,
  },
  {
    id: "trust-action-seed-2",
    subjectKind: "listing",
    subjectId: "list-shirt-urban",
    action: "flag",
    reasonCode: "customer_report",
    reviewerPersonaId: "persona-platform-admin",
    createdAtLabel: l("Nov 26, 08:50", "২৬ নভেম্বর, ০৮:৫০"),
    evidenceRefs: listingMedia,
  },
];

export function moderationFixtureTrustActions(): MockTrustAction[] {
  return seededTrustActions.map((action) => ({ ...action }));
}
