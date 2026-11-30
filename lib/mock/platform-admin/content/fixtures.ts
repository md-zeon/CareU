/** Seeded browser only fixtures for the content, theme, notice and report journey. */

import { l, type LocalizedText } from "../../types.ts";
import { CANONICAL_CAREU_THEME_TOKENS } from "./canonical-theme.ts";

export { CANONICAL_CAREU_THEME_TOKENS };
import {
  ANALYTICS_PERIODS,
  CONTENT_ACTIONS,
  CONTENT_PAGE_KEYS,
  THEME_TOKEN_NAMES,
  type AnalyticsReport,
  type CareUAnalyticsReport,
  type ContentActionId,
  type ContentActivityEvent,
  type ContentBlock,
  type ContentDraft,
  type ContentPage,
  type ContentPageKey,
  type ContentPendingNote,
  type ContentReasonCode,
  type NotificationDelivery,
  type NotificationTemplate,
  type PolicySection,
  type ThemePalette,
  type ThemePreset,
  type ThemeSetting,
  type ThemeVersion,
  type TemplateVersion,
} from "./types.ts";

const fixedEarly = l("Fixture · 09:20", "ফিক্সচার · ০৯:২০");
const fixedMid = l("Fixture · 11:45", "ফিক্সচার · ১১:৪৫");
const fixedLate = l("Fixture · 16:10", "ফিক্সচার · ১৬:১০");

function blocks(page: ContentPageKey): ContentBlock[] {
  if (page === "home") {
    return [
      {
        id: "blk-home-hero",
        kind: "hero",
        order: 1,
        title: l("Care for every home", "প্রতিটি বাড়ির জন্য যত্ন"),
        body: l("A Bangladesh first marketplace with CareU operated stock and seller shops.", "কেয়ারইউ পরিচালিত স্টক ও বিক্রেতা দোকান নিয়ে বাংলাদেশ-প্রথম মার্কেটপ্লেস।"),
        mediaLabel: l("Hero image placeholder", "হিরো ইমেজ প্লেসহোল্ডার"),
      },
      {
        id: "blk-home-trust",
        kind: "trust",
        order: 2,
        title: l("Shop with confidence", "নিশ্চিততা নিয়ে কিনুন"),
        body: l("Signed in order tracking, support cases and CareU owned cash on delivery.", "সাইন ইন করা অর্ডার ট্র্যাকিং, সাপোর্ট কেস এবং কেয়ারইউ পরিচালিত ক্যাশ অন ডেলিভারি।"),
      },
      {
        id: "blk-home-categories",
        kind: "featured_categories",
        order: 3,
        title: l("Explore categories", "ক্যাটাগরি দেখুন"),
        body: l("Browse the shared catalogue across CareU and seller shops.", "কেয়ারইউ ও বিক্রেতা দোকান জুড়ে শেয়ারড ক্যাটালগ দেখুন।"),
        href: "/search",
      },
      {
        id: "blk-home-campaigns",
        kind: "campaigns",
        order: 4,
        title: l("Current campaigns", "চলমান ক্যাম্পেইন"),
        body: l("Campaign funding and allocation stay traceable in the prototype report.", "প্রোটোটাইপ রিপোর্টে ক্যাম্পেইন তহবিল ও বণ্টন ট্রেসেবল থাকে।"),
      },
      {
        id: "blk-home-products",
        kind: "featured_products",
        order: 5,
        title: l("Featured products", "বৈশিষ্ট্যযুক্ত পণ্য"),
        body: l("Public product cards are served from the existing storefront fixture.", "পাবলিক পণ্য কার্ড বিদ্যমান স্টোরফ্রন্ট ফিক্সচার থেকে আসে।"),
      },
      {
        id: "blk-home-brands",
        kind: "featured_brands",
        order: 6,
        title: l("Featured brands", "বৈশিষ্ট্যযুক্ত ব্র্যান্ড"),
        body: l("Brand panel is reserved for the storefront review slice.", "ব্র্যান্ড প্যানেল স্টোরফ্রন্ট পর্যালোচনার জন্য সংরক্ষিত।"),
      },
      {
        id: "blk-home-editorial",
        kind: "editorial",
        order: 7,
        title: l("From the CareU desk", "কেয়ারইউ ডেস্ক থেকে"),
        body: l("Editorial copy is local until a managed content backend is wired.", "ম্যানেজড কনটেন্ট ব্যাকএন্ড না আসা পর্যন্ত এডিটোরিয়াল কপি লোকাল।"),
      },
      {
        id: "blk-home-links",
        kind: "closing_links",
        order: 8,
        title: l("Helpful links", "সহায়ক লিংক"),
        body: l("Help, delivery, returns and policy pages keep their existing slugs.", "সাহায্য, ডেলিভারি, রিটার্ন ও নীতিমালা পেজ তাদের বিদ্যমান স্লাগ রাখে।"),
      },
    ];
  }
  return [
    {
      id: `blk-${page}-intro`,
      kind: "hero",
      order: 1,
      title: l("Support and policy pages", "সাপোর্ট ও নীতিমালা পেজ"),
      body: l("Stable slugs stay unchanged while local copy is reviewed.", "লোকাল কপি পর্যালোচনার সময় স্থিতিশীল স্লাগ অপরিবর্তিত থাকে।"),
    },
    {
      id: `blk-${page}-links`,
      kind: "closing_links",
      order: 2,
      title: l("Related information", "সম্পর্কিত তথ্য"),
      body: l("Cross links point only to pages that exist in both locales.", "ক্রস লিংক শুধু সেই পেজের দিকে যায় যা দুই ভাষায় আছে।"),
    },
  ];
}

function sections(page: ContentPageKey): PolicySection[] {
  if (page === "home" || page === "help") return [];
  const titles: Record<string, LocalizedText> = {
    returns: l("Returns", "ফেরত"),
    delivery: l("Delivery", "ডেলিভারি"),
    "cash-on-delivery": l("Cash on delivery", "ক্যাশ অন ডেলিভারি"),
    privacy: l("Privacy", "গোপনীয়তা"),
    terms: l("Terms", "শর্তাবলী"),
    consent: l("Consent", "সম্মতি"),
  };
  const bodies: Record<string, string> = {
    returns: "<p>The platform records return requests per item and routes exceptions to authorised review.</p>",
    delivery: "<p>Each seller shipment records its own charge and delivery status.</p>",
    "cash-on-delivery": "<p>CareU owns the cash collection, remittance and reconciliation workflow end to end.</p>",
    privacy: "<p>Prototype notices use fixed recipient labels and store no address or phone number.</p>",
    terms: "<p>Marketplace settlement rules are shown separately from CareU first party reporting.</p>",
    consent: "<p>Notification preferences cover email and in app messages with history and status.</p>",
  };
  return [
    {
      id: `sec-${page}-scope`,
      heading: titles[page] ?? l("Policy scope", "নীতির পরিধি"),
      bodyHtml: bodies[page] ?? "<p>Prototype copy only.</p>",
    },
  ];
}

const pageMeta: Array<{ pageKey: ContentPageKey; slug: string; title: LocalizedText }> = [
  { pageKey: "home", slug: "/", title: l("Home", "হোম") },
  { pageKey: "help", slug: "/support", title: l("Help centre", "সাহায্য কেন্দ্র") },
  { pageKey: "returns", slug: "/policies/returns", title: l("Returns policy", "রিটার্ন নীতি") },
  { pageKey: "delivery", slug: "/policies/delivery", title: l("Delivery policy", "ডেলিভারি নীতি") },
  { pageKey: "cash-on-delivery", slug: "/policies/cash-on-delivery", title: l("Cash on delivery policy", "ক্যাশ অন ডেলিভারি নীতি") },
  { pageKey: "privacy", slug: "/policies/privacy", title: l("Privacy policy", "গোপনীয়তা নীতি") },
  { pageKey: "terms", slug: "/policies/terms", title: l("Terms of use", "ব্যবহারের শর্তাবলী") },
  { pageKey: "consent", slug: "/policies/consent", title: l("Consent notice", "সম্মতি নোটিশ") },
];

function kindFor(page: ContentPageKey): ContentPage["kind"] {
  if (page === "home") return "home";
  if (page === "help") return "help";
  return "policy";
}

export function contentPageTitle(pageKey: ContentPageKey): string {
  const meta = pageMeta.find((item) => item.pageKey === pageKey);
  if (!meta) return pageKey;
  return meta.title.en;
}

export const contentPageSlugs: Record<ContentPageKey, string> = Object.fromEntries(
  pageMeta.map((item) => [item.pageKey, item.slug]),
) as Record<ContentPageKey, string>;

export const contentFixturePages: ContentPage[] = pageMeta.flatMap(({ pageKey, slug, title }) =>
  (["en", "bn"] as const).map((locale) => ({
    pageKey,
    locale,
    kind: kindFor(pageKey),
    slug,
    title: locale === "bn" ? title.bn : title.en,
    blocks: blocks(pageKey),
    sections: sections(pageKey),
    bodyHtml:
      pageKey === "home"
        ? "<p>Review copy for the public home page stays local in this prototype.</p>"
        : `<p>${locale === "bn" ? "এই কপি প্রোটোটাইপে স্থানীয়।" : "This copy is local in the prototype."}</p>`,
    publishedAtLabel: fixedEarly,
  })),
);

export const contentFixtureDrafts: ContentDraft[] = pageMeta.slice(0, 3).flatMap(({ pageKey, title }) =>
  (["en", "bn"] as const).map((locale) => {
    const published = contentFixturePages.find((page) => page.pageKey === pageKey && page.locale === locale);
    return {
      draftId: `draft-${pageKey}-${locale}`,
      pageKey,
      locale,
      kind: kindFor(pageKey),
      title: published?.title ?? (locale === "bn" ? title.bn : title.en),
      blocks: published?.blocks ?? [],
      sections: published?.sections ?? [],
      bodyHtml: published?.bodyHtml ?? "",
      status: "DRAFT" as const,
      version: 1,
      updatedAtLabel: fixedMid,
    };
  }),
);

const canonicalRawCss = `:root {\n  --primary: ${CANONICAL_CAREU_THEME_TOKENS["--primary"]};\n  --ring: ${CANONICAL_CAREU_THEME_TOKENS["--ring"]};\n  --radius: ${CANONICAL_CAREU_THEME_TOKENS["--radius"]};\n}`;

export const contentFixturePalettes: ThemePalette[] = [
  {
    paletteId: "palette-careu-calm-teal",
    label: l("CareU calm teal", "CareU শান্ত টিল"),
    description: l("The canonical CareU default brand palette.", "ক্যানোনিকাল CareU ডিফল্ট ব্র্যান্ড প্যালেট।"),
    tokens: { ...CANONICAL_CAREU_THEME_TOKENS },
    sortOrder: 1,
    isDefault: true,
  },
  {
    paletteId: "palette-indigo-trust",
    label: l("Indigo trust", "ইন্ডিগো ট্রাস্ট"),
    description: l("A muted indigo palette for review.", "পর্যালোচনার জন্য নরম ইন্ডিগো প্যালেট।"),
    tokens: {
      ...CANONICAL_CAREU_THEME_TOKENS,
      "--primary": "oklch(0.52 0.14 265)",
      "--primary-foreground": "oklch(0.985 0 0)",
      "--accent": "oklch(0.96 0.02 265)",
      "--accent-foreground": "oklch(0.35 0.08 265)",
      "--ring": "oklch(0.52 0.14 265)",
      "--sidebar-primary": "oklch(0.52 0.14 265)",
      "--sidebar-accent": "oklch(0.96 0.02 265)",
      "--sidebar-accent-foreground": "oklch(0.35 0.08 265)",
      "--sidebar-ring": "oklch(0.52 0.14 265)",
    },
    sortOrder: 2,
  },
  {
    paletteId: "palette-warm-sand",
    label: l("Warm sand", "উষ্ণ বালি"),
    description: l("A warm neutral palette for review.", "পর্যালোচনার জন্য উষ্ণ নিরপেক্ষ প্যালেট।"),
    tokens: {
      ...CANONICAL_CAREU_THEME_TOKENS,
      "--primary": "oklch(0.58 0.11 55)",
      "--primary-foreground": "oklch(0.985 0 0)",
      "--accent": "oklch(0.97 0.02 75)",
      "--accent-foreground": "oklch(0.38 0.06 55)",
      "--ring": "oklch(0.58 0.11 55)",
      "--sidebar-primary": "oklch(0.58 0.11 55)",
      "--sidebar-accent": "oklch(0.97 0.02 75)",
      "--sidebar-accent-foreground": "oklch(0.38 0.06 55)",
      "--sidebar-ring": "oklch(0.58 0.11 55)",
    },
    sortOrder: 3,
  },
];

export const contentFixturePresets: ThemePreset[] = [
  {
    presetId: "preset-careu-default",
    label: l("CareU calm teal", "CareU শান্ত টিল"),
    description: l("The canonical CareU default theme.", "ক্যানোনিকাল CareU ডিফল্ট থিম।"),
    tokens: { ...CANONICAL_CAREU_THEME_TOKENS },
    rawCss: canonicalRawCss,
    sortOrder: 1,
  },
  {
    presetId: "preset-mint",
    label: l("Mint calm", "মিন্ট ক্যালম"),
    description: l("A restrained green accent for review only.", "পর্যালোচনার জন্য সংযত সবুজ অ্যাকসেন্ট।"),
    tokens: {
      ...CANONICAL_CAREU_THEME_TOKENS,
      "--primary": "oklch(0.56 0.11 173)",
      "--primary-foreground": "oklch(0.985 0 0)",
      "--accent": "oklch(0.96 0.02 173)",
      "--accent-foreground": "oklch(0.36 0.06 173)",
      "--ring": "oklch(0.56 0.11 173)",
      "--sidebar-primary": "oklch(0.56 0.11 173)",
      "--sidebar-accent": "oklch(0.96 0.02 173)",
      "--sidebar-accent-foreground": "oklch(0.36 0.06 173)",
      "--sidebar-ring": "oklch(0.56 0.11 173)",
    },
    rawCss: ":root {\n  --primary: oklch(0.56 0.11 173);\n  --ring: oklch(0.56 0.11 173);\n}",
    sortOrder: 2,
  },
  {
    presetId: "preset-sunset",
    label: l("Sunset warm", "সানসেট ওয়ার্ম"),
    description: l("A warm accent that stays inside the scoped preview.", "উষ্ণ অ্যাকসেন্ট যা স্কোপড প্রিভিউয়ের বাইরে যায় না।"),
    tokens: {
      ...CANONICAL_CAREU_THEME_TOKENS,
      "--primary": "oklch(0.6 0.17 40)",
      "--primary-foreground": "oklch(0.985 0 0)",
      "--accent": "oklch(0.97 0.03 60)",
      "--accent-foreground": "oklch(0.4 0.08 40)",
      "--ring": "oklch(0.6 0.17 40)",
      "--sidebar-primary": "oklch(0.6 0.17 40)",
      "--sidebar-accent": "oklch(0.97 0.03 60)",
      "--sidebar-accent-foreground": "oklch(0.4 0.08 40)",
      "--sidebar-ring": "oklch(0.6 0.17 40)",
    },
    rawCss: ":root {\n  --primary: oklch(0.6 0.17 40);\n  --ring: oklch(0.6 0.17 40);\n}",
    sortOrder: 3,
  },
];

export const contentFixtureThemeSetting: ThemeSetting = {
  draftId: "theme-current",
  basePresetId: "preset-careu-default",
  basePaletteId: "palette-careu-calm-teal",
  overrides: { ...CANONICAL_CAREU_THEME_TOKENS },
  rawCss: canonicalRawCss,
  status: "APPLIED",
  version: 1,
  appliedByPersonaId: "persona-platform-admin",
  appliedAtLabel: fixedEarly,
};

export const contentFixtureThemeVersions: ThemeVersion[] = [
  {
    versionId: "theme-version-1",
    version: 1,
    presetId: "preset-careu-default",
    paletteId: "palette-careu-calm-teal",
    sourceKind: "preset",
    overrides: { ...CANONICAL_CAREU_THEME_TOKENS },
    rawCss: canonicalRawCss,
    appliedByPersonaId: "persona-platform-admin",
    appliedAtLabel: fixedEarly,
  },
];

export const contentFixtureTemplates: NotificationTemplate[] = [
  {
    templateId: "tmpl-order-confirmation-email-en",
    key: "order-confirmation",
    channel: "email",
    locale: "en",
    subject: "Order {{orderId}} confirmed",
    body: "Hello {{customerName}}, your order {{orderId}} is recorded.",
    variables: ["customerName", "orderId"],
    status: "ACTIVE",
    version: 1,
    updatedAtLabel: fixedEarly,
  },
  {
    templateId: "tmpl-order-confirmation-email-bn",
    key: "order-confirmation",
    channel: "email",
    locale: "bn",
    subject: "অর্ডার {{orderId}} নিশ্চিত",
    body: "নমস্কার {{customerName}}, আপনার অর্ডার {{orderId}} রেকর্ড করা হয়েছে।",
    variables: ["customerName", "orderId"],
    status: "ACTIVE",
    version: 1,
    updatedAtLabel: fixedEarly,
  },
  {
    templateId: "tmpl-shipment-update-in-app-en",
    key: "shipment-update",
    channel: "in_app",
    locale: "en",
    subject: "Shipment {{shipmentId}} updated",
    body: "Shipment {{shipmentId}} is now {{statusLabel}}.",
    variables: ["shipmentId", "statusLabel"],
    status: "ACTIVE",
    version: 1,
    updatedAtLabel: fixedMid,
  },
  {
    templateId: "tmpl-shipment-update-in-app-bn",
    key: "shipment-update",
    channel: "in_app",
    locale: "bn",
    subject: "চালান {{shipmentId}} হালনাগাদ",
    body: "চালান {{shipmentId}} এখন {{statusLabel}}।",
    variables: ["shipmentId", "statusLabel"],
    status: "DRAFT",
    version: 1,
    updatedAtLabel: fixedMid,
  },
  {
    templateId: "tmpl-cod-remittance-email-en",
    key: "cod-remittance",
    channel: "email",
    locale: "en",
    subject: "COD remittance {{reference}}",
    body: "Remittance {{reference}} is recorded for review by CareU.",
    variables: ["reference"],
    status: "DRAFT",
    version: 1,
    updatedAtLabel: fixedLate,
  },
  {
    templateId: "tmpl-cod-remittance-email-bn",
    key: "cod-remittance",
    channel: "email",
    locale: "bn",
    subject: "কেওডি রেমিটেন্স {{reference}}",
    body: "রেমিটেন্স {{reference}} কেয়ারইউ পর্যালোচনার জন্য রেকর্ড করা হয়েছে।",
    variables: ["reference"],
    status: "DRAFT",
    version: 1,
    updatedAtLabel: fixedLate,
  },
];

export const contentFixtureTemplateVersions: TemplateVersion[] = contentFixtureTemplates.map((template, index) => ({
  versionId: `template-version-${index + 1}`,
  templateId: template.templateId,
  subject: template.subject,
  body: template.body,
  variables: [...template.variables],
  status: template.status,
  version: template.version,
  updatedAtLabel: template.updatedAtLabel,
  actorPersonaId: "persona-platform-admin",
}));

export const contentFixturePreviewOverlay = null;

export const contentFixtureDeliveries: NotificationDelivery[] = [
  {
    deliveryId: "delivery-1",
    templateId: "tmpl-order-confirmation-email-en",
    channel: "email",
    recipientLabel: "Fixed mock recipient",
    variables: { customerName: "Fixture customer", orderId: "CU-1002" },
    status: "SENT",
    attemptedAtLabel: fixedEarly,
    activityId: "evt-content-1",
  },
  {
    deliveryId: "delivery-2",
    templateId: "tmpl-shipment-update-in-app-en",
    channel: "in_app",
    recipientLabel: "Fixed mock recipient",
    variables: { shipmentId: "ship-1", statusLabel: "packed" },
    status: "FAILED",
    reasonCode: "other",
    reason: "Prototype failure rehearsal",
    attemptedAtLabel: fixedMid,
    activityId: "evt-content-2",
  },
];

const sellerMetrics: AnalyticsReport["metrics"] = [
  { id: "metric-orders", label: l("Orders", "অর্ডার"), value: "128" },
  { id: "metric-sales", label: l("Sales", "বিক্রয়"), value: "48200000" },
  { id: "metric-commission", label: l("Commission", "কমিশন"), value: "2410000" },
  { id: "metric-payout", label: l("Payout balance", "পেআউট ব্যালেন্স"), value: "31600000" },
  { id: "metric-cancellations", label: l("Cancellations", "বাতিল"), value: "6" },
  { id: "metric-returns", label: l("Returns", "ফেরত"), value: "4" },
  { id: "metric-inventory-health", label: l("Inventory health", "ইনভেন্টরি স্বাস্থ্য"), value: "92" },
  { id: "metric-top-products", label: l("Top products", "শীর্ষ পণ্য"), value: "8" },
];

const sellerSeries: AnalyticsReport["series"] = [
  {
    id: "series-sales",
    label: l("Sales", "বিক্রয়"),
    points: [
      { label: "D1", value: 610000 },
      { label: "D2", value: 720000 },
      { label: "D3", value: 540000 },
      { label: "D4", value: 880000 },
      { label: "D5", value: 660000 },
      { label: "D6", value: 910000 },
      { label: "D7", value: 740000 },
    ],
  },
];

export const contentFixturePendingNotes: ContentPendingNote[] = [
  { id: "pending-commission", labelKey: "content.pending.commissionRates", area: "analytics" },
  { id: "pending-return-window", labelKey: "content.pending.returnWindow", area: "site" },
  { id: "pending-refund", labelKey: "content.pending.refundPolicy", area: "notifications" },
  { id: "pending-payout", labelKey: "content.pending.payoutCadence", area: "analytics" },
];

export const contentFixtureSellerReports: AnalyticsReport[] = ANALYTICS_PERIODS.map((periodKey) => ({
  reportId: `seller-${periodKey}`,
  view: "seller",
  periodKey,
  metrics: sellerMetrics,
  series: sellerSeries,
  sourceLabels: [l("Seller shipment snapshots", "বিক্রেতা চালান স্ন্যাপশট"), l("Shared order fixture", "শেয়ার করা অর্ডার ফিক্সচার")],
  pendingMarkers: contentFixturePendingNotes.slice(0, 3).map(({ id, labelKey }) => ({ id, labelKey })),
}));

export const contentFixtureCareUReports: CareUAnalyticsReport[] = ANALYTICS_PERIODS.map((periodKey) => ({
  reportId: `careu-${periodKey}`,
  view: "careu",
  periodKey,
  metrics: sellerMetrics,
  series: sellerSeries,
  sourceLabels: [l("CareU first party stock", "কেয়ারইউ প্রথম পক্ষের স্টক"), l("Settlement snapshot", "সেটেলমেন্ট স্ন্যাপশট")],
  pendingMarkers: contentFixturePendingNotes,
  costMetrics: [{ id: "metric-cost", label: l("Cost", "খরচ"), value: "18750000" }],
  marginMetrics: [{ id: "metric-margin", label: l("Margin", "মার্জিন"), value: "12450000" }],
}));

export const contentFixtureActivity: ContentActivityEvent[] = [
  {
    id: "evt-content-1",
    actorPersonaId: "persona-platform-admin",
    action: "send_test_notice",
    entityType: "delivery",
    entityId: "delivery-1",
    reasonCode: "notice_rehearsal",
    reason: "Fixture rehearsal",
    createdAtLabel: fixedEarly,
    previousValue: "none",
  },
  {
    id: "evt-content-2",
    actorPersonaId: "persona-platform-admin",
    action: "retry_delivery",
    entityType: "delivery",
    entityId: "delivery-2",
    reasonCode: "delivery_retry",
    reason: "Fixture retry rehearsal",
    createdAtLabel: fixedMid,
    previousValue: "FAILED",
  },
  {
    id: "evt-content-3",
    actorPersonaId: "persona-platform-admin",
    action: "publish_content_draft",
    entityType: "content",
    entityId: "draft-home-en",
    reasonCode: "policy_review",
    reason: "Fixture publish",
    createdAtLabel: fixedLate,
    previousValue: "DRAFT",
  },
];

export const CONTENT_MOCK_RECIPIENT_LABEL = "Fixed mock recipient";

export const CONTENT_ACTION_REASON_CODES: Partial<Record<ContentActionId, readonly ContentReasonCode[]>> = {
  save_content_draft: ["content_update", "locale_complete", "other"],
  preview_content_draft: ["content_update", "other"],
  publish_content_draft: ["policy_review", "locale_complete", "other"],
  apply_theme: ["theme_review", "theme_restore", "other"],
  restore_theme: ["theme_restore", "theme_review", "other"],
  restore_theme_default: ["theme_restore", "theme_review", "other"],
  save_template: ["template_update", "other"],
  activate_template: ["template_activation", "template_update", "other"],
  send_test_notice: ["notice_rehearsal", "other"],
  retry_delivery: ["delivery_retry", "other"],
};

export function fixtureContentState() {
  return {
    pages: contentFixturePages,
    drafts: contentFixtureDrafts,
    themeSetting: contentFixtureThemeSetting,
    themeVersions: contentFixtureThemeVersions,
    templates: contentFixtureTemplates,
    templateVersions: contentFixtureTemplateVersions,
    previewOverlay: contentFixturePreviewOverlay,
    deliveries: contentFixtureDeliveries,
    sellerReports: contentFixtureSellerReports,
    careUReports: contentFixtureCareUReports,
    activity: contentFixtureActivity,
  };
}

export const contentFixtureState = fixtureContentState;

export { CONTENT_ACTIONS, CONTENT_PAGE_KEYS, THEME_TOKEN_NAMES };
