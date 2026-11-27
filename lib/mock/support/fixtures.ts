/** Fixtures for the public help and policy pages plus seeded mock cases. */

import { l } from "../types";
import { ACCOUNT_CUSTOMER_ID, OTHER_CUSTOMER_ID } from "../account/types";
import type {
  HelpArticle,
  HelpCategory,
  PolicyPage,
  SupportCaseStatusEvent,
  SupportCaseView,
} from "./types";

export const mockHelpCategories: HelpCategory[] = [
  {
    categoryId: "cat-delivery",
    label: l("Delivery and tracking", "ডেলিভারি ও ট্র্যাকিং"),
    description: l("Follow a shipment and understand delivery updates.", "চালান অনুসরণ এবং ডেলিভারি আপডেট বুঝুন।"),
    sortOrder: 1,
    articleCount: 0,
  },
  {
    categoryId: "cat-returns",
    label: l("Returns and refunds", "রিটার্ন ও রিফান্ড"),
    description: l("What the platform supports when something needs to go back.", "কিছু ফেরত দেওয়ার প্রয়োজন হলে প্ল্যাটফর্ম কী সমর্থন করে।"),
    sortOrder: 2,
    articleCount: 0,
  },
  {
    categoryId: "cat-payments",
    label: l("Payments and COD", "পেমেন্ট ও ক্যাশ অন ডেলিভারি"),
    description: l("Online payments, cash on delivery and proof of payment.", "অনলাইন পেমেন্ট, ক্যাশ অন ডেলিভারি এবং পেমেন্টের প্রমাণ।"),
    sortOrder: 3,
    articleCount: 0,
  },
  {
    categoryId: "cat-account",
    label: l("Account and privacy", "অ্যাকাউন্ট ও গোপনীয়তা"),
    description: l("Your details, saved addresses and how info is handled.", "আপনার তথ্য, সংরক্ষিত ঠিকানা এবং তথ্যের ব্যবহার।"),
    sortOrder: 4,
    articleCount: 0,
  },
];

export const mockHelpArticles: HelpArticle[] = [
  {
    articleId: "art-track-shipment",
    slug: "track-a-shipment",
    categoryId: "cat-delivery",
    title: l("Track a shipment", "একটি চালান ট্র্যাক করুন"),
    summary: l("Find the latest status event for a shipment from your order.", "আপনার অর্ডারের চালানের সর্বশেষ অবস্থা দেখুন।"),
    body: [
      l("Open your order history and choose the order you want to review.", "আপনার অর্ডার ইতিহাস খুলে যে অর্ডারটি দেখতে চান তা বাছুন।"),
      l("Each shop sends its own shipment. Use the shipment card to open its status timeline.", "প্রতিটি দোকান আলাদা চালান পাঠায়। সময়রেখা দেখতে চালান কার্ড ব্যবহার করুন।"),
      l("If a delivery exception is recorded, use the help link on the alert to open a case.", "ডেলিভারি সমস্যা রেকর্ড হলে, সতর্কতার সাহায্য লিংক থেকে কেস খুলুন।"),
    ],
    tags: [l("delivery", "ডেলিভারি"), l("tracking", "ট্র্যাকিং"), l("shipment", "চালান")],
    updatedLabel: l("Updated recently", "সম্প্রতি হালনাগাদ"),
    popular: true,
  },
  {
    articleId: "art-delivery-exception",
    slug: "delivery-exception-help",
    categoryId: "cat-delivery",
    title: l("When a delivery has an exception", "ডেলিভারিতে সমস্যা হলে"),
    summary: l("What to do when a shipment cannot be completed as planned.", "চালানটি পরিকল্পিতভাবে সম্পন্ন না হলে করণীয়।"),
    body: [
      l("An exception means the delivery was not completed. The recorded timeline shows the last known state.", "সমস্যা মানে ডেলিভারি সম্পন্ন হয়নি। রেকর্ড করা সময়রেখায় সর্বশেষ অবস্থা দেখা যায়।"),
      l("Signed in customers can open a case with the shipment already attached.", "সাইন ইন করা ক্রেতারা চালানটি যুক্ত করে কেস খুলতে পারেন।"),
    ],
    tags: [l("delivery", "ডেলিভারি"), l("exception", "সমস্যা")],
    updatedLabel: l("Updated recently", "সম্প্রতি হালনাগাদ"),
    popular: true,
  },
  {
    articleId: "art-delivery-charge",
    slug: "delivery-charge-basics",
    categoryId: "cat-delivery",
    title: l("How delivery charges are shown", "ডেলিভারি খরচ কীভাবে দেখানো হয়"),
    summary: l("Charges are recorded per shipment and shown before you confirm an order.", "খরচ প্রতি চালানে রেকর্ড হয় এবং অর্ডার নিশ্চিত করার আগে দেখানো হয়।"),
    body: [
      l("A checkout may span several shops, so each shop has its own shipment and recorded charge.", "একটি চেকআউটে একাধিক দোকান থাকতে পারে, তাই প্রতিটি দোকানের আলাদা চালান ও খরচ থাকে।"),
      l("Charge rules remain configurable. Any value not yet approved is shown as pending, never as a guess.", "খরচের নিয়ম পরিবর্তনযোগ্য। যে মান এখনো অনুমোদিত নয় তা অনুমান না করে বাকি হিসেবে দেখানো হয়।"),
    ],
    tags: [l("delivery", "ডেলিভারি"), l("charges", "খরচ")],
    updatedLabel: l("Updated recently", "সম্প্রতি হালনাগাদ"),
    popular: false,
  },
  {
    articleId: "art-start-return",
    slug: "start-a-return-request",
    categoryId: "cat-returns",
    title: l("Start a return request", "রিটার্ন অনুরোধ শুরু করুন"),
    summary: l("How to tell support which item you want reviewed for a return.", "কোন পণ্যটি রিটার্নের জন্য পর্যালোচনা চান তা সাপোর্টকে কীভাবে জানাবেন।"),
    body: [
      l("Open the order, note the shipment that contains the item, then open support with that context attached.", "অর্ডার খুলুন, পণ্যটির চালান নোট করুন, তারপর সেই তথ্য যুক্ত করে সাপোর্ট খুলুন।"),
      l("Describe the issue clearly. Return eligibility and deadlines are shown as pending until they are confirmed.", "সমস্যাটি স্পষ্টভাবে বর্ণনা করুন। রিটার্নের যোগ্যতা ও সময়সীমা নিশ্চিত না হওয়া পর্যন্ত বাকি হিসেবে দেখানো হয়।"),
    ],
    tags: [l("returns", "রিটার্ন"), l("refund", "রিফান্ড")],
    updatedLabel: l("Updated recently", "সম্প্রতি হালনাগাদ"),
    popular: true,
  },
  {
    articleId: "art-refund-status",
    slug: "refund-status-basics",
    categoryId: "cat-returns",
    title: l("Understand refund status", "রিফান্ডের অবস্থা বুঝুন"),
    summary: l("Refunds are reviewed by an administrator and recorded with a reason.", "রিফান্ড অ্যাডমিন দ্বারা পর্যালোচিত হয় এবং কারণসহ রেকর্ড করা হয়।"),
    body: [
      l("A refund is not applied automatically from a case. It follows a separate, reasoned review.", "কেস থেকে সরাসরি রিফান্ড হয় না। এটি আলাদা, কারণসহ পর্যালোচনার পরে হয়।"),
      l("Refund timing and limits remain pending policy values in this prototype.", "এই প্রোটোটাইপে রিফান্ডের সময় ও সীমা এখনো নিশ্চিত নীতি মান নয়।"),
    ],
    tags: [l("refund", "রিফান্ড"), l("payments", "পেমেন্ট")],
    updatedLabel: l("Updated recently", "সম্প্রতি হালনাগাদ"),
    popular: false,
  },
  {
    articleId: "art-online-payment",
    slug: "online-payment-basics",
    categoryId: "cat-payments",
    title: l("Online payment basics", "অনলাইন পেমেন্টের মূল তথ্য"),
    summary: l("Only a verified server callback can settle an online payment.", "কেবল যাচাইকৃত সার্ভার কলব্যাক দ্বারা অনলাইন পেমেন্ট নিষ্পত্তি হয়।"),
    body: [
      l("A browser returning from a gateway is a redirect, not proof that payment completed.", "গেটওয়ে থেকে ব্রাউজার ফিরে আসা মানে পেমেন্ট সম্পন্ন হয়েছে এমন প্রমাণ নয়।"),
      l("Delayed or duplicate notifications are reconciled before an order is finalised.", "বিলম্বিত বা দুবার আসা বিজ্ঞপ্তি অর্ডার চূড়ান্ত করার আগে মেলানো হয়।"),
    ],
    tags: [l("payment", "পেমেন্ট"), l("online", "অনলাইন")],
    updatedLabel: l("Updated recently", "সম্প্রতি হালনাগাদ"),
    popular: false,
  },
  {
    articleId: "art-cod-basics",
    slug: "cash-on-delivery-basics",
    categoryId: "cat-payments",
    title: l("Cash on delivery basics", "ক্যাশ অন ডেলিভারির মূল তথ্য"),
    summary: l("CareU coordinates the full COD collection and reconciliation workflow.", "ক্যাশ অন ডেলিভারির পুরো সংগ্রহ ও মেলানোর কাজ কেয়ারইউ সমন্বয় করে।"),
    body: [
      l("Sellers never collect COD cash or coordinate remittances themselves.", "বিক্রেতারা কখনো নগদ সংগ্রহ বা রেমিটেন্স সমন্বয় করেন না।"),
      l("A shortage stays an open reconciliation item until an evidenced, reasoned adjustment is recorded.", "ঘাটতি তখনই বন্ধ হয় যখন প্রমাণ ও কারণসহ সমন্বয় রেকর্ড করা হয়।"),
    ],
    tags: [l("cod", "ক্যাশ অন ডেলিভারি"), l("payment", "পেমেন্ট")],
    updatedLabel: l("Updated recently", "সম্প্রতি হালনাগাদ"),
    popular: true,
  },
  {
    articleId: "art-account-details",
    slug: "manage-account-details",
    categoryId: "cat-account",
    title: l("Manage account details", "অ্যাকাউন্টের তথ্য ব্যবস্থাপনা"),
    summary: l("Update your mock profile and saved delivery addresses in one place.", "এক জায়গায় আপনার মক প্রোফাইল ও সংরক্ষিত ঠিকানা হালনাগাদ করুন।"),
    body: [
      l("Your saved addresses help checkout prefill a delivery destination.", "আপনার সংরক্ষিত ঠিকানা চেকআউটে ডেলিভারি গন্তব্য পূরণ করতে সাহায্য করে।"),
      l("In this prototype edits stay in the browser only.", "এই প্রোটোটাইপে সম্পাদনা কেবল ব্রাউজারেই থাকে।"),
    ],
    tags: [l("account", "অ্যাকাউন্ট"), l("address", "ঠিকানা")],
    updatedLabel: l("Updated recently", "সম্প্রতি হালনাগাদ"),
    popular: false,
  },
];

export const mockPolicyPages: PolicyPage[] = [
  {
    slug: "returns",
    kind: "returns",
    title: l("Returns policy", "রিটার্ন নীতি"),
    updatedLabel: l("Prototype copy", "প্রোটোটাইপ কপি"),
    sections: [
      {
        sectionId: "returns-scope",
        heading: l("What the platform supports", "প্ল্যাটফর্ম যা সমর্থন করে"),
        body: l(
          "The platform records return requests per item, keeps status history, and routes exceptions to authorised review.",
          "প্ল্যাটফর্ম প্রতি পণ্য অনুযায়ী রিটার্ন অনুরোধ রেকর্ড করে, অবস্থার ইতিহাস রাখে এবং ব্যতিক্রম অনুমোদিত পর্যালোচনায় পাঠায়।",
        ),
        pendingMarkerKeys: ["pending_returnEligibility"],
      },
      {
        sectionId: "returns-window",
        heading: l("Timing", "সময়"),
        body: l(
          "Return timing is configurable per category. The prototype shows the surface for that setting without choosing a value.",
          "রিটার্নের সময় ক্যাটাগরি অনুযায়ী কনফিগার করা যায়। প্রোটোটাইপ মান না বেছে নিয়েই এই সেটিংয়ের কাঠামো দেখায়।",
        ),
        pendingMarkerKeys: ["pending_returnWindow", "pending_refundWindow"],
      },
      {
        sectionId: "returns-shipping",
        heading: l("Return shipping", "রিটার্ন ডেলিভারি"),
        body: l(
          "Return shipping responsibility is a configurable policy and is not decided in this prototype.",
          "রিটার্ন ডেলিভারির দায়িত্ব একটি কনফিগারযোগ্য নীতি এবং এই প্রোটোটাইপে তা নির্ধারণ করা হয়নি।",
        ),
        pendingMarkerKeys: ["pending_returnShipping"],
      },
    ],
  },
  {
    slug: "delivery",
    kind: "delivery",
    title: l("Delivery policy", "ডেলিভারি নীতি"),
    updatedLabel: l("Prototype copy", "প্রোটোটাইপ কপি"),
    sections: [
      {
        sectionId: "delivery-coverage",
        heading: l("Coverage", "কভারেজ"),
        body: l(
          "All districts are covered at launch. Each shop shipment keeps its own status, tracking reference and delivery charge.",
          "চালুতে সব জেলা কভার করা হয়। প্রতিটি দোকানের চালানের নিজস্ব অবস্থা, ট্র্যাকিং রেফারেন্স ও ডেলিভারি খরচ থাকে।",
        ),
        pendingMarkerKeys: [],
      },
      {
        sectionId: "delivery-charges",
        heading: l("Charges", "খরচ"),
        body: l(
          "Delivery charges are configurable by destination, shipment, method, weight or order value and are snapshotted per shipment.",
          "ডেলিভারি খরচ গন্তব্য, চালান, পদ্ধতি, ওজন বা অর্ডার মূল্য অনুযায়ী কনফিগার করা যায় এবং প্রতি চালানে সংরক্ষিত হয়।",
        ),
        pendingMarkerKeys: ["pending_deliveryCharge", "pending_freeDelivery"],
      },
      {
        sectionId: "delivery-proof",
        heading: l("Proof of delivery", "ডেলিভারির প্রমাণ"),
        body: l(
          "Proof of delivery is configurable and may include confirmation, recipient details and a timestamp.",
          "ডেলিভারির প্রমাণ কনফিগারযোগ্য এবং নিশ্চিতকরণ, প্রাপকের তথ্য ও সময়সূচি অন্তর্ভুক্ত করতে পারে।",
        ),
        pendingMarkerKeys: [],
      },
    ],
  },
  {
    slug: "cash-on-delivery",
    kind: "cash_on_delivery",
    title: l("Cash on delivery", "ক্যাশ অন ডেলিভারি"),
    updatedLabel: l("Prototype copy", "প্রোটোটাইপ কপি"),
    sections: [
      {
        sectionId: "cod-ownership",
        heading: l("Who handles COD", "ক্যাশ অন ডেলিভারি কারা পরিচালনা করেন"),
        body: l(
          "CareU owns collection, tracking, remittance and reconciliation end to end. Sellers never collect COD cash.",
          "সংগ্রহ, ট্র্যাকিং, রেমিটেন্স ও মেলানোর পুরো কাজ কেয়ারইউ করে। বিক্রেতারা কখনো নগদ সংগ্রহ করেন না।",
        ),
        pendingMarkerKeys: [],
      },
      {
        sectionId: "cod-discrepancy",
        heading: l("Discrepancies", "অসামঞ্জস্য"),
        body: l(
          "A shortage remains an open reconciliation item until an evidenced, reasoned and audited adjustment resolves it.",
          "ঘাটতি তখনই সমাধান হয় যখন প্রমাণ, কারণ ও নিরীক্ষাসহ সমন্বয় করা হয়।",
        ),
        pendingMarkerKeys: ["pending_codRefund"],
      },
      {
        sectionId: "cod-settlement",
        heading: l("Settlement", "সেটেলমেন্ট"),
        body: l(
          "Eligible COD amounts enter payout batches with clear records. Timing and minimum thresholds are not decided here.",
          "যোগ্য ক্যাশ অন ডেলিভারি অঙ্ক স্পষ্ট রেকর্ডসহ পেমেন্ট ব্যাচে যায়। সময় ও ন্যূনতম সীমা এখানে নির্ধারণ করা হয়নি।",
        ),
        pendingMarkerKeys: ["pending_payout"],
      },
    ],
  },
  {
    slug: "privacy",
    kind: "privacy",
    title: l("Privacy policy", "গোপনীয়তা নীতি"),
    updatedLabel: l("Prototype copy", "প্রোটোটাইপ কপি"),
    sections: [
      {
        sectionId: "privacy-data",
        heading: l("What is held", "কী তথ্য রাখা হয়"),
        body: l(
          "The intended platform holds account details, order records and support cases. This prototype stores draft and case data in your browser only.",
          "পরিকল্পিত প্ল্যাটফর্মে অ্যাকাউন্ট তথ্য, অর্ডার রেকর্ড ও সাপোর্ট কেস রাখা হয়। এই প্রোটোটাইপে ড্রাফট ও কেস শুধু আপনার ব্রাউজারে থাকে।",
        ),
        pendingMarkerKeys: [],
      },
      {
        sectionId: "privacy-documents",
        heading: l("Private documents", "ব্যক্তিগত নথি"),
        body: l(
          "Seller verification documents and proof-of-delivery media belong in private, access controlled storage with signed links.",
          "বিক্রেতা যাচাইয়ের নথি ও ডেলিভারি প্রমাণের মিডিয়া ব্যক্তিগত, নিয়ন্ত্রিত স্টোরে স্বাক্ষরিত লিংকের মাধ্যমে রাখা উচিত।",
        ),
        pendingMarkerKeys: ["pending_retention"],
      },
    ],
  },
  {
    slug: "terms",
    kind: "terms",
    title: l("Terms of use", "ব্যবহারের শর্ত"),
    updatedLabel: l("Prototype copy", "প্রোটোটাইপ কপি"),
    sections: [
      {
        sectionId: "terms-marketplace",
        heading: l("Marketplace roles", "মার্কেটপ্লেসের ভূমিকা"),
        body: l(
          "Third party sellers and CareU's own store share catalogue and fulfilment flows but never share commission or payout accounting.",
          "থার্ড পার্টি বিক্রেতা ও কেয়ারইউর নিজস্ব দোকান ক্যাটালগ ও ফুলফিলমেন্ট ভাগ করে, কিন্তু কমিশন বা পেমেন্ট হিসাব ভাগ করে না।",
        ),
        pendingMarkerKeys: ["pending_commission"],
      },
      {
        sectionId: "terms-tax",
        heading: l("Tax", "ট্যাক্স"),
        body: l(
          "Tax rule support is kept ready, but no tax charge is applied at checkout in this prototype.",
          "ট্যাক্স নিয়মের সমর্থন প্রস্তুত রাখা হয়েছে, কিন্তু এই প্রোটোটাইপে চেকআউটে কোনো ট্যাক্স ধার্য করা হয় না।",
        ),
        pendingMarkerKeys: ["pending_tax"],
      },
    ],
  },
  {
    slug: "consent",
    kind: "consent",
    title: l("Consent", "সম্মতি"),
    updatedLabel: l("Prototype copy", "প্রোটোটাইপ কপি"),
    sections: [
      {
        sectionId: "consent-notifications",
        heading: l("Notifications", "বিজ্ঞপ্তি"),
        body: l(
          "The intended channels are email and in-app notifications with history and status.",
          "পরিকল্পিত চ্যানেল হলো ইমেইল ও ইন-অ্যাপ বিজ্ঞপ্তি, ইতিহাস ও অবস্থাসহ।",
        ),
        pendingMarkerKeys: [],
      },
      {
        sectionId: "consent-retention",
        heading: l("Retention", "সংরক্ষণ"),
        body: l(
          "Retention periods are configurable per record type and must keep financial and audit records needed for compliance.",
          "সংরক্ষণের সময় রেকর্ডের ধরন অনুযায়ী কনফিগারযোগ্য এবং আইনি প্রয়োজনীয় আর্থিক ও নিরীক্ষা রেকর্ড ধরে রাখতে হবে।",
        ),
        pendingMarkerKeys: ["pending_retention"],
      },
    ],
  },
];

export const mockSupportCaseViews: SupportCaseView[] = [
  {
    caseId: "case-sup-0901",
    reference: "CU-SUP-0901",
    customerPersonaId: ACCOUNT_CUSTOMER_ID,
    category: "delivery",
    priority: "normal",
    status: "in_progress",
    summary: "The second shipment has not moved from shipped for several days.",
    createdAt: "2026-11-12T09:20:00Z",
    updatedAt: "2026-11-13T11:00:00Z",
    orderId: "order-1001",
    orderNumber: "CU-1001",
    shipmentId: "ship-2",
    shopName: l("HomeCraft", "হোমক্রাফট"),
  },
  {
    caseId: "case-sup-0902",
    reference: "CU-SUP-0902",
    customerPersonaId: ACCOUNT_CUSTOMER_ID,
    category: "returns",
    priority: "low",
    status: "resolved",
    summary: "Asked how to review a product from a delivered order.",
    createdAt: "2026-11-14T15:40:00Z",
    updatedAt: "2026-11-15T08:10:00Z",
    orderId: "order-1002",
    orderNumber: "CU-1002",
    shipmentId: "ship-3",
    shopName: l("CareU", "কেয়ারইউ"),
  },
  {
    caseId: "case-sup-0903",
    reference: "CU-SUP-0903",
    customerPersonaId: OTHER_CUSTOMER_ID,
    category: "payment",
    priority: "high",
    status: "open",
    summary: "A case owned by another mock customer for ownership checks.",
    createdAt: "2026-11-09T12:00:00Z",
    updatedAt: "2026-11-09T12:00:00Z",
    orderId: "order-2000",
    orderNumber: "CU-2000",
  },
];

export const mockSupportCaseEvents: SupportCaseStatusEvent[] = [
  {
    eventId: "case-sup-0901-event-1",
    caseId: "case-sup-0901",
    status: "open",
    at: "2026-11-12T09:20:00Z",
    note: l("Case received", "কেস পাওয়া গেছে"),
  },
  {
    eventId: "case-sup-0901-event-2",
    caseId: "case-sup-0901",
    status: "in_progress",
    at: "2026-11-13T11:00:00Z",
    note: l("Delivery status is being reviewed", "ডেলিভারির অবস্থা পর্যালোচনা করা হচ্ছে"),
  },
  {
    eventId: "case-sup-0902-event-1",
    caseId: "case-sup-0902",
    status: "open",
    at: "2026-11-14T15:40:00Z",
    note: l("Case received", "কেস পাওয়া গেছে"),
  },
  {
    eventId: "case-sup-0902-event-2",
    caseId: "case-sup-0902",
    status: "resolved",
    at: "2026-11-15T08:10:00Z",
    note: l("Guidance shared with the customer", "ক্রেতার সাথে নির্দেশনা ভাগ করা হয়েছে"),
  },
  {
    eventId: "case-sup-0903-event-1",
    caseId: "case-sup-0903",
    status: "open",
    at: "2026-11-09T12:00:00Z",
    note: l("Case received", "কেস পাওয়া গেছে"),
  },
];

